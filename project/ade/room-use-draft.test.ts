import assert from 'node:assert/strict'
import test from 'node:test'
import { roomUseIntent } from '../../compiler/reference-house/room-use/intent.js'
import {
  keepRoomUseDraft, readRoomUseDraft, restoreRoomUseDraft, roomUseStorageKey, writeRoomUseDraft,
} from './browser-editor/room-use-draft.js'

const sourceRevision = 'a'.repeat(64)
const changedSource = 'b'.repeat(64)
const study = roomUseIntent(sourceRevision, 'study')
const readingRoom = roomUseIntent(sourceRevision, 'dry-reading-room')

function draftStorage(raw: string | null = null) {
  return {
    getItem(key: string) {
      assert.equal(key, roomUseStorageKey)
      return raw
    },
    setItem(key: string, value: string) {
      assert.equal(key, roomUseStorageKey)
      raw = value
    },
  }
}

test('portable and kept room-use drafts each round-trip only the same intent', () => {
  const portable = writeRoomUseDraft(readingRoom, sourceRevision)
  assert.deepEqual(JSON.parse(portable), readingRoom)
  assert.deepEqual(readRoomUseDraft(portable, sourceRevision), readingRoom)

  const storage = draftStorage()
  const kept = keepRoomUseDraft(storage, null, readRoomUseDraft(portable, sourceRevision), sourceRevision)
  assert.equal(storage.getItem(roomUseStorageKey), kept)
  assert.deepEqual(Object.keys(JSON.parse(kept)), ['schema', 'checkpointId', 'intent'])
  assert.deepEqual(restoreRoomUseDraft(kept, sourceRevision), readingRoom)
  assert.throws(() => readRoomUseDraft(kept, sourceRevision))
  assert.throws(() => restoreRoomUseDraft(portable, sourceRevision))
})

test('invalid, unsupported, and evidence-bearing drafts cannot be read or written', () => {
  const storage = draftStorage()
  const kept = keepRoomUseDraft(storage, null, readingRoom, sourceRevision)
  const checkpoint = JSON.parse(kept)
  const evidence = { status: 'current', roomId: study.roomId }
  for (const forged of [
    { ...readingRoom, evidence },
    { ...readingRoom, schema: 'current-room-use/2' },
    { ...readingRoom, roomId: 'GROUND/G-CLOAK' },
    { ...readingRoom, use: 'bedroom' },
  ]) {
    assert.throws(() => readRoomUseDraft(JSON.stringify(forged), sourceRevision))
    assert.throws(() => restoreRoomUseDraft(JSON.stringify({ ...checkpoint, intent: forged }), sourceRevision))
  }
  const forged = { ...readingRoom, evidence }
  assert.throws(() => writeRoomUseDraft(forged, sourceRevision))
  assert.throws(() => keepRoomUseDraft(storage, kept, forged, sourceRevision))
  assert.equal(storage.getItem(roomUseStorageKey), kept)

  const corrupt = [
    '', '{', 'null', '[]',
    JSON.stringify({ ...checkpoint, evidence }),
    JSON.stringify({ ...checkpoint, checkpointId: 'invalid' }),
  ]
  for (const raw of corrupt) {
    const brokenStorage = draftStorage(raw)
    assert.throws(() => restoreRoomUseDraft(raw, sourceRevision))
    assert.throws(() => keepRoomUseDraft(brokenStorage, raw, study, sourceRevision))
    assert.equal(brokenStorage.getItem(roomUseStorageKey), raw)
  }
})

test('a changed source prevents restoration and cannot be used to overwrite a kept draft', () => {
  const storage = draftStorage()
  const kept = keepRoomUseDraft(storage, null, readingRoom, sourceRevision)
  assert.throws(() => readRoomUseDraft(writeRoomUseDraft(readingRoom, sourceRevision), changedSource))
  assert.throws(() => restoreRoomUseDraft(kept, changedSource))
  assert.throws(() => keepRoomUseDraft(storage, kept, roomUseIntent(changedSource, 'study'), sourceRevision))
  assert.throws(() => keepRoomUseDraft(storage, kept, roomUseIntent(changedSource, 'study'), changedSource))
  assert.equal(storage.getItem(roomUseStorageKey), kept)
})

test('an older tab cannot overwrite a newer checkpoint with the same intent', () => {
  const storage = draftStorage()
  const earlier = keepRoomUseDraft(storage, null, study, sourceRevision)
  const changed = keepRoomUseDraft(storage, earlier, readingRoom, sourceRevision)
  const returned = keepRoomUseDraft(storage, changed, study, sourceRevision)
  assert.deepEqual(restoreRoomUseDraft(returned, sourceRevision), restoreRoomUseDraft(earlier, sourceRevision))
  assert.throws(() => keepRoomUseDraft(storage, earlier, readingRoom, sourceRevision), /kept room-use draft changed/)
  assert.equal(storage.getItem(roomUseStorageKey), returned)
})

test('a failed write propagates the error and leaves the kept checkpoint available', () => {
  const storage = draftStorage()
  const kept = keepRoomUseDraft(storage, null, study, sourceRevision)
  const unavailable = {
    ...storage,
    setItem() { throw new Error('Storage quota exceeded') },
  }
  assert.throws(() => keepRoomUseDraft(unavailable, kept, readingRoom, sourceRevision), /Storage quota exceeded/)
  assert.equal(storage.getItem(roomUseStorageKey), kept)
  assert.deepEqual(restoreRoomUseDraft(kept, sourceRevision), study)
})
