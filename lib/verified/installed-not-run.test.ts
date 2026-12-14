import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import en from "@/lib/i18n/locales/en/verified";
import es from "@/lib/i18n/locales/es/verified";
import pt from "@/lib/i18n/locales/pt/verified";
import { buildHumanConclusion } from "@/components/verified/report/human-conclusion";
import { VerificationData } from "@/components/verified/report/verification";
import { OptionGuideLink } from "@/components/verified/option-guide-link";
import type { VerifiedReport } from "@/types/verified";
import { DATASET_PROVENANCE } from "./dataset-provenance";
import { anyRunExecuted, documentedRunExecuted } from "./gate-state";
import { INPUT_TYPES } from "./submission";

vi.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({ t: (key: string) => key, language: "en" }),
}));

type Dict = Record<string, unknown>;

function makeT(localeObj: Dict) {
  return (key: string, params?: Record<string, string>): string => {
    let cur: unknown = localeObj;
    for (const part of key.split(".")) {
      if (cur && typeof cur === "object" && part in (cur as Dict)) cur = (cur as Dict)[part];
      else return key;
    }
    if (typeof cur !== "string") return key;
    let out = cur;
    for (const [k, v] of Object.entries(params ?? {})) out = out.replaceAll(`{${k}}`, v);
    return out;
  };
}

// An invented tool: installed, then the documented command was never run
// because it still carried a value to fill in.
function installedNotRun(over: Partial<VerifiedReport> = {}): VerifiedReport {
  return {
    schema: "strhub-verified/1",
    tool: { name: "PanelTally", version: "2.1" },
    source: { repo: "https://github.com/example-org/PanelTally", ref_resolved: "abcdef1" },
    environment: { source: "documented", os: ["ubuntu-22.04"] },
    generated: "2026-12-07T10:00:00Z",
    gates: { none: false, available: true, installs: true, runs: false, io: false, content: false },
    level: "installs",
    verdict: { code: "undetermined", title: "Could not be determined", reason: "An invented reason.", basis: "recipe" },
    run: { cmd: "paneltally -k markerSheet /data/in/sample.fastq", step_outcome: "skipped" },
    step1: { code: "cannot_tell" },
    assisted_run: { attempted: false, passed: false, level: "none", adjustments: [] },
    scope: "Execution scope",
    ...over,
  } as VerifiedReport;
}

describe("a command stopped before it ran", () => {
  it("is installed, not run, by the same criterion as the engine", () => {
    const r = installedNotRun();
    expect(documentedRunExecuted(r)).toBe(false);
    expect(anyRunExecuted(r)).toBe(false);
  });

  it.each([
    ["the run step reported failure", { run: { cmd: "x", step_outcome: "failure" } }],
    ["the run step reported fail", { run: { cmd: "x", step_outcome: "fail" } }],
    ["the verdict is a run that failed", { run: null, verdict: { code: "fails", title: "Fails", reason: "r" } }],
    ["the run left a log", { run: null, diagnostics: { external: [{ id: "bad_option", severity: "error", title: "t" }] } }],
  ])("a command that did run is still reported as run when %s", (_why, over) => {
    expect(documentedRunExecuted(installedNotRun(over as Partial<VerifiedReport>))).toBe(true);
  });

  it("installing alone is not an executed assisted run", () => {
    const r = installedNotRun({
      assisted_run: {
        attempted: true, passed: false, level: "installs", adjustments: [],
        gates: { available: true, installs: true, runs: false, io: false, content: false },
      },
    });
    expect(documentedRunExecuted(r)).toBe(false);
    expect(anyRunExecuted(r)).toBe(false);
  });

  it.each([
    ["en", en, "installed properly", "basic setup steps are missing"],
    ["es", es, "se instaló correctamente", "faltan pasos básicos"],
    ["pt", pt, "foi instalado corretamente", "faltam etapas básicas"],
  ])("the %s conclusion says it installed and did not run", (_lang, dict, said, notSaid) => {
    const t = makeT(dict as unknown as Dict);
    const { items } = buildHumanConclusion(installedNotRun(), false, t);
    const work = items[0].body;
    expect(work).toContain(said);
    expect(work.toLowerCase()).not.toContain(notSaid.toLowerCase());
    expect(items[1].body).not.toBe(t("verified.humanConclusion.docsCannotTell"));
    expect(items[2].body).toBe(t("verified.humanConclusion.dataNone"));
  });

  it("not installed keeps its own conclusion", () => {
    const t = makeT(en as unknown as Dict);
    const r = installedNotRun({ gates: { none: false, available: true, installs: false, runs: false, io: false, content: false } });
    const { items } = buildHumanConclusion(r, false, t);
    expect(items[0].body).not.toBe(t("verified.humanConclusion.workInstalledNotRun"));
  });
});

