import {test} from 'node:test'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'
import {deriveStudyRoomLightingService,type ServiceChoice} from './room-lighting-service.js'
import {readLightingNicheSource,compareLightingNicheSource} from './room-lighting-niche-source.js'
import {compareNicheFitted,type NicheFittedChoice} from './room-lighting-niche-fitted.js'
import {readFittedStationSource,type FittedStationChoice} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.js'
const read=(n:string)=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
// One actual source read, shared by all positive/adverse tests in this file.
// Native accepted source is never replaced by the candidate joined-wall edit.
const study=readStudyLightingSection(),source=readLightingNicheSource(undefined,study)
const service=deriveStudyRoomLightingService(study,read('room-lighting-service-inputs.json') as ServiceChoice)
assert.equal(service.source.occupiedBindingDigest,source.native.source.occupiedBindingDigest)
const fitted=readFittedStationSource(study,service),product=read('room-lighting-fitted-station-inputs.json') as FittedStationChoice
const edit=(n:number)=>compareLightingNicheSource(source,{schema:'ias-lighting-niche-source-edit/1',sourceGeometryDigest:source.sourceGeometryDigest,cloakSouthShiftMm:n,storageSouthShiftMm:n}).candidate
const native=edit(0),short=edit(112.5),candidate=edit(150)
const choice=(g:typeof candidate):NicheFittedChoice=>({sourceGeometryDigest:g.geometryDigest,predecessorWitness:{fittedSourceDigest:sha256SemanticFingerprint(fitted),occupiedBindingDigest:service.source.occupiedBindingDigest,sourceId:fitted.sourceId},crossingYZMm:[2100,600],studyWorkerCentreMm:[2764,2210],cloakWorkerCentreMm:[4036,2210],lampConnectionMm:[2800,1750,0],lampBasePlanMm:[2675,1625,2925,1875],leadRouteMm:[[3252,2100,600],[3222,2100,600],[3222,2100,0],[3222,1750,0],[2800,1750,0]],terminalCabinetPlanMm:[3497,2010,3617,2190]})
const compare=(g:typeof candidate,q=choice(g),p=product)=>compareNicheFitted(g,fitted,p,q)
test('retained cloak rejects axial work; moved wall and full hanging pass local axial reservation only',()=>{
 const old=compare(native),next=compare(candidate),marginal=compare(short)
 assert.ok(old.issues.includes('IAS_NICHE_AXIAL_FIELDS_REJECTED'))
 assert.ok(old.capture.cloakWorker.conflicts.some(o=>o.id==='cloak-hanging'))
 assert.equal(next.status,'NICHE_LOCAL_AXIAL_AND_APPLIANCE_SCREEN_ONLY')
 assert.equal(marginal.status,'NICHE_LOCAL_AXIAL_AND_APPLIANCE_SCREEN_ONLY') // door entry is independently checked, not implied here
 assert.equal(next.capture.receiverLengthMm,214)
 assert.deepEqual(next.capture.study.planMm,[3089,2050,3303,2150])
 assert.deepEqual(next.capture.cloak.planMm,[3497,2050,3711,2150])
 assert.deepEqual([next.capture.studyWorkerGapMm,next.capture.cloakWorkerGapMm],[25,25])
 assert.ok([...next.capture.supportReach.study,...next.capture.supportReach.cloak].every(v=>v.reserveMm>69))
 assert.equal(next.product.actualPinCentreMm,null)
 assert.ok(next.appliance.pinReachReserveMm>38)
 assert.equal(next.appliance.lead.reserveMm,898)
 assert.equal(next.physicalAcceptance,false)
})
test('separate supports and local terminal park are reservations, not a moved upstream turn',()=>{
 const x=compare(candidate),t=x.supply.terminalBoundary
 assert.deepEqual(x.product.outlet,[3252,2100,600])
 assert.deepEqual(x.product.reference.overallWHDMm,[86,86,51])
 assert.equal(x.frontRest.restToReceiverMm,32)
 assert.deepEqual(x.frontRest.restPlanMm,[3159,2182,3260,2318])
 assert.equal(x.frontRest.restToHostTrimMm,25)
 assert.equal(x.frontRest.actualReservationNormalDrawMm,68)
 assert.equal(x.nativeDoor.status,'NATIVE_INWARD_OPERATION_SCREEN_ONLY')
 assert.deepEqual(t.installedCabinetReservationMm,[3497,2010,3617,2190])
 assert.deepEqual(t.offAxisClosureRestPlanMm,[3540,2215,3710,2445])
 assert.deepEqual(t.parkGapsMm,{toCaptureMm:65,toWorkerMm:26,toCabinetMm:25,toHostTrimMm:25})
 assert.equal(t.closureTransitWorkerGapMm,51)
 assert.deepEqual(t.upperLowerBandsBeyondSettingMm,[15,15])
 assert.equal(t.actualStationaryEnclosure,null)
 assert.equal(t.actualFrontOpeningMm,null)
 assert.equal(t.actualSupportAndRest,null)
 assert.equal(t.qualified,false)
 assert.equal(x.capture.actualLoadQualified,false)
 assert.equal(x.actualFittedMovingEnvelopeQualified,false)
 assert.ok(x.stages.some(s=>s.state==='straight new branch in reverse'))
 assert.equal(x.supply.previousGuideReferenceOnly.status,'RAW_STOCK_REJECTED')
 assert.equal(x.supply.trialRaw.status,'RAW_STOCK_SCREEN_ONLY')
 assert.equal(x.supply.trialHead.manufacturerEvidence,null)
 assert.equal(x.materialAdmission,false)
})
test('current utility source and exact direct-low protected sweep remain independently held',()=>{
 const x=compare(candidate),b=x.supply.upstream
 assert.deepEqual(b.board.stationXYWHMm,[9397,1750,300,650])
 assert.deepEqual(b.board.workingFieldXYWHMm,[9697,1750,1000,650])
 assert.equal(b.board.staticFieldClear,true)
 assert.deepEqual(b.straightLowTrial.escapeCut.map(r=>[r.fromMm,r.toMm,r.minimumClearStripWidthMm]),[[[6000,3485],[6000,417.5],650]])
 const cut=b.straightLowTrial.dryWorkerCrossing!
 assert.equal(cut.status,'LOCAL_DRY_TRANSVERSE_WORKER_CROSSING_REJECTED')
 assert.deepEqual(cut.drySouthernTerritoryYMm,[417.5,4250])
 assert.deepEqual(cut.workerCentreYMm,[742.5,3925])
 assert.deepEqual(cut.protectedRequiredCentreYMm,{southAtMost:-207.5,northAtLeast:4110})
 assert.equal(cut.northDeficitMm,185)
 assert.equal(cut.maximumNorthWorkerRadiusMm,207.5)
 assert.ok(b.straightLowTrial.conflicts.some(id=>id.includes('wc-west')))
 assert.equal(b.actualRenewableDryRoute,null)
 assert.equal(b.independentlyAccessibleIsolationConfirmed,false)
 assert.equal(x.completeRenewalStatus,'HELD_UPSTREAM_AND_ACTUAL_FITTED_SUPPORT')
 assert.equal(x.protectedRouteAcceptance,false)
})
test('stale geometry, adverse worker, body, port and lead cannot inherit local positive',()=>{
 const q=choice(candidate)
 assert.throws(()=>compare(native,q),/STALE_OR_INVALID_SOURCE/)
 assert.throws(()=>compare(candidate,{...q,predecessorWitness:{...q.predecessorWitness,fittedSourceDigest:'stale'}}),/PREDECESSOR_SOURCE_MISMATCH/)
 assert.throws(()=>compareNicheFitted(candidate,{...fitted,receiverWidthMm:99},product,q),/PREDECESSOR_SOURCE_MISMATCH/)
 assert.throws(()=>compare(candidate,{...q,lampBasePlanMm:[2675,1625,2926,1875]}),/LAMP_ENVELOPE_MISMATCH/)
 const body=compare(candidate,{...q,cloakWorkerCentreMm:[4020,2210]})
 assert.ok(body.issues.includes('IAS_NICHE_AXIAL_FIELDS_REJECTED'))
 const port=compare(candidate,q,{...product,requirements:{...product.requirements,trialEffectiveMouthMm:14}})
 assert.ok(port.issues.includes('IAS_NICHE_TRIAL_PORT_OR_STOCK_REJECTED'))
 const staleLead=compare(candidate,{...q,leadRouteMm:[[3253,2100,600],...q.leadRouteMm.slice(1)]})
 assert.ok(staleLead.issues.includes('IAS_NICHE_PORTABLE_LEAD_REJECTED'))
 assert.throws(()=>compare(candidate,{...q,terminalCabinetPlanMm:[3497,2060,3617,2140]}),/TERMINAL_CABINET_RESERVATION_INVALID/)
 assert.ok(compare(candidate,{...q,terminalCabinetPlanMm:[3497,2035,3617,2165]}).issues.includes('IAS_NICHE_TERMINAL_SIDE_BAND_REJECTED'))
 assert.notEqual(compare(candidate).applicabilityDigest,compare(short).applicabilityDigest)
})
