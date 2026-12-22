"""Finite RC200 corridor and a separate short court collector. All lengths in mm."""
import hashlib
import json
import math
import subprocess
import sys
from itertools import pairwise

from terminal_options import HAD, HERE, grade, only, overlap, read, shift


def clip(poly, axis, bound, sign):
    result = []
    for p, q in zip(poly, poly[1:]+poly[:1]):
        a, b = (p[axis]-bound)*sign, (q[axis]-bound)*sign
        if a >= 0:
            result.append(p)
        if (a >= 0) != (b >= 0):
            result.append([u+(v-u)*a/(a-b) for u, v in zip(p, q)])
    return result


def area(poly):
    return abs(sum(x*v-y*u for (x, y), (u, v) in zip(poly, poly[1:]+poly[:1])))/2


def sweep(poly, rectangles):
    # Intersect the finite band with every open x slab between rectangle events.
    # Merge the active Y intervals first so overlapping source cells cannot buy area.
    events = sorted({x for r in rectangles for x in r[::2]} | {p[0] for p in poly})
    out = []
    for x, u in pairwise(events):
        part = clip(clip(poly, 0, x, 1), 0, u, -1)
        if area(part) < 1e-6:
            continue
        spans = []
        for y, v in sorted((y, v) for a, y, b, v in rectangles if a <= x and u <= b):
            if spans and y <= spans[-1][1]:
                spans[-1][1] = max(v, spans[-1][1])
            else:
                spans.append([y, v])
        hit = sum(area(clip(clip(part, 1, y, 1), 1, v, -1)) for y, v in spans)
        out.append(dict(x=[x, u], area=area(part), uncovered=round(area(part)-hit, 6)))
    return out


def ring(arch, interval):
    # Segmental extrados between the radial spring cuts.
    half = arch['width']/2
    rise = arch['head']-arch['spring']
    radius = (half**2+rise**2)/(2*rise)
    outer = radius+arch['radialRingTrial']
    distance = max(0, interval[0]-arch['centre'], arch['centre']-interval[1])
    edge = half*outer/radius
    z = None if distance > edge else arch['head']-radius+math.sqrt(outer**2-distance**2)
    return dict(radialGap=distance-edge, boxGap=distance-half-arch['radialRingTrial'], peak=z)


def split(a, p, b):
    assert a <= p <= b and b > a
    return [(b-p)/(b-a), (p-a)/(b-a)]


def redirect(frame, slab, fractions):
    # Remove exactly one incidence at C. All other source entries stay immutable.
    cw = only(frame['corner_collectors'], 'CW')
    old = frame['west_return']
    ref = slab['southwest_collector']
    v = cw['action']['V']
    assert math.isclose(old['point_from_CW'], v) and v > 0
    assert all(math.isclose(ref[k], v) for k in ('CW_west_end_to_return_y3917p5_kN', 'CW_east_end_to_courtW_kN'))
    assert min(fractions) >= 0 and math.isclose(sum(fractions), 1)
    # Old return's north component already enters the header. Never add it again.
    old_parts = split(old['y_supports'][0], cw['axis_y'], old['y_supports'][1])
    point = frame['stair_header']['points'][0][0]
    assert math.isclose(point, frame['long_trimmer']['reaction_envelope'][0]+old['north_reaction'])
    residual = slab['cells']
    modes = [p for p in residual if p['mode'] == 'SW-return-plate-and-collector']
    assert math.isclose(sum(p['maximum_assumed_ULS_kN'] for p in modes),
                        ref['residual_patch_maximum_ULS_challenge_kN'])
    assert math.isclose(sum(p['area_m2'] for p in residual), slab['residual_m2'])
    # Transport the tagged unit through both former simple spans for removal.
    # The residual SW increment has its own unaltered ledger entry.
    header = frame['stair_header']
    old_header = split(header['x_supports'][0],old['axis_x'],header['x_supports'][1])
    delta = [fractions[i]-old_parts[1]*old_header[i] for i in (0,1)]
    assert math.isclose(sum(delta),old_parts[0])
    assert math.isclose(sum(x*d for x,d in zip(header['x_supports'],delta)),old['axis_x']*old_parts[0])
    return dict(unitDeltaSouth_OldW_NewW_E=[-old_parts[0],-old_parts[1]*old_header[0],fractions[0],delta[1]], removed=['CW-west to return'], retained=['CW-east to court-W', 'return self weight',
                'long trimmer', 'all slab cells and field reactions'], oldPointOnlyViaReturn=old_parts,
                newPointOnlyWE=fractions, cwEndReferenceKN=v, archivedHeaderKN=frame['stair_header']['reactions'],
                residualCount=len(residual), residualArea=slab['residual_m2'], swCount=len(modes),
                unchangedLedgerSHA256=hashlib.sha256(json.dumps([residual, frame['floor_reaction_inventory'],
                    ref], sort_keys=True).encode()).hexdigest(), revisedReactions=None)


