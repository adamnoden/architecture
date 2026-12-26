import assert from 'node:assert/strict'
import {before,test} from 'node:test'
import {readLightingNicheSource,compareLightingNicheSource,verifyLightingNicheGeometry,type NicheSource,type NicheSourceEdit} from './room-lighting-niche-source.js'

let source:NicheSource
/** Actual live occupied source is read once, not a saved IAS result or a
 * precomputed geometry fixture. Every candidate then replays the native
 * registered nominal editor, without repeating the heavy room-kit source read. */
before(()=>{source=readLightingNicheSource()})
const choice=(wall:number,storage=wall):NicheSourceEdit=>({schema:'ias-lighting-niche-source-edit/1',sourceGeometryDigest:source.sourceGeometryDigest,cloakSouthShiftMm:wall,storageSouthShiftMm:storage})
const compare=(wall:number,storage=wall)=>compareLightingNicheSource(source,choice(wall,storage))

test('native occupied Study, cloak and full recorded escape are separate from the nominal editor',()=>{
 const g=verifyLightingNicheGeometry(source.native)
 assert.equal(g.source.scope,'native-selected-development')
 assert.equal(g.source.geometryDigest,source.sourceGeometryDigest)
 assert.deepEqual(g.cloakBoundsMm,[3497,1297,4703,2553])
 assert.deepEqual(g.storageBoxMm,[3537.5,1337.5,4662.5,1937.5])
 assert.deepEqual(g.cloakDoorRoughYMm,[1700,2500])
 assert.equal(g.cloak.actualDoorOperation,null)
 assert.deepEqual(g.studyDoor.rough,[1350,2250])
 assert.deepEqual(g.studyDoor.hinge,[1385,3247.5])
 assert.deepEqual(g.study.closedDoorBodyPoseMm,[2275,2800])
 assert.deepEqual(g.escape.points,[[967.5,4100],[967.5,3782.5],[3200,3782.5],[3200,3485],[6000,3485],[6000,417.5]])
 assert.equal(g.escape.bodyRadiusMm,300)
 assert.equal(g.escape.recordedReserveMm,17.5)
 assert.ok(g.studyBandsMm.some(b=>b[3]===3150.5))
 assert.equal(source.nominal.source.state,'accepted-basis')
 const nominalStudy=source.nominal.storeys.GROUND.rooms.find(r=>r.id==='GROUND/G-STUDY')!
 assert.ok(nominalStudy.boxes.every(b=>b.y+b.depth<=2650))
})

test('zero move preserves exact native geometry and emits no editor changes',()=>{
 const z=compare(0)
 verifyLightingNicheGeometry(z.candidate)
 assert.equal(z.candidate.geometryDigest,source.sourceGeometryDigest)
 assert.deepEqual(z.candidate.walls,source.native.walls)
 assert.deepEqual(z.candidate.studyBandsMm,source.native.studyBandsMm)
 assert.deepEqual(z.candidate.obstacles,source.native.obstacles)
 assert.deepEqual(z.candidate.escape,source.native.escape)
 assert.equal(z.nominal.oldDocumentDigest,z.nominal.newDocumentDigest)
 assert.deepEqual(z.nominal.actualEditorEffects,[])
 assert.equal(z.occupied.priorGeometryFindings,'UNEDITED_COMPARISON')
 assert.equal(z.physicalAcceptance,false)
})

