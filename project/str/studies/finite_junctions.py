"""Study head and court outlet. Millimetres, signed geometry only."""
import json
import math
import subprocess
import sys
from itertools import pairwise
from stair_south_base import HERE, MAT, margins, only, read, shift

HAD = HERE.parents[1] / 'had/studies'


def relative(child, parent, error):
    assert math.isfinite(error) and error >= 0
    return [v - 2*error for v in margins(child, parent)]


def package_margin(soffit, ceiling, reserve, package):
    assert all(math.isfinite(v) and v >= 0 for v in (soffit, ceiling, reserve, package))
    return round(soffit - ceiling - reserve - package, 9)


def service_screen(trunk, rect, ceiling):
    # Sweep the full band as a box along every segment, including local drops.
    half, height = [v/2 for v in trunk['ordinaryBand']]
    spans = []
    for a, b in pairwise(trunk['selected3DProfile']):
        x, y, u, v = rect
        dx = max(x-max(a[0], b[0])-half, min(a[0], b[0])-half-u, 0)
        dy = max(y-max(a[1], b[1])-half, min(a[1], b[1])-half-v, 0)
        spans.append((math.hypot(dx, dy), ceiling-max(a[2], b[2])-height))
    return dict(id=trunk['id'], minPlanGap=min(q[0] for q in spans), minBelowCeiling=min(q[1] for q in spans))


def study(prior, model):
    base = read(HERE / 'stair-south-base.json')
    steel = read(HERE / 'steel-precast-rear-endplate.json')
    for key in ('caseDigest', 'bindingDigest'):
        assert steel['source'][key] == base['basis'][key]
    settings = steel['settings']
    beam = only(steel['beams'], 'stair-east-south')
    soffit = steel['section']['topBearingSteelTopMm'] - beam['section']['depthMm']
    assert base['steel']['soffit'] == soffit and settings['firstFflMm'] == base['steel']['ffl']
    assert base['steel']['padDepth'] is None and base['steel']['bedBelowBeam'] is None
    ceiling, reserve = settings['groundCeilingMm'], settings['soffitReserveMm']
    interior = read(MAT / 'interiors-whole-house-assembly.json')
    profiles = interior['ceilingProfiles']
    assert profiles['ordinaryGroundField'] == ceiling
    cg = only(interior['systems'], 'C-G')
    dry = sum(t for _, t in only(interior['systems'], 'W-D')['layers'])
    arm = base['arm']
    assert not arm['holes'] and [dry, dry] == margins(arm['core'], arm['finished'])[1::2]
    trial = prior['study']['trial']
    error = trial['error']
    # Resolve three separate interfaces, keeping the original west end of the starter.
    head, pad = [[trial['x'][k][0], trial['y'][k][0], trial['x'][k][1], trial['y'][k][1]]
                 for k in ('host', 'pad')]
    head = shift(head, 2*error, 0)
    pad = shift(pad, 2*error, 0)
    flange, axis = base['flange'], base['axis']
    assert axis == prior['study']['axis']
    chain = [flange, pad, head, arm['base']]
    worst = [relative(a, b, error) for a, b in pairwise(chain)]
    assert min(map(min, worst)) >= 0
    neck = [head[0], arm['core'][1], head[2], arm['core'][3]]
    assert min(margins(neck, arm['core'])) == 0  # same continuous wall, no new butt joint
    offsets = margins(neck, head)[1::2]
    assert min(offsets) > 0
    # 1:1 is a trial geometric slope only. Independent neck/head settings.
    rise = max(offsets) + 2*error
    gross = package_margin(soffit, ceiling, 0, 0)
    net = package_margin(soffit, ceiling, reserve, 0)
    assert net > rise
    fields = read(MAT / 'whole-house-service-baseline.json')
    bands = [service_screen(t, head, ceiling) for t in fields['trunks'] if t['level'] == 0]
    assert min(t['minBelowCeiling'] for t in bands) > 0
    assert only(bands, 'ground-study')['minPlanGap'] > 0
    cross = only(profiles['otherPipeCrossovers'], 'STUDY')
    assert cross['rough'] == base['door'] and cross['bandZ'][1] < ceiling
    frame_clear = [min(head[0]-a-w for a, b, w, h in base['framePiecesXYWH']),
                   min(b-head[3] for a, b, w, h in base['framePiecesXYWH'])]
    cloak_clear = only(model['groundWalls'], 'cloak-west')['finishedFaces'][0] - head[2]
    assert min(*frame_clear, cloak_clear) > 0
    side = settings['fireSideMm']
    fire_x = [flange[0]-side, flange[2]+side]
    assert fire_x[0] > head[0] and fire_x[1] < head[2]
    return dict(axis=axis, flange=flange, pad=pad, head=head, neck=neck, faces=arm['finished'][1::2],
                padEast=pad[0]-base['pad'][0], eccentricity=axis[0]-(pad[0]+pad[2])/2,
                worstWSEN=worst, minusOneWest=relative(shift(pad, -1, 0), head, error)[0],
                frameClear=frame_clear, cloakClear=cloak_clear, dry=dry,
                exposedSpare=[v-dry for v in margins(head, arm['finished'])[1::2]],
                ffl=settings['firstFflMm'], soffit=soffit, ceiling=ceiling, reserve=reserve,
                gross=gross, net=net, offsets=offsets, trialRise=rise, transitionZ=[ceiling+reserve, ceiling+reserve+rise],
                separateNeckWorst=relative(neck, arm['core'], error), remainingForPadBedsAndHead=package_margin(soffit, ceiling, reserve, rise),
                sourceDepths={'pad': None, 'bedding': None, 'head': None},
                serviceBands=bands, crossoverZ=cross['bandZ'], rcOnlyLayers=cg['layers'],
                fireSideX=fire_x, fireSideOverReturn=base['turn']['finished'][2]-fire_x[0],
                steelLocalFireAirClosure=None)


