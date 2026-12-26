import type { DrawingSceneV2, DrawingPrimitiveV2, DrawingLineRole } from '../../../../compiler/publication-drawing-v2/model.js'
import type { DrawingDashRole } from '../../../../compiler/publication-drawing/model.js'
import { translateDrawingPrimitive } from '../../../../compiler/publication-drawing-v2/composition.js'
import { renderDrawingSceneV2SvgWithTokens } from '../../../../compiler/publication-drawing-v2/svg.js'
import { PLT_CANDIDATE_TOKENS } from '../../../../compiler/publication-drawing-v2/plt-candidate-tokens.js'
import { createSectionPaperProjection } from '../../../../compiler/publication-drawing/projection.js'
import { layoutAperturePrimitives } from '../../../../compiler/reference-house/georgian/layout-family.js'
import { ringRoofHeight, ringRoofHeightAtDistance } from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
import { candidate, datum, type Aperture, type Wall } from './source.js'
type C=ReturnType<typeof candidate>
type Pt={x:number,y:number}
type P=(x:number,y:number)=>Pt
const S=12000
const tokens={...PLT_CANDIDATE_TOKENS,fontFamily:'Arial, Helvetica, sans-serif',textMm:{label:3.1,note:2.6,marker:3.7},lineMm:{cut:.42,profile:.3,primary:.2,secondary:.13}}
function sheet(c:C,id:string,title:string,scale:number|'NTS'=100) {
 if(JSON.stringify(c.data.levels)!==JSON.stringify(datum))throw Error('Review changed comparison datum before drawing')
 const scene:DrawingSceneV2={widthMm:420,heightMm:297,sourceId:c.digest,viewId:id,title,description:'Unselected architectural design comparison. No engineering, installation or publication admission.',scaleDenominator:scale,primitives:[]}
 const push=(q:DrawingPrimitiveV2)=>scene.primitives.push(q)
 const text=(id:string,x:number,y:number,value:string,role:'label'|'note'|'marker'='label',anchor:'start'|'middle'|'end'='start')=>push({kind:'text',id,x,y,value,role,anchor})
 const line=(id:string,a:Pt,b:Pt,role:DrawingLineRole='secondary',dash?:DrawingDashRole)=>push({kind:'line',id,a,b,role,dash})
 const rect=(id:string,p:P,x:number,y:number,w:number,h:number,fill:'none'|'faint'|'context'='none',dash?:DrawingDashRole,role:DrawingLineRole='primary')=>push({kind:'path',id,rings:[[p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)]],stroke:role,dash,fill})
 text('brand',18,15,'OVID’S HOUSE  /  ARCHITECTURAL DEVELOPMENT','marker')
 text('heading',18,25,title,'marker')
 text('status',402,15,'RC +3675  /  GEOMETRIC STUDY · HOLD','note','end')
 line('header',{x:18,y:30},{x:402,y:30})
 line('footer',{x:18,y:274},{x:402,y:274})
 text('footer-status',18,282,'Design-level drawing · no construction or publication acceptance','note')
 text('footer-id',18,288,'Source '+c.digest.slice(0,12)+'  ·  millimetres unless noted','note')
 text('page',402,282,id,'marker','end')
 return {scene,push,text,line,rect,svg:()=>renderDrawingSceneV2SvgWithTokens(scene,tokens)+'\n'}
}
type Sheet=ReturnType<typeof sheet>
function bands(c:C,level:'GROUND'|'FIRST'):Wall[]{
 const e=level==='GROUND'?c.data.groundEnvelope:c.data.upperEnvelope
 const {x,y,width,depth}=c.data.envelope.court
 const edge=(id:string,axis:'x'|'y',lo:number,hi:number,band:[number,number]):Wall=>({id,axis,lo,hi,band,holes:c.data.apertures.filter(a=>a.level===level&&a.host===id).map(a=>[a.u-a.width/2,a.u+a.width/2])})
 return [edge('outer-south','x',0,S,[0,e]),edge('outer-north','x',0,S,[S-e,S]),edge('outer-west','y',e,S-e,[0,e]),edge('outer-east','y',e,S-e,[S-e,S]),
 edge('court-south','x',x-e,x+width+e,[y-e,y]),edge('court-north','x',x-e,x+width+e,[y+depth,y+depth+e]),edge('court-west','y',y,y+depth,[x-e,x]),edge('court-east','y',y,y+depth,[x+width,x+width+e])]
}
function solids(w:Wall){
 const cuts=[...new Set([w.lo,w.hi,...w.holes.flatMap(a=>a.map(n=>Math.max(w.lo,Math.min(w.hi,n))))])].sort((a,b)=>a-b)
 return cuts.slice(0,-1).map((lo,i)=>[lo,cuts[i+1]] as const).filter(([lo,hi])=>!w.holes.some(a=>(lo+hi)/2>=a[0]&&(lo+hi)/2<=a[1]))
}
function planWalls(sh:Sheet,p:P,walls:Wall[],apertures:Aperture[]){
 for(const w of walls){
  const [a,b]=w.band
  for(const [i,[lo,hi]]of solids(w).entries()) sh.rect(w.id+'-solid-'+i,p,...(w.axis==='x'?[lo,a,hi-lo,b-a]:[a,lo,b-a,hi-lo]) as [number,number,number,number],'faint',undefined,'cut')
  for(const [i,[lo,hi]]of w.holes.entries()){
   const x=(a+b)/2,ap=apertures.find(q=>q.host===w.id&&q.u===((lo+hi)/2))
   const L=(n:number)=>w.axis==='x'?p(lo,n):p(n,lo), R=(n:number)=>w.axis==='x'?p(hi,n):p(n,hi)
   if(ap?.kind==='window'){sh.line(w.id+'-glass-'+i,L(x-30),R(x-30),'primary');sh.line(w.id+'-glass2-'+i,L(x+30),R(x+30),'secondary')}
   else sh.line(w.id+'-opening-'+i,L(x),R(x),'secondary','provisional')
  }
 }
}
function label(sh:Sheet,p:P,id:string,x:number,y:number,t:string,role:'label'|'note'|'marker'='label'){const q=p(x,y);sh.text(id,q.x,q.y,t,role,'middle')}
function dimensionPlan(sh:Sheet,p:P,prefix:string){
 sh.line(prefix+'-width',p(0,-800),p(S,-800))
 for(const x of [0,S])sh.line(prefix+'-wt'+x,p(x,-1020),p(x,0))
 label(sh,p,prefix+'-width-label',S/2,-1150,'12 000','note')
 sh.line(prefix+'-depth',p(-800,0),p(-800,S))
 for(const y of [0,S])sh.line(prefix+'-dt'+y,p(-1020,y),p(0,y))
 const q=p(-1100,S/2);sh.push({kind:'text',id:prefix+'-depth-label',x:q.x,y:q.y,value:'12 000',role:'note',anchor:'middle',rotateDeg:-90})
}
function scale(sh:Sheet,x:number,y:number,denom:number,len=3000){const w=len/denom;sh.line('bar'+x,{x,y},{x:x+w,y},'primary');for(const k of [0,1,2,3])sh.line('tick'+x+k,{x:x+w*k/3,y:y-1.5},{x:x+w*k/3,y:y+1.5});sh.text('scale'+x,x+w/2,y+5,len/1000+' m  /  1:'+denom,'note','middle')}
export function plans(c:C){
 const sh=sheet(c,'01','Ground and first floor  ·  common scale')
 const p0:P=(x,y)=>({x:40+x/100,y:180-y/100}),p1:P=(x,y)=>({x:240+x/100,y:180-y/100})
 sh.text('g-title',100,42,'GROUND / OCCUPIED HAD SET-OUT','marker','middle');sh.text('f-title',300,42,'FIRST / SELECTED CORRIDOR','marker','middle')
 planWalls(sh,p0,[...bands(c,'GROUND'),...c.data.groundWalls],c.data.apertures.filter(a=>a.level==='GROUND'))
 const labels0:[number,number,string][]=[[1750,1670,'Study'],[4080,1900,'Cloak'],[8200,1250,'Guest WC'],[10500,1400,'Utility'],[10450,3300,'Service'],[10450,3000,'reserve'],[10450,4900,'Service'],[10450,4600,'reserve'],[2400,10500,'Living'],[9750,10400,'Kitchen / dining'],[6000,9800,'Open loggia'],[6000,1250,'Entrance hall'],[6000,6000,'Courtyard'],[6000,5500,'3500 × 3500']]
 labels0.forEach(([x,y,t],i)=>label(sh,p0,'g-room'+i,x,y,t,t==='3500 × 3500'?'note':'label'))
 for(const [i,b] of [c.data.portal.courtFaces,c.data.portal.gardenFaces].entries()) sh.rect('loggia-portal-reservation-'+i,p0,6000-c.data.portal.rawSpan/2,b[0],c.data.portal.rawSpan,b[1]-b[0],'none','overhead')
 const d=c.data.development,st=d.stair
 // Actual traced finished aperture/tread positions, no new railing or bearing.
 sh.rect('occupied-stair',p0,...st.finishedAperture as [number,number,number,number],'none','overhead')
 for(const [i,b] of [st.lowerFlightX,st.upperFlightX].entries()){
  for(let n=0;n<=st.treadGeometry.goingsEachFlight;n++){
   const y=st.treadGeometry.lowerFirstNose[0]+n*st.treadGeometry.going
   sh.line('stair-tread-'+i+'-'+n,p0(b[0],y),p0(b[1],y),'secondary',i===1?'overhead':undefined)
  }
  const x=(b[0]+b[1])/2,start=i===0?5100:6600,end=i===0?6600:5100
  sh.line('stair-flow-'+i,p0(x,start),p0(x,end),'primary')
  sh.line('stair-arrow-a-'+i,p0(x,end),p0(x-150,end+(i===0?-250:250)),'primary')
  sh.line('stair-arrow-b-'+i,p0(x,end),p0(x+150,end+(i===0?-250:250)),'primary')
 }
 label(sh,p0,'g-stair-landing',1620,7950,'Landing','note')
 for(const door of d.doors.filter((d:any)=>d.hinge&&d.leaf)){
  const [hx,hy]=door.hinge,w=door.leaf[0],study=door.id==='STUDY'
  const points=Array.from({length:13},(_,i)=>{const a=i*Math.PI/24;return p0(hx+(study?1:-1)*w*Math.cos(a),hy+(study?-1:1)*w*Math.sin(a))})
  for(let i=1;i<points.length;i++)sh.line('door-arc-'+door.id+'-'+i,points[i-1],points[i],'secondary')
  sh.line('door-leaf-'+door.id,p0(hx,hy),points.at(-1)!,'primary')
 }
 const n=c.compiled.plans.FIRST,margin=(n.widthMm-S/100)/2
 for(const q of n.primitives)sh.push(translateDrawingPrimitive(q,240-margin,60-margin))
 for(const r of c.snapshot.storeys.FIRST.rooms){
  const b=[...r.boxes].sort((a,b)=>b.width*b.depth-a.width*a.depth)[0]
  const v=r.label
  if(r.id==='FIRST/U-ENS3'&&v==='En suite'){label(sh,p1,'f-room1'+r.id,b.x+b.width*.21,b.y+b.depth*.67,'En','note');label(sh,p1,'f-room2'+r.id,b.x+b.width*.21,b.y+b.depth*.33,'suite','note')}
  else label(sh,p1,'f-room'+r.id,b.x+b.width/2-(r.id==='FIRST/U-BATH'?140:0),b.y+b.depth/2,v)
 }
 label(sh,p1,'f-court',6000,6000,'Courtyard');label(sh,p1,'f-court-size',6000,5500,'3500 × 3500','note')
 const v=c.data.void;sh.rect('nominal-entry-void',p1,v.x,v.y,v.width,v.depth,'none','overhead')
 label(sh,p1,'f-entry-void',6000,1700,'Entrance void','note');label(sh,p1,'f-entry-void2',6000,1250,'reservation','note')
 label(sh,p1,'f-stair',1650,6350,'Stair opening','note');label(sh,p1,'f-stair2',1650,5900,'unresolved','note')
 for(const [i,p]of [p0,p1].entries()){dimensionPlan(sh,p,'plan'+i);label(sh,p,'garden'+i,6000,12700,'Garden','marker');label(sh,p,'entry'+i,6000,-1700,'Entrance','marker')
  sh.line('section-line'+i,p(5350,-350),p(5350,S+350),'secondary','datum')
  label(sh,p,'section-a1'+i,5350,-500,'A','note');label(sh,p,'section-a2'+i,5350,12350,'A','note')
 }
 scale(sh,142,207,100);scale(sh,342,207,100)
 sh.text('note1',40,226,'HAD wall bands, 3 authored door swings and source stair goings.','note')
 sh.text('note2',40,233,'Stair and other rough door openings: fitting/support held.','note')
 sh.text('note3',240,226,'Selected corridor; all 25 occupied raw apertures.','note')
 sh.text('note4',240,233,'429.5 envelope; two front jamb/partition conflicts (07).','note')
 sh.text('note5',40,257,'Technical orientation: entrance = south, garden = north. No site bearing asserted.','note')
 return sh
}

