// G115: source-fed coupling of detached maintenance cell, retained house duties,
// pavilion working/cargo, independent pedestrian escape and protected actual ramp.
// Coordinates are design comparisons only; no physical fitting/site claim.
import assert from 'node:assert/strict'
import {finiteBends} from './incoming-water-geometry.mjs'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'

const f=n=>+n.toFixed(6), min=a=>Math.min(...a),x2=r=>r[0]+r[2],y2=r=>r[1]+r[3]
const area=(a,b)=>f(Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1])))
const pbox=(r,z=0,h=2300)=>[r[0],r[1],z,r[2],r[3],h]
const plan=b=>[b[0],b[1],b[3],b[4]]
const polyLength=p=>f(p.slice(1).reduce((l,v,i)=>l+Math.hypot(...v.map((n,k)=>n-p[i][k])),0))
const cap=(id,vertices,radius,rounded=false)=> {
 const b=rounded?finiteBends(vertices,75,3):{path:vertices,hausdorffError:0,bends:[]}
 return {id,vertices,points:b.path,radius,sagitta:b.hausdorffError,bends:b.bends}
}
const rad=p=>p.radius+(p.sagitta??0)
const clearance=(a,b)=>f(pathSeparation(a.points,b.points)-rad(a)-rad(b))
const tubesBoxes=(route,boxes)=>boxes.map(o=>({id:o.id,reserveMm:f(tubeBoxGap(route.points,o.box,rad(route)))}))
const pathPlanGap=(p,r,radius)=>f(tubeBoxGap(p.map(q=>[q[0],q[1],0]),pbox(r,-1,2),radius))
const pathRow=(path,obstacles,radius)=>obstacles.map(o=>({id:o.id,plan:o.plan,reserveMm:pathPlanGap(path,o.plan,radius)}))
const overlaps=(r,obstacles)=>obstacles.map(o=>({id:o.id,plan:o.plan,overlapMm2:area(r,o.plan)}))
const sourceRoutes=(list,side)=>list.map(q=>({id:side+'/'+q.id,points:q.pointsMm,radius:q.radiusMm,sagitta:q.sagittaMm,vertices:q.verticesMm}))
const actualHolds=Object.freeze({siteBoundaryAndLevel:null,independentSupportAndFoundation:null,actualFrameAndRoofClosure:null,
 actualFittedManifoldAndAccessibleNativeTrunkPorts:null,actualPressureIsolationAndTrappedVolume:null,actualFrostTemperatureInsulationAndPowerLoss:null,
 actualStationaryTailAndMovingCapture:null,actualDryFireWeatherAndAcousticClosure:null,actualIndependentDrainAndVisibleBlockedWarning:null,
 actualRatedExternalReceiverAndSafeOutfall:null,actualFullRetirementAndHeatContinuity:null,actualProtectedEscapeAndGradeJoin:null})
export const detachedInterfacesSettings=Object.freeze({bodyRadiusWithSettingsAndTarget:350,bodyHead:2300,settingEach:10,targetMm:15,
 wallReservation:429.5,highLaneZs:[2790,3000,2790,3000],bendR:75,compactRenewalEnvelopeRadius:117,compactEndGap:210,compactTravel:250,
 actual:actualHolds})

