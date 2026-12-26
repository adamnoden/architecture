import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { editBase, saveDesignDraft } from '../../../compiler/reference-house/current-design/edit.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import {
  applyJoinedWallDraftTransaction, createJoinedWallBasis, createJoinedWallDraft, joinedWallMoveRequest,
  JOINED_WALL_STORAGE_KEY, persistLockedJoinedWallDraft, readJoinedWallCheckpoint, replayJoinedWallDraft,
  restoreJoinedWallDraft, serializeJoinedWallDraft, type JoinedWallDraft, type JoinedWallDraftResult,
} from './persistent-joined-wall-contract.js'
const accepted = readGeorgianDesignSnapshot()
const basis = createJoinedWallBasis(accepted, createHash('sha256').update(JSON.stringify(accepted)).digest('hex'))
const initial = () => createJoinedWallDraft(basis, 'joined-persist-fixture-session', 'SPECIMEN-ADE-JOINED-WALL-PERSIST-FIXTURE')
function applied(result: JoinedWallDraftResult) {
  assert.equal(result.status, 'applied')
  return result.draft
}
const move = (d: JoinedWallDraft, y: number) => applied(applyJoinedWallDraftTransaction(d, joinedWallMoveRequest(d, y)))
const history = (d: JoinedWallDraft, direction: 'undo'|'redo') => applied(replayJoinedWallDraft(d, editBase(d.editor), direction))

function fixtureStorage(existing: string | null = null) {
  const data = new Map<string, string>([['ovid-room-use-draft/1', 'unrelated']])
  if (existing !== null) data.set(JOINED_WALL_STORAGE_KEY,existing)
  let locks=0, writes=0
  const storage = {
    getItem: (k:string) => data.get(k) ?? null,
    setItem: (k:string,v:string) => { writes++; data.set(k,v) },
  }
  type Commit = Awaited<ReturnType<typeof persistLockedJoinedWallDraft>>
  const exclusive = async (key:string, run:()=>Commit) => {
    assert.equal(key,JOINED_WALL_STORAGE_KEY)
    locks++
    return run()
  }
  return { storage, exclusive, observations: () => ({
    locks,writes,unchanged:storage.getItem(JOINED_WALL_STORAGE_KEY)===existing,
    neighbor:storage.getItem('ovid-room-use-draft/1'),
  }) }
}

/** Fixture keeps the current document and portable intent intact while
 * altering a historical compiler record, independently of storage. */
function inconsistentHistory(draft: JoinedWallDraft, family: 'undo'|'redo') {
  const cloned = structuredClone(draft)
  const entry = cloned.editor[family][0]
  assert.ok(entry)
  const historical = structuredClone(family === 'undo' ? entry.before : entry.after)
  const room = historical.storeys.GROUND.rooms.find(item=>item.id==='GROUND/G-STUDY')
  assert.ok(room)
  Object.assign(room,{label:'Inconsistent historical fixture'})
  Object.assign(entry,family === 'undo' ? {before:historical} : {after:historical})
  assert.equal(serializeJoinedWallDraft(cloned),serializeJoinedWallDraft(draft))
  assert.notDeepEqual(cloned.editor[family],draft.editor[family])
  return cloned
}
async function assertRefusedBeforeLock(draft: JoinedWallDraft) {
  const existing='fixture checkpoint bytes (retained unchanged)'
  const fake=fixtureStorage(existing)
  let rejected=false
  try {
    await persistLockedJoinedWallDraft(fake.exclusive,fake.storage,existing,draft,()=>true)
  } catch (error) {
    assert.ok(error instanceof Error && error.message.length>0)
    rejected=true
  }
  assert.deepEqual({rejected,...fake.observations()},{
    rejected:true,locks:0,writes:0,unchanged:true,neighbor:'unrelated',
  })
}

test('persistence rejects inconsistent in-memory Undo record before lock or storage write',async()=>{
  const draft=move(initial(),1300)
  const inconsistent=inconsistentHistory(draft,'undo')
  const cold=restoreJoinedWallDraft(serializeJoinedWallDraft(inconsistent),basis)
  assert.deepEqual(cold.editor.undo,draft.editor.undo,'Portable document itself reconstructs legitimate history')
  await assertRefusedBeforeLock(inconsistent)
})

