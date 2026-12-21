#!/usr/bin/env python3
"""Locate each printed hymn with its PDF layout, without transcribing its lyrics.

Run with PyMuPDF and Pillow: map-hymn-crops.py PDF_DIRECTORY RENDERED_SCORE_DIRECTORY OUTPUT_MJS
The PNGs must be the original 1700px-wide spreads emitted by render-scores.py.
"""
import argparse
import json
import re
from pathlib import Path

import fitz
from PIL import Image, ImageOps

VOLUME = re.compile(r"(\d+)-(\d+)\.pdf")
PRINTED_NUMBER = re.compile(r"[1-9]\d{0,2}")
EXPECTED = set(range(1, 222)) | set(range(287, 303))


def headers(page):
    for block in page.get_text("dict", flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)["blocks"]:
        for line in block["lines"]:
            for span in line["spans"]:
                number = span["text"].strip()
                if ("B753B0" in span["font"] and 15 < span["size"] < 17
                        and PRINTED_NUMBER.fullmatch(number)):
                    yield int(number), fitz.Rect(span["bbox"]) * page.rotation_matrix


def split_before(img, left, right, top):
    # Use the blank band immediately above a mid-page heading, not the midpoint
    # of the sheet. No OCR or rewriting. Fail closed if there is no blank band.
    hi = top - 2
    lo = top - 44
    rows = img.crop((left, lo, right, hi)).point(lambda p: 255 if p < 228 else 0)
    bands = []
    start = None
    for y in range(rows.height + 1):
        blank = y < rows.height and not rows.crop((0, y, rows.width, y + 1)).getbbox()
        if blank and start is None:
            start = y
        if not blank and start is not None:
            if y - start >= 5:
                bands.append((start, y))
            start = None
    if not bands:
        raise ValueError(f"no safe blank band before heading at pixel {top}")
    start, end = bands[-1]
    return lo + (start + end) // 2


def volume(pdf, rendered, ident):
    found, crops = [], {}
    active = None
    for i, page in enumerate(pdf, 1):
        with Image.open(rendered / ident / f"{i}.png") as image:
            img = image.convert("L")
        w, h = img.size
        sx, sy = w / page.rect.width, h / page.rect.height
        rows = list(headers(page))
        for side in (0, 1):
            # Trim the scan gutter/rule (not music). The PDF headings and
            # original score ink stay inside these columns.
            left, right = (int(7*sx), int(415*sx)) if side == 0 else (int(427*sx), int(835*sx))
            top, bottom = round(49 * sy), round(558 * sy)
            section_headers = sorted((r.y0, n, r) for n, r in rows if (r.x0 >= page.rect.width / 2) == side)
            breaks = [(split_before(img, left, right, round(y * sy)) if y > 75 else top, n, r)
                      for y, n, r in section_headers]
            for a, b in zip([top] + [y for y, _, _ in breaks], [y for y, _, _ in breaks] + [bottom]):
                if a == b:
                    continue
                if a > b:
                    raise ValueError(f"{ident}/{i}: invalid reading order")
                new = next(((n, r) for y, n, r in breaks if y == a), None)
                if new:
                    active, heading = new
                    found.append(active)
                    crops[active] = []
                segment = img.crop((left, a, right, b))
                ink = ImageOps.invert(segment).point(lambda p: 255 if p >= 32 else 0).getbbox()
                if not ink or ink[3] - ink[1] < 20:
                    if new:
                        raise ValueError(f"{ident}/{i}: missing ink for #{active}")
                    continue
                if active is None:
                    raise ValueError(f"{ident}/{i}: score ink before a known hymn")
                x0, y0, x1, y1 = ink
                x0, y0 = max(left, left + x0 - 11), max(a, a + y0 - 11)
                x1, y1 = min(right, left + x1 + 11), min(b, a + y1 + 11)
                if new and not (x0 <= heading.x0 * sx and heading.x1 * sx <= x1 and y0 <= heading.y0 * sy and heading.y1 * sy <= y1):
                    raise ValueError(f"{ident}/{i}: printed #{active} outside its crop")
                crops[active].append([ident, i, x0, y0, x1-x0, y1-y0, w, h])
    return found, crops


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf_directory", type=Path)
    parser.add_argument("rendered_score_directory", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    manifest = {}
    for f in sorted(args.pdf_directory.glob("*.pdf")):
        match = VOLUME.fullmatch(f.name)
        if not match:
            continue
        first, last = map(int, match.groups())
        with fitz.open(f) as doc:
            order, crops = volume(doc, args.rendered_score_directory, f.stem)
        if order != list(range(first, last + 1)) or manifest.keys() & crops.keys():
            raise ValueError(f"{f.name}: printed headings disagree with the index {order}")
        manifest.update(crops)
    if manifest.keys() != EXPECTED:
        raise ValueError(f"unexpected hymn coverage: {sorted(manifest.keys() ^ EXPECTED)}")
    args.output.write_text("export const hymnCrops = " + json.dumps(dict(sorted(manifest.items())), separators=(",", ":")) + ";\n")
    print(f"{len(manifest)} hymns; {sum(map(len,manifest.values()))} sections; {sum(len(p)>1 for p in manifest.values())} with continuations.")


if __name__ == "__main__":
    main()
