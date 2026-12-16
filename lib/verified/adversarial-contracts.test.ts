import { describe, expect, it } from "vitest";
import { badgeFor, isStrictRuns, unifiedReportBadge } from "./badge";
import { normalizeTrialReport } from "./trial";
import { shaMatches } from "./existing-match";
import { buildReviewerDiagnostic } from "./reviewer-diagnostic";
import { buildConstructiveFeedback } from "./constructive-feedback";
import { deriveReadmeCheck } from "@/components/verified/report/findings";
import { localizeAssistedAdjustment } from "./localize-assisted";
import { localizeBlocker } from "./certificate";
import { buildReadmeTemplate, step1For } from "./step1";
import { needsPlatformSelection } from "@/components/verified/report/platform-selector-card";
import { buildResultInterpretation } from "@/components/verified/report/result-interpretation";
import { buildHumanConclusion } from "@/components/verified/report/human-conclusion";
import enVerified from "@/lib/i18n/locales/en/verified";
import esVerified from "@/lib/i18n/locales/es/verified";
import ptVerified from "@/lib/i18n/locales/pt/verified";
import type { VerifiedAssistedRun, VerifiedReport } from "@/types/verified";

function lookupKey(obj: Record<string, unknown>, dottedKey: string): string {
  const root = ("verified" in obj ? (obj.verified as Record<string, unknown>) : obj);
  const rel = dottedKey.replace(/^verified\./, "");
  let cur: unknown = root;
  for (const part of rel.split(".")) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return dottedKey;
    }
  }
  return typeof cur === "string" ? cur : dottedKey;
}

const tEn = (key: string, params?: Record<string, string>) => {
  let val = lookupKey(enVerified as unknown as Record<string, unknown>, key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      val = val.replaceAll(`{${k}}`, v);
    }
  }
  return val;
};

function syntheticReport(verdictCode: "undetermined" | "fails" | "out_of_scope"): VerifiedReport {
  return {
    schema: "strhub-verified/report/1",
    generated: "2026-12-12T18:00:00Z",
    tool: { name: "novel", version: "0.1.0" },
    source: { repo: "https://github.com/fictional-lab/novel", ref: "a".repeat(40), ref_resolved: "a".repeat(40) },
    environment: { os: ["ubuntu-22.04"], source: "documented" },
    level: "io",
    label: "Synthetic",
    gates: { none: false, available: true, installs: true, runs: true, io: true, content: false },
    verdict: {
      code: verdictCode,
      basis: verdictCode === "out_of_scope" ? "scope" : "repo",
      reason: "Synthetic adversarial verdict test.",
      content_verified: false,
      blockers: [],
      readme_gaps: [],
    },
  } as unknown as VerifiedReport;
}

