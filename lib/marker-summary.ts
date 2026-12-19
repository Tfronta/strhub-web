// Per-marker summary derived from the static datasets (markerData, pop.STR CE
// frequencies and statistics, 1000 Genomes NGS frequencies, STRidER FSSG).
//
// The marker page is a client component whose tabs mount lazily, so search
// engines only see the Overview. Everything here is plain data computed on the
// server and rendered into that Overview, which is also what makes each marker
// page distinct from the other 227.

import { markerData } from "@/lib/markerData";
import {
  markerFrequenciesCE,
  markerFrequenciesNGS,
  type CEPop,
} from "@/app/marker/[id]/markerFrequencies";
import { markerStatisticsCE } from "@/app/marker/[id]/markerStatisticsCE";
import {
  FSSG_MARKERS,
  isDisplayable,
  type FssgMarker,
} from "@/app/tools/str-motif-explorer/data/fssgData";
import { IGV_MARKER_IDS } from "@/app/tools/igv-viewer/markers";
import strnamingNames from "@/data/strnaming_names.json";
import { FSSG_COMPONENTS } from "@/lib/fssgMarkerPages";
import {
  FSSG_VARIANT_GNOMAD,
  FSSG_VARIANT_POPULATIONS,
  fssgVariantsOf,
  variantRegion,
  type FssgVariantRegion,
} from "@/lib/fssgVariants";
import { HARMONIZED_NOMENCLATURE } from "@/lib/nomenclatureHarmonization";

export type VariantNameStatus = "ok" | "held" | "not_covered";

type StrnamingNames = {
  reference: Record<string, string>;
  strbase: Record<
    string,
    Array<{ h: string; name: string | null; status: VariantNameStatus; isfg?: string; heldCe?: string }>
  >;
};

/** One STRbase Variant Allele's STRNaming result. */
export type VariantName = {
  /** Published STRNaming name; null unless status is "ok". */
  name: string | null;
  status: VariantNameStatus;
  /** The STRbase sequence cut to the ISFG minimum range: the exact STRNaming input. Null when not_covered. */
  isfg: string | null;
  /** For held rows, the CE STRNaming gives, which differs from the STRbase designation. */
  heldCe: string | null;
};
// STRNaming 1.2.1 names over the ISFG minimum range, generated offline and
// verified (see the file's `source` block). Only verified names are stored.
const STRNAMING = strnamingNames as unknown as StrnamingNames;

/**
 * Date of the last change to what marker pages show: the datasets (markerData,
 * frequencies, statistics, FSSG file) or the page template itself. Bump it with
 * such changes: the sitemap reports it as lastmod for /catalog and every
 * marker page, and a stale value tells crawlers there is nothing new to fetch.
 */
export const MARKER_DATA_UPDATED = "2026-09-28";

export const CE_POPS: readonly CEPop[] = [
  "AFR",
  "NAM",
  "EAS",
  "CSA",
  "EUR",
  "MES",
  "OCE",
];

export type MarkerKind = "codis" | "ess" | "autosomal" | "x" | "y";

export type MarkerLink = { id: string; name: string };

export type GenomicSpan = {
  start: number;
  end: number;
  /** Repeat region length in bp (1-based inclusive coordinates). */
  lengthBp: number;
};

export type PopulationSummary = {
  pop: CEPop;
  /** Most frequent allele in this population and its frequency. */
  modalAllele: string;
  modalFrequency: number;
  /** Alleles with a non-zero frequency. */
  alleleCount: number;
  sampleSize: number | null;
  expectedHeterozygosity: number | null;
};

export type FrequencyTable = {
  pops: CEPop[];
  rows: Array<{ allele: string; byPop: Partial<Record<CEPop, number>> }>;
};

