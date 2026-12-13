"""Capture the unchanged source solver's observable result for every case."""
import hashlib
import json
import math
from pathlib import Path
import runpy
import sys

base = Path(sys.argv[1]).resolve()
study = base / 'project/str/studies'
p = runpy.run_path(str(study / 'current-house-roof-bracing.py'))

# Carry the same case identities as the native ordering. Axial wind labels
# repeat in the two routing programs and are therefore not sufficient alone.
samples = [
    ('actual', p['actual']),
    ('control', p['control']),
    ('space', p['space']),
]
meta = {
    'allUpperRodsAndFloorCompliant': (10000, 10000, .65, .6),
    'allCompressionBearings': (250000, 250000, 1., 1.),
    'outerRodCourtBearing': (10000, 250000, .65, .6),
    'outerBearingCourtRod': (250000, 10000, .65, .6),
    'oppositeHalfLifted': (10000, 250000, .65, .6),
}
for label, (lo, hi, ring, ridge) in meta.items():
    springs = {
        q: lo if (q[0] < 6000 if label == 'oppositeHalfLifted' else min(q) == p['A'] or max(q) == p['B']) else hi
        for q in p['upperSupports']
    }
    samples.append((label, p['state'](False, False, True, springs, ring, ridge)
                    + p['state'](False, True, True, springs, ring, ridge)))
spring = {min(p['upperSupports']): 40000.00001}
samples.extend([
    ('near-spring', p['state'](False, False, True, spring)),
    ('near-ring', p['state'](False, False, True, None, math.nextafter(1., 2.), 1.)),
    ('near-ridge', p['state'](False, False, True, None, 1., math.nextafter(1., 2.))),
])


def ordered(items):
    return sorted(items.items())


def encode(obj):
    return json.dumps(obj, separators=(',', ':'), allow_nan=False).encode()


full = {}
digests = {}
for name, cases in samples:
    rows = []
    columns = {}
    for i, case in enumerate(cases):
        axbits, u, forces, corners, first_moment = case
        floor = p['floorLoadCases'].get(id(u), {})
        loads, couples = p['caseLoads'](case)
        columns.setdefault('u', []).append(u)
        columns.setdefault('forces', []).append(ordered(forces))
        columns.setdefault('corners', []).append(ordered(corners))
        columns.setdefault('moments', []).append(first_moment)
        columns.setdefault('floor', []).append(ordered(floor))
        columns.setdefault('loads', []).append(ordered(loads))
        columns.setdefault('couples', []).append(ordered(couples))
        rows.append([i // 48, axbits, u, ordered(forces), ordered(corners), first_moment, ordered(floor)])
    digests[name] = {
        'case_count': len(rows),
        'cases': hashlib.sha256(encode(rows)).hexdigest(),
        'columns': {key: hashlib.sha256(encode(column)).hexdigest() for key, column in columns.items()},
    }
    full[name] = rows

assert len(full['space']) == 96
assert len({encode(row[:2]) for row in full['space']}) == 96
assert any(
    base_row[2] != near_row[2] for base_row, near_row in zip(full['space'][:48], full['near-spring'])
)
Path(sys.argv[2]).write_bytes(encode(full) + b'\n')
print(json.dumps(digests, indent=2))
