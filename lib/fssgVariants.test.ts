import { describe, expect, it } from "vitest";
import raw from "@/data/fssg_variant_frequencies.json";
import { FSSG_MARKERS } from "@/app/tools/str-motif-explorer/data/fssgData";
import {
  FSSG_VARIANT_GNOMAD,
  FSSG_VARIANT_POPULATIONS,
  fssgVariantsOf,
  variantRegion,
  type FssgVariant,
} from "./fssgVariants";
import counts from "@/data/fssg_variant_counts.json";
import { fssgVariantsAnchor, markerIdOfFssgLocus } from "./fssgMarkerPages";
import { buildMarkerSummary, indexableMarkerIds } from "./marker-summary";

const PUBLISHED = Object.keys(FSSG_MARKERS);
const SHEET = raw.variants as Record<string, FssgVariant[]>;

describe("FSSG variant frequencies", () => {
  it("reads the gnomAD release and the five population groups from the sheet", () => {
    expect(FSSG_VARIANT_GNOMAD).toMatch(/^gnomAD v\d+(\.\d+)+$/);
    expect(FSSG_VARIANT_POPULATIONS).toHaveLength(5);
  });

  it("gives every locus of the sheet to at least one published FSSG row", () => {
    for (const name of Object.keys(SHEET)) {
      const rows = PUBLISHED.filter((locus) => fssgVariantsOf(locus, PUBLISHED) === SHEET[name]);
      expect(rows.length, name).toBeGreaterThan(0);
    }
  });

  it("places every variant inside the full range of a row that carries it", () => {
    for (const [name, variants] of Object.entries(SHEET)) {
      const rows = PUBLISHED.filter((locus) => fssgVariantsOf(locus, PUBLISHED) === variants).map(
        (locus) => FSSG_MARKERS[locus],
      );
      for (const v of variants) {
        const inside = rows.some(
          (row) =>
            row.fullRange &&
            row.fullRange.chrom === v.chrom &&
            row.fullRange.start <= v.start &&
            v.end <= row.fullRange.end,
        );
        expect(inside, `${name} ${v.rs ?? v.start}`).toBe(true);
        expect(v.start, `${name} ${v.rs ?? v.start}`).toBeLessThanOrEqual(v.end);
      }
    }
  });

  it("keeps five frequencies between 0 and 1 wherever the sheet gives any", () => {
    for (const [name, variants] of Object.entries(SHEET)) {
      for (const v of variants) {
        for (const values of [v.minorAlleleFrequencies, v.alternateAlleleFrequencies]) {
          if (!values) continue;
          expect(values, `${name} ${v.rs}`).toHaveLength(5);
          for (const f of values) {
            expect(f, `${name} ${v.rs}`).toBeGreaterThanOrEqual(0);
            expect(f, `${name} ${v.rs}`).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it("classifies a variant against a minimum range by coordinates alone", () => {
    const minimum = { start: 100, end: 120 };
    expect(variantRegion({ start: 99, end: 99 }, minimum)).toBe("before");
    expect(variantRegion({ start: 100, end: 100 }, minimum)).toBe("minimum");
    expect(variantRegion({ start: 120, end: 120 }, minimum)).toBe("minimum");
    expect(variantRegion({ start: 121, end: 124 }, minimum)).toBe("after");
    // A deletion that starts in the flank and ends in the range touches the range.
    expect(variantRegion({ start: 97, end: 101 }, minimum)).toBe("minimum");
    expect(variantRegion({ start: 5000, end: 5001 }, { start: 5001, end: 5001 })).toBe("minimum");
  });

  it("shares the variants of a group the sheet names by prefix among its rows", () => {
    const groups = Object.keys(SHEET).filter((name) => !PUBLISHED.includes(name));
    for (const name of groups) {
      const rows = PUBLISHED.filter((locus) => locus.startsWith(name));
      expect(rows.length, name).toBeGreaterThan(1);
      for (const locus of rows) expect(fssgVariantsOf(locus, PUBLISHED), locus).toBe(SHEET[name]);
    }
    expect(fssgVariantsOf("NOT-A-LOCUS", PUBLISHED)).toEqual([]);
  });
});

describe("links from an FSSG row to its variant table", () => {
  it("counts, per published row, the variants the marker page lists for it", () => {
    for (const locus of PUBLISHED) {
      const n = fssgVariantsOf(locus, PUBLISHED).length;
      expect((counts.counts as Record<string, number>)[locus] ?? 0, locus).toBe(n);
    }
    expect(counts.gnomad).toBe(FSSG_VARIANT_GNOMAD);
  });

  it("points every row to the marker page that shows it, and to none when no page does", () => {
    const showing: Record<string, string[]> = {};
    for (const id of indexableMarkerIds()) {
      for (const c of buildMarkerSummary(id)?.fssg?.components ?? []) {
        (showing[c.locus] ??= []).push(id);
      }
    }
    for (const locus of PUBLISHED) {
      expect(showing[locus]?.length ?? 0, locus).toBeLessThanOrEqual(1);
      expect(markerIdOfFssgLocus(locus), locus).toBe(showing[locus]?.[0] ?? null);
    }
  });

  it("shows on that page every variant the count announces", () => {
    for (const [locus, n] of Object.entries(counts.counts)) {
      const id = markerIdOfFssgLocus(locus);
      if (!id) continue;
      const shown = buildMarkerSummary(id)?.fssg?.components.find((c) => c.locus === locus);
      expect(shown?.variants.length, locus).toBe(n);
    }
  });

  it("gives each copy of a multi-copy locus its own anchor on the shared page", () => {
    expect(markerIdOfFssgLocus("DYS385 a")).toBe(markerIdOfFssgLocus("DYS385 b"));
    expect(fssgVariantsAnchor("DYS385 a")).not.toBe(fssgVariantsAnchor("DYS385 b"));
    expect(markerIdOfFssgLocus("Penta E")).toBe("pentae");
  });
});

describe("variants on the marker summary", () => {
  it("lists them in genomic order, each with its place around the minimum range", () => {
    for (const id of ["d13s317", "tpox", "dys391", "dxs8378"]) {
      for (const component of buildMarkerSummary(id)?.fssg?.components ?? []) {
        const starts = component.variants.map((v) => v.start);
        expect(starts, id).toEqual([...starts].sort((a, b) => a - b));
        for (const v of component.variants) {
          const min = component.minimumRange!;
          const expected = v.end < min.start ? "before" : v.start > min.end ? "after" : "minimum";
          expect(v.region, `${id} ${v.rs}`).toBe(expected);
        }
      }
    }
  });

  it("shows the alternate allele frequency, falling back to the minor allele's", () => {
    let alternate = 0;
    let minor = 0;
    let none = 0;
    for (const locus of PUBLISHED) {
      const id = locus.toLowerCase().replace(/[\s-]/g, "");
      for (const component of buildMarkerSummary(id)?.fssg?.components ?? []) {
        for (const v of component.variants) {
          if (v.frequencyOf === "alternate") alternate++;
          else if (v.frequencyOf === "minor") minor++;
          else none++;
          expect(v.frequencies === null, `${locus} ${v.rs}`).toBe(v.frequencyOf === null);
        }
      }
    }
    expect(alternate).toBeGreaterThan(minor + none);
  });

  it("carries the heading data of the table", () => {
    const fssg = buildMarkerSummary("d13s317")?.fssg;
    expect(fssg?.variantSource).toEqual({
      gnomad: FSSG_VARIANT_GNOMAD,
      populations: FSSG_VARIANT_POPULATIONS,
    });
    expect(fssg?.components[0].variants.length).toBe(SHEET["D13S317"].length);
  });
});
