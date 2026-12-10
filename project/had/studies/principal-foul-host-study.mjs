
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'


const root=fileURLToPath(new URL('../../../',import.meta.url))
const url = p => pathToFileURL(resolve(root,p)).href
const read = p => readFileSync(resolve(root,p))
const sha = b => createHash('sha256').update(b).digest('hex')
const gitBlob = b => createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const json=p=>JSON.parse(read(p))
const settings=json('project/had/studies/principal-foul-host-inputs.json')
const { westGallery:A, retainedSourceDrop:B }=settings
const ref='46325ef85562b7a0f5178f8b39edcebc4b920611'
const work='9cffc5ed1c9d172758cdc3f006960263bc8bad89'
assert.equal(settings.schema,'had-principal-foul-rejected-comparison/1')
assert.equal(settings.basis.validatedGeometryCommit,ref)
assert.equal(settings.basis.referenceGeometryCommit,work)
assert.equal(A.disposition,'rejected');assert.equal(B.disposition,'rejected')
assert.equal(settings.fallComparisonDenominator,40)
for(const p of [...A.upper,...A.lower,...B.lower]){
 assert.equal(p.length,3);assert.ok(p.every(Number.isFinite))
}
const args=process.argv.slice(2);
assert.ok(args.length===0||(args.length===1&&args[0]==='--write'),'Run with no options to check, or --write to regenerate the two study drawings.')
const known={
 'project/had/studies/water-replan.json':'089f0dac2f2e89272dc2ea85a10c2208f2fd797d',
 'project/had/studies/current-house.mjs':'58bf1a6248af8268de70d838cce23f249ce30b91',
 'project/had/studies/current-house-services.json':'a6bd16642da10406f74bbd0d4cabb8224525a60b',
 'project/mat/studies/services-b-joined-inventory.json':'4680446018e2e530caf09e29bd8c90cbe26d3e5c',
}
const native=json('project/had/studies/current-house-services.json')
const blobAt=(r,p)=>execFileSync('git',['rev-parse',r+':'+p],{cwd:root,encoding:'utf8'}).trim()
for(const [p,b] of Object.entries({...native.sources,...known})) {
 assert.equal(gitBlob(read(p)),b,p); assert.equal(blobAt(work,p),b,p)
}
const {deriveCurrentHouse} = await import(url('project/had/studies/current-house.mjs'))
const {createPlanPaperProjection, createSectionPaperProjection} = await import(url('compiler/publication-drawing/projection.ts'))
const {renderDrawingSceneV2Svg} = await import(url('compiler/publication-drawing-v2/svg.ts'))