function foldedEscape(bound,geo,model,s,cell){
 const W=geo.walkway,C=bound.geometry.wetCell,bay=bound.previous.g112.trunk.fixed.bay,room=cell.room
 const cg=geo.cargoOperations,pav=geo.pavilionAccess
 const actorY=-3550,actorPortal=[C[0]+C[2],actorY],actorCentre=[room[0]+room[2]-350,actorY]
 const coveredEndpoint=W.centres[0],coveredPath=[actorCentre,actorPortal,[W.centres[2][0],actorY],...W.centres.slice(0,3).reverse()]
 assert.deepEqual(coveredEndpoint,[6000,-1500]);assert.deepEqual(coveredPath.at(-1),coveredEndpoint)
 const receiver=cell.gaugeFieldOutside
 assert.deepEqual(receiver,[15860,-1303,680,690]);assert.equal(y2(C),receiver[1]);assert.equal(actorY,-3550)
 assert.deepEqual(cell.actor.actorFullPath.slice(2),[actorCentre,[W.centres[2][0],actorY],...W.centres.slice(0,3).reverse()],'Exterior actor lane divergence')
 const northCourt=[C[0],y2(C),C[2],geo.pavilionBody[1]-y2(C)]
 const wait=pav.controlledApproach.waitBand
 const existingObstacles=[
 {id:'retained-south-bay',plan:bay},{id:'pavilion-body',plan:geo.pavilionBody},{id:'pavilion-working',plan:geo.pavilionWorking},
 {id:'pavilion-waiting',plan:wait},...Object.entries(cg).flatMap(([id,v])=>[{id:'pavilion-cargo/'+id,plan:v.bodySwept},{id:'pavilion-actor/'+id,plan:v.actorSwept}]),
 ...Object.entries(geo.protectedPlan).filter(([id])=>id!=='dock').map(([id,plan])=>({id,plan})),
 ...W.postEnvelopeRectangles.map((plan,i)=>({id:'retained-pedestrian-post/'+i,plan}))]
 const externalPath=coveredPath.slice(1),externalRows=pathRow(externalPath,existingObstacles,s.bodyRadiusWithSettingsAndTarget)
 const cellSiteOverlaps=overlaps(C,existingObstacles),northCourtOverlaps=overlaps(northCourt,existingObstacles),receiverOverlaps=overlaps(receiver,existingObstacles)
 const width=C[2],depth=C[3],gapNeeded=2*s.settingEach+s.targetMm
 const rawPocket=[x2(bay),y2(W.outerBands[1]),W.outerBands[2][0]-x2(bay),geo.pavilionWorking[1]-y2(W.outerBands[1])]
 const separatedPocket=[rawPocket[0]+gapNeeded,rawPocket[1]+gapNeeded,rawPocket[2]-2*gapNeeded,rawPocket[3]-2*gapNeeded]
 const lowerBound={rawPocket,separatedPocket,cellWidth:width,cellDepth:depth,
  rawDepthDeficitMm:f(depth-rawPocket[3]),separatedDepthDeficitMm:f(depth-separatedPocket[3]),separatedWidthReserveMm:f(separatedPocket[2]-width),
  requiredPavilionWorkingSouthEdgeAtLeastY:y2(C)+gapNeeded,
  cellPlusNorthReceiverDepthMm:depth+receiver[3],rawCombinedCellReceiverDepthDeficitMm:f(depth+receiver[3]-rawPocket[3]),
  separatedCombinedCellReceiverDepthDeficitMm:f(depth+receiver[3]-separatedPocket[3]),
  keepPavilionWorkingMeansCellSouthEdgeAtMostMm:geo.pavilionWorking[1]-gapNeeded-depth,
  minimumSouthShiftIfDepthAndPavilionPreservedMm:f(C[1]-(geo.pavilionWorking[1]-gapNeeded-depth)),
  minimumSouthShiftIfNorthReceiverAndPavilionPreservedMm:f(C[1]-(geo.pavilionWorking[1]-gapNeeded-depth-receiver[3])),
  westGapMm:f(C[0]-x2(bay)),southGapMm:f(C[1]-y2(W.outerBands[1])),eastGapMm:f(W.outerBands[2][0]-x2(C)),
  northRawCourtDepthMm:northCourt[3],scope:'Axis-aligned cell in the bounded pocket between retained bay, pavilion working and canopy envelopes. Lower bound does not establish another location or site.'}
 const westLink={bayEast:x2(bay),cellWest:C[0],rawWidthMm:C[0]-x2(bay),independentActorDeficitMm:f(2*s.bodyRadiusWithSettingsAndTarget-(C[0]-x2(bay))),notLongitudinalEscape:true,
  crossingFromOldEscapeAxisX:bound.previous.g112.trunk.fixed.escape,actualWeatherClosureAndDrainage:null}
 const northCandidate=[[16200,receiver[1]],[16200,receiver[1]+345],[17800,receiver[1]+345],[W.centres[2][0],receiver[1]+345]]
 const ncRows=pathRow(northCandidate,existingObstacles,s.bodyRadiusWithSettingsAndTarget)
 // Source selected folded mineral ramp, not a speculative 42m route drawn elsewhere.
 const ramp=model.gardenFailureBypass.frontApproach
 assert.deepEqual(ramp.route[0],[6000,0,0]);assert.deepEqual(ramp.route.at(-1),ramp.foot)
 assert.deepEqual(ramp.foot,[1500,-600,-1800])
 const flight0=ramp.ramps[0],rampAt=y=>f(flight0.from[2]+(y-flight0.from[1])/(flight0.to[1]-flight0.from[1])*(flight0.to[2]-flight0.from[2]))
 const endpointJoinZ=rampAt(coveredEndpoint[1]),cornerJoinZ=rampAt(W.centres[1][1])
 const fullSourceProtectedRoute=ramp.route
 const rampPrisms=[...ramp.ramps.map((v,i)=>({id:'flight-'+(i+1),plan:v.plan,axis:[v.from,v.to]})),
 ...ramp.landings.map((v,i)=>({id:'landing-'+(i+1),plan:v.plan,z:v.z}))]
 const dryObstacles=[{id:'direct-axis-dry-station',plan:bound.geometry.dryStation},{id:'shifted-board-PV-host',plan:bound.geometry.dryHost}]
 const rampDryOverlaps=rampPrisms.flatMap(v=>overlaps(v.plan,dryObstacles).map(q=>({ramp:v.id,...q})))
 const postGuard=ramp.ramps.flatMap((v,i)=>W.postEnvelopeRectangles.map((post,j)=>({flight:i+1,post:j,
  clearOverlapMm2:area(v.plan,post),guardTerritoryOverlapMm2:area([v.plan[0]-ramp.guardTerritoryEach,v.plan[1],v.plan[2]+2*ramp.guardTerritoryEach,v.plan[3]],post)}))).filter(v=>v.guardTerritoryOverlapMm2>0)
 const canopyRampOverlaps=W.outerBands.flatMap((plan,i)=>rampPrisms.map(q=>({band:i,ramp:q.id,overlapMm2:area(plan,q.plan)}))).filter(o=>o.overlapMm2>0)
 const approachGap={fromCoveredCentre:coveredEndpoint,toThreshold:[6000,0],lengthMm:1500,fromSourceRampZ:endpointJoinZ,toThresholdZ:0,
  canopyActualLevel:null,thresholdActualLevel:null,sourceRampedCentreline:[[6000,-1500,endpointJoinZ],[6000,-1200,0],[6000,0,0]],
  unqualifiedIndependentWeatherAndLevelJoin:true}
 return {cell:C,oldBay:bay,northCourt,northCourtOverlaps,receiver,receiverOverlaps,cellSiteOverlaps,lowerBound,westLink,
  northEscape:{path:northCandidate,rows:ncRows,minimumMm:min(ncRows.map(v=>v.reserveMm)),qualified:false},
  eastEscape:{insideCentre:actorCentre,portal:actorPortal,completePathToCanopyEndpoint:coveredPath,exteriorPath:externalPath,
   rows:externalRows,minimumMm:min(externalRows.map(v=>v.reserveMm)),pathLengthMm:polyLength(coveredPath),
   minimumPostMarginMm:min(externalRows.filter(v=>v.id.includes('post')).map(v=>v.reserveMm)),endpoint:coveredEndpoint,
   geometricPlanToExistingCanopyEndpointOnly:externalRows.every(v=>v.reserveMm>=0),actualIndependentGradeAndThreshold:null,completeProtectedEscape:false},
  sourceFoldedApproach:{route:fullSourceProtectedRoute,foot:ramp.foot,footprint:ramp.footprint,ramps:ramp.ramps,landings:ramp.landings,
   physicalEndpointNotSiteBoundary:true,approachGap,cornerAlternativeJoin:{xy:W.centres[1],requiredGradeZ:cornerJoinZ,actualCanopyDatum:null},
   rampDryOverlaps,postGuard,canopyRampOverlaps,actualContinuousProtectedRoute:null,actualLevelChangeAndSupport:null,
   actualCrossingAtDifferentLevels:null,noAssumedUnderpass:true,routeClearOfDryBuildings:rampDryOverlaps.every(v=>v.overlapMm2===0),completeProtectedEscape:false},
  actualOnwardEscape:null}
}