describe("verification data for a dataset that was not processed", () => {
  const provenance = [{ type: "illumina-str-fastq", ...DATASET_PROVENANCE["illumina-str-fastq"] }];
  const render = (installsPassed: boolean, runExecuted?: boolean) =>
    renderToStaticMarkup(createElement(VerificationData, {
      provenance, hasStrhubFixture: true, installsPassed, runExecuted,
    }));

  it("installed but not run: selected, not executed, and the loci are not called tested", () => {
    const html = render(true, false);
    expect(html).toContain("verified.data.noteNotExecuted");
    expect(html).toContain("verified.data.noOwnDataNotExecuted");
    expect(html).toContain("verified.data.lociSelected");
    expect(html).not.toContain("verified.data.lociTested");
  });

  it("not installed: the installation wording, and the loci are not called tested", () => {
    const html = render(false);
    expect(html).toContain("verified.data.noteNotRun");
    expect(html).toContain("verified.data.lociSelected");
    expect(html).not.toContain("verified.data.lociTested");
  });

  it("run: the loci are the ones tested", () => {
    const html = render(true, true);
    expect(html).toContain("verified.data.note<");
    expect(html).toContain("verified.data.lociTested");
  });

  it.each([["en", en], ["es", es], ["pt", pt]])("%s has every wording it can show", (_lang, dict) => {
    const t = makeT(dict as unknown as Dict);
    for (const key of ["noteNotExecuted", "noOwnDataNotExecuted", "lociSelected"]) {
      expect(t(`verified.data.${key}`)).not.toBe(`verified.data.${key}`);
    }
  });
});

describe("the FASTQ reference dataset is named as the registry and the PDF name it", () => {
  it.each([["en", en], ["es", es], ["pt", pt]])("%s names the ForenSeq slice and no other kit", (_lang, dict) => {
    const name = makeT(dict as unknown as Dict)("verified.data.provenance.illumina-str-fastq.name");
    expect(name).toContain("mds2-2157");
    expect(name).toContain("ForenSeq");
    expect(name).toContain("NTD01");
    expect(name).not.toContain("PowerSeq");
  });

  it("the submission form's dataset detail names the same slice", () => {
    const fastq = INPUT_TYPES.find((it) => it.slug === "illumina-str-fastq");
    expect(fastq?.externalDataset?.detail).toContain("ForenSeq");
    expect(fastq?.externalDataset?.detail).not.toContain("PowerSeq");
    expect(fastq?.description).not.toContain("PowerSeq");
  });
});

describe("option card guide link", () => {
  it("wraps inside its card instead of overflowing on one line", () => {
    const html = renderToStaticMarkup(createElement(OptionGuideLink, {
      href: "/verified/requirements",
      label: "Ver los requisitos de documentación para la verificación automática",
    }));
    expect(html).toContain("whitespace-normal");
    expect(html).not.toContain("whitespace-nowrap");
    expect(html).toContain("max-w-full");
    expect(html).toContain("h-auto");
    expect(html).not.toMatch(/[\s"]h-8[\s"]/);   // the fixed one-line height is gone (min-h-8 stays)
  });
});
