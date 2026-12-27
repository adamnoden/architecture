// G114: source-bound direct maintenance; former cargo dock is rejected.
// Plan geometry and conditional stress comparisons are not access/support/site admission.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const f=n=>+n.toFixed(6),min=a=>Math.min(...a),x2=r=>r[0]+r[2],y2=r=>r[1]+r[3]
const area=(a,b)=>Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>{const dx=Math.max(a[0]-x2(b),b[0]-x2(a)),dy=Math.max(a[1]-y2(b),b[1]-y2(a));return dx>0||dy>0?Math.hypot(Math.max(0,dx),Math.max(0,dy)):Math.max(dx,dy)}
const expand=(r,k)=>[r[0]-k,r[1]-k,r[2]+2*k,r[3]+2*k]
const pathGap=(pts,r,rad)=>f(tubeBoxGap(pts.map(p=>[...p,0]),[r[0],r[1],-1,r[2],r[3],2],rad))
const plan=b=>[b[0],b[1],b[3],b[4]]
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const pins=Object.freeze({
 'project/had/studies/wet-receiving-result.json':'4781b4245b491ed7cc525938d058090a5174b763',
 'project/had/studies/wet-dry-result.json':'f8fb443c3c24e3ad1508d495600f65c7904c8771',
 'project/had/studies/wet-terminal-result.json':'eddf2d3e5fc43bc7b656e3bb632000341e245188',
 'project/str/studies/ground-interfaces.json':'4110aab34d263fbc9f8ae44f8006aed85b797406'
})
function readExact(path){const b=readFileSync(new URL('../../../'+path,import.meta.url));assert.equal(blob(b),pins[path],'G114 source drift: '+path);return JSON.parse(b)}
export const wetExteriorStructureSettings=Object.freeze({
 rack:[9740,3905.9,1130,1758],portalCentreY:4400,
 bodyRadius:325,bodyHead:2300,settingEach:10,targetReserve:15,
 sourceDockRetired:true,utilityStageOccupied:true,heatPumpEastShiftSensitivity:0,
 hostSouthShift:125,sidecarClear:[850,1939],westApproachWidth:1200,
 primaryBlocked:false,reliefBlocked:false,spillBlocked:false,commonReceiver:false,
 spillIntoEscape:false,receiverSubmerged:false,independentTailCapture:true,independentMovingCapture:true,underLoad:false,sharedCanopy:false,
 actual:{stationaryAndMovingRatedLoad:null,actualDockOrIndependentLift:null,actualRoofAndCatchment:null,
  actualIndependentFoundationAndPortalSupport:null,actualDoorLeafHardwareAndWeatherFire:null,actualHeatPumpEnvelopesAndServiceClearance:null,
  actualStageAbsenceAndSequence:null,actualDrySitePathAndGrade:null,actualSiteBoundary:null,actualMaximumFlowAndIsolatedInventory:null,
  actualDrainInvertAndReceiver:null,actualBlockedOverflowAndWarning:null,actualDryHostSupportAndRoof:null,actualSegmentedFeederSupportFireWeather:null,
  actualIncomingAndElectricalCutover:null}
})
// One-dimensional slice of the 2-D closed configuration space. If a cut
// spans the entire feasible facade-to-pump centre interval, passage is
// impossible independent of the tested route shape within that band.
function cut(sliceY,domain,rect,id,r){
 assert(sliceY>=rect[1]&&sliceY<=y2(rect))
 const blocked=[rect[0]-r,x2(rect)+r]
 const available=domain[1]<domain[0]?[]:[
  ...(blocked[0]>=domain[0]?[[domain[0],Math.min(blocked[0],domain[1])]]:[]),
  ...(blocked[1]<=domain[1]?[[Math.max(blocked[1],domain[0]),domain[1]]]:[])
 ].filter(v=>v[1]>=v[0])
 return {id,sliceY,domain,blockedCentreInterval:blocked,remainingIntervals:available,blocked:available.length===0}
}
const translateY=(r,d)=>[r[0],r[1]+d,r[2],r[3]]
export function compareWetExteriorStructure(g113=readExact('project/had/studies/wet-receiving-result.json'),input={}){
 const s={...wetExteriorStructureSettings,...input,actual:{...wetExteriorStructureSettings.actual,...input.actual}}
 assert.deepEqual(g113,readExact('project/had/studies/wet-receiving-result.json'),'Exact G113 record required')
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetExteriorStructureSettings.actual).sort())
 assert(Object.values(s.actual).every(v=>v===null),'No actual support/site/fitted evidence invented')
 assert.deepEqual(s.rack,[9740,3905.9,1130,1758])
 assert.equal(s.portalCentreY,4400);assert.equal(s.hostSouthShift,125);assert.deepEqual(s.sidecarClear,[850,1939])
 assert.equal(s.bodyRadius,325);assert.equal(s.settingEach,10);assert.equal(s.targetReserve,15)
 assert(Number.isFinite(s.heatPumpEastShiftSensitivity)&&s.heatPumpEastShiftSensitivity>=0)
 const prior=readExact('project/had/studies/wet-dry-result.json'),wet=readExact('project/had/studies/wet-terminal-result.json').source,
  native=bindWetHouseSources(),geo=native.bound.geometry,ground=readExact('project/str/studies/ground-interfaces.json'),g=wet.geometry,
  frame=wet.fittedFrame,door=wet.fittedDoor,r=s.bodyRadius+s.settingEach+s.targetReserve,w=2*r
 assert.deepEqual(prior.trunk.access.internalApproach.sourceColdCrossing,[10245,3370,2260])
 assert.deepEqual(g113.sameState.retainedCold,native.source.underSill.branches.find(v=>v.id==='plant').coordinates)
 assert.deepEqual(g113.sameState.wetRack,[9960,3905.9,1130,1758])
 const [innerX]=g.wallX,weatherX=g.trialWeatherFaceX
 const rawY=g.plantArch.rawY,clearY=frame.effectiveClearYMm,head=frame.clearHeightMm
 assert.deepEqual(rawY,[3900,5300]);assert.deepEqual(clearY,[4050,5150]);assert.equal(weatherX,12090);assert.equal(head,2300)
 const room=prior.trunk.rack.room,eastStrip=[x2(s.rack),s.rack[1],x2(room)-x2(s.rack),s.rack[3]]
 const interiorInterval=[eastStrip[0]+r,x2(eastStrip)-r],yc=s.portalCentreY
 const desiredBodyCentre=[(interiorInterval[0]+interiorInterval[1])/2,yc]
 const originalJamb=g.groundWalls.find(v=>v.id==='plant-intermediate-arch')
 assert.deepEqual(originalJamb.holes,[[9650,10925]])
 const ring=g113.structure.arch.nativeDoorRing
 assert.deepEqual(ring.raw,rawY);assert.equal(ring.spring,g.plantArch.spring);assert.equal(ring.thickness,g.plantArch.radialRing)
 const sourceGround=ground.foundation_routes.find(v=>v.id==='outer-east')
 assert.equal(sourceGround.id,g.outerServiceArch.supports.source.route.id)
 const portal={rawY,clearY,head,wallInnerX:innerX,wallWeatherX:weatherX,
  originalIndoorJamb:originalJamb.holes[0],historicRejectedIndoorJamb:g113.sameState.jamb,
  indoorRouteCredited:false,bodyCentreY:yc,bodyCentreYInterval:[clearY[0]+r,clearY[1]-r],
  bodySouthAfterSettingAndTargetMm:yc-clearY[0]-r,bodyNorthAfterSettingAndTargetMm:clearY[1]-yc-r,
  bodyRawHeadReserveMm:head-s.bodyHead,bodyHeightWithAddedSettingsAndTargetReserveMm:s.bodyHead+s.settingEach+s.targetReserve,
  bodyAdditionalHeadStressMarginMm:head-s.bodyHead-s.settingEach-s.targetReserve,headSettingScope:'2300 source clear head equals represented head; added tolerance/head stress only, not a fitted person measurement.',
  gaugePlan:[630,640],gaugeSetPlan:[680,690],gaugeCentreYInterval:[clearY[0]+345,clearY[1]-345],
  gaugeAtY4400MarginAfterSettingAndTargetMm:min([yc-clearY[0]-345,clearY[1]-yc-345]),
  eastStrip,interiorCentreInterval:interiorInterval,interiorCentreWidthMm:f(interiorInterval[1]-interiorInterval[0]),desiredBodyCentre,
  sourceRing:ring,sourcePiers:g.belowSpringPiers,sourceRoofRC:g.firstRC,rawCrownToRCMm:g.firstRCUnderside-ring.crown,
  sourceFoundationRoute:sourceGround,sourceRWTArchSupportDistinct:g.outerServiceArch.supports,
  sourceFrame:frame,sourceLeafParked:door.parkedLeafBoxMm,
  actualIndependentDoorOperation:null,actualFoundationAndFacadeLoadTransfer:null,actualThresholdAndFireWeather:null,physicalAccessProved:false}
 const adjacentFoul=native.source.selectedHouse.model.exteriorPortGeometry.find(v=>v.id==='east-foul-flashing')
 assert.deepEqual(adjacentFoul.p,[12000,5625,2616.875]);assert.equal(adjacentFoul.r,150)
 portal.adjacentFoul={nativeFiniteRing:adjacentFoul,legacyAllHeight:wet.eastFoulExit.doorControl,actualWeatherAndStructure:null}
 const pp=wet.protectedPlan
 const pump=translateY([pp.heatPump[0]+s.heatPumpEastShiftSensitivity,pp.heatPump[1],pp.heatPump[2],pp.heatPump[3]],0)
 const sourceDeck=door.requiredClearExternalWorkDeckPlanMm,stack=wet.foulStack,stage=pp.utilityStage,northReceiver=pp.eastReceiver
 const leaf=plan(door.parkedLeafBoxMm),lastOperator=door.poses.at(-1),doorHR=door.bodyRadiusMm+door.twoIndependentSettingsMm+s.targetReserve
 const maxSourceBodyX=Math.max(...door.poses.map(p=>p.bodyPlanMm[0]))
 const gapWidth=pump[0]-weatherX,domain=[weatherX+r,pump[0]-r],centreX=(domain[0]+domain[1])/2
 const southCut=cut(3000,domain,stage,'utility-stage',r),stackCut=cut(5625,domain,stack,'foul-stack',r),receiverCut=cut(6300,domain,northReceiver,'east-receiver',r)
 const cuts=[...(s.utilityStageOccupied?[southCut]:[]),stackCut,receiverCut]
 const westOfPumpInterior=[weatherX,pp.heatPump[1],gapWidth,pp.heatPump[3]]
 const northCut=[stackCut,receiverCut].some(v=>v.blocked)
 const otherObstacles=[{id:'heat-pump-protected-plan',plan:pump},{id:'east-foul-stack',plan:stack},
  {id:'east-receiver',plan:northReceiver},{id:'east-spill',plan:pp.eastSpill},
  ...g113.structure.containment.retainedRWTPlan.map((v,i)=>({id:'retained-RWT-platform-'+i,plan:v})),
  ...(s.utilityStageOccupied?[{id:'utility-stage',plan:stage}]:[])]
 const retainedObstacles=otherObstacles.filter(q=>q.id!=='utility-stage')
 const southernPath=[[centreX,0],[centreX,yc],[weatherX,yc]]
 const southPathRows=otherObstacles.map(v=>({id:v.id,marginAfterSettingAndTargetMm:pathGap(southernPath,v.plan,r)}))
 const sensitivityRows=retainedObstacles.map(v=>({id:v.id,marginAfterSettingAndTargetMm:pathGap(southernPath,v.plan,r)}))
 const sourceUtilityFoul=native.source.material.interfaces.architecturalServices.otherServiceDuties.find(v=>v.id==='foul-utility')
 const utilityFoulTerritory=geo.reentry.find(v=>v.id==='MAT-duty-foul-utility')
 assert.deepEqual(sourceUtilityFoul.path,[[10700,600,650],[10700,600,250],[12000,600,217.5],[12450,600,-2480]])
 assert.deepEqual(utilityFoulTerritory.axesXYZMm,[[10620,12530],[520,680],[-2560,730]])
 const utilityFoulRadius=(utilityFoulTerritory.axesXYZMm[1][1]-utilityFoulTerritory.axesXYZMm[1][0])/2
 const compareLevel=z=>{
  const bodySweep=[centreX-r,-r,z,w,yc+2*r,s.bodyHead]
  return {z,bodySweep,utilityFoulGapMm:f(tubeBoxGap(sourceUtilityFoul.path,bodySweep,utilityFoulRadius))}
 }
 const utilityFoul={source:sourceUtilityFoul,territory:utilityFoulTerritory,radiusMm:utilityFoulRadius,
  ffl:compareLevel(0),grade:compareLevel(wet.dock.dock.outsideGrade),
  scope:'Fixed body comparator sweeps the retained foul exit only; FFL support, thresholds, discharge and renewal clearance still unproved.'}
 const topology={westOfPumpInterior,bodyCentreDomainX:domain,exteriorBodyCentreX:centreX,rawWidthMm:gapWidth,spareWidthBeyondBodySettingsMm:gapWidth-w,
  southCut,stackCut,receiverCut,activeCuts:cuts,northCutBlocked:northCut,
  disconnectedWhileStagePresent:s.utilityStageOccupied&&southCut.blocked&&northCut,
  eastBypassBlockedByRetainedPumpAtY:yc,scope:'Within full stated plan reservations at the necessary south/north cross-sections, any exterior path to the portal pocket must pass one cut. An elevated or through-equipment route is not credited.',
  southernPath,activeSouthPathRows:southPathRows,stageUnerectedSensitivityRows:sensitivityRows,
  stageUnerectedSouthernPlanScreen:sensitivityRows.every(q=>q.marginAfterSettingAndTargetMm>=0)&&domain[1]>=domain[0],
  retainedExteriorUtilityFoul:utilityFoul,
  stageUnerectedFFLBodyScreen:utilityFoul.ffl.utilityFoulGapMm>=0&&sensitivityRows.every(q=>q.marginAfterSettingAndTargetMm>=0)&&domain[1]>=domain[0],
  stageUnerectedGradeBodyScreen:utilityFoul.grade.utilityFoulGapMm>=0&&sensitivityRows.every(q=>q.marginAfterSettingAndTargetMm>=0)&&domain[1]>=domain[0],
  actualStageRemovedAndIndependentSouthDatum:null,actualContinuousEscape:null}
 const targetRest=[12115,4080,15,630,640,720],restField=expand(plan(targetRest),s.settingEach+s.targetReserve),
  exteriorBodyWidth=w,fieldWidth=restField[2],restRows=otherObstacles.map(q=>({id:q.id,overlapMm2:area(restField,q.plan),gapMm:f(gap(restField,q.plan))}))
 const southBodyInterval=[stage[1]+stage[3]+r,restField[1]-r],northBodyInterval=[y2(restField)+r,stack[1]-r]
 const receiver={targetRest,restField,restRows,weatherToRestPhysicalMm:targetRest[0]-weatherX,
  fullGaugeAndDistinctActorWidthMm:fieldWidth+exteriorBodyWidth,lateralShortfallMm:fieldWidth+exteriorBodyWidth-gapWidth,
  physicalRestOnlyScreen:restRows.every(v=>v.overlapMm2===0)&&restField[0]>=weatherX&&x2(restField)<=pump[0],
  candidateSouthBodyInterval:southBodyInterval,candidateNorthBodyInterval:northBodyInterval,
  southCandidateBodyPlan:[centreX-r,(southBodyInterval[0]+southBodyInterval[1])/2-r,w,w],
  northCandidateBodyPlan:[centreX-r,(northBodyInterval[0]+northBodyInterval[1])/2-r,w,w],
  actorSouthEscapeBlockedByStage:s.utilityStageOccupied&&southCut.blocked,actorNorthEscapeBlockedByRetainedStack:stackCut.blocked,
  bodyPassAlongReceiverQualified:false,operatorMayNotCrossMovingLoad:true,
  actualIndependentRestDriveAndTailCapture:null,actualReceiverWeatherClosureAndSafeGrade:null,actualSeparateEscapeDuringMove:null}
 receiver.northCandidateBodyParkedLeafOverlapMm2=area(receiver.northCandidateBodyPlan,leaf)
 receiver.southCandidateBodyParkedLeafOverlapMm2=area(receiver.southCandidateBodyPlan,leaf)
 const removal={sourceDeck,protectedHistoricDock:pp.dock,sourceDeckAreaMm2:sourceDeck[2]*sourceDeck[3],
  sourceDeckOverlapHeatPumpMm2:area(sourceDeck,pump),sourceDockRetired:s.sourceDockRetired,
  rawFormerInteriorStripMm:gapWidth,rawSouthStageWallGapMm:stage[0]-weatherX,rawSouthStagePumpGapMm:pump[0]-x2(stage),
  rawNorthReceiverWallGapMm:northReceiver[0]-weatherX,rawStackPumpGapMm:pump[0]-x2(stack),
  sourceOldBottlenecks:prior.trunk.access,actualReplacementDockOrLift:null,
  parkedLeafPlan:leaf,parkedLeafHeatPumpPlanOverlapMm2:area(leaf,pump),parkedLeafOverrunBeyondPumpWestMm:Math.max(0,x2(leaf)-pump[0]),
  lastSourceDoorOperatorPlan:lastOperator.bodyPlanMm,
  lastSourceDoorOperatorClearanceMm:f(gap([lastOperator.bodyPlanMm[0],lastOperator.bodyPlanMm[1],0,0],pump)-doorHR),
  sourceDoorPoseRows:door.poses,
  minimumHeatPumpEastShiftForParkedLeafTargetMm:Math.max(0,x2(leaf)+2*s.settingEach+s.targetReserve-pp.heatPump[0]),
  minimumHeatPumpEastShiftForSourceDoorOperatorTargetMm:Math.max(0,maxSourceBodyX+doorHR-pp.heatPump[0]),
  minimumHeatPumpEastShiftForSouthByStageMm:Math.max(0,x2(stage)+w-pp.heatPump[0]),
  minimumStageShiftForWallSideBodyMm:Math.max(0,weatherX+w-stage[0]),
  minimumStripWidthForDistinctActorAndGaugeMm:fieldWidth+w,
  actualRemovalAndReinstallationOfLeaf:null,sourceParkedDoorGeometryQualifiedForNewApproach:false}
 const grade={houseFFLMm:0,sourceDeckDatum:door.requiredExteriorDeckAbsoluteZMm,sourceExteriorGradeComparatorMm:wet.dock.dock.outsideGrade,
  riseIfSameDatumMm:door.requiredExteriorDeckAbsoluteZMm-wet.dock.dock.outsideGrade,
  straightRiseAt1in20ComparisonMm:20*(door.requiredExteriorDeckAbsoluteZMm-wet.dock.dock.outsideGrade),
  actualSiteGradeAndRoute:null,actualLoadRatedLiftThresholdAndGuard:null,
  sourceGroundRC:g.groundFloorRC,sourceOldCargoDoorHeadMm:frame.clearHeightMm,
  independentSupportRequired:true,mayNotShareRWTOrCanopySupport:true}
 // Exact common dry trial: all host geometry and approach/cargo move south as
 // one; sidecar grows west and south, not toward the retained windows.
 const host=prior.host.selectedSouthTrial,t=-s.hostSouthShift,m=host.wallMassReservationMm,
  shifted=Object.fromEntries(['outer','room','board','boardWorking','pv','pvWorking','dryAisle','cargoPortal','personnelPortal','dryExternalApproach'].map(k=>[k,translateY(host[k],t)]))
 shifted.cargoLanes=host.cargoLanes.map(v=>({...v,rest:translateY(v.rest,t),sweep:translateY(v.sweep,t),workingLane:translateY(v.workingLane,t),axis:v.axis.map(q=>[q[0],q[1]+t]),cargoPortalSouthAxisY:v.cargoPortalSouthAxisY+t}))
 shifted.bodyRoute=host.bodyRoute.map(q=>[q[0],q[1]+t])
 const [cw,cd]=s.sidecarClear,sideWidth=cw+2*m,sideDepth=cd+2*m,north=y2(shifted.outer),
  sidecar={outer:[shifted.outer[0]-35-sideWidth,north-sideDepth,sideWidth,sideDepth]}
 sidecar.clear=[sidecar.outer[0]+m,sidecar.outer[1]+m,cw,cd]
 sidecar.westApproach=[sidecar.outer[0]-s.westApproachWidth,sidecar.outer[1]-1200,s.westApproachWidth,sideDepth+1200]
 sidecar.westDoorCentreYSensitivity=north-m-25-r
 sidecar.westDoorCentred=[sidecar.outer[0],sidecar.clear[1]+cd/2-r,m,w]
 sidecar.westDoorNorthSensitivity=[sidecar.outer[0],sidecar.westDoorCentreYSensitivity-r,m,w]
 assert.deepEqual(sidecar.outer,[-744,-4264,1709,2798]);assert.deepEqual(sidecar.clear,[-314.5,-3834.5,850,1939])
 const frontage=host.windowInterference.weatherPlaneDesignRelativeTrialMm-north
 assert.equal(frontage,1376)
 const frontX=geo.frontDoor.centre-s.westApproachWidth/2
 const frontProjection=[frontX,shifted.dryExternalApproach[1]-1200,s.westApproachWidth,-shifted.dryExternalApproach[1]+1200]
 const extObstacles=[...geo.walkway.outerBands.map((v,i)=>({id:'pedestrian-only-canopy-band-'+i,plan:v})),
 ...geo.walkway.postEnvelopeRectangles.map((v,i)=>({id:'independent-canopy-post-'+i,plan:v})),
 {id:'front-straight-approach-projection',plan:frontProjection},{id:'detached-wet-pavilion',plan:geo.pavilionBody},{id:'wet-south-bay',plan:prior.trunk.fixed.bay},
 ...Object.entries(pp).filter(([k])=>k!=='dock').map(([id,plan])=>({id,plan})),{id:'east-foul-stack',plan:stack},
 ...g113.structure.containment.retainedRWTPlan.map((v,i)=>({id:'retained-RWT-platform-'+i,plan:v}))]
 const extTests=[{id:'shifted-host',plan:shifted.outer},{id:'shifted-host-personnel-approach',plan:shifted.dryExternalApproach},
 ...shifted.cargoLanes.map(v=>({id:'host-'+v.id+'-first-rest',plan:v.rest})),
 {id:'independent-west-sidecar',plan:sidecar.outer},{id:'west-sidecar-approach',plan:sidecar.westApproach}]
 const checks=extTests.map(t=>({...t,rows:extObstacles.map(v=>({id:v.id,overlapMm2:area(t.plan,v.plan),rawGapMm:f(gap(t.plan,v.plan)),afterOpposedSettingsMm:f(gap(t.plan,v.plan)-2*s.settingEach)}))}))
 const hostChecks=[{id:'host-outer',plan:shifted.outer},{id:'host-personnel',plan:shifted.dryExternalApproach},
 ...shifted.cargoLanes.map(v=>({id:'host-cargo-'+v.id,plan:v.sweep}))].map(v=>({id:v.id,sideOverlap:area(sidecar.outer,v.plan),approachOverlap:area(sidecar.westApproach,v.plan),sideGapMm:f(gap(sidecar.outer,v.plan)),approachGapMm:f(gap(sidecar.westApproach,v.plan))}))
 const wetTerritories=geo.reentry.filter(v=>/RWT|wet|MAT-duty-(foul|incoming-water|rear-soil|east-soil)/i.test(v.id)).filter(v=>Array.isArray(v.axesXYZMm[0])&&Array.isArray(v.axesXYZMm[1])).map(v=>({id:v.id,plan:[v.axesXYZMm[0][0],v.axesXYZMm[1][0],v.axesXYZMm[0][1]-v.axesXYZMm[0][0],v.axesXYZMm[1][1]-v.axesXYZMm[1][0]]})).filter(v=>v.plan.every(Number.isFinite))
 const wetTerritoryPlanOverlaps=extTests.flatMap(q=>wetTerritories.filter(v=>area(q.plan,v.plan)>0).map(v=>({id:q.id,wet:v.id,overlapMm2:f(area(q.plan,v.plan))})))
 const windowRows=host.windowInterference.windowRows.map(v=>({...v,
  hostProjectionOverlapMm:Math.max(0,Math.min(v.rawBand[1],x2(shifted.outer))-Math.max(v.rawBand[0],shifted.outer[0])),
  sidecarProjectionOverlapMm:Math.max(0,Math.min(v.rawBand[1],x2(sidecar.outer))-Math.max(v.rawBand[0],sidecar.outer[0])),
  actualSunlightAndWindowScaffold:null}))
 const dryHost={shifted,sidecar,checks,hostChecks,windowRows,wetTerritoryPlanOverlaps,houseAndStudyWindowsUnchanged:true,
  frontageWidthMm:frontage,frontageRequiredForG113RouteMm:1360,frontageMarginMm:frontage-1360,
  independentActorAndReceiverWidthMm:850,sidecarWidthMarginMm:cw-850,sidecarLinearTwoCoilMinimumMm:1939,sidecarLengthMarginMm:cd-1939,
  hostSidecarRawGapMm:gap(sidecar.outer,shifted.outer),hostSidecarGapAfterSettingsAndTargetMm:gap(sidecar.outer,shifted.outer)-2*s.settingEach-s.targetReserve,
  sidecarSiteWestMostX:sidecar.westApproach[0],minimumUnqualifiedDryTerritoriesFit:checks.every(v=>v.rows.every(q=>q.overlapMm2===0&&q.afterOpposedSettingsMm>=s.targetReserve))&&hostChecks.every(q=>q.sideOverlap===0&&q.approachOverlap===0)&&wetTerritoryPlanOverlaps.length===0,
  sourceGradeComparatorMm:host.sourceExteriorGradeComparatorMm,actualDryGradeAndBoundary:null,
  actualIndependentFoundationsRoofRunoffFireWeather:null,actualClassifiedDoorAndCablePenetration:null,actualSegmentSupportsAndCutover:null,
  gradeReferenceFeedHeightAboveHostFloorMm:600-host.sourceExteriorGradeComparatorMm,physicalAccessProved:false}
 // East access replaces the former south approach. Entire rack is a generous
 // gross catchment-area upper-bound, not an installed liner: eastward gauge
 // crossing still sweeps the catchment boundary at 15 mm above FFL.
 const rows=prior.trunk.rack.southAisle.rows,sourceFlow=prior.trunk.pressureDrainage.sourceFlow
 const wetArea=s.rack[2]*s.rack[3]/1e6,minFloor=min(rows.map(v=>v.sweep[2])),rise=prior.trunk.pressureDrainage.maximumRackRiseScreenNativeCoverMm
 assert.deepEqual(sourceFlow,{litresPerMinute:65,components:[20,45],verifiedSupply:false})
 const containment={rack:s.rack,independentDryEastStrip:eastStrip,wetGrossPlan:s.rack,wetGrossAreaM2:wetArea,formerSouthAisleNotCreditedAsEscape:true,
  downSweepFloorMm:minFloor,targetReserveMm:s.targetReserve,eastwardBoundaryCrossingAtZ:minFloor,
  guaranteedUpstandWithoutGaugeInterferenceMm:minFloor-s.targetReserve,
  sourceGroundRC:g.groundFloorRC,actualRecessAndFrameSupport:null,
  sourceUpperCoverRiseComparisonMm:rise,optimisticEmptyVolumeAtRiseLitres:f(wetArea*rise),optimisticMinutesAtComparativeFlow:f(wetArea*rise/sourceFlow.litresPerMinute),
  sourceFlow,stresses:prior.trunk.pressureDrainage.blockedDischargeDesignStressLitres.map(v=>({...v,grossEmptyRackDepthMm:f(v.volume/wetArea)})),
  formula:'max(0,Q_verified_max*t+releasable trapped inventory-verified independent drain flow*t), with displacement and freeboard, event duration and real independent outlet.',
  retainedIndependentColdReceivers:prior.trunk.pressureDrainage.sourceColdReceivers,sourceOldCylinderOutfall:prior.trunk.pressureDrainage.oldCylinderD2Outfall,
  retainedRWTPlan:g113.structure.containment.retainedRWTPlan,noSharedColdOrRWTReceiver:true,
  actualDrainAndOutfall:null,actualPressureAndIsolatedInventory:null,actualSeparateDryFloorAndBlockedOverflow:null,actualVisibleWarningAndSafeClosure:null,
  physicalCatchmentProved:false}
 const diagnostics=[]
 if(s.sourceDockRetired)diagnostics.push('old-dock-rejected-not-substituted');else if(removal.sourceDeckOverlapHeatPumpMm2>0)diagnostics.push('old-dock-overlaps-heat-pump-reservation')
 if(removal.parkedLeafHeatPumpPlanOverlapMm2>0||removal.lastSourceDoorOperatorClearanceMm<0)diagnostics.push('actual-source-door-operation-fails-retained-heat-pump-reservation')
 if(topology.disconnectedWhileStagePresent)diagnostics.push('continuous-exterior-operator-access-disconnected')
 if(receiver.lateralShortfallMm>0)diagnostics.push('actor-and-exterior-gauge-receiver-do-not-pass-side-by-side')
 if(!receiver.physicalRestOnlyScreen)diagnostics.push('receiver-plan-field-clash')
 if(containment.guaranteedUpstandWithoutGaugeInterferenceMm<=0)diagnostics.push('eastward-gauge-crosses-catchment-boundary-with-zero-upstand-reserve')
 if(!dryHost.minimumUnqualifiedDryTerritoriesFit)diagnostics.push('dry-shifted-territory-clash')
 if(s.primaryBlocked||s.reliefBlocked||s.spillBlocked||s.commonReceiver||s.receiverSubmerged||s.spillIntoEscape)diagnostics.push('unsafe-blocked-or-common-receiver')
 if(!s.independentTailCapture||!s.independentMovingCapture||s.underLoad||s.sharedCanopy)diagnostics.push('unsafe-capture-or-load-or-shared-structure')
 return {schema:'had-wet-direct-exterior-maintenance-structure/1',sourceBlobs:pins,settings:s,portal,
  exterior:{removal,topology,receiver,grade,obstacles:otherObstacles,retainedSourcePump:pp.heatPump,sourceUtilityStage:stage,sourceFoulStack:stack,sourceNorthReceiver:northReceiver},
  containment,dryHost,diagnostics,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false,completeRouteProved:false,adoptedHouse:false}
}