function compactHouse(bound,source,s){
 const t=bound.previous.g112.trunk,g114=bound.g114.wet
 const arrival=t.routes,packets=t.nativeTrunk.packets,head=source.wet.source.geometry.firstRCUnderside
 const retained=g114.retainedPipes.filter(v=>!v.id.startsWith('retained-arrival/'))
 const riser=g114.retainedBoxes.find(v=>v.id==='retained-riser').box
 const oldEmitter=g114.retainedBoxes.find(v=>v.id==='relocated-emitter-pull')
 const walls=source.wet.source.geometry.groundWalls.filter(v=>['utility-north','plant-intermediate-arch'].includes(v.id))
 const arch=walls.find(v=>v.id==='plant-intermediate-arch'),finishedPlantStart=arch.finishedFaces[1]
 const r=s.compactRenewalEnvelopeRadius,gap=s.compactEndGap,travel=s.compactTravel
 const sourceFace=packets[0].start;assert.deepEqual(sourceFace,[9800,5000,2945])
 const sourceCentre=t.nativeTrunk.sourceSectionCentres,portTypes={'dhw-hot':'hot','dhw-return':'return','heating-flow':'heat-flow','heating-return':'heat-return'}
 const compactRows=arrival.map((v,i)=>{
  const [x,y,z]=v.vertices.at(-1),prev=v.points.at(-2),start=Math.max(finishedPlantStart,prev[1])
  const span=f(y-start),installedSpan=[x,y-span,z,x,y,z]
  // Midpoint fitted circular moving envelope on actual final line. This
  // cannot pretend a shorter body or a reduced fitting radius is selected.
  const mid=[x,(y+start)/2,z],initial=[x-r,mid[1]-r,z-r,2*r,2*r,2*r]
  const move=i%2===0?-travel:travel,sw=[initial[0],initial[1],initial[2]+Math.min(0,move),initial[3],initial[4],initial[5]+Math.abs(move)]
  const rest=[initial[0],initial[1],initial[2]+move,...initial.slice(3)]
  const siblings=arrival.filter(q=>q!==v)
  const siblingsInstalled=siblings.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(q.points,initial,rad(q)))}))
  const siblingsSwept=siblings.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(q.points,sw,rad(q)))}))
  const siblingsRest=siblings.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(q.points,rest,rad(q)))}))
  const midpointToOtherMax=min(siblings.map(q=>pathSeparation(q.points,[mid,mid])-rad(q)))-s.targetMm
  const fixedChecks=[...retained.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(q.points,sw,rad(q)))})),
   ...g114.retainedBoxes.map(q=>({id:q.id,reserveMm:f(boxGap(sw,q.box))}))]
  const section=sourceCentre.find(q=>q.id===portTypes[v.id])
  // Native section centre mapped into both signed cross-section orientations.
  // There is no actual authored fitting/port face; these are only diagnostics.
  const branchTargets=[-1,1].flatMap(signY=>[-1,1].map(signZ=>{
   const target=[sourceFace[0],sourceFace[1]+signY*(section.xy[0]-t.nativeTrunk.sourceBand[0]/2),sourceFace[2]+signZ*(section.xy[1]-t.nativeTrunk.sourceBand[1]/2)]
   const q=cap(v.id+'/native-face-diagnostic',[v.vertices.at(-1),target],rad(v))
   const rows=tubesBoxes(q,g114.retainedBoxes.filter(o=>o.id!=='native-packet/1'))
   return {target,orientation:[signY,signZ],points:q.points,lengthMm:polyLength(q.points),riserReserveMm:f(tubeBoxGap(q.points,riser,rad(q))),
    minimumOtherRetainedBoxMm:min(rows.map(o=>o.reserveMm)),limiting:rows.sort((a,b)=>a.reserveMm-b.reserveMm).slice(0,3),actualNativePort:null}
  }))
  return{id:v.id,arrival:v.vertices.at(-1),finalStraightAfterArch:installedSpan,availablePlantStraightMm:span,
   requiredTwinConnectorFreeMm:2*gap,necessaryFreeSpanDeficitMm:f(2*gap-span),movingEnvelopeRadiusMm:r,
   initial,sweep:sw,rest,moveMm:move,siblingsInstalled,siblingsSwept,siblingsRest,
   minimumInstalledSiblingReserveMm:min(siblingsInstalled.map(q=>q.reserveMm)),minimumSweptSiblingReserveMm:min(siblingsSwept.map(q=>q.reserveMm)),minimumRestSiblingReserveMm:min(siblingsRest.map(q=>q.reserveMm)),
   optimisticNecessaryMaximumRadiusAtMidpointMm:f(midpointToOtherMax),fixedChecks,minimumFixedMm:min(fixedChecks.map(q=>q.reserveMm)),
   ceilingReserveMm:f(head-sw[2]-sw[5]),branchTargets,actualCaptiveJointAndTailSupport:null,actualMatchedToolAndAccessibleReceiver:null,qualified:false}
 })
 const width=packets[1].box[0]-(riser[0]+riser[3]),sourceFaceInsideRiser=sourceFace[0]<riser[0]+riser[3]&&sourceFace[0]>riser[0]&&sourceFace[1]<riser[1]+riser[4]&&sourceFace[1]>riser[1]
 const nativeTakeoff={sourceFace,faceInsideRetainedRiser:sourceFaceInsideRiser,eastRiserToNextNativePacketRawMm:width,twoConnectorFreeGapMm:2*gap,
  necessaryDeficitMm:f(2*gap-width),scope:'Actual native trunk reference axis and section only. No selected four-port manifold. An accessible takeoff needs a revised exposed carrier/face outside the retained riser; no alteration to retained cold credited.'}
 return {retainedCold:g114.source.retainedCold,sourceColdCrossing:t.access.internalApproach.sourceColdCrossing,retainedRooms:source.wet.source.geometry.groundWalls,
  previousArrivalStaticEnvelopeMinima:t.staticMinima,sourceOldColdAndEmitterUnchanged:true,priorEmitterTrialOnly:true,emitter:{sourceBody:t.emitter.original,trialPull:t.emitter.relocatedPull,retainedEnvelope:oldEmitter,
    branchRadius84Reserve:t.emitter.trialBranchRows[0].westWallDropReserveMm,largerPairRadius121Reserve:t.emitter.trialBranchRows[1].westWallDropReserveMm,actualRadiatorBranchCommissioned:null},
  rows:compactRows,nativeTakeoff,
  minInstalledSiblingReserveMm:min(compactRows.map(v=>v.minimumInstalledSiblingReserveMm)),minSweptSiblingReserveMm:min(compactRows.map(v=>v.minimumSweptSiblingReserveMm)),
  minRestSiblingReserveMm:min(compactRows.map(v=>v.minimumRestSiblingReserveMm)),
  minCompactAxialDeficitMm:min(compactRows.map(v=>v.necessaryFreeSpanDeficitMm)),maximumNecessaryCompactRadiusMm:min(compactRows.map(v=>v.optimisticNecessaryMaximumRadiusAtMidpointMm)),
  actualFourFittedTakeoffsAndCompactRenewal:null,actualIndependentIndoorIsolationAndCutover:null,completeCompactRenewal:false}
}

