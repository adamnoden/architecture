import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compareGuardedRest, readGuardedRestStudy } from './plant-guarded-rest.mjs'
import { verifyPlantSupportTransferDrawing } from './plant-support-transfer-drawing.mjs'
import { comparePlantSupportTransfer, readPlantSupportTransferStudy } from './plant-support-transfer.mjs'

const review = JSON.parse(readFileSync(new URL('./plant-exchange-operation/existing.review.json', import.meta.url), 'utf8'))
const guardedRest = compareGuardedRest(review, readGuardedRestStudy())
const caseSchema = 'had-plant-support-transfer-case/1'
// Deliberate synthetic interface fixture: it is not factory evidence.
const occupiedInterface = { datum: 'occupied-ground-FFL', reliefOutletZMm: 1730 }

function feet(name, from, to) {
  return [[-120, -80], [-120, 60], [100, -80], [100, 60]].map(([x, y], index) => ({
    id: `${name}-${index + 1}`,
    padMm: [x, y, 20, 20],
    seatMm: [x - 5, y - 5, 30, 30],
    floorMm: [x - 10, y - 10, 40, 40],
    guaranteedStrokeMm: [from, to],
  }))
}

function synthetic() {
  return {
    schema: caseSchema,
    transfer: {
      kind: 'synthetic-comparison',
      capture: [
        { id: 'installed-base-lock', support: 'installed', evidence: 'synthetic', guaranteedStrokeMm: [0, 3] },
        { id: 'receiver-base-lock', support: 'receiver', evidence: 'synthetic', guaranteedStrokeMm: [1, 5] },
      ],
      datum: { name: 'occupied-ground-FFL', lowestBearingZMm: 0, lowestRetainedFromBearingMm: 0, reliefOutletFromBearingMm: 1730,
        highestRetainedFromBearingMm: 1829, verticalStrokeMm: [0, 0] },
      settingEachMm: 1,
      cgBoxMm: [-20, -20, 20, 20],
      contacts: {
        installed: feet('installed', 0, 3),
        receiver: feet('receiver', 1, 5),
      },
      phases: {
        installed: [0, 1],
        overlap: [1, 2],
        moving: [2, 3],
        clear: [3, 4],
        receiver: [4, 5],
      },
      movingHardware: [{ id: 'central-plate', boxMm: [-10, -10, 0, 20, 20, 10] }],
    },
  }
}

function replay(input = synthetic(), source = review, rest = guardedRest) {
  return comparePlantSupportTransfer(source, input, rest, occupiedInterface)
}

test('positive capture must cover each whole phase before and after support release', () => {
  const missing = synthetic()
  delete missing.transfer.capture
  expectDiagnostic(replay(missing), 'overlap', 'missing-positive-capture')
  const absent = synthetic()
  absent.transfer.capture = []
  expectDiagnostic(replay(absent), 'clear', 'missing-positive-capture')
  const gap = synthetic()
  gap.transfer.capture[0].guaranteedStrokeMm = [0, 2.9]
  expectDiagnostic(replay(gap), 'moving', 'missing-positive-capture')
  const wrongSupport = synthetic()
  wrongSupport.transfer.capture = [
    { id: 'fixed-dock-only', support: 'installed', evidence: 'synthetic', guaranteedStrokeMm: [0, 5] },
  ]
  expectDiagnostic(replay(wrongSupport), 'overlap', 'missing-positive-capture')
  expectDiagnostic(replay(wrongSupport), 'clear', 'missing-positive-capture')
})

test('a factory bearing or relief datum change cannot inherit the occupied port fit', () => {
  const moved = synthetic()
  moved.transfer.datum.lowestBearingZMm += 1
  expectDiagnostic(replay(moved), 'installed', 'relief-datum-mismatch')
  const changedRelief = synthetic()
  changedRelief.transfer.datum.reliefOutletFromBearingMm += 1
  expectDiagnostic(replay(changedRelief), 'installed', 'relief-datum-mismatch')
  const missing = synthetic()
  delete missing.transfer.datum
  expectDiagnostic(replay(missing), 'installed', 'missing-common-datum-input')
  expectDiagnostic(comparePlantSupportTransfer(review, synthetic(), guardedRest), 'installed', 'missing-common-datum-input')
  assert.throws(() => comparePlantSupportTransfer(review, synthetic(), guardedRest,
    { datum: 'different-FFL', reliefOutletZMm: 1730 }), /source-owned occupied-FFL/)
})

