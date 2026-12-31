
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {pathToFileURL,fileURLToPath} from 'node:url'
const sha=b=>createHash('sha256').update(b).digest('hex'), root=process.cwd()+'/'
const raw=fs.readFileSync(root+'receipts/source-snapshot.json'), rawSHA='2f36805faa35f00629cb09c3c5c709e71b185e0b45def15b910bc411b2b0b6e3'
assert.equal(sha(raw),rawSHA)
assert.equal(sha(fs.readFileSync(root+'study.zip')),'d8ac19399057b59ef99553d905861a5115ff706b551239b5e13bedda65ec47e4')
const a=JSON.parse(raw),base=a.snapshot,rooms=a.data.coordinationDevelopment.rooms,ids=a.producers.sources
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v}
freeze(a)
const loaded=new Set()
const bound=p=>{assert.ok(Object.hasOwn(ids,p));const b=fs.readFileSync(root+p);assert.equal(sha(b),ids[p],p);loaded.add(p);return b}
const hooks=registerHooks({
 resolve(s,c,next){if(s.startsWith('node:'))return next(s,c);assert.match(s,/^\.\.?\//);return next(s.replace(/\.js$/,'.ts'),c)},
 load(u,c,next){if(u.startsWith('node:'))return next(u,c);const f=fileURLToPath(u);assert.ok(f.startsWith(root)&&f.endsWith('.ts'));return {format:'module',source:stripTypeScriptTypes(bound(f.slice(root.length)).toString(),{mode:'transform'}),shortCircuit:true}}
})
const imp=p=>import('./'+p)
const {stableJsonStringify:key}=await imp('compiler/core/identity.ts')
const {admitDesignSnapshot:admit}=await imp('compiler/reference-house/current-design/snapshot.ts')
const {createCandidatePlanScene:plan}=await imp('compiler/reference-house/current-design/candidate-plan.ts')
const {developmentWalls:walls}=await imp('project/had/studies/architectural-datum-comparison/development-layout.ts')
const {developMatRoof:mat,matRoofSources}=await imp('project/had/studies/architectural-datum-comparison/development-mat-roof.ts')
hooks.deregister()
const model=freeze(JSON.parse(bound('project/had/studies/water-replan.json')).model)
for(const p of matRoofSources)bound(p)
const ref=a.data.coordinationDevelopment.matRoof
function guardPins(){assert.equal(sha(fs.readFileSync(root+'receipts/source-snapshot.json')),rawSHA);assert.equal(sha(fs.readFileSync(root+'study.zip')),'d8ac19399057b59ef99553d905861a5115ff706b551239b5e13bedda65ec47e4');for(const p of loaded)bound(p)}
function one(items,id){const v=items.filter(o=>o.id===id);assert.equal(v.length,1,id);return v[0]}
const pId='FIRST/principal-door', bId='FIRST/bed4-door'
const door=(x,id)=>one(x.storeys.FIRST.openings,id)
function scope(input){
 const copy=structuredClone(input),p=door(copy,pId),b=door(copy,bId),p0=door(base,pId),b0=door(base,bId)
 assert.ok([975,1050].includes(p.widthMm),'Principal width outside reviewed comparisons')
 assert.ok(Number.isSafeInteger(p.centreMm)&&p.centreMm>=8537&&p.centreMm<=8636,'Principal centre outside bounded reviewed joint comparison')
 for(const k of ['widthMm','centreMm'])p[k]=p0[k]
 assert.ok(Number.isSafeInteger(b.centreMm)&&Math.abs(b.centreMm-b0.centreMm)<=400)
 b.centreMm=b0.centreMm
 assert.deepEqual(copy,base,'Unsupported unrelated or stale snapshot')
}
const occ=freeze([...rooms.furniture.map(f=>({id:f.id,room:f.room,kind:'placed-body',plan:f.plan})),...rooms.emitters.map(e=>({id:e.id,room:e.room,kind:'selected-emitter-plan',plan:e.plan}))])
assert.equal(new Set(occ.map(o=>o.id)).size,occ.length)
for(const o of occ)if(o.plan!==null){assert.equal(o.plan.length,4);assert.ok(o.plan.every(Number.isFinite));assert.ok(o.plan[2]>0&&o.plan[3]>0)}
const occDigest=sha(key(occ)),eps=1e-6
assert.deepEqual(admit(base),base);assert.deepEqual(walls(base),a.data.upperWalls)
assert.deepEqual(plan(base,'FIRST',50),a.plan50.plans.FIRST)
assert.deepEqual(mat(model,walls(base),a.data.roof,rooms),ref)
// relation and swingChecks below are exact unchanged geometry code taken from old independent witness.
function relation(H,C,O,b){
 const vc=C.map((x,i)=>x-H[i]),vo=O.map((x,i)=>x-H[i])
 const ci=Math.abs(vc[0])>eps?0:1,oi=1-ci,r=Math.hypot(...vc)
 assert.ok(r>eps&&Math.abs(vc[oi])<eps&&Math.abs(vo[ci])<eps&&Math.abs(Math.hypot(...vo)-r)<eps)
 const sign=H.map((_,i)=>Math.sign(vc[i]+vo[i]))
 const ext=H.map((x,i)=>[sign[i]*(b[i]-x),sign[i]*(b[i]+b[i+2]-x)].sort((a,b)=>a-b))
 const cl=ext.map(([lo,hi])=>[Math.max(lo,0),Math.min(hi,r)])
 const radius=Math.hypot(...cl.map(t=>t[0]))
 const intersects=cl.every(([lo,hi])=>lo<=hi+eps)&&radius<=r+eps
 const openSpan=Math.max(0,cl[oi][1]-cl[oi][0])
 const lineWithin=ext[ci][0]<=eps&&ext[ci][1]>=-eps
 const lineIntersects=lineWithin&&cl[oi][0]<=cl[oi][1]+eps
 const openInterior=lineWithin&&ext[ci][0]<-eps&&ext[ci][1]>eps?openSpan:0
 const sweep=intersects?(cl.every(([lo,hi])=>hi-lo>eps)&&radius<r-eps?'INTERIOR_OVERLAP':'CONTACT_OR_TOLERANCE'):'DISJOINT'
 const open=lineIntersects?(openInterior>eps?'INTERIOR_OVERLAP':'CONTACT_OR_TOLERANCE'):'DISJOINT'
 return {sweep,open,openInteriorMM:openInterior>eps?Number(openInterior.toFixed(6)):0}
}
function swingChecks(draft,scene){
 const sc=scene.scaleDenominator,E=draft.envelope
 assert.equal(sc,50)
 const xy=p=>[p.x*sc-(scene.widthMm*sc-E.widthMm)/2,(scene.heightMm*sc+E.depthMm)/2-p.y*sc]
 const all=new Map(scene.primitives.map(p=>[p.id,p]));assert.equal(all.size,scene.primitives.length)
 const seen=new Set(),checks=[]
 for(const door of draft.storeys.FIRST.openings.filter(o=>o.kind==='door')){
  const local=door.id.slice('FIRST/'.length)
  for(let leaf=1;leaf<=door.operation.leaves;leaf++){
   const id=local+'-leaf-'+leaf,p=all.get(id)
   assert.equal(p.kind,'line');assert.equal(p.metadata.notation,'schematic-plan-symbol');assert.equal(p.metadata.technicalFrameSelected,false)
   const arcs=Array.from({length:16},(_,i)=>all.get(local+'-swing-'+leaf+'-'+i))
   assert.ok(arcs.every(x=>x?.kind==='line'&&x.metadata.opening===local&&x.metadata.notation==='schematic-plan-symbol'))
   const H=xy(p.a),O=xy(p.b),C=xy(arcs[0].a),v=C.map((x,i)=>x-H[i]),w=O.map((x,i)=>x-H[i])
   const radius=door.widthMm/door.operation.leaves;assert.ok(Math.abs(Math.hypot(...v)-radius)<eps)
   for(let i=0;i<16;i++)for(const [k,pt] of [[0,arcs[i].a],[1,arcs[i].b]]){
    const t=(i+k)*Math.PI/32,A=xy(pt);assert.ok(A.every((x,j)=>Math.abs(x-(H[j]+v[j]*Math.cos(t)+w[j]*Math.sin(t)))<eps),'Native arc does not match actual quarter circle')
   }
   checks.push({door:door.id,leaf,hinge:H,closedTip:C,openTip:O,comparisons:occ.filter(o=>o.plan!==null).map(o=>({id:o.id,kind:o.kind,room:o.room,...relation(H,C,O,o.plan)}))});seen.add(id)
  }
 }
 assert.deepEqual([...scene.primitives.filter(p=>/-leaf-\d+$/.test(p.id)).map(p=>p.id)].sort(),[...seen].sort())
 return {checks,unlocated:occ.filter(o=>o.plan===null).map(o=>o.id)}
}

function inspect(json){
 assert.equal(typeof json,'string');const input=JSON.parse(json);assert.equal(JSON.stringify(input),json)
 guardPins();scope(input);const d=admit(input);scope(d);assert.deepEqual(door(d,pId),door(input,pId));assert.deepEqual(door(d,bId),door(input,bId))
 const w=walls(d),p=door(d,pId),b=door(d,bId),host=one(w,'FIRST/north-corridor-wall'),cap=one(w,'FIRST/north-corridor-east-cap'),west=one(w,'FIRST/north-corridor-west-return')
 assert.ok(p.kind==='door'&&b.kind==='door'&&p.hostWallId===host.id&&b.hostWallId===host.id&&host.axis==='x'&&cap.axis==='y'&&!cap.holes.length)
 assert.equal(host.hi,(cap.band[0]+cap.band[1])/2);assert.equal(cap.hi,(host.band[0]+host.band[1])/2);assert.ok(cap.lo<host.band[0])
 const span=o=>{const lo=o.centreMm-o.widthMm/2,hi=o.centreMm+o.widthMm/2;assert.ok(lo>=host.lo&&hi<=host.hi);assert.deepEqual(host.holes.filter(([l,r])=>l<=hi&&lo<=r),[[lo,hi]]);return [lo,hi]}
 const ps=span(p),bs=span(b),g=plan(d,'GROUND',50)
 assert.deepEqual(g,a.plan50.plans.GROUND)
 const scene=plan(d,'FIRST',50),sw=swingChecks(d,scene)
 assert.equal(sw.checks.length,7);assert.equal(sw.unlocated.length,5);assert.ok(sw.checks.every(c=>c.comparisons.length===28))
 const native=mat(model,w,a.data.roof,rooms),r=native.mat
 assert.deepEqual(native.sourceIdentities,ref.sourceIdentities)
 const bounds=r.fullDutyBoundaries,through=r.routes.filter(r0=>key(r0.packet)===key(r.packets.full)).flatMap(r0=>r0.crossings)
 assert.deepEqual(bounds.map(c=>c.id),ref.mat.fullDutyBoundaries.map(c=>c.id))
 assert.equal(bounds.length,5);assert.deepEqual(through,bounds.slice(0,4));assert.equal(bounds[4].id,'small-ensuite-duty-enquiry');assert.equal(bounds[4].solid,true)
 assert.deepEqual(r.routes.map(x=>[x.id,x.path,x.packet,x.duties]),ref.mat.routes.map(x=>[x.id,x.path,x.packet,x.duties]))
 assert.deepEqual(r.fixtureMoves,ref.mat.fixtureMoves);assert.deepEqual(r.heatStops,ref.mat.heatStops)
 const project=(routeId,span)=>{const c=one(through,routeId+'@'+host.id),old=one(ref.mat.fullDutyBoundaries,c.id);assert.deepEqual(c.xy,old.xy)
  const half=c.packet[0]/2,x=c.xy[0],gap=Math.min(x-half-span[0],span[1]-x-half)
  assert.equal(c.solid,gap<0);assert.equal(c.margin,gap<0?null:gap)
  return {id:c.id,gap,solid:c.solid,head:c.headComparison.map(t=>t.oldIntradosMargin)}
 }
 const pc=project('upper-rear-east',ps),bc=project('upper-front-west',bs)
 const arrivals=rooms.actorScreens.filter(x=>['bed4-N','rear-W','principal-N'].includes(x.id)).map(x=>{const a0=x.installed,slot=x.id==='principal-N'?ps:bs;assert.equal(a0.start[1]-a0.radius,host.band[1]);return {id:x.id,start:a0.start,radius:a0.radius,gap:Math.min(a0.start[0]-a0.radius-slot[0],slot[1]-a0.start[0]-a0.radius)}})
 assert.equal(arrivals.length,3)
 const actorGap=one(arrivals,'bed4-N').gap
 const tr=a.data.coordinationDevelopment.rc.transverse
 assert.deepEqual(tr.slab,[3395,3595]);assert.equal(tr.axisY,(host.band[0]+host.band[1])/2);assert.equal(tr.width,host.band[1]-host.band[0]);const firstFFL=d.storeys.FIRST.elevationMm;assert.ok(tr.slab[1]<firstFFL)
 const clip=(s,rect)=>Math.max(0,Math.min(s[1],rect[2])-Math.max(s[0],rect[0]))*Math.max(0,Math.min(host.band[1],rect[3])-Math.max(host.band[0],rect[1]))
 const baseSpan=id=>{const o=door(base,id);return [o.centreMm-o.widthMm/2,o.centreMm+o.widthMm/2]}
 const projection=tr.sideContacts.map(contact=>{
  const rect=contact.rectangle;assert.equal((rect[2]-rect[0])*(rect[3]-rect[1]),contact.area);assert.equal(contact.capContact,false)
  const openings=[[pId,ps],[bId,bs]].map(([id,s])=>({id,openingSpan:s,areaMM2:clip(s,rect),baselineAreaMM2:clip(baseSpan(id),rect),deltaMM2:clip(s,rect)-clip(baseSpan(id),rect)}))
  return {id:contact.id,rectangle:rect,areaMM2:contact.area,openings,overlapDeltaMM2:openings.reduce((sum,o)=>sum+o.deltaMM2,0),status:'HOLD_SUPPORT_REQUALIFICATION',differentZ:true,slabZ:tr.slab,downstandBottomZ:tr.downstandBottom,firstFFL,physicalClashProved:false,capacityAccepted:false}
 })
 assert.equal(projection.length,2)
 const out={scope:'FIRST-principal-width-centre-and-Bed4-centre/frozen-context-v2-bounded-support-projection',status:'HOLD',physicalAcceptance:false,fullLayoutAccepted:false,archivedReceiptReusable:false,rawDigest:sha(json),snapshotDigest:sha(key(d)),sceneDigest:sha(key(scene)),groundDigest:sha(key(g)),wallsDigest:sha(key(w)),occupancyDigest:occDigest,matDigest:sha(key(native)),sourceReceiptSHA:rawSHA,arrivals,supportProjection:projection,swing:sw,mat:native,principal:{span:ps,capGap:cap.band[0]-ps[1],crossing:pc},bed4:{span:bs,returnGap:bs[0]-west.band[1],fixedOriginActorGap:actorGap,crossing:bc}}
 guardPins();return out
}
