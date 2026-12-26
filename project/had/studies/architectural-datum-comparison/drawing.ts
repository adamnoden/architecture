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
 text('status',402,15,'UNSELECTED DATUM COMPARISON','note','end')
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
 sh.rect('occupied-stair',p0,...c.data.stair,'none','overhead');label(sh,p0,'g-stair',1650,6400,'Stair reserve','note')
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
 sh.text('note1',40,226,'HAD interior wall bands and raw openings; portals dashed.','note')
 sh.text('note2',40,233,'Former Plant: service entry/isolation reservation.','note')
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
 // Undifferentiated floor band, limited to source shell/court and the inherited void reservation.
 const v=c.data.void,voidCut=x>v.x&&x<v.x+v.width
 const runs:[[number,number],[number,number]]=[[f,cy-f],[ny+f,S-f]]
 for(const [i,[a,b]]of runs.entries()){
  const start=i===0&&voidCut?Math.max(a,v.y+v.depth):a
  sh.rect('floor-reserve-'+i,p,start,L.groundCeiling,b-start,c.data.reserve,'faint','overhead','primary')
  sh.line('flat-finished-ceiling-'+i,p(a,L.upperCeiling),p(b,L.upperCeiling),'primary','provisional')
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
  sh.line('datum-'+i,p(-800,z),p(S+400,z),'secondary','datum')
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
 sh.text('reserve-key',52,y+8,'475 floor reserve FAILS current native stock by 194.6 (see 06). No substitute member selected.','note')
 sh.text('void-key',52,y+15,'Dashed first ceiling: +6325 finished plane, not an assembly. No loft deck, stair or guard drawn.','note')
 sh.text('loggia-key',52,y+22,'Raw loggia portals; dashed 775 axial envelopes, wrap/tie/finished head held. Wall/roof closure and grade held.','note')
 sh.text('side-title',315,60,'DIMENSIONS','marker')
 for(const [i,t]of ['2750 upper clear','475 floor reserve','3100 ground clear','25 raw head margin','625 / 725 / 825 raw sills','No occupied loft'].entries())sh.text('side'+i,315,70+i*9,t,'label')
 sh.text('roof-title',315,139,'ROOF PROFILE','marker')
 for(const [i,t]of ['Eaves / wall-line underside',...c.data.roofComparisons.map(r=>r.roof.eaves+' / '+((r.roof.eaves-r.roof.buildDepth).toFixed(1))+'  ('+(r.wallLineClear>=0?'+':'')+r.wallLineClear.toFixed(1)+' to ceiling)')].entries())sh.text('roof-t'+i,315,148+i*7,t,'note')
 sh.text('roof-hold',315,187,'+6800 eave: ring deficit 267.5.','note')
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
 const sh=sheet(c,'03','Exterior elevations  ·  fixed raw openings',100)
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
  // Only discrepant nominal outlines, not fitted framing: compare exact rhythms.
  for(const a of c.data.nominalUpper.filter(a=>a.host===host&&c.data.occupiedUpperDifferences.some(d=>d.id===a.id))){
    const u=host==='outer-north'?S-a.u:a.u
    sh.rect('nominal-'+a.id,p,u-a.width/2,a.sill,a.width,a.head-a.sill,'none','overhead','secondary')
  }
  for(const [i,z]of [c.data.levels.first,c.data.levels.upperCeiling,6300].entries()){
   sh.line(host+'-datum'+i,p(-300,z),p(S+300,z),'secondary','datum')
  }
  label(sh,p,host+'-datum1',6000,-730,'12 000','note')
  sh.text(host+'-dim',x,166,'FIRST +3575  /  raw heads +6300  /  flat ceiling +6325','note')
  scale(sh,x+90,179,100)
 }
 sh.text('note1',40,205,'Ground: occupied raw segmental aperture outlines; garden loggia open, not glazed.','label')
 sh.text('note2',40,215,'Upper: occupied segmental register solid; discrepant nominal rhythm dashed. All raw heads +6300.','label')
 sh.text('note3',40,225,'Retained roof comparison: no dormers, no loft openings, no occupied deck. Pavilion vertical envelope not authored.','label')
 sh.text('note4',40,244,'Garden inner raw jambs: 470 each to portal, versus 120 nominal. No fitted joinery or bearing selected.','note')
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
 label(sh,p,'pavilion-size',px+pw/2,py+ph/2,'3450 × 2100','note')
 label(sh,p,'work-label',px+pw/2,py-850,'Working reserve','note')
 label(sh,p,'walk-label',12300,-4500,'Pedestrian-only covered route reserve','note')
 label(sh,p,'front-label',4200,-800,'Entrance','note')
 const qa=p(S,2600),qb=p(px,2600);sh.line('gap',qa,qb);sh.text('gap-label',(qa.x+qb.x)/2,qa.y-2,'2500','note','middle')
 sh.text('title-note',245,50,'SOURCE RESERVATIONS','marker')
 for(const [i,t]of ['Detached body 3450 × 2100','Separation to house 2500','1200 clear walkway','1450 nominal + settings = 1500 outer','22 825 centreline length','19 525 × 18 250 overall reservation','No threshold-to-threshold proof','Independent structure, no enclosure','Independent wet/dry service routes','No walkway utility carrier','No site boundary or site grade','No pavilion or canopy height selected'].entries())sh.text('note'+i,245,63+i*9,t,'label')
 scale(sh,75,190,150,3000)
 sh.text('hold1',75,211,'Only the source-defined footprint and access reservation are shown.','label')
 sh.text('hold2',75,222,'Pavilion architecture remains detached; no fictional roof, post, connection or service route.','label')
 sh.text('hold3',75,233,'Existing in-house wet entry, isolation, fitted maintenance and the new southern route remain separate held design work.','note')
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
 sh.line('finished-plane-detail',d(0,L.upperCeiling),d(600,L.upperCeiling),'primary','datum')
 const z0=d(620,6300),z1=d(620,L.upperCeiling)
 sh.line('head-dimension',z0,z1,'primary');sh.line('head-tick-l',d(590,6300),d(650,6300));sh.line('head-tick-h',d(590,L.upperCeiling),d(650,L.upperCeiling))
 sh.text('dimension25',347,105,'25','marker')
 sh.text('headlabel',260,119,'+6300 raw opening head','note')
 sh.text('ceillabel',260,127,'+6325 finished ceiling','note')
 sh.text('headhold',260,137,'Dashed 215 raw arch ring reservation; not a bearing proof.','note')
 sh.text('headhold2',260,145,'No actual ceiling build-up, lining or arch head selected.','note')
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
 const sh=sheet(c,'06','Coordination hold  ·  actual steel, services and stair', 'NTS')
 const n=c.data.coordination,base=n.cases[0].section!,L=c.data.levels
 const p:P=(x,z)=>({x:40+x/10,y:137-(z-2700)/10})
 sh.text('title-a',38,39,'A / ORDINARY FLOOR AND PORTAL  1:10','marker')
 sh.rect('ordinary-required',p,0,L.first-base.requiredOrdinaryFloorZoneMm,350,base.requiredOrdinaryFloorZoneMm,'faint')
 sh.rect('ordinary-available',p,0,L.groundCeiling,350,c.data.reserve,'none','overhead','profile')
 sh.rect('portal-envelope',p,560,base.portalInsulatedSoffitMm,350,base.portalSteelTopMm-base.portalInsulatedSoffitMm,'faint','overhead')
 sh.line('ring-crown',p(500,n.rcSensitivity.rawCrown),p(980,n.rcSensitivity.rawCrown),'profile')
 for(const [i,z]of [L.first,L.groundCeiling,base.portalInsulatedSoffitMm,n.rcSensitivity.rawCrown].entries()){
   const q=p(0,z);sh.line('a-datum'+i,p(-100,z),p(1050,z),'secondary','datum')
   sh.text('a-z'+i,30,q.y-1,'+'+z,'note','end')
 }
 sh.text('ordinary-title',40,147,'475 available / 669.6 required','note')
 sh.text('ordinary-fail',40,155,'194.6 deficit','marker')
 sh.text('portal-title',103,147,'Portal soffit / arch ring','note')
 sh.text('portal-fail',103,155,'100 overlap','marker')
 sh.text('a-min',38,166,'+3770 FIRST: 670 reserve, only 0.4 spare; +95 ring gap.','note')
 sh.text('a-rc',38,174,'RC200 + 80 above, 280 wrap: +3650 arithmetic lower bound.','note')
 sh.text('a-rc2',38,182,'At +3575 RC soffit +3015: 50 overlap, 75 short of 25 gap.','note')
 const m=n.mat
 const b:P=(x,z)=>({x:231+x/10,y:137-(z-2500)/10})
 sh.text('title-b',220,39,'B / MAT AT ENTRANCE BEAM  1:10','marker')
 const beam=m.beams.find(x=>x.id==='entrance-west')!
 sh.rect('beam',b,0,beam.bottom,beam.width,beam.depth,'faint')
 sh.rect('fire',b,-25,beam.bottom-m.fire,beam.width+2*m.fire,beam.depth+2*m.fire,'none','overhead')
 sh.rect('mat-existing',b,0,m.groundAxis-m.height/2,m.width,m.height,'none','overhead','profile')
 sh.rect('mat-lowered',b,450,m.loweredTrialAxis-m.height/2,m.width,m.height,'none','provisional','profile')
 sh.line('ground-ceil',b(-80,3100),b(900,3100),'secondary','datum')
 sh.text('beam-z',317,85,'Beam underside','note');sh.text('beam-z2',317,90,'+2980.9','note')
 sh.text('mat-z',317,102,'Existing MAT top','note');sh.text('mat-z2',317,107,'+3075','note');sh.text('mat-offset',315,122,'Lowered packet','note');sh.text('mat-offset2',315,127,'offset for comparison','note')
 sh.text('mat-overlap',220,147,'94.1 overlap at two entrance beams','marker')
 sh.text('mat-trial',220,155,'Trial axis +2800 / bottom +2670','note')
 sh.text('mat-upper',220,166,'Upper trunk top +6525 vs ceiling +6325: 200 conflict.','note')
 sh.text('mat-upper2',220,174,'Axis ≤+6170 / bottom +6040 with 25 clearance.','note')
 sh.text('mat-hold',220,182,'Visible lowered packet only; turns, supports and renewals held.','note')
 const q:P=(x,z)=>({x:42+x/12,y:263-(z-1700)/12})
 const st=n.stair
 sh.text('title-c',38,194,'C / STAIR WINDOW  1:12','marker')
 // Local detail clipped to sill/landing zone; full 1100 raw window is not redrawn.
 sh.rect('window-sill',q,0,1700,1000,st.source.sill-1700,'faint')
 sh.line('actual-sill',q(0,st.source.sill),q(1000,st.source.sill),'profile')
 sh.line('landing',q(-50,st.midlanding),q(1050,st.midlanding),'secondary','datum')
 sh.line('needed-sill',q(-50,st.requiredSill),q(1050,st.requiredSill),'primary','overhead')
 sh.text('stair-sill-adjacent',135,258,'+1750 sill','note');sh.text('stair-mid-adjacent',135,250,'+1787.5 landing','note');sh.text('stair-needed-adjacent',135,242,'+1812.5 required sill','note');sh.line('sill-leader',q(1000,st.source.sill),{x:133,y:257});sh.line('landing-leader',q(1050,st.midlanding),{x:133,y:249});sh.line('needed-leader',q(1050,st.requiredSill),{x:133,y:241});sh.text('stair-hold',38,210,'Raw window retained at Y7400 / width 1000','note')
 sh.text('stair-z1',38,218,'+1750 sill / +1787.5 landing / +1812.5 trial sill','note')
 sh.text('stair-z2',38,226,'62.5 short of 25 clearance; guard and carry volume held.','note')
 sh.text('datum-hold',220,198,'NO COMMON ADOPTABLE DATUM','marker')
 for(const [i,t]of ['+3575: current ordinary floor and portal fail.','+3650: RC geometric lower bound, no receiving proof.','+3770: existing stock floor only; 160 stair sill change.','+3770 ceiling +6520: 27.5 to retained roof underside.','Native /10 rejects 2750 wall / old local head 2850.','Corridor Y9205 vs receivers Y8852.5 / 8290:','352.5 / 915 offsets; no new bearing invented.'].entries())sh.text('d'+i,220,210+i*8,t,'note')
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
export const family=(c=candidate())=>[plans(c),section(c),exterior(c),setting(c),review(c),conflicts(c),apertures(c)]
