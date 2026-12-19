"""Extract the FSSG-derived data files from STRidER's FSSG workbook (v7 layout).

    python3 scripts/fssg-extract.py FSSG.xlsx --ranges out/
    strnaming name-sequences -r out/ranges.bed out/strnaming_in.tsv out/strnaming_out.tsv
    python3 scripts/fssg-extract.py FSSG.xlsx --names out/strnaming_out.tsv

The first call writes the ISFG minimum range (BED, strand '+') and the GRCh38
sequence over it for every row that carries its own sequence. The second call
reads the STRNaming names of those sequences and writes:

- data/fssg_motif_data.json: one entry per row of sheet "Common Locus
  Information", values verbatim; kit sequences are slices of the row's
  full-range sequence. `segments` is carried over from the previous file when
  the minimum-range sequence is unchanged, since it describes that sequence.
- data/fssg_strnaming_regions.json: per row, the cells STRidER outlines in bold
  in the grid row "STRNaming Bracketing" inside the ISFG minimum range, the
  IUPAC codes written over flank bases, and the gnomAD frequencies of the
  substitutions that the STRNaming templates name.
- data/fssg_variant_frequencies.json: sheet "Variant Frequencies", every row of
  a locus that data/fssg_motif_data.json publishes, values as the sheet gives
  them.
- data/fssg_variant_counts.json: how many of those rows each published locus
  has.
- data/fssg_held_rows.json: rows left out of the two files above, with the
  reason, and rows whose sequence string does not have the length of the
  sheet's full range (their fullRange is then the range the string covers). A row is held when the STRNaming name of its own sequence over the
  sheet's minimum range does not have the sheet's CE or does not fit any of the
  row's STRNaming-formatted templates: the workbook then disagrees with itself
  and the row waits for review.

The call fails, and writes nothing, when a kept row's name differs from
data/strnaming_names.json ("reference"): that file is then regenerated first.
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GRID_SHEETS = ["Common Use A-STRs", "Common Use XY-STRs"]
RANGE = re.compile(r"[Cc]hr(\w+):(\d+)-(\d+)")
BLOCK = re.compile(r"([ACGTacgt]+)\[(\d+|n)\]")


def norm(text) -> str:
    return " ".join(str(text).split())


def parse_range(text):
    """(range low to high, written high first, text after the range) or None."""
    m = RANGE.search(text or "")
    if not m:
        return None
    a, b = int(m[2]), int(m[3])
    rng = {"chrom": "chr" + m[1], "start": min(a, b), "end": max(a, b), "length": abs(b - a) + 1}
    return rng, a > b, norm(text[m.end():]).strip(" ()") or None


def locus_rows(path, sequence_ranges=None):
    """Sheet "Common Locus Information" as fssg_motif_data.json entries, without segments.

    sequence_ranges gives, for rows whose sequence string is not as long as the
    sheet's full range, the range the string covers (see grid_sequence_range).
    """
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = list(wb["Common Locus Information"].iter_rows(values_only=True))
    header = [norm(h) if h else "" for h in rows[0]]
    kit_columns = [(i, norm(h.split("(")[0])) for i, h in enumerate(header) if i >= 10 and h]
    raw, out = {}, {}
    for r in rows[1:]:
        if r and r[0]:
            raw[norm(r[0])] = [None if v is None else str(v).strip() for v in r]
    for locus, r in raw.items():
        cell = lambda i: r[i] if i < len(r) else None
        minimum, full = parse_range(cell(1)), parse_range(cell(2))
        if sequence_ranges and locus in sequence_ranges:
            full = (sequence_ranges[locus], False, None)
        seq, seq_ref = cell(8), None
        if seq and not re.fullmatch(r"[ACGTacgt]+", seq):
            seq_ref, seq = norm(seq), None
        forms, forms_ref = [], None
        if cell(6):
            if "[" in cell(6):
                forms = [x.strip() for x in cell(6).split("\n") if x.strip()]
            else:
                forms_ref = norm(cell(6))
        ce = cell(5)
        for cast in (int, float):
            try:
                ce = cast(ce)
                break
            except (TypeError, ValueError):
                pass
        entry = {
            "locus": locus,
            "ce": ce,
            "minimumRange": minimum[0] if minimum else None,
            "fullRange": full[0] if full else None,
            "canonicalBracketing": forms,
            "canonicalReference": forms_ref,
            "historicalBracketing": cell(7),
            "fullRangeSequence": seq,
            "sequenceReference": seq_ref,
            "minimumRangeSequence": None,
        }
        if seq and minimum and full:
            off = full[0]["start"]
            entry["minimumRangeSequence"] = seq[minimum[0]["start"] - off:minimum[0]["end"] - off + 1]
        kits = {}
        for i, name in kit_columns:
            text = cell(i)
            if not text:
                continue
            parsed, note = parse_range(text), None
            if not parsed:
                # A cell that points to another row's range ("Included in range of X").
                target = next((x for x in raw if text.endswith(" " + x)), None)
                parsed = parse_range(raw[target][i]) if target else None
                note = norm(text)
                if not parsed:
                    continue
            rng, reversed_, tail = parsed
            clipped, kit_seq = False, None
            if seq and full:
                lo, hi = max(rng["start"], full[0]["start"]), min(rng["end"], full[0]["end"])
                clipped = (lo, hi) != (rng["start"], rng["end"])
                kit_seq = seq[lo - full[0]["start"]:hi - full[0]["start"] + 1]
            rng.update(sequence=kit_seq, clippedToFullRange=clipped)
            if note or tail:
                rng["note"] = note or tail
            if reversed_:
                rng["reversedInSource"] = True
            kits[name] = rng
        entry["kits"] = kits
        entry["notes"] = cell(9)
        out[locus] = entry
    return out, header


def fits_template(name: str, forms: list[str], ce) -> bool:
    """CE of the name equals the sheet's, and its blocks fit one template (counts free where "[n]")."""
    m = re.fullmatch(r"CE([\d.]+)_([^_]+)(_.*)?", name or "")
    if not m or float(m[1]) != float(ce):
        return False
    blocks = BLOCK.findall(m[2])
    if "".join(f"{a}[{b}]" for a, b in blocks) != m[2]:
        return False
    for form in forms:
        body, _, suffix = form.partition("_")
        want = BLOCK.findall(body)
        if ("_" + suffix if suffix else None) != m[3] or len(want) != len(blocks):
            continue
        if all(w[0] == b[0] and w[1] in ("n", b[1]) for w, b in zip(want, blocks)):
            return True
    return False


