// Conditional G110 dry approach, independent crossing and first-rest screen.
import assert from 'node:assert/strict'
import {compareWetDedicatedBayAccess} from './wet-dedicated-bay-access.mjs'
import {compareWetDedicatedBaySupport} from './wet-dedicated-bay-support.mjs'
export const wetSouthAccessSettings={
 units:'mm',ownSetting:10,reserve:15,actorRadius:325,headClearance:2300,handReach:650,shoulderHeight:1450,
 canopyCarrier:false,sharedBuildingStructure:false,retiredRestOccupied:false,
 westApproach:[[8800,-5500],[8800,-1350],[9100,-1350]],
 eastApproach:[[8800,-5500],[8800,-1650],[10730,-1650],[10730,-1350]],
 highZ:2465,highRadius:77,bendR:100,chordsPerQuarter:24,feederRadius:190,
 radialLift:745,restOuterAllowance:10,workerBelowMovingLoad:false,simultaneousGaugeMoves:false,
 independentIsolateBothEnds:true,zeroEnergy:true,independentOpenRelief:true,tailCaptureBothEnds:true,movingCaptureAndDrive:true,
 positiveInstalledStop:true,positiveFirstRestStop:true,siblingRetained:true,independentRestSupport:true,
 capAndContainBeforeTransfer:true,restoreReversePressureTest:true,
 primaryBlocked:false,reliefBlocked:false,spillBlocked:false,commonReceiver:false,receiverSubmerged:false,spillEntersDry:false,
 warningVisible:true,containmentClosureAvailable:true,protectedDryFloorIndependent:true,
 actual:{siteGrade:null,deckDatum:null,deckThickness:null,lowerGalleryDatum:null,foundation:null,structuralLoads:null,
  fittingToolEnvelope:null,stationaryTailRatings:null,movingCaptureRating:null,firstRestRating:null,receiverDestinations:null,
  receivingLevel:null,spillAndReceiversCapacity:null,maximumSupplyCurve:null,releaseDuration:null,drainableInventory:null,
  independentlyVerifiedDrainFlow:null,actualDryBarrierAndInspection:null,actualCanopyAndWeatherDetail:null}
}
const f=n=>+n.toFixed(6),x1=r=>r[0]+r[2],y1=r=>r[1]+r[3]
const gap=(a,b)=>{const dx=Math.max(a[0]-x1(b),b[0]-x1(a)),dy=Math.max(a[1]-y1(b),b[1]-y1(a));return dx>0||dy>0?Math.hypot(Math.max(dx,0),Math.max(dy,0)):Math.max(dx,dy)}
const area=(a,b)=>Math.max(0,Math.min(x1(a),x1(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y1(a),y1(b))-Math.max(a[1],b[1]))
const boxPlan=b=>[b[0],b[1],b[3],b[4]],rect=(a,b,r=0)=>[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(b[0]-a[0])+2*r,Math.abs(b[1]-a[1])+2*r]
const pointRect=(p,b)=>Math.hypot(Math.max(b[0]-p[0],p[0]-x1(b),0),Math.max(b[1]-p[1],p[1]-y1(b),0))
const pointSeg=(p,a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],v=[p[0]-a[0],p[1]-a[1]],ss=d[0]**2+d[1]**2,t=ss?Math.max(0,Math.min(1,(v[0]*d[0]+v[1]*d[1])/ss)):0;return Math.hypot(v[0]-t*d[0],v[1]-t*d[1])}
function segRect(a,b,r){
 let lo=0,hi=1,inside=true
 for(let i=0;i<2;i++){
  const d=b[i]-a[i],l=r[i],u=r[i]+r[i+2]
  if(!d){if(a[i]<l||a[i]>u)inside=false;continue}
  const p=(l-a[i])/d,q=(u-a[i])/d
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
 }
 if(inside&&lo<=hi)return 0
 return Math.min(pointRect(a,r),pointRect(b,r),...[[r[0],r[1]],[x1(r),r[1]],[r[0],y1(r)],[x1(r),y1(r)]].map(p=>pointSeg(p,a,b)))
}
const pathGap=(path,r,radius=0)=>Math.min(...path.slice(1).map((b,i)=>segRect(path[i],b,r)))-radius
const pathBands=(path,r)=>path.slice(1).map((p,i)=>rect(path[i],p,r))
const square=(x,y,r)=>[x-r,y-r,2*r,2*r]
const axisGap=(plan,axes)=>Math.max(...axes.slice(0,2).flatMap((a,i)=>a===null?[]:[Math.max(a[0]-plan[i]-plan[i+2],plan[i]-a[1])]))
const reentryScreen=(plans,rows,setting)=>rows.map(row=>({id:row.id,identity:row.identity,knownAxes:row.axesXYZMm.slice(0,2).filter(Boolean).length,minimumReserve:f(Math.min(...plans.map(p=>axisGap(p,row.axesXYZMm)-2*setting)))}))
const controlKeys=['independentIsolateBothEnds','zeroEnergy','independentOpenRelief','tailCaptureBothEnds','movingCaptureAndDrive','positiveInstalledStop','positiveFirstRestStop','siblingRetained','independentRestSupport','capAndContainBeforeTransfer','restoreReversePressureTest']
const portX={'dhw-hot':10165,'dhw-return':10005,'heating-flow':9795,'heating-return':9635}
const knownRouteVertices=(stations,z)=>stations.map(({id,centre:[x,y]})=>({id,verticesMm:[[x,y,z],[portX[id],y,z],[portX[id],-200,z]]}))
const localPadCentres=[[11300,-4380],[11750,-4380],[9300,-4380],[10500,-4380],[11300,-2110],[11750,-2110],[9300,-2110],[10500,-2110],[9300,-1800],[10500,-1800],[9300,-400],[10500,-400]]
export function compareWetSouthAccess(bound,route=null,input=wetSouthAccessSettings){
 const s={...wetSouthAccessSettings,...input,actual:{...wetSouthAccessSettings.actual,...input.actual}},w=bound.sourceReceipt,g=bound.geometry,d=bound.detached
 assert.equal(s.units,'mm');assert.equal(w.schema,'had-wet-terminal-result/1')
 assert.equal(g.reentry.length,74);assert.equal(new Set(g.reentry.map(r=>r.id)).size,74)
 assert(Object.values(s.actual).every(v=>v===null),'Actual evidence remains unprovided')
 const south=bound.southInlet
 assert(south?.branches?.length===2,'Exact native south-inlet-under-sill source required')
 assert.deepEqual(south.branches.map(r=>r.bores[0].outer),g.existingHouseColdAxes,'Retain the two independent existing cold cuts')
 const coldReceivers=south.branches.map(b=>({id:b.id,plan:[b.reliefReceiver.x[0],b.reliefReceiver.receiverY[0],b.reliefReceiver.x[1]-b.reliefReceiver.x[0],b.reliefReceiver.receiverY[1]-b.reliefReceiver.receiverY[0]],terminalInvertZ:b.reliefReceiver.terminalInvertZ,maximumWaterZ:b.reliefReceiver.maximumReceiverWaterZ,sourceFreeDropReserve:b.reliefReceiver.freeDropReserveAfterSettingsMM}))
 const bayAccess=compareWetDedicatedBayAccess({wetTerminal:w,detached:d,reentry:g.reentry},bound.baySettings.access)
 const baySupport=compareWetDedicatedBaySupport(w,g,bound.baySettings.support)
 assert.deepEqual(bayAccess.bay,[12153,-4715,2429,2880]);assert.equal(bayAccess.aisleGaps.persistentWidth,685)
 assert.deepEqual(baySupport.settings.bay,bayAccess.bay)
 const diagnostics=[],reject=(bad,id)=>{if(bad)diagnostics.push(id)}
 reject(!bayAccess.localAccessReservationPositive||!baySupport.padReservationClear||!baySupport.noCantileverVerticalUnitComparison,'fixed-g109-reservation-drift-or-failure')
 reject(s.canopyCarrier||s.sharedBuildingStructure,'independent-pedestrian-structure-violated')
 reject(s.retiredRestOccupied,'retired-rest-double-occupied')
 const sag=s.bendR*(1-Math.cos(Math.PI/(4*s.chordsPerQuarter))),r=s.feederRadius+sag
 const fixedLower=bound.g109.wideBayComparison.route.lower.routes
 assert.equal(fixedLower.length,4);assert(fixedLower.every(v=>v.verticesMm[1][0]===13646))
 const lowerCrossings=fixedLower.map(u=>({
  id:u.id,workOverlap:f(area(bayAccess.workAisle,rect(u.verticesMm[1],u.verticesMm[2],r))),
  normalWorkTubePlanGap:f(pathGap(u.pointsMm,bayAccess.workAisle,r)),escapeLongitudinalReserve:f(gap(bayAccess.escapeAisle,rect(u.verticesMm[1],u.verticesMm[2],r))-s.ownSetting-s.reserve),
  workStances:bayAccess.stations.map(a=>({id:a.id,planGap:f(pathGap(u.pointsMm,a.normal.bodyPlan,r)),longitudinalProjectionOverlapX:f(Math.max(0,Math.min(x1(a.normal.bodyPlan),13646+r)-Math.max(a.normal.bodyPlan[0],13646-r)))})),
  gaugeSweeps:bayAccess.gaugeRenewal.rows.map(a=>({id:a.id,planGap:f(pathGap(u.pointsMm,a.sweep,r)),restFieldGap:f(pathGap(u.pointsMm,a.restField,r)),longitudinalRestProjectionOverlapX:f(Math.max(0,Math.min(x1(a.restField),13646+r)-Math.max(a.restField[0],13646-r)))})),
  dryApproachCrossings:bayAccess.approach.normalPaths.map(a=>({id:a.id,planGap:f(Math.min(...pathBands(a.path,s.actorRadius).map(p=>pathGap(u.pointsMm,p,r))))}))
 }))
 const sec=w.renewal.crossing.section, halfShell=(sec.effectiveGalleryHeight-sec.clearHeight)/2,outerRoof=sec.galleryCeilingRelativeZ+halfShell
 const lowerSection={innerBottom:sec.galleryFloorRelativeZ,innerRoof:sec.galleryCeilingRelativeZ,outerBottom:sec.galleryFloorRelativeZ-halfShell,outerRoof,protectedDryFloorIndependent:s.protectedDryFloorIndependent,
  requiredIndependentGap:s.ownSetting+s.ownSetting+s.reserve,
  minimumLowerDatumDepthBelowDeckFormula:`D >= T + ${outerRoof+2*s.ownSetting+s.reserve} mm`,
  installedDeckThickness:null,installedLowerDatumDepth:null,actualFloorSpanRating:null,actualSealedRiserPenetration:null,actualIndependentGalleryCatchment:null,physicalCrossingProved:false}
 const bayCrossings={source:'Exact retained G109 lower feeder',effectiveFeederRadius:f(r),lowerCrossings,lowerSection,
  longitudinalStanceConflict:lowerCrossings.some(v=>v.workStances.some(x=>x.planGap<=0)),gaugeFirstRestConflict:lowerCrossings.some(v=>v.gaugeSweeps.some(x=>x.restFieldGap<=0)),
  requiresGradeSeparatedSealedDryDeck:lowerCrossings.some(v=>v.dryApproachCrossings.some(x=>x.planGap<=0)),actualJointAccessThroughFloor:null,acceptance:false}
 reject(!s.protectedDryFloorIndependent,'wet-gallery-is-not-independently-protected-below-dry-floor')
 // Independently screen exact high route and supports.
 const highVertices=knownRouteVertices(bayAccess.stations,s.highZ)
 const routeRows=route?.selected?.routes??null
 if(routeRows)for(const v of highVertices){
  const q=routeRows.find(x=>x.id===v.id);assert(q?.verticesMm,'Exact high route ID/vertices missing: '+v.id)
  assert.deepEqual(q.verticesMm.filter(p=>p[2]===s.highZ).slice(0,3),v.verticesMm,'High route/access coordinate drift: '+v.id)
 }
 const routeEffective=s.highRadius+sag
 const highPaths=highVertices.map(v=>({id:v.id,points:routeRows?routeRows.find(q=>q.id===v.id).pointsMm:v.verticesMm,scope:routeRows?'Exact source chord centres':'Orthogonal fallback screen (does not credit rounded arc fit)'}))
 const proposedPads=localPadCentres.map(([x,y],i)=>({id:'apron-pad-'+i,centre:[x,y],plan:square(x,y,100)}))
 if(route?.settings?.externalPads)assert.deepEqual(proposedPads.map(p=>p.plan.join(',')).sort(),route.settings.externalPads.map(p=>(p.plan??p).join(',')).sort(),'Support pad drift')
 const retained=[...Object.entries(g.protectedPlan).map(([id,plan])=>({id,plan})),...g.walkwayPosts.map((plan,i)=>({id:'canopy-post-'+i,plan})),...g.walkwayBands.map((plan,i)=>({id:'canopy-band-'+i,plan})),...g.dryRects.map((plan,i)=>({id:'dry-'+i,plan})),...coldReceivers,{id:'house',plan:g.house},{id:'bay',plan:bayAccess.bay},{id:'pavilion-working',plan:g.pavilionWorking}]
 const padChecks=proposedPads.map(p=>({...p,retained:retained.map(b=>({id:b.id,reserve:f(gap(p.plan,b.plan)-2*s.ownSetting-s.reserve)})),sourcePhases:reentryScreen([p.plan],g.reentry,s.ownSetting+s.reserve/2)}))
 reject(padChecks.some(p=>p.retained.some(r=>r.reserve<=0)||p.sourcePhases.some(r=>r.minimumReserve<=0)),'apron-independent-pad-retained-overlap')
 const sourceSweeps={package:w.utilityRemoval.package,stages:bound.utilitySweeps,all74:g.reentry.map(r=>({id:r.id,identity:r.identity,axes:r.axesXYZMm})),
  routePhasePlanChecks:reentryScreen(highPaths.flatMap(p=>pathBands(p.points,routeEffective)),g.reentry,s.ownSetting+s.reserve/2),
  routeFullSweeps:bound.utilitySweeps.map(v=>({id:v.id,box:v.box,minRawPlanGap:f(Math.min(...highPaths.map(p=>pathGap(p.points,boxPlan(v.box),routeEffective))))})),upstreamUnchanged:true}
 reject(sourceSweeps.routePhasePlanChecks.some(v=>v.minimumReserve<=0)||sourceSweeps.routeFullSweeps.some(v=>v.minRawPlanGap<=0),'high-approach-conflicts-source-phase-or-620-sweep')
 const dryObstacles=[...retained.filter(b=>!b.id.startsWith('canopy-band-')),...proposedPads]
 const approaches=[['west',s.westApproach],['east',s.eastApproach]].map(([id,path])=>({id,path,bodyRadius:s.actorRadius,
  margins:dryObstacles.map(o=>({id:o.id,reserve:f(pathGap(path,o.plan,s.actorRadius)-s.reserve)})),
  retainedPhaseCheck:reentryScreen(pathBands(path,s.actorRadius),g.reentry,s.ownSetting+s.reserve/2),
  highCrossings:highPaths.map(p=>({id:p.id,reserve:f(Math.min(...pathBands(path,s.actorRadius).map(b=>pathGap(p.points,b,routeEffective))))})),
  stance:path.at(-1),horizontalReachToTube:highVertices.map(p=>({id:p.id,nearestPhysicalFace:f(Math.max(0,Math.abs(path.at(-1)[0]-p.verticesMm[2][0])-(s.highRadius-s.ownSetting))),maxHorizontalReserve:f(s.handReach-Math.max(0,Math.abs(path.at(-1)[0]-p.verticesMm[2][0])-(s.highRadius-s.ownSetting)))}))
 }))
 const deckMax=s.highZ-routeEffective-s.headClearance-s.ownSetting-s.reserve
 const routeCrossings={highVertices,highPaths,routeCoordinatesIndependentlyCompared:Boolean(routeRows),effectiveRadius:f(routeEffective),supportPads:proposedPads,padChecks,
  crossingSection:{axisZ:s.highZ,minimumHighFaceZ:f(s.highZ-routeEffective),bodyHead:s.headClearance,ownSetting:s.ownSetting,independentReserve:s.reserve,maximumDeckRelativeToHouseFFL:f(deckMax),actualDeckDatum:null,actualHighCoverSupport:null,actualDryBarrier:null,physicalCrossingProved:false},
  coldReceivers,overColdReceivers:highPaths.map(p=>({id:p.id,receiverPlanMargins:coldReceivers.map(b=>({id:b.id,planReserve:f(pathGap(p.points,b.plan,routeEffective))}))})),
  terminalWestEndUnsupportedBeyondYminus400:200,actualIndependentHouseEndSupport:null}
 const fixedBayPaths=[...bayAccess.approach.normalPaths.map(v=>({id:v.id,path:v.path})),...bayAccess.gaugeRenewal.rows.map(v=>({id:v.id+'/release',path:v.releasePath})),{id:'escape',path:bayAccess.approach.escapePath}]
 const fixedBayPadMargins=fixedBayPaths.map(v=>({id:v.id,checks:baySupport.pads.map((p,i)=>({id:i,afterSupportSetting:f(pathGap(v.path,p,s.actorRadius)-s.ownSetting)}))}))
 reject(fixedBayPadMargins.some(v=>v.checks.some(p=>p.afterSupportSetting<s.reserve)),'fixed-bay-dry-approach-support-conflict')
 const dryApproach={fixedBayEscape:bayAccess.approach.escapePath,fixedBayPadMargins,normalWorkWidth:bayAccess.aisleGaps.normalWidth,escapeWidth:bayAccess.aisleGaps.persistentWidth,approaches,
  westPathFiniteClear:approaches[0].margins.every(v=>v.reserve>0)&&approaches[0].retainedPhaseCheck.every(v=>v.minimumReserve>0),
  eastPathFiniteClear:approaches[1].margins.every(v=>v.reserve>0)&&approaches[1].retainedPhaseCheck.every(v=>v.minimumReserve>0),
  tightPadCorridor:{betweenX10500andX11300:600,betweenX11750andBay:303,actorRequiredWidth:2*s.actorRadius+2*s.reserve,firstMinimumWidening:2*s.actorRadius+2*s.reserve-600,secondMinimumWidening:2*s.actorRadius+2*s.reserve-303},
  perfectBelowJacketPlatformMinimumAboveHouseFFL:f(s.highZ-(s.highRadius-s.ownSetting)-s.shoulderHeight-s.handReach),eastDhwReturnHorizontalOnly:{minimumCentreX:10380+s.actorRadius+s.reserve,maximumCentreX:10005+(s.highRadius-s.ownSetting)+s.handReach,intervalWidth:10005+s.highRadius-s.ownSetting+s.handReach-10380-s.actorRadius-s.reserve,verticalToleranceAtMinimumX:f(Math.sqrt(Math.max(0,s.handReach**2-(10380+s.actorRadius+s.reserve-10005-s.highRadius+s.ownSetting)**2))),actualPlatformAndTool:null},actualAccessPlatform:null,actualWeatherThreshold:null,actualWorkerBelowLoadForbidden:true,physicalDryAccessProved:false}
 reject(!dryApproach.eastPathFiniteClear,'north-apron-east-stance-approach-blocked')
 const gauge=bayAccess.gaugeRenewal.effectiveDims,gaugeRows=bayAccess.gaugeRenewal.rows
 const removal={sourcePackage:w.utilityRemoval.package.slice(3),fittedHandlingGauge:gauge,pitch:bayAccess.gaugeRenewal.stationPitch,
  simultaneousGap:bayAccess.gaugeRenewal.simultaneousGaugeGap,minimumPitch15:bayAccess.gaugeRenewal.minimumPitchWith15Free,
  exclusiveStanceAndWithdrawal:!s.simultaneousGaugeMoves,localFirstRest:gaugeRows.map(v=>({id:v.id,sweep:v.sweep,restField:v.restField,restReserve:v.restReserve,retainedPads:baySupport.pads.map((p,i)=>({id:i,afterSupportSetting:f(gap(v.sweep,p)-s.ownSetting),reserveAboveTarget:f(gap(v.sweep,p)-s.ownSetting-s.reserve)}))})),
  highLift:{scope:'Single full shared gauge comparison, not a selected long segment or fitted product',travel:s.radialLift,
    installedGaugeZ:[s.highZ-gauge[2]/2,s.highZ+gauge[2]/2],firstRestGaugeZ:[s.highZ+s.radialLift-gauge[2]/2,s.highZ+s.radialLift+gauge[2]/2],
    disjointInstalledGaugeReserve:s.radialLift-gauge[2]-s.reserve,neighborVerticalReserve:f(s.radialLift-gauge[2]/2-routeEffective-s.reserve),
    nearestStationTubePlanReserve:f(bayAccess.gaugeRenewal.stationPitch-gauge[1]/2-routeEffective-s.reserve),firstRestOuterGaugeHeight:gauge[2]+2*s.restOuterAllowance,
    packedNorthApproachPitch:160,requiredPitchAcrossGaugeWith15:Math.min(gauge[0],gauge[1])/2+routeEffective+s.reserve,packedNorthApproachGaugeReserve:f(160-Math.min(gauge[0],gauge[1])/2-routeEffective-s.reserve),equalPitchAndRaised210GaugeStressReserve:f(210-Math.min(gauge[0],gauge[1])/2-routeEffective-s.reserve),actualIndependentLiftDriveAndAxialRelease:null,actualFirstRestShelfAndStops:null,actualWeatherAndToolEnvelope:null,comparisonOnly:true}}
 reject(removal.highLift.packedNorthApproachGaugeReserve<=0,'full-shared-gauge-high-packed-approach-conflict')
 reject(s.simultaneousGaugeMoves||removal.highLift.disjointInstalledGaugeReserve<=0||removal.highLift.neighborVerticalReserve<=0||removal.localFirstRest.some(v=>v.retainedPads.some(p=>p.reserveAboveTarget<0)),'full-fitted-gauge-motion-or-supported-first-rest-conflict')
 const retention={required:controlKeys.map(k=>({id:k,declared:!!s[k]})),sequenceSatisfied:controlKeys.every(k=>s[k]===true)&&!s.workerBelowMovingLoad,
  sequence:baySupport.sequence,actualTailLoadAndCapture:null,actualMovingDriveAndSupport:null,actualIndependentPositiveStop:null,actualStoredPressureAndThermalState:null,physicalRetentionProved:false}
 reject(!retention.sequenceSatisfied,'unsafe-release-or-stationary-tail-control')
 const receiving={existingColdReceivers:coldReceivers,ordinaryRole:'inspectable primary drain',reliefRole:'independent relief receiver',spillRole:'visible independent emergency spill away from dry route',
  actualDistinctDestinations:null,actualReceiverElevationAndCapacity:null,actualBlockingAndSubmergence:null,
  controls:{primaryBlocked:s.primaryBlocked,reliefBlocked:s.reliefBlocked,spillBlocked:s.spillBlocked,commonReceiver:s.commonReceiver,receiverSubmerged:s.receiverSubmerged,spillEntersDry:s.spillEntersDry,warningVisible:s.warningVisible,containmentClosureAvailable:s.containmentClosureAvailable},
  retainedRolesUnobstructed:!s.primaryBlocked&&!s.reliefBlocked&&!s.spillBlocked&&!s.commonReceiver&&!s.receiverSubmerged&&!s.spillEntersDry&&s.warningVisible&&s.containmentClosureAvailable,
  comparativeFlowOnlyLmin:65,comparativeFlowLsec:65/60,
  minimumCatchmentFormula:'max(0, Qmax*t + drainable inventory - verified independent drain flow*t), with consistent litres/seconds',
  actualMaximumSupplyFlow:null,actualInterruptionTime:null,actualDrainableInventory:null,actualIndependentDrainFlow:null,actualMinimumCatchmentVolume:null,physicalReceivingProved:false}
 reject(!receiving.retainedRolesUnobstructed,'single-or-common-mode-receiving-failure')
 return {schema:'had-wet-south-access/1',settings:s,bay:bayAccess.bay,bayAccess,baySupport,bayCrossings,routeCrossings,dryApproach,removal,retention,receiving,sourceSweeps,diagnostics,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
}
