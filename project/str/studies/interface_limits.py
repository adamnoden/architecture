"""Bounded rejection tests for the existing diagonal, centred pier and two court sections."""
import json
import math
import subprocess
import sys

from diagonal_and_tray import area, clip, split
from seats_and_catch import HAD, HERE, edges, gaps, only, read


def pressure(rc, seat, error=2):
    """A nonnegative contact distribution can approach any point of the convex face."""
    assert math.isfinite(error) and error >= 0
    face = rc['patches'][-1]['vertices']
    x,y = rc['gridHeads'][-1]
    assert y == seat['y'] and x == seat['x']+32.5
    gross = area(face)
    assert math.isclose(gross,2*rc['patches'][-1]['L']*rc['header'][3])
    cut = x-error
    clipped = area(clip(face,0,cut,1))
    retained = clip(face,0,cut,-1)
    assert math.isclose(area(retained)+clipped,gross)
    # Even before Y setting error, every admissible point would have to lie on the head line.
    on_line = clip(clip(retained,1,y,1),1,y,-1)
    xx,yy = [[min(q[k] for q in face)-error,max(q[k] for q in face)+error] for k in (0,1)]
    shift = xx[1]-x
    spare = xx[0]-seat['core'][0]
    return dict(face=face,head=[x,y],cut=cut,area=gross,lost=clipped,lostFraction=clipped/gross,
                nominalLost=area(clip(face,0,x,1)),shift=shift,westRoom=spare,excess=shift-spare,
                mx=[(y-v)/1000 for v in reversed(yy)],my=[(u-x)/1000 for u in xx],
                arbitraryPairArea=area(on_line), centroidBound=None, restraint=None)


def pier(rc,model,grid,north):
    # Hypothesis only. Move the CW incidence for a point diagnostic, never a second load.
    beam = grid['crossBeams']['study-L-return']
    x,j = beam['a']
    end,k = beam['b']
    _,(cx,y),(ex,ey) = rc['stations']
    assert x==end and k==ey and j<y<k
    op = model['studyDoorOperation']
    r = op['bodyRadius']
    wall = only(model['groundWalls'],'study-L-north')
    upper = only(model['upperWalls'],'bed2-L-north')
    partition = only(model['groundWalls'],'protected-west-cross')
    door = only(model['protectedRoute']['doors'],'FD-WEST-CROSS')
    stair = model['stair']
    front = only(model['openings']['GROUND'],'front-door')
    # The line x intersects BOTH wall ends and the pier. Radius-expanded solids
    # close the landing at that section even if trim and swinging leaves are ignored.
    assert wall['b'][0]==partition['a'][0]==stair[0]+stair[2]==x
    assert op['rough'][1]<x<front['centre']
    assert wall['finishedFaces']==upper['finishedFaces']==north['finished'][1::2]
    # Conditional square using the existing mineral width plus both dry finishes.
    side = north['base'][3]-north['base'][1]+sum(wall['faceFinish'])
    lo,hi = edges(y,side)
    west,east = edges(x,side)
    barrier = partition['finishedFaces'][0]
    south,north_gap = lo-wall['finishedFaces'][1],barrier-hi
    assert south<2*r and north_gap<2*r
    clearance = 25
    move = 2*(r+clearance)-south
    path = lo-r-clearance
    angle,bx,by = op['bodyKnots'][-1]
    chair = model['groundFurniture']['study-chair']
    desk = model['groundFurniture']['study-desk']
    bed = model['upperFurniture']['bed2']
    assert angle==90 and chair[0]<bx<chair[0]+chair[2]
    assert desk[0]<bx<desk[0]+desk[2] and bed[0]+bed[2]<upper['b'][0]
    gap = by-move-chair[1]-chair[3]
    chair_move = r-gap
    collision = desk[1]+desk[3]-(chair[1]-chair_move)
    girder = grid['crossBeams']['study-L-north']
    axis = girder['a'][1]
    assert axis==girder['b'][1]==wall['a'][1]
    edge = axis-girder['width']/2
    return dict(original=[cx,y],alternative=[x,y],span=ex-x,beamWidth=beam['width'],
                JK=[j,k],unit=split(j,y,k),pier=[west,lo,east,hi],landing=[wall['finishedFaces'][1],barrier],
                radius=r,gaps=[south,north_gap],passMargins=[south-2*r,north_gap-2*r],
                doorRough=door['rough'],doorWestGap=door['rough'][0]-east,frontX=front['centre'],
                moveSouth=move,pathY=path,pathWidth=south+move,preStairMargin=lo-path-r,
                body=[bx,by-move],chairGap=gap,bodyMargin=gap-r,minimumChairMove=chair_move,
                deskOverlap=collision,deskAfterSameShift=desk[1]-move,
                minimumDeskMargin=desk[1]-collision-model['envelope'],
                translatedDeskMargin=desk[1]-move-model['envelope'],
                movedUpper=upper['finishedFaces'][0]-move,bedEnd=bed[1]+bed[3],
                bedOverlap=bed[1]+bed[3]-upper['finishedFaces'][0]+move,
                beamEdge=edge,coreMargin=wall['structuralCore'][0]-move-edge,
                baseMargin=north['base'][1]-move-edge,eccentricity=-move,adopted=False)