/** One FSSG row ("Common Locus Information"), as shown on a marker page. */
export type FssgComponentSummary = {
  /** The FSSG row name, e.g. "TPOX" or "DYS385 a". */
  locus: string;
  /** CE equivalent of the GRCh38 reference allele, as the FSSG gives it. */
  ce: string | null;
  canonicalBracketing: string[];
  historicalBracketing: string | null;
  minimumRange: { chrom: string; start: number; end: number; lengthBp: number } | null;
  /** STRNaming 1.2.1 name of the GRCh38 reference allele over the ISFG minimum range, e.g. "CE13_TCTA[13]". */
  referenceName: string | null;
  /**
   * The FSSG's pointers, verbatim, when the row gives its sequence or bracketing
   * by reference to another row ("See DYS385b sequence"). No name is generated
   * for such a row: the pointer is shown instead.
   */
  crossReference: { sequence: string | null; formatting: string | null } | null;
  /** MPS kits whose amplicon covers the locus, per STRidER's FSSG, each with the range it sequences (GRCh38). */
  kits: Array<{
    /** The product the range applies to: the FSSG column header, narrowed where the FSSG itself narrows it (see kitProduct). */
    name: string;
    /** The FSSG column key, e.g. "PowerSeq 46GY". */
    fssgColumn: string;
    /** The full FSSG column header, verbatim, with the software that defines the range. */
    fssgHeader: string;
    chrom: string;
    start: number;
    end: number;
    length: number;
    /** STRidER's qualifier from the same FSSG cell, verbatim (e.g. "Included in range of DYS460"), unless folded into name. */
    note: string | null;
    /** The FSSG writes this range high coordinate first (reverse strand). */
    reversedInSource: boolean;
    /**
     * Whether the kit range, as the FSSG gives it, contains the row's whole ISFG
     * minimum range. A comparison of two published ranges, not a measure of
     * assay performance; null when the row has no minimum range.
     */
    coversMinimum: boolean | null;
  }>;
  /** The row's Notes cell, verbatim, in English as STRidER writes it. */
  notes: string | null;
  /** The row's SNPs and indels from the FSSG sheet "Variant Frequencies", in genomic order. */
  variants: FssgVariantSummary[];
};

export type FssgVariantSummary = {
  /** rsID as the FSSG writes it; null where it gives none. */
  rs: string | null;
  type: string;
  chrom: string;
  start: number;
  end: number;
  ref: string | null;
  alt: string | null;
  /** Position relative to the row's ISFG minimum range (GRCh38 forward strand); null when the row has none. */
  region: FssgVariantRegion | null;
  /**
   * Five frequencies, one per FSSG population group: of the alternate allele
   * where the FSSG gives them, else of the minor allele; null when it gives none.
   */
  frequencies: number[] | null;
  frequencyOf: "alternate" | "minor" | null;
  /** The FSSG note of the variant, verbatim. */
  note: string | null;
};

export type MarkerSummary = {
  id: string;
  name: string;
  chromosome: string;
  cytogeneticLocation: string | null;
  motif: string | null;
  alternativeMotifs: string[];
  /** "Tetranucleotide", "Pentanucleotide", ... as stored in markerData. */
  repeatType: string | null;
  kind: MarkerKind;
  referenceAllele: string | null;
  /**
   * True for the loci whose length-based designation differs between kits and was
   * harmonized by Bodner et al. 2024; the page states the difference, as the paper asks.
   */
  nomenclatureNote: boolean;
  grch38: GenomicSpan | null;
  grch37: GenomicSpan | null;
  /**
   * On a multi-copy locus, the FSSG copy whose GRCh38 full range holds the
   * STRBase coordinates (DYS385ab: "DYS385 b"); null elsewhere.
   */
  coordinatesCopy: string | null;
  /**
   * The FSSG rows for this marker: one for most loci, one per physical copy for
   * the two multi-copy loci (DYS385 a/b, DYF387S1 fragments 1/2).
   */
  fssg: {
    components: FssgComponentSummary[];
    /** Heading data of the variant table: gnomAD release and population groups, as the FSSG gives them. */
    variantSource: { gnomad: string; populations: string[] };
  } | null;
  ce: { populations: PopulationSummary[]; table: FrequencyTable } | null;
  ngs: { populations: string[]; hasRao: boolean } | null;
  variants: { count: number; alleles: string[] } | null;
  /**
   * STRNaming names for the STRbase Variant Alleles, index-aligned with
   * markerData[id].sequences; name is null unless status is "ok".
   */
  variantNames: VariantName[] | null;
  related: { sameChromosome: MarkerLink[]; sameKind: MarkerLink[] };
  /** motifExplorer: the FSSG row the Motif Explorer link opens (e.g. "DYS385 b"), or null. */
  tools: { motifExplorer: string | null; igv: boolean };
};

// markerData is typed from an `as const` literal; read it through a loose view.
type RawMarker = {
  name: string;
  chromosome: string;
  cytogeneticLocation: string | null;
  motif: string | null;
  alternativeMotifs: readonly string[] | null;
  type: string | null;
  category: string;
  coordinates: {
    start: number | null;
    end: number | null;
    grch37: { start: number | null; end: number | null } | null;
  } | null;
  sequences: readonly { allele: string }[];
  nistReference: { referenceAllele: string | number | null } | null;
};

const rawMarkers = markerData as unknown as Record<string, RawMarker>;

