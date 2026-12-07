import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ExistingEvaluationBanner } from "@/components/verified/verified-start";
import { translate } from "@/lib/translations";
import type { VerifiedIndex } from "@/types/verified";
import {
  describeExistingBannerRelation,
  findExistingCommitMatch,
  findExistingRepoMatch,
  findPriorManualMatch,
} from "./existing-match";

vi.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({
    t: (key: string, vars?: Record<string, string>) => translate("en", key, vars),
    language: "en",
  }),
}));

const INDEX: VerifiedIndex = {
  schema: "strhub-verified/index/3",
  generated: "2026-11-22T00:00:00Z",
  count: 1,
  tools: [
    {
      slug: "strspy",
      name: "STRspy",
      level: "available",
      label: "Could not be determined",
      generated: "2026-11-20T12:00:00Z",
      version: "v1.1.1",
      sha: "abcdef1234567890abcdef1234567890abcdef12",
      verdict: "undetermined",
      instrument: "documented",
      source_repo: "https://github.com/unique379r/strspy",
      source_ref: "v1.1.1",
      ci_run: null,
      distinct_str_loci: null,
      distinct_snp_markers: null,
      total_reads: null,
      report: "strspy.json",
      page: "strspy.html",
      versions: [
        {
          sha: "abcdef1234567890abcdef1234567890abcdef12",
          instrument: "documented",
          version: "v1.1.1",
          committed: "2024-01-10T00:00:00Z",
          generated: "2026-11-20T12:00:00Z",
          level: "available",
          verdict: "undetermined",
          report: "strspy.json",
          page: "strspy.html",
        },
        {
          sha: "abcdef1234567890abcdef1234567890abcdef12",
          instrument: "curated",
          version: "v1.1.1",
          committed: "2024-01-10T00:00:00Z",
          generated: "2026-11-21T10:00:00Z",
          level: "content",
          verdict: "runs",
          report: "strspy/abcdef1-curated/strspy.json",
          page: "strspy/abcdef1-curated/strspy.html",
        },
        {
          sha: "9999999999999999999999999999999999999999",
          instrument: "documented",
          version: "v1.0.0",
          committed: "2023-01-10T00:00:00Z",
          generated: "2026-10-01T10:00:00Z",
          level: "content",
          verdict: "runs",
          report: "strspy/9999999/strspy.json",
          page: "strspy/9999999/strspy.html",
          retired: { retired: "2026-10-02", reason: "superseded" },
        },
      ],
    },
  ],
};

describe("findExistingCommitMatch", () => {
  it("returns both automatic and manual snapshots when a commit has both", () => {
    const match = findExistingCommitMatch(
      INDEX,
      "unique379r/strspy",
      "abcdef1234567890abcdef1234567890abcdef12",
    );
    expect(match).not.toBeNull();
    expect(match?.slug).toBe("strspy");
    expect(match?.href).toBe("/verified/strspy");
    expect(match?.auto?.verdict).toBe("undetermined");
    expect(match?.manual?.level).toBe("content");
    expect(match?.manual?.href).toBe("/verified/strspy?at=abcdef1&recipe=curated");
  });

  it("matches case-insensitively on owner/repo slug", () => {
    const match = findExistingCommitMatch(
      INDEX,
      "UNIQUE379R/STRspy",
      "abcdef1234567890abcdef1234567890abcdef12",
    );
    expect(match?.slug).toBe("strspy");
  });

  it("ignores retired commits and returns null for unevaluated SHAs", () => {
    expect(
      findExistingCommitMatch(
        INDEX,
        "unique379r/strspy",
        "9999999999999999999999999999999999999999",
      ),
    ).toBeNull();
    expect(
      findExistingCommitMatch(
        INDEX,
        "unique379r/strspy",
        "1111111111111111111111111111111111111111",
      ),
    ).toBeNull();
  });
});

describe("findExistingRepoMatch and findPriorManualMatch", () => {
  it("surfaces the existing repository report when resolving a newer unevaluated commit", () => {
    const repoMatch = findExistingRepoMatch(INDEX, "unique379r/strspy");
    expect(repoMatch).not.toBeNull();
    expect(repoMatch?.slug).toBe("strspy");
    expect(repoMatch?.sha).toBe("abcdef1234567890abcdef1234567890abcdef12");
    expect(repoMatch?.href).toBe("/verified/strspy");
    expect(repoMatch?.manual?.href).toBe("/verified/strspy?at=abcdef1&recipe=curated");
  });

  it("finds a prior approved manual verification when the current commit has none", () => {
    const prior = findPriorManualMatch(
      INDEX,
      "unique379r/strspy",
      "1111111111111111111111111111111111111111",
    );
    expect(prior).toEqual({
      slug: "strspy",
      sha: "abcdef1234567890abcdef1234567890abcdef12",
      generated: "2026-11-21T10:00:00Z",
      version: "v1.1.1",
      passed: true,
      href: "/verified/strspy?at=abcdef1&recipe=curated",
    });

    // When the current commit IS the manually verified commit, it is not a "prior" commit.
    expect(
      findPriorManualMatch(
        INDEX,
        "unique379r/strspy",
        "abcdef1234567890abcdef1234567890abcdef12",
      ),
    ).toBeNull();
  });
});

