// Source-bound south-window comparison, not a new opening or accepted interface.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {finiteBends} from './incoming-water-geometry.mjs'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap,compareUtilityRemoval} from './wet-terminal-assembly.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fmt=v=>+v.toFixed(6)
const pin={
 wet:['project/had/studies/wet-terminal-result.json','eddf2d3e5fc43bc7b656e3bb632000341e245188'],
 underSill:['project/had/studies/south-inlet-under-sill.json','42d8c81826b036a68e8a03aa6e3e1e7f33a1deb9'],
 underSillMethod:['project/had/studies/south-inlet-under-sill.mjs','fdfd1a3469a9e3071b142d506e2c85767435049c'],
 wetBox:['project/had/studies/south-inlet-wet-box.json','0fd78b5fd807351913fdb1333f6ecb4d667025e2'],
 utilityInlet:['project/had/studies/south-utility-inlet.json','4577b705131feaf2e895bb981238a85e835e2a5d'],
 relief:['project/had/studies/south-inlet-relief.json','ac660745da4eb1272c26b1a7de9bf17f42383eb8'],
 corner:['project/str/studies/house-corner-rewind.json','2a3f6ccb0f869c0ab860ba7846bbdbe2613ee640'],
 floorPortal:['project/str/studies/floor-portal-interface-review.json','ad8aac21e936f0199b331c3bd886c8bb41f30ee3'],
 occupied:['project/had/studies/current-house-services.json','a6bd16642da10406f74bbd0d4cabb8224525a60b'],
 selectedHouse:['project/had/studies/water-replan.json','089f0dac2f2e89272dc2ea85a10c2208f2fd797d'],
 material:['project/mat/studies/whole-house-service-baseline.json','049161ebac29b24e0acc7d8085302fca906fe9d2'],
 wide:['project/had/studies/utility-wide-capture.json','999fe25948911c6325590186db1e94f884d44ae2'],
 finite:['project/had/studies/incoming-water-geometry.mjs','ed658b7df0edf5d8e6d1826d32730a14b00199c7'],
 path:['project/had/studies/service-interface-geometry.mjs','0d5383132ae49bd1323492ae5eaa7337319c68f2'],
 assembly:['project/had/studies/wet-terminal-assembly.mjs','840435042972c53c2b38ea51ba600c945feb04d0'],
}
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const entries=Object.entries(pin), min=a=>Math.min(...a)
const ids=['dhw-hot','dhw-return','heating-flow','heating-return']
const materialKeys=['hot22','return15','heat32','heat32']
export const wetSouthEntrySettings={settingEach:10,targetReserve:15,portZ:2465,transitionY:-200,selectedPitch:[160,210,160],equalPitch:210,
 bendRadius:75,bendStepDeg:3,earlyRiseTopZ:3004,localEndY:2300,straightEndY:4000,
 actual:{southCassetteAndFrame:null,sleeveAndThermalTransition:null,structuralHostAndWeather:null,actualFittedJointsAndTool:null,
  utilityAndPlantCutover:null,actualRouteAndSupports:null,sourcePressureAndInventory:null,actualGradeAndIndependentReceiving:null}}