export function markerKind(category: string): MarkerKind {
  if (category === "CODIS Core") return "codis";
  if (category === "European Standard Set") return "ess";
  if (category === "X STRs" || category === "X-Chromosome STRs") return "x";
  if (category === "Y STRs" || category === "Y-Chromosome STRs") return "y";
  return "autosomal";
}

// FSSG rows are keyed by display name ("Penta E", "Y-GATA-H4", "DYS385 b");
// markerData by a slug. Match on a stripped lowercase form. The two multi-copy
// loci have one marker page and one FSSG row per physical copy
// (FSSG_COMPONENTS, lib/fssgMarkerPages.ts).

const fssgByStrippedName: Record<string, string> = Object.fromEntries(
  Object.keys(FSSG_MARKERS).map((locus) => [
    locus.toLowerCase().replace(/[\s-]/g, ""),
    locus,
  ])
);

/** The FSSG rows for a marker id, in FSSG order; empty when the FSSG has none. */
export function fssgFor(id: string): FssgMarker[] {
  const key = id.toLowerCase();
  const loci = FSSG_COMPONENTS[key] ?? [fssgByStrippedName[key.replace(/[\s_-]/g, "")]];
  return loci.flatMap((locus) => (locus && FSSG_MARKERS[locus] ? [FSSG_MARKERS[locus]] : []));
}

// The FSSG kit columns, headed with the software or file that defines each range.
const FSSG_KIT_HEADERS: Record<string, string> = {
  "PowerSeq 46GY": "PowerSeq 46GY (GeneMarker HTS 2.6.1)",
  "ForenSeq Signature Prep/Plus and MainstAY":
    "ForenSeq Signature Prep/Plus and MainstAY (UAS v2.7 Flanking Region Report maximum, reported range varies with sample quality)",
  "Precision ID GlobalFiler NGS STR Panel v2":
    "Precision ID GlobalFiler NGS STR Panel v2 (TSS plug-in Targets_v1.1.bed file)",
  "IDseek CombiSTR Plus": "IDseek CombiSTR Plus (library file for FDSTools v2.2.0)",
  "IDseek OmniSTR Global": "IDseek OmniSTR Global (library file for FDSTools v2.2.0)",
  "IDseek mYSTR": "IDseek mYSTR (library file for FDSTools v2.2.0)",
};

// "See DYS385b sequence", "See DYS389I sequence", "See DYF387S1 fragment 1 formatting".
const isPointer = (text: string | null) => text != null && /^See\s/i.test(text);

function fssgComponent(row: FssgMarker): FssgComponentSummary {
  const sequence = isPointer(row.sequenceReference) ? row.sequenceReference : null;
  const formatting = isPointer(row.canonicalReference) ? row.canonicalReference : null;
  return {
    locus: row.locus,
    ce: row.ce != null ? String(row.ce) : null,
    canonicalBracketing: row.canonicalBracketing,
    historicalBracketing: row.historicalBracketing,
    minimumRange: row.minimumRange
      ? {
          chrom: row.minimumRange.chrom,
          start: row.minimumRange.start,
          end: row.minimumRange.end,
          lengthBp: row.minimumRange.length ?? row.minimumRange.end - row.minimumRange.start + 1,
        }
      : null,
    referenceName: STRNAMING.reference[row.locus] ?? null,
    crossReference: sequence || formatting ? { sequence, formatting } : null,
    kits: Object.entries(row.kits ?? {}).map(([column, range]) => ({
      ...kitProduct(column, range.note ?? null, row.notes),
      fssgColumn: column,
      fssgHeader: FSSG_KIT_HEADERS[column] ?? column,
      chrom: range.chrom,
      start: range.start,
      end: range.end,
      length: range.length,
      reversedInSource: range.reversedInSource === true,
      coversMinimum: row.minimumRange
        ? range.chrom === row.minimumRange.chrom &&
          range.start <= row.minimumRange.start &&
          range.end >= row.minimumRange.end
        : null,
    })),
    notes: row.notes,
    variants: fssgVariantsOf(row.locus, Object.keys(FSSG_MARKERS))
      .map((v) => ({
        rs: v.rs,
        type: v.type,
        chrom: v.chrom,
        start: v.start,
        end: v.end,
        ref: v.ref,
        alt: v.alt,
        region: row.minimumRange ? variantRegion(v, row.minimumRange) : null,
        frequencies: v.alternateAlleleFrequencies ?? v.minorAlleleFrequencies,
        frequencyOf: v.alternateAlleleFrequencies
          ? ("alternate" as const)
          : v.minorAlleleFrequencies
            ? ("minor" as const)
            : null,
        note: v.note,
      }))
      .sort((a, b) => a.start - b.start || a.end - b.end),
  };
}

