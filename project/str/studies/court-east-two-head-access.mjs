/** Independent access challenge of G124 split closed-box receiver.
 * Permanent structural carriers/boxes do not become release parts. The east
 * rail shoe remains the separately renewable element. A dry inspection cap is
 * deliberately NON-load-carrying; no new bearing, false splice or support credit.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {compileSplit,readSplitInputs,splitBoxChoice} from './court-east-two-head-split.mjs'
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const sep=(a,b)=>Math.max(...[0,1,2].flatMap(i=>[a[i]-b[i+3],b[i]-a[i+3]]))
const sepPlan=(a,b)=>Math.max(...[0,1].flatMap(i=>[a[i]-b[i+3],b[i]-a[i+3]]))
const nearest=(a,rows,plan=false)=>rows.map(b=>({id:b.id,marginMm:(plan?sepPlan:sep)(a,b.box)})).sort((a,b)=>a.marginMm-b.marginMm)[0]??null
const pos=v=>Number.isFinite(v)&&v>0
const same=(a,b)=>digest(a)===digest(b)
const rect=(x0,y0,z0,x1,y1,z1)=>[x0,y0,z0,x1,y1,z1]
const wallBox=(w,z0,z1,core=false)=>{
 const f=core?w.structuralCore:w.finishedFaces
 assert(f?.length===2,'Missing authored wall faces: '+w.id)
 return w.a[0]===w.b[0]?rect(f[0],Math.min(w.a[1],w.b[1]),z0,f[1],Math.max(w.a[1],w.b[1]),z1):
 rect(Math.min(w.a[0],w.b[0]),f[0],z0,Math.max(w.a[0],w.b[0]),f[1],z1)
}
export function readTwoHeadAccessInputs(){
 return {split:readSplitInputs(),mat:read('../../mat/studies/loggia-envelope-section.json'),
  groundField:read('../../mat/studies/ground-field-assembly.results.json'),
  pin:read('court-east-pin-loaded-replay.json'),oldRail:read('court-east-rail-renewal-replay.json')}
}
export const twoHeadAccessChoice={lowerStandOffMm:100,upperStandOffMm:80,lowerAxisZ:2890,upperAxisAboveFfl:265,northUpperAxisYShiftMm:10,
 capSizeMm:90,capThicknessMm:6,capInitialDrawMm:80,
 platformWidthMm:600,workerNorthClearFromRearMm:65.5,lowerWorkerNearEdgeFromFaceMm:450,upperWorkerNearEdgeFromFaceMm:420,workerBodyRadiusMm:200,
 lowerStageHeightMm:1050,standingShoulderMm:1450,standingBodyMm:1800,
 upperKneelingShoulderMm:650,upperKneelingBodyMm:900,reachComparisonMm:600}
function railBounds(r){
 const t=r.transport,s=r.seat
 // Entire authored horizontal reach in both directions; stage and all
 // captured components enclosed. No assumption about shape or load transfer.
 const x=[s.bodyBox[0],s.bodyBox[3],r.fork.returnBox[0],r.fork.returnBox[3],
  t.platform[0],t.platform[2],t.quarterTurnSweep[0],t.quarterTurnSweep[2],
  t.collapsedEndX,t.parkPlan[0],t.parkPlan[2],t.cradlePlan[0],t.cradlePlan[2],
  ...t.workers.flatMap(w=>[w.centre[0],w.handle[0],w.handle[0]-t.horizontalMaxMm,w.handle[0]+t.horizontalMaxMm])]
 return [Math.min(...x),Math.max(...x)]
}
export function compileTwoHeadAccess(s=readTwoHeadAccessInputs(),a=twoHeadAccessChoice,q=splitBoxChoice,prior=null){
 assert(q.rigidTransition,'Access candidate requires closed permanent transition boxes')
 assert([a.lowerStandOffMm,a.upperStandOffMm,a.capSizeMm,a.capThicknessMm,a.capInitialDrawMm,a.platformWidthMm,a.reachComparisonMm].every(pos),'Invalid finite geometry')
 const c=compileSplit(s.split,q),g=c.geometry,B=g.allowance,ffl=s.split.native.geometry.firstFfl,ground=s.split.native.geometry.groundClear,upper=s.split.collector.ceiling.finishZ
 const stock=[...c.bars,...c.necks,...c.rigidBoxes]
 const maxX=Math.max(...stock.map(b=>b.box[3])),east=railBounds(s.oldRail)
 const selectedPin=s.pin.comparisons.find(v=>v.choice.id===s.pin.selectedComparativeStockId)
 assert(selectedPin,'Missing retained source-selected pin comparison')
 const earlier={
  seatBox:s.oldRail.seat.bodyBox,entireCapturedRouteConservativeX:east,
  fittedGaugeMm:s.oldRail.transport.fittedGaugeMm,adverseThroatMm:s.oldRail.transport.adverseThroatMm,
  independentDirectionContactDuty:s.pin.sequenceRequirements,actualMeasuredSettingAccepted:s.pin.actualMeasuredSettingAccepted,
  actualIndependentSupportVerified:s.pin.actualIndependentSupportVerified,actualCombinedLoadsAccepted:s.pin.actualCombinedLoadsAccepted,
  actualReleaseAuthority:s.pin.lockedWitness.actualReleaseAuthority,actualRailRenewalAccepted:s.pin.physicalRenewalAccepted,
  pinSelectedComparativeStockId:s.pin.selectedComparativeStockId,actualFullAxisGaugeMeasured:selectedPin.fitAxis.fullAxisGaugeMeasured,
  independentWorstAxisReserveMm:selectedPin.fitAxis.independentWorstEdgeReserveMm,measuredTrialAxisReserveMm:selectedPin.fitAxis.measuredTrialEdgeReserveMm,
  signedReversalFreeTravelMm:selectedPin.assemblyMotion.freeFullSignedReversalMm,standbyGapAfterTakeupAndSlopeMm:selectedPin.assemblyMotion.minimumStandbyGapAfterTakeupAndSlopeMm,
  residualStandbyComparisons:selectedPin.rows.map(r=>({name:r.name,loadKn:r.loadKn,remainingAfterNarrowStripSensitivityMm:r.limits.remainingAfterNarrowStripSensitivityMm})),
  oldSignedHostAuthorityWithdrawn:true,eastHeadIdsDistinctFromWestFrame:true,westFrameHeadIds:c.headIds,oldRouteUnchangedGeometryOnly:true,receiverFrameToRouteXGapAfterSettingsMm:east[0]-maxX-B,
  simultaneousIndependentRailDutyAndActualInterfaceAccepted:false
 }
 const lowerWall=s.split.had.groundWalls.find(w=>w.id==='loggia-west-weather'),rearGround=s.split.had.groundWalls.find(w=>w.id==='rear-west')
 const wallGround=wallBox(lowerWall,0,ground),coreGround=wallBox(lowerWall,0,ground,true)
 const R=q.toolDiameterMm/2+B+q.elbowClearMm,capR=a.capSizeMm/2+B
 const newNorthBearing=c.northSlot.proposedLedges.find(l=>l.id==='over-loggia/P1').newBearingIntervalMm
 const layer=Object.fromEntries(s.mat.wallLayers),glass=[coreGround[3],coreGround[3]+layer.bareCellularGlass]
 const dpc=s.groundField.wallBaseRegister.find(v=>v.id===lowerWall.id).proposedDpcFaces
 const formerNorth=s.split.native.stock.units.find(u=>u.id==='over-loggia/P1')
 const southWest=s.split.native.stock.units.find(u=>u.id==='north-west-inner/P1')
 const rib=[newNorthBearing[0],southWest.rect[1]+10,-180,newNorthBearing[1],formerNorth.rect[3],s.split.native.stock.zMm[0]]
 const ribNear=nearest(rib,stock.filter(b=>b.box[2]<rib[5]))
 const access=c.rigidBoxes.map(b=>{
  const lo=b.id.includes('-low-'),north=b.id.includes('neck-2'),y=(b.box[1]+b.box[4])/2+(!lo&&north?a.northUpperAxisYShiftMm:0),z=lo?a.lowerAxisZ:ffl+a.upperAxisAboveFfl,face=b.box[0]-(lo?a.lowerStandOffMm:a.upperStandOffMm)
  const original=g.crossings.find(v=>b.id.startsWith(v.id+'-')).socket[lo?0:1]
  const pocket=rect(face-q.toolLengthMm-B,y-R,z-R,face,y+R,z+R)
  const inspectionFace=[face,y,z],cap=rect(face-a.capThicknessMm,y-a.capSizeMm/2,z-a.capSizeMm/2,face,y+a.capSizeMm/2,z+a.capSizeMm/2)
  const capSwept=rect(face-a.capThicknessMm-a.capInitialDrawMm-B,y-capR,z-capR,face,y+capR,z+capR)
  // The open dry access space extends to the outside of the retained box;
  // inspection is of that outside surface, not through an invented shell hole.
  const recess=rect(face,y-R,z-R,b.box[0],y+R,z+R)
  const w=a.platformWidthMm/2,wallN=(lo?rearGround:s.split.had.upperWalls.find(v=>v.id==='rear-west')).finishedFaces[1],stageY=north?wallN+w+a.workerNorthClearFromRearMm:y,stageRight=face-(lo?a.lowerWorkerNearEdgeFromFaceMm:a.upperWorkerNearEdgeFromFaceMm),stageX=stageRight-w
  const f=lo?0:ffl,deck=f+(lo?a.lowerStageHeightMm:0),shoulder=deck+(lo?a.standingShoulderMm:a.upperKneelingShoulderMm)
  const bodyTop=deck+(lo?a.standingBodyMm:a.upperKneelingBodyMm)
  const stage=rect(stageX-w,stageY-w,f,stageX+w,stageY+w,bodyTop)
  const handle=[face-q.toolLengthMm,y,z],reach=Math.hypot(handle[0]-stageX,handle[1]-stageY,handle[2]-shoulder)
  const walls=(lo?s.split.had.groundWalls:s.split.had.upperWalls).map(w=>({id:w.id,box:wallBox(w,f,lo?ground:upper)}))
  const furn=Object.entries(lo?s.split.had.furniture??s.split.had.groundFurniture:s.split.had.upperFurniture).filter(([,r])=>r.length>=4)
   .map(([id,r])=>({id,box:rect(r[0],r[1],f,r[0]+r[2],r[1]+r[3],bodyTop)}))
  const stageNearest=nearest(stage,[...walls,...furn],true),pocketNearest=nearest(pocket,[...walls,...furn],true)
  const oldPocketCeiling=lo?ground-(q.bottomCouplerZ+R):q.topCouplerZ-R-ffl
  const fixedStocks=stock.filter(m=>m.id!==b.id)
  const toolSteel=nearest(pocket,fixedStocks),capSteel=nearest(capSwept,fixedStocks)
  const surfaceEdgeReserve=Math.min(y-b.box[1],b.box[4]-y,z-b.box[2],b.box[5]-z)-capR
  const bodyToolReserveMm=pocket[0]-stageX-a.workerBodyRadiusMm-B
  // Gross pocket may straddle adjacent dry construction; the required
  // formed area ends at the unpierced steel box, with zero wet face opening.
  const formedWallDepth=lo?Math.max(0,Math.min(b.box[0],coreGround[3])-Math.max(face,wallGround[0])):0
  const formedCoreDepth=lo?Math.max(0,Math.min(b.box[0],coreGround[3])-Math.max(face,coreGround[0])):0
  const permanentBoxCoreOverlap=lo?Math.max(0,Math.min(b.box[3],coreGround[3])-Math.max(b.box[0],coreGround[0])):0
  const rearCore=lo?wallBox(rearGround,0,ground,true):null
  const toolHeadRoom=lo?ground-pocket[5]:pocket[2]-ffl
  const passes=[toolHeadRoom,surfaceEdgeReserve,R-capR,toolSteel.marginMm,capSteel.marginMm,bodyToolReserveMm,stageNearest.marginMm-B,pocketNearest.marginMm, a.reachComparisonMm-reach,(lo?ground:upper)-bodyTop-B].every(pos)
  return {id:b.id,permanentClosedBox:b.box,permanentBoxCutRequired:false,originalSocket:original,originalSocketOwnBoxNominalMarginMm:sep(original,b.box),originalElbowPocketHeadroomMm:oldPocketCeiling,
   inspectionFace,inspectionCap:cap,inspectionCapLoadPath:false,inspectionCapSweep:capSwept,fullToolPocket:pocket,inspectionOutsideRecess:recess,
   toolPocketDiameterMm:2*R,capPocketEdgeReserveMm:R-capR,boxFaceCapEdgeReserveMm:surfaceEdgeReserve,toolHeadroomMm:toolHeadRoom,toolSteelNearest:toolSteel,capSteelNearest:capSteel,
   roomStage:stage,stageNearestAfterSettingsMm:stageNearest.marginMm-B,stageNearest:stageNearest.id,toolPocketWallFurnitureNearest:pocketNearest,
   assumedWorkerShoulder:[stageX,stageY,shoulder],assumedHandle:handle,conditionalReachMm:reach,conditionalReachReserveMm:a.reachComparisonMm-reach,workerBodyToolReserveMm:bodyToolReserveMm,
   workerBodyCeilingAfterSettingsMm:(lo?ground:upper)-bodyTop-B,formedWallDepthMm:formedWallDepth,formedCoreDepthMm:formedCoreDepth,permanentBoxCoreOverlapXmm:permanentBoxCoreOverlap,
   rearCorePocketClearMm:lo?sep(pocket,rearCore):null,roomwardProjectionBeyondGroundFinishMm:lo?wallGround[0]-face:null,
   grossInspectionComparisonPass:passes,loadTransferringJointReleaseAllowed:false,actualWorkerPlatformFixtureAccepted:false,actualDryFireThermalSealAccepted:false}
 })
 const wallIntersections=[
  ['ground weather',coreGround],['ground rear-west',wallBox(rearGround,0,ground,true)],
  ...s.split.had.upperWalls.filter(w=>['rear-west','rear-west-return'].includes(w.id)).map(w=>['upper '+w.id,wallBox(w,ffl,upper,true)])
 ].map(([id,box])=>({id,box,nominalStockBoxIntersections:stock.filter(b=>sep(box,b.box)<0).length,adverseStockBoxIntersections:stock.filter(b=>sep(box,b.box)<=B).length,
  actualWallGravityAndDiaphragmSubstitutionAccepted:false}))
 const ledge={ribBox:rib,nearestSteel:ribNear,steelGapAfterSettingMm:ribNear.marginMm-B,glassX:glass,
  remainingGlassEachSideMm:[newNorthBearing[0]-glass[0],glass[1]-newNorthBearing[1]],existingDpcX:dpc,gapToOldDpcMm:newNorthBearing[0]-dpc[1],
  rwtNormalCarrierWestX:s.mat.protectedWater.normal.westLoggia[0],normalCarrierGapAfterSettingMm:s.mat.protectedWater.normal.westLoggia[0]-newNorthBearing[1]-B,
  continuousPositiveLedgeToGirderAccepted:false,thermalDpcAndWeatherRestorationAccepted:false}
 const receipts={access:digest([s.split.native.identity,c.candidate,c.rigidBoxes,s.split.had.groundWalls,s.split.had.upperWalls,a,access,wallIntersections,ledge]),
  railGeometry:digest([s.oldRail.transport,s.oldRail.seat,s.oldRail.fork.returnBox]),independentRailDuty:digest([s.pin.sequenceRequirements,s.pin.lockedWitness,s.pin.actualIndependentSupportVerified,s.pin.selectedComparativeStockId,selectedPin]),
  unrelated:c.receipts.unrelated,conditionalRelease:null}
 return {schema:'str-court-east-two-head-access/1',sourceNativeIdentity:c.priorNativeIdentity,candidate:q,inspectionChoice:a,allowanceMm:B,earlier,access,wallIntersections,ledge,receipts,
  previousEvidence:prior?Object.entries(prior.receipts).map(([k,v])=>({stage:k,disposition:v===null&&receipts[k]===null?'never-credited':same(v,receipts[k])?'preserved':'withdrawn-stale'})):[],
  sequence:['Retain both welded structural stem/closed boxes permanently. Inspect their exposed exterior faces only; no load transfer through a removable cover.',
  'Renew separate east rail seat only, using existing captured withdrawal corridor outside the west receiver footprint. No new worker under beam or temporary support.',
  'Before seat lock is touched, verify independent captured bearing and both signed same-state actions, measured force/displacement and positive unloaded seat gap for the complete operation.',
  'If either face unseats or standby gap closes, stop with shoe locked. No fallback bearing, no carrier release. Inspect caps can open without moving any load-carrying part.'],
  allInspectionComparisonsPass:access.every(x=>x.grossInspectionComparisonPass),existingEastFittedPathSpatiallySeparate:earlier.receiverFrameToRouteXGapAfterSettingsMm>0&&earlier.adverseThroatMm>earlier.fittedGaugeMm,
  physicalRenewalAccepted:false,independentRailSupportVerified:false,structuralJointResistanceAccepted:false,siteResistanceAccepted:false,
  decision:'Retain the force path, not a detachable closed-box coupler. The separate east rail seat is geometrically remote; measured same-state independent rail support is absent. Local dry nonstructural inspection geometry is not structural splice or rail-release approval.'}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(compileTwoHeadAccess(),null,2))
