// G114 source-bound interior renewal and direct exterior approach.
// Existing authored internal arch/cold crossing unchanged; G113 widening historical.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {finiteBends} from './incoming-water-geometry.mjs'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'
const f=n=>+n.toFixed(6),mi=a=>Math.min(...a),rad=p=>p.radius+p.sagitta
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const g113Blob='4781b4245b491ed7cc525938d058090a5174b763',g112Blob='f8fb443c3c24e3ad1508d495600f65c7904c8771'
const pb=(b,z=0,h=3170)=>[b[0],b[1],z,b[2],b[3],h]
const area=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]))
const p3=q=>[q[0],q[1],0],plan=b=>[b[0],b[1],b[3],b[4]]
const sweep=(a,b)=>{
 assert.deepEqual(a.slice(3),b.slice(3));assert(a.slice(0,3).filter((q,i)=>Math.abs(q-b[i])>1e-7).length<=1,'Single-axis captured translation only')
 return a.slice(0,3).map((q,i)=>Math.min(q,b[i])).concat(a.slice(3).map((q,i)=>q+Math.abs(a[i]-b[i]))).map(f)
}
const move=(a,i,v)=>a.map((q,j)=>i===j?v:q),pad=(q,d)=>[q[0]-d,q[1]-d,q[2],q[3]+2*d,q[4]+2*d,q[5]]
const pr=(id,points,radius,sagitta=0)=>({id,points,radius,sagitta})
const actualKeys={supportAndLoads:null,matchedFittingsAndTool:null,actualIndependentStationaryTailAndMovingCapture:null,loweringDeviceAndRest:null,
 pressureAndDrainIsolation:null,actualDoorFrameWeatherFireAndWind:null,siteAndGrade:null,independentExternalApproachAndEscape:null,retirementAndCutover:null}
