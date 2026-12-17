/**
 * Pure classification, sorting, and filtering rules for STRhub Verified's
 * 2-line Automatic vs Manual status tags across the catalogue, submit notice,
 * and report headers.
 */
import type { VerifiedInstrument, VerifiedLevel } from "@/types/verified";

export const LEVEL_RANK: Record<VerifiedLevel, number> = {
  none: 0,
  available: 1,
  installs: 2,
  runs: 3,
  io: 4,
  content: 5,
};

export interface StatusRowInput {
  contract_valid?: boolean;
  level: VerifiedLevel;
  verdict?: string | null;
  errors_reported?: boolean;
  instrument?: VerifiedInstrument | null;
  assisted_attempted?: boolean;
  assisted_runs?: boolean;
  assisted_level?: VerifiedLevel | null;
  out_of_scope?: boolean;
  cli_mapping_paused?: boolean;
}

export type AutoStatusKind =
  | "pass"
  | "pass_errors"
  | "pass_adjusted"
  | "fail"
  | "undetermined"
  | "cli_paused"
  | "out_of_scope"
  | "invalid"
  | "none";

export type ManualStatusKind = "pass" | "pass_errors" | "fail";

export interface AutoStatusSummary {
  kind: AutoStatusKind;
  gatesPassed: number;
}

export interface ManualStatusSummary {
  kind: ManualStatusKind;
  gatesPassed: number;
}

export type CatalogFilter =
  | "all"
  | "auto"
  | "assisted"
  | "manual_pass"
  | "fail"
  | "undetermined"
  | "out_of_scope";

export type PrimaryOutcomeCategory = Exclude<CatalogFilter, "all">;

function isPassingRun(row: StatusRowInput): boolean {
  if (row.verdict) return row.verdict === "runs";
  return row.level === "io" || row.level === "content";
}

export function classifyAuto(
  row: StatusRowInput | null | undefined,
): AutoStatusSummary {
  if (!row || row.instrument === "curated") {
    return { kind: "none", gatesPassed: 0 };
  }
  if (row.contract_valid === false) {
    return { kind: "invalid", gatesPassed: 0 };
  }
  const gatesPassed = LEVEL_RANK[row.level] ?? 0;
  if (isPassingRun(row)) {
    return {
      kind: row.errors_reported ? "pass_errors" : "pass",
      gatesPassed,
    };
  }
  if (row.assisted_runs) {
    const assistedGates = LEVEL_RANK[row.assisted_level ?? "io"] ?? 4;
    return {
      kind: "pass_adjusted",
      gatesPassed: assistedGates,
    };
  }
  const s2Attempted = Boolean(row.assisted_attempted || row.assisted_level != null);
  if (s2Attempted || row.verdict === "fails") {
    const effLevel = s2Attempted ? (row.assisted_level ?? row.level) : row.level;
    return {
      kind: "fail",
      gatesPassed: LEVEL_RANK[effLevel] ?? 0,
    };
  }
  if (row.cli_mapping_paused) {
    return { kind: "cli_paused", gatesPassed };
  }
  if (row.out_of_scope || row.verdict === "out_of_scope") {
    return { kind: "out_of_scope", gatesPassed };
  }
  if (row.verdict === "undetermined") {
    return { kind: "undetermined", gatesPassed };
  }
  return { kind: "fail", gatesPassed };
}

export function classifyManual(
  row: StatusRowInput | null | undefined,
): ManualStatusSummary | null {
  if (!row || row.contract_valid === false) return null;
  const gatesPassed = LEVEL_RANK[row.level] ?? 0;
  if (isPassingRun(row)) {
    return {
      kind: row.errors_reported ? "pass_errors" : "pass",
      gatesPassed,
    };
  }
  return { kind: "fail", gatesPassed };
}

/**
 * Smart catalogue ordering:
 *   1. Automatic pass (clean before errors, higher gates first)
 *   2. Manual verified pass (unmodified upstream code ran with prepared env)
 *   3. Automatic fail (reproducible build/run failure)
 *   4. Manual fail (manual review confirmed failure in upstream code)
 *   5. Undetermined / out of scope without a manual review yet
 */
export function rankToolGroup(
  autoRow: StatusRowInput | null | undefined,
  manualRow: StatusRowInput | null | undefined,
): number {
  const auto = classifyAuto(autoRow);
  const manual = classifyManual(manualRow);

  if (auto.kind === "pass") return 400 + auto.gatesPassed;
  if (auto.kind === "pass_errors") return 390 + auto.gatesPassed;
  if (auto.kind === "pass_adjusted") return 350 + auto.gatesPassed;
  if (manual?.kind === "pass") return 300 + manual.gatesPassed;
  if (manual?.kind === "pass_errors") return 290 + manual.gatesPassed;
  if (auto.kind === "fail") return 200 + auto.gatesPassed;
  if (manual?.kind === "fail") return 190 + manual.gatesPassed;
  return 100 + auto.gatesPassed;
}

/**
 * Mutually-exclusive highest outcome category reached across the 3 stages.
 * Every tool belongs to exactly one category so filter counts sum to `All`.
 */
export function primaryOutcomeCategory(
  autoRow: StatusRowInput | null | undefined,
  manualRow: StatusRowInput | null | undefined,
): PrimaryOutcomeCategory {
  const auto = classifyAuto(autoRow);
  const manual = classifyManual(manualRow);
  if (auto.kind === "pass" || auto.kind === "pass_errors") {
    return "auto";
  }
  if (auto.kind === "pass_adjusted") {
    return "assisted";
  }
  if (manual?.kind === "pass" || manual?.kind === "pass_errors") {
    return "manual_pass";
  }
  if (auto.kind === "fail" || manual?.kind === "fail") {
    return "fail";
  }
  if (auto.kind === "out_of_scope") {
    return "out_of_scope";
  }
  return "undetermined";
}

export function matchesCatalogFilter(
  filter: CatalogFilter,
  autoRow: StatusRowInput | null | undefined,
  manualRow: StatusRowInput | null | undefined,
): boolean {
  if (filter === "all") return true;
  return primaryOutcomeCategory(autoRow, manualRow) === filter;
}