describe("Adversarial methodological contracts (H4, H6, H8, H9, Stage 3 SHA)", () => {
  it("H6: unifiedReportBadge never upgrades undetermined, fails, or out_of_scope to 'Runs as documented' even when gates.runs && gates.io are true", () => {
    for (const code of ["undetermined", "fails", "out_of_scope"] as const) {
      const report = syntheticReport(code);
      expect(isStrictRuns(report)).toBe(false);

      const coverBadge = unifiedReportBadge(report, null, false, tEn);
      const catalogBadge = badgeFor(
        {
          level: report.level,
          verdict: code,
          errors_reported: false,
          instrument: "documented",
          assisted_runs: false,
        },
        tEn,
      );

      expect(coverBadge.label).not.toBe("Runs as documented");
      expect(coverBadge.tone).not.toBe("green");
      expect(catalogBadge.tone).toBe(coverBadge.tone);
    }

    // Legacy record without verdict still falls back cleanly to gates.runs && gates.io
    expect(
      isStrictRuns({
        verdict: undefined,
        gates: { runs: true, io: true },
      }),
    ).toBe(true);
  });

  it("H4/H6: normalizeTrialReport neutralizes skipped strict runs and inconsistent assisted passes upon JSON load", () => {
    const inconsistentAssisted = normalizeTrialReport({
      ...syntheticReport("fails"),
      gates: { none: false, available: true, installs: false, runs: false, io: false, content: false },
      assisted_run: {
        attempted: true,
        passed: true,
        level: "content",
        content_verified: true,
        gates: { available: true, installs: false, runs: false, io: false, content: false },
        adjustments: [],
      },
    });
    expect(inconsistentAssisted.assisted_run?.passed).toBe(false);
    expect(inconsistentAssisted.assisted_run?.content_verified).toBe(false);

    const skippedStrict = normalizeTrialReport({
      ...syntheticReport("fails"),
      verdict: {
        code: "runs",
        basis: "repo",
        reason: "Synthetic corrupt record.",
        content_verified: false,
        blockers: [],
        readme_gaps: [],
      },
      gates: { none: false, available: true, installs: true, runs: true, io: true, content: false },
      run: { cmd: "novel --bam s.bam", step_outcome: "skipped" },
    } as unknown as VerifiedReport);
    expect(skippedStrict.gates.runs).toBe(false);
    expect(skippedStrict.gates.io).toBe(false);
    expect(skippedStrict.verdict?.code).toBe("undetermined");
    expect(isStrictRuns(skippedStrict)).toBe(false);
  });

  it("Stage 3 independence: missing commit SHA on either side never matches as the current commit", () => {
    const fullSha = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";
    expect(shaMatches(fullSha, "")).toBe(false);
    expect(shaMatches("", fullSha)).toBe(false);
    expect(shaMatches(null, fullSha)).toBe(false);
    expect(shaMatches(fullSha, undefined)).toBe(false);

    const checkCurrentCommitAssociation = (reportSha: string, noteRowSha?: string | null) =>
      Boolean(reportSha && noteRowSha && shaMatches(noteRowSha, reportSha));

    expect(checkCurrentCommitAssociation("", fullSha)).toBe(false);
    expect(checkCurrentCommitAssociation(fullSha, "")).toBe(false);
    expect(checkCurrentCommitAssociation(fullSha, null)).toBe(false);
    expect(checkCurrentCommitAssociation(fullSha, fullSha.slice(0, 8))).toBe(true);
  });

  it("H8: buildReviewerDiagnostic never attributes a Segmentation fault to CLI/config validation", () => {
    const assisted: VerifiedAssistedRun = {
      attempted: true,
      passed: false,
      level: "installs",
      gates: { available: true, installs: true, runs: false, io: false, content: false },
      adjustments: [
        {
          rule_id: "custom_config_diagnostic_run",
          category: "cli_invocation",
          what_failed_strict: "custom",
          adjustment_applied: "ran as written",
          author_fix: "add cli flags",
        },
      ],
      verified_commands: {
        install: ["pip install ."],
        run: "python3 novel.py --config settings.yaml",
      },
    };

    for (const lang of ["en", "es", "pt"] as const) {
      const segfaultRes = buildReviewerDiagnostic(
        assisted,
        "Successfully installed novel-0.1.0",
        "Segmentation fault",
        lang,
      );
      expect(segfaultRes?.installPassed).toBe(true);
      expect(segfaultRes?.findings).toEqual([]);
    }

    // Conversely, when the log genuinely prints an argument validation error, it is reported
    const genuineUsageRes = buildReviewerDiagnostic(
      assisted,
      "Successfully installed novel-0.1.0",
      "usage: novel.py [-h] --config CONFIG --reads BAM\nnovel.py: error: the following arguments are required: --reads",
      "en",
    );
    expect(genuineUsageRes?.findings.map((f) => f.id)).toEqual(["wrapper_or_config_validation"]);
  });

  it("H9: ES and PT translations preserve epistemic certainty without inflating admission or defect-free claims", () => {
    const adjEs = localizeAssistedAdjustment(
      {
        rule_id: "no_copyable_install_block",
        category: "environment",
        what_failed_strict: "No literally copyable installation code block was admitted from README.md.",
        adjustment_applied: "",
        author_fix: "",
      },
      "es",
    );
    const adjPt = localizeAssistedAdjustment(
      {
        rule_id: "no_copyable_install_block",
        category: "environment",
        what_failed_strict: "No literally copyable installation code block was admitted from README.md.",
        adjustment_applied: "",
        author_fix: "",
      },
      "pt",
    );

    expect(adjEs.what_failed_strict).toContain("admitió");
    expect(adjEs.what_failed_strict).not.toContain("encontró");
    expect(adjPt.what_failed_strict).toContain("admitido");
    expect(adjPt.what_failed_strict).not.toContain("encontrado");

    const esDump = JSON.stringify(esVerified);
    const ptDump = JSON.stringify(ptVerified);
    expect(esDump).not.toContain("no presenta fallas");
    expect(ptDump).not.toContain("sem falhas");
  });

  it("H10: pre-execution reports with no command never claim a documented command reads data or mark install fully green", () => {
    const rep = syntheticReport("undetermined");
    rep.level = "available";
    rep.gates = { none: false, available: true, installs: false, runs: false, io: false, content: false };
    rep.run = { cmd: "true  # no command found in the README; nothing to run", step_outcome: "skipped" };
    rep.verdict = {
      code: "undetermined",
      title: "Could not start (missing steps)",
      reason:
        "STRhub could not work out how to install or run this tool from its repository. The repository documentation (README, linked documentation, and build files) does not say enough for a third party to run it.",
      readme_gaps: [
        { item: "command", text: "Example command missing" },
        { item: "input", text: "Input data missing" },
      ],
      blockers: [
        {
          code: "install_not_copyable",
          what: "No repository document shows an installation this profile can transcribe literally.",
          ask_owner: { title: "Install", body: "Please add install commands." },
        },
        {
          code: "no_command",
          what: "The README does not give a complete command-line invocation to run.",
          ask_owner: { title: "Command", body: "Please add an example command." },
        },
      ],
    };
    rep.step1 = {
      code: "cannot_tell",
      headline: "As documented, a third party cannot tell how to run it.",
      body: "Nothing was executed.",
      missing: ["install"],
      missing_text: ["Installation, copyable"],
      guide: "",
    };
    rep.procedure_review = {
      install_ready: false,
      may_say_runs: false,
      installation: { gap: "commit", reason: "No copyable install block." },
      evidence: {
        proposal: {
          input_type: {
            best: null,
            how: "counted",
            signals: { fastq: 3, bam: 1 },
          },
        },
      },
    };
    rep.evidence = [
      { claim: "install_method", kind: "tree", path: "Makefile", url: "https://github.com/fictional-lab/novel/blob/main/Makefile" },
      { claim: "example_data", kind: "tree", path: "examples/s1.fq.gz", url: "https://github.com/fictional-lab/novel/blob/main/examples/s1.fq.gz" },
    ];
    rep.assisted_run = {
      attempted: false,
      evaluated: true,
      passed: false,
      level: "available",
      adjustments: [],
      skip_reason_code: "no_run_command",
      skip_reason: "No concrete command-line invocation was found in the public documentation at this commit.",
      gates: { available: true, installs: false, runs: false, io: false, content: false },
    };

    const fb = buildConstructiveFeedback({ report: rep, t: tEn });
    const ids = fb?.items.map((x) => x.id) ?? [];
    expect(ids).toContain("doc_missing_install");
    expect(ids).toContain("doc_missing_command");
    expect(ids).toContain("doc_input_undetermined");
    expect(ids).not.toContain("doc_platform_undeclared");
    for (const item of fb?.items ?? []) {
      expect(item.observed).not.toContain("The documented command reads sequencing data");
    }

    const rc = deriveReadmeCheck(rep);
    expect(rc?.checks.install.present).toBe(false);
    expect(rc?.checks.install.partial).toBe(true);
    expect(rc?.checks.command.present).toBe(false);
  });

  it("H11: step1For distinguishes installed_cannot_run from unexecuted cannot_tell across EN/ES/PT with clean typography", () => {
    const mkT = (bundle: Record<string, unknown>) => (key: string) => lookupKey(bundle, key);
    const rawStep1 = {
      code: "cannot_tell" as const,
      headline: "As documented, a third party cannot tell how to run it.",
      body: "Nothing was executed.",
      missing: ["input" as const],
      missing_text: ["The declared input"],
      guide: "",
    };

    for (const [lang, bundle] of [
      ["en", enVerified],
      ["es", esVerified],
      ["pt", ptVerified],
    ] as const) {
      const t = mkT(bundle as unknown as Record<string, unknown>);
      const unexecuted = step1For(rawStep1, t, { installPassed: false });
      const installed = step1For(rawStep1, t, { installPassed: true });
      expect(unexecuted?.headline).not.toBe(installed?.headline);
      expect(installed?.body).not.toMatch(/Nothing was executed|No se ejecutó nada|Nada foi executado/);

      const extBlocker = localizeBlocker({ code: "documented_external_download", what: "" }, t);
      expect(extBlocker.length).toBeGreaterThan(20);

      for (const k of [
        "verified.assisted.readmeSuggestionHint",
        "verified.annex.run2ReusedStage1Image",
        "verified.trial.step1.headline.installed_cannot_run",
        "verified.trial.step1.body.installed_cannot_run",
        "verified.engineText.blockers.documented_file_missing.what",
        "verified.engineText.blockers.documented_external_download.what",
        "verified.interp.exitCmdMissingPathBody",
      ]) {
        const val = t(k);
        expect(val, `${lang}:${k}`).not.toBe(k);
        expect(val, `${lang}:${k} em-dash`).not.toContain("—");
        expect(val, `${lang}:${k} ampersand`).not.toContain("&");
      }
    }
  });

  it("H12: buildReadmeTemplate avoids inventing environment.yml/pip/BAM-VCF on non-Python or capillary repos and strips ../ prefixes", () => {
    const fsaTemplate = buildReadmeTemplate({
      tool: { name: "CapillaryTool", version: "1.0" },
      step1: {
        code: "cannot_tell",
        headline: "Cannot tell",
        body: "Nothing was executed.",
        missing: ["command"],
        missing_text: ["One command"],
        guide: "",
      },
      verdict: {
        code: "undetermined",
        title: "Could not start",
        reason: "Missing setup",
        readme_gaps: [
          { item: "install", text: "No install" },
          { item: "command", text: "No command" },
          { item: "input", text: "No input" },
        ],
      },
      evidence: [
        {
          claim: "example_data",
          kind: "tree",
          path: "docs/samples/positive_control.fsa",
          url: "https://github.com/example-org/CapillaryTool/blob/main/docs/samples/positive_control.fsa",
        },
      ],
    });
    expect(fsaTemplate).not.toContain("conda env create -f environment.yml");
    expect(fsaTemplate).not.toContain("pip install .");
    expect(fsaTemplate).not.toContain("sample.vcf");
    expect(fsaTemplate).toContain(".fsa");

    const relCmdTemplate = buildReadmeTemplate({
      tool: { name: "KmerCall", version: "0.6" },
      step1: {
        code: "cannot_tell",
        headline: "Cannot tell",
        body: "Nothing was executed.",
        missing: ["install"],
        missing_text: ["Installation, copyable"],
        guide: "",
      },
      evidence: [
        {
          claim: "run_command",
          kind: "readme",
          path: "docs/test.rst",
          line: 34,
          url: "https://github.com/example-org/KmerCall/blob/main/docs/test.rst#L34",
          text: "../kmercall call -o single/demo demo.bam single/demo.bin",
        },
      ],
    });
    expect(relCmdTemplate).not.toContain("pip install .");
    expect(relCmdTemplate).not.toContain("../kmercall");
    expect(relCmdTemplate).toContain("./kmercall call");
  });

  it("H13: primary binary exit 127 suppresses contradictory environment.yml sufficiency claim", () => {
    const rep = syntheticReport("undetermined");
    rep.assisted_run = {
      attempted: true,
      evaluated: true,
      passed: false,
      level: "installs",
      gates: { available: true, installs: true, runs: false, io: false, content: false },
      adjustments: [
        {
          rule_id: "standard_manifest_in_root",
          category: "environment",
          what_failed_strict: "No literally copyable installation code block was admitted from README.md.",
          adjustment_applied: "Built Conda environment directly from root `environment.yml` shipped in the commit.",
          author_fix: "Add a copyable installation block to README.md:\n`conda env create -n tool -f environment.yml && conda activate tool`.",
        },
      ],
      verified_commands: {
        install: ["conda env create --name strhub_assisted --file=environment.yml"],
        run: "../kmercall call -o out /data/in/input.bam out.bin",
      },
    };
    const runLog = "/bin/bash: line 1: ../kmercall: No such file or directory\n\n[exit 127]\n";
    const diag = buildReviewerDiagnostic(rep.assisted_run!, "", runLog, "en");
    expect(diag?.primaryBinaryMissing).toBe(true);

    const fb = buildConstructiveFeedback({
      report: rep,
      buildLogText: "",
      runLogText: runLog,
      t: tEn,
      language: "en",
    });
    const ids = fb.items.map((i) => i.id);
    expect(ids).toContain("rev_missing_invoked_executable");
    expect(ids).not.toContain("adj_standard_manifest_in_root");
  });

  it("H14: non-shell R library expressions suppress PlatformSelectorCard and Bash snippet injection", () => {
    const rep = syntheticReport("undetermined");
    rep.assisted_run = {
      attempted: false,
      evaluated: true,
      passed: false,
      level: "none",
      gates: { available: false, installs: false, runs: false, io: false, content: false },
      adjustments: [],
      skip_reason_code: "platform_undeclared",
      skip_reason: "Automated Run 2 was evaluated and paused because the sequencing platform is undeclared.",
    };
    rep.evidence = [
      {
        claim: "run_command",
        kind: "doc",
        path: "doc/scoring.Rmd",
        line: 42,
        url: "https://github.com/fictional-lab/novel/blob/main/doc/scoring.Rmd#L42",
        text: "str_score <- read_score (",
      },
    ];
    expect(needsPlatformSelection(rep)).toBe(false);

    const tmpl = buildReadmeTemplate(rep);
    expect(tmpl).not.toContain("str_score <- read_score (");
    expect(tmpl).toContain("# TODO: one concrete command");
  });

  it("H15: FAILED_AMBIGUOUS_CLI renders CLI mapping boundary instead of GPU/GUI/license claims", () => {
    const rep = syntheticReport("out_of_scope");
    rep.gates = { none: false, available: true, installs: true, runs: false, io: false, content: false };
    rep.verdict = {
      code: "out_of_scope",
      basis: "scope",
      status_code: "FAILED_AMBIGUOUS_CLI",
      title: "Outside automated scope",
      reason: "Multiple read inputs cannot be mapped to a single shared sample.",
    };
    rep.step1 = {
      code: "ours",
      headline: "Outside STRhub's scope",
      body: "Outside scope.",
      missing: [],
      missing_text: [],
      guide: "",
    };

    const interp = buildResultInterpretation(rep, "", tEn);
    expect(interp[0].body).toContain("Multiple read inputs cannot be mapped to a single shared sample");
    expect(interp[0].body).not.toContain("GPU");
    expect(interp[0].body).not.toContain("graphical interface");

    const concl = buildHumanConclusion(rep, false, tEn);
    expect(concl.items[0].body).toContain("installed cleanly");
    expect(concl.items[0].body).toContain("mapped unambiguously");
    expect(concl.items[0].body).not.toContain("special hardware");
  });

  it("H16: unifiedReportBadge separates missing docs/synopses, CLI mapping pauses, and genuine scope boundaries", () => {
    // 1) Pre-fix or synopsis/missing-install record must NOT show Outside automated scope
    const synRep = syntheticReport("undetermined");
    synRep.verdict = {
      code: "undetermined",
      basis: "scope",
      title: "Could not be determined",
      reason: "No repository document shows an installation this profile can transcribe literally; no missing step, dependency or choice was supplied by STRhub.",
    };
    synRep.step1 = {
      code: "ours",
      headline: "Old ours",
      body: "Old body",
      missing: [],
      missing_text: [],
      guide: "",
    };
    synRep.assisted_run = {
      attempted: false,
      evaluated: true,
      passed: false,
      level: "none",
      gates: { available: true, installs: false, runs: false, io: false, content: false },
      adjustments: [],
      skip_reason_code: "unresolved_placeholders",
      skip_reason: "Documented command still carries values to fill in (`<command>`).",
    };
    expect(unifiedReportBadge(synRep, null, false, tEn)).toEqual({
      label: "Could not start (missing steps)",
      tone: "red",
    });

    // 2) Concrete CLI flag collision -> Automated CLI mapping paused (grey), NOT Outside automated scope
    const cliRep = syntheticReport("undetermined");
    cliRep.gates = { none: false, available: true, installs: true, runs: false, io: false, content: false };
    cliRep.verdict = {
      code: "undetermined",
      basis: "scope",
      status_code: "FAILED_AMBIGUOUS_CLI",
      title: "Could not be determined",
      reason: "Multiple read inputs cannot be mapped to a single shared sample.",
    };
    cliRep.step1 = {
      code: "ours",
      headline: "Stopped.",
      body: "The limitation is ours.",
      missing: [],
      missing_text: [],
      guide: "",
    };
    expect(unifiedReportBadge(cliRep, null, false, tEn)).toEqual({
      label: "Automated CLI mapping paused",
      tone: "grey",
    });

    // 3) Genuine unsupported modality (FAST5 signal) -> Outside automated scope (grey)
    const fast5Rep = syntheticReport("undetermined");
    fast5Rep.verdict = {
      code: "undetermined",
      basis: "recipe",
      title: "Could not be determined",
      reason: "STRhub holds no reference sample of the kind this procedure reads.",
    };
    fast5Rep.step1 = {
      code: "ours",
      headline: "Scope.",
      body: "The limitation is ours.",
      missing: [],
      missing_text: [],
      guide: "",
    };
    fast5Rep.procedure_review = {
      blocker: "missing_input",
      evidence: { proposal: { input_type: { best: null, unsupported: { kinds: ["signal"] } } } },
    };
    fast5Rep.assisted_run = {
      attempted: false,
      evaluated: true,
      passed: false,
      level: "none",
      gates: { available: true, installs: false, runs: false, io: false, content: false },
      adjustments: [],
      skip_reason_code: "unsupported_input_type",
      skip_reason: "No public single-sample reference dataset is registered for raw nanopore signal data (FAST5/POD5).",
    };
    expect(unifiedReportBadge(fast5Rep, null, false, tEn)).toEqual({
      label: "Outside automated scope",
      tone: "grey",
    });
    const interpFast5 = buildResultInterpretation(fast5Rep, "", tEn);
    expect(interpFast5[0].body).toContain("FAST5/POD5");
    expect(interpFast5[0].body).not.toContain("GPU hardware");
  });

  it("H17: interactive R libraries and capillary (.fsa/.hid) tools render Outside automated scope with FSI Genetics scope alignment", () => {
    // 1) Interactive R library package (both new non_cli_library and cached R expression reports)
    const rLibRep = syntheticReport("undetermined");
    rLibRep.gates = { none: false, available: true, installs: false, runs: false, io: false, content: false };
    rLibRep.input_contract = {};
    rLibRep.verdict = {
      code: "undetermined",
      basis: "readme",
      title: "Could not be determined",
      reason: "STRhub could not work out how to install or run this tool from its repository.",
    };
    rLibRep.step1 = {
      code: "cannot_tell",
      headline: "Cannot tell",
      body: "Nothing was executed.",
      missing: ["install"],
      missing_text: ["Installation, copyable"],
      guide: "",
    };
    rLibRep.assisted_run = {
      attempted: false,
      evaluated: true,
      passed: false,
      level: "none",
      gates: { available: true, installs: false, runs: false, io: false, content: false },
      adjustments: [],
      skip_reason_code: "platform_undeclared",
      skip_reason: "Sequencing platform undeclared.",
    };
    rLibRep.evidence = [
      {
        claim: "run_command",
        kind: "doc",
        path: "vignettes/ex_scoring.Rmd",
        line: 30,
        url: "https://github.com/fictional-lab/rpkg/blob/main/vignettes/ex_scoring.Rmd#L30",
        text: "score_obj <- read_score (",
      },
    ];
    expect(unifiedReportBadge(rLibRep, null, false, tEn)).toEqual({
      label: "Outside automated scope",
      tone: "grey",
    });
    const interpRLib = buildResultInterpretation(rLibRep, "", tEn);
    expect(interpRLib[0].body).toContain("interactive library");
    const fbRLib = buildConstructiveFeedback({ report: rLibRep, t: tEn, language: "en" });
    expect(fbRLib.tone).toBe("scope");
    expect(fbRLib.items).toEqual([]);

    // Also recognizes spaced `=` R function-call assignments from RMarkdown vignettes
    const rEqRep = {
      ...rLibRep,
      evidence: [
        { claim: "install_method", kind: "tree", path: "DESCRIPTION", url: "", text: "r" },
        {
          claim: "run_command",
          kind: "doc",
          path: "doc/tutorial.Rmd",
          line: 18,
          url: "",
          text: "resObj = inferProfile(evidData, popFreq, refData)",
        },
      ],
    } as VerifiedReport;
    expect(unifiedReportBadge(rEqRep, null, false, tEn)).toEqual({
      label: "Outside automated scope",
      tone: "grey",
    });

    // 2) Capillary electrophoresis (.fsa/.hid) repository (both new unsupported.kinds=['fsa'] and cached example_data .fsa)
    const fsaRep = syntheticReport("undetermined");
    fsaRep.gates = { none: false, available: true, installs: false, runs: false, io: false, content: false };
    fsaRep.input_contract = {};
    fsaRep.verdict = {
      code: "undetermined",
      basis: "readme",
      title: "Could not be determined",
      reason: "No runnable command.",
    };
    fsaRep.step1 = {
      code: "cannot_tell",
      headline: "Cannot tell",
      body: "Nothing was executed.",
      missing: ["install", "command"],
      missing_text: ["Installation, copyable", "One command"],
      guide: "",
    };
    fsaRep.assisted_run = {
      attempted: false,
      evaluated: true,
      passed: false,
      level: "none",
      gates: { available: true, installs: false, runs: false, io: false, content: false },
      adjustments: [],
      skip_reason_code: "no_run_command",
      skip_reason: "No command found.",
    };
    fsaRep.evidence = [
      {
        claim: "example_data",
        kind: "tree",
        path: "samples/ladder_control.fsa",
        url: "https://github.com/fictional-lab/ce-tool/blob/main/samples/ladder_control.fsa",
      },
    ];
    expect(unifiedReportBadge(fsaRep, null, false, tEn)).toEqual({
      label: "Outside automated scope",
      tone: "grey",
    });
    const interpFsa = buildResultInterpretation(fsaRep, "", tEn);
    expect(interpFsa[0].body).toContain("capillary electrophoresis");
    const fbFsa = buildConstructiveFeedback({ report: fsaRep, t: tEn, language: "en" });
    expect(fbFsa.tone).toBe("scope");
    expect(fbFsa.items).toEqual([]);

    // 3) Locale parity and typography guardrails (zero em-dashes, zero ampersands) across EN, ES, PT
    for (const dict of [enVerified, esVerified, ptVerified]) {
      const scopeNote = lookupKey(dict as unknown as Record<string, unknown>, "verified.trial.manualReview.scopeNote");
      const scopeExec = lookupKey(dict as unknown as Record<string, unknown>, "verified.certificate.text.scopeExec");
      const skipNonCli = lookupKey(dict as unknown as Record<string, unknown>, "verified.assisted.skip_non_cli_library");
      const capBody = lookupKey(dict as unknown as Record<string, unknown>, "verified.interp.notExecutedCapillaryBody");
      const lim3 = lookupKey(dict as unknown as Record<string, unknown>, "verified.certificate.limitationItems.item3");
      const lim5 = lookupKey(dict as unknown as Record<string, unknown>, "verified.certificate.limitationItems.item5");
      const lim6 = lookupKey(dict as unknown as Record<string, unknown>, "verified.certificate.limitationItems.item6");
      const limNotExec = lookupKey(dict as unknown as Record<string, unknown>, "verified.certificate.limitationItems.itemNotExecuted");
      for (const s of [scopeNote, scopeExec, skipNonCli, capBody, lim3, lim5, lim6, limNotExec]) {
        expect(s).not.toContain("verified.");
        expect(s).not.toContain("—");
        expect(s).not.toContain("&");
      }
      expect(lim3.toLowerCase()).toContain("benchmarking");
      expect(scopeNote).toMatch(/MPS\/NGS/);
      expect(scopeNote).toMatch(/\.fsa\/\.hid/);
    }
  });
});
