"""Check the actual private Vivliostyle proof with Poppler, including every leaf."""
from hashlib import sha256
import json
from pathlib import Path
import re
from subprocess import check_output
import unicodedata
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[2]
directory = root / "publication/.proof/print-edition"
work = directory / "work"
pdf = directory / "ovids-house-print-edition.pdf"
receipt = json.loads((work / "receipt.json").read_text())
pages = receipt["pages"]


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def check_bytes(path, expected):
    require(sha256(path.read_bytes()).hexdigest() == expected, f"Changed bytes: {path}")


def compact(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text) if c.isalnum())


for path, digest in receipt["inputs"].items():
    check_bytes(root / path, digest)
check_bytes(work / "book.html", receipt["manuscriptSha256"])
plates = json.loads(Path(__file__).with_name("plates.json").read_text())
require(receipt["assets"] == plates, "Unreviewed print artwork")
require([p["plate"] for p in pages if p["plate"]] == [a["name"] for a in plates], "Plate order")
for asset in plates:
    check_bytes(work / "images" / (asset["name"] + ".svg"), asset["printSha256"])

info = check_output(["pdfinfo", pdf], text=True)
count = int(re.search(r"Pages:\s+(\d+)", info)[1])
xml = ET.fromstring(check_output(["pdftotext", "-bbox", pdf, "-"]))
boxes = xml.findall(".//{*}page")
text = check_output(["pdftotext", "-raw", pdf, "-"], text=True).rstrip("\f").split("\f")
require(count == len(pages) == len(boxes) == len(text), f"{len(pages)} authored, {count} rendered")
for i, (leaf, box, raw) in enumerate(zip(pages, boxes, text), 1):
    label = f"Page {i} ({leaf['id']})"
    w, h = (float(box.get(k)) for k in ("width", "height"))
    require(abs(w * 25.4 / 72 - 176) < .1 and abs(h * 25.4 / 72 - 250) < .1, label + ": trim")
    require(leaf["page"] == i and len(compact(raw)) > 10, label + ": blank or out of order")
    if leaf["chapter"]:
        require(raw.strip().splitlines()[-1] == str(i), label + ": misplaced folio")
        raw = raw.rstrip().rsplit("\n", 1)[0]
    if leaf["id"] == "contents":
        # Poppler reads the floating page numbers as a second column.
        require(re.findall(r"\d+", raw) == re.findall(r"\d+", leaf["text"]), label + ": contents")
        raw = re.sub(r"\d+", "", raw)
        expected = re.sub(r"\d+", "", leaf["text"])
    else:
        expected = leaf["text"]
    # Diagram labels may intervene between paragraphs. Every authored block
    # must survive intact and in sequence, including the complete caption.
    remaining = compact(raw)
    for block in re.split(r"\n+", expected):
        needle = compact(block)
        if needle:
            before, sep, remaining = remaining.partition(needle)
            require(sep and (not before or leaf["plate"]), label + ": missing or altered " + block[:40])
    require(not remaining, label + ": unexpected trailing text")
    for word in box.findall(".//{*}word"):
        x, y, right, bottom = (float(word.get(k)) for k in ("xMin", "yMin", "xMax", "yMax"))
        require(30 < x < right < w - 30 and 30 < y < bottom < h - 25, label + ": text outside live area")
        if bottom > h - 62:
            require(word.text == str(i), label + ": text in folio area")
    # Check painted marks too, including vector-only plates with no PDF text.
    raster = check_output(["pdftoppm", "-f", str(i), "-l", str(i), "-singlefile",
                           "-gray", "-scale-to", "600", pdf])
    magic, size, scale, pixels = raster.split(b"\n", 3)
    width, height = map(int, size.split())
    require(magic == b"P5" and scale == b"255" and len(pixels) == width * height, label + ": raster")
    rows = [pixels[r:r + width] for r in range(0, len(pixels), width)]
    require(all(min(row) >= 248 if y < 20 or y >= height - 20 else min(row[:20] + row[-20:]) >= 248
                for y, row in enumerate(rows)), label + ": marks at trim")
    if leaf["plate"]:
        # Sample inside the illustration, excluding prose above and below.
        top, end = {"layers": (135, 305), "junction": (270, 445),
                    "recovery": (55, 225), "geography": (212, 380),
                    "practice": (205, 390)}.get(leaf["id"], (75, 430))
        require(sum(min(row) < 235 for row in rows[top:end]) > 85, label + ": missing figure")

require("oneunbuilthouse" in compact(text[next(i for i, p in enumerate(pages) if p["id"] == "practice")]),
        "Worked example must disclose unbuilt status")
digest = sha256(pdf.read_bytes()).hexdigest()
(directory / "verified.json").write_text(json.dumps({"pages": count, "pdfSha256": digest,
    "receiptSha256": sha256((work / "receipt.json").read_bytes()).hexdigest()}, indent=2) + "\n")
print(f"Verified {count} authored B5 pages, {len(plates)} plates, SHA-256 {digest}")