test('persistence rejects inconsistent in-memory Redo record before lock or storage write',async()=>{
  const draft=history(move(initial(),1300),'undo')
  const inconsistent=inconsistentHistory(draft,'redo')
  const cold=restoreJoinedWallDraft(serializeJoinedWallDraft(inconsistent),basis)
  assert.deepEqual(cold.editor.redo,draft.editor.redo,'Portable redo suffix itself reconstructs cold')
  await assertRefusedBeforeLock(inconsistent)
})

test('persistence rejects inconsistent historical change/effect records even when document records match',async()=>{
  const draft=move(initial(),1300)
  const inconsistent=structuredClone(draft)
  Object.assign(inconsistent.editor.undo[0],{changes:[]})
  assert.equal(serializeJoinedWallDraft(inconsistent),serializeJoinedWallDraft(draft))
  await assertRefusedBeforeLock(inconsistent)
})

test('rejects inconsistent live session/revision metadata without altering the checkpoint',async()=>{
  const draft=history(move(initial(),1300),'undo')
  assert.equal(draft.editor.revision,2)
  for (const patch of [
    {revision:-1},{revision:0},{revision:1},{revision:3},{revision:2.5},
    {revision:NaN},{revision:Number.MAX_SAFE_INTEGER+1},{sessionId:''},{sessionId:'   '},{sessionId:42},
  ]) {
    const inconsistent=structuredClone(draft)
    Object.assign(inconsistent.editor,patch)
    assert.equal(serializeJoinedWallDraft(inconsistent),serializeJoinedWallDraft(draft))
    await assertRefusedBeforeLock(inconsistent)
  }
  const empty=initial()
  Object.assign(empty.editor,{revision:2})
  await assertRefusedBeforeLock(empty)
})

test('valid repeated Undo/Redo checkpoint preserves live base, while cold reload gets fresh session',async()=>{
  const firstMove=move(initial(),1300)
  const earlier=history(firstMove,'undo')
  const staleRequest=joinedWallMoveRequest(earlier,1400)
  const live=history(history(earlier,'redo'),'undo')
  assert.equal(live.editor.revision,4)
  assert.equal(live.cursor,0)
  const fake=fixtureStorage()
  const kept=await persistLockedJoinedWallDraft(fake.exclusive,fake.storage,null,live,()=>true)
  assert.deepEqual(editBase(kept.draft.editor),editBase(live.editor))
  assert.deepEqual(kept.draft.editor,live.editor)
  assert.equal(JSON.parse(kept.raw).draft,serializeJoinedWallDraft(live))
  assert.deepEqual(fake.observations(),{locks:1,writes:1,unchanged:false,neighbor:'unrelated'})
  const stale=applyJoinedWallDraftTransaction(kept.draft,staleRequest)
  assert.equal(stale.status,'rejected')
  assert.equal(stale.diagnostic.code,'stale-base')
  const cold=readJoinedWallCheckpoint(kept.raw,basis).draft
  assert.notEqual(cold.editor.sessionId,live.editor.sessionId)
  assert.equal(cold.editor.revision,2)
  assert.deepEqual(cold.editor.redo,live.editor.redo)
  assert.equal(saveDesignDraft(history(cold,'redo').editor),saveDesignDraft(firstMove.editor))
  assert.equal(saveDesignDraft(history(kept.draft,'redo').editor),saveDesignDraft(firstMove.editor))
})

test('valid branch with greater live revision and exact cursor/redo suffix persists and replays',async()=>{
  const first=move(initial(),1300)
  const second=move(first,1400)
  const mid=history(history(history(second,'undo'),'redo'),'undo')
  const branch=move(mid,1250)
  const live=history(branch,'undo')
  assert.deepEqual(live.timeline,[1200,1300,1250])
  assert.equal(live.cursor,1)
  assert.equal(live.editor.revision,7)
  const fake=fixtureStorage()
  const kept=await persistLockedJoinedWallDraft(fake.exclusive,fake.storage,null,live,()=>true)
  assert.deepEqual(kept.draft.editor,live.editor)
  assert.deepEqual(kept.draft.timeline,live.timeline)
  assert.equal(kept.draft.cursor,live.cursor)
  const cold=readJoinedWallCheckpoint(kept.raw,basis).draft
  assert.equal(cold.editor.revision,3)
  assert.deepEqual(cold.editor.undo,live.editor.undo)
  assert.deepEqual(cold.editor.redo,live.editor.redo)
  for (const restored of [cold,kept.draft]) {
    assert.equal(saveDesignDraft(history(restored,'undo').editor),saveDesignDraft(initial().editor))
    assert.equal(saveDesignDraft(history(restored,'redo').editor),saveDesignDraft(branch.editor))
  }
})