def name_region(name: str, seq: str):
    """[start, end) of the name's blocks in seq, when they occur exactly once."""
    body = name.split("_")[1]
    text = "".join(motif.upper() * int(count) for motif, count in BLOCK.findall(body))
    hits = [i for i in range(len(seq)) if seq.startswith(text[: len(seq) - i], i) and i + len(text) >= len(seq)] \
        if any(c.islower() for c in body) else [i for i in range(len(seq)) if seq.startswith(text, i)]
    return (hits[0], min(hits[0] + len(text), len(seq))) if len(hits) == 1 else None


def border(cell, side):
    edge = getattr(cell.border, side)
    return edge.style if edge is not None and edge.style else None


def grid_blocks(path):
    """Locus blocks of the two grids: the name row is the one above "Flanking SNP IUPAC codes"."""
    wb = openpyxl.load_workbook(path)
    blocks = {}
    for sheet in GRID_SHEETS:
        ws = wb[sheet]
        labels = {r: norm(ws.cell(r, 1).value) for r in range(1, ws.max_row + 1) if ws.cell(r, 1).value is not None}
        starts = [r for r in sorted(labels) if labels.get(r + 1, "").startswith("Flanking SNP IUPAC")]
        for i, top in enumerate(starts):
            stop = starts[i + 1] if i + 1 < len(starts) else ws.max_row + 1
            rows = {}
            for r in range(top + 1, stop):
                if r in labels:
                    rows.setdefault(labels[r], []).append(r)
            for locus in labels[top].split(","):
                blocks[locus.strip()] = {"sheet": sheet, "ws": ws, "rows": rows}
    return blocks


