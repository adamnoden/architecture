"""Non-adoptive occupied RC plan/section comparison. Python 3 stdlib only."""
import json, math, pathlib, subprocess, sys
if not __debug__: raise SystemExit('Assertions must be enabled for this witness')
root = pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
BASE = '6633220f88095bfebe4cd70b3718b2a0951491cb'
PINS = {
 'project/had/studies/water-replan.json': '089f0dac2f2e89272dc2ea85a10c2208f2fd797d',
 'project/mat/studies/services-b-joined-inventory.json': '4680446018e2e530caf09e29bd8c90cbe26d3e5c',
}
def get(path):
 ident=subprocess.check_output(['git','-C',str(root),'rev-parse',BASE+':'+path],text=True).strip()
 assert ident == PINS[path]
 return json.loads(subprocess.check_output(['git','-C',str(root),'show',BASE+':'+path],text=True))
h=get(next(iter(PINS))); H=h['model']; F=H['upperFurniture']; G=H['groundFurniture']; M=get(list(PINS)[1]); S=H['architecturalServices']
wall=lambda name,upper=False:next(w for w in H['upperWalls' if upper else 'groundWalls'] if w['id']==name)
def rect(b): x,y,w,d=b; return (x,y,x+w,y+d)
def overlaps(a,b): return min(a[2],b[2])>max(a[0],b[0]) and min(a[3],b[3])>max(a[1],b[1])
def contains(a,b): return all(a[i]<=b[i] for i in (0,1)) and all(a[i]>=b[i] for i in (2,3))
def point_rect(p,r):
 x,y=p; a,b,c,d=r
 return math.hypot(max(a-x,x-c,0),max(b-y,y-d,0))
def rect_distance(a,b):
 return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def ortho_route(points,obstacles,radius):
 ans=(math.inf,'',[])
 for a,b in zip(points,points[1:]):
  assert a[0]==b[0] or a[1]==b[1],(a,b)
  span=(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))
  gap,name=min((rect_distance(span,v)-radius,k) for k,v in obstacles.items())
  if gap<ans[0]: ans=(gap,name,[a,b])
 return dict(gap=ans[0],limiter=ans[1],segment=ans[2],passes=ans[0]>=0)
