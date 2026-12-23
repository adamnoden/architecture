"""Sections at three conditional hosts. Distances in mm, downward action normalised to one."""
import hashlib
import json
import math
import subprocess
import sys
from itertools import product

from diagonal_and_tray import HAD, HERE, grade, only, outlet_check, overlap, read, wet


def gaps(child, parent):
    return [child[0]-parent[0], parent[1]-child[1]]


def edges(centre, width):
    assert math.isfinite(width) and width > 0
    return [centre-width/2, centre+width/2]


def contact(body, upper, lower, bed, layers, span, need):
    """Measured faces, kept independent even where the nominal widths agree."""
    if any(p is None for p in (body,upper,lower,bed,layers,span,need)):
        return None
    for p,q in (body,upper,lower,bed,layers,span,need):
        assert math.isfinite(p) and math.isfinite(q) and p < q
    return dict(upper=gaps(body,upper), lower=gaps(body,lower), absolute=gaps(body,layers),
                bed=gaps(body,bed), bedLayers=gaps(bed,layers), bedSupport=gaps(bed,lower),
                longitudinal=gaps(need,span),
                upperOverhang=[max(0,v) for v in gaps(body,upper)])


def contained(c):
    return bool(c and min(*c['upper'],*c['lower']) >= 1 and
                min(*c['absolute'],*c['bed'],*c['bedLayers'],*c['bedSupport'],*c['longitudinal']) >= 0)


def tongue_margin(reach, required, head_z, bed, underside):
    if head_z is None or bed is None:
        return None
    assert bed>0
    return [reach-required, underside-head_z-bed]


def west(d,h):
    x,y = d['stations'][0]
    layers = dict(h['weather']['layersRoomToWeather'])
    width = layers['structuralMasonry']
    core = edges(x,width)
    assert core[1]+layers['mineralFinish']==h['envelope']
    patch = d['westPatch']
    reach = max(abs(u-x) for u,v in patch)+2
    length = max(abs(v-y) for u,v in patch)*2+4
    span = edges(y,length)
    returns = [only(h[level],name)['structuralCore'][0] for level,name in
               [('groundWalls','study-L-north'),('upperWalls','bed2-L-north')]]
    floor = read(HERE.parents[1]/'ias/studies/b-plan-riser-closure.json')['joinedTrial']['fixedFloor']
    assert floor['slabTop']==d['slab']['top'] and floor['soffit']==d['slab']['bottom']
    assert floor['slabTop']+floor['functionLayer']+floor['finish']==floor['ffl']==h['sections']['firstFFL']
    trials = []
    for w in (134,136,140):
        body = edges(x,w)
        cases = [contact(edges(x+i,w),edges(x+j,width),edges(x+k,width),edges(x+i,w),
                         core,span,span) for i,j,k in product((-1,1),repeat=3)]
        trials.append(dict(width=w,body=body,area=w*length,sideGaps=gaps(body,edges(x+2,width)),
                           allContain=all(map(contained,cases)), tongueMargins=[w/2-reach,w/2-reach-2],
                           maxUpperShoulder=max(max(p['upperOverhang']) for p in cases)))
    return dict(core=core,span=span,reach=reach,minX=x-reach,layerGap=width/2-reach,
                returnGaps=[r-span[1] for r in returns],trials=trials,common=width-4,
                oneDirectionOverlap=width-2,fullHostRequired=width+4,settingY=0,
                floor=[floor[k] for k in ('soffit','slabTop','functionLayer','finish','ffl')],
                bed=None, continuousHead=tongue_margin(reach,reach,None,None,floor['soffit']), upperFullyCarried=False)


def lower(x,y,left,right):
    assert left[1]==right[1] and right[0]>left[0]
    fraction = (right[0]-x)/(right[0]-left[0])
    return dict(P45=fraction,P32=1-fraction,appliedMx=(right[1]-y)/1000,
                pairAdmissible=0<=fraction<=1 and y==right[1])


