import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { readBoundOccupiedServices } from './current-design/occupied-services.js'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { projectOccupiedPlan, type OccupiedPlanSource } from './current-design/occupied-plan.js'

async function fixture() {
  const design = readGeorgianDesignSnapshot(), c = prepareCurrentDesignCompile(design), request = await c.readSteelPrecastCase()
  const run = (walls: unknown[]) => c.steelPrecastCase({ ...request.comparison, settings: { ...request.comparison.settings,
    serviceSpineSupport: 'masonry-ns-east', upperWallEdits: { schema: 'str-occupied-upper-wall-edits/1', units: 'mm', walls } } })
  const source = readBoundOccupiedServices(resolveCurrentDesign(design)).house.model as unknown as OccupiedPlanSource
  return { run, source }
}
test('occupied plan retains the real source and exact structural wall cores rather than the nominal schematic layout', async () => {
  const { run, source } = await fixture(), before = JSON.stringify(source), result = await run([]), p = result.occupiedPlan
  assert.equal(p.levels[0].walls.length, 22); assert.equal(p.levels[1].walls.length, 17)
  assert.equal(p.stairReservationXYWHMm[1], 4432.5)
  assert.equal(p.levels[0].envelopeOpenings.length, 24); assert.equal(p.levels[1].envelopeOpenings.length, 25)
  assert.equal(p.datums.occupiedFirstFflMm, 3450); assert.equal(p.datums.steelFirstFflMm, 3800)
  assert.equal(p.datums.verticallyCoordinated, false)
  for (const level of p.levels) for (const wall of level.walls) {
    const g = (level.level === 'FIRST' ? result.geometry.upperWalls : result.geometry.floorSupportWalls).find(w => `${level.level}/${w.id}` === wall.id)!
    assert.deepEqual(wall.a, g.a); assert.deepEqual(wall.b, g.b); assert.deepEqual(wall.coreNormalBandMm, g.core)
  }
  assert.ok(p.levels[0].walls.some(w => w.sourceGeometryChanged), 'Actual proposed portal support thickening must appear in the plan')
  assert.equal(JSON.stringify(source), before)
})
test('one upper-wall overlay drives plan, gross inventory and member response once, keeping ground and source apertures fixed', async () => {
  const { run } = await fixture(), baseline = await run([]), old = baseline.geometry.upperWalls.find(w => w.id === 'bed2-L-north')!
  const changed = await run([{ id: `FIRST/${old.id}`, fromMm: [old.a[0], old.a[1] + 150], toMm: [old.b[0], old.b[1] + 150] }])
  const wall = changed.occupiedPlan.levels[1].walls.find(w => w.id === `FIRST/${old.id}`)!
  assert.deepEqual(wall.a, [old.a[0], old.a[1] + 150]); assert.deepEqual(wall.coreNormalBandMm, old.core.map(v => v + 150))
  assert.deepEqual(changed.occupiedPlan.levels[0], baseline.occupiedPlan.levels[0])
  assert.deepEqual(changed.precastFloor, baseline.precastFloor)
  assert.equal(changed.occupiedPlan.roomFitAndServicesRecomputed, false)
  const a = baseline.wholeFloorGravity, b = changed.wholeFloorGravity
  assert.equal(a.status, 'computed-boundary-ledger'); assert.equal(b.status, 'computed-boundary-ledger')
  if (a.status !== 'computed-boundary-ledger' || b.status !== 'computed-boundary-ledger') return
  assert.equal(a.audit.source.permanentKn, b.audit.source.permanentKn)
  assert.notDeepEqual(a.beamTransfers, b.beamTransfers)
})
test('resizing through a hosted aperture preserves its identity and interval and diagnoses the broken host', async () => {
  const { run, source } = await fixture(), r = await run([{ id: 'FIRST/bed2-north-main', fromMm: [2817.5,2650], toMm: [4000,2650] }]), p = r.occupiedPlan
  const wall = p.levels[1].walls.find(w => w.id === 'FIRST/bed2-north-main')!
  assert.deepEqual(wall.apertures[0].alongIntervalMm, [3450,4350]); assert.equal(wall.apertures[0].containedInHost, false)
  assert.ok(p.diagnostics.some(d => d.objectId === wall.id && d.interfaceId === wall.apertures[0].id))
  assert.equal(p.architecturalAdoptionAccepted, false)
  assert.throws(() => projectOccupiedPlan(source, { ...r.geometry, upperWalls: r.geometry.upperWalls.slice(1) }, [], 3800, p.occupiedBindingDigest), /identities/)
  assert.throws(() => projectOccupiedPlan(source, { ...r.geometry, upperWalls: [...r.geometry.upperWalls, r.geometry.upperWalls[0]] }, [], 3800, p.occupiedBindingDigest), /identities/)
})
