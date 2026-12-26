// Independent staggered-route access comparison. The old blocked approach is retained
// in wet-south-access.mjs. This comparator changes only a conditional support reservation.
import assert from 'node:assert/strict'
import {tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'
export const staggeredAccessSettings={
 units:'mm',actorRadius:325,settingEach:10,reserve:15,bodyHead:2300,shoulder:1450,reach:650,
 duplicateRowY:-1800,mergedRowY:-2110,northRowY:-400,supportXs:[9300,10500],padSize:200,
 lowCorridorY:-1655,westRetreatX:8800,eastRetreatX:10730,westReleaseX:9117,eastReleaseX:10393,
 canopyOriginY:-5500,fullGaugeDirectionalTravel:745,
 independentStationaryTails:true,positiveMovingCapture:true,zeroEnergyBothEnds:true,
 independentRestStops:true,exclusiveMove:true,workerBelowLoad:false,receiverUsedAsSupport:false,walkwayUsedAsCarrier:false,
 actual:{grade:null,platformElevationAndStairs:null,workingToolAndGuardrail:null,foundationAndFrame:null,tailThrust:null,
  ratedCaptureAndRest:null,actualGaugeApplication:null,receiving:null,weatherAndThermal:null}
}
const f=n=>+n.toFixed(6),x1=r=>r[0]+r[2],y1=r=>r[1]+r[3]
const overlap=(a,b)=>Math.max(0,Math.min(x1(a),x1(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y1(a),y1(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>{const dx=Math.max(a[0]-x1(b),b[0]-x1(a)),dy=Math.max(a[1]-y1(b),b[1]-y1(a));return dx>0||dy>0?Math.hypot(Math.max(dx,0),Math.max(dy,0)):Math.max(dx,dy)}
const square=(x,y,r)=>[x-r,y-r,2*r,2*r]
const pad=(x,y,s)=>square(x,y,s.padSize/2)
const band=(a,b,r)=>[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(b[0]-a[0])+2*r,Math.abs(b[1]-a[1])+2*r]
const projection=b=>[b[0],b[1],b[3],b[4]]
const axisGap=(r,axes)=>Math.max(...axes.slice(0,2).flatMap((a,i)=>a===null?[]:[Math.max(a[0]-r[i]-r[i+2],r[i]-a[1])]))
const rad=r=>r.radiusMm+r.sagittaMm
const planTube=(r,p)=>tubeBoxGap(r.pointsMm.map(([x,y])=>[x,y,0]),[p[0],p[1],-1,p[2],p[3],2],rad(r))
const contains=(b,p)=>Math.min(p[0]-b[0],p[1]-b[1],x1(b)-x1(p),y1(b)-y1(p))
const asBox=(p,z0,z1)=>[p[0],p[1],z0,p[2],p[3],z1-z0]
const shiftZ=(b,z)=>[b[0],b[1],b[2]+z,...b.slice(3)]
const sweepZ=(b,z)=>[b[0],b[1],b[2]+Math.min(0,z),b[3],b[4],b[5]+Math.abs(z)]
export function compareWetSouthStaggeredAccess(bound,route,s=staggeredAccessSettings){
 assert.equal(route.schema,'had-wet-south-staggered-route/1')
 assert.equal(s.units,'mm');assert(Object.values(s.actual).every(v=>v===null),'Actual evidence cannot be invented')
 const w=bound.sourceReceipt,g=bound.geometry,r=route.raised.routes
 assert.deepEqual(route.settings.portXs,[9950,9820,9690,9560]);assert.deepEqual(route.settings.portZs,[2500,2290,2500,2290])
 assert.equal(g.reentry.length,74)
 const current=route.raised.padChecks.filter(x=>w&&x.id>=4).map(x=>x.plan)
 const removed=s.supportXs.map(x=>pad(x,s.duplicateRowY,s)),merged=s.supportXs.map(x=>pad(x,s.mergedRowY,s)),north=s.supportXs.map(x=>pad(x,s.northRowY,s))
 const match=(a,b)=>a.every((v,i)=>v===b[i])
 assert(removed.every(p=>current.some(q=>match(p,q)))&&merged.every(p=>current.some(q=>match(p,q)))&&north.every(p=>current.some(q=>match(p,q))),'Exact prior pad rows required')
 const candidatePads=current.filter(p=>!removed.some(q=>match(p,q)))
 const cold=bound.southInlet.branches.map(b=>({id:'cold-'+b.id,plan:[b.reliefReceiver.x[0],b.reliefReceiver.receiverY[0],b.reliefReceiver.x[1]-b.reliefReceiver.x[0],b.reliefReceiver.receiverY[1]-b.reliefReceiver.receiverY[0]]}))
 const coldSouth=Math.min(...cold.map(b=>b.plan[1])),padNorth=s.mergedRowY+s.padSize/2,required=2*(s.actorRadius+s.settingEach+s.reserve),raw=coldSouth-padNorth
 const corridorBounds=[padNorth+s.actorRadius+s.settingEach+s.reserve,coldSouth-s.actorRadius-s.settingEach-s.reserve]
 const oldRaw=coldSouth-(s.duplicateRowY+s.padSize/2)
 const separateMaxY=coldSouth-required-s.padSize/2
 const separatingSouthRowMax=s.mergedRowY-s.padSize-2*s.settingEach-s.reserve
 const separateTrial=s.supportXs.map(x=>pad(x,separatingSouthRowMax,s))
 const lower=bound.g109.wideBayComparison.route.lower.routes, lowerR=w.renewal.crossing.section.effectiveGalleryWidth/2
 const separateRouteChecks=separateTrial.map(p=>({plan:p,highTubeMin:f(Math.min(...r.map(u=>planTube(u,p)-s.settingEach))),lowerTubeMin:f(Math.min(...lower.map(u=>tubeBoxGap(u.pointsMm.map(([x,y])=>[x,y,0]),asBox(p,-1,1),lowerR+(u.sagittaMm??0))-s.settingEach)))}))
 const redesign={priorPads:current,removedPads:removed,mergedPads:merged,northPads:north,candidatePads,
  oldRawPassageWidth:oldRaw,requiredPassage:required,oldWidthDeficit:required-oldRaw,rawPassageWidth:raw,centreInterval:corridorBounds,centreIntervalWidth:corridorBounds[1]-corridorBounds[0],
  maximumYOfSeparateRow:separateMaxY,minimumSouthShiftToOpenCorridor:s.duplicateRowY-separateMaxY,
  separateRowAtMaximumOverlapWithMergedMm:s.padSize-Math.abs(separateMaxY-s.mergedRowY),
  separateSouthRowTrialY:separatingSouthRowMax,separateRouteChecks,
  mergedSupportNorthSouthSpan:s.northRowY-s.mergedRowY,previousNorthSouthSpan:s.northRowY-s.duplicateRowY,
  northOverhangToTransition:route.settings.transitionY-s.northRowY,actualIndependentStructuralReassessment:null}
 const obstacles=[...candidatePads.map((plan,i)=>({id:'pad-'+i,plan})),...Object.entries(g.protectedPlan).map(([id,plan])=>({id,plan})),
  ...g.walkwayPosts.map((plan,i)=>({id:'canopy-post-'+i,plan})),...g.dryRects.map((plan,i)=>({id:'dry-'+i,plan})),
  {id:'house',plan:g.house},{id:'fixed-bay',plan:bound.baySettings.access.bay},{id:'pavilion',plan:g.pavilionWorking},...cold]
 const path=[[s.westRetreatX,s.canopyOriginY],[s.westRetreatX,s.lowCorridorY],[s.eastRetreatX,s.lowCorridorY]]
 const bodyBands=path.slice(1).map((b,i)=>band(path[i],b,s.actorRadius))
 const oldBands=bodyBands.map(p=>Math.min(...removed.map(q=>gap(p,q))))
 const planarClearances=obstacles.map(o=>({id:o.id,bodyReserve:f(Math.min(...bodyBands.map(p=>gap(p,o.plan)))),afterReserve:f(Math.min(...bodyBands.map(p=>gap(p,o.plan)))-s.settingEach-s.reserve)}))
 const phases=g.reentry.map(p=>({id:p.id,identity:p.identity,axes:p.axesXYZMm,minimumBodyPlanMargin:f(Math.min(...bodyBands.map(b=>axisGap(b,p.axesXYZMm)))-s.reserve)}))
 const deckMargin=z=>Math.min(...r.flatMap(v=>bodyBands.map(b=>tubeBoxGap(v.pointsMm,asBox(b,z-s.settingEach,z+s.bodyHead+s.settingEach),rad(v)))))-s.reserve
 // Find the upper edge of the contiguous low-level admissible interval, not a
 // high alternative above the pipes. The range is only a symbolic FFL comparison.
 let lo=-1000,hi=1500
 assert(deckMargin(lo)>0&&deckMargin(hi)<0)
 for(let i=0;i<45;i++){const z=(lo+hi)/2;if(deckMargin(z)>=0)lo=z;else hi=z}
 const padCoupling=candidatePads.map(p=>({plan:p,minimumTubeReserve:f(Math.min(...r.map(v=>planTube(v,p)-s.settingEach))),retainedPhaseReserve:f(Math.min(...g.reentry.map(q=>axisGap(p,q.axesXYZMm)-2*s.settingEach)))}))
 const unitLoads=r.map((a,i)=>{
  const x=route.settings.portXs[i],y=s.lowCorridorY,ux=(x-s.supportXs[0])/(s.supportXs[1]-s.supportXs[0]),uy=(y-s.mergedRowY)/(s.northRowY-s.mergedRowY)
  return {id:a.id,point:[x,y],unitDownwardReactions:[(1-ux)*(1-uy),ux*(1-uy),(1-ux)*uy,ux*uy].map(f),insideAxes:ux>0&&ux<1&&uy>0&&uy<1,actualLoad:null}
 })
 // Work release stances on opposite sides of the packed tubes (not underneath).
 // A physical elevated platform has a separate envelope and opposed setting; the
 // pedestrian-only merge is insufficient for that more demanding footprint.
 const platHalf=s.actorRadius+s.reserve, platformRequired=2*(platHalf+2*s.settingEach+s.reserve)
 const platformShift=Math.max(0,platformRequired-raw)+1
 const alternativeRowY=s.mergedRowY-platformShift,workY=(alternativeRowY+s.padSize/2+coldSouth)/2
 const altPads=candidatePads.map(p=>merged.some(q=>match(p,q))?[p[0],p[1]-platformShift,p[2],p[3]]:p)
 const sideStances=[['west',s.westReleaseX],['east',s.eastReleaseX]].map(([id,x])=>{
  const platform=square(x,workY,platHalf)
  const oldPlatform=square(x,s.lowCorridorY,platHalf)
  const assigned=id==='west'?route.settings.ids.slice(2):route.settings.ids.slice(0,2)
  const duties=assigned.map(d=>{
   const i=route.settings.ids.indexOf(d),routeRow=r.find(v=>v.id===d),z=route.settings.laneZs[i],dx=Math.abs(x-route.settings.portXs[i]),face=dx-(routeRow.radiusMm-s.settingEach),maxVertical=Math.sqrt(Math.max(0,s.reach**2-face**2))
   return {id:d,axisZ:z,horizontalNearestPhysicalFace:face,horizontalReachReserve:s.reach-face,maximumVerticalDifference:f(maxVertical),
    minimumPlatformElevation:f(z-s.shoulder-maxVertical),maximumPlatformElevation:f(z-s.shoulder+maxVertical),actualGripAndTool:null}
  })
  return {id,centre:[x,workY],platform,oldPlatform,duties,minimumTubePlanGap:f(Math.min(...r.map(v=>planTube(v,platform)))-s.settingEach),
   currentMergePlatformOpposedMargin:f(Math.min(...candidatePads.map(p=>gap(oldPlatform,p)),...cold.map(q=>gap(oldPlatform,q.plan)))-2*s.settingEach),
   alternativePlatformOpposedMargin:f(Math.min(...altPads.map(p=>gap(platform,p)),...cold.map(q=>gap(platform,q.plan)))-2*s.settingEach),
   actualSeparateStairAndGuardrail:null}
 })
 const altPadChecks=altPads.map(p=>({plan:p,retainedPlanReserve:f(Math.min(...obstacles.filter(v=>!v.id.startsWith('pad-')).map(v=>gap(p,v.plan)-2*s.settingEach))),tubeReserve:f(Math.min(...r.map(v=>planTube(v,p)-s.settingEach))),lowerReserve:f(Math.min(...lower.map(v=>tubeBoxGap(v.pointsMm.map(([x,y])=>[x,y,0]),asBox(p,-1,1),lowerR+(v.sagittaMm??0))-s.settingEach))),phaseReserve:f(Math.min(...g.reentry.map(v=>axisGap(p,v.axesXYZMm)-2*s.settingEach)))}))
 const platformComparison={bodyOnlyMerge:raw,physicalPlatformRequiredPlanWidth:platformRequired,minimumAdditionalRowShift:platformRequired-raw,
  conditionalShiftWithPositiveResidual:platformShift,alternativeRowY,workY,alternativePads:altPads,alternativePadChecks:altPadChecks,alternativeNorthSouthSpan:s.northRowY-alternativeRowY,
  sideStances,requiredTubeCentreToPlatformCentre:f(platHalf+Math.max(...r.map(rad))+s.settingEach+s.reserve),staticSidePlatformOnly:sideStances.every(v=>v.alternativePlatformOpposedMargin>=s.reserve&&v.minimumTubePlanGap>=s.reserve),
  commonDeckAtWorkingReachPossible:sideStances.every(v=>v.duties.every(q=>q.minimumPlatformElevation<=lo)),
  actualAscentFromSeparateDryCorridor:null,actualPlatformSupportAndFallProtection:null,actualMaintenanceAccessProved:false}
 // New branch: the shifted side-platform row also permits a shifted ground
 // centreline. Recompute its whole finite body/head envelope, not the nominal
 // raised straight tier or the older centreline. Do not credit passage below
 // permanent elevated platforms whose swept plan occupies that route.
 const revisedPath=[[s.westRetreatX,s.canopyOriginY],[s.westRetreatX,workY],[s.eastRetreatX,workY]]
 const revisedBands=revisedPath.slice(1).map((p,i)=>band(revisedPath[i],p,s.actorRadius))
 const revisedObstacles=[...altPads.map((plan,i)=>({id:'pad-'+i,plan})),...obstacles.filter(v=>!v.id.startsWith('pad-'))]
 const revisedPlanarMargins=revisedObstacles.map(v=>({id:v.id,afterReserve:f(Math.min(...revisedBands.map(p=>gap(p,v.plan)))-s.settingEach-s.reserve)}))
 const revisedPhases=g.reentry.map(v=>({id:v.id,identity:v.identity,axes:v.axesXYZMm,
  minimumBodyPlanMargin:f(Math.min(...revisedBands.map(p=>axisGap(p,v.axesXYZMm)))-s.reserve),
  afterAdditionalObstacleSetting:f(Math.min(...revisedBands.map(p=>axisGap(p,v.axesXYZMm)))-s.reserve-s.settingEach)}))
 const revisedDeckMargin=z=>Math.min(...r.flatMap(v=>revisedBands.map(b=>tubeBoxGap(v.pointsMm,asBox(b,z-s.settingEach,z+s.bodyHead+s.settingEach),rad(v)))))-s.reserve
 let revisedLo=-1000,revisedHi=1500
 assert(revisedDeckMargin(revisedLo)>0&&revisedDeckMargin(revisedHi)<0)
 for(let i=0;i<45;i++){const z=(revisedLo+revisedHi)/2;if(revisedDeckMargin(z)>=0)revisedLo=z;else revisedHi=z}
 const platformOverlaps=sideStances.map(v=>({id:v.id,platform:v.platform,bodyBand:1,overlapAreaMm2:f(overlap(v.platform,revisedBands[1]))}))
 const padPairMargins=altPads.flatMap((a,i)=>altPads.slice(i+1).map((b,j)=>({a:i,b:i+j+1,afterOpposedSetting:f(gap(a,b)-2*s.settingEach)})))
 const combinedWidth=2*s.actorRadius+2*platHalf+(s.settingEach+s.reserve)+(2*s.settingEach+s.reserve)+(s.settingEach+s.reserve)
 const conservativeWidth=required+platformRequired,revisedRaw=raw+platformShift
 const revisedAccess={path:revisedPath,bodyBands:revisedBands,planarMargins:revisedPlanarMargins,phaseMargins:revisedPhases,padPairMargins,
  minimumPlanMarginAboveReserve:f(Math.min(...revisedPlanarMargins.map(v=>v.afterReserve))),
  minimumPhaseMargin:f(Math.min(...revisedPhases.map(v=>v.minimumBodyPlanMargin))),
  minimumPhaseMarginAfterAdditionalObstacleSetting:f(Math.min(...revisedPhases.map(v=>v.afterAdditionalObstacleSetting))),
  minimumPadPairAfterOpposedSetting:f(Math.min(...padPairMargins.map(v=>v.afterOpposedSetting))),
  deckMaximumRelativeHouseFFL:f(revisedLo),
  limitingRoute:revisedBands.flatMap((b,i)=>r.map(v=>({id:v.id,bodyBand:i,margin:f(tubeBoxGap(v.pointsMm,asBox(b,revisedLo-s.settingEach,revisedLo+s.bodyHead+s.settingEach),rad(v))-s.reserve)}))).sort((a,b)=>a.margin-b.margin)[0],
  bareBodyRouteFiniteClear:revisedPlanarMargins.every(v=>v.afterReserve>=0)&&revisedPhases.every(v=>v.afterAdditionalObstacleSetting>0)&&padPairMargins.every(v=>v.afterOpposedSetting>=s.reserve),
  platformOverlaps,coincidentGroundAndPlatformFootprints:platformOverlaps.some(v=>v.overlapAreaMm2>0),
  sharedZone:{currentWidth:revisedRaw,
   minimumCollinearSideBySideWidth:combinedWidth,minimumAdditionalWidth:combinedWidth-revisedRaw,
   componentWidths:{body:2*s.actorRadius,platform:2*platHalf,bodyToBoundary:s.settingEach+s.reserve,platformToBoundary:2*s.settingEach+s.reserve,bodyToPlatform:s.settingEach+s.reserve},
   conservativeSeparateReservationsWidth:conservativeWidth,conservativeAdditionalWidth:conservativeWidth-revisedRaw,
   scope:'Only if both body and platform occupy independent side-by-side lanes in this Y strip; does not prove a fit elsewhere or prescribe an invented site extent.'},
  commonDeckAtWorkingReachPossible:sideStances.every(v=>v.duties.every(q=>q.minimumPlatformElevation<=revisedLo)),
  actualDeckDatum:null,actualSeparateAscentAndFallProtection:null,actualIndependentPlatformSupport:null,
  actualGroundClearanceBelowPlatform:null,actualOperationSequenceAndInterlock:null,
  diagnostics:platformOverlaps.some(v=>v.overlapAreaMm2>0)?['coincident-ground-and-platform-occupation-unqualified']:[],
  physicalSimultaneousOccupationProved:false,physicalDryAccessProved:false}
 // Direction-dependent full 620x610x700 source handling gauge stress. The route
 // study's 210 circular envelope is a different, considerably smaller comparator.
 const gauge=w.utilityRemoval.package.slice(3).map(n=>n+2*s.settingEach)
 assert.deepEqual(gauge,[640,630,720])
 const fullParts=route.raised.parts.map(p=>{
  const owner=r.find(v=>p.id.startsWith(v.id+'/')),move=owner.dutyTier==='low'?-s.fullGaugeDirectionalTravel:s.fullGaugeDirectionalTravel
  const mid=p.from.map((n,i)=>(n+p.to[i])/2),box=[...mid.map((n,i)=>n-gauge[i]/2),...gauge],sweep=sweepZ(box,move),rest=shiftZ(box,move)
  const checks=b=>r.filter(v=>v.id!==owner.id).map(v=>({id:v.id,reserve:f(tubeBoxGap(v.pointsMm,b,rad(v)))}))
  const sourceChecks=w.utilityRemoval.stages.map(v=>({id:v.id,reserve:f(boxGap(sweep,v.box))}))
  const nativeColdHousingZ=bound.southInlet.receivers.maximumFixedWeatherHousingZ
  const coldLaneBoxes=bound.southInlet.branches.map(v=>({id:'cold-housing/'+v.id,box:[v.reliefReceiver.x[0],v.reliefReceiver.receiverY[0],v.reliefReceiver.overflowCrestZ,v.reliefReceiver.x[1]-v.reliefReceiver.x[0],v.reliefReceiver.receiverY[1]-v.reliefReceiver.receiverY[0],nativeColdHousingZ-v.reliefReceiver.overflowCrestZ]}))
  const retainedChecks=[...w.source.retained.boxes.map(v=>({id:v.id,reserve:f(boxGap(sweep,v.boxMm))})),...coldLaneBoxes.map(v=>({id:v.id,reserve:f(boxGap(sweep,v.box))})),...w.source.retained.paths.map(v=>({id:v.id,reserve:f(tubeBoxGap(v.pointsMm,sweep,v.radiusWithSupportsMm))}))]
  const along=p.from.map((v,i)=>Math.abs(v-p.to[i])).findIndex(v=>v>1e-5)
  assert(along===0||along===1)
  const sameLegStationaryReserve=f(p.lengthMm/2+route.settings.freeConnectorGap-gauge[along]/2-rad(owner))
  return {id:p.id,duty:owner.id,move,installedGauge:box,continuousSweep:sweep,firstRest:rest,minimumInstalledSiblingReserve:f(Math.min(...checks(box).map(v=>v.reserve))),
   minimumMovingSiblingReserve:f(Math.min(...checks(sweep).map(v=>v.reserve))),minimumFirstRestSiblingReserve:f(Math.min(...checks(rest).map(v=>v.reserve))),
   minimumSource620Reserve:f(Math.min(...sourceChecks.map(v=>v.reserve))),sourceChecks,retainedChecks,minimumRetainedReserve:Math.min(...retainedChecks.map(v=>v.reserve)),sameLegStationaryReserve,
   parkedWorkerPlanMargins:[s.westRetreatX,s.eastRetreatX].map(x=>({x,reserve:f(gap(projection(sweep),square(x,workY,s.actorRadius))-s.reserve)})),actualPositiveCapture:null,actualFirstRestSupport:null}
 })
 const gaugeRenewal={sourceGauge:gauge,exclusiveMove:s.exclusiveMove,maximumTravel:s.fullGaugeDirectionalTravel,
  disjointInstalledBodyReserve:s.fullGaugeDirectionalTravel-gauge[2]-s.reserve,parts:fullParts,
  minimumInstalledSiblingReserve:Math.min(...fullParts.map(v=>v.minimumInstalledSiblingReserve)),
  minimumMovingSiblingReserve:Math.min(...fullParts.map(v=>v.minimumMovingSiblingReserve)),
  minimumRestSiblingReserve:Math.min(...fullParts.map(v=>v.minimumFirstRestSiblingReserve)),minimumSameLegStationaryReserve:Math.min(...fullParts.map(v=>v.sameLegStationaryReserve)),minimumRetainedReserve:Math.min(...fullParts.map(v=>v.minimumRetainedReserve)),minimumParkedWorkerPlanReserve:Math.min(...fullParts.flatMap(v=>v.parkedWorkerPlanMargins.map(q=>q.reserve))),
  actualFittingAndHandlingTool:null,fullGaugeStressPassed:fullParts.every(v=>v.minimumMovingSiblingReserve>=s.reserve&&v.minimumFirstRestSiblingReserve>=s.reserve&&v.sameLegStationaryReserve>=s.reserve&&v.minimumRetainedReserve>=s.reserve&&v.parkedWorkerPlanMargins.every(p=>p.reserve>=0)),physicalRenewalProved:false}
 // Explicit conditional reservation lower bounds for the SAME source gauge
 // orientation and comparison radius. These are not a chosen product/body.
 const maxTubeRadius=Math.max(...r.map(rad)),pitchX=gauge[0]/2+maxTubeRadius+s.reserve,pitchZ=gauge[2]/2+maxTubeRadius+s.reserve
 const ports=route.settings.portXs.map((x,i)=>({id:route.settings.ids[i],x,z:route.settings.portZs[i]})).sort((a,b)=>a.x-b.x)
 const sameTierPairs=ports.flatMap((a,i)=>ports.slice(i+1).filter(b=>a.z===b.z).map(b=>({a:a.id,b:b.id,dx:b.x-a.x})))
 const adjacent=ports.slice(1).map((b,i)=>({a:ports[i].id,b:b.id,dx:b.x-ports[i].x,dz:Math.abs(b.z-ports[i].z)}))
 const worstAxial=fullParts.reduce((a,b)=>a.sameLegStationaryReserve<=b.sameLegStationaryReserve?a:b)
 const terminalPart=route.raised.parts.find(p=>p.id===worstAxial.id),terminalLeg=route.raised.segments.find(p=>p.id===terminalPart.id.split('/part-')[0])
 const axialDirection=terminalPart.from.findIndex((v,i)=>Math.abs(v-terminalPart.to[i])>1e-5)
 const owner=r.find(v=>v.id===worstAxial.duty),axialHalf=gauge[axialDirection]/2,axialReq=2*(axialHalf+rad(owner)+s.reserve)
 const connectorReq=axialHalf+rad(owner)+s.reserve-terminalPart.lengthMm/2
 const ss=bound.baySettings.support,retentionReq=2*ss.stationaryTailAllowanceEach+ss.releaseBodyAllowance+2*ss.captureAllowanceEach
 const conditionalRenewalMinima={
  gaugeOrientation:gauge,maximumTubeEnvelopeRadius:f(maxTubeRadius),requiredHorizontalPitch:f(pitchX),requiredVerticalPitchWhenXInsideGauge:f(pitchZ),
  exactSiblingDistanceRule:'hypot(max(abs(dx)-gaugeX/2,0),max(abs(dz)-gaugeZ/2,0)) >= represented sibling radius + reserve, for parallel north-going axes',
  sameTierPairs:sameTierPairs.map(p=>({...p,horizontalAdditionalMm:f(Math.max(0,pitchX-p.dx))})),
  adjacentPairs:adjacent.map(p=>({...p,horizontalAdditionalIfZInsideGaugeMm:f(Math.max(0,pitchX-p.dx)),verticalAdditionalIfXInsideGaugeMm:f(Math.max(0,pitchZ-p.dz))})),
  terminalAxial:{id:terminalPart.id,allMinimumReservePartIds:fullParts.filter(v=>v.sameLegStationaryReserve===worstAxial.sameLegStationaryReserve).map(v=>v.id),existingBodyLengthMm:terminalPart.lengthMm,existingStraightLengthMm:terminalLeg.straightMm,existingConnectorGapEachMm:route.settings.freeConnectorGap,
   minimumRequiredStraightLengthMm:f(axialReq),additionalStraightLengthMm:f(Math.max(0,axialReq-terminalLeg.straightMm)),
   minimumConnectorGapEachKeepingBodyMm:f(connectorReq),additionalConnectorGapEachMm:f(Math.max(0,connectorReq-route.settings.freeConnectorGap)),
   actualConnectorToolAndIndependentTailCapture:null},
  priorRetentionComparisonMm:retentionReq,captureStraightRequirements:route.raised.duties.map(v=>({id:v.id,upperStraightMm:v.upperStemStraightMm,
   additionalUpperStraightMm:Math.max(0,retentionReq-v.upperStemStraightMm),doglegStraightMm:v.verticalDoglegStraightMm,
   additionalDoglegStraightMm:Math.max(0,retentionReq-v.verticalDoglegStraightMm),actualIndependentStationaryAndMovingCapture:null})),
  actualMatchedFittingAndToolEnvelope:null,actualIndependentSupportedTransferAndReceiving:null,physicalRenewalProved:false}
 const diagnostics=[]
 if(planarClearances.some(v=>v.afterReserve<0)||phases.some(v=>v.minimumBodyPlanMargin<=0))diagnostics.push('dry-body-approach-blocked')
 if(padCoupling.some(v=>v.minimumTubeReserve<=0||v.retainedPhaseReserve<=0))diagnostics.push('merged-pad-retained-conflict')
 if(platformComparison.commonDeckAtWorkingReachPossible===false)diagnostics.push('raised-working-stance-needs-independent-ascent')
 if(!platformComparison.staticSidePlatformOnly||altPadChecks.some(v=>Math.min(v.tubeReserve,v.lowerReserve,v.phaseReserve,v.retainedPlanReserve)<s.reserve))diagnostics.push('side-platform-or-shifted-support-conflict')
 if(!gaugeRenewal.fullGaugeStressPassed||gaugeRenewal.disjointInstalledBodyReserve<0)diagnostics.push('full-source-gauge-directional-renewal-fails')
 if(!s.independentStationaryTails||!s.positiveMovingCapture||!s.zeroEnergyBothEnds||!s.independentRestStops||!s.exclusiveMove||s.workerBelowLoad||s.receiverUsedAsSupport||s.walkwayUsedAsCarrier)diagnostics.push('unsafe-support-or-release-control')
 return {schema:'had-wet-south-staggered-access/1',settings:s,redesign,path,bodyBands,oldBands,planarClearances,phases,
  lowPedestrianCorridor:{rawWidth:raw,minimumPlanMarginAboveReserve:f(Math.min(...planarClearances.map(v=>v.afterReserve))),deckMaximumRelativeHouseFFL:f(lo),limitingRoute:bodyBands.flatMap((b,i)=>r.map(v=>({id:v.id,bodyBand:i,margin:f(tubeBoxGap(v.pointsMm,asBox(b,lo-s.settingEach,lo+s.bodyHead+s.settingEach),rad(v))-s.reserve)}))).sort((a,b)=>a.margin-b.margin)[0],actualDeckDatum:null,actualDrainageAndThreshold:null,localDryBodyReservationPositive:!diagnostics.includes('dry-body-approach-blocked')},
  padCoupling,unitLoads,platformComparison,revisedAccess,gaugeRenewal,conditionalRenewalMinima,diagnostics,
  completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
}
