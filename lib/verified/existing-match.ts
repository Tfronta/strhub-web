/**
 * Look up whether a resolved (repoSlug, sha) already has a published report
 * in the STRhub Verified catalogue (`index.json`). Used by `/api/verify/resolve-ref`
 * to display a non-blocking notice on `/verified/submit`.
 */
import type { VerifiedIndex, VerifiedLevel } from "@/types/verified";
import { historyOf, repoEntries, rowHref } from "./history";
import { mayStandBehindBadge } from "./instrument";
import { classifyManual } from "./status-summary";

export interface ExistingRunSnapshot {
  level: VerifiedLevel;
  verdict: string | null;
  errors_reported: boolean;
  assisted_runs?: boolean;
  assisted_level?: VerifiedLevel | null;
  generated?: string | null;
  href: string;
  reportPath?: string;
  pdfPath?: string;
}

export interface ExistingCatalogMatch {
  slug: string;
  href: string;
  generated: string | null;
  version: string | null;
  auto: ExistingRunSnapshot | null;
  manual: ExistingRunSnapshot | null;
}

export interface RepoCatalogMatch extends ExistingCatalogMatch {
  sha: string | null;
}

export interface PriorManualMatch {
  slug: string;
  sha: string;
  generated: string | null;
  version: string | null;
  passed: boolean;
  href: string;
}

export function shaMatches(rowSha: string | null | undefined, targetSha: string | null | undefined): boolean {
  if (!rowSha || !targetSha) return false;
  const a = rowSha.trim().toLowerCase();
  const b = targetSha.trim().toLowerCase();
  if (a.length < 7 || b.length < 7) return false;
  return a === b || a.startsWith(b) || b.startsWith(a);
}

export function findExistingCommitMatch(
  index: VerifiedIndex,
  repoSlug: string,
  sha: string,
): ExistingCatalogMatch | null {
  const entries = repoEntries(index, `https://github.com/${repoSlug}`);
  if (entries.length === 0) return null;

  const live = historyOf(entries).filter((r) => !r.retired && shaMatches(r.sha, sha));
  if (live.length === 0) return null;

  const autoRow = live.find((r) => mayStandBehindBadge(r.instrument));
  const manualRow = live.find((r) => r.instrument === "curated");
  const primary = autoRow ?? manualRow;
  if (!primary) return null;

  return {
    slug: primary.slug,
    href: rowHref(primary),
    generated: primary.generated ?? manualRow?.generated ?? null,
    version: primary.version ?? manualRow?.version ?? null,
    auto: autoRow
      ? {
          level: autoRow.level,
          verdict: autoRow.verdict,
          errors_reported: autoRow.errors_reported,
          ...(autoRow.assisted_runs
            ? {
                assisted_runs: true,
                ...(autoRow.assisted_level ? { assisted_level: autoRow.assisted_level } : {}),
              }
            : {}),
          href: rowHref(autoRow),
        }
      : null,
    manual: manualRow
      ? {
          level: manualRow.level,
          verdict: manualRow.verdict,
          errors_reported: manualRow.errors_reported,
          ...(manualRow.generated ? { generated: manualRow.generated } : {}),
          href: rowHref(manualRow),
          reportPath: manualRow.report,
          pdfPath: manualRow.pdf,
        }
      : null,
  };
}

/**
 * Look up the newest non-retired published evaluation for `repoSlug` across any commit.
 * Used when the currently resolved commit is newer than (or different from) the
 * evaluated commit in the catalogue so the submission form can show a non-blocking
 * link to the existing report.
 */
export function findExistingRepoMatch(
  index: VerifiedIndex,
  repoSlug: string,
): RepoCatalogMatch | null {
  const entries = repoEntries(index, `https://github.com/${repoSlug}`);
  if (entries.length === 0) return null;

  const allLive = historyOf(entries).filter((r) => !r.retired);
  if (allLive.length === 0) return null;

  const head = allLive.find((r) => mayStandBehindBadge(r.instrument)) ?? allLive[0];
  if (!head) return null;

  const sameCommit = head.sha
    ? allLive.filter((r) => shaMatches(r.sha, head.sha))
    : [head];
  const autoRow = sameCommit.find((r) => mayStandBehindBadge(r.instrument)) ?? null;
  const manualRow = sameCommit.find((r) => r.instrument === "curated") ?? null;
  const primary = autoRow ?? manualRow ?? head;

  return {
    slug: primary.slug,
    sha: primary.sha ?? null,
    href: rowHref(primary),
    generated: primary.generated ?? manualRow?.generated ?? null,
    version: primary.version ?? manualRow?.version ?? null,
    auto: autoRow
      ? {
          level: autoRow.level,
          verdict: autoRow.verdict,
          errors_reported: autoRow.errors_reported,
          ...(autoRow.assisted_runs
            ? {
                assisted_runs: true,
                ...(autoRow.assisted_level ? { assisted_level: autoRow.assisted_level } : {}),
              }
            : {}),
          href: rowHref(autoRow),
        }
      : null,
    manual: manualRow
      ? {
          level: manualRow.level,
          verdict: manualRow.verdict,
          errors_reported: manualRow.errors_reported,
          ...(manualRow.generated ? { generated: manualRow.generated } : {}),
          href: rowHref(manualRow),
          reportPath: manualRow.report,
          pdfPath: manualRow.pdf,
        }
      : null,
  };
}

/**
 * Find the newest non-retired manual verification (`instrument === "curated"`)
 * published for an earlier/different commit of `repoSlug` when `currentSha` has
 * no manual verification of its own.
 */
export function findPriorManualMatch(
  index: VerifiedIndex,
  repoSlug: string,
  currentSha: string,
): PriorManualMatch | null {
  const entries = repoEntries(index, `https://github.com/${repoSlug}`);
  if (entries.length === 0) return null;

  const curatedOther = historyOf(entries).filter(
    (r) =>
      !r.retired &&
      r.instrument === "curated" &&
      Boolean(r.sha) &&
      (!currentSha || !shaMatches(r.sha, currentSha)),
  );
  if (curatedOther.length === 0) return null;

  const withStatus = curatedOther.map((row) => {
    const summary = classifyManual({
      level: row.level,
      verdict: row.verdict,
      errors_reported: row.errors_reported,
      instrument: "curated",
    });
    const passed = summary?.kind === "pass" || summary?.kind === "pass_errors";
    return { row, passed };
  });

  const chosen = withStatus.find((x) => x.passed) ?? withStatus[0];
  if (!chosen || !chosen.row.sha) return null;

  return {
    slug: chosen.row.slug,
    sha: chosen.row.sha,
    generated: chosen.row.generated ?? null,
    version: chosen.row.version ?? null,
    passed: chosen.passed,
    href: rowHref(chosen.row),
  };
}
