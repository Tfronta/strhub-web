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
