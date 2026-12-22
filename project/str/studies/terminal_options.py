"""Local changes to the finite junctions. Signed mm, historical steel only."""
import json
import math
import subprocess
import sys
from itertools import pairwise

from finite_junctions import HAD, HERE, MAT, only, read, relative, shift

RWT = HERE.parents[1] / 'rwt/studies'


def overlap(a, b):
    return [max(0, min(a[i+2], b[i+2])-max(a[i], b[i])) for i in (0, 1)]


def study(t, model):
    s = read(HERE/'steel-precast-rear-endplate.json')
    base = read(HERE/'stair-south-base.json')
    arm, turn = base['arm'], base['turn']
    x, y = t['axis']
    stair, beams = s['stair'], s['beams']
    edge, cap, rear = [only(beams, k) for k in ('stair-east-south', 'study-north-cap', 'rear-wet')]
    post = stair['post']['fireEnvelopeXYWHMm']
    fx, _, fw, _ = stair['footprintXYWHMm']
    assert x == fx+fw+s['settings']['stairBeamOffsetFromVoidMm'] == stair['post']['axisXYMm'][0]
    assert all(only(beams, k)['b'][0] == x for k in ('stair-upper-header', 'study-north-cap', 'stair-midlanding'))
    assert edge['a'] == [x, arm['core'][1]] and edge['b'] == only(beams, 'stair-east-north')['a'] == stair['post']['axisXYMm']
    assert not turn['holes'] and turn['finished'][3] == cap['b'][1]
    error = read(HERE/'bearing-interfaces.json')['study']['trial']['error']
    loss = 2*error
    west = t['fireSideX'][0]
    hard, full = [turn[k][2]-west+loss for k in ('core', 'finished')]
    assert math.isclose(full-hard, t['dry'])
    joint = s['rearEndPlate']
    section = rear['section']
    wet = rear['a'][0]
    east = joint['plates'][0]['xyzxyzMm'][3]
    door = s['geometry']['rearReceivingWall']['openingsXMm'][0][0]
    tool = max(joint['settings']['requiredToolRadiusMm'], joint['settings']['holeDiameterMm']/2)
    bolt = min(q['xMm'] for q in joint['holes'])
    post_limit = stair['sourcePostXYWHMm'][0]+stair['sourcePostXYWHMm'][2]-post[0]-post[2]-loss
    # East translation of BOTH plates consumes the WEST coverage of the fixed UC.
    plate_limit = wet-section['widthMm']/2-joint['plates'][1]['xyzxyzMm'][0]-loss

    def whole(dx):
        return dict(dx=dx, post=post_limit-dx, parentCoverage=plate_limit-dx, door=door-east-dx,
                    westTool=abs(bolt+dx-wet)-section['webThicknessMm']/2-section['rootRadiusMm']-tool)

    assert math.isclose(whole(0)['westTool'], joint['holes'][0]['webToolReserveMm'])
    cap_half = cap['section']['widthMm']/2
    first = min((u for u in s['precastFloor']['units'] if any(
        a['supportId'] == edge['floorReceiverId'] for a in u['bearings'])), key=lambda u: u['rect'][1])
    fixed_y = turn['finished'][3]+loss
    assert first['rect'][1] < fixed_y < first['rect'][3] and fixed_y < edge['b'][1]
    assert base['north']['finished'][2]+loss < west
    cloak = only(model['groundWalls'], 'cloak-west')['finishedFaces'][0]

    def local(dx):
        flange = shift(t['flange'], dx, 0)
        # Translate the original 300 length with its 25 eccentricity, retaining
        # the enlarged Y widths and two nominal shoulders from the finite trial.
        pad, head = [shift(t[k], base['pad'][0]+dx-t['pad'][0], 0) for k in ('pad', 'head')]
        chain = [flange, pad, head, arm['base']]
        return dict(axis=x+dx, flange=flange, pad=pad, head=head, additionalMy=dx/1000,
                    contact=[min(relative(a, b, error)) for a, b in pairwise(chain)],
                    minimumFireGaps=[dx-hard, dx-full], exposedFinish=t['exposedSpare'],
                    cloakGap=cloak-head[2], fixedBeamOnMovedPad=relative(t['flange'], pad, error)[0],
                    unchangedBeamOverReturn=overlap([west, edge['a'][1], t['fireSideX'][1], edge['b'][1]], turn['finished']),
                    capToWebAxis=x+dx-cap['b'][0], capAcrossFlange=cap['b'][0]-flange[0],
                    webFaceGap=dx-edge['section']['webThicknessMm']/2,
                    plankWestOverhang=flange[0]-first['rect'][0],
                    straightWebOverlap=edge['section']['webThicknessMm']-dx, connection=None)

    op = model['studyDoorOperation']
    assert op['pass'] and op['bodyAt']['obstacle'] == 'study-L-return+18trim'
    _, bx, by = next(k for k in op['bodyKnots'] if k[0] == op['bodyAt']['angle'])
    face = turn['finished'][0]
    dy = max(0, turn['finished'][1]-18-by)
    trunk = only(read(MAT/'whole-house-service-baseline.json')['trunks'], 'ground-study')
    end = trunk['selected3DProfile'][-2:]
    assert end[0][0] == end[1][0] and end[1][1] < y < end[0][1] < turn['finished'][3]
    service = end[0][0]+trunk['ordinaryBand'][0]/2

    def move(dx):
        return dict(west=face-dx, east=turn['finished'][2]-dx, body=math.hypot(max(face-dx-18-bx, 0), dy)-op['bodyRadius'],
                    service=face-dx-service, frame=face-dx-base['door'][1],
                    jointLap=turn['core'][2]-dx-arm['core'][0], fire=dx-full)

    assert math.isclose(move(0)['body'], op['sampledBodyReserve'])
    return dict(axis=x, turn=turn, arm=arm['finished'], fire=t['fireSideX'], hard=hard, full=full,
                postLimit=post_limit, plateLimit=plate_limit, whole=list(map(whole, (0, hard, full))),
                local=list(map(local, (hard, full))), returnAfterY=fixed_y, capY=[cap['b'][1]-cap_half, cap['b'][1]+cap_half],
                plank=first['id'], changedPlankRun=fixed_y-first['rect'][1],
                soffit=t['soffit'], ceiling=t['ceiling'], transition=t['transitionZ'],
                flange=t['flange'], reserve=t['reserve'], package=t['remainingForPadBedsAndHead'], unknown=t['sourceDepths'],
                moves=list(map(move, (0, hard, full))), maxMoveAtKnot=face-18-bx-math.sqrt(op['bodyRadius']**2-dy**2),
                fixedWestCore=turn['core'][2]-turn['core'][0]-full,
                bareWestCore=turn['core'][2]-turn['core'][0]-hard,
                upperJointGap=arm['core'][0]-turn['core'][2]+full,
                topOnlySlopeSpare=t['net']-full,
                trimKnot=[bx, by, op['bodyRadius']], serviceEast=service, protectedNorth=arm['finished'][3],
                fireClosure=None, restrained=False)