const archTop=(a:Aperture,u:number)=>{
 if(a.spring===undefined||a.spring===a.head)return a.head
 const rise=a.head-a.spring,r=((a.width/2)**2+rise**2)/(2*rise)
 return a.head-r+Math.sqrt(Math.max(0,r*r-(u-a.u)**2))
}
export function section(c:C) {
 const sh=sheet(c,'02','Section A–A  ·  datum and roof comparison',50)
 const p:P=(y,z)=>({x:52+y/50,y:211-z/50}),x=5350,L=c.data.levels
 const g=c.data.groundEnvelope,f=c.data.upperEnvelope,{y:cy,depth}=c.data.envelope.court,ny=cy+depth
 sh.text('cut',52,39,'X 5350  /  looking west  /  retained 25° ring profile','marker')
 for(const level of ['GROUND','FIRST'] as const){
  const base=level==='GROUND'?0:L.first,top=level==='GROUND'?L.groundCeiling:L.upperCeiling
  for(const w of [...bands(c,level),...(level==='GROUND'?c.data.groundWalls:c.data.upperWalls)]){
   if(w.axis!=='x'||x<=w.lo||x>=w.hi)continue
   const [a,b]=w.band
   const door=w.holes.some(h=>x>h[0]&&x<h[1])
   const aperture=c.data.apertures.find(a=>a.level===level&&a.host===w.id&&x>a.u-a.width/2&&x<a.u+a.width/2)
   if(aperture){
    if(aperture.sill>base)sh.rect(level+w.id+'-below',p,a,base,b-a,aperture.sill-base,'faint',undefined,'cut')
    const head=archTop(aperture,x)
    if(head<top)sh.rect(level+w.id+'-above',p,a,head,b-a,top-head,'faint',undefined,'cut')
    sh.line(level+w.id+'-cut-head',p(a,head),p(b,head),'primary')
    if(aperture.kind==='window')sh.line(level+w.id+'-window-cut',p((a+b)/2,aperture.sill),p((a+b)/2,head),'primary')
   }else if(door){
    sh.rect(level+w.id+'-door-reservation',p,a,base,b-a,top-base,'none','provisional')
   }else sh.rect(level+w.id+'-wall',p,a,base,b-a,top-base,'faint',undefined,'cut')
  }
 }
 // Candidate RC section reservation; never draw slab through either void.
 const d=c.data.development,rc=d.rc,cl=d.roof,v=c.data.void,voidCut=x>v.x&&x<v.x+v.width
 const runs:[[number,number],[number,number]]=[[f,cy-f],[ny+f,S-f]]
 for(const [i,[a,b]]of runs.entries()){
  const ov=c.data.occupiedVoid, occupiedCut=x>ov[0]&&x<ov[0]+ov[2]
  const start=i===0?Math.max(a,voidCut?v.y+v.depth:a,occupiedCut?ov[1]+ov[3]:a):a
  sh.rect('floor-reserve-'+i,p,start,L.groundCeiling,b-start,c.data.reserve,'none','overhead','secondary')
  sh.rect('rc-field-trial-'+i,p,start,rc.bottom,b-start,rc.depth,'faint','provisional')
  sh.line('trial-ffl-'+i,p(start,L.first),p(b,L.first),'primary')
  sh.line('flat-finished-ceiling-'+i,p(a,L.upperCeiling),p(b,L.upperCeiling),'primary','provisional')
  if(i===1)sh.rect('portal-insulation-trial',p,a,rc.soffit,b-a,rc.wrap,'none','provisional')
 }
 for(const [id,box] of cl.protected as [string,number[]][]){
  if(x>box[0]&&x<box[0]+box[2])sh.rect('protected-closure-'+id,p,box[1],L.upperCeiling,box[3],cl.stack,'none','provisional','primary')
 }
 // Bounded unresolved head/roof connection in place. No invented support member.
 for(const [i,[aa,bb]]of [[0,f],[cy-f,cy],[ny,ny+f],[S-f,S]].entries()){
  const ya=ringRoofHeight(c.data.roof,x,aa)-c.data.roof.buildDepth,yb=ringRoofHeight(c.data.roof,x,bb)-c.data.roof.buildDepth
  sh.push({kind:'path',id:'unresolved-roof-head-'+i,rings:[[p(aa,L.upperCeiling),p(bb,L.upperCeiling),p(bb,yb),p(aa,ya)]],stroke:'primary',dash:'provisional',fill:'none'})
 }
 for(const [i,b] of [c.data.portal.courtFaces,c.data.portal.gardenFaces].entries())sh.rect('loggia-portal-section-reservation-'+i,p,b[0],0,b[1]-b[0],c.data.portal.rawCrown,'none','overhead')
 sh.line('ground-0',p(0,0),p(cy,0),'cut');sh.line('ground-1',p(ny,0),p(S,0),'cut')
 sh.line('court-grade-held',p(cy,-150),p(ny,-150),'secondary','provisional')
 for(const [i,[a,b]]of [[-c.data.roof.overhang,cy+c.data.roof.overhang],[ny-c.data.roof.overhang,S+c.data.roof.overhang]].entries()){
  const q=[a,c.data.roof.ridgeInset,S-c.data.roof.ridgeInset,b].filter((y,j,A)=>y>=a&&y<=b&&A.indexOf(y)===j).sort((a,b)=>a-b)
  const points=q.map(y=>[y,ringRoofHeight(c.data.roof,x,y)] as const)
  sh.push({kind:'path',id:'roof-'+i,rings:[[...points.map(([y,z])=>p(y,z)),...points.slice().reverse().map(([y,z])=>p(y,z-c.data.roof.buildDepth))]],stroke:'profile',fill:'faint'})
 }
 for(const [i,z]of [0,L.groundCeiling,L.first,L.upperCeiling].entries()){
  sh.line('datum-'+i,p(-800,z),p(-50,z),'secondary','datum')
  const q=p(-950,z);sh.text('datum-label-'+i,q.x,q.y-1.2,'+'+z,'note','end')
 }
 const m=c.data.roofComparisons[0]
 label(sh,p,'roofvoid-s',2000,6890,'Unoccupied roof void','note');label(sh,p,'roofvoid-n',10100,6890,'Unoccupied roof void','note')
 label(sh,p,'court',6000,4550,'OPEN COURT','marker')
 label(sh,p,'ground-s',1950,1500,'Entrance hall');label(sh,p,'ground-n',9900,1500,'Open garden loggia')
 label(sh,p,'first-s',2000,4780,'Entrance void / gallery','note');label(sh,p,'first-n',10100,4950,'Bedroom 4','label')
 label(sh,p,'corridor',8750,4080,'Corridor','note')
 const y=226
 sh.text('roof-key',52,y,'Ring eaves +'+m.roof.eaves+'  /  ridge +'+m.ridge.toFixed(1)+'  /  552.461 vertical reserve, not selected build-up','label')
 sh.text('reserve-key',52,y+8,'RC200 geometric reservation +3395..3595; portal wrap to +3115. Native RC guard refuses changed datum (06).','note')
 sh.line('head-hold-1',p(430,6500),{x:85,y:67},'secondary');sh.text('closure-note',86,66,'Closure held','note')
 sh.line('head-hold-2',p(11570,6500),{x:268,y:67},'secondary');sh.text('closure-note-2',267,66,'Closure held','note','end')
 sh.text('void-key',52,y+15,'Dotted head zones: actual unresolved closure. 176 reserve only within retained entrance void at this cut.','note')
 sh.text('loggia-key',52,y+22,'Raw loggia portals; dashed 775 axial envelopes, wrap/tie/finished head held. Wall/roof closure and grade held.','note')
 sh.text('side-title',315,60,'DIMENSIONS','marker')
 for(const [i,t]of ['2750 upper clear','575 floor reserve','3100 ground clear','125 raw head margin','525 / 625 / 725 raw sills','No occupied loft'].entries())sh.text('side'+i,315,70+i*9,t,'label')
 sh.text('roof-title',315,139,'ROOF PROFILE','marker')
 for(const [i,t]of ['Eaves / wall-line underside',...c.data.roofComparisons.map(r=>r.roof.eaves+' / '+((r.roof.eaves-r.roof.buildDepth).toFixed(1))+'  ('+(r.wallLineClear>=0?'+':'')+r.wallLineClear.toFixed(1)+' to ceiling)')].entries())sh.text('roof-t'+i,315,148+i*7,t,'note')
 sh.text('roof-hold',315,187,'Purlin reserve 57.45; head held.','note')
 scale(sh,315,206,50)
 return sh
}
function archOutline(sh:Sheet,p:P,a:Aperture){
 const lo=a.u-a.width/2,hi=a.u+a.width/2
 const points=[p(lo,a.sill),p(lo,a.spring??a.head),...Array.from({length:25},(_,i)=>{const u=lo+(hi-lo)*i/24;return p(u,archTop(a,u))}),p(hi,a.sill)]
 sh.push({kind:'path',id:a.id+'-raw-outline',rings:[points],stroke:'primary',fill:'none'})
 if(a.kind==='window'){
  // Face-on reservation only: no particular frame or segmental joinery is selected.
  sh.line(a.id+'-sill',p(lo,a.sill),p(hi,a.sill),'primary')
 }
}
export function exterior(c:C){
 const sh=sheet(c,'03','Entrance and garden elevations  ·  fixed raw openings',100)
 const views=[['outer-south','ENTRANCE',40],['outer-north','GARDEN',240]] as const
 for(const [host,title,x]of views){
  const p:P=(u,z)=>({x:x+u/100,y:148-z/100})
  const r=c.data.roof,peak=ringRoofHeightAtDistance(r,r.ridgeInset)
  sh.text(host+'-title',x+60,48,title,'marker','middle')
  sh.rect(host+'-envelope',p,0,0,S,r.eaves,'none',undefined,'profile')
  sh.push({kind:'path',id:host+'-roof',rings:[[p(0,r.eaves),p(r.ridgeInset,peak),p(S-r.ridgeInset,peak),p(S,r.eaves)]],stroke:'profile',fill:'faint'})
  sh.line(host+'-cornice',p(0,r.eaves-180),p(S,r.eaves-180),'primary')
  for(const a of c.data.apertures.filter(a=>a.host===host&&a.level==='GROUND'))archOutline(sh,p,host==='outer-north'?{...a,u:S-a.u}:a)
  const upper=c.data.apertures.filter(a=>a.host===host&&a.level==='FIRST')
  for(const a of upper)archOutline(sh,p,host==='outer-north'?{...a,u:S-a.u}:a)
  for(const [i,z]of [c.data.levels.first,c.data.levels.upperCeiling,6300].entries()){
   sh.line(host+'-datum'+i,p(-700,z),p(-80,z),'secondary','datum')
   const q=p(-810,z);sh.text(host+'-datum-label'+i,q.x,q.y+(i===2?2.5:-1),'+'+z,'note','end')
  }
  const nominalP:P=(u,z)=>({x:x+u/100,y:219-(z-4200)/100})
  sh.text('nominal-title-'+host,x+60,189,'NOMINAL RAW BOUNDING BOXES / NOT SELECTED','note','middle')
  sh.rect('nominal-field-'+host,nominalP,0,4000,S,2500,'none',undefined,'secondary')
  for(const a of c.data.nominalUpper.filter(a=>a.host===host)){
   const u=host==='outer-north'?S-a.u:a.u
   sh.rect('nominal-'+a.id,nominalP,u-a.width/2,a.sill,a.width,a.head-a.sill,'none',undefined,'primary')
  }
  label(sh,p,host+'-datum1',6000,-730,'12 000','note')
  sh.text(host+'-dim',x,166,'FIRST +3675  /  heads +6300  /  ceiling +6425','note')
  scale(sh,x+90,173,100)
 }
 sh.text('note1',40,240,'Upper profiles: bound occupied register above; nominal bounding extents below (not alternate arch profiles).','label')
 sh.text('note2',40,248,'Ground loggia open; all raw heads +6300; no joinery or bearing selected.','note')
 sh.text('note3',40,255,'Retained roof, no loft occupation. Six under-sill renewals and side jambs held (07–08).','note')
 
 return sh
}
export function setting(c:C){
 const sh=sheet(c,'04','Detached service pavilion  ·  setting reservation',150)
 const p:P=(x,y)=>({x:75+x/150,y:128-y/150})
 sh.rect('house-outline',p,0,0,S,S,'faint',undefined,'profile')
 const ct=c.data.envelope.court;sh.rect('court',p,ct.x,ct.y,ct.width,ct.depth,'none');label(sh,p,'court-name',6000,6000,'Open court')
 sh.rect('loggia',p,...c.data.loggia,'none','provisional')
 label(sh,p,'house-name',6000,10000,'12 × 12 m house','marker')
 const [px,py,pw,ph]=c.data.pavilion.pavilion.body
 sh.rect('pavilion',p,px,py,pw,ph,'faint',undefined,'profile')
 sh.rect('pavilion-work',p,px,py-c.data.pavilion.pavilion.workDepth,pw,c.data.pavilion.pavilion.workDepth,'none','provisional')
 for(const [i,b]of c.data.walkwayBands.outerBands.entries())sh.rect('walkway-outer-'+i,p,...b as [number,number,number,number],'none','overhead')
 for(const [i,b]of c.data.walkwayBands.clearBands.entries())sh.rect('walkway-clear-'+i,p,...b as [number,number,number,number],'none','provisional')
 const centres=c.data.pavilion.walkway.centres
 centres.slice(0,-1).forEach((a,i)=>sh.line('ped-axis-'+i,p(...a),p(...centres[i+1]),'secondary','datum'))
 label(sh,p,'pavilion-label',px+pw/2,py+ph+1000,'Detached pavilion','marker')
 label(sh,p,'pavilion-size',px+pw/2,py+ph/2,pw+' × '+ph,'note')
 label(sh,p,'work-label',px+pw/2,py-850,'Working reserve','note')
 label(sh,p,'walk-label',12300,-4500,'Pedestrian-only covered route reserve','note')
 label(sh,p,'front-label',4200,-800,'Entrance','note')
 const qa=p(S,2600),qb=p(px,2600);sh.line('gap',qa,qb);sh.text('gap-label',(qa.x+qb.x)/2,qa.y-2,String(px-S),'note','middle')
 sh.text('title-note',245,50,'SOURCE RESERVATIONS','marker')
 for(const [i,t]of ['Detached body '+pw+' × '+ph,'Separation to house '+(px-S),'1200 clear walkway','1450 nominal + settings = 1500 outer','22 825 centreline length','19 525 × 18 250 overall reservation','Front gap 750 outer / 900 clear','Pavilion edge gap 75 outer / 225 clear','Final approach uncovered / grade held','Independent structure, no enclosure','Independent wet/dry service routes','No walkway utility carrier','No site boundary or site grade','No pavilion or canopy height selected'].entries())sh.text('note'+i,245,63+i*9,t,'label')
 scale(sh,75,190,150,3000)
 const w=c.data.development.walkway; sh.line('front-gap',p(6000,0),p(6000,-w.frontShellGap),'primary');sh.text('front-gap-label',p(6000,0).x+10,p(6000,0).y+5,'750 gap','note');sh.line('end-gap',p(px+pw,550),p(px+pw+w.endOuterGap,550),'primary');sh.line('end-gap-leader',p(px+pw+w.endOuterGap/2,550),{x:214,y:112},'secondary');sh.text('end-gap-label',215,111,'75 outer','note');sh.text('hold1',75,219,'No covered threshold link: approach and actual grade remain held.','label')
 sh.text('hold2',75,230,'Pavilion architecture remains detached; no fictional roof, post, connection or service route.','label')
 sh.text('hold3',75,241,'Existing in-house wet entry, isolation, fitted maintenance and the new southern route remain separate held design work.','note')
 return sh
}