def box_c(x,y,w,d): return (x-w/2,y-d/2,x+w/2,y+d/2)
def length_overlap(a,b): return max(0,min(a[1],b[1])-max(a[0],b[0]))
def span(a,b): return (min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))
def rounded(x): return round(x,5)
assert H['sections']['firstFFL']==3450 and H['sections']['firstFloorRC']=={'top':3370,'bottom':3170}
W=H['rooms']['principalBath']; body=S['eastWaterJoin']['operatorEntry']['retainedBodyRadius']; assert body==300
dry=rect(S['eastWaterJoin']['plantDryRoom']); old=rect(F['principal-shower900'])
work_drop=tuple(M['interfaces']['principalShowerDrop']['formedFloorPort'][:2])
assert contains(old,(*work_drop,*work_drop))
assert not contains(dry,(*work_drop,*work_drop))
collector=M['eastBranchDepth']['selectedConditionalCollector']
run_den=collector['fallDenominator']; assert run_den==40
same_cut=wall('rear-east')['holes']; old_out=S['eastFoulExit']['path'][-1]
assert old_out==[12000,5625,2616.875]
riser=rect(S['plant']['riserGross']); buffer=rect(S['plant']['primaryBuffer']['station']); stock=rect(G['plant-water-reserve'])
controls=rect(S['plant']['controlsHydraulics']); g_rad=rect(G['service-emitter-plant-N'])
# A moves only the private shower footprint, not the bedroom, WC or basin.
# Both family and private zones remain distinct with separate unchanged original entrances.
# Raw-to-clear allowance on NEW door is proposed, not a specification.
tray=rect((10617.5,5150,900,900))
drop=(tray[0]+work_drop[0]-old[0],tray[1]+work_drop[1]-old[1])
layout={
 'tray':tray,'new_private_alcove':(10617.5,5150,11567.5,6400),
 'new_private_door_rawX':(10587.5,11517.5),'new_private_door_clearX':(10657.5,11447.5),
 'scope':'One proposed upper dry layout, not a selected plan. No shared/private bathroom consolidation.',
 'family_tub':rect(F['family-bath1700']),
 'family_wc':rect((9863.5,6045,560,355)),
 'family_basin':rect((9407,4680,340,450)),
 'family_cabinet_retained_source':rect(F['family-service-cabinet']),
 'family_shallower_face_trial':rect((9397,4625,350,750)),
 'family_upper_heater_retained_source':rect(F['service-emitter-family-E']),
 'family_heater_trial':rect((10480,4756,650,200)),
 'family_column_retained_as_obstacle':rect(F['family-local-soil-column'])
}
assert tuple(F['family-bath1700'][2:])==(1700,700)
assert not overlaps(layout['family_tub'],layout['new_private_alcove'])
assert overlaps(layout['family_upper_heater_retained_source'],tray)
assert not overlaps(layout['family_heater_trial'],tray)
assert not overlaps(layout['family_heater_trial'],(10423.5,4956,11567.5,5150))
assert layout['family_heater_trial'][2]-layout['family_heater_trial'][0]==F['service-emitter-family-E'][3]
layout['family_cabinet_depth_to_relocate']=250
sport=next(o for o in H['openings']['FIRST'] if o['id']=='east-window-1')
window=(sport['centre']-sport['width']/2,sport['centre']+sport['width']/2)
layout['tray_window_rough_axis_plan_gap']=tray[1]-window[1]
assert layout['tray_window_rough_axis_plan_gap']==50
upperFamDoor=next(x for x in H['protectedRoute']['doors'] if x['id']=='FAMILY-BATH')['trial']['clear']
assert upperFamDoor==[5516.5,6283.5]
# Deliberate full-depth partition as plan charge, no claim that new wall is structurally supported.
part=(10423.5,5150,10617.5,6400)
upperSpine=wall('wet-spine',True)['finishedFaces']
familyObs={
 'north family / principal wall':(9203,6400,10423.5,6600),
 'new alcove western partition':part,
 'new alcove south wall':(10423.5,4956,11567.5,5150),
 'retained bath':layout['family_tub'],
 'relocated family WC':layout['family_wc'],
 'relocated family basin':layout['family_basin'],
 'shallow family service face':layout['family_shallower_face_trial'],
 'relocated family heat comparison':layout['family_heater_trial'],
 'west doorway lower wall':(upperSpine[0],3800,upperSpine[1],upperFamDoor[0]),
 'west doorway upper wall':(upperSpine[0],upperFamDoor[1],upperSpine[1],6400)
}
familyBathRoute=[[8900,5825],[9650,5825],[9650,5735],[10070,5735],[10070,4825]]
# Passing family corridor if shallow face genuine; retained 600 face fails without squeezing the operator.
familyControl={**familyObs,'shallow family service face':layout['family_cabinet_retained_source']}
layout['cabinet_25thicker_adverse']=ortho_route(familyBathRoute,
 {**familyObs,'shallow family service face':rect((9397,4625,375,750))},body)
