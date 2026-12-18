import { describe, expect, it } from "vitest";
import { toolsDetailsData } from "./toolsDetailsData";
import { buildToolCards } from "./toolsCatalogUi";
import { buildSearchIndex } from "@/lib/searchIndex";
import { translate, type Language } from "@/lib/translations";

// STRspy README: long reads from ONT and PacBio; fastq (raw reads, usually ONT)
// or bam (pre-aligned, usually PacBio); READ_TYPE ont | pb.
describe("STRspy profile", () => {
  const strspy = toolsDetailsData.find((t) => t.id === "strspy")!;

  it("lists ONT and PacBio and no ONT-only wording", () => {
    expect(strspy.tech).toEqual(["ONT", "PacBio"]);
    const text = [...(strspy.limitations ?? []), strspy.notes ?? ""].join(" ");
    expect(text).toMatch(/ONT or PacBio/);
    expect(text).not.toMatch(/Optimized for ONT|Oxford Nanopore data/);
  });

  it("has matching translations in all three languages", () => {
    for (const lang of ["en", "es", "pt"] as Language[]) {
      const key = "marker.tools.strspy.limitations.longReadPanels";
      expect(translate(lang, key), lang).not.toBe(key);
      expect(translate(lang, key), lang).toMatch(/PacBio/);
      expect(translate(lang, "marker.tools.strspy.notes"), lang).toMatch(/PacBio/);
    }
  });
});

describe("STRhub Verified site integration", () => {
  const langs: Language[] = ["en", "es", "pt"];

  it("keeps the brand label Verified in nav across all three languages", () => {
    for (const lang of langs) {
      expect(translate(lang, "nav.verified"), lang).toBe("Verified");
      expect(translate(lang, "home.explore.verified.title"), lang).toBe("STRhub Verified");
      expect(translate(lang, "home.explore.verified.description"), lang).not.toBe(
        "home.explore.verified.description"
      );
      expect(translate(lang, "tools.common.verifiedReport"), lang).not.toBe(
        "tools.common.verifiedReport"
      );
    }
  });

  it("cross-links evaluated catalog tools to their published Verified reports", () => {
    const cards = buildToolCards((key) => translate("en", key));
    const linked = Object.fromEntries(
      cards.filter((c) => c.verifiedReport).map((c) => [c.id, c.verifiedReport])
    );
    expect(linked).toEqual({
      fdstools: "/verified/fdstools",
      hipstr: "/verified/hipstr",
      longtr: "/verified/longtr-ont",
      strspy: "/verified/strspy-ont",
      gangstr: "/verified/gangstr",
      straitrazor: "/verified/straitrazor",
      toastr: "/verified/toastr",
      strkit: "/verified/strkit-ont",
    });
  });

  it("registers STRhub Verified in the global search index in every language", () => {
    for (const lang of langs) {
      const items = buildSearchIndex((key) => translate(lang, key), lang);
      const entry = items.find((item) => item.type === "page" && item.id === "verified");
      expect(entry?.href, lang).toBe("/verified");
      expect(entry?.title, lang).toBe("STRhub Verified");
    }
  });

  it("defines academic citation and non-redundant footer labels in all three languages", () => {
    for (const lang of langs) {
      expect(translate(lang, "about.citation.reference"), lang).toContain(
        "10.1007/s00414-026-04056-w"
      );
      expect(translate(lang, "about.citation.reference"), lang).toContain(
        "International Journal of Legal Medicine"
      );
      expect(translate(lang, "home.footer.citeJournal"), lang).toBe(
        "International Journal of Legal Medicine (2026)"
      );
      expect(translate(lang, "home.explore.datasets.title"), lang).not.toBe(
        "home.explore.datasets.title"
      );
    }
  });
});