export function review(c:C){
 const sh=sheet(c,'05','Roof and head margin  ·  decision comparison',25)
 const r=c.data.roof,L=c.data.levels
 const p:P=(u,z)=>({x:38+u/25,y:136-(z-6000)/25})
 sh.text('profile-title',38,40,'OUTER EAVE TO RIDGE TO COURT EAVE  /  1:25','marker')
 for(const [i,q]of c.data.roofComparisons.entries()){
  if(i!==0&&i!==3)continue
  const d=q.roof,us=[-d.overhang,d.ridgeInset,d.courtInset+d.overhang]
  const top=us.map(u=>p(u,ringRoofHeightAtDistance(d,u))),bottom=us.map(u=>p(u,ringRoofHeightAtDistance(d,u)-d.buildDepth))
  sh.push({kind:'path',id:'compare-profile-'+i,rings:[[...top,...bottom.reverse()]],stroke:i===0?'profile':'secondary',fill:i===0?'faint':'none',dash:i===0?undefined:'overhead'})
 }
 sh.line('plane',p(0,L.upperCeiling),p(r.courtInset,L.upperCeiling),'primary','datum')
 sh.line('head',p(0,6300),p(r.courtInset,6300),'secondary','overhead')
 sh.text('retain',38,141,'Solid: occupied +7100 eaves / +8090.9 ridge, 552.461 reserve.','note')
 sh.text('drop',38,149,'Dashed: +6800 eaves, wall underside +6247.5: ring crown deficit 267.5.','note')
 sh.text('clear',38,157,'Retained wall underside +6547.5: 32.5 above raw ring crown +6515.','note')
 scale(sh,38,174,25,3000)
 const d:P=(u,z)=>({x:280+u/10,y:108-(z-6300)/10})
 sh.text('detail-title',260,40,'RAW HEAD / CEILING  /  1:10','marker')
 sh.rect('window-head',d,0,6300,c.data.upperEnvelope,215,'none','provisional')
 sh.line('raw-head-detail',d(-80,6300),d(600,6300),'profile')
 const cl=c.data.development.roof
 sh.rect('protected-stack-trial',d,c.data.upperEnvelope,L.upperCeiling,170,cl.stack,'none','provisional')
 sh.line('wall-line-underside-detail',d(0,cl.wallUnderside),d(600,cl.wallUnderside),'secondary','overhead')
 sh.text('stack-top-label',340,76,'+6601 stack trial','note')
 sh.line('stack-top-leader',d(600,cl.stackTop),{x:338,y:75},'secondary')
 sh.line('finished-plane-detail',d(0,L.upperCeiling),d(600,L.upperCeiling),'primary','datum')
 const z0=d(620,6300),z1=d(620,L.upperCeiling)
 sh.line('head-dimension',z0,z1,'primary');sh.line('head-tick-l',d(590,6300),d(650,6300));sh.line('head-tick-h',d(590,L.upperCeiling),d(650,L.upperCeiling))
 sh.text('dimension25',347,105,String(c.data.margin),'marker')
 sh.text('headlabel',260,119,'+6300 raw opening head','note')
 sh.text('ceillabel',260,127,'+6425 finished ceiling','note')
 sh.text('headhold',260,137,'Dashed 215 raw arch ring reservation; not a bearing proof.','note')
 sh.text('headhold2',260,145,'176 stack trial at wall: 53.46 conflict; local extent held.','note')
 sh.text('roofhold',260,153,'At +6800, historical 300 reserve also clips ring by 15.','note')
 sh.text('differences',18,190,'HISTORICAL EIGHT  /  NOMINAL VS RAW HAD FIXTURE  (centre, raw width, global sill, global head)','marker')
 sh.text('diff-name',18,200,'Window ID','note');sh.text('diff-nom',144,200,'Uniform nominal comparator','note');sh.text('diff-occ',270,200,'Raw HAD — superseded (see 07)','note')
 for(const [i,a]of c.data.historicalEight.entries()){
  const y=208+i*7
  sh.text('id'+i,18,y,a.id,'note');sh.text('nom'+i,144,y,a.nominal.join(' / '),'note');sh.text('occ'+i,270,y,a.occupied.join(' / '),'note')
 }
 return sh
}
export function conflicts(c:C){
 const sh=sheet(c,'06','RC floor, north portal and stair  ·  dimensional holds','NTS')
 const d=c.data.development,r=d.rc,t=d.stair
 const p:P=(x,z)=>({x:40+x/10,y:140-(z-2700)/10})
 sh.text('title-a',38,39,'A / RC200 GEOMETRIC SECTION  1:10','marker')
 sh.rect('rc-slab',p,0,r.bottom,450,r.depth,'faint','provisional')
 sh.rect('finish-reserve',p,0,r.top,450,r.finish,'none','provisional')
 sh.rect('wrap',p,0,r.soffit,450,r.wrap,'none','overhead')
 sh.line('ring-crown',p(-50,r.ringCrown),p(600,r.ringCrown),'profile')
 for(const [i,z]of [3675,r.top,r.bottom,r.soffit,r.ringCrown].entries()){
  const q=p(0,z);sh.line('a-level'+i,p(470,z),p(650,z),'secondary','datum')
  sh.text('a-note'+i,108,q.y+1,'+'+z,'note')
 }
 sh.text('a1',38,150,'50 ring gap / 25 above target','marker')
 sh.text('a2',38,159,'15 underside above +3100 ceiling.','note')
 sh.text('a3',38,168,'Historical RC guard refuses changed datum.','note')
 sh.text('a4',38,176,'200 slab + 80 finish + 280 wrap only.','note')
 const h:P=(x,z)=>({x:230+x/15,y:151-(z-2000)/15})
 sh.text('title-b',220,39,'B / LOWER NORTH RECEIVER  1:15','marker')
 const path=r.lowerPaths[0],sz=path.skewbackXYZMm[2]
 sh.rect('pier',h,0,2000,212.5,sz-2000,'faint')
 sh.rect('receiving-gap',h,0,sz,212.5,r.bottom-sz,'none','provisional')
 sh.rect('slab-held',h,-100,r.bottom,500,r.depth,'none','overhead')
 for(const [i,z]of [sz,r.bottom].entries()){const q=h(0,z);sh.line('receiver-level-'+i,h(250,z),h(500,z),'secondary');sh.text('receiver-level-label-'+i,267,q.y+1,'+'+z.toFixed(1),'note')}
 sh.text('gap-r',270,93,'1067.85 mm gap','marker')
 sh.text('b1',220,160,'4 historical lower paths, none complete.','marker')
 sh.text('b2',220,167,'28 receiving ports held; no transferable joint.','note')
 sh.text('b3',220,174,'Native closed-link cage fabrication rejected.','note')
 sh.text('b4',220,181,'Y9205 corridor offset 352.5 / 915 from old receivers.','note')
 sh.line('rule',{x:18,y:187},{x:402,y:187})
 const q:P=(x,z)=>({x:38+x/12,y:261-(z-1700)/12})
 sh.text('title-c',38,197,'C / STAIR LANDING AND FIXED SILL  1:12','marker')
 sh.rect('window-sill',q,0,1700,1000,t.rawSill-1700,'faint')
 for(const [i,z]of [t.rawSill,t.landing,t.requiredSill].entries()){
  sh.line('stair-datum'+i,q(0,z),q(1000,z),'primary',i===0?undefined:'provisional')
  const labelY=[262,247,237][i];sh.line('stair-leader'+i,q(1000,z),{x:127,y:labelY-1},'secondary');sh.text('stair-z'+i,130,labelY,'+'+z+(i===0?' sill':i===1?' landing':' +25 target'),'note')
 }
 sh.text('rise',38,208,'20 rises × '+t.treadGeometry.rise+' / 9 × 300 goings each','note')
 sh.text('stair-miss',38,218,'112.5 deficit; guard and support cannot transfer.','marker')
 sh.text('stair-hold',38,226,'Raw head +2850 retained; whole carry/rail/renewal held.','note')
 sh.text('datum-hold',220,197,'NO COMMON ADOPTABLE DATUM','marker')
 for(const [i,v]of ['+3650: zero surplus to 25 arch clearance.','+3675: conditional reserve, native RC refuses.','RC and roof geometric range: +3650 .. +3732.45.','With 25 purlin reserve, upper limit +3707.45.','+3770 steel: protected closure clips purlin by 37.55.','No floor, support, arch, guard or closure selected.'].entries())sh.text('decision'+i,220,209+i*9,v,'note')
 return sh
}
export function apertures(c:C){
 const sh=sheet(c,'07','Current opening register  ·  architectural junction holds','NTS')
 sh.text('ledger-title',18,40,'14 DIFFERENCES AGAINST NOMINAL RHYTHM  /  CENTRE, WIDTH, GLOBAL SILL, GLOBAL HEAD','marker')
 sh.text('col-a',18,49,'Window ID','note');sh.text('col-b',150,49,'Nominal','note');sh.text('col-c',280,49,'Bound occupied — drawn','note')
 for(const [i,a]of c.data.occupiedUpperDifferences.entries()){
  const y=56+i*6
  sh.text('ledger-id'+i,18,y,a.id,'note');sh.text('ledger-nom'+i,150,y,a.nominal.join(' / '),'note');sh.text('ledger-act'+i,280,y,a.occupied.join(' / '),'note')
 }
 sh.line('sep',{x:18,y:143},{x:402,y:143})
 sh.text('detail-title',18,151,'EAST AND WEST FRONT BEDROOMS  /  TYPICAL RAW JAMB IN PLAN  1:10','marker')
 const j=c.data.junctions[0]
 const p:P=(x,y)=>({x:38+x/10,y:255-(y-2200)/10})
 sh.rect('perimeter',p,0,2200,429.5,j.rawInterval[1]-2200,'none','overhead')
 sh.rect('solid-wall',p,0,j.rawInterval[1],429.5,300,'faint')
 sh.rect('partition',p,429.5,j.nominalBand[0],850,j.nominalBand[1]-j.nominalBand[0],'faint')
 sh.rect('actual-band',p,429.5,j.occupied194Band[0],850,j.occupied194Band[1]-j.occupied194Band[0],'none','provisional')
 sh.line('axis',p(350,j.axis),p(1450,j.axis),'secondary','datum')
 sh.line('jamb',p(0,j.rawInterval[1]),p(1450,j.rawInterval[1]),'primary','overhead')
 sh.text('axis-caption',190,210,'Y2650 partition centre','note')
 sh.text('jamb-caption',190,219,'Y2600 raw jamb','note')
 sh.text('overlap-caption',190,228,'125 nominal band: 12.5 overlap','marker')
 sh.text('actual-caption',190,237,'194 occupied band: 47 overlap','note')
 sh.text('comparison',190,246,'For 25 gap: +37.5 / +72 axis sensitivity only.','note')
 sh.text('hold',190,254,'Do not move aperture or partition without review.','note')
 sh.text('corridor',18,266,'Corridor 963 nominal clear / 928.5 at 194 wall band. Principal door: 12 overlap at actual band. Support and opening junctions held.','note')
 return sh
}
export function services(c:C){
 const sh=sheet(c,'08','Mechanical routes and under-sill renewal  ·  actual adverse intersections','NTS'),d=c.data.development,m=d.mat
 const p:P=(x,y)=>({x:26+x/100,y:169-y/100})
 sh.text('plan-title',26,40,'FIRST / RETAINED MAT CENTRELINES  1:100','marker')
 const n=c.compiled.plans.FIRST,marg=(n.widthMm-120)/2
 for(const q of n.primitives)sh.push(translateDrawingPrimitive(q,26-marg,49-marg))
 for(const tr of m.trunks)for(let i=1;i<tr.path.length;i++){
  const a=tr.path[i-1],b=tr.path[i];if(a[0]===b[0]&&a[1]===b[1])continue
  sh.line('mat-path-'+tr.id+'-'+i,p(a[0],a[1]),p(b[0],b[1]),'primary','provisional')
 }
 for(const [i,k] of m.crossings.entries()){
  const x=k.wall.includes('east-cap')?k.at:k.along,y=k.wall.includes('east-cap')?k.along:k.at
  const a=p(x,y);sh.line('mat-cross-a-'+i,{x:a.x-2,y:a.y-2},{x:a.x+2,y:a.y+2},'profile');sh.line('mat-cross-b-'+i,{x:a.x-2,y:a.y+2},{x:a.x+2,y:a.y-2},'profile')
  sh.text('mat-index-'+i,a.x+3,a.y-2,String(i+1),'note')
 }
 sh.rect('principal-bed-park',p,...d.parked as [number,number,number,number],'none','overhead')
 sh.text('plan-note',26,179,'Dotted trunks / crossed wall intersections; dotted parked bed.','note')
 sh.text('cross-title',180,40,'RETAINED PATHS DO NOT TRANSFER','marker')
 for(const [i,k]of m.crossings.entries()){
  sh.text('cross-a'+i,180,52+i*15,(i+1)+'  '+k.trunk+' / '+k.wall.replace('FIRST/',''),'note')
  sh.text('cross-b'+i,180,58+i*15,'Axis '+k.at+' / along '+k.along+' / '+(k.hole?'door margin '+k.margin:'solid wall, no aperture'),'note')
 }
 sh.text('mat-v',180,124,'Upper trunk +6525 top; 100 above ceiling','marker')
 sh.text('mat-v2',180,135,'Axis ≤+6270, bottom +6140 at 25 gap; plan still fails.','note')
 sh.text('mat-v3',180,145,'Above 176 closure: purlin overlap 227.55.','note')
 sh.text('mat-v4',180,155,'Ground top +3075, 320 to bare RC; receiving held.','note')
 sh.text('park',180,167,'Principal parked bed: 85 × 117.5 and 125 × 55 overlaps.','note')
 sh.text('park2',180,176,'Old service access cannot be silently mapped to new rooms.','note')
 sh.line('sep',{x:18,y:186},{x:402,y:186})
 sh.text('rad-title',18,194,'SIX RETAINED RADIATORS / FIXED GLOBAL SILLS  ·  ALL DIMENSIONS MM','marker')
 for(const [i,[x,v]]of [[18,'Emitter'],[92,'Opening'],[210,'Plan overlap'],[265,'Installed'],[310,'With lift'],[358,'Needed sill']].entries())sh.text('rad-col'+i,x as number,201,v as string,'note')
 for(const [i,r]of d.radiator.entries()){
  const y=209+i*8
  for(const [j,[x,v]]of [[18,r.id],[92,r.aperture.replace('FIRST-','')],[210,r.overlap],[265,r.installedGap],[310,r.liftGap],[358,'+'+r.neededSill]].entries())sh.text('rad-row-'+i+'-'+j,x as number,y,String(v),'note')
 }
 sh.text('rad-last',18,264,'All six installed −125; lift −175; retained post-lift reserve −225. Raising sill requires full window/renewal requalification.','note')
 return sh
}
export function renewal(c:C){
 const sh=sheet(c,'09','Window and service renewal  ·  the minimum architectural choice','NTS'),d=c.data.development
 const r=d.radiator.find((x:any)=>x.id==='bed2-S'),p:P=(x,z)=>({x:35+x/10,y:142-(z-3675)/10})
 sh.text('sill-title',18,40,'A / RETAINED H600 EMITTER  1:10','marker')
 sh.rect('body',p,100,r.bodyBottom,220,r.bodyTop-r.bodyBottom,'faint')
 sh.rect('lift',p,100,r.bodyBottom+r.lift,220,r.bodyTop-r.bodyBottom,'none','overhead')
 sh.rect('cill',p,0,r.underside,430,r.sill-r.underside,'faint')
 sh.rect('needed-cill',p,0,r.neededSill-50,430,50,'none','provisional')
 for(const [i,z]of [r.sill,r.bodyTop,r.neededSill].entries()){const a=p(0,z);sh.text('emitter-z'+i,83,a.y+1,'+'+z+' '+['raw sill','body top','required sill'][i],'note')}
 sh.text('lift-note',38,145,'Dashed body: 50 lift','note');sh.text('sill1',18,153,'Required +225 sill raise for existing renewal.','marker')
 sh.text('sill2',18,162,'Five H600 sill +4525; bed4 H700 sill +4625.','note')
 sh.text('sill3',18,171,'Do not shrink, move or replace radiators without new duty/access.','note')
 sh.text('head-title',180,40,'B / WEST REAR SERVICE HEAD  ·  NATIVE REPLAY','marker')
 for(const [i,k]of d.renewals.entries()){
  if(k.id!=='west-window-3')continue
  sh.text('ren-deck'+i,180,54+i*11,'FIRST +'+k.first+' / deck '+k.deck,'note')
  sh.text('ren-body'+i,273,54+i*11,'Body '+k.bodyGap,'note')
  sh.text('ren-arm'+i,337,54+i*11,'Arm '+k.armGap,'note')
 }
 sh.text('ren1',180,115,'Retained 900 deck fails: −121.85 body / −42.356 arm.','marker')
 sh.text('ren2',180,126,'753 is largest whole-mm deck at 25 body gap; 754 fails.','note')
 sh.text('ren3',180,137,'750 gives 28.142, but platform/support and full renewal held.','note')
 sh.text('ren4',180,148,'Exterior stage retains only 27 roof gap; no site proof.','note')
 sh.text('ren5',180,159,'Principal fixed-head control: body307.889 / arm186.570.','note')
 sh.line('sep',{x:18,y:185},{x:402,y:185})
 sh.text('choice-title',18,195,'OWNER CHOICE  /  DO NOT ADOPT A DATUM ALONE','marker')
 const lines=['Retain +3675 section as geometric development; commission a real RC receiving and closure reauthoring.','SIDE WINDOWS: move partition +37.5 nominal / +72 actual-band, OR shift raw aperture by the same amount.','UPPER SILLS: raise six affected sill tops +225 or redesign emitters/renewal; fixed global arch heads remain held.','NORTH CORNER: translated '+d.windowOperation.north.angle+'° purge leaf clips finished arch by '+d.windowOperation.north.conflict+'; fixed leaf loses local guard/operation height.','PRINCIPAL EAST: retained bed/headboard needs leaf/frame ≥+'+d.windowOperation.principal.neededLeaf+'; present sill +'+d.windowOperation.principal.sill+' cannot inherit operation.','No joined source state proves the changed room, masonry, window, stair, services or closure.']
 for(const [i,l]of lines.entries())sh.text('choice'+i,18,208+i*10,l,'note')
 return sh
}
export const family=(c=candidate())=>[plans(c),section(c),exterior(c),setting(c),review(c),conflicts(c),apertures(c),services(c),renewal(c)]
