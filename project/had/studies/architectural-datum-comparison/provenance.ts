import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, relative, resolve, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { sha256SemanticFingerprint } from '../../../../compiler/core/identity.js'

const root=fileURLToPath(new URL('../../../../',import.meta.url))
const here='project/had/studies/architectural-datum-comparison/'
const entryPoints=['source.ts','drawing.ts','receipt.ts','render.ts','provenance.ts'].map(p=>here+p)
const owningData=[
 'project/had/studies/water-replan.json',
 'project/mat/studies/whole-house-service-baseline.json',
 'project/str/studies/steel-precast-rear-endplate.json',
 'project/str/studies/steel-precast-upper-envelope-core.json',
 here+'coordination-native.json',here+'coordination-proof.ts',
 'project/had/studies/detached-pavilion-case.json',
 'project/had/studies/detached-pavilion-result.json',
 'package.json','package-lock.json','tsconfig.json','.nvmrc'
]
export const byteDigest=(bytes:Buffer|string)=>createHash('sha256').update(bytes).digest('hex')
/**
 * Hash every local static runtime import reachable from the drawing entry
 * points, plus explicit file-read inputs and the dependency lock. The
 * synchronous plans-only path never executes lazy engineering imports.
 * Full source bytes, not Git status or a reported revision, govern.
 */
export function producerManifest(extra:string[]=[] ) {
 const files=new Map<string,string>(),external=new Set<string>()
 const pathId=(p:string)=>{
  const rel=relative(root,p).replaceAll('\\','/')
  if(!rel||rel.startsWith('../')||isAbsolute(rel))throw Error('Producer path outside repository: '+rel)
  return rel
 }
 const local=(from:string,spec:string)=>{
  const abs=resolve(dirname(from),spec)
  const choices=[abs,abs.replace(/\.js$/,'.ts'),abs.replace(/\.mjs$/,'.mts'),abs.replace(/\.cjs$/,'.cts'),abs+'.ts',abs+'.json']
  const found=choices.find(p=>existsSync(p))
  if(!found)throw Error('Missing static producer '+spec+' from '+pathId(from))
  return found
 }
 const visit=(p:string)=>{
  const id=pathId(p)
  if(files.has(id))return
  const bytes=readFileSync(p)
  files.set(id,byteDigest(bytes))
  if(!/\.[cm]?[jt]sx?$/.test(p))return
  const ast=ts.createSourceFile(p,bytes.toString('utf8'),ts.ScriptTarget.Latest,true)
  for(const node of ast.statements){
   if(!ts.isImportDeclaration(node)&&!ts.isExportDeclaration(node))continue
   if(ts.isImportDeclaration(node)&&node.importClause?.isTypeOnly)continue
   if(ts.isExportDeclaration(node)&&node.isTypeOnly)continue
   const spec=node.moduleSpecifier
   if(!spec||!ts.isStringLiteralLike(spec))continue
   if(spec.text.startsWith('.'))visit(local(p,spec.text))
   else external.add(spec.text)
  }
 }
 for(const p of [...entryPoints,...owningData,...extra])visit(resolve(root,p))
 const sources=Object.fromEntries([...files].sort(([a],[b])=>a<b?-1:a>b?1:0))
 const manifest={schema:'architectural-producers/1',entryPoints,owningData,extra:[...new Set(extra)].sort(),sources,externalImports:[...external].sort()}
 return {...manifest,digest:sha256SemanticFingerprint(manifest)}
}
