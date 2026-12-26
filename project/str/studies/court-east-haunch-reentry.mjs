import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.ts'

// Local STR reentry comparison. Do not promote selected architectural or
// conditional service reservations to surveyed hardware, or a finite screen
// against them to HAD/MAT/RWT acceptance.
const root=new URL('../../../',import.meta.url)
export const paths={
  transition:'project/str/studies/court-east-lower-grid-transition-replay.json',
  grid:'project/str/studies/current-house-grid.json',
  restraint:'project/str/studies/court-east-restraint-replay.json',
  layout:'project/str/studies/court-east-anchor-cage-layout.json',
  cage:'project/str/studies/court-east-anchor-cage-replay.json',
  mechanical:'project/str/studies/court-east-mechanical-replay.json',
  water:'project/had/studies/water-replan.json',
  had:'project/had/studies/open-north-loggia.json',
  intake:'project/had/studies/court-intake-selection.json',
  services:'project/mat/studies/whole-house-service-baseline.json',
  occupied:'project/had/studies/current-house-services.json',
  plant:'project/mat/studies/east-water-plant.json',
  joint:'project/mat/studies/upper-access-renewal.json',
  ground:'project/str/studies/ground-interfaces.json',
  receiving:'project/rwt/studies/selected-receiving-interface.json',
  serviceSelection:'project/rwt/studies/court-service-selection.json',
  bypass:'project/rwt/studies/court-bypass-choice.json',
  vent:'project/mat/studies/floor-pour-boundary.json',
  boundary:'project/mat/studies/ground-assembly-contract.json',
  pier:'project/mat/studies/current-ground-pier-boundary.json',
  metal:'project/mat/studies/ground-metal-field.json',
  dryBridge:'project/mat/studies/east-dry-bridge-envelope.results.json',
  bridgeComparison:'project/str/studies/current-house-bridge.json',
  families:'project/ccr/studies/source-coverage.json'
}
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export function captured(bytes){
  bytes=Buffer.from(bytes)
  return {bytes,blob:createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')}
}
export const readReentrySources=()=>Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,captured(readFileSync(new URL(p,root)))]))
const round=n=>+n.toFixed(6)
const boxValid=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]<b[i+3])
// Null intervals are intentionally unbound. Separation on another exact axis
// remains sufficient to exclude contact, but a missing axis never passes.
const plan=r=>[[r[0],r[0]+r[2]],[r[1],r[1]+r[3]],null]
const xy=(x,y,z=null)=>[x,y,z]
const box=b=>[[b[0],b[3]],[b[1],b[4]],[b[2],b[5]]]
const bound=(points,i,r=0)=>[Math.min(...points.map(p=>p[i]))-r,Math.max(...points.map(p=>p[i]))+r]
const expand=(iv,r)=>[iv[0]-r,iv[1]+r]
const intervalGap=(a,b)=>Math.max(a[0]-b[1],b[0]-a[1])
const area=(a,b)=>Math.max(0,Math.min(a[3],b[3])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[4],b[4])-Math.max(a[1],b[1]))
const rectArea=b=>(b[3]-b[0])*(b[4]-b[1])
const clipZ=(b,z)=>Math.max(0,Math.min(b[5],z[1])-Math.max(b[2],z[0]))
function checkSourceBinding(records,key,spec){
  assert.equal(spec?.path,paths[key],`Changed source path ${key}`)
  assert.equal(spec?.blob,records[key].blob,`Stale source binding ${key}`)
}
export function compileHaunchReentry(records,{haunchOverride,formSettingOverride,otherSettingMm=10}={}){
  const src={}
  for(const [k,path] of Object.entries(paths)){
    assert(records[k]?.bytes,`Missing source ${k}`)
    const fresh=captured(records[k].bytes)
    assert.equal(fresh.blob,records[k].blob,`Tampered source ${k}`)
    src[k]=JSON.parse(fresh.bytes)
    assert(src[k]&&typeof src[k]==='object',`Malformed source ${k}`)
  }
  const {transition:t,grid,restraint,layout,cage,mechanical:m,water:w,intake,services,receiving,serviceSelection,bypass,vent,boundary,pier,metal,dryBridge,families}=src
  assert.equal(t.source.gridIdentity,digest(grid),'Stale local grid receipt')
  assert.equal(t.source.restraintIdentity,digest(restraint),'Stale receiver receipt')
  assert.equal(t.source.layoutIdentity,digest(layout),'Stale local cage layout receipt')
  assert.deepEqual(cage.candidate.layout,layout,'Stale cage witness layout')
  assert.equal(cage.source.priorMechanicalIdentity,sha256SemanticFingerprint(m),'Stale first-fix receipt')
  assert.equal(cage.source.priorMechanicalRevision,m.revision,'Changed first-fix revision')
  assert.equal(cage.checks.geometry.localGeometryComparison,true,'Unvalidated cage geometry')
  checkSourceBinding(records,'had',w.sources.had)
  checkSourceBinding(records,'services',w.sources.services)
  checkSourceBinding(records,'joint',w.renewal.assemblySource)
  checkSourceBinding(records,'receiving',w.renewal.receivingInterface.source)
  checkSourceBinding(records,'ground',w.bridge.outerSupportReservation.source)
  assert.deepEqual(src.joint.preferredJoint,w.renewal.joint,'Changed imported MAT geometry')
  assert.deepEqual(w.renewal.activeOutlet,receiving.east,'Changed RWT terminal geometry')
  assert.deepEqual(intake.eastExport.retainedTrack,w.renewal.joint.railReference,'Changed retained track geometry')
  for(const id of ['had-selected-water','had-occupied-services','rwt-conditional-receiving']){
    assert.equal(families.families.find(f=>f.id===id)?.state,'selected-reference',`Changed source coverage authority ${id}`)
  }
  // Historical MAT geometry cannot be upgraded to acceptance, even when its
  // HAD byte identity remains current. Vent source is a separate trial.
  checkSourceBinding(records,'water',dryBridge.HAD_source)
  checkSourceBinding(records,'water',vent.sources.HAD)
  const cmp=t.proposedLocalRearForm.comparison,haunch=haunchOverride??cmp.localRearFormComparison
  const formSettingMm=formSettingOverride??cmp.candidate.formSettingMm
  assert(boxValid(haunch),'Malformed haunch')
  assert([formSettingMm,otherSettingMm].every(v=>Number.isFinite(v)&&v>=0),'Malformed comparison settings')
  const relativeSettingMm=formSettingMm+otherSettingMm,H=box(haunch),isOverride=haunchOverride!==undefined||formSettingOverride!==undefined
  const all=[],register=(id,sourceKeys,axes,scope,other=otherSettingMm)=>{
    assert(axes.length===3&&axes.some(Boolean)&&axes.every(v=>v===null||v.length===2&&v.every(Number.isFinite)&&v[0]<=v[1]),`Malformed envelope ${id}`)
    const separations=axes.map((iv,i)=>iv?round(intervalGap(H[i],iv)):null)
    const max=Math.max(...separations.filter(v=>v!==null)),reserve=round(max-formSettingMm-other)
    const sourceBlobs=Object.fromEntries(sourceKeys.map(k=>[paths[k],records[k].blob]))
    const row={id,sourceBlobs,axesXYZMm:axes,scope,axisNominalSeparationMm:separations,nominalSeparatingAxisMm:max,opposingSettingMm:formSettingMm+other,reserveMm:reserve,demonstratedSeparation:reserve>0}
    row.identity=digest({haunch,...row})
    all.push(row)
  }
  const r=w.renewal,j=r.joint,rail=j.railReference
  const waterScope='Source-defined phase/profile; XY separation valid at every Z, support/capacity/kit not admitted.'
  register('E-clear-opening',['water'],xy([w.passage.waterClear[0],w.passage.waterClear[0]+w.passage.waterClear[2]],w.passage.structuralClearY),waterScope)
  register('E-open-passage',['water'],plan(w.passage.outdoor),waterScope)
  register('E-outboard-opening',['water','joint'],xy([r.joint.handling.parkStart,r.withdrawalTrackEndX],r.outboardTrackClearY),waterScope)
  register('E-moving-complete-coupling-during-draw',['water','joint'],xy([Math.min(...r.pieces.map(p=>p.bodyX[0])),Math.max(...r.pieces.map(p=>p.parkX[1]))+j.handling.temporaryDrawConnectorEW],j.completeCouplingY),waterScope)
  // Hoisting shifts the parked piece N; it stays outboard of the whole shell.
  register('E-lift-and-north-translate',['water','joint'],xy([Math.min(...r.pieces.map(p=>p.parkX[0])),Math.max(...r.pieces.map(p=>p.parkX[1]))+j.handling.temporaryDrawConnectorEW],[j.completeCouplingY[0],j.completeCouplingY[1]+j.handling.northTranslation]),waterScope)
  for(const k of ['stage','handover'])register('E-'+k,['water','joint'],plan(j.handling[k]),waterScope)
  register('E-access-operator-sweep',['water'],xy(bound(r.operatorAccess.route,0,r.operatorAccess.radius),bound(r.operatorAccess.route,1,r.operatorAccess.radius)),waterScope)
  for(const [i,p] of r.servicePlatformRegions.entries())register('E-fixed-service-platform-'+i,['water'],plan(p),waterScope)
  register('E-joint-hatch-cover',['water','joint'],plan(j.coverOuter),waterScope)
  // All rail axes and all support locations stay as-authored. Bracket and
  // member fixings not yet dimensioned and cannot be credited even when
  // the represented rail/post sections are spatially distinct.
  for(const y of rail.axesY)register('E-track-rail-'+y,['water','joint'],xy([Math.min(...rail.supportX),Math.max(...rail.supportX)],expand([y,y],rail.sectionNS/2)),waterScope)
  for(const x of rail.supportX)for(const y of rail.sidePostY)register(`E-track-post-${x}-${y}`,['water','joint','intake'],xy(expand([x,x],rail.postSection[0]/2),expand([y,y],rail.postSection[1]/2)),waterScope)
  register('E-terminal-cartridge',['water','receiving'],plan(receiving.east.terminal.grossPlan),waterScope)
  register('E-conditional-receiver',['receiving'],plan(receiving.east.receiverBounds),waterScope)
  register('E-terminal-stage',['receiving'],plan(receiving.east.maintenance.stage),waterScope)
  register('E-court-well-guard',['water'],plan(r.guardOuterPlan),waterScope)
  register('E-court-collector',['water'],plan(r.courtCollector.plan),waterScope)
  const n=w.model.northNormalRoute.normal
  for(const [i,p] of n.inletRegions.entries())register('N-inlet-'+i,['water'],plan(p),waterScope)
  for(const k of ['bodyStage','riggingStage','operatorLongEnvelope','coverStage'])register('N-'+k,['water'],plan(n.renewal[k]),waterScope)
  register('N-long-carrier',['water'],plan(n.westLoggia),waterScope)
  for(const k of ['normal','bypass'])register('RWT-east-wet-lane-'+k,['serviceSelection'],xy(null,serviceSelection.ground.eastWet[k]),'Source conditional Y lane only, not full built route. Separation on Y; no site verdict.')
  register('RWT-buried-N-bypass',['bypass'],[0,1,2].map(i=>bound(bypass.buried.route,i,bypass.buried.maxFittingOD/2)),'Conservative complete polyline box plus maximum declared trunk fitting OD; conditional comparison, not physical site.')
  for(const p of bypass.buried.branches)register('RWT-bypass-axis-'+p.from,['bypass'],[0,1,2].map(i=>bound(p.axis,i)),'Axis only; branch fitting envelope unbound.')
  for(const g of services.trunks){
    assert(g.selected3DProfile?.length&&g.ordinaryBand?.every(Number.isFinite),`Unbound MAT trunk profile ${g.id}`)
    // Full largest declared gross band on EACH coordinate is a deliberately
    // conservative finite profile even at bends and orientation changes.
    const gross=Math.max(...g.ordinaryBand)
    register('MAT-trunk-'+g.id,['services'],[0,1,2].map(i=>bound(g.selected3DProfile,i,gross)),'Conservative complete spatial profile enlarged each axis by full gross band; actual fittings/supports unbound.')
  }
  for(const d of services.otherDuties.filter(x=>x.path?.length)){
    const foul=/^foul-|soil$/.test(d.id),radius=foul?services.eastFoulExit.grade.axisOf160OuterEnvelope-services.eastFoulExit.grade.requiredReceiverEnvelopeCrownAtOrBelow:0
    // The source records crown−2400 vs axis−2480. Use their difference,
    // not an invented site invert. Other duties are explicitly axes only.
    const radial=Math.abs(radius)
    register('MAT-duty-'+d.id,['services'],[0,1,2].map(i=>bound(d.path,i,radial)),foul?'160 OD design comparator around complete above-floor exit axis/external tail; actual fittings and site unbound.':'Axis-only screening; complete route, ports and hardware not bound.')
  }
  const v=vent.ventCrossing
  register('MAT-trial-void-air-crossing',['vent'],xy(v.crossingBandX_mm,v.crossExtentY_mm,v.lowerZ_mm),'Separate unadmitted finite clear-air corridor below the retained water track. Plan overlap permitted only with actual Z clearance.')
  for(const [i,y] of vent.ventSliceTrial.westEastBandsY_mm.entries())register('MAT-trial-void-air-band-'+i,['vent'],xy(vent.ventSliceTrial.westEastExtentX_mm,y,vent.ventSliceTrial.z_mm),'Unadmitted transverse ventilated slice; actual air path and exposure not qualified.')
  const a=layout.anchor,anchorGroup=layout.groups.find(g=>g.id===a.groupId),moduleSetting=Math.max(...anchorGroup.settingXYZMm)
  for(const k of ['plateBoxXYZXYZMm','upperDuctBoxXYZXYZMm','lowerDuctBoxXYZXYZMm','upperNutBoxXYZXYZMm','lowerNutBoxXYZXYZMm'])register('STR-anchor-'+k,['layout'],box(a[k]),'Finite authored trial stock. Separate module form/fixture and local concrete/ground boundary held.',moduleSetting)
  const ga=m.checks.groundAccess
  register('STR-first-fix-east-sweep',['mechanical'],[[ga.sweepPlan[0],ga.sweepPlan[2]],[ga.sweepPlan[1],ga.sweepPlan[3]],null],'Existing upper-bar first-fix sweep only; lower cast-in stub/plate not renewable. Actual finished removal/reassembly unproved.')
  // Independent overlap test of the shaft aperture, not a claim that its dry
  // collar exists. Z level cut and volume carry through all floor layers.
  const slabs=boundary.slab,duct=a.upperDuctBoxXYZXYZMm,layerDefinitions=w.bridge.floorLayers
  let z=0
  const layerCuts=layerDefinitions.map(([id,depthMm])=>{
    const level=[z-depthMm,z];z-=depthMm
    return {id,zMm:level,ductCutM3:round(rectArea(duct)*clipZ(duct,level)/1e9)}
  })
  assert.deepEqual(slabs.z_mm,w.bridge.slabZ,'Ground slab band drifted')
  const rcDuct=layerCuts.find(x=>x.id==='RC')
  assert(rcDuct&&z===duct[2],'Duct/floor datum drifted; rebuild dry boundary comparison')
  const localBottomOld=grid.crossBeams['rear-E'].z[0],localBottomNew=haunch[2],ge=w.groundEnvelope
  const clearanceBudget=ge.heaveStress+ge.constructionLoss+ge.ventilationReserve
  const sourceFloor=slabs.plan_definition
  const grossFullOverlap=area(haunch,[sourceFloor.outer_rectangle_mm[0],sourceFloor.outer_rectangle_mm[1],0,sourceFloor.outer_rectangle_mm[2],sourceFloor.outer_rectangle_mm[3],0])
  const excludeArea=['excluded_court_rectangle_mm','excluded_loggia_rectangle_mm'].reduce((sum,k)=>{
    const p=sourceFloor[k];return sum+area(haunch,[p[0],p[1],0,p[2],p[3],0])
  },0)
  const grossSlabOverlap=grossFullOverlap-excludeArea
  // The actual P37 relocation (prior STR comparison) also withdraws the
  // original north bridge support location. Report the actual rail-sidepost
  // footprint relation to each cap rather than infer a replacement support.
  const oldP37=grid.heads.find(h=>h.id==='P37'),p36=grid.heads.find(h=>h.id==='P36'),p44=grid.heads.find(h=>h.id==='P44')
  const rc=restraint.checks.receiver,newXY=restraint.candidate.receiver.headCentreXYMm
  assert(oldP37&&p36&&p44&&rail.supportX.includes(oldP37.xy[0])&&rail.sidePostY.length===2,'Unbound source bridge/pile comparison')
  const northPostX=oldP37.xy[0],northPostY=Math.max(...rail.sidePostY),post=[northPostX-rail.postSection[0]/2,northPostY-rail.postSection[1]/2,0,northPostX+rail.postSection[0]/2,northPostY+rail.postSection[1]/2,0]
  const capBox=(r,z)=>[r[0],r[1],z[0],r[2],r[3],z[1]]
  const oldCap=capBox(rc.oldHeadRect,oldP37.capZ),newCap=capBox(rc.proposedHeadRect,oldP37.capZ)
  const p44Rect=[p44.xy[0]-p44.capXY[0]/2,p44.xy[1]-p44.capXY[1]/2,p44.xy[0]+p44.capXY[0]/2,p44.xy[1]+p44.capXY[1]/2]
  const northHadNode=capBox([w.bridge.supportAxesX[1]-w.bridge.supportNodes.plan[0]/2,w.bridge.supportAxesY[1]-w.bridge.supportNodes.plan[1]/2,w.bridge.supportAxesX[1]+w.bridge.supportNodes.plan[0]/2,w.bridge.supportAxesY[1]+w.bridge.supportNodes.plan[1]/2],w.bridge.supportNodes.z)
  const arm=rc.shiftedCourtGirder,armPlan=[arm.datum-arm.width/2,arm.extent[0],0,arm.datum+arm.width/2,arm.extent[1],0]
  const intersectionM3=b=>round(area(haunch,b)*clipZ(haunch,[b[2],b[5]])/1e9)
  // A minimal, unadopted drop/seat envelope at the retained rail axis.
  // Actual concrete is ABOVE the rail: this is a suspended tension connection,
  // not direct compressive bearing on a cap. No anchor member is invented.
  const firstBed=w.passage.bedEnds[0],lastBed=w.passage.bedEnds[1]
  const fall=(lastBed[1]-firstBed[1])/(lastBed[0]-firstBed[0])
  const bedAt=x=>firstBed[1]+(x-firstBed[0])*fall
  const railTopAt=x=>bedAt(x)+rail.topRelativeBed
  const railBottomAt=x=>railTopAt(x)-rail.sectionVertical
  const northRailY=Math.max(...rail.axesY),postX=[post[0],post[3]],postY=[post[1],post[4]],railY=expand([northRailY,northRailY],rail.sectionNS/2)
  const trialDepth=rail.postSection[1] // proposed gross seat depth only, not actual RHS
  const seatY=[railY[0],postY[1]],seatTopAtXEnds=postX.map(railBottomAt),seatBottomAtXEnds=seatTopAtXEnds.map(z=>z-trialDepth)
  const postClearToMoving=postY[0]-j.completeCouplingY[1],postClearToOpening=postY[0]-w.passage.structuralClearY[1]
  const girderPlanMargins=[post[0]-armPlan[0],post[1]-armPlan[1],armPlan[3]-post[3],armPlan[4]-post[4]]
  const movingBottomToSeatTop=postX.map(x=>bedAt(x)-j.frameBelowBed-railBottomAt(x))
  const oldSoffitZ=area(post,oldCap)===rectArea(post)?Math.min(arm.z[0],oldCap[2]):arm.z[0],dropZ=arm.z[0],dropLengths=seatTopAtXEnds.map(z=>dropZ-z)
  const endPlanGap=Math.min(...girderPlanMargins),seatGap=Math.min(...movingBottomToSeatTop)
  const conservativePlanOverlap=(w,d,rel)=>Math.max(0,w-rel)*Math.max(0,d-rel)
  const bridgeBasis=src.bridgeComparison
  assert.equal(bridgeBasis.source.path,paths.water,'Unexpected historic bridge source')
  assert.equal(bridgeBasis.source.sha256,createHash('sha256').update(records.water.bytes).digest('hex'),'Historic bridge basis stale')
  const railDropTrial={
    status:'NEW minimal geometric reservation only; no selected support, no product, no adopted bracket or anchor. The reference had side-post/rail sections and axes but NO finite post head, arm, anchors or positive soffit connection.',
    supportXYMm:[northPostX,northPostY],relocationXYMm:[0,0],
    existingSourcePostSectionMm:rail.postSection,existingSourceRailSectionMm:[rail.sectionNS,rail.sectionVertical,rail.wall],
    railBedAtPostMm:round(bedAt(northPostX)),railTopAtPostMm:round(railTopAt(northPostX)),railBottomAtPostMm:round(railBottomAt(northPostX)),girderSoffitZMm:dropZ,oldGridUnionSoffitAtPostZMm:oldSoffitZ,
    lowerRailToConcreteOldNominalMm:round(oldSoffitZ-railBottomAt(northPostX)),lowerRailToConcreteNewNominalMm:round(dropZ-railBottomAt(northPostX)),dropLengthIncreaseAfterCapRelocationMm:dropZ-oldSoffitZ,
    proposedDropPlan:[post[0],post[1],post[3],post[4]],proposedDropLowerZByX:seatTopAtXEnds.map(round),dropLengthsMm:dropLengths.map(round),
    lowerToUpperDatumLengthRangeAfterOpposingSettingMm:[round(Math.min(...dropLengths)-relativeSettingMm),round(Math.max(...dropLengths)+relativeSettingMm)],
    proposedGrossSeatPlan:[postX[0],seatY[0],postX[1],seatY[1]],proposedSeatTopZByX:seatTopAtXEnds.map(round),proposedSeatBottomZByX:seatBottomAtXEnds.map(round),proposedSeatGrossDepthMm:trialDepth,
    seatTopFollowsRailBottomFall:true,nominalSeatContactPlanMm2:(postX[1]-postX[0])*rail.sectionNS,
    seatPlanOverlapAfterOpposingSettingMm2:conservativePlanOverlap(postX[1]-postX[0],rail.sectionNS,relativeSettingMm),
    girderSoffitPlanOverlapMm2:area(post,armPlan),girderSoffitEdgeMarginNominalMm:endPlanGap,girderSoffitEdgeMarginAfterOpposingSettingMm:endPlanGap-relativeSettingMm,
    dropToMovingBodyNominalMm:postClearToMoving,dropToMovingBodyAfterOpposingSettingMm:postClearToMoving-relativeSettingMm,
    dropToStructuralOpeningAfterOpposingSettingMm:postClearToOpening-relativeSettingMm,seatTopToMovingBodyVerticalAfterOpposingSettingMm:round(seatGap-relativeSettingMm),
    seatToHaunchNominalYGapMm:haunch[1]-seatY[1],seatToHaunchAfterOpposingSettingMm:haunch[1]-seatY[1]-relativeSettingMm,
    seatEndToTrialVentXGapMm:vent.ventCrossing.crossingBandX_mm[0]-postX[1],seatEndToTrialVentAfterOpposingSettingMm:vent.ventCrossing.crossingBandX_mm[0]-postX[1]-relativeSettingMm,
    unitVerticalComparison:{forceAtRailXYZKn:[0,0,-1],opposingSupportForceXYZKn:[0,0,1],railToPostAxisNSMm:northPostY-northRailY,generatedMomentXYZKnm:[(northPostY-northRailY)/1000,0,0],requiredOpposingHeadCoupleXYZKnm:[-(northPostY-northRailY)/1000,0,0],forceResidualXYZKn:[0,0,0],momentResidualXYZKnm:[0,0,0],scope:'A unit downward rail action imposes hanger tension and a signed eccentric head couple. Opposed force plus couple balances only this isolated unit geometry; no actual action or capacity.'},
    geometryReserveOnly:[endPlanGap,postClearToMoving,postClearToOpening,seatGap,haunch[1]-seatY[1],...dropLengths,postX[1]-postX[0],rail.sectionNS].every(x=>x>relativeSettingMm),
    adjustmentAndMovement:{opposingSetoutProbeMm:relativeSettingMm,exactRailFallContactRequiresSurveyedSlopedSeatAndPositiveAdjustment:true,operatingRelativeMovementAndRestraintAccepted:false},
    oldBridgeCalculationSpanM:bridgeBasis.assumptions.axisSpanM,P36ToRelocatedP37LongitudinalSpacingM:(newXY[1]-p36.xy[1])/1000,retainedRailSupportXAxesMm:rail.supportX,actualRailSpanAndGirderReanalysisAccepted:false,oldSpanProofReusable:false,
    historicalRailDutyOnly:bridgeBasis.assumptions.railVariablePoint,
    concreteTopBearingClaimed:false,positiveTensionHeadAnchorageBound:false,actualRailSeatWeldBearingAndFixityAccepted:false,
    actualGirderStockAndAnchorCageClashBound:false,constructionRenewalAndMovementAccepted:false
  }
  const supportReentry={
    oldP37XYMm:oldP37.xy,proposedP37XYMm:newXY,shiftXYMm:newXY.map((v,i)=>v-oldP37.xy[i]),
    oldP36ToP37LongitudinalSpacingMm:oldP37.xy[1]-p36.xy[1],newP36ToP37LongitudinalSpacingMm:newXY[1]-p36.xy[1],
    newP37OffCourtGirderAxisMm:newXY[0]-arm.datum,
    oldP37ToWetClearNorthFaceMm:oldCap[1]-w.passage.structuralClearY[1],newP37ToWetClearNorthFaceMm:newCap[1]-w.passage.structuralClearY[1],
    retainedNorthRailPostPlan:[post[0],post[1],post[3],post[4]],
    northPostPlanOverlapOldCapMm2:area(post,oldCap),northPostPlanOverlapNewCapMm2:area(post,newCap),
    northPostPlanOverlapRetainedGirderMm2:area(post,armPlan),
    northPostNewCapPlanGapMm:newCap[1]-post[4],
    northPostYDistanceOldHeadMm:oldP37.xy[1]-northPostY,northPostYDistanceNewHeadMm:newXY[1]-northPostY,
    haunchGrossOverlapHADNorthEastNodeM3:intersectionM3(northHadNode),haunchGrossOverlapP44CapM3:intersectionM3(capBox(p44Rect,p44.capZ)),railDropTrial,
    scope:'Plan/volume comparisons only. The post is NOT represented bearing directly onto either cap, and represented girder overlap is NOT a qualified replacement rail bracket, supporting beam or post anchorage. Retained support, tolerance, signed force and actual fixings must reenter.',
    actualRailSupportReplacementAccepted:false
  }
  // Receipt the change even when every other clearance passes: an unchanged
  // water aperture cannot prove concrete member, material or ground support.
  const reentry={
    oldRearArmBottomMm:localBottomOld,newLocalFormBottomMm:localBottomNew,
    oldRearArmSouthMm:grid.crossBeams['rear-E'].a[1]-grid.crossBeams['rear-E'].width/2,newLocalFormSouthMm:haunch[1],
    sameAsHADLocalBeamZ:localBottomNew===w.bridge.localSupportBeamZ[0]&&haunch[5]===w.bridge.localSupportBeamZ[1],
    proposedFormExceedsHADBeamDepthMm:w.bridge.localSupportBeamZ[0]-localBottomNew,
    nominalLocalDRequiredMm:-localBottomNew+clearanceBudget,comparisonWithFormToleranceDRequiredMm:-localBottomNew+clearanceBudget+formSettingMm,
    nominalDIncreaseMm:localBottomOld-localBottomNew,
    conditionalDTrialReserveMm:ge.routeLocalDTrial+localBottomNew-clearanceBudget-formSettingMm,uniformLocalSolumAdopted:false,
    grossSlabPlanOverlapMm2:grossSlabOverlap,supportReentry,coverPositiveComparisonOnly:!isOverride&&cmp.concreteEnvelopeFits,
    gridAddedUnionM3:isOverride?null:t.proposedLocalRearForm.dryStock.entireAddedGridStockM3,
    gridAddedUnionBelowSlabM3:isOverride?null:t.proposedLocalRearForm.dryStock.addedGridStockBelowSlabM3,
    groundBoundary:{layerCuts,lowerDuctCutM3:round(rectArea(a.lowerDuctBoxXYZXYZMm)*(a.lowerDuctBoxXYZXYZMm[5]-a.lowerDuctBoxXYZXYZMm[2])/1e9),firstFixPanelZMm:ga.openPanelZ,
      nominalRodDuctIndependentFitMm:cage.checks.anchor.rodFitAfterIndependentSettingMm,shaftOuterReservationBoxXYZXYZMm:cage.checks.insertion.shaft,shaftOuterReserveAfterOpposingMm:cage.checks.insertion.shaftMinAfterOpposingMm,shaftRoomClashes:cage.checks.insertion.shaftRoomClashes,shaftGeometryOnly:cage.checks.insertion.shaftFit,
      rejectedEarlier110ShaftControl:{planMm:ga.shaftPlan,opposingClashes:ga.shaftOpposingClashes,scope:'Superseded mechanical 110-square shaft comparison; not the current 100-square outer reservation.'},sourceLowerPlate:a.plateBoxXYZXYZMm,sourceUpperNut:a.upperNutBoxXYZXYZMm,
      upperNutToDuctConcreteLigamentMm:cage.checks.anchor.concreteAboveUpperNutToDuctMm,lowerDuctProjectedRimAfterOpposingMm:cage.checks.anchor.lowerDuctProjectedRimAfterIndependentMm,minimumIntersectedSlabBarLayers:cage.checks.anchor.minimumIntersectedBarLayers,
      lowerPlateBuried:true,finishedRenewalQualified:false,pressureAirFireCapillaryContinuityQualified:false,
      previousUpperPierBoundaryFalsified:pier.preferredConditionalRoute.withdrawn===true,
      metalSheetSoffitCandidateUnselected:metal.status.includes('not a sealed barrier')},
    ownerCoordinationRequired:true,structureMaterialWaterGroundAdmission:false
  }
  const fail=all.filter(q=>!q.demonstratedSeparation).map(q=>q.id)
  const sources=Object.fromEntries(Object.keys(paths).map(k=>[k,{path:paths[k],blob:records[k].blob,projectionSha256:digest(src[k])}]))
  return {schema:'str-court-east-haunch-reentry/1',scope:'Local external compatibility comparison and explicit reentry, no change to HAD/MAT/RWT active sources.',sources,haunch:{boxXYZXYZMm:haunch,authoredReceiptDerived:!isOverride,formSettingMm,otherSettingMm,relativeSettingMm},checks:all,reentry,
    status:{allRepresentedComparisonsSeparated:fail.length===0,nonSeparatedComparisons:fail,completeActualFiniteServiceInventoryBound:false,actualSupportAndFixingsBound:false,materialBoundaryAdmission:false,finishedRenewalAdmission:false,HADadmitted:false,MATadmitted:false,RWTadmitted:false,structuralAdequacyAccepted:false,constructionReadiness:false},
    holds:['The retained rail/post sections, liner, phase boxes and route axes do not bind every cantilever, bracket, fixture, penetration, installation tolerance or site service. An AABB overlap is withdrawal of separation proof, not proof of actual collision.',
      'Reenter HAD water source and MAT dry bridge envelope with the actual larger rear-E beam form, shifted common cap, wet/dry boundary, signed load duties, support/fixing and complete clearance inventory. Water no-contact alone cannot adopt the support. The retained north rail post is below the court-E soffit; an adjustable positive hanger/head anchorage and a sloped seat with actual movement, rail restraint, cage clashes and erection/withdrawal are required, not compressive bearing on the moved cap.',
      'Do not reuse historical upper pier plate or metal soffit comparator as a moisture/gas barrier. Continuous slab insulated field, local duct/sleeve and movement-qualified pressure/air/fire/capillary transition, casting/seam/repair and service renewal remain unadmitted.',
      'The grade trial is local only: bind actual solum, vent circulation, heave, water and receiver exposure. No actual site, durability, hydraulic or structural qualification. Above-grade first-fix sweep is not embedded-anchor renewal.']
  }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const r=compileHaunchReentry(readReentrySources()),bytes=JSON.stringify(r,null,2)+'\n',out=new URL('court-east-haunch-reentry-replay.json',import.meta.url)
  if(process.argv.includes('--write'))writeFileSync(out,bytes)
  else if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),bytes,'Stale haunch reentry replay')
  else process.stdout.write(bytes)
}
