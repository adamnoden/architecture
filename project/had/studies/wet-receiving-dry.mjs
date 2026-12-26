// G113 independent receiving-sidecar comparison, not new hardware or layout adoption.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {bindWetDrySources} from './wet-dry-sources.mjs'
import {verifyG44FeederReceipts,g44Pin} from './wet-dry-feeder.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const pin={commit:'67edcf23e54a23dc81fd2bcf73b4619ac2b1f002',tree:'e6ad9cafbb41aa862c9ee35f68a59f50e8bc8cb0',parent:'0f4e129c2e847b3a977dc3fa32b5048e2c1aa2e1',path:'project/had/studies/wet-dry-result.json',sha256:'43f9ae72cdd35c87d12595c1fa619a472854cd74e77def1c317009848b43ee52'}
const sha=b=>createHash('sha256').update(b).digest('hex')
const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:12*1024*1024})
const fmt=x=>+x.toFixed(6),x2=r=>r[0]+r[2],y2=r=>r[1]+r[3]
const ov=(a,b)=>Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>Math.hypot(Math.max(a[0]-x2(b),b[0]-x2(a),0),Math.max(a[1]-y2(b),b[1]-y2(a),0))
const row=(a,o)=>({id:o.id,plan:o.plan,overlapMm2:fmt(ov(a,o.plan)),rawGapMm:fmt(gap(a,o.plan))})
const band=(a,b,r)=>[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r]
const actualKeys={actualWestSiteAndLevel:null,actualSidecarStructureAndDryEnvelope:null,actualNewPersonnelDoorAndThreshold:null,
 actualSupplierAndAllCircuitCutover:null,actualIndependentPortAndCarrier:null,actualMovingFittedComponentAndTools:null,
 actualEndOnlyPositiveCaptureAndOldNewRest:null,actualCoilOrRigidTransferAndTest:null,actualWaterSheddingAndReceiving:null}
