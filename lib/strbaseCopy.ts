import { createHash } from "node:crypto";

// The STRbase records held in markerData, in the shape the verification
// against STRbase online compares: allele designation, bracketed pattern and
// sequence of every record, per marker, in stored order.
export type StrbaseCopy = Record<
  string,
  {
    strbaseName: string | null;
    sequences: Array<{ allele: string; pattern: string | null; sequence: string }>;
  }
>;

type MarkerLike = {
  sequences?: ReadonlyArray<{ allele: string | number; pattern?: string | null; sequence: string }>;
  nistReference?: { variantTable?: string | null } | null;
};

export function strbaseCopy(markers: Record<string, unknown>): StrbaseCopy {
  const out: StrbaseCopy = {};
  for (const [id, raw] of Object.entries(markers)) {
    const marker = raw as MarkerLike;
    out[id] = {
      strbaseName: marker.nistReference?.variantTable?.split("/").pop() ?? null,
      sequences: (marker.sequences ?? []).map((s) => ({
        allele: String(s.allele),
        pattern: s.pattern ?? null,
        sequence: s.sequence,
      })),
    };
  }
  return out;
}

// SHA-256 of the records, one "marker<TAB>allele<TAB>pattern<TAB>sequence"
// line per record in stored order. scripts/verify-strbase-copy.py computes the
// same digest, so a verification is tied to the exact copy it compared.
export function strbaseCopyDigest(copy: StrbaseCopy): string {
  const hash = createHash("sha256");
  for (const [id, entry] of Object.entries(copy)) {
    for (const s of entry.sequences) {
      hash.update(`${id}\t${s.allele}\t${s.pattern ?? ""}\t${s.sequence}\n`);
    }
  }
  return hash.digest("hex");
}
