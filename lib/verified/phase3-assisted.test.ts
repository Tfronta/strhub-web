import { describe, expect, it } from "vitest";
import en from "@/lib/i18n/locales/en/verified";
import es from "@/lib/i18n/locales/es/verified";
import pt from "@/lib/i18n/locales/pt/verified";
import { buildHumanConclusion } from "@/components/verified/report/human-conclusion";
import { describeStep1Outcome } from "@/components/verified/report/cover";
import { needsPlatformSelection } from "@/components/verified/report/platform-selector-card";
import { buildResultInterpretation } from "@/components/verified/report/result-interpretation";
import type { VerifiedReport } from "@/types/verified";
import { badgeFor, unifiedReportBadge } from "./badge";
import { certificateOf, localizeNeededItem, localizeRecommendationItem } from "./certificate";
import { localizeAssistedAdjustment, localizeManualStepLine } from "./localize-assisted";
import { isTrialFileName, LOG_LEGS } from "./log-files";
import {
  classifyAuto,
  matchesCatalogFilter,
  rankToolGroup,
} from "./status-summary";

type Dict = Record<string, unknown>;

function makeT(localeObj: Dict) {
  return (key: string, params?: Record<string, string>): string => {
    const parts = key.split(".");
    let cur: unknown = localeObj;
    for (const part of parts) {
      if (cur && typeof cur === "object" && part in (cur as Dict)) {
        cur = (cur as Dict)[part];
      } else {
        return key;
      }
    }
    if (typeof cur !== "string") return key;
    let out = cur;
    for (const [k, v] of Object.entries(params ?? {})) {
      out = out.replaceAll(`{${k}}`, v);
    }
    return out;
  };
}