function connectWet(bound,live,cell,s,escape){
 const rack=bound.geometry.wetRack,C=bound.geometry.wetCell,room=cell.room,source=bound.g114.wet
 const prior=live.prior
 const lower=sourceRoutes(prior.lower.routes,'pavilion-lower'),upper=sourceRoutes(prior.raised.raised.routes,'house-upper')
 const bay=prior.exactFixedBay.access.bay,[aisleWest,aisleEast]=prior.exactFixedBay.access.escapeAisleX
 const oldEscape=[aisleWest,bay[1]+prior.exactFixedBay.access.inset,aisleEast-aisleWest,bay[3]-2*prior.exactFixedBay.access.inset]
 const dX=rack[0]-source.fit.rack[0],dY=rack[1]-source.fit.rack[1]
 const duties=source.operations.map(v=>({
  id:v.id,axis:[v.axis[0]+dX,v.axis[1]+dY,v.axis[2]].map(f),
  west:[source.fit.stationaryTailX[0]+dX,v.axis[1]+dY,v.axis[2]].map(f),east:[source.fit.stationaryTailX[1]+dX,v.axis[1]+dY,v.axis[2]].map(f)
 }))
 assert.deepEqual(duties.map(v=>v.west),[[15096.5,-3215.5,1120],[15096.5,-2827.5,1120],[15096.5,-3215.5,1548],[15096.5,-2827.5,1548]])
 for(const d of duties){assert.deepEqual(cell.operations.find(v=>v.id===d.id).axis,d.axis);assert.deepEqual(cell.tailClearance.find(v=>v.id===d.id+'/west-tail').points[0],d.west);assert.deepEqual(cell.tailClearance.find(v=>v.id===d.id+'/east-tail').points.at(-1),d.east)}
 // Former bay lower/upper source profiles must be retained: start/end are
 // actual previous comparison endpoints, not adopted fittings.
 const jointMap=duties.map((v,i)=>{
  const lo=lower.find(q=>q.id.endsWith('/'+v.id)),hi=upper.find(q=>q.id.endsWith('/'+v.id))
  return {...v,pavilionLowerCut:lo.vertices.at(-1),houseUpperCut:hi.vertices[0],sourceLowerRadius:rad(lo),sourceUpperRadius:rad(hi),laneZ:s.highLaneZs[i]}
 })
 const routeFamilies=[]
 function family(id,high){
  const routes=jointMap.flatMap(q=>{
   const [a,b]=[q.pavilionLowerCut,q.houseUpperCut],w=q.west,e=q.east,Z=q.laneZ
   // Lower route joins west tail from pavilion side. Upper connector must
   // arrive at the east tail from the east; a straight chord only diagnoses
   // endpoint conflicts. High trial is a proper finite-bend return/drop.
   const westDropX=room[0]-130 // high downstand stress intentionally tested against continuous wall
   const X=e[0]+353.5
   const lowerV=high?[a,[a[0],a[1],Z],[westDropX,w[1],Z],[westDropX,w[1],w[2]],w]:[a,w]
   const upperV=high?[b,[12850,b[1],b[2]],[12850,b[1],Z],[X,e[1],Z],[X,e[1],e[2]],e]:[b,e]
   return [{...cap(q.id+'/west',lowerV,q.sourceLowerRadius,high),duty:q.id,end:'west',sourceJoin:a,stationaryTail:w,actualJoint:null},
    {...cap(q.id+'/east',upperV,q.sourceUpperRadius,high),duty:q.id,end:'east',sourceJoin:b,stationaryTail:e,actualJoint:null}]
  })
  // Full actor/receiving operation from wet lane, not only static rack.
  const sweepBoxes=cell.operations.flatMap(q=>q.stages.map((st,i)=>({id:q.id+'/stage-'+(i+1),box:st.settingSweep??st.sweep})))
  assert(sweepBoxes.length>=12&&sweepBoxes.every(q=>q.box.length===6&&q.box.every(Number.isFinite)),'complete translated gauge sweeps required')
  const actorPath=cell.actor.actorFullPath,bodyR=s.bodyRadiusWithSettingsAndTarget
  const actorPlans=actorPath.slice(1).map((p,i)=>{const a=actorPath[i];return [Math.min(a[0],p[0])-bodyR,Math.min(a[1],p[1])-bodyR,Math.abs(a[0]-p[0])+2*bodyR,Math.abs(a[1]-p[1])+2*bodyR]})
  const southActorPlan=[rack[0],rack[1],rack[2],700]
  const recv=escape.receiver
  const obs=[
   {id:'retained-old-bay-escape',box:pbox(oldEscape,0,s.bodyHead)},
   ...actorPlans.map((v,i)=>({id:'new-cell-actor-sweep/'+i,box:pbox(v,0,s.bodyHead)})),
   {id:'new-cell-south-actor-aisle',box:pbox(southActorPlan,0,s.bodyHead)},
   {id:'north-gauge-receiver',box:pbox(recv,0,745)},
   {id:'cell-west-wall-continuous-mass',box:pbox([C[0],C[1],room[0]-C[0],C[3]],0,3170)},
   ...live.bound.geometry.walkwayPosts.map((p,i)=>({id:'canopy-post-territory/'+i,box:pbox(p,0,3170)})),
   ...sweepBoxes
  ]
  const actualTailCaps=cell.tailClearance.map(v=>({id:v.id,points:v.points,radius:v.radius,sagitta:v.sagitta??0}))
  assert.equal(actualTailCaps.length,8)
  const installedRows=routes.map(r=>{
   const all=tubesBoxes(r,obs),ownTailId=r.duty+'/'+r.end+'-tail'
   const otherTails=actualTailCaps.filter(p=>p.id!==ownTailId).map(p=>({id:p.id,reserveMm:clearance(r,p)}))
   const otherSourceRoutes=[...lower,...upper].filter(q=>!q.id.endsWith('/'+r.duty)||q.id.startsWith(r.end==='west'?'house-upper':'pavilion-lower')).map(q=>({id:q.id,reserveMm:clearance(r,q)}))
   const lowVertices=r.vertices.map(v=>v[2]),lowPockets=r.vertices.slice(1,-1).filter((v,i)=>v[2]<r.vertices[i][2]&&v[2]<r.vertices[i+2][2])
   return {id:r.id,lengthMm:polyLength(r.points),elevationRangeMm:[min(lowVertices),Math.max(...lowVertices)],
    oldEscapeMm:all.find(v=>v.id==='retained-old-bay-escape').reserveMm,
    newActorMm:min(all.filter(v=>v.id.startsWith('new-cell')).map(v=>v.reserveMm)),
    northReceiverMm:all.find(v=>v.id==='north-gauge-receiver').reserveMm,wallMassMm:all.find(v=>v.id==='cell-west-wall-continuous-mass').reserveMm,
    minimumGaugeSweepMm:min(all.filter(v=>v.id.includes('/stage-')).map(v=>v.reserveMm)),minimumOtherTailsMm:min(otherTails.map(v=>v.reserveMm)),
    minimumOtherSourceRoutesMm:min(otherSourceRoutes.map(v=>v.reserveMm)),all,otherTails,otherSourceRoutes,internalStrictLowPockets:lowPockets,
    actualRatedSupportsAndPressureTails:null,actualWallSleeveAndFireWeather:null,actualDrainFromAllLowPockets:null}
  })
  const pairRows=routes.flatMap((a,i)=>routes.slice(i+1).map(b=>({a:a.id,b:b.id,reserveMm:clearance(a,b)})))
  return{id,routes,installedRows,pairRows,minimumPairMm:min(pairRows.map(v=>v.reserveMm)),
   minimumOldEscapeMm:min(installedRows.map(v=>v.oldEscapeMm)),minimumNewActorMm:min(installedRows.map(v=>v.newActorMm)),
   minimumGaugeSweepMm:min(installedRows.map(v=>v.minimumGaugeSweepMm)),minimumOtherSourceMm:min(installedRows.map(v=>v.minimumOtherSourceRoutesMm)),
   minimumOtherTailsMm:min(installedRows.map(v=>v.minimumOtherTailsMm)),minimumReceiverMm:min(installedRows.map(v=>v.northReceiverMm)),
   actualIndependentSupportsAndRenewableModulePaths:null,qualified:false}
 }
 routeFamilies.push(family('straight-endpoint-diagnostic-only',false),family('high-finite-bend-return-with-local-downstand',true))
 // Independent old bay escape must remain dry and unobstructed. At the west
 // cell wall a two-ended downward turn is not available in the 35 gap.
 const interGap=C[0]-x2(bay),westVoid=C[0]-aisleEast,tailHeadroom=jointMap.map(q=>({id:q.id,
  westTailExposedInsideFaceMm:f(q.west[0]-room[0]),minimumBendAndStraightEnvelopeNeedMm:f(s.bendR+q.sourceLowerRadius+s.targetMm),
  deficitMm:f(s.bendR+q.sourceLowerRadius+s.targetMm-(q.west[0]-room[0]))}))
 const allRequiredRadius=Math.max(...jointMap.map(v=>v.sourceLowerRadius))
 const critical={bayEscape:oldEscape,sourceBayStemStations:jointMap,physicalJoinGapMm:interGap,fromOldEscapeToCellWallMm:westVoid,
  necessaryClearBendEnvelopeMm:f(s.bendR+allRequiredRadius+s.targetMm),minimumWestLinkDeficitMm:f(s.bendR+allRequiredRadius+s.targetMm-westVoid),
  minimumAxisAboveActorAtCrossingMm:f(s.bodyHead+allRequiredRadius+s.targetMm),tailHeadroom,
  scope:'Turn envelope bounds apply if full bend and radial/target budget must fit in the given independent link or near-tail space. An overhead carrier with a differently designed fitted penetration is not excluded universally but must re-enter actual support and movement proof.',
  sourcePadComparison:{sourcePadSizeMm:prior.exactFixedBay.support.size,physicalGapMm:interGap,minimumStandalonePadAndTwo35MarginsMm:prior.exactFixedBay.support.size+2*(2*s.settingEach+s.targetMm),deficitMm:prior.exactFixedBay.support.size+2*(2*s.settingEach+s.targetMm)-interGap,actualIndependentSpanningCarrier:null},
  westWallDownstandPenetratesMass:routeFamilies[1].installedRows.filter(v=>v.id.endsWith('/west')).some(v=>v.wallMassMm<0),
  independentLoadPathNotCoveredWalkway:true,actualDedicatedSupportZoneAndFittedPenetration:null}
 const flow=bound.previous.g112.trunk.pressureDrainage.sourceFlow
 assert.deepEqual(flow,{litresPerMinute:65,components:[20,45],verifiedSupply:false})
 const gross=rack[2]*rack[3]/1e6,lowerRest=source.operations[0].firstCapturedRest[2],
  upstandBudget=lowerRest-s.targetMm
 const pressure={sourceFlow:flow,grossRackAreaM2:f(gross),minimumGaugeFloorMm:lowerRest,guaranteedAdditionalCatchmentUpstandMm:upstandBudget,
  blockedVolumeStress:[1,5,20].map(minutes=>({minutes,litres:minutes*flow.litresPerMinute,minimumDepthIfEntireEmptyRackMm:f(minutes*flow.litresPerMinute/gross)})),
  noEscapeOrCanopyReceiverCredited:true,noSourceColdReceiverReuse:true,actualSupplyPressureAndTemperature:null,actualIndependentlyIsolatedVolume:null,
  actualDrainInvertSlopeAndAirBreak:null,actualEndByEndBleedAndRatedTailCapture:null,actualBlockedSafeReceivingAndWarning:null,
  protocol:['Maintain independently entered retained cold and indoor accessible isolation throughout.',
   'Qualify replacement DHW/heating and directly sensed relief; preserve safety path until witnessed old vessel drain/retirement.',
   'Isolate and verify each duty at both ends; witness open drain and zero trapped energy.',
   'Independently retain each stationary tail before releasing matched captive fitting; moving body always positively supported.',
   'No crossing of protected operator path with suspended or loaded gauge; reverse same witnessed stages after qualified independent rest.',
   'Test every isolated section, pressure/temperature and leak containment; verify no blocked discharge into new dry host, canopy, or escape.']}
 const frost={referenceExternalGradeMm:live.bound.geometry.frontApproach.authoredExteriorGrade,
  representedExternalExtensionLengthsMm:routeFamilies.map(q=>({family:q.id,lengths:q.installedRows.map(v=>({id:v.id,lengthMm:v.lengthMm}))})),
  noBuriedFrostDepthInferred:true,notCreditedHeatingOrElectricalTrace:true,actualSiteExposureTemperature:null,actualMaterialInsulationAndDrainSlope:null,
  actualStandstillCirculationPowerFailureAndFrostPlan:null,actualIndependentSupportSettlementAndThermalMovement:null,qualified:false}
 return {jointMap,routeFamilies,critical,pressure,frost,independentStationaryTailCaptureRequired:true,actualPressureFrostSupportAndConnection:null,completeConnectionProved:false}
}

