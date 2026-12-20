import { describe, expect, it } from "vitest";
import { markerData } from "@/lib/markerData";
import { strbaseCopy, strbaseCopyDigest } from "@/lib/strbaseCopy";
import { formatIsoDate } from "@/lib/dates";
import { STRBASE_VERIFICATION } from "@/lib/strbaseSource";

describe("STRbase verification record", () => {
  it("was made on the STRbase copy that markerData holds now", () => {
    const copy = strbaseCopy(markerData);
    expect(strbaseCopyDigest(copy)).toBe(STRBASE_VERIFICATION.copySha256);
    const records = Object.values(copy).reduce((n, entry) => n + entry.sequences.length, 0);
    expect(records).toBe(STRBASE_VERIFICATION.records);
  });

  it("carries valid dates, the STRbase update not after the verification", () => {
    const iso = /^\d{4}-\d{2}-\d{2}$/;
    expect(STRBASE_VERIFICATION.verified).toMatch(iso);
    expect(STRBASE_VERIFICATION.strbaseUpdated).toMatch(iso);
    expect(STRBASE_VERIFICATION.strbaseUpdated <= STRBASE_VERIFICATION.verified).toBe(true);
  });
});

describe("strbaseCopyDigest", () => {
  const base = { m1: { strbaseName: "M1", sequences: [{ allele: "9", pattern: "AGAT[9]", sequence: "AGATAGAT" }] } };

  it("changes when a base, an allele or a pattern changes", () => {
    const digest = strbaseCopyDigest(base);
    const withSequence = { m1: { ...base.m1, sequences: [{ ...base.m1.sequences[0], sequence: "AGATAGAC" }] } };
    const withAllele = { m1: { ...base.m1, sequences: [{ ...base.m1.sequences[0], allele: "9.1" }] } };
    const withPattern = { m1: { ...base.m1, sequences: [{ ...base.m1.sequences[0], pattern: null }] } };
    expect(strbaseCopyDigest(withSequence)).not.toBe(digest);
    expect(strbaseCopyDigest(withAllele)).not.toBe(digest);
    expect(strbaseCopyDigest(withPattern)).not.toBe(digest);
  });

  it("changes when a record is added", () => {
    const more = { m1: { ...base.m1, sequences: [...base.m1.sequences, { allele: "10", pattern: null, sequence: "ACGT" }] } };
    expect(strbaseCopyDigest(more)).not.toBe(strbaseCopyDigest(base));
  });
});

describe("formatIsoDate", () => {
  it("writes the same calendar day in every language", () => {
    expect(formatIsoDate("2031-03-01", "en")).toBe("March 1, 2031");
    expect(formatIsoDate("2031-03-01", "es")).toBe("1 de marzo de 2031");
    expect(formatIsoDate("2031-03-01", "pt")).toBe("1 de março de 2031");
  });
});
