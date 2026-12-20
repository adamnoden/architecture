import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyDesignEdit, beginDesignEdit, editBase, replayDesignEdit,
} from './current-design/edit.js'
import { inspectNorthCorridorPlan } from '../../project/had/studies/north-corridor/proof.js'
import { createNorthCorridorCandidate, northCorridorIds as ids } from '../../project/had/studies/north-corridor/source.js'

test('ordinary door edit recomputes leaf conflicts and keeps the independent west route', async () => {
  const session = beginDesignEdit(createNorthCorridorCandidate(), 'north-corridor-door-edit', 'SPECIMEN-NORTH-CORRIDOR-DOOR-EDIT')
  const before = await inspectNorthCorridorPlan(session.design)
  const moved = applyDesignEdit(session, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(session), operations: [{
      kind: 'move-opening', level: 'FIRST', openingId: ids.principalDoor, hostWallId: ids.wall, centreMm: 8460,
    }],
  }, [])
  assert.equal(moved.status, 'applied')
  const after = await inspectNorthCorridorPlan(moved.state.design)
  assert.notEqual(after.planDigest, before.planDigest)
  assert.deepEqual(after.doors[1].sweepConflicts, ['FIRST/U-PRINCIPAL/bed-proxy'])
  assert.deepEqual(after.doors[1].parkedConflicts, ['FIRST/U-PRINCIPAL/bed-proxy'])
  assert.deepEqual(after.doors[0], before.doors[0])
  assert.deepEqual(after.routes[1], before.routes[1])
  assert.equal(after.hall.minimumHallMm, before.hall.minimumHallMm)
  assert.deepEqual(after.hall.turnWidthsMm, before.hall.turnWidthsMm)
  assert.equal(after.hall.eastRoughJambToCapMm, before.hall.eastRoughJambToCapMm + 150)
  assert.equal(after.hall.masonrySensitivity.find(c => c.finishedDepthMm === 194)?.retainedAxisEastJambGapMm, 138)

  const undone = replayDesignEdit(moved.state, editBase(moved.state), 'undo', [])
  assert.equal(undone.status, 'applied')
  assert.deepEqual(await inspectNorthCorridorPlan(undone.state.design), before)
})

test('thicker nominal walls squeeze the hall and obstruct the east rough opening', async () => {
  const session = beginDesignEdit(createNorthCorridorCandidate(), 'north-corridor-masonry-edit', 'SPECIMEN-NORTH-CORRIDOR-MASONRY-EDIT')
  const before = await inspectNorthCorridorPlan(session.design)
  const thicker = applyDesignEdit(session, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(session), operations: [{
      kind: 'set-assembly-depth', assemblyId: session.design.assemblyRefs.partition, depthMm: 194,
    }],
  }, [])
  assert.equal(thicker.status, 'applied')
  const after = await inspectNorthCorridorPlan(thicker.state.design)
  assert.equal(after.hall.afterAllowanceMm, 890.5)
  assert.equal(after.hall.eastRoughJambToCapMm, -12)
  assert.deepEqual(after.doors[1].roughApertureObstructions, [ids.eastCap])
  assert.equal(before.hall.afterAllowanceMm, 925)
  assert.deepEqual(before.doors[1].roughApertureObstructions, [])
})

test('the walk study refuses a reversed corridor host and changed courtyard envelope', async () => {
  const design = createNorthCorridorCandidate()
  const reverse = {
    ...design, storeys: { ...design.storeys, FIRST: {
      ...design.storeys.FIRST, partitions: design.storeys.FIRST.partitions.map(w =>
        w.id === ids.wall ? { ...w, from: w.to, to: w.from } : w),
    } },
  }
  await assert.rejects(inspectNorthCorridorPlan(reverse), /forward eastbound/)
  const court = { ...design.envelope.court, x: design.envelope.court.x + 1 }
  await assert.rejects(inspectNorthCorridorPlan({ ...design, envelope: { ...design.envelope, court } }), /changed envelope/)
})
