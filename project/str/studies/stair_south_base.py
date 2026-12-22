"""Finite Study seat projection. Geometry only, all model coordinates in mm."""
import hashlib
import json
import runpy
import sys
from itertools import pairwise, product
from pathlib import Path

HERE = Path(__file__).resolve().parent
MAT = HERE.parents[1] / 'mat/studies'
FIELD = runpy.run_path(str(MAT / 'ground-field-assembly.py'))


def read(path):
    return json.loads(path.read_text())


def only(rows, key):
    row, = [r for r in rows if r['id'] == key]
    return row


def margins(box, support):
    x, y, u, v = box
    a, b, c, d = support
    assert x < u and y < v and a < c and b < d
    return [x-a, y-b, c-u, d-v]  # west, south, east, north


def shift(box, dx, dy):
    x, y, u, v = box
    return [x+dx, y+dy, u+dx, v+dy]


def intersection(p, q):
    x, y, u, v = p
    a, b, c, d = q
    return [max(x, a), max(y, b), min(u, c), min(v, d)]


def area(box):
    x, y, u, v = box
    return max(0, u-x)*max(0, v-y)


def outside_l(patch, arm, turn):
    common = intersection(arm, turn)
    assert area(common) > 0
    return (area(patch) - area(intersection(patch, arm)) - area(intersection(patch, turn))
            + area(intersection(patch, common)))


def setting(pad, core, flange, inset, error):
    x, y, u, v = pad
    patch = [x+inset, y+inset, u-inset, v-inset]
    assert inset >= 0 and error >= 0 and area(patch) > 0
    cases = [margins(shift(patch, dx, dy), core) for dx, dy in product((-error, error), repeat=2)]
    return dict(inset=inset, relativeError=error, patch=patch, area=area(patch),
                worst=list(map(min, zip(*cases))), flangeInPatch=margins(flange, patch))


def wall(model, mat, source, name, vertical=False):
    w = only(model['groundWalls'], name)
    row = only(mat['wallBaseRegister'], name)
    live = only(source['walls'], name)
    i = int(vertical)
    a, b = w['a'][i], w['b'][i]
    assert a < b and [a, b] == row['along']
    assert w['a'][1-i] == w['b'][1-i] == row['axis']
    assert w['holes'] == row['openIntervals'] == live['holes']
    assert (w['a'], w['b'], w['structuralCore']) == (live['a'], live['b'], live['core'])
    assert w['finishedFaces'] == row['finishedFaces']

    def box(faces):
        lo, hi = faces
        assert lo < hi and lo+hi == 2*row['axis']
        return [lo, a, hi, b] if vertical else [a, lo, b, hi]

    return dict(core=box(w['structuralCore']), base=box(row['proposedDpcFaces']),
                finished=box(w['finishedFaces']), holes=w['holes'])


def field_check(model, mat, base, axis):
    # Reuse MAT's actual cell decomposition, including all three proposed cores.
    walls = list(model['groundWalls'])
    index = {w['id']: w for w in walls}
    walls.extend(FIELD['rect_wall'](p['id'], p['core']) for p in mat['confirmedSourceProposedSupportCrossings'])
    topology = FIELD['BASE']['field_topology']
    _, earlier = topology({**model, 'groundWalls': walls})
    for row in mat['wallBaseRegister']:
        w = index[row['id']]
        walls.append({**w, 'id': 'DPC-width-'+w['id'], 'finishedFaces': row['proposedDpcFaces']})
    summary, mesh = topology({**model, 'groundWalls': walls})
    assert abs(summary['netField_m2'] - mat['mineralBaseWidthComparison']['fieldAfter215WidthAndThreeCores_m2']) < 1e-8

    def occupied(m):
        xs, ys, _ = m
        x, y, u, v = base
        xx = sorted({x, u, *(t for t in xs if x < t < u)})
        yy = sorted({y, v, *(t for t in ys if y < t < v)})
        return sum((b-a)*(d-c) for a, b in pairwise(xx) for c, d in pairwise(yy)
                   if FIELD['inside'](m, (a+b)/2, (c+d)/2))

    assert occupied(mesh) == 0 and occupied(earlier) > 0
    for y, sign in [(base[1], -1), (base[3], 1)]:
        assert FIELD['inside'](mesh, axis, y+sign) and not FIELD['inside'](mesh, axis, y-sign)
    return dict(earlierFieldInArmMm2=occupied(earlier), widenedFieldInArmMm2=occupied(mesh),
                widenedFieldM2=summary['netField_m2'])


