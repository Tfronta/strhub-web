import type { VerifiedReport } from "@/types/verified";

type Translate = (key: string, vars?: Record<string, string>) => string;

/**
 * Where the pinned commit stands in its repository, in one sentence, or ""
 * when there is nothing to say.
 *
 * "diverged" is kept apart from "behind": the commit is not in the default
 * branch's history at all, so the commits that branch has and it lacks may be
 * older than it. Saying they landed "since" would be false.
 */
export function upstreamNote(up: VerifiedReport["upstream"], t: Translate): string {
  if (!up) return "";
  if (up.repo_exists === false) return t("verified.upstream.repoGone");
  if (up.ref_exists === false) return t("verified.upstream.refGone");
  const branch = up.default_branch ?? "";
  if (up.status === "diverged") return t("verified.upstream.diverged", { branch });
  if ((up.behind_by ?? 0) > 0) {
    return t("verified.upstream.behind", { n: String(up.behind_by), branch });
  }
  return "";
}
