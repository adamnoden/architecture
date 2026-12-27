/** Independent cold verification of signed browser captures, using original engine
 * operations and canonical Plant case methods, never the bridge or its verifier. */
import assert from 'node:assert/strict'
import { createHash, createPublicKey, verify } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { beginDesignEdit, applyDesignEdit, applyJoinedWallDesignEdit, editBase, replayDesignEdit, saveDesignDraft } from '../../../compiler/reference-house/current-design/edit.ts'
import { createCandidatePlanScene } from '../../../compiler/reference-house/current-design/candidate-plan.ts'
import { inspectNominalGeometry } from '../../../compiler/reference-house/current-design/nominal-geometry.ts'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.ts'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.ts'
import { resolveCurrentDesign } from '../../../compiler/reference-house/current-design/resolve.ts'
import { readPlantPavilionCase, compilePlantPavilion } from '../../../compiler/reference-house/current-design/plant-pavilion.ts'
import { readProjectedDraftSource } from './projected-draft-source.ts'
const hash = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex')
const args = process.argv.slice(2)
assert.equal(args.shift(), '--key', 'Pass --key <actual bridge public JWK> <signed browser receipt JSON...>')
const keyFile = args.shift()
assert.ok(keyFile && args.length, 'Require actual saved bridge key and signed browser receipt JSON(s)')
const key = createPublicKey({key:JSON.parse(readFileSync(keyFile,'utf8')),format:'jwk'})
const receipts = []
function collect(value, path) {
  if (value === null || typeof value !== 'object') return
  if (value.reply?.schema === 'ade-mixed-plant-projection-reply/1' && typeof value.signature === 'string') {
    assert.equal(verify('sha256', Buffer.from(JSON.stringify(value.reply)), {key,dsaEncoding:'ieee-p1363'}, Buffer.from(value.signature,'base64url')),true,
      'Actual bridge signature failed independent cold verification')
    receipts.push({reply:value.reply,path}); return
  }
  if (value.schema === 'ade-mixed-plant-projection-reply/1') return
  for (const child of Object.values(value)) collect(child,path)
}
for (const path of args) collect(JSON.parse(readFileSync(path, 'utf8')),path)
assert.ok(receipts.length, 'No actual projected reply in captures')
const accepted = readGeorgianDesignSnapshot()
const source = readProjectedDraftSource()
const basis = {sourceRevision:source.sourceRevision,sourceDesignJson:JSON.stringify(accepted),
  initialY:accepted.storeys.GROUND.partitions.find(wall=>wall.id==='GROUND/cloak-south').from[1]}
assert.equal(JSON.stringify(source.design),basis.sourceDesignJson)
const resolved = resolveCurrentDesign(accepted)
const acceptedFirst = JSON.stringify(accepted.storeys.FIRST)
const checked = []
// Independent native operation replay: no use of proposed journal adapter,
// browser verifier, projection helper, or native bridge. Replay even hidden redo.
const exact=(value,fields)=>value!==null && typeof value==='object' && !Array.isArray(value)
  && Object.keys(value).length===fields.length && fields.every(field=>Object.hasOwn(value,field))
