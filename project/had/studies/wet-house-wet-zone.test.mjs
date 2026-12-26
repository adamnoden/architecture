import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetHouseWetZone,wetHouseWetZoneSettings as S} from './wet-house-wet-zone.mjs'
const b=bindWetHouseSources(),r=compareWetHouseWetZone(b)
test('actual west-of-fan territory clears represented installed route only after electrical field relocation',()=>{
 assert.deepEqual(r.routes.map(q=>q.vertices.at(-1)),[[10540,4050,2100],[10540,4050,2405],[10400,4050,2100],[10400,4050,2405]])
 assert.equal(r.bounds.retainedMm,20.974299);assert.equal(r.bounds.fanWorkerMm,137.974299)
 assert.equal(r.bounds.cargoMm,87.974299);assert.equal(r.bounds.pairMm,25.948599)
 assert.equal(r.minimumOldElectricalWorkingConflictMm,-52.025701)
 assert.equal(r.allRepresentedInstalledMarginsMeet15AfterElectricalRelocation,true)
 assert.equal(r.retainedPVContainment.minimumProjectedReserveMm,-52.025701)
 assert.equal(r.retainedPVContainment.independentWetDryContainmentProved,false)
 assert(r.utilityRemoval.newComponentsDoNotInvadeSweeps&&!r.utilityRemoval.physicalRemovalAccepted)
})
test('separate territories require real retirement and cannot borrow blocked east cargo path',()=>{
 assert.deepEqual(r.rooms.dryRoom,[10814,3797,756.5,1983.5]);assert.deepEqual(r.rooms.wetRoom,[9397,3797,1223,1983.5])
 assert.equal(r.rooms.reservedReversibleEastArchReturn[1],3797)
 assert.equal(r.rooms.sourceWetArchWidth,1275);assert.equal(r.rooms.conditionalScreenedWetThroatWidth,970)
 assert.equal(r.rooms.noNativeRingCutOrSupportCredit,true)
 assert.deepEqual(r.dryReceiver.newElectrical,[10867.25,5480.5,650,300])
 assert.deepEqual(r.dryReceiver.workingField,[10867.25,4480.5,650,1000])
 assert(['cylinder','buffer'].every(id=>r.dryReceiver.priorCargoConflict.some(q=>q.id===id&&q.partitionOverlapMm2>0)))
 assert.equal(r.dryReceiver.oldFixedChecks.find(q=>q.id==='old-buffer').partitionOverlapMm2,100750)
 assert.equal(r.dryReceiver.oldFixedChecks.find(q=>q.id==='old-plant-controls').stationOverlapMm2,186525)
 assert.equal(r.exteriorAccess.deckHeatPumpOverlapMm2,2583000)
 assert.deepEqual(r.exteriorAccess.retainedInternalDoorAlternative.cartRows.map(q=>q.reserveMm),[-87.5,-7.5])
 assert.equal(r.dryReceiver.actualRetirementProved,false)
})
test('dry cabinet transport, human throat and fitted wet renewal remain rejected',()=>{
 assert.equal(r.dryReceiver.stationLateralReserveMm,33.25)
 assert.equal(r.dryReceiver.renewal.independentActorBesideMovingReserveMm,-598.5)
 assert(r.apertureHuman.every(q=>q.largestSingleClearPlanIntervalMm<q.requiredActorWidthMm))
 assert(r.higherHeadSensitivity.conservativeBelowSpringMargins.some(q=>q.reserveMm<0))
 const parts=r.renewal.regions.flatMap(q=>q.parts)
 assert(parts.some(q=>q.minimumSiblingReserveMm<0))
 assert(parts.some(q=>q.minimumRetainedReserveMm<0))
 assert(r.renewal.regions.filter(q=>q.id.endsWith('region-2')).every(q=>q.parts.length===0))
 assert(r.trunk.actualNativePortsAndConnection===null)
 assert.equal(r.physicalAcceptance,false);assert.equal(r.operationalPermission,false)
})
test('fabricated actual territory evidence is rejected',()=>{
 assert.throws(()=>compareWetHouseWetZone(b,{...S,actual:{...S.actual,electricalRelocation:true}}),/Actual evidence cannot be invented/)
})