def east(d,h,grid):
    x,y = d['stations'][2]
    left,right = d['gridHeads'][2:]
    p = only(grid['heads'],'P32')
    beam = grid['girders']['stair-header']
    assert right==p['xy'] and right[0]==beam['extent'][1] and y==beam['datum']
    assert p['capZ'][1]==beam['z'][1]==grid['girders']['court-W']['z'][1]
    assert {'court-W','stair-header'} <= set(p['roles'])
    trial = d['patches'][-1]
    length = trial['L']
    assert length==32
    yr = edges(y,trial['requiredDepth'])
    core = edges(x,dict(h['weather']['layersRoomToWeather'])['structuralMasonry'])
    xr = [min(v[0] for v in trial['vertices'])-2,max(v[0] for v in trial['vertices'])+2]
    assert math.isclose(min(gaps(xr,core)),trial['xSpare'])
    arch = only(h['archOpeningRegister']['GROUND'],'court-west-0')
    rise = arch['head']-arch['spring']
    radius = ((arch['width']/2)**2+rise**2)/(2*rise)
    outer = radius+arch['radialRingTrial']
    cy,cz = arch['centre'],arch['head']-radius
    assert yr[1]<cy and cz<min(d['headerZ'])
    distances = []
    for z in d['headerZ'][:2]:
        norm = math.hypot(cy-yr[1],z-cz)
        assert (cy-yr[1])/norm < arch['width']/2/radius  # radial projection lies on arc
        distances.append(norm-outer)
    m = d['slope']
    cos = 1/math.hypot(1,m)
    # At the fixed Y station the forward end, translated +2 X and +2 Y,
    # sets the eastern limit. Check the transverse coordinate too.
    limit = x+2+length/cos+2*m
    dx = limit-x-2
    assert math.isclose((dx-2*m)*cos,length)
    assert abs((-2-m*dx)*cos)<100
    cap = [edges(q,w) for q,w in zip(right,p['capXY'])]
    return dict(x=x,y=y,core=core,patchX=xr,patchY=yr,extension=-trial['ySpare'],
                archStart=cy-outer*arch['width']/2/radius,archPlan=trial['ring']['radialGap'],
                radialFinishedBare=distances,xSpare=min(gaps(xr,core)),
                Lmax=length+trial['xSpare']/cos,plusOne=trial['xSpare']-cos,
                Z=d['headerZ'],capMargins=[gaps(xr,cap[0]),gaps(yr,cap[1])],
                gridZ=beam['z'],span=right[0]-left[0],beyondGirder=xr[1]-right[0],
                centred=[lower(x+i,y,left,right) for i in (-2,0,2)],
                limitX=limit,edge=lower(limit,y,left,right),
                offAxis=[lower(x,y+i,left,right) for i in (-2,2)],head=None,bed=None)


def ledger(d):
    source = read(HERE/'whole-house-reaction-join.json')
    named = source['named_stair_wet_receivers']
    prior = d['ledger']
    assert [only(named,k)['N_ULS_kN'] for k in ('header-W','header-E')]==prior['archivedHeaderKN']
    assert prior['revisedReactions'] is None and prior['removed']==['CW-west to return']
    assert math.isclose(sum(prior['unitDeltaSouth_OldW_NewW_E']),0,abs_tol=1e-12)
    # These archives describe the same house trial. Header rows are references,
    # never extra demands added to a second copy of the floor ledger.
    keys = ['parent_roof','upper_internal_wall_challenge','ground_internal_wall_challenge',
            'axis_floor','named_stair_wet_receivers']
    return dict(incidence=prior,archiveOnly={k:hashlib.sha256(json.dumps(source[k],sort_keys=True).encode()).hexdigest()
                                           for k in keys},revisedReactions=None)


def site_margin(w, invert, bedding, top, skin, wmax, below):
    if any(q is None for q in (w,invert,bedding)):
        return None
    assert bedding>=0 and all(math.isfinite(v) for v in (w,invert,bedding))
    return [wmax-w, w-below-invert, invert-skin-top-2-bedding]