def diagonal(frame, slab, fields, had, grid):
    header = frame['stair_header']
    cw = only(frame['corner_collectors'], 'CW')
    x, u = header['x_supports']
    v = header['axis_y']
    a, b = cw['x_supports'][0], cw['axis_y']
    assert cw['x_supports'][1] == u and frame['west_return']['axis_x'] == a
    assert only(frame['actual_ground_receivers'], 'header-E')['xy'] == [u,v]
    slope = (v-b)/(u-a)
    y = b-slope*(a-x)
    length = math.hypot(u-x, v-y)
    cos, sin = (u-x)/length, (v-y)/length
    slab_z = had['sections']['firstFloorRC']
    assert header['top'] == slab_z['top'] and header['top']-header['bottom'] == header['section']['h']
    hx, hy, width, depth = header['footprint']
    assert depth == header['section']['b'] == slab_z['top']-slab_z['bottom'] == 200
    assert hy+depth/2 == v and hx < x < u < hx+width
    half, err = depth/2, 2
    stations = [[x,y], [a,b], [u,v]]
    walls = had['archOpeningRegister']['GROUND']
    west, following = sorted([p for p in walls if p['wall']=='outer-west'], key=lambda p:p['centre'])[:2]
    court = min((p for p in walls if p['wall']=='court-west'), key=lambda p:p['centre'])
    core = dict(had['weather']['layersRoomToWeather'])['structuralMasonry']
    assert math.isclose(x, had['envelope']-dict(had['weather']['layersRoomToWeather'])['mineralFinish']-core/2)
    assert math.isclose(u, had['court'][0]-x)

    def corners(p, lo, hi):
        return [[p[0]+t*cos-n*sin, p[1]+t*sin+n*cos] for t,n in
                [(lo,-half), (hi,-half), (hi,half), (lo,half)]]

    def trial(l):
        patch = corners([u,v], -l, l)
        reach = max(p[1] for p in patch)-v+err
        sideways = max(p[0] for p in patch)-u+err
        return dict(L=l, vertices=patch, adverseNorth=v+reach, ySpare=depth/2-reach,
                    xSpare=min(u-hx,hx+width-u)-sideways, coreSpare=core/2-sideways,
                    requiredDepth=2*reach, ring=ring(court,[v-reach,v+reach]))

    patches = [trial(l) for l in (14,15,32)]
    # Independent ±2 translation in Y. Clip to the slab's structural-axis domain.
    raw = corners([x,y], -14, length+14)
    band = [raw[0], raw[1], raw[1], raw[2], raw[3], raw[3]]
    band = [[p[0],p[1]+dy] for p,dy in zip(band, [-err,-err,err,err,err,-err])]
    poly = clip(clip(band, 0, x, 1), 0, u, -1)
    rects = [r['rectangle'] for r in fields]+[r['rect'] for r in slab['cells']]
    runs = sweep(poly,rects)
    assert runs and all(abs(r['uncovered']) < 1e-5 for r in runs)
    assert math.isclose(sum(r['area'] for r in runs), area(poly))
    stair = had['stair']
    fixed = half/cos
    edge = stair[0]+stair[2]
    west_patch = corners([x,y], -14,14)
    overlap_w = area(clip(west_patch,0,x,1))
    # Half the W patch projects outside the counted slab. No exterior mass credit.
    assert math.isclose(area(west_patch), 2*overlap_w)
    lower = grid['girders']
    W, E = lower['outer-W'], lower['stair-header']
    assert W['datum']==x and E['datum']==v and lower['court-W']['datum']==E['extent'][1]
    p3,p13,p45,p32 = [only(grid['heads'], k)['xy'] for k in ('P03','P13','P45','P32')]
    assert p3[0]==p13[0]==x and p45[1]==p32[1]==v and p32[0]==E['extent'][1]
    assert all(any(h['id']==k and h['offset']==0 for h in r['heads'])
               for r,k in [(W,'P03'),(W,'P13'),(E,'P45'),(E,'P32')])
    unit = split(x,a,u)
    assert math.isclose(y*unit[0]+v*unit[1],b)
    assert math.isclose(x*unit[0]+u*unit[1],a)
    crown = court['head']+court['radialRingTrial']
    return dict(stations=stations, length=length, slope=slope, slab=slab_z, header=header['footprint'],
                headerZ=[header['finished_soffit'],header['bottom'],header['top']], band=poly, sweep=runs,
                stair=stair, aperture=stair[1]-y-(edge-x)*slope-fixed,
                apertureWorst=stair[1]-y-(edge-x)*slope-fixed-err,
                westJamb=y-fixed-west['centre']-west['width']/2, entry=2*(fixed+err),
                westJambWorst=y-fixed-west['centre']-west['width']/2-err,
                Lbox=(court['centre']-court['width']/2-court['radialRingTrial']-v-err-half*cos)/sin,
                Lmax=(depth/2-err-half*cos)/sin, patches=patches, westPatch=west_patch,
                westInnerArea=overlap_w, westRings=[ring(q,[y-fixed-err,y+fixed+err]) for q in (west,following)],
                oldWestHeaderRing=ring(following,[hy,hy+depth]), courtBoxStart=court['centre']-court['width']/2-court['radialRingTrial'],
                crown=crown, globalGaps=[z-crown for z in (slab_z['bottom'], header['bottom'],header['finished_soffit'])],
                gridHeads=[p3,p13,p45,p32], lowerWest=split(p3[1],y,p13[1]), lowerEast=split(p45[0],u,p32[0]),
                localMyPerDownKN=(u-p32[0])/1000, rejectedEndArm=4053-p32[1],
                ledger=redirect(frame,slab,unit), jointProved=False)


