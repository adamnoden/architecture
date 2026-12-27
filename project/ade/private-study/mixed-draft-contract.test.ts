import assert from 'node:assert/strict'
import test from 'node:test'
import { applyDesignEdit, applyJoinedWallDesignEdit, beginDesignEdit, editBase, replayDesignEdit, saveDesignDraft, type EditorState } from '../../../compiler/reference-house/current-design/edit.js'
import { readMixedDraftSource } from './mixed-draft-source.js'
import { applyMixedOperation, createMixedBasis, createMixedDraft, mixedEditBase, MIXED_STORAGE_KEY, persistLockedMixedDraft,
  readMixedCheckpoint, replayMixedDraft, restoreMixedDraft, serializeMixedDraft, type MixedDraft, type MixedDraftResult, type MixedOperation } from './mixed-draft-contract.js'
const source = readMixedDraftSource()
const basis = createMixedBasis(source.design,source.sourceRevision)
const candidateId = 'SPECIMEN-ADE-MIXED-REGRESSION'
const initial = () => createMixedDraft(basis,'mixed-local',candidateId)
const plant = {kind:'resize-plant-opening',widthMm:1200} as const
const wall = {kind:'move-joined-wall',coordinateMm:1300} as const
function applied(result: MixedDraftResult) { assert.equal(result.status,'applied'); return result }
function edit(draft: MixedDraft, operation: MixedOperation) { return applied(applyMixedOperation(draft,mixedEditBase(draft),operation)).draft }
function navigate(draft: MixedDraft,direction:'undo'|'redo') { return applied(replayMixedDraft(draft,mixedEditBase(draft),direction)).draft }
const bytes = (draft: MixedDraft) => saveDesignDraft(draft.editor)
function direct(state: EditorState,operation: MixedOperation) {
  const result = operation.kind==='resize-plant-opening'
    ? applyDesignEdit(state,{schema:'current-design-edit/1',units:'mm',base:editBase(state),
      operations:[{kind:'resize-opening',level:'GROUND',openingId:'GROUND/plant-replacement',hostWallId:'GROUND/outer-east',widthMm:operation.widthMm}]},[])
    : applyJoinedWallDesignEdit(state,{schema:'current-design-edit/1',units:'mm',base:editBase(state),
      operations:[{kind:'move-joined-wall',level:'GROUND',wallId:'GROUND/cloak-south',coordinateMm:operation.coordinateMm,basisDesignJson:JSON.stringify(state.design),
        incidentWallIds:['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],adjacentRoomIds:['GROUND/G-STUDY','GROUND/G-CLOAK']}]},[])
  assert.equal(result.status,'applied')
  return result.state
}

test('one mixed editor matches direct compiler in both orders, all cursors and redo suffix',()=>{
  let final: string|undefined
  for (const operations of [[plant,wall],[wall,plant]]) {
    let draft=initial(), state=beginDesignEdit(source.design,'cold-independent',candidateId)
    const documents=[saveDesignDraft(state)]
    for (const operation of operations) {
      const result=applied(applyMixedOperation(draft,mixedEditBase(draft),operation))
      const expectedField=operation.kind==='resize-plant-opening'?'widthMm':'from'
      assert.ok(result.effects.some(effect=>effect.consumerId==='plant-pavilion-evidence' && effect.action==='stale' && effect.input.field===expectedField))
      assert.ok(result.effects.some(effect=>effect.consumerId===(operation.kind==='resize-plant-opening'?'plant-opening-view':'joined-plan') && effect.action==='recompute'))
      assert.ok(!result.effects.some(effect=>effect.consumerId==='unrelated-upper'))
      state=direct(state,operation); draft=result.draft
      assert.equal(bytes(draft),saveDesignDraft(state))
      documents.push(saveDesignDraft(state))
    }
    assert.deepEqual(draft.timeline,operations)
    assert.equal(draft.cursor,2)
    if (final) assert.equal(bytes(draft),final); else final=bytes(draft)
    for (const cursor of [2,1,0]) {
      assert.equal(draft.cursor,cursor)
      assert.equal(bytes(draft),documents[cursor])
      const restored=restoreMixedDraft(serializeMixedDraft(draft),basis,'new-reload')
      assert.equal(bytes(restored),documents[cursor])
      assert.deepEqual(restored.timeline,operations)
      assert.deepEqual(restored.editor.undo,draft.editor.undo)
      assert.deepEqual(restored.editor.redo,draft.editor.redo)
      if (cursor<2) assert.equal(bytes(navigate(restored,'redo')),documents[cursor+1])
      if (cursor>0) {
        const undo=replayDesignEdit(state,editBase(state),'undo',[])
        assert.equal(undo.status,'applied'); state=undo.state
        draft=navigate(draft,'undo')
        assert.equal(bytes(draft),saveDesignDraft(state))
      }
    }
  }
})

test('malformed, stale, other-session, unsupported IDs and adverse topology leave current mixed bytes unchanged',()=>{
  const first=initial(), current=edit(first,plant), before=serializeMixedDraft(current)
  const apply=(input:unknown,base=mixedEditBase(current))=>applyMixedOperation(current,base,input)
  for (const input of [null,{kind:'resize-opening',widthMm:1200},{...plant,openingId:'GROUND/other'}, {...wall,wallId:'GROUND/study-east'},
    {...plant,widthMm:'1200'},{...plant,widthMm:NaN},{...plant,widthMm:Infinity},{...plant,widthMm:-0},{...plant,widthMm:0},
    {...plant,widthMm:20000},{...wall,coordinateMm:0},{...wall,coordinateMm:1700}]) {
    const result=apply(input); assert.equal(result.status,'rejected',JSON.stringify(input)); assert.equal(result.draft,current)
  }
  for (const base of [mixedEditBase(first),mixedEditBase(createMixedDraft(basis,'different-session'))]) {
    const result=apply(wall,base); assert.equal(result.status,'rejected'); if(result.status==='rejected') assert.equal(result.diagnostic.code,'stale-base')
  }
  assert.equal(serializeMixedDraft(current),before)
  assert.equal(applied(applyMixedOperation(current,mixedEditBase(current),plant)).draft,current)
})

test('portable source-bound journal refuses forged document, unsupported/invalid redo suffix, duplicate fields',()=>{
  const first=edit(initial(),plant), mixed=edit(first,wall), mid=navigate(mixed,'undo')
  const raw=serializeMixedDraft(mid), parsed=JSON.parse(raw)
  const alter=(patch:Record<string,unknown>)=>JSON.stringify({...parsed,...patch})
  for(const invalid of [alter({sourceRevision:'0'.repeat(64)}),alter({document:bytes(mixed)}),
    alter({timeline:[plant,{...wall,coordinateMm:1700}]}),alter({timeline:[plant,plant]}),
    alter({timeline:[plant,{...wall,other:'unsupported'}]}),alter({timeline:[wall,plant]}),
    alter({cursor:2}),raw.replace('"cursor":1','"cursor":0,"cursor":1')]) assert.throws(()=>restoreMixedDraft(invalid,basis))
  assert.equal(serializeMixedDraft(restoreMixedDraft(raw,basis)),raw)
})

test('locked save preserves valid live base and refuses forged history before requesting lock or writing',async()=>{
  const mixed=edit(edit(initial(),plant),wall), live=navigate(navigate(mixed,'undo'),'redo')
  assert.equal(live.editor.revision,4)
  assert.equal(restoreMixedDraft(serializeMixedDraft(live),basis).editor.revision,2)
  let raw:string|null=null, locks=0,writes=0
  const storage={getItem:(key:string)=>{assert.equal(key,MIXED_STORAGE_KEY);return raw},setItem:(key:string,value:string)=>{assert.equal(key,MIXED_STORAGE_KEY);writes++;raw=value}}
  type Commit=Awaited<ReturnType<typeof persistLockedMixedDraft>>
  const lock=async(key:string,run:()=>Commit)=>{assert.equal(key,MIXED_STORAGE_KEY);locks++;return run()}
  const kept=await persistLockedMixedDraft(lock,storage,null,live,()=>true)
  assert.deepEqual(editBase(kept.draft.editor),editBase(live.editor))
  assert.deepEqual(kept.draft.editor,live.editor)
  const restored=readMixedCheckpoint(kept.raw,basis,'cold-checkpoint')
  assert.equal(bytes(restored.draft),bytes(live))
  assert.notEqual(restored.draft.editor.sessionId,live.editor.sessionId)
  assert.equal(restored.draft.editor.revision,2)
  const invalid=structuredClone(live)
  Object.assign(invalid.editor.undo[0],{changes:[]})
  assert.equal(serializeMixedDraft(invalid),serializeMixedDraft(live))
  await assert.rejects(persistLockedMixedDraft(lock,storage,kept.raw,invalid,()=>true),/history/)
  const mid=navigate(live,'undo'), forgedRedo=structuredClone(mid)
  Object.assign(forgedRedo.editor.redo[0],{changes:[]})
  await assert.rejects(persistLockedMixedDraft(lock,storage,kept.raw,forgedRedo,()=>true),/history/)
  const invalidEmpty=structuredClone(initial())
  Object.assign(invalidEmpty.editor,{revision:2})
  await assert.rejects(persistLockedMixedDraft(lock,storage,kept.raw,invalidEmpty,()=>true),/revision/)
  assert.equal(raw,kept.raw); assert.equal(locks,1); assert.equal(writes,1)
})

test('same session and revision cannot relabel a different authored document for edit or history',()=>{
  const plantOnly=edit(initial(),plant), wallOnly=edit(initial(),wall)
  assert.deepEqual(editBase(plantOnly.editor),editBase(wallOnly.editor))
  assert.notEqual(bytes(plantOnly),bytes(wallOnly))
  for (const from of [plantOnly,wallOnly]) {
    const to=from===plantOnly?wallOnly:plantOnly
    for(const result of [applyMixedOperation(to,mixedEditBase(from),wall),applyMixedOperation(to,mixedEditBase(from),plant),
      replayMixedDraft(to,mixedEditBase(from),'undo')]) {
      assert.equal(result.status,'rejected')
      if(result.status==='rejected') assert.equal(result.diagnostic.code,'stale-base')
      assert.equal(result.draft,to)
    }
  }
  const a=initial(), b=createMixedDraft(basis,a.editor.sessionId,'SPECIMEN-ADE-MIXED-DIFFERENT')
  assert.deepEqual(editBase(a.editor),editBase(b.editor))
  const refused=applyMixedOperation(b,mixedEditBase(a),plant)
  assert.equal(refused.status,'rejected')
  if(refused.status==='rejected') assert.equal(refused.diagnostic.code,'stale-base')
})
