/**
 * The label, in words, wherever a run is shown: the catalogue card, a
 * history row, the report's header. One rule, so the three never disagree,
 * and the same rule the engine's badge, copies and certificate follow
 * (harness/certificate_text.py::headline):
 *
 *   Runs as documented                          the documented run produced its output
 *   Runs as documented (errors reported)        … and the tool's log reported errors
 *   Does not run as documented · stops at run   the documented run did not, and where
 *   Could not be determined                     nobody knew how to attempt it (the README)
 *   Out of scope                                the free runner cannot provide something
 *   Not verified as documented                  the run is of a recipe STRhub wrote
 *
 * What the tool does AS IT IS in its repository is the label; the rung it
 * reached is a detail under it, in the ladder. A rung as the label read as a
 * result ("Installs" on a run that then failed), and a green from a recipe
 * STRhub wrote read as the tool's own — which would make every first-time
 * user repeat STRhub's work to find out.
 */
import {
  VERIFIED_LEVELS,
  type VerifiedInstrument,
  type VerifiedLevel,
  type VerifiedReport,
  type VerifiedVerdictCode,
} from "@/types/verified";
import { classifyManual } from "./status-summary";
import { isNonShellCommandSnippet } from "./step1";

export type BadgeTone = "green" | "tealSoft" | "amber" | "red" | "grey";

export interface BadgeDisplay {
  label: string;
  tone: BadgeTone;
}

export const TONE: Record<BadgeTone, string> = {
  green:
    "border border-success/30 bg-success/10 text-success hover:bg-success/15 dark:bg-success/20",
  tealSoft:
    "border border-success/30 bg-success/10 text-success hover:bg-success/15 dark:bg-success/20",
  amber:
    "border border-warning/30 bg-warning/10 text-warning hover:bg-warning/15 dark:bg-warning/20",
  red:
    "border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15 dark:bg-destructive/20",
  grey:
    "border border-border bg-muted text-muted-foreground hover:bg-muted",
};

/** The verdict's own colours, on the trial page and the published one alike. */
export const VERDICT_TONE: Record<VerifiedVerdictCode, string> = {
  runs: "border border-success/30 bg-success/10 text-success dark:bg-success/20",
  fails: "border border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/20",
  undetermined: "border border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/20",
  out_of_scope: "border border-border bg-muted text-muted-foreground",
};

export interface BadgeInput {
  record_type?: "editorial_review";
  contract_valid?: boolean;
  level: VerifiedLevel;
  verdict?: string | null;
  errors_reported?: boolean;
  instrument?: VerifiedInstrument | null;
  assisted_runs?: boolean;
}

type Translate = (key: string, params?: Record<string, string>) => string;

export function badgeFor(run: BadgeInput, t: Translate): BadgeDisplay {
  if (run.contract_valid === false) return { label: t("verified.contract.invalid"), tone: "grey" };
  if (run.record_type === "editorial_review") return { label: t("verified.evidenceReview.title"), tone: "grey" };
  if (run.instrument === "curated") return { label: t("verified.headline.notDocumented"), tone: "grey" };
  // A report from before the verdict is read off the rung.
  const runs = run.verdict ? run.verdict === "runs" : run.level === "io" || run.level === "content";
  if (runs) {
    return run.errors_reported
      ? { label: t("verified.headline.runsErrors"), tone: "amber" }
      : { label: t("verified.headline.runs"), tone: "green" };
  }
  if (run.assisted_runs) {
    return { label: t("verified.headline.runsAdjusted"), tone: "amber" };
  }
  if (run.verdict === "undetermined") return { label: t("verified.headline.undetermined"), tone: "red" };
  if (run.verdict === "out_of_scope") return { label: t("verified.headline.outOfScope"), tone: "grey" };
  return { label: t("verified.headline.notRun", { where: t(`verified.headline.stopsAt.${run.level}`) }), tone: "red" };
}

/**
 * True when neither a supported input dataset nor a declared unsupported input
 * modality was identified in the repository documentation — meaning stopping
 * pre-execution is a documentation/CLI gap rather than an STRhub scope boundary.
 */