test('actual registered joined-wall edit, undo/redo and local occupied projection preserve the independent room families',()=>{
 const before=JSON.stringify(source)
 const rows=[112.5,125,150].map(d=>compare(d))
 assert.equal(new Set(rows.map(r=>r.candidate.geometryDigest)).size,3)
 for(const r of rows){
  const d=r.edit.cloakSouthShiftMm,g=verifyLightingNicheGeometry(r.candidate)
  assert.equal(g.source.scope,'explicit-unadopted-joined-wall-comparison')
  assert.equal(g.source.nativeGeometryDigest,source.sourceGeometryDigest)
  assert.notEqual(g.geometryDigest,source.sourceGeometryDigest)
  assert.equal(r.nominal.document.source.kind,'contrast-specimen')
  assert.equal(r.nominal.document.source.state,'candidate')
  assert.equal(r.nominal.sourceOccupiedAuthorityWithdrawn,true)
  assert.notEqual(r.nominal.oldDocumentDigest,r.nominal.newDocumentDigest)
  assert.deepEqual(r.nominal.history,{undoRestored:true,redoRestored:true})
  assert.deepEqual(r.nominal.grossCombinedRoomUnionMm,[0,0,4800,2650])
  assert.ok(r.nominal.actualEditorEffects.some(e=>e.consumerId==='ias-retained-study-room-and-lighting'&&e.action==='stale'))
  assert.ok(r.nominal.actualEditorEffects.some(e=>e.consumerId==='ias-niche-cloak-door-host'&&e.action==='stale'))
  assert.ok(!r.nominal.actualEditorEffects.some(e=>e.consumerId==='ias-unrelated-kitchen'))
  assert.deepEqual(g.cloakBoundsMm,[3497,1297-d,4703,2553])
  assert.deepEqual(g.storageBoxMm,[3537.5,1337.5-d,4662.5,1937.5-d])
  assert.equal(g.storageBoxMm[2]-g.storageBoxMm[0],1125)
  assert.equal(g.storageBoxMm[3]-g.storageBoxMm[1],600)
  assert.deepEqual(r.occupied.studySouthCloakFaceBeforeAfterMm,[1103,1103-d])
  assert.equal(r.occupied.studyAreaDeltaMm2,-1400*d)
  assert.equal(r.occupied.cloakAreaDeltaMm2,1206*d)
  assert.equal(r.occupied.combinedUsableFloorAreaDeltaMm2,-194*d)
  assert.equal(r.occupied.storageContained,true)
  assert.deepEqual(r.occupied.studyFurnitureStruck,[])
  assert.equal(r.occupied.retainedOpeningAndProtectedRouteUnchanged,true)
  assert.deepEqual(g.escape,source.native.escape)
  assert.deepEqual(g.studyDoor,source.native.studyDoor)
  assert.deepEqual(g.cloakDoorRoughYMm,source.native.cloakDoorRoughYMm)
  assert.equal(g.cloak.actualDoorOperation,null)
  const immutables=(w:typeof g.walls)=>w.filter(w=>!r.occupied.localWallIds.some(id=>id===w.id))
  assert.deepEqual(immutables(g.walls),immutables(source.native.walls))
  assert.ok(g.studyBandsMm.some(b=>b[3]===3150.5))
  // The actual raw aperture remains split: no wall-solid fill through a door.
  const east=g.obstacles.filter(o=>o.id==='cloak-east+18trim')
  assert.equal(east.length,2)
  assert.deepEqual(east[0]!.boxMm,[4685,1182-d,4915,1718])
  assert.deepEqual(east[1]!.boxMm,[4685,2482,4915,2668])
  assert.equal(r.occupied.priorGeometryFindings,'WITHDRAWN_FOR_EDIT')
  assert.equal(r.sourceAdopted,false)
  assert.equal(r.physicalAcceptance,false)
 }
 assert.equal(JSON.stringify(source),before,'candidate replay mutated source')
})

test('moving wall is not permission to invent or shrink storage; unsafe independent storage placement remains visible',()=>{
 const wallOnly=compare(125,0),both=compare(125,125),storageOnly=compare(0,150)
 assert.deepEqual(wallOnly.candidate.storageBoxMm,source.native.storageBoxMm)
 assert.notDeepEqual(wallOnly.candidate.storageBoxMm,both.candidate.storageBoxMm)
 assert.notEqual(wallOnly.candidate.geometryDigest,both.candidate.geometryDigest)
 assert.equal(storageOnly.occupied.storageContained,false)
 assert.deepEqual(storageOnly.candidate.cloakBoundsMm,source.native.cloakBoundsMm)
 assert.equal(storageOnly.occupied.priorGeometryFindings,'WITHDRAWN_FOR_EDIT')
 assert.equal(storageOnly.physicalAcceptance,false)
})

test('stale source, alias/core drift, invalid shift and collapsed topology cannot inherit an optimistic finding',()=>{
 assert.throws(()=>compareLightingNicheSource(source,{...choice(125),sourceGeometryDigest:'unrelated-source'}),/STALE/)
 const staleAlias=structuredClone(source)
 ;(staleAlias.native.cloak as {southFaceMm:number}).southFaceMm-=1
 assert.throws(()=>compareLightingNicheSource(staleAlias,choice(125)),/STALE/)
 const staleCore=structuredClone(source)
 ;(staleCore.native as {storageBoxMm:readonly[number,number,number,number]}).storageBoxMm=[3537.5,1337.5,4662.5,1936.5]
 assert.throws(()=>compareLightingNicheSource(staleCore,choice(125)),/STALE/)
 assert.throws(()=>compare(-1),/STALE/)
 assert.throws(()=>compare(Number.NaN),/STALE/)
 assert.throws(()=>compare(1200),/EDIT_REJECTED/)
})