def throat(east, state, gauge, error, upstream):
    west = state['dropout'][0]
    channel = state['channel']
    clear = [east-west-2*gauge-error,20-2*gauge-error]
    assert min(clear)>0
    return dict(east=east,clear=clear,area=math.prod(clear),demandArea=upstream,
                spare=math.prod(clear)-upstream,channelWorst=[v-error for v in gaps([west,east],channel)],
                liftWorst=west-state['panel'][2]-error,
                entryWorst=min(gaps([state['pickup'][1][0]]*2,[west+gauge,east-gauge]))-error)


def court(t,c,prior):
    x,y,u,v = t['host']
    g = c['gauge']
    error = 2
    state,removed = t['states']
    assert removed['panel'] is None and all(removed[k]==state[k] for k in ('pickup','dropout','channel'))
    # Keep the east liner. Replace panel, lands and enclosed drop by a guard reservation.
    guard = x+10
    liner = u-g
    assert liner==state['channel'][1] and c['source']['beamX'][0]<x<u<c['x'][1]
    tip = t['tip'][0]
    tip_gaps = gaps([tip,tip],[guard,liner])
    north = v-t['slots'][1][1]
    warning = t['warning']
    eye_x = warning['operator'][0]
    target_x = state['pickup'][0][0]
    assert eye_x<guard<target_x<liner
    # Sight to bed at first chute, over a hypothetical Z0 guard. No dry route implied.
    def ray(z):
        return z+(1100-z)*(target_x-guard)/(target_x-eye_x)
    levels = [t['line']['startMax'],-171]
    run = v-y
    fall = t['line']['minimumFall']
    skin = g*math.hypot(1,(fall+error)/(run-error))
    min_w = t['minWBeforeBed']+skin-t['skin']
    upstream = math.prod(c['clear'])
    stressed = math.prod(q+error for q in c['clear'])
    trials = [throat(q,state,g,error,area_in) for area_in,pair in
              [(upstream,(7729,7730)),(stressed,(7733,7734))] for q in pair]
    assert math.isclose(t['line']['endMax'],t['Wmax']-t['belowW'])
    assert not warning['blockedBothCatchWarns'] and not t['sharedReceiver']
    return dict(host=t['host'],area=t['area'],edgeWorst=t['shoulderWorst'],
                feet=[[p['strip'],p['stripWorst']] for p in t['feet']],openX=[guard,liner],
                openWidth=[liner-guard,liner-guard-error],tipX=tip,tipGaps=tip_gaps,
                tipWorst=[q-error for q in tip_gaps],chutes=t['slots'],north=[north,north-error],
                rampGap=x-prior['ramp'][2],thresholdGap=t['thresholdGap'],bedZ=levels,
                guardRay=[ray(z) for z in levels],guardLimitZ=0,upstreamWarning=warning,
                covered=trials,cheekMaxZ=state['pickup'][1][1],
                cheekTipWorst=t['tipSkin']-state['pickup'][1][1]-error,
                conservativeSkin=skin,skinDelta=skin-t['skin'],minWBeforeBed=min_w,
                terminal=t['line']['endMax'],belowW=t['belowW'],siteInvert=None,
                support=None,capacity=None,accessible=False,sharedReceiver=False)


def compare():
    rc = read(HERE/'diagonal-and-tray.json')['rc']
    seats = read(HERE/'seats-and-catch.json')
    assert rc['ledger']==seats['ledger']['incidence'] and seats['ledger']['revisedReactions'] is None
    assert rc['ledger']['swCount']==4
    return dict(pressure=pressure(rc,seats['east']),
                pier=pier(rc,read(HAD/'water-replan.json')['model'],read(HERE/'current-house-grid.json'),
                          read(HERE/'stair-south-base.json')['north']),
                court=court(seats['catch'],read(HERE/'finite-junctions.json')['court'],
                            read(HERE/'terminal-options.json')['court']),
                unchangedLedger=rc['ledger']['unchangedLedgerSHA256'],revisedReactions=None,adopted=False)


if __name__ == '__main__':
    if not __debug__ or sys.argv[1:] not in (['--write'],['--check']):
        raise ValueError('Run with assertions and --check or --write')
    subprocess.run([sys.executable,'-B',str(HERE/'seats_and_catch.py'),'--check'],
                   cwd=HERE.parents[2],check=True)
    from interface_limits_plate import drawing
    result=compare()
    for ext,data in [('json',json.dumps(result,indent=2)+'\n'),('svg',drawing(result))]:
        path=HERE/('interface-limits.'+ext)
        if sys.argv[1]=='--write':
            path.write_text(data)
        elif path.read_text()!=data:
            raise ValueError('Stale '+path.name)