export function hasUndeterminedInputGap(report: VerifiedReport): boolean {
  const proc = report.procedure_review;
  const assisted = report.assisted_run;
  if (
    proc?.blocker === "input_undetermined" ||
    assisted?.skip_reason_code === "input_undetermined"
  ) {
    return true;
  }
  if (report.input_contract?.type) {
    return false;
  }
  const itProp = proc?.evidence?.proposal?.input_type;
  if (itProp && !itProp.best && !itProp.unsupported) {
    if (
      proc?.blocker === "missing_input" ||
      assisted?.skip_reason_code === "unsupported_input_type"
    ) {
      return true;
    }
  }
  return false;
}

/**
 * True when the evaluated repository documents an interactive library or R
 * function call rather than a standalone shell CLI executable.
 */
export function isNonShellLibraryCall(report: VerifiedReport): boolean {
  if (
    report.procedure_review?.blocker === "non_shell_api" ||
    report.assisted_run?.skip_reason_code === "non_cli_library"
  ) {
    return true;
  }
  const skipReason = report.assisted_run?.skip_reason ?? "";
  const verdictReason = report.verdict?.reason ?? "";
  if (
    /interactive library|R function API|non-shell API/i.test(skipReason) ||
    /interactive library|R function API|non-shell API/i.test(verdictReason)
  ) {
    return true;
  }
  const ev = report.evidence ?? [];
  const cmdEv = ev.find((e) => e.claim === "run_command");
  const rawCmd = (cmdEv?.text || report.run?.cmd || "").trim();
  if (rawCmd && isNonShellCommandSnippet(rawCmd)) {
    return true;
  }
  const hasRDescription = ev.some(
    (e) =>
      e.claim === "install_method" &&
      (e.path ?? "").endsWith("DESCRIPTION") &&
      (e.text ?? "").trim().toLowerCase() === "r",
  );
  return Boolean(hasRDescription && (!rawCmd || isNonShellCommandSnippet(rawCmd)));
}

/**
 * True when the repository is a capillary electrophoresis (`.fsa`/`.hid`) tool
 * rather than an MPS/NGS sequencing-read (`BAM`/`CRAM`/`FASTQ`) CLI tool.
 */
export function isCapillaryFsaReport(report: VerifiedReport): boolean {
  const unsupKinds =
    report.procedure_review?.evidence?.proposal?.input_type?.unsupported?.kinds ?? [];
  if (unsupKinds.includes("fsa")) return true;
  const skipReason = report.assisted_run?.skip_reason ?? "";
  const verdictReason = report.verdict?.reason ?? "";
  if (/capillary electrophoresis|\.fsa\/\.hid/i.test(`${skipReason} ${verdictReason}`)) {
    return true;
  }
  if (report.input_contract?.type) return false;
  const ev = report.evidence ?? [];
  const hasFsaFiles = ev.some(
    (e) => e.claim === "example_data" && /\.(?:fsa|hid)$/i.test(e.path ?? ""),
  );
  const hasNgsReadFiles = ev.some(
    (e) =>
      e.claim === "example_data" &&
      /\.(?:bam|cram|f(?:ast)?q)(?:\.gz)?$/i.test(e.path ?? ""),
  );
  return hasFsaFiles && !hasNgsReadFiles;
}

/**
 * True when a pre-fix report record set `basis: "scope"` or `step1.code: "ours"`
 * solely because of an undocumented literal source build, an HTML comment in
 * README.md, or a usage synopsis with unresolved `<...>` / `[...]` placeholders.
 */
export function hasPreFixFalseScopeGap(report: VerifiedReport): boolean {
  if (isNonShellLibraryCall(report) || isCapillaryFsaReport(report)) return false;
  const skipCode = report.assisted_run?.skip_reason_code ?? "";
  if (
    skipCode === "unresolved_placeholders" ||
    skipCode === "no_run_command" ||
    skipCode === "no_standard_installer" ||
    skipCode === "platform_undeclared" ||
    skipCode === "input_undetermined"
  ) {
    return true;
  }
  const vReason = report.verdict?.reason ?? "";
  const isGenuineScopeSkip =
    !hasUndeterminedInputGap(report) &&
    (skipCode === "unsupported_input_type" ||
      skipCode === "non_cli_library" ||
      skipCode === "hardware_or_license" ||
      skipCode === "runner_resource_boundary" ||
      skipCode === "dockerignore_present");
  if (
    !isGenuineScopeSkip &&
    /^No repository document shows an installation this profile can transcribe literally/i.test(
      vReason.trim(),
    ) &&
    !/\.dockerignore/i.test(vReason)
  ) {
    return true;
  }
  return false;
}

