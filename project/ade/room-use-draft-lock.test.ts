import assert from 'node:assert/strict'
import test from 'node:test'
import { roomUseIntent } from '../../compiler/reference-house/room-use/intent.js'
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

const revision = 'a'.repeat(64)
const reading = roomUseIntent(revision, 'dry-reading-room')

function queued() {
  let raw: string | null = null
  let writes = 0
  const storage = {
    getItem() { return raw },
    setItem(_key: string, value: string) { raw = value; writes++ },
  }
  const retained = persistRoomUseCheckpoint(storage, null, { kind: 'keep', intent: reading }, revision)
  const undone = persistRoomUseCheckpoint(storage, retained.raw, { kind: 'undo' }, revision)
  writes = 0
  const action = { kind: 'keep' as const, intent: { ...reading } }
  let grant!: () => void
  const wait = new Promise<void>(resolve => { grant = resolve })
  const pending = persistLockedRoomUseDraft(async (key, run) => {
    assert.equal(key, roomUseStorageKey)
    await wait
    return run()
  }, storage, undone.raw, action, revision, () => true)
  return { action, pending, grant, storage, retained: undone, writes: () => writes }
}

test('a queued Keep retains the reviewed use even when its caller edits the nested intent', async () => {
  const q = queued()
  q.action.intent.use = 'study'
  q.grant()
  assert.deepEqual((await q.pending).view.intent, reading)
  assert.equal(q.writes(), 1)
})

test('a queued Keep cannot turn into Reset while the same review and checkpoint remain current', async () => {
  const q = queued()
  Object.assign(q.action, { kind: 'reset' })
  q.grant()
  const kept = await q.pending
  assert.deepEqual(kept.view.intent, reading)
  assert.equal(kept.view.canUndo, true)
  assert.equal(q.writes(), 1)
})

test('a queued snapshot remains subject to exact raw comparison after grant', async () => {
  const q = queued()
  const winner = persistRoomUseCheckpoint(q.storage, q.retained.raw, { kind: 'keep', intent: reading }, revision)
  q.grant()
  await assert.rejects(q.pending, /changed. Restore/)
  assert.equal(q.storage.getItem(), winner.raw)
  assert.equal(q.writes(), 1)
})

test('unknown actions and stale intents reject by Promise before requesting a lock', async () => {
  let requests = 0
  const storage = { getItem: () => null, setItem: () => assert.fail('unexpected write') }
  for (const action of [{ kind: 'other' } as never, { kind: 'keep' as const, intent: { ...reading, sourceRevision: 'b'.repeat(64) } }]) {
    const result = persistLockedRoomUseDraft(async (_key, run) => {
      requests++
      return run()
    }, storage, null, action, revision, () => true)
    await assert.rejects(result, /Unknown room-use draft action|stale or invalid/)
  }
  assert.equal(requests, 0)
})

test('history actions read the discriminant once and never inspect an intent', async () => {
  const q = queued()
  q.grant()
  const kept = await q.pending
  let reads = 0
  const action = {
    get kind() { return ++reads === 1 ? 'undo' as const : 'reset' as const },
    get intent(): never { throw new Error('history does not need an intent') },
  }
  const undone = await persistLockedRoomUseDraft(async (_key, run) => run(), q.storage, kept.raw, action, revision, () => true)
  assert.equal(reads, 1)
  assert.equal(undone.view.canRedo, true)
})
