// Which marker page shows an FSSG row. FSSG rows are keyed by display name
// ("Penta E", "Y-GATA-H4", "DYS385 b"); marker pages by a slug. The two
// multi-copy loci have one marker page and one FSSG row per physical copy.
// Kept apart from lib/marker-summary.ts so client components can link to a
// marker page without bundling the marker data.

export const FSSG_COMPONENTS: Record<string, string[]> = {
  dys385ab: ["DYS385 a", "DYS385 b"],
  dyf387s1: ["DYF387S1 fragment 1", "DYF387S1 fragment 2"],
};

/** Slug of an FSSG row name, as used in marker ids and in-page anchors. */
export const fssgSlug = (locus: string) => locus.toLowerCase().replace(/[\s_-]/g, "");

// FSSG rows that no marker page shows. lib/fssgVariants.test.ts keeps this list
// equal to the rows whose page id is not a marker page.
const ROWS_WITHOUT_PAGE = new Set(["DYS389I"]);

/** Marker page id of an FSSG row: its slug, or the page that groups its copies; null when no page shows the row. */
export function markerIdOfFssgLocus(locus: string): string | null {
  if (ROWS_WITHOUT_PAGE.has(locus)) return null;
  const grouped = Object.entries(FSSG_COMPONENTS).find(([, rows]) => rows.includes(locus));
  return grouped ? grouped[0] : fssgSlug(locus);
}

/** In-page anchor of a row's variant table on its marker page. */
export const fssgVariantsAnchor = (locus: string) => `fssg-variants-${fssgSlug(locus)}`;
