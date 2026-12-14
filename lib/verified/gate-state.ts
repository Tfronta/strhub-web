/**
 * What each rung of the ladder shows: it passed, it is where the run stopped,
 * or it never ran because something earlier stopped it.
 *
 * Every unpassed gate used to be the same grey dot, which read as five
 * separate shortcomings of the software. Only the first one is a finding: the
 * rungs above it were not attempted, and saying otherwise blames a tool for
 * steps nobody gave it the chance to take.
 */
import type { VerifiedReport } from "@/types/verified";

export type GateState = "pass" | "blocked" | "stopped" | "not-reached";

export function blockedBeforeInstall(report: VerifiedReport): boolean {
  return report.procedure_validation?.valid === true &&
    report.procedure_review?.install_ready === false &&
    report.verdict?.code === "undetermined" &&
    ["strhub", "strhub_infra", "scope", "recipe", "readme"].includes(report.verdict.basis ?? "") &&
    report.gates.available === true &&
    !report.gates.installs && !report.gates.runs && !report.gates.io && !report.gates.content &&
    report.run?.step_outcome !== "success" && report.run?.step_outcome !== "failure";
}

export function blockedBeforeRun(report: VerifiedReport): boolean {
  return report.procedure_validation?.valid === true &&
    report.procedure_review?.may_say_runs === false &&
    report.verdict?.code === "undetermined" &&
    ["strhub", "strhub_infra", "scope", "recipe", "readme", "procedure"].includes(report.verdict.basis ?? "") &&
    report.gates.available === true &&
    report.gates.installs === true &&
    !report.gates.runs && !report.gates.io && !report.gates.content &&
    report.run?.step_outcome !== "success" && report.run?.step_outcome !== "failure";
}

/**
 * Whether the documented (Level 1) command was run at all. Installing is not
 * running: a command stopped before it ran (a value left to fill in, a file
 * neither the repository nor STRhub holds) leaves the run step skipped and no
 * run log; a command the tool rejected ran, and its step outcome or its log
 * says so. The same criterion as the engine's `documented_run_executed`.
 */
export function documentedRunExecuted(report: VerifiedReport | null | undefined): boolean {
  const gates = report?.gates;
  if (!gates?.installs) return false;
  if (
    gates.example === true ||
    (report?.verdict?.basis === "example" &&
      (report.verdict.code === "runs" || report.verdict.code === "fails"))
  ) {
    return true;
  }
  const outcome = report?.run?.step_outcome;
  if (outcome === "skipped" || outcome === "cancelled") return false;
  if (gates.runs) return true;
  if (outcome === "success" || outcome === "failure" || outcome === "pass" || outcome === "fail") return true;
  if (report?.verdict?.code !== "undetermined") return true;
  return (report?.diagnostics?.external?.length ?? 0) > 0;
}

/** A documented command ran, in Level 1 or in the assisted Level 2 track. */
export function anyRunExecuted(report: VerifiedReport | null | undefined): boolean {
  const assisted = report?.assisted_run;
  const executed = assisted?.execution_trace?.run?.executed;
  return documentedRunExecuted(report) ||
    (executed !== undefined ? executed : Boolean(assisted?.passed || assisted?.gates?.runs));
}

export function blockedGateOf(report: VerifiedReport): "installs" | "runs" | undefined {
  if (blockedBeforeInstall(report)) return "installs";
  if (blockedBeforeRun(report)) return "runs";
  return undefined;
}

export function gateStates(
  gates: Partial<Record<string, boolean>> | undefined,
  keys: string[],
  blockedAt?: string,
): Record<string, GateState> {
  const out: Record<string, GateState> = {};
  let stopped = false;
  for (const k of keys) {
    if (gates?.[k]) {
      out[k] = "pass";
    } else if (!stopped) {
      out[k] = k === blockedAt ? "blocked" : "stopped";
      stopped = true;
    } else {
      out[k] = "not-reached";
    }
  }
  return out;
}
