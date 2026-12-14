import type { VerifiedReport } from "@/types/verified";

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Validate observations before rendering. Raw downloadable evidence is never edited. */
export function normalizeTrialReport<T extends VerifiedReport>(raw: T): T {
  if (raw.contract_validation?.valid === false) return raw;
  const issues: string[] = [];
  const rawGates = raw.gates;
  const gates: Partial<Record<string, boolean>> = isPlainObject(rawGates) ? rawGates : {};
  const checkLadder = (g: Partial<Record<string, boolean>>, stage: string) => {
    for (const [gate, required] of [["installs", "available"], ["runs", "installs"], ["io", "runs"], ["content", "io"]]) {
      if (g[gate] && !g[required]) issues.push(`${stage}: ${gate} without ${required}`);
    }
  };
  checkLadder(gates, "Stage 1");
  if (gates.example && !gates.installs) {
    issues.push("Stage 1: example without installs");
  }
  if (["skipped", "cancelled", "failure", "fail"].includes(raw.run?.step_outcome ?? "") &&
      (gates.runs || gates.io || gates.content)) {
    issues.push("Stage 1: execution outcome contradicts gates");
  }
  if (raw.verdict?.code === "runs") {
    if (raw.verdict.basis === "example") {
      if (!(gates.installs && gates.example === true)) {
        issues.push("Stage 1: example verdict contradicts gates");
      }
    } else if (!(gates.runs && gates.io)) {
      issues.push("Stage 1: verdict contradicts gates");
    }
  }
  if (gates.io && isPlainObject(raw.io_detail) && raw.io_detail.passed === false) {
    issues.push("Stage 1: output validation failed");
  }
  if (gates.content && isPlainObject(raw.content_detail) && raw.content_detail.passed === false) {
    issues.push("Stage 1: content validation failed");
  }
  if (gates.example && isPlainObject(raw.example_detail) && raw.example_detail.passed === false) {
    issues.push("Stage 1: example detail contradicts example gate");
  }

  const rawAssisted = raw.assisted_run;
  if (rawAssisted != null && !isPlainObject(rawAssisted)) {
    issues.push("Stage 2: malformed assisted_run record");
  }
  const assisted = isPlainObject(rawAssisted) ? raw.assisted_run : null;
  if (assisted) {
    const rawAGates = assisted.gates;
    if (rawAGates != null && !isPlainObject(rawAGates)) {
      issues.push("Stage 2: malformed gates record");
    }
    const a: Partial<Record<string, boolean>> = isPlainObject(rawAGates) ? rawAGates : {};
    checkLadder(a, "Stage 2");
    if ((!assisted.attempted && (a.runs || a.io || a.content || assisted.passed)) ||
        (assisted.passed && !(a.available && a.installs && a.runs && a.io))) {
      issues.push("Stage 2: outcome contradicts gates");
    }
    if (assisted.content_verified && !(assisted.passed && a.content)) {
      issues.push("Stage 2: content claim contradicts gates");
    }
    if (isPlainObject(rawGates)) {
      if ("available" in rawGates && rawGates.available === false && (assisted.attempted || assisted.passed || a.available)) {
        issues.push("Stage 2: available contradicts Stage 1");
      }
      if ("installs" in rawGates && !rawGates.installs &&
          isPlainObject(assisted.execution_trace) && isPlainObject(assisted.execution_trace.build) &&
          assisted.execution_trace.build.reused_stage1_image === true) {
        issues.push("Stage 2: reused build contradicts unbuilt Stage 1");
      }
    }
    const rawTrace = assisted.execution_trace;
    if (rawTrace != null && !isPlainObject(rawTrace)) {
      issues.push("Stage 2: execution trace is malformed");
    } else if (isPlainObject(rawTrace)) {
      const trace = rawTrace;
      for (const [phase, gate] of [["build", "installs"], ["run", "runs"]] as const) {
        const rawReceipt = trace[phase];
        if (rawReceipt == null) continue;
        if (!isPlainObject(rawReceipt)) {
          issues.push(`Stage 2: ${phase} receipt is malformed`);
          continue;
        }
        const receipt = rawReceipt;
        const reused = phase === "build" && receipt.reused_stage1_image === true;
        if (reused && (receipt.executed !== false || receipt.exit_code != null || receipt.passed !== true || !a[gate])) {
          issues.push("Stage 2: reused build contradicts its execution receipt");
        }
        const okExit = Number.isInteger(receipt.exit_code) && receipt.exit_code === 0;
        if (a[gate] && !reused && (receipt.executed !== true || !okExit || receipt.passed !== true)) {
          issues.push(`Stage 2: ${phase} gate contradicts execution receipt`);
        }
        if ((receipt.executed === false && receipt.exit_code != null) || (receipt.passed === true && !a[gate])) {
          issues.push(`Stage 2: inconsistent ${phase} receipt`);
        }
        if (phase === "run") {
          const invocations = receipt.container_invocations;
          if (invocations !== undefined && invocations !== null) {
            if (!Number.isInteger(invocations) || (invocations as number) < 0) {
              issues.push("Stage 2: container_invocations receipt is malformed");
            } else if (receipt.executed === true && (invocations as number) < 1) {
              issues.push("Stage 2: executed run reports zero container invocations");
            } else if (receipt.executed === false && (invocations as number) !== 0) {
              issues.push("Stage 2: unexecuted run reports container invocations");
            }
          }
          const attempts = receipt.attempts;
          if (attempts !== undefined && attempts !== null) {
            if (!Array.isArray(attempts) || attempts.some((att) => !isPlainObject(att))) {
              issues.push("Stage 2: attempts receipt is malformed");
            } else {
              if (receipt.executed === true && attempts.length === 0) {
                issues.push("Stage 2: executed run has no recorded attempts");
              }
              if (receipt.executed === false && attempts.length > 0) {
                issues.push("Stage 2: unexecuted run records executed attempts");
              }
              if (Number.isInteger(invocations) && (invocations as number) !== attempts.length) {
                issues.push("Stage 2: container_invocations count contradicts attempts");
              }
              if (assisted.passed === true && attempts.length > 0) {
                const adoptedOk = attempts.some(
                  (att) =>
                    att.adopted === true &&
                    Number.isInteger(att.exit_code) &&
                    att.exit_code === 0 &&
                    att.runs !== false &&
                    att.io_passed !== false,
                );
                if (!adoptedOk) {
                  issues.push("Stage 2: passing run has no passing adopted attempt");
                }
              }
            }
          }
        }
      }
      for (const [field, gate] of [["io_verified", "io"], ["content_verified", "content"]] as const) {
        const observed = trace[field];
        if (observed !== undefined && observed !== Boolean(a[gate])) {
          issues.push(`Stage 2: inconsistent ${field}`);
        }
      }
    }
    if (a.io && isPlainObject(assisted.io_detail) && assisted.io_detail.passed === false) {
      issues.push("Stage 2: output validation failed");
    }
    if (a.content && isPlainObject(assisted.content_detail) && assisted.content_detail.passed === false) {
      issues.push("Stage 2: content validation failed");
    }
  }
  if (!issues.length) return raw;

  // A corrupt record is an evaluator problem, not a new failure of the tool.
  // Withdraw every derived positive claim together; keep commands/logs as evidence.
  const reason = "The execution record contains contradictory observations. No execution conclusion is established; inspect the original JSON and logs.";
  const emptyGates = { none: false, available: false, installs: false, runs: false, io: false, content: false };
  return {
    ...raw,
    contract_validation: { valid: false, issues },
    gates: emptyGates,
    level: "none",
    label: "Inconsistent execution evidence",
    verdict: { code: "undetermined", title: "Inconsistent execution evidence", basis: "strhub_infra", reason,
      content_verified: false, readme_gaps: [], blockers: [] },
    step1: { code: "ours", headline: "Inconsistent execution evidence", body: reason, missing: [], missing_text: [], guide: "" },
    certificate: null,
    output_verification: { io_passed: false, content_verified: false, status: "no_output" },
    ...(assisted ? { assisted_run: { ...assisted, passed: false, content_verified: false, gates: emptyGates, level: "none" } } : (rawAssisted != null ? { assisted_run: null } : {})),
  };
}