/**
 * True when pre-execution paused on a concrete CLI command solely because
 * automated single-sample flag substitution could not map its arguments without
 * guessing (distinct from missing documentation, non-CLI libraries, unsupported
 * input modalities, or hardware/GUI/license boundaries).
 */
export function isCliMappingPause(report: VerifiedReport): boolean {
  if (hasUndeterminedInputGap(report) || hasPreFixFalseScopeGap(report)) {
    return false;
  }
  if (isNonShellLibraryCall(report) || isCapillaryFsaReport(report)) {
    return false;
  }
  if (
    isStrictRuns(report) ||
    Boolean(report.assisted_run?.passed) ||
    Boolean(report.assisted_run?.attempted)
  ) {
    return false;
  }
  const v = report.verdict;
  const statusCode = v?.status_code ?? report.procedure_review?.status_code;
  if (
    v?.code === "fails" ||
    report.step1?.code === "cannot_tell" ||
    (v?.code === "out_of_scope" && statusCode !== "FAILED_AMBIGUOUS_CLI")
  ) {
    return false;
  }
  const skipCode = report.assisted_run?.skip_reason_code ?? "";
  if (
    skipCode === "unsupported_input_type" ||
    skipCode === "non_cli_library" ||
    skipCode === "hardware_or_license" ||
    skipCode === "runner_resource_boundary" ||
    skipCode === "dockerignore_present"
  ) {
    return false;
  }
  const blocker = report.procedure_review?.blocker ?? "";
  if (
    blocker === "missing_input" ||
    blocker === "non_shell_api" ||
    blocker === "install_profile_unsupported"
  ) {
    return false;
  }
  const vReason = v?.reason ?? "";
  const sReason = report.assisted_run?.skip_reason ?? "";
  if (/\.dockerignore/i.test(vReason) || /\.dockerignore/i.test(sReason)) {
    return false;
  }
  if (statusCode === "FAILED_AMBIGUOUS_CLI") {
    return true;
  }
  if (
    [
      "command_profile_unsupported",
      "input_not_substituted",
      "prerequisite_profile_unsupported",
      "working_directory_changed",
      "command_changed",
      "flag_injected",
      "flag_dropped",
    ].includes(blocker)
  ) {
    return true;
  }
  return /cannot be mapped to a single shared sample|outside the closed input substitution table|cannot establish that the cited command reads|input list cardinality is not changed/i.test(
    vReason,
  );
}

/**
 * Authoritative predicate for `"Outside automated scope"`:
 * true ONLY for genuine runner infrastructure limits (GPU, GUI, OS, license,
 * runtime network, `.dockerignore` build exclusion), unsupported input/cohort
 * modalities (FAST5/POD5, `.fsa`/`.hid`, VCF-only, mandatory cohort/trio), or
 * interactive non-CLI library packages when not flagged as missing docs.
 */
export function isGenuineScopeBoundary(report: VerifiedReport): boolean {
  if (
    isStrictRuns(report) ||
    Boolean(report.assisted_run?.passed) ||
    Boolean(report.assisted_run?.attempted) ||
    report.verdict?.code === "fails"
  ) {
    return false;
  }
  if (isNonShellLibraryCall(report) || isCapillaryFsaReport(report)) {
    return true;
  }
  if (
    hasUndeterminedInputGap(report) ||
    hasPreFixFalseScopeGap(report) ||
    isCliMappingPause(report)
  ) {
    return false;
  }
  const skipCode = report.assisted_run?.skip_reason_code ?? "";
  if (
    skipCode === "unsupported_input_type" ||
    skipCode === "non_cli_library" ||
    skipCode === "hardware_or_license" ||
    skipCode === "runner_resource_boundary" ||
    skipCode === "dockerignore_present"
  ) {
    return true;
  }
  if (report.step1?.code === "cannot_tell") {
    return false;
  }
  return (
    report.verdict?.code === "out_of_scope" ||
    report.procedure_review?.blocker === "missing_input" ||
    report.step1?.code === "ours" ||
    report.verdict?.basis === "strhub_infra" ||
    report.verdict?.basis === "scope" ||
    report.verdict?.basis === "strhub"
  );
}

