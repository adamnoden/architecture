import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { applyDesignEdit, applyJoinedWallDesignEdit, beginDesignEdit, editBase, loadDesignDraft, saveDesignDraft, type EditorState } from '../../../compiler/reference-house/current-design/edit.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { compileCurrentDesignBundle } from '../../../compiler/reference-house/current-design/compile.js'
import { inspectHostedOpening } from '../../../compiler/reference-house/construction-bay/opening-inspection.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import {
  applyJoinedWallDraftTransaction, createJoinedWallBasis, createJoinedWallDraft, joinedWallMoveRequest,
  JOINED_WALL_CONSUMERS, JOINED_WALL_STORAGE_KEY, JOINED_WALL_MAX_HISTORY, persistLockedJoinedWallDraft, readJoinedWallCheckpoint,
  replayJoinedWallDraft, restoreJoinedWallDraft, serializeJoinedWallDraft, type JoinedWallDraft, type JoinedWallDraftResult,
} from './persistent-joined-wall-contract.js'

const accepted = readGeorgianDesignSnapshot()
const sourceRevision = createHash('sha256').update(JSON.stringify(accepted)).digest('hex')
const basis = createJoinedWallBasis(accepted, sourceRevision)
const candidateId = 'SPECIMEN-ADE-JOINED-WALL-PERSISTENCE-TEST'
const initial = () => createJoinedWallDraft(basis, 'persistence-test', candidateId)
function applied(result: JoinedWallDraftResult) {
  assert.equal(result.status, 'applied', result.status === 'rejected' ? result.diagnostic.message : undefined)
  return result
}
function rejected(result: JoinedWallDraftResult, draft: JoinedWallDraft, code?: string) {
  assert.equal(result.status, 'rejected')
  assert.equal(result.draft, draft)
  if (code) assert.equal(result.diagnostic.code, code)
  assert.ok(!('effects' in result))
}
const move = (draft: JoinedWallDraft, y: number) => applied(applyJoinedWallDraftTransaction(draft, joinedWallMoveRequest(draft, y))).draft
const history = (draft: JoinedWallDraft, direction: 'undo'|'redo') => applied(replayJoinedWallDraft(draft, editBase(draft.editor), direction)).draft
const portableDoc = (draft: JoinedWallDraft) => JSON.parse(serializeJoinedWallDraft(draft)).document as string
const bytes = (value: unknown) => JSON.stringify(value)

// Direct independent request to the native compiler, not the proposed wrapper.
function coldMove(state: EditorState, coordinateMm: number) {
  const result = applyJoinedWallDesignEdit(state, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(state), operations: [{
      kind: 'move-joined-wall', level: 'GROUND', wallId: 'GROUND/cloak-south', coordinateMm,
      incidentWallIds: ['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],
      adjacentRoomIds: ['GROUND/G-STUDY','GROUND/G-CLOAK'], basisDesignJson: JSON.stringify(state.design),
    }],
  }, JOINED_WALL_CONSUMERS)
  assert.equal(result.status, 'applied')
  return result.state
}