export function compareDetachedInterfaces(bound,cell,settings={}){
 const s={...detachedInterfacesSettings,...settings,actual:{...actualHolds,...settings.actual}}
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(actualHolds).sort());assert(Object.values(s.actual).every(v=>v===null),'No fabricated site/pressure/support evidence')
 for(const k of ['bodyRadiusWithSettingsAndTarget','bodyHead','settingEach','targetMm','wallReservation','bendR','compactRenewalEnvelopeRadius','compactEndGap','compactTravel'])assert.equal(s[k],detachedInterfacesSettings[k],'Changed represented operation must be separately source coordinated')
 assert.equal(s.highLaneZs.length,4);assert(s.highLaneZs.every(Number.isFinite))
 assert.deepEqual(bound.geometry.wetCell,[14617,-4715,3094,3412]);assert.deepEqual(bound.geometry.wetRack,[15081.5,-4250.5,1130,1758])
 assert.deepEqual(bound.geometry.dryStation,[1000,-4148,2714.5,2823]);assert.deepEqual(bound.geometry.dryHost,[1000,-6392,3009,2209])
 assert.deepEqual(cell.cell,bound.geometry.wetCell);assert.deepEqual(cell.rack,bound.geometry.wetRack)
 for(const k of ['physicalAcceptance','siteAcceptance','completeRouteProved','operationalPermission','adoptedHouse'])assert.equal(cell[k],false)
 assert.equal(cell.operations.length,4)
 for(const row of cell.operations){assert.equal(row.stages.length,5);assert.deepEqual(row.stages[0].from,row.initial);assert.deepEqual(row.stages.at(-1).to,row.outsideRest)
  for(const [i,stage] of row.stages.entries()){if(i>0)assert.deepEqual(row.stages[i-1].to,stage.from);assert.deepEqual(stage.from.slice(3),stage.to.slice(3));
   assert(stage.from.slice(0,3).filter((v,j)=>Math.abs(v-stage.to[j])>1e-7).length<=1)
   const raw=stage.from.slice(0,3).map((v,j)=>Math.min(v,stage.to[j])).concat(stage.from.slice(3).map((v,j)=>v+Math.abs(stage.from[j]-stage.to[j]))).map(f)
   assert.deepEqual(raw,stage.sweep,'mixed gauge sweep');assert.deepEqual([raw[0]-10,raw[1]-10,raw[2],raw[3]+20,raw[4]+20,raw[5]].map(f),stage.settingSweep,'mixed gauge setting sweep')
  }
 }
 const live=bound.previous.previous.live,source=live.source,geo=live.bound.geometry,model=source.selectedHouse.model
 assert.deepEqual(source.underSill.branches.find(q=>q.id==='plant').coordinates,bound.g114.sameState.retainedCold)
 const escape=foldedEscape(bound,geo,model,s,cell),home=compactHouse(bound,source,s),wet=connectWet(bound,live,cell,s,escape)
 return {schema:'had-wet-detached-interfaces/1',settings:s,source:{house:geo.house,retainedCold:bound.g114.sameState.retainedCold,
  retainedBay:bound.previous.g112.trunk.fixed.bay,retainedRWT:bound.previous.g112.wetFixedRWT,walkwayOnlyPedestrian:true,houseWindowsUnchanged:true},
  escape,compactHouse:home,wetConnection:wet,decision:'Reject fixed detached cell territory: pavilion working/cargo conflict, no complete onward protected escape, cross-bay retained aisle and cell transfer/clash, no actual compact renewable native takeoff. Do not certify a site or fittings.',
  actual:s.actual,physicalAcceptance:false,siteAcceptance:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false}
}