def grade(top, length, ratio=100, error=1):
    """Two interfaces, independent endpoint settings at each. Straight uniform run."""
    assert all(map(math.isfinite, (top, length, ratio, error))) and min(length, ratio) > 0 and error >= 0
    start = top-2*error
    return dict(startMax=start, minimumFall=length/ratio+2*error, endMax=start-length/ratio-2*error)


def court(c, model):
    selection = read(HAD/'court-intake-selection.json')
    inlet, access = selection['inlet'], selection['access']
    older = read(RWT/'collector-access-recomposition.json')['ordinaryAccess']
    window = model['courtEastWindow6850']['cleaning']
    a, b, w, h = access['ramp']
    low, high = older['floorEnds']
    assert access['ramp'] == older['ramp'] == selection['frame']['ramp']['layout']
    assert access['operator'] == older['centreline'] and access['bodyEnvelopeRadius'] == older['bodyRadius']
    left, bottom, width, height = window['closedCoverPlan']
    x, y = c['source']['beamX'][0], c['station']
    assert x == left+width and b < y < bottom == b+h
    assert left == sum(inlet['continuousApron'][::2])
    tray = model['southCourtThresholdReference']['secondaryTray']
    (west, south, _), (centre, _, _), (_, north, _) = tray['route']
    half = tray['formedChannelClear'][0]/2
    assert north == bottom and tray['intakeJoin']['x'] == [centre-half, centre+half]
    receiver = c['receiver']
    top = receiver['maxTop']
    assert c['outerBand'][0]-top == 150 and c['localWetLevel'] is None
    limit = top-receiver['thickness']-receiver['run']/receiver['ratio']-10
    assert math.isclose(limit, receiver['upperLimit']['maxDownstream'])
    ramp_z = low+(high-low)*(y-b)/h
    # Mirror the non-exported RWT function only while its exact law still holds.
    assert 'const floor=y=>-30-(y-5750)*.04;' in (RWT/'selected-water-event.mjs').read_text()
    assert [low, b] == [-30, 5750]

    def endpoint(v):
        z = low-(v-b)*.04
        crossing = y+(v-y)*(x-centre)/(x-left)
        # Even a zero-width path around the SOUTH end has to visit Y <= south.
        south_bound = math.hypot(x-centre, y-south)+math.hypot(centre-left, v-south)
        # Orthogonal bypass of the full cover, from its east edge, around its north side.
        north_bound = x-left+2*(bottom+height)-y-v
        budget = (limit-z-2)*100
        return dict(y=v, z=z, fall=limit-z, worst=limit-z-2, lengthBudget=budget,
                    chord=math.hypot(x-left, v-y), crossingY=crossing, crosses=south <= crossing <= north,
                    southBound=south_bound, southMinW=top+(south_bound-budget)/100,
                    northOrthogonal=north_bound, widthBudget=budget-north_bound,
                    spareAt50=budget-north_bound-50)

    ys = c['source']['clearY']
    assert [c['stopY'][0][0], c['stopY'][1][1]] == ys
    # Trial exterior strip against the whole fixed edge. South exit at ramp start.
    trial = [x-receiver['run'], b, x, ys[1]]
    assert trial[0] > centre+half and trial[3] < bottom and ys[0] > b
    rain = model['maintenanceRainReference']
    feet = []
    for name, roof, key in [('N', rain['northMaintenance']['courtRoof'], 'posts'),
                            ('E', rain['eastMaintenance']['roof'], 'temporaryPosts')]:
        d = roof['feetPlan']/2
        for u, v in roof[key]:
            foot = [u-d, v-d, u+d, v+d]
            if min(overlap(foot, trial)) > 0:
                feet.append(dict(state=name, box=foot, strip=overlap(foot, trial),
                                 panel=overlap(foot, c['panel']), liftedWest=overlap(foot, c['moved']),
                                 shiftStripSouth=ys[1]-foot[1]+2,
                                 northRoom=bottom-foot[3]-2, shiftWest=foot[2]-trial[0]+2,
                                 westRoom=foot[0]-(a+w)-2,
                                 needSouth=foot[3]-b+2))
    assert {p['state'] for p in feet} == {'N', 'E'}
    length = trial[3]-trial[1]
    line = grade(limit, length)
    operator = access['operator']
    radius = access['bodyEnvelopeRadius']
    assert operator[0][0] == operator[1][0] and operator[1][1]-radius > trial[3]
    return dict(wRange=[receiver['minTop'], top], limit=limit, rampZ=ramp_z, rampRun=x-a-w,
                rampDeficit=ramp_z-limit, coverDeficit=window['coverTopAtBody']-limit,
                liftLimitAtFixedTip=c['tipAboveBand'], ramp=[a,b,a+w,b+h], coverY=bottom,
                targets=[endpoint(v) for v in (*inlet['intervals'][0], inlet['asBuilt'][0][1])],
                strip=trial, bare=receiver['upperLimit']['bareInvert'], edgeY=ys, panel=c['panel'], moved=c['moved'], feet=feet,
                rampGap=trial[0]-a-w, thresholdGap=trial[0]-centre-half,
                bodyGap=trial[0]-operator[0][0]-radius, turnGap=operator[1][1]-radius-trial[3],
                grade=line, length=length, requiredDropPerLowerW=1, actualW=None,
                independentReceiver=None, visibleOverflow=None, accepted=False)


def compare():
    prior = read(HERE/'finite-junctions.json')
    model = read(HAD/'water-replan.json')['model']
    return dict(scope='Unadopted geometry in mm. No load, fire, moisture or discharge approval.',
                study=study(prior['study'], model), court=court(prior['court'], model), accepted=False)

if __name__ == '__main__':
    if not __debug__ or sys.argv[1:] not in (['--write'], ['--check']):
        raise ValueError('Run with assertions and --write or --check')
    subprocess.run([sys.executable, '-B', str(HERE/'finite_junctions.py'), '--check'],
                   cwd=HERE.parents[2], check=True)
    from terminal_options_plate import drawing
    result = compare()
    for ext, data in [('json', json.dumps(result, indent=2)+'\n'), ('svg', drawing(result))]:
        target = HERE / ('terminal-options.'+ext)
        if sys.argv[1] == '--write':
            target.write_text(data)
        elif target.read_text() != data:
            raise ValueError('Stale '+target.name)