test('all underbuild, retained hardware and vertical stroke consume the complete gauge', () => {
  const exact = replay()
  assert.equal(exact.datum.headReserveMm, 0)
  assert.equal(exact.datum.physicallyQualified, false)
  assert.ok(exact.capture.every(state => state.physicallyQualified === false))
  const cap = synthetic()
  cap.transfer.datum.highestRetainedFromBearingMm += 1
  expectDiagnostic(replay(cap), 'moving', 'datum-exceeds-cargo-profile')
  const stroke = synthetic()
  stroke.transfer.datum.verticalStrokeMm = [0, 1]
  expectDiagnostic(replay(stroke), 'moving', 'datum-exceeds-cargo-profile')
  const lowered = synthetic()
  lowered.transfer.datum.verticalStrokeMm = [-1, 0]
  expectDiagnostic(replay(lowered), 'moving', 'datum-exceeds-cargo-profile')
  const carrierBelowBearing = synthetic()
  carrierBelowBearing.transfer.datum.lowestRetainedFromBearingMm = -1
  const below = replay(carrierBelowBearing)
  expectDiagnostic(below, 'moving', 'datum-exceeds-cargo-profile')
  assert.equal(below.datum.lowestRetainedZMm, -1)
})

function expectDiagnostic(result, stage, code) {
  assert.equal(result.status, 'rejected-synthetic-transfer')
  assert.equal(result.operationalPermission, false)
  assert.ok(result.diagnostics.some(d => d.stage === stage && d.code === code), JSON.stringify(result.diagnostics))
}

test('current vessel remains held despite its upstream swept clearance and shifted rest', () => {
  assert.equal(guardedRest.status, 'declared-gate-and-rest-geometry-clears-operation-withheld')
  assert.equal(guardedRest.loads[0].afterSettingMm.gateMovesAtNewRest, 35)
  assert.ok(Math.abs(guardedRest.loads[0].afterSettingMm.openGatePass - 40) < 1e-6)
  const result = replay(readPlantSupportTransferStudy())
  assert.equal(result.sourceDigest, review.sourceDigest)
  assert.equal(result.status, 'held-before-receiver-engagement')
  assert.ok(result.diagnostics.some(d => d.code === 'missing-qualified-transfer-input'))
  assert.equal(result.sourceGeometry.remainingBareHeightMm, 180)
  assert.deepEqual(result.destination.restMm, [12690, 4575])
  assert.equal(result.destination.thresholdBearingQualified, false)
  assert.deepEqual(result.phases.map(phase => phase.strokeMm), [null, null, null, null, null])
  assert.equal(result.operationalPermission, false)
})

test('a synthetic four-foot overlap keeps support on both axes without admitting the real vessel', () => {
  const result = replay()
  assert.equal(result.status, 'synthetic-necessary-screens-only', JSON.stringify(result.diagnostics))
  assert.equal(result.operationalPermission, false)
  assert.equal(result.sourceDigest, review.sourceDigest)
  assert.deepEqual(result.phases.map(phase => phase.id), ['installed', 'overlap', 'moving', 'clear', 'receiver'])
  const overlap = result.phases.find(phase => phase.id === 'overlap')
  // The worst edge is lateral: |Y| = 79 at the inset seat and 89 at
  // the inset floor. The adverse CG reaches |Y| = 20.
  assert.deepEqual(overlap.supports.map(support => [
    support.support, support.seatCgReserveMm, support.floorCgReserveMm,
  ]), [['installed', 59, 69], ['receiver', 59, 69]])
})

test('touching pad and seat edges give zero overlap before installed support can release', () => {
  const input = synthetic()
  for (const foot of input.transfer.contacts.receiver) {
    foot.seatMm[0] = foot.padMm[0] + foot.padMm[2]
  }
  expectDiagnostic(replay(input), 'overlap', 'no-positive-contact-overlap')
})

test('a missing support window between two otherwise supported positions fails at handover', () => {
  const input = synthetic()
  for (const foot of input.transfer.contacts.installed) foot.guaranteedStrokeMm[1] = 1.5
  for (const foot of input.transfer.contacts.receiver) foot.guaranteedStrokeMm[0] = 1.6
  expectDiagnostic(replay(input), 'overlap', 'absent-support')
})

test('receiver seats without floor bearing cannot accept the vessel', () => {
  const input = synthetic()
  for (const foot of input.transfer.contacts.receiver) foot.floorMm = null
  expectDiagnostic(replay(input), 'overlap', 'absent-support')
})

test('a narrow floor strip becomes a line after independent settings', () => {
  const input = synthetic()
  for (const foot of input.transfer.contacts.receiver) foot.floorMm[2] = 2
  expectDiagnostic(replay(input), 'overlap', 'absent-support')
})