const house=deriveCurrentHouse(), model=house.model
assert.equal(house.id,settings.basis.house);assert.deepEqual(house.inputs,native.sources)
const had=json('project/had/studies/water-replan.json')
const mat=json('project/mat/studies/services-b-joined-inventory.json')
const collector=mat.eastBranchDepth.selectedConditionalCollector
const drop=mat.interfaces.principalShowerDrop
const bPort=drop.formedFloorPort
const last=house.model.architecturalServices.eastFoulExit.path
assert.deepEqual(last[0],A.lower.at(-1));assert.deepEqual(last[0],B.lower.at(-1))
assert.deepEqual(last,[[9800,5200,2682.5],[10800,5200,2657.5],[10800,5625,2646.875],[12000,5625,2616.875]])
assert.deepEqual(bPort.slice(0,2),B.lower[0].slice(0,2))
const plant=model.architecturalServices.plant, buffer=plant.primaryBuffer
const centre=[buffer.body[0]+buffer.body[2]/2,buffer.body[1]+buffer.body[3]/2]
const byId=id=>{const w=model.groundWalls.find(w=>w.id===id);assert.ok(w);return w}
const gallery=byId('gallery-east-water-weather'), spine=byId('service-spine'), south=byId('plant-north')
const north=byId('east-passage-north-weather')
const above=model.upperWalls.find(w=>w.id==='wet-spine-principal')
const cut=bPort[1]
const section=model.sections
assert.deepEqual([section.firstFFL,section.firstFloorRC.top,section.firstFloorRC.bottom],[3450,3370,3170])
assert.deepEqual(byId('rear-east').holes,[[8250,9150],[10450,11350]])
assert.deepEqual([south.finishedFaces[1],north.finishedFaces[0]],[6300,7500])
assert.deepEqual(collector.principalFeed.slice(1,3).map(p=>p.slice(0,2)),[[10800,8040],[10800,5200]])
assert.ok(collector.principalFeed[1][1]>north.finishedFaces[1]&&collector.principalFeed[2][1]<south.finishedFaces[0])
function overlap(a,b) {
 const extent=i=>Math.max(0,Math.min(a[i]+a[i+2],b[i]+b[i+2])-Math.max(a[i],b[i]))
 return [extent(0),extent(1)]
}
assert.deepEqual(overlap(collector.maintenanceModule.undersideOpening,had.passage.waterClear),[360,600])
function horizontalRun(points) {
 return points.slice(1).reduce((length,p,i)=>{
  const q=points[i], run=Math.hypot(p[0]-q[0],p[1]-q[1])
  if(run) assert.equal(q[2]-p[2],run/settings.fallComparisonDenominator)
  else assert.ok(p[2]<q[2])
  return length+run
 },0)
}
assert.deepEqual([horizontalRun(A.upper),horizontalRun(A.lower),horizontalRun(B.lower)],[1250,2460,2010])
const Aport=A.upper.at(-1).slice(0,2)
assert.deepEqual(Aport,A.lower[0].slice(0,2));assert.equal(Aport[1],cut)
const frame=drop.outerApertureFrame.map((v,i)=>i<2?v+Aport[i]-bPort[i]:v)
const adverseFrame=frame.map((v,i)=>i===0?v+A.adversePortEastMm:v)
const reserve=f=>gallery.finishedFaces[0]-f[0]-f[2]
const stances=A.proposedOperatorStances
const eastReserve=Math.hypot(stances[0][0]-centre[0],stances[0][1]-centre[1])-buffer.completeDiameter/2-A.operatorBodyRadiusMm
const northReserve=south.finishedFaces[0]-stances[1][1]-A.operatorBodyRadiusMm
assert.deepEqual([reserve(frame),reserve(adverseFrame),northReserve],[33,-67,-269.5])
assert.ok(eastReserve<-404&&eastReserve>-405)
assert.ok(!spine.holes.some(([lo,hi])=>lo<=last[0][1]&&last[0][1]<=hi))
assert.ok(!above.holes.some(([lo,hi])=>lo<=cut&&cut<=hi))
const AafterRun=horizontalRun(A.lower)-A.adversePortEastMm
assert.equal(AafterRun/settings.fallComparisonDenominator,59,'The negative port shift does not depend on removing fall.')
assert.deepEqual([A.trialReleaseNorthMm,A.trialInitialDownMm,A.trialFurtherDownMm,A.trialClosureUndersideZMm],[50,50,500,2540])
const bDryReach=bPort[1]-south.finishedFaces[0]
const bPod=drop.boxing.finishedUnderside
const extracted=[drop.renewal.firstMovementLowest+drop.renewal.subsequentLowering[2],drop.renewal.fullyLoweredHighest]
assert.deepEqual([bDryReach,bPod,...extracted],[1029.5,2645,2294.75,2600])
assert.ok(extracted[1]<bPod)
const boundaries={x:7750,y:3500,width:4350,height:4975},width=242,height=159,scale=50
const scenes=[]
let uid=0
const id=name=>name+'-'+String(++uid)
const rect=(name,x,y,w,h,opts={})=>scenes.push({kind:'rect',id:id(name),x,y,width:w,height:h,...opts})
const line=(name,a,b,role='primary',dash='none',metadata={})=>scenes.push({kind:'line',id:id(name),a,b,role,dash,metadata})
const label=(name,value,x,y,role='note',anchor='start')=>scenes.push({kind:'text',id:id(name),value,x,y,role,anchor})
const shape=(name,ring,opts={})=>scenes.push({kind:'path',id:id(name),rings:[ring],...opts})
const crop=([x,y,w,h])=>{const u=Math.max(x,boundaries.x),v=Math.max(y,boundaries.y),
 x2=Math.min(x+w,boundaries.x+boundaries.width), y2=Math.min(y+h,boundaries.y+boundaries.height)
 return x2>u&&y2>v?[u,v,x2-u,y2-v]:null
}
function printPlan(origin,option) {
 const o={x:origin,y:28}
 const proj=createPlanPaperProjection({scaleDenominator:scale,modelBounds:boundaries,paperOrigin:o})
 const P=(v)=>proj.point(v[0],v[1])
 const text=(name,txt,x,y,r='note',an='start')=>{const p=P([x,y]);label(name,txt,p.x,p.y,r,an)}
 const wline=(name,aa,bb,role='primary',dash='none',md={})=>line(name,P(aa),P(bb),role,dash,md)
 const rrect=(name,r,opts={})=>{const t=crop(r);if(!t)return;const [x,y,w,h]=t;const p=proj.rect({x,y,width:w,height:h});rect(name,p.x,p.y,p.width,p.height,opts)}
 const box=(name,r,opts={})=>rrect(name,r,{...opts,metadata:{'model-xywh-mm':r.join(','),...(opts.metadata??{})}})
 const square=(name,xy,half=1.15,fill='paper')=>{const p=P(xy); const a=[{x:p.x-half,y:p.y-half},{x:p.x+half,y:p.y-half},{x:p.x+half,y:p.y+half},{x:p.x-half,y:p.y+half}];
   shape(name,a,{fill,stroke:'primary',metadata:{'model-xy-mm':xy.slice(0,2).join(',')}})}
 const ring=(name,xy,r,opts={})=>shape(name,Array.from({length:64},(_,i)=>P([xy[0]+r*Math.cos(i*Math.PI/32),xy[1]+r*Math.sin(i*Math.PI/32)])),opts)
 const marker=(number,xy,role='marker')=>{const p=P(xy); const d=1.65; const a=[{x:p.x-d,y:p.y-d},{x:p.x+d,y:p.y-d},{x:p.x+d,y:p.y+d},{x:p.x-d,y:p.y+d}];
    shape('key-'+number,a,{fill:'paper',stroke:'secondary'});label('key-number-'+number,number,p.x,p.y+.8,role,'middle')}
 const route=(name,ps,role,dash)=>ps.forEach((v,i)=>{if(i){
  const a=ps[i-1];if(a[0]!==v[0]||a[1]!==v[1]) wline(name,a,v,role,dash,{'xyz-a':a.join(','),'xyz-b':v.join(','),status:name.startsWith('retained')?'historical-comparator':'rejected-not-adopted'})
 }})
 // Existing HAD ground rendering (water-replan.mjs:618–634) splits finished-face
 // stock at authored holes. A replacement local weather body shadows precisely
 // the same part of the old spine, not a second wall. Crop is presentation only.
 box('outdoor-passage',had.passage.outdoor,{stroke:'secondary',dash:'overhead'})
 const [wx,wy,ww,wh]=had.passage.waterClear
 const wc=crop(had.passage.waterClear);assert.ok(wc)
 for(let x=wc[0]+95;x<wc[0]+wc[2];x+=325) {
   const end=Math.min(x+320,wx+ww)
   wline('water-strip-hatch',[x,wy],[end,wy+wh*(end-x)/320],'secondary')
 }
 box('water-clear-strip',had.passage.waterClear,{stroke:'primary'})
 for(const w of model.groundWalls) {
   assert.ok(w.a[0]===w.b[0]||w.a[1]===w.b[1])
   const vertical=w.a[0]===w.b[0], axis=vertical?1:0, u=1-axis
   const [f0,f1]=w.finishedFaces??[w.a[u]-w.t/2,w.a[u]+w.t/2]
   const low=Math.min(w.a[axis],w.b[axis]),high=Math.max(w.a[axis],w.b[axis])
   const holes=[...(w.holes??[]),...(w.id===spine.id?[[gallery.a[1],gallery.b[1]]]:[])].sort((a,b)=>a[0]-b[0])
   let cursor=low
   for(const [a,b] of [...holes,[high,high]]) {
     const end=Math.min(high,Math.max(low,a))
     if(end>cursor) box('retained-wall-'+w.id,vertical?[f0,cursor,f1-f0,end-cursor]:[cursor,f0,end-cursor,f1-f0],{fill:'context',metadata:{'source-wall':w.id,source:'HAD-SERVICES-02'}})
     cursor=Math.min(high,Math.max(cursor,b))
   }
 }
 box('ground-water-stock',model.groundFurniture['plant-water-reserve'],{stroke:'secondary'})
 box('occupied-riser',plant.riserGross,{stroke:'profile'})
 box('occupied-buffer-station',buffer.station,{stroke:'secondary',dash:'overhead'})
 ring('occupied-buffer',centre,buffer.completeDiameter/2,{stroke:'primary',metadata:{'complete-diameter-mm':buffer.completeDiameter}})
 box('plant-controls-context',plant.controlsHydraulics,{stroke:'secondary'})
 route('retained-east-foul-exit',last,'primary','none')
 // The archived E–W section is located, not mistaken for the route or cut plane.
 wline('section-at-Y6810',[7775,cut],[12065,cut],'secondary','datum',{'cut-y-mm':cut})
 text('cut-end-west','S',7810,cut+160,'marker')
 text('cut-end-east','S',12110,cut+160,'marker','end')
 text('gallery','Dry gallery',8660,7300,'label','middle')
 text('passage','Outdoor passage',option==='B'?11540:11400,7300,'label','middle')
 text('plant','Plant',11100,4720,'label','middle')
 text('riser','Riser',9470,4750)
 text('buffer','Buffer',10600,4900)
 // No face, new sleeve, or fitting support is drawn as accepted geometry.
 if(option==='A'){
  route('A-upper-projected',A.upper,'profile','overhead')
  route('A-lower-rejected',A.lower.slice(1),'profile','provisional')
  box('A-proposed-frame',frame,{stroke:'profile',dash:'provisional'})
  box('A-east-100-mm-negative-control',adverseFrame,{stroke:'secondary',dash:'overhead'})
  square('A-proposed-drop',Aport)
  square('A-raised-upper-start',A.upper[0])
  for (const [i,name] of ['east','north'].entries()) {
   const pc=stances[i]
   ring('A-'+name+'-R300',pc,A.operatorBodyRadiusMm,{stroke:'secondary',dash:'overhead',metadata:{status:'rejected-exact-stance'}})
   const p=P(pc);line('reject-'+name,{x:p.x-1,y:p.y-1},{x:p.x+1,y:p.y+1},'primary');line('reject-'+name,{x:p.x-1,y:p.y+1},{x:p.x+1,y:p.y-1},'primary')
  }
  marker('1',[8615,6620]); marker('2',[9200,5460]); marker('3',[10080,5670])
 } else {
  route('retained-rejected-inherited-collector',collector.principalFeed,'secondary','overhead')
  box('legacy-collector-hatch',collector.maintenanceModule.undersideOpening,{stroke:'profile',dash:'overhead'})
  route('B-lower-rejected',B.lower,'profile','provisional')
  square('B-retained-outdoor-drop',bPort)
  const top=bPort[1], bottom=south.finishedFaces[0], dimX=11150
  wline('B-pod-distance',[dimX,bottom],[dimX,top],'secondary')
  for(const y of [bottom,top]) wline('B-pod-dimension-tick',[dimX-100,y-100],[dimX+100,y+100],'secondary')
  const dimText=P([dimX+165,(top+bottom)/2]);rect('dimension-white',dimText.x-.8,dimText.y-2.25,23,3.3,{fill:'paper'});label('pod-extent','1029.5 mm',dimText.x,dimText.y,'note')
  marker('4',[10030,6945]);marker('5',[10190,6350]);marker('6',[11030,6760])
 }
 square('E-01-endpoint-only',last[0],1.15,'ink')
 text('E-01-label','E-01',9470,5020,'marker')
 const north=P([12290,7990]);line('north-arrow',north,{x:north.x,y:north.y-5},'primary')
 line('north-arrow-head-left',{x:north.x-1.0,y:north.y-3.7},{x:north.x,y:north.y-5},'primary')
 line('north-arrow-head-right',{x:north.x+1.0,y:north.y-3.7},{x:north.x,y:north.y-5},'primary')
 label('north-letter','N',north.x,north.y-5.7,'marker','middle')
}
rect('paper',0,0,width,height,{fill:'paper'})
label('title','PRINCIPAL SHOWER / TWO REJECTED WASTE ROUTES',10,8,'marker')
label('substrate','Occupied RC ground plan with overhead service projections · first FFL +3450 · slab +3370 / +3170',10,13,'note')
label('disposition','Comparison only. Rear-east arch and cut retained; no route, formed penetration, first-release support or outfall selected.',10,17,'note')
line('baseline',{x:10,y:20},{x:232,y:20},'secondary')
label('panel-a','A   REJECTED / RELOCATE WEST',10,25,'marker')
label('panel-b','B   REJECTED / RETAIN OUTDOOR DROP',128,25,'marker')
printPlan(10,'A');printPlan(128,'B')
const ly=132
line('column-a-rule',{x:10,y:129},{x:105,y:129},'secondary')
line('column-b-rule',{x:128,y:129},{x:232,y:129},'secondary')
const aLegend=['1  Frame +33 mm; 100 east fails by 67 mm.','2  Unformed spine crossing at Y5200.','3  E-01: both R300 working stances fail.']
const bLegend=['4  Retained drop starts outside the warm room.','5  Fixed pod underside blocks withdrawal.','6  Old hatch overlaps the hatched water strip 360 × 600.']
aLegend.forEach((v,i)=>label('A-legend',v,10,ly+4*i))
bLegend.forEach((v,i)=>label('B-legend',v,128,ly+4*i))
for(const [x,name,dash,role] of [[10,'Rejected branch','provisional','profile'],[56,'Overhead / legacy','overhead','secondary'],[108,'Cut S–S','datum','secondary'],[141,'Retained exit','none','primary']]){
 line('line-key',{x,y:146},{x:x+8,y:146},role,dash); label('line-text',name,x+9.4,146.8)
}
line('scale-main',{x:197,y:146},{x:217,y:146},'profile')
for(const x of [197,207,217]) line('scale-tick',{x,y:144.8},{x,y:147.2},'primary')
label('scale-text','0',197,150,'note','middle');label('scale-text','1 m',217,150,'note','middle')
label('scale-caption','1:50 at original size',197,154)
label('source-footer','Occupied geometry 46325ef8 · registered comparison · section S–S at Y6810',10,154)
const planSvg=renderDrawingSceneV2Svg({viewId:'had-principal-foul-rejected-plan',sourceId:ref+' / underlying occupied geometry at '+work,scaleDenominator:scale,
 widthMm:width,heightMm:height,title:'Principal shower waste: two rejected routes',description:'Paired matching plan crops from the occupied RC house. A relocates west and is rejected by dry access and the service spine; B retains the outside drop and is rejected by withdrawal and outdoor maintenance. Section S–S is the archived Y6810 cut. Both preserve the existing exit, openings and water route. This is not a scheme or installation drawing.',primitives:scenes})