describe("Phase 3 — Assisted track ('Corre con ajustes') & canonical report", () => {
  const tEs = makeT(es as unknown as Dict);
  const tEn = makeT(en as unknown as Dict);
  const tPt = makeT(pt as unknown as Dict);

  it("renders 'Corre con ajustes' / 'Runs with adjustments' / 'Executa com ajustes' in amber when assisted_runs is true", () => {
    expect(
      badgeFor(
        { level: "installs", verdict: "undetermined", assisted_runs: true },
        tEs,
      ),
    ).toEqual({ label: "Corre con ajustes", tone: "amber" });

    expect(
      badgeFor(
        { level: "available", verdict: "fails", assisted_runs: true },
        tEn,
      ),
    ).toEqual({ label: "Runs with adjustments", tone: "amber" });

    expect(
      badgeFor(
        { level: "installs", verdict: "undetermined", assisted_runs: true },
        tPt,
      ),
    ).toEqual({ label: "Executa com ajustes", tone: "amber" });

    // Literal Track 1 pass always keeps green 'Corre según su documentación'
    expect(
      badgeFor({ level: "content", verdict: "runs", assisted_runs: true }, tEs),
    ).toEqual({ label: "Corre según su documentación", tone: "green" });
  });

  it("classifies, ranks, and filters assisted runs between literal auto pass and manual pass", () => {
    const autoClean = { level: "content" as const, verdict: "runs" };
    const autoAdjusted = {
      level: "installs" as const,
      verdict: "undetermined",
      assisted_runs: true,
      assisted_level: "content" as const,
    };
    const manualPass = {
      level: "content" as const,
      verdict: "runs",
      instrument: "curated" as const,
    };
    const autoFail = { level: "available" as const, verdict: "fails" };

    expect(classifyAuto(autoAdjusted)).toEqual({
      kind: "pass_adjusted",
      gatesPassed: 5,
    });

    expect(rankToolGroup(autoClean, null)).toBeGreaterThan(
      rankToolGroup(autoAdjusted, null),
    );
    expect(rankToolGroup(autoAdjusted, null)).toBeGreaterThan(
      rankToolGroup({ level: "available", verdict: "undetermined" }, manualPass),
    );
    expect(
      rankToolGroup({ level: "available", verdict: "undetermined" }, manualPass),
    ).toBeGreaterThan(rankToolGroup(autoFail, null));

    expect(matchesCatalogFilter("verified", autoAdjusted, null)).toBe(true);
    expect(matchesCatalogFilter("assisted", autoAdjusted, null)).toBe(true);
    expect(matchesCatalogFilter("auto", autoAdjusted, null)).toBe(false);
    expect(matchesCatalogFilter("undetermined", autoAdjusted, null)).toBe(false);
  });

  it("exposes assisted-build and assisted-external log & terminal files", () => {
    expect(LOG_LEGS).toContain("assisted-build");
    expect(LOG_LEGS).toContain("assisted-external");
    expect(isTrialFileName("log-assisted-build")).toBe(true);
    expect(isTrialFileName("terminal-assisted-external")).toBe(true);
  });

  it("localizes the assisted conclusion item across ES, EN, and PT", () => {
    const mockReport: VerifiedReport = {
      schema: "strhub-verified/1",
      tool: { name: "straglr", version: "v1.5.5" },
      source: { repo: "https://github.com/bcgsc/straglr", ref_resolved: "edfa209" },
      environment: { source: "documented", os: ["ubuntu-22.04"] },
      generated: "2026-11-26T12:00:00Z",
      gates: {
        none: false,
        available: true,
        installs: true,
        runs: false,
        io: false,
        content: false,
      },
      level: "installs",
      verdict: {
        code: "undetermined",
        title: "Could not be determined",
        reason: "This evaluator cannot establish that the cited command reads the declared reference input; no config or input list was rewritten to make it do so.",
      },
      procedure_validation: {
        schema: "strhub-procedure-evidence/1",
        valid: true,
        reason: "ok",
      },
      procedure_review: { install_ready: true, may_say_runs: false },
      certificate: {
        schema: "strhub-verified/certificate/1",
        label: "Runs with adjustments",
        reached: "Installs",
        summary: {
          purpose: "Evaluate execution",
          result: "Runs with adjustments",
          reached: "Installs, 2/5 gates passed",
          scope: "Execution",
          not_evaluated: [],
        },
        conclusion: [
          { title: "Procedure not established", body: "Not established." },
          {
            title: "Automated verification with adjustments",
            body: "Assisted track ran.",
          },
        ],
        out_of_scope: [],
        limitations: [],
        scope: { statement: "s", not: "n", disclaimer: "d" },
      },
      assisted_run: {
        attempted: true,
        passed: true,
        level: "content",
        content_verified: true,
        gates: {
          available: true,
          installs: true,
          runs: true,
          io: true,
          content: true,
        },
        adjustments: [
          {
            rule_id: "positional_reads_arg",
            category: "cli_invocation",
            what_failed_strict: "Positional BAM",
            adjustment_applied: "Bound sample.mm2.bam -> /data/in/input.bam",
            author_fix: "Document --bam flag or ship sample",
          },
        ],
      },
      scope: "Execution scope",
    };

    const certEs = certificateOf(mockReport, "Corre con ajustes", tEs, "es");
    expect(
      certEs.conclusion.some(
        (c) => c.title === "Verificación automática con ajustes",
      ),
    ).toBe(true);
  });

  it("contains zero leaked /app:ro, em-dashes, or arrow glyphs in assisted & annex locales and localizes Run 2 needed_beyond_repo", () => {
    for (const loc of [es, en, pt]) {
      const v = (loc as unknown as { verified: { assisted: Record<string, string>; annex: Record<string, string> } }).verified;
      for (const str of [...Object.values(v.assisted), ...Object.values(v.annex)]) {
        expect(str.toLowerCase()).not.toContain("/app:ro");
        expect(str).not.toContain("—");
        expect(str).not.toContain("↓");
        expect(str).not.toContain("→");
        expect(str).not.toContain("->");
      }
    }

    const assistedDataItem =
      "Test data: no sample from the repository was used; STRhub executed the assisted verification run using its public reference sample.";
    const assistedEnvItem =
      "Base environment and assisted adjustments: STRhub ran the assisted verification on Ubuntu 22.04 with Ubuntu build packages (cmake, autoconf, zlib1g-dev). Unpinned system and package versions can vary over time.";

    expect(localizeNeededItem(assistedDataItem, tEs)).toContain(
      "STRhub ejecutó la verificación con su muestra pública de referencia",
    );
    expect(localizeNeededItem(assistedEnvItem, tEs)).toContain(
      "Entorno base y paquetes adicionales aplicados en la corrida 2",
    );
    expect(localizeNeededItem(assistedEnvItem, tEn)).toContain(
      "Base environment and Run 2 adjustments",
    );
    expect(localizeNeededItem(assistedEnvItem, tPt)).toContain(
      "Ambiente base e ajustes da Execução 2",
    );
  });

  it("builds a short, everyday-language 4-topic conclusion free of git/Docker/CLI jargon in ES, EN, and PT", () => {
    const bannedWords = [
      "git",
      "commit",
      "sha",
      "docker",
      "container",
      "contenedor",
      "contêiner",
      "cli",
      "readme",
      "vcf",
      "bam",
    ];
    const bannedTokens = ["/app:ro", "—", "->", "→"];
    for (const loc of [es, en, pt]) {
      const hc = (loc as unknown as { verified: { humanConclusion: Record<string, string> } }).verified
        .humanConclusion;
      for (const [k, val] of Object.entries(hc)) {
        const lower = val.toLowerCase();
        for (const word of bannedWords) {
          expect(new RegExp(`(^|[^a-záéíóúâêôãõç])${word}($|[^a-záéíóúâêôãõç])`, "i").test(lower), `${k} (${word}): ${val}`).toBe(false);
        }
        for (const tok of bannedTokens) {
          expect(lower, `${k}: ${val}`).not.toContain(tok);
        }
      }
    }

    const adjustedReport: VerifiedReport = {
      schema: "strhub-verified/1",
      tool: { name: "LongTR", version: "v1.2" },
      source: { repo: "https://github.com/gymrek-lab/LongTR", ref_resolved: "2be6cf5" },
      environment: { source: "documented", os: ["ubuntu-22.04"] },
      generated: "2026-11-26T12:00:00Z",
      gates: {
        none: false,
        available: true,
        installs: false,
        runs: false,
        io: false,
        content: false,
      },
      level: "available",
      verdict: { code: "fails", title: "Fails", reason: "Build failed." },
      assisted_run: {
        attempted: true,
        passed: true,
        level: "content",
        adjustments: [],
        gates: {
          available: true,
          installs: true,
          runs: true,
          io: true,
          content: true,
        },
      },
      scope: "Execution scope",
    };

    const resEs = buildHumanConclusion(adjustedReport, false, tEs);
    expect(resEs.items).toHaveLength(4);
    expect("lead" in resEs).toBe(false);
    expect(resEs.items[0].title).toBe("¿El programa funciona?");
    expect(resEs.items[0].body).toContain("funciona de inicio a fin");
    expect(resEs.items[1].body).toContain("Sección 2");
    expect(resEs.items[2].body).toContain("muestra pública independiente");
    expect(resEs.items[3].title).toBe("¿Qué NO evalúa este informe?");

    // Reference genome localization omits internal container mount path /data/ref/hg38.fa
    const refGenomeLegacy =
      "A reference genome (GRCh38 / hg38): the command names one, and STRhub mounted the public copy at /data/ref/hg38.fa.";
    const refGenomeNew =
      "A reference genome (GRCh38 / hg38): the command names one, and STRhub supplied the public reference copy.";
    expect(localizeNeededItem(refGenomeLegacy, tEs)).not.toContain("/data/ref");
    expect(localizeNeededItem(refGenomeNew, tEs)).toContain("GRCh38 / hg38");
    expect(localizeNeededItem(refGenomeNew, tEs)).not.toContain("/data/ref");

    // Step 2 diagnostic skip reasons localize cleanly across ES, EN, and PT when evaluated && !attempted
    for (const tFn of [tEs, tEn, tPt]) {
      expect(tFn("verified.assisted.notExecutableTitle")).not.toContain("verified.assisted.");
      expect(tFn("verified.assisted.dualStep2NotExecutable")).not.toContain("verified.assisted.");
      expect(tFn("verified.assisted.skip_unresolved_placeholders")).toContain("path/to/");
      expect(tFn("verified.assisted.skip_custom_input_layout")).not.toContain("verified.assisted.");
      expect(tFn("verified.trial.manualReview.nextStepsHeading")).not.toContain("verified.trial.");
      expect(tFn("verified.certificate.section.howToInterpret")).not.toContain("verified.certificate.");
      expect(tFn("verified.certificate.section.scopeDisclaimer")).not.toContain("verified.certificate.");
    }

    // Plain-language ResultInterpretation explains [exit 1] and missing file + config without jargon
    const stoppedRun2Report: VerifiedReport = {
      schema: "strhub-verified/1",
      tool: { name: "STRetch", version: "v0.4.0" },
      source: { repo: "https://github.com/Oshlack/STRetch", ref_resolved: "ce74895" },
      environment: { source: "generated", os: ["ubuntu-22.04"] },
      generated: "2026-11-27T16:43:23Z",
      gates: { none: false, available: true, installs: false, runs: false, io: false, content: false },
      level: "available",
      verdict: { code: "undetermined", title: "Could not be determined", reason: "No copyable install." },
      assisted_run: {
        attempted: true,
        evaluated: true,
        passed: false,
        level: "installs",
        adjustments: [],
        gates: { available: true, installs: true, runs: false, io: false, content: false },
      },
      scope: "Execution scope",
    };
    const sampleTerminal = [
      "The configured decoy reference file: /opt/tool/reference-data/hg19.STRdecoys.sorted.fasta could not be found.",
      "Please check pipelines/pipeline_config.groovy to make sure this is set correctly",
      "[exit 1]",
    ].join("\n");

    const interpEs = buildResultInterpretation(stoppedRun2Report, sampleTerminal, tEs);
    expect(interpEs).toHaveLength(3);
    expect(interpEs[0].title).toContain("[exit 1]");
    expect(interpEs[0].body).toContain("exit 0");
    expect(interpEs[1].body).toContain("reference-data/hg19.STRdecoys.sorted.fasta");
    expect(interpEs[1].body).toContain("pipelines/pipeline_config.groovy");
    expect(interpEs[2].body).toContain("no evalúa la validez científica del método");

    // Conda LibMambaUnsatisfiableError during Step 2 install explains environment.yml pin conflict instead of generic runtime exception
    const stoppedInstallReport: VerifiedReport = {
      ...stoppedRun2Report,
      tool: { name: "RepeatHMM", version: "v2.0.3" },
      assisted_run: {
        attempted: true,
        evaluated: true,
        passed: false,
        level: "available",
        adjustments: [],
        gates: { available: true, installs: false, runs: false, io: false, content: false },
      },
    };
    const condaTerminal = [
      "LibMambaUnsatisfiableError: Encountered problems while solving:",
      "  - nothing provides openssl >=1.1.1,<1.1.2.0a0 needed by libcurl-7.61.1",
      "[exit 1]",
    ].join("\n");
    const interpCondaEn = buildResultInterpretation(stoppedInstallReport, condaTerminal, tEn);
    expect(interpCondaEn[1].body).toContain("environment.yml");
    expect(interpCondaEn[1].body).not.toContain("started running");
    expect(tEn("verified.annex.run2PlannedCmd")).toContain("Planned command");
    expect(tEs("verified.assisted.stoppedBodyWithManual")).toContain("verificación manual disponible");

    // Step 1 and Step 2 comparison boxes speak the exact same plain outcome language (zero "1/5 gates passed" and zero informal "docs"/"repo")
    expect(describeStep1Outcome(stoppedInstallReport, tEn)).toBe(
      "Could not start · Missing copyable steps in documentation",
    );
    expect(describeStep1Outcome(stoppedInstallReport, tEn)).not.toContain("passed");
    expect(tEn("verified.levels.scope2")).toBe("Automated · Unmodified repository");
    expect(tEs("verified.levels.scope2")).toBe("Automático · Repositorio sin modificar");
    expect(tEn("verified.assisted.dualStep2StoppedInstall", { count: "2" })).toBe(
      "Stopped during installation (2 adjustment(s) tried)",
    );

    // Level 3 manual companion seamlessly updates unified header badge, interpretation & conclusion without contradictions
    const mockManualPass: VerifiedReport = {
      ...stoppedInstallReport,
      instrument: "curated",
      environment: { source: "prepared", os: ["ubuntu-22.04"] },
      gates: { none: false, available: true, installs: true, runs: true, io: true, content: true },
      level: "content",
      verdict: { code: "runs", title: "Runs", reason: "Manual pass" },
      preparation: {
        file: "preparations/repeathmm-ont.yml",
        steps: ["conda create -n repeathmm python=3.10 cython numpy samtools -y"],
      },
    };
    const mockManualFail: VerifiedReport = {
      ...mockManualPass,
      gates: { none: false, available: true, installs: true, runs: false, io: false, content: false },
      level: "installs",
      verdict: { code: "fails", title: "Fails", reason: "Upstream script fails" },
    };

    expect(unifiedReportBadge(stoppedInstallReport, mockManualPass, false, tEn)).toEqual({
      label: "Runs with manual setup",
      tone: "tealSoft",
    });
    expect(unifiedReportBadge(stoppedInstallReport, mockManualPass, false, tEs)).toEqual({
      label: "Ejecuta con configuración manual",
      tone: "tealSoft",
    });
    expect(unifiedReportBadge(stoppedInstallReport, mockManualFail, false, tEn)).toEqual({
      label: "Requires code fix",
      tone: "red",
    });
    expect(unifiedReportBadge(stoppedInstallReport, null, false, tEn)).toEqual({
      label: "Stopped during setup",
      tone: "red",
    });
    expect(unifiedReportBadge(stoppedRun2Report, null, false, tEn)).toEqual({
      label: "Stopped while running",
      tone: "red",
    });
    expect(
      unifiedReportBadge(
        {
          ...stoppedInstallReport,
          assisted_run: {
            ...stoppedInstallReport.assisted_run!,
            attempted: false,
            evaluated: true,
            passed: false,
          },
        },
        null,
        false,
        tEn,
      ),
    ).toEqual({
      label: "Could not start (missing steps)",
      tone: "red",
    });
    const interpWithManual = buildResultInterpretation(
      stoppedInstallReport,
      condaTerminal,
      tEs,
      mockManualPass,
    );
    expect(interpWithManual).toHaveLength(4);
    expect(interpWithManual[3].title).toContain("Nivel 3");
    expect(interpWithManual[3].body).toContain("sin cambios en su código");

    const concWithManual = buildHumanConclusion(
      stoppedInstallReport,
      false,
      tEs,
      mockManualPass,
    );
    expect(concWithManual.items[0].body).toContain("Nivel 3");
    expect(concWithManual.items[1].body).toContain("Nivel 3");

    // Assisted adjustments, recommendations, and manual narrative steps translate cleanly to ES and PT
    const sampleAdj = {
      rule_id: "standard_manifest_in_root",
      category: "environment" as const,
      what_failed_strict: "No literally copyable installation code block was admitted from README.md.",
      adjustment_applied: "Built Conda environment directly from root `environment.yml` shipped in the commit.",
      author_fix: "Add a copyable installation block to README.md:\n`conda env create -n tool -f environment.yml && conda activate tool`.",
    };
    const adjEs = localizeAssistedAdjustment(sampleAdj, "es");
    const adjPt = localizeAssistedAdjustment(sampleAdj, "pt");
    expect(adjEs.what_failed_strict).toContain("No se encontró un bloque de instalación");
    expect(adjEs.adjustment_applied).toContain("entorno Conda");
    expect(adjPt.what_failed_strict).toContain("Nenhum bloco de instalação");
    expect(adjPt.adjustment_applied).toContain("ambiente Conda");

    const recRaw =
      "The repository ships no example input. A small example the documented command can read, with the output it should produce, would let any user reproduce the run without outside data.";
    expect(localizeRecommendationItem(recRaw, tEs)).toContain("El repositorio no incluye datos de entrada de ejemplo");
    expect(localizeRecommendationItem(recRaw, tPt)).toContain("O repositório não inclui dados de entrada de exemplo");
    expect(
      localizeManualStepLine(
        "Cloned `https://github.com/WGLab/RepeatHMM` at commit `fa6c108` without modifying any file in the checkout.",
        "es",
      ),
    ).toContain("Se clonó");
  });

  it("never exposes legacy 'Could not be determined' or 'Incomplete documentation' labels in any locale", () => {
    const retiredLabels = [
      "could not be determined",
      "no se pudo determinar",
      "não foi possível determinar",
      "incomplete documentation",
      "documentación incompleta",
      "documentação incompleta",
      "no programming background",
      "sin requerir experiencia en programación",
      "sem exigir experiência em programação",
      "software is broken",
      "no está roto",
      "esteja quebrado",
      "não está quebrado",
    ];
    for (const [lang, dict] of [
      ["en", en],
      ["es", es],
      ["pt", pt],
    ] as const) {
      const serialized = JSON.stringify(dict).toLowerCase();
      for (const phrase of retiredLabels) {
        expect(
          serialized.includes(phrase),
          `Locale ${lang} still contains retired status phrase "${phrase}"`,
        ).toBe(false);
      }
    }
  });

  it("detects undeclared platform pauses for Level 2 selector and localizes new adjustment rules", () => {
    const baseReport: VerifiedReport = {
      schema: "strhub-verified/1",
      tool: { name: "example-tool" },
      source: { repo: "https://github.com/example/tool", ref_resolved: "1234567890abcdef" },
      environment: { source: "documented", os: ["ubuntu-22.04"] },
      generated: "2026-12-06T00:00:00Z",
      gates: {
        none: false,
        available: true,
        installs: false,
        runs: false,
        io: false,
        content: false,
      },
      level: "available",
      verdict: {
        code: "undetermined",
        title: "Could not start (missing steps)",
        reason: "Sequencing platform is undeclared in the documentation; no reference dataset was assigned automatically.",
      },
      assisted_run: {
        attempted: false,
        evaluated: true,
        passed: false,
        level: "none",
        skip_reason_code: "platform_undeclared",
        gates: {},
        adjustments: [],
      },
      scope: "reproducible execution",
    };

    expect(needsPlatformSelection(baseReport)).toBe(true);
    expect(
      needsPlatformSelection({
        ...baseReport,
        assisted_run: {
          ...baseReport.assisted_run!,
          attempted: true,
          platform_override: "short_reads",
        },
      }),
    ).toBe(false);
    expect(
      needsPlatformSelection({
        ...baseReport,
        instrument: "curated",
      }),
    ).toBe(false);

    const remotePipAdj = localizeAssistedAdjustment(
      {
        rule_id: "remote_git_pip_to_local",
        category: "environment",
        what_failed_strict:
          "Documentation installs from a remote Git URL (`pip install git+https://github.com/example/tool.git`), which can resolve to code different from the audited commit (1234567890ab).",
        adjustment_applied:
          "Installed the exact pinned commit locally (`python -m pip install .` from `setup.py` in an isolated Ubuntu 22.04 virtualenv; 0 source-code files modified, current dependencies resolved dynamically).",
        author_fix:
          "Document local installation from a cloned checkout (`python3 -m venv .venv && source .venv/bin/activate && pip install .`) and pin critical dependency versions in `setup.py` or `requirements.txt`.",
      },
      "es",
    );
    expect(remotePipAdj.what_failed_strict).toContain("URL Git remota");
    expect(remotePipAdj.adjustment_applied).toContain("python -m pip install .");
    expect(remotePipAdj.author_fix).toContain("pip install .");

    const medFallbackPt = localizeAssistedAdjustment(
      {
        rule_id: "medical_panel_fallback",
        category: "cli_invocation",
        what_failed_strict:
          "Execution on the default forensic STR slice (`ont-bam-hg38`) produced 0 recognized forensic panel loci.",
        adjustment_applied:
          "Retried execution in the same built container (without rebuilding Docker) against the matching medical STR reference slice (`ont-bam-hg38-med`).",
        author_fix:
          "Declare the target STR panel or expected locus catalog (for example forensic CODIS vs disease-associated expansion loci) in `README.md`.",
      },
      "pt",
    );
    expect(medFallbackPt.adjustment_applied).toContain("sem reconstruir o Docker");
  });
});