def limit(gap, adverse):
    assert math.isfinite(adverse) and adverse >= 0
    return round(gap-adverse, 8)


def fall(run, ratio, adverse=0):
    assert run > 0 and ratio > 0 and math.isfinite(run+ratio)
    return limit(run/ratio, adverse)


def receiver(top, run, slope, thickness, gauge, floor, damp_base, downstream):
    # Trial clearance to the bottom of the independent outer band. No site level supplied.
    drop = fall(run, slope)
    sheet = gauge*math.hypot(1, 1/slope)
    assert min(gauge, thickness) > 0
    low = floor + thickness + drop + sheet
    high = damp_base - 150
    assert high > low
    def check(w):
        out = w - thickness - drop
        return dict(top=w, beamGap=w-low, dampSpare=high-w, bareInvert=out,
                    maxDownstream=out-10, downstreamSpare=None if downstream is None else out-10-downstream)
    return dict(top=top, run=run, ratio=slope, thickness=thickness, drop=drop,
                fixedSkinVertical=sheet, minTop=low, maxTop=high, lowerLimit=check(low),
                upperLimit=check(high), actual=None if top is None else check(top))


def court(prior, model):
    c = prior['court']
    station = c['station']
    face, inner = c['weather']
    rear = c['drain'][1]
    assert inner == c['drain'][0] and rear == c['glass'][0] and c['glass'][1] == c['core'][0]
    assert c['z'][0] == c['beamZ'][1] and c['drop'] == 0
    assert c['cases'][0]['aboutHead'][4] == c['eccentricity']/1000
    cover = model['courtEastWindow6850']['cleaning']['closedCoverPlan']
    mouth = model['southCourtThresholdReference']['secondaryTray']['intakeJoin']
    cover_gaps = [face-cover[0]-cover[2], cover[1]-station]
    mouth_gaps = [face-mouth['x'][1], mouth['openEndPlaneY']-station]
    assert min(*cover_gaps, *mouth_gaps) > 0
    # Adapt the south trial's section, never its landing, wing position or outfall.
    t = read(MAT / 'floor-pour-boundary.results.json')['courtWallTray']['trial']
    damp = read(MAT / 'court-wall-damp-break.results.json')
    outer = damp['cases']['candidate']
    gauge = t['gauge_mm']
    clear, height = t['spoutClearWidthHeight_mm']
    slot = damp['perpendComparison']['formedWidth_mm']
    assert outer['gauge_mm'] == gauge and outer['bandZ_mm'][1] == outer['layers'][-1]['z_mm'][1]
    assert inner-face == abs(damp['outerLeafY_mm'][1]-damp['outerLeafY_mm'][0])
    # Keep the rear upstand in the outermost glass, outside the 50 clear drain.
    # Front of the vertical sheet is the wet rear edge. No continuity behind it assumed.
    face_z = t['outletInvertAtFace_mm']
    spout = t['spoutRunPerRise']
    cross = t['trayCrossfallRunPerRise']
    trough_z = face_z + fall(inner-face, spout)
    rear_z = trough_z + fall(rear-inner, cross)
    tip = 15  # trial extension after checking the original 5 projection
    tip_z = face_z - fall(tip, spout)
    edge_z = t['backTurnTopZ_mm']
    outside = clear + 2*gauge
    side_gap = (slot-outside)/2
    leaf_skin = gauge*math.hypot(1, 1/spout)
    tray_skin = gauge*math.hypot(1, 1/cross)
    # Two outlets, inward faces of finite stop sheets, and a central saddle.
    y0, y1 = c['clearY']
    outlets = [station, y1-(station-y0)]
    slots = [[y-slot/2, y+slot/2] for y in outlets]
    assert y0+gauge < slots[0][0] < slots[0][1] < slots[1][0] < slots[1][1] < y1-gauge
    end_run = station-clear/2-y0-gauge
    half_run = (outlets[1]-outlets[0]-clear)/2
    end_ratio = t['jambTongue']['receivingEndRunPerRise']
    end_rise = fall(end_run, end_ratio)
    saddle = fall(half_run, t['troughRunPerRise'])
    max_rise = max(end_rise, saddle)
    dam = t['endDamHeight_mm']
    assert edge_z > rear_z+end_rise+dam
    # Control finite obstructions at the most adverse (low) edge of each section.
    min_face = face_z-leaf_skin-outer['bandZ_mm'][1]
    min_tip = tip_z-leaf_skin-outer['bandZ_mm'][1]
    falls = dict(acrossGap=rear_z-trough_z, throughLeaf=trough_z-face_z,
                 shortTip=fall(t['outwardProjection_mm'], spout), extendedTip=face_z-tip_z,
                 originalEnd=fall(end_run, t['troughRunPerRise']), shortEnd=end_rise, saddle=saddle)
    assert all(v > 1 for k, v in falls.items() if k not in ('shortTip', 'originalEnd'))
    # Straight brush envelope through the clear spout, parallel to its invert.
    probe = [5, 10]
    ramp = read(HAD / 'court-intake-selection.json')['frame']['ramp']['layout']
    assert ramp[1] <= y0 and y1 <= ramp[1]+ramp[3]
    ramp_edge = ramp[0]+ramp[2]
    run = face-c['beamX'][0]
    receive = receiver(None, run, 30, 20, gauge, c['beamZ'][1], outer['bandZ_mm'][0], None)
    # Lift the inset loose mineral panel, then move west clear of the fixed plane.
    lift, pull, inset = 30, run, 5
    panel = [face-run+inset, y0+inset, face-inset, y1-inset]
    # Two 10-wide integral edge lands leave an open undercroft, including both drip axes.
    clear_y = [panel[1]+10, panel[3]-10]
    assert clear_y[0] < outlets[0] < outlets[1] < clear_y[1]
    moved = shift(panel, -pull, 0)
    assert lift > receive['drop'] and moved[2] < face-run and moved[0] > ramp_edge
    assert min_tip > 0 and rear+gauge < c['core'][0]
    return dict(station=station, source=c, coverGaps=cover_gaps, mouthGaps=mouth_gaps,
                mouthDistance=math.hypot(*mouth_gaps), mouthFloor=mouth['outletFloorZ'],
                outerLayers=outer['layers'], outerBand=outer['bandZ_mm'], gauge=gauge,
                x=[face-tip, face, inner, rear], invert=[tip_z, face_z, trough_z, rear_z],
                rearSheet=[rear, rear+gauge], backTop=edge_z, backAbovePeak=edge_z-rear_z-max_rise,
                leafSkinVertical=leaf_skin, traySkinVertical=tray_skin,
                outletY=outlets, slots=slots, clear=[clear, height], outsideWidth=outside,
                requiredSlotZ=[face_z-leaf_skin, trough_z+height+leaf_skin],
                sideGap=side_gap, eccentricLimit=side_gap, nominalPerpendGap=(damp['perpendComparison']['ordinaryWidth_mm']-outside)/2,
                stopY=[[y0, y0+gauge], [y1-gauge, y1]], stopRise=dam,
                stopTopZ=[trough_z+end_rise+dam, rear_z+end_rise+dam],
                endRatio=end_ratio, centralRatio=t['troughRunPerRise'], falls=falls,
                afterOne={k: limit(v, 1) for k, v in falls.items()},
                faceAboveBand=min_face, tipAboveBand=min_tip, probe=probe,
                brushHalfGaps=[(clear-probe[0])/2, (height-probe[1])/2],
                receiver=receive, panel=panel, underPanelClearY=clear_y, openDepth=5, lift=lift, pull=pull, moved=moved,
                rampGap=moved[0]-ramp_edge, liftGap=tip_z-leaf_skin-receive['maxTop']-lift,
                rampToTip=face-tip-ramp_edge, localWetLevel=None, downstream=None, dischargeProved=False)


def compare():
    model = read(HAD / 'water-replan.json')['model']
    prior = read(HERE / 'bearing-interfaces.json')
    return dict(scope='Finite geometric trials, mm. No adoption, load, fire or water performance.',
                study=study(prior, model), court=court(prior, model), accepted=False)


if __name__ == '__main__':
    if not __debug__ or sys.argv[1:] not in (['--write'], ['--check']):
        raise ValueError('Run with assertions and --write or --check')
    subprocess.run(['node', '--import', 'tsx', 'project/str/studies/bearing-interfaces-proof.ts', '--check'],
                   cwd=HERE.parents[2], check=True)
    from finite_junctions_plate import drawing
    result = compare()
    for ext, data in [('json', json.dumps(result, indent=2)+'\n'), ('svg', drawing(result))]:
        target = HERE / ('finite-junctions.'+ext)
        if sys.argv[1] == '--write':
            target.write_text(data)
        elif target.read_text() != data:
            raise ValueError('Stale '+target.name)
