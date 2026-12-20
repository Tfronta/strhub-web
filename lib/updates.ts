// Data updates listed on /updates and reflected on the home page. Newest
// first. The text of each entry lives in the `updates.entries` translations
// under its id: a title, a one-line statement of what the data now follow and
// one paragraph per point listed here. A paragraph can link with
// `[label](href)`, rendered by lib/i18n/renderLinks.tsx.
export type SiteUpdate = {
  id: string;
  /** Day the update went live, YYYY-MM-DD. */
  date: string;
  points: readonly string[];
  /**
   * Page of the site where the update is best seen. While the update is
   * recent, the home page marks the card that leads there as updated.
   */
  feature?: { href: string };
};

export const SITE_UPDATES: readonly SiteUpdate[] = [
  {
    id: "fssg-v7",
    date: "2026-12-19",
    points: ["fssg", "kits", "variants", "names", "strbase"],
    feature: { href: "/tools/str-motif-explorer" },
  },
];

/** An update counts as recent for this many days. */
export const UPDATE_RECENT_DAYS = 45;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The newest update, whatever the order of the list. */
export function latestUpdate(updates: readonly SiteUpdate[]): SiteUpdate | null {
  return [...updates].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
}

/** Whether the update went live within the recent period. `today` is YYYY-MM-DD. */
export function isRecentUpdate(update: SiteUpdate, today: string): boolean {
  const age = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${update.date}T00:00:00Z`)) / DAY_MS;
  return age >= 0 && age <= UPDATE_RECENT_DAYS;
}
