// Dedicated south bay: finite conditional local access and handling only.
// Source objects and exact reentry accounts are supplied by the joined driver.
import assert from 'node:assert/strict'
export const wetDedicatedBayAccessSettings={
 units:'mm',bay:[12153,-4715,2312,2880],inset:35,settingEach:10,
 stationX:12650,stationYs:[-3950,-3400,-2850,-2300],stationIds:['heating-return','heating-flow','dhw-return','dhw-hot'],
 movingDiameter:210,individualTravel:220,individualRestSize:250,
 workAisleX:[12830,13730],escapeAisleX:[13745,14430],workCentreX:13200,escapeCentreX:14087.5,turnY:-4345,
 bodyRadius:300,bodySetting:25,cutZ:[1150,1750],restZ:[1000,1900],gaugeTravel:665,gaugeOwnSetting:10,
 firstRestAtInstalledY:true,exclusiveGaugeMove:true,siblingsRemainInstalled:true,retirePriorWetTrial:true,simultaneousFullGauges:false,
 actual:{siteGrade:null,dryThresholdAndFloor:null,foundation:null,structureAndLoads:null,fittedJointsAndTools:null,positiveDriveAndCapture:null,actualGaugeApplication:null,independentCatchmentAndWarning:null,spoolThermalAndClosure:null}
}
const finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
const rectangle=a=>finite(a,4)&&a[2]>0&&a[3]>0
const x1=r=>r[0]+r[2],y1=r=>r[1]+r[3]
const gap=(a,b)=>{
 const x=Math.max(a[0]-x1(b),b[0]-x1(a)),y=Math.max(a[1]-y1(b),b[1]-y1(a))
 return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)
}
const expand=(r,k)=>[r[0]-k,r[1]-k,r[2]+2*k,r[3]+2*k]
const inside=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],x1(b)-x1(a),y1(b)-y1(a))
const rectFrom=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])]
const pointDistance=(a,b)=>Math.hypot(Math.max(b[0]-a[0],a[0]-x1(b),0),Math.max(b[1]-a[1],a[1]-y1(b),0))
const pathGap=(path,b,r)=>Math.min(...path.slice(1).map((p,i)=>gap(rectFrom(path[i],p),b)))-r
const boxPlan=b=>[b[0],b[1],b[3],b[4]]
const squareAt=(x,y,r)=>[x-r,y-r,2*r,2*r]
const unionPlan=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(x1(a),x1(b))-Math.min(a[0],b[0]),Math.max(y1(a),y1(b))-Math.min(a[1],b[1])]
const intersectArea=(a,b)=>Math.max(0,Math.min(x1(a),x1(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y1(a),y1(b))-Math.max(a[1],b[1]))
const min=a=>Math.min(...a)
export function compareWetDedicatedBayAccess(bound,input=wetDedicatedBayAccessSettings){
 const s={...wetDedicatedBayAccessSettings,...input,actual:{...wetDedicatedBayAccessSettings.actual,...input.actual}}
 const {wetTerminal:w,detached:d,reentry:rows}=bound
 assert.equal(s.units,'mm');assert.equal(w.schema,'had-wet-terminal-result/1')
 assert.ok(d?.wetSettings?.units==='mm'&&d.access?.walkway?.outerBands)
 assert.ok(rows.length===74&&new Set(rows.map(r=>r.id)).size===74,'All 74 unique source reentry phases required')
 assert.ok(Object.values(s.actual).every(v=>v===null),'Actual site/fit evidence may not be invented')
 assert.ok(rectangle(s.bay)&&finite(s.stationYs,4)&&s.stationIds.length===4&&new Set(s.stationIds).size===4)
 assert.ok(s.stationYs.every((v,i)=>i===0||v>s.stationYs[i-1]))
 assert.ok([s.inset,s.settingEach,s.movingDiameter,s.individualTravel,s.individualRestSize,s.bodyRadius,s.bodySetting,s.gaugeOwnSetting,s.gaugeTravel].every(n=>Number.isFinite(n)&&n>0))
 const bay=s.bay,inner=expand(bay,-s.inset)
 assert.ok(rectangle(inner)&&finite(s.workAisleX,2)&&finite(s.escapeAisleX,2))
 const workAisle=[s.workAisleX[0],inner[1],s.workAisleX[1]-s.workAisleX[0],inner[3]]
 const escapeAisle=[s.escapeAisleX[0],inner[1],s.escapeAisleX[1]-s.escapeAisleX[0],inner[3]]
 const diagnostics=[],reject=(bad,k)=>{if(bad)diagnostics.push(k)}
 const actor=s.bodyRadius+s.bodySetting,r=s.movingDiameter/2,native=w.source,pipeRadius=w.renewalInput.terminal.jacketOD/2,pipeEffective=pipeRadius+w.renewalInput.terminal.settingEach
 assert.equal(native.fittedFrame.choice.operatorShoulderHeightMm,1450)
 const shoulder=native.fittedFrame.choice.operatorShoulderHeightMm,reach=native.fittedDoor.reachLimitMm
 assert.deepEqual(w.utilityRemoval.package.slice(3),[620,610,700]);assert.equal(w.utilityRemoval.stages.length,4)
 assert.ok(rectangle(workAisle)&&rectangle(escapeAisle))
 const aisleGaps={normalWidth:workAisle[2],persistentWidth:escapeAisle[2],separation:gap(workAisle,escapeAisle),workCentreSideReserve:min([s.workCentreX-actor-workAisle[0],x1(workAisle)-s.workCentreX-actor]),escapeCentreSideReserve:min([s.escapeCentreX-actor-escapeAisle[0],x1(escapeAisle)-s.escapeCentreX-actor]),innerWork:inside(workAisle,inner),innerEscape:inside(escapeAisle,inner)}
 reject(aisleGaps.normalWidth<900||aisleGaps.persistentWidth<650||min([aisleGaps.separation,aisleGaps.workCentreSideReserve,aisleGaps.escapeCentreSideReserve])<=0||min([aisleGaps.innerWork,aisleGaps.innerEscape])<0,'insufficient-dry-aisles')
 const actualFootprint={...native.protectedPlan,foulStack:native.foulStack,house:d.wetSettings.house,pavilion:d.wetSettings.pavilion,cargo:d.wetSettings.cargo,
  ...Object.fromEntries(d.utilities.dry.runs.map((v,i)=>['dry-run-'+i,v.envelope])),
  ...Object.fromEntries(d.access.walkway.outerBands.map((v,i)=>['canopy-band-'+i,v]))}
 assert.ok(Object.values(actualFootprint).every(rectangle))
 const obstacles=Object.entries(actualFootprint).map(([id,plan])=>({id,plan,rawGap:gap(bay,plan),afterOpposedSetting:gap(expand(bay,s.settingEach),expand(plan,s.settingEach))}))
 reject(obstacles.some(x=>x.afterOpposedSetting<=0),'bay-obstructs-retained-plan')
 const commonSupportX=native.geometry.outerServiceArch.supports.fullX[1]
 const sourceExteriorX={weatherFace:native.geometry.trialWeatherFaceX,conditionalCommonSupportEast:commonSupportX,weatherRaw:bay[0]-native.geometry.trialWeatherFaceX,conditionalCommonSupportRaw:bay[0]-commonSupportX,conditionalCommonSupportAfterOpposed:bay[0]-commonSupportX-2*s.settingEach,scope:'Conservative X-only source envelope, not a soil/foundation or new STR admission'}
 reject(sourceExteriorX.conditionalCommonSupportAfterOpposed<=0,'conditional-common-support-gap')
 // Two of the 74 phases are Y-only. Prove a known separating axis
 // for each; missing axes stay null, never materialize a fabricated box.
 const reentry=rows.map(p=>{
  const axes=p.axesXYZMm.slice(0,2)
  const rawAxisGaps=axes.map((b,i)=>b===null?null:Math.max(b[0]-bay[i]-bay[i+2],bay[i]-b[1]))
  assert.ok(rawAxisGaps.some(Number.isFinite),'No represented XY axis for retained phase')
  const raw=Math.max(...rawAxisGaps.filter(Number.isFinite))
  return {id:p.id,identity:p.identity,axesXYZMm:p.axesXYZMm,rawAxisGaps,rawSeparatingAxis:raw,afterOpposedSetting:raw-2*s.settingEach,knownAxes:rawAxisGaps.filter(Number.isFinite).length}
 })
 reject(reentry.some(r=>r.afterOpposedSetting<=0),'bay-obstructs-reentry-phase')
 const utilitySweeps=w.utilityRemoval.stages.map(p=>({id:p.id,box:p.box,plan:boxPlan(p.box),rawGap:gap(bay,boxPlan(p.box)),afterOpposedSetting:gap(expand(bay,s.settingEach),expand(boxPlan(p.box),s.settingEach))}))
 reject(utilitySweeps.some(r=>r.afterOpposedSetting<=0),'bay-obstructs-620-utility-sweep')
 const retired={explicitlyRetired:s.retirePriorWetTrial,priorRestField:w.renewalInput.firstRest,priorTurn:w.renewalInput.turn,priorGallery:w.renewal.crossing.galleryPlan,
  bayRestOverlap:intersectArea(bay,w.renewalInput.firstRest),bayTurnGap:gap(bay,w.renewalInput.turn),bayGalleryGap:gap(bay,w.renewal.crossing.galleryPlan),sourcePreserved:true}
 reject(!s.retirePriorWetTrial&&retired.bayRestOverlap>0,'prior-rest-still-occupied')
 const stationAxes=s.stationYs.map((y,i)=>({id:s.stationIds[i],centre:[s.stationX,y]}))
 const safeWorkY=y=>Math.max(inner[1]+actor+15,Math.min(y,y1(inner)-actor-15))
 const reachAt=(p,cy)=>{
  const centre=[s.workCentreX,cy],horizontal=Math.hypot(centre[0]-p[0],centre[1]-p[1]),face=Math.max(0,horizontal-pipeRadius)
  const reachRows=s.cutZ.map(z=>({z,pointDistance:Math.hypot(face,z-shoulder),reserve:reach-Math.hypot(face,z-shoulder)}))
  return {centre,bodyPlan:squareAt(...centre,actor),bodyToPipe:horizontal-actor-pipeEffective,bodyInsideWork:inside(squareAt(...centre,actor),workAisle),horizontalCentreDistance:horizontal,horizontalNearestJacket:face,reachRows,minReachReserve:min(reachRows.map(r=>r.reserve)),actualFittedToolReach:null}
 }
 const stations=stationAxes.map(a=>{
  const [x,y]=a.centre,b=[x,y+s.individualTravel],installed=squareAt(x,y,r),rest=squareAt(...b,r),restField=squareAt(...b,s.individualRestSize/2),sweep=unionPlan(installed,rest)
  const otherMargins=stationAxes.filter(q=>q.id!==a.id).map(q=>({id:q.id,reserve:pointDistance(q.centre,sweep)-r}))
  const normal=reachAt(a.centre,safeWorkY(y)),firstRest=reachAt(b,safeWorkY(s.firstRestAtInstalledY?y:b[1]))
  return {...a,installed,restCentre:b,rest,restField,sweep,insideInner:inside(sweep,inner),restFieldInside:inside(restField,inner),restLateralReserve:inside(rest,restField),draw:s.individualTravel,restDisjointGap:gap(installed,rest),workAisleGap:gap(sweep,workAisle),escapeGap:gap(sweep,escapeAisle),otherMargins,normal,firstRest,actualAxialReleaseAndTerminalFitting:null}
 })
 reject(stations.some(a=>min([a.insideInner,a.restFieldInside,a.restLateralReserve,a.restDisjointGap,a.workAisleGap,a.escapeGap,...a.otherMargins.map(v=>v.reserve),a.normal.bodyToPipe,a.normal.bodyInsideWork,a.normal.minReachReserve,a.firstRest.bodyToPipe,a.firstRest.bodyInsideWork,a.firstRest.minReachReserve])<=0),'individual-rest-or-access-contact')
 assert.ok(finite(s.cutZ,2)&&finite(s.restZ,2)&&s.cutZ[1]>s.cutZ[0]&&s.restZ[1]>s.restZ[0])
 const individualRenewal={movingDiameter:s.movingDiameter,cutZ:s.cutZ,restZ:s.restZ,nominalAxialModuleLength:s.cutZ[1]-s.cutZ[0],restEndAllowance:min([s.cutZ[0]-s.restZ[0],s.restZ[1]-s.cutZ[1]]),allSiblingsRetained:s.siblingsRemainInstalled,positiveCaptureAndTailSupport:null,actualGradeDatum:null,actualThermalAndProductFit:null}
 reject(individualRenewal.restEndAllowance<=0||!s.siblingsRemainInstalled,'individual-capture-or-axial-rest-fails')
 // Shared complete source gauge, not the proposed terminal fitting.
 const packageDims=w.utilityRemoval.package.slice(3),effectiveDims=packageDims.map(n=>n+2*s.gaugeOwnSetting)
 const bodyPlan=(x,y)=>[x-effectiveDims[0]/2,y-effectiveDims[1]/2,effectiveDims[0],effectiveDims[1]]
 const pitch=min(s.stationYs.slice(1).map((n,i)=>n-s.stationYs[i])),gaugeRows=stations.map(a=>{
  const [x,y]=a.centre,start=bodyPlan(x,y),rest=bodyPlan(x+s.gaugeTravel,y),restField=expand(rest,10),sweep=unionPlan(start,restField)
  const siblings=stations.filter(q=>q.id!==a.id).map(q=>({id:q.id,installedPipeGap:pointDistance(q.centre,sweep)-pipeEffective,installedHandlingGap:pointDistance(q.centre,sweep)-r,occupiedOtherRestGap:gap(sweep,q.restField)}))
  const releaseX=start[0]+start[2]+actor+35,releasePath=[[s.escapeCentreX,-5500],[s.escapeCentreX,safeWorkY(y)],[releaseX,safeWorkY(y)]],releaseBody=squareAt(releaseX,safeWorkY(y),actor),restBody=squareAt(s.escapeCentreX,safeWorkY(y),actor)
  return {id:a.id,start,rest,restField,sweep,restGap:gap(start,restField),restReserve:inside(rest,restField),innerReserve:inside(sweep,inner),escapeGap:gap(sweep,escapeAisle),workOverlapArea:intersectArea(sweep,workAisle),siblings,
   releasePath,releasePathToInstalledGap:pathGap(releasePath,start,actor),releaseBody,releaseBodyGap:gap(releaseBody,start),releaseBodyInsideNormalWork:inside(releaseBody,workAisle),releaseNearestPhysicalFace:releaseX-(x+packageDims[0]/2),
   restBody,restBodyGap:gap(restBody,restField),restBodyInsideEscape:inside(restBody,escapeAisle),restNearestPhysicalFace:s.escapeCentreX-(x+s.gaugeTravel+packageDims[0]/2),
   actualGripHeightAndTool:null,actualCaptureDriveAndLanding:null}
 })
 const gaugeRenewal={scope:'Exact complete source dimensions as a shared gauge, NOT an adopted detached terminal fitting',sourcePackage:packageDims,effectiveDims,travel:s.gaugeTravel,rows:gaugeRows,simultaneousDeclared:s.simultaneousFullGauges,
  stationPitch:pitch,simultaneousGaugeGap:pitch-effectiveDims[1],minimumPitchWithoutContact:effectiveDims[1],minimumPitchWith15Free:effectiveDims[1]+15,rotatedGaugeMinimumPitch:effectiveDims[0],rotatedGaugeMinimumPitchWith15Free:effectiveDims[0]+15,simultaneousGaugeOccupationRejected:pitch<=effectiveDims[1],
  localWorkAisleClosedDuringMotion:true,actualExclusiveInterlock:null,actualDriveAndFittedProduct:null,physicalGaugeWithdrawalAccepted:false}
 reject(gaugeRows.some(a=>min([a.restGap,a.restReserve,a.innerReserve,a.escapeGap,a.releasePathToInstalledGap,a.releaseBodyGap,a.releaseBodyInsideNormalWork,a.restBodyGap,a.restBodyInsideEscape,...a.siblings.map(v=>v.installedHandlingGap),reach-a.releaseNearestPhysicalFace,reach-a.restNearestPhysicalFace])<=0),'complete-gauge-or-first-rest-contact')
 reject(!s.exclusiveGaugeMove||!s.siblingsRemainInstalled,'gauge-motion-without-exclusive-work-clearance')
 reject(s.simultaneousFullGauges&&gaugeRenewal.simultaneousGaugeOccupationRejected,'simultaneous-full-gauge-lanes-contact')
 const escapePath=[[s.escapeCentreX,-5500],[s.escapeCentreX,y1(inner)-actor-15]]
 const normalPath=[[s.escapeCentreX,-5500],[s.escapeCentreX,s.turnY],[s.workCentreX,s.turnY]]
 // The canopy is the pedestrian origin, not a service carrier. Check the
 // actual post envelopes and all other retained plans on the body sweep.
 const pathObstacles=[...Object.entries(actualFootprint).filter(([k])=>!k.startsWith('canopy-band-')),...d.access.walkway.postEnvelopeRectangles.map((q,i)=>['canopy-post-'+i,q])]
 const approaches=stations.flatMap(a=>[a.normal,a.firstRest].map((v,i)=>({id:a.id+'/'+(i?'rest':'installed'),path:[...normalPath,v.centre]})))
 const normalPaths=approaches.map(a=>({id:a.id,path:a.path,insideInnerAfterEntry:Math.min(...a.path.slice(1).map(c=>inside(squareAt(...c,actor),inner))),margins:pathObstacles.map(([id,b])=>({id,reserve:pathGap(a.path,b,actor)})),stationMargins:stations.map(q=>({id:q.id,reserve:pathGap(a.path,q.sweep,actor)}))}))
 const escapeMargins=pathObstacles.map(([id,b])=>({id,reserve:pathGap(escapePath,b,actor)}))
 const gaugeReleaseApproachMargins=gaugeRows.map(a=>({id:a.id,margins:pathObstacles.map(([id,b])=>({id,reserve:pathGap(a.releasePath,b,actor)}))}))
 const gaugeEscapeMargins=gaugeRows.map(a=>({id:a.id,reserve:pathGap(escapePath,a.sweep,actor)}))
 const retainedApproachReentry=rows.map(p=>{
  const pathBounds=expand(rectFrom(escapePath[0],escapePath.at(-1)),actor)
  const gaps=p.axesXYZMm.slice(0,2).map((b,i)=>b===null?null:Math.max(b[0]-pathBounds[i]-pathBounds[i+2],pathBounds[i]-b[1]))
  return {id:p.id,identity:p.identity,afterOpposedSetting:Math.max(...gaps.filter(Number.isFinite))-2*s.settingEach}
 })
 reject(gaugeReleaseApproachMargins.some(a=>a.margins.some(v=>v.reserve<=0))||normalPaths.some(a=>a.insideInnerAfterEntry<0||a.margins.some(v=>v.reserve<=0)||a.stationMargins.some(v=>v.reserve<=0))||[...escapeMargins,...gaugeEscapeMargins].some(v=>v.reserve<=0)||retainedApproachReentry.some(v=>v.afterOpposedSetting<=0),'dry-approach-or-escape-contact')
 const approach={normalPaths,escapePath,escapeMargins,gaugeEscapeMargins,gaugeReleaseApproachMargins,retainedApproachReentry,canopyPedestrianOrigin:true,canopySupportsUtility:false,sharedStructure:false,actualGradeAndThreshold:null,actualDryDrainageAndBarrier:null,actualAccessQualified:false}
 const localAccessReservationPositive=diagnostics.length===0
 return {schema:'had-wet-dedicated-bay-access/1',units:'mm',scope:'Source-bound conditional dry aisle, full shared gauge and first rest; no actual fitted, structural or site qualification',
  settings:s,bay,inner,stations,workAisle,escapeAisle,aisleGaps,approach,individualRenewal,gaugeRenewal,obstacles,reentry,utilitySweeps,sourceExteriorX,retired,
  diagnostics,localAccessReservationPositive,actual:s.actual,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
}