scenes.length=0
const sx=210, sy=113, sectionScale=25
const sec=createSectionPaperProjection({scaleDenominator:sectionScale,horizontalBounds:{min:8250,max:10950},verticalBounds:{min:2600,max:3610},paperOrigin:{x:9,y:27}})
const SP=(x,z)=>sec.point(x,z)
const SL=(name,p,q,role='primary',dash='none',metadata={})=>line(name,SP(...p),SP(...q),role,dash,metadata)
const ST=(name,t,x,z,role='note',anchor='start')=>{const p=SP(x,z);label(name,t,p.x,p.y,role,anchor)}
const boxKey=(n,x,z)=>{const p=SP(x,z),d=1.65;shape('section-key-'+n,[{x:p.x-d,y:p.y-d},{x:p.x+d,y:p.y-d},{x:p.x+d,y:p.y+d},{x:p.x-d,y:p.y+d}],{stroke:'secondary',fill:'paper'});label('section-number',n,p.x,p.y+.8,'marker','middle')}
rect('section-paper',0,0,sx,sy,{fill:'paper'})
label('section-title','PRINCIPAL SHOWER / SECTION S–S AT Y6810',9,8,'marker')
label('section-subtitle','Occupied RC level references and two rejected branch projections only',9,13,'note')
label('section-caution','No horizontal slab edge, hole, pod body or connection detail is inferred.',9,17,'note')
line('section-top-rule',{x:9,y:20},{x:201,y:20},'secondary')
for(const [name,z] of [['First FFL',section.firstFFL],['RC top',section.firstFloorRC.top],['RC soffit',section.firstFloorRC.bottom],
 ['Ext. soffit',section.loggiaSoffit.underside]]){
 // Deliberate unfilled datums: slab and envelope extent are not proven by these levels.
 SL('level-'+name,[8250,z],[10950,z],'secondary','datum',{datumZMm:z})
 ST('datum-label',name+' +'+z,8255,z+11)
}
function sectionSpan(name,xx,datumZ,key){
 const [lo,hi]=xx
 SL(name,[lo,datumZ],[hi,datumZ],'primary')
 for(const x of [lo,hi])SL('face-dimension-tick',[x-20,datumZ-20],[x+20,datumZ+20],'primary')
 boxKey(key,(lo+hi)/2,datumZ+77)
}
sectionSpan('upper-west-spine-face-separation',above.finishedFaces,3560,'1')
sectionSpan('ground-gallery-weather-face-separation',gallery.finishedFaces,3100,'2')
const inCut=ps=>{assert.ok(ps.every(p=>p[1]===cut));return ps.map(p=>[p[0],p[2]])}
const trial=(name,ps)=>{
 const q=inCut(ps)
 SL(name,q[0],q[1],'profile','provisional',{'xyz-a':ps[0].join(','),'xyz-b':ps[1].join(','),status:'rejected-not-adopted'})
}
trial('upper-A-on-cut',A.upper)
trial('lower-A-on-cut',A.lower.slice(0,2))
trial('lower-B-on-cut',B.lower.slice(0,2))
for(const [name,point,lx,dz] of [['A',A.lower[1],8825,-75],['B',B.lower[1],10440,-60]]) {
 const [xx,z]=inCut([point])[0]
 const p=SP(xx,z)
 shape('horizontal-turn-out-of-section',[{x:p.x,y:p.y-1},{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y}],{stroke:'primary',fill:'paper'})
 SL('turn-leader',[xx,z],[lx,z+dz],'secondary')
 ST('turn-label',name+' turn +'+z,lx,z+dz-17,'note',name==='A'?'end':'start')
}
ST('A-upper-start','+3475',10280,3505,'note')
ST('A-upper-end','+3443.75',8950,3495,'note','middle')
ST('union-A-missing-joined-assembly','A +3000',8930,3049,'marker','end')
ST('union-B-missing-joined-assembly','B +3000',10235,3049,'marker')
ST('dry-side-label','Dry gallery',8660,3255,'label','middle')
ST('exterior-side-label','Exterior passage below',10300,3209,'label','middle')
line('section-column-division',{x:126,y:26},{x:126,y:93},'secondary')
label('section-side-head','WHAT THE CUT SHOWS',132,30,'marker')
const notices=[
 ['1  Upper spine: X'+above.finishedFaces.join('–')+'.','No formed sleeve is credited.'],
 ['2  Ground weather separator: X'+gallery.finishedFaces.join('–')+'.','The plan shows the lower turn and E-01.'],
 ['A  The upper trial straddles finished level.','Outlet, fitting and lawful support are held.'],
 ['B  Full withdrawal reaches +'+extracted[0]+' to +'+extracted[1]+'.','The fixed underside at +'+bPod+' blocks it.']
]
notices.forEach(([a,b],i)=>{label('section-note-primary',a,132,37+11*i,'note');label('section-note-secondary',b,132,41+11*i,'note')})
line('section-key',{x:9,y:89},{x:17,y:89},'profile','provisional');label('section-legend','Rejected in-plane projection',19,89.8)
line('datum-key',{x:70,y:89},{x:78,y:89},'secondary','datum');label('datum-legend','Level reference only',80,89.8)
line('section-rule',{x:9,y:95},{x:201,y:95},'secondary')
label('section-footer','READ WITH PAIRED 1:50 PLAN / THIS SECTION 1:25 AT ORIGINAL SIZE',9,100,'marker')
label('section-disposition','Both alternatives rejected. No opening, maintenance operation or physical approval is represented.',9,104)
label('section-source','Occupied geometry 46325ef8 · trial coordinates pinned to source basis 9cffc5ed',9,108)
const sectionSvg=renderDrawingSceneV2Svg({viewId:'had-principal-foul-rejected-section',sourceId:ref+' / underlying occupied geometry at '+work,
 scaleDenominator:sectionScale,widthMm:sx,heightMm:sy,title:'Section S–S at Y6810: two rejected waste branches',
 description:'Reference datums rather than unproved slab construction. Sections of two rejected trial branches show proposed upper and lower lines, intervening retained faces, and turns leaving the section. No component or installation is approved.',primitives:scenes})
for(const [name,svg] of [['principal-foul-host-plan.svg',planSvg],['principal-foul-host-section.svg',sectionSvg]]){
 const path=resolve(root,'project/had/studies',name)
 if(args[0]==='--write')writeFileSync(path,svg)
 else assert.equal(readFileSync(path,'utf8'),svg,'Study drawing stale: '+name)
 console.log(name+' '+sha(svg))
}
console.log(JSON.stringify({inherited:'rejected',westGallery:'rejected',retainedDrop:'rejected',proposedRouteAdopted:false,
 frameReservesMm:[reserve(frame),reserve(adverseFrame)],eastReserveMm:eastReserve,northReserveMm:northReserve,bFromDryFaceMm:bDryReach,bPodZMm:bPod,physicalOperationQualified:false}))