def grid_sequence_range(block, seq):
    """The range seq covers in the block's reference row, when it occurs there exactly once."""
    ws, rows = block["ws"], block["rows"]
    pick = lambda prefix: [r for label, rs in rows.items() if label.startswith(prefix) for r in rs]
    coords, reference = pick("GRCh38 coordinates"), pick("Reference sequence")
    if len(coords) != 1 or len(reference) != 1:
        return None
    base, chrom = {}, None
    for c in ws[coords[0]][1:]:
        try:
            base[int(c.value)] = str(ws.cell(reference[0], c.column).value or "?").upper()
        except (TypeError, ValueError):
            pass
    lo = min(base)
    text = "".join(base.get(x, "?") for x in range(lo, max(base) + 1))
    hits = [i for i in range(len(text)) if text.startswith(seq.upper(), i)]
    return (lo + hits[0], lo + hits[0] + len(seq) - 1) if len(hits) == 1 else None


def grid_marks(block, minimum):
    """Bold-outlined run and flank IUPAC codes of a block, as offsets into the minimum range."""
    ws, rows = block["ws"], block["rows"]
    pick = lambda prefix: [r for label, rs in rows.items() if label.startswith(prefix) for r in rs]
    coords, naming, iupac = pick("GRCh38 coordinates"), pick("STRNaming Bracketing"), pick("Flanking SNP IUPAC")
    if len(coords) != 1 or len(naming) != 1 or len(iupac) != 1:
        return None
    column = {}
    for c in ws[coords[0]][1:]:
        try:
            column[int(c.value)] = c.column
        except (TypeError, ValueError):
            pass
    if minimum["start"] not in column or minimum["end"] not in column:
        return None
    cols = [column[x] for x in range(minimum["start"], minimum["end"] + 1)]
    bold = [
        i for i, c in enumerate(cols)
        if "thick" in (border(ws.cell(naming[0], c), "top"), border(ws.cell(naming[0], c), "bottom"))
    ]
    codes = {}
    for i, c in enumerate(cols):
        value = ws.cell(iupac[0], c).value
        if value is not None and re.fullmatch(r"[A-Za-z]", str(value).strip()):
            codes[i] = str(value).strip()
    region = {"sheet": block["sheet"], "row": naming[0], "start": bold[0], "end": bold[-1] + 1} if bold else None
    return region, codes


def variant_frequencies(path):
    """Substitution rows of sheet "Variant Frequencies", keyed by (chrom, coordinate, ref, alt)."""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = list(wb["Variant Frequencies"].iter_rows(values_only=True))
    head = next(i for i, r in enumerate(rows) if r[0] == "Locus" and r[1] == "rsID")
    title = next((norm(c) for r in rows[:head] for c in r if c and "gnomAD v" in str(c)), "")
    gnomad = re.search(r"gnomAD v[\d.]+", title)
    populations = [norm(x) for x in rows[head][16:21]]
    table = {}
    for r in rows[head + 1:]:
        if r[2] != "Substitution":
            continue
        alt = [x for x in r[16:21] if isinstance(x, (int, float))]
        maf = [x for x in r[9:14] if isinstance(x, (int, float))]
        values = alt if len(alt) == 5 else maf
        if len(values) != 5:
            continue
        table[(str(r[3]), int(r[4]), r[6], r[7])] = {
            "rs": r[1],
            "alt": r[7],
            "min": round(min(values), 4),
            "max": round(max(values), 4),
            "populations": populations,
            "altFrequencies": [round(x, 4) for x in values],
            "fssgNote": norm(r[21]) if r[21] else None,
        }
    return table, gnomad[0] if gnomad else "gnomAD"


