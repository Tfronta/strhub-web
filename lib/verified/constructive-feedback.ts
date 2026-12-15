import {
  hasUndeterminedInputGap,
  isCapillaryFsaReport,
  isGenuineScopeBoundary,
  isNonShellLibraryCall,
  isStrictRuns,
} from "./badge";
import { hasReportedErrors } from "./diagnostics";
import { localizeVerdictReason } from "./certificate";
import { blockedBeforeInstall, blockedGateOf } from "./gate-state";
import { localizeAssistedAdjustment } from "./localize-assisted";
import { buildReviewerDiagnostic } from "./reviewer-diagnostic";
import type {
  VerifiedAssistedRun,
  VerifiedDiagnostic,
  VerifiedReport,
} from "@/types/verified";

export type ConstructiveFeedbackTone = "positive" | "constructive" | "scope";

export interface ConstructiveSuggestionItem {
  id: string;
  observed: string;
  suggestion: string;
}

export interface ConstructiveFeedbackSummary {
  tone: ConstructiveFeedbackTone;
  eyebrow: string;
  headline: string;
  lead: string;
  items: ConstructiveSuggestionItem[];
  honestBoundaryNote?: string;
}

type TranslateFn = (key: string, vars?: Record<string, string>) => string;
type Lang = "en" | "es" | "pt";

function normLang(language?: string): Lang {
  if (language === "es" || language === "pt") return language;
  return "en";
}

interface TaggedDiagnostic {
  phase: "build" | "runtime";
  diag: VerifiedDiagnostic;
}

function collectAllDiagnostics(report: VerifiedReport): TaggedDiagnostic[] {
  const out: TaggedDiagnostic[] = [];
  if (report.assisted_run?.attempted && report.assisted_run.diagnostics) {
    const instOk = Boolean(report.assisted_run.gates?.installs);
    for (const [leg, list] of Object.entries(report.assisted_run.diagnostics)) {
      if (Array.isArray(list)) {
        const phase: "build" | "runtime" = leg === "build" || !instOk ? "build" : "runtime";
        for (const d of list) out.push({ phase, diag: d });
      }
    }
    return out;
  }
  const s1InstOk = Boolean(report.gates?.installs);
  if (report.install_detail?.diagnostics) {
    for (const d of report.install_detail.diagnostics) {
      out.push({ phase: "build", diag: d });
    }
  }
  if (report.diagnostics) {
    for (const [leg, list] of Object.entries(report.diagnostics)) {
      if (Array.isArray(list)) {
        const phase: "build" | "runtime" = leg === "build" || !s1InstOk ? "build" : "runtime";
        for (const d of list) out.push({ phase, diag: d });
      }
    }
  }
  return out;
}

function extractBacktickedList(raw?: string | null): string {
  if (!raw) return "";
  const seen = new Set<string>();
  const out: string[] = [];
  const re = /`([^`]+)`/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const val = m[1].trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      out.push(`\`${val}\``);
    }
  }
  return out.slice(0, 4).join(", ");
}

function pushUnique(
  items: ConstructiveSuggestionItem[],
  item: ConstructiveSuggestionItem,
): void {
  if (items.some((x) => x.id === item.id)) return;
  if (
    items.some(
      (x) =>
        x.suggestion.trim().toLowerCase() ===
        item.suggestion.trim().toLowerCase(),
    )
  ) {
    return;
  }
  items.push(item);
}

/**
 * Synthesizes observed blockers, runtime/build diagnostics, and Level 2
 * structural adjustments into a collaborative, non-judgmental set of
 * constructive suggestions. Never invents fixes when evidence is absent.
 */