function directReplay(req) {
  assert.ok(exact(req,['schema','requestId','sourceRevision','base','portable','document']))
  assert.equal(req.schema,'ade-mixed-plant-projection-request/1')
  assert.equal(req.sourceRevision,basis.sourceRevision)
  assert.ok(exact(req.base,['sessionId','revision','designJson']))
  assert.equal(typeof req.base.sessionId,'string')
  assert.ok(req.base.sessionId.trim())
  const portable = JSON.parse(req.portable)
  assert.ok(exact(portable,['schema','sourceRevision','sourceDesignJson','candidateId','timeline','cursor','document']))
  assert.equal(portable.schema,'ade-mixed-nominal-draft/1')
  assert.equal(portable.sourceRevision,basis.sourceRevision)
  assert.equal(portable.sourceDesignJson,basis.sourceDesignJson)
  assert.match(portable.candidateId,/^SPECIMEN-ADE-MIXED-[A-Za-z0-9_-]+$/)
  assert.notEqual(portable.candidateId,'SPECIMEN-ADE-MIXED-BASIS-PROBE')
  assert.ok(Array.isArray(portable.timeline) && portable.timeline.length<=256)
  assert.ok(Number.isSafeInteger(portable.cursor) && !Object.is(portable.cursor,-0)
    && portable.cursor>=0 && portable.cursor<=portable.timeline.length)
  assert.equal(portable.document,req.document)
  let state=beginDesignEdit(accepted,req.base.sessionId,portable.candidateId)
  const canonicalOperations=[]
  for (const op of portable.timeline) {
    const old = state
    let applied
    if (op.kind==='resize-plant-opening') {
      assert.ok(exact(op,['kind','widthMm']))
      assert.ok(Number.isFinite(op.widthMm) && !Object.is(op.widthMm,-0))
      applied=applyDesignEdit(state,{schema:'current-design-edit/1',units:'mm',base:editBase(state),
        operations:[{kind:'resize-opening',level:'GROUND',openingId:'GROUND/plant-replacement',hostWallId:'GROUND/outer-east',widthMm:op.widthMm}]},[])
      canonicalOperations.push({kind:op.kind,widthMm:op.widthMm})
    } else {
      assert.equal(op.kind,'move-joined-wall')
      assert.ok(exact(op,['kind','coordinateMm']))
      assert.ok(Number.isFinite(op.coordinateMm) && !Object.is(op.coordinateMm,-0))
      applied=applyJoinedWallDesignEdit(state,{schema:'current-design-edit/1',units:'mm',base:editBase(state),
        operations:[{kind:'move-joined-wall',level:'GROUND',wallId:'GROUND/cloak-south',coordinateMm:op.coordinateMm,
          incidentWallIds:['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],
          adjacentRoomIds:['GROUND/G-STUDY','GROUND/G-CLOAK'],basisDesignJson:JSON.stringify(state.design)}]},[])
      canonicalOperations.push({kind:op.kind,coordinateMm:op.coordinateMm})
    }
    assert.equal(applied.status,'applied')
    state=applied.state
    assert.notEqual(state,old,'Reject empty retained history operation')
  }
  for(let cursor=portable.timeline.length;cursor>portable.cursor;cursor--) {
    const undone=replayDesignEdit(state,editBase(state),'undo',[])
    assert.equal(undone.status,'applied')
    state=undone.state
  }
  const authored=saveDesignDraft(state)
  // Exact canonical serialization detects unbound extra/duplicate fields in the
  // raw portable document and operation entries, not just parsed equality.
  assert.equal(JSON.stringify({schema:portable.schema,sourceRevision:portable.sourceRevision,
    sourceDesignJson:portable.sourceDesignJson,candidateId:portable.candidateId,timeline:canonicalOperations,
    cursor:portable.cursor,document:authored}),req.portable)
  assert.equal(authored,req.document)
  assert.equal(JSON.stringify(state.design),req.base.designJson)
  assert.ok(Number.isSafeInteger(req.base.revision) && !Object.is(req.base.revision,-0) && req.base.revision>=state.revision)
  assert.equal((req.base.revision-state.revision)%2,0)
  if(portable.timeline.length===0) assert.equal(req.base.revision,0)
  return {editor:state,cursor:portable.cursor,timeline:canonicalOperations}
}
for (const {reply,path} of receipts) {
  const req=reply.request
  const body={schema:reply.schema,request:req,projection:reply.projection,case:reply.case,result:reply.result}
  assert.equal(reply.replyHash,hash(body),'Actual reply raw body digest')
  // When replaying the browser's phase captures, also compare the actual POST
  // and DOM receipt/document alongside the signed envelope.
  const stem=path.endsWith('.native-envelope.json')?path.slice(0,-'.native-envelope.json'.length):null
  if(stem && existsSync(stem+'.request.json')) {
    assert.equal(readFileSync(stem+'.request.json','utf8'),JSON.stringify(req),'Browser POST bytes differ')
  }
  if(stem && existsSync(stem+'.document.json')) {
    assert.equal(readFileSync(stem+'.document.json','utf8'),req.document,'Browser authored bytes differ')
  }
  if(stem && existsSync(stem+'.plant-receipt.json')) {
    assert.deepEqual(JSON.parse(readFileSync(stem+'.plant-receipt.json','utf8')),reply,'Browser displayed receipt differs')
  }
  if(stem && existsSync(stem+'.projection-document.json'))
    assert.equal(readFileSync(stem+'.projection-document.json','utf8'),reply.projection.document)
  const mixed=directReplay(req)
  let nominalChecks=null
  if(stem && existsSync(stem+'.nominal-receipt.json')) {
    const nominal=JSON.parse(readFileSync(stem+'.nominal-receipt.json','utf8'))
    assert.equal(nominal.schema,'ade-proposed-mixed-review/1')
    assert.equal(nominal.sourceRevision,basis.sourceRevision)
    assert.deepEqual(nominal.sourcePins,source.sourcePins)
    assert.deepEqual(nominal.base,{sessionId:req.base.sessionId,revision:req.base.revision})
    assert.equal(nominal.candidateId,mixed.editor.design.source.id)
    assert.deepEqual(nominal.timeline,mixed.timeline)
    assert.equal(nominal.cursor,mixed.cursor)
    assert.equal(nominal.documentHash,hash(req.document))
    assert.deepEqual(nominal.nominalGeometry,inspectNominalGeometry(mixed.editor.design))
    const baseline=beginDesignEdit(accepted,'cold-nominal-initial',mixed.editor.design.source.id).design
    const sceneHashes=(design)=>{
      const ground=createCandidatePlanScene(design,'GROUND'), first=createCandidatePlanScene(design,'FIRST')
      return {groundHash:hash(ground),firstHash:hash(first),groundSvgHash:hash(renderDrawingSceneV2Svg(ground)),
        firstSvgHash:hash(renderDrawingSceneV2Svg(first))}
    }
    const initialHashes=sceneHashes(baseline), currentHashes=sceneHashes(mixed.editor.design)
    for(const [key,value] of Object.entries(initialHashes)) assert.equal(nominal.initial[key],value,'Cold initial '+key)
    for(const [key,value] of Object.entries(currentHashes)) assert.equal(nominal.current[key],value,'Cold current '+key)
    assert.equal(initialHashes.firstHash,currentHashes.firstHash)
    assert.equal(initialHashes.firstSvgHash,currentHashes.firstSvgHash)
    assert.equal(nominal.plantEvidence.state,'withheld')
    assert.equal(nominal.plantEvidence.computed,false)
    assert.equal(nominal.plantEvidence.projection,null)
    assert.ok(nominal.holds.some(item=>item.domain==='occupied-services' && item.state==='withheld'))
    assert.ok(nominal.holds.some(item=>item.domain==='study-fitted' && item.state==='withheld'))
    nominalChecks={initialHashes,currentHashes,geometryCheckSha256:hash(nominal.nominalGeometry),holdsSha256:hash(nominal.holds)}
  }
  const ground = mixed.editor.design.storeys.GROUND
  const width = ground.openings.find(v=>v.id==='GROUND/plant-replacement').widthMm
  assert.equal(JSON.stringify(mixed.editor.design.storeys.FIRST), acceptedFirst)
  // Independently undo precisely the one registered wall displacement from
  // current mixed geometry, comparing against the fresh accepted-source Plant edit.
  const inverse = applyJoinedWallDesignEdit(mixed.editor, {
    schema:'current-design-edit/1', units:'mm', base:editBase(mixed.editor),
    operations:[{kind:'move-joined-wall',level:'GROUND',wallId:'GROUND/cloak-south',
      coordinateMm:basis.initialY,incidentWallIds:['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],
      adjacentRoomIds:['GROUND/G-STUDY','GROUND/G-CLOAK'],basisDesignJson:JSON.stringify(mixed.editor.design)}],
  }, [])
  assert.equal(inverse.status,'applied')
  const candidateId = 'SPECIMEN-ADE-PLANT-PROJECTION-' + mixed.editor.design.source.id.slice('SPECIMEN-ADE-MIXED-'.length)
  const draft = beginDesignEdit(accepted, 'cold-review-' + req.requestId, candidateId)
  const direct = applyDesignEdit(draft, {
    schema:'current-design-edit/1',units:'mm',base:editBase(draft),
    operations:[{kind:'resize-opening',level:'GROUND',openingId:'GROUND/plant-replacement',hostWallId:'GROUND/outer-east',widthMm:width}],
  }, [])
  assert.equal(direct.status,'applied')
  assert.equal(JSON.stringify({...inverse.state.design,source:direct.state.design.source}),JSON.stringify(direct.state.design))
  assert.equal(JSON.stringify(direct.state.design.storeys.FIRST), acceptedFirst)
  const doc=saveDesignDraft(direct.state)
  assert.equal(doc,reply.projection.document)
  assert.equal(candidateId,reply.projection.candidateId)
  assert.equal(width,reply.projection.widthMm)
  const authored=readPlantPavilionCase(resolved,JSON.parse(doc))
  assert.deepEqual(authored,reply.case)
  const result=compilePlantPavilion(resolved,authored)
  assert.deepEqual(result,reply.result)
  assert.equal(result.physicalAcceptance,false)
  assert.equal(result.siteAcceptance,false)
  assert.equal(result.fittedClearance,null)
  const wallY=ground.partitions.find(v=>v.id==='GROUND/cloak-south').from[1]
  if (wallY !== basis.initialY) {
    const mixedCase=readPlantPavilionCase(resolved,JSON.parse(req.document))
    assert.throws(()=>compilePlantPavilion(resolved,mixedCase),/Only the Plant door width may change/)
  }
  if (width===1200) {
    assert.equal(result.status,'RAW_GEOMETRY_ONLY')
    assert.equal(result.cargoSurplus,200)
    assert.deepEqual(result.sleeveMargins,[270,270])
  } else if (width===600) {
    assert.equal(result.status,'WITHHELD')
    assert.equal(result.cargoSurplus,-400)
    assert.deepEqual(result.sleeveMargins,[-30,-30])
    assert.equal(result.projection,null)
  }
  checked.push({capture:path,signatureVerified:true,replyHash:reply.replyHash,requestId:req.requestId,session:req.base.sessionId,revision:req.base.revision,widthMm:width,wallY,
    cursor:mixed.cursor,timelineLength:mixed.timeline.length,portableSha256:hash(req.portable),mixedDocumentSha256:hash(req.document),
    projectionDocumentSha256:hash(doc),caseSha256:hash(authored),outputSha256:hash(result),
    caseDigest:result.caseDigest,draftDigest:result.draftDigest,status:result.status,
    nominalChecks,rawY:result.rawY,sleeveMargins:result.sleeveMargins,cargoSurplus:result.cargoSurplus,projection:result.projection})
}
assert.ok(checked.some(v=>v.widthMm===1200) && checked.some(v=>v.widthMm===600),'Require actual browser captures of both requested cases')
console.log(JSON.stringify({schema:'ade-projected-plant-independent-cold/1',cases:checked,firstStoreySha256:hash(acceptedFirst)},null,2))
