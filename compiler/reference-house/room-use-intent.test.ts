import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256SemanticFingerprint } from '../core/identity.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { admitRoomUseIntent, cloakRoomId, compileRoomUseSchedule, roomUseIntent, roomUseReservations, studyRoomId } from './room-use/intent.js'

// The native adapter owns the complete evidence revision. These are two distinct caller revisions.
const plan = readGeorgianDesignSnapshot()
const reservations = roomUseReservations(plan)
const revision = sha256SemanticFingerprint({ plan, reservations, comparison: 1 })
const basis = { sourceRevision: revision, reservations }
const later = sha256SemanticFingerprint({ plan, reservations, comparison: 2 })
const reading = roomUseIntent(revision, 'dry-reading-room')

test('a dry reading use preserves the two-part Study reservation and the separate Cloak', () => {
  const before = structuredClone(basis)
  const original = compileRoomUseSchedule(basis, roomUseIntent(revision, 'study'))
  const edited = compileRoomUseSchedule(basis, JSON.parse(JSON.stringify(reading)))
  assert.equal(original.study.id, 'GROUND/G-STUDY')
  assert.equal(original.study.label, 'Study')
  assert.equal(original.study.use, 'study')
  assert.equal(original.study.boxes.length, 2)
  assert.equal(original.study.nominalAreaM2, 10.69)
  assert.equal(original.cloak.id, 'GROUND/G-CLOAK')
  assert.equal(original.cloak.label, 'Cloak')
  assert.equal(original.cloak.nominalAreaM2, 2.03)
  assert.deepEqual(edited, { intent: reading, study: { ...original.study, use: 'dry-reading-room', label: 'Reading room' }, cloak: original.cloak })
  assert.deepEqual(basis, before)
  assert.notEqual(edited.study.boxes, basis.reservations.study.boxes)
})

test('the portable intent cannot retarget a neighbour, smuggle another edit or reuse a stale source', () => {
  for (const patch of [
    { schema: 'current-room-use/2' }, { roomId: cloakRoomId }, { roomId: 'FIRST/G-STUDY' },
    { use: 'bathroom' }, { use: 'Reading room' }, { use: null }, { sourceRevision: later },
    { label: 'Reading room' }, { boxes: [] }, { door: 2800 }, { ceiling: 2400 }, { services: [] },
  ]) assert.throws(() => compileRoomUseSchedule(basis, { ...reading, ...patch }), TypeError)
  assert.throws(() => compileRoomUseSchedule({ ...basis, sourceRevision: later }, reading), /revision/)
  assert.throws(() => roomUseIntent('', 'study'), /revision/)
  for (const input of [null, [], {}, { ...reading, use: undefined }, { ...reading, roomId: undefined }]) {
    assert.throws(() => admitRoomUseIntent(input, revision), TypeError)
  }
})

test('missing, duplicate or overlapping reservations cannot produce a room-use schedule', () => {
  const ground = plan.storeys.GROUND
  const study = ground.rooms.find(room => room.id === studyRoomId)!
  const evaluate = (rooms: typeof ground.rooms) => roomUseReservations({
    ...plan, storeys: { ...plan.storeys, GROUND: { ...ground, rooms } },
  })
  for (const id of [studyRoomId, cloakRoomId]) {
    assert.throws(() => evaluate(ground.rooms.filter(room => room.id !== id)), /Missing room/)
  }
  assert.throws(() => evaluate([...ground.rooms, study]), /duplicate/)
  assert.throws(() => evaluate(ground.rooms.map(room =>
    room.id === cloakRoomId ? { ...room, boxes: study.boxes } : room)), /overlap/)
  assert.throws(() => roomUseReservations({
    ...plan, source: { kind: 'contrast-specimen', id: 'SPECIMEN-OTHER', state: 'candidate' },
  }), /accepted Georgian/)
})
