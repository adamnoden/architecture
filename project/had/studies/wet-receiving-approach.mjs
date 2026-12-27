// G113 access topology and full gauge/receiving comparison against exact G112.
// The 125 mm east jamb move is an unadopted geometry comparison only.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {finiteBends} from './incoming-water-geometry.mjs'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'
const f=n=>+n.toFixed(6),min=a=>Math.min(...a),rad=t=>t.radius+t.sagitta
const planar=p=>[p[0],p[1],0],planBox=(p,z=0,h=3170)=>[p[0],p[1],z,p[2],p[3],h]
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const originalBlob='f8fb443c3c24e3ad1508d495600f65c7904c8771'
const setting=10,target=15
const actorRadius=325+setting,requiredRadius=actorRadius+target,bodyTop=2300
export const wetReceivingApproachSettings={eastRawJamb:11050,actual:{masonryAndLoadPath:null,doorSetsAndFire:null,fullFittedTransferAndHandles:null,qualifiedDryEscape:null,actualColdAndPressureModification:null,independentReceivingAndSupport:null,retirementAndCommissioning:null,independentSiteAndGrade:null}}
// Clip source finite pipe sections to the complete possible vertical encounter
// range before comparing the moving body plan. Conservatively include corners.
function clippedPipePlan(pipe,bodyHeight){
 const p=pipe.points,h=rad(pipe),lo=-h,hi=bodyHeight+h,out=[]
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],dz=b[2]-a[2];let u=0,v=1
  if(dz===0){if(a[2]<lo||a[2]>hi)continue}
  else{u=Math.max(0,Math.min((lo-a[2])/dz,(hi-a[2])/dz));v=Math.min(1,Math.max((lo-a[2])/dz,(hi-a[2])/dz));if(u>v)continue}
  const lerp=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,0]
  out.push([lerp(u),lerp(v)])
 }
 return out
}
function movingBodyPath(path,pipes,boxes){
 const q=path.map(planar)
 const pipeRows=pipes.map(p=>{
  const segs=clippedPipePlan(p,bodyTop)
  return{id:p.id,reserveMm:segs.length?f(min(segs.map(v=>pathSeparation(q,v)))-rad(p)-actorRadius):null,
   scope:'Conservative projected encounter within body head region incl radius; no actual handling or fittings'}
 })
 const boxRows=boxes.filter(v=>v.box[2]<bodyTop&&v.box[2]+v.box[5]>0).map(v=>({id:v.id,reserveMm:f(tubeBoxGap(q,planBox([v.box[0],v.box[1],v.box[3],v.box[4]],-1,2),actorRadius))}))
 return{path,pipeRows,boxRows,minimumPipeMm:min(pipeRows.flatMap(r=>r.reserveMm===null?[]:[r.reserveMm])),minimumBoxMm:min(boxRows.map(r=>r.reserveMm))}
}
function translatedSweep(a,b){
 assert.deepEqual(a.slice(3),b.slice(3));assert(a.slice(0,3).filter((v,j)=>v!==b[j]).length<=1,'Separate captured translations only')
 return a.slice(0,3).map((v,j)=>Math.min(v,b[j])).concat(a.slice(3).map((v,j)=>v+Math.abs(a[j]-b[j])))
}
function sweepRows(sweep,pipes,boxes){
 return [...pipes.map(p=>({id:p.id,reserveMm:f(tubeBoxGap(p.points,sweep,rad(p)))})),...boxes.map(q=>({id:q.id,reserveMm:f(boxGap(sweep,q.box))}))]
}
export function compareWetReceivingApproach(g112,settings=wetReceivingApproachSettings){
 assert.equal(blob(Buffer.from(JSON.stringify(g112)+'\n')),originalBlob,'Exact G112 receipt required')
 settings={...wetReceivingApproachSettings,...settings,actual:{...wetReceivingApproachSettings.actual,...settings.actual}}
 assert.deepEqual(Object.keys(settings.actual).sort(),Object.keys(wetReceivingApproachSettings.actual).sort());assert(Object.values(settings.actual).every(v=>v===null),'No actual access/fitting evidence')
 const s=bindWetHouseSources().source,g=s.wet.source.geometry,t=g112.trunk,room=t.rack.room,placed=t.rack.southAisle,arch=s.selectedHouse.model.internalArchControls,
  sp=g.plantReferenceDoor,wall=g.groundWalls.find(v=>v.id==='plant-intermediate-arch'),[oldLo,oldHi]=wall.holes[0]
 assert.deepEqual(placed.rack,[9960,3905.9,1130,1758]);assert.deepEqual(placed.aisle,[9960,3905.9,1130,700]);assert.deepEqual([oldLo,oldHi],[9650,10925])
 const rawEast=settings.eastRawJamb;assert(rawEast>oldLo&&rawEast<g.wallX[0])
 const cold=s.underSill.branches.map(c=>{const p=finiteBends(c.coordinates,75,1);return{id:'retained-cold/'+c.id,vertices:c.coordinates,points:p.path,radius:s.material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+setting,sagitta:p.hausdorffError}})
 const c=cold.find(v=>v.id==='retained-cold/plant'),cross=c.vertices.find(p=>p[0]===10245&&p[1]===3370)
 assert.deepEqual(cross,[10245,3370,2260])
 const eLo=oldLo+arch.actualRadialFinish,eHi=rawEast-arch.actualRadialFinish,westClear=cross[0]-rad(c)-eLo,eastClear=eHi-cross[0]-rad(c)
 const eastCentreInterval=[cross[0]+rad(c)+requiredRadius,eHi-requiredRadius],eastCentreX=(eastCentreInterval[0]+eastCentreInterval[1])/2,yDoor=(sp.effectiveOpenClearY[0]+sp.effectiveOpenClearY[1])/2,aisleY=placed.aisle[1]+350
 // Exact source horizontal cold straight after finite R75 shoulders, and
 // separating continuous curved connection to north run crossing arch wall.
 const straight=c.points.filter(p=>p[1]===3370&&p[2]===2260)
 const straightX=[min(straight.map(p=>p[0])),Math.max(...straight.map(p=>p[0]))]
 assert.deepEqual(straightX,[10320,11310]);assert(c.points.some(p=>p[0]===10245&&p[1]<3700&&p[1]>3370&&p[2]===2260));assert(c.points.some(p=>p[0]===10245&&p[1]>3700&&p[2]===2260))
 const domain=[room[0]+requiredRadius,room[0]+room[2]-requiredRadius],barrier=[straightX[0]-rad(c)-requiredRadius,straightX[1]+rad(c)+requiredRadius]
 const westOnColdNorthRunMax=cross[0]-rad(c)-requiredRadius,westAtArchMin=eLo+requiredRadius
 // The actual hall door opens south of Y3370 once body width is included.
 // A continuous trajectory can only cross Y3370 on the barrier's west side;
 // the continuous cold north run divides it until at least Y3700. The west
 // opening there has an empty configuration interval. Omitting all furniture
 // cannot turn this disconnected path into an operator approach.
 const topology={finiteColdStraightX:straightX,straightY:3370,centreDomain:domain.map(f),coldForbiddenCentreIntervalAtY3370:barrier.map(f),hallDoorCentreInterval:[sp.effectiveOpenClearY[0]+requiredRadius,sp.effectiveOpenClearY[1]-requiredRadius],
  westCentreOnlyAtY3370:barrier[1]>=domain[1]&&barrier[0]>domain[0],coldNorthStraightX:cross[0],archCheckY:3700,westCentreMaxBeforeCold:f(westOnColdNorthRunMax),westCentreMinAtArch:f(westAtArchMin),
  disconnectedByMm:f(westAtArchMin-westOnColdNorthRunMax),topologyProvedDisconnected:barrier[1]>=domain[1]&&westAtArchMin>westOnColdNorthRunMax&&sp.effectiveOpenClearY[1]-requiredRadius<3370,possiblePathIgnoringFixtures:false,actualContinuousBodyPath:null}
 assert(topology.topologyProvedDisconnected,'Cold-to-wall topology must be rebound')
 const route=[[8800,yDoor],[eastCentreX,yDoor],[eastCentreX,aisleY],[10640,aisleY]],westTrial=[[8800,yDoor],[westOnColdNorthRunMax,yDoor],[westOnColdNorthRunMax,4250],[10310,4250]]
 const packets=t.nativeTrunk.packets.map(p=>({id:p.id,box:p.box})),sourcePipes=[...cold,...g112.trunk.routes,...s.wet.source.retained.paths.map(p=>({id:p.id,points:p.pointsMm,radius:p.radiusWithSupportsMm,sagitta:0}))]
 // Actual finished local walls + open leaf. Geometry comparison only; no new masonry or frame.
 const walls=[]
 for(const w of g.groundWalls.filter(w=>['service-spine','utility-north','plant-intermediate-arch','plant-north','wc-north'].includes(w.id))){
  const v=w.a[0]===w.b[0],i=v?1:0,low=Math.min(w.a[i],w.b[i]),high=Math.max(w.a[i],w.b[i]),[a,b]=w.finishedFaces
  let holes=w.holes.map(x=>x.map((z,j)=>z+(j===0?arch.actualRadialFinish:-arch.actualRadialFinish)))
  if(w.id==='service-spine')holes=[sp.effectiveOpenClearY]
  if(w.id==='plant-intermediate-arch')holes=[[eLo,eHi]]
  let at=low,k=0
  for(const [x,y] of [...holes,[high,high]]){if(x>at)walls.push({id:w.id+'/pier/'+k++,box:v?[a,at,0,b-a,x-at,g.firstRCUnderside]:[at,a,0,x-at,b-a,g.firstRCUnderside]});at=y}
 }
 walls.push({id:'parked-spine-leaf',box:planBox(sp.fullyOpenEastLeaf,0,2300)},{id:'east-interior-face',box:[room[0]+room[2],2647,0,429.5,3133.5,g.firstRCUnderside]})
 const oldFixed=[{id:'old-cylinder',box:planBox(s.occupied.plant.cylinder.station,0,s.occupied.plant.cylinder.height)},{id:'old-buffer',box:planBox(s.occupied.plant.primaryBuffer.station,0,s.occupied.plant.primaryBuffer.maxRetainedHeight)},{id:'old-controls',box:planBox(s.occupied.plant.controlsHydraulics)},{id:'old-cylinder-work',box:planBox(s.occupied.plant.cylinder.workingEast)},{id:'old-emitter-pull',box:planBox(t.emitter.original.completePlanWithValvesAndBrackets.map((v,i)=>i===3?v+t.emitter.original.renewal.requiredFrontPull:v),0,750)}]
 const oldCargo=t.retirement.cargo.flatMap(c=>c.oldNativeSweptPrisms.map((b,i)=>({id:'old-'+c.id+'/cargo/'+i,box:b})))
 const retainedBoxes=[...walls,...packets,...s.wet.source.retained.boxes.map(v=>({id:v.id,box:v.boxMm})),{id:'riser',box:planBox(s.occupied.plant.riserGross)}]
 const futureBoxes=[...retainedBoxes,{id:'relocated-emitter-pull',box:planBox(t.emitter.relocatedPull,0,750)},...placed.rows.map(q=>({id:'rack-active/'+q.id,box:q.sweep}))]
 const incumbentBody=movingBodyPath(route,sourcePipes,[...retainedBoxes,...oldFixed,...oldCargo]),afterRetirementBody=movingBodyPath(route,sourcePipes,futureBoxes),westBody=movingBodyPath(westTrial,sourcePipes,futureBoxes)
 const gauge=t.rack.sourceGauge
 assert.deepEqual(gauge,[640,630,720])
 // One aligned, capture-dependent translation of the exact G112 comparison
 // gauge (not an actual product + cart + handle envelope). Do not rotate it
 // at the elbow, invent a carrier, or count it as a separate dry aisle.
 const foot=[gauge[0]+2*setting,gauge[1]+2*setting],movingBox=p=>[p[0]-foot[0]/2,p[1]-foot[1]/2,15,...foot,gauge[2]],arrivalPath=route.slice(0,3),arrivalBoxes=arrivalPath.map(movingBox)
 const gaugeTransfers=arrivalBoxes.slice(1).map((b,i)=>{
  const sweep=translatedSweep(arrivalBoxes[i],b),withOld=sweepRows(sweep,sourcePipes,[...retainedBoxes,...oldFixed,...oldCargo]),after=sweepRows(sweep,sourcePipes,futureBoxes)
  return{from:arrivalBoxes[i],to:b,sweep,incumbentRows:withOld,afterRetirementRows:after,incumbentMinimumMm:min(withOld.map(v=>v.reserveMm)),afterRetirementMinimumMm:min(after.map(v=>v.reserveMm)),actualCapturedDrive:null}
 })
 const restTransfers=placed.rows.map(row=>{
  const a=row.rest,b=[a[0],aisleY-a[4]/2,a[2],...a.slice(3)],sweep=translatedSweep(a,b)
  const comparisons=sweepRows(sweep,sourcePipes,[...retainedBoxes,{id:'relocated-emitter-pull',box:planBox(t.emitter.relocatedPull,0,750)}])
  // Installed sibling cylinders across each full actual rack axis;
  // this is included in addition to the G112 original sweep witness.
  for(const sib of placed.rows.filter(x=>x.id!==row.id)){
   const axis=sib.axis,r=t.routes.find(p=>p.id===sib.id)
   comparisons.push({id:'sibling-tail/'+sib.id,reserveMm:f(tubeBoxGap([[placed.rack[0]+15,axis[1],axis[2]],[placed.rack[0]+placed.rack[2]-15,axis[1],axis[2]]],sweep,rad(r)))})
  }
  const withPlanSetting=[sweep[0]-setting,sweep[1]-setting,sweep[2],sweep[3]+2*setting,sweep[4]+2*setting,sweep[5]]
  const settingRows=sweepRows(withPlanSetting,sourcePipes,[...retainedBoxes,{id:'relocated-emitter-pull',box:planBox(t.emitter.relocatedPull,0,750)}])
  return{id:row.id,rest:a,destination:b,sweep,comparisons,minimumMm:min(comparisons.map(v=>v.reserveMm)),withPlanSetting,settingRows,minimumSettingMm:min(settingRows.map(v=>v.reserveMm)),occupiesIndependentAisle:true,actualTransportAndIndependentReceiving:null}
 })
 const rawStrips={west:placed.rack[0]-room[0],east:room[0]+room[2]-placed.rack[0]-placed.rack[2],south:placed.rack[1]-room[1],north:room[1]+room[3]-placed.rack[1]-placed.rack[3]}
 const minReceivingSide=Math.min(...foot)+2*target
 const receiving={sourceGauge:gauge,gaugeWithSetting:foot,minimumReceivingTransverseMm:minReceivingSide,minimumReceivingOtherSideMm:Math.max(...foot)+2*target,unchangedRoom:room,unchangedRack:placed.rack,unchangedDryAisle:placed.aisle,
  rawStrips:Object.fromEntries(Object.entries(rawStrips).map(([k,v])=>[k,f(v)])),shortfalls:Object.fromEntries(Object.entries(rawStrips).map(([k,v])=>[k,f(minReceivingSide-v)])),
  separateAisleResidualIfOccupiedByGaugeMm:f(700-minReceivingSide),separateAisleRequiredMm:700,actualSeparateFirstRestAndSupportedTransfer:null}
 // Necessary sensitivity only: raising cold immediately above head conflicts
 // with lower arrival duties. A much higher independent crossing is a new
 // routing/cutover with exact endpoint still preserved, not selected.
 const needColdZ=bodyTop+target+rad(c),arrival=t.routes.find(v=>v.id==='heating-flow'),maxUnderArrival=t.settings.plantZs[2]-rad(c)-rad(arrival)-target
 const trialVertices=[...c.vertices.slice(0,12),[10100,3370,2725],[10100,3680,2725],[10100,3680,2260],[10100,3842.9,2260],c.vertices.at(-1)]
 const p=finiteBends(trialVertices,75,1),raisedTrial={id:'NOT-ADOPTED/raised-cold-branch',vertices:trialVertices,points:p.path,radius:c.radius,sagitta:p.hausdorffError}
 const raisedPipes=sourcePipes.map(v=>v===c?raisedTrial:v),trialBody=movingBodyPath(route,raisedPipes,futureBoxes)
 const raisedRetained=[...sourcePipes.filter(v=>v!==c)].map(v=>({id:v.id,reserveMm:f(pathSeparation(raisedTrial.points,v.points)-rad(raisedTrial)-rad(v))}))
 const raisedPackets=packets.map(v=>({id:v.id,reserveMm:f(tubeBoxGap(raisedTrial.points,v.box,rad(raisedTrial)))}))
 const coldSensitivity={scope:'Independent cold branch geometric alternative ONLY. Existing branch remains retained. Same source terminal and exterior entry. Full pressure/cutover and structural aperture support not established.',necessaryColdAxisOverBodyMm:f(needColdZ),maximumColdAxisUnderArrivalMm:f(maxUnderArrival),verticalShortfallMm:f(needColdZ-maxUnderArrival),
  raisedTrial,raisedRetained,raisedPackets,minimumRetainedMm:min(raisedRetained.map(v=>v.reserveMm)),minimumPacketMm:min(raisedPackets.map(v=>v.reserveMm)),trialBody,actualReauthorAndIsolatedCutover:null}
 return{schema:'had-wet-receiving-approach/1',units:'mm',exactG112ResultBlob:originalBlob,settings,
  opening:{sourceRawX:[oldLo,oldHi],trialRawX:[oldLo,rawEast],finishedX:[eLo,eHi],finishedY:wall.finishedFaces,
   westClearMm:f(westClear),eastClearMm:f(eastClear),eastClearAbove700Mm:f(eastClear-700),eastActorCentreInterval:eastCentreInterval.map(f),eastActorCentreX:f(eastCentreX),necessaryEastRawJambMm:f(cross[0]+rad(c)+700+arch.actualRadialFinish),actualSupportAndFrame:null},
  topology,retainedCold:c,approach:{actorRadius,requiredRadius,headMm:bodyTop,incumbentBody,afterRetirementBody,westBody,actualSeparateApproach:null},
  gaugeTransfers,restTransfers,receiving,coldSensitivity,oldLiveOps:{fixed:oldFixed,cargo:oldCargo,actualRetirement:null},protected:{sourceDoor:sp.effectiveOpenClearY,wetRoute:t.routes.map(r=>({id:r.id,vertices:r.vertices})),full620: t.utility620,sourceExternalFailedAccess:t.access,exteriorFailures:t.pressureDrainage.adverseExternalGauge},
  completeRouteProved:false,physicalAcceptance:false,operationalPermission:false,adoptedHouse:false}
}
