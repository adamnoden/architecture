import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alignedPlanViewport, displayAlignedPlan, sharedFrameWidthPx, displayAlignedPlanPair } from './mixed-draft-plan-viewport.js'
const before={widthMm:176.35,heightMm:176.35},after={widthMm:172.35,heightMm:172.35}
test('common frame aligns ground model at 320px/600px without altering raw scale or origin',()=>{
 const {initial,current}=alignedPlanViewport(before,after)
 assert.equal(initial.aspectRatio,current.aspectRatio)
 assert.equal(initial.maxWidthPx,current.maxWidthPx)
 assert.equal(initial.svgWidthPercent,100)
 assert.ok(Math.abs(current.svgWidthPercent-97.7317833853133)<1e-9)
 for(const containerPx of [320,600,800]) {
  const frame=Math.min(containerPx,initial.maxWidthPx)
  const pxPerMm=(p:typeof before,f:typeof initial)=>frame*f.svgWidthPercent/100/p.widthMm
  const edge=(p:typeof before,f:typeof initial)=>(frame-p.widthMm*pxPerMm(p,f))/2+(p.widthMm-120)/2*pxPerMm(p,f)
  assert.ok(Math.abs(pxPerMm(before,initial)-pxPerMm(after,current))<1e-9)
  assert.ok(Math.abs(edge(before,initial)-edge(after,current))<1e-9)
 }
})
test('undo returns equal display width and larger alternative grows both frames together',()=>{
 const undo=alignedPlanViewport(before,before);assert.equal(undo.initial.svgWidthPercent,100);assert.equal(undo.current.svgWidthPercent,100)
 const larger=alignedPlanViewport(before,{widthMm:180,heightMm:180});assert.equal(larger.initial.aspectRatio,larger.current.aspectRatio);assert.equal(larger.current.svgWidthPercent,100);assert(larger.initial.svgWidthPercent<100)
 assert.throws(()=>alignedPlanViewport(before,{widthMm:NaN,heightMm:0}))
})
test('display writes original unmodified SVG bytes and parent-only display styles',()=>{
 const styles=new Map<string,string>(),classes=new Set<string>()
 const container={innerHTML:'',classList:{add:(v:string)=>classes.add(v)},style:{setProperty:(k:string,v:string)=>styles.set(k,v)}} as unknown as HTMLElement
 const raw='<svg width="172.35mm" height="172.35mm" viewBox="0 0 172.35 172.35"><path d="M0,0 L1,1"/></svg>'
 displayAlignedPlan(container,raw,alignedPlanViewport(before,after).current)
 assert.equal(container.innerHTML,raw);assert(classes.has('aligned-model-viewport'));assert(styles.has('--plan-svg-width'))
})


test('unequal panel widths and hidden panels use one common measured pixel scale',()=>{
 assert.equal(sharedFrameWidthPx(600,[512,317]),317)
 assert.equal(sharedFrameWidthPx(600,[317,512]),317)
 assert.equal(sharedFrameWidthPx(600,[800,700]),600)
 assert.equal(sharedFrameWidthPx(600,[512,0]),0)
 assert.throws(()=>sharedFrameWidthPx(600,[NaN,500]))
 const {initial,current}=alignedPlanViewport(before,after),frame=sharedFrameWidthPx(initial.maxWidthPx,[512,317])
 const p0=frame*initial.svgWidthPercent/100/before.widthMm,p1=frame*current.svgWidthPercent/100/after.widthMm
 assert.ok(Math.abs(p0-p1)<1e-9)
})

