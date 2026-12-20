// Writes the STRbase copy held in markerData as JSON, one entry per marker:
// { [markerId]: { strbaseName, sequences: [{ allele, pattern, sequence }] } }.
// strbaseName is the locus name in the marker's STRbase address. Input for
// scripts/verify-strbase-copy.py.
//   npx tsx scripts/dump-strbase-copy.ts > strbase-copy.json
import { markerData } from "@/lib/markerData";
import { strbaseCopy } from "@/lib/strbaseCopy";

process.stdout.write(JSON.stringify(strbaseCopy(markerData)));
