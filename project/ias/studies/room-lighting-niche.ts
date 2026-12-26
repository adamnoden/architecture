/** Bounded replay; no accepted design, shared binding or predecessor mutation. */
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readOccupiedLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-occupied.js'
import {readFittedStationSource,type FittedStationChoice} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.js'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'
import {deriveStudyRoomLightingService,type ServiceChoice} from './room-lighting-service.js'
import {readLightingNicheSource,compareLightingNicheSource} from './room-lighting-niche-source.js'
import {compareNicheFitted,type NicheFittedChoice} from './room-lighting-niche-fitted.js'
import {compareNicheAccess,type NicheAccessChoice} from './room-lighting-niche-access.js'
import {compareNicheLighting} from './room-lighting-niche-photometry.js'
import {drawNichePlan,drawNicheSection,type NicheDrawing} from './room-lighting-niche-drawing.js'
const path=(n:string)=>new URL(n,import.meta.url),root=new URL('../../../',import.meta.url)
const read=(n:string)=>JSON.parse(readFileSync(path(n),'utf8'))
const hash=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex')
const original=read('room-lighting-direct-station.results.json'),{identity:oldIdentity,...oldBody}=original
assert.equal(oldIdentity,'5a456151ac875082772b5fe54e9f03334893649406312e3ad4b6bbeff1a2b36a')
assert.equal(hash(JSON.stringify(oldBody)),oldIdentity)
assert.equal(original.physicalAcceptance,false)
const design=readCurrentDesignResolution(),study=readStudyLightingSection(),source=readLightingNicheSource(design,study)
const service=deriveStudyRoomLightingService(study,read('room-lighting-service-inputs.json') as ServiceChoice)
assert.equal(service.source.occupiedBindingDigest,source.native.source.occupiedBindingDigest)
const basis=readFittedStationSource(study,service),product=read('room-lighting-fitted-station-inputs.json') as FittedStationChoice
const predecessorWitness={fittedSourceDigest:sha256SemanticFingerprint(basis),occupiedBindingDigest:service.source.occupiedBindingDigest,sourceId:basis.sourceId}
const lightingBasis=readOccupiedLightingGeometry(design,study),lightingCase=read('room-lighting-occupied-candidate.json'),photometry=read('room-lighting-photometry-inputs.json')
const fittedChoice={predecessorWitness,crossingYZMm:[2100,600],studyWorkerCentreMm:[2764,2210],cloakWorkerCentreMm:[4036,2210],lampConnectionMm:[2800,1750,0],lampBasePlanMm:[2675,1625,2925,1875],leadRouteMm:[[3252,2100,600],[3222,2100,600],[3222,2100,0],[3222,1750,0],[2800,1750,0]],terminalCabinetPlanMm:[3497,2010,3617,2190]} as const satisfies Omit<NicheFittedChoice,'sourceGeometryDigest'>
const accessChoice={"crossingYZMm":[2100,600],"receiverLengthMm":214,"receiverWidthMm":100,"workerRadiusMm":300,"minimumAccessGapMm":25,"workerReachLimitMm":600,"workerShoulderMm":600,"studyWorkerCentreMm":[2764,2210],"cloakWorkerCentreMm":[4036,2210],"studyAccessPathMm":[[2275,2800],[2275,2210],[2764,2210]],"cloakEntryPathMm":[[5350,2150],[4036,2150],[4036,2210]],"hallClosedDoorApproachMm":[[6000,800],[5350,800],[5350,2791]],"studyLampReservationMm":[2675,1625,2925,1875],"cabinetPlanMm":[3497,2010,3617,2190],"doorReference":{"frameEachMm":25,"hingeOffsetMm":40,"oppositeGapMm":10,"leafThicknessMm":44,"handleProjectionMm":84,"handleInsetMm":50,"operatorXmm":5350},"slidingReference":{"closedOverlapMm":25,"panelThicknessMm":44,"standOffFromTrimMm":30,"handleProjectionMm":50,"handleInsetFromNorthMm":100,"operatorXmm":5370}} as const satisfies NicheAccessChoice
const edit=(wall:number,storage=wall)=>compareLightingNicheSource(source,{schema:'ias-lighting-niche-source-edit/1',sourceGeometryDigest:source.sourceGeometryDigest,cloakSouthShiftMm:wall,storageSouthShiftMm:storage})
function evaluate(wall:number,storage=wall){
 const s=edit(wall,storage),g=s.candidate,fitted=compareNicheFitted(g,basis,product,{...fittedChoice,sourceGeometryDigest:g.geometryDigest})
 const access=compareNicheAccess(g,{...accessChoice,extraCloakServiceReservations:[{id:'parked-cloak-closure',boxMm:fitted.supply.terminalBoundary.offAxisClosureRestPlanMm}],extraStudyServiceReservations:[{id:'parked-study-front',boxMm:fitted.frontRest.restPlanMm}]})
 assert.deepEqual(access.study.workerPlanMm,fitted.capture.studyWorker.planMm)
 assert.deepEqual(access.cloak.workerPlanMm,fitted.capture.cloakWorker.planMm)
 assert.deepEqual(access.study.receiverPlanMm,fitted.capture.study.planMm)
 assert.deepEqual(access.cloak.receiverPlanMm,fitted.capture.cloak.planMm)
 assert.deepEqual(access.cloak.cabinetPlanMm,fitted.supply.terminalBoundary.installedCabinetReservationMm)
 return {s,g,fitted,access}
}
const selected=evaluate(125),controls=[evaluate(0),evaluate(112),evaluate(112.5),evaluate(150),evaluate(125,0)]
const {s,g,fitted,access}=selected,slider=access.door.surfaceSlidingReference!,t=fitted.supply.terminalBoundary,up=fitted.supply.upstream
assert.equal(fitted.status,'NICHE_LOCAL_AXIAL_AND_APPLIANCE_SCREEN_ONLY')
assert.equal(slider.status,'SURFACE_SLIDE_PLAN_SCREEN_ONLY')
assert.equal(access.status,'NICHE_CONDITIONAL_PLAN_RESERVATION')
assert.equal(controls[0]!.fitted.status,'NICHE_LOCAL_PLAN_REJECTED')
assert.equal(controls[1]!.access.door.surfaceSlidingReference!.status,'SURFACE_SLIDE_PLAN_REJECTED')
assert.equal(controls[2]!.access.door.surfaceSlidingReference!.status,'SURFACE_SLIDE_PLAN_SCREEN_ONLY')
assert.equal(controls[4]!.access.door.surfaceSlidingReference!.status,'SURFACE_SLIDE_PLAN_REJECTED')
assert.equal(up.actualRenewableDryRoute,null)
assert.equal(up.straightLowTrial.dryWorkerCrossing?.northDeficitMm,185)
assert.equal(access.globalEscape.recordedReserveMm,17.5)
assert.equal(s.occupied.retainedOpeningAndProtectedRouteUnchanged,true)
const wide=compareNicheAccess(g,{...access.choice,slidingReference:{...accessChoice.slidingReference,standOffFromTrimMm:40,handleProjectionMm:52,operatorXmm:5375}})
assert.equal(wide.door.surfaceSlidingReference!.status,'SURFACE_SLIDE_PLAN_REJECTED')
const photo=compareNicheLighting(lightingBasis,{sourceGeometryDigest:g.geometryDigest,studyBandsMm:g.studyBandsMm,walls:g.walls},lightingCase,photometry,{outletMm:fitted.product.outlet,lampConnectionMm:fittedChoice.lampConnectionMm,leadRouteMm:fittedChoice.leadRouteMm})
assert.equal(photo.kitchenUnchanged,true)
assert.equal(photo.candidate.lamp.state,'route-screen-only')
assert.equal(photo.physicalAcceptance,false)
const stats=photo.studyPhotometry.checks.find(c=>c.taskId==='study/desk-reading')?.scenarios[0]?.statistics
assert.ok(stats,'IAS_NICHE_LIGHTING_DESK_STATISTICS_WITHHELD')
const compactAccess=(a:typeof access)=>{const {poses,...operator}=a.door.operator;return {...a,door:{...a.door,operator:{...operator,poseCount:poses.length,posesSha256:hash(JSON.stringify(poses)),first:poses[0],last:poses.at(-1)}}}}
const summarise=(e:typeof selected)=>({edit:e.s.edit,geometryDigest:e.g.geometryDigest,nominalDigest:e.s.nominal.newDocumentDigest,editorEffects:e.s.nominal.actualEditorEffects,occupied:e.s.occupied,storage:e.g.storageBoxMm,access:{status:e.access.status,issues:e.access.issues,checks:e.access.checks,slideStatus:e.access.door.surfaceSlidingReference?.status,slideIssues:e.access.door.surfaceSlidingReference?.issues},fitted:{status:e.fitted.status,issues:e.fitted.issues},physicalAcceptance:false})
const {document,...nominal}=s.nominal
const paths=[...Object.keys(original.sourceHashes), 'project/ias/studies/room-lighting-direct-station.results.json','project/ias/studies/study-lighting-occupied-section.ts','project/ias/studies/room-lighting-service.ts','compiler/reference-house/current-design/assemblies/room-lighting.ts','compiler/reference-house/current-design/assemblies/room-lighting-occupied.ts','compiler/reference-house/current-design/assemblies/room-lighting-photometry.ts','compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.ts','compiler/reference-house/current-design/assemblies/room-lighting-hall-access.ts','compiler/reference-house/current-design/edit.ts','project/ias/studies/room-lighting-niche-source.ts','project/ias/studies/room-lighting-niche-fitted.ts','project/ias/studies/room-lighting-niche-access.ts','project/ias/studies/room-lighting-niche-photometry.ts','project/ias/studies/room-lighting-niche-drawing.ts','project/ias/studies/room-lighting-niche.ts']
const sourceHashes=Object.fromEntries([...new Set(paths)].sort().map(p=>[p,hash(readFileSync(new URL(p,root)))]))
const body={schema:'ias-room-lighting-niche-comparison/1',scope:'Bounded private G43 comparison; source-fed nominal edit and distinct occupied projection, no adoption or physical qualification.',predecessor:{identity:oldIdentity,unchanged:true},sourceHashes,inputs:{fittedChoice,accessChoice},selected:{edit:s.edit,identity:s.identity,nominal,occupied:s.occupied,holds:s.holds,geometry:g,access:compactAccess(access),fitted,lighting:photo},controls:controls.map(summarise),adverseSlide:{choice:wide.choice.slidingReference,status:wide.door.surfaceSlidingReference!.status,issues:wide.door.surfaceSlidingReference!.issues},status:'HELD_INDEPENDENT_UPSTREAM_AND_FITTED_STATION',physicalAcceptance:false,ownerAcceptance:false,engineeringSharedBindings:'UNCHANGED'}
const identity=hash(JSON.stringify(body)),receipt={...body,identity}
const sequence=[
 'Verify circuit identity at independent board and isolation. Unplug lamp; park removable lead. No fixed work before proven safe state.',
 'Support both fronts. Draw normal 68 mm, then separately park socket and closure. Retain fixed enclosure and off-axis feeder without loading conductors.',
 'Fit near and far positive capture on both faces. Establish destination retention before each release. Full 214 mm strips, no loaded turn.',
 'Withdraw old straight stock to cloak support. Effective liner, fitted head and tools remain unqualified. No unsupported instant.',
 'Return replacement in exact reverse axial route. Transfer retention before release; establish independent permanent branch restraints.',
 'Restore tested terminations, protective conductor, seals and supported closures in reverse. Withdraw rests after permanent retention. Verify before re-energising.'
]
const drawing:NicheDrawing={identity,native:s.native,geometry:g,shiftMm:s.edit.cloakSouthShiftMm,crossingYZMm:fittedChoice.crossingYZMm,studyReceiver:fitted.capture.study.planMm,cloakReceiver:fitted.capture.cloak.planMm,studyWorker:fitted.capture.studyWorker.planMm,cloakWorker:fitted.capture.cloakWorker.planMm,terminalReservation:t.installedCabinetReservationMm,terminalPark:t.offAxisClosureRestPlanMm,studyFrontPark:fitted.frontRest.restPlanMm,lampBase:fittedChoice.lampBasePlanMm,lead:fittedChoice.leadRouteMm,studyAccess:access.study.accessPathMm,cloakAccess:slider.entryPathMm,slide:{closed:slider.closedPanelMm,parked:slider.parkedPanelMm,sweep:slider.wholeTranslationAndTrackEnvelopeMm,operator:slider.operatorStripMm,operatorPath:slider.operatorPathMm,travelMm:slider.travelMm,totalProjectionMm:slider.projectionBeyondTrimMm,maxProjectionMm:slider.maximumTotalProjectionBeyondTrimMm},localAccessReserveMm:Math.min(fitted.capture.studyWorkerGapMm,fitted.capture.cloakWorkerGapMm,slider.workerPanelGapMm,slider.operatorEscape.reserveMm),routeReserveMm:access.globalEscape.recordedReserveMm,requiredProtectedStripMm:up.straightLowTrial.escapeCut[0]?.minimumClearStripWidthMm??null,dryCrossingDeficitMm:up.straightLowTrial.dryWorkerCrossing?.northDeficitMm??null,storageAccessReserveMm:Math.min(...access.cloak.normalHangingAccess.fixed.map(r=>r.reserveMm)),doorEffectiveClearRequiredMm:access.door.requiredOpenWidthMm,stationWHDMm:product.socket.overallWHDMm,mouthMm:basis.mouthMm,requiredMouthMm:fitted.supply.requiredEffectiveMouthMm,captureMm:fitted.capture.receiverLengthMm,supportPoints:[...fitted.capture.workPointsMm.study,...fitted.capture.workPointsMm.cloak],upstreamBoard:up.board.stationPlanMm,upstreamField:up.board.workingFieldPlanMm,upstreamRejectedRoute:up.straightLowTrial.pathMm,sequence,selectedStatus:body.status,lampLeadMm:fitted.appliance.lead.lengthMm,lampSpareMm:fitted.appliance.lead.reserveMm,taskMeanLux:stats.averageLux,taskMinLux:stats.minimumLux}
const outputs={'room-lighting-niche.results.json':JSON.stringify(receipt,null,2)+'\n','room-lighting-niche-plan.svg':drawNichePlan(drawing),'room-lighting-niche-section.svg':drawNicheSection(drawing)}
for(const [name,contents] of Object.entries(outputs)){if(process.argv.includes('--write'))writeFileSync(path(name),contents);else assert.equal(hash(readFileSync(path(name))),hash(contents),`Source replay differs: ${name}`)}
console.log(JSON.stringify({identity,source:g.geometryDigest,native:source.sourceGeometryDigest,selected:body.status,axial:fitted.status,access:access.status,slider:slider.status,outputs:Object.fromEntries(Object.entries(outputs).map(([k,v])=>[k,hash(v)]))},null,2))
