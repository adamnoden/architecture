// G116 compact indoor pressure-joint screen. This is a new comparison, not a
// change to native trunk, retained cold/riser, house, or four-duty source.
import assert from 'node:assert/strict'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
import {pathSeparation} from './service-interface-geometry.mjs'
const f=n=>{const v=+n.toFixed(6);return Object.is(v,-0)?0:v},min=a=>Math.min(...a),end=(a,i)=>a[i]+a[i+3]
const actualKeys=Object.freeze({actualNativePortAndManifold:null,actualMatchedFittingAndTool:null,actualReachAndIndependentPlatform:null,actualAllStationaryTailsAndMovingCapture:null,actualEachIndependentPressureIsolationAndBleed:null,actualIndependentDrainAndBlockedWarning:null,actualReplacementHeatAndDHW:null,actualOldVesselRetirementAndControls:null,actualRadiatorBranchAndHeatContinuity:null,actualSupplyAndTemperature:null,actualFrostProtectionOnPowerLoss:null,actualIndependentLoadPathAndThermalMovement:null,actualSiteLevelsAndOutfall:null})
export const compactBranchTrial=Object.freeze({
 stationYs:Object.freeze([4230,4460,4690,4920]),nominalZ:2945,
 // Owner's independent lower-bound comparison only. The previous exact receipt
 // does not contain this newly proposed protected boundary or shoulder pose.
 independentEscapeOuterLimitX:10577.974299,
 ownerCentreReachMm:677.277,
})
const cdist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const pbox=(a,b,r)=>[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.min(a[2],b[2])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r,Math.abs(a[2]-b[2])+2*r]
function ensureExact(g115,g114,g112){
 assert.equal(g115.schema,'had-g115-detached-maintenance/1')
 assert.equal(g115.physicalAcceptance,false)
 assert.deepEqual(g115.sameState.retainedCold,g114.sameState.retainedCold)
 assert.deepEqual(g114.sameState.retainedCold,g114.wet.source.retainedCold)
 assert.deepEqual(g115.interfaces.compactHouse.retainedCold,g114.sameState.retainedCold)
 assert.deepEqual(g115.g114Fit.riser,g114.wet.fit.riser)
 assert.deepEqual(g115.sameState.house,[0,0,12000,12000])
 assert.deepEqual(g114.wet.retainedBoxes.find(v=>v.id==='native-packet/2').box,g112.trunk.nativeTrunk.packets[1].box)
 assert.deepEqual(g115.interfaces.wetConnection.pressure.sourceFlow,g112.trunk.pressureDrainage.sourceFlow)
 assert.deepEqual(g112.trunk.pressureDrainage.sourceFlow,{litresPerMinute:65,components:[20,45],verifiedSupply:false})
}
export function compareReuseBranch(g115,g114,g112,actual=actualKeys){
 ensureExact(g115,g114,g112)
 assert.deepEqual(actual,actualKeys,'No invented native port, hardware, pressure, support or site evidence')
 const packet=g114.wet.retainedBoxes.find(v=>v.id==='native-packet/2').box,
    fixedX=end(packet,0),profiles=g114.wet.retainedPipes,boxes=g114.wet.retainedBoxes,
    prior=g115.interfaces.settings,margin=prior.targetMm,bodyRadius=prior.bodyRadiusWithSettingsAndTarget,
    fit=g114.wet.fit,head=g115.interfaces.compactHouse.rows[0].ceilingReserveMm+end(g115.interfaces.compactHouse.rows[0].sweep,2),
    sourceReach=g115.dry.reach.baseline.limitMm,sourcePlatformDeck=g115.dry.reach.baselineDeckSensitivity.sourceDeckMm,
    shoulderAboveDeck=g115.dry.reach.baseline.sourceShoulderLocalMm-sourcePlatformDeck,
    oldRadius=prior.compactRenewalEnvelopeRadius,cutLimit=compactBranchTrial.independentEscapeOuterLimitX
 assert.equal(fixedX,10511);assert.equal(head,3170);assert.equal(oldRadius,117);assert.equal(margin,15)
 const ids=['dhw-hot','dhw-return','heating-flow','heating-return'],ys=compactBranchTrial.stationYs,z=compactBranchTrial.nominalZ,
  rawMaxRadius=cutLimit-fixedX,westShift=oldRadius-rawMaxRadius
 const sources=ids.map(id=>{const q=profiles.find(v=>v.id==='retained-arrival/'+id);assert(q);return q})
 const pathRows=(p,r,ownArrival)=>({
  pipes:profiles.filter(q=>q.id!==ownArrival).map(q=>({id:q.id,reserveMm:f(pathSeparation(q.points,p)-q.radius-(q.sagitta??0)-r)})),
  boxes:boxes.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(p,q.box,r))}))
 })
 const bodyX=cutLimit+bodyRadius
 const roomEast=fit.room[0]+fit.room[2],requiredEscapeWidth=2*bodyRadius,
  availableEastOfCapture=roomEast-cutLimit,independentPlatformWidth=g115.dry.reach.optimisticPlatformPlan[2],
  localPlatformMinimumWidth=g115.dry.reach.historicalPlatform.minimumDimensionMm
 const geometry={room:fit.room,riser:fit.riser,emitterPull:fit.emitter,packet2:packet,nominalFaceX:fixedX,stations:ids.map((id,i)=>({id,point:[fixedX,ys[i],z]})),independentEscapeOuterLimitX:cutLimit,
  protectedCorridorProxy:[cutLimit,fit.room[1],requiredEscapeWidth,fit.room[3]],bodyX,
  scope:'Owner-proposed east envelope boundary is a conditional working/escape reservation, not an independently qualified source route. All compact joints are tested, including those above the 2300 body head.'}
 function family(id,x,r){
  const releaseRows=ids.map((d,i)=>{
   const face=[x,ys[i],z],src=sources[i],arrival=src.points.at(-1),sourceR=src.radius+(src.sagitta??0),
      srcPath=[arrival,face],endX=x+r+margin,free=[endX,ys[i],z],first=[endX,ys[i],z-prior.compactTravel],
      floorRest=[endX,ys[i],r+margin]
   const straight=pathRows(srcPath,sourceR,src.id),pull=pathRows([face,free],r,src.id),lower=pathRows([free,first],r,src.id),receive=pathRows([first,floorRest],r,src.id)
   // Native packet remains a retained obstruction; a locally cut open fitting is
   // not silently excused. The connected own arrival is shown separately.
   const ownArrivalLowerReserve=f(pathSeparation(src.points,[free,floorRest])-sourceR-r)
   const siblingRows=ids.filter(q=>q!==d).map(sid=>{
    const j=ids.indexOf(sid),other=[x,ys[j],z]
    return {id:sid,sameFittedEnvelopeSpacingMm:f(cdist(face,other)-2*r),otherStationaryArrivalsMm:f(pathSeparation(sources[j].points,[face,free,floorRest])-sources[j].radius-(sources[j].sagitta??0)-r)}
   })
   const joinGap=cdist(arrival,face)
   return {id:d,face,sourceArrival:arrival,sourceArrivalRadiusMm:f(sourceR),installedStraightDiagnostic:{points:srcPath,lengthMm:f(joinGap),...straight},
    releaseStages:[{id:'clear native face with independent retention',points:[face,free],swept:pbox(face,free,r),...pull},
      {id:'lower while captured to 250-mm trial pause',points:[free,first],swept:pbox(free,first,r),...lower},
      {id:'continue to low first rest',points:[first,floorRest],swept:pbox(first,floorRest,r),...receive}],
    firstRest:floorRest,ownArrivalLowerReserveMm:ownArrivalLowerReserve,siblingRows,
    nativeFaceImmediateReserveMm:f(min([ys[i]-packet[1],end(packet,1)-ys[i],z-packet[2],end(packet,2)-z])-r),
    maximumFittedRadiusAtZeroTravelMm:f(cutLimit-x),zeroTravelEscapeReserveMm:f(cutLimit-(x+r)),freeOfFaceEscapeReserveMm:f(cutLimit-(endX+r)),
    minimumReservedPullTravelMm:f(r+margin),minimumCeilingReserveMm:f(head-z-r),
    actualStationaryTailAndUninterruptedMovingSupport:null,actualPressureIsolationAndDrain:null,completeRenewal:false}
  })
  const siblingPairRows=releaseRows.flatMap((a,i)=>releaseRows.slice(i+1).map((b,j)=>({a:a.id,b:b.id,straightTubeReserveMm:f(pathSeparation(a.installedStraightDiagnostic.points,b.installedStraightDiagnostic.points)-a.sourceArrivalRadiusMm-b.sourceArrivalRadiusMm)})))
  const minNonOwn=r=>min([...r.pipes.map(q=>q.reserveMm),...r.boxes.filter(q=>q.id!=='native-packet/2').map(q=>q.reserveMm)])
  const dx=bodyX-x,vertical= Math.sqrt(Math.max(0,sourceReach**2-dx**2))
  const minDeck=z-shoulderAboveDeck-vertical,maxDeck=head-prior.bodyHead-margin
  return{id,faceX:x,radiusMm:r,nativePacketEastUnmodifiedMm:fixedX,faceInsideRetainedPacketMm:f(Math.max(0,fixedX-x)),
   stations:releaseRows,minimumStaticStraightNonOwnReserveMm:min(releaseRows.map(v=>minNonOwn(v.installedStraightDiagnostic))),
   minimumAllLoweringNonOwnReserveMm:min(releaseRows.flatMap(v=>v.releaseStages.slice(1).map(minNonOwn))),
   minimumOwnArrivalAfterReleaseReserveMm:min(releaseRows.map(v=>v.ownArrivalLowerReserveMm)),
   siblingPairRows,minimumStraightSiblingReserveMm:min(siblingPairRows.map(v=>v.straightTubeReserveMm)),
   minimumZeroTravelEscapeReserveMm:min(releaseRows.map(v=>v.zeroTravelEscapeReserveMm)),minimumFreeOfFaceEscapeReserveMm:min(releaseRows.map(v=>v.freeOfFaceEscapeReserveMm)),
   reach:{conditionalStanceX:bodyX,alignedYOptimistic:true,horizontalMm:f(dx),sourceReachMm:sourceReach,sourceShoulderAboveDeckMm:shoulderAboveDeck,
    floorReachMm:f(Math.hypot(dx,z-shoulderAboveDeck)),sourceDeckTrialMm:sourcePlatformDeck,sourceDeckReachMm:f(Math.hypot(dx,z-shoulderAboveDeck-sourcePlatformDeck)),
    allowableMinDeckFromReachMm:f(minDeck),maximumDeckAtSourceHeadMm:f(maxDeck),headAllowanceDeficitMm:f(Math.max(0,minDeck-maxDeck)),
    independentReachQualified:false},
   actualProductAndPort:null,actualSupportedRest:null,qualified:false}
 }
 const cases=[family('117-radius retained face',fixedX,oldRadius),family('zero-travel radius-limit only',fixedX,rawMaxRadius),family('117 radius shifted west only',fixedX-westShift,oldRadius),
  family('radius meeting conditional east-pull projection only',fixedX,(rawMaxRadius-margin)/2)]
 return {schema:'had-g116-reuse-compact-branch/1',geometry,baselineRadiusMm:oldRadius,ownerReachComparator:{distanceMm:compactBranchTrial.ownerCentreReachMm,limitMm:sourceReach,deficitMm:f(compactBranchTrial.ownerCentreReachMm-sourceReach),scope:'Owner prior shoulder/pose comparator, not independently reproduced pose; floor and bounded platform recomputed separately.'},
  cases,bounds:{rawZeroTravelRadiusLimitMm:f(rawMaxRadius),minimumZeroTravelFaceMoveWestMm:f(westShift),fullyClearEastPullRadiusLimitMm:f((rawMaxRadius-margin)/2),
    minimumFaceMoveWestFor117FullyClearEastPullMm:f(2*oldRadius+margin-rawMaxRadius),adjacentAxisPitchMm:ys[1]-ys[0],
    caseNote:'Necessary only if complete radial envelope pulls bodily east until clear of retained packet by target, then descends. A genuinely split/no-pull fitting with rated retention must supply its own exact geometry. The zero-travel bound alone never qualifies renewal.'},
  independentActorAndEscape:{eastRawWidthMm:f(availableEastOfCapture),protectedEscapeWidthMm:requiredEscapeWidth,conditionalPlatformWidthMm:independentPlatformWidth,
   optimisticIndependentSideBySideDeficitMm:f(requiredEscapeWidth+independentPlatformWidth-availableEastOfCapture),
   sourceHistoricalPlatformMinimumWidthMm:localPlatformMinimumWidth,sourcePlatformSideBySideDeficitMm:f(requiredEscapeWidth+localPlatformMinimumWidth-availableEastOfCapture),
   scope:'Local transverse section only; alternate approach/reach must be reauthored and checked for whole operation, not assumed.'},
  retained:{cold:g114.sameState.retainedCold,windows:g115.sameState.houseWindows,riser:fit.riser,oldEmitterPull:fit.emitter,oldColdEntryIndependent:true,walkwayUtilityCarrier:false},
  retirement:{oldSafety:g112.trunk.retirement.existingSafety,oldVessels:g112.trunk.retirement.oldVessels,oldControls:g112.trunk.retirement.oldControls,oldCargo:g112.trunk.retirement.cargo,
    oldEmitter:g112.trunk.emitter.original,retainedEmitterBranch:g112.trunk.emitter.trialBranchRows.map(v=>({radiusMm:v.comparisonRadiusMm,wallReserveMm:v.westWallDropReserveMm,actual:v.actualPressurePortsAndSupport})),
    orderedPrerequisites:g112.trunk.retirement.necessarySequence,
    perDuty:ids.map(id=>({id,isolationAtBothEnds:null,verifiedZeroPressure:null,independentStationaryTailCapture:null,independentMovingSupport:null,controlledDrainAndFirstRest:null,pressureTestAndRecommission:null})),actualComplete:false},
  pressure:{sourceFlow:g112.trunk.pressureDrainage.sourceFlow,blockedDischargeStressLitres:g112.trunk.pressureDrainage.blockedDischargeDesignStressLitres,
   sourceColdReceivers:g112.trunk.pressureDrainage.sourceColdReceivers,notCreditedAsNewReceiver:true,allFourIndoorPressureJointsRequireAccessibleIsolation:true,actualPressureAndTrappedVolume:null,actualIndependentLeakCollectionAndVisibleWarning:null},
  frost:{reference:g115.interfaces.wetConnection.frost.referenceExternalGradeMm,actualSiteExposure:null,actualWaterTemperatureAndInsulation:null,actualDrainAndNoTrappedWater:null,actualLossOfPowerAndRestart:null,actualPressureThermalMovementAndLoad:null},
  actual,decision:'Retain source house and detached renewal comparison; do not adopt any compact indoor branch. Allocate a genuinely independently approached native-trunk service face and working/capture receiver outside the protected escape; otherwise specify and test a real reduced-radius captive fitting and bounded operator reach. Moving the centre west into retained packet/2 alone is not a redesigned carrier.',
  physicalAcceptance:false,siteAcceptance:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false}
}
