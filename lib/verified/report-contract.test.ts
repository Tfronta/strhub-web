import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { normalizeTrialReport } from "./report-contract";
import { anyRunExecuted, documentedRunExecuted } from "./gate-state";
import { badgeFor, unifiedReportBadge } from "./badge";
import { classifyAuto, classifyManual } from "./status-summary";
import { VerificationStatusTags } from "@/components/verified/status-tags";
import { VerifiedReportBody } from "@/components/verified/report/verified-report-body";
import { translate } from "@/lib/translations";
import type { VerifiedReport } from "@/types/verified";
// Produced by report.py in test_h5_bundled_example_preserves_failed_format_io_and_serializes_execution_basis.
// Execution is simulated by that engine integration test; this is not a published tool result.
import bundledArtifact from "./__fixtures__/bundled-example-contract.json";

vi.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({ t: (k: string) => translate("es", k), language: "es" }),
}));

function fixture(): VerifiedReport {
  return {
    schema: "strhub-verified/report/1", generated: "2026-12-13T12:00:00Z",
    tool: { name: "Fictional reader", version: "test" },
    source: { repo: "https://github.com/fictional/reader", ref: "a".repeat(40) },
    environment: { os: ["ubuntu-22.04"] },
    level: "installs", scope: "Single sample",
    gates: { none: false, available: true, installs: true, runs: false, io: false, content: false },
    verdict: { code: "undetermined", title: "Not established", reason: "No complete procedure admitted" },
    assisted_run: {
      attempted: true, passed: true, level: "io", adjustments: [],
      gates: { available: true, installs: true, runs: true, io: true, content: false },
      execution_trace: {
        build: { planned: [], executed: false, reused_stage1_image: true, exit_code: null, passed: true },
        run: { planned: "reader --reads sample.bam", executed: true, exit_code: 0, passed: true },
        io_verified: true, content_verified: false,
      },
    },
  };
}

