import assert from 'node:assert/strict'
import test from 'node:test'
import { persistLockedRoomUseDraft } from './browser-editor/room-use-draft-lock.js'
import { persistRoomUseCheckpoint, roomUseStorageKey } from './browser-editor/room-use-draft.js'

test('lock acquisition failure leaves the checkpoint untouched; retry rechecks the review under the lock', async () => {
  const revision = 'a'.repeat(64)
  let raw: string | null = null
  let writes = 0
  let reads = 0
  const storage = { getItem() { reads++; return raw }, setItem(_key: string, value: string) { raw = value; writes++ } }
  const kept = persistRoomUseCheckpoint(storage, null, { kind: 'reset' }, revision)
  reads = writes = 0
  let reviews = 0
  let current = true
  const basis = () => { reviews++; return current }
  const denied = new Error('Web Lock unavailable')
  await assert.rejects(persistLockedRoomUseDraft(async key => {
    assert.equal(key, roomUseStorageKey)
    throw denied
  }, storage, kept.raw, { kind: 'reset' }, revision, basis), error => error === denied)
  assert.deepEqual([reads, writes, reviews, raw], [0, 0, 0, kept.raw])

  await assert.rejects(persistLockedRoomUseDraft(async (_key, run) => {
    current = false
    return run()
  }, storage, kept.raw, { kind: 'reset' }, revision, basis), /changed while waiting/)
  assert.deepEqual([reads, writes, reviews, raw], [0, 0, 1, kept.raw])

  current = true
  const retry = await persistLockedRoomUseDraft(async (key, run) => {
    assert.equal(key, roomUseStorageKey)
    return run()
  }, storage, kept.raw, { kind: 'reset' }, revision, basis)
  assert.deepEqual([reads, writes, reviews, raw], [1, 1, 2, retry.raw])
  assert.notEqual(retry.raw, kept.raw)
})
