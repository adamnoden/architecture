import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createRevisionScene} from '../../../../compiler/reference-house/georgian/layout-revision.js'
const root=import.meta.dirname
for(const format of ['BOOK','WALL'] as const)for(const level of ['GROUND','FIRST'] as const)for(const variant of (level==='GROUND'?['A','B']:['B']) as ('A'|'B')[]){
 const scale=format==='BOOK'?100:50,source=createRevisionScene(level,scale)
 const scene=JSON.parse(await readFile(resolve(root,'.work',`${level.toLowerCase()}-${variant}-${format}.scene.json`),'utf8'))
 const svg=await readFile(resolve(root,'.work',`${level.toLowerCase()}-${variant}-${format}.svg`),'utf8')
 assert.equal(scene.scaleDenominator,scale)
 assert.equal(scene.widthMm,format==='BOOK'?176:420)
 assert.equal(scene.heightMm,format==='BOOK'?250:594)
 const dx=format==='BOOK'?(level==='GROUND'?2:10):0,dy=format==='BOOK'?28:-20
 for(const p of source.primitives){
  if(['scope','clearances','scale','scale-label','bar','tick-0','tick-1','tick-2','tick-3','north'].includes(p.id))continue
  const q=scene.primitives.find((n:any)=>n.id===p.id);assert(q,`lost source primitive ${p.id}`)
  if(format==='BOOK'&&p.metadata?.composedObject==='architectural-dimension'){
   if(p.kind==='text')assert.equal(q.value,p.value)
   if(p.kind==='line'&&p.id.includes('-witness-'))assert.deepEqual(q.a,{x:p.a.x+dx,y:p.a.y+dy},'Dimension measured endpoint changed')
   continue
  }
  if(p.kind==='path')assert.deepEqual(q.rings,p.rings.map(r=>r.map(v=>({x:v.x+dx,y:v.y+dy}))),`path geometry changed ${p.id}`)
  if(p.kind==='line')for(const key of ['a','b'] as const)assert.deepEqual(q[key],{x:p[key].x+dx,y:p[key].y+dy},`line geometry changed ${p.id}`)
  if(p.kind==='rect')for(const key of ['x','y','width','height'] as const)assert.equal(q[key],p[key]+(key==='x'?dx:key==='y'?dy:0))
 }
 const bar=scene.primitives.find((p:any)=>p.id==='proof-scale')
 assert.equal(bar.b.x-bar.a.x,3000/scale)
 assert.equal((svg.match(/id="title"/g)||[]).length,1)
 assert.equal((svg.match(/id="desc"/g)||[]).length,1)
 assert(!svg.includes('<svg x='),'Rejected inset montage must not recur')
 assert(svg.includes('stroke-width:0.18'))
 assert(svg.includes('font-size:2.293px'))
 const weather=scene.primitives.filter((p:any)=>p.metadata?.layerRole==='weathering-leaf')
 assert(weather.length>0)
 if(variant==='B')assert(weather.every((p:any)=>p.fill==='ink'))
}
console.log('PASS: six candidate scale/page checks; all retained architectural vectors unchanged; dimension measured endpoints preserved; minima and SVG identity checked.')
