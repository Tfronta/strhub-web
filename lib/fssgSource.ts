// Citation for every FSSG-derived value on STRhub (marker pages, STR Motif
// Explorer, STRNaming names, Mix Profiles ranges), written everywhere as
// "FSSG v7.0 (STRidER; distributed as FSSG_v7.0.xlsx)". Kept apart from the
// FSSG data so client components can cite it without bundling the data file.
//
// STRidER's nomenclature page links this file as the most recent FSSG (dated
// 2026-12-11 in its Read Me). The data files were extracted from the copy with
// this SHA-256 by scripts/fssg-extract.py; data/fssg_held_rows.json lists the
// rows of the workbook that are not published and why.
export const FSSG_SOURCE = {
  version: "FSSG v7.0",
  publisher: "STRidER",
  file: "FSSG_v7.0.xlsx",
  accessed: "2026-12-19",
  sha256: "e258ed7a56cf207ad26dc211a825eb02192828a2685b755f1cf0cbd62b909fa9",
  url: "https://strider.online/nomenclature",
} as const;