export function readExactG112DryReceiving(){
 assert.equal(git('rev-parse',pin.commit+'^{tree}').toString().trim(),pin.tree)
 assert.equal(git('rev-parse',pin.commit+'^').toString().trim(),pin.parent)
 const workspace=readFileSync(new URL('wet-dry-result.json',import.meta.url)),frozen=git('show',pin.commit+':'+pin.path)
 assert.equal(sha(workspace),pin.sha256,'G112 receiving predecessor drift')
 assert.equal(sha(frozen),pin.sha256,'G112 immutable receiving predecessor mismatch')
 return JSON.parse(workspace)
}
function exactG44(){
 const at=p=>git('show',g44Pin.commit+':project/ias/studies/'+p)
 return verifyG44FeederReceipts(at('room-lighting-independent-feeder.results.json'),at('room-lighting-niche.results.json')).r
}
export function evaluateDryReceivingSequence(stages,sequence){
 const ids=stages.map(v=>v.id);assert.equal(new Set(ids).size,ids.length)
 const differences=[]
 if(sequence.length!==stages.length)differences.push('COMPLETE_ORDERED_STAGE_SET_REQUIRED')
 for(const [i,s] of stages.entries()){
  const q=sequence[i];if(!q||q.id!==s.id){differences.push('MISSING_OR_REORDERED_'+s.id);continue}
  if(q.evidence!==null||q.loadedTurn!==false||q.midspanWorker!==false||q.releasesUnretained!==false||q.isolated!==s.isolationRequired||!s.required.every(v=>q.declaredRoles?.includes(v)))differences.push('UNSAFE_OR_UNPROVED_'+s.id)
 }
 return {issues:differences,declaredSequenceOnly:differences.length===0,actualSupportAndIsolationQualified:false,operationalPermission:false}
}
export function compareWetReceivingDry(g112=readExactG112DryReceiving(),settings={}){
 const q={clearWidth:675,clearLength:1200,actual:actualKeys,...settings}
 assert.equal(sha(JSON.stringify(g112)+'\n'),pin.sha256,'Exact supplied G112 receipt required')
 assert.deepEqual(Object.keys(q.actual).sort(),Object.keys(actualKeys).sort())
 assert(Object.values(q.actual).every(v=>v===null),'No invented actual receiving evidence')
 assert(q.clearWidth>0&&q.clearLength>0&&Number.isFinite(q.clearWidth)&&Number.isFinite(q.clearLength))
 const g44=exactG44(),s=g44.source,host=g112.host.selectedSouthTrial,hs=g112.host.settings,feeder=g112.feeder
 const live=bindWetDrySources().live,bg=live.bound.geometry
 assert.equal(g112.physicalAcceptance,false);assert.equal(g112.completeRouteProved,false)
 assert.deepEqual(host.outer,[1000,-3550,3009,2209]);assert.deepEqual(host.room,[1429.5,-3120.5,2150,1350])
 assert.equal(feeder.choice.axisX,3210);assert.equal(feeder.choice.sectionZ,600)
 assert.equal(g112.sameState.escapeReserveMm,17.5);assert.equal(feeder.choice.turnY,1911.25)
 const m=host.wallMassReservationMm,setting=hs.settingEach,target=hs.targetReserve,t=s.clearanceMm,actor=g112.host.installationScreen.bodyRadius
 const clearBody=2*(actor+setting+target),sideGap=2*setting+target,accessWidth=host.windowInterference.sourceApproachTargetMm
 assert.deepEqual([m,setting,target,t,actor,clearBody,accessWidth],[429.5,10,15,25,325,700,1200])
 const W=q.clearWidth,D=q.clearLength,outerW=W+2*m,outerD=D+2*m
 const outer=[host.outer[0]-sideGap-outerW,y2(host.outer)-outerD,outerW,outerD],room=[outer[0]+m,outer[1]+m,W,D]
 const cx=room[0]+W/2,cy=room[1]+D/2
 const approach=[outer[0]-accessWidth,outer[1]-accessWidth,accessWidth,outerD+accessWidth]
 const door=[outer[0],cy-clearBody/2,m,clearBody],personPath=[[approach[0]+accessWidth/2,approach[1]+accessWidth/2],[approach[0]+accessWidth/2,cy],[cx,cy]]
 const hostOccupied=[{id:'host outer',plan:host.outer},{id:'board',plan:host.board},{id:'PV',plan:host.pv},{id:'board work',plan:host.boardWorking},{id:'PV work',plan:host.pvWorking},{id:'dry aisle',plan:host.dryAisle},{id:'personnel east',plan:host.dryExternalApproach},{id:'south cargo portal',plan:host.cargoPortal},...host.cargoLanes.map(v=>({id:v.id+' full cargo sweep',plan:v.sweep}))]
 const knownExternal=[{id:'house',plan:bg.house},...bg.walkway.outerBands.map((plan,i)=>({id:'retained pedestrian-only outer band '+i,plan})),...bg.walkway.postEnvelopeRectangles.map((plan,i)=>({id:'retained independent canopy post '+i,plan})),{id:'wet pavilion',plan:bg.pavilionBody},{id:'wet south bay',plan:g112.sameState.wetExternalFixed.access.bay},...Object.entries(bg.protectedPlan).map(([id,plan])=>({id,plan})),{id:'foul-stack',plan:bg.foulStack},...g112.wetFixedRWT.map((plan,i)=>({id:'retained RWT '+i,plan}))]
 const extChecks=[{id:'sidecar',plan:outer},{id:'west approach',plan:approach}].map(c=>({...c,host:hostOccupied.map(v=>row(c.plan,v)),external:knownExternal.map(v=>row(c.plan,v))}))
 const sidecar={outer,room,approach,door,personPath,retainedOuterGapMm:sideGap,retainedOuterGapAfterSettingsMm:sideGap-2*setting,
  floorClear:[W,D],commonActorEnvelopeMm:clearBody,commonActorWidthDeficitMm:Math.max(0,clearBody-W),
  centredActorReserveAfterSettingMm:W/2-actor-setting,minimumExtraWidthToKeep15Mm:Math.max(0,clearBody-W),
  fullCargoStressWidthMm:g112.host.installationScreen.gaugeFullWidthWithSettings,fullCargoStressWidthDeficitMm:Math.max(0,g112.host.installationScreen.gaugeFullWidthWithSettings-W),
  outerAndApproachMinimumX:approach[0],negativeDesignXNotSiteEvidence:true,
  actualNewWestDoorAndPassingClear:null,actualDoorAndThresholdClosure:null,actualStationDryWeatherBoundaryAndIndependentRoof:null,actualSiteAndAccess:null,extChecks}
 const r=feeder.choice.grossHalfMm,x=feeder.choice.axisX,y=feeder.choice.turnY,z=feeder.choice.sectionZ
 const northRoom=y2(room),frontY=y2(host.outer)+t+r,weatherY=host.windowInterference.weatherPlaneDesignRelativeTrialMm
 const frontageAxis=[[cx,northRoom],[cx,frontY],[x,frontY],[x,y],[feeder.retained.terminal[0],y]]
 const frontBand=band(frontageAxis[1],frontageAxis[2],r)
 const faceGaps=[frontBand[1]-y2(host.outer),weatherY-y2(frontBand)],remainingFront=Math.max(...faceGaps)
 const windows=host.windowInterference.windowRows.map(w=>({id:w.id,rawBand:w.rawBand,carrierProjectionOverlapMm:Math.max(0,Math.min(x2(frontBand),w.rawBand[1])-Math.max(frontBand[0],w.rawBand[0])),belowSillMm:w.sill-z-r,actualWindowMaintenanceAndShade:null}))
 const directY=y2(host.room)-t-r,southY=host.outer[1]-t-r
 const directHostAxis=[[cx,directY],[x,directY]],southAxis=[[cx,southY],[x,southY]]
 const directHostBand=band(...directHostAxis,r),southBand=band(...southAxis,r)
 const lateralAlternatives={
  frontage:{axis:frontageAxis,axisZ:z,bands:frontageAxis.slice(1).map((b,i)=>band(frontageAxis[i],b,r)),lateralBand:frontBand,openingFaceReserveAfterSettingsMm:fmt(remainingFront-2*setting-accessWidth),
   targetReserveMm:target,shortfallTo15Mm:fmt(Math.max(0,accessWidth+2*setting+target-remainingFront)),minimumFrontageForThisBearingMm:accessWidth+2*setting+target+2*r+t,remainingFrontWidthsMm:faceGaps,widestRemainingFrontWidthMm:remainingFront,
   sourceFrontageWidthMm:host.windowInterference.frontageClearWidthMm,windows,actualContinuousLowFrontageRoute:false,actualWeatherPierAndIndependentTurnStation:null},
  directHost:{axis:directHostAxis,band:directHostBand,conflicts:hostOccupied.filter(o=>o.id!=='host outer').map(o=>row(directHostBand,o)).filter(o=>o.overlapMm2>0),actualIndependentConnection:null},
  south:{axis:southAxis,band:southBand,conflicts:hostOccupied.filter(o=>o.id!=='host outer').map(o=>row(southBand,o)).filter(o=>o.overlapMm2>0),actualIndependentConnection:null}}
 const grade=host.sourceExteriorGradeComparatorMm,hostLocalZ=z-grade
 const highTrial={declaredGradeComparatorMm:grade,localMouthZ:hostLocalZ,localBandZ:[hostLocalZ-r,hostLocalZ+r],sourceCarriageHeadroomMm:s.requiredCarryHeadroomMm,
  rawHeadroomReserveMm:hostLocalZ-r-s.requiredCarryHeadroomMm,reserveAfterG44SettingMm:hostLocalZ-r-s.requiredCarryHeadroomMm-t,
  rawSupportThicknessOrGradeRiseBefore25SettingLostMm:hostLocalZ-r-s.requiredCarryHeadroomMm-t,
  actualFloorGradeAndHeadroom:null,actualIndependentCarrierSupports:null,actualElevatedReachAndReceiving:null,actualWeatherFireEnvelope:null}
 const pri=g44.cases.hall.renewal,stock=s.stock,w=s.platform.optimisticSquareMm,reach=s.platform.reachMm,receiverWidth=s.receiverWidthMm
 const fit=([a,b])=>({required:[a,b],orientations:[[W-a,D-b],[W-b,D-a]],anyFit:(W>=a&&D>=b)||(W>=b&&D>=a)})
 const bodyCoil=pri.stationRequirements.bodyAndCoilMm,twoCoil=pri.stationRequirements.sameEndTwoCoilLinearReferenceMm
 const historicalPlatform=s.platform.historicalInventoryXYMm
 const lateralBodyReceiverWidth=w+receiverWidth+3*t,commonLateralWidth=clearBody+receiverWidth+2*t
 // If X widths overlap, the fixed axis-aligned worker must be beyond the
 // full receiver. This is a necessary screen, not an exhaustive kinematic proof.
 const lateralPossible=W>=lateralBodyReceiverWidth,depthReceiverLimit=D-w-3*t
 const reachReceiverLimit=reach-w/2-t,verticalDelta=Math.abs(hostLocalZ-s.platform.shoulderMm)
 const raisedPlanReach=Math.sqrt(Math.max(0,reach**2-verticalDelta**2)),raisedReceiverLimit=raisedPlanReach-w/2-t
 const flatReceiverLimit= Math.max(0,lateralPossible?D-2*t:Math.min(depthReceiverLimit,reachReceiverLimit))
 const elevatedReceiverLimit=Math.max(0,lateralPossible?D-2*t:Math.min(depthReceiverLimit,raisedReceiverLimit))
 const flatPieceLimit=Math.max(0,flatReceiverLimit-t),elevatedPieceLimit=Math.max(0,elevatedReceiverLimit-t),emptyPieceLimit=Math.max(0,D-t)
 const spans=frontageAxis.slice(1).map((b,i)=>({from:frontageAxis[i],to:b,axisLengthMm:Math.hypot(b[0]-frontageAxis[i][0],b[1]-frontageAxis[i][1])}))
 const count=(L,limit)=>limit>0?Math.ceil(L/limit):null
 const sectionBreaks=spans.map(v=>({...v,emptyRoomMinRigs:count(v.axisLengthMm,emptyPieceLimit),narrowRoomFlatOperatorMinRigs:count(v.axisLengthMm,flatPieceLimit),narrowRoomRaisedOperatorMinRigs:count(v.axisLengthMm,elevatedPieceLimit),actualStationPlacementAndLoadedSupport:null}))
 const sum=k=>sectionBreaks.some(v=>v[k]===null)?null:sectionBreaks.reduce((n,v)=>n+v[k],0)
 const priorStraightSpan=feeder.operations.northStockWithdrawal.spanMm
 const naturalSpans=[m,-y2(host.outer),s.externalFinishMm,y-s.externalFinishMm,feeder.retained.terminal[0]-x]
 const receiverLength=s.receiverLengthMm
 const stationReceiver=[cx-receiverWidth/2,northRoom-receiverLength,receiverWidth,receiverLength],coilPlan=[cx-stock.coilFootprintMm/2,room[1]+t,stock.coilFootprintMm,stock.coilFootprintMm],workerPlan=[cx-w/2,y2(coilPlan)+t,w,w]
 const oneCoilWithReceiverLength=receiverLength+w+stock.coilFootprintMm+4*t,twoCoilsWithReceiverLength=oneCoilWithReceiverLength+stock.coilFootprintMm+t
 const renewal={oneCoilAndWorkerPlanTrial:{receiver:stationReceiver,coil:coilPlan,worker:workerPlan,workerReceiverOverlapMm2:fmt(ov(workerPlan,stationReceiver)),workerCoilOverlapMm2:fmt(ov(workerPlan,coilPlan)),sourceOneCoilOnlyNotFullOperation:true},separateLinearReceiverAndCoil:{requiredOneCoilLengthMm:oneCoilWithReceiverLength,oneCoilLengthDeficitMm:Math.max(0,oneCoilWithReceiverLength-D),requiredTwoCoilsLengthMm:twoCoilsWithReceiverLength,twoCoilsLengthDeficitMm:Math.max(0,twoCoilsWithReceiverLength-D),scope:'Mutually separate linear receiver, worker and old/new coil rests with settings; alternative verified positive transfer could use different geometry; none assumed.'},oneCoilAndWorker:fit(bodyCoil),sameEndOldNewCoils:fit(twoCoil),actualHistoricalPlatformWithSetting:fit(historicalPlatform.map(n=>n+2*t)),historicalPlatformAndCoil:pri.stationRequirements.historicalPlatformInventoryAndCoilOptionsMm.map(fit),
  lateralWorkerReceiverWidthMm:lateralBodyReceiverWidth,lateralDeficitMm:Math.max(0,lateralBodyReceiverWidth-W),commonActorAndIndependentReceiverWidthMm:commonLateralWidth,commonActorAndReceiverDeficitMm:Math.max(0,commonLateralWidth-W),optimisticCombinedLowerBoundsMm:[commonLateralWidth,Math.max(...twoCoil)],
  axialWorkerBeyondReceiver:{depthReceiverLimitMm:depthReceiverLimit,planReachLimitMm:reachReceiverLimit,gradeSensitivityRaisedPlanReachMm:fmt(raisedPlanReach),gradeSensitivityRaisedReachReceiverLimitMm:fmt(raisedReceiverLimit),flatReceiverLimitMm:fmt(flatReceiverLimit),raisedReceiverLimitMm:fmt(elevatedReceiverLimit),flatRigidPieceLimitMm:fmt(flatPieceLimit),raisedRigidPieceLimitMm:fmt(elevatedPieceLimit),actualErgonomicsAndStationKeeping:null},
  priorStraight:{spanMm:priorStraightSpan,onePieceRigidLengthLowerBoundMm:priorStraightSpan+t,emptyStationAxialDeficitMm:Math.max(0,priorStraightSpan+t-D),minAxialWorkerFlatPieces:count(priorStraightSpan,flatPieceLimit),minAxialWorkerRaisedPieces:count(priorStraightSpan,elevatedPieceLimit)},
  naturalRetainedAxisSegments:naturalSpans.map(L=>({spanMm:L,requiredRigidLengthLowerBoundMm:L+t,emptyStationAxialDeficitMm:Math.max(0,L+t-D),actualBoundaryEndStation:null})),
  frontageNewSections:{sectionBreaks,totalPlanLengthMm:sum('axisLengthMm'),emptyRoomMinimumPieces:sum('emptyRoomMinRigs'),narrowRoomFlatOperatorMinimumPieces:sum('narrowRoomFlatOperatorMinRigs'),narrowRoomRaisedOperatorMinimumPieces:sum('narrowRoomRaisedOperatorMinRigs'),
   requiredIndependentTurns:frontageAxis.slice(1,-1),scope:'Piece-number lower bounds for each separate straight rigid axis if all endpoints used this room section; raised sensitivity hypothetically uses D−1800 at every endpoint, not actual Study level; not a universal optimum and no intermediate dry stations, turn hardware or supported fitted renewal admitted.'},
  rawAndCapRequiredMm:[stock.diameterMm+2*stock.radialAllowanceMm,stock.capDiameterMm+2*stock.radialAllowanceMm],actualMeasuredPassage:null,actualRealCoilBendingAndPullForce:null,actualSeparateOldRestAndNewPresenter:null}
 const protocolStages=pri.protocol.stages
 const declared=protocolStages.map(v=>({id:v.id,declaredRoles:v.required,isolated:v.isolationRequired,midspanWorker:false,loadedTurn:false,releasesUnretained:false,evidence:null}))
 return {schema:'had-g113-independent-dry-receiving/1',source:{G112:pin,G44:g44Pin,actualCurrentG112SourceAccount:g112.sourceAccount.geometryDigest,priorExactSourceAttested:true},
  retained:{hostOuter:host.outer,hostRoom:host.room,board:host.board,pv:host.pv,boardWorking:host.boardWorking,pvWorking:host.pvWorking,dryAisle:host.dryAisle,personnelEast:host.dryExternalApproach,cargoSweeps:host.cargoLanes.map(v=>v.sweep),studyAxis:[x,y,z],escapeReserveMm:g112.sameState.escapeReserveMm,localReceiver:feeder.retained.studyReceiver,localStorage:feeder.retained.storage},
  settings:q,sidecar,lateralAlternatives,highTrial,renewal,
  protocol:{sourceStages:protocolStages,declaredSequence:declared,verification:evaluateDryReceivingSequence(protocolStages,declared),
   priorStationConflictsRetained:{podReceiverMm2:feeder.operations.podAisleOverlapMm2,studyCornerWorker:feeder.operations.cornerWorker.westSideExcludedByUnion,studyReceiverConflicts:feeder.operations.studyReceiverConflicts,offAxisCabinetDeficitMm:feeder.route.alternativeSouthOffAxis.unchangedCabinetSideDeficitMm},
   actualIndependentlyCapturedMovingAndStationaryEnds:null,actualSafeOldAndNewRest:null,actualAllReleaseReinstatementAndElectricalTesting:null},
  actual:q.actual,completeDryRenewalQualified:false,physicalAcceptance:false,operationalPermission:false,adoptedHouse:false,
  decision:'REJECT represented independent 675×1200 sidecar operation. No common actor route, lateral receiver or old/new rest proof; low frontage sacrifices protected width, alternative host and south routes obstruct existing duties, external raised route and separate short fitted end stations unqualified. No new wet/dry route withdrawn or released.'}
}