def receiver_state(panel, dropout, channel, pickup, removed):
    return dict(panel=None if removed else panel, dropout=dropout, channel=channel,
                pickup=pickup, dryAccess=None, capacity=None)


def catch(c, prior, grid, end=5972, second=5949):
    t = wet(c,prior,second,end)
    girder = grid['girders']['court-E']
    cap = only(grid['heads'],'P36')
    beam = edges(girder['datum'],girder['width'])
    assert beam==c['source']['beamX'] and girder['z']==c['source']['beamZ']
    assert girder['z'][1]==cap['capZ'][1]
    base = prior['strip'][1]
    start = c['station']
    _,face,inner,_ = c['x']
    assert beam[0]==prior['strip'][2] and beam[0]+c['receiver']['run']==face
    host = [beam[0]+3,base,face-3,end]
    width,length = overlap(host,[beam[0],girder['extent'][0],beam[1],girder['extent'][1]])
    assert [width,length]==[host[2]-host[0],end-base]
    cap_x,cap_y = [edges(v,w) for v,w in zip(cap['xy'],cap['capXY'])]
    cap_overlap = overlap(host,[cap_x[0],cap_y[0],cap_x[1],cap_y[1]])
    # Fixed trough and spout. Both settings can shorten each projected run.
    runs = t['runs']
    ratios = [13,9,42]
    spare = [(r-2)/k-2 for r,k in zip(runs,ratios)]
    g = c['gauge']
    z = c['invert']
    xr = face-23
    fall_ratio = (inner-face)/(z[2]-z[1])
    tip_floor = z[1]-(face-xr)/fall_ratio
    underside = tip_floor-c['leafSkinVertical']
    # Pickup falls west to the centre of a separate fixed vertical drop.
    lip = [7738,272.7]
    foot = [7720,269.7]
    run = lip[0]-foot[0]
    ratio = run/(lip[1]-foot[1])
    drop = edges(foot[0],10)
    channel = [7712,host[2]-g]
    pickup_z = lip[1]-(lip[0]-xr)/ratio
    spout = c['clear']
    downstream = [drop[1]-drop[0]-2*g,20-2*g]
    gaps_x = gaps(drop,channel)
    panel = [host[0]+3,t['panel'][1],7709,t['panel'][3]]
    seats = [[panel[0],panel[0]+9],[panel[2]-7,panel[2]]]
    lifted = [panel[0]-c['pull'],panel[1],panel[2]-c['pull'],panel[3]]
    # Width of open strip and vertical bed are independent conditions.
    receive = c['receiver']
    line = grade(prior['limit'],length+2)
    below = receive['maxTop']-line['endMax']
    skin = g*math.hypot(1,line['minimumFall']/length)
    low = girder['z'][1]+below+skin+2
    # Preserve the dry ramp and both original maintenance states.
    ramp = prior['ramp']
    assert lifted[0]>ramp[2] and host[0]>ramp[2] and host[3]<prior['coverY']
    assert host[1] == ramp[1] and prior['thresholdGap']>0
    assert all(p['box'][0]<host[2] and p['box'][2]>host[0] for p in prior['feet'])
    slots = t['slots']
    clear_y = edges(second,spout[0])
    assert clear_y[0]>slots[1][0] and clear_y[1]<slots[1][1]
    # Two blocked outlets isolate the catch. Check an upstream marker separately.
    crest = 305
    # Spill is governed by the LOW trough edge, not the higher backturn.
    saddle = z[2]+(runs[1]+2)/ratios[1]+2
    stop = z[2]+runs[0]/ratios[0]+c['stopRise']
    operator = read(HAD/'court-intake-selection.json')['access']['operator'][0]
    assert operator[1]==start and ramp[0]<=operator[0]<=ramp[2]
    distance = inner-operator[0]
    sight = [crest+(eye-crest)*(inner-face)/distance for eye in (1100,1450)]
    maxeye = crest+(tip_floor+spout[1]-crest)*distance/(inner-xr)
    assert saddle<crest<stop and min(sight)>c['requiredSlotZ'][1]
    assert t['blocks'][-1]['alternate'] is None and not t['sharedReceiver']
    assert not outlet_check(t['siteInvert'],False,False,0,line['endMax'])
    return dict(host=host,area=width*length,beamX=beam,beamY=girder['extent'],beamZ=girder['z'],
                capOverlap=cap_overlap,shoulderWorst=[v-2 for v in gaps(host[::2],[beam[0],face])],
                formerExitMiss=host[0]-beam[0],feet=t['feet'],solid=[t['solid'],t['solidWorst']],
                slots=slots,formerLandWorst=t['installedWorst'][1],runs=runs,ratios=ratios,
                adverseFall=spare,tip=[xr,tip_floor],tipSpare=(face-xr-2)/fall_ratio-2,
                tipSkin=underside,pickupZ=pickup_z,tipGap=underside-pickup_z,
                tipWorst=underside-pickup_z-2-2/ratio,overlapWorst=lip[0]-xr-2,runoutWorst=xr-foot[0]-2,
                pickupSpare=(run-2)/ratio-2,dropClear=downstream,
                areas=[math.prod(spout),math.prod(downstream)],channelWidth=channel[1]-channel[0],
                dropGaps=gaps_x,dropWorst=[v-2 for v in gaps_x],
                states=[receiver_state(panel,drop,channel,[lip,foot],q) for q in (False,True)],
                seats=seats,seatWorst=[v-u-2 for u,v in seats],lift=c['lift'],carried=lifted,
                liftWorst=drop[0]-panel[2]-2,rampGap=lifted[0]-ramp[2],
                thresholdGap=prior['thresholdGap']+host[0]-prior['strip'][0],
                channelWorst=channel[1]-channel[0]-2, panelChannelWorst=channel[0]-panel[2]-2,
                line=line,belowW=below,skin=skin,minWBeforeBed=low,oldLowDeficit=low-receive['minTop'],
                Wmax=receive['maxTop'],actualMargin=site_margin(c['localWetLevel'],t['siteInvert'],None,
                    girder['z'][1],skin,receive['maxTop'],below),
                warning=dict(crest=crest,saddle=saddle,stop=stop,planeY=start,leaf=[face,inner],
                    operator=operator,rampZ=prior['rampZ'],faceZ=sight,eyeLimit=maxeye,
                    blockedBothCatchWarns=False,visible=None),
                sharedReceiver=False, dischargeProved=False, anchors=None)


