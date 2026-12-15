import assert from 'node:assert/strict'
import test from 'node:test'
import { roomUseIntent, type RoomUseIntent } from '../../compiler/reference-house/room-use/intent.js'
import {
  persistRoomUseCheckpoint, readRoomUseCheckpoint, readRoomUseDraft, roomUseStorageKey, writeRoomUseDraft,
  type RoomUseDraftAction,
} from './browser-editor/room-use-draft.js'

const source = 'a'.repeat(64)
const other = 'b'.repeat(64)
const study = roomUseIntent(source, 'study')
const reading = roomUseIntent(source, 'dry-reading-room')
const keep = (intent: RoomUseIntent) => ({ kind: 'keep', intent } as const)
const undo = { kind: 'undo' } as const
const redo = { kind: 'redo' } as const
const reset = { kind: 'reset' } as const
const empty = { intent: null, canUndo: false, canRedo: false, canReset: false }
const legacy = JSON.stringify({ schema: 'ade-room-use-checkpoint/1', checkpointId: crypto.randomUUID(), intent: reading })

function draftStorage(raw: string | null = null) {
  const writes: string[] = []
  const storage = {
    writes,
    getItem(key: string) {
      assert.equal(key, roomUseStorageKey)
      return raw
    },
    setItem(key: string, value: string) {
      assert.equal(key, roomUseStorageKey)
      writes.push(value)
      raw = value
    },
    act(action: RoomUseDraftAction, expected = raw) {
      return persistRoomUseCheckpoint(storage, expected, action, source)
    },
    reload() {
      return readRoomUseCheckpoint(raw, source)
    },
  }
  return storage
}

test('a portable file carries only one admitted intent, independent of local history', () => {
  const tab = draftStorage()
  tab.act(keep(study))
  tab.act(keep(reading))
  const local = tab.act(undo)
  const portable = writeRoomUseDraft(local.view.intent!, source)
  assert.deepEqual(JSON.parse(portable), study)
  assert.deepEqual(readRoomUseDraft(portable, source), study)
  assert.equal(tab.getItem(roomUseStorageKey), local.raw)
  assert.throws(() => readRoomUseDraft(local.raw, source))
  assert.throws(() => readRoomUseDraft(legacy, source))
  for (const broken of ['', '{', 'null', '[]', '{}']) assert.throws(() => readRoomUseDraft(broken, source))
  assert.throws(() => readRoomUseCheckpoint(portable, source))
  assert.throws(() => readRoomUseDraft(portable, other))
  assert.throws(() => writeRoomUseDraft(study, other))
  for (const extra of [
    { evidence: { status: 'current' } }, { schema: 'current-room-use/2' },
    { roomId: 'GROUND/G-CLOAK' }, { use: 'bedroom' }, { timeline: [study] },
  ]) {
    const forged = { ...reading, ...extra } as RoomUseIntent
    assert.throws(() => readRoomUseDraft(JSON.stringify(forged), source))
    assert.throws(() => writeRoomUseDraft(forged, source))
    assert.throws(() => tab.act(keep(forged)))
  }
  assert.equal(tab.writes.length, 3)
})

test('undo and redo survive reload, distinguish kept Study and truncate a branch only on Keep', () => {
  const tab = draftStorage()
  assert.deepEqual(tab.reload(), empty)
  assert.throws(() => tab.act(undo))
  assert.throws(() => tab.act(redo))
  const first = tab.act(keep(reading))
  assert.deepEqual(first.view, { intent: reading, canUndo: true, canRedo: false, canReset: true })
  assert.throws(() => tab.act(keep(reading)))
  tab.act(undo)
  assert.deepEqual(tab.reload(), { ...empty, canRedo: true, canReset: true })
  const again = tab.act(redo)
  assert.deepEqual(tab.reload(), first.view)
  assert.notEqual(again.raw, first.raw)
  tab.act(keep(study))
  tab.act(keep(reading))
  tab.act(undo)
  tab.act(undo)
  assert.deepEqual(tab.reload(), { ...first.view, canRedo: true })
  const branch = tab.act(keep(study))
  assert.deepEqual(tab.reload(), { ...first.view, intent: study })
  assert.deepEqual(JSON.parse(branch.raw).timeline, [null, reading, study])
  assert.throws(() => tab.act(redo))
  assert.equal(tab.writes.length, 8)
  assert.equal(new Set(tab.writes.map(s => JSON.parse(s).checkpointId)).size, 8)
  assert.deepEqual(tab.act(undo).view.intent, reading)
})

test('legacy checkpoints remain byte-identical on read and migrate without an invented Undo', () => {
  const tab = draftStorage(legacy)
  assert.deepEqual(tab.reload(), { ...empty, intent: reading, canReset: true })
  assert.throws(() => tab.act(undo))
  assert.throws(() => tab.act(redo))
  assert.equal(tab.writes.length, 0)
  const migrated = tab.act(keep(study))
  assert.equal(JSON.parse(migrated.raw).schema, 'ade-room-use-checkpoint/2')
  assert.deepEqual(JSON.parse(migrated.raw).timeline, [reading, study])
  assert.deepEqual(tab.act(undo).view, { intent: reading, canUndo: false, canRedo: true, canReset: true })
  assert.throws(() => tab.act(undo))
})