describe("ExistingEvaluationBanner commit and manual date consistency", () => {
  const DIFF_COMMIT_INDEX: VerifiedIndex = {
    schema: "strhub-verified/index/3",
    generated: "2026-11-25T00:00:00Z",
    count: 1,
    tools: [
      {
        slug: "sampletool",
        name: "SampleTool",
        level: "available",
        label: "Could not be determined",
        generated: "2026-11-22T19:12:00+00:00",
        version: "v0.9.0",
        sha: "5a48ed8b6dceb8d772f702e239c5afede9d5108c",
        verdict: "undetermined",
        instrument: "documented",
        source_repo: "https://github.com/example-org/sampletool",
        source_ref: "v0.9.0",
        ci_run: null,
        distinct_str_loci: null,
        distinct_snp_markers: null,
        total_reads: null,
        report: "sampletool.json",
        page: "sampletool.html",
        versions: [
          {
            sha: "5a48ed8b6dceb8d772f702e239c5afede9d5108c",
            instrument: "documented",
            version: "v0.9.0",
            committed: "2020-07-01T00:00:00Z",
            generated: "2026-11-22T19:12:00+00:00",
            level: "available",
            verdict: "undetermined",
            report: "sampletool.json",
            page: "sampletool.html",
          },
          {
            sha: "5a48ed8b6dceb8d772f702e239c5afede9d5108c",
            instrument: "curated",
            version: "v0.9.0",
            committed: "2020-07-01T00:00:00Z",
            generated: "2026-11-24T12:19:02+00:00",
            level: "content",
            verdict: "runs",
            report: "sampletool/5a48ed8-curated/sampletool.json",
            page: "sampletool/5a48ed8-curated/sampletool.html",
          },
        ],
      },
    ],
  };

  it("clarifies when the selected commit differs from the published commit and attaches the manual SHA and date to the Manual badge", () => {
    const selectedSha = "38d3b9754d6a4f99f0766dc021572fa1c812dc0a";
    expect(
      findExistingCommitMatch(DIFF_COMMIT_INDEX, "example-org/sampletool", selectedSha),
    ).toBeNull();

    const repoMatch = findExistingRepoMatch(DIFF_COMMIT_INDEX, "example-org/sampletool");
    expect(repoMatch).not.toBeNull();

    const rel = describeExistingBannerRelation({
      selectedSha,
      match: repoMatch!,
      isExactCommit: false,
    });
    expect(rel).toEqual({
      isExactCommit: false,
      selectedShortSha: "38d3b97",
      exactCommitSha: "5a48ed8",
      publishedVersion: "v0.9.0",
      publishedCommitLabel: "5a48ed8, v0.9.0",
      autoShortSha: "5a48ed8",
      autoGenerated: "2026-11-22T19:12:00+00:00",
      manualShortSha: "5a48ed8",
      manualGenerated: "2026-11-24T12:19:02+00:00",
    });

    const html = renderToStaticMarkup(
      createElement(ExistingEvaluationBanner, {
        selectedSha,
        match: repoMatch!,
        isExactCommit: false,
      }),
    );
    expect(html).toContain(
      "Published for a different commit (5a48ed8, v0.9.0) · your selected commit is 38d3b97.",
    );
    expect(html).toContain("5a48ed8 · 24 Nov 2026");
    expect(html).toContain("5a48ed8 · 22 Nov 2026");
    expect(html).toContain("Verified (5/5)");
    expect(html).not.toContain("—");
  });

  it("renders exact-commit confirmation and unified manual SHA + date when the selected commit matches", () => {
    const exactSha = "5a48ed8b6dceb8d772f702e239c5afede9d5108c";
    const exactMatch = findExistingCommitMatch(
      DIFF_COMMIT_INDEX,
      "example-org/sampletool",
      exactSha,
    );
    expect(exactMatch).not.toBeNull();

    const html = renderToStaticMarkup(
      createElement(ExistingEvaluationBanner, {
        selectedSha: exactSha,
        match: exactMatch!,
        isExactCommit: true,
      }),
    );
    expect(html).toContain("Published for this exact commit (5a48ed8)");
    expect(html).toContain("5a48ed8 · 24 Nov 2026");
    expect(html).not.toContain("—");
  });
});
