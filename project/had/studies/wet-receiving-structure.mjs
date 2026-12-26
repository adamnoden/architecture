// G113 independent structural geometry, receiving and containment comparison.
// Older STR support geometry is retained as older, not a structural admission.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readWetSouthEntrySources} from './wet-south-entry.mjs'
import {finiteBends} from './incoming-water-geometry.mjs'
import {segmentBodyDistance} from './service-interface-geometry.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const f=n=>+n.toFixed(6),min=a=>Math.min(...a),x2=r=>r[0]+r[2],y2=r=>r[1]+r[3],area=(a,b)=>Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>{const dx=Math.max(a[0]-x2(b),b[0]-x2(a)),dy=Math.max(a[1]-y2(b),b[1]-y2(a));return dx>0||dy>0?Math.hypot(Math.max(0,dx),Math.max(0,dy)):Math.max(dx,dy)}
const plan=b=>[b[0],b[1],b[3],b[4]],rad=r=>r.radius+r.sagitta
const sha=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const pins={
 'project/had/studies/wet-dry-result.json':'f8fb443c3c24e3ad1508d495600f65c7904c8771',
 'project/had/studies/water-replan.json':'089f0dac2f2e89272dc2ea85a10c2208f2fd797d',
 'project/str/studies/house-plan.json':'d722ada30df5729852043f0010433a890e399999',
 'project/str/studies/house-supports.json':'0703a34f0a15b392b5cf534fd39f0d30fc9440e3',
 'project/str/studies/ground-interfaces.json':'4110aab34d263fbc9f8ae44f8006aed85b797406',
 'project/str/studies/physical-slab-join.json':'79b28df58f00fcf6e31a97cd376efe15a6c2566f'
}
function readPinned(path){const b=readFileSync(new URL('../../../'+path,import.meta.url));assert.equal(sha(b),pins[path],'G113 source drift: '+path);return JSON.parse(b)}
const g112Path='project/had/studies/wet-dry-result.json'
export const wetReceivingStructureSettings={
 eastJamb:11050,setting:10,reserve:15,bodyRadius:325,head:2300,
 sidecar:{outer:[-569,-3400,1534,2059],clear:[-139.5,-2970.5,675,1200],westDoor:[-569,-2720.5,429.5,700],westApproach:[-1769,-4600,1200,3259]},
 primaryBlocked:false,reliefBlocked:false,spillBlocked:false,commonReceiver:false,receiverSubmerged:false,
 spillIntoDry:false,warningVisible:true,closureAvailable:true,sharedColdReceiver:false,sharedRWT:false,sharedCanopy:false,
 independentBothEndIsolation:true,stationaryAndMovingCapture:true,workerBelowSuspendedLoad:false,
 actual:{archStrengthAndReactions:null,archFrameAndSupport:null,classifiedDoorAndEgress:null,bodyAndToolLoad:null,
  sidecarFireAndWeather:null,hostRoofAndRainwater:null,actualFoundations:null,actualSiteAndBoundary:null,actualGrades:null,
  actualTransportAndRest:null,actualPressureAndReleaseDuration:null,actualDrainableInventory:null,
  actualDrainFlowAndInvert:null,actualReceiverDestinationAndHighWater:null,actualCatchmentAndLiner:null,actualWarnAndSafeDischarge:null}
}
function ring(raw,a){
 const span=raw[1]-raw[0],half=span/2,R=(half*half+a.rise*a.rise)/(2*a.rise),centre=(raw[0]+raw[1])/2,cz=a.head-R,t=a.radialRing
 const dx=t*half/R,dz=t*(R-a.rise)/R,theta=Math.acos(half/R)
 const points=r=>Array.from({length:49},(_,i)=>{const q=theta+(Math.PI-2*theta)*i/48;return [f(centre+r*Math.cos(q)),f(cz+r*Math.sin(q))]})
 return {raw,span,centre,R:f(R),circleCentreZ:f(cz),spring:a.spring,head:a.head,thickness:t,innerSpring:[[raw[0],a.spring],[raw[1],a.spring]],
  outerSpring:[[f(raw[0]-dx),f(a.spring+dz)],[f(raw[1]+dx),f(a.spring+dz)]],outerEndsX:[f(raw[0]-dx),f(raw[1]+dx)],crown:a.head+t,
  innerArcDrawing:points(R),outerArcDrawing:points(R+t),idealUnitLoadParabolicHOverW:f(span/(8*a.rise)),
  scope:'Finite radial ring sector/end faces, not a full outer disk or a bearing/thrust/strength acceptance.'}
}
function ringCross(row,r,a){
 const R=r.R,x=row.x,z=row.z,q=Math.min(x-r.raw[0],r.raw[1]-x)-row.radius-a.actualRadialFinish
 const rz=R-Math.hypot(x-r.centre,z-r.circleCentreZ)-row.radius-a.actualRadialFinish
 return f(z+row.radius>a.spring?Math.min(q,rz):q)
}
export function compareWetReceivingStructure(g112=readPinned(g112Path),input={}){
 const s={...wetReceivingStructureSettings,...input,sidecar:{...wetReceivingStructureSettings.sidecar,...input.sidecar},actual:{...wetReceivingStructureSettings.actual,...input.actual}}
 assert.deepEqual(g112,readPinned(g112Path),'Exact G112 result required')
 assert.equal(g112.schema,'had-coordinated-wet-electrical/1')
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetReceivingStructureSettings.actual).sort())
 assert(Object.values(s.actual).every(v=>v===null),'No actual structural/site/receiving evidence invented')
 const src=readWetSouthEntrySources(),g=src.wet.source.geometry,m=src.selectedHouse.model,a=m.internalArchControls
 const had=readPinned('project/had/studies/water-replan.json')
 assert.deepEqual(had.model.internalArchControls,a)
 const wall=g.groundWalls.find(v=>v.id==='plant-intermediate-arch'),spine=g.groundWalls.find(v=>v.id==='service-spine'),oldSTR=readPinned('project/str/studies/house-plan.json'),supports=readPinned('project/str/studies/house-supports.json'),ground=readPinned('project/str/studies/ground-interfaces.json'),slab=readPinned('project/str/studies/physical-slab-join.json')
 const olderWall=oldSTR.ground_walls.find(v=>v.id===wall.id),olderPaired=supports.paired_plan_snapshot.ground_walls.find(v=>v.id===wall.id),oldGround=ground.foundation_routes.find(v=>v.id===wall.id),oldTransfer=slab.upper_wall_opening_transfers.find(v=>v.lower===wall.id)
 assert.deepEqual(wall.holes,[[9650,10925]]);assert.deepEqual(olderWall.holes,[[9650,11050]]);assert.deepEqual(olderWall,olderPaired)
 assert.deepEqual(oldGround.holes,olderWall.holes);assert.deepEqual(oldTransfer.hole,olderWall.holes[0])
 const upper=m.upperWalls.find(v=>v.id===oldTransfer.upper);assert.deepEqual(upper.a,wall.a);assert.deepEqual(upper.b,wall.b);assert.deepEqual(upper.structuralCore,wall.structuralCore)
 const oldRing=ring(wall.holes[0],a),trial=ring([wall.holes[0][0],s.eastJamb],a),eastDoor=ring(g.plantArch.rawY,a)
 const clear=(v)=>({
  westRawPier:v.raw[0]-wall.a[0],eastRawPierToInnerFace:g.wallX[0]-v.raw[1],
  westRingToSpineCore:f(v.outerEndsX[0]-spine.structuralCore[1]),westRingToSpineFinished:f(v.outerEndsX[0]-spine.finishedFaces[1]),
  eastRingToExternalInnerFace:f(g.wallX[0]-v.outerEndsX[1]),ceilingRaw:g.firstRCUnderside-v.crown,
  minimumRingSettingAndTargetReserve:f(min([v.outerEndsX[0]-spine.finishedFaces[1],g.wallX[0]-v.outerEndsX[1],g.firstRCUnderside-v.crown])-2*s.setting-s.reserve)
 })
 const [ys,yn]=wall.finishedFaces
 const externalRingPlan=[g.wallX[0],eastDoor.outerEndsX[0],g.wallX[1]-g.wallX[0],eastDoor.outerEndsX[1]-eastDoor.outerEndsX[0]],trialRingPlan=[trial.outerEndsX[0],wall.structuralCore[0],trial.outerEndsX[1]-trial.outerEndsX[0],wall.structuralCore[1]-wall.structuralCore[0]]
 const oldRows=g112.trunk.archRows.find(v=>v.id===wall.id)
 const crossings=oldRows.rows.map(v=>{const r=g112.trunk.routes.find(q=>q.id===v.id);const trialReserve=ringCross({...v,radius:rad(r)},trial,a);return {id:v.id,x:v.x,z:v.z,radius:f(rad(r)),oldReserve:v.minimumReserveMm,newReserve:trialReserve,straightAcrossFullFinishedThickness:v.straightAcrossFiniteThickness,actualSleeveAndSupport:null}})
 const cargo=g112.trunk.retirement.cargo.map(v=>({id:v.id,prisms:v.oldNativeSweptPrisms,rawNorthFaceGap:f(min(v.oldNativeSweptPrisms.map(b=>b[1]-yn))),actualRetirement:v.actualRetirement}))
 const arch={currentHadWall:wall,currentUpperLoadWall:upper,olderStrWall:olderWall,olderStrGroundRoute:oldGround,olderStrTransfer:oldTransfer,
  priorStrWidthMatchesTrial:s.eastJamb===olderWall.holes[0][1],olderStrWallThicknessMm:olderWall.t,currentFinishedThicknessMm:wall.t,currentStructuralThicknessMm:wall.structuralCore[1]-wall.structuralCore[0],
  oldRing,trialRing:trial,oldClearances:clear(oldRing),trialClearances:clear(trial),widthChange:s.eastJamb-wall.holes[0][1],
  rawFinishedWallY:wall.finishedFaces,structuralCoreY:wall.structuralCore,
  nativeDoorRing:eastDoor,internalRingStructuralPlan:trialRingPlan,perpendicularDoorRingPlan:externalRingPlan,
  perpendicularRingXGap:f(g.wallX[0]-trial.outerEndsX[1]),perpendicularRingYOverlap:f(Math.max(0,Math.min(yn,eastDoor.outerEndsX[1])-Math.max(ys,eastDoor.outerEndsX[0]))),
  nativeEastGroundSupport:{source:g.outerServiceArch.supports.source,fullX:g.outerServiceArch.supports.fullX,beamZ:g.outerServiceArch.supports.beamZ,
   ringEndToSupportProjectedXGap:f(g.outerServiceArch.supports.fullX[0]-trial.outerEndsX[1]),scope:'Separated elevation; projected X does not qualify arch-to-foundation load transfer.'},
  crossings,oldCargoNearWall:cargo,
  maximumAdditionalNorthProjectionWithoutConsumingOldCargoTargetMm:f(min(cargo.map(v=>v.rawNorthFaceGap))-s.setting-s.reserve),
  idealFixedLineLoadHorizontalThrustRatio:f((trial.span/oldRing.span)**2),
  actualThrustBearingAndTiedOrthogonalPiers:null,actualNewArchAndHead:null,actualStructuralApproval:false,adopted:false}
 // Retained Plant cold L is the governing approach boundary. Test full body
 // at south/north faces and whole finite 194-thick crossing, not just X widths.
 const cold=src.underSill.branches.map(c=>{const p=finiteBends(c.coordinates,75,1);return {id:'cold/'+c.id,points:p.path,radius:src.material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+s.setting,sagitta:p.hausdorffError,sourceVertices:c.coordinates}})
 const coldPlant=cold.find(v=>v.id==='cold/plant'),coldCross=coldPlant.sourceVertices.find(p=>p[0]===10245&&p[1]===3370)
 assert.deepEqual(coldCross,[10245,3370,2260])
 const coldRadius=rad(coldPlant),dryWidth=2*(s.bodyRadius+s.setting+s.reserve),coldEast=coldCross[0]+coldRadius,finishedEast=s.eastJamb-a.actualRadialFinish
 const interval=[coldEast+dryWidth/2,finishedEast-dryWidth/2],cx=(interval[0]+interval[1])/2
 const bodyRows=[...cold,...g112.trunk.routes].map(r=>{
  const face=y=>f(min(r.points.slice(1).map((b,i)=>segmentBodyDistance(r.points[i],b,[cx,y],[0,s.head],s.bodyRadius)))-rad(r)-s.setting)
  const sweep=[cx-s.bodyRadius,ys-s.bodyRadius,0,2*s.bodyRadius,yn-ys+2*s.bodyRadius,s.head]
  return {id:r.id,southFaceReserve:face(ys),northFaceReserve:face(yn),continuousConservativeBodySweepReserve:f(tubeBoxGap(r.points,sweep,rad(r))-s.setting)}
 })
 const aisle=g112.trunk.rack.southAisle.aisle,rack=g112.trunk.rack.southAisle.rack
 assert.deepEqual(rack,[9960,3905.9,1130,1758]);assert.deepEqual(aisle,[9960,3905.9,1130,700])
 const accessAfterArch=[[cx,yn],[cx,aisle[1]+aisle[3]/2]]
 const oldCargoApproach=cargo.flatMap(c=>c.prisms.map((b,i)=>({id:c.id+'/'+i,reserve:f(tubeBoxGap(accessAfterArch.map(p=>[...p,0]),[b[0],b[1],-1,b[3],b[4],2],s.bodyRadius+s.setting))})))
 const incumbent=src.occupied.plant
 const incumbentApproach=Object.entries({cylinder:incumbent.cylinder.station,buffer:incumbent.primaryBuffer.station,cylinderWork:incumbent.cylinder.workingEast,riser:incumbent.riserGross,controls:incumbent.controlsHydraulics,emitter:g112.trunk.emitter.relocatedPull}).map(([id,b])=>({id,reserve:f(tubeBoxGap(accessAfterArch.map(p=>[...p,0]),[b[0],b[1],-1,b[2],b[3],2],s.bodyRadius+s.setting))}))
 const sourceGauge=g112.trunk.rack.sourceGauge;assert.deepEqual(sourceGauge,[640,630,720])
 const maxGaugeTop=coldCross[2]-coldRadius-s.setting-s.reserve,maxGaugeCentre=maxGaugeTop-sourceGauge[2]/2
 const approach={sourceColdCrossing:coldCross,coldEffectiveRadius:f(coldRadius),localEastIntervalWidth:f(finishedEast-coldEast),requiredDryWidth:dryWidth,interval:interval.map(f),localCentre:[f(cx),(ys+yn)/2],
  localWidthMargin:f(finishedEast-coldEast-dryWidth),previousLocalWidthMargin:g112.trunk.access.internalApproach.eastRawIntervalMm-dryWidth,
  sourceWallThickness:yn-ys,bodyRows,
  lowerHorizontalColdApproachSouthFaceGap:ys-coldCross[1],requiredBodyCentreFromHorizontalCold:f(s.bodyRadius+coldRadius+s.setting+s.reserve),
  earliestClearCentreNorthOfHorizontalCold:f(coldCross[1]+s.bodyRadius+coldRadius+s.setting+s.reserve),
  southFaceApproachDeficit:f(s.bodyRadius+coldRadius+s.setting+s.reserve-(ys-coldCross[1])),
  sourceEastWallBypassRaw:g.wallX[0]-coldPlant.sourceVertices.find(p=>p[0]===11385&&p[1]===3370)[0],
  sourceEastWallBypassAfterColdRadius:f(g.wallX[0]-11385-coldRadius),sourceWestInterval:g112.trunk.access.internalApproach.westRawIntervalMm,
  accessAfterArch,oldCargoApproach,incumbentApproach,
  localGaugeWidth:{sourceGauge,orientationAcrossX:630,requiredGrossWithOpposedSettingsAndReserve:630+2*(s.setting+s.reserve),margin:f(finishedEast-coldEast-630-2*(s.setting+s.reserve)),
   maxGaugeTopWhenPassingBelowCold:f(maxGaugeTop),maxGaugeCentreWhenPassingBelowCold:f(maxGaugeCentre),
   actualStandingTransportOrIndependentDrive:null,actualGaugeDirectionAndFittedBody:null,
   firstRestTransfer:g112.trunk.rack.southAisle.rows.map(r=>({id:r.id,rest:r.rest,top:r.rest[2]+r.rest[5],requiredIndependentLoweringBeforeCold:f(Math.max(0,r.rest[2]+r.rest[5]-maxGaugeTop)),actualIndependentTransfer:null}))},
  actualThresholdAndEscape:null,actualNewPermanentDryRoute:null,localSectionWidthOnly:finishedEast-coldEast>=dryWidth,
  fullContinuousApproachProved:false,physicalMaintenanceAccepted:false}
 // Separate dry receiving reservation from the wet service territory. Match
 // the peer's coordinates, not a claimed site boundary or fire separation.
 const host=g112.host.selectedSouthTrial,side=s.sidecar
 assert.deepEqual(host.outer,[1000,-3550,3009,2209]);assert.deepEqual(host.room,[1429.5,-3120.5,2150,1350])
 const shareGap=gap(host.outer,side.outer),frontWeather=host.windowInterference.weatherPlaneDesignRelativeTrialMm
 const doorEffectiveWidth=side.westDoor[3],actorSideMargin=side.clear[2]/2-s.bodyRadius-s.setting
 const hostObstacles=[{id:'host',plan:host.outer},{id:'host-east-dry-approach',plan:host.dryExternalApproach},...host.cargoLanes.map(v=>({id:'host-cargo/'+v.id,plan:v.sweep})),...host.cargoLanes.map(v=>({id:'host-first-rest/'+v.id,plan:v.rest})),...g112.trunk.fixed.walkwayBands.map((v,i)=>({id:'pedestrian-only-walkway/'+i,plan:v})),{id:'detached-wet-bay',plan:g112.trunk.fixed.bay},...g112.wetFixedRWT.map((v,i)=>({id:'retained-RWT/'+i,plan:v}))]
 const sideChecks=hostObstacles.map(v=>({id:v.id,sidecarRawGap:f(gap(side.outer,v.plan)),sidecarOverlap:area(side.outer,v.plan),westApproachRawGap:f(gap(side.westApproach,v.plan)),westApproachOverlap:area(side.westApproach,v.plan)}))
 const dryHost={sourceHost:host.outer,sourceHostClear:host.room,sourceHostMassReservation:host.wallMassReservationMm,sourceHostPersonnel:host.personnelPortal,sourceHostCargo:host.cargoPortal,sourceHostApproach:host.dryExternalApproach,
  sidecar:side,sideChecks,sidecarClearWidthDeficit:dryWidth-side.clear[2],sidecarCentredActorReserveBeforeTarget:f(actorSideMargin),
  westEffectiveDoorWidth:doorEffectiveWidth,westEffectiveDoorWidthMargin:doorEffectiveWidth-dryWidth,
  rawIndependentGap:shareGap,afterOpposedSettings:f(shareGap-2*s.setting),afterOpposedSettingsAndTarget:f(shareGap-2*s.setting-s.reserve),
  independentGroundPathNotThroughSeam:shareGap<dryWidth,westmostSiteReservation:Math.min(side.outer[0],side.westApproach[0]),actualSiteBoundary:null,
  sidecarFrontageRaw:f(frontWeather-y2(side.outer)),hostFrontageRaw:host.windowInterference.frontageClearWidthMm,
  frontageAfter1200AndSettings:f(frontWeather-y2(side.outer)-1200-2*s.setting),
  sidecarWindowRows:host.windowInterference.windowRows.map(v=>({id:v.id,rawBand:v.rawBand,overlapMm:f(Math.max(0,Math.min(x2(side.outer),v.rawBand[1])-Math.max(side.outer[0],v.rawBand[0]))),actualShadeAndOperation:null})),
  hostWindowRows:host.windowInterference.windowRows,
  sourceIndependentPedestrianOnly:true,assumedD1800OnlyAsComparator:m.sections.groundSupport.Dtrial,
  gradeComparison:{sameHouseFFLHostRiseAtDTrial:m.sections.groundSupport.Dtrial,feederLocalZIfHostAtTrialGrade:600+m.sections.groundSupport.Dtrial,actualHostAndSiteLevels:null},
  actualFireAndWeatherSeparation:null,actualRoofDrainageAndNoWaterAtDoors:null,actualIndependentFoundationAndCrossing:null,
  actualDryPersonDoorAndHandling:null,actualRatedSegmentationAndCarrier:null,physicalSeparationProved:false}
 // Catchment reservation deliberately excludes the dry aisle, old cold relief
 // paths and RWT. Gross empty area/depth calculations earn no real capacity.
 const rows=g112.trunk.rack.southAisle.rows,wetPlan=[rack[0],y2(aisle),rack[2],rack[3]-aisle[3]],wetArea=wetPlan[2]*wetPlan[3]/1e6
 const minFloor=min(rows.map(v=>v.sweep[2])),boundaryGap=min(rows.map(v=>v.sweep[1]-y2(aisle))),maxRaise=g112.trunk.pressureDrainage.maximumRackRiseScreenNativeCoverMm
 const flow=g112.trunk.pressureDrainage.sourceFlow;assert.deepEqual(flow,{litresPerMinute:65,components:[20,45],verifiedSupply:false})
 const stresses=g112.trunk.pressureDrainage.blockedDischargeDesignStressLitres.map(v=>({...v,grossEmptyWetPlanDepthMm:f(v.volume/wetArea),rawDepthMinusNativeCoverRiseMm:f(v.volume/wetArea-maxRaise)}))
 const groundRC=g.groundFloorRC,receiver=g112.trunk.pressureDrainage.sourceColdReceivers
 const containment={rack,aisle,wetPlan,wetAreaM2:f(wetArea),minimumSweepBottom:minFloor,zeroBasinHeightAtExistingTarget:minFloor-s.reserve,
  boundaryGapToMovingGauge:f(boundaryGap),maximumCurbProjectionIntoWetGaugeWithoutLosingTarget:f(boundaryGap-s.reserve),
  maximumCurbProjectionIntoDryAisleWithoutReducingWidth:aisle[3]-dryWidth,
  sourceCoveredNativeRiseScreenMm:maxRaise,optimisticGrossEmptyAreaAtRiseLitres:f(wetArea*maxRaise),optimisticMinutesAtComparativeFlow:f(wetArea*maxRaise/flow.litresPerMinute),
  sourceGroundRC:groundRC,rawDepthBetweenFFLAndRCTop:-groundRC.top,optimisticEmptyAreaAtRawRCDepthLitres:f(wetArea*(-groundRC.top)),
  actualRecessShellFloorStructureAndThermal:null,stresses,sourceFlow:flow,
  retainedColdReceivers:receiver,oldCylinderD2Outfall:g112.trunk.pressureDrainage.oldCylinderD2Outfall,retainedRWTNoSharedCredit:true,retainedRWTPlan:g112.wetFixedRWT,
  commonReceiver:s.commonReceiver,noWetFlowToDryAisleRequired:true,actualNoWetFlowToDryAisle:null,receiverRoleIndependenceClaimed:false,
  capacityFormula:'max(0,Q_verified_max*t + releasable trapped inventory - verified independent drain flow*t), with real event and freeboard; source65 L/min is comparison only',
  actualMaximumFlow:null,actualInventory:null,actualDuration:null,actualDrainAndInvert:null,actualFreeboardAndDisplacement:null,actualIndependentReceiver:null,actualBlockedOverflowAndWarning:null,
  physicalCatchmentProved:false}
 const diagnostics=[]
 if(!approach.localSectionWidthOnly)diagnostics.push('east-jamb-interval-too-small')
 if(approach.bodyRows.some(v=>v.southFaceReserve<s.reserve||v.continuousConservativeBodySweepReserve<s.reserve))diagnostics.push('east-jamb-retained-cold-approach-fails')
 if(oldCargoApproach.some(v=>v.reserve<s.reserve))diagnostics.push('old-cargo-not-retired-before-rack-approach')
 if(arch.crossings.some(v=>v.newReserve<s.reserve||!v.straightAcrossFullFinishedThickness))diagnostics.push('arch-route-crossing-fails-local-geometry')
 if(dryHost.sidecarClearWidthDeficit>0||dryHost.afterOpposedSettingsAndTarget<0||sideChecks.some(v=>v.sidecarOverlap>0||v.westApproachOverlap>0))diagnostics.push('dry-sidecar-full-body-or-independent-reservation-fails')
 if(containment.zeroBasinHeightAtExistingTarget<=0||containment.maximumCurbProjectionIntoWetGaugeWithoutLosingTarget<=0)diagnostics.push('contained-wet-rack-basin-and-independent-escape-unresolved')
 if(s.primaryBlocked||s.reliefBlocked||s.spillBlocked||s.commonReceiver||s.receiverSubmerged||s.spillIntoDry||!s.warningVisible||!s.closureAvailable||s.sharedColdReceiver||s.sharedRWT)diagnostics.push('single-or-common-mode-receiving-failure')
 if(!s.independentBothEndIsolation||!s.stationaryAndMovingCapture||s.workerBelowSuspendedLoad||s.sharedCanopy)diagnostics.push('unsafe-capture-isolation-or-carrier')
 return {schema:'had-wet-receiving-structure/1',sourceBlobs:pins,settings:s,arch,approach,dryHost,containment,diagnostics,
  completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false,operationalPermission:false}
}