test('every stale tab operation refuses ABA, including null to Keep to Reset', () => {
  const tab = draftStorage()
  const first = tab.act(keep(reading))
  tab.act(keep(study))
  const returned = tab.act(undo)
  assert.deepEqual(returned.view.intent, first.view.intent)
  for (const action of [keep(study), undo, redo, reset]) {
    assert.throws(() => tab.act(action, first.raw), /kept room-use draft changed/)
  }
  assert.equal(tab.getItem(roomUseStorageKey), returned.raw)
  tab.act(undo)
  assert.equal(tab.reload().canRedo, true)
  const cleared = tab.act(reset)
  assert.deepEqual(tab.reload(), empty)
  assert.deepEqual(JSON.parse(cleared.raw).timeline, [null])
  assert.throws(() => tab.act(keep(reading), null), /kept room-use draft changed/)
  assert.throws(() => tab.act(redo))
  tab.act(keep(study))
  const clearedAgain = tab.act(reset)
  assert.notEqual(clearedAgain.raw, cleared.raw)
  assert.throws(() => tab.act(reset, cleared.raw), /kept room-use draft changed/)
  assert.equal(tab.writes.length, 7)
})

test('escaped duplicates in files, legacy envelopes and hidden redo entries cannot win by appearing last', () => {
  const portable = writeRoomUseDraft(reading, source)
  const escaped = portable.replace('"use"', '"us\\u0065"')
  assert.deepEqual(readRoomUseDraft(escaped, source), reading)
  const duplicate = '{"use":"bedroom",' + escaped.slice(1)
  for (const raw of [duplicate, '{"roomId":"GROUND/G-CLOAK","sourceRevision":"' + other + '",' + portable.slice(1)]) {
    assert.throws(() => readRoomUseDraft(raw, source), /duplicate fields/)
  }
  const tab = draftStorage()
  tab.act(keep(reading))
  const raw = tab.act(undo).raw
  for (const bad of [
    legacy.replace(portable, duplicate), '{"int\\u0065nt":{},' + legacy.slice(1),
    raw.replace(portable, duplicate), '{"curs\\u006fr":1,' + raw.slice(1),
  ]) {
    const broken = draftStorage(bad)
    assert.throws(() => broken.reload(), /duplicate fields/)
    assert.throws(() => broken.act(keep(study)), /duplicate fields/)
    assert.equal(broken.writes.length, 0)
  }
})

test('only explicit Reset of exactly observed invalid local data can recover the current source', () => {
  const tab = draftStorage()
  tab.act(keep(reading))
  const valid = JSON.parse(tab.act(undo).raw)
  const invalid = [
    '', '{', 'null', '[]', legacy.replace(source, other),
    ...[
      { extra: true }, { checkpointId: 'invalid' }, { sourceRevision: other }, { timeline: [] },
      { cursor: -1 }, { cursor: 2 }, { cursor: .5 }, { cursor: '0' },
      { timeline: [reading, null] }, { timeline: [study, study] },
      { timeline: [null, { ...reading, evidence: {} }] },
      { timeline: [null, roomUseIntent(other, 'study')] },
      { timeline: [roomUseIntent(other, 'study'), reading], cursor: 1 },
    ].map(patch => JSON.stringify({ ...valid, ...patch })),
  ]
  for (const raw of invalid) {
    const broken = draftStorage(raw)
    assert.throws(() => broken.reload())
    for (const action of [keep(study), undo, redo]) assert.throws(() => broken.act(action))
    assert.throws(() => broken.act(reset, raw + ' '), /kept room-use draft changed/)
    assert.throws(() => persistRoomUseCheckpoint(broken, raw, reset, ''))
    assert.equal(broken.writes.length, 0)
    assert.equal(broken.getItem(roomUseStorageKey), raw)
    const recovered = broken.act(reset)
    assert.deepEqual(broken.reload(), empty)
    assert.equal(broken.writes.length, 1)
    assert.throws(() => readRoomUseCheckpoint(recovered.raw, other))
    assert.throws(() => broken.act(reset, raw), /kept room-use draft changed/)
  }
})

test('storage failure cannot advance the checkpoint or bypass comparison during recovery', () => {
  const tab = draftStorage()
  const kept = tab.act(keep(reading))
  for (const action of [keep(study), undo, reset]) {
    const denied = { ...tab, getItem(): never { throw new Error('Storage denied') } }
    const full = { ...tab, setItem(): never { throw new Error('Storage quota exceeded') } }
    assert.throws(() => persistRoomUseCheckpoint(denied, kept.raw, action, source), /Storage denied/)
    assert.throws(() => persistRoomUseCheckpoint(full, kept.raw, action, source), /Storage quota exceeded/)
  }
  assert.equal(tab.writes.length, 1)
  assert.deepEqual(tab.reload(), kept.view)
  const damaged = draftStorage('{')
  const full = { ...damaged, setItem(): never { throw new Error('Storage quota exceeded') } }
  assert.throws(() => persistRoomUseCheckpoint(full, '{', reset, source), /Storage quota exceeded/)
  assert.equal(damaged.getItem(roomUseStorageKey), '{')
})