export const wetExteriorApproachSettings={rackShiftX:-220,firstRowNorthShift:160,portalCentreY:4400,actual:actualKeys}
function clipPlan(pipe,head){
 const out=[],r=rad(pipe),p=pipe.points
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],dz=b[2]-a[2];let lo=0,hi=1
  if(dz===0){if(a[2]<-r||a[2]>head+r)continue}
  else{lo=Math.max(0,Math.min((-r-a[2])/dz,(head+r-a[2])/dz));hi=Math.min(1,Math.max((-r-a[2])/dz,(head+r-a[2])/dz));if(lo>hi)continue}
  out.push([lo,hi].map(t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),0]))
 }
 return out
}
function bodyCheck(path,pipes,boxes,actorR,head){
 const q=path.map(p3)
 const pipeRows=pipes.map(p=>{
  const seg=clipPlan(p,head)
  return{id:p.id,reserveMm:seg.length?f(mi(seg.map(v=>pathSeparation(q,v)))-rad(p)-actorR):null}
 })
 const boxRows=boxes.filter(o=>o.box[2]<head&&o.box[2]+o.box[5]>0).map(o=>({id:o.id,reserveMm:f(tubeBoxGap(q,pb(plan(o.box),-1,2),actorR))}))
 return{path,pipeRows,boxRows,minimumPipeMm:mi(pipeRows.flatMap(v=>v.reserveMm===null?[]:[v.reserveMm])),minimumBoxMm:mi(boxRows.map(v=>v.reserveMm))}
}
function sorted(rows){return rows.toSorted((a,b)=>a.reserveMm-b.reserveMm)}
function checkSweep(b,pipes,boxes){
 const comparisons=[...pipes.map(p=>({id:p.id,reserveMm:f(tubeBoxGap(p.points,b,rad(p)))})),...boxes.map(o=>({id:o.id,reserveMm:f(boxGap(b,o.box))}))]
 return {minimumMm:mi(comparisons.map(v=>v.reserveMm)),limiting:sorted(comparisons).slice(0,4),comparisons}
}
export function compareWetExteriorApproach(g113,settings={}){
 assert.equal(blob(Buffer.from(JSON.stringify(g113)+'\n')),g113Blob,'Exact G113 receipt required')
 settings={...wetExteriorApproachSettings,...settings,actual:{...actualKeys,...settings.actual}}
 assert.deepEqual(Object.keys(settings.actual).sort(),Object.keys(actualKeys).sort());assert(Object.values(settings.actual).every(q=>q===null),'No invented actual fitting/site evidence')
 for(const k of ['rackShiftX','firstRowNorthShift','portalCentreY'])assert(Number.isFinite(settings[k]))
 const bytes=readFileSync(new URL('./wet-dry-result.json',import.meta.url));assert.equal(blob(bytes),g112Blob,'Exact G112 receipt needed')
 const g112=JSON.parse(bytes),t=g112.trunk,src=bindWetHouseSources().source,g=src.wet.source.geometry,s=src.wet.source
 const room=t.rack.room,prev=t.rack.southAisle,rack=[prev.rack[0]+settings.rackShiftX,...prev.rack.slice(1)],aisle=[rack[0],prev.aisle[1],...prev.aisle.slice(2)]
 const eastEdge=rack[0]+rack[2],wallX=g.wallX[0],weatherX=g.trialWeatherFaceX,eastStrip=[eastEdge,room[1],wallX-eastEdge,room[3]],actorR=335,target=15,req=actorR+target,head=2300,set=10
 const actorX=f((eastEdge+wallX)/2),portalY=settings.portalCentreY,aisleY=aisle[1]+350
 const riser=src.occupied.plant.riserGross,emitter=t.emitter.relocatedPull
 assert.deepEqual(prev.rack,[9960,3905.9,1130,1758]);assert.deepEqual(riser,[9400,4700,550,700])
 const nativeArch=g.groundWalls.find(w=>w.id==='plant-intermediate-arch')
 assert.deepEqual(nativeArch.holes[0],[9650,10925]);assert.deepEqual(g113.sameState.jamb,[9650,11050])
 const retainedCold=src.underSill.branches.map(b=>{
  const p=finiteBends(b.coordinates,75,1)
  return{...pr('retained-cold/'+b.id,p.path,src.material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+set,p.hausdorffError),vertices:b.coordinates}
 })
 assert.deepEqual(retainedCold.find(q=>q.id.endsWith('/plant')).vertices,g113.sameState.retainedCold)
 const retainedPipes=[...retainedCold,...s.retained.paths.map(q=>pr(q.id,q.pointsMm,q.radiusWithSupportsMm)),...t.routes.map(q=>({...q,id:'retained-arrival/'+q.id})),...t.emitter.trialBranchRows.slice(0,1).map(q=>q.branch)]
 const native=t.nativeTrunk.packets.map(p=>({id:p.id,box:p.box}))
 const retainedBoxes=[...native,...s.retained.boxes.map(q=>({id:q.id,box:q.boxMm})),{id:'retained-riser',box:pb(riser)},{id:'relocated-emitter-pull',box:pb(emitter,0,750)}]
 const [lo,hi]=s.fittedFrame.effectiveClearYMm,portalHead=s.fittedFrame.clearHeightMm
 assert.deepEqual([lo,hi,portalHead],[4050,5150,2300])
 const wallBoxes=[
  {id:'east-south-jamb-and-infill',box:[wallX,room[1],0,weatherX-wallX,lo-room[1],g.firstRCUnderside]},
  {id:'east-north-jamb-and-infill',box:[wallX,hi,0,weatherX-wallX,room[1]+room[3]-hi,g.firstRCUnderside]},
  {id:'fitted-reference-header',box:[wallX,lo,portalHead,weatherX-wallX,hi-lo,g.firstRCUnderside-portalHead]},
  {id:'parked-reference-leaf',box:s.fittedDoor.parkedLeafBoxMm}
 ]
 const rows=prev.rows.map(q=>({...q,axis:[q.axis[0]+settings.rackShiftX,...q.axis.slice(1)].map(f),initial:move(q.initial,0,q.initial[0]+settings.rackShiftX),rest:move(q.rest,0,q.rest[0]+settings.rackShiftX),sweep:move(q.sweep,0,q.sweep[0]+settings.rackShiftX)}))
 const capR=Math.max(...t.routes.map(rad)),tailLeft=rack[0]+15,tailRight=eastEdge-15
 const tails=rows.flatMap(r=>[pr(r.id+'/west-tail',[[tailLeft,...r.axis.slice(1)],[r.initial[0],...r.axis.slice(1)]],capR),pr(r.id+'/east-tail',[[r.initial[0]+r.initial[3],...r.axis.slice(1)],[tailRight,...r.axis.slice(1)]],capR)])
 const installed=rows.map(r=>pr(r.id+'/installed-sibling',[[tailLeft,...r.axis.slice(1)],[tailRight,...r.axis.slice(1)]],capR))
 const tailClearance=tails.map(q=>({id:q.id,points:q.points,radius:q.radius,
  riserReserveMm:f(tubeBoxGap(q.points,pb(riser),rad(q))),emitterReserveMm:f(tubeBoxGap(q.points,pb(emitter,0,750),rad(q))),againstNative:retainedBoxes.map(o=>({id:o.id,reserveMm:f(tubeBoxGap(q.points,o.box,rad(q)))})),
  againstRetainedPipes:retainedPipes.map(p=>({id:p.id,reserveMm:f(pathSeparation(q.points,p.points)-rad(q)-rad(p))})),
  againstSiblingTails:tails.filter(v=>v!==q&&v.id.split('/')[0]!==q.id.split('/')[0]).map(v=>({id:v.id,reserveMm:f(pathSeparation(q.points,v.points)-rad(q)-rad(v))})),actualTailLoadAndSupport:null}))
 const connections=rows.map(r=>{const source=t.routes.find(q=>q.id===r.id),arrival=source.vertices.at(-1),tail=[tailRight,...r.axis.slice(1)]
  // Necessary straight capsule diagnostic only; no cutover or invented bend/tee selected.
  const comparison=pr('direct-endpoint-diagnostic/'+r.id,[arrival,tail],source.radius,source.sagitta)
  return{id:r.id,arrival,tail,straightDiagnostic:comparison,straightEndpointDistanceMm:f(Math.hypot(...arrival.map((p,i)=>p-tail[i]))),ownGaugeReserveMm:f(tubeBoxGap(comparison.points,r.sweep,rad(comparison))),actualFittedConnectionAndSupport:null}
 })
 for(const c of connections){
  c.againstNative=retainedBoxes.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(c.straightDiagnostic.points,q.box,rad(c.straightDiagnostic)))}))
  c.againstRetainedCold=retainedCold.map(q=>({id:q.id,reserveMm:f(pathSeparation(c.straightDiagnostic.points,q.points)-rad(c.straightDiagnostic)-rad(q))}))
  c.againstNonjoiningRetainedPipes=retainedPipes.filter(q=>q.id!=='retained-arrival/'+c.id).map(q=>({id:q.id,reserveMm:f(pathSeparation(c.straightDiagnostic.points,q.points)-rad(c.straightDiagnostic)-rad(q))}))
  c.againstAllGaugeSweeps=rows.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(c.straightDiagnostic.points,q.sweep,rad(c.straightDiagnostic)))}))
  c.againstOtherConnections=connections.filter(q=>q!==c).map(q=>({id:q.id,reserveMm:f(pathSeparation(c.straightDiagnostic.points,q.straightDiagnostic.points)-rad(c.straightDiagnostic)-rad(q.straightDiagnostic))}))
 }
 const oldBoxes=[{id:'old-cylinder',box:pb(src.occupied.plant.cylinder.station,0,src.occupied.plant.cylinder.height)},{id:'old-buffer',box:pb(src.occupied.plant.primaryBuffer.station,0,src.occupied.plant.primaryBuffer.maxRetainedHeight)},
  {id:'old-controls',box:pb(src.occupied.plant.controlsHydraulics)},...t.retirement.cargo.flatMap(q=>q.oldNativeSweptPrisms.map((b,i)=>({id:'old-'+q.id+'/cargo/'+i,box:b})))]
 const movedX=f((eastEdge+wallX-rows[0].rest[3])/2),maxX=f(wallX-rows[0].rest[3]-set-target),doorGaugeY=f(portalY-rows[0].rest[4]/2),outsideX=weatherX+set+target
 function stage(id,a,b,row,ownJoinedAtStart=false){
  const sw=sweep(a,b),swSet=pad(sw,set)
  const sibling=installed.filter(q=>!q.id.startsWith(row.id+'/')),own=tails.filter(q=>q.id.startsWith(row.id+'/'))
  const pipes=[...retainedPipes,...sibling,...(ownJoinedAtStart?[]:own)]
  const bb=[...retainedBoxes,...wallBoxes]
  const bare=checkSweep(sw,pipes,bb),adverse=checkSweep(swSet,pipes,bb),incumbent=checkSweep(swSet,pipes,[...bb,...oldBoxes])
  const ownJoined=ownJoinedAtStart?checkSweep(sw,own,[]):null
  const floor=f(sw[2]),ceiling=f(g.firstRCUnderside-(sw[2]+sw[5]))
  const bounds={west:f(swSet[0]-room[0]),south:f(swSet[1]-room[1]),north:f(room[1]+room[3]-swSet[1]-swSet[4]),
   east:id==='06-east-through-portal-to-outside-rest'?null:f(wallX-swSet[0]-swSet[3])}
  const minimumBound=mi(Object.values(bounds).filter(v=>v!==null))
  // Signed geometric boundary gap: the tube check is exact; AABB checks
  // additionally reject traversing the room's east solid wall at nonportal Y.
  return {id,from:a,to:b,sweep:sw,settingSweep:swSet,bare,adverse,incumbent,floorReserveMm:floor,ceilingReserveMm:ceiling,
   roomBoundsAfterPlanSetting:bounds,minimumSettingAndFloorCeilingMm:f(Math.min(adverse.minimumMm,floor,ceiling,minimumBound)),samePieceJoinedTailContactAtDisengagement:ownJoined,
   actualSupportedPositiveCapture:null,qualified:false}
 }
 const operations=rows.map((r,i)=>{
  const a=r.rest,n=move(a,1,f(a[1]+(i%2===0?settings.firstRowNorthShift:0))),e=move(n,0,movedX),eMax=move(n,0,maxX)
  const aligned=move(e,1,doorGaugeY),low=move(aligned,2,15),outside=move(low,0,outsideX),lowerFirst=move(e,2,15),lowerBest=move(eMax,2,15)
  const lift=stage('01-vertical-disengagement-and-capture',r.initial,a,r,true),north=stage('02-north-within-rack',a,n,r),east=stage('03-east-to-independent-strip',n,e,r)
  const directLower=stage('04a-lower-before-aligning-to-door-rejected',e,lowerFirst,r),bestLower=stage('04b-eastmost-lower-before-aligning',eMax,lowerBest,r)
  const south=stage('04c-align-to-portal-at-rest-height',e,aligned,r),lower=stage('05-lower-at-portal-plane',aligned,low,r),exit=stage('06-east-through-portal-to-outside-rest',low,outside,r)
  const seq=[lift,...(i%2===0?[north]:[]),east,south,lower,exit]
  const noNorth=stage('separate-direct-east-without-north-shift',a,move(a,0,movedX),r)
  return{id:r.id,twoRowIndex:i%2,verticalSign:r.direction,axis:r.axis,initial:r.initial,firstCapturedRest:a,insideNorthRest:n,eastStripRest:e,portalAlignedAtReleaseHeight:aligned,
   lowPortalRest:low,outsideRest:outside,stages:seq,directLowerBeforeAlignment:directLower,eastmostLowerBeforeAlignment:bestLower,directEastWithoutNorthShift:noNorth,
   geometricMotionMinimumAfterSettingMm:mi(seq.map(q=>q.minimumSettingAndFloorCeilingMm)),geometricMotionMinimumBareMm:mi(seq.map(q=>Math.min(q.bare.minimumMm,q.floorReserveMm,q.ceilingReserveMm,...Object.values(q.roomBoundsAfterPlanSetting).filter(v=>v!==null).map(v=>v+set)))),
   allStagesAfterRetirementScreen:seq.every(q=>q.minimumSettingAndFloorCeilingMm>=target),withinRackNorthRawMarginMm:f(rack[1]+rack[3]-n[1]-n[4]),withinRackNorthMarginAfterSettingMm:f(rack[1]+rack[3]-n[1]-n[4]-set),
   ownTailReleaseAndDriveQualified:false,actualFittedLoadAndReinstatement:null}
 })
 const rackWet=[rack[0],aisle[1]+aisle[3],rack[2],rack[3]-aisle[3]],rackWetBox=pb(rackWet)
 const bodyBoxes=[...retainedBoxes,...wallBoxes,{id:'wet-rack-active-reservation',box:rackWetBox}]
 const approach=[[f((weatherX+s.protectedPlan.heatPump[0])/2),portalY],[actorX,portalY],[actorX,aisleY],[10100,aisleY]]
 const northApproach=[[actorX,portalY],[actorX,room[1]+room[3]-req]]
 const operatorNoGauge=bodyCheck(approach,[...retainedPipes,...installed],bodyBoxes,actorR,head)
 const operatorIncumbent=bodyCheck(approach,[...retainedPipes,...installed],[...bodyBoxes,...oldBoxes],actorR,head)
 const eastFullActor=bodyCheck(northApproach,[...retainedPipes,...installed],bodyBoxes,actorR,head)
 const bodyDomain=[eastEdge+req,wallX-req].map(f)
 const tailsBlock=rows.map(r=>({id:r.id,y:r.axis[1],z:r.axis[2],eastEndpointX:tailRight,bodyDomainX:bodyDomain,
  requiredCentreX:f(tailRight+capR+req),shortfallMm:f(tailRight+capR+req-bodyDomain[1]),blocksIndependentStrip:tailRight+capR+req>bodyDomain[1]}))
 const actorEscape=operations.map(o=>({id:o.id,route:approach.slice().reverse(),stages:o.stages.map(st=>{
  const b=bodyCheck(approach,[...retainedPipes,...installed],[...bodyBoxes,{id:'moving/'+o.id+'/'+st.id,box:st.settingSweep}],actorR,head)
  return{id:st.id,movingSweep:st.settingSweep,minimumPipeMm:b.minimumPipeMm,minimumBoxMm:b.minimumBoxMm,limitingBox:sorted(b.boxRows)[0],actorCanPass:Math.min(b.minimumPipeMm,b.minimumBoxMm)>=target}
 }),actualConcurrentEscape:null}))
 const portalBounds={rawY:s.fittedFrame.rawOpeningYMm,effectiveY:[lo,hi],wallX:[wallX,weatherX],head:portalHead,
  bodyCentreY:portalY,bodySouthReserveMm:f(portalY-lo-actorR),bodyNorthReserveMm:f(hi-portalY-actorR),bodyHeadReserveMm:f(portalHead-head),
  gaugeY:[doorGaugeY,doorGaugeY+rows[0].rest[4]],gaugeSouthReserveAfterSettingMm:f(doorGaugeY-lo-set),gaugeNorthReserveAfterSettingMm:f(hi-doorGaugeY-rows[0].rest[4]-set),
  upperRestTopMm:rows[2].rest[2]+rows[2].rest[5],requiredUpperLoweringBeforeExitMm:f(rows[2].rest[2]+rows[2].rest[5]+target-portalHead),
  parkedLeaf:s.fittedDoor.parkedLeafBoxMm,actualFittedAndOperational:false}
 const fit={rack,room,southAisle:aisle,rackWet,eastStrip,eastStripRawWidthMm:f(eastStrip[2]),operatorPlanNeedMm:2*req,operatorPlanExcessMm:f(eastStrip[2]-2*req),
  independentGaugeRestNeed:[rows[0].rest[3]+2*(set+target),rows[0].rest[4]+2*(set+target)],
  rackRiserOverlapMm2:f(area(rack,riser)),wetRackRiserOverlapMm2:f(area(rackWet,riser)),rackEmitterPullOverlapMm2:f(area(rack,emitter)),southAisleEmitterPullOverlapMm2:f(area(aisle,emitter)),
  riser,emitter,stationaryTailX:[tailLeft,tailRight],actualRackOrRiserModification:null}
 const tailLowering={centredGaugeLowX:movedX,eastmostGaugeLowX:maxX,radiusMm:f(capR),eastmostAxisX:tailRight,bodyGaugeAfterSettingAndTargetNeedMm:f(capR+set+target),
  minimumNecessaryExtraEastStripMm:f(Math.max(0,tailRight+capR+set+target-maxX)),
  verifiedNoLowerFirstQualification:operations.filter(q=>q.verticalSign>0).every(q=>q.directLowerBeforeAlignment.minimumSettingAndFloorCeilingMm<target)}
 return{schema:'had-wet-exterior-approach/1',units:'mm',settings,source:{g113Blob,g112Blob,innerArchAuthored:nativeArch.holes[0],g113TrialJambRetired:g113.sameState.jamb,retainedCold:retainedCold.find(q=>q.id.endsWith('/plant')).vertices,sourceGauge:t.rack.sourceGauge,sourceGaugeMapped:rows[0].rest.slice(3),sourceOldDock:t.access},
  fit,portalBounds,nativePackets:native,retainedPipes,retainedBoxes,wallBoxes,tailClearance,connections,operations,tailLowering,
  operator:{requiredRadius:req,bodyRadiusWithSetting:actorR,head,approach,independentNorthStripPath:northApproach,bodyDomain,tailsBlock,operatorNoGauge,operatorIncumbent,eastFullActor,actorEscape,actualOperatorToolReachAndEscape:null},
  exteriorRest:{actualGrade:null,rest:operations[0].outsideRest,weatherFaceX:weatherX,protectedHeatPump:s.protectedPlan.heatPump,utilityStage:s.protectedPlan.utilityStage,
   receiver:s.protectedPlan.eastReceiver,parkedLeaf:s.fittedDoor.parkedLeafBoxMm,oldDockEliminatedFromComparison:true,actualExternalReceivingAndEscape:null},
  safety:{cutover:t.retirement.necessarySequence,maximumAdditionalBasinUpstandAtTargetMm:0,comparisonSourceFlow:t.pressureDrainage.sourceFlow,actualReleasePressureInventoryAndIndependentCatchment:null},
  completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false,adoptedHouse:false
 }
}
