import assert from 'node:assert/strict'
import {before,test} from 'node:test'
import {readLightingNicheSource,compareLightingNicheSource,type NicheGeometry} from './room-lighting-niche-source.js'
import {compareNicheAccess,type NicheAccessChoice} from './room-lighting-niche-access.js'

/** Actual occupied source once; real registered editor for every contrast,
 * never a saved lighting result or invented nominal cloak geometry. */
const geometries=new Map<number,NicheGeometry>()
before(()=>{
 const source=readLightingNicheSource()
 geometries.set(0,source.native)
 for(const d of [112,112.5,125,150])geometries.set(d,compareLightingNicheSource(source,{
  schema:'ias-lighting-niche-source-edit/1',sourceGeometryDigest:source.sourceGeometryDigest,cloakSouthShiftMm:d,storageSouthShiftMm:d
 }).candidate)
})
const q:NicheAccessChoice={
 crossingYZMm:[2100,600],receiverLengthMm:214,receiverWidthMm:100,workerRadiusMm:300,minimumAccessGapMm:25,workerReachLimitMm:600,workerShoulderMm:600,
 studyWorkerCentreMm:[2764,2210],cloakWorkerCentreMm:[4036,2210],studyAccessPathMm:[[2275,2800],[2275,2210],[2764,2210]],
 cloakEntryPathMm:[[5350,2150],[4036,2150],[4036,2210]],hallClosedDoorApproachMm:[[6000,800],[5350,800],[5350,2791]],
 studyLampReservationMm:[2675,1625,2925,1875],cabinetPlanMm:[3497,2010,3617,2190],
 extraCloakServiceReservations:[{id:'parked-cloak-closure',boxMm:[3540,2215,3710,2445]}],
 extraStudyServiceReservations:[{id:'parked-study-front',boxMm:[3159,2182,3260,2318]}],
 doorReference:{frameEachMm:25,hingeOffsetMm:40,oppositeGapMm:10,leafThicknessMm:44,handleProjectionMm:84,handleInsetMm:50,operatorXmm:5350},
 slidingReference:{closedOverlapMm:25,panelThicknessMm:44,standOffFromTrimMm:30,handleProjectionMm:50,handleInsetFromNorthMm:100,operatorXmm:5370}
}
const compare=(d:number,patch:Partial<NicheAccessChoice>={})=>compareNicheAccess(geometries.get(d)!,{...q,...patch})
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)

test('retained rack fails; actual same-shift +112 negative, +112.5 threshold, +125 and +150 preserve full storage and whole protected route',()=>{
 const old=compare(0)
 assert.equal(old.status,'NICHE_PLAN_REJECTED')
 assert.ok(old.issues.includes('cloakClear'))
 assert.ok(old.issues.includes('referencePassage'))
 assert.ok(old.issues.includes('retainedHangingPlan'))
 assert.equal(old.cloak.storageAisleMm,597.5)
 const shy=compare(112)
 assert.equal(shy.status,'NICHE_PLAN_REJECTED')
 assert.equal(shy.cloak.accessChecks.find(o=>o.id==='cloak-hanging-loaded-reservation')!.reserveMm,24.5)
 for(const [d,required] of [[112.5,25],[125,37.5],[150,62.5]] as const){
  const v=compare(d)
  assert.equal(v.status,'NICHE_CONDITIONAL_PLAN_RESERVATION',v.issues.join(', '))
  assert.equal(v.cloak.hangingLengthMm,1125)
  assert.equal(v.cloak.hangingDepthMm,600)
  assert.equal(v.cloak.accessChecks.find(o=>o.id==='cloak-hanging-loaded-reservation')!.reserveMm,required)
  assert.equal(v.globalEscape.replayedFixedReserveMm,17.5)
  assert.deepEqual(v.globalEscape.retainedPointsMm,geometries.get(0)!.escape.points)
  assert.equal(v.physicalAcceptance,false)
  assert.equal(v.actualCloakDoorQualified,false)
  assert.equal(v.sourceAdopted,false)
 }
 assert.notEqual(compare(112.5).applicabilityDigest,compare(125).applicabilityDigest)
})

test('actual full square entry with corrected separate parked rests and capture, normal hanging use retains cabinet but not temporary supports',()=>{
 const v=compare(125)
 assert.deepEqual(v.study.workerPlanMm,[2464,1910,3064,2510])
 assert.deepEqual(v.cloak.workerPlanMm,[3736,1910,4336,2510])
 assert.deepEqual(v.study.receiverPlanMm,[3089,2050,3303,2150])
 assert.deepEqual(v.cloak.receiverPlanMm,[3497,2050,3711,2150])
 assert.equal(v.study.accessChecks.find(o=>o.id==='parked-study-front')!.reserveMm,95)
 assert.equal(v.cloak.accessChecks.find(o=>o.id==='parked-cloak-closure')!.reserveMm,26)
 assert.equal(v.study.workerChecks.find(o=>o.id==='relocated-arrival-lamp-reservation')!.reserveMm,35)
 assert.equal(v.cloak.normalHangingAccess.fixed.find(o=>o.id==='dedicated-terminal-enclosure-reservation')!.reserveMm,25)
 assert.ok(!v.cloak.normalHangingAccess.fixed.some(o=>o.id==='parked-cloak-closure'))
 near(v.cloak.normalHangingAccess.coatFrontPlanReachMm,526.807839729061)
 assert.equal(v.cloak.normalHangingAccess.actualLoadedCoatsQualified,false)
 assert.equal(v.cloak.openCabinetAndCaptureQualified,false)
 assert.equal(v.temporaryCaptureQualified,false)
})