test('pair tracks unequal widths; disposal clears both; stale callbacks cannot revive',()=>{
 withPair((a,b,control)=>{
  const stop=control.start(a,b)
  assert.equal(a.container.innerHTML,rawA);assert.equal(b.container.innerHTML,rawB)
  assert.equal(a.styles.get('--plan-frame-width'),'317px');assert.equal(b.styles.get('--plan-frame-width'),'317px')
  a.parent.clientWidth=300;control.resize()
  assert.equal(a.styles.get('--plan-frame-width'),'268px');assert.equal(b.styles.get('--plan-frame-width'),'268px')
  stop();control.assertCleared(a,b);assert.equal(control.failures,0);b.parent.clientWidth=200;control.resize();control.mutate([])
  control.assertCleared(a,b)
 })
})
const rawA='<svg id="before"/>',rawB='<svg id="after"/>'
function withPair(run:(a:ReturnType<typeof mock>,b:ReturnType<typeof mock>,control:any)=>void){
 const names=['ResizeObserver','MutationObserver','getComputedStyle'] as const
 const originals=names.map(name=>Object.getOwnPropertyDescriptor(globalThis,name))
 let resize=()=>{},mutate=(_records:any[])=>{},disconnects=0,failures=0,mode='',padding='16px'
 class Observer {
  constructor(cb:()=>void){if(mode==='resize-constructor')throw Error('RO unsupported');resize=cb}
  observe(){if(mode==='resize-observe')throw Error('RO observe')}
  disconnect(){disconnects++}
 }
 class Mutation {
  constructor(cb:(records:any[])=>void){if(mode==='mutation-constructor')throw Error('MO unsupported');mutate=cb}
  observe(){if(mode==='mutation-observe')throw Error('MO observe')}
  disconnect(){disconnects++}
 }
 const a=mock(544),b=mock(349),doc={}
 a.container.ownerDocument=doc;b.container.ownerDocument=doc
 Object.defineProperty(globalThis,'ResizeObserver',{configurable:true,value:Observer})
 Object.defineProperty(globalThis,'MutationObserver',{configurable:true,value:Mutation})
 Object.defineProperty(globalThis,'getComputedStyle',{configurable:true,value:()=>{if(mode==='measure')throw Error('measure failed');return{paddingLeft:padding,paddingRight:'16px'}}})
 const control={
  resize:()=>resize(),mutate:(records:any[])=>mutate(records),currentCallbacks:()=>({resize,mutate}),
  mode:(v:string)=>mode=v,padding:(v:string)=>padding=v,
  start:(a:ReturnType<typeof mock>,b:ReturnType<typeof mock>)=>displayAlignedPlanPair({container:a.container as unknown as HTMLElement,svg:rawA,paper:before},{container:b.container as unknown as HTMLElement,svg:rawB,paper:after},()=>{failures++}),
  assertCleared:(a:ReturnType<typeof mock>,b:ReturnType<typeof mock>)=>{
   for(const x of [a,b]){assert.equal(x.container.innerHTML,'');assert.equal(x.styles.size,0);assert.equal(x.classes.size,0)}
  },
  get disconnects(){return disconnects},get failures(){return failures}
 }
 try{run(a,b,control)}finally{names.forEach((name,i)=>{const v=originals[i];if(v)Object.defineProperty(globalThis,name,v);else Reflect.deleteProperty(globalThis,name)})}
}
function mock(width:number){
 const parent={clientWidth:width,isConnected:true},styles=new Map<string,string>(),classes=new Set<string>()
 const container={parentElement:parent,isConnected:true,ownerDocument:{} as object,innerHTML:'',replaceChildren(){this.innerHTML=''},classList:{add:(c:string)=>classes.add(c),remove:(c:string)=>classes.delete(c)},style:{setProperty:(k:string,v:string)=>styles.set(k,v),removeProperty:(k:string)=>styles.delete(k)}}
 return{container,parent,styles,classes}
}
test('detachment, reparent and transient removal withhold both without waiting for resize',()=>{
 for(const kind of ['detach','reparent','transient']){
  withPair((a,b,c)=>{
   c.start(a,b)
   if(kind==='detach'){a.parent.isConnected=false;c.mutate([])}
   if(kind==='reparent'){a.container.parentElement=b.parent;c.resize()}
   if(kind==='transient'){c.mutate([{removedNodes:[a.container]}])}
   c.assertCleared(a,b);assert.equal(c.disconnects,2);assert.equal(c.failures,1)
   c.resize();c.mutate([]);c.assertCleared(a,b)
  })
 }
})
test('invalid padding or measurement at initialization or later withholds both',()=>{
 for(const failure of ['padding','measure','width'])for(const late of [false,true])withPair((a,b,c)=>{
  if(late)c.start(a,b)
  if(failure==='padding')c.padding('auto')
  if(failure==='measure')c.mode('measure')
  if(failure==='width')a.parent.clientWidth=NaN
  if(late)c.resize();else c.start(a,b)
  c.assertCleared(a,b);assert.equal(c.disconnects,2);assert.equal(c.failures,1)
 })
})
test('unsupported/failed observer construction or observe never leaves one drawing visible',()=>{
 for(const mode of ['resize-constructor','resize-observe','mutation-constructor','mutation-observe'])withPair((a,b,c)=>{
  c.mode(mode);c.start(a,b);c.assertCleared(a,b);c.resize();c.mutate([]);c.assertCleared(a,b);assert.equal(c.failures,1)
 })
})
test('invalid initial lifecycle refuses both; pagehide disposal and replacement cannot revive old drawing',()=>{
 withPair((a,b,c)=>{a.container.isConnected=false;c.start(a,b);c.assertCleared(a,b)})
 withPair((a,b,c)=>{
  const stop=c.start(a,b),old=c.currentCallbacks()
  stop();c.assertCleared(a,b);old.resize();c.assertCleared(a,b)
  const replacement=c.start(a,b);assert.equal(a.container.innerHTML,rawA)
  old.resize();old.mutate([{removedNodes:[a.container]}]);assert.equal(a.container.innerHTML,rawA);assert.equal(b.container.innerHTML,rawB)
  replacement();c.assertCleared(a,b);assert.equal(c.failures,0)
 })
})