def outlet_check(site, shared, visible, open_count, limit):
    if shared or not open_count or not visible or site is None:
        return False
    return math.isfinite(site) and site <= limit


def wet(c, prior, second=5950, end=5973):
    # The tray still serves the entire original Y interval. Only the exterior
    # receiver and loose panel end early. X and the independent threshold stay fixed.
    y0, y1 = c['source']['clearY']
    first = c['station']
    g = c['gauge']
    clear, height = c['clear']
    body = clear+2*g
    slot = c['slots'][0][1]-c['slots'][0][0]
    assert body == c['outsideWidth'] and 0 < clear < body < slot
    assert y0 < first < second < end < y1
    slots = [[p-slot/2,p+slot/2] for p in (first,second)]
    south = first-clear/2-y0-g
    saddle = (second-first-clear)/2
    north = y1-g-second-clear/2
    steep = y1-g-c['outletY'][1]
    assert min(south, saddle, north-steep, steep)>0
    rises = [south/c['endRatio'], saddle/15, steep/c['endRatio']+(north-steep)/c['centralRatio']]
    trough = c['invert'][2]
    rear = c['invert'][3]
    profile = [[y0+g,rises[0]], [first-clear/2,0], [first+clear/2,0],
               [(first+second)/2,rises[1]], [second-clear/2,0], [second+clear/2,0],
               [y1-g-steep,(north-steep)/c['centralRatio']], [y1-g,rises[2]]]
    # Preserve constant crossfall by applying the same longitudinal offset at both edges.
    strip = [*prior['strip'][:3], end]
    panel = [*c['panel'][:3], end-(c['panel'][1]-y0)]
    pull = shift(panel,-c['pull'],0)
    land = c['underPanelClearY'][0]-panel[1]
    under = [panel[1]+land,panel[3]-land]
    assert pull[2] < strip[2] and pull[0] > prior['ramp'][2]
    assert c['lift'] > c['receiver']['drop'] and c['liftGap'] > 0
    feet = []
    for foot in prior['feet']:
        box = foot['box']
        assert min(box[2],strip[2])>max(box[0],strip[0])
        assert min(box[2],panel[2])>max(box[0],panel[0])
        feet.append(dict(state=foot['state'], box=box, strip=box[1]-end,
                         stripWorst=box[1]-end-2, panelSweep=box[1]-panel[3],
                         sweepWorst=box[1]-panel[3]-2))

    def gaps(edges):
        return [min(first-edges[0],edges[1]-second)-size/2 for size in (clear,body,slot)]

    installed, removed = gaps(under), gaps([y0,end])
    # A blockage creates a low pocket. The saddle is a static spill level only.
    block = [dict(blocked=[p], alternate=q, spillZ=trough+rises[1], dryPathProved=False)
             for p,q in [(first,second),(second,first)]]
    block.append(dict(blocked=[first,second],alternate=None,spillZ=None,dryPathProved=False))
    line = grade(prior['limit'],end-strip[1])
    # Single north grade removes the intermediate setting point. Preserve the
    # same lip and X geometry. Test independent ±1 at both ends of each run.
    alternative = [south/14, saddle/10, north/42]
    assert prior['independentReceiver'] is None and prior['visibleOverflow'] is None
    assert prior['strip'][2] == c['source']['beamX'][0] and panel[0] >= c['source']['beamX'][0]
    assert panel[2] < c['x'][1]
    return dict(x=c['x'], y=[y0,y1], slots=slots, solid=second-first-slot, solidWorst=second-first-slot-2,
                slotZ=c['requiredSlotZ'], tipGap=c['tipAboveBand'], faceGap=c['faceAboveBand'],
                stopY=c['stopY'], stopRearTop=[rear+r+c['stopRise'] for r in (rises[0], rises[2])],
                runs=[south,saddle,north], steepTail=steep, rises=rises, differential1=[r-1 for r in rises],
                saddle20=saddle/20-1, saddle15Independent1=saddle/15-2,
                trayYZ=[[p,trough+z,rear+z] for p,z in profile], backSpare=c['backTop']-rear-max(rises),
                strip=strip, panel=panel, pulled=pull, lift=c['lift'], liftGap=c['liftGap'],
                feet=feet, lands=[[panel[1],under[0]],[under[1],panel[3]]], under=under,
                openDepth=c['openDepth'], installed=installed, removed=removed,
                installedWorst=[v-2 for v in installed], removedWorst=[v-2 for v in removed],
                rampGap=strip[0]-prior['ramp'][2], thresholdGap=prior['thresholdGap'],
                blocks=block, grade=line, Wmax=prior['wRange'][1], endBelowW=prior['wRange'][1]-line['endMax'],
                alternativeRatios=[14,10,42], alternativeRises=alternative,
                alternativeWorst=[r-2 for r in alternative], alternativeBack=c['backTop']-rear-max(alternative),
                panelOnBeamMargins=[panel[0]-c['source']['beamX'][0], c['x'][1]-panel[2]],
                stripBeamOverlap=max(0, strip[2]-c['source']['beamX'][0]),
                siteInvert=prior['independentReceiver'], sharedReceiver=False,
                dischargeProved=outlet_check(prior['independentReceiver'],False,prior['visibleOverflow'],2,line['endMax']))


