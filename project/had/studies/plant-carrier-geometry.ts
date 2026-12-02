/** Proposed body envelopes, not an installed-clearance or joint admission. */
import {segmentDistance,segmentBoxDistance} from './service-interface-geometry.mjs'
export function checkPlantCarrierGeometry(request:any,r:any){
 const s={...request.reference,request:request.pipeRequest,obstacles:[...request.reference.obstacles,
  {id:'actual-valve-body',boxMm:request.reference.referenceValve.bodyMm},{id:'actual-valve-stem',boxMm:request.reference.referenceValve.stemMm}]}
const setting=2*s.settingsEachMm,target=request.choice.clearanceTargetMm,bodies:any[]=[],pipe:any[]=[]
const sub=(a:number[],b:number[])=>a.map((v,k)=>v-b[k]),norm=(v:number[])=>Math.hypot(...v)
for(const g of r.geometry){
 for(const e of g.members){const v=sub(e.pb,e.pa),axis=v.findIndex((x:number)=>Math.abs(x)>1e-9),aligned=v.filter((x:number)=>Math.abs(x)>1e-9).length===1,box=[...e.pa.map((x:number,k:number)=>Math.min(x,e.pb[k])-(k===axis?0:e.size/2)),...v.map((x:number,k:number)=>Math.abs(x)+(k===axis?0:e.size))];bodies.push({...e,group:g.id,id:g.id+'/'+e.id,box:aligned?box:null,radius:e.size/Math.SQRT2,release:g.id==='L-offset-removable'&&['removable-lower','lower-arm'].includes(e.id)})}
 for(const [i,p] of g.plates.entries())bodies.push({id:g.id+'/plate/'+i,group:g.id,box:p.boxMm,pa:p.pointMm,pb:p.pointMm,radius:0,plate:true,release:g.id==='L-offset-removable'&&p.node==='split'&&i===g.plates.length-2})
}
for(const p of s.request.paths){const rad=s.paths.find((v:any)=>v.id===p.id).radiusMm;for(let k=1;k<p.pointsMm.length;k++)pipe.push({id:p.id+'/'+k,a:p.pointsMm[k-1],b:p.pointsMm[k],radius:rad})}
const boxgap=(a:number[],b:number[])=>{const d=[0,1,2].map(k=>Math.max(a[k]-b[k]-b[k+3],b[k]-a[k]-a[k+3]));return d.some(v=>v>0)?Math.hypot(...d.map(v=>Math.max(0,v))):Math.max(...d)}
const bodyBox=(b:any,box:number[])=>b.box?boxgap(b.box,box):segmentBoxDistance(b.pa,b.pb,box)-b.radius
const bodyPipe=(b:any,p:any)=>b.box?segmentBoxDistance(p.a,p.b,b.box)-p.radius:segmentDistance(b.pa,b.pb,p.a,p.b)-b.radius-p.radius
const supportPoints:any=Object.fromEntries(r.supports.map((v:any)=>[v.id,v.pointMm]))
const axes:any={F:2,G:2,H:0,I:0,S:0,L:2,C:1,T:0}
const checks:any[]=[],interfaces:any[]=[];let closest:any=null;const record=(reserveMm:number,body:string,obstacle:string)=>{if(!closest||reserveMm<closest.reserveMm)closest={reserveMm,body,obstacle}}
for(const b of bodies){
 for(const o of s.obstacles){
  if(o.id==='actual-vessel-home-conservative-box')continue
  const d=bodyBox(b,o.boxMm)-setting
  const mount=o.id==='actual-plant-south-east-pier'&&(b.id.includes('/wallarm')||b.id.includes('/H-arm')||b.id.includes('/plate/'))&&b.group.includes('wall')
  if(!mount)record(d,b.id,o.id)
  if(d<target){
   ;(mount?interfaces:checks).push({body:b.id,obstacle:o.id,reserveMm:d,kind:mount?'local-finish-relief-at-real-core-mount':'fixed-obstacle',targetMm:target})
  }
 }
 const cyl=s.cylinder,cylinderAxis=[[...cyl.centreXYMm,0],[...cyl.centreXYMm,cyl.heightMm]],d=b.box?segmentBoxDistance(cylinderAxis[0],cylinderAxis[1],b.boxMm??b.box)-cyl.radiusMm-setting:segmentDistance(b.pa,b.pb,cylinderAxis[0],cylinderAxis[1])-cyl.radiusMm-b.radius-setting
 record(d,b.id,'actual-cylinder')
 if(d<target)checks.push({body:b.id,obstacle:'actual-cylinder',reserveMm:d,kind:'cylinder',targetMm:target})
 for(const p of pipe){const d=bodyPipe(b,p)-setting;if(d>=target){record(d,b.id,p.id);continue}
  let intended=false
  for(const [id,point] of Object.entries(supportPoints) as [string,number[]][]){const ax=axes[id],low=Math.min(b.pa[ax],b.pb[ax])-(b.box?0:b.radius),high=Math.max(b.pa[ax],b.pb[ax])+(b.box?0:b.radius);const near=segmentDistance(b.pa,b.pb,point,point)<120&&segmentDistance(p.a,p.b,point,point)<1e-7
   if(near&&low>=point[ax]-request.choice.dimensionsMm.collarAxialWidth/2-setting&&high<=point[ax]+request.choice.dimensionsMm.collarAxialWidth/2+setting)intended=true
  }
  if(!intended)record(d,b.id,p.id)
  ;(intended?interfaces:checks).push({body:b.id,obstacle:p.id,reserveMm:d,kind:intended?'intended-local-collar-assembly-unqualified':'pipe',targetMm:target})
 }
 for(const path of s.paths.filter((p:any)=>!p.removable))for(const fitting of path.corners){const d=bodyBox(b,fitting.boxMm)-setting;record(d,b.id,path.id+'/fitting/'+fitting.index);if(d<target)checks.push({body:b.id,obstacle:path.id+'/fitting/'+fitting.index,reserveMm:d,kind:'actual-factory-fitting',targetMm:target})}
}
// Cargo check is a necessary body-envelope screen, not a handling qualification.
const cargo:any[]=[]
for(const b of bodies)for(const g of s.goods){
 let d=Infinity
 if(b.box){if(b.box[2]>g.maximumCompleteHeightMm+setting+target)continue
  const z=Math.max(b.box[2],0);for(let k=1;k<g.pathMm.length;k++)d=Math.min(d,segmentBoxDistance([...g.pathMm[k-1],z],[...g.pathMm[k],z],b.box)-g.completeRadiusMm-setting)
 }else{
  const dz=b.pb[2]-b.pa[2],top=g.maximumCompleteHeightMm+b.radius+setting+target;let lo=0,hi=1
  if(Math.abs(dz)<1e-9){if(b.pa[2]>top)continue}else{const t=(top-b.pa[2])/dz;if(dz>0)hi=Math.min(hi,t);else lo=Math.max(lo,t);if(lo>hi)continue}
  const a=b.pa.map((v:number,k:number)=>v+lo*(b.pb[k]-v)),z=b.pa.map((v:number,k:number)=>v+hi*(b.pb[k]-v));for(let k=1;k<g.pathMm.length;k++)d=Math.min(d,segmentDistance([a[0],a[1],0],[z[0],z[1],0],[...g.pathMm[k-1],0],[...g.pathMm[k],0])-b.radius-g.completeRadiusMm-setting)
 }
 if(d<target)cargo.push({body:b.id,goods:g.id,reserveMm:d,requiresPriorRelease:b.release,targetMm:target})
}
const tools:any[]=[],toolChecks:any[]=[],toolInterfaces:any[]=[]
const dims=request.choice.dimensionsMm
for(const id of ['F','G','H']){const p=resultSupport(id),size=dims.backingToolSize;tools.push({id:id+'-opposed-backing',box:[p[0]-size/2,s.wall.finishedFaces[0]-dims.backingToolStandOff-size,p[2]-size/2,size,size,size],wallMount:true})}
function resultSupport(id:string){return r.supports.find((v:any)=>v.id===id).pointMm}
const lower=resultSupport('L'),toolSize=dims.lowerReleaseToolSize
 tools.push({id:'lower-L-captured-joint',box:[lower[0]-dims.lowerPostOffsetX-toolSize/2,lower[1]-dims.lowerPostOffsetY-toolSize/2,request.choice.lowerPostReleaseZMm-toolSize/2,toolSize,toolSize,toolSize],wallMount:false})
for(const t of tools){
 for(const o of s.obstacles){if(o.id==='actual-vessel-home-conservative-box')continue;const reserve=boxgap(t.box,o.boxMm)-setting
  if(reserve<target){const row={tool:t.id,obstacle:o.id,reserveMm:reserve};if(t.wallMount&&o.id==='actual-plant-south-east-pier')toolInterfaces.push(row);else toolChecks.push(row)}
 }
 for(const p of pipe){const reserve=segmentBoxDistance(p.a,p.b,t.box)-p.radius-setting;if(reserve<target)toolChecks.push({tool:t.id,obstacle:p.id,reserveMm:reserve})}
 const c=s.cylinder,reserve=segmentBoxDistance([...c.centreXYMm,0],[...c.centreXYMm,c.heightMm],t.box)-c.radiusMm-setting;if(reserve<target)toolChecks.push({tool:t.id,obstacle:'actual-cylinder',reserveMm:reserve})
}
return {scope:'Necessary nominal envelopes only. Local core finish relief and collar assembly are explicit unresolved interfaces. Carrier/collar/tool dimensions are authored proposals; no installed clearance, grip, material or capacity acceptance.',
 targetMm:target,independentPositionLossMm:setting,unexpected:checks,intendedInterfaces:interfaces,cargo,
 summary:{unexpectedConflicts:checks.length,unqualifiedInterfaces:interfaces.length,cargoConflicts:cargo.length,unreleasedCargoConflicts:cargo.filter(v=>!v.requiresPriorRelease).length,unexpectedToolConflicts:toolChecks.length,minimumNormalNonInterfaceReserveMm:closest?.reserveMm??null},
 actualInstalledClearanceAccepted:false,pipeAndFinishInterfacesQualified:false,closestNormalNonInterface:closest,tools,unexpectedToolConflicts:toolChecks,unqualifiedToolMountInterfaces:toolInterfaces}
}
export function drawPlantCarriers(request:any,result:any):string{
 const s=request.reference,k=.19,panels=[{name:'Plan · occupied ground',x:45,y:160,axes:[0,1]},{name:'South elevation',x:650,y:160,axes:[0,2]},{name:'East elevation',x:1250,y:160,axes:[1,2]}]
 const esc=(x:unknown)=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!))
 let out='<svg xmlns="http://www.w3.org/2000/svg" width="1870" height="1040" viewBox="0 0 1870 1040"><rect width="1870" height="1040" fill="#faf8f1"/><g font-family="Arial,sans-serif" fill="#23272c">'
 const text=(x:number,y:number,t:unknown,size=15)=>`<text x="${x}" y="${y}" font-size="${size}">${esc(t)}</text>`
 out+=text(40,42,'Plant · prospective finite carriers',29)+text(40,72,'RC floor reference only · rigid attachment law unqualified · no installed anchor, collar, apparatus or clearance acceptance',18)
 out+=text(40,102,'RHS posts '+request.choice.sectionsMm.post.join(' × ')+' mm; braces '+request.choice.sectionsMm.brace.join(' × ')+' mm · known stock '+result.knownRhsAndPlateMassKg.toFixed(3)+' kg · not complete installed mass')
 for(const panel of panels){
  const [a,b]=panel.axes,xy=(p:number[])=>[panel.x+(p[a]-(a===0?9300:2800))*k,panel.y+((b===1?5800:3400)-p[b])*k]
  const rect=(box:number[],colour:string,opacity=.25)=>{const lo=xy(box),hi=xy(box.map((v:number,i:number)=>i<3?v+box[i+3]:v));return`<rect x="${Math.min(lo[0],hi[0])}" y="${Math.min(lo[1],hi[1])}" width="${Math.abs(hi[0]-lo[0])}" height="${Math.abs(hi[1]-lo[1])}" fill="${colour}" opacity="${opacity}" stroke="${colour}"/>`}
  const line=(p:number[],q:number[],colour:string,width:number,dash='')=>{const c=xy(p),d=xy(q);return`<line x1="${c[0]}" y1="${c[1]}" x2="${d[0]}" y2="${d[1]}" stroke="${colour}" stroke-width="${width}" ${dash?`stroke-dasharray="${dash}"`:''}/>`}
  out+=text(panel.x,panel.y-25,panel.name,20)+`<defs><clipPath id="clip-${panel.x}"><rect x="${panel.x}" y="${panel.y}" width="570" height="665"/></clipPath></defs><g clip-path="url(#clip-${panel.x})">`
  if(b===2){out+=rect([9300,2800,s.sections.firstFloorRC.bottom,2500,3000,s.sections.firstFloorRC.top-s.sections.firstFloorRC.bottom],'#b0b6bb',.35)
   out+=line([9300,2800,3100],[11800,5800,3100],'#8a8f94',1,'6 4')+text(panel.x+5,panel.y+35,'RC soffit '+s.sections.firstFloorRC.bottom+' · ceiling 3100',12)
   out+=line([9300,2800,1830],[11800,5800,1830],'#a77a73',1,'6 4')+text(panel.x+5,panel.y+307,'Cylinder cargo1830 · lower L must release',12)
  }
  const cylinder=s.cylinder
  if(b===1){const c=xy([...cylinder.centreXYMm,0]);out+=`<circle cx="${c[0]}" cy="${c[1]}" r="${cylinder.radiusMm*k}" fill="#c6bfa9" opacity=".4"/>`
   out+=rect([s.roomPlanMm[0],s.roomPlanMm[1],0,s.roomPlanMm[2],s.roomPlanMm[3],0],'#b7c2bd',.08)
   const edges=[s.wall.a[0],...s.wall.holes.flat(),s.wall.b[0]];for(let i=0;i<edges.length;i+=2)out+=line([edges[i],s.wall.a[1],0],[edges[i+1],s.wall.b[1],0],'#7e817a',(s.wall.structuralCore[1]-s.wall.structuralCore[0])*k)
   for(const g of s.goods){for(let i=1;i<g.pathMm.length;i++)out+=line([...g.pathMm[i-1],0],[...g.pathMm[i],0],'#b58f86',2,'5 5')}
  }else out+=rect([cylinder.centreXYMm[0]-cylinder.radiusMm,cylinder.centreXYMm[1]-cylinder.radiusMm,0,2*cylinder.radiusMm,2*cylinder.radiusMm,cylinder.heightMm],'#c6bfa9',.3)
  out+=rect(s.referenceValve.bodyMm,'#4f6659',.6)+rect(s.referenceValve.stemMm,'#4f6659',.4)
  const board=s.obstacles.find((v:any)=>v.id==='actual-dry-mainboard');out+=rect(board.boxMm,'#b59a65',.3)
  for(const p of request.pipeRequest.paths){const radius=s.paths.find((v:any)=>v.id===p.id).radiusMm;for(let i=1;i<p.pointsMm.length;i++){out+=line(p.pointsMm[i-1],p.pointsMm[i],'#ddc9b6',2*radius*k);out+=line(p.pointsMm[i-1],p.pointsMm[i],'#8b6543',2)}}
  for(const p of s.paths.filter((v:any)=>!v.removable))for(const f of p.corners)out+=rect(f.boxMm,'#977451',.16)
  for(const t of result.geometryCheck.tools)out+=rect(t.box,'#b67a45',.1)
  for(const g of result.geometry){
   for(const e of g.members){const release=g.id==='L-offset-removable'&&['removable-lower','lower-arm'].includes(e.id);out+=line(e.pa,e.pb,release?'#b24f45':'#2d657e',Math.max(1.5,e.size*k))}
   for(const p of g.plates)out+=rect(p.boxMm,'#2d657e',.7)
   for(const h of g.anchors){const v=xy(h.pointMm);out+=`<circle cx="${v[0]}" cy="${v[1]}" r="3" fill="#574861"/>`}
  }
  const markers=new Map<string,{p:number[],ids:string[]}>()
  for(const q of result.supports){const p=xy(q.pointMm),key=p.map(v=>v.toFixed(3)).join(',');const row=markers.get(key);if(row)row.ids.push(q.id);else markers.set(key,{p,ids:[q.id]})}
  for(const {p,ids} of markers.values())out+=`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#d2a153" stroke="#6c5431"/>`+text(p[0]+9,p[1]-7,ids.join('/'),16)
  const lower=result.supports.find((v:any)=>v.id==='L').pointMm,offset=request.choice.dimensionsMm
  out+=rect([lower[0]-offset.lowerPostOffsetX-offset.lowerReleaseToolSize/2,lower[1]-offset.lowerPostOffsetY-offset.lowerReleaseToolSize/2,request.choice.lowerPostReleaseZMm-offset.lowerReleaseToolSize/2,offset.lowerReleaseToolSize,offset.lowerReleaseToolSize,offset.lowerReleaseToolSize],'#b24f45',.1)
  out+='</g>'
 }
 out+=text(40,885,'Blue: proposed steel · red: lower L post/arm removed before cargo · amber: unqualified collar/thermal interfaces',17)
 out+=text(40,918,'Sequence: isolate/drain; positively capture both removable pipes; release collars and remove pipes; capture/unbolt lower L; then move goods.',16)
 out+=text(40,951,'The upper L rack remains. Head/base plates are reference restraints, not proven masonry/RC anchors. Core mounts require local finish relief.',16)
 out+=text(40,984,'Geometry checks use actual pipe/fitting/valve, mainboard, cylinder and cargo envelopes. Body joint, tooling, grip, thermal and physical release admission remain open.',15)
 return out+'</g></svg>\n'
}
