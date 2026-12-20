import verification from "@/data/strbase_verification.json";

// Last comparison of the STRbase copy in markerData with STRbase online,
// written by scripts/verify-strbase-copy.py only when every record is
// identical. Kept apart from lib/strbaseCopy.ts so client components can cite
// the dates without bundling a hashing dependency.
export const STRBASE_VERIFICATION = verification;

// "2026-12-19" as a long calendar date in the given language. The date is read
// as UTC so the day shown does not depend on the reader's time zone.
export function formatIsoDate(iso: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}
