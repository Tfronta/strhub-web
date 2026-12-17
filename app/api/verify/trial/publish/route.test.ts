import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VerifiedIndex } from "@/types/verified";

const getTrialMock = vi.fn();
const getVerifiedIndexMock = vi.fn();
const dispatchPromoteTrialMock = vi.fn();
const findPromoteRunByTrialIdMock = vi.fn();

vi.mock("@/lib/verified/trial", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/verified/trial")>();
  return {
    ...actual,
    getTrial: (...args: unknown[]) => getTrialMock(...args),
  };
});

vi.mock("@/lib/verified", () => ({
  getVerifiedIndex: (...args: unknown[]) => getVerifiedIndexMock(...args),
}));

vi.mock("@/lib/verified/github", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/verified/github")>();
  return {
    ...actual,
    dispatchPromoteTrial: (...args: unknown[]) => dispatchPromoteTrialMock(...args),
    findPromoteRunByTrialId: (...args: unknown[]) => findPromoteRunByTrialIdMock(...args),
  };
});

import { GET, POST } from "./route";

const TRIAL_ID = "tr_mxtest01_abc123";
const SHA = "0123456789abcdef0123456789abcdef01234567";

const EMPTY_INDEX: VerifiedIndex = {
  schema: "strhub-verified/index/3",
  generated: "2026-12-17T10:00:00Z",
  count: 0,
  tools: [],
};

describe("/api/verify/trial/publish", () => {
  beforeEach(() => {
    getTrialMock.mockReset();
    getVerifiedIndexMock.mockReset();
    dispatchPromoteTrialMock.mockReset();
    findPromoteRunByTrialIdMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects malformed or missing trial ids with 400 before any backend call", async () => {
    const badPost = await POST(
      new NextRequest("http://localhost/api/verify/trial/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "not-a-trial-id" }),
      }),
    );
    expect(badPost.status).toBe(400);
    expect(getTrialMock).not.toHaveBeenCalled();

    const badGet = await GET(
      new NextRequest("http://localhost/api/verify/trial/publish?id=../../bad"),
    );
    expect(badGet.status).toBe(400);
    expect(getTrialMock).not.toHaveBeenCalled();
  });

  it("rejects non-bioinformatics repositories with 422 without dispatching GitHub Actions", async () => {
    getTrialMock.mockResolvedValue({
      id: TRIAL_ID,
      state: "completed",
      report: {
        schema: "strhub-verified/1",
        tool: { name: "TodoApp", version: "1.0" },
        source: {
          repo: "https://github.com/random-user/todo-app",
          ref: SHA,
          ref_resolved: SHA,
        },
        level: "available",
        gates: { available: true },
        verdict: { code: "undetermined", title: "Undetermined", reason: "No cmd", basis: "readme" },
        scope: "test",
      },
      recipe: {
        schema: "strhub-verified/recipe/1",
        slug: "todoapp",
        manifest_yml: "tool:\n  name: TodoApp\n",
        dockerfile: "",
        proposal: { readme_text: "# TodoApp\nReact todo app.\n", tree_paths: ["package.json"] },
      },
    });
    getVerifiedIndexMock.mockResolvedValue(EMPTY_INDEX);

    const res = await POST(
      new NextRequest("http://localhost/api/verify/trial/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: TRIAL_ID }),
      }),
    );
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({
      ok: false,
      error: "domain_not_eligible",
      slug: "todoapp",
    });
    expect(dispatchPromoteTrialMock).not.toHaveBeenCalled();
  });

  it("dispatches promote_trial.yml for eligible STR trials (including non-5/5 outcomes) and tracks completion", async () => {
    getTrialMock.mockResolvedValue({
      id: TRIAL_ID,
      state: "completed",
      report: {
        schema: "strhub-verified/1",
        tool: { name: "ForensicCaller", version: "v1.0" },
        source: {
          repo: "https://github.com/fictional-lab/forensic-caller",
          ref: SHA,
          ref_resolved: SHA,
        },
        level: "installs",
        gates: { available: true, installs: true, runs: false },
        verdict: { code: "fails", title: "Stopped while running", reason: "exit 1", basis: "gates" },
        scope: "test",
      },
      recipe: {
        schema: "strhub-verified/recipe/1",
        slug: "forensic-caller",
        manifest_yml: "tool:\n  name: ForensicCaller\n",
        dockerfile: "",
        proposal: {
          readme_text: "# ForensicCaller\nForensic STR genotyping from Illumina BAM alignments.\n",
          tree_paths: ["README.md", "Makefile"],
        },
      },
    });
    getVerifiedIndexMock.mockResolvedValue(EMPTY_INDEX);
    dispatchPromoteTrialMock.mockResolvedValue(undefined);

    const postRes = await POST(
      new NextRequest("http://localhost/api/verify/trial/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: TRIAL_ID }),
      }),
    );
    expect(postRes.status).toBe(202);
    expect(await postRes.json()).toEqual({
      ok: true,
      state: "publishing",
      slug: "forensic-caller",
      url: "/verified/forensic-caller",
    });
    expect(dispatchPromoteTrialMock).toHaveBeenCalledWith({ trialId: TRIAL_ID });

    // Poll while workflow is in_progress
    findPromoteRunByTrialIdMock.mockResolvedValue({
      id: 999,
      name: `Publish trial [${TRIAL_ID}]`,
      status: "in_progress",
      conclusion: null,
      html_url: "https://github.com/example/runs/999",
      created_at: "2026-12-17T10:00:00Z",
    });
    const poll1 = await GET(
      new NextRequest(`http://localhost/api/verify/trial/publish?id=${TRIAL_ID}`),
    );
    expect((await poll1.json()).state).toBe("publishing");

    // Poll once index.json lists the promoted entry
    getVerifiedIndexMock.mockResolvedValue({
      ...EMPTY_INDEX,
      count: 1,
      tools: [
        {
          slug: "forensic-caller",
          name: "ForensicCaller",
          level: "installs",
          label: "Stopped while running",
          verdict: "fails",
          instrument: "documented",
          sha: SHA,
          generated: "2026-12-17T10:00:15Z",
          source_repo: "https://github.com/fictional-lab/forensic-caller",
          source_ref: SHA,
          ci_run: null,
          distinct_str_loci: null,
          distinct_snp_markers: null,
          total_reads: null,
          report: "forensic-caller.json",
          page: "forensic-caller.html",
        },
      ],
    });
    const poll2 = await GET(
      new NextRequest(`http://localhost/api/verify/trial/publish?id=${TRIAL_ID}`),
    );
    expect(await poll2.json()).toEqual({
      ok: true,
      state: "published",
      slug: "forensic-caller",
      url: "/verified/forensic-caller",
    });
  });
});
