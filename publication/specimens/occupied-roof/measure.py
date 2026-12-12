"""Measure a local six-page export of the occupied roof development specimens."""
import hashlib
import itertools
import sys
from pathlib import Path

import fitz


def require(condition, what):
    if not condition:
        raise ValueError(what)


def crosses(a, b, box):
    """Clip a PDF line to the label's extent. Check the whole dashed path."""
    near, far = 0., 1.
    for i in (0, 1):
        delta = b[i] - a[i]
        if abs(delta) < 1e-7:
            if not box[i] <= a[i] <= box[i + 2]:
                return False
            continue
        t0, t1 = sorted((box[j] - a[i]) / delta for j in (i, i + 2))
        near, far = max(near, t0), min(far, t1)
        if near > far:
            return False
    return True


def inspect(root, stem, size, spans_mm):
    here = Path(__file__).resolve().parent
    directory = root / stem
    source = (here / (stem + '.svg')).read_bytes()
    require((directory / 'frozen-source.svg').read_bytes() == source, 'Stale source ' + stem)
    mm = 72 / 25.4
    with fitz.open(directory / (stem + '.pdf')) as doc:
        require(len(doc) == 1, stem)
        page = doc[0]
        require(max(abs(v / mm - w) for v, w in zip(page.rect.br, size)) < .02, 'Page size ' + stem)
        faces = {face[3].split('+')[-1] for face in page.get_fonts()}
        require(faces == {'SourceSans3-Regular', 'SourceSans3-Bold'}, 'Font substitution ' + stem)
        require(all(doc.extract_font(f[0])[3] for f in page.get_fonts()), 'Missing embedded font ' + stem)
        text = [span for block in page.get_text('dict')['blocks']
                for line in block.get('lines', []) for span in line['spans']]
        require(any('Permanent loft access required' in s['text'] for s in text), 'Missing brief')
        require(all(ord(c) >= 32 for s in text for c in s['text']), 'Text control character ' + stem)
        minimum = min(s['size'] for s in text)
        require(minimum >= 7.49, 'Small type ' + stem)
        live = page.rect + (12*mm, 6*mm, -12*mm, -6*mm)
        for t in text:
            require(live.contains(fitz.Rect(t['bbox'])), 'Margin ' + t['text'])
        for a, b in itertools.combinations(text, 2):
            hit = fitz.Rect(a['bbox']) & fitz.Rect(b['bbox'])
            require(hit.width <= .1 or hit.height <= .1, 'Text overlap ' + a['text'] + ' / ' + b['text'])
        collisions = set()
        for drawing in page.get_drawings():
            if drawing.get('color') is None:
                continue
            radius = drawing['width'] / 2
            for mark in drawing['items']:
                if mark[0] != 'l':
                    continue
                for label in text:
                    box = fitz.Rect(label['bbox']) + (-radius, -radius, radius, radius)
                    if crosses(mark[1], mark[2], box):
                        collisions.add(label['text'])
        require(not collisions, 'Line over type in ' + stem + ' ' + str(sorted(collisions)))
        # Physical PDF coordinates, independent of the SVG renderer and its metadata.
        objects = [d['rect'] for d in page.get_drawings() if d.get('color') is not None]
        for width, height in spans_mm:
            require(any(abs(box.width/mm - width) < .025 and abs(box.height/mm - height) < .025
                        for box in objects), 'Unexpected span ' + stem + ' ' + str((width, height)))
        print(stem, hashlib.sha256(source).hexdigest()[:12], len(text), round(minimum, 3), 'pt')


if __name__ == '__main__':
    root = Path(sys.argv[1])
    for fmt, size, stair, detail in [('a4', (210, 297), 30, 8), ('b5', (176, 250), 40, 10)]:
        inspect(root, 'west-' + fmt, size, [(770/stair, 2050/stair), (2388/stair, 0), (0, 1841.549242/stair)])
        inspect(root, 'north-' + fmt, size, [(140/detail, 150/detail), (140/detail, 10/detail),
                                              (140/detail, 12/detail)])
        inspect(root, 'court-' + fmt, size, [(110/detail, 0), (350/detail, 150/detail)])
