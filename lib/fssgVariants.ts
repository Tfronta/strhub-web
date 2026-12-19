// The FSSG sheet "Variant Frequencies": the SNPs and indels STRidER lists in the
// ISFG minimum range of each locus and in its flanks, with the gnomAD
// frequencies the sheet gives. data/fssg_variant_frequencies.json is written by
// scripts/fssg-extract.py with the sheet's values; its "source" holds the
// workbook hash and the sheet's own inclusion criteria.

import raw from "@/data/fssg_variant_frequencies.json";

export type FssgVariant = {
  /** rsID as the sheet writes it; null where the sheet writes "NA". */
  rs: string | null;
  /** "Substitution" or "Indel". */
  type: string;
  chrom: string;
  /** GRCh38, 1-based. An insertion carries the two reference bases it falls between. */
  start: number;
  end: number;
  ref: string | null;
  alt: string | null;
  iupac: string | null;
  /** Five values, in the order of FSSG_VARIANT_POPULATIONS; null when the sheet has none. */
  minorAlleleFrequencies: number[] | null;
  alternateAlleleFrequencies: number[] | null;
  note: string | null;
};

export type FssgVariantRegion = "before" | "minimum" | "after";

const VARIANTS = raw.variants as Record<string, FssgVariant[]>;

/** The five gnomAD population groups, as the sheet heads them. */
export const FSSG_VARIANT_POPULATIONS: string[] = raw.source.populations;

/** "gnomAD v4.1.0", read from the sheet's frequency heading. */
export const FSSG_VARIANT_GNOMAD: string =
  /gnomAD v[\d.]+/.exec(raw.source.frequencies ?? "")?.[0] ?? "gnomAD";

/**
 * The sheet's variants for an FSSG row. The sheet names most loci as the rows
 * do; where it names a group of rows by their common prefix ("DYS389" for
 * DYS389I and DYS389II), each row of the group gets the group's variants.
 */
export function fssgVariantsOf(locus: string, publishedLoci: string[]): FssgVariant[] {
  if (VARIANTS[locus]) return VARIANTS[locus];
  const group = Object.keys(VARIANTS).find(
    (name) => !publishedLoci.includes(name) && locus.startsWith(name),
  );
  return group ? VARIANTS[group] : [];
}

/** Where a variant lies relative to a minimum range on the GRCh38 forward strand. */
export function variantRegion(
  variant: Pick<FssgVariant, "start" | "end">,
  minimum: { start: number; end: number },
): FssgVariantRegion {
  if (variant.end < minimum.start) return "before";
  if (variant.start > minimum.end) return "after";
  return "minimum";
}
