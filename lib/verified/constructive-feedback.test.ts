import { describe, expect, it } from "vitest";
import en from "@/lib/i18n/locales/en/verified";
import es from "@/lib/i18n/locales/es/verified";
import { hasUndeterminedInputGap, unifiedReportBadge } from "./badge";
import { buildConstructiveFeedback } from "./constructive-feedback";
import type { VerifiedReport } from "@/types/verified";

type Tree = { [key: string]: string | Tree };

function makeTranslator(dict: Tree) {
  return (key: string, vars?: Record<string, string>): string => {
    const parts = key.split(".");
    let cur: string | Tree | undefined = dict;
    for (const p of parts) {
      if (!cur || typeof cur === "string") {
        cur = undefined;
        break;
      }
      cur = cur[p];
    }
    if (typeof cur !== "string") return key;
    if (!vars) return cur;
    return cur.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);
  };
}

const tEn = makeTranslator(en as unknown as Tree);
const tEs = makeTranslator(es as unknown as Tree);

function baseFictionalReport(overrides: Partial<VerifiedReport>): VerifiedReport {
  return {
    schema: "strhub-verified/report/1",
    generated: "2026-12-09T12:00:00Z",
    tool: { name: "MotifForge", version: "1.0.0" },
    source: {
      repo: "https://github.com/example-lab/MotifForge",
      ref: "a".repeat(40),
      ref_resolved: "a".repeat(40),
    },
    environment: { os: ["ubuntu-22.04"], source: "generated" },
    level: "available",
    gates: {
      none: true,
      available: true,
      installs: false,
      runs: false,
      io: false,
      content: false,
    },
    verdict: {
      code: "undetermined",
      title: "Could not be determined",
      basis: "readme",
      reason: "No repository document shows an installation this profile can transcribe literally.",
    },
    ...overrides,
  } as VerifiedReport;
}

