import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { renderDrawingSceneV2Svg } from '../publication-drawing-v2/svg.js'
import { inspectHostedOpening } from './construction-bay/opening-inspection.js'
import { compileCurrentDesign, type compileCurrentDesignBundle } from './current-design/compile.js'
import { applyDesignEdit, beginDesignEdit, editBase, type EditorState } from './current-design/edit.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'

const reference = {
  bayId: 'FAMILY-BATH', level: 'FIRST', openingId: 'FIRST/family-bath-door', hostWallId: 'FIRST/wet-spine',
} as const

function moveDoor(state: EditorState, centreMm: number) {
  const { level, openingId, hostWallId } = reference
  return applyDesignEdit(state, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(state),
    operations: [{ kind: 'move-opening', level, openingId, hostWallId, centreMm }],
  }, [])
}

function nativeBundle(design: unknown) {
  return spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'], {
    cwd: new URL('../../', import.meta.url), input: JSON.stringify(design), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  })
}

function compiled(design: unknown) {
  const run = nativeBundle(design)
  assert.ifError(run.error)
  assert.equal(run.status, 0, `${run.signal ?? ''} ${run.stderr}`)
  return JSON.parse(run.stdout) as Awaited<ReturnType<typeof compileCurrentDesignBundle>>
}

function doorLines(scene: Awaited<ReturnType<typeof compileCurrentDesignBundle>>['plans']['plans']['FIRST']) {
  return scene.primitives.filter(primitive => primitive.kind === 'line')
    .filter(primitive => primitive.id.startsWith('family-bath-door-'))
}

test('the ordinary compile redraws the moved Family Bath aperture and holds candidate engineering evidence', () => {
  const source = readGeorgianDesignSnapshot()
  const state = beginDesignEdit(source, 'native-family-bath', 'SPECIMEN-NATIVE-FAMILY-BATH')
  const existing = compiled(state.design)
  const viable = moveDoor(state, 5700)
  assert.equal(viable.status, 'applied')
  const altered = compiled(viable.state.design)

  const originalOpening = inspectHostedOpening(state.design, reference).row
  const alteredOpening = inspectHostedOpening(viable.state.design, reference).row
  assert.deepEqual(originalOpening.axisIntervalMm, [5450, 6350])
  assert.deepEqual(alteredOpening, { ...originalOpening, axisIntervalMm: [5250, 6150] })
  assert.equal(originalOpening.widthMm, 900)
  assert.equal(existing.source.id, altered.source.id)
  assert.notEqual(existing.source.planDigest, altered.source.planDigest)
  assert.deepEqual(altered.plans.plans.GROUND, existing.plans.plans.GROUND)
  assert.deepEqual(altered.plans.nominalGeometry, existing.plans.nominalGeometry)
  assert.notEqual(renderDrawingSceneV2Svg(altered.plans.plans.FIRST), renderDrawingSceneV2Svg(existing.plans.plans.FIRST))
  const before = doorLines(existing.plans.plans.FIRST)
  const after = doorLines(altered.plans.plans.FIRST)
  assert.equal(before.length, 17)
  assert.deepEqual(after.map(primitive => primitive.id), before.map(primitive => primitive.id))
  for (const [index, line] of after.entries()) {
    const old = before[index]
    for (const end of ['a', 'b'] as const) {
      assert.equal(line[end].x, old[end].x)
      // At 1:100, the 200 mm southward model move is +2 mm down the page.
      assert.ok(Math.abs(line[end].y - old[end].y - 2) < 1e-9)
    }
  }
  assert.deepEqual(altered.plans.disciplineBindings, [])
  assert.equal(altered.occupiedServices.status, 'unavailable')
  assert.equal(altered.selectedWaterEvent.status, 'unavailable')
  assert.equal(altered.stairCorrespondence, null)
  assert.deepEqual(readGeorgianDesignSnapshot(), source)
})

test('the ordinary plan refuses a nominal aperture that touches or overlaps the authored bath junction', () => {
  const state = beginDesignEdit(readGeorgianDesignSnapshot(), 'junction-family-bath', 'SPECIMEN-JUNCTION-FAMILY-BATH')
  const northWall = state.design.storeys.FIRST.partitions.find(wall => wall.id === 'FIRST/bath-north')
  assert.deepEqual(northWall?.from, [9500, 6500])

  const clear = moveDoor(state, 6030)
  assert.equal(clear.status, 'applied')
  assert.deepEqual(inspectHostedOpening(clear.state.design, reference).row.axisIntervalMm, [5580, 6480])
  assert.equal(compileCurrentDesign(clear.state.design).status, 'CANDIDATE_NOMINAL_PLAN_ONLY')

  // The snapshot checks the continuous host's ends. The plan also checks its junctions.
  const junctionDiagnostic = /FIRST: aperture family-bath-door crosses a host end\/junction/
  const touch = moveDoor(state, 6050)
  assert.equal(touch.status, 'applied')
  assert.deepEqual(inspectHostedOpening(touch.state.design, reference).row.axisIntervalMm, [5600, 6500])
  assert.throws(() => compileCurrentDesign(touch.state.design), junctionDiagnostic)

  const overlap = moveDoor(state, 6100)
  assert.equal(overlap.status, 'applied')
  assert.deepEqual(inspectHostedOpening(overlap.state.design, reference).row.axisIntervalMm, [5650, 6550])
  const run = nativeBundle(overlap.state.design)
  assert.ifError(run.error)
  assert.equal(run.status, 1)
  assert.equal(run.stdout, '')
  assert.match(run.stderr, junctionDiagnostic)

  const rejected = moveDoor(state, 3000)
  assert.equal(rejected.status, 'rejected')
  assert.equal(rejected.diagnostic.code, 'geometry-invalid')
  assert.deepEqual(rejected.diagnostic.objectIds, [reference.openingId])
  assert.match(rejected.diagnostic.message, /opening crosses its host end/)
  assert.equal(rejected.state, state)
})