test('native cloak actual door remains absent; inward leaf hits storage and single-face handline crosses leaf; explicit two-face reference only passes plan capsule',()=>{
 const d=compare(125).door
 assert.equal(d.nativeActualOperation,null)
 assert.equal(d.inwardReferenceStoredCoatConflict,true)
 assert.equal(d.operator.directHandlineIntersectsLeaf,true)
 assert.equal(d.referenceTransfer.angleDegrees,24)
 assert.ok(d.referenceTransfer.handover)
 near(d.referenceTransfer.continuousLeafReserveMm,10.067743533361122)
 near(d.referenceTransfer.continuousFixedReserveMm,53.397492887808056)
 near(d.referenceTransfer.continuousGripPlanReachUpperBoundMm,528.0483118079673)
 assert.equal(d.referenceTransfer.passesPlanNonIntersection,true)
 assert.equal(d.referenceTransfer.optionalArm25MmSpare,false)
 assert.equal(d.referenceTransfer.actualTwoHandTransferAndHardwareQualified,false)
 assert.equal(d.actualDoorOpeningQualified,false)
})

test('selected independent surface slide parks on continuous wall, clears retained route and independently screens complete manual translation and reverse path',()=>{
 const v=compare(125),s=v.door.surfaceSlidingReference!
 assert.equal(v.selectedDoorPlanMode,'SURFACE_SLIDE_REFERENCE')
 assert.equal(s.status,'SURFACE_SLIDE_PLAN_SCREEN_ONLY')
 assert.deepEqual(s.wholeTranslationAndTrackEnvelopeMm,[4945,825,5039,2525])
 assert.deepEqual(s.operatorPathMm,[[5370,2425],[5370,1575]])
 assert.deepEqual(s.afterOpeningPathMm,[[5370,1575],[5370,2150]])
 assert.deepEqual(s.entryPathMm,[[5370,2150],[4036,2150],[4036,2210]])
 assert.equal(s.travelMm,850)
 assert.equal(s.projectionBeyondTrimMm,124)
 assert.equal(s.maximumTotalProjectionBeyondTrimMm,135)
 assert.equal(s.workerPanelGapMm,31)
 assert.equal(s.operatorEscape.reserveMm,30)
 assert.equal(s.afterOpeningEscape.reserveMm,30)
 assert.equal(s.entryNorthGapMm,25)
 assert.equal(s.entrySouthGapMm,125)
 assert.equal(s.armPanelReserveMm,10)
 assert.equal(s.gripPlanReachMm,331)
 assert.equal(s.actualTrackAnchorSupportQualified,false)
 assert.equal(s.actualPanelFrameSealQualified,false)
 assert.equal(s.actualOperatorForceAndVerticalGripQualified,false)
 assert.equal(s.physicalAcceptance,false)
})

test('same worker and protected path impose complete projection135; 136 rejects; reach-only shallow grip does not prove access',()=>{
 const slide=(standOffFromTrimMm:number,handleProjectionMm:number,operatorXmm=5375)=>compare(125,{slidingReference:{...q.slidingReference!,standOffFromTrimMm,handleProjectionMm,operatorXmm}})
 const a=slide(40,51),b=slide(40,52),flush=slide(35,30,5370)
 assert.equal(a.door.surfaceSlidingReference!.projectionBeyondTrimMm,135)
 assert.equal(a.door.surfaceSlidingReference!.workerPanelGapMm,25)
 assert.equal(a.door.surfaceSlidingReference!.operatorEscape.reserveMm,25)
 assert.equal(a.status,'NICHE_CONDITIONAL_PLAN_RESERVATION')
 assert.equal(b.door.surfaceSlidingReference!.projectionBeyondTrimMm,136)
 assert.equal(b.door.surfaceSlidingReference!.workerPanelGapMm,24)
 assert.equal(b.status,'NICHE_PLAN_REJECTED')
 assert.ok(b.issues.includes('selectedSurfaceSlide'))
 assert.equal(flush.door.surfaceSlidingReference!.armPanelReserveMm,-10)
 assert.ok(flush.door.surfaceSlidingReference!.issues.includes('armPanel'))
 assert.throws(()=>compare(125,{slidingReference:{...q.slidingReference!,handleInsetFromNorthMm:850}}),/HANDLE_OUTSIDE_PANEL/)
})

test('blocking relocated lamp, oversized permanent cabinet, altered source identity and stale access endpoint cannot inherit pass',()=>{
 assert.ok(compare(125,{studyLampReservationMm:[2675,1960,2925,2210]}).issues.includes('studyClear'))
 const cabinet=compare(125,{cabinetPlanMm:[3497,2010,4070,2190]})
 assert.ok(cabinet.issues.includes('retainedHangingPlan'))
 assert.ok(cabinet.issues.includes('cloakClear'))
 const stale=structuredClone(geometries.get(125)!)
 ;(stale.cloak as {southFaceMm:number}).southFaceMm-=1
 assert.throws(()=>compareNicheAccess(stale,q),/STALE_GEOMETRY/)
 assert.throws(()=>compare(125,{studyAccessPathMm:[[2275,2800],[2275,2210],[2763,2210]]}),/ACCESS_ENDPOINT_MISMATCH/)
})