assert not layout['cabinet_25thicker_adverse']['passes']
layout['family_geometric_route']=ortho_route(familyBathRoute,familyObs,body)
layout['family_full_depth_adverse']=ortho_route(familyBathRoute,familyControl,body)
# Here admission is geometric only. Task approach/doors/fixtures/support require exact fit.
familyY=familyBathRoute[0][1]
layout['family_door_transit_clearance']=min(familyY-upperFamDoor[0],upperFamDoor[1]-familyY)-body
pDoor=W['door']; pr=wall('rear-east-principal',True)['finishedFaces']
newX=layout['new_private_door_clearX']
privateObs={
 'old private door west jamb':(9300,pr[0],pDoor[0],pr[1]),
 'old private door east jamb':(pDoor[1],pr[0],11567.5,pr[1]),
 'current principal WC':rect(F['principal-WC']),
 'current principal basin':rect(F['principal-basin']),
 'current principal emitter':rect(F['service-emitter-principal-E-high']),
 'bath-north left of proposed door':(9300,6400,newX[0],6600),
 'bath-north right of proposed door':(newX[1],6400,11567.5,6600),
 'vestibule west partition':part,
 'east enclosing face':(11567.5,5150,12000,8500),
 'shower tray':tray,
 'retained family soil column':layout['family_column_retained_as_obstacle']
}
privateRoute=[[10350,8460],[10350,7000],[10970,7000],[10970,6360]]
layout['private_approach']=ortho_route(privateRoute,privateObs,body)
assert layout['family_door_transit_clearance']>0
assert layout['family_geometric_route']['passes'] and not layout['family_full_depth_adverse']['passes']
assert layout['private_approach']['passes']
assert contains(layout['family_shallower_face_trial'],layout['family_basin'])
assert overlaps(layout['new_private_alcove'],layout['family_column_retained_as_obstacle'])
familyExhaust=next(e for e in H['exteriorPortGeometry'] if e['id']=='family-bath-exhaust')
assert 5150<familyExhaust['p'][1]<6400
layout['family_external_extract_retained_physical_port_in_changed_room']=familyExhaust['p']
layout['family_service_ownership_hold']='Family soil column remains a physical obstacle, now within proposed private annex; provide shared dry maintainability or relocate it. Family exhaust port fronts the annex, not automatically the Family bathroom; separate extract and cabinet inventory need authoring.'
assert contains(dry,box_c(*drop,160,160))
# Working/capture zone is below the moved fixture, not a new E-01 access claim.
face=box_c(*drop,220,180)
heat_max=S['plant']['controlsMaximumHeight']
assert contains(dry,face)
p_obs={'riser':riser,'buffer':buffer,'water reserve':stock,'controls':controls,'radiator':g_rad,'new accessible stack face':face,
 'west spine dry side':(9180,dry[1],dry[0],dry[3]),'north dry boundary':(dry[0],dry[3],dry[2],6000),
 'east dry boundary':(dry[2],dry[1],12000,dry[3])}
actual_approach=S['eastWaterJoin']['operatorEntry']['operatorCentrePath']
new_approach=[actual_approach[-1],[10545,4350],[11140,4350],[11140,5010]]
assert actual_approach[-1]==[10545,4250]
full_lower_plan=ortho_route(new_approach,p_obs,body)
assert full_lower_plan['passes']
found_body=tuple(new_approach[-1]); face_pts=[(face[i],face[j]) for i in (0,2) for j in (1,3)]
worst_to_face=max(math.dist(found_body,q) for q in face_pts)
assert worst_to_face<600
buffer_path=S['plant']['primaryBuffer']['replacementCentrePath']
b_lower=min(rect_distance(span(a,b),face) for a,b in zip(buffer_path,buffer_path[1:]))-S['plant']['primaryBuffer']['handlingRadius']
assert b_lower>0
newUpperPort={'xy':drop,'new_forming_keepout':160,'nominal_slab_penetration_count':1,
 'scope':'Only a formation reservation; actual slab reinforcement/contact/fire-water protection required. No stock model, member schedule or steel/precast proof altered.'}
# Put the pipe out of E-01 entirely: separately formed high east port to one outside service connection.
# Critically do not claim a gravity outlet inside Plant below the existing high external port.
newout=(12000,5505,3000)
route_len=abs(newout[0]-drop[0])+abs(newout[1]-drop[1])
turn_z=newout[2]+abs(newout[0]-drop[0])/run_den
entry_z=newout[2]+route_len/run_den
pipe_route=[(*drop,entry_z),(drop[0],newout[1],turn_z),newout]
assert all(math.isclose(a[2]-b[2],math.dist(a[:2],b[:2])/run_den) for a,b in zip(pipe_route,pipe_route[1:]))
radius=collector['compatibilityRequirements']['maxInstalledLocalEnvelope']/2
assert radius==80
assert entry_z+radius<H['sections']['firstFloorRC']['bottom']
assert newout[2]-radius>heat_max
# The accepted finite segmental-sector method, not an assumed empty historic window bay.
profiles=[p for p in H['archOpeningRegister']['GROUND'] if p['wall']=='outer-east']
def ring_gap(p,Y,Z,r):
  half=p['width']/2; rise=p['head']-p['spring']; R=(half*half+rise*rise)/(2*rise)
  x=Y-p['centre'];y=Z-(p['head']-R); a=math.atan2((R*R-half*half)**.5,half); th=math.atan2(y,x); rr=math.hypot(x,y); t=p['radialRingTrial']
  if a<=th<=math.pi-a:return R-rr-r if rr<R else rr-R-t-r if rr>R+t else -r
  aa=a if th<a else math.pi-a; u=(math.cos(aa),math.sin(aa));b=max(R,min(R+t,x*u[0]+y*u[1]))
  return math.hypot(x-b*u[0],y-b*u[1])-r
