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

  if (
    !hasUndeterminedInputGap(report) &&
    (report.verdict?.code === "out_of_scope" ||
      report.step1?.code === "ours" ||
      report.verdict?.basis === "strhub_infra" ||
      report.verdict?.basis === "scope" ||
      report.verdict?.basis === "strhub")
  ) {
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
