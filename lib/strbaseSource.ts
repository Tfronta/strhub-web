import verification from "@/data/strbase_verification.json";

// Last comparison of the STRbase copy in markerData with STRbase online,
// written by scripts/verify-strbase-copy.py only when every record is
// identical. Kept apart from lib/strbaseCopy.ts so client components can cite
// the dates without bundling a hashing dependency.
export const STRBASE_VERIFICATION = verification;
