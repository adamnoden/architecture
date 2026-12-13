import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compareGuardedRest, readGuardedRestStudy } from './plant-guarded-rest.mjs'

const existing = JSON.parse(readFileSync(new URL('./plant-exchange-operation/existing.review.json', import.meta.url)))
const baseline = readGuardedRestStudy()
const replay = update => compareGuardedRest(existing, { ...baseline, ...update })

test('the shifted rest clears sliding leaves with both source cargo envelopes', () => {
  const result = replay()
  const [cylinder, buffer] = result.loads
  assert.equal(result.status, 'declared-gate-and-rest-geometry-clears-operation-withheld')
  assert.deepEqual([result.southPocketReserveMm, result.northPocketReserveMm], [75, 25])
  assert.equal(result.leafToFixedGuardAfterSettingMm, 5)
  assert.ok(Math.abs(result.retreatMinimumMm - 35) < 1e-6)
  assert.deepEqual(cylinder.rest, [12690, 4575])
  assert.equal(cylinder.oldWestGuardClearanceMm, -15)
  assert.equal(cylinder.afterSettingMm.gateMovesAtNewRest, 35)
  assert.ok(Math.abs(cylinder.afterSettingMm.openGatePass - 40) < 1e-6)
  assert.equal(buffer.afterSettingMm.gateMovesAtNewRest, 75)
  assert.ok(Math.abs(buffer.afterSettingMm.openGatePass - 80) < 1e-6)
  assert.ok(result.loads.every(load => load.hingedGateCrossesRestCentre))
  assert.equal(result.operationalPermission, false)
})

test('short advance, unbalanced parking and intersecting tracks fail separately', () => {
  const short = replay({ eastRestExtensionMm: 89 })
  assert.equal(short.loads[0].afterSettingMm.gateMovesAtNewRest, 24)
  assert.deepEqual(short.loads[0].failures, ['gateMovesAtNewRest'])
  assert.equal(short.status, 'unfit-declared-gate-or-rest')
  assert.equal(replay({ eastRestExtensionMm: 90 }).loads[0].afterSettingMm.gateMovesAtNewRest, 25)
  const equal = replay({ southLeafWidthMm: 475 })
  assert.equal(equal.northPocketReserveMm, -125)
  assert.equal(equal.status, 'unfit-declared-gate-or-rest')
  const adjacent = replay({ westGuardAndGateBandsMm: [30, 20, 40] })
  assert.equal(adjacent.leafToFixedGuardAfterSettingMm, 0)
  assert.equal(adjacent.status, 'unfit-declared-gate-or-rest')
})

test('the offered refuge must stay clear for the continuous cargo and gate movements', () => {
  const near = replay({ outsideRetreatPathMm: [[12575, 3850], [13700, 3850]] })
  assert.equal(near.loads[0].afterSettingMm.cargoClearOfRetreat, -10)
  assert.equal(near.status, 'unfit-declared-gate-or-rest')
  const throughGate = replay({ outsideRetreatPathMm: [[12300, 3750], [13700, 3750]] })
  assert.ok(throughGate.retreatMinimumMm < 0)
  assert.equal(throughGate.status, 'unfit-declared-gate-or-rest')
})

test('retains upstream rejection and refuses a review with a different route direction', () => {
  const blocked = structuredClone(existing)
  blocked.loads[0].failures.push('fitted-head')
  const retained = compareGuardedRest(blocked, baseline)
  assert.deepEqual(retained.loads[0].inheritedCargoFailures, ['fitted-head'])
  assert.equal(retained.status, 'unfit-declared-gate-or-rest')
  const curved = structuredClone(existing)
  curved.loads[0].profile.pathMm.at(-2)[1] += 5
  assert.throws(() => compareGuardedRest(curved, baseline), /existing east-going approach/)
  assert.throws(() => compareGuardedRest({ ...existing, datum: 'unrelated-ground' }, baseline), /occupied-FFL/)
})

test('refuses missing, duplicated or indefinite cargo, other units and a stationary retreat', () => {
  const [cylinder, buffer] = existing.loads
  for (const loads of [[], [buffer], [buffer, buffer], [{ ...cylinder, profile: { pathMm: cylinder.profile.pathMm } }, buffer]]) {
    assert.throws(() => compareGuardedRest({ ...existing, loads }, baseline), /both complete finite source cargo profiles/)
  }
  assert.throws(() => compareGuardedRest({ ...existing, units: 'cm' }, baseline), /occupied-FFL/)
  const same = baseline.outsideRetreatPathMm[0]
  assert.throws(() => replay({ outsideRetreatPathMm: [same, same] }), /two retreat points/)
})