describe("buildConstructiveFeedback", () => {
  it("recognizes clean Level 1 reproduction positively without inventing flaws", () => {
    const report = baseFictionalReport({
      level: "content",
      gates: { none: true, available: true, installs: true, runs: true, io: true, content: true },
      verdict: {
        code: "runs",
        title: "Runs as documented",
        basis: "gates",
        reason: "Installed and produced valid output.",
      },
    });
    const res = buildConstructiveFeedback({ report, t: tEn, language: "en" });
    expect(res.tone).toBe("positive");
    expect(res.items).toEqual([]);
    expect(res.honestBoundaryNote).toBeUndefined();
    expect(res.headline).toContain("ready for clean-environment reproduction");
  });

  it("affirms zero defect and suggests no changes on automated scope boundaries", () => {
    const report = baseFictionalReport({
      step1: {
        code: "ours",
        headline: "STRhub could not attempt the documented run.",
        body: "Scope boundary.",
        missing: [],
        missing_text: [],
        guide: "docs/GUIA-PASO-1.md",
      },
      assisted_run: {
        attempted: false,
        evaluated: true,
        passed: false,
        level: "available",
        gates: { available: true, installs: false, runs: false, io: false, content: false },
        adjustments: [],
        skip_reason_code: "unsupported_input_type",
        skip_reason: "No single-sample dataset registered for raw signal files.",
      },
    });
    const res = buildConstructiveFeedback({ report, t: tEs, language: "es" });
    expect(res.tone).toBe("scope");
    expect(res.items).toEqual([]);
    expect(res.lead).toContain("STRhub no sugiere cambios al repositorio");
  });

  it("translates Level 2 structural adjustments into collaborative documentation upgrades", () => {
    const report = baseFictionalReport({
      verdict: {
        code: "fails",
        title: "Build failed",
        basis: "gates",
        reason: "The environment did not build.",
      },
      assisted_run: {
        attempted: true,
        evaluated: true,
        passed: true,
        level: "content",
        gates: { available: true, installs: true, runs: true, io: true, content: true },
        adjustments: [
          {
            rule_id: "ssh_git_url_in_build",
            category: "environment",
            what_failed_strict:
              "Build file (`.gitmodules`) clones public dependencies via `git@github.com:` SSH URLs.",
            adjustment_applied: "Configured HTTPS Git URL rewrite.",
            author_fix:
              "Replace `git@github.com:` with `https://github.com/` in `.gitmodules`.",
          },
        ],
      },
    });
    const res = buildConstructiveFeedback({ report, t: tEn, language: "en" });
    expect(res.tone).toBe("constructive");
    expect(res.items).toHaveLength(1);
    expect(res.items[0].suggestion).toContain("https://github.com/");
    expect(res.honestBoundaryNote).toBeUndefined();
  });

  it("surfaces named unresolved placeholders and missing installation blocks constructively", () => {
    const report = baseFictionalReport({
      step1: {
        code: "cannot_tell",
        headline: "Missing steps",
        body: "Missing install",
        missing: ["install"],
        missing_text: ["Installation, copyable"],
        guide: "docs/GUIA-PASO-1.md",
      },
      assisted_run: {
        attempted: false,
        evaluated: true,
        passed: false,
        level: "available",
        gates: { available: true, installs: false, runs: false, io: false, content: false },
        adjustments: [],
        skip_reason_code: "unresolved_placeholders",
        skip_reason:
          "Automated Run 2 was evaluated, and the documented command still carries values to fill in (`panelProfileCfg`, `path/to/targets.tsv`) that cannot be supplied without inventing them.",
      },
    });
    const res = buildConstructiveFeedback({ report, t: tEn, language: "en" });
    expect(res.tone).toBe("constructive");
    expect(res.items.map((i) => i.id)).toEqual([
      "doc_missing_install",
      "doc_unresolved_placeholders",
    ]);
    expect(res.items[1].observed).toContain("`panelProfileCfg`");
    expect(res.items[1].suggestion).toContain("`panelProfileCfg`");
  });

  it("diagnoses POSIX exit 127 relative-path missing executable after clean environment build", () => {
    const report = baseFictionalReport({
      assisted_run: {
        attempted: true,
        evaluated: true,
        passed: false,
        level: "installs",
        gates: { available: true, installs: true, runs: false, io: false, content: false },
        adjustments: [
          {
            rule_id: "standard_manifest_in_root",
            category: "environment",
            what_failed_strict: "No copyable installation block in README.md.",
            adjustment_applied: "Built Conda environment from root `environment.yml`.",
            author_fix: "Add a copyable Conda install block to README.md.",
          },
        ],
        verified_commands: {
          install: ["conda env create --name strhub_assisted --file=environment.yml"],
          run: "../bin/pulsecaller call --reads /data/in/input.bam --out out.vcf",
        },
      },
    });
    const runLog =
      "$ ../bin/pulsecaller call --reads /data/in/input.bam --out out.vcf\n/bin/bash: line 1: ../bin/pulsecaller: No such file or directory\n[exit 127]\n";
    const res = buildConstructiveFeedback({
      report,
      runLogText: runLog,
      t: tEs,
      language: "es",
    });
    expect(res.tone).toBe("constructive");
    expect(res.items.map((i) => i.id)).toContain("rev_missing_invoked_executable");
    const exeItem = res.items.find((i) => i.id === "rev_missing_invoked_executable");
    expect(exeItem?.observed).toContain("`../bin/pulsecaller`");
    expect(exeItem?.suggestion).toContain("`pulsecaller`");
    expect(res.honestBoundaryNote).toBeUndefined();
  });

  it("admits honestly when an opaque failure exposes no specific log pattern rather than guessing", () => {
    const report = baseFictionalReport({
      verdict: {
        code: "fails",
        title: "Build failed",
        basis: "gates",
        reason: "The environment did not build.",
      },
      assisted_run: {
        attempted: true,
        evaluated: true,
        passed: false,
        level: "available",
        gates: { available: true, installs: false, runs: false, io: false, content: false },
        adjustments: [],
      },
    });
    const res = buildConstructiveFeedback({
      report,
      buildLogText: "Subproject step exited with status 2\n[exit 1]\n",
      t: tEn,
      language: "en",
    });
    expect(res.tone).toBe("constructive");
    expect(res.items).toEqual([]);
    expect(res.honestBoundaryNote).toContain("Rather than guessing a fix");
  });

  it("distinguishes an undeclared input format (documentation gap) from a declared unsupported input modality (scope boundary)", () => {
    const undeclaredReport = baseFictionalReport({
      input_contract: {},
      verdict: {
        code: "undetermined",
        title: "Could not be determined",
        basis: "recipe",
        reason: "No reference sample staged.",
        readme_gaps: [{ item: "input", text: "Input data format not stated." }],
      },
      step1: {
        code: "ours",
        headline: "Scope notice",
        body: "Scope body",
        missing: [],
        missing_text: [],
        guide: "docs/GUIA-PASO-1.md",
      },
      procedure_review: {
        install_ready: false,
        may_say_runs: false,
        blocker: "missing_input",
        installation: { ready: false, gap: "commit" },
        evidence: {
          proposal: {
            input_type: { best: null, unsupported: null },
          },
        },
      },
      assisted_run: {
        attempted: false,
        evaluated: true,
        passed: false,
        level: "available",
        gates: { available: true, installs: false, runs: false, io: false, content: false },
        adjustments: [],
        skip_reason_code: "unsupported_input_type",
        skip_reason: "Prior skip text",
      },
    });

    expect(hasUndeterminedInputGap(undeclaredReport)).toBe(true);
    const badgeUndeclared = unifiedReportBadge(undeclaredReport, null, false, tEn);
    expect(badgeUndeclared.tone).toBe("red");
    const fbUndeclared = buildConstructiveFeedback({
      report: undeclaredReport,
      t: tEn,
      language: "en",
    });
    expect(fbUndeclared.tone).toBe("constructive");
    expect(fbUndeclared.items.map((i) => i.id)).toEqual([
      "doc_missing_install",
      "doc_input_undetermined",
    ]);

    const declaredUnsupportedReport = baseFictionalReport({
      input_contract: {},
      verdict: {
        code: "undetermined",
        title: "Could not be determined",
        basis: "recipe",
        reason: "Raw signal archive required.",
        readme_gaps: [],
      },
      step1: {
        code: "ours",
        headline: "Scope boundary",
        body: "Limitation is ours.",
        missing: [],
        missing_text: [],
        guide: "docs/GUIA-PASO-1.md",
      },
      procedure_review: {
        install_ready: false,
        may_say_runs: false,
        blocker: "missing_input",
        evidence: {
          proposal: {
            input_type: { best: null, unsupported: { kinds: ["signal"], platform: "ont" } },
          },
        },
      },
      assisted_run: {
        attempted: false,
        evaluated: true,
        passed: false,
        level: "available",
        gates: { available: true, installs: false, runs: false, io: false, content: false },
        adjustments: [],
        skip_reason_code: "unsupported_input_type",
        skip_reason: "No public single-sample reference dataset is registered for raw signal data (FAST5/POD5).",
      },
    });

    expect(hasUndeterminedInputGap(declaredUnsupportedReport)).toBe(false);
    const badgeScope = unifiedReportBadge(declaredUnsupportedReport, null, false, tEn);
    expect(badgeScope.tone).toBe("grey");
    const fbScope = buildConstructiveFeedback({
      report: declaredUnsupportedReport,
      t: tEn,
      language: "en",
    });
    expect(fbScope.tone).toBe("scope");
    expect(fbScope.items).toEqual([]);
  });
});
