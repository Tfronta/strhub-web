import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { linksIn } from "./i18n/renderLinks";
import { markerData } from "./markerData";
import { translate, type Language } from "./translations";
import { isRecentUpdate, latestUpdate, recentFeatureBadges, SITE_UPDATES, UPDATE_RECENT_DAYS, type SiteUpdate } from "./updates";

const LANGS: Language[] = ["en", "es", "pt"];

describe("site updates registry", () => {
  it("has unique ids and valid dates, newest first", () => {
    const ids = SITE_UPDATES.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const u of SITE_UPDATES) expect(u.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const dates = SITE_UPDATES.map((u) => u.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("links the same pages from every language, and only pages that exist", () => {
    for (const u of SITE_UPDATES) {
      if (u.feature) expect(existsSync(join("app", u.feature.href, "page.tsx")), u.feature.href).toBe(true);
      for (const point of u.points) {
        const key = `updates.entries.${u.id}.points.${point}`;
        const hrefs = (lang: Language) => linksIn(translate(lang, key)).map((link) => link.href);
        expect(hrefs("es"), key).toEqual(hrefs("en"));
        expect(hrefs("pt"), key).toEqual(hrefs("en"));
        for (const href of hrefs("en")) {
          expect(href.startsWith("/") || href.startsWith("https://"), href).toBe(true);
          if (!href.startsWith("/")) continue;
          const marker = href.match(/^\/marker\/([^/#]+)$/);
          if (marker) expect(Object.keys(markerData), href).toContain(marker[1]);
          else expect(existsSync(join("app", href.split("#")[0], "page.tsx")), href).toBe(true);
        }
      }
    }
  });

  it("has a title, a status line and every point in all three languages", () => {
    for (const u of SITE_UPDATES) {
      const keys = [
        `updates.entries.${u.id}.title`,
        `updates.entries.${u.id}.status`,
        ...u.points.map((p) => `updates.entries.${u.id}.points.${p}`),
      ];
      for (const lang of LANGS) {
        for (const key of keys) {
          const text = translate(lang, key);
          expect(text, `${lang} ${key}`).not.toBe(key);
          expect(text.trim().length, `${lang} ${key}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("latestUpdate and isRecentUpdate", () => {
  const entry = (id: string, date: string): SiteUpdate => ({ id, date, points: [] });
  const updates = [entry("older", "2031-01-10"), entry("newer", "2031-03-01")];

  it("picks the newest update whatever the order of the list", () => {
    expect(latestUpdate(updates)?.id).toBe("newer");
    expect(latestUpdate([...updates].reverse())?.id).toBe("newer");
    expect(latestUpdate([])).toBeNull();
  });

  it("counts an update as recent up to the last day of the period, never before its date", () => {
    const newer = updates[1];
    const last = new Date(Date.parse("2031-03-01T00:00:00Z") + UPDATE_RECENT_DAYS * 86400000)
      .toISOString()
      .slice(0, 10);
    const after = new Date(Date.parse(`${last}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
    expect(isRecentUpdate(newer, "2031-03-01")).toBe(true);
    expect(isRecentUpdate(newer, last)).toBe(true);
    expect(isRecentUpdate(newer, after)).toBe(false);
    expect(isRecentUpdate(newer, "2031-02-28")).toBe(false);
  });
});

describe("recentFeatureBadges", () => {
  const entry = (id: string, date: string, href: string, badge: "new" | "updated"): SiteUpdate => ({
    id,
    date,
    points: [],
    feature: { href, badge },
  });

  it("marks the page of every recent update and drops the ones past the period", () => {
    const updates = [entry("a", "2031-03-01", "/one", "new"), entry("b", "2031-01-01", "/two", "updated")];
    expect(recentFeatureBadges(updates, "2031-03-05")).toEqual({ "/one": "new" });
    expect(recentFeatureBadges(updates, "2031-01-05")).toEqual({ "/two": "updated" });
    expect(recentFeatureBadges(updates, "2032-01-01")).toEqual({});
  });

  it("lets the newest update decide when two name the same page", () => {
    const updates = [entry("first", "2031-03-01", "/one", "new"), entry("later", "2031-03-10", "/one", "updated")];
    expect(recentFeatureBadges(updates, "2031-03-12")).toEqual({ "/one": "updated" });
    expect(recentFeatureBadges([...updates].reverse(), "2031-03-12")).toEqual({ "/one": "updated" });
  });

  it("ignores updates that name no page", () => {
    expect(recentFeatureBadges([{ id: "x", date: "2031-03-01", points: [] }], "2031-03-02")).toEqual({});
  });
});

describe("linksIn", () => {
  it("reads every [label](href) of a sentence in order and nothing else", () => {
    expect(linksIn("See [the list](/list) and [the source](https://example.org/a), not (this) or [that].")).toEqual([
      { label: "the list", href: "/list" },
      { label: "the source", href: "https://example.org/a" },
    ]);
    expect(linksIn("No links here.")).toEqual([]);
  });
});