describe("execution observations govern every presentation", () => {
  it("reads the current engine artifact without confusing bundled and external evidence", () => {
    const raw = bundledArtifact as unknown as VerifiedReport;
    expect(normalizeTrialReport(raw)).toBe(raw);
    expect(raw.verdict?.code).toBe("undetermined");
    expect(raw.assisted_run?.execution_basis).toBe("example");
    expect(raw.assisted_run?.passed).toBe(true);
    expect(raw.assisted_run?.content_verified).toBe(false);
    expect(raw.assisted_run?.source_integrity?.scope).toBe("host_checkout_only");
    expect(raw.assisted_run?.execution_trace?.run?.container_invocations).toBe(1);
  });
  it.each([1, 17, 137, null])("withdraws all positive claims for exit code %s", (rc) => {
    const raw = fixture();
    raw.assisted_run!.execution_trace!.run!.exit_code = rc;
    const original = JSON.stringify(raw);
    const report = normalizeTrialReport(raw);
    expect(report.contract_validation?.valid).toBe(false);
    expect(report.assisted_run?.passed).toBe(false);
    expect(report.level).toBe("none");
    expect(report.verdict?.code).toBe("undetermined");
    expect(report.step1?.code).toBe("ours");
    expect(report.certificate).toBeNull();
    expect(report.output_verification?.io_passed).toBe(false);
    expect(unifiedReportBadge(report, null, false, (k) => translate("en", k)).tone).toBe("grey");
    expect(normalizeTrialReport(report)).toBe(report);
    expect(JSON.stringify(raw)).toBe(original);
  });

  it("retains coherent zero-content runs and legacy reports without inventing receipts", () => {
    const raw = fixture();
    expect(normalizeTrialReport(raw)).toBe(raw);
    delete raw.assisted_run!.execution_trace;
    expect(normalizeTrialReport(raw)).toBe(raw);
  });

  it("does not use a reuse flag to hide a failed build", () => {
    const raw = fixture();
    Object.assign(raw.assisted_run!.execution_trace!.build!, { executed: true, exit_code: 137 });
    expect(normalizeTrialReport(raw).contract_validation?.valid).toBe(false);
  });

  it("does not turn installation into execution", () => {
    const raw = fixture();
    raw.assisted_run!.passed = false;
    raw.assisted_run!.gates.runs = raw.assisted_run!.gates.io = false;
    raw.assisted_run!.execution_trace!.run = { planned: true, executed: false, passed: false, exit_code: null };
    raw.assisted_run!.execution_trace!.io_verified = false;
    expect(normalizeTrialReport(raw)).toBe(raw);
    expect(anyRunExecuted(raw)).toBe(false);
    raw.assisted_run!.execution_trace!.run = { planned: true, executed: true, passed: false, exit_code: 17 };
    expect(normalizeTrialReport(raw)).toBe(raw);
    expect(anyRunExecuted(raw)).toBe(true);
  });

  it.each(["skipped", "cancelled", "failure"])("rejects positive gates with a %s strict outcome", (outcome) => {
    const raw = fixture();
    raw.gates = { ...raw.gates, installs: true, runs: true, io: true };
    raw.verdict = { code: "runs", title: "Runs", reason: "stale success" };
    raw.run = { cmd: "reader", step_outcome: outcome };
    expect(normalizeTrialReport(raw).contract_validation?.valid).toBe(false);
  });

  it("blocks a contradictory published report before rendering its success panels", () => {
    const raw = fixture();
    raw.assisted_run!.execution_trace!.run!.exit_code = 137;
    const html = renderToStaticMarkup(createElement(VerifiedReportBody, { report: raw, slug: "fictional-reader", logs: [] }));
    expect(html).toContain("Evidencia de ejecución contradictoria");
    expect(html).not.toContain("verified-assisted-run");
    expect(html).not.toContain("Corre con ajustes");
  });

  it("accepts Stage 1 bundled-example passes without false contract failure", () => {
    const raw = fixture();
    delete raw.assisted_run;
    raw.level = "installs";
    raw.gates = { none: false, available: true, installs: true, runs: false, io: false, content: false, example: true };
    raw.run = { cmd: "reader --bams examples/a.bam,examples/b.bam", step_outcome: "skipped" };
    raw.verdict = { code: "runs", basis: "example", title: "Runs as documented", reason: "Bundled example produced output" };
    expect(normalizeTrialReport(raw)).toBe(raw);
    expect(documentedRunExecuted(raw)).toBe(true);
    expect(unifiedReportBadge(raw, null, false, (k) => translate("en", k))).toEqual({
      label: translate("en", "verified.unifiedHeadline.runs"),
      tone: "green",
    });

    const missingExGate = structuredClone(raw);
    missingExGate.gates.example = false;
    expect(normalizeTrialReport(missingExGate).contract_validation?.valid).toBe(false);
  });

  it("rejects cross-stage, container_invocations, detail, and malformed receipt contradictions", () => {
    const reusedUnbuilt = fixture();
    reusedUnbuilt.gates.installs = false;
    reusedUnbuilt.level = "available";
    expect(normalizeTrialReport(reusedUnbuilt).contract_validation?.valid).toBe(false);

    const availMismatch = fixture();
    availMismatch.gates = { none: false, available: false, installs: false, runs: false, io: false, content: false };
    availMismatch.assisted_run!.execution_trace!.build = { planned: ["make"], executed: true, exit_code: 0, passed: true };
    expect(normalizeTrialReport(availMismatch).contract_validation?.valid).toBe(false);

    const zeroInvocations = fixture();
    zeroInvocations.assisted_run!.execution_trace!.run!.container_invocations = 0;
    expect(normalizeTrialReport(zeroInvocations).contract_validation?.valid).toBe(false);

    const badExitBool = fixture();
    (badExitBool.assisted_run!.execution_trace!.run as unknown as { exit_code: unknown }).exit_code = true;
    expect(normalizeTrialReport(badExitBool).contract_validation?.valid).toBe(false);

    const malformedTrace = fixture();
    (malformedTrace.assisted_run as unknown as { execution_trace: unknown }).execution_trace = "corrupt";
    expect(() => normalizeTrialReport(malformedTrace)).not.toThrow();
    expect(normalizeTrialReport(malformedTrace).contract_validation?.valid).toBe(false);

    const badIoDetail = fixture();
    badIoDetail.gates = { none: false, available: true, installs: true, runs: true, io: true, content: false };
    badIoDetail.io_detail = { passed: false, outputs: [] };
    expect(normalizeTrialReport(badIoDetail).contract_validation?.valid).toBe(false);
  });

  it("degrades catalog rows and corrupt manual companions across badges, tags, and detail view", () => {
    const tEn = (k: string) => translate("en", k);
    expect(badgeFor({ level: "content", verdict: "runs", contract_valid: false }, tEn)).toEqual({
      label: "Inconsistent execution evidence",
      tone: "grey",
    });
    expect(classifyAuto({ level: "content", verdict: "runs", contract_valid: false }).kind).toBe("invalid");
    expect(classifyManual({ level: "content", verdict: "runs", instrument: "curated", contract_valid: false })).toBeNull();

    const tagHtml = renderToStaticMarkup(
      createElement(VerificationStatusTags, {
        autoRow: { level: "content", verdict: "runs", contract_valid: false },
        manualRow: { level: "content", verdict: "runs", instrument: "curated", contract_valid: false },
      }),
    );
    expect(tagHtml).toContain("Evidencia de ejecución contradictoria");

    const baseFail: VerifiedReport = {
      schema: "strhub-verified/1",
      generated: "2026-12-13T12:00:00Z",
      tool: { name: "Fictional reader", version: "test" },
      source: { repo: "https://github.com/fictional/reader", ref: "a".repeat(40), ref_resolved: "a".repeat(40) },
      environment: { os: ["ubuntu-22.04"] },
      level: "available",
      scope: "Single sample",
      gates: { none: false, available: true, installs: false, runs: false, io: false, content: false },
      verdict: { code: "fails", title: "Stops", reason: "Build failed" },
    };
    const corruptManual = fixture();
    corruptManual.instrument = "curated";
    corruptManual.assisted_run!.execution_trace!.run!.exit_code = 137;
    const html = renderToStaticMarkup(
      createElement(VerifiedReportBody, {
        report: baseFail,
        slug: "fictional-reader",
        logs: [],
        note: {
          row: {
            slug: "fictional-reader",
            sha: "a".repeat(40),
            instrument: "curated",
            retired: null,
            version: "test",
            variant: null,
            committed: null,
            generated: "2026-12-13T12:00:00Z",
            level: "content",
            verdict: "runs",
            errors_reported: false,
            dataset_types: [],
            report: "fictional-reader.json",
            page: "fictional-reader.html",
            pdf: "fictional-reader.pdf",
            isAlias: false,
            isNewest: true,
          },
          report: corruptManual,
        },
      }),
    );
    expect(html).not.toContain("verified-manual-run");
    expect(html).not.toContain("Corre con preparación manual");
  });
});
