import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {sha256SemanticFingerprint,stableJsonStringify} from '../../../../compiler/core/identity.js'
import {coordinatedDevelopment,verifyDevelopment,type Development} from './development-source.js'
import {developmentFamily} from './development-drawing.js'
import {byteDigest} from './provenance.js'
const json=(x:unknown)=>JSON.stringify(x,null,2)+'\n'
export function buildDevelopment(c:Development=coordinatedDevelopment()){
 const fresh=verifyDevelopment(c), artifacts:Record<string,string>={'source-snapshot.json':json(fresh)}
 const views=developmentFamily(fresh).map(sh=>{
  const id=sh.scene.viewId
  if(sh.scene.sourceId!==fresh.digest)throw Error('Different source identity')
  const scene=json(sh.scene),svg=sh.svg()
  if(svg.includes('NaN')||svg.includes('undefined'))throw Error('Invalid drawing '+id)
  artifacts['Ovid-RC-'+id+'.scene.json']=scene
  artifacts['Ovid-RC-'+id+'.svg']=svg
  return {id,sceneDigest:sha256SemanticFingerprint(sh.scene),svgDigest:byteDigest(svg),primitiveCount:sh.scene.primitives.length}
 })
 const basis={schema:'coordinated-rc-drawing-receipt/1',sourceDigest:fresh.digest,nativePlanDigest:fresh.compiled.source.planDigest,plan50Digest:sha256SemanticFingerprint(fresh.plan50),snapshotDigest:sha256SemanticFingerprint(fresh.snapshot),producerDigest:fresh.producers.digest,views,files:Object.fromEntries(Object.entries(artifacts).map(([k,v])=>[k,byteDigest(v)]))}
 return {receipt:{...basis,digest:sha256SemanticFingerprint(basis)},artifacts}
}
export function writeOrCheck(out:string,check=false){
 const b=buildDevelopment()
 if(check){
  const saved=JSON.parse(readFileSync(join(out,'drawing-receipt.json'),'utf8'))
  if(stableJsonStringify(saved)!==stableJsonStringify(b.receipt))throw Error('Stale coordinated development receipt')
  for(const [k,v] of Object.entries(b.artifacts))if(readFileSync(join(out,k),'utf8')!==v)throw Error('Stale coordinated drawing '+k)
 }else{
  mkdirSync(out,{recursive:true})
  for(const [k,v] of Object.entries(b.artifacts))writeFileSync(join(out,k),v)
  writeFileSync(join(out,'drawing-receipt.json'),json(b.receipt))
 }
 return b.receipt
}
if(process.argv[1]?.endsWith('development-render.ts')){
 const check=process.argv[2]==='--check',out=process.argv[check?3:2]
 if(!out)throw Error('Specify output directory')
 const r=writeOrCheck(out,check);console.log(r.sourceDigest,r.nativePlanDigest,r.digest)
}
