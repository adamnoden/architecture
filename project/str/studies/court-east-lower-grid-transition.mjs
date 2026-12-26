import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {barPairClearance,barStockClearance,anchorCageCandidateIdentity,anchorCageSourceIdentity} from '../../../compiler/reference-house/structural-court-east-anchor-cage.ts'
import {pathToFileURL} from 'node:url'

// Independent trial for ONE continuous longitudinal bar reservation, not a
// specified grid cage. Preserve west low tie/depressed deck. Source boxes
// and actual trial cage are owned by adjacent receipts.
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k)
const norm=a=>Math.hypot(...a),dist=(a,b)=>norm(sub(a,b)),clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const line=(a,b)=>({kind:'line',a,b})
const arc=(a,b,centre,normal,sweepRad)=>({kind:'arc',a,b,centre,normal,sweepRad})
// Independent chord approximation of curves with certified per-arc sagitta
// (max 0.005 mm) only for the concrete seam envelope; bar stock uses the
// canonical compiler exact cuboidal translation optimizer.
function flatten(seg,limit=.005){
 if(seg.kind==='line')return [{a:seg.a,b:seg.b,error:0}]
 const radius=dist(seg.a,seg.centre),sweep=seg.sweepRad
 if(!(radius>0&&sweep>0))throw Error('Invalid curve')
 const n=mul(seg.normal,1/norm(seg.normal)),u=sub(seg.a,seg.centre),steps=Math.ceil(sweep/(2*Math.acos(1-limit/radius)))
 const at=t=>add(seg.centre,add(add(mul(u,Math.cos(t)),mul(cross(n,u),Math.sin(t))),mul(n,dot(n,u)*(1-Math.cos(t)))))
 if(dist(at(sweep),seg.b)>1e-6)throw Error('Arc endpoint mismatch')
 let prev=seg.a,out=[],err=radius*(1-Math.cos(sweep/steps/2))
 for(let i=1;i<=steps;i++){const b=i===steps?seg.b:at(i*sweep/steps);out.push({a:prev,b,error:err});prev=b}
 return out
}
export function buildTransition(c){
 const {startX,endX,y,zWest,zEast,rampStartX,rampEndX,bendRadius}=c,D=rampEndX-rampStartX,R=bendRadius,dy=(c.yEast??y)-y,dz=zEast-zWest,H=Math.hypot(dy,dz)
 let l=0,h=Math.atan(1/6)
 const rise=t=>D*Math.tan(t)+2*R*(1-1/Math.cos(t))
 if(dz<=0||H>rise(h))throw Error('Transition exceeds inherited 1:6 geometric comparison')
 for(let i=0;i<80;i++){const t=(l+h)/2;if(rise(t)<H)l=t;else h=t}
 const t=(l+h)/2,dx=R*Math.sin(t),dh=R*(1-Math.cos(t))
 const trans=[0,dy/H,dz/H],normal=cross([1,0,0],trans)
 const p=(x,height)=>add([x,y,zWest],mul(trans,height)),a=p(rampStartX,0),b=p(rampStartX+dx,dh),d=p(rampEndX-dx,H-dh),e=p(rampEndX,H)
 return {segments:[line(p(startX,0),a),arc(a,b,p(rampStartX,R),normal,t),line(b,d),arc(d,e,p(rampEndX,H-R),mul(normal,-1),t),line(e,p(endX,H))],slope:Math.tan(t),bendAngleDeg:t*180/Math.PI,lateralShiftMm:dy,verticalRiseMm:dz}
}
export const independentTrial={id:'continuous-H20-grid-elevation-transition',startX:6450,endX:9120,y:8052,zWest:-610.5,zEast:-565,rampStartX:7955,rampEndX:8355,bendRadius:200,diameterMm:20,coverMm:40,barSettingMm:10,formSettingMm:0}
export const trial={...independentTrial,id:'joined-P37-H20-grid-elevation-transition',zWest:-630,rampStartX:7898,rampEndX:8330,coJigP37:true}
// Require the exact stable topology of the selected local cage comparison;
// geometry edits to those identities are supported, deletion/reclassification
// of an obstructing trimmer is not a valid reduced-stock clearance witness.
function validateTransitionTopology(layout){
 const expected=[]
 for(let i=0;i<8;i++){
  expected.push([`P37-H22-${i}`,'starter','P37-cage',22],[`P37-H8-link-${i}`,'hoop','P37-cage',8],[`P30-historical-H22-${i}`,'starter','P30-comparison',22])
 }
 for(const name of ['upper','lower'])expected.push([`P37-H12-cap-${name}`,'chord','P37-cage',12])
 for(const name of ['west','east'])expected.push([`P37-H12-vertical-${name}`,'trimmer','P37-cage',12])
 for(let i=0;i<4;i++)expected.push([`P37-H12-duct-edge-${i}`,'trimmer','P37-cage',12])
 if(layout.schema!=='str-court-east-anchor-cage-layout/1'||layout.bars.length!==expected.length||!expected.every(([id,k,g,d])=>layout.bars.filter(b=>b.id===id&&b.kind===k&&b.groupId===g&&b.diameterMm===d&&b.segments.length).length===1))
  throw Error('Missing or altered selected cage topology')
 if(layout.ring.barHeads.length!==8||!Array.from({length:8},(_,i)=>i).every(i=>layout.ring.barHeads.filter(h=>h.id===`P37-H22-head-${i}`&&h.barId===`P37-H22-${i}`&&h.groupId==='P37-cage').length===1))
  throw Error('Missing selected enlarged starter head topology')
}
export function compileTransition(grid,restraint,layout,c=trial){
 validateTransitionTopology(layout)
 const route=buildTransition(c),segments=route.segments.flatMap(s=>flatten(s)),barRadius=c.diameterMm/2
 const transitionBar={id:c.id,kind:'arm',groupId:c.coJigP37?'P37-cage':'independent-grid-transition',diameterMm:c.diameterMm,segments:route.segments}
 const group=id=>{const g=layout.groups.find(v=>v.id===id);if(!g||g.settingMeaning!=='total-actual-stock-including-fabrication'||![g.settingXYZMm,g.withinGroupRelativeXYZMm].every(v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&n>=0)))throw Error('Unknown or unbound setting group '+id);return g}
 const ownSet=group('P37-cage').settingXYZMm,cubeIndependent=id=>group(id).settingXYZMm.map((v,i)=>v+ownSet[i])
 if(!Number.isFinite(c.barSettingMm)||c.barSettingMm<Math.max(...ownSet))throw Error('Transition cover setting understates actual P37 cage group')
 const relative=id=>c.coJigP37&&id==='P37-cage'?group(id).withinGroupRelativeXYZMm:cubeIndependent(id)
 const cage=layout.bars.map(b=>{const m=relative(b.groupId);return {id:b.id,groupId:b.groupId,requiredRelativeSetoutXYZMm:m,
  nominalSurfaceMm:barPairClearance(transitionBar,b,[0,0,0]),residualMm:barPairClearance(transitionBar,b,m)}})
 const a=layout.anchor
 const boxes=[['plate',a.plateBoxXYZXYZMm,a.groupId],['upper-nut',a.upperNutBoxXYZXYZMm,a.groupId],['lower-nut',a.lowerNutBoxXYZXYZMm,a.groupId],['upper-duct',a.upperDuctBoxXYZXYZMm,a.ductGroupId],['lower-duct',a.lowerDuctBoxXYZXYZMm,a.ductGroupId]]
 for(const head of layout.ring.barHeads??[]){
  const [x,y]=head.xyMm,d=head.diameterMm/2
  boxes.push([head.id,[x-d,y-d,head.zMm[0],x+d,y+d,head.zMm[1]],head.groupId])
 }
 const hardware=boxes.map(([id,b,groupId])=>{const m=relative(groupId);return {id,groupId,requiredRelativeSetoutXYZMm:m,
  nominalSurfaceMm:barStockClearance(transitionBar,b,[0,0,0]),residualMm:barStockClearance(transitionBar,b,m)}})
 const rod={id:'rod-stub',kind:'starter',groupId:a.groupId,diameterMm:a.rodDiameterMm,segments:[line([...a.axisXYMm,a.rodZMm[0]],[...a.axisXYMm,a.rodZMm[1]])]}
 hardware.push({id:rod.id,groupId:a.groupId,requiredRelativeSetoutXYZMm:relative(a.groupId),nominalSurfaceMm:barPairClearance(transitionBar,rod,[0,0,0]),residualMm:barPairClearance(transitionBar,rod,relative(a.groupId))})
 const all=[...cage,...hardware].sort((a,b)=>a.residualMm-b.residualMm)
 const receiver=restraint.checks.receiver,low=grid.crossBeams['low-tie-8050'],rear=grid.crossBeams['rear-E'],p37=grid.heads.find(h=>h.id==='P37')
 const lowY=[low.a[1]-low.width/2,low.a[1]+low.width/2],rearY=[rear.a[1]-rear.width/2-(c.localRearSouthAdditionMm??0),c.localRearNorthFaceMm??rear.a[1]+rear.width/2],p30=grid.heads.find(h=>h.id==='P30')
 const cap0=receiver.existingP30Rect,cap1=receiver.proposedHeadRect
 // Rigorous conservative cover boxes for the complete swept envelope: on
 // each seam, the envelope is contained in both common cross-sections.
 // East seam x=8370 has an envelope extending to x=8310, requiring z>=−570.
 const rad=barRadius+c.coverMm+c.barSettingMm+(c.formSettingMm??0)
 const westReserve=Math.min(c.y-lowY[0],lowY[1]-c.y,c.zWest-low.z[0],low.z[1]-c.zWest,cap0[0]-c.startX)-rad
 const capReserve=Math.min(Math.min(c.y,c.yEast??c.y)-Math.max(cap0[1],cap1[1]),Math.min(cap0[3],cap1[3])-Math.max(c.y,c.yEast??c.y),c.zWest-Math.max(p30.capZ[0],p37.capZ[0]),Math.min(p30.capZ[1],p37.capZ[1])-c.zEast)-rad
 // At any point whose chord capsule extends east of cap, use conservative
 // lower z at the clipped segment endpoint plus its chord sagitta.
 const boundary=cap1[2]-rad
 const seamRange=i=>{
  const intervals=segments.filter(s=>s.b[0]>=boundary).map(s=>{
   const t=s.b[0]===s.a[0]?0:clamp((boundary-s.a[0])/(s.b[0]-s.a[0]))
   const v=s.a[i]+t*(s.b[i]-s.a[i])
   return [Math.min(v,s.b[i])-s.error,Math.max(v,s.b[i])+s.error]
  })
  return [Math.min(...intervals.map(v=>v[0])),Math.max(...intervals.map(v=>v[1]))]
 }
 const seamMin=seamRange(2)[0],seamY=seamRange(1)
 const eastReserve=Math.min(seamY[0]-rearY[0],rearY[1]-seamY[1],seamMin-(rear.z[0]-(c.localRearBottomAdditionMm??0)),rear.z[1]-c.zEast,c.endX-cap1[2])-rad
 const solidRoute=westReserve>=0&&capReserve>=0&&eastReserve>=0&&cap0[2]>=cap1[0]&&low.b[0]>=cap0[0]&&rear.a[0]<=cap1[2]&&c.rampStartX>=cap0[0]+rad&&c.startX>=low.a[0]+rad&&c.endX<=rear.b[0]-rad&&(!(c.localRearSouthAdditionMm||c.localRearBottomAdditionMm)||(c.localRearX0<=cap1[2]-rad&&c.localRearX1>=c.endX+rad))
 // Co-jig trial places the H20 before the cage loops are closed. Lower the
 // entire cage-and-bar assembly together into the open forms, anchor module
 // later. A vertical lowering displaces Z only; its worst possible encounter
 // with P30 straight historical starter axes is bounded from XY projection.
 const sweepP30=layout.bars.filter(b=>b.groupId==='P30-comparison').map(b=>{
  const axis=b.segments[0].a.slice(0,2),extended={...b,segments:[line([...axis,-2000],[...axis,1000])]}
  return {id:b.id,residualMm:barPairClearance(transitionBar,extended,cubeIndependent(b.groupId))}
 }).sort((a,b)=>a.residualMm-b.residualMm)
 const assemblyTrial={order:['shape the H20 transition on the same P37 jig before closing its local loops','locate both fixed R200 transitions and long arms with a common template; gauge crossings at 1 mm maximum relative per axis','lower the preassembled cage+bar within open cap/beam forms; keep H20 above shaft cut-off','place separate anchor module down from above after cage alignment; independent opposition retained','complete the actual P30 cage and retained beam arm bars only after their real inventory and assembly trial are issued'],
  preclosureCoJigRequired:c.coJigP37===true,clearanceAgainstHistoricalP30VerticalSweep:sweepP30,
  aboveShaftCutoffMm:c.zWest-barRadius-p37.capZ[0],noThreadingBentBarThroughClosedHoops:true,
  completeActualAssemblyAndClosureQualified:false}

 return {schema:'str-court-east-grid-transition/1',scope:'one uninterrupted H20 centreline, matching retained concrete and authored trial cage geometry; no actual grid bar inventory, bond, strength or site admission',
  candidate:c,route,assemblyTrial,westLowTie:low,eastRearArm:rear,localRearFormComparison:c.localRearSouthAdditionMm||c.localRearBottomAdditionMm?[c.localRearX0,rearY[0],rear.z[0]-(c.localRearBottomAdditionMm??0),c.localRearX1,rearY[1],rear.z[1]]:null,commonCapsXY:[cap0,cap1],coverEnvelopeRadiusMm:rad,coverReserveMm:{west:westReserve,commonCaps:capReserve,east:eastReserve},eastSeamAdverseCentrelineMinZ:seamMin,eastSeamAdverseCentrelineYRange:seamY,
  westAndEastStraightBeyondCapsMm:[cap0[0]-c.startX,c.endX-cap1[2]],independentCrossingReserve:all,minimum:all[0],
  concreteEnvelopeFits:solidRoute,authoredTrialStockClear:all[0].residualMm>=0,
  fullActualCageAndDevelopmentAccepted:false,structuralAdequacyAccepted:false}
}
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const box=(r,z)=>[r[0],r[1],z[0],r[2],r[3],z[1]]
const insideBox=(b,p)=>[0,1,2].every(i=>p[i]>=b[i]&&p[i]<=b[i+3])
function unchangedGridBoxes(grid,restraint){
 const r=restraint.checks.receiver,out=[]
 for(const [id,g] of Object.entries(grid.girders)){
  const t=id==='court-E'?r.shiftedCourtGirder:g
  const xy=t.axis==='y'?[t.datum-t.width/2,t.extent[0],t.datum+t.width/2,t.extent[1]]:[t.extent[0],t.datum-t.width/2,t.extent[1],t.datum+t.width/2]
  out.push({id,b:box(xy,t.z)})
 }
 for(const [id,g] of Object.entries(grid.crossBeams)){
  const t=id==='court-NE'?r.shiftedCrossBeam:g,w=t.width/2
  const xy=t.a[1]===t.b[1]?[Math.min(t.a[0],t.b[0]),t.a[1]-w,Math.max(t.a[0],t.b[0]),t.a[1]+w]:[t.a[0]-w,Math.min(t.a[1],t.b[1]),t.a[0]+w,Math.max(t.a[1],t.b[1])]
  out.push({id,b:box(xy,t.z)})
 }
 for(const h of grid.heads){const [w,d]=h.capXY,[x,y]=h.id==='P37'?restraint.candidate.receiver.headCentreXYMm:h.xy
  out.push({id:h.id,b:box([x-w/2,y-d/2,x+w/2,y+d/2],h.capZ)})}
 return out
}
function addedUnion(b,stock){
 const clips=stock.map(v=>({id:v.id,b:[...Array.from({length:3},(_,i)=>Math.max(b[i],v.b[i])),...Array.from({length:3},(_,i)=>Math.min(b[i+3],v.b[i+3]))]})).filter(v=>[0,1,2].every(i=>v.b[i+3]>v.b[i]))
 const stations=[0,1,2].map(i=>[...new Set([b[i],b[i+3],...clips.flatMap(v=>[v.b[i],v.b[i+3]])])].sort((x,y)=>x-y))
 let free=0
 for(let i=0;i<stations[0].length-1;i++)for(let j=0;j<stations[1].length-1;j++)for(let k=0;k<stations[2].length-1;k++){
  const a=[stations[0][i],stations[1][j],stations[2][k]],c=[stations[0][i+1],stations[1][j+1],stations[2][k+1]],p=a.map((v,i)=>(v+c[i])/2)
  if(!clips.some(q=>insideBox(q.b,p)))free+=(c[0]-a[0])*(c[1]-a[1])*(c[2]-a[2])
 }
 return {addedM3:free/1e9,overlappingRetainedGridIds:clips.map(v=>v.id)}
}
export function compileLowerTransitionStudy(grid,restraint,layout){
 const selected=compileTransition(grid,restraint,layout),independentSame=compileTransition(grid,restraint,layout,{...trial,id:'independent-same-dogleg',coJigP37:false}),
  earlier=compileTransition(grid,restraint,layout,independentTrial),
  independentForms=compileTransition(grid,restraint,layout,{...trial,id:'independently-set-rear-form',formSettingMm:10}),
  oblique=compileTransition(grid,restraint,layout,{...trial,id:'oblique-independent-cover-trial',zWest:-630,zEast:-556,yEast:8063,rampStartX:7850,rampEndX:8335,formSettingMm:10}),
  changedRear=compileTransition(grid,restraint,layout,{...trial,id:'proposed-local-rear-form-enlargement',formSettingMm:10,localRearSouthAdditionMm:10,localRearBottomAdditionMm:10,localRearNorthFaceMm:8125,localRearX0:8300,localRearX1:9200})
 const stock=unchangedGridBoxes(grid,restraint),b=changedRear.localRearFormComparison,volume=addedUnion(b,stock),belowSlab=addedUnion([b[0],b[1],b[2],b[3],b[4],-380],stock)
 const dry={entireAddedGridStockM3:volume.addedM3,addedGridStockBelowSlabM3:belowSlab.addedM3,overlapsRetainedGrid:volume.overlappingRetainedGridIds,
  anchorAndDuctXGapMm:b[0]-layout.anchor.plateBoxXYZXYZMm[3],newLowestPlaneUnchanged:b[2]>=Math.min(...grid.heads.map(h=>h.capZ[0])),
  topBelowGroundFflMm:0-b[5],warmSlabUnionAndDrySealQualified:false,actualServicesAndHeaveLocalClearancesQualified:false,
  scope:'grid-only common union, no double count of existing spine/P44 concrete, not full slab or concrete quantity; new form entirely below FFL and outside anchor/duct plan, actual dry services/heave/geotechnical implementation held'}
 const requiredControl={selectedComparisonOnly:true,eastCentrelineYToSouthFaceMm:selected.eastSeamAdverseCentrelineYRange[0]-(selected.eastRearArm.a[1]-selected.eastRearArm.width/2),
  eastCentrelineZToBottomFaceMm:selected.eastSeamAdverseCentrelineMinZ-selected.eastRearArm.z[0],
  relativeFormAndBarToleranceMm:10,formAndCageGaugeRequired:'measure actual bar axis to common south/bottom forms over the complete crossing, and reject if bars shifted toward either face by more than 10 mm relative; not an independent form allowance or specified spacer product',
  actualGaugeAndFixtureAdmission:false}
 return {schema:'str-court-east-grid-transition-study/1',source:{gridIdentity:digest(grid),restraintIdentity:digest(restraint),layoutIdentity:digest(layout)},selected,requiredControl,
  adverse:{independentSamePath:independentSame,earlierIndependentElevation:earlier,independentForms,obliqueIndependentCover:oblique},proposedLocalRearForm:{comparison:changedRear,dryStock:dry,adopted:false},
  holds:['co-jig a new H20 geometric reservation only; actual retained beam/cap/slab bar inventory is unbound','straight continuation 750 is comparative space only, not development resistance','actual loop fabrication/closure, placement and tension anchorage must be qualified','no concrete, steel, site or member strength inferred']}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const grid=read('current-house-grid.json'),restraint=read('court-east-restraint-replay.json'),layout=read('court-east-anchor-cage-layout.json'),cage=read('court-east-anchor-cage-replay.json')
 if(anchorCageCandidateIdentity(cage.candidate)!==cage.revision||anchorCageSourceIdentity(cage.source)!==cage.candidate.sourceIdentity||
  digest(cage.candidate.layout)!==digest(layout)||cage.source.priorRestraintIdentity!==anchorCageSourceIdentity(restraint)||!cage.checks.geometry.localGeometryComparison||
  digest(grid.heads)!==digest(restraint.source.lower.heads))throw Error('Stale or unvalidated selected cage/grid identity')
 const q=compileLowerTransitionStudy(grid,restraint,layout),bytes=JSON.stringify(q,null,2)+'\n',out=new URL('court-east-lower-grid-transition-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw Error('Stale grid transition replay')}
 else process.stdout.write(bytes)
}
