import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { sha256SemanticFingerprint, stableJsonStringify } from '../../../../compiler/core/identity.js'
import { candidate, verifyCandidateBasis, type Candidate } from './source.js'
import { family } from './drawing.js'
import { byteDigest } from './provenance.js'

const json=(x:unknown)=>JSON.stringify(x,null,2)+'\n'
const sceneName=(id:string)=>'Ovid-datum-'+id+'.scene.json'
const svgName=(id:string)=>'Ovid-datum-'+id+'.svg'

/** Two-level identity avoids a circular hash: the source identity includes the
 * actual compiler result and full snapshot; the drawing receipt includes all
 * rendered scene geometry, text, and final SVGs carrying that source identity. */
export function buildDrawingReceipt(c:Candidate=candidate()) {
 c=verifyCandidateBasis(c)
 const sheets=family(c)
 const artifacts:Record<string,string>={}
 artifacts['source-snapshot.json']=json({schema:c.schema,data:c.data,snapshot:c.snapshot,compiled:c.compiled,producers:c.producers,digest:c.digest,status:'unselected',physicalAcceptance:false})
 const views=sheets.map(s=>{
  const id=s.scene.viewId,scene=s.scene,svg=s.svg()
  if(scene.sourceId!==c.digest)throw Error('Drawing source mismatch')
  artifacts[sceneName(id)]=json(scene)
  artifacts[svgName(id)]=svg
  return {id,sceneDigest:sha256SemanticFingerprint(scene),
   primitivesDigest:sha256SemanticFingerprint(scene.primitives),
   textDigest:sha256SemanticFingerprint(scene.primitives.filter(p=>p.kind==='text')),
   primitiveCount:scene.primitives.length,svgDigest:byteDigest(svg)}
 })
 const core={schema:'architectural-drawing-receipt/2',sourceDigest:c.digest,
  sourceSnapshotDigest:sha256SemanticFingerprint(c.snapshot),
  nativePlanDigest:c.compiled.source.planDigest,
  nativeFirstSceneDigest:sha256SemanticFingerprint(c.compiled.plans.FIRST),
  nativeFirstPrimitivesDigest:sha256SemanticFingerprint(c.compiled.plans.FIRST.primitives),
  nativeFirstRoomLabelsDigest:sha256SemanticFingerprint(c.snapshot.storeys.FIRST.rooms.map(r=>({id:r.id,label:r.label}))),
  compiledDigest:sha256SemanticFingerprint(c.compiled),producerDigest:c.producers.digest,
  views,files:Object.fromEntries(Object.entries(artifacts).map(([name,bytes])=>[name,byteDigest(bytes)]))}
 const receipt={...core,digest:sha256SemanticFingerprint(core)}
 return {receipt,artifacts}
}
export type DrawingReceipt=ReturnType<typeof buildDrawingReceipt>['receipt']
/** Regenerate actual source, compiler, scenes, labels and bytes. A claimed
 * new hash alone never authenticates an old receipt or old output. */
export function verifyDrawingReceipt(receipt:unknown,artifacts:Record<string,string>,c:Candidate=candidate()) {
 const fresh=buildDrawingReceipt(c)
 if(stableJsonStringify(receipt)!==stableJsonStringify(fresh.receipt))throw Error('Stale or substituted drawing receipt')
 if(stableJsonStringify(artifacts)!==stableJsonStringify(fresh.artifacts))throw Error('Stale or substituted drawing artifact')
 return fresh.receipt
}
export function writeDrawingFamily(out:string,c:Candidate=candidate()){
 const built=buildDrawingReceipt(c)
 mkdirSync(out,{recursive:true})
 for(const [name,bytes] of Object.entries(built.artifacts))writeFileSync(join(out,name),bytes)
 writeFileSync(join(out,'drawing-receipt.json'),json(built.receipt))
 return built.receipt
}
export function checkDrawingFamily(out:string,c:Candidate=candidate()){
 const receipt=JSON.parse(readFileSync(join(out,'drawing-receipt.json'),'utf8'))
 // Never trust receipt-supplied filenames or arbitrary paths.
 const filenames=Object.keys(buildDrawingReceipt(c).artifacts)
 const artifacts=Object.fromEntries(filenames.map(name=>[name,readFileSync(join(out,name),'utf8')]))
 return verifyDrawingReceipt(receipt,artifacts,c)
}
