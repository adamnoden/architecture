import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { applyDesignEdit, editBase, loadDesignDraft, replayDesignEdit, saveDesignDraft, type EditConsumer } from './current-design/edit.js'
import { createFreeStandingPartitionSpecimen } from './current-design/editor-specimen.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { compileCandidatePlanRequirements, type PlanRequirements } from './current-design/plan-requirements.js'
import { admitDesignSnapshot, type DesignSnapshot } from './current-design/snapshot.js'

const corridorWall = 'FIRST/corridor-wall'
const westReturn = 'FIRST/west-return'
const eastReturn = 'FIRST/east-return'
const westDoor = 'FIRST/west-door'
const eastDoor = 'FIRST/east-door'
const westRoom = 'FIRST/west-room'
const eastRoom = 'FIRST/east-room'
const hall = 'FIRST/hall'
const removedRoom = 'FIRST/removed-room'
const removedWall = 'FIRST/removed-wall'
const removedDoor = 'FIRST/removed-door'

const requirements = {
  level: 'FIRST',
  absent: [removedRoom, removedWall, removedDoor],
  closedWalls: [
    { wallId: westReturn, fromMm: [1200, 7000], toMm: [1200, 8100] },
    { wallId: eastReturn, fromMm: [7800, 7000], toMm: [7800, 8100] },
  ],
  roomThresholds: [
    { roomId: westRoom, doors: [{ openingId: westDoor, adjoiningRoomId: hall }] },
    { roomId: eastRoom, doors: [{ openingId: eastDoor, adjoiningRoomId: hall }] },
  ],
} satisfies PlanRequirements

function specimen() {
  const basis = createFreeStandingPartitionSpecimen(readGeorgianDesignSnapshot())
  const first: DesignSnapshot['storeys']['FIRST'] = {
    ...basis.storeys.FIRST,
    partitions: [
      { id: corridorWall, from: [1200, 8100], to: [7800, 8100] },
      { id: westReturn, from: [1200, 7000], to: [1200, 8100] },
      { id: eastReturn, from: [7800, 8100], to: [7800, 7000] },
      { id: 'FIRST/bedroom-division', from: [4800, 8100], to: [4800, 10200] },
    ],
    openings: [
      { id: westDoor, hostWallId: corridorWall, kind: 'door', centreMm: 2500, widthMm: 1000, operation: { leaves: 1, hinge: 'low', swing: 'left' } },
      { id: eastDoor, hostWallId: corridorWall, kind: 'door', centreMm: 6100, widthMm: 1000, operation: { leaves: 1, hinge: 'high', swing: 'left' } },
    ],
    rooms: [
      { id: westRoom, label: 'West room', boxes: [{ x: 1200, y: 8100, width: 3600, depth: 2100 }] },
      { id: eastRoom, label: 'East room', boxes: [{ x: 4800, y: 8100, width: 3000, depth: 2100 }] },
      { id: hall, label: 'Hall', boxes: [{ x: 1200, y: 7000, width: 6600, depth: 1100 }] },
    ],
  }
  return replaceFirst(basis, first)
}

function replaceFirst(design: DesignSnapshot, first: DesignSnapshot['storeys']['FIRST']) {
  return admitDesignSnapshot({ ...design, storeys: { ...design.storeys, FIRST: first } })
}

function nativeBundle(design: DesignSnapshot) {
  const run = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'], {
    cwd: new URL('../../', import.meta.url), input: JSON.stringify(design), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  })
  assert.ifError(run.error)
  assert.equal(run.status, 0, run.stderr)
  return JSON.parse(run.stdout)
}

test('candidate requirements bind to the exact plan from the ordinary bundle', async () => {
  const design = specimen()
  const proof = await compileCandidatePlanRequirements(design, requirements)
  const native = nativeBundle(design)
  assert.equal(proof.state, 'geometry-satisfied')
  assert.ok(proof.receipts.every(receipt => receipt.state === 'satisfied'))
  assert.deepEqual(proof.source, native.source)
  assert.deepEqual(proof.plan, native.plans.plans.FIRST)
  assert.deepEqual(proof.withheld, design.coverage)
  assert.equal(native.stairCorrespondence, null)
  assert.equal(native.occupiedServices.status, 'unavailable')
  assert.equal(native.selectedWaterEvent.status, 'unavailable')
})

test('return removal or an unexpected extra threshold withdraws only dependent geometry claims', async () => {
  const design = specimen()
  const first = design.storeys.FIRST
  const clean = await compileCandidatePlanRequirements(design, requirements)
  for (const wallId of [westReturn, eastReturn]) {
    const candidate = replaceFirst(design, { ...first, partitions: first.partitions.filter(wall => wall.id !== wallId) })
    const removed = await compileCandidatePlanRequirements(candidate, requirements)
    assert.equal(removed.state, 'withheld')
    const rejected = removed.receipts.filter(receipt => receipt.state === 'withheld')
    assert.equal(rejected.length, 1)
    assert.deepEqual(rejected[0].result, { wallId, requiredSpanMm: [7000, 8100], status: 'wall-absent', apertureIds: [] })
    assert.deepEqual(removed.receipts.filter(receipt => receipt.state === 'satisfied'),
      clean.receipts.filter(receipt => !('wallId' in receipt.result && receipt.result.wallId === wallId)))
  }
  const candidate = replaceFirst(design, { ...first, openings: [...first.openings,
    { ...first.openings[0], id: 'FIRST/extra-door', centreMm: 4050, widthMm: 750 }] })
  const extra = await compileCandidatePlanRequirements(candidate, requirements)
  assert.equal(extra.state, 'withheld')
  const rejected = extra.receipts.filter(receipt => receipt.state === 'withheld')
  assert.equal(rejected.length, 1)
  assert.equal(rejected[0].code, 'room-thresholds')
  assert.ok('unexpectedDoorIds' in rejected[0].result)
  assert.deepEqual(rejected[0].result.unexpectedDoorIds, ['FIRST/extra-door'])
  assert.deepEqual(extra.receipts.at(-1), clean.receipts.at(-1))
})

