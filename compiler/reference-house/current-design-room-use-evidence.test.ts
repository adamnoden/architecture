import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { sha256SemanticFingerprint as digest } from '../core/identity.js'
import { readEngineeringDocumentIdentity } from './current-design/engineering-document.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareRoomUseComparison } from './room-use/comparison.js'
import { compileRoomUseEvidence, isCurrentRoomUseEvidence } from './room-use/evidence.js'
import { compileRoomUseSchedule, roomUseIntent, studyRoomId } from './room-use/intent.js'

const design = readGeorgianDesignSnapshot()
const basis = await prepareRoomUseComparison(design)
const study = roomUseIntent(basis.sourceRevision, 'study')
const reading = roomUseIntent(basis.sourceRevision, 'dry-reading-room')
const before = compileRoomUseEvidence(basis, study)
const after = compileRoomUseEvidence(basis, reading)
const stages = ['studyRoomKit', 'studyLighting', 'studyLightingLining', 'occupiedServices'] as const

test('native room-use comparison replays saved Study work and separately bound occupied services', () => {
  const saved = JSON.parse(readFileSync(new URL('../../project/ccr/studies/working-house-comparison.json', import.meta.url), 'utf8'))
  const identity = readEngineeringDocumentIdentity(saved)
  assert.equal(basis.documentDigest, identity.digest)
  assert.equal(basis.sourceBindingsDigest, identity.sourceBindingsDigest)
  assert.equal(basis.acceptedPlanDigest, digest(design))
  assert.equal(basis.studyRoomKit.movingFaces, 99)
  assert.deepEqual(basis.studyRoomKit.occupiedIds, ['study-desk', 'study-chair', 'service-emitter-study-W'])
  assert.equal(basis.studyLighting.state, 'DEVELOPMENT_COMPARISON')
  assert.equal(basis.studyLighting.arrangements.length, 4)
  assert.equal(basis.studyLightingLining.state, 'computed-unadopted-comparison')
  assert.equal(basis.studyLightingLining.failedStraightPhases, 11)
  assert.equal(basis.studyLightingLining.totalStraightPhases, 81)
  assert.deepEqual(basis.occupiedServices.emitters, ['study-W'])
  assert.equal(basis.occupiedServices.nominalApplicability, 'withheld-for-source-correspondence')
  assert.equal(basis.occupiedServices.bindingDigest, saved.bindings.disciplines['had-occupied-services'])
  assert.deepEqual(before.rows.map(row => row.id), stages)
  assert.equal(before.rows.find(row => row.id === 'occupiedServices')?.nativeState, 'withheld-for-source-correspondence')
  for (const row of before.rows) {
    assert.equal(row.state, 'comparison-only')
    assert.equal(row.comparisonDigest, basis[row.id].digest)
  }
})

test('a dry reading room withdraws every Study receipt while preserving the nominal plan and Cloak', () => {
  const a = compileRoomUseSchedule(basis, study)
  const b = compileRoomUseSchedule(basis, reading)
  assert.equal(a.study.use, 'study')
  assert.equal(b.study.use, 'dry-reading-room')
  assert.deepEqual(a.study.boxes, b.study.boxes)
  assert.deepEqual(a.cloak, b.cloak)
  assert.deepEqual(design, readGeorgianDesignSnapshot())
  assert.deepEqual(after.diagnostics.map(d => d.affectedOutput), stages)
  assert.ok(after.diagnostics.every(d => d.objectId === studyRoomId && d.field === 'use'))
  assert.ok(after.rows.every(row => row.state === 'withdrawn' && !('comparisonDigest' in row) && !('nativeState' in row)))
  assert.deepEqual(compileRoomUseEvidence(JSON.parse(JSON.stringify(basis)), JSON.parse(JSON.stringify(reading))), after)
  assert.deepEqual(compileRoomUseEvidence(basis, study), before)
})

test('stale source, wrong plan, carried results and relabelled receipts fail closed', async () => {
  assert.equal(isCurrentRoomUseEvidence(basis, reading, after), true)
  assert.equal(isCurrentRoomUseEvidence(basis, reading, before), false)
  assert.equal(isCurrentRoomUseEvidence(basis, reading, { ...before, intent: reading }), false)
  for (const row of before.rows) {
    const rows = after.rows.map(item => item.id === row.id ? { ...item, comparisonDigest: row.comparisonDigest } : item)
    assert.equal(isCurrentRoomUseEvidence(basis, reading, { ...after, rows }), false)
    assert.throws(() => compileRoomUseEvidence(basis, { ...reading, [row.id]: row }))
  }
  const { sourceRevision, ...projection } = basis
  assert.equal(sourceRevision, digest(projection))
  const changed = { ...projection, occupiedServices: { ...basis.occupiedServices, bindingDigest: '0'.repeat(64) } }
  const stale = { ...changed, sourceRevision: digest(changed) }
  assert.throws(() => compileRoomUseEvidence(stale, reading), /stale/)
  assert.equal(isCurrentRoomUseEvidence(stale, reading, after), false)
  const changedPlan = JSON.parse(JSON.stringify(design))
  const studyRoom = changedPlan.storeys.GROUND.rooms.find((room: { id: string }) => room.id === studyRoomId)
  studyRoom.boxes[0].width -= 10
  await assert.rejects(prepareRoomUseComparison(changedPlan), /differs from the current Georgian layout/)
})
