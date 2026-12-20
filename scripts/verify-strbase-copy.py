#!/usr/bin/env python3
"""Compare the STRbase copy held in markerData with STRbase online.

Input: the JSON written by scripts/dump-strbase-copy.ts. For every marker the
script asks the public STRbase API for the locus and its active sequence
records, and compares allele designation, bracketed pattern and sequence of
every record, in order, with the copy. Markers without records on both sides
count as equal.

The result goes to data/strbase_verification.json only when every marker is
identical; otherwise the differences are printed, the file is left as it was
and the exit code is 1.

STRbase prints its "Last Updated" date on its pages but does not serve it
through the API, so it is passed in with --strbase-updated (YYYY-MM-DD).

  npx tsx scripts/dump-strbase-copy.ts > strbase-copy.json
  python3 scripts/verify-strbase-copy.py strbase-copy.json \
      --strbase-updated 2026-11-20 --out data/strbase_verification.json
"""
import argparse
import datetime
import hashlib
import json
import sys
import time
import urllib.parse
import urllib.request

API = "https://strbase.nist.gov/api"


def get_json(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=60) as response:
        body = response.read()
    return json.loads(body) if body.strip() else None


def allele_text(value):
    number = float(value)
    return str(int(number)) if number == int(number) else "%g" % number


def digest(copy):
    sha = hashlib.sha256()
    for marker_id, entry in copy.items():
        for s in entry["sequences"]:
            line = "%s\t%s\t%s\t%s\n" % (marker_id, s["allele"], s["pattern"] or "", s["sequence"])
            sha.update(line.encode("utf-8"))
    return sha.hexdigest()


def online_records(name, pause):
    locus = get_json("%s/LociByName/Loci/%s" % (API, urllib.parse.quote(name)))
    if not locus or not locus.get("lociId"):
        return None
    time.sleep(pause)
    rows = get_json("%s/TabSequence/Sequence/Active/%d" % (API, locus["lociId"])) or []
    time.sleep(pause)
    return [
        {
            "allele": allele_text(row["sequences"]["lengthBasedAllele"]),
            "pattern": row["sequences"]["bracketSequenceFull"],
            "sequence": row["sequences"]["sequenceString"],
        }
        for row in rows
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("copy")
    parser.add_argument("--strbase-updated", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--pause", type=float, default=0.3)
    args = parser.parse_args()
    datetime.date.fromisoformat(args.strbase_updated)

    with open(args.copy) as handle:
        copy = json.load(handle)

    differences = []
    markers_with_records = 0
    records = 0
    for marker_id, entry in copy.items():
        local = entry["sequences"]
        name = entry["strbaseName"]
        online = online_records(name, args.pause) if name else None
        if online is None:
            if local:
                differences.append("%s: has %d records in the copy, locus not found online" % (marker_id, len(local)))
            continue
        if local != online:
            differences.append("%s: copy has %d records, STRbase online has %d, or their content differs" % (marker_id, len(local), len(online)))
            continue
        if local:
            markers_with_records += 1
            records += len(local)

    if differences:
        print("\n".join(differences))
        return 1

    result = {
        "verified": datetime.date.today().isoformat(),
        "strbaseUpdated": args.strbase_updated,
        "source": API + "/TabSequence/Sequence/Active/<locus id>",
        "compared": "allele designation, bracketed pattern and sequence of every active record, in order",
        "markersChecked": len(copy),
        "markersWithRecords": markers_with_records,
        "records": records,
        "copySha256": digest(copy),
    }
    with open(args.out, "w") as handle:
        json.dump(result, handle, indent=2)
        handle.write("\n")
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