def compare():
    d = read(HERE/'diagonal-and-tray.json')['rc']
    h = read(HAD/'open-north-loggia.json')
    grid = read(HERE/'current-house-grid.json')
    return dict(scope='Conditional section envelopes in mm. No installation, load or water admission.',
                west=west(d,h),east=east(d,h,grid),ledger=ledger(d),
                catch=catch(read(HERE/'finite-junctions.json')['court'],
                            read(HERE/'terminal-options.json')['court'],grid), adopted=False)
if __name__ == '__main__':
    if not __debug__ or sys.argv[1:] not in (['--write'], ['--check']):
        raise ValueError('Use assertions and --write or --check')
    subprocess.run(['node','project/ias/studies/b-plan-riser-closure.mjs','--check'], cwd=HERE.parents[2], check=True)
    for script in ['diagonal_and_tray.py']:
        subprocess.run([sys.executable,'-B',str(HERE/script),'--check'],cwd=HERE.parents[2],check=True)
    from seats_and_catch_plate import drawing
    r = compare()
    for ext, data in [('json', json.dumps(r, indent=2)+'\n'), ('svg', drawing(r))]:
        target = HERE/('seats-and-catch.'+ext)
        if sys.argv[1] == '--write':
            target.write_text(data)
        elif target.read_text() != data:
            raise ValueError('Stale '+target.name)
