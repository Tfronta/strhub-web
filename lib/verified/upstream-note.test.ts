import { describe, expect, it } from "vitest";
import { upstreamNote } from "./upstream-note";
import en from "@/lib/i18n/locales/en/verified";
import es from "@/lib/i18n/locales/es/verified";
import pt from "@/lib/i18n/locales/pt/verified";

const t = (key: string, vars?: Record<string, string>) =>
  vars ? `${key} ${JSON.stringify(vars)}` : key;

describe("where the pinned commit stands in its repository", () => {
  const base = { repo_exists: true, ref_exists: true, default_branch: "trunk" };

  it("counts later commits only when the branch contains the pinned one", () => {
    expect(upstreamNote({ ...base, status: "ahead", behind_by: 3 }, t)).toContain("upstream.behind");
  });

  it("never says commits landed since when the histories diverged", () => {
    const note = upstreamNote({ ...base, status: "diverged", behind_by: 9 }, t);
    expect(note).toContain("upstream.diverged");
    expect(note).toContain("trunk");
    expect(note).not.toContain("9");
  });

  it("says nothing at the head of the branch or without a check", () => {
    expect(upstreamNote({ ...base, status: "identical", behind_by: 0 }, t)).toBe("");
    expect(upstreamNote(null, t)).toBe("");
  });

  it("puts an unreachable source first", () => {
    expect(upstreamNote({ ...base, repo_exists: false, status: "diverged" }, t)).toContain("repoGone");
    expect(upstreamNote({ ...base, ref_exists: false, status: "diverged" }, t)).toContain("refGone");
  });

  it("has the new texts in the three languages", () => {
    for (const l of [en, es, pt] as any[]) {
      const v = l.verified ?? l;
      expect(v.upstream.diverged).toContain("{branch}");
      expect(v.certificate.cover.dateAuto).toContain("{date}");
      expect(v.certificate.cover.dateManual).toContain("{date}");
    }
  });
});
