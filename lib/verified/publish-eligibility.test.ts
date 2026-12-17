import { describe, expect, it } from "vitest";
import type { VerifiedIndex, VerifiedReport } from "@/types/verified";
import {
  checkPublishEligibility,
  deriveCatalogueSlug,
  hasBioinformaticsDomainSignal,
} from "./publish-eligibility";
import type { TrialRecipe } from "./trial";

const SHA = "0123456789abcdef0123456789abcdef01234567";

function makeReport(overrides: Partial<VerifiedReport> = {}): VerifiedReport {
  return {
    schema: "strhub-verified/1",
    tool: { name: "RepeatCaller", version: "v1.0" },
    source: {
      repo: "https://github.com/fictional-lab/repeat-caller",
      ref: SHA,
      ref_resolved: SHA,
    },
    environment: { os: ["ubuntu-22.04"] },
    generated: "2026-12-17T10:00:00Z",
    ci_run: null,
    level: "available",
    gates: {
      none: false,
      available: true,
      installs: false,
      runs: false,
      io: false,
      content: false,
    },
    io_detail: { passed: false, outputs: [] },
    datasets: [],
    verdict: {
      code: "undetermined",
      title: "Could not be determined",
      reason: "No command found.",
      basis: "readme",
    },
    scope: "test",
    ...overrides,
  } as VerifiedReport;
}

function makeRecipe(
  readme: string,
  slug = "repeat-caller",
  treePaths: string[] = ["README.md"],
): TrialRecipe {
  return {
    schema: "strhub-verified/recipe/1",
    slug,
    manifest_yml: "tool:\n  name: RepeatCaller\n",
    dockerfile: "",
    proposal: {
      readme_text: readme,
      tree_paths: treePaths,
    },
  };
}

const EMPTY_INDEX: VerifiedIndex = {
  schema: "strhub-verified/index/3",
  generated: "2026-12-17T10:00:00Z",
  count: 0,
  tools: [],
};

describe("publish-eligibility", () => {
  it("admits passing, failing, missing-steps, and capillary out-of-scope STR tools (zero publication bias)", () => {
    // 1) Missing steps (1/5 gates, undetermined) with STR prose -> eligible
    const missingSteps = checkPublishEligibility({
      report: makeReport({ level: "available" }),
      recipe: makeRecipe("# RepeatCaller\nProfiles forensic short tandem repeat loci.\n"),
      index: EMPTY_INDEX,
    });
    expect(missingSteps).toEqual({
      eligible: true,
      alreadyPublished: false,
      reason: "eligible",
      slug: "repeat-caller",
      url: "/verified/repeat-caller",
    });

    // 2) Runtime failure (fails verdict) with genomics terms -> eligible
    const failedRun = checkPublishEligibility({
      report: makeReport({
        level: "installs",
        verdict: {
          code: "fails",
          title: "Stopped while running",
          reason: "Runtime exit 1",
          basis: "gates",
        },
      }),
      recipe: makeRecipe("# AlignerGenotyper\nCalls alleles on Illumina BAM sequencing files.\n", "aligner-genotyper"),
      index: EMPTY_INDEX,
    });
    expect(failedRun.eligible).toBe(true);
    expect(failedRun.slug).toBe("aligner-genotyper");

    // 3) Capillary electrophoresis (.fsa/.hid) scope-boundary tool -> eligible
    const capillary = checkPublishEligibility({
      report: makeReport({
        tool: { name: "FragmentReader", version: "2.0" },
        verdict: {
          code: "undetermined",
          title: "Could not be determined",
          reason: "Capillary files",
          basis: "scope",
        },
      }),
      recipe: makeRecipe("# FragmentReader\nCapillary electrophoresis analysis of .fsa and .hid profiles.\n", "fragmentreader"),
      index: EMPTY_INDEX,
    });
    expect(capillary.eligible).toBe(true);
  });

  it("rejects unrelated non-bioinformatics repositories automatically", () => {
    const spamReport = makeReport({
      tool: { name: "TodoWebApp", version: "1.0.0" },
      source: {
        repo: "https://github.com/random-user/todo-webapp",
        ref: SHA,
        ref_resolved: SHA,
      },
    });
    const spamRecipe = makeRecipe(
      "# Todo WebApp\nA task manager built with React, Express, and PostgreSQL.\n",
      "todowebapp",
      ["README.md", "package.json", "src/App.tsx"],
    );
    expect(hasBioinformaticsDomainSignal(spamReport, spamRecipe)).toBe(false);

    const res = checkPublishEligibility({
      report: spamReport,
      recipe: spamRecipe,
      index: EMPTY_INDEX,
    });
    expect(res.eligible).toBe(false);
    expect(res.reason).toBe("domain_not_eligible");
  });

  it("rejects cross-owner fork collisions and marks already-published commits", () => {
    const indexWithOwner: VerifiedIndex = {
      ...EMPTY_INDEX,
      count: 1,
      tools: [
        {
          slug: "repeat-caller",
          name: "RepeatCaller",
          level: "content",
          label: "Runs as documented",
          verdict: "runs",
          instrument: "documented",
          sha: SHA,
          generated: "2026-12-17T10:00:00Z",
          source_repo: "https://github.com/fictional-lab/repeat-caller",
          source_ref: SHA,
          ci_run: null,
          distinct_str_loci: 20,
          distinct_snp_markers: 0,
          total_reads: 1000,
          report: "repeat-caller.json",
          page: "repeat-caller.html",
        },
      ],
    };

    // Exact commit of owner repo -> alreadyPublished
    const exact = checkPublishEligibility({
      report: makeReport(),
      recipe: makeRecipe("# RepeatCaller\nSTR genotyping.\n"),
      index: indexWithOwner,
    });
    expect(exact.eligible).toBe(false);
    expect(exact.alreadyPublished).toBe(true);
    expect(exact.reason).toBe("already_published");

    // Newer commit of SAME owner repo -> eligible!
    const newerSha = "fedcba9876543210fedcba9876543210fedcba98";
    const newer = checkPublishEligibility({
      report: makeReport({
        source: {
          repo: "https://github.com/fictional-lab/repeat-caller",
          ref: newerSha,
          ref_resolved: newerSha,
        },
      }),
      recipe: makeRecipe("# RepeatCaller\nSTR genotyping.\n"),
      index: indexWithOwner,
    });
    expect(newer.eligible).toBe(true);

    // Third-party fork trying to publish onto owner's slug -> rejected
    const fork = checkPublishEligibility({
      report: makeReport({
        source: {
          repo: "https://github.com/someone-else/repeat-caller",
          ref: newerSha,
          ref_resolved: newerSha,
        },
      }),
      recipe: makeRecipe("# RepeatCaller\nSTR genotyping.\n"),
      index: indexWithOwner,
    });
    expect(fork.eligible).toBe(false);
    expect(fork.reason).toBe("card_owned_by_other_repo");
  });

  it("derives non-canonical assay slug suffixes cleanly when recipe slug is trial-*", () => {
    const rep = makeReport({
      tool: { name: "MyTool", version: "0.2" },
      input_contract: { type: "ont-bam-hg38" },
    });
    expect(deriveCatalogueSlug(rep, makeRecipe("STR", "trial-mytool-0123"))).toBe(
      "mytool-ont",
    );
  });
});
