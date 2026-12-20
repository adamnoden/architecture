import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { createNorthCorridorCandidate, northCorridorIds as ids } from '../../project/had/studies/north-corridor/source.js'
import { readNorthCorridorRequirements } from '../../project/had/studies/north-corridor/requirements.js'
import { applyDesignEdit, editBase, loadDesignDraft, replayDesignEdit, saveDesignDraft } from './current-design/edit.js'
import { compileCandidatePlanRequirements } from './current-design/plan-requirements.js'
import type { DesignSnapshot } from './current-design/snapshot.js'

const requirements = readNorthCorridorRequirements()
const compile = (design: unknown) => compileCandidatePlanRequirements(design, requirements)
const candidate = createNorthCorridorCandidate()
const first = candidate.storeys.FIRST
const changedFirst = (changes: Partial<DesignSnapshot['storeys']['FIRST']>) => ({
  ...candidate, storeys: { ...candidate.storeys, FIRST: { ...first, ...changes } },
})

test('the selected corridor holds the exact first-floor inventory, two bedroom entrances and a separate en-suite door', async () => {
  const proof = await compile(candidate)
  const native = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'], {
    cwd: new URL('../../', import.meta.url), input: JSON.stringify(candidate), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  })
  assert.ifError(native.error)
  assert.equal(native.status, 0, native.stderr)
  const bundle = JSON.parse(native.stdout)
  assert.equal(proof.state, 'geometry-satisfied')
  assert.equal(proof.receipts.length, 15)
  assert.deepEqual(proof.source, bundle.source)
  assert.deepEqual(proof.plan, bundle.plans.plans.FIRST)
  const thresholds = proof.receipts.filter(receipt => receipt.code === 'room-thresholds')
  assert.deepEqual(thresholds.map(receipt => [receipt.result.roomId, receipt.result.doors.map(door => [door.openingId, door.apertureMm])]), [
    [ids.bedroom4, [[ids.bedroom4Door, [3225, 4275]]]],
    [ids.principal, [[ids.principalDoor, [8085, 9135]], [ids.enSuiteDoor, [10450, 11350]]]],
    [ids.enSuite, [[ids.enSuiteDoor, [10450, 11350]]]],
  ])
  assert.equal(proof.withheld.structure.state, 'outside-snapshot')
  assert.equal(proof.withheld.roof.state, 'outside-snapshot')
  assert.equal(bundle.stairCorrespondence, null)
})

test('missing, shifted and disconnected privacy spans are withheld on the actual candidate', async () => {
  for (const wallId of [ids.westReturn, ids.eastCap]) {
    const removed = await compile(changedFirst({ partitions: first.partitions.filter(wall => wall.id !== wallId) }))
    assert.deepEqual(removed.receipts.filter(receipt => receipt.state === 'withheld').map(receipt => receipt.result), [
      { wallId, requiredSpanMm: [8230, 9205], status: 'wall-absent', apertureIds: [] },
    ])
  }
  const shortened = await compile(changedFirst({ partitions: first.partitions.map(wall => wall.id === ids.westReturn
    ? { ...wall, from: [wall.from[0], wall.from[1] + 100] } : wall) }))
  assert.deepEqual(shortened.receipts.filter(receipt => receipt.state === 'withheld').map(receipt => receipt.result), [
    { wallId: ids.westReturn, requiredSpanMm: [8230, 9205], status: 'span-not-covered', apertureIds: [] },
  ])
  const wallShifted = await compile(changedFirst({ partitions: first.partitions.map(wall => wall.id === ids.wall
    ? { ...wall, from: [wall.from[0], wall.from[1] + 10], to: [wall.to[0], wall.to[1] + 10] } : wall) }))
  assert.deepEqual(wallShifted.receipts.flatMap(receipt => receipt.code === 'closed-wall-span' && receipt.state === 'withheld'
    ? [[receipt.result.wallId, receipt.result.status]] : []), [
    [ids.westReturn, 'join-not-established'], [ids.eastCap, 'join-not-established'], [ids.wall, 'span-not-covered'], [ids.rearDivider, 'join-not-established'],
  ])
  const noDivider = await compile(changedFirst({ partitions: first.partitions.filter(wall => wall.id !== ids.rearDivider) }))
  assert.deepEqual(noDivider.receipts.filter(receipt => receipt.state === 'withheld').map(receipt => receipt.result), [
    { wallId: ids.rearDivider, requiredSpanMm: [9205, 12000], status: 'wall-absent', apertureIds: [] },
  ])
})