test('an adverse lateral centre of gravity fails at the first support phase', () => {
  const input = synthetic()
  input.transfer.cgBoxMm = [-20, -20, 20, 81]
  expectDiagnostic(replay(input), 'installed', 'cg-outside-support-polygon')
})

test('an adverse floor bearing footprint can fail with an unchanged vessel-to-seat footprint', () => {
  const input = synthetic()
  for (const foot of input.transfer.contacts.receiver) {
    foot.floorMm[1] = 60
  }
  const result = replay(input)
  expectDiagnostic(result, 'clear', 'cg-outside-support-polygon')
  const receiver = result.phases.find(phase => phase.id === 'clear').supports[0]
  assert.equal(receiver.seatCgReserveMm, 59)
  assert.equal(receiver.floorCgReserveMm, -81)
})

test('the full corner of moving hardware must fit, even when the jacket still fits', () => {
  const input = synthetic()
  input.transfer.movingHardware.push({ id: 'protruding-capture-dog', boxMm: [408, 78, 10, 2, 2, 10] })
  assert.ok(review.cylinderContainment.remainingRadialGaugeMm > 0)
  const result = replay(input)
  expectDiagnostic(result, 'moving', 'hardware-exceeds-cargo-profile')
  const hardware = result.hardware.find(item => item.id === 'protruding-capture-dog')
  assert.ok(Math.abs(hardware.radialReserveMm - (415 - Math.hypot(410, 80) - 1)) < 1e-9)
})

test('a fitted opening does not waive the smaller complete transport height limit', () => {
  const input = synthetic()
  input.transfer.movingHardware.push({ id: 'over-height-retained-cap', boxMm: [-5, -5, 1815, 10, 10, 16] })
  const result = replay(input)
  expectDiagnostic(result, 'moving', 'hardware-exceeds-cargo-profile')
  assert.equal(result.hardware.find(item => item.id === 'over-height-retained-cap').headReserveMm, -2)
})

test('a taller source jacket alone can exceed the complete height reservation', () => {
  const source = structuredClone(review)
  const home = source.geometry.objects.find(object => object.id === 'actual-vessel-home-conservative-box')
  home.boxMm[5] = 1831
  const result = replay(synthetic(), source, compareGuardedRest(source, readGuardedRestStudy()))
  expectDiagnostic(result, 'moving', 'body-exceeds-cargo-profile')
  assert.equal(result.sourceGeometry.remainingBareHeightMm, -1)
})

test('a synthetic transfer cannot cure an upstream route rejection', () => {
  const source = structuredClone(review)
  source.loads[0].failures.push('fitted-head')
  const result = replay(synthetic(), source, compareGuardedRest(source, readGuardedRestStudy()))
  expectDiagnostic(result, 'route-to-rest', 'upstream-route-rejected')
})

test('the first rest must clear the gate at the same source revision', () => {
  const short = compareGuardedRest(review, { ...readGuardedRestStudy(), eastRestExtensionMm: 89 })
  assert.equal(short.loads[0].afterSettingMm.gateMovesAtNewRest, 24)
  expectDiagnostic(replay(synthetic(), review, short), 'route-to-rest', 'upstream-route-rejected')
  assert.throws(() => replay(synthetic(), review, { ...guardedRest, sourceDigest: '0'.repeat(64) }), /same Plant exchange source/)
  const rejected = structuredClone(guardedRest)
  rejected.loads[0].failures.push('extensionToKnownObjectsMm')
  expectDiagnostic(replay(synthetic(), review, rejected), 'route-to-rest', 'upstream-route-rejected')
  const backtracked = structuredClone(guardedRest)
  backtracked.loads[0].rest[0] = 12400
  assert.throws(() => replay(synthetic(), review, backtracked), /same Plant exchange source/)
})

test('a duplicate source profile cannot inherit the correct cylinder result', () => {
  const source = { ...review, loads: [...review.loads, review.loads[0]] }
  assert.throws(() => replay(synthetic(), source), /ordinary occupied-FFL Plant exchange review/)
})

test('the dated drawing verifies on its retained comparison and rejects a new source or failed deck', () => {
  assert.match(verifyPlantSupportTransferDrawing(review), /^[0-9a-f]{64}$/)
  assert.throws(() => verifyPlantSupportTransferDrawing({ ...review, sourceDigest: '0'.repeat(64) }), /drawing is stale/)
  const failedDeck = JSON.parse(readFileSync(new URL('./plant-exchange-operation/failing.review.json', import.meta.url), 'utf8'))
  assert.throws(() => verifyPlantSupportTransferDrawing(failedDeck), /shifted rest geometry no longer clears/)
})