test('reintroduced obsolete source and orphan openings fail their distinct checks', async () => {
  const design = specimen()
  const first = design.storeys.FIRST
  const clean = await compileCandidatePlanRequirements(design, requirements)
  const reconstructed = replaceFirst(design, { ...first,
    partitions: [...first.partitions, { id: removedWall, from: [4100, 9000], to: [4100, 10100] }],
    rooms: [...first.rooms, { id: removedRoom, label: 'Obsolete room', boxes: [{ x: 4100, y: 9000, width: 500, depth: 1000 }] }],
    openings: [...first.openings, { ...first.openings[0], id: removedDoor, hostWallId: removedWall, centreMm: 9500, widthMm: 500 }],
  })
  const result = await compileCandidatePlanRequirements(reconstructed, requirements)
  const absence = result.receipts.filter(receipt => receipt.code === 'object-absent')
  assert.equal(absence.length, 3)
  assert.ok(absence.every((receipt, index) => receipt.state === 'withheld' && receipt.premisesDigest !== clean.receipts[index].premisesDigest))
  await assert.rejects(compileCandidatePlanRequirements({ ...reconstructed, storeys: { ...reconstructed.storeys,
    FIRST: { ...reconstructed.storeys.FIRST, partitions: first.partitions },
  } }, requirements), /unknown wall FIRST\/removed-wall/)
  const builtIn = 'FIRST/court-north'
  const envelopeHost = await compileCandidatePlanRequirements(design, { ...requirements, absent: [builtIn] })
  assert.deepEqual(envelopeHost.receipts.filter(receipt => receipt.state === 'withheld').map(receipt => receipt.result), [
    { objectId: builtIn, present: true },
  ])
  const competingId = 'FIRST/overlapping-reservation'
  const overlapping = replaceFirst(design, { ...first, rooms: [...first.rooms,
    { id: competingId, label: 'Overlapping reservation', boxes: [{ x: 2050, y: 8000, width: 400, depth: 500 }] }],
  })
  const conflict = await compileCandidatePlanRequirements(overlapping, requirements)
  const blocked = conflict.receipts.find(receipt => receipt.code === 'room-thresholds' && receipt.state === 'withheld')
  assert.ok(blocked && 'doors' in blocked.result)
  assert.deepEqual(blocked.result.doors[0].competingRoomIds, [competingId])
})

test('a hosted door edit recomputes its dependent proof and undo restores the original input', async () => {
  const design = specimen()
  const state = loadDesignDraft(JSON.stringify({ schema: 'current-design-draft/1', design }), 'requirements-edit')
  const consumers: EditConsumer[] = [
    { id: 'first-plan', kind: 'view', dependsOn: [{ objectId: westDoor, field: 'centreMm' }] },
    { id: 'west-room-threshold', kind: 'evidence', dependsOn: [{ objectId: westDoor, field: 'centreMm' }] },
    { id: 'east-room-threshold', kind: 'evidence', dependsOn: [{ objectId: eastDoor, field: 'centreMm' }] },
  ]
  const shifted = applyDesignEdit(state, { schema: 'current-design-edit/1', units: 'mm', base: editBase(state),
    operations: [{ kind: 'move-opening', level: 'FIRST', openingId: westDoor, hostWallId: corridorWall, centreMm: 2700 }],
  }, consumers)
  assert.equal(shifted.status, 'applied')
  assert.deepEqual(shifted.effects.map(({ consumerId, action }) => [consumerId, action]), [['first-plan', 'recompute'], ['west-room-threshold', 'stale']])
  const original = await compileCandidatePlanRequirements(state.design, requirements)
  const moved = await compileCandidatePlanRequirements(shifted.state.design, requirements)
  assert.equal(moved.state, 'geometry-satisfied')
  assert.notEqual(moved.source.planDigest, original.source.planDigest)
  assert.notDeepEqual(moved.plan, original.plan)
  const changed = ({ result }: typeof moved.receipts[number]) => 'roomId' in result && result.roomId === westRoom
  assert.deepEqual(moved.receipts.filter(receipt => !changed(receipt)), original.receipts.filter(receipt => !changed(receipt)))
  assert.notEqual(moved.receipts.find(changed)?.premisesDigest, original.receipts.find(changed)?.premisesDigest)
  assert.notEqual(moved.receipts.find(changed)?.resultDigest, original.receipts.find(changed)?.resultDigest)
  const reversed = replayDesignEdit(shifted.state, editBase(shifted.state), 'undo', consumers)
  assert.equal(reversed.status, 'applied')
  assert.equal(saveDesignDraft(reversed.state), saveDesignDraft(state))
  assert.deepEqual(await compileCandidatePlanRequirements(reversed.state.design, requirements), original)
})
