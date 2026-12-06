import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {createRevisionScene,layoutRevision,revisionOpenings} from '../../../../compiler/reference-house/georgian/layout-revision.js'
import {readGeorgianDesignSnapshot} from '../../../../compiler/reference-house/current-design/georgian-source.js'
import {prepareCurrentDesignCompile} from '../../../../compiler/reference-house/current-design/compile.js'
import {createBookPageScene} from '../../../../compiler/reference-house/georgian/book-composition.js'
import {renderDrawingSceneV2SvgWithTokens} from '../../../../compiler/publication-drawing-v2/svg.js'
import {translateDrawingPrimitive} from '../../../../compiler/publication-drawing-v2/composition.js'
import {PUBLICATION_DRAWING_TOKENS} from '../../../../compiler/publication-drawing/tokens.js'
import {PLT_CANDIDATE_TOKENS} from '../../../../compiler/publication-drawing-v2/plt-candidate-tokens.js'
import type {DrawingPrimitiveV2,DrawingSceneV2} from '../../../../compiler/publication-drawing-v2/model.js'
export const candidateTokens={...PUBLICATION_DRAWING_TOKENS,fontFamily:PLT_CANDIDATE_TOKENS.fontFamily}
const root=import.meta.dirname,output=resolve(root,'.work');await mkdir(output,{recursive:true})
const snapshot=readGeorgianDesignSnapshot(),compile=prepareCurrentDesignCompile(snapshot)
const compilePlans=(scaleDenominator:100|50)=>{
 const result=compile.plans({scaleDenominator})
 if(result.status!=='NOMINAL_PLAN_ONLY')throw Error('Rich nominal specimen requires the admitted nominal plan basis; no historical fallback is permitted')
 return result
}
const hash=(v:string)=>createHash('sha256').update(v).digest('hex')
const furniture=new Set(['scope','clearances','scale','scale-label','bar','tick-0','tick-1','tick-2','tick-3','north'])
const title=(id:string,x:number,y:number,value:string,role:'label'|'note'|'marker'='note'):DrawingPrimitiveV2=>({kind:'text',id,x,y,value,role})
export function applyPlanTreatment(source:DrawingSceneV2,variant:'A'|'B'):DrawingSceneV2{
 const scene=structuredClone(source)
 scene.primitives=scene.primitives.filter(q=>!furniture.has(q.id)).map(q=>{
  if(q.kind==='path'&&q.metadata?.topology==='joined-wall-assembly-band'){
   // Every retained leaf is the source's nominal assembly band. White cavity remains unpainted.
   return variant==='A'?{...q,stroke:undefined,strokeOpacity:undefined}: {...q,stroke:undefined,strokeOpacity:undefined,fill:'ink' as const}
  }
  if(q.kind==='path'&&q.metadata?.topology==='joined-wall-region'){
   return {...q,stroke:variant==='A'?'profile' as const:'cut' as const,...(q.fill!=='none'?{fill:variant==='A'?'faint' as const:'ink' as const}:{})}
  }
  if(q.kind==='line'&&q.metadata?.openingRole==='door'&&q.id.includes('-leaf-'))return {...q,role:'primary' as const}
  if(variant==='B'&&q.kind==='line'&&Boolean(q.metadata?.stair)&&!q.dash&&!q.id.includes('-riser-'))return {...q,role:'primary' as const}
  return q
 })
 return scene
}
function scaleBar(scene:DrawingSceneV2,x:number,y:number,den:number){
 const n=3000/den
 scene.primitives.push({kind:'line',id:'proof-scale',a:{x,y},b:{x:x+n,y},role:'primary'})
 for(let i=0;i<4;i++)scene.primitives.push({kind:'line',id:'proof-scale-tick-'+i,a:{x:x+i*n/3,y:y-1},b:{x:x+i*n/3,y:y+1},role:'secondary'})
 scene.primitives.push(title('proof-scale-zero',x,y+5,'0'),title('proof-scale-label',x+n-4,y+5,'3 m'),title('proof-ratio',x-20,y,`1:${den}`,'marker'))
}
export function createCandidate(level:'GROUND'|'FIRST',variant:'A'|'B',format:'BOOK'|'WALL'){
 const den=format==='BOOK'?100:50,raw=compilePlans(den).plans[level],s=applyPlanTreatment(raw,variant)
 const origin=den===100?{x:22,y:20}:{x:90,y:150},target=den===100?{x:level==='GROUND'?24:32,y:48}:{x:90,y:130}
 s.primitives=s.primitives.map(q=>translateDrawingPrimitive(q,target.x-origin.x,target.y-origin.y))
 if(format==='BOOK'){
  const depthLine=s.primitives.find(q=>q.id==='depth-dimension-line')
  if(depthLine?.kind!=='line')throw Error('Missing source dimension; no guessed annotation placement')
  const shift=target.x-10-depthLine.a.x
  s.primitives=s.primitives.map(q=>{
   if(q.metadata?.dimensionId!=='depth')return q
   if(q.kind==='line')return q.id.includes('-witness-')?{...q,b:{...q.b,x:q.b.x+shift}}:{...q,a:{...q.a,x:q.a.x+shift},b:{...q.b,x:q.b.x+shift}}
   if(q.kind==='text')return {...q,x:q.x+shift}
   throw Error('Unsupported dimension primitive')
  })
 }
 s.widthMm=den===100?176:420;s.heightMm=den===100?250:594
 s.viewId=`DRAWING-OFFENSIVE-${level}-${variant}-${format}`
 s.description=`Nominal book layout RH-LAYOUT-REVISION-02. ${variant==='A'?'Quiet hierarchy, retained white cavity.':'Cut matter and source-derived aperture/stair scrutiny.'} No occupied SW200 geometry; no construction selection.`
 s.primitives.push(title('plate-title',target.x,den===100?17:48,level==='GROUND'?'Ground floor':'First floor','label'))
 s.primitives.push(title('north',target.x+10800/den,target.y-6,'N ↑','marker'))
 {
  scaleBar(s,target.x+90*(100/den),target.y+12000/den+15,den)
  s.primitives.push(title('caption-1',target.x,target.y+12000/den+30,level==='GROUND'?'Entrance, open court and garden share one axis.':'Four bedrooms around the open court.'))
  s.primitives.push(title('caption-2',target.x,target.y+12000/den+35,'Nominal book layout; openings and stair remain provisional.'))
  s.primitives.push(title('caption-3',target.x,target.y+12000/den+40,'Assembly depths are reservations; no technical acceptance.'))
 }
 return s
}
const manifest:any={main:'fd28d0c56b6627352e990ebddee0397fd8c913f3',source:layoutRevision.id,sourceBasis:'nominal book layout, not occupied SW200 design comparison',sourceGeometryHash:hash(JSON.stringify({layoutRevision,groundOpenings:revisionOpenings('GROUND'),firstOpenings:revisionOpenings('FIRST')})),format:{BOOK:[176,250,100],WALL:[420,594,50]},candidateTokens,baselineTokens:PLT_CANDIDATE_TOKENS,architectureChanged:false,currentDesign:{schema:snapshot.schema,source:snapshot.source,documentSha256:hash(JSON.stringify(snapshot)),receipts:[100,50].map(scale=>{const r=compilePlans(scale as 100|50);return {source:r.source,method:r.method,status:r.status,diagnostics:r.diagnostics}})},files:{}}
for(const format of ['BOOK','WALL'] as const){
 const baseline=format==='BOOK'?createBookPageScene(2,'b5')!:createRevisionScene('GROUND',50)
 const baselineSvg=renderDrawingSceneV2SvgWithTokens(baseline,PLT_CANDIDATE_TOKENS)
 await writeFile(resolve(output,`ground-baseline-${format}.svg`),baselineSvg)
 await writeFile(resolve(output,`ground-baseline-${format}.scene.json`),JSON.stringify(baseline,null,2)+'\n')
 for(const level of ['GROUND','FIRST'] as const)for(const variant of (level==='GROUND'?['A','B']:['B']) as ('A'|'B')[]){
  const scene=createCandidate(level,variant,format),name=`${level.toLowerCase()}-${variant}-${format}`
  let svg=renderDrawingSceneV2SvgWithTokens(scene,candidateTokens)
  // The rejected BOOK montage is retained in the comparison record, not regenerated as a candidate.
  await writeFile(resolve(output,name+'.svg'),svg)
  await writeFile(resolve(output,name+'.scene.json'),JSON.stringify(scene,null,2)+'\n')
  manifest.files[name]={svgSha256:hash(svg),sceneSha256:hash(JSON.stringify(scene)),shellPaperMm:format==='BOOK'?{x:level==='GROUND'?24:32,y:48,width:120,height:120}:{x:90,y:130,width:240,height:240},insetScale:null}
 }
}
await writeFile(resolve(output,'nominal-current-design.json'),JSON.stringify(snapshot,null,2)+'\n')
await writeFile(resolve(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
console.log('Eight source-bound plan proofs prepared: two ground alternatives and the selected B first-floor transfer.')
