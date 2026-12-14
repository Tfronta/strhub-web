import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { VerifiedIoOutput } from "@/types/verified";
import { OutputContent } from "@/components/verified/report/output";
import { AuthorKnownIssues, EvidenceList } from "@/components/verified/report/findings";
import { TechnicalAnnex } from "@/components/verified/report/technical-annex";
import { vcfFileEvidence } from "./output-evidence";

vi.mock("@/contexts/language-context", () => ({ useLanguage: () => ({ t: (k: string) => k, language: "en" }) }));

describe("VCF structural evidence", () => {
  it("does not reinterpret a legacy call count as a data-row count", () => {
    expect(vcfFileEvidence({ format: "vcf", records: 0, uncalled_rows: 5 })).toEqual([]);
  });
  it("shows every inspected file even without plausibility stats", () => {
    const io: VerifiedIoOutput = { validation_profile: "strhub-vcf-structure/1", files: [
      { resolved: "a.vcf", validation_status: "valid", records: 7, called_records: 3, uncalled_rows: 4, records_without_gt: 0 },
      { resolved: "b.vcf", validation_status: "invalid", records: 0, parse_error: "line 8: invalid GT syntax" },
    ] };
    const html = renderToStaticMarkup(createElement(OutputContent, { stats: undefined, io }));
    expect(html).toContain("a.vcf"); expect(html).toContain("b.vcf");
    expect(html).toContain("invalid GT syntax");
    expect(html).not.toContain("verified.content.noOutputGenerated");
    expect(html).toContain("verified.vcfEvidence.called");
    const failedRow = html.slice(html.indexOf("b.vcf"));
    expect(failedRow).toContain("—");
    expect(failedRow).not.toContain(">0<");
  });
  it("labels unsupported features as evaluator limits", () => {
    const io: VerifiedIoOutput = { validation_profile: "strhub-vcf-structure/1", files: [
      { resolved: "future.vcf", validation_status: "unsupported", records: 0 },
    ] };
    const html = renderToStaticMarkup(createElement(OutputContent, { stats: undefined, io }));
    expect(html).toContain("verified.vcfEvidence.unsupported");
    expect(html).not.toContain("verified.vcfEvidence.invalid");
  });

  it("aligns Output file with contentResolved and suppresses mismatched auxiliary outputPreview", () => {
    const io: VerifiedIoOutput = {
      path: "**/*.t[sx][vt]",
      resolved: "out_dir/details/chr19/phased_reads.txt",
      format: "tsv",
      passed: true,
    };
    const htmlMismatch = renderToStaticMarkup(
      createElement(OutputContent, {
        stats: { rows: 20, distinct_str_loci: 20, str_loci: ["CSF1PO", "TH01"] },
        io,
        contentResolved: "out_dir/sample.summary.tsv",
        outputPreview: {
          leg: "assisted",
          file: "out_dir/details/chr19/phased_reads.txt",
          size_bytes: 120,
          binary: false,
          truncated: false,
          lines: ["read1\t12"],
        },
      }),
    );
    expect(htmlMismatch).toContain("out_dir/sample.summary.tsv");
    expect(htmlMismatch).not.toContain("phased_reads.txt");

    const htmlMatch = renderToStaticMarkup(
      createElement(OutputContent, {
        stats: { rows: 20, distinct_str_loci: 20, str_loci: ["CSF1PO", "TH01"] },
        io,
        contentResolved: "out_dir/sample.summary.tsv",
        outputPreview: {
          leg: "assisted",
          file: "out_dir/sample.summary.tsv",
          size_bytes: 200,
          binary: false,
          truncated: false,
          lines: ["#locus\tallele1\tallele2", "CSF1PO\t10\t12"],
        },
      }),
    );
    expect(htmlMatch).toContain("out_dir/sample.summary.tsv");
    expect(htmlMatch).toContain("CSF1PO\t10\t12");
  });

  it("renders inline code tags in AuthorKnownIssues and EvidenceList instead of raw backticks", () => {
    const knownHtml = renderToStaticMarkup(
      createElement(AuthorKnownIssues, {
        items: [{ heading: "Limitations", line: 42, text: "Motifs like `GCCA` require `-i` input." }],
      }),
    );
    expect(knownHtml).toContain("<code");
    expect(knownHtml).toContain("GCCA</code>");
    expect(knownHtml).not.toContain("`GCCA`");

    const evHtml = renderToStaticMarkup(
      createElement(EvidenceList, {
        evidence: [
          {
            claim: "input_type",
            kind: "readme",
            path: "README.md",
            line: 15,
            url: "https://github.com/example-org/tool/blob/main/README.md#L15",
            text: "Pass `-i` with an aligned `.bam` file.",
          },
        ],
      }),
    );
    expect(evHtml).toContain("<code");
    expect(evHtml).toContain("-i</code>");
    expect(evHtml).not.toContain("`-i`");
  });

  it("renders full Run 2 mkdir command and reused Stage 1 container note in TechnicalAnnexSection", () => {
    const annexHtml = renderToStaticMarkup(
      createElement(TechnicalAnnex, {
        defaultOpen: true,
        preferredStrictLeg: "build",
        installBlocked: false,
        report: {
          schema: "strhub-verified/report/1",
          generated: "2026-12-14T18:00:00Z",
          tool: { name: "RepeatTool", version: "1.0.0" },
          source: { repo: "https://github.com/example-org/RepeatTool", ref: "a".repeat(40), ref_resolved: "a".repeat(40) },
          environment: { os: ["ubuntu-22.04"], source: "documented" },
          level: "installs",
          scope: "Reproducible execution only",
          gates: { none: false, available: true, installs: true, runs: false, io: false, content: false },
          assisted_run: {
            attempted: true,
            evaluated: true,
            passed: true,
            level: "content",
            gates: { available: true, installs: true, runs: true, io: true, content: true },
            adjustments: [],
            execution_trace: {
              build: { planned: false, executed: false, reused_stage1_image: true, exit_code: 0, passed: true },
              run: { planned: true, executed: true, exit_code: 0, passed: true },
            },
            verified_commands: {
              run: "python3 tool.py -i /data/in/input.bam -o nested_out/run1",
              mkdir_dirs: ["nested_out"],
              dockerfile: "FROM ubuntu:22.04\nRUN unused_unbuilt_layer\n",
            },
          },
        },
        strictLogs: [],
        assistedLogs: [],
      }),
    );
    expect(annexHtml).toContain("mkdir -p nested_out &amp;&amp; python3 tool.py -i /data/in/input.bam -o nested_out/run1");
    expect(annexHtml).toContain("verified.annex.run2ReusedStage1Image");
    expect(annexHtml).not.toContain("unused_unbuilt_layer");
  });
});
