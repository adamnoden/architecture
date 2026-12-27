import type {Development} from './development-source.js'
import type {DrawingSceneV2,DrawingPrimitiveV2,DrawingLineRole} from '../../../../compiler/publication-drawing-v2/model.js'
import type {DrawingDashRole} from '../../../../compiler/publication-drawing/model.js'
import {renderDrawingSceneV2SvgWithTokens} from '../../../../compiler/publication-drawing-v2/svg.js'
import {PLT_CANDIDATE_TOKENS} from '../../../../compiler/publication-drawing-v2/plt-candidate-tokens.js'
import {translateDrawingPrimitive} from '../../../../compiler/publication-drawing-v2/composition.js'
import {plans,section,exterior,setting} from './drawing.js'
type Point={x:number,y:number}
type Project=(x:number,y:number)=>Point
const tokens={...PLT_CANDIDATE_TOKENS,fontFamily:'Arial, Helvetica, sans-serif',textMm:{label:3.1,note:2.6,marker:3.7},lineMm:{cut:.42,profile:.3,primary:.2,secondary:.13}}
function newSheet(c:Development,id:string,title:string,denom:number|'NTS'=60){
 const scene:DrawingSceneV2={widthMm:420,heightMm:297,sourceId:c.digest,viewId:id,title,description:'Coordinated geometry comparison, HOLD. No installation, structural, fire or publication admission.',scaleDenominator:denom,primitives:[]}
 const push=(q:DrawingPrimitiveV2)=>scene.primitives.push(q)
 const text=(id:string,x:number,y:number,value:string,role:'label'|'note'|'marker'='label',anchor:'start'|'middle'|'end'='start')=>push({kind:'text',id,x,y,value,role,anchor})
 const line=(id:string,a:Point,b:Point,role:DrawingLineRole='secondary',dash?:DrawingDashRole)=>push({kind:'line',id,a,b,role,dash})
 const rect=(id:string,p:Project,box:readonly number[],fill:'none'|'faint'|'context'='none',dash?:DrawingDashRole,role:DrawingLineRole='primary')=>{const [x,y,w,h]=box;push({kind:'path',id,rings:[[p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)]],stroke:role,dash,fill})}
 text('brand',18,15,'OVID’S HOUSE  /  ARCHITECTURAL DEVELOPMENT','marker')
 text('heading',18,25,title,'marker')
 text('status',402,15,'RC +3675  /  COORDINATED STUDY · HOLD','note','end')
 line('header',{x:18,y:30},{x:402,y:30})
 line('footer',{x:18,y:274},{x:402,y:274})
 text('footer-status',18,282,'Design comparison only · installation, classification and capacity not admitted','note')
 text('footer-id',18,288,'Source '+c.digest.slice(0,12)+'  ·  mm unless noted','note')
 text('page',402,282,id,'marker','end')
 return {scene,push,text,line,rect,svg:()=>renderDrawingSceneV2SvgWithTokens(scene,tokens)+'\n'}
}
type Sheet=ReturnType<typeof newSheet>
const label=(sh:Pick<Sheet,'text'>,p:Project,id:string,x:number,y:number,v:string)=>{const q=p(x,y);sh.text(id,q.x,q.y,v,'note','middle')}
const planP:Project=(x,y)=>({x:28+x/60,y:245-y/60})
function nativePlan(sh:Sheet,c:Development){
 const n=c.plan50.plans.FIRST,mar=(n.widthMm-240)/2
 // Native 1:50 geometry transformed to 1:60 paper coordinates, with
 // unchanged line/text roles; no design dimensions or wall shape edited.
 const p=(a:Point)=>({x:28+(a.x-mar)*5/6,y:45+(a.y-mar)*5/6})
 for(const q of n.primitives){
  if(q.kind==='line')sh.push({...q,a:p(q.a),b:p(q.b)})
  else if(q.kind==='path')sh.push({...q,rings:q.rings.map(r=>r.map(p))})
  else sh.push({...q,...p(q)})
 }
 sh.text('plan-scale',28,256,'FIRST 1:60   /   12 000 × 12 000  /  entrance ↓   garden ↑','note')
}
function number(sh:Sheet,p:Project,id:string,box:readonly number[],num:string){
 const q=p(box[0]+box[2]/2,box[1]+box[3]/2)
 sh.text(id,q.x,q.y,num,'note','middle')
}
function linePath(sh:Sheet,p:Project,id:string,points:readonly (readonly number[])[],dash:DrawingDashRole='provisional'){
 points.slice(1).forEach((b,i)=>sh.line(id+'-'+i,p(points[i][0],points[i][1]),p(b[0],b[1]),'primary',dash))
}
function reformat<T extends {scene:DrawingSceneV2;svg:()=>string}>(sh:T,id:string,title:string,replacements:Record<string,string>){
 sh.scene.viewId=id;sh.scene.title=title
 for(const q of sh.scene.primitives)if(q.kind==='text'){
  if(q.id==='heading')q.value=title
  if(q.id==='status')q.value='RC +3675  /  COORDINATED STUDY · HOLD'
  if(q.id==='page')q.value=id
  if(q.id in replacements)q.value=replacements[q.id]
 }
 return sh
}
function stairArrival(sh:Pick<Sheet,'line'|'text'>,c:Development,p:Project,prefix:string){
 const st=c.data.development.stair,t=st.treadGeometry, a=st.upperFlightX
 // World-source XY and candidate risers. No inherited old vertical nose datum.
 for(let i=0;i<=t.goingsEachFlight;i++){
  const y=t.upperArrivalNose[0]+i*t.going
  sh.line(prefix+'-tread'+i,p(a[0],y),p(a[1],y),'secondary',i===0?undefined:'overhead')
 }
 const x=(a[0]+a[1])/2,y=t.upperArrivalNose[0]
 sh.line(prefix+'-arrival',p(x,y+1750),p(x,y-160),'primary')
 sh.line(prefix+'-arrowa',p(x,y-160),p(x-140,y+100),'primary')
 sh.line(prefix+'-arrowb',p(x,y-160),p(x+140,y+100),'primary')
 label(sh,p,prefix+'-level',x,y-350,'+3675 arrival')
}
export function general(c:Development){
 const sh=plans(c)
 reformat(sh,'01','Ground and first floor · shifted partitions',{'note4':'194 comparison walls; side jambs 53; principal raw door 975.','note3':'North corridor; 25 raw upper axes retained.','f-title':'FIRST / DEVELOPMENT LAYOUT','f-stair':'Stair aperture','f-stair2':'Support held'})
 for(const t of sh.scene.primitives)if(t.kind==='text'){
  if(t.id==='g-room9'||t.id==='g-room12'||t.id==='g-room13')t.x+=8
  if(t.id==='f-entry-void'){t.value='Entrance';t.x+=4}
  if(t.id==='f-entry-void2'){t.value='void held';t.x+=4}
  if(t.id==='f-stair'||t.id==='f-stair2')t.value=''
 }
 const p:Project=(x,y)=>({x:240+x/100,y:180-y/100})
 stairArrival(sh,c,p,'upper')
 return sh
}
function roomsSheet(c:Development){
 const sh=newSheet(c,'02','First-floor furnishing and emitter territories')
 nativePlan(sh,c)
 const d=c.data.coordinationDevelopment,rooms=d.rooms
 stairArrival(sh,c,planP,'stair')
 for(const [i,f] of rooms.furniture.entries()){
  if(!f.plan||f.plan.length!==4)continue
  sh.rect('furniture'+i,planP,f.plan,'faint','provisional')
  if(i===5||i===21){const q=planP(f.plan[0]+f.plan[2]/2,f.plan[1]+f.plan[3]/2);sh.text('furniture-label'+i,q.x+4,q.y-3,String(i+1),'note')}else number(sh,planP,'furniture-label'+i,f.plan,String(i+1))
 }
 for(const [i,e] of rooms.emitters.entries()){
  sh.rect('emitter'+i,planP,e.plan,'context',undefined,'profile')
  if(e.rest)sh.rect('rest'+i,planP,e.rest,'none','overhead')
  const q=planP(e.plan[0]+e.plan[2]/2,e.plan[1]+e.plan[3]/2)
  sh.text('emit-label'+i,q.x+5,q.y-6,'E'+(i+1),'note')
 }
 for(const [i,a] of rooms.actorScreens.entries())for(const key of ['nearEnd','farEnd'] as const){const path=a.loaded[key];if(path.length)linePath(sh,planP,'actor-'+i+'-'+key,path,'overhead')}
 const x=243
 sh.text('summary',x,42,'AUTHORING COMPARISON','marker')
 for(const [i,s] of ['Front depth '+d.dimensions.frontClear,'Small ensuite '+d.dimensions.ensuiteClear,'Side jambs '+d.dimensions.sideJambs[0].actualGap,'Principal door cap gap '+d.dimensions.doorCapGap,'No walk-in wardrobe; upper arrival held'].entries())sh.text('dim'+i,x,51+i*6,s,'note')
 sh.text('furniture-title',x,85,'FURNITURE  /  DASHED RESERVATIONS','marker')
 rooms.furniture.forEach((f,i)=>sh.text('f'+i,x+Math.floor(i/14)*82,94+(i%14)*5,String(i+1)+'  '+f.id+(f.plan?'':' [held]'),'note'))
 const y=170
 sh.text('emitter-title',x,y,'EMITTERS  /  NUMBERED STOCK','marker')
 rooms.emitters.forEach((e:any,i:number)=>sh.text('e'+i,x,y+8+i*7,'E'+(i+1)+'  '+e.id+'   sill +'+e.selectedSill+'   '+(rooms.actorScreens[i].loaded.nearEnd.length&&rooms.actorScreens[i].loaded.farEnd.length?'two ends':'one end'),'note'))
 sh.text('foot',28,266,'Dotted rests and actor paths: 650 gauge from inside threshold only. No complete fitted renewal or new thermal duty admitted.','note')
 return sh
}
function sectionSheet(c:Development){
 const sh=section(c)
 reformat(sh,'03','Section A–A · corridor receiving reservation',{'reserve-key':'RC200 +80 finish; bare 295 downstand at corridor axis (development only).','loggia-key':'Loggia remains open. Wrap and downstand junction not resolved. No receiver or roof support admitted.','side4':'Raw sill alternatives: see 09','roof-hold':'Purlin gap 57.45; collector held.'})
 const p:Project=(y,z)=>({x:52+y/50,y:211-z/50})
 const t=c.data.coordinationDevelopment.rc.transverse
 const a=t.axisY-t.width/2
 sh.rect('corridor-downstand',p,a,3100,t.width,295,'none','provisional','primary')
 sh.line('downstand-leader',p(t.axisY,3150),{x:264,y:161},'secondary')
 sh.text('downstand-label',265,167,'295 bare held','note','end')
 return sh
}
function elevationSheet(c:Development){
 const sh=exterior(c)
 return reformat(sh,'04','Entrance and garden elevations · source comparisons',{'note1':'Occupied facade centres and arch heads retained; development sill changes shown above.','note2':'Uniform nominal raw bounding boxes below are rhythm comparisons only.','note3':'Joinery, operation, renewal and aperture qualification held (09).'})
}
function matSheet(c:Development){
 const sh=newSheet(c,'05','Upper services · candidate route and head boundaries')
 nativePlan(sh,c)
 const m=c.data.coordinationDevelopment.matRoof.mat
 for(const [i,r] of m.routes.entries()){
  linePath(sh,planP,'route'+i,r.path,i%2===0?'provisional':'overhead')
  const q=r.path[0],a=planP(q[0],q[1]);sh.text('route-label'+i,a.x+(i===3?-7:3),a.y+(i===6?7:-4-i%2*3),'R'+(i+1),'note')
 }
 const all=m.fullDutyBoundaries
 for(const [i,k]of all.entries()){
  const a=planP(k.xy[0],k.xy[1]);sh.line('crossa'+i,{x:a.x-2,y:a.y-2},{x:a.x+2,y:a.y+2},'profile');sh.line('crossb'+i,{x:a.x+2,y:a.y-2},{x:a.x-2,y:a.y+2},'profile')
  sh.text('cross-label'+i,a.x+3,a.y-3,'B'+(i+1),'note')
 }
 const x=245
 sh.text('route-head',x,42,'PROPOSED ROUTES / NO QUALIFIED THROAT','marker')
 for(const [i,r] of m.routes.entries())sh.text('route-line'+i,x,51+i*6,'R'+(i+1)+'  '+r.id+' · '+r.packet.join('×')+' · Z'+r.axisZ,'note')
 const y=57+6*m.routes.length
 sh.text('cross-title',x,y,'FULL-DUTY BOUNDARIES','marker')
 for(const [i,k]of all.entries()){
  sh.text('boundary'+i,x,y+9+i*12,'B'+(i+1)+'  '+k.wall.replace('FIRST/','')+' / '+k.xy.join(' / '),'note')
  sh.text('margin'+i,x,y+14+i*12,k.solid?'Solid — port and duty held':'Raw plan margin '+k.margin+' — head held','note')
 }
 const y2=y+77
 sh.text('head-title',x,y2,'HEAD / THROAT COMPARISON','marker')
 sh.text('head-a',x,y2+9,'Complete lower doors 2184 / 2204 (comparison)','note')
 sh.text('head-b',x,y2+17,'Intrados +6355 / +6289 / +6309. All old heads fail.','note')
 sh.text('head-c',x,y2+25,'Split heat/domestic only where duties separate.','note')
 sh.text('head-d',x,y2+33,'243×134 heat; 315×124 domestic.','note')
 sh.text('head-e',x,y2+41,'Full-duty ports and small ensuite branch held.','note')
 sh.text('foot',28,266,'Routes are source-located centreline comparisons. X marks wall boundaries, not installed penetrations.','note')
 return sh
}
function roofSheet(c:Development){
 const sh=newSheet(c,'06','Roof closure · seven protected footprints and collector return')
 nativePlan(sh,c)
 const r=c.data.coordinationDevelopment.matRoof.roof
 for(const [i,b]of r.domains.entries()){
  sh.rect('protected'+i,planP,b.box,'none','provisional','profile')
  if(i===4){const q=planP(b.box[0]+b.box[2]/2,b.box[1]+b.box[3]/2);sh.text('roof-label'+i,q.x,q.y-3,String(i+1),'note','middle')}else number(sh,planP,'roof-label'+i,b.box,String(i+1))
 }
 sh.rect('corridor-closure',planP,r.newCorridor.box,'none','overhead','profile')
 const x=245
 sh.text('roof-title',x,42,'PROTECTED 176 STACKS / ACTUAL PLAN','marker')
 for(const [i,b]of r.domains.entries())sh.text('roof-row'+i,x,51+i*7,String(i+1)+'  '+b.id+' · q '+Number(b.minQ).toFixed(1)+' · gap '+Number(b.grossSlopeReserve).toFixed(1),'note')
 const p:Project=(q,z)=>({x:252+q/9,y:200-(z-6400)/9})
 sh.text('detail-title',x,110,'SLOPE / RETURN COMPARISON  1:9','marker')
 const roof=c.data.roof,z=c.data.development.roof.wallUnderside
 sh.line('roof-slope',p(0,z),p(1200,z+1200*Math.tan(roof.pitchDeg*Math.PI/180)),'profile')
 sh.rect('stack',p,[r.return.endQ,6425,650,176],'faint','provisional')
 sh.rect('return',p,[r.return.startQ,r.return.z[0],r.return.endQ-r.return.startQ,r.return.height],'none','provisional')
 sh.rect('collector',p,[r.collector.q[0],r.collector.z[0],r.collector.q[1]-r.collector.q[0],r.collector.z[1]-r.collector.z[0]],'context')
 sh.line('ceiling-plane',p(0,6425),p(1200,6425),'primary','datum')
 sh.text('stack-label',x,214,'176 uncut field ends q489.5; 115 high return independent.','note')
 sh.text('web-clash',x,223,'Collector web interference '+r.collector.webConflict+'; no cutting permitted.','note')
 sh.text('seat-hold',x,232,'Non-ring seats and classified closure / AVCL held.','note')
 sh.text('renew-hold',x,241,'Tool intersects field '+r.AVCL.tool.toolToFieldOverlapZ+'; AVCL held.','note')
 sh.text('foot',28,266,'Dotted protected territories from occupied roof source. New corridor closure requires its own continuous qualified assembly.','note')
 return sh
}
function rcSheet(c:Development){
 const sh=newSheet(c,'07','RC receiving arrangement · transverse corridor comparison')
 const rc=c.data.coordinationDevelopment.rc,t=rc.transverse
 nativePlan(sh,c)
 const rectXY=(b:readonly number[])=>[b[0],b[1],b[2]-b[0],b[3]-b[1]]
 sh.rect('transverse',planP,rectXY(t.footprint),'none','provisional','profile')
 const spanA=planP(4377.5,t.axisY),spanB=planP(7622.5,t.axisY);sh.line('transverse-axis',spanA,spanB,'cut','overhead');sh.line('transverse-leader',planP(7000,t.axisY),{x:144.7,y:77},'secondary');sh.text('transverse-label',144.7,75,'Y9205 / 3245 span','note','middle')
 for(const [i,k] of t.sideContacts.entries())sh.rect('contact'+i,planP,rectXY(k.rectangle),'context',undefined,'profile')
 for(const [i,k] of rc.receivers.entries()){
  const q=planP(k.xy[0],k.xy[1]);sh.line('receiver-a'+i,{x:q.x-1.8,y:q.y-1.8},{x:q.x+1.8,y:q.y+1.8},'profile');sh.line('receiver-b'+i,{x:q.x+1.8,y:q.y-1.8},{x:q.x-1.8,y:q.y+1.8},'profile')
 }
 sh.rect('P32-cap',planP,rectXY(rc.p32.trialRectangle),'none','overhead')
 const x=245
 sh.text('transverse-head',x,42,'TRANSVERSE RESERVATION / EXISTING CORES','marker')
 sh.text('transverse1',x,52,'Axis Y'+t.axisY+' / span '+t.span+' / width '+t.width,'note')
 sh.text('transverse2',x,60,'Side contact '+t.sideContacts.map(k=>k.area).join(' / ')+' mm²','note')
 sh.text('transverse3',x,68,'RC200 + bare downstand 295; open loggia retained.','note')
 const p:Project=(x,z)=>({x:245+x/25,y:164-(z-2800)/25})
 sh.rect('slab',p,[0,3395,t.span,200],'faint','provisional')
 sh.rect('downstand',p,[0,3100,t.span,295],'none','provisional')
 sh.line('wrap-ref',p(0,t.wrappedUnderside),p(t.span,t.wrappedUnderside),'secondary','overhead')
 sh.text('rc-plan',x,180,'Bare underside +3100; wrapped boundary held.','note')
 sh.text('rc-p32',x,189,'P32 south 185 cap: missing '+rc.p32.missingAreaBefore+' → '+rc.p32.missingAreaAfter+' mm²','note')
 sh.text('rc-frame',x,198,'Four north frames extend to +3395; anchors held.','note')
 sh.text('rc-ports',x,209,'28 actual receiving paths / none admitted.','marker')
 sh.text('rc-hold',x,220,'Finite geometry only; no reinforcement or capacity.','note')
 sh.text('foot',28,266,'Pier/receiver centres marked X; contacts are geometric areas only. All 28 individually registered (08).','note')
 return sh
}
function receiverLedger(c:Development){
 const sh=newSheet(c,'08','RC receiving paths · individual retained holds','NTS')
 const rc=c.data.coordinationDevelopment.rc
 sh.text('head',18,40,'ACTUAL NATIVE RECEIVER CATALOGUE / REAUTHORED TRIAL CENTRES','marker')
 for(const [i,r]of rc.receivers.entries()){
  const column=i>=14?1:0,j=i%14,x=18+column*196,y=51+j*14.5
  sh.text('receiver-'+i,x,y,r.oldId.replace('FLOOR/RECEIVER/','')+' → '+r.xy.join(' / '),'label')
  sh.text('receiver-hold-'+i,x,y+5.5,(r.frameId?'Full-height frame '+r.frameId:'Projected core/contact only')+' · force, cage, anchor held','note')
 }
 sh.text('foot',18,266,'Native old support guard refuses altered floor datum. No receiving path or anchor load assumed. Full register in source.','note')
 return sh
}
function operationSheet(c:Development){
 const sh=newSheet(c,'09','Sill, purge, stair and emitter renewal comparisons','NTS')
 const d=c.data.coordinationDevelopment,rooms=d.rooms
 sh.text('head',18,40,'SIX RETAINED STOCK EMITTERS / ACTUAL REAUTHORED ROOM COMPARISON','marker')
 for(const [i,lab] of ['Emitter / room','Prior sill','Raised alternative','Trial sill','Trial plan origin'].entries())sh.text('col'+i,[18,112,170,246,305][i],49,lab,'note')
 for(const [i,e] of rooms.emitters.entries()){
  const y=59+i*10
  sh.text('e'+i,18,y,e.id+' / '+e.room,'note');sh.text('prior'+i,112,y,'+'+e.originalSill,'note');sh.text('raise'+i,170,y,'+'+e.raisedSill,'note');sh.text('sel'+i,246,y,'+'+e.selectedSill,'note');sh.text('plan'+i,305,y,e.plan.slice(0,2).join(' / '),'note')
 }
 sh.line('sep',{x:18,y:124},{x:402,y:124})
 sh.text('stair-title',18,135,'STAIR WINDOW / CANDIDATE LANDING 1:12','marker')
 const t=c.data.development.stair,p:Project=(u,z)=>({x:28+u/12,y:237-(z-1650)/12})
 sh.rect('stair-sill',p,[0,1650,1000,1875-1650],'faint')
 for(const [i,z] of [1750,t.landing,1875].entries()){sh.line('sill'+i,p(0,z),p(1000,z),'primary',i===2?undefined:'overhead');const q=p(1000,z),ly=227-i*11;sh.line('sill-leader'+i,q,{x:121,y:ly-1});sh.text('z'+i,124,ly,'+'+z,'note')}
 sh.text('stairs1',18,249,'20 rises ×183.75; sill1875 gives37.5 above landing.','note')
 sh.text('stairs2',18,258,'Reauthored guard, aperture head and supported arrival held.','note')
 sh.text('purge-title',205,135,'NORTH PURGE / MOVING LEAF −50','marker')
 sh.text('purge1',205,146,'19.078 previous intrusion → 30.922 geometric reserve.','note')
 sh.text('purge2',205,155,'Bed4 14.577 m²: 0.700 < 0.729 m² required (−0.029).','note')
 sh.text('renew-title',205,172,'RENEWAL ALTERNATIVES / NO ADMISSION','marker')
 sh.text('renew1',205,184,'Raised sill changes aperture/guard and operating geometry.','note')
 sh.text('renew2',205,194,'Independent emitter territory retains sash rhythm but changes route/duty.','note')
 sh.text('renew3',205,204,'New rooms and furniture do not inherit earlier access or renewal.','note')
 sh.text('renew4',205,214,'All six supported release, receiving and reinstatement held.','note')
 sh.text('renew5',205,224,'West service head platform and principal leaf geometry held.','note')
 return sh
}
export function developmentFamily(c:Development){
 const det=setting(c)
 reformat(det,'10','Detached pavilion · retained independent pedestrian reservation',{})
 return [general(c),roomsSheet(c),sectionSheet(c),elevationSheet(c),matSheet(c),roofSheet(c),rcSheet(c),receiverLedger(c),operationSheet(c),det,headDetails(c),rcDetails(c)]
}
function headDetails(c:Development){
 const sh=newSheet(c,'11','Full-duty head geometry · door and crown limits','NTS')
 const m=c.data.coordinationDevelopment.matRoof.mat
 sh.text('title',18,41,'SOURCE-COMPUTED THROAT REQUIREMENTS  /  GLOBAL Z','marker')
 for(const [i,k] of m.fullDutyBoundaries.entries()){
  const y=54+i*27
  sh.text('wall'+i,18,y,k.wall.replace('FIRST/','')+'   '+k.xy.join(' / '),'label')
  sh.text('old'+i,18,y+7,k.solid?'No native opening or new duty port': 'Old finished intrados '+k.headComparison[0].oldFinishedIntrados,'note')
  for(const [j,t]of k.headComparison.entries()){
   const x=155+j*84
   sh.text('v'+i+j,x,y,'Door '+t.doorCompleteLocal+' → throat +'+t.requiredIntrados,'note')
   sh.text('w'+i+j,x,y+7,t.requiredSegmentalRawCrown==null?'No segmental head authored':'Raw crown +'+t.requiredSegmentalRawCrown,'note')
   sh.text('r'+i+j,x,y+14,t.impliedRingCrown==null?'Held without port':'Ring +'+t.impliedRingCrown,'note')
  }
 }
 sh.line('sep',{x:18,y:184},{x:402,y:184})
 sh.text('detail',18,193,'TYPICAL FULL-DUTY VERTICAL PACKET / 1:10','marker')
 const a=m.fullDutyBoundaries[0].headComparison[1],p:Project=(x,z)=>({x:26+x/10,y:258-(z-5800)/10})
 sh.rect('packet',p,[0,a.bandZ[0],320,a.bandZ[1]-a.bandZ[0]],'context')
 sh.line('crown',p(0,a.requiredIntrados),p(750,a.requiredIntrados),'primary','provisional')
 sh.line('under',p(0,a.finishedUnderside),p(750,a.finishedUnderside),'secondary')
 sh.text('under-label',109,258-(a.finishedUnderside-5800)/10,'Panel underside +'+a.finishedUnderside,'note')
 sh.text('throat-label',109,258-(a.requiredIntrados-5800)/10,'Required intrados +'+a.requiredIntrados,'note')
 sh.text('reason',245,207,'Lower doors are comparisons, not accepted doorsets.','label')
 sh.text('reason2',245,216,'Classification, arch, backing, support and seals held.','note')
 sh.text('reason3',245,225,'Neither clear plan nor raw head proves the fitted throat.','note')
 sh.text('reason4',245,234,'Fire, acoustic, access and renewal unresolved at all five.','note')
 return sh
}
function rcDetails(c:Development){
 const sh=newSheet(c,'12','Ground contact and frame anchorage · local adverse checks','NTS')
 const r=c.data.coordinationDevelopment.rc,a=r.anchor
 const orig=r.p32.originalRectangle,trial=r.p32.trialRectangle,missing=r.p32.missingRectangle
 const p:Project=(x,y)=>({x:30+(x-orig[0])/10,y:144-(y-trial[1])/10})
 const b=(r:readonly number[])=>[r[0],r[1],r[2]-r[0],r[3]-r[1]]
 sh.text('p32-title',18,40,'P32 FOOTPRINT / 1:10','marker')
 sh.rect('old-cap',p,b(orig),'none','overhead')
 sh.rect('trial-cap',p,b(trial),'none',undefined,'profile')
 sh.rect('missing-contact',p,b(missing),'context',undefined,'primary')
 sh.text('p32-old',18,155,'Dotted: old cap; solid: +185 south extension.','note')
 sh.text('p32-actual',18,164,'Missing 102.5² → 0 mm² projected only.','label')
 sh.text('p32-hold',18,173,'184 mm leaves 102.5 mm². No cage or ground action admitted.','note')
 sh.text('frame-title',212,40,'NORTH FULL-HEIGHT FRAME / 1:25','marker')
 const f=r.frames[0],q:Project=(x,z)=>({x:220+x/25,y:195-(z+100)/25})
 sh.rect('frame',q,[0,0,212.5,f.newTop],'none','provisional')
 sh.line('new-top',q(0,f.newTop),q(1200,f.newTop),'primary')
 sh.line('old-top',q(0,f.oldTop),q(1200,f.oldTop),'secondary','overhead')
 sh.line('old-skew',q(0,f.oldSkewbackZ),q(1200,f.oldSkewbackZ),'secondary','overhead')
 sh.text('new-label',272,q(0,f.newTop).y,'+3395 trial top','note')
 sh.text('old-label',272,q(0,f.oldTop).y,'+3170 old top','note')
 sh.text('skew-label',272,q(0,f.oldSkewbackZ).y,'Old skewback +'+f.oldSkewbackZ.toFixed(2),'note')
 sh.text('frame-note',212,209,'212.5 × 290 nominal frame to actual cap.','note')
 sh.text('anchor-title',18,199,'H16 ANCHOR CHECK  /  ACTUAL NATIVE DEVELOPMENT','marker')
 sh.text('anchor1',18,210,'Required good bond '+a.requiredGoodBond.toFixed(3)+'; min-cover budget '+a.availableMinimumCover,'note')
 sh.text('anchor2',18,219,'Deficit '+a.minimumCoverDeficit.toFixed(3)+' (nominal cover '+a.nominalCoverDeficit.toFixed(3)+').','label')
 sh.text('anchor3',18,228,'680 cap: good bond only; poor bond and hoop conflict remain.','note')
 sh.text('anchor4',18,237,'No H12 substitution or inferred capacity.','note')
 sh.text('frame-hold',212,228,'4 frames: 61 625 mm² each nominal contact.','note')
 sh.text('frame-hold2',212,237,'No complete bar, joint, support or force-transfer proof.','note')
 return sh
}