faceR=S['eastFoulExit']['faceFlashingTerritory']/2
ring_guards={p['id']:round(ring_gap(p,*newout[1:],faceR),4) for p in profiles}
flashing_sep=math.dist(newout[1:],old_out[1:])-2*faceR
outer_return=dry[3]-newout[1]-faceR
assert min(ring_guards.values())>25 and flashing_sep>25 and outer_return>25
controls_projection=(abs(face[3]-controls[1]) if face[3]<controls[1] else 0)
assert controls_projection>0
late_drop_face=tuple(v + (40 if j%2 else 0) for j,v in enumerate(face))
assert overlaps(late_drop_face,controls)
# This is a geometric operation budget for one hypothetical captured component, not an actual joint.
# The highest standing stage in this declared model leaves 100 mm headroom. A reach to all
# corners of the installed high cassette must not be silently supplied by the plan-only route.
soffit=H['sections']['firstFloorRC']['bottom']; stature=1800; shoulder=1450; headroom=100
highest_stage=soffit-stature-headroom
installed_far_reach=math.hypot(worst_to_face,entry_z+radius-(highest_stage+shoulder))
assert installed_far_reach>600
part_half=radius; part_height=180
part_xy=box_c(*drop,2*part_half,2*part_half)
assert contains(face,part_xy) and not any(overlaps(part_xy,p) for p in (stock,riser,buffer,controls,g_rad))
low_centre=1550; low_part_top=low_centre+part_height/2
part_worst_xy=max(math.dist(found_body,(part_xy[i],part_xy[j])) for i in (0,2) for j in (1,3))
rest_farthest_reach=math.hypot(part_worst_xy,low_part_top-shoulder)
assert rest_farthest_reach<600
shallower_withdrawal_reach=math.hypot(part_worst_xy,low_part_top+100-shoulder)
assert shallower_withdrawal_reach>600
actuator_target=(face[0],face[1],2860)
actuator_direct_reach=math.dist((*found_body,highest_stage+shoulder),actuator_target)
assert actuator_direct_reach<600
renewal={
  'not_physical_proof': True,
  'massOrRatedSupport':'not authored','formedDryDisclosureInStandAloneFace':False,
  'installedFaceFarCornerReachWithStage':rounded(installed_far_reach),
  'standingResearchAssumptions':{'stature':stature,'shoulder':shoulder,'headroom':headroom,'reach':600,'stageMaximum':highest_stage},
  'heldFirstRelease':{'proposedFrontActuator':actuator_target,'reachInDeclaredProxy':rounded(actuator_direct_reach),
    'gate':'Use only if two undisturbed fixed ends and actual axial releases/support/capture are authored. No hidden or blind joint.'},
  'independentlyCapturedBody':{'hypotheticalWidth':160,'hypotheticalHeight':180,'planSweep':part_xy,
    'installedCentreZ':entry_z,'loweredRestCentreZ':low_centre,
    'releasedPartHeadReachFromFloor':rounded(rest_farthest_reach),
    'adverseRest100HigherReach':rounded(shallower_withdrawal_reach),
    'controlsPlanSeparationMin':rect_distance(part_xy,controls),
    'scope':'Only a continuous located clearance envelope. Fall before pipe disconnection, real guide, stage, guards, warm boundary, handling geometry and reversibility all need a real drawn assembly.'}
}

