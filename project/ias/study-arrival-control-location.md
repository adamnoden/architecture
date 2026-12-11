# Study arrival control location

**IAS-ROOM-LIGHTING · supplemental digital comparison · 11 December 2026.** The [current lighting decision](adaptable-room-lighting-result.md) and its ordinary saved receipts are unchanged. This note tests where a candidate control could sit in the existing occupied Study. It does not specify or qualify hardware or an installation.

## Study arrival: retain the fixed fallback and move the control trial

The first modeled position **inside** the Study with the leaf fully open is [1780, 2625] mm. From there the existing fixed switch is 795 mm away in plan and the general-socket rocker is 783 mm away. Both straight hand paths cross the open leaf. The 600 mm comparison comes from the current room study; it is not an accessibility standard. Retain the simple fixed light as the fallback, but do not count the current hinge-side control as good first-arrival access.

The latch-side removable panel `GROUND/G-STUDY/room-kit/wall/north-door/5/1/0` starts at X2301.5. At the front of the same 18 mm shallow control trial, the 600 mm reach ends at X2100.1, over 200 mm short of the panel. Even its nearest edge is 728 mm away, and the closest centre for a 60 mm-wide comparison is 749 mm away. The latter clears the moving leaf by at least 85 mm. The adjacent east return is farther away, at least 923 mm.

**Prefer one short step within the arrival bay.** An unselected control centred at X2335 on the same panel, at Z1100, comes within 572 mm after a 180 mm step. The body envelope retains 25 mm against the unchanged chair; the straight forearm envelope retains 17 mm against the jamb. Adding the control leaves the native complete inside door operation unchanged, with lower bounds of 3.05 mm for the body and 2.02 mm for the forearm. No change to the desk, chair, door, frame, seals, wall or power routes follows.

**Adverse control:** move the same envelope to X2085. It appears reachable with the leaf fully open (592 mm), but sits in the rough opening without a backing panel and intersects the moving leaf at 10.4°. A fully open plan alone misses the collision.

This is a location comparison, not a portable-only or control-hardware selection. Attachment, real reach and accessibility, arrival from outside, and illumination in darkness remain unproved. The current room and circuits are unchanged.

**Reproduce.** Use the [occupied HAD door input](../had/studies/water-replan.json), [IAS full-leaf motion witness](studies/study-door-reveal.py), and [ordinary working lighting receipt](studies/working-study-lighting.results.json) from `5075938dabdf177621ab4e357ebb73b64231be4d`. Their Git blobs are respectively `089f0dac2f2e89272dc2ea85a10c2208f2fd797d`, `2c94d9611156fa0e548b384c8431c9620a426a07`, and `0b9433224ea3460369251b1430031da71e49f97d`. From repository root use Python 3 with `-B`. The comparison calls the existing door operation and distance primitives without writing either source or saved receipts.

```python
import json
import math
import runpy
from pathlib import Path

native = runpy.run_path('project/ias/studies/study-door-reveal.py', run_name='research_only')
g = native['operation'].__globals__
door = g['door']
lighting = json.loads(Path('project/ias/studies/working-study-lighting.results.json').read_bytes())['lighting']
assert lighting['caseDigest'] == '2d17d47aa283a295c34420b304b3a2f04815171a2db382121689fdb24030a85e'
room = lighting['commonRoom']
assert room['door']['rough'] == door['rough'] and room['door']['axis'] == door['hinge'][1]
furniture = {name: tuple(box) for name, box in room['occupied']}
scene = [(name, furniture.get(name, box)) for name, box in g['obstacles']]
g['nearby'] = [(name, furniture.get(name, box)) for name, box in g['nearby']]
jambs = [('jamb', g['bounds'](box)) for box in door['checkedFramePieces']]
p = tuple(door['bodyKnots'][-1][1:])
hx, hy = door['hinge']
length, thickness = door['leaf']
open_leaf = [('open leaf', (hx, hy - length, hx + thickness, hy))]
reach = lighting['circuit']['applianceLead']['operation']['reachLimitMm']

def clearance(a, b, obstacles, allowance):
    return min(g['arm_distance'](a, b, box) - allowance for _, box in obstacles)

def body_box(x):
    return (x - 30, y, x + 30, panel_face)

def motion(x=None):
    original = g['nearby']
    if x is not None:
        g['nearby'] = original + [('trial control', body_box(x))]
    try:
        return native['operation'](thickness / 2, door['handleAlong'], thickness / 2)
    finally:
        g['nearby'] = original

wall = next(w for w in room['walls'] if w['id'] == 'north-door')
panel_face = wall['fixedMm']
y = panel_face - 18
left, _, right, _ = next(w['box'] for w in wall['pieces']
                         if w['box'][0] > door['rough'][1] and w['box'][1] < 1100 < w['box'][3])
best = left + 30
reach_edge = p[0] + math.sqrt(reach**2 - (y - p[1])**2)
blade_edge = hx + math.hypot(length, thickness)
east_return = next(w for w in room['walls'] if w['id'] == 'door-east-return')
assert reach_edge < left and best + 30 <= right and left > blade_edge
print('zero-step:', reach_edge, math.dist(p, (left, y)), math.dist(p, (best, y)),
      east_return['fixedMm'] - 18 - p[0], left - blade_edge)

t = (2335, y)
assert body_box(t[0])[0] >= left and body_box(t[0])[2] <= right
q = tuple(a + (b - a) * 180 / math.dist(p, t) for a, b in zip(p, t))
arm_scene = list(furniture.items()) + jambs + open_leaf
walk = clearance(p, q, scene + jambs + open_leaf + [('trial control', body_box(t[0]))],
                 door['bodyRadius'])
arm = clearance(q, t, arm_scene, door['forearmRadius'])
assert math.dist(q, t) < reach and walk > 0 and arm > 0
base = motion()
assert motion(best) == base == motion(t[0])
print('local step:', math.dist(q, t), walk, arm,
      base['continuousBodyGapMm'], base['continuousArmGapMm'])

switch = tuple(lighting['corner']['switchCentreMm'][:2])
socket = (1144, lighting['construction']['localHomeRunComparison']['frontYMm'])
print('hinge-side controls:', [(math.dist(p, r), clearance(p, r, open_leaf, 0))
                              for r in (switch, socket)])
wrong_x = 2085
angle = math.radians(10.4)
dx, dy = wrong_x - hx, y + 9 - hy
u = dx * math.cos(angle) - dy * math.sin(angle)
v = -dx * math.sin(angle) - dy * math.cos(angle)
assert math.dist(p, (wrong_x, y)) < reach and body_box(wrong_x)[2] < left
assert 0 < u < length and -thickness < v < 0
print('adverse:', math.dist(p, (wrong_x, y)), u, v)
```