def compare():
    s = read(HERE/'open-loggia-support.json')
    rc = diagonal(s['finite_floor_frame'], read(HERE/'physical-slab-join.json'), s['floor_fields'],
                  read(HAD/'open-north-loggia.json'),read(HERE/'current-house-grid.json'))
    tray = wet(read(HERE/'finite-junctions.json')['court'],read(HERE/'terminal-options.json')['court'])
    return dict(scope='Unadopted historical RC200 and short court receiver. mm. No capacity or site acceptance.',
                rc=rc, tray=tray, adopted=False)


if __name__ == '__main__':
    if not __debug__ or sys.argv[1:] not in (['--write'], ['--check']):
        raise ValueError('Use assertions and --write or --check')
    for script in ['physical-slab-join.py','current-house-grid.py','terminal_options.py']:
        subprocess.run([sys.executable,'-B',str(HERE/script),'--check'],cwd=HERE.parents[2],check=True)
    from diagonal_and_tray_plate import drawing
    r = compare()
    for ext, data in [('json', json.dumps(r, indent=2)+'\n'), ('svg', drawing(r))]:
        target = HERE/('diagonal-and-tray.'+ext)
        if sys.argv[1] == '--write':
            target.write_text(data)
        elif target.read_text() != data:
            raise ValueError('Stale '+target.name)
