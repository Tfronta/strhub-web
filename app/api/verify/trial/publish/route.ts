/**
 * Opt-in promotion of a completed 30-day trial to the permanent STRhub Verified
 * public catalogue (`gh-pages`) without re-running Docker.
 *
 *   POST /api/verify/trial/publish      { id: "tr_..." }  → 202 { ok, state, slug, url }
 *   GET  /api/verify/trial/publish?id=tr_...              → 200 { ok, state, slug?, url? }
 */
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getVerifiedIndex } from "@/lib/verified";
import { findExistingCommitMatch } from "@/lib/verified/existing-match";
import {
  dispatchPromoteTrial,
  findPromoteRunByTrialId,
  GitHubApiError,
  GitHubConfigError,
} from "@/lib/verified/github";
import {
  checkPublishEligibility,
  deriveCatalogueSlug,
} from "@/lib/verified/publish-eligibility";
import { repoSlugOf } from "@/lib/verified/repo-url";
import { getTrial, TRIAL_ID_RE } from "@/lib/verified/trial";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const publishBodySchema = z
  .object({
    id: z.string().trim().regex(TRIAL_ID_RE, "Invalid trial id"),
  })
  .strict();

const PUBLISH_PER_CLIENT = 10;
const PUBLISH_PER_TRIAL = 3;
const PUBLISH_WINDOW_MS = 60 * 60 * 1000;
const POLL_MAX = 40;
const POLL_WINDOW_MS = 60 * 1000;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 },
    );
  }
  const parsed = publishBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { id } = parsed.data;
  const ip = clientIp(request);

  if (process.env.NODE_ENV === "production") {
    for (const [key, max] of [
      [`trial-publish:client:${ip}`, PUBLISH_PER_CLIENT],
      [`trial-publish:id:${id}`, PUBLISH_PER_TRIAL],
    ] as const) {
      const limit = rateLimit(key, max, PUBLISH_WINDOW_MS);
      if (!limit.ok) {
        return NextResponse.json(
          {
            ok: false,
            error: "rate_limited",
            retryAfterSeconds: limit.retryAfterSeconds,
          },
          {
            status: 429,
            headers: { "Retry-After": String(limit.retryAfterSeconds) },
          },
        );
      }
    }
  }

  try {
    const [trial, index] = await Promise.all([
      getTrial(id),
      getVerifiedIndex({ fresh: true }),
    ]);

    if (trial.state !== "completed" || !trial.report) {
      return NextResponse.json(
        { ok: false, error: "trial_not_completed" },
        { status: 409 },
      );
    }

    const check = checkPublishEligibility({
      report: trial.report,
      recipe: trial.recipe,
      index,
    });

    if (check.alreadyPublished) {
      return NextResponse.json(
        {
          ok: true,
          state: "published",
          slug: check.slug,
          url: check.url,
        },
        { status: 200 },
      );
    }

    if (!check.eligible) {
      return NextResponse.json(
        {
          ok: false,
          error: check.reason,
          slug: check.slug,
        },
        { status: 422 },
      );
    }

    await dispatchPromoteTrial({ trialId: id });
    return NextResponse.json(
      {
        ok: true,
        state: "publishing",
        slug: check.slug,
        url: check.url,
      },
      { status: 202 },
    );
  } catch (e) {
    if (e instanceof GitHubConfigError) {
      return NextResponse.json(
        { ok: false, error: "not_configured" },
        { status: 503 },
      );
    }
    if (e instanceof GitHubApiError) {
      console.error("verify/trial/publish dispatch error:", e.message);
      return NextResponse.json(
        { ok: false, error: "github", status: e.status },
        { status: 502 },
      );
    }
    console.error("verify/trial/publish error:", e);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!TRIAL_ID_RE.test(id)) {
    return NextResponse.json(
      { ok: false, error: "Missing or invalid trial id" },
      { status: 400 },
    );
  }
  const limit = rateLimit(
    `trial-publish-status:${clientIp(request)}`,
    POLL_MAX,
    POLL_WINDOW_MS,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  try {
    const [trial, index] = await Promise.all([
      getTrial(id),
      getVerifiedIndex({ fresh: true }),
    ]);

    const slug = trial.report
      ? deriveCatalogueSlug(trial.report, trial.recipe)
      : trial.slug;
    const defaultUrl = slug ? `/verified/${slug}` : "/verified";

    if (trial.report?.source?.repo) {
      const repoSlug = repoSlugOf(trial.report.source.repo);
      const sha =
        trial.report.source.ref_resolved ?? trial.report.source.ref ?? "";
      if (repoSlug && sha) {
        const match = findExistingCommitMatch(index, repoSlug, sha);
        if (match?.auto) {
          return NextResponse.json({
            ok: true,
            state: "published",
            slug: match.slug,
            url: match.auto.href || match.href,
          });
        }
      }
    }

    const run = await findPromoteRunByTrialId(id);
    if (!run) {
      return NextResponse.json({
        ok: true,
        state: "not_published",
        slug,
        url: defaultUrl,
      });
    }
    if (run.status !== "completed") {
      return NextResponse.json({
        ok: true,
        state: "publishing",
        slug,
        url: defaultUrl,
        runUrl: run.html_url,
      });
    }
    if (run.conclusion !== "success") {
      return NextResponse.json({
        ok: true,
        state: "failed",
        slug,
        url: defaultUrl,
        runUrl: run.html_url,
      });
    }
    // Workflow succeeded; raw.githubusercontent.com CDN may take a few seconds to refresh index.json.
    return NextResponse.json({
      ok: true,
      state: "published",
      slug,
      url: defaultUrl,
      runUrl: run.html_url,
    });
  } catch (e) {
    if (e instanceof GitHubConfigError) {
      return NextResponse.json(
        { ok: false, error: "not_configured" },
        { status: 503 },
      );
    }
    if (e instanceof GitHubApiError) {
      return NextResponse.json(
        { ok: false, error: "github", status: e.status },
        { status: 502 },
      );
    }
    console.error("verify/trial/publish status error:", e);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
