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
   * recent, the home page marks the card that leads there: "new" for a section
   * that did not exist before, "updated" for one whose content changed.
   */
  feature?: { href: string; badge: "new" | "updated" };
};

export const SITE_UPDATES: readonly SiteUpdate[] = [
  {
    id: "fssg-v7",
    date: "2026-12-19",
    points: ["fssg", "kits", "variants", "names", "strbase"],
    feature: { href: "/tools/str-motif-explorer", badge: "updated" },
  },
  {
    id: "verified",
    date: "2026-12-18",
    points: ["what", "how", "submit", "scope"],
    feature: { href: "/verified", badge: "new" },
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

/**
 * The home page cards to mark now: page address to badge, from every recent
 * update that names a page. When two updates name the same page, the newest
 * decides the badge.
 */
export function recentFeatureBadges(
  updates: readonly SiteUpdate[],
  today: string,
): Record<string, "new" | "updated"> {
  const badges: Record<string, "new" | "updated"> = {};
  for (const update of [...updates].sort((a, b) => a.date.localeCompare(b.date))) {
    if (update.feature && isRecentUpdate(update, today)) {
      badges[update.feature.href] = update.feature.badge;
    }
  }
  return badges;
}