test('an additional window in the hall wall withdraws privacy with the correct bedroom door count', async () => {
  const windowId = 'FIRST/unexpected-hall-window'
  const candidate = changedFirst({ openings: [...first.openings, {
    id: windowId, hostWallId: ids.wall, kind: 'window', centreMm: 4500, widthMm: 300,
  }] })
  const proof = await compile(candidate)
  assert.equal(proof.state, 'withheld')
  assert.deepEqual(proof.receipts.filter(receipt => receipt.state === 'withheld').map(receipt => receipt.result), [
    { wallId: ids.wall, requiredSpanMm: [2732.5, 9220], status: 'opening-in-span', apertureIds: [windowId] },
  ])
})

test('extra and renamed thresholds and substitute rooms cannot inherit the selected plan proof', async () => {
  const bedroomDoor = first.openings.find(opening => opening.id === ids.bedroom4Door)
  assert.ok(bedroomDoor)
  const extraDoor = 'FIRST/through-bedroom-door'
  const extra = await compile(changedFirst({ openings: [...first.openings, {
    ...bedroomDoor, id: extraDoor, hostWallId: ids.rearDivider, centreMm: 10500, widthMm: 825,
  }] }))
  assert.deepEqual(extra.receipts.flatMap(receipt => receipt.code === 'room-thresholds' && receipt.state === 'withheld'
    ? [[receipt.result.roomId, receipt.result.unexpectedDoorIds]] : []), [[ids.bedroom4, [extraDoor]], [ids.principal, [extraDoor]]])

  const substituteDoor = 'FIRST/relabelled-bed4-door'
  const renamed = await compile(changedFirst({ openings: first.openings.map(opening => opening.id === ids.bedroom4Door
    ? { ...opening, id: substituteDoor } : opening) }))
  assert.deepEqual(renamed.receipts.flatMap(receipt => receipt.code === 'room-thresholds' && receipt.state === 'withheld'
    ? [[receipt.result.roomId, receipt.result.unexpectedDoorIds]] : []), [[ids.bedroom4, [substituteDoor]]])

  const substituteRoom = 'FIRST/private-closet'
  const reintroduced = await compile(changedFirst({ rooms: [...first.rooms, { id: substituteRoom, label: 'Private closet',
    boxes: [{ x: 6150, y: 9400, width: 400, depth: 350 }],
  }] }))
  assert.deepEqual(reintroduced.receipts.flatMap(receipt => receipt.state === 'withheld' ? [receipt.result] : []), [
    { unexpected: [substituteRoom], missing: [] },
  ])
})

test('door replay withdraws an outdated local receipt and undo restores its exact plan and results', async () => {
  const state = loadDesignDraft(JSON.stringify({ schema: 'current-design-draft/1', design: candidate }), 'north-corridor-replay')
  const moved = applyDesignEdit(state, { schema: 'current-design-edit/1', units: 'mm', base: editBase(state),
    operations: [{ kind: 'move-opening', level: 'FIRST', openingId: ids.bedroom4Door, hostWallId: ids.wall, centreMm: 3850 }],
  }, [{ id: 'bedroom-4-threshold', kind: 'evidence', dependsOn: [{ objectId: ids.bedroom4Door, field: 'centreMm' }] }])
  assert.equal(moved.status, 'applied')
  assert.deepEqual(moved.effects.map(effect => [effect.consumerId, effect.action]), [['bedroom-4-threshold', 'stale']])
  const original = await compile(state.design)
  const shifted = await compile(moved.state.design)
  assert.equal(shifted.state, 'geometry-satisfied')
  assert.notEqual(shifted.source.planDigest, original.source.planDigest)
  const dependent = (receipt: typeof original.receipts[number]) => receipt.code === 'room-thresholds' && receipt.result.roomId === ids.bedroom4
  assert.notEqual(shifted.receipts.find(dependent)?.premisesDigest, original.receipts.find(dependent)?.premisesDigest)
  assert.deepEqual(shifted.receipts.filter(receipt => !dependent(receipt)), original.receipts.filter(receipt => !dependent(receipt)))
  const undo = replayDesignEdit(moved.state, editBase(moved.state), 'undo', [])
  assert.equal(undo.status, 'applied')
  assert.equal(saveDesignDraft(undo.state), saveDesignDraft(state))
  assert.deepEqual(await compile(undo.state.design), original)
})