export function buildConstructiveFeedback({
  report,
  buildLogText = "",
  runLogText = "",
  recommendations = [],
  t,
  language = "en",
}: {
  report: VerifiedReport;
  buildLogText?: string;
  runLogText?: string;
  recommendations?: string[];
  t: TranslateFn;
  language?: string;
}): ConstructiveFeedbackSummary {
  const lang = normLang(language);
  const gates = report.gates ?? {};
  const v = report.verdict;
  const code = v?.code;
  const strictRuns = isStrictRuns(report);
  const assisted = report.assisted_run;
  const assistedPassed = Boolean(assisted?.passed);
  const assistedAttempted = Boolean(assisted?.attempted);
  const skipCode = assisted?.skip_reason_code ?? "";
  const installBlocked = blockedBeforeInstall(report);
  const procUnestablished = blockedGateOf(report) !== null;
  const hasWarnings = hasReportedErrors(report.diagnostics);

  const undeterminedInput = hasUndeterminedInputGap(report);
  const nonCliLib = isNonShellLibraryCall(report);
  const capillaryFsa = isCapillaryFsaReport(report);
  const isScopeBoundary =
    isGenuineScopeBoundary(report) ||
    (!undeterminedInput &&
      !strictRuns &&
      !assistedPassed &&
      !assistedAttempted &&
      code !== "fails" &&
      (installBlocked || procUnestablished) &&
      report.step1?.code !== "cannot_tell" &&
      !skipCode);

  // 1. Clean Level 1 pass: celebrate reproducibility and attach only optional gentle tips
  if (strictRuns) {
    const items: ConstructiveSuggestionItem[] = [];
    for (let i = 0; i < recommendations.length; i += 1) {
      const rec = recommendations[i]?.trim();
      if (!rec) continue;
      pushUnique(items, {
        id: `rec_${i}`,
        observed: t("verified.constructive.optionalEnhancementObserved"),
        suggestion: rec,
      });
    }
    return {
      tone: "positive",
      eyebrow: t("verified.constructive.eyebrowPositive"),
      headline: hasWarnings
        ? t("verified.constructive.headlinePassWarnings")
        : t("verified.constructive.headlinePass"),
      lead: hasWarnings
        ? t("verified.constructive.leadPassWarnings")
        : t("verified.constructive.leadPass"),
      items,
    };
  }

  // 2. Scope boundary of the automated runner: explicitly affirm no defect or change suggested
  if (isScopeBoundary && (nonCliLib || capillaryFsa || skipCode !== "no_run_command")) {
    const skipKey = nonCliLib
      ? "verified.assisted.skip_non_cli_library"
      : skipCode
        ? `verified.assisted.skip_${skipCode}`
        : "";
    const scopeDetail = capillaryFsa
      ? t("verified.interp.notExecutedCapillaryBody")
      : (skipKey && t(skipKey) !== skipKey ? t(skipKey) : "") ||
        (localizeVerdictReason(v?.reason, t) ?? v?.reason ?? "").trim() ||
        t("verified.constructive.leadScopeFallback");
    return {
      tone: "scope",
      eyebrow: t("verified.constructive.eyebrowScope"),
      headline: t("verified.constructive.headlineScope"),
      lead: `${scopeDetail} ${t("verified.constructive.leadScopeAffirmation")}`,
      items: [],
    };
  }

  // 3. Level 2 passed with standard adjustments: translate each adjustment into an actionable upgrade
  if (assistedPassed && assisted) {
    const items: ConstructiveSuggestionItem[] = [];
    for (const rawAdj of assisted.adjustments ?? []) {
      const adj = localizeAssistedAdjustment(rawAdj, lang);
      pushUnique(items, {
        id: `adj_${adj.rule_id}`,
        observed: adj.what_failed_strict,
        suggestion: adj.author_fix,
      });
    }
    for (let i = 0; i < recommendations.length; i += 1) {
      const rec = recommendations[i]?.trim();
      if (!rec) continue;
      pushUnique(items, {
        id: `rec_${i}`,
        observed: t("verified.constructive.optionalEnhancementObserved"),
        suggestion: rec,
      });
    }
    return {
      tone: "constructive",
      eyebrow: t("verified.constructive.eyebrowConstructive"),
      headline: t("verified.constructive.headlineAssistedPass"),
      lead: t("verified.constructive.leadAssistedPass"),
      items,
    };
  }

  // 4. A container build or run was executed and stopped (Level 2 attempted or Level 1 failed)
  if (assistedAttempted || code === "fails") {
    const items: ConstructiveSuggestionItem[] = [];

    // Structured log-level diagnosis via buildReviewerDiagnostic (works for both Run 2 and synthesized Run 1 view)
    const diagTarget: VerifiedAssistedRun = assisted?.attempted
      ? assisted
      : {
          attempted: true,
          passed: false,
          level: report.level,
          gates: report.gates,
          adjustments: [],
          verified_commands: {
            run: report.run?.effective_cmd ?? report.run?.cmd,
          },
        };
    const revDiag = buildReviewerDiagnostic(
      diagTarget,
      buildLogText,
      runLogText,
      language,
    );

    // 4a. Any Level 2 adjustments that already unblocked earlier stages remain useful documentation upgrades,
    // except an auxiliary Conda manifest adjustment when runtime immediately failed with exit 127 because the
    // primary executable itself was never compiled or installed by that manifest.
    for (const rawAdj of assisted?.adjustments ?? []) {
      if (rawAdj.rule_id === "custom_config_diagnostic_run") continue;
      if (
        revDiag?.primaryBinaryMissing &&
        rawAdj.rule_id === "standard_manifest_in_root" &&
        !/exit 127|compilation step/i.test(rawAdj.author_fix ?? "")
      ) {
        continue;
      }
      const adj = localizeAssistedAdjustment(rawAdj, lang);
      pushUnique(items, {
        id: `adj_${adj.rule_id}`,
        observed: adj.what_failed_strict,
        suggestion: adj.author_fix,
      });
    }

    // 4b. Append concrete log-derived findings
    for (const f of revDiag?.findings ?? []) {
      pushUnique(items, {
        id: `rev_${f.id}`,
        observed: f.where,
        suggestion: f.tryNext,
      });
    }

    // 4c. Engine log diagnostics for patterns not already covered by buildReviewerDiagnostic
    const allDiags = collectAllDiagnostics(report);
    for (const { phase, diag: d } of allDiags) {
      const ex0 = d.examples?.[0]?.trim() ?? "";
      if (d.id === "build_download_failed" && !items.some((x) => x.id === "rev_broken_build_archive_url")) {
        const ex = ex0 ? ` (\`${ex0.split("/").pop() || ex0}\`)` : "";
        pushUnique(items, {
          id: "diag_build_download_failed",
          observed: t("verified.constructive.obsDownloadFailed", { target: ex }),
          suggestion: t("verified.constructive.sugDownloadFailed"),
        });
      } else if (d.id === "build_timeout" && !items.some((x) => x.id === "rev_build_timeout")) {
        pushUnique(items, {
          id: "diag_build_timeout",
          observed: t("verified.constructive.obsBuildTimeout", { mins: ex0 || "20" }),
          suggestion: t("verified.constructive.sugBuildTimeout"),
        });
      } else if (d.id === "run_timeout") {
        pushUnique(items, {
          id: "diag_run_timeout",
          observed: t("verified.constructive.obsRunTimeout", { mins: ex0 || "20" }),
          suggestion: t("verified.constructive.sugRunTimeout"),
        });
      } else if (d.id === "conda_unsatisfiable" && !items.some((x) => x.id === "rev_conda_pin_conflict")) {
        pushUnique(items, {
          id: "diag_conda_unsatisfiable",
          observed: t("verified.constructive.obsCondaConflict"),
          suggestion: t("verified.constructive.sugCondaConflict"),
        });
      } else if (
        (d.id === "pip_unresolvable" || d.id === "python_version_mismatch") &&
        !items.some((x) => x.id === "rev_pip_version_conflict")
      ) {
        const pkg = ex0 ? ` (\`${ex0}\`)` : "";
        pushUnique(items, {
          id: "diag_pip_unresolvable",
          observed: t("verified.constructive.obsPipUnresolvable", { pkg }),
          suggestion: t("verified.constructive.sugPipUnresolvable"),
        });
      } else if ((d.id === "missing_module" || d.id === "import_error") && ex0) {
        const mod = `\`${ex0}\``;
        if (phase === "build") {
          pushUnique(items, {
            id: `diag_${d.id}_build`,
            observed: t("verified.constructive.obsMissingModuleBuild", { mod }),
            suggestion: t("verified.constructive.sugMissingModuleBuild", { mod }),
          });
        } else {
          pushUnique(items, {
            id: `diag_${d.id}`,
            observed: t("verified.constructive.obsMissingModuleRuntime", { mod }),
            suggestion: t("verified.constructive.sugMissingModuleRuntime", { mod }),
          });
        }
      } else if (d.id === "autotools_aux_missing" && !items.some((x) => x.id === "rev_autotools_aux_missing")) {
        pushUnique(items, {
          id: "diag_autotools_aux",
          observed: t("verified.constructive.obsAutotoolsAux"),
          suggestion: t("verified.constructive.sugAutotoolsAux"),
        });
      } else if (
        (d.id === "missing_header" || d.id === "cmake_package_missing") &&
        !items.some((x) => x.id === "rev_native_missing_dep")
      ) {
        const ex = ex0 ? ` (\`${ex0}\`)` : "";
        pushUnique(items, {
          id: `diag_${d.id}`,
          observed: t("verified.constructive.obsMissingSystemDev", { dep: ex }),
          suggestion: t("verified.constructive.sugMissingSystemDev"),
        });
      } else if (d.id === "bad_option") {
        const ex = ex0 ? ` (\`--${ex0.replace(/^--+/, "")}\`)` : "";
        pushUnique(items, {
          id: "diag_bad_option",
          observed: t("verified.constructive.obsBadOption", { flag: ex }),
          suggestion: t("verified.constructive.sugBadOption"),
        });
      } else if (
        d.id === "cmd_not_found" &&
        ex0 &&
        !items.some((x) => x.id === "rev_missing_helper_binary" || x.id === "rev_missing_invoked_executable")
      ) {
        const ex = `\`${ex0}\``;
        if (phase === "build") {
          pushUnique(items, {
            id: "diag_cmd_not_found_build",
            observed: t("verified.constructive.obsCmdNotFoundBuild", { cmd: ex }),
            suggestion: ex0.includes("/")
              ? t("verified.constructive.sugCmdNotFoundBuildPath", { cmd: ex })
              : t("verified.constructive.sugCmdNotFoundBuildPkg", { cmd: ex }),
          });
        } else {
          pushUnique(items, {
            id: "diag_cmd_not_found",
            observed: t("verified.constructive.obsCmdNotFound", { cmd: ex }),
            suggestion: t("verified.constructive.sugCmdNotFound", { cmd: ex }),
          });
        }
      }
    }

    const hasLogRootCause = items.some(
      (x) => x.id.startsWith("rev_") || x.id.startsWith("diag_"),
    );

    return {
      tone: "constructive",
      eyebrow: t("verified.constructive.eyebrowConstructive"),
      headline: t("verified.constructive.headlineExecutionStopped"),
      lead: t("verified.constructive.leadExecutionStopped"),
      items,
      honestBoundaryNote: hasLogRootCause
        ? undefined
        : t("verified.constructive.honestNoSpecificLogPattern"),
    };
  }

  // 5. Stopped pre-execution on missing documentation blocks, placeholders, or platform selection
  const items: ConstructiveSuggestionItem[] = [];
  const blockerCodes = new Set((v?.blockers ?? []).map((b) => b.code));
  const gapItems = new Set((v?.readme_gaps ?? []).map((g) => g.item));

  if (
    !gates.installs &&
    (blockerCodes.has("install_not_copyable") ||
      skipCode === "no_standard_installer" ||
      (report.step1?.missing ?? []).includes("install") ||
      (report.procedure_review?.install_ready === false &&
        report.procedure_review?.installation?.gap === "commit"))
  ) {
    const localizedWhy = (localizeVerdictReason(v?.reason, t) ?? "").trim();
    const rawInstReason = (
      report.procedure_review?.installation?.reason ??
      v?.reason ??
      ""
    ).trim();
    const leavesOrStep =
      localizedWhy && /line \d+|línea \d+|linha \d+/i.test(localizedWhy)
        ? localizedWhy
        : t("verified.constructive.obsMissingInstall");
    const sugInstall = /installs from a remote Git URL or ref/i.test(rawInstReason)
      ? t("verified.constructive.sugMissingInstallRemoteGit")
      : /installation step is outside this profile/i.test(rawInstReason)
        ? t("verified.constructive.sugMissingInstallOutProfile")
        : t("verified.constructive.sugMissingInstall");
    pushUnique(items, {
      id: "doc_missing_install",
      observed: leavesOrStep,
      suggestion: sugInstall,
    });
  }

  const hasNoCommand = Boolean(
    skipCode === "no_run_command" ||
      blockerCodes.has("no_command") ||
      gapItems.has("command"),
  );
  const hasDocumentedCommand = Boolean(
    !hasNoCommand &&
      report.run?.cmd &&
      !report.run.cmd.trim().startsWith("true"),
  );

  if (hasNoCommand) {
    pushUnique(items, {
      id: "doc_missing_command",
      observed: gates.installs
        ? t("verified.constructive.obsInstalledNoCommand")
        : t("verified.constructive.obsMissingCommand"),
      suggestion: t("verified.constructive.sugMissingCommand"),
    });
  }

  const itProp = report.procedure_review?.evidence?.proposal?.input_type;
  const readsFormatKnown = Boolean(
    itProp?.how === "read" ||
      itProp?.how === "command" ||
      (itProp?.signals?.bam ?? 0) > 0 ||
      (itProp?.signals?.fastq ?? 0) > 0,
  );

  if (
    !hasNoCommand &&
    (skipCode === "platform_undeclared" ||
      (hasDocumentedCommand &&
        gapItems.has("input") &&
        readsFormatKnown &&
        !report.input_contract?.type))
  ) {
    pushUnique(items, {
      id: "doc_platform_undeclared",
      observed: t("verified.constructive.obsPlatformUndeclared"),
      suggestion: t("verified.constructive.sugPlatformUndeclared"),
    });
  } else if (
    skipCode === "input_undetermined" ||
    blockerCodes.has("input_undetermined") ||
    gapItems.has("input") ||
    undeterminedInput
  ) {
    pushUnique(items, {
      id: "doc_input_undetermined",
      observed: t("verified.constructive.obsInputUndetermined"),
      suggestion: t("verified.constructive.sugInputUndetermined"),
    });
  }

  if (skipCode === "unresolved_placeholders") {
    const phList = extractBacktickedList(assisted?.skip_reason);
    pushUnique(items, {
      id: "doc_unresolved_placeholders",
      observed: phList
        ? t("verified.constructive.obsPlaceholdersNamed", { list: phList })
        : t("verified.constructive.obsPlaceholdersGeneric"),
      suggestion: phList
        ? t("verified.constructive.sugPlaceholdersNamed", { list: phList })
        : t("verified.constructive.sugPlaceholdersGeneric"),
    });
  }

  if (skipCode === "assembly_mismatch") {
    pushUnique(items, {
      id: "doc_assembly_mismatch",
      observed: t("verified.constructive.obsAssemblyMismatch"),
      suggestion: t("verified.constructive.sugAssemblyMismatch"),
    });
  }

  if (skipCode === "multi_sample_reduction_unproven") {
    pushUnique(items, {
      id: "doc_multi_sample_unproven",
      observed: t("verified.constructive.obsMultiSampleUnproven"),
      suggestion: t("verified.constructive.sugMultiSampleUnproven"),
    });
  }

  if (skipCode === "custom_input_layout") {
    pushUnique(items, {
      id: "doc_custom_input_layout",
      observed: t("verified.constructive.obsCustomLayout"),
      suggestion: t("verified.constructive.sugCustomLayout"),
    });
  }

  if (skipCode === "dockerignore_present") {
    pushUnique(items, {
      id: "doc_dockerignore",
      observed: t("verified.constructive.obsDockerignore"),
      suggestion: t("verified.constructive.sugDockerignore"),
    });
  }

  if (
    items.length === 0 &&
    v?.reason &&
    /neither the repository nor STRhub holds/i.test(v.reason)
  ) {
    pushUnique(items, {
      id: "doc_external_aux_file",
      observed: localizeVerdictReason(v.reason, t) ?? v.reason,
      suggestion: t("verified.constructive.sugExternalAuxFile"),
    });
  }

  return {
    tone: "constructive",
    eyebrow: t("verified.constructive.eyebrowConstructive"),
    headline: t("verified.constructive.headlineDocsGap"),
    lead: t("verified.constructive.leadDocsGap"),
    items,
    honestBoundaryNote:
      items.length === 0
        ? t("verified.constructive.honestNoSpecificDocPattern")
        : undefined,
  };
}