# Outside joining remains a separate operation, not a copy of the existing exit.
outside_axis=(12450,old_out[1])
outside_manhattan=abs(outside_axis[0]-newout[0])+abs(outside_axis[1]-newout[1])
outside_hypothetical_entry_z=newout[2]-outside_manhattan/run_den
old_projected_tail_high_z=old_out[2] # deliberately generous imported upper port, not a known downstream invert
out_test={
 'outsideAxisXY':outside_axis,'conditionalEntryAxisZ':outside_hypothetical_entry_z,
 'relativeToOldExteriorOutletAxisZ':outside_hypothetical_entry_z-old_projected_tail_high_z,
 'two200mmVerticalConnectorsUnqualifiedOverlap':400-(outside_hypothetical_entry_z-old_projected_tail_high_z),
 'scope':'New outlet face separates from the old face; joining outside is not proven. Do not manufacture vertical fitting intervals from port elevations. Require actual external supported junction and maintenance access, or independent renewed branch.'
}
assert out_test['two200mmVerticalConnectorsUnqualifiedOverlap']>0
# Cross-check the outgoing high port's existing finite source guard, not a reused opening.
assert abs(min(ring_gap(p,*old_out[1:],faceR) for p in profiles)-37.8619)<0.001
adverse_out_y=5635
assert dry[3]-adverse_out_y-faceR<0
# B preserves upper plan, moves all outdoor corridor south or north of a protected 600-deep dry host.
# The minimum shift already collides the occupied building; hence more shift toward it doesn't recover it.
passage=rect(h['passage']['outdoor']); ny=passage[3]-passage[1]
dry_strip=(work_drop[1]-body,work_drop[1]+body)
keepout_s=(dry_strip[0]-ny,dry_strip[0]); keepout_n=(dry_strip[1],dry_strip[1]+ny)
north_wall=wall('east-passage-north-weather')['finishedFaces']
rear_w=wall('rear-east')['finishedFaces']
s_plant=length_overlap(keepout_s,(dry[1],dry[3]))
s_buf=length_overlap(keepout_s,(buffer[1],buffer[3]))
n_new=length_overlap(keepout_n,north_wall)
n_rear=length_overlap(keepout_n,rear_w)
assert (s_plant,s_buf,n_new,n_rear)==(470.5,340,519.5,154.5)
assert contains(rect(h['passage']['waterClear']),(*work_drop,*work_drop))
B={'verdict':'reject same-width straight shift of outdoor route with retained lower room/equipment',
  'existingOutdoorCorridor':passage,'dryHostYAssumption':dry_strip,
  'southClosestOuterCorridorY':keepout_s,'southDryPlantLostDepth':s_plant,'southRetainedBufferStationOverlapY':s_buf,
  'northClosestOuterCorridorY':keepout_n,'northWeatherSeparatorOverlapY':n_new,'northRearEastWallOverlapY':n_rear,
  'existingDrainInsidePreservedWaterStrip':contains(rect(h['passage']['waterClear']),(*work_drop,*work_drop)),
  'scope':'Only this simple whole alignment shift is rejected. A new court receiver, weather wall, alternative outfall and support could change the bounds, but not as an unchanged-passage alternative.'}
ans={
 'base':BASE,'sourcePins':PINS,'rBody':body,'occupiedRC':H['sections']['firstFloorRC'],
 'baseline':{'upperTray':old,'originalDrop':work_drop,'oldOutlet':old_out,'throughOutdoor':True},
 'A':{'verdict':'preferred plan comparison only; dry source fit advances, discharge/height and private structure held',
      'upperLayout':layout,'lowerDryRoom':dry,'lowerAccess':full_lower_plan,'lowerBodyRoute':new_approach,'conditionalRenewal':renewal,
      'localFace':face,'bodyToWorstFaceCornerXY':rounded(worst_to_face),'groundControlFaceReserve':controls_projection,
      'bufferRemovalPathNominalPlanReserve':rounded(b_lower),'lowerPort':newUpperPort,
      'groundRoute':pipe_route,'portRunMm':route_len,'candidateNewExteriorPort':newout,'outsideJoinComparison':out_test,
      'newFlashingClearOfOld':rounded(flashing_sep),'minimumOuterArchGap':min(ring_guards.values()),'returnToDryFaceReserve':outer_return,
      'scope':'Candidate new upper dry floor formation and exterior port only; full capped/support/removal approach, exact upper room duties and outside new/retained stack joining are not proven.',
      'adverseNorthPortReturnClearance':dry[3]-adverse_out_y-faceR,'adverseTray40NorthControlsCollision':True},
 'B':B,
 'unchanged':{'oldEastOutlet':old_out,'rearEastApertures':same_cut,'passthrough':passage,'formerPantryCutPreserved':True},
 'selected':False,'repoChanges':False,'constructionAcceptance':False
}
print(json.dumps(ans,indent=2))