/**
 * Authoritative Stage 1 pass check matching catalog `badgeFor` and Python `_strict_runs`:
 * when `verdict.code` is present, it governs (`code === "runs"`); `gates.runs && gates.io`
 * is consulted only on legacy records from before `verdict` was emitted.
 */
export function isStrictRuns(report: {
  verdict?: { code?: string | null } | null;
  gates?: { runs?: boolean; io?: boolean } | null;
}): boolean {
  const code = report.verdict?.code;
  if (code) return code === "runs";
  return Boolean(report.gates?.runs && report.gates?.io);
}

/**
 * Primary outcome badge for the unified 3-level report header (`Cover`).
 * Reflects the highest verified outcome reached across Level 1 (literal),
 * Level 2 (automated standard adjustments), and Level 3 (STRhub manual review),
 * using the same red stage-specific labels across catalog cards and report headers.
 */
export function unifiedReportBadge(
  report: VerifiedReport,
  manualReport: VerifiedReport | null | undefined,
  errorsReported: boolean,
  t: Translate,
): BadgeDisplay {
  if (report.contract_validation?.valid === false) {
    return { label: t("verified.contract.invalid"), tone: "grey" };
  }
  if (
    report.instrument === "curated" ||
    report.environment?.source === "prepared" ||
    Boolean(report.preparation)
  ) {
    return { label: t("verified.headline.notDocumented"), tone: "grey" };
  }

  const strictRuns = isStrictRuns(report);
  if (strictRuns) {
    return errorsReported
      ? { label: t("verified.unifiedHeadline.runsErrors"), tone: "amber" }
      : { label: t("verified.unifiedHeadline.runs"), tone: "green" };
  }

  if (report.assisted_run?.passed) {
    return { label: t("verified.unifiedHeadline.runsAdjusted"), tone: "amber" };
  }

  if (manualReport && manualReport.contract_validation?.valid !== false) {
    const manualSummary = classifyManual({
      level: manualReport.level,
      verdict: manualReport.verdict?.code,
      instrument: "curated",
    });
    if (manualSummary?.kind === "pass" || manualSummary?.kind === "pass_errors") {
      return { label: t("verified.unifiedHeadline.runsManual"), tone: "tealSoft" };
    }
    return { label: t("verified.unifiedHeadline.requiresCodeFix"), tone: "red" };
  }

  if (report.assisted_run?.attempted || report.verdict?.code === "fails") {
    const effGates = report.assisted_run?.attempted
      ? (report.assisted_run.gates ?? {})
      : (report.gates ?? {});
    if (effGates.runs && !effGates.io) {
      return { label: t("verified.statusTag.stoppedOutput"), tone: "red" };
    }
    return effGates.installs
      ? { label: t("verified.unifiedHeadline.autoRunFailed"), tone: "red" }
      : { label: t("verified.unifiedHeadline.autoSetupFailed"), tone: "red" };
  }

  if (isCliMappingPause(report)) {
    const cliKey = "verified.unifiedHeadline.cliMappingPaused";
    return {
      label: t(cliKey) !== cliKey ? t(cliKey) : t("verified.unifiedHeadline.outOfScope"),
      tone: "grey",
    };
  }

  if (isGenuineScopeBoundary(report)) {
    return { label: t("verified.unifiedHeadline.outOfScope"), tone: "grey" };
  }

  return { label: t("verified.unifiedHeadline.incompleteDocs"), tone: "red" };
}

/** The rung reached, for the line under the label. */
export function reachedLabel(level: VerifiedLevel, t?: Translate): string {
  const key = `verified.level.${level}`;
  if (t) {
    const localized = t(key);
    if (localized && localized !== key) return localized;
  }
  return (VERIFIED_LEVELS[level] ?? VERIFIED_LEVELS.none).label;
}
