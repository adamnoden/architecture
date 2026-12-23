import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compareCassette, heightScreen, squareScreen } from './plant-cassette.mjs'
import { drawCassette } from './plant-cassette-drawing.mjs'
import { readOccupiedExchange } from './plant-support-transfer.mjs'

const file = ext => readFileSync(new URL('./plant-cassette.' + ext, import.meta.url), 'utf8')
const saved = JSON.parse(file('json'))
const close = (a, b) => assert.ok(Math.abs(a-b) < 1e-6, a + ' vs ' + b)

test('current inlet stage, release contracts and guarded extension reproduce the held plate', async () => {
  await import('tsx/esm')
  const live = await readOccupiedExchange({ includeDrain: true })
  const r = compareCassette(live)
  const { basis } = r
  assert.deepEqual(r, saved)
  assert.equal(drawCassette(r), file('svg'))
  assert.deepEqual(r.offset, [-18,2])
  assert.deepEqual(r.geometry.cargoMm, [830,1830])
  assert.deepEqual(r.route.slice(-2), [[11400,4575],[12690,4575]])
  assert.equal(r.eastDraw, 667)
  close(r.interior, 26)
  close(r.destination.gateMovingMm, 35)
  close(r.destination.gateOpenMm, 40)
  assert.equal(r.destination.thresholdBearingQualified, false)
  assert.ok(r.comparison.every(s => s.parkingVerticalShare === 0 && s.verticalSupport === 'same captive running gear'))
  assert.equal(r.actualReactions, null)
  assert.equal(r.actualHeight, null)
  assert.equal(r.operationalPermission, false)
  assert.equal(r.waterOnlyKgAtOneKgPerL, 300)
  close(basis.cargo.oneWheelActionIncludingDynamicN, 3708.18)
  assert.ok(r.waterOnlyKgAtOneKgPerL > basis.cargo.completeColdCargoDesignCeilingKg)
  assert.equal(compareCassette(live, 567).alignedRejected, true)
  const high = id => basis.cuts.find(c => c.id === id).arms['store-high-split']
  assert.deepEqual(high('both-cuts-charged-downstream'), {
    'common-outlet-tee': ['upper-cold-tree'], 'store-low-split': ['store-side'],
  })
  assert.deepEqual(high('both-cuts-store-drained-tree-unproved')['common-outlet-tee'], ['upper-cold-tree'])
  assert.deepEqual(high('cold-maintenance-verified-boundaries'), { 'common-outlet-tee': [], 'store-low-split': [] })
  assert.equal(basis.actualDrainableLitres, null)
  const store = basis.paths.filter(p => p.id.startsWith('plant/store-'))
  assert.deepEqual(store.map(p => p.removable), [false,true,true])
  close(store.reduce((s,p) => s + p.referenceWaterKg, 0), 1.736163)
  assert.deepEqual(store[1].points[0], [10262.5,3867.9,2260])
  assert.deepEqual(store[2].points[0], [10210,3950,520])
  const changed = structuredClone(live.isolation)
  const wrong = { ...live, isolation: changed }
  const split = changed.stations.find(s => s.role === 'store-high-split')
  const current = split.localPointMm
  split.localPointMm = [10222.5,3842.9,2260] // withdrawn P0, same factory port
  assert.throws(() => compareCassette(wrong))
  split.localPointMm = current
  changed.cases.find(c => c.id === 'cold-maintenance-verified-boundaries').assumedBoundaryState.tree = 'possible'
  assert.throws(() => compareCassette(wrong))
  assert.throws(() => compareCassette({ ...live, destination: null }))
  const plant = structuredClone(live.services.plant)
  plant.independentSafety.mainsPortTrial[2] += 1
  assert.throws(() => compareCassette({ ...live, services: {plant} }))
})

test('aligned corners, whole rotation and independently yawing footprint', () => {
  const screen = (side, extra) => squareScreen(415, [-18,2], side, extra)
  close(screen(560).alignedLimit, 566.680492)
  close(screen(560).yawLimit, 561.286131)
  close(screen(560).alignedSpare, 415 - Math.hypot(298,282))
  close(screen(560).yawSpare, 0.909432)
  assert.deepEqual(squareScreen(415, [-2,-18], 560), screen(560))
  assert.ok(screen(562).alignedSpare > 0 && screen(562).yawSpare < 0)
  assert.ok(screen(560,1).yawSpare < 0 && screen(560,5).alignedSpare < 0)
  assert.throws(() => screen(560,-1))
})

test('synthetic B match at the exact upper boundary loses one mm with rise or hardware', () => {
  const trial = { installedB: 50, portFromB: 1680, maxRise: 0, projection: 95, allowance: 5, lower: 0, upper: 1825 }
  const check = changes => heightScreen(saved.geometry.cargoMm[1], saved.ports.relief[2], { ...trial, ...changes })
  assert.equal(check({}).fits, true)
  // An unrelated handle high on a tilted crossing governs despite exact relief alignment.
  assert.equal(check({ projection: 0, upper: 1831, allowance: 0 }).fits, false)
  for (const edit of [{maxRise:1},{projection:96},{allowance:6},{lower:-1},{upper:1826},{installedB:49}])
    assert.equal(check(edit).fits, false)
  assert.equal(heightScreen(1830,1730,null), null)
  assert.throws(() => check({ allowance: -1 }))
})
