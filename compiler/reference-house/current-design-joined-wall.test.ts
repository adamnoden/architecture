import assert from 'node:assert/strict'
import test from 'node:test'
import {applyDesignEdit,applyJoinedWallDesignEdit,beginDesignEdit,editBase,loadDesignDraft,replayDesignEdit,saveDesignDraft,type EditConsumer,type EditorState} from './current-design/edit.js'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {compileCurrentDesignBundle} from './current-design/compile.js'
import {inspectHostedOpening} from './construction-bay/opening-inspection.js'
const start=()=>beginDesignEdit(readGeorgianDesignSnapshot(),'joined-test','SPECIMEN-JOINED-TEST')
function operation(state:EditorState,coordinateMm=1300){return {kind:'move-joined-wall',level:'GROUND',wallId:'GROUND/cloak-south',coordinateMm,incidentWallIds:['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],adjacentRoomIds:['GROUND/G-STUDY','GROUND/G-CLOAK'],basisDesignJson:JSON.stringify(state.design)}}
const tx=(state:EditorState,...operations:unknown[])=>({schema:'current-design-edit/1',units:'mm',base:editBase(state),operations})
const consumers=[
 {id:'joined-plan',kind:'view',dependsOn:[{objectId:'GROUND/cloak-south',field:'from'},{objectId:'GROUND/cloak-south',field:'to'},{objectId:'GROUND/cloak-west',field:'from'},{objectId:'GROUND/study-east',field:'to'},{objectId:'GROUND/cloak-east',field:'from'},{objectId:'GROUND/G-STUDY',field:'boxes'},{objectId:'GROUND/G-CLOAK',field:'boxes'}]},
 {id:'cloak-opening-host-view',kind:'view',dependsOn:[{objectId:'GROUND/cloak-east',field:'from'},{objectId:'GROUND/cloak-east',field:'to'},{objectId:'GROUND/cloak-door',field:'centreMm'},{objectId:'GROUND/cloak-door',field:'widthMm'}]},
 {id:'study-fitted',kind:'evidence',dependsOn:[{objectId:'GROUND/G-STUDY',field:'boxes'},{objectId:'GROUND/study-east',field:'to'},{objectId:'GROUND/cloak-west',field:'from'}]},
 {id:'cloak-installation-evidence',kind:'evidence',dependsOn:[{objectId:'GROUND/G-CLOAK',field:'boxes'},{objectId:'GROUND/cloak-west',field:'from'},{objectId:'GROUND/cloak-east',field:'from'}]},
 {id:'unrelated-upper',kind:'view',dependsOn:[{objectId:'FIRST/U-BED2',field:'boxes'}]},
] satisfies readonly EditConsumer[]
function reject(state:EditorState,...ops:unknown[]){const result=applyJoinedWallDesignEdit(state,tx(state,...ops),consumers);assert.equal(result.status,'rejected');assert.equal(result.state,state);assert.equal('effects' in result,false)}
test('typed registered joined partition is one atomic nominal transaction, not technical admission',async()=>{
 const a=start(),o=operation(a)
 const ordinary=applyDesignEdit(a,tx(a,o),consumers)
 assert.equal(ordinary.status,'rejected')
 assert.equal(ordinary.state,a)
 assert.equal('effects' in ordinary,false)
 const r=applyJoinedWallDesignEdit(a,tx(a,o),consumers)
 assert.equal(r.status,'applied')
 assert.equal(r.state.revision,1);assert.equal(r.state.undo.length,1);assert.equal(r.state.undo[0].changes.length,7)
 const wallChanges={
  'GROUND/cloak-south':{from:[3400,1300],to:[4800,1300]},
  'GROUND/cloak-west':{from:[3400,1300]},
  'GROUND/study-east':{to:[4800,1300]},
  'GROUND/cloak-east':{from:[4800,1300]},
 } as const
 const roomChanges={
  'GROUND/G-STUDY':[{x:0,y:0,width:4800,depth:1300},{x:0,y:1300,width:3400,depth:1350}],
  'GROUND/G-CLOAK':[{x:3400,y:1300,width:1400,depth:1350}],
 } as const
 const g=a.design.storeys.GROUND
 const expected={...a.design,storeys:{...a.design.storeys,GROUND:{...g,
  partitions:g.partitions.map(w=>({...w,...wallChanges[w.id as keyof typeof wallChanges]})),
  rooms:g.rooms.map(room=>({...room,boxes:roomChanges[room.id as keyof typeof roomChanges]??room.boxes}))}}}
 assert.deepEqual(r.state.design,expected)
 assert.deepEqual(r.effects.map(e=>[e.consumerId,e.action,e.input.objectId,e.input.field]),[
  ['joined-plan','recompute','GROUND/study-east','to'],
  ['joined-plan','recompute','GROUND/cloak-west','from'],
  ['joined-plan','recompute','GROUND/cloak-south','from'],
  ['joined-plan','recompute','GROUND/cloak-south','to'],
  ['joined-plan','recompute','GROUND/cloak-east','from'],
  ['joined-plan','recompute','GROUND/G-STUDY','boxes'],
  ['joined-plan','recompute','GROUND/G-CLOAK','boxes'],
  ['cloak-opening-host-view','recompute','GROUND/cloak-east','from'],
  ['study-fitted','stale','GROUND/study-east','to'],
  ['study-fitted','stale','GROUND/cloak-west','from'],
  ['study-fitted','stale','GROUND/G-STUDY','boxes'],
  ['cloak-installation-evidence','stale','GROUND/cloak-west','from'],
  ['cloak-installation-evidence','stale','GROUND/cloak-east','from'],
  ['cloak-installation-evidence','stale','GROUND/G-CLOAK','boxes']
 ])
 const ref={bayId:'JOINED-CLOAK',level:'GROUND',hostWallId:'GROUND/cloak-east',openingId:'GROUND/cloak-door'} as const
 const openBefore=inspectHostedOpening(a.design,ref),openAfter=inspectHostedOpening(r.state.design,ref)
 assert.deepEqual(openAfter.row,openBefore.row)
 assert.deepEqual(openAfter.row.axisIntervalMm,[1700,2500])
 assert.notEqual(openBefore.source.planDigest,openAfter.source.planDigest)
 assert.deepEqual(openAfter.sourceBindings,[])
 assert.deepEqual(openBefore.model.plan.nodes[0].point,{x:4800,y:1200})
 assert.deepEqual(openAfter.model.plan.nodes[0].point,{x:4800,y:1300})
 assert.deepEqual(openAfter.model.plan.nodes[1],openBefore.model.plan.nodes[1])
 assert.deepEqual(openAfter.model.cutout.rect,openBefore.model.cutout.rect)
 const before=await compileCurrentDesignBundle(a.design),after=await compileCurrentDesignBundle(r.state.design)
 assert.equal(after.plans.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
 assert.deepEqual(after.plans.disciplineBindings,[])
 assert.notDeepEqual(after.plans.plans.GROUND,before.plans.plans.GROUND)
 assert.deepEqual(after.plans.plans.FIRST,before.plans.plans.FIRST)
 assert.equal(after.occupiedServices.status,'unavailable')
 assert.equal(after.selectedWaterEvent.status,'unavailable')
 for(const domain of [after.occupiedServices,after.selectedWaterEvent])assert.ok(domain.diagnostics.some(d=>d.code==='DOMAIN_REQUIRES_ACCEPTED_SOURCE'))
 assert.equal(after.stairCorrespondence,null)
 const undo=replayDesignEdit(r.state,editBase(r.state),'undo',consumers);assert.equal(undo.status,'applied');assert.deepEqual(undo.state.design,a.design)
 assert.deepEqual(await compileCurrentDesignBundle(undo.state.design),before)
 const redo=replayDesignEdit(undo.state,editBase(undo.state),'redo',consumers);assert.equal(redo.status,'applied');assert.deepEqual(redo.state.design,r.state.design)
 const restored=loadDesignDraft(saveDesignDraft(redo.state),'joined-reloaded')
 assert.deepEqual(restored.design,r.state.design);assert.equal(restored.undo.length,0)
 assert.deepEqual(await compileCurrentDesignBundle(restored.design),after)
 assert.deepEqual(inspectHostedOpening(restored.design,ref),openAfter)
 assert.equal(applyJoinedWallDesignEdit(restored,tx(a,o),consumers).status,'rejected')
 reject(r.state,o);reject(redo.state,o)
 assert.equal(applyJoinedWallDesignEdit(undo.state,tx(a,o),consumers).status,'rejected')
 // Reverse movement is freshly authored and derived, not stored target answers.
 const reverse=applyJoinedWallDesignEdit(r.state,tx(r.state,operation(r.state,1200)),consumers)
 assert.equal(reverse.status,'applied');assert.deepEqual(reverse.state.design,a.design)
})
test('registered joined v1 rejects unbound, conflicting and collapsing transactions without any mutation',()=>{
 const a=start(),o=operation(a)
 for(const v of [
 {...o,incidentWallIds:o.incidentWallIds.slice(1)},{...o,incidentWallIds:[...o.incidentWallIds,'GROUND/cloak-north']},{...o,incidentWallIds:[...o.incidentWallIds,o.incidentWallIds[0]]},
 {...o,adjacentRoomIds:[o.adjacentRoomIds[1]]},{...o,adjacentRoomIds:[...o.adjacentRoomIds,'GROUND/G-WC']},{...o,adjacentRoomIds:[...o.adjacentRoomIds,o.adjacentRoomIds[0]]},
 {...o,wallId:'GROUND/study-east'},{...o,coordinateMm:NaN},{...o,derivedEndpoints:[]},operation(a,1800),operation(a,1700),operation(a,2650),operation(a,0),
 {kind:'move-wall',level:'GROUND',wallId:o.wallId,coordinateMm:1300},
 ])reject(a,v)
 reject(a,o,{kind:'resize-opening',level:'GROUND',openingId:'GROUND/cloak-door',hostWallId:'GROUND/cloak-east',widthMm:800})
 const elsewhere=applyDesignEdit(a,tx(a,{kind:'resize-opening',level:'GROUND',openingId:'GROUND/south-window-0',hostWallId:'GROUND/outer-south',widthMm:1100}),consumers)
 assert.equal(elsewhere.status,'applied')
 // Same generic session/revision labels, different actual document.
 const aba=loadDesignDraft(saveDesignDraft(elsewhere.state),a.sessionId)
 assert.deepEqual(editBase(aba),editBase(a));reject(aba,o)
 const modified=(modify:(json:any)=>void)=>{const j=JSON.parse(saveDesignDraft(a));modify(j.design.storeys.GROUND);return loadDesignDraft(JSON.stringify(j),a.sessionId)}
 for(const extra of [
  {id:'GROUND/extra-sweep',from:[3900,1250],to:[4100,1250]},
  {id:'GROUND/extra-interior',from:[4000,1100],to:[4000,1200]},
  {id:'GROUND/extra-collinear',from:[3000,1200],to:[3400,1200]},
 ]){
  const b=modified(g=>g.partitions.push(extra))
  reject(b,operation(b));reject(b,{...operation(b),incidentWallIds:[...o.incidentWallIds,extra.id]})
 }
 const conflict=modified(g=>g.rooms.push({id:'GROUND/extra-reservation',label:'conflict',boxes:[{x:3600,y:1210,width:200,depth:50}]}))
 reject(conflict,operation(conflict))
 const shifted=modified(g=>g.rooms.find((r:any)=>r.id==='GROUND/G-CLOAK').boxes[0].x+=1)
 reject(shifted,operation(shifted))
})

test('a portable joined request recreates one exact history position in a cold session', () => {
  const original = start()
  const saved = saveDesignDraft(original)
  const request = JSON.parse(JSON.stringify(operation(original)))
  const cold = loadDesignDraft(saved, 'cold-joined')
  const forward = applyJoinedWallDesignEdit(cold, tx(cold, request), consumers)
  assert.equal(forward.status, 'applied')
  const moved = saveDesignDraft(forward.state)
  assert.equal(forward.state.undo.length, 1)
  const undo = replayDesignEdit(forward.state, editBase(forward.state), 'undo', consumers)
  assert.equal(undo.status, 'applied')
  assert.deepEqual(undo.effects, forward.effects.map(({ input, ...effect }) => ({
    ...effect, input: { ...input, before: input.after, after: input.before }
  })))
  assert.equal(saveDesignDraft(undo.state), saved)
  const redo = replayDesignEdit(undo.state, editBase(undo.state), 'redo', consumers)
  assert.equal(redo.status, 'applied')
  assert.deepEqual(redo.effects, forward.effects)
  assert.equal(saveDesignDraft(redo.state), moved)
  const reloaded = loadDesignDraft(moved, 'cold-reverse')
  reject(reloaded, request)
  const reverse = applyJoinedWallDesignEdit(reloaded, tx(reloaded, operation(reloaded, 1200)), consumers)
  assert.equal(reverse.status, 'applied')
  assert.equal(saveDesignDraft(reverse.state), saved)
})

test('ordinary and private edits share reversible history without admitting joined moves to the ordinary parser', () => {
  const a = start()
  const move = operation(a)
  const plain = { kind: 'move-wall', level: move.level, wallId: move.wallId, coordinateMm: move.coordinateMm }
  assert.equal(applyDesignEdit(a, tx(a, plain), consumers).status, 'rejected')
  const joined = applyJoinedWallDesignEdit(a, tx(a, move), consumers)
  assert.equal(joined.status, 'applied')
  const resize = { kind: 'resize-opening', level: 'GROUND', openingId: 'GROUND/south-window-0', hostWallId: 'GROUND/outer-south', widthMm: 1100 }
  reject(joined.state, resize)
  const both = applyDesignEdit(joined.state, tx(joined.state, resize), consumers)
  assert.equal(both.status, 'applied')
  assert.equal(both.state.undo.length, 2)
  assert.deepEqual(both.state.design.storeys.GROUND.rooms, joined.state.design.storeys.GROUND.rooms)
  let state = both.state
  for (const [direction, expected] of [
    ['undo', joined.state], ['undo', a], ['redo', joined.state], ['redo', both.state]
  ] as const) {
    const result = replayDesignEdit(state, editBase(state), direction, consumers)
    assert.equal(result.status, 'applied')
    assert.equal(saveDesignDraft(result.state), saveDesignDraft(expected))
    state = result.state
  }
})