def variant_sheet(path, published):
    """Sheet "Variant Frequencies" by locus, for loci that name a published row or a prefix of one."""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = list(wb["Variant Frequencies"].iter_rows(values_only=True))
    head = next(i for i, r in enumerate(rows) if r[0] == "Locus" and r[1] == "rsID")
    text = lambda v: norm(v) if v is not None and norm(v) else None
    five = lambda cells: list(cells) if all(isinstance(x, (int, float)) for x in cells) else None
    title = rows[head - 1]
    criteria = [{"region": text(r[0]), "criteria": text(r[2])} for r in rows[1:head - 1] if r[0] and r[2]]
    sizes = rows[head + 1] if text(rows[head + 1][0]) is None else None
    variants, skipped, corrected = {}, {}, []
    for r in rows[head + 1:]:
        locus = text(r[0])
        if not locus or not text(r[2]):
            continue
        if locus not in published and not any(name.startswith(locus) for name in published):
            skipped[locus] = skipped.get(locus, 0) + 1
            continue
        rs = text(r[1])
        start, stop = int(r[4]), int(r[5])
        if stop < start:
            # The sheet gives a deletion the coordinates of the deleted bases (its
            # "Note on Indel formatting"); a stop before the start is rebuilt from
            # the deleted bases, any other such row is left out.
            deleted = text(r[6]) if text(r[7]) == "-" else None
            fixed = start + len(deleted) - 1 if deleted and re.fullmatch(r"[ACGT]+", deleted) else None
            corrected.append({"locus": locus, "rs": rs, "start": start, "sheetStop": stop, "stop": fixed})
            if fixed is None:
                continue
            stop = fixed
        variants.setdefault(locus, []).append({
            "rs": None if rs == "NA" else rs,
            "type": text(r[2]),
            "chrom": "chr" + str(r[3]),
            "start": start,
            "end": stop,
            "ref": text(r[6]),
            "alt": text(r[7]),
            "iupac": text(r[8]),
            "minorAlleleFrequencies": five(r[9:14]),
            "alternateAlleleFrequencies": five(r[16:21]),
            "note": text(r[21]),
        })
    source = {
        "frequencies": text(title[9]),
        "populations": [text(x) for x in rows[head][16:21]],
        "sampleSizes": [text(x) for x in sizes[9:14]] + [text(sizes[21])] if sizes else None,
        "criteria": criteria,
        "rs": "rsID as the sheet writes it; null where the sheet writes NA.",
        "coordinates": "GRCh38, 1-based. For an insertion the sheet gives the two reference bases it falls between; for a deletion, the deleted bases.",
        "notPublished": skipped,
        "stopBeforeStart": corrected,
    }
    return source, variants


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("workbook")
    ap.add_argument("--ranges", metavar="DIR", help="write ranges.bed and strnaming_in.tsv for STRNaming")
    ap.add_argument("--names", metavar="TSV", help="STRNaming output for those sequences; writes the data files")
    ap.add_argument("--label", default=None, help='citation label, e.g. "FSSG v7.0 (STRidER; distributed as FSSG_v7.0.xlsx)"')
    args = ap.parse_args()

    rows, _ = locus_rows(args.workbook)
    blocks = grid_blocks(args.workbook)
    # A sequence string shorter or longer than the sheet's full range cannot be
    # sliced by that range: the grid, which gives one coordinate per base, says
    # which range the string covers.
    sequence_ranges, unplaced = {}, []
    for locus, row in rows.items():
        seq, full = row["fullRangeSequence"], row["fullRange"]
        if seq and full and len(seq) != full["length"]:
            span = grid_sequence_range(blocks[locus], seq) if locus in blocks else None
            if span:
                sequence_ranges[locus] = {"chrom": full["chrom"], "start": span[0], "end": span[1], "length": len(seq)}
            else:
                unplaced.append(locus)
    if unplaced:
        sys.exit(f"sequence length differs from the full range and the grid does not place it: {unplaced}")
    sheet_ranges = {k: rows[k]["fullRange"] for k in sequence_ranges}
    rows, _ = locus_rows(args.workbook, sequence_ranges)
    own = {k: v for k, v in rows.items() if v["minimumRangeSequence"]}
    tag = lambda locus: locus.replace(" ", "_")

    if args.ranges:
        out = Path(args.ranges)
        out.mkdir(parents=True, exist_ok=True)
        with open(out / "ranges.bed", "w") as bed, open(out / "strnaming_in.tsv", "w") as tsv:
            for locus, row in own.items():
                m = row["minimumRange"]
                bed.write(f"{m['chrom']}\t{m['start'] - 1}\t{m['end']}\t{tag(locus)}\t0\t+\n")
                tsv.write(f"{tag(locus)}\t{row['minimumRangeSequence'].upper()}\n")
        print(f"{len(own)} rows with their own sequence -> {out}")
    if not args.names:
        return

    names = dict(line.rstrip("\n").split("\t")[::len(line.rstrip("\n").split("\t")) - 1] for line in open(args.names) if line.strip())
    names = {locus: names.get(tag(locus)) for locus in own}
    held = {}
    for locus, row in own.items():
        if not fits_template(names[locus], row["canonicalBracketing"], row["ce"]):
            m = row["minimumRange"]
            held[locus] = {
                "reason": "The STRNaming name of the row's sequence over the sheet's ISFG minimum range does not have the sheet's CE or fit a template of the row.",
                "sheetMinimumRange": f"{m['chrom']}:{m['start']}-{m['end']}",
                "ce": row["ce"],
                "templates": row["canonicalBracketing"],
                "strnamingName": names[locus],
            }
    kept = {k: v for k, v in rows.items() if k not in held}

    published = json.loads((DATA / "strnaming_names.json").read_text())["reference"]
    stale = {k: (published.get(k), names[k]) for k in own if k in kept and published.get(k) != names[k]}
    extra = [k for k in published if k not in kept]
    if stale or extra:
        sys.exit(f"data/strnaming_names.json is out of date: {stale} {extra}")

    previous = json.loads((DATA / "fssg_motif_data.json").read_text())
    dropped = []
    for locus, row in kept.items():
        before = previous.get(locus)
        if before and before.get("segments") and before.get("minimumRangeSequence") == row["minimumRangeSequence"]:
            row["segments"] = before["segments"]
        elif row["minimumRangeSequence"]:
            dropped.append(locus)

    frequencies, gnomad = variant_frequencies(args.workbook)
    regions, flank_iupac, template_variants = {}, {}, {}
    for locus in own:
        if locus in held or locus not in blocks:
            continue
        row = kept[locus]
        marks = grid_marks(blocks[locus], row["minimumRange"])
        if not marks or not marks[0]:
            continue
        region, codes = marks
        regions[locus] = [region]
        span = name_region(names[locus], row["minimumRangeSequence"].upper())
        if not span:
            continue
        flank = {}
        for i, code in codes.items():
            if i < span[0]:
                flank[str(i - span[0])] = code
            elif i >= span[1]:
                flank[f"+{i - span[1] + 1}"] = code
        if flank:
            flank_iupac[locus] = flank
        for form in row["canonicalBracketing"]:
            for pos, ref, alt in re.findall(r"_([+-]\d+)([ACGT])>([ACGT])", form):
                n = int(pos)
                coord = row["minimumRange"]["start"] + (span[0] + n if n < 0 else span[1] + n - 1)
                hit = frequencies.get((row["minimumRange"]["chrom"][3:], coord, ref, alt))
                if hit:
                    template_variants.setdefault(locus, {})[f"{pos}{ref}>{alt}"] = hit

    digest = hashlib.sha256(Path(args.workbook).read_bytes()).hexdigest()
    label = args.label or Path(args.workbook).name
    (DATA / "fssg_motif_data.json").write_text(json.dumps(kept, indent=2, ensure_ascii=False), encoding="utf-8")
    old_regions = json.loads((DATA / "fssg_strnaming_regions.json").read_text())
    generated = old_regions["source"].get("generated")
    source = {
        "fssg": f"{label}, SHA-256 {digest}, sheets 'Common Use A-STRs' and 'Common Use XY-STRs', row 'STRNaming Bracketing'.",
        "fields": "start/end: 0-based, end-exclusive offsets into the ISFG minimum-range sequence, from the first to the last cell STRidER outlines in bold in that row inside the minimum range (the FSSG Read Me: bold outlining marks the sequence included in STRNaming bracketing when the ISFG minimum range is input). sheet/row locate the grid row (1-based Excel row).",
        "generated": generated,
        "flankIupac": "Row 'Flanking SNP IUPAC codes' of the same grids: the IUPAC code STRidER writes over a flank base inside the ISFG minimum range, keyed by the flank position used in STRNaming variant suffixes (-n..-1 before the repeat region of the reference name, +1..+n after it).",
        "templateVariantFrequencies": f"FSSG sheet 'Variant Frequencies' ({gnomad}): for template variants that match a substitution row exactly (same coordinate, reference and alternate base), the rsID and the alternate-allele frequency in the five gnomAD population groups the FSSG lists. When the FSSG gives only one set of five values (minor allele frequency), those values are the alternate-allele frequencies.",
    }
    payload = {"source": source, "regions": regions, "flankIupac": flank_iupac, "templateVariantFrequencies": template_variants}
    changed = {k: payload[k] != old_regions.get(k) for k in ("regions", "flankIupac", "templateVariantFrequencies")}
    if any(changed.values()) or source["fssg"] != old_regions["source"].get("fssg"):
        from datetime import date
        source["generated"] = date.today().isoformat()
    (DATA / "fssg_strnaming_regions.json").write_text(json.dumps(payload, indent=1) + "\n")
    (DATA / "fssg_held_rows.json").write_text(json.dumps({
        "source": {
            "fssg": f"{label}, SHA-256 {digest}, sheet 'Common Locus Information'.",
            "rule": "Rows left out of data/fssg_motif_data.json and data/fssg_strnaming_regions.json by scripts/fssg-extract.py; see its header.",
        },
        "rows": held,
        "sequenceRanges": {
            k: {
                "reason": "The sheet's sequence string is not as long as the sheet's full range; fullRange in data/fssg_motif_data.json is the range the string covers in the grid.",
                "sheetFullRange": f"{sheet_ranges[k]['chrom']}:{sheet_ranges[k]['start']}-{sheet_ranges[k]['end']}",
                "sequenceLength": v["length"],
                "sequenceRange": f"{v['chrom']}:{v['start']}-{v['end']}",
            }
            for k, v in sequence_ranges.items()
        },
    }, indent=1) + "\n")
    variant_source, variants = variant_sheet(args.workbook, kept)
    variant_source = {"fssg": f"{label}, SHA-256 {digest}, sheet 'Variant Frequencies'.", **variant_source}
    (DATA / "fssg_variant_frequencies.json").write_text(
        json.dumps({"source": variant_source, "variants": variants}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    # Per published row, so a page can say how many variants a row has without
    # loading them; a group the sheet names by prefix counts for each of its rows.
    counts = {
        locus: len(variants[name])
        for locus in kept
        for name in variants
        if name == locus or (name not in kept and locus.startswith(name))
    }
    gnomad_release = re.search(r"gnomAD v[\d.]+", variant_source["frequencies"] or "")
    (DATA / "fssg_variant_counts.json").write_text(json.dumps({
        "source": "Number of rows of data/fssg_variant_frequencies.json per FSSG row; written with it by scripts/fssg-extract.py.",
        "gnomad": gnomad_release[0] if gnomad_release else "gnomAD",
        "counts": counts,
    }, indent=1) + "\n")
    print(f"variants {sum(map(len, variants.values()))} in {len(variants)} loci, not published {variant_source['notPublished']}")
    print(f"kept {len(kept)} rows, held {sorted(held)}, segments not carried over for {dropped}")
    print(f"regions {len(regions)}, flank IUPAC {len(flank_iupac)}, template variants {sum(map(len, template_variants.values()))}")


if __name__ == "__main__":
    main()
