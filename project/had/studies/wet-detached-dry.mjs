// G115 direct detached dry receiving comparison. Source-fed geometry only;
// nothing here assigns a live circuit, rated reel, support, aperture or site.
import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetDryHost,wetDryHostSettings} from './wet-dry-host.mjs'
import {tsImport} from 'tsx/esm/api'
const {bindG44FeederSources,compareWetDryFeeder}=await tsImport('./wet-dry-feeder.mjs',import.meta.url)
const {evaluateDryReceivingSequence}=await tsImport('./wet-receiving-dry.mjs',import.meta.url)
const f=x=>+x.toFixed(6),x2=r=>r[0]+r[2],y2=r=>r[1]+r[3]
const inside=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],x2(b)-x2(a),y2(b)-y2(a))
const ov=(a,b)=>Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>Math.hypot(Math.max(a[0]-x2(b),b[0]-x2(a),0),Math.max(a[1]-y2(b),b[1]-y2(a),0))
const band=(a,b,r)=>{assert(a[0]===b[0]||a[1]===b[1]);return [Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r]}
const box=(c,r)=>band(c,c,r)
const axial=(a,b,r)=>{assert.notEqual(a[0]===b[0],a[1]===b[1]);return a[0]===b[0]?[a[0]-r,Math.min(a[1],b[1]),2*r,Math.abs(a[1]-b[1])]:[Math.min(a[0],b[0]),a[1]-r,Math.abs(a[0]-b[0]),2*r]}
const row=(a,o)=>({id:o.id,plan:o.plan,overlapMm2:f(ov(a,o.plan)),gapMm:f(gap(a,o.plan))})
const hits=(a,obs)=>obs.map(o=>row(a,o)).filter(q=>q.overlapMm2>0)
const xywh=([a,b,c,d])=>[a,b,c-a,d-b]
const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const extent=ps=>[Math.min(...ps.map(q=>q[0])),Math.min(...ps.map(q=>q[1])),Math.max(...ps.map(x2)),Math.max(...ps.map(y2))]
const actualUnknown=Object.freeze({actualSupplierWestIncomingAndEveryWay:null,actualPvAndEmergencyAllSourceIsolation:null,actualReplacementStockAndFittedPassage:null,actualRatedWindingAndStraightening:null,actualAllForcesBendingCyclesAndEndRestraint:null,actualOldAndNewLoadedTransportAndRest:null,actualPermanentCarrierAndIndependentSupports:null,actualAllDryStationEndCaptureAndToolAccess:null,actualMeasuredGradePlatformStepsAndGuard:null,actualOpeningsLintelsBearingAndFoundations:null,actualFireAcousticWeatherClosureAndDrainage:null,actualProtectedApproachAndPlotExtent:null,actualHouseCornerOffAxisAndCabinet:null,actualElectricalTestsAndCutover:null})
function verifyActual(actual){assert.deepEqual(Object.keys(actual).sort(),Object.keys(actualUnknown).sort());assert(Object.values(actual).every(x=>x===null),'Unknown actual dry support/stock/site/circuit cannot be supplied by the comparison')}
function sweep(points,r,obstacles,region){
 const swept=points.slice(1).map((to,i)=>{const from=points[i],plan=band(from,to,r)
  // Region entries for these local paths partition their interiors.
  return {from,to,plan,overlaps:hits(plan,obstacles),outsideDisjointReservationMm2:region?f(Math.max(0,plan[2]*plan[3]-region.reduce((n,q)=>n+ov(plan,q),0))):null}
 })
 return {points,halfWidthMm:r,swept,overlaps:swept.flatMap((v,i)=>v.overlaps.map(q=>({segment:i,...q}))),outsideDisjointReservationMm2:region?Math.max(0,...swept.map(v=>v.outsideDisjointReservationMm2)):null,actualSupport:null}
}
export function reachAtDryStation(actorCentre,mouth,sourcePlatform,grade){
 const plan=length(actorCentre,mouth.slice(0,2)),dz=Math.abs(mouth[2]-grade-sourcePlatform.shoulderMm),h=Math.sqrt(Math.max(0,sourcePlatform.reachMm**2-plan**2)),reach=Math.hypot(plan,dz)
 return {actorCentre,mouth,sourceGradeComparatorMm:grade,sourceShoulderLocalMm:sourcePlatform.shoulderMm,localMouthMm:mouth[2]-grade,verticalDeltaMm:dz,planReachMm:f(plan),gradeReachMm:f(reach),limitMm:sourcePlatform.reachMm,gradeReserveMm:f(sourcePlatform.reachMm-reach),maxAbsoluteVerticalDifferenceMm:f(h),minimumVerticalAdjustmentMm:f(Math.max(0,dz-h)),allowableRelativeShoulderWindowMm:[f(mouth[2]-grade-h),f(mouth[2]-grade+h)],pass:reach<=sourcePlatform.reachMm,actualSupportedPlatform:null}
}
export function dryCoilSensitivity({room,axisX,z,stock,t,actor,receiver,doorY,westX,newParkedX}){
 const R=stock.coilFootprintMm/2+t,r=receiver[2]/2,north=y2(room),oldY=room[1]+R+t,newY=oldY+2*R+t
 const tangentX=axisX-stock.coilRadiusMm,oldCentre=[tangentX,oldY],newCentre=[newParkedX,newY],newActiveCentre=[tangentX,newY]
 const old=box(oldCentre,R),newPark=box(newCentre,R),newActive=box(newActiveCentre,R),coilPortal=[westX,oldY-R,room[0]-westX,newY+R-(oldY-R)]
 const rawCoils={old:box(oldCentre,stock.coilFootprintMm/2),newParked:box(newCentre,stock.coilFootprintMm/2),newPresented:box(newActiveCentre,stock.coilFootprintMm/2)}
 const oldAxis=axial([axisX,north],[axisX,oldY],r),newAxis=axial([axisX,north],[axisX,newY],r)
 const actorPortal=[westX,doorY-actor[3]/2,room[0]-westX,actor[3]]
 const outsideX=westX-600,westApproach=[westX-1200,room[1]-t,1200,north-room[1]+t]
 const ingress=sweep([[outsideX,doorY],[actor[0]+actor[2]/2,doorY]],actor[2]/2,[{id:'old rest',plan:old},{id:'new parked rest',plan:newPark},{id:'receiver',plan:receiver}],[westApproach,actorPortal,room])
 const egress=sweep([...ingress.points].reverse(),actor[2]/2,[{id:'old rest',plan:old},{id:'new parked rest',plan:newPark},{id:'receiver',plan:receiver}],[westApproach,actorPortal,room])
 const outsideRestOld=box([outsideX,oldY],R),outsideRestNew=box([outsideX,newY],R)
 const stageRegion=[westApproach,coilPortal,room]
 const presentPark=sweep([[outsideX,newY],newCentre],R,[{id:'old rest',plan:old},{id:'actor',plan:actor},{id:'receiver',plan:receiver}],stageRegion)
 const removeOld=sweep([oldCentre,[outsideX,oldY]],R,[{id:'new parked rest',plan:newPark},{id:'actor',plan:actor},{id:'receiver',plan:receiver},{id:'new exterior rest',plan:outsideRestNew}],stageRegion)
 const moveNew=sweep([newCentre,newActiveCentre],R,[{id:'actor',plan:actor},{id:'receiver',plan:receiver},{id:'old exterior rest',plan:outsideRestOld}],[room])
 const rewindNew=sweep([newActiveCentre,[outsideX,newY]],R,[{id:'actor',plan:actor},{id:'receiver',plan:receiver},{id:'old exterior rest',plan:outsideRestOld}],stageRegion)
 const directOldSiblingStress={axis:oldAxis,newOnSameTangent:newActive,grossClashMm2:f(ov(oldAxis,newActive)),rawCoilFootprintClashMm2:f(ov(oldAxis,rawCoils.newPresented)),actualSeparation:null}
 const activeOldIndependentConflicts=hits(oldAxis,[{id:'new parked rest',plan:newPark},{id:'actor',plan:actor}])
 const activeNewIndependentConflicts=hits(newAxis,[{id:'old exterior rest',plan:outsideRestOld},{id:'actor',plan:actor}])
 return {actor,receiver,actorPortal,coilPortal,westApproach,actorIngress:ingress,actorEgress:egress,rawCoils,oldRest:old,newParkedRest:newPark,newActiveRest:newActive,oldCentre,newCentre,newActiveCentre,
  outsideRestOld,outsideRestNew,axes:{old:[axisX,north,z,axisX,oldY,z],new:[axisX,north,z,axisX,newY,z]},oldAxis,newAxis,directOldSiblingStress,activeOldIndependentConflicts,activeNewIndependentConflicts,
  separatePortalPierMm:actorPortal[1]-y2(coilPortal),coilPortalWidthMm:coilPortal[3],actorPortalNorthReturnMm:north-y2(actorPortal),actorClearanceToReceiverMm:f(gap(actor,receiver)),
  restClearanceToRoomMm:[inside(old,room),inside(newPark,room),inside(newActive,room)],tangentGaugeReserveEastMm:x2(room)-x2(old),tangentToPortalAxisMm:tangentX,
  centredAxialCoilAtAxisDeficitMm:Math.max(0,axisX+R-x2(room)),
  localStages:[{id:'present parked new independently',...presentPark},{id:'actor in',...ingress},{id:'receive old by tangent winding',lane:oldAxis,conflicts:activeOldIndependentConflicts,actualRotaryCapture:null},{id:'old straight cargo removal with new parked',...removeOld},{id:'translate parked new transversely to tangent',...moveNew},{id:'present new by reverse tangent unwind',lane:newAxis,conflicts:activeNewIndependentConflicts,actualRotaryCapture:null},{id:'reverse new handling trial',...rewindNew},{id:'actor out',...egress}],
  actualIndependentOpeningAndClearHead:null,actualLoadedCoilMachineryAndSafeRestraint:null,actualCoilTravelAndWinding:null,
  scope:'Orthogonal translation of complete 500 coil + 25 setting proxy along separate Y lanes. Active cable is tangent to a hypothetical raw helix, not a real rated reel or loaded transfer. No assumed movement force, bending, threshold/hoist or machinery.'}
}
export function compareDetachedDry(bound,choice={}){
 const {geometry:g,g114,previous}=bound,actual=choice.actual??actualUnknown;verifyActual(actual)
 assert.equal(g114.physicalAcceptance,false);assert.deepEqual(g.dryStation,[1000,-4148,2714.5,2823]);assert.deepEqual(g.dryHost,[1000,-6392,3009,2209])
 assert.deepEqual(g.dryAxis,g114.sameState.studyAxis)
 const hs=wetDryHostSettings,m=hs.hostWallMassTrial,actorR=350,r=50
 // Recompute rather than translating a cached selected host result.
 const native=bindWetHouseSources(),hostTrial=compareWetDryHost(native,{...hs,hostOuterOrigin:g.dryHost.slice(0,2)}),host=hostTrial.selectedSouthTrial
 assert.deepEqual(host.outer,g.dryHost);assert.equal(hostTrial.installationScreen.requiredLaneWidth,2*actorR)
 const b=bindG44FeederSources(),s=b.source,t=s.clearanceMm,stock=s.stock,[x,turn,z]=g.dryAxis
 assert.deepEqual([m,t,s.receiverWidthMm,s.receiverLengthMm],[429.5,25,100,214])
 assert.equal(b.account.currentNativeDigest,g114.dry.source.nativeCurrentBinding)
 const room=[g.dryStation[0]+m,g.dryStation[1]+m,g.dryStation[2]-2*m,g.dryStation[3]-2*m],north=y2(room),mouth=[x,north,z]
 const actorX=x-s.receiverWidthMm/2-actorR-50,actorY=north-actorR,actorCentre=[actorX,actorY],actor=box(actorCentre,actorR),receiver=[x-r,north-s.receiverLengthMm,2*r,s.receiverLengthMm]
 const coils=dryCoilSensitivity({room,axisX:x,z,stock,t,actor,receiver,doorY:actorY,westX:g.dryStation[0],newParkedX:room[0]+2*(stock.coilFootprintMm/2+t)+t})
 const reach=reachAtDryStation(actorCentre,mouth,s.platform,host.sourceExteriorGradeComparatorMm)
 const actorShiftEastMm=gap(actor,receiver)-t,offsetActor=[actorCentre[0]+actorShiftEastMm,actorCentre[1]],offsetReach=reachAtDryStation(offsetActor,mouth,s.platform,host.sourceExteriorGradeComparatorMm)
 assert.equal(f(reach.gradeReachMm),644.204936);assert.equal(actorShiftEastMm,25)
 const platformPlan=box(actorCentre,s.platform.optimisticSquareMm/2+t),inventory=[s.platform.historicalInventoryXYMm[0]+2*t,s.platform.historicalInventoryXYMm[1]+2*t]
 const historicalFootprints=[inventory,[...inventory].reverse()].map(([w,h])=>{
  const closestCentre=[x2(room)-w/2,north-h/2],bestBareReach=length(closestCentre,mouth.slice(0,2))
  return {size:[w,h],closestEmptyRoomCentre:closestCentre,closestEmptyRoomPlanReachMm:f(bestBareReach),minimumPlanDeficitMm:f(Math.max(0,bestBareReach-s.platform.reachMm)),bestAtGradeMm:f(Math.hypot(bestBareReach,reach.verticalDeltaMm))}
 })
 const historicalPlatform={requiredFootprints:historicalFootprints,roomClear:room.slice(2),minimumDimensionMm:Math.min(...inventory),actorPortalDeficitMm:Math.min(...inventory)-coils.actorPortal[3],actualPlatform:null,scope:'Not a chosen product; nearest centre in empty room is optimistic even before independent receiver/rests, guarding, rated support or step access. Historical fitting cannot pass represented 700 actor portal.'}
 const deckSensitivity=q=>({sourceDeckMm:s.platform.deckMm,allowedDeckWindowIfSameShoulderAboveDeckMm:q.allowableRelativeShoulderWindowMm.map(v=>f(v-(s.platform.shoulderMm-s.platform.deckMm))),minimumRelativeDeckReductionMm:q.minimumVerticalAdjustmentMm,actualDeckAndSteps:null})
 const insetPortalCentre=[actorCentre[0],actorCentre[1]-t],insetPortalReach=reachAtDryStation(insetPortalCentre,mouth,s.platform,host.sourceExteriorGradeComparatorMm)
 const facade=host.windowInterference.weatherPlaneDesignRelativeTrialMm,frontage=[g.dryStation[0],y2(g.dryStation),g.dryStation[2],facade-y2(g.dryStation)]
 assert.equal(frontage[3],g.dryFrontage)
 const frontNeed=host.windowInterference.sourceApproachTargetMm+2*hs.settingEach+hs.targetReserve
 const windows=host.windowInterference.windowRows
 assert.deepEqual(windows.map(q=>[q.id,q.rawBand,q.sill,q.head]),g114.dry.preserved.windows.map(q=>[q.id,q.rawBand,q.sill,q.head]))
 const gLive=previous.previous.live.bound.geometry,model=previous.previous.live.source.selectedHouse.model,protectedFront=model.gardenFailureBypass.frontApproach
 assert.deepEqual(model.gardenFailureBypass.grade,host.sourceExteriorGradeComparatorMm)
 const ramps=protectedFront.ramps.map((q,i)=>({id:'retained folded front flight '+(i+1),...q})),landings=protectedFront.landings.map((q,i)=>({id:'retained folded front landing '+(i+1),...q}))
 const guards=[...ramps,...landings].map(q=>({id:q.id+' guard reservation',plan:[q.plan[0]-protectedFront.guardTerritoryEach,q.plan[1]-protectedFront.guardTerritoryEach,q.plan[2]+2*protectedFront.guardTerritoryEach,q.plan[3]+2*protectedFront.guardTerritoryEach]}))
 const frontObs=[...ramps,...landings],westBypass=model.gardenFailureBypass.groundPathEnvelope.map((plan,i)=>({id:'retained west bypass '+(i+1),plan}))
 const external=[{id:'house',plan:g.house},...g.retainedWalkway.outerBands.map((plan,i)=>({id:'pedestrian-only canopy '+i,plan})),...g.retainedWalkway.postEnvelopeRectangles.map((plan,i)=>({id:'canopy post '+i,plan})),{id:'wet pavilion',plan:gLive.pavilionBody},{id:'retained south bay',plan:g.retainedWetBay},{id:'wet detached trial cell',plan:g.wetCell},...Object.entries(gLive.protectedPlan).map(([id,plan])=>({id,plan})),{id:'foul stack',plan:gLive.foulStack},...g.retainedRwt.map((plan,i)=>({id:'RWT platform '+i,plan}))]
 const territory=[{id:'dry detached station',plan:g.dryStation},{id:'board/PV host',plan:host.outer},{id:'host approach',plan:host.dryExternalApproach},{id:'station west operation',plan:coils.westApproach},{id:'old exterior rest',plan:coils.outsideRestOld},{id:'new exterior rest',plan:coils.outsideRestNew},...host.cargoLanes.map(q=>({id:q.id+' cargo sweep',plan:q.sweep}))]
 const territoryChecks=territory.map(q=>({...q,frontClearConflicts:hits(q.plan,frontObs),guardConflicts:hits(q.plan,guards),westBypassConflicts:hits(q.plan,westBypass),externalConflicts:hits(q.plan,external)}))
 const foot=protectedFront.foot,westOutsideX=coils.westApproach[0]+600,faceRouteY=(facade+y2(g.dryStation))/2
 // Source-bound actual end of west bypass, not an arbitrary end in blank site.
 // The local west body lane can connect at the nominated comparator grade
 // only via held frontage; retained ramp guards/landing levels remain in the check.
 const escapePoints=[[westOutsideX,actorY],[westOutsideX,faceRouteY],[foot[0],faceRouteY],foot.slice(0,2)]
 const escape=sweep(escapePoints,actorR,[...external,{id:'station outer',plan:g.dryStation},{id:'board/PV host',plan:host.outer},...guards.filter(q=>q.id!=='retained folded front landing 5 guard reservation')])
 const protectedEscape=sweep(escapePoints,host.windowInterference.sourceApproachTargetMm/2,[...external,{id:'station outer',plan:g.dryStation},{id:'board/PV host',plan:host.outer},...guards.filter(q=>q.id!=='retained folded front landing 5 guard reservation')])
 const routeToFoot={...escape,protectedEscape,endpoint:foot,westBypass:model.gardenFailureBypass.bypass,protectedFrontRoute:protectedFront.route,protectedFrontFootprint:protectedFront.footprint,protectedFrontRamps:ramps,protectedFrontLandings:landings,protectedFrontGuards:guards,actualDryGradeAndConnection:null}
 // Host cargo and personnel operation to the actual front foot is not proved
 // by a local door. Test an orthogonal trial on east approach, then through the
 // retained westward frontage to the source endpoint.
 const hostEnd=host.bodyRoute.at(-1),hostEscapePoints=[...host.bodyRoute,[hostEnd[0],faceRouteY],[foot[0],faceRouteY],foot.slice(0,2)]
 const hostEscape=sweep(hostEscapePoints,actorR,[...external,{id:'dry detached station',plan:g.dryStation},...guards.filter(q=>q.id!=='retained folded front landing 5 guard reservation'),...host.cargoLanes.map(q=>({id:q.id+' moving cargo',plan:q.sweep}))])
 // G44 actual selected retained cuts and obstacles: moving the cabinet host is
 // not an edit of the Study–Cloak niche.
 const feeder=compareWetDryFeeder(b,{host:{outerXYWH:host.outer,roomXYWH:host.room,boardXYWH:host.board,pvXYWH:host.pv,boardWorkingXYWH:host.boardWorking,pvWorkingXYWH:host.pvWorking,dryAisleXYWH:host.dryAisle},axisX:x,turnY:turn,sectionZ:z,grossHalfMm:r})
 assert.deepEqual(feeder.retained.storage,g114.dry.preserved.storage);assert.equal(feeder.retained.escape.recordedReserveMm,g114.dry.preserved.escapeReserveMm)
 const studySegment=turn-s.externalFinishMm,studyAvail=g114.dry.route.studyNorthAxialRest.availableMm
 const studyNorthLimit=s.geometry.walls.find(q=>q.id==='study-cloak-north').finishedFaces[0]-s.geometry.trimMm
 assert.equal(studyNorthLimit-turn,studyAvail)
 const wallSpan=s.geometry.cloakHostFaceXMm-s.geometry.studyHostFaceXMm,wallRigid=wallSpan+t
 const finalCuts={D6:{from:[x,s.externalFinishMm,z],to:[x,turn,z],spanMm:studySegment,requiredRigidMm:studySegment+t,rawCapLengthLowerBoundMm:studySegment+stock.capLengthMm,availableMm:studyAvail,deficitMm:studySegment+t-studyAvail,receiver:xywh(feeder.operations.studyReceiverNorth),conflicts:feeder.operations.studyReceiverConflicts,cornerWestExcluded:feeder.operations.cornerWorker.westSideExcludedByUnion,actualIndependentNorthRest:null},
  D8:{from:[s.geometry.studyHostFaceXMm,turn,z],to:[s.geometry.cloakHostFaceXMm,turn,z],spanMm:wallSpan,requiredRigidMm:wallRigid,rawCapLengthLowerBoundMm:wallSpan+stock.capLengthMm,rawCapLengthReserveMm:s.receiverLengthMm-wallSpan-stock.capLengthMm,availableMm:s.receiverLengthMm,deficitMm:wallRigid-s.receiverLengthMm,forbiddenMidWallSplitX:(s.geometry.cloakHostFaceXMm+s.geometry.studyHostFaceXMm)/2,midwallActualAccess:false,actualIndependentWallEnds:null},
  cabinet:{maximumUnchangedSideMm:feeder.route.alternativeSouthOffAxis.maximumUnchangedCabinetSideMm,requiredSeparateGrossSideMm:feeder.route.alternativeSouthOffAxis.requiredSeparateGrossSideMm,deficitMm:feeder.route.alternativeSouthOffAxis.unchangedCabinetSideDeficitMm,actualPortAndTerminalChange:null}}
 assert.deepEqual([finalCuts.D6.deficitMm,finalCuts.D8.deficitMm,finalCuts.cabinet.deficitMm],[883,5,110])
 const points=[[x,north,z],[x,y2(g.dryStation),z],[x,0,z],[x,s.externalFinishMm,z],[x,turn,z],[s.geometry.studyHostFaceXMm,turn,z],[s.geometry.cloakHostFaceXMm,turn,z]]
 const segments=points.slice(1).map((to,i)=>{const from=points[i],span=length(from,to);return {id:['station north sleeve','direct frontage','house outer sleeve','D6 Study','D7 turn','D8 wall'][i],from,to,spanMm:span,rigidLowerBoundMm:span+t,installedBand:axial(from,to,r),actualIndependentEndCaptureAndSupport:null}})
 const fullStraightSpan=s.externalFinishMm-north,emptyAxial=room[3]-t
 const fullDirectPlan=segments.reduce((n,v)=>n+v.spanMm,0),turnLength=Math.hypot(2*Math.PI*stock.coilRadiusMm,stock.coilPitchMm),capacity=turnLength*stock.coilTurns
 const continuousDirectBand=axial(points[0],points[4],r),frontCarrier=axial(points[1],points[2],r)
 const movingEndStress=segments.slice(0,3).map(v=>{const dy=v.rigidLowerBoundMm,negative=axial(v.from,[x,v.from[1]-dy,z],r),positive=axial(v.to,[x,v.to[1]+dy,z],r)
  const other=segments.filter(w=>w!==v).map(w=>({id:'retained sibling '+w.id,plan:w.installedBand})),body=[{id:'actor',plan:actor},{id:'old coil rest',plan:coils.oldRest},{id:'new parked coil',plan:coils.newParkedRest},{id:'protected frontage',plan:[g.dryStation[0],frontage[1],g.dryStation[2],frontage[3]]},...frontObs]
  return {id:v.id,negative,positive,negativeConflicts:hits(negative,[...other,...body]),positiveConflicts:hits(positive,[...other,...body]),actualFittedCarrierAndEndAccess:null}
 })
 // Actual front ramp levels, not simply global comparator grade. The line
 // crosses both a near grade-changing flight and the -900 turning landing.
 const carrierHeightRows=[...ramps,...landings].filter(q=>ov(frontCarrier,q.plan)>0).map(q=>{
  const ylo=Math.max(frontCarrier[1],q.plan[1]),yhi=Math.min(y2(frontCarrier),y2(q.plan)),Z=y=>q.z??(q.from[2]+(q.to[2]-q.from[2])*(y-q.from[1])/(q.to[1]-q.from[1])),maxZ=Math.max(Z(ylo),Z(yhi))
  return {id:q.id,overlapMm2:f(ov(frontCarrier,q.plan)),yBand:[ylo,yhi],sourceMaxSurfaceZMm:maxZ,headroomMm:z-r-maxZ,reserveAfterSettingMm:z-r-maxZ-s.requiredCarryHeadroomMm-t,actualCarrierSupportDepth:null}
 })
 const grade=host.sourceExteriorGradeComparatorMm
 const boardX=host.board[0]+host.board[2]/2,boardNorth=y2(host.room),boardRear=[boardX-r,boardNorth-s.receiverLengthMm,2*r,s.receiverLengthMm],hostDirect=[x-r,boardNorth-s.receiverLengthMm,2*r,s.receiverLengthMm],stationSouthReceiver=[x-r,room[1],2*r,s.receiverLengthMm]
 const supplySpan=room[1]-boardNorth,supplyBand=axial([x,boardNorth,z],[x,room[1],z],r),supplyAxis=[[x,boardNorth,z],[x,y2(host.outer),z],[x,g.dryStation[1],z],[x,room[1],z]]
 const sameZStationaryReturn=axial([x,room[1],z],mouth,r)
 const supply={sourceOriginalEastIncoming:feeder.retained.eastIncoming,sourceLocalWays:feeder.retained.sourceBoardWay,hostOuterGapMm:g.dryStation[1]-y2(host.outer),directAxis:supplyAxis,directBand:supplyBand,spanMm:supplySpan,rigidLowerBoundMm:supplySpan+t,boardRearReceiver:boardRear,boardRearOverlapMm2:f(ov(boardRear,host.board)),directHostReceiver:hostDirect,directHostAisleOverlapMm2:f(ov(hostDirect,host.dryAisle)),stationSouthReceiver,stationSouthReceiverOldRestOverlapMm2:f(ov(stationSouthReceiver,coils.oldRest)),sameAxisReturnBand:sameZStationaryReturn,supplyReturnWindingOverlapMm2:f(ov(sameZStationaryReturn,coils.oldAxis)),actualWestIncomingAndPV:null,actualSeparateCarrierAndTermination:null,actualIndependentSupportAndDifferentialMovementAtGap:null,actualWeatherFireSealsAndAccess:null}
 const decl=g114.dry.protocol.sourceStages.map(v=>({id:v.id,declaredRoles:v.required,isolated:v.isolationRequired,midspanWorker:false,loadedTurn:false,releasesUnretained:false,evidence:null}))
 const requestedSiteExtent=extent([g.dryStation,...territory.map(q=>q.plan),coils.westApproach])
 const sourceFrontChecks=territoryChecks.filter(q=>q.frontClearConflicts.length>0)
 const southShiftToClearFoldedGuardMm=Math.max(0,y2(g.dryStation)-protectedFront.footprint[1])
 const pureSouthTranslation={requiredMinimumShiftMm:southShiftToClearFoldedGuardMm,stationNorthAtFoldedGuardMm:y2(g.dryStation)-southShiftToClearFoldedGuardMm,hostApproachMinimumY:host.dryExternalApproach[1]-southShiftToClearFoldedGuardMm,stationStillNeedsSourceFrontCarrierCrossing:true,actualSiteExtent:null,scope:'Necessary plan lower bound only for moving both bodies further south as one while holding X3210. Direct carrier still crosses active folded ramp/landing; not a proposed solution.'}
 return {schema:'had-g115-detached-dry-direct/1',source:{G114:bound.account.previous,G44:b.account,hostAccount:hostTrial.sourceAccount,scope:'Current bound immutable geometry and newly recomputed selected host only; no authored shared source changes.'},
  station:{outer:g.dryStation,room,mouth,frontage,frontageRawMm:frontage[3],requiredProtectedFrontageMm:frontNeed,rawFrontageReserveMm:frontage[3]-frontNeed,clearOfWindowsGeometryOnly:feeder.route.facadePier,windows,actualIndependentStructureAndRoof:null,actualDoorsAndFireWeatherBoundary:null},
  host,coils,reach:{baseline:reach,actorEast25:offsetReach,actorShiftEastMm,baselineDeckSensitivity:deckSensitivity(reach),actorEast25DeckSensitivity:deckSensitivity(offsetReach),actorPortalNorth25Return:insetPortalReach,optimisticPlatformPlan:platformPlan,historicalPlatform,actualGradeAndPlatform:null},routeToFoot,hostEscape:{...hostEscape,endpoint:foot},
  exterior:{territoryChecks,sourceFrontCheckIds:sourceFrontChecks.map(q=>q.id),requestedSiteExtent,hostSouthExtentMm:host.dryExternalApproach[1],pureSouthTranslation,actualSiteExtentAndProtectedRoute:null,actualFoldedRouteRetirementNotPermitted:true},
  route:{points,segments,continuousDirectBand,frontCarrier,fullDirectPlanLengthMm:fullDirectPlan,fullStraightToHouseInnerMm:fullStraightSpan,rigidLowerBoundMm:fullStraightSpan+t,emptyRoomAxialMaximumMm:emptyAxial,emptyRoomRigidDeficitMm:Math.max(0,fullStraightSpan+t-emptyAxial),movingEndStress,headroomAtComparator:{grade,axisZ:z,clearLowerFaceMm:z-r-grade,reserveAfterSettingMm:z-r-grade-s.requiredCarryHeadroomMm-t},carrierHeightRows,fittedPassage:{rawCableMouthLowerBoundMm:stock.diameterMm+2*stock.radialAllowanceMm,capMouthStrictlyOverMm:stock.capDiameterMm+2*stock.radialAllowanceMm,actualClearMouthAndFittedBody:null},helix:{turnLengthMm:f(turnLength),storedLengthMm:f(capacity),directInstalledLengthMm:fullDirectPlan,requiredRawTurns:f(fullDirectPlan/turnLength),rawCapacityReserveMm:f(capacity-fullDirectPlan),actualEndsAndReforming:null},
   finalCuts,supply,actualEndOnlyFittedReinstatement:null},
  protocol:{sourceStages:g114.dry.protocol.sourceStages,declaredSequence:decl,verification:evaluateDryReceivingSequence(g114.dry.protocol.sourceStages,decl),actualQualifiedOperation:null},
  actual,physicalAcceptance:false,siteAcceptance:false,completeDryRenewalQualified:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false,
  decision:'REJECT expanded dry territory: two direct local coil tracks can avoid parked sibling only in raw staged proxy, but actual fitted winding, board/PV source, frontage/headroom and independent house cuts fail; new room and host occupy source folded protected front access. No covered carrier or site adoption.',
  minimumDecision:{frontRoute:'Reassign two detached dry rooms and their full approaches/cargo outside the retained folded access, or explicitly reauthor and re-prove that complete route without losing N/E failure protection. No blank plot beyond the stated envelope assumed.',station:'Keep a separately supported direct receiving station with genuine separate actor and loaded cargo openings, distinct old/new rests and actual rated tangent reel/handling; independently prove measured grade and reachable end (or revise shoulder/deck relationship by derived minimum).',house:'Create a genuinely renewable short house-side branch / accessible corner: D6 requires 883 mm more north receiving length at current rigid gauge or a separately proved shorter/flexible end transfer; D8 requires 5 mm more receiver length and cabinet requires 110 mm extra separate side reserve (or a reauthored terminal interface). Do not move retained windows/stair or use concealed fabric.'}}
}