def stack(floor, dpc, z):
    bottom, top = floor['innerDpc']
    assert z == dpc['fromZ'] == bottom == floor['z'][3]
    assert len(dpc['beds']) == len(dpc['courses']) == 2
    planes = [z]
    for bed, unit in zip(dpc['beds'], dpc['courses']):
        assert min(bed, unit) > 0
        planes.extend([planes[-1]+bed, planes[-1]+bed+unit])
    assert planes[-1] == top < floor['z'][0]
    return planes


def cut_gap(base, turn, separation):
    # Hypothetical transverse cut immediately beyond the east face of the return.
    assert base[0] < turn[2] < base[2] and base[1] < turn[1] < base[3] < turn[3]
    return dict(x=turn[2], signedSeparation=separation, width=base[3]-base[1],
                openArea=max(0, separation)*(base[3]-base[1]))


def compare(src):
    model = read(HERE.parents[1] / 'had/studies/water-replan.json')['model']
    mat = read(MAT / 'ground-field-assembly.results.json')
    pour = read(MAT / 'floor-pour-boundary.results.json')
    grid_bytes = (HERE / 'current-house-grid.json').read_bytes()
    assert hashlib.sha1(b'blob %d\0' % len(grid_bytes)+grid_bytes).hexdigest() == src['basis']['gridBlob']
    grid = json.loads(grid_bytes)
    beam, link = grid['girders']['study-north'], grid['crossBeams']['study-L-return']
    arm = wall(model, mat, src, 'study-cloak-north')
    turn = wall(model, mat, src, 'study-L-return', True)
    north = wall(model, mat, src, 'study-L-north')
    assert not arm['holes'] and not turn['holes']
    core, base = arm['core'], arm['base']
    j = link['a']
    assert beam['axis'] == 'x' and link['start'] == 'study-north' and link['z'] == beam['z']
    assert j == [beam['extent'][0], beam['datum']] == [core[0], (core[1]+core[3])/2]
    assert j == [(turn['core'][0]+turn['core'][2])/2, turn['core'][1]]
    assert link['b'][0] == j[0] and link['b'][1] >= turn['core'][3]
    assert turn['core'][3] == (north['core'][1]+north['core'][3])/2 and north['core'][2] == j[0]
    girder = [beam['extent'][0], j[1]-beam['width']/2, beam['extent'][1], j[1]+beam['width']/2]
    return_grid = [j[0]-link['width']/2, j[1], j[0]+link['width']/2, link['b'][1]]
    pad, contact, axis = (src['pad'][k] for k in ('rectXYXYMm', 'beamContactXYXYMm', 'reactionXYMm'))
    boxes = [contact, pad, core, base, girder]
    steps = [margins(a, b) for a, b in pairwise(boxes)]
    assert min(map(min, steps)) >= 0 and min(margins(turn['base'], return_grid)) >= 0
    assert min(margins(turn['core'], turn['base'])) >= 0
    assert axis == [(contact[0]+contact[2])/2, (contact[1]+contact[3])/2]

    door = only(model['protectedRoute']['doors'], 'STUDY')
    operation = model['studyDoorOperation']
    assert door['level'] == 'GROUND' and door['host'] == 'study-L-north'
    assert north['holes'] == [door['rough']] == [operation['rough']]
    pieces = operation['checkedFramePieces']
    assert [x for x, y, w, h in pieces] == [door['rough'][0], door['rough'][1]-door['frameEach']]
    assert all(w == door['frameEach'] and h == door['frameDepth'] and y+h/2 == door['axis']
               == (north['core'][1]+north['core'][3])/2 for x, y, w, h in pieces)
    gaps = [[pad[0]-x-w, y-pad[3]] for x, y, w, h in pieces]
    assert min(map(min, gaps)) > 0

    floor = mat['unchangedFloor']
    dpc = pour['airAndCapillaryRegister']['ordinaryDpcControl']
    assert floor == model['northNormalRoute']['floorJoin'] == pour['actualFloor']['stack']
    assert floor['z'][0] == src['levels']['groundMm']
    assert dpc['headerWidth'] == base[3]-base[1] == turn['base'][2]-turn['base'][0]
    planes = stack(floor, dpc, beam['z'][1])
    rc = read(HERE / 'joined-rc-reference.json')['upper']['section']
    assert rc['FFL'] == src['levels']['firstMm'] != src['steelFfl']
    assert outside_l(pad, core, turn['core']) == 0
    gap = cut_gap(base, turn['base'], 1)
    cut_x = gap['x']
    assert contact[0] < cut_x < axis[0] < contact[2]
    return dict(scope='Study south projection only, mm. No load, joint, resistance or adoption.',
                basis=src['basis'], axis=axis, pad=pad, flange=contact, arm=arm, turn=turn, north=north,
                door=door['rough'], framePiecesXYWH=pieces, frameGapsXY=gaps, J=j, girder=girder,
                returnGrid=return_grid, gridZ=beam['z'], contactPadCoreBaseGridWSEN=steps,
                corner={k: intersection(arm[k], turn[k]) for k in ('core', 'base')},
                trialCut={**gap, 'axisEast': axis[0]-cut_x, 'flangeAcross': [cut_x-contact[0], contact[2]-cut_x]},
                outsideCoreUnionMm2={name: outside_l(shift(pad, dx, dy), core, turn['core'])
                                    for name, dx, dy in [('west1', -1, 0), ('north1', 0, 1), ('south1', 0, -1)]},
                field=field_check(model, mat, base, axis[0]), floorZ=floor['z'], dpcZ=planes,
                topAllowance=floor['z'][0]-planes[-1], rcReference=rc,
                steel=dict(ffl=src['steelFfl'], top=src['steelTop'], soffit=src['steelTop']-src['depth'],
                           padDepth=None, bedBelowBeam=None),
                west1=margins(shift(pad, -1, 0), core), north1=margins(shift(pad, 0, 1), core),
                trials=[setting(pad, core, contact, i, e) for i, e in [(0, 1), (1, 1), (1, 2), (2, 2)]],
                belowPadLoadPathAccepted=False, adopted=False)


