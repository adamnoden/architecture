import type { StairRouteGeometry } from '../stair-route.js'
type XY = readonly [number,number]
type Rect = readonly [number,number,number,number]
type Level = 'GROUND'|'FIRST'
export interface StairOccupationInput {
 readonly personDiameterMm:number
 readonly payloadXYZMm:readonly [number,number,number]
 readonly payloadLiftMm:number
 readonly stairRailProjectionMm:number
 readonly doorAssembly:{readonly frameEachMm:number;readonly leafGapEachMm:number;readonly leafThicknessMm:number}
 readonly doorStates:readonly {readonly openingId:string;readonly state:'closed'|'open'}[]
 readonly furniture:readonly {readonly id:string;readonly level:Level;readonly xywhMm:Rect}[]
 readonly routes:readonly {readonly id:string;readonly level:Level;readonly stairConnection:'bottom-end'|'top-start'|'none';readonly pointsXYMm:readonly XY[]}[]
}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
const pointRect=(p:XY,r:Rect)=>Math.hypot(Math.max(r[0]-p[0],0,p[0]-r[0]-r[2]),Math.max(r[1]-p[1],0,p[1]-r[1]-r[3]))
function pointSegment(p:XY,a:XY,b:XY){const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
function segmentRect(a:XY,b:XY,r:Rect){
 let lo=0,hi=1
 for(const[p,q]of[[-(b[0]-a[0]),a[0]-r[0]],[b[0]-a[0],r[0]+r[2]-a[0]],[-(b[1]-a[1]),a[1]-r[1]],[b[1]-a[1],r[1]+r[3]-a[1]]]){
  if(!p){if(q<0){lo=2;break}}else if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p)
 }
 if(lo<=hi)return 0
 return Math.min(pointRect(a,r),pointRect(b,r),...([[r[0],r[1]],[r[0]+r[2],r[1]],[r[0]+r[2],r[1]+r[3]],[r[0],r[1]+r[3]]] as XY[]).map(p=>pointSegment(p,a,b)))
}
function rectGap(a:Rect,b:Rect){const x=Math.max(a[0]-b[0]-b[2],b[0]-a[0]-a[2]),y=Math.max(a[1]-b[1]-b[3],b[1]-a[1]-a[3]);return x<0&&y<0?Math.max(x,y):Math.hypot(Math.max(x,0),Math.max(y,0))}
const overlap=(a:Rect,b:Rect)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]
function covered(r:Rect,regions:readonly Rect[]){
 const cuts=(a:number,b:number,x:readonly number[])=>[...new Set([a,b,...x.filter(q=>q>a&&q<b)])].sort((a,b)=>a-b)
 const xs=cuts(r[0],r[0]+r[2],regions.flatMap(q=>[q[0],q[0]+q[2]])),ys=cuts(r[1],r[1]+r[3],regions.flatMap(q=>[q[1],q[1]+q[3]]))
 return xs.slice(1).every((x,i)=>ys.slice(1).every((y,j)=>regions.some(q=>(xs[i]+x)/2>=q[0]&&(xs[i]+x)/2<=q[0]+q[2]&&(ys[j]+y)/2>=q[1]&&(ys[j]+y)/2<=q[1]+q[3])))
}
export function admitStairOccupation(v:StairRouteGeometry):StairOccupationInput{
 const o=v.occupation,finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n),positive=(n:unknown)=>finite(n)&&n>0;
 if(!o||!positive(o.personDiameterMm)||!Array.isArray(o.payloadXYZMm)||o.payloadXYZMm.length!==3||!o.payloadXYZMm.every(positive)||!finite(o.payloadLiftMm)||o.payloadLiftMm<0||!finite(o.stairRailProjectionMm)||o.stairRailProjectionMm<0||o.stairRailProjectionMm>=v.stair.flightWidthMm)throw new TypeError('Missing or invalid explicit occupation envelopes');
 if(!o.doorAssembly||!positive(o.doorAssembly.frameEachMm)||!finite(o.doorAssembly.leafGapEachMm)||o.doorAssembly.leafGapEachMm<0||!positive(o.doorAssembly.leafThicknessMm))throw new TypeError('Invalid declared door assembly');
 if(!Array.isArray(o.doorStates)||new Set(o.doorStates.map(s=>s.openingId)).size!==o.doorStates.length||o.doorStates.some(s=>!['open','closed'].includes(s.state)||!v.openings.some(q=>q.id===s.openingId&&q.kind==='door'))||v.openings.filter(q=>q.kind==='door').some(q=>!o.doorStates.some(s=>s.openingId===q.id)||q.widthMm<=2*(o.doorAssembly.frameEachMm+o.doorAssembly.leafGapEachMm)))throw new TypeError('Missing, duplicate or unsupported explicit door states');
 if(!Array.isArray(o.routes)||!o.routes.length||new Set(o.routes.map(r=>r.id)).size!==o.routes.length||o.routes.some(r=>!r.id||!['GROUND','FIRST'].includes(r.level)||!['bottom-end','top-start','none'].includes(r.stairConnection)||!Array.isArray(r.pointsXYMm)||r.pointsXYMm.length<2||r.pointsXYMm.some((p:unknown)=>!Array.isArray(p)||p.length!==2||!p.every(finite))))throw new TypeError('Missing or invalid occupation routes');
 if(!Array.isArray(o.furniture)||new Set(o.furniture.map(f=>f.id)).size!==o.furniture.length||o.furniture.some(f=>!f.id||!['GROUND','FIRST'].includes(f.level)||!Array.isArray(f.xywhMm)||f.xywhMm.length!==4||!f.xywhMm.every(finite)||f.xywhMm[2]<=0||f.xywhMm[3]<=0))throw new TypeError('Invalid explicit furniture geometry');
 return o;
}
// First axial contact of a moving circle or rectangle; chronology is geometric, not object order.
function contactFraction(a:XY,b:XY,r:Rect,hx:number,hy:number,circle=false){
 const horizontal=a[1]===b[1],cross=horizontal?a[1]:a[0],lo=horizontal?r[1]:r[0],hi=lo+(horizontal?r[3]:r[2]);
 const distance=Math.max(lo-cross,0,cross-hi),crossHalf=horizontal?hy:hx;
 if(distance>crossHalf)return null;
 const alongHalf=circle?Math.sqrt(Math.max(0,hx*hx-distance*distance)):(horizontal?hx:hy);
 const start=horizontal?a[0]:a[1],end=horizontal?b[0]:b[1],min=(horizontal?r[0]:r[1])-alongHalf,max=(horizontal?r[0]+r[2]:r[1]+r[3])+alongHalf;
 if(start===end)return start>=min&&start<=max?0:null;
 const t1=(min-start)/(end-start),t2=(max-start)/(end-start),enter=Math.max(0,Math.min(t1,t2)),exit=Math.min(1,Math.max(t1,t2));
 return enter<=exit?enter:null;
}
function geometry(v:StairRouteGeometry,o:StairOccupationInput,level:Level){
 const solids:{id:string;rect:Rect}[]=[]
 for(const w of v.walls.filter(w=>w.level===level)){
  const h=w.a[1]===w.b[1],at=h?w.a[1]:w.a[0],lo=Math.min(h?w.a[0]:w.a[1],h?w.b[0]:w.b[1]),hi=Math.max(h?w.a[0]:w.a[1],h?w.b[0]:w.b[1])
  const holes=v.openings.filter(q=>q.level===level&&q.hostId===w.id&&q.kind==='door').map(q=>[q.centreMm-q.widthMm/2,q.centreMm+q.widthMm/2])
  const cuts=[...new Set([lo,hi,...holes.flat().filter(x=>x>lo&&x<hi)])].sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i];if(holes.some(([l,r])=>a>=l&&b<=r))continue;solids.push({id:w.id,rect:h?[a,at-w.thicknessMm/2,b-a,w.thicknessMm]:[at-w.thicknessMm/2,a,w.thicknessMm,b-a]})}
 }
 for(const q of v.openings.filter(q=>q.level===level&&q.kind==='door')){
  const w=v.walls.find(w=>w.id===q.hostId)!,h=w.a[1]===w.b[1],at=h?w.a[1]:w.a[0],lo=q.centreMm-q.widthMm/2,hi=q.centreMm+q.widthMm/2
  const f=o.doorAssembly.frameEachMm,t=o.doorAssembly.leafThicknessMm,g=o.doorAssembly.leafGapEachMm
  solids.push({id:q.id+'/jamb-low',rect:h?[lo,at-w.thicknessMm/2,f,w.thicknessMm]:[at-w.thicknessMm/2,lo,w.thicknessMm,f]},{id:q.id+'/jamb-high',rect:h?[hi-f,at-w.thicknessMm/2,f,w.thicknessMm]:[at-w.thicknessMm/2,hi-f,w.thicknessMm,f]})
  const state=o.doorStates.find(s=>s.openingId===q.id);if(!state)throw new TypeError('Missing explicit door state: '+q.id)
  const length=(q.widthMm-2*f-2*g)/q.leaves
  const axisDirection=Math.sign((h?w.b[0]:w.b[1])-(h?w.a[0]:w.a[1])),normalSign=(q.swing==='left'?1:-1)*axisDirection
  for(let leaf=0;leaf<q.leaves;leaf++){
   const directedHigh=q.leaves===2?leaf===1:q.hinge==='high',high=directedHigh===(axisDirection>0),hinge=high?hi-f-g:lo+f+g
   const r:Rect=state.state==='open'?(h?[hinge-t/2,at+Math.min(0,normalSign*length),t,length]:[at+Math.min(0,-normalSign*length),hinge-t/2,length,t]):(h?[high?hinge-length:hinge,at-t/2,length,t]:[at-t/2,high?hinge-length:hinge,t,length])
   solids.push({id:q.id+'/'+state.state+'/leaf-'+leaf,rect:r})
  }
 }
 solids.push(...o.furniture.filter(x=>x.level===level).map(x=>({id:x.id,rect:x.xywhMm})))
 if(level==='FIRST')solids.push({id:'entrance-floor-void',rect:v.shell.entranceVoidXYWHMm})
 solids.push({id:'court-outdoor-not-indoor-route',rect:v.shell.courtXYWHMm})
 return solids
}
/** Finite PLAN witnesses only; all geometry and door states are explicit serialized inputs. */
export function compileStairOccupation(v:StairRouteGeometry){
 const o=admitStairOccupation(v)
 const floorSolidsXYWHMm={GROUND:geometry(v,o,'GROUND'),FIRST:geometry(v,o,'FIRST')}
 const routes=o.routes.map(route=>{
  const solids=floorSolidsXYWHMm[route.level],bodyResults:{objectId:string;segment:number;reserveMm:number;contactFraction:number|null}[]=[],payloadResults:{objectId:string;segment:number;reserveMm:number;contactFraction:number|null}[]=[]
  for(let i=0;i<route.pointsXYMm.length-1;i++){
   const a=route.pointsXYMm[i],b=route.pointsXYMm[i+1];if(a[0]!==b[0]&&a[1]!==b[1])throw new TypeError('Payload witnesses support axial translation only: '+route.id)
   const swept:Rect=[Math.min(a[0],b[0])-o.payloadXYZMm[0]/2,Math.min(a[1],b[1])-o.payloadXYZMm[1]/2,Math.abs(a[0]-b[0])+o.payloadXYZMm[0],Math.abs(a[1]-b[1])+o.payloadXYZMm[1]]
   for(const s of solids){bodyResults.push({objectId:s.id,segment:i,reserveMm:segmentRect(a,b,s.rect)-o.personDiameterMm/2,contactFraction:contactFraction(a,b,s.rect,o.personDiameterMm/2,o.personDiameterMm/2,true)});payloadResults.push({objectId:s.id,segment:i,reserveMm:rectGap(swept,s.rect),contactFraction:contactFraction(a,b,s.rect,o.payloadXYZMm[0]/2,o.payloadXYZMm[1]/2)})}
  }
  const sorted=(a:typeof bodyResults)=>[...a].sort((a,b)=>a.reserveMm-b.reserveMm)
  const first=(a:typeof bodyResults)=>a.filter(x=>x.reserveMm<0).sort((a,b)=>a.segment-b.segment||(a.contactFraction??Infinity)-(b.contactFraction??Infinity))[0]??null
  return {id:route.id,level:route.level,body:{pass:bodyResults.every(x=>x.reserveMm>=0),controlling:sorted(bodyResults)[0],firstObstruction:first(bodyResults)},payloadPlan:{pass:payloadResults.every(x=>x.reserveMm>=0),controlling:sorted(payloadResults)[0],firstObstruction:first(payloadResults)}}
 })
 const s=v.stair,[x,y]=s.originXYMm,run=(s.risers/2-1)*s.goingMm,w=s.flightWidthMm,g=s.wellGapMm,p=o.stairRailProjectionMm
 const lowerX=x+p+(w-p)/2,upperX=x+w+g+(w-p)/2,turnY=y+run+(s.landingDepthMm-p)/2
 const points:XY[]=[[lowerX,y],[lowerX,turnY],[upperX,turnY],[upperX,y]]
 const regions:Rect[]=[[x+p,y,w-p,run],[x+w+g,y,w-p,run],[x+p,y+run,2*w+g-2*p,s.landingDepthMm-p],[x+p,y-w,2*w+g-2*p,w]]
 const turns=points.slice(1).map((b,i)=>{const a=points[i],r:Rect=[Math.min(a[0],b[0])-o.payloadXYZMm[0]/2,Math.min(a[1],b[1])-o.payloadXYZMm[1]/2,Math.abs(a[0]-b[0])+o.payloadXYZMm[0],Math.abs(a[1]-b[1])+o.payloadXYZMm[1]];return {segment:i,sweptXYWHMm:r,pass:covered(r,regions)}})
 const bodyTurns=points.slice(1).map((b,i)=>{const a=points[i],r=o.personDiameterMm/2,swept:Rect=[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r];return {segment:i,sweptBoundingXYWHMm:swept,pass:covered(swept,regions)}})
 return {floorSolidsXYWHMm,routes,bodyTurn:{pointsXYMm:points,segments:bodyTurns,pass:bodyTurns.every(s=>s.pass),scope:'Sufficient continuous circular-body plan witness through conservative swept bounding boxes; no step dynamics.'},payloadTurn:{pointsXYMm:points,freeRegionsXYWHMm:regions,segments:turns,pass:turns.every(s=>s.pass),firstObstruction:turns.find(s=>!s.pass)?'declared-finished-stair/rail-territory':null},scope:'Continuous plan translations of one rigid upright payload with fixed global XY orientation. Door states and unselected frame/rail envelopes are declared hypotheses. No door operating sequence, handlers, grips, dynamics, 3D carrying, access, escape, guarding or assembly acceptance.'}
}