// The FSSG has one ForenSeq column, headed "ForenSeq Signature Prep/Plus and
// MainstAY". Two FSSG statements narrow it for a row, and a badge with the bare
// header would claim both kits:
// - the cell itself reads "MainstAY only" (SE33, DYS393);
// - the row's Notes read "Locus included ForenSeq Signature Prep/Plus only, not
//   MainstAY" (seven X-STRs).
const FORENSEQ_COLUMN = "ForenSeq Signature Prep/Plus and MainstAY";
const SIGNATURE_PREP_ONLY = "Locus included ForenSeq Signature Prep/Plus only, not MainstAY";

function kitProduct(
  column: string,
  cellNote: string | null,
  rowNotes: string | null
): { name: string; note: string | null } {
  if (column !== FORENSEQ_COLUMN) return { name: column, note: cellNote };
  if (cellNote === "MainstAY only") return { name: "ForenSeq MainstAY", note: null };
  if (rowNotes?.includes(SIGNATURE_PREP_ONLY))
    return { name: "ForenSeq Signature Prep/Plus", note: cellNote };
  return { name: column, note: cellNote };
}

/**
 * Whether the page has enough locus-specific data to be worth indexing:
 * coordinates, STRbase sequences, frequency data or an FSSG structure record.
 * A marker with none of these renders a name and a chromosome and nothing
 * else; the layout marks it noindex and the sitemap leaves it out.
 */
export function markerHasContent(id: string): boolean {
  const key = id.toLowerCase();
  const marker = rawMarkers[key];
  if (!marker) return false;
  return (
    marker.coordinates?.start != null ||
    (marker.sequences?.length ?? 0) > 0 ||
    key in markerFrequenciesCE ||
    key in markerFrequenciesNGS ||
    fssgFor(key).length > 0
  );
}

/** Marker ids that pass `markerHasContent`, in catalog order. */
export function indexableMarkerIds(): string[] {
  return Object.keys(rawMarkers).filter(markerHasContent);
}

// The curated `alleles` string is unreliable when no frequency data backs it
// (22 records read "0-N", a few "1-N" or a single number); only keep a range
// that could be a real set of repeat alleles.
function span(start: number | null, end: number | null): GenomicSpan | null {
  if (start == null || end == null) return null;
  return { start, end, lengthBp: end - start + 1 };
}

function alleleNumber(allele: string): number {
  return Number.parseFloat(allele.replace(",", "."));
}

function sortAlleles(a: string, b: string): number {
  const na = alleleNumber(a);
  const nb = alleleNumber(b);
  if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
  return a.localeCompare(b);
}

function ceSummary(id: string): MarkerSummary["ce"] {
  const data = markerFrequenciesCE[id];
  if (!data) return null;
  const stats = markerStatisticsCE[id] ?? {};
  const pops = CE_POPS.filter((pop) =>
    (data[pop] ?? []).some((e) => e.frequency > 0)
  );
  if (pops.length === 0) return null;

  const populations: PopulationSummary[] = pops.map((pop) => {
    const entries = (data[pop] ?? []).filter((e) => e.frequency > 0);
    const modal = entries.reduce(
      (best, e) => (e.frequency > best.frequency ? e : best),
      entries[0]
    );
    return {
      pop,
      modalAllele: modal.allele,
      modalFrequency: modal.frequency,
      alleleCount: entries.length,
      sampleSize: stats[pop]?.N ?? null,
      expectedHeterozygosity: stats[pop]?.Hexp ?? null,
    };
  });

  const byAllele = new Map<string, Partial<Record<CEPop, number>>>();
  for (const pop of pops) {
    for (const entry of data[pop] ?? []) {
      if (entry.frequency <= 0) continue;
      const row = byAllele.get(entry.allele) ?? {};
      row[pop] = entry.frequency;
      byAllele.set(entry.allele, row);
    }
  }
  const rows = [...byAllele.entries()]
    .sort(([a], [b]) => sortAlleles(a, b))
    .map(([allele, byPop]) => ({ allele, byPop }));

  return { populations, table: { pops, rows } };
}

function ngsSummary(id: string): MarkerSummary["ngs"] {
  const data = markerFrequenciesNGS[id];
  if (!data) return null;
  const populations = Object.keys(data).filter(
    (k) => k !== "kit" && k !== "technology" && Array.isArray((data as Record<string, unknown>)[k])
  );
  if (populations.length === 0) return null;
  return { populations, hasRao: populations.includes("RAO") };
}