test('portable native document and complete history rehydrate in a distinct session, cold drawings and holds agree', async () => {
  const a = initial()
  assert.equal(basis.initialY, 1200)
  const tx = joinedWallMoveRequest(a, 1300)
  const ordinary = applyDesignEdit(a.editor, tx, JOINED_WALL_CONSUMERS)
  assert.equal(ordinary.status, 'rejected')
  assert.equal(ordinary.diagnostic.code, 'unsupported-operation')
  const first = applied(applyJoinedWallDraftTransaction(a, tx))
  const b = first.draft
  assert.equal(b.editor.revision, 1)
  assert.equal(b.editor.undo.length, 1)
  assert.equal(b.editor.undo[0].changes.length, 7)
  assert.deepEqual(first.effects.filter(e => e.action === 'stale').map(e => [e.consumerId, e.input.objectId, e.input.field]), [
    ['study-fitted', 'GROUND/study-east', 'to'], ['study-fitted', 'GROUND/cloak-west', 'from'],
    ['study-fitted', 'GROUND/G-STUDY', 'boxes'], ['cloak-installation-evidence', 'GROUND/cloak-west', 'from'],
    ['cloak-installation-evidence', 'GROUND/cloak-east', 'from'], ['cloak-installation-evidence', 'GROUND/G-CLOAK', 'boxes'],
  ])
  assert.ok(!first.effects.some(e => e.consumerId === 'unrelated-upper'))
  assert.equal(portableDoc(b), saveDesignDraft(b.editor))
  assert.deepEqual(b.editor.design.source, { kind: 'contrast-specimen', id: candidateId, state: 'candidate' })
  for (const level of ['GROUND','FIRST'] as const) {
    assert.deepEqual(b.editor.design.storeys[level].rooms.map(r=>r.id), a.editor.design.storeys[level].rooms.map(r=>r.id))
    assert.deepEqual(b.editor.design.storeys[level].partitions.map(w=>w.id), a.editor.design.storeys[level].partitions.map(w=>w.id))
    assert.deepEqual(b.editor.design.storeys[level].openings.map(o=>o.id), a.editor.design.storeys[level].openings.map(o=>o.id))
  }
  const area = (draft: JoinedWallDraft, id: string) => draft.editor.design.storeys.GROUND.rooms.find(r=>r.id===id)!.boxes.reduce((total, box)=>total+box.width*box.depth,0)
  assert.equal(area(b,'GROUND/G-STUDY')-area(a,'GROUND/G-STUDY'),140000)
  assert.equal(area(b,'GROUND/G-CLOAK')-area(a,'GROUND/G-CLOAK'),-140000)
  assert.equal(bytes(b.editor.design.assemblies),bytes(a.editor.design.assemblies))
  assert.equal(bytes(b.editor.design.coverage),bytes(a.editor.design.coverage))
  assert.equal(bytes(b.editor.design.storeys.FIRST),bytes(a.editor.design.storeys.FIRST))
  assert.equal(bytes(b.editor.design.storeys.GROUND.openings),bytes(a.editor.design.storeys.GROUND.openings))

  const c = move(b, 1400)
  const mid = history(c, 'undo')
  assert.equal(saveDesignDraft(mid.editor), saveDesignDraft(b.editor))
  assert.deepEqual(mid.timeline, [1200,1300,1400])
  assert.equal(mid.cursor,1)
  const restored = restoreJoinedWallDraft(serializeJoinedWallDraft(mid),basis,'rehydrated-session')
  assert.equal(restored.editor.sessionId,'rehydrated-session')
  assert.deepEqual(restored.editor.undo,mid.editor.undo)
  assert.deepEqual(restored.editor.redo,mid.editor.redo)
  assert.equal(serializeJoinedWallDraft(restored),serializeJoinedWallDraft(mid))
  assert.equal(loadDesignDraft(portableDoc(restored),'plain-compiler-load').undo.length,0)
  rejected(applyJoinedWallDraftTransaction(restored,joinedWallMoveRequest(mid,1350)),restored,'stale-base')
  rejected(replayJoinedWallDraft(restored,editBase(mid.editor),'redo'),restored,'stale-base')
  const coldA = beginDesignEdit(accepted,'cold-independent',candidateId)
  const coldB = coldMove(coldA,1300)
  const coldC = coldMove(coldB,1400)
  assert.equal(saveDesignDraft(restored.editor),saveDesignDraft(coldB))
  const [beforeBundle, nativeCold, restoredBundle, afterBundle] = await Promise.all([
    compileCurrentDesignBundle(coldA.design), compileCurrentDesignBundle(coldB.design),
    compileCurrentDesignBundle(restored.editor.design), compileCurrentDesignBundle(coldC.design),
  ])
  assert.equal(bytes(restoredBundle),bytes(nativeCold))
  assert.notEqual(bytes(beforeBundle.plans.plans.GROUND),bytes(restoredBundle.plans.plans.GROUND))
  assert.equal(bytes(beforeBundle.plans.plans.FIRST),bytes(restoredBundle.plans.plans.FIRST))
  assert.equal(renderDrawingSceneV2Svg(restoredBundle.plans.plans.GROUND),renderDrawingSceneV2Svg(nativeCold.plans.plans.GROUND))
  assert.notEqual(renderDrawingSceneV2Svg(beforeBundle.plans.plans.GROUND),renderDrawingSceneV2Svg(nativeCold.plans.plans.GROUND))
  assert.equal(restoredBundle.plans.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
  assert.deepEqual(restoredBundle.plans.disciplineBindings,[])
  for (const domain of [restoredBundle.occupiedServices,restoredBundle.selectedWaterEvent]) {
    assert.equal(domain.status,'unavailable')
    assert.ok(domain.diagnostics.some(d=>d.code==='DOMAIN_REQUIRES_ACCEPTED_SOURCE'))
  }
  assert.equal(restoredBundle.stairCorrespondence,null)
  const ref = { bayId:'JOINED-CLOAK',level:'GROUND',hostWallId:'GROUND/cloak-east',openingId:'GROUND/cloak-door' } as const
  const openingA = inspectHostedOpening(coldA.design,ref), openingB = inspectHostedOpening(restored.editor.design,ref)
  assert.equal(bytes(openingA.row),bytes(openingB.row))
  assert.deepEqual(openingB.row.axisIntervalMm,[1700,2500])
  assert.equal(bytes(openingA.model.cutout.rect),bytes(openingB.model.cutout.rect))
  assert.deepEqual(openingB.model.plan.nodes[0].point,{x:4800,y:1300})
  assert.deepEqual(openingB.model.plan.nodes[1],openingA.model.plan.nodes[1])
  const redone = history(restored,'redo')
  assert.equal(saveDesignDraft(redone.editor),saveDesignDraft(coldC))
  assert.equal(bytes(await compileCurrentDesignBundle(redone.editor.design)),bytes(afterBundle))
  const rolledBack = history(history(redone,'undo'),'undo')
  assert.equal(saveDesignDraft(rolledBack.editor),saveDesignDraft(coldA))
  assert.equal(bytes(await compileCurrentDesignBundle(rolledBack.editor.design)),bytes(beforeBundle))
  assert.equal(rolledBack.editor.design.source.id,candidateId)
  const branched = move(restored,1250)
  assert.deepEqual(branched.timeline,[1200,1300,1250])
  assert.equal(branched.editor.redo.length,0)
  rejected(replayJoinedWallDraft(branched,editBase(branched.editor),'redo'),branched,'history-empty')
})

test('malformed, stale, conflicting, unrelated and aperture-crossing edits cannot mutate document or history',()=>{
  const a = initial()
  const request = joinedWallMoveRequest(a,1300)
  const op = request.operations[0]
  const original = serializeJoinedWallDraft(a)
  for (const edit of [
    null, { ...request, units:'m' }, { ...request, operations:[] }, { ...request, operations:[op,op] },
    { ...request, operations:[{...op, coordinateMm:NaN}] },
    { ...request, operations:[{...op, coordinateMm:Infinity}] },
    { ...request, operations:[{...op, coordinateMm:-0}] },
    { ...request, operations:[{...op, derivedEndpoints:[]}] },
    { ...request, operations:[{...op, wallId:'GROUND/study-east'}] },
    { ...request, operations:[{...op, incidentWallIds:op.incidentWallIds.slice(1)}] },
    { ...request, operations:[{...op, adjacentRoomIds:['GROUND/G-STUDY','GROUND/G-WC']}] },
    { ...request, operations:[{...op, basisDesignJson:'wrong-document'}] },
    { ...request, operations:[{kind:'move-wall',level:'GROUND',wallId:'GROUND/cloak-south',coordinateMm:1300}] },
    joinedWallMoveRequest(a,0),joinedWallMoveRequest(a,2650),
  ]) rejected(applyJoinedWallDraftTransaction(a,edit),a)
  rejected(applyJoinedWallDraftTransaction(a,joinedWallMoveRequest(a,1700)),a,'geometry-invalid')
  assert.equal(serializeJoinedWallDraft(a),original)
  const noOp = applied(applyJoinedWallDraftTransaction(a,joinedWallMoveRequest(a,1200)))
  assert.equal(noOp.draft,a)
  assert.deepEqual(noOp.effects,[])
  const b = move(a,1300)
  rejected(applyJoinedWallDraftTransaction(b,request),b,'stale-base')
  const other = createJoinedWallDraft(basis,'other-session','SPECIMEN-ADE-JOINED-WALL-OTHER')
  rejected(applyJoinedWallDraftTransaction(other,request),other,'stale-base')
  const relabelled = createJoinedWallDraft(basis,a.editor.sessionId,'SPECIMEN-ADE-JOINED-WALL-OTHER')
  rejected(applyJoinedWallDraftTransaction(relabelled,request),relabelled,'stale-base')
  const conflict = {id:'GROUND/extra-room',label:'Overlap',boxes:[{x:3600,y:1210,width:200,depth:50}]} as const
  const conflictBasis = {...accepted,storeys:{...accepted.storeys,GROUND:{...accepted.storeys.GROUND,rooms:[...accepted.storeys.GROUND.rooms,conflict]}}}
  assert.throws(()=>createJoinedWallBasis(conflictBasis,sourceRevision),/Other room enters registered combined reservation/)
})

test('strict import rejects stale sources, forged valid geometry, duplicate fields and invalid hidden redo suffix',()=>{
  const a=initial(), b=move(a,1300), c=move(b,1400), mid=history(c,'undo')
  const raw=serializeJoinedWallDraft(mid)
  const envelope=JSON.parse(raw)
  const bad=(patch: Record<string,unknown>)=>JSON.stringify({...envelope,...patch})
  for (const invalid of [
    'broken-json', JSON.stringify(null), raw.replace('"cursor":1','"cursor":0,"cursor":1'),
    raw.replace('"cursor":1','"cursor":0,"curs\\u006fr":1'),
    bad({extra:1}), bad({cursor:-1}),bad({cursor:3}),bad({cursor:1.5}),bad({cursor:0}),
    bad({schema:'other'}),bad({sourceRevision:'f'.repeat(64)}),bad({sourceDesignJson:'{}'}),
    bad({timeline:[1200,1300,1700]}),bad({timeline:[1200,1300,1300]}),
    bad({timeline:[1200,1300,1400,null]}),bad({timeline:[1200,1300,'1400']}),
    bad({timeline:[1300,1400]}),bad({document:portableDoc(c)}),bad({document:portableDoc(b)+'\n'}),
    bad({timeline:Array.from({length:JOINED_WALL_MAX_HISTORY+2},(_,i)=>1200+(i%2)*100)}),
    bad({candidateId:'RH-LAYOUT-REVISION-02'}),bad({candidateId:'SPECIMEN-ADE-JOINED-WALL-READONLY'}),
    bad({candidateId:'SPECIMEN-ADE-JOINED-WALL-OTHER'}),bad({document:'{}'}),
    bad({document:portableDoc(b).replace('"schema":','"schema":"current-design-draft/1","schema":')}),
  ]) assert.throws(()=>restoreJoinedWallDraft(invalid,basis))
  assert.throws(()=>restoreJoinedWallDraft(raw,createJoinedWallBasis(accepted,'b'.repeat(64))),/stale or different/)
  const alternate={...accepted,coverage:{...accepted.coverage,roof:{...accepted.coverage.roof,reason:'Different accepted source bytes'}}}
  assert.throws(()=>restoreJoinedWallDraft(raw,createJoinedWallBasis(alternate,sourceRevision)),/stale or different/)
  assert.throws(()=>createJoinedWallBasis(a.editor.design,sourceRevision),/accepted source/)
  // Syntactically valid native draft but an unrelated edit: rejected by replay.
  const width = applyDesignEdit(b.editor,{
    schema:'current-design-edit/1',units:'mm',base:editBase(b.editor),operations:[{
      kind:'resize-opening',level:'GROUND',openingId:'GROUND/south-window-0',hostWallId:'GROUND/outer-south',widthMm:1100,
    }],
  },JOINED_WALL_CONSUMERS)
  assert.equal(width.status,'applied')
  const forged=saveDesignDraft(width.state)
  assert.equal(saveDesignDraft(loadDesignDraft(forged,'cold-document')),forged)
  assert.throws(()=>restoreJoinedWallDraft(bad({document:forged}),basis),/does not match/)
  assert.equal(serializeJoinedWallDraft(restoreJoinedWallDraft(raw,basis)),raw)
})

test('isolated checkpoint key, exact CAS including ABA/readback and stale lock guard',async()=>{
  const map=new Map<string,string>([['ovid-room-use-draft/1','untouched-room-use'],['family-bath','untouched-bath']])
  const storage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value)}}
  const locks:string[]=[]
  type Commit=Awaited<ReturnType<typeof persistLockedJoinedWallDraft>>
  const exclusive=async(key:string,run:()=>Commit)=>{locks.push(key);return run()}
  const a=initial(),b=move(a,1300)
  const other=readJoinedWallCheckpoint(null,basis,'other-tab')
  assert.notEqual(other.draft.editor.design.source.id,a.editor.design.source.id)
  const kept=await persistLockedJoinedWallDraft(exclusive,storage,null,b,()=>true)
  assert.equal(kept.raw,map.get(JOINED_WALL_STORAGE_KEY))
  const loaded=readJoinedWallCheckpoint(kept.raw,basis,'restored-tab')
  assert.equal(serializeJoinedWallDraft(loaded.draft),serializeJoinedWallDraft(b))
  await assert.rejects(persistLockedJoinedWallDraft(exclusive,storage,null,other.draft,()=>true),/changed. Restore/)
  await assert.rejects(persistLockedJoinedWallDraft(exclusive,storage,kept.raw,b,()=>false),/changed while waiting/)
  assert.equal(map.get(JOINED_WALL_STORAGE_KEY),kept.raw)
  const next=await persistLockedJoinedWallDraft(exclusive,storage,kept.raw,history(b,'undo'),()=>true)
  const aba=await persistLockedJoinedWallDraft(exclusive,storage,next.raw,history(history(b,'undo'),'redo'),()=>true)
  assert.notEqual(aba.raw,kept.raw)
  assert.equal(JSON.parse(aba.raw).draft,JSON.parse(kept.raw).draft)
  await assert.rejects(persistLockedJoinedWallDraft(exclusive,storage,kept.raw,b,()=>true),/changed. Restore/)
  assert.equal(map.get(JOINED_WALL_STORAGE_KEY),aba.raw)
  await assert.rejects(persistLockedJoinedWallDraft(exclusive,{getItem:storage.getItem,setItem:()=>{}},aba.raw,b,()=>true),/failed exact write readback/)
  for (const invalid of ['{}',aba.raw.replace('"schema":','"schema":"other","schema":'),aba.raw.replace(/"checkpointId":"[^"]+"/,'"checkpointId":"not-a-uuid"')]) {
    assert.throws(()=>readJoinedWallCheckpoint(invalid,basis))
  }
  let release: (() => void) | undefined
  const delayed=(key:string,run:()=>Commit)=>new Promise<Commit>((resolve,reject)=>{
    locks.push(key)
    release=()=>{try{resolve(run())}catch(error){reject(error)}}
  })
  const mutable=structuredClone(b)
  const expectedPortable=serializeJoinedWallDraft(mutable)
  const waiting=persistLockedJoinedWallDraft(delayed,storage,aba.raw,mutable,()=>true)
  Object.assign(mutable,{cursor:0,timeline:[1200]})
  assert.ok(release)
  release()
  const snapshotted=await waiting
  assert.equal(JSON.parse(snapshotted.raw).draft,expectedPortable)
  assert.equal(serializeJoinedWallDraft(snapshotted.draft),expectedPortable)
  assert.ok(locks.every(key=>key===JOINED_WALL_STORAGE_KEY))
  assert.equal(storage.getItem('ovid-room-use-draft/1'),'untouched-room-use')
  assert.equal(storage.getItem('family-bath'),'untouched-bath')
})
