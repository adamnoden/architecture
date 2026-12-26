import test from 'node:test'
import assert from 'node:assert/strict'
import {compareWetHouseAccessZone,wetHouseAccessZoneSettings as S} from './wet-house-access-zone.mjs'
const q=compareWetHouseAccessZone()
test('real old rough opening fails and widened utility arch proves conditional continuous approach only',()=>{
 const a=q.openingAlternative
 assert.deepEqual(a.oldOpening,[10250,11150]);assert.deepEqual(a.trialOpening,[9620,11150])
 assert.deepEqual(a.path,[[8900,3200],[9610,3200],[9950,2850],[10350,1900]])
 assert.equal(a.oldMinimumMargin,-350);assert.equal(a.revisedMinimumMargin,8.03109)
 assert.equal(a.exactMinimumOpeningWestwardChange,621.286044);assert.equal(a.selectedWestwardChange,630)
 assert.equal(a.oldRawWidth,900);assert.equal(a.newRawWidth,1530)
 assert.equal(a.oldWestPierRawWidth,950);assert.equal(a.newWestPierRawWidth,320);assert.equal(a.newFinishedWestPierVisibleWidth,250)
 assert.deepEqual(a.protectedSpineUnchanged,[2750,3650]);assert.equal(a.sourceProtectedDoor.id,'PLANT')
 assert(a.representedContinuousApproachClear);assert.equal(a.physicalDryRouteProved,false)
 assert.equal(a.actualNewArchStructuralAndFinish,null);assert.equal(a.actualProtectedFireAndDoorOperation,null)
 const unchanged=compareWetHouseAccessZone({...S,trialOpeningWest:10250})
 assert(!unchanged.openingAlternative.representedContinuousApproachClear)
 assert(unchanged.diagnostics.includes('alternate-dry-approach-contact'))
})
test('relocated fan body and full native equipment field preserve fixed objects but require exclusive tasks',()=>{
 const a=q.movedFanTask
 assert.deepEqual(a.priorBody,[11035,2090]);assert.deepEqual(a.centre,[10350,1900])
 assert.equal(a.priorBodyMargin,-62.025701);assert.equal(a.minimumNewWetBodyMargin,62.974299)
 assert.deepEqual(a.selected650Platform,[10025,1575,650,650])
 assert.deepEqual(a.nativeMaximumFieldTranslated,[9800,1525,1100,750])
 assert.equal(a.maximumFieldRoomReserve,178);assert.equal(Math.min(...a.maximumFieldFixed.map(v=>v.margin)),83)
 assert.equal(a.maximumFieldOverlap.find(v=>v.id==='electrical-working').overlapArea,470925)
 assert.equal(a.maximumFieldOverlap.find(v=>v.id==='washer-first-rest').overlapArea,343850)
 assert.equal(a.maximumFieldOverlap.find(v=>v.id==='stage-2').overlapArea,408900)
 assert.equal(a.maximumFieldOverlap.find(v=>v.id==='stage-3').overlapArea,359600)
 assert.equal(a.maximumFieldOverlap.find(v=>v.id==='PV-working').overlapArea,0)
 assert(a.exclusiveMaintenanceOnly&&a.simultaneousElectricalWasherAndRenewalNotCredited)
 assert.equal(a.actualContactAndTool,null);assert.equal(a.physicalFanMaintenanceProved,false)
 for(const patch of [{exclusiveFanOperation:false},{electricalIsolated:false},{washerParked:false}]){
  assert(compareWetHouseAccessZone({...S,...patch}).diagnostics.includes('fan-operation-with-live-electrical-or-occupied-task-field'))
 }
})
test('divider alone and independently dry whole-house territory demand real layout changes',()=>{
 const a=q.shiftedDivider,w=q.wholeHouseReservations
 assert.equal(a.minimumIntegerNorthShift,182);assert.equal(a.maximumShiftAfterOpposedAndReserve,68)
 assert.equal(a.rawSpineDoorOverlapMm,79);assert.equal(a.remainingRawDoorZoneIfNewJambIndependent,704)
 assert.equal(a.requiredExistingDoorRawWidth,900);assert.equal(a.localDividerOnlyAccepted,false)
 assert.equal(w.houseShell,12000);assert.deepEqual(w.utilityClearRoom,[9397,429.5,2173.5,2023.5])
 assert.equal(w.dryBodyWidth,700);assert.equal(w.fullGaugePassageWidth,680)
 assert.equal(w.independentAdjacentDryAndGaugeWidth,1380);assert.equal(w.existingIndependentAdjacentDeficit,424)
 assert.equal(w.newDividerPassageDeficit,606)
 assert.equal(w.installedElectricalFieldToEmitterWidth,673.5);assert.equal(w.dryDeficitWithElectricalField,26.5)
 assert.equal(w.adjacentGaugeDeficitWithElectricalField,706.5)
 assert.equal(w.dryWestGuestWCCarve.minimumFloorAreaM2,1.48435)
 assert.equal(w.dryWestGuestWCCarve.remainingWCWidthAfterStripAndPartition,1009)
 assert.equal(w.dryWestGuestWCCarve.panOverlapArea,260000)
 assert.equal(w.dryWestGuestWCCarve.newPartitionToFanEquipmentOverlap,62400)
 assert.equal(w.dryWestGuestWCCarve.adopted,false)
})
test('native full source gauge and unchanged cargo evidence, ceiling and G110 exterior negatives retained',()=>{
 const a=q.fullGaugeRenewal
 assert.deepEqual(a.sourcePackage.slice(3),[620,610,700]);assert.deepEqual(a.handlingGauge,[640,630,720]);assert.equal(a.sourceSweeps.length,4)
 assert.equal(a.highAxis,3055);assert.equal(a.firstRCUnderside,3170);assert.equal(a.rawHighCeilingReserve,-245);assert.equal(a.afterCeilingSettingAndReserve,-270)
 assert.equal(a.maximumGaugeAxisZWithSettingAndReserve,2785)
 assert.equal(q.retainedCargoChecks.length,2);assert.equal(Math.min(...q.retainedCargoChecks.map(v=>v.minimumMm)),87.974299)
 assert.equal(q.retainedG110.exteriorMinimumMovingGauge,-77.053541);assert.equal(q.retainedG110.exteriorMinimumRestGauge,-42.053541);assert.equal(q.retainedG110.exteriorMinimumStationaryTailGauge,-142.053541)
 assert(!q.retainedG110.priorPhysicalAcceptance);assert(!q.retainedG110.priorCompleteRouteProved)
 for(const patch of [{positiveIndependentCapture:false},{independentDryWallAndBarrier:false},{retainedColdEntry:false}]){
  assert(compareWetHouseAccessZone({...S,...patch}).diagnostics.includes('independent-dry-and-retained-isolation-failure'))
 }
 assert.throws(()=>compareWetHouseAccessZone({...S,actual:{...S.actual,receivingAndDrainage:'invented'}}),/Do not invent/)
 assert(q.completeRouteProved===false&&q.physicalAcceptance===false&&q.siteAcceptance===false&&q.adoptedHouse===false&&q.operationalPermission===false)
})
