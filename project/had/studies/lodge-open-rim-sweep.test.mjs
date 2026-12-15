import assert from 'node:assert/strict'
import test from 'node:test'
import { compareLodgeSweep as compare } from './lodge-open-rim-sweep.mjs'

const rest = { x: [70, 350], y: [650, 970], top: 650 }
test('proposed nominal sweep has reserve but does not qualify extraction', () => {
  const r = compare()
  assert.deepEqual(r.horizontal, { x: [90, 330], y: [205, 895], z: [660, 800] })
  assert.deepEqual(r.lowering, { x: [90, 330], y: [705, 895], z: [640, 800] })
  assert.equal(r.geometry, 'FITS_NECESSARY_GAUGE')
  assert.equal(r.restReserve, 10)
  assert.deepEqual(r.restMargins, [20, 20, 55, 75])
  assert.equal(r.verdict, 'HOLD_NO_CONTINUOUS_SUPPORTED_EXTRACTION')
  assert.equal(r.adopted, false)
  for (const field of ['carriedHardware', 'actualOpenCover', 'actualClearanceReceipt',
    'hoist', 'capture', 'load', 'continuousSupport', 'restCapacity', 'grade']) {
    assert.equal(r[field], null)
  }
})
test('adverse +3 rest and −2 transfer retain +5 after recomposition', () => {
  const r = compare({ bottom: 668, lower: 15, rest: { ...rest, top: 653 } })
  assert.equal(r.restReserve, 5)
  assert.equal(r.terminalGap, 0)
  assert.equal(r.geometry, 'FITS_NECESSARY_GAUGE')
})
test('park can miss both endpoints but collide in transit', () => {
  const r = compare({ park: { x: [50, 370], y: [450, 500] } })
  assert.equal(r.endpointParkClear, true)
  assert.equal(r.geometry, 'REJECT_HORIZONTAL_PARK_SWEEP')
})
test('one millimetre above horizontal allowance rejects', () => {
  assert.equal(compare({ rest: { ...rest, top: 661 }, lower: 9 }).geometry,
    'REJECT_HORIZONTAL_REST_RESERVE')
})
test('rest Xmin91 fails containment by one millimetre', () => {
  const r = compare({ rest: { ...rest, x: [91, 350] } })
  assert.equal(r.restMargins[0], -1)
  assert.equal(r.geometry, 'REJECT_REST_CONTAINMENT')
})
test('frozen stroke cannot contact a rest one millimetre lower', () => {
  const r = compare({ rest: { ...rest, top: 649 } })
  assert.equal(r.terminalGap, 1)
  assert.equal(r.geometry, 'REJECT_NO_TERMINAL_CONTACT')
})
test('invalid finite geometry fails closed', () => {
  for (const args of [{ travel: 0 }, { lower: Infinity }, { allowance: -1 },
    { x: [320, 100] }, { rest: null }, { y: [NaN, 42] }]) {
    assert.throws(() => compare(args), RangeError)
  }
})