function relatedMarkers(id: string, marker: RawMarker): MarkerSummary["related"] {
  const kind = markerKind(marker.category);
  const candidates = indexableMarkerIds()
    .filter((other) => other !== id)
    .map((other) => ({ id: other, name: rawMarkers[other].name, raw: rawMarkers[other] }))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  // For X and Y loci "same chromosome" and "same kind" are the same list.
  const sexChromosome = kind === "x" || kind === "y";
  const sameChromosome = sexChromosome
    ? []
    : candidates
        .filter((c) => c.raw.chromosome === marker.chromosome)
        .slice(0, 12)
        .map(({ id, name }) => ({ id, name }));
  const listed = new Set(sameChromosome.map((c) => c.id));
  // The CODIS core set is small enough to link in full; other groups are capped.
  const kindLimit = kind === "codis" ? 20 : sexChromosome ? 24 : 12;
  const sameKind = candidates
    .filter((c) => markerKind(c.raw.category) === kind && !listed.has(c.id))
    .slice(0, kindLimit)
    .map(({ id, name }) => ({ id, name }));
  return { sameChromosome, sameKind };
}

// Drop the names entirely if the stored list no longer lines up with the
// STRbase sequences (the alignment itself is checked by strnaming-names.test).
function variantNamesFor(id: string, sequenceCount: number): MarkerSummary["variantNames"] {
  const rows = STRNAMING.strbase[id];
  if (!rows || rows.length !== sequenceCount) return null;
  return rows.map(({ name, status, isfg, heldCe }) => ({
    name,
    status,
    isfg: isfg ?? null,
    heldCe: heldCe ?? null,
  }));
}

export function buildMarkerSummary(id: string): MarkerSummary | null {
  const key = id.toLowerCase();
  const marker = rawMarkers[key];
  if (!marker) return null;

  const fssgRows = fssgFor(key);
  // STRBase's GRCh38 reference allele, replaced by STRidER's CE equivalent when
  // the FSSG has one. They agree everywhere except D6S474, where our STRBase copy
  // counts with the Hill motif (17) and the FSSG uses the harmonized Becker
  // designation (16) recommended by Bodner et al. 2024 (FSI Genet 70:103012).
  // Loci without a STRBase value show none (DYF387S1, DYS389II). For DYS385ab
  // STRBase gives one value (11, copy b); the FSSG gives each copy its own, so
  // both are shown with the copy they belong to.
  const nistReferenceAllele =
    marker.nistReference?.referenceAllele != null
      ? String(marker.nistReference.referenceAllele)
      : null;
  const fssgCe = fssgRows.filter((row) => row.ce != null);
  const referenceAllele =
    nistReferenceAllele == null || fssgCe.length === 0
      ? nistReferenceAllele
      : fssgRows.length > 1
        ? fssgCe.map((row) => `${row.ce} (${row.locus})`).join(" · ")
        : String(fssgCe[0].ce);

  const grch38 = span(marker.coordinates?.start ?? null, marker.coordinates?.end ?? null);
  const coordinatesCopy =
    fssgRows.length > 1 && grch38
      ? (fssgRows.find(
          (row) =>
            row.fullRange != null &&
            grch38.start >= row.fullRange.start &&
            grch38.end <= row.fullRange.end
        )?.locus ?? null)
      : null;

  const sequences = marker.sequences ?? [];
  const variantAlleles = [...new Set(sequences.map((s) => s.allele))].sort(sortAlleles);

  return {
    id: key,
    name: marker.name,
    chromosome: marker.chromosome,
    cytogeneticLocation: marker.cytogeneticLocation || null,
    motif: marker.motif || null,
    alternativeMotifs: [...(marker.alternativeMotifs ?? [])],
    repeatType: marker.type || null,
    kind: markerKind(marker.category),
    referenceAllele,
    nomenclatureNote: HARMONIZED_NOMENCLATURE.has(key),
    grch38,
    grch37: span(
      marker.coordinates?.grch37?.start ?? null,
      marker.coordinates?.grch37?.end ?? null
    ),
    coordinatesCopy,
    fssg:
      fssgRows.length > 0
        ? {
            components: fssgRows.map(fssgComponent),
            variantSource: { gnomad: FSSG_VARIANT_GNOMAD, populations: FSSG_VARIANT_POPULATIONS },
          }
        : null,
    ce: ceSummary(key),
    ngs: ngsSummary(key),
    variants:
      sequences.length > 0
        ? { count: sequences.length, alleles: variantAlleles }
        : null,
    variantNames: variantNamesFor(key, sequences.length),
    related: relatedMarkers(key, marker),
    tools: {
      motifExplorer: fssgRows.find(isDisplayable)?.locus ?? null,
      igv: IGV_MARKER_IDS.has(key),
    },
  };
}