def drawing(r):
    """Each view uses equal scales on its two axes. Labels in model mm."""
    ink, teal, rust, light, grey = '#19364a', '#00695e', '#a1411d', '#d4eee8', '#e7edf2'
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1080">',
           '<title>Study stair south bearing · geometry only</title>',
           '<rect width="1500" height="1080" fill="white"/>',
           '<g font-family="DejaVu Sans,sans-serif" fill="#19364a">']

    def text(x, y, s, size=16, colour=ink):
        out.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{colour}">{s}</text>')

    def line(x, y, a, b, colour=ink, dash='none'):
        out.append(f'<path d="M{x:g} {y:g} L{a:g} {b:g}" stroke="{colour}" stroke-width="1.5" stroke-dasharray="{dash}"/>')

    def box(x, y, w, h, fill, stroke=ink):
        out.append(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{fill}" stroke="{stroke}"/>')

    text(36, 42, 'STR    /    Study stair     ·     South bearing to ground grid', 27)
    text(1040, 41, 'GEOMETRY ONLY    /    mm    /    UNADOPTED', 17, rust)
    line(36, 61, 1464, 61)
    text(36, 96, '01    Y–Z through A    /    X%g' % r['axis'][0], 20)
    text(36, 124, 'Paired-endplate steel case only', 16, rust)
    steel, rc = r['steel'], r['rcReference']
    arm, turn, j = r['arm'], r['turn'], r['J']
    y0 = r['axis'][1]
    z0, z1 = r['gridZ']
    core, base, grid = arm['core'], arm['base'], r['girder']
    k = .163
    z = lambda h: 807-h*k

    def band(p, lo, hi, fill):
        box(132+(p[1]-y0)*k, z(hi), (p[3]-p[1])*k, (hi-lo)*k, fill)

    band(grid, z0, z1, grey)
    band(base, z1, r['dpcZ'][-1], light)
    band(core, r['dpcZ'][-1], steel['soffit'], '#fff5ea')
    band(r['flange'], steel['soffit'], steel['top'], grey)
    line(132, z(steel['ffl']), 132, z(z0), teal, '6 5')
    for height, title in [(steel['ffl'], 'FFL'), (steel['top'], 'Edge top'), (steel['soffit'], 'Soffit'),
                          (0, 'Ground FFL'), (z1, 'Grid top'), (z0, 'Grid bottom')]:
        line(57, z(height), 204, z(height))
        text(211, z(height)+5, f'{title}   Z{height:g}')
    text(36, 343, 'A', 20, teal)
    line(58, 336, 132, 336, teal)
    text(175, 343, 'Y%g' % y0)
    text(175, 393, 'Projected core', 17, rust)
    text(175, 422, '%g wide' % (core[3]-core[1]))
    text(175, 461, 'Pad depth and bed')
    text(175, 484, 'remain unlocated.')
    text(175, 524, 'No continuous')
    text(175, 547, 'contact assumed.')
    text(36, 960, 'Separate RC datum    /    no steel seat inferred', 16, rust)
    text(36, 986, 'FFL %g   ·   slab %g – %g' % (rc['FFL'], rc['slab_soffit'], rc['slab_top']))
    line(438, 84, 438, 1000)
    text(465, 96, '02    Ground plan    /    north up', 20)
    text(1020, 96, 'Pad %g × %g    /    A (%g, %g)' % (r['pad'][2]-r['pad'][0], r['pad'][3]-r['pad'][1], *r['axis']), 17, teal)
    px = lambda u: 490+(u-1200)*.36
    py = lambda v: 148+(3550-v)*.36

    def plan(p, fill, stroke=ink):
        a, b, c, d = p
        box(px(a), py(d), px(c)-px(a), py(b)-py(d), fill, stroke)

    for q in [grid, r['returnGrid']]:
        plan(intersection(q, [1200, 2200, 3800, 3550]), grey, '#9eb3c2')
    for layer, colour in [('base', light), ('core', 'white')]:
        x, y, u, v = r['north'][layer]
        plan([1200, y, r['door'][0], v], colour)
        plan([r['door'][1], y, u, v], colour)
        plan(turn[layer], colour)
        plan(intersection(arm[layer], [1200, 2200, 3800, 3550]), colour)
    for a, b, w, h in r['framePiecesXYWH']:
        plan([a, b, a+w, b+h], rust)
    plan(r['pad'], '#ffdbbc', rust)
    plan(r['flange'], 'none', teal)
    line(px(r['axis'][0]), py(2860), px(r['axis'][0]), py(2480), teal, '5 4')
    text(px(1260), 176, 'Study frame   /   rough %g' % (r['door'][1]-r['door'][0]))
    dx, dy = map(min, zip(*r['frameGapsXY']))
    line(px(r['door'][1]), 324, px(j[0]), 324, rust)
    for u in [r['door'][1], j[0]]:
        line(px(u), 317, px(u), 331, rust)
    text(px(2280), 353, 'ΔX %g' % dx, 16, rust)
    text(526, 409, 'Frame to pad    /    ΔY %g' % dy, 17, rust)
    text(526, 447, 'J (%g, %g)' % tuple(j))
    line(700, 442, px(j[0]), py(j[1]))
    text(1213, 265, 'Grid return', 17)
    text(1213, 291, 'Core %g' % (core[3]-core[1]))
    text(1213, 317, 'Base %g' % (base[3]-base[1]), 17, teal)
    text(1213, 349, 'A   /   beam contact', 16, teal)
    text(1213, 405, 'Orange   /   pad', 16, rust)
    text(516, 568, 'Grid Y%g – %g    /    wall and girder continue east to X%g' % (grid[1], grid[3], grid[2]))
    line(466, 597, 1464, 597)
    text(466, 630, '03    Mineral base    /    Y–Z at A', 20)
    f, planes = r['floorZ'], r['dpcZ']
    yy = lambda v: 700+(v-y0)*.72
    zz = lambda h: 705-h*.72
    for i, (a, b) in enumerate(pairwise(f)):
        for l, h in [(y0-300, base[1]), (base[3], y0+300)]:
            box(yy(l), zz(a), yy(h)-yy(l), zz(b)-zz(a), [grey, '#f1e5d1', light, grey][i])
    for i, (a, b) in enumerate(pairwise(planes)):
        box(yy(base[1]), zz(b), yy(base[3])-yy(base[1]), zz(a)-zz(b), [ink, '#f5ccb2'][i % 2])
    box(yy(core[1]), 662, yy(core[3])-yy(core[1]), zz(planes[-1])-662, 'white')
    box(yy(grid[1]), zz(z1), (grid[3]-grid[1])*.72, zz(f[-1])-zz(z1), grey)
    text(478, 687, 'FFL %g' % f[0])
    text(807, 687, 'Z%g neck' % planes[-1])
    text(492, 745, 'Screed')
    text(492, 808, 'Cellular glass')
    text(648, 761, 'Mineral')
    text(648, 815, 'Mineral')
    text(795, 832, 'Z%g' % z1)
    text(506, 884, 'Common grid / slab zone    ·    grid continues')
    text(506, 910, 'No reinforcement or pour continuity inferred.')
    text(484, 1007, 'DPC Y%g – %g    /    beds shown dark' % (base[1], base[3]))
    text(980, 630, '04    J    /    base and core overlaps', 20)
    px = lambda u: 1115+(u-j[0])*.86
    py = lambda v: 870-(v-j[1])*.86
    crop = [j[0]-150, j[1]-125, j[0]+360, j[1]+240]
    for key, fill, colour in [('base', light, teal), ('core', '#fff5ea', rust)]:
        for w in [turn, arm]:
            plan(intersection(w[key], crop), 'none', colour)
        plan(r['corner'][key], fill, colour)
    cut = r['trialCut']
    line(px(cut['x']), py(base[1]), px(cut['x']), py(base[3]), rust, '5 4')
    text(1230, 697, 'Overlap sides', 17)
    text(1230, 724, 'Base %g' % (turn['base'][2]-j[0]), 16, teal)
    text(1230, 751, 'Core %g' % (turn['core'][2]-j[0]), 16, rust)
    text(1230, 837, 'Trial cut X%g' % cut['x'])
    text(1230, 862, 'A  +%g east' % cut['axisEast'], 15)
    text(1230, 897, '1 mm opening', 16, rust)
    text(1230, 922, '%g mm² strip' % cut['openArea'], 16, rust)
    text(980, 1007, 'Plan intersection supplies no unit bond or lap.')
    line(36, 1024, 1464, 1024)
    text(36, 1058, 'HOLD    /    Locate the pad and beds, corner units and moisture return, then detail the reinforced grid joint. No capacity or floor choice.', 18)
    return '\n'.join(out+['</g></svg>', ''])


if __name__ == '__main__':
    if not __debug__ or sys.argv[1:] not in (['--write'], ['--check']):
        raise ValueError('Use normal assertions with --write or --check')
    result = compare(json.load(sys.stdin))
    for ext, data in [('json', json.dumps(result, indent=2)+'\n'), ('svg', drawing(result))]:
        target = HERE / ('stair-south-base.'+ext)
        if sys.argv[1] == '--write':
            target.write_text(data)
        elif target.read_text() != data:
            raise ValueError('Stale '+target.name)
    print(result['field'], result['steel'])