export function readWetSouthEntrySources(workdir=root){
 const data={}
 for(const [name,[path,expected]] of entries){const b=readFileSync(resolve(workdir,path));assert.equal(blob(b),expected,`South-entry source drift: ${path}`);if(path.endsWith('.json'))data[name]=JSON.parse(b)}
 const {wet,underSill,wetBox,utilityInlet,corner,floorPortal,occupied,selectedHouse,material,wide}=data
 const opening=corner.changes.find(o=>o.level==='GROUND'&&o.side==='outer-south'&&o.id==='south-window-4')
 const before=selectedHouse.model.archOpeningRegister.GROUND.find(o=>o.id===opening.id&&o.wall===opening.side)
 const jambs=floorPortal.geometry.occurrences.filter(r=>r.face==='outer-south'&&r.opening===opening.id)
 const actualJamb=[Math.min(...jambs.map(r=>r.jambPmm[1])),Math.max(...jambs.map(r=>r.jambPmm[0]))]
 assert.deepEqual(opening.clear,actualJamb);assert.deepEqual(opening.clear,underSill.sillBay)
 assert.deepEqual(opening.clear,utilityInlet.walls.southWindow)
 assert.equal(opening.sill,underSill.sillZ);assert.equal(opening.head,before.head);assert.equal(before.centre,opening.old)
 assert.equal(opening.clear[1]-opening.clear[0],before.width)
 assert.deepEqual(underSill.branches.map(b=>b.bores[0].outer),wet.constraints.sourceTopology.existingHousePressureAxes)
 assert.deepEqual(wet.source.wideCapture.package,wide.package);assert.deepEqual(wet.source.wideCapture.stages,wide.stages)
 assert.deepEqual(wet.source.material.pipeInsulation,material.pipeInsulation)
 assert.equal(wet.source.occupied.id,occupied.selectedServiceInterfaces.id)
 assert.equal(wet.physicalAcceptance,false);assert.equal(wet.completeRouteProved,false);assert.equal(wet.constraints.sourceTopology.selectedInterbuildingWetLegs,4)
 assert.equal(underSill.supportedOutdoorAndIndoorClosureQualified,false);assert.equal(wetBox.adjoiningConstructionAndInstalledFaultEvidenceQualified,false)
 for(const a of wetBox.branches){const b=underSill.branches.find(q=>q.id===a.id);assert.deepEqual(a.case.plan,b.chamber);assert.deepEqual(a.case.exteriorReceiver,b.reliefReceiver)}
 const source=Object.fromEntries(entries.map(([name,[path,blob]])=>[name,{path,blob}]))
 return {...data,source,opening:{...opening,spring:before.spring,ring:before.radialRingTrial,priorCentre:before.centre},
  scope:'Actual selected rough opening and retained wet/occupied source, not an approved new south cassette.'}
}
// Native finite capsule and AABB geometry; the new work only compares source
// reservations. No fabricated opening, full tool sweep or site is admitted.
function pair(a,b){return fmt(pathSeparation(a.points,b.points)-a.radius-b.radius-a.sagitta-b.sagitta)}
function line(id,points,radius){return {id,points,radius,sagitta:0}}
function rounded(id,vertices,radius,bend,step){const c=finiteBends(vertices,bend,step);return {id,points:c.path,radius,sagitta:c.hausdorffError,vertices,bends:c.bends}}
function marginBox(r,b){return fmt(tubeBoxGap(r.points,b,r.radius+r.sagitta))}
function archEdgeDistance(x,z,o){
 const [left,right]=o.clear,c=o.new,rise=o.head-o.spring,span=right-left,R=span*span/(8*rise)+rise/2,cz=o.head-R
 const dx=x-c,dz=z-cz,angle=Math.atan2(dz,dx),alpha=Math.atan2(o.spring-cz,span/2)
 // Jamb segments end at spring; the crown is the finite circular arc.
 const jamb=xx=>Math.hypot(x-xx,Math.max(o.sill-z,0,z-o.spring))
 const arc=angle>=alpha&&angle<=Math.PI-alpha?R-Math.hypot(dx,dz):Math.min(Math.hypot(x-left,z-o.spring),Math.hypot(x-right,z-o.spring))
 const sill=Math.hypot(z-o.sill,Math.max(left-x,0,x-right))
 // Outside the finite rough jamb/sill/head rectangle is always negative.
 if(x<left||x>right||z<o.sill||z>o.head)return -Math.max(left-x,x-right,o.sill-z,z-o.head)
 return Math.min(sill,jamb(left),jamb(right),arc)
}
// The rough arch and a convex positive-offset polygon are convex. If all
// vertices are inside the eroded aperture, all its edges are inside too.
// Sleeve gaps are finite segment distances, not bounding rectangles.
function polygonStudy(vertices,ports,effective,opening,set,target){
 const edges=vertices.map((a,i)=>[a,vertices[(i+1)%vertices.length]])
 const d=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)}
 const crosses=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
 assert(edges.every(([a,b])=>vertices.every(p=>crosses(a,b,p)>=0)),'Convex counter-clockwise panel only')
 const corners=vertices.map(([x,z])=>({point:[x,z],roughReserveAfterFrameSettingMm:fmt(archEdgeDistance(x,z,opening)-set)}))
 const sleeveGaps=ports.map((p,i)=>{const q=[p.xMm,p.zMm],inside=edges.every(([a,b])=>crosses(a,b,q)>=0);return {id:p.id,reserveAfterIndependentPanelSettingMm:fmt((inside?1:-1)*min(edges.map(([a,b])=>d(q,a,b)))-effective[i]-set)}})
 const minimumCornerMm=min(corners.map(c=>c.roughReserveAfterFrameSettingMm)),minimumSleeveEdgeMm=min(sleeveGaps.map(c=>c.reserveAfterIndependentPanelSettingMm))
 return {verticesXZ:vertices,corners,sleeveGaps,minimumCornerMm,minimumSleeveEdgeMm,localConvexEnvelopeComparisonMeets15:minimumCornerMm>=target&&minimumSleeveEdgeMm>=target,actualFrameAndWeatherSeal:null,qualified:false}
}
const rectangleVertices=([x,z,w,h])=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]]
// Positions are ordered from east to west to match the four service duties.
function rowCentres(pitches,c){const span=pitches.reduce((a,b)=>a+b,0),first=c+span/2;return [first,first-pitches[0],first-pitches[0]-pitches[1],first-span]}
function partitionComparison(routes,wall,ceiling,arch){
 const [south,north]=wall.finishedFaces,[lo,hi]=wall.holes[0]
 const boxes=[[wall.a[0],south,0,lo-wall.a[0],north-south,ceiling],[hi,south,0,wall.b[0]-hi,north-south,ceiling]]
 // Keep raw aperture and finite solid jambs. Finished intrados/door leaf
 // dimensions are not substituted where not evidenced by this source.
 const crosses=routes.map(r=>{
  const at=(south+north)/2,segment=r.points.slice(1).map((q,i)=>[r.points[i],q]).find(([a,b])=>(a[1]<=at&&b[1]>=at)||(b[1]<=at&&a[1]>=at))
  assert(segment&&segment[0][1]!==segment[1][1],'No finite wall-crossing axis')
  const [a,b]=segment,t=(at-a[1])/(b[1]-a[1]),x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2])
  const raw=Math.min(x-lo,hi-x)-r.radius-r.sagitta
  const finished=arch?Math.min(raw,archEdgeDistance(x,z,{clear:[lo,hi],new:(lo+hi)/2,sill:0,spring:arch.spring,head:arch.head})-r.radius-r.sagitta)-arch.actualRadialFinish:null
  return {id:r.id,centreMm:[x,at,z],rawJambMarginMm:fmt(raw),finishedPlantArchMarginMm:finished===null?null:fmt(finished),actualDoorAndPersonEnvelopeClear:null}
 })
 return {id:wall.id,rawX:[lo,hi],finishedWallY:wall.finishedFaces,actualFittedDoorAndHeader:null,
  actualArch:arch??null,rawJambComparisons:routes.map(r=>({id:r.id,solidJambReserveMm:min(boxes.map(b=>marginBox(r,b)))})),
  crosses,
  existingHoleNotNewPenetration:true,qualified:false}
}
export function compareWetSouthEntry(b=readWetSouthEntrySources(),s=wetSouthEntrySettings){
 const {wet,underSill,wetBox,utilityInlet,occupied,selectedHouse,material,wide,opening}=b
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetSouthEntrySettings.actual).sort());assert(Object.values(s.actual).every(v=>v===null),'Actual south-entry evidence cannot be invented')
 assert(s.settingEach>=0&&s.targetReserve>0&&s.portZ>opening.sill&&s.portZ<opening.head&&s.transitionY<-90)
 assert.equal(s.selectedPitch.length,3);assert(s.selectedPitch.every(v=>v>0));assert(s.equalPitch>0)
 const set=s.settingEach,target=s.targetReserve,rawSleeve=wet.fan.frame.sleeveDiameterMm,innerY=utilityInlet.walls.innerFaceY
 const pipeOD=materialKeys.map(k=>material.pipeInsulation.pipeBodiesAndInsulatedOD[k]),pipeR=pipeOD.map(d=>d/2+set),exteriorOD=wet.fan.settings.exteriorOD
 const originalCold=underSill.branches.map(c=>rounded(c.id,c.coordinates,material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+set,75,1))
 const originalHot=wet.source.retained.paths.map(c=>line(c.id,c.pointsMm,c.radiusWithSupportsMm))
 const existingCold={bores:underSill.branches.flatMap(c=>c.bores.map((r,i)=>({...r,id:c.id+'/'+['pressure','relief'][i]}))),
  paths:underSill.branches.map(c=>({id:c.id,coordinates:c.coordinates})),receivers:underSill.branches.map(c=>({id:c.id,...c.reliefReceiver})),
  chambers:wetBox.branches.map(c=>({id:c.id,plan:c.case.plan,roofZ:c.case.roofZ,access:c.access,vent:c.vent})),
  maximumFixedWeatherHousingZ:underSill.receivers.maximumFixedWeatherHousingZ,utilityPurge:underSill.utilityPurge,
  independentCuts:wet.constraints.sourceTopology.independentHouseIndoorCutsRequired,physicalClosureQualified:false}
 const ventPaths=wetBox.branches.map(c=>({id:c.id+'/vent',outer:c.vent.outer,inner:c.vent.inner,radius:c.vent.formedDiameterMM/2}))
 const coldBores=[...existingCold.bores,...ventPaths]
 const utilityWalls=wet.source.geometry.groundWalls.filter(w=>['utility-north','plant-intermediate-arch'].includes(w.id))
 assert.equal(utilityWalls.length,2);assert(utilityWalls.every(w=>w.holes.length===1))
 const h=occupied.utility,retainedBoxes=[...wet.source.retained.boxes,
  {id:'actual-PV-inverter',boxMm:[h.PVinverter[0],h.PVinverter[1],h.PVinverterLocalZ[0],h.PVinverter[2],h.PVinverter[3],h.PVinverterLocalZ[1]-h.PVinverterLocalZ[0]]},
  ...[['PV-working',h.PVworkingField],['electrical-working',h.electricalWorkingField]].map(([id,p])=>({id,boxMm:[p[0],p[1],0,p[2],p[3],2800]}))]
 const arch=selectedHouse.model.internalArchControls,ceiling=wet.source.geometry.firstRCUnderside
 assert.equal(ceiling,arch.upperRCUnderside)
 const portCase=(name,xs,sleeves,zs=ids.map(()=>s.portZ),twoByTwo=false)=>{
  const routePorts=ids.map((id,i)=>({id,xMm:xs[i],zMm:zs[i]})),sleeveR=sleeves.map(d=>d/2+set)
  const openingReserves=routePorts.map((p,i)=>({id:p.id,rawOpeningBoundaryReserveMm:fmt(archEdgeDistance(p.xMm,p.zMm,opening)-sleeveR[i]),
    afterAdditionalFrameSettingMm:fmt(archEdgeDistance(p.xMm,p.zMm,opening)-sleeveR[i]-set),
    clearToSillMm:fmt(p.zMm-opening.sill-sleeveR[i]-set)}))
  const band=[Math.min(...xs.map((x,i)=>x-sleeveR[i]-target)),Math.max(...xs.map((x,i)=>x+sleeveR[i]+target))]
  const pairRows=routePorts.flatMap((p,i)=>routePorts.slice(i+1).map((q,j)=>({a:p.id,b:q.id,sleeveEnvelopeGapMm:fmt(Math.hypot(p.xMm-q.xMm,p.zMm-q.zMm)-sleeveR[i]-sleeveR[i+j+1])})))
  const boreMargins=routePorts.flatMap((p,i)=>coldBores.map(c=>({id:p.id,retained:c.id,reserveMm:pair(line(p.id,[[p.xMm,-90,p.zMm],[p.xMm,innerY,p.zMm]],sleeveR[i]),line(c.id,[c.outer,c.inner],c.radius+set))})))
  const pipeSleeveMargins=routePorts.map((p,i)=>({id:p.id,rawSleeveDiameterMm:sleeves[i],retainedInternalODMm:pipeOD[i],
    afterIndependentPipeAndSleeveSettingsMm:fmt(sleeves[i]/2-pipeR[i]-set),afterIndependentExteriorSettingsMm:fmt(sleeves[i]/2-exteriorOD/2-2*set),actualTransition:null}))
  const direct=routePorts.map((p,i)=>line(p.id,[[p.xMm,s.transitionY,p.zMm],[p.xMm,s.straightEndY,p.zMm]],pipeR[i]))
  const early=routePorts.map((p,i)=>{
   // Start the bend after the inside wall face by its whole capsule radius
   // and target; long vertical lift is wholly a different local comparator.
   const riseY=Math.ceil(innerY+pipeR[i]+target+s.bendRadius)+(twoByTwo&&i%2===1?220:0)
   const riseZ=twoByTwo&&i%2===1?s.earlyRiseTopZ-220:s.earlyRiseTopZ
   return rounded(p.id,[[p.xMm,s.transitionY,p.zMm],[p.xMm,riseY,p.zMm],[p.xMm,riseY,riseZ],[p.xMm,s.localEndY,riseZ]],pipeR[i],s.bendRadius,s.bendStepDeg)
  })
  // Actually traverse both retained wall slabs in their existing raw holes;
  // no new bore, opening widening, or credit for the fitted door/person.
  const targetX=twoByTwo?[10760,10760,10420,10420]:[10840,10690,10540,10390]
  const turnY=twoByTwo?[800,800,1100,1100]:[800,1050,1300,1550]
  const partitionDirected=routePorts.map((p,i)=>rounded(p.id,[[p.xMm,s.transitionY,p.zMm],[p.xMm,turnY[i],p.zMm],
   [targetX[i],turnY[i],p.zMm],[targetX[i],s.straightEndY,p.zMm]],pipeR[i],s.bendRadius,s.bendStepDeg))
  const routeTests=(routes)=>{
   const retained=routes.flatMap(r=>[...originalCold,...originalHot].map(c=>({route:r.id,retained:c.id,reserveMm:pair(r,c)})))
   const boxes=routes.flatMap(r=>retainedBoxes.map(c=>({route:r.id,retained:c.id,reserveMm:marginBox(r,c.boxMm)})))
   const sibling=routes.flatMap((r,i)=>routes.slice(i+1).map(o=>({a:r.id,b:o.id,reserveMm:pair(r,o)})))
   const removal=compareUtilityRemoval(wide,routes.map(r=>({id:r.id,points:r.points,radius:r.radius+r.sagitta})))
   return {routes,retained,boxes,sibling,minimumRetainedMm:min(retained.map(c=>c.reserveMm)),minimumBoxMm:min(boxes.map(c=>c.reserveMm)),
    minimumSiblingMm:min(sibling.map(c=>c.reserveMm)),minimumRCUndersideMm:min(routes.map(r=>fmt(ceiling-Math.max(...r.points.map(p=>p[2]))-r.radius-r.sagitta))),
    utilityRemoval:removal,continuousFittedRouteQualified:false}
  }
  return {name,routePorts,transitionY:s.transitionY,actualTransition:null,rawSleevesMm:sleeves,band,bandWidthMm:fmt(band[1]-band[0]),
   openingReserves,pairRows,boreMargins,pipeSleeveMargins,minimumOpeningReserveMm:min(openingReserves.map(r=>r.afterAdditionalFrameSettingMm)),
   minimumBoreMarginMm:min(boreMargins.map(r=>r.reserveMm)),minimumSleevePairMm:min(pairRows.map(r=>r.sleeveEnvelopeGapMm)),
   rawOpeningComparisonMeets15:openingReserves.every(r=>r.afterAdditionalFrameSettingMm>=target)&&pairRows.every(r=>r.sleeveEnvelopeGapMm>=target),
   direct:{...routeTests(direct),partitions:utilityWalls.map(w=>partitionComparison(direct,w,ceiling,w.id==='plant-intermediate-arch'?{...arch.plant,spring:arch.spring,head:arch.head,actualRadialFinish:arch.actualRadialFinish}:null))},
   earlyRise:{...routeTests(early),terminatesBeforeUtilityNorthWall:true,remainingNewTurnAndPartitionRoute:null},
   partitionDirected:{...routeTests(partitionDirected),targetX,turnY,partitions:utilityWalls.map(w=>partitionComparison(partitionDirected,w,ceiling,w.id==='plant-intermediate-arch'?{...arch.plant,spring:arch.spring,head:arch.head,actualRadialFinish:arch.actualRadialFinish}:null)),
    actualFittedTrunkConnection:null,actualFittedDoorAndWorkingEnvelope:null},actualOpeningAndRouteQualified:false}
 }
 const selected=portCase('Historical raw four-sleeve pitch',rowCentres(s.selectedPitch,opening.new),ids.map(()=>rawSleeve))
 const equalPitch=portCase('Equal wider pitch, raw sleeves unchanged',rowCentres([s.equalPitch,s.equalPitch,s.equalPitch],opening.new),ids.map(()=>rawSleeve))
 const mixedSleeves=pipeOD.map(d=>d+2*(2*set+target)),effective=mixedSleeves.map(d=>d/2+set)
 const mixedPitches=effective.slice(1).map((r,i)=>Math.ceil(r+effective[i]+target))
 const mixed=portCase('Minimum integer mixed internal sleeve row, material and thermal transition held',rowCentres(mixedPitches,opening.new),mixedSleeves)
 const westEqual=portCase('Westmost equal-210 row at 15 mm raw jamb target with two settings',rowCentres([s.equalPitch,s.equalPitch,s.equalPitch],opening.clear[0]+rawSleeve/2+2*set+target+1.5*s.equalPitch),ids.map(()=>rawSleeve))
 const panel=[opening.clear[0]+2*set+target,1625,690,470]
 const twoByTwo=portCase('Distinct 2×2 lower opaque panel, mixed internal sleeves', [9780,9780,9560,9560],mixedSleeves,[1970,1750,1970,1750],true)
 const panelMargins=twoByTwo.routePorts.map((p,i)=>({id:p.id,reserveMm:fmt(Math.min(p.xMm-panel[0],panel[0]+panel[2]-p.xMm,p.zMm-panel[1],panel[1]+panel[3]-p.zMm)-effective[i])}))
 const staggeredPanel=[opening.clear[0]+2*set+target,2100,690,550]
 const staggered=portCase('Distinct four-axis alternating-height opaque panel, mixed internal sleeves', [9950,9820,9690,9560],mixedSleeves,[2500,2290,2500,2290])
 const staggeredPanelMargins=staggered.routePorts.map((p,i)=>({id:p.id,reserveMm:fmt(Math.min(p.xMm-staggeredPanel[0],staggeredPanel[0]+staggeredPanel[2]-p.xMm,p.zMm-staggeredPanel[1],staggeredPanel[1]+staggeredPanel[3]-p.zMm)-effective[i])}))
 const wing=utilityInlet.walls,rawJambWidth=opening.clear[1]-opening.clear[0]
 const rawOneSettingBand=selected.bandWidthMm,fullExteriorBoreMm=exteriorOD+2*(2*set+target)
 return {schema:'had-wet-south-entry/1',units:'mm',settings:s,source:b.source,actualWindow:{...opening,rawJambWidth,
  southFaceY:[-90,innerY],rawOpeningOnly:true,actualFittedWindowRenewal:null,requiresNewOpaqueCassetteAndOwnerReview:true},
  existingCold,cornerWing:{startX:wing.cornerStartX,eastEndY:wing.cornerEndY,verticalZ:wing.cornerVerticalZ,piles:wing.cornerPiles,
   unboundSolidEastOfWindowMm:[opening.clear[1],wing.cornerStartX],new111xxPenetrationIntersectsRetainedCorner:true,actualNewStructuralPenetration:null},
  selected,equalPitch,mixed,westEqual,twoByTwo:{...twoByTwo,panelXZ:panel,panelMargins,panelWidthMm:panel[2],
   minimumPanelReserveMm:min(panelMargins.map(p=>p.reserveMm)),actualDaylightAndOperability:null,
   rectangularPanel:polygonStudy(rectangleVertices(panel),twoByTwo.routePorts,effective,opening,set,target),
   scope:'Separate low panel sensitivity using actual rough opening, not an adopted loss of glazing. Two vertical tiers cannot share a coincident rising leg or pass through retained working fields.'},
  staggered:{...staggered,panelXZ:staggeredPanel,panelMargins:staggeredPanelMargins,panelWidthMm:staggeredPanel[2],
   minimumPanelReserveMm:min(staggeredPanelMargins.map(p=>p.reserveMm)),actualDaylightAndOperability:null,
   rectangularPanel:polygonStudy(rectangleVertices(staggeredPanel),staggered.routePorts,effective,opening,set,target),
   facetedPanel:polygonStudy([[9435,2100],[10125,2100],[10125,2550],[10045,2630],[9530,2630],[9435,2550]],staggered.routePorts,effective,opening,set,target),
   scope:'Distinct X axes separate vertical lifts; alternating height is an independent comparison only. The failed rectangular bounding panel and distinct faceted comparison are both retained; actual glazing and closure are held.'},
  minimumBand:{rawOneSettingBandMm:rawOneSettingBand,additionalFrameSettingBandMm:rawOneSettingBand+2*set,
   mixedPipeSleeveDiametersMm:mixedSleeves,mixedMinimumIntegerPitchMm:mixedPitches,mixedBandWidthMm:mixed.bandWidthMm,fullExteriorBoreMm,
   scope:'Geometric necessary comparisons, not sufficient frame web or rated sleeve sizes. Complete thermal transition/closure before entering an internal bore is required.'},
  actual:s.actual,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false}
}