/** Author once into the engineering document; replay never falls back to this adapter. */
export function createNominalStairOccupationDefaults(v:Omit<StairRouteGeometry,'occupation'>,furniture:StairOccupationInput['furniture']):StairOccupationInput{
 const s=v.stair,[x,y]=s.originXYMm,w=s.flightWidthMm,p=90,topX=x+w+s.wellGapMm+(w-p)/2,bottomX=x+p+(w-p)/2
 const opening=(id:string)=>{const q=v.openings.find(q=>q.id===id);if(!q)throw new Error('Missing nominal route opening '+id);return q}
 const wall=(id:string)=>{const q=v.walls.find(q=>q.id===id);if(!q)throw new Error('Missing nominal route wall '+id);return q}
 const frontRoom=wall('FIRST/bed2-north'),courtSouth=wall('FIRST/court-south'),bridgeY=(frontRoom.a[1]+frontRoom.thicknessMm/2+courtSouth.a[1]-courtSouth.thicknessMm/2)/2
 const top:XY=[topX,y]
 const routes:StairOccupationInput['routes']=[{id:'front-to-stair-bottom',level:'GROUND',stairConnection:'bottom-end',pointsXYMm:[[opening('GROUND/front-door').centreMm,v.shell.envelopeMm+w],[opening('GROUND/front-door').centreMm,bridgeY],[bottomX,bridgeY],[bottomX,y]]},
 ...(['bed2-door','bed3-door','bed4-door','principal-door'] as const).map(id=>{const q=opening('FIRST/'+id),h=wall(q.hostId),north=id==='bed4-door'||id==='principal-door';return {id:'top-to-'+id,level:'FIRST' as const,stairConnection:'top-start' as const,pointsXYMm:[top,[topX,bridgeY],[q.centreMm,bridgeY],[q.centreMm,h.a[1]+(north?1:-1)*w*.7]] as XY[]}})]
 return {personDiameterMm:600,payloadXYZMm:[700,550,2000],payloadLiftMm:300,stairRailProjectionMm:p,doorAssembly:{frameEachMm:25,leafGapEachMm:2.5,leafThicknessMm:44},doorStates:v.openings.filter(q=>q.kind==='door').map(q=>({openingId:q.id,state:q.id==='GROUND/grand-court-entry-south'?'closed':'open'})),furniture,routes}
}
