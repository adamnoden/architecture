"""Exact axis-aligned retained Family maintenance-platform screen: standard library, no design edits."""
import json, math, pathlib, subprocess, sys
if not __debug__: raise SystemExit('Assertions must be enabled for this witness')
repo=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
base='6633220f88095bfebe4cd70b3718b2a0951491cb'
path='project/had/studies/water-replan.json'
assert subprocess.check_output(['git','-C',str(repo),'rev-parse',base+':'+path],text=True).strip()=='089f0dac2f2e89272dc2ea85a10c2208f2fd797d'
H=json.loads(subprocess.check_output(['git','-C',str(repo),'show',base+':'+path]))['model']
# Consume the exact A replay rather than a mutable layout from another family.
comparison=json.loads(subprocess.check_output([sys.executable,str(pathlib.Path(__file__).with_name('compare-layouts.py')),str(repo)],text=True))
assert comparison['base']==base and not comparison['selected']
U=comparison['A']['upperLayout']
old=next(f for f in H['architecturalServices']['fanAccess'] if f['id']=='family-bath')
def rect(b): x,y,w,d=b;return (x,y,x+w,y+d)
def pins(a,b): return tuple(max(a[i],b[i]) if i<2 else min(a[i],b[i]) for i in range(4))
def overlaps(a,b):
 c=pins(a,b); return c[0]<c[2] and c[1]<c[3]
def contains(a,b):
 return a[0]<=b[0] and a[1]<=b[1] and a[2]>=b[2] and a[3]>=b[3]
def area(a): return max(0,a[2]-a[0])*max(0,a[3]-a[1])
existing_platform=rect(old['maintenancePlatformPlan'])
w,d=old['maintenancePlatformPlan'][2:]
assert [w,d]==[1100,750]
oldObs={k:rect(H['upperFurniture'][k]) for k in ('family-bath1700','family-WC','family-basin','family-service-cabinet','family-local-soil-column','service-emitter-family-E')}
oldRoom=(9397,3800,11567.5,6400)
assert contains(oldRoom,existing_platform)
assert not any(overlaps(existing_platform,b) for b in oldObs.values())
# The private alcove plus fixed partition forms an L-shaped shared room. Every axis-aligned
# rectangular platform within it is wholly in the west strip or in the full southern strip.
west=(9397,3800,10423.5,6400); south=(9397,3800,11567.5,4956)
obs=[U['family_tub'],U['family_wc'],U['family_basin'],U['family_shallower_face_trial'],U['family_heater_trial']]
assert overlaps(existing_platform,U['new_private_alcove'])
def branch_coords(lo,hi,critical):
 if hi<lo:return []
 q=sorted({lo,hi,*[x for x in critical if lo<=x<=hi]})
 return sorted(set(q+[(a+b)/2 for a,b in zip(q,q[1:])]))
def place(host,width,depth):
 xs=branch_coords(host[0],host[2]-width,[c for o in obs for c in (o[0]-width,o[2])])
 ys=branch_coords(host[1],host[3]-depth,[c for o in obs for c in (o[1]-depth,o[3])])
 feasible=[]
 for x in xs:
  for y in ys:
   box=(x,y,x+width,y+depth)
   if not any(overlaps(box,o) for o in obs): feasible.append(box)
 return {'shape':[width,depth],'host':host,'test_points':len(xs)*len(ys),'any_placement':bool(feasible),'witness':feasible[0] if feasible else None}
results=[place(host,*dim) for host in (west,south) for dim in ((w,d),(d,w))]
# All overlap predicates are constant between these critical coordinates; check event boundaries too.
assert not any(z['any_placement'] for z in results)
synthetic=[place(host,*dim) for host in (west,south) for dim in ((600,750),(750,600))]
assert any(z['any_placement'] for z in synthetic)
pod=rect(old['podPlan']); newPod=rect((9475,5500,old['podPlan'][2],old['podPlan'][3]))
assert overlaps(pod,U['new_private_alcove']) and contains(west,newPod)
outer=old['path'][-1]
assert outer==[12000,5750,6400] and old['ceilingTrapDrainPort']['centre']==[12000,5950,6400]
new_path=[
 [newPod[2],(newPod[1]+newPod[3])/2,outer[2]],
 outer,
]
assert new_path[0][1]==outer[1]
oldrun=sum(math.dist(a,b) for a,b in zip(old['path'],old['path'][1:]))
newrun=math.dist(*new_path)
assert newrun-oldrun==450
r=old['formedWallTerritory']/2
budget_top=old['podZ'][1]-(outer[2]+r)
assert budget_top==10
res={'base':base,'sourceFamilyExhaust':{'path':old['path'],'pod':pod,'platform':existing_platform,'knownPlatformFitsBaseline':True,
 'baselineOverlapWithProposedPrivateAlcoveMm2':area(pins(existing_platform,U['new_private_alcove'])),
 'baselinePodOverlapWithProposedPrivateAlcoveMm2':area(pins(pod,U['new_private_alcove']))},
 'proposedFamilyExhaust':{'podPlanOnly':newPod,'independentDryServiceLine':new_path,
  'outletUnchanged':outer,'itsSeparateCondensateEndpointUnchanged':old['ceilingTrapDrainPort']['centre'],
  'passesRoomHeightOnlyUnderThisSourcePodBudget':budget_top,
  'lengthInsteadOfExisting':[newrun,oldrun],
  'notAAirflowOrSafetyProof':True,
  'scope':'Full Family pod moved west in the shared room. One demountable high crossing of the new private partition only; old shaft/wall undisturbed as assumed. Require local fire/acoustic/enclosure/condensate separation, and no permanent service containment or concealed releasable pipe joint. Outside port geometry unchanged does not make the longer run rated or room-accessible.'},
 'placementTests':results,'smallerPlatformSensitivityNotAReplacement':[z for z in synthetic if z['any_placement']],
 'verdict':'Reject assuming the existing Family extract and its maintenance platform transfer into layout A. Existing outer port location can remain in a plan budget, but no current 1100×750 or rotated dry maintenance station fits. Hold A as a whole replan until a separately accessible Family fan, full withdrawal and actual platform or lower serviced mounting is selected.',
 'limits':'Favourable empty area omits extra door, approach, guard and working reach checks. Only 0/90° rectangle placements of the known swept platform are falsified, not all tools, mountings or equipment. No work on #1702, no physical proof and no accepted design change.'}
print(json.dumps(res,indent=2))
