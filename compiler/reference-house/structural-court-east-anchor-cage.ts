import {sha256SemanticFingerprint as digest,stableJsonStringify} from '../core/identity.js'
type V=readonly [number,number,number]
type XY=readonly [number,number]
type Box=readonly [number,number,number,number,number,number]
type Rect=readonly [number,number,number,number]
type Line={kind:'line';a:V;b:V}
type Arc={kind:'arc';a:V;b:V;centre:V;normal:V;sweepRad:number}
type Path=Line|Arc
interface Group {id:string;settingMeaning:'total-actual-stock-including-fabrication';settingXYZMm:V;withinGroupRelativeXYZMm:V;fixture:string}
interface Bar {id:string;kind:string;diameterMm:number;groupId:string;headId?:string;index?:number;segments:readonly Path[]}
interface Anchor {axisXYMm:XY;rodPlateRadialOffsetMaxMm:number;rodDiameterMm:number;rodZMm:XY;plateBoxXYZXYZMm:Box;plateHoleDiameterMm:number;upperNutBoxXYZXYZMm:Box;lowerNutBoxXYZXYZMm:Box;nutCircumscribedDiameterMm:number;upperDuctBoxXYZXYZMm:Box;lowerDuctBoxXYZXYZMm:Box;groupId:string;ductGroupId:string}
interface HeadStock {id:string;barId:string;xyMm:XY;zMm:XY;diameterMm:number;groupId:string;detail:string}
interface Ring {sourceChallengeRadiusMm:number;trialRadiusMm:number;angleDeg:number;barCount:number;bendStartZ:number;bendEndZ:number;bendRadiusMm:number;offsetXmm:number;bendAngleDeg:number;offsetIndices:readonly number[];slope:number;hoopCentrelineOffsetMm:number;lowerContinuationZ:number;barHeads:readonly HeadStock[]}
interface Layout {schema:string;ring:Ring;assembly:{order:readonly string[];anchorInsertionSweptBoxXYZXYZMm:Box;removableShaftBoxXYZXYZMm:Box;closure:{hoopSplitPlaneY:number;capRingSplitPlaneY?:number;note:string}};groups:readonly Group[];anchor:Anchor;bars:readonly Bar[];shaftSetting:{radialMm:number;fixture:string};holds:readonly string[]}
interface Source {schema:string;nativeBasis:{caseDigest:string};priorMechanicalIdentity:string;priorMechanicalRevision:string;priorJoinedIdentity:string;priorRestraintIdentity:string;previousRodTopZMm:number;groundCeilingTrialMm:number;axisXYMm:XY;previousAnchor:{oldIndependentFit:false;oldChord:unknown;oldPressure:unknown};capBoxes:readonly {id:string;box:Box}[];concreteBoxes:readonly {id:string;box:Box}[];heads:readonly {id:string;xy:XY;diameterMm:number;capZMm:XY}[];historicalRing:{radius:number;diameter:number;count:number;startAngleDeg:number};ground:{slab:XY;finish:XY;barDiameter:number;pitch:number;layers:number};roomStock:readonly {id:string;rect:Rect}[];upperWebReceipt:unknown;unrelatedGravityReceipt:unknown;sourceHolds:readonly string[];previousCapUnionVolumeM3:number}
interface Candidate {schema:'str-court-east-anchor-cage-case/1';units:'mm';datum:'native /10 ground FFL';id:'portal-court/east/anchor-cage';sourceIdentity:string;previousMechanicalIdentity:string;layout:Layout}
interface Chord {a:V;b:V;error:number;segmentIndex?:number;arcLengthMm?:number}
const EPS=1e-7,method='str-court-east-anchor-cage/1',MAX_SAGITTA=.1
const tup=(a:unknown,n:number):a is number[]=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
const pos=(n:number)=>Number.isFinite(n)&&n>0
const isBox=(b:unknown):b is Box=>tup(b,6)&&[0,1,2].every(i=>b[i+3]>b[i])
const isRect=(b:unknown):b is Rect=>tup(b,4)&&b[2]>b[0]&&b[3]>b[1]
const range=(v:unknown):v is XY=>tup(v,2)&&v[1]>v[0]
const near=(a:number,b:number,t=EPS)=>Math.abs(a-b)<=t
const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],scale=(a:V,s:number):V=>[a[0]*s,a[1]*s,a[2]*s],dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const norm=(a:V)=>Math.hypot(...a),cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=(a:V)=>scale(a,1/norm(a)),lerp=(a:V,b:V,t:number)=>add(a,scale(sub(b,a),t))
const plan=(b:Box):Rect=>[b[0],b[1],b[3],b[4]],rectArea=(r:Rect)=>(r[2]-r[0])*(r[3]-r[1])
const expand=(b:Box,m:V):Box=>[b[0]-m[0],b[1]-m[1],b[2]-m[2],b[3]+m[0],b[4]+m[1],b[5]+m[2]]
const rectExpand=(b:Rect,m:V):Rect=>[b[0]-m[0],b[1]-m[1],b[2]+m[0],b[3]+m[1]]
const rectMargin=(outer:Rect,inner:Rect)=>Math.min(inner[0]-outer[0],inner[1]-outer[1],outer[2]-inner[2],outer[3]-inner[3])
const rectOverlap=(a:Rect,b:Rect)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
const around=([x,y]:XY,d:number):Rect=>[x-d/2,y-d/2,x+d/2,y+d/2]
const pathBounds=(c:Chord):Box=>[Math.min(c.a[0],c.b[0]),Math.min(c.a[1],c.b[1]),Math.min(c.a[2],c.b[2]),Math.max(c.a[0],c.b[0]),Math.max(c.a[1],c.b[1]),Math.max(c.a[2],c.b[2])]
const boxGap=(a:Box,b:Box,m:V=[0,0,0])=>Math.hypot(...[0,1,2].map(i=>Math.max(0,a[i]-b[i+3]-m[i],b[i]-a[i+3]-m[i])))
const sha=(s:unknown)=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)
const rotate=(v:V,n:V,t:number)=>add(add(scale(v,Math.cos(t)),scale(cross(n,v),Math.sin(t))),scale(n,dot(n,v)*(1-Math.cos(t))))
/** Exact distance from a finite straight segment to an AABB: split at slab boundaries, then minimise the quadratic in each interval. */
function lineBox(a:V,b:V,box:Box) {
 const d=sub(b,a),cuts=[0,1]
 for(let i=0;i<3;i++)if(Math.abs(d[i])>EPS)for(const side of [box[i],box[i+3]]){const t=(side-a[i])/d[i];if(t>0&&t<1)cuts.push(t)}
 cuts.sort((a,b)=>a-b);let best=Infinity
 const sq=(t:number)=>[0,1,2].reduce((s,i)=>{const p=a[i]+t*d[i];return s+Math.max(box[i]-p,0,p-box[i+3])**2},0)
 for(let k=0;k<cuts.length-1;k++){
  const lo=cuts[k],hi=cuts[k+1],m=(lo+hi)/2;let A=0,B=0
  for(let i=0;i<3;i++){const p=a[i]+m*d[i],side=p<box[i]?box[i]:p>box[i+3]?box[i+3]:null;if(side!==null){A+=d[i]**2;B+=d[i]*(a[i]-side)}}
  best=Math.min(best,sq(lo),sq(hi),A>EPS?sq(Math.max(lo,Math.min(hi,-B/A))):sq(m))
 }
 return Math.sqrt(best)
}
type P=readonly [number,number]
function clipHalf(poly:readonly P[],k:number,a:number,b:number):P[]{
 const out:P[]=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],v=k+a*p[0]+b*p[1],w=k+a*q[0]+b*q[1],pv=v>=-EPS,pw=w>=-EPS;if(pv)out.push(p);if(pv!==pw){const t=v/(v-w);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return out
}
/** Exact min for two straight segments with independent relative coordinate translations bounded by m.
 * Partition their unit-square parameters into 27 sign cells; each is convex, and squared distance is quadratic on it. */
function linePair(a:Chord,b:Chord,m:V,domain:readonly P[]=[[0,0],[1,0],[1,1],[0,1]]) {
 const k=sub(a.a,b.a),u=sub(a.b,a.a),v=sub(b.a,b.b);let best=Infinity
 for(const i of [-1,0,1])for(const j of [-1,0,1])for(const l of [-1,0,1]){
  const sign=[i,j,l];let poly:P[]=[...domain]
  for(let d=0;d<3&&poly.length;d++){
   if(sign[d]===0){poly=clipHalf(poly,m[d]-k[d],-u[d],-v[d]);poly=clipHalf(poly,m[d]+k[d],u[d],v[d])}
   else poly=clipHalf(poly,sign[d]*k[d]-m[d],sign[d]*u[d],sign[d]*v[d])
  }
  if(!poly.length)continue
  const val=(p:P)=>[0,1,2].reduce((n,d)=>n+(sign[d]?(k[d]+u[d]*p[0]+v[d]*p[1]-sign[d]*m[d])**2:0),0)
  let A=0,B=0,C=0,D=0,E=0
  for(let d=0;d<3;d++)if(sign[d]){const z=k[d]-sign[d]*m[d];A+=u[d]**2;B+=u[d]*v[d];C+=v[d]**2;D+=u[d]*z;E+=v[d]*z}
  const det=A*C-B*B
  if(det>EPS){
   const x=(B*E-C*D)/det,y=(B*D-A*E)/det
   // Interior stationary point must lie in the *clipped* polygon, including
   // the arclength constraints when checking self clearance. Degenerate cells
   // already have their exact extrema on the edge loop below.
   const area2=poly.reduce((sum,p,n)=>{const q=poly[(n+1)%poly.length];return sum+p[0]*q[1]-p[1]*q[0]},0)
   if(area2>EPS&&poly.every((p,n)=>{const q=poly[(n+1)%poly.length];return (q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0])>=-EPS}))best=Math.min(best,val([x,y]))
  }
  for(let n=0;n<poly.length;n++){const p=poly[n],q=poly[(n+1)%poly.length],x=q[0]-p[0],y=q[1]-p[1];const qa=A*x*x+2*B*x*y+C*y*y,qb=x*(A*p[0]+B*p[1]+D)+y*(B*p[0]+C*p[1]+E);const t=qa>EPS?Math.max(0,Math.min(1,-qb/qa)):0;best=Math.min(best,val(p),val([p[0]+t*x,p[1]+t*y]))}
 }
 if(!Number.isFinite(best))throw Error('Finite segment comparison unavailable')
 return Math.max(0,Math.sqrt(Math.max(0,best))-1e-6)
}
function tangent(p:Path,end:boolean):V {
 if(p.kind==='line')return unit(sub(p.b,p.a))
 return scale(unit(cross(p.normal,sub(end?p.b:p.a,p.centre))),Math.sign(p.sweepRad))
}
function discretise(bar:Bar){
 const chords:Chord[]=[],minBendRadiusMm:number[]=[];let lengthMm=0,c1=true
 bar.segments.forEach((p,i)=>{
  if(!tup(p.a,3)||!tup(p.b,3)||norm(sub(p.b,p.a))<=EPS)throw Error('Invalid finite bar path '+bar.id)
  if(p.kind==='line'){chords.push({a:p.a,b:p.b,error:0,segmentIndex:i,arcLengthMm:norm(sub(p.b,p.a))});lengthMm+=norm(sub(p.b,p.a))}
  else if(p.kind==='arc'){
   if(!tup(p.centre,3)||!tup(p.normal,3)||!near(norm(p.normal),1)||!Number.isFinite(p.sweepRad)||Math.abs(p.sweepRad)<=EPS||Math.abs(p.sweepRad)>Math.PI*2+EPS)throw Error('Invalid finite arc '+bar.id)
   const v=sub(p.a,p.centre),w=sub(p.b,p.centre),radius=norm(v)
   if(radius<=bar.diameterMm/2||!near(norm(w),radius,1e-5)||!near(dot(v,p.normal),0,1e-5)||norm(sub(rotate(v,p.normal,p.sweepRad),w))>1e-5)throw Error('Arc endpoint, radius or plane mismatch '+bar.id)
   minBendRadiusMm.push(radius);lengthMm+=radius*Math.abs(p.sweepRad)
   const count=Math.ceil(Math.abs(p.sweepRad)/Math.min(Math.PI/2,2*Math.acos(1-Math.min(MAX_SAGITTA,radius/2)/radius)))
   const error=radius*(1-Math.cos(p.sweepRad/(2*count)))
   for(let j=0;j<count;j++)chords.push({a:j===0?p.a:add(p.centre,rotate(v,p.normal,p.sweepRad*j/count)),b:j===count-1?p.b:add(p.centre,rotate(v,p.normal,p.sweepRad*(j+1)/count)),error,segmentIndex:i,arcLengthMm:radius*Math.abs(p.sweepRad)/count})
  }else throw Error('Unsupported path segment')
  if(i){const prev=bar.segments[i-1];if(norm(sub(prev.b,p.a))>1e-5)throw Error('Discontinuous bar '+bar.id);if(dot(tangent(prev,true),tangent(p,false))<1-1e-6)c1=false}
 })
 const closed=norm(sub(bar.segments[0].a,bar.segments[bar.segments.length-1].b))<=1e-5
 if(closed&&dot(tangent(bar.segments[bar.segments.length-1],true),tangent(bar.segments[0],false))<1-1e-6)c1=false
 return {bar,chords,lengthMm,minBendRadiusMm:minBendRadiusMm.length?Math.min(...minBendRadiusMm):null,c1,closed}
}
type BarGeometry=ReturnType<typeof discretise>
function pairClear(a:BarGeometry,b:BarGeometry,m:V){
 let best=Infinity
 for(const p of a.chords)for(const q of b.chords){
  const error=p.error+q.error
  if(boxGap(pathBounds(p),pathBounds(q),m)-error>=best)continue
  best=Math.min(best,linePair(p,q,m)-error)
 }
 return best-(a.bar.diameterMm+b.bar.diameterMm)/2
}
function stockClear(a:BarGeometry,b:Box,m:V) {
 let best=Infinity;const box=expand(b,m)
 for(const c of a.chords){if(boxGap(pathBounds(c),box)-c.error>=best)continue;best=Math.min(best,lineBox(c.a,c.b,box)-c.error)}
 return best-a.bar.diameterMm/2
}
function groupLookup(l:Layout,id:string){const g=l.groups.find(g=>g.id===id);if(!g)throw Error('Unlocated setting group '+id);return g}
function relative(l:Layout,a:string,b:string):V {const g=groupLookup(l,a),h=groupLookup(l,b);return a===b?g.withinGroupRelativeXYZMm:add(g.settingXYZMm,h.settingXYZMm)}
function validate(source:Source,input:unknown):Candidate {
 stableJsonStringify(source);stableJsonStringify(input)
 const c=input as Candidate
 if(!c||c.schema!=='str-court-east-anchor-cage-case/1'||c.units!=='mm'||c.datum!=='native /10 ground FFL'||c.id!=='portal-court/east/anchor-cage'||!sha(c.sourceIdentity)||!sha(c.previousMechanicalIdentity)||c.sourceIdentity!==anchorCageSourceIdentity(source)||c.previousMechanicalIdentity!==source.priorMechanicalIdentity)throw Error('Stale or invalid anchor cage source binding')
 if(source.schema!=='str-court-east-anchor-cage-source/1'||!sha(source.nativeBasis.caseDigest)||source.historicalRing.count!==8||source.historicalRing.diameter!==22||source.historicalRing.radius!==141||source.previousAnchor.oldIndependentFit!==false||source.heads.length!==2||!source.heads.some(h=>h.id==='P30')||!source.heads.some(h=>h.id==='P37')||source.capBoxes.length!==2||!source.concreteBoxes.every(o=>isBox(o.box))||!source.roomStock.every(o=>isRect(o.rect)))throw Error('Missing known native receiver/cage source')
 const l=c.layout,a=l?.anchor
 if(!l||!l.ring||!l.assembly||!Array.isArray(l.assembly.order)||!l.assembly.order.length||!isBox(l.assembly.anchorInsertionSweptBoxXYZXYZMm)||!isBox(l.assembly.removableShaftBoxXYZXYZMm)||!l.assembly.closure||!Number.isFinite(l.assembly.closure.hoopSplitPlaneY)||!l.assembly.closure.note||!Array.isArray(l.ring.barHeads)||l.ring.barHeads.length!==8||l.schema!=='str-court-east-anchor-cage-layout/1'||!Array.isArray(l.groups)||!Array.isArray(l.bars)||l.bars.length===0||!Array.isArray(l.holds)||!l.holds.length||!a||!l.shaftSetting||!Number.isFinite(l.shaftSetting.radialMm)||l.shaftSetting.radialMm<0||!l.shaftSetting.fixture)throw Error('Missing authored cage layout')
 if(new Set(l.groups.map(g=>g.id)).size!==l.groups.length||new Set(l.bars.map(b=>b.id)).size!==l.bars.length)throw Error('Duplicate setting group or bar ID')
 // Selected comparison topology, not a claim of a complete reinforcement inventory.
 // Removing a checked link or relabelling a stock role may not turn a clash into a pass.
 const selectedRoles=[
  ...Array.from({length:8},(_,i)=>({id:'P37-H22-'+i,kind:'starter',diameter:22,group:'P37-cage'})),
  ...Array.from({length:8},(_,i)=>({id:'P30-historical-H22-'+i,kind:'starter',diameter:22,group:'P30-comparison'})),
  ...Array.from({length:8},(_,i)=>({id:'P37-H8-link-'+i,kind:'hoop',diameter:8,group:'P37-cage'})),
  ...['upper','lower'].map(x=>({id:'P37-H12-cap-'+x,kind:'chord',diameter:12,group:'P37-cage'})),
  ...['west','east'].map(x=>({id:'P37-H12-vertical-'+x,kind:'trimmer',diameter:12,group:'P37-cage'})),
  ...Array.from({length:4},(_,i)=>({id:'P37-H12-duct-edge-'+i,kind:'trimmer',diameter:12,group:'P37-cage'}))
 ]
 if(l.bars.length!==selectedRoles.length||selectedRoles.some(r=>!l.bars.some(b=>b.id===r.id&&b.kind===r.kind&&b.diameterMm===r.diameter&&b.groupId===r.group)))throw Error('Missing or relabelled selected comparison bar role')

 for(const g of l.groups)if(!g.id||g.settingMeaning!=='total-actual-stock-including-fabrication'||!tup(g.settingXYZMm,3)||!g.settingXYZMm.every((v:number)=>v>=10)||!tup(g.withinGroupRelativeXYZMm,3)||!g.withinGroupRelativeXYZMm.every((v:number)=>v>=0)||!g.fixture)throw Error('Unbound independent setting or fixture')
 if(!tup(a.axisXYMm,2)||a.axisXYMm.some((v,i)=>!near(v,source.axisXYMm[i]))||!range(a.rodZMm)||!Number.isFinite(a.rodPlateRadialOffsetMaxMm)||a.rodPlateRadialOffsetMaxMm<0||![a.rodDiameterMm,a.plateHoleDiameterMm,a.nutCircumscribedDiameterMm].every(pos)||![a.plateBoxXYZXYZMm,a.upperNutBoxXYZXYZMm,a.lowerNutBoxXYZXYZMm,a.upperDuctBoxXYZXYZMm,a.lowerDuctBoxXYZXYZMm].every(isBox))throw Error('Invalid anchored capture geometry')
 groupLookup(l,a.groupId);groupLookup(l,a.ductGroupId)
 for(const b of l.bars){if(!b.id||!['starter','hoop','mat','chord','trimmer','link','arm'].includes(b.kind)||!pos(b.diameterMm)||!Array.isArray(b.segments)||!b.segments.length)throw Error('Invalid authored bar');groupLookup(l,b.groupId);if(b.headId&&!source.heads.some(h=>h.id===b.headId))throw Error('Unlocated head '+b.headId)}
 for(const h of l.ring.barHeads){if(!h.id||!l.bars.some(b=>b.id===h.barId&&b.headId==='P37'&&b.kind==='starter')||!tup(h.xyMm,2)||!range(h.zMm)||!pos(h.diameterMm)||!h.detail)throw Error('Invalid enlarged bar head');groupLookup(l,h.groupId)}
 if(new Set(l.ring.barHeads.map(h=>h.id)).size!==8||new Set(l.ring.barHeads.map(h=>h.barId)).size!==8)throw Error('Duplicate enlarged bar head')
 return structuredClone(c)
}
export const anchorCageSourceIdentity=(source:unknown)=>digest(source)
export const anchorCageCandidateIdentity=(candidate:unknown)=>digest(candidate)
/** An authored stable ID edit cannot silently edit the source or another bar. */
export function editAnchorBar(input:Candidate,edit:{schema:string;units:string;baseRevision:string;objectId:string;segments:readonly Path[]}){
 if(edit.schema!=='str-court-east-anchor-cage-bar-edit/1'||edit.units!=='mm'||edit.baseRevision!==anchorCageCandidateIdentity(input)||!input.layout.bars.some(b=>b.id===edit.objectId)||!Array.isArray(edit.segments)||!edit.segments.length)throw Error('Stale or unsupported anchor bar edit')
 return {...structuredClone(input),layout:{...structuredClone(input.layout),bars:input.layout.bars.map(b=>b.id===edit.objectId?{...b,segments:structuredClone(edit.segments)}:structuredClone(b))}}
}
const xyz=(b:Box)=>[b[0],b[1],b[2]] as V
const upper=(b:Box)=>[b[3],b[4],b[5]] as V
const distanceRectSetting=(outer:Rect,inner:Rect,m:V)=>Math.min(inner[0]-outer[0]-m[0],inner[1]-outer[1]-m[1],outer[2]-inner[2]-m[0],outer[3]-inner[3]-m[1])
function anchorGeometry(source:Source,l:Layout){
 const a=l.anchor,p=a.plateBoxXYZXYZMm,up=a.upperDuctBoxXYZXYZMm,lo=a.lowerDuctBoxXYZXYZMm,un=a.upperNutBoxXYZXYZMm,ln=a.lowerNutBoxXYZXYZMm,rodRect=around(a.axisXYMm,a.rodDiameterMm),nutRect=around(a.axisXYMm,a.nutCircumscribedDiameterMm)
 const cap=source.capBoxes.find(x=>x.id==='P37-cap')!.box
 const radialPlay=(a.plateHoleDiameterMm-a.rodDiameterMm)/2
 const nutFace=near(un[2],p[5])&&near(ln[5],p[2])
 const nutGeometry=[un,ln].every(b=>plan(b).every((x,i)=>near(x,nutRect[i])))
 const nutMargin=rectMargin(plan(p),nutRect)
 const rodFit=relative(l,a.groupId,a.ductGroupId)
 const set=groupLookup(l,a.groupId).settingXYZMm,ductSet=groupLookup(l,a.ductGroupId).settingXYZMm,opposing=add(set,ductSet)
 const rodFitAfterModuleSettingMm=Math.min(distanceRectSetting(plan(up),rodRect,rodFit),distanceRectSetting(plan(lo),rodRect,rodFit))
 const rodFitAfterIndependentSettingMm=Math.min(distanceRectSetting(plan(up),rodRect,opposing),distanceRectSetting(plan(lo),rodRect,opposing))
 const ductRoomClashes=source.roomStock.filter(o=>rectOverlap(o.rect,rectExpand(plan(up),add(ductSet,[10,10,10])))>EPS).map(o=>o.id)
 const plateCapMargin=distanceRectSetting(plan(cap),plan(p),add(set,[10,10,10]))
 const captureGeometry=radialPlay>=a.rodPlateRadialOffsetMaxMm&&nutFace&&nutGeometry&&nutMargin>=a.rodPlateRadialOffsetMaxMm&&a.nutCircumscribedDiameterMm>a.plateHoleDiameterMm&&a.rodZMm[0]<ln[2]&&a.rodZMm[1]>un[5]&&near(a.rodZMm[1],source.previousRodTopZMm)&&plateCapMargin>=0&&ln[2]>cap[2]&&un[5]<lo[2]&&a.plateBoxXYZXYZMm[5]<lo[2]
 const ductGeometry=near(up[2],source.ground.slab[0])&&near(up[5],source.ground.finish[1])&&near(lo[5],up[2])&&rectMargin(plan(up),plan(lo))>=0&&rodFitAfterModuleSettingMm>=0&&rodFitAfterIndependentSettingMm>=0&&!ductRoomClashes.length
 const netBearingAreaMm2=rectArea(plan(p))-Math.PI*(a.plateHoleDiameterMm/2)**2
 if(netBearingAreaMm2<=0)throw Error('No net plate')
 const centroid:XY=[(rectArea(plan(p))*(p[0]+p[3])/2-Math.PI*(a.plateHoleDiameterMm/2)**2*a.axisXYMm[0])/netBearingAreaMm2,(rectArea(plan(p))*(p[1]+p[4])/2-Math.PI*(a.plateHoleDiameterMm/2)**2*a.axisXYMm[1])/netBearingAreaMm2]
 const eccentricityXYMm:XY=[a.axisXYMm[0]-centroid[0],a.axisXYMm[1]-centroid[1]]
 const concreteAbovePlateToDuctMm=lo[2]-p[5],concreteAboveUpperNutToDuctMm=lo[2]-un[5]
 const ductCutVolumeM3=(rectArea(plan(up))*(source.ground.slab[1]-source.ground.slab[0])+rectArea(plan(lo))*(lo[5]-lo[2]))/1e9
 const minimumIntersectedBarLayers=([up[3]-up[0],up[4]-up[1]].filter(v=>v+source.ground.barDiameter>source.ground.pitch).length)*source.ground.layers/2
 return {captureGeometry,ductGeometry,nutFace,nutGeometry,nutMarginMm:nutMargin,radialPlayMm:radialPlay,radialFixtureBoundMm:a.rodPlateRadialOffsetMaxMm,nutEdgeAfterFitMm:nutMargin-a.rodPlateRadialOffsetMaxMm,rodFitAfterModuleSettingMm,rodFitAfterIndependentSettingMm,ductRoomClashes,plateCapMarginAfterOpposingMm:plateCapMargin,netBearingAreaMm2,centroid,eccentricityXYMm,unitUpwardMomentXYKnm:[eccentricityXYMm[1]/1000||0,-eccentricityXYMm[0]/1000||0],unitMeanBearingMpa:1000/netBearingAreaMm2,concreteAbovePlateToDuctMm,concreteAboveUpperNutToDuctMm,ductCutVolumeM3,capUnionAfterDuctOnlyM3:source.previousCapUnionVolumeM3-ductCutVolumeM3,minimumIntersectedBarLayers,lowerDuctProjectedRimAfterIndependentMm:distanceRectSetting(plan(p),plan(lo),opposing),actualPressureAndThreadResistanceAccepted:false,siteResistanceAccepted:false,physicalFixtureAccepted:false}
}
function stockGeometry(l:Layout,paths:readonly BarGeometry[]){
 const a=l.anchor,stock=[{id:'anchor-plate',box:a.plateBoxXYZXYZMm,groupId:a.groupId},{id:'anchor-upper-nut',box:a.upperNutBoxXYZXYZMm,groupId:a.groupId},{id:'anchor-lower-nut',box:a.lowerNutBoxXYZXYZMm,groupId:a.groupId},{id:'upper-duct',box:a.upperDuctBoxXYZXYZMm,groupId:a.ductGroupId},{id:'lower-duct',box:a.lowerDuctBoxXYZXYZMm,groupId:a.ductGroupId}]
 const rodPath=discretise({id:'anchor-rod',kind:'starter',diameterMm:a.rodDiameterMm,groupId:a.groupId,segments:[{kind:'line',a:[...a.axisXYMm,a.rodZMm[0]],b:[...a.axisXYMm,a.rodZMm[1]]}]})
 const barStock=paths.flatMap(bar=>[
  ...stock.map(s=>({barId:bar.bar.id,stockId:s.id,nominalClearanceMm:stockClear(bar,s.box,[0,0,0]),adverseClearanceMm:stockClear(bar,s.box,relative(l,bar.bar.groupId,s.groupId))})),
  {barId:bar.bar.id,stockId:'anchor-rod',nominalClearanceMm:pairClear(bar,rodPath,[0,0,0]),adverseClearanceMm:pairClear(bar,rodPath,relative(l,bar.bar.groupId,a.groupId))}
 ])
 const pairs=paths.flatMap((b,i)=>paths.slice(i+1).map(q=>({a:b.bar.id,b:q.bar.id,sameGroup:b.bar.groupId===q.bar.groupId,nominalClearanceMm:pairClear(b,q,[0,0,0]),adverseClearanceMm:pairClear(b,q,relative(l,b.bar.groupId,q.bar.groupId))})))
 const enlarged=l.ring.barHeads.map(h=>({...h,box:[h.xyMm[0]-h.diameterMm/2,h.xyMm[1]-h.diameterMm/2,h.zMm[0],h.xyMm[0]+h.diameterMm/2,h.xyMm[1]+h.diameterMm/2,h.zMm[1]] as Box}))
 const headContacts=enlarged.map(h=>{const b=paths.find(p=>p.bar.id===h.barId)!;const end=b.bar.segments[b.bar.segments.length-1].b;return {id:h.id,barId:h.barId,attached:near(end[0],h.xyMm[0])&&near(end[1],h.xyMm[1])&&near(end[2],h.zMm[0])&&h.diameterMm>b.bar.diameterMm}})
 const headBars=enlarged.flatMap(h=>paths.filter(p=>p.bar.id!==h.barId).map(b=>({headId:h.id,barId:b.bar.id,nominalClearanceMm:stockClear(b,h.box,[0,0,0]),adverseClearanceMm:stockClear(b,h.box,relative(l,b.bar.groupId,h.groupId))})))
 const headStock=enlarged.flatMap(h=>stock.map(s=>({headId:h.id,stockId:s.id,nominalClearanceMm:boxGap(h.box,s.box),adverseClearanceMm:boxGap(h.box,s.box,relative(l,h.groupId,s.groupId)),nominalOverlap:![0,1,2].some(i=>h.box[i+3]<=s.box[i]||s.box[i+3]<=h.box[i]),adverseOverlap:boxGap(h.box,s.box,relative(l,h.groupId,s.groupId))<=EPS})))
 const headPairs=enlarged.flatMap((h,i)=>enlarged.slice(i+1).map(j=>({a:h.id,b:j.id,adverseClearanceMm:boxGap(h.box,j.box,relative(l,h.groupId,j.groupId)),adverseOverlap:boxGap(h.box,j.box,relative(l,h.groupId,j.groupId))<=EPS})))
 const headRod=enlarged.map(h=>({headId:h.id,nominalClearanceMm:stockClear(rodPath,h.box,[0,0,0]),adverseClearanceMm:stockClear(rodPath,h.box,relative(l,h.groupId,a.groupId))}))
 const ductCover40=Math.min(...barStock.filter(p=>p.stockId.includes('duct')).map(p=>p.adverseClearanceMm),...headStock.filter(p=>p.stockId.includes('duct')).map(p=>p.adverseClearanceMm))
 return {barStock,pairs,headContacts,headBars,headStock,headPairs,headRod,ductCover40,ductCover40Comparison:ductCover40>=40-EPS,headScope:'circumscribed boxes conservatively surround enlarged cylindrical end envelopes; physical products not adopted',
  barStockConflicts:barStock.filter(p=>p.adverseClearanceMm< -EPS),barPairConflicts:pairs.filter(p=>p.adverseClearanceMm< -EPS),headBarConflicts:headBars.filter(p=>p.adverseClearanceMm< -EPS),headOtherConflicts:[...headStock.filter(p=>p.adverseOverlap),...headPairs.filter(p=>p.adverseOverlap),...headRod.filter(p=>p.adverseClearanceMm< -EPS)],
  allCreatedStockClear:barStock.every(p=>p.adverseClearanceMm>=-EPS)&&pairs.every(p=>p.adverseClearanceMm>=-EPS)&&headBars.every(p=>p.adverseClearanceMm>=-EPS)&&headContacts.every(h=>h.attached)&&headStock.every(h=>!h.adverseOverlap)&&headPairs.every(h=>!h.adverseOverlap)&&headRod.every(h=>h.adverseClearanceMm>=-EPS)}
}
function starterGeometry(s:Source,l:Layout,paths:readonly BarGeometry[]){
 const r=l.ring,starters=paths.filter(b=>b.bar.kind==='starter')
 const checks=s.heads.flatMap(h=>Array.from({length:8},(_,i)=>{
  const matches=starters.filter(b=>b.bar.headId===h.id&&b.bar.index===i)
  if(matches.length!==1)throw Error('Missing/duplicate eight-bar continuation '+h.id+'/'+i)
  const p=matches[0],a=p.bar.segments[0].a,b=p.bar.segments[p.bar.segments.length-1].b,angle=(s.historicalRing.startAngleDeg+45*i)*Math.PI/180,rad=h.id==='P37'?r.trialRadiusMm:s.historicalRing.radius,offset=h.id==='P37'&&r.offsetIndices.includes(i)?r.offsetXmm:0
  const expectedStart:XY=[h.xy[0]+rad*Math.cos(angle),h.xy[1]+rad*Math.sin(angle)],expectedEnd:XY=[expectedStart[0]+offset,expectedStart[1]]
  const zTangents=p.bar.segments.flatMap(seg=>{
   if(seg.kind==='line')return [tangent(seg,false)[2]]
   const t=tangent(seg,false),A=t[2]-seg.normal[2]*dot(t,seg.normal),B=cross(seg.normal,t)[2],C=seg.normal[2]*dot(t,seg.normal),angle=Math.atan2(B,A),lo=Math.min(0,seg.sweepRad),hi=Math.max(0,seg.sweepRad),xs=[lo,hi]
   for(let j=-4;j<=4;j++){const x=angle+j*Math.PI;if(x>lo&&x<hi)xs.push(x)}
   return xs.map(x=>A*Math.cos(x)+B*Math.sin(x)+C)
  })
  const minZ=Math.min(...zTangents),maxSlope=minZ>EPS?Math.sqrt(Math.max(0,1-minZ**2))/minZ:null
  const matchesRing=near(a[0],expectedStart[0])&&near(a[1],expectedStart[1])&&near(b[0],expectedEnd[0])&&near(b[1],expectedEnd[1])&&near(p.bar.diameterMm,s.historicalRing.diameter)
  const geometricContinuation=matchesRing&&p.c1&&minZ>0&&a[2]<h.capZMm[0]&&b[2]>h.capZMm[0]&&maxSlope!==null&&maxSlope<=1/6+EPS&&(offset===0||p.minBendRadiusMm!==null&&p.minBendRadiusMm>=r.bendRadiusMm-EPS)
  return {id:p.bar.id,headId:h.id,index:i,start:a,end:b,expectedStart,expectedEnd,matchesRing,offsetXmm:offset,minBendRadiusMm:p.minBendRadiusMm,maxSlope,geometricContinuation,actualDevelopmentAccepted:false}
 }))
 if(starters.length!==16)throw Error('Unsupported additional starter origin')
 return {checks,allContinuations:checks.every(p=>p.geometricContinuation),sourceRadiusMm:s.historicalRing.radius,trialRadiusMm:r.trialRadiusMm,changedFullShaftSection:!near(r.trialRadiusMm,s.historicalRing.radius),shaftSectionResistanceAccepted:false}
}
function voidCells(boxes:readonly Box[]) {
 const axes=[0,1,2].map(i=>[...new Set(boxes.flatMap(b=>[b[i],b[i+3]]))].sort((a,b)=>a-b))
 for(const a of axes){a.unshift(a[0]-500);a.push(a[a.length-1]+500)}
 const bounds:Box=[axes[0][0],axes[1][0],axes[2][0],axes[0].at(-1)!,axes[1].at(-1)!,axes[2].at(-1)!],cells:Box[]=[]
 for(let i=0;i<axes[0].length-1;i++)for(let j=0;j<axes[1].length-1;j++)for(let k=0;k<axes[2].length-1;k++){
  const q:Box=[axes[0][i],axes[1][j],axes[2][k],axes[0][i+1],axes[1][j+1],axes[2][k+1]]
  if(!boxes.some(b=>[0,1,2].every(d=>q[d]>=b[d]&&q[d+3]<=b[d+3])))cells.push(q)
 }
 return {bounds,cells}
}
function portion(c:Chord,z:number,above:boolean):Chord|null{
 const a=c.a[2],b=c.b[2],inside=(x:number)=>above?x>=z:x<=z
 if(inside(a)&&inside(b))return c
 if(!inside(a)&&!inside(b))return null
 const p=lerp(c.a,c.b,(z-a)/(b-a));return inside(a)?{...c,b:p}:{...c,a:p}
}
function coverGeometry(source:Source,l:Layout,paths:readonly BarGeometry[]){
 const {bounds,cells}=voidCells(source.concreteBoxes.map(b=>b.box)),rows=paths.map(b=>{
  const head=source.heads.find(h=>h.id===b.bar.headId),r=b.bar.diameterMm/2,g=groupLookup(l,b.bar.groupId),m=g.settingXYZMm,shaftCut=head?.capZMm[0]??-Infinity
  let capMin=Infinity,capSingleMin=Infinity,capNominalMin=Infinity,capExtraMin=Infinity,shaftMin=Infinity
  for(const c of b.chords){
   // Shaft continues into its own cap; avoid a fictitious exposed seam plane.
   if(head){
    const radial=portion(c,shaftCut+r+40+m[2]+10+c.error,false)
    if(radial){
     const far=Math.max(Math.hypot(radial.a[0]-head.xy[0],radial.a[1]-head.xy[1]),Math.hypot(radial.b[0]-head.xy[0],radial.b[1]-head.xy[1]))
     const shaftRelative=head.id==='P37'?l.shaftSetting.radialMm+1:Math.hypot(m[0],m[1])
     shaftMin=Math.min(shaftMin,head.diameterMm/2-far-r-c.error-shaftRelative)
    }
   }
   const part=head?portion(c,shaftCut+r+40+m[2]+10+c.error,true):c
   if(part){
    const bb=pathBounds(part)
    if([0,1,2].some(i=>bb[i]<bounds[i]||bb[i+3]>bounds[i+3])){capMin=Math.min(capMin,-r);continue}
    const gapFor=(setting:V)=>{
     let d=Infinity
     for(const q of cells){if(boxGap(bb,q,setting)>=d)continue;d=Math.min(d,lineBox(part.a,part.b,expand(q,setting)))}
     return d-r-part.error
    }
    capMin=Math.min(capMin,gapFor(add(m,[10,10,10])))
    capExtraMin=Math.min(capExtraMin,gapFor(add(m,[11,11,11])))
    capSingleMin=Math.min(capSingleMin,gapFor(m))
    capNominalMin=Math.min(capNominalMin,gapFor([0,0,0]))
   }
  }
  return {id:b.bar.id,headId:b.bar.headId??null,capCoverNominalMm:Number.isFinite(capNominalMin)?capNominalMin:null,capCoverAfterRelativeSettingMm:Number.isFinite(capSingleMin)?capSingleMin:null,capCoverAfterIndependentFormSettingMm:Number.isFinite(capMin)?capMin:null,extraAdditiveFabrication1SensitivityMm:Number.isFinite(capExtraMin)?capExtraMin:null,shaftCoverAfterFixtureOrSettingMm:Number.isFinite(shaftMin)?shaftMin:null,cover40Challenge:Math.min(capMin,shaftMin)>=40-EPS}
 })
 const enlarged=l.ring.barHeads.map(h=>{const d=h.diameterMm/2,b:Box=[h.xyMm[0]-d,h.xyMm[1]-d,h.zMm[0],h.xyMm[0]+d,h.xyMm[1]+d,h.zMm[1]],m=groupLookup(l,h.groupId).settingXYZMm;const min=(t:V)=>Math.min(...cells.map(q=>boxGap(b,q,t)));return {id:h.id,nominalMm:min([0,0,0]),afterRelativeMm:min(m),afterIndependentMm:min(add(m,[10,10,10])),extraAdditiveFabrication1SensitivityMm:min(add(m,[11,11,11]))}})
 return {scope:'40 mm geometric comparator; P37 shaft centering physical radial8 plus 1 fabrication; concrete union independent cage ±10 TOTAL actual stock placement including fabrication / form ±10; extra additive 1 shown separately; P30 historical ring held',rows,enlarged,allP37AndLocalCover40:rows.filter(r=>r.headId!=='P30').every(r=>r.cover40Challenge)&&enlarged.every(h=>h.afterIndependentMm>=40-EPS),actualCoverAccepted:false}
}
function insertionGeometry(source:Source,l:Layout,paths:readonly BarGeometry[]){
 const a=l.anchor,p=a.plateBoxXYZXYZMm,box:Box=[p[0],p[1],a.rodZMm[0],p[3],p[4],a.rodZMm[1]]
 const sweepEnvelopeBound=box.every((v,i)=>near(v,l.assembly.anchorInsertionSweptBoxXYZXYZMm[i]))
 const moduleLength=a.rodZMm[1]-a.rodZMm[0],initialBottomZ=20,initialTopZ=initialBottomZ+moduleLength,raiseMm=initialBottomZ-a.rodZMm[0]
 const aboveGradeSweep:Box=[box[0],box[1],0,box[3],box[4],initialTopZ]
 const roomSetting=add(groupLookup(l,a.groupId).settingXYZMm,[10,10,10])
 const roomSweepClashes=source.roomStock.filter(o=>rectOverlap(o.rect,rectExpand(plan(aboveGradeSweep),roomSetting))>EPS).map(o=>o.id)
 const ceilingReserveMm=source.groundCeilingTrialMm-initialTopZ-roomSetting[2]
 const shaft=l.assembly.removableShaftBoxXYZXYZMm,shaftRoomClashes=source.roomStock.filter(o=>rectOverlap(o.rect,rectExpand(plan(shaft),roomSetting))>EPS).map(o=>o.id)
 const roomClearance=(r:Rect)=>Math.min(...source.roomStock.map(o=>Math.max(r[0]-o.rect[2]-roomSetting[0],o.rect[0]-r[2]-roomSetting[0],r[1]-o.rect[3]-roomSetting[1],o.rect[1]-r[3]-roomSetting[1])))
 const occupiedSweepMinAfterOpposingMm=roomClearance(plan(aboveGradeSweep)),shaftMinAfterOpposingMm=roomClearance(plan(shaft))
 const shaftFit=!shaftRoomClashes.length&&shaft[2]===0&&shaft[5]+roomSetting[2]<=source.groundCeilingTrialMm&&distanceRectSetting(plan(shaft),around(a.axisXYMm,a.rodDiameterMm),roomSetting)>=0
 const rows=paths.map(bar=>({barId:bar.bar.id,afterIndependentSettingMm:stockClear(bar,box,relative(l,bar.bar.groupId,a.groupId))}))
 const heads=l.ring.barHeads.map(h=>{const r=h.diameterMm/2,b:Box=[h.xyMm[0]-r,h.xyMm[1]-r,h.zMm[0],h.xyMm[0]+r,h.xyMm[1]+r,h.zMm[1]];return {headId:h.id,afterIndependentSettingMm:boxGap(b,box,relative(l,h.groupId,a.groupId))}})
 return {scope:'straight DOWN first-fix module swept plate rectangle before concrete/former close-out; actual lifting/picking/handling held',box,sweepEnvelopeBound,aboveGradeSweep,initialBottomZ,initialTopZ,raiseMm,ceilingReserveMm,roomSweepClashes,occupiedSweepMinAfterOpposingMm,shaft,shaftRoomClashes,shaftMinAfterOpposingMm,shaftFit,installedRenewalProved:false,rows,heads,clear:shaftFit&&sweepEnvelopeBound&&ceilingReserveMm>=0&&!roomSweepClashes.length&&rows.every(r=>r.afterIndependentSettingMm>=-EPS)&&heads.every(r=>r.afterIndependentSettingMm>EPS),actualInstallationAccepted:false}
}
function selfClear(p:BarGeometry):number|null{
 // For a C1 centreline with bounded curvature 1/Rmin, an arc-length
 // neighbourhood <= pi*Rmin cannot reverse on itself (Schur chord
 // comparison); adjacent tube sweeps are one material, not two bars.
 // Beyond that neighbourhood (both directions for a loop), solve the
 // constrained pair distance across the actual arc-length parameters.
 if(!p.c1)return null
 const R=p.minBendRadiusMm
 if(R===null)return null // C1 chain of straight segments is one straight line
 const local=Math.PI*R,starts:number[]=[];let total=0,best=Infinity
 for(const c of p.chords){starts.push(total);total+=c.arcLengthMm!}
 for(let i=0;i<p.chords.length;i++)for(let j=i+1;j<p.chords.length;j++){
  const a=p.chords[i],b=p.chords[j],delta=starts[j]-starts[i],al=a.arcLengthMm!,bl=b.arcLengthMm!
  let domain=clipHalf([[0,0],[1,0],[1,1],[0,1]],delta-local,-al,bl)
  if(p.closed)domain=clipHalf(domain,total-local-delta,al,-bl)
  if(!domain.length||boxGap(pathBounds(a),pathBounds(b))-a.error-b.error>=best)continue
  best=Math.min(best,linePair(a,b,[0,0,0],domain)-a.error-b.error)
 }
 return Number.isFinite(best)?best-p.bar.diameterMm:null
}
function rejectedControls(source:Source,l:Layout,paths:readonly BarGeometry[]){
 const a=l.anchor,straight=paths.filter(p=>p.bar.headId==='P37'&&p.bar.kind==='starter'&&l.ring.offsetIndices.includes(p.bar.index!)).map(p=>{
  const start=p.bar.segments[0].a,end=p.bar.segments[p.bar.segments.length-1].b
  const b=discretise({...p.bar,segments:[{kind:'line',a:start,b:[start[0],start[1],end[2]]}]})
  return {id:p.bar.id,straightPlateAfterIndependentMm:stockClear(b,a.plateBoxXYZXYZMm,relative(l,b.bar.groupId,a.groupId)),straightDuctCoverAfterIndependentMm:Math.min(stockClear(b,a.upperDuctBoxXYZXYZMm,relative(l,b.bar.groupId,a.ductGroupId)),stockClear(b,a.lowerDuctBoxXYZXYZMm,relative(l,b.bar.groupId,a.ductGroupId)))}
 })
 const oldPlate=around(a.axisXYMm,130),oldSweep:Rect=[plan(a.plateBoxXYZXYZMm)[0],oldPlate[1],plan(a.plateBoxXYZXYZMm)[2],oldPlate[3]],oldClashes=source.roomStock.filter(o=>rectOverlap(o.rect,rectExpand(oldSweep,[20,20,20]))>EPS).map(o=>o.id)
 return {newRadiusWithoutDogleg:straight,straightLocalRejected:straight.some(p=>p.straightPlateAfterIndependentMm<0||p.straightDuctCoverAfterIndependentMm<40),old90By130OccupiedSweepClashes:oldClashes,oldSoleCoJigDoesNotResolveChordOrDevelopment:{oldChord:source.previousAnchor.oldChord,actualDevelopmentAccepted:false},previousIndependentFit:source.previousAnchor.oldIndependentFit}
}
function closureGeometry(l:Layout){
 const s=l.assembly.closure
 const rows=l.bars.filter(b=>b.kind==='hoop').map(b=>{
  const splitY=s.hoopSplitPlaneY
  const intersections=b.segments.flatMap(p=>p.kind==='line'&&(p.a[1]-splitY)*(p.b[1]-splitY)<0?[lerp(p.a,p.b,(splitY-p.a[1])/(p.b[1]-p.a[1]))]:[])
  return {id:b.id,splitY,intersections,twoStraightSeamLocations:intersections.length===2}
 })
 return {rows,geometricSeamsLocated:rows.length>0&&rows.every(r=>r.twoStraightSeamLocations),actualWeldAndClosureAccepted:false}
}
export interface CageReceipt {stage:string;method:string;settingsDigest:string;resultDigest:string;evidence:'comparison-only'}
const receipt=(stage:string,settings:unknown,result:unknown):CageReceipt=>({stage,method,settingsDigest:digest({method,settings}),resultDigest:digest(result),evidence:'comparison-only'})
export function compileAnchorCage(source:Source,input:unknown,previous:readonly CageReceipt[]=[]){
 const candidate=validate(source,input),l=candidate.layout,paths=l.bars.map(discretise),anchor=anchorGeometry(source,l),starter=starterGeometry(source,l,paths),stock=stockGeometry(l,paths),cover=coverGeometry(source,l,paths),insertion=insertionGeometry(source,l,paths),controls=rejectedControls(source,l,paths),closure=closureGeometry(l)
 const barPaths=paths.map(p=>({id:p.bar.id,kind:p.bar.kind,closed:p.closed,c1:p.c1,chordCount:p.chords.length,sagittaBoundMm:Math.max(...p.chords.map(c=>c.error)),lengthMm:p.lengthMm,minBendRadiusMm:p.minBendRadiusMm,nonlocalSelfClearanceMm:selfClear(p),localConnectedNeighbourhoodMm:p.minBendRadiusMm===null?null:Math.PI*p.minBendRadiusMm}))
 const loopGeometry=barPaths.filter(b=>['hoop','chord','trimmer','link'].includes(b.kind)).every(b=>b.closed&&b.c1)
 const selfClearGeometry=barPaths.every(p=>p.c1&&(p.nonlocalSelfClearanceMm===null||p.nonlocalSelfClearanceMm>=-EPS))
 const geometry={allPathC1:barPaths.every(p=>p.c1),selfClearGeometry,loopGeometry,allStarterContinuations:starter.allContinuations,localGeometryComparison:anchor.captureGeometry&&anchor.ductGeometry&&stock.allCreatedStockClear&&starter.allContinuations&&loopGeometry&&cover.allP37AndLocalCover40&&stock.ductCover40Comparison&&insertion.clear&&selfClearGeometry&&closure.geometricSeamsLocated,actualInstalledCageAccepted:false}
 const receipts=[receipt('anchor-module',{anchor:l.anchor,groups:l.groups.filter(g=>[l.anchor.groupId,l.anchor.ductGroupId].includes(g.id)),sourceAxis:source.axisXYMm,sourceCaps:source.capBoxes,roomStock:source.roomStock,ground:source.ground,previousRodTopZMm:source.previousRodTopZMm,previousCapUnionVolumeM3:source.previousCapUnionVolumeM3},anchor),receipt('starter-continuation',{bars:l.bars.filter(b=>b.kind==='starter'),ring:l.ring,heads:source.heads,historic:source.historicalRing},starter),
  receipt('bar-paths',l.bars,barPaths),receipt('finite-stock',{anchor:l.anchor,bars:l.bars,groups:l.groups,heads:l.ring.barHeads},stock),receipt('cover',{bars:l.bars,groups:l.groups,boxes:source.concreteBoxes,heads:source.heads,enlargedHeads:l.ring.barHeads,shaftSetting:l.shaftSetting},cover),receipt('first-fix-sweep',{assembly:l.assembly,anchor:l.anchor,bars:l.bars,groups:l.groups,heads:l.ring.barHeads,roomStock:source.roomStock,ceiling:source.groundCeilingTrialMm},insertion),
  receipt('rejected-controls',{anchor:l.anchor,ring:l.ring,starterBars:l.bars.filter(b=>b.kind==='starter'&&b.headId==='P37'&&l.ring.offsetIndices.includes(b.index!)),groups:l.groups,prior:source.previousAnchor,room:source.roomStock},controls),receipt('closure',{bars:l.bars,assembly:l.assembly},closure),receipt('unrelated-gravity',source.unrelatedGravityReceipt,source.unrelatedGravityReceipt),receipt('unchanged-upper-web',source.upperWebReceipt,source.upperWebReceipt)]
 return {schema:'str-court-east-anchor-cage-replay/1',source,candidate,revision:anchorCageCandidateIdentity(candidate),checks:{anchor,starter,stock,cover,barPaths,insertion,controls,closure,geometry},receipts,previousEvidence:previous.map(p=>{const q=receipts.find(r=>r.stage===p.stage);return {stage:p.stage,state:q&&digest(q)===digest(p)?'retained':'withdrawn',previousResultDigest:p.resultDigest,currentResultDigest:q?.resultDigest??null}}),
  diagnostics:[...(!stock.allCreatedStockClear?['PHYSICAL_STOCK_CLEARANCE_COMPARISON_FAILED']:[]),...(!cover.allP37AndLocalCover40?['COVER_40_GEOMETRIC_CHALLENGE_FAILED']:[]),...(!geometry.localGeometryComparison?['LOCAL_GEOMETRY_COMPARISON_HELD']:[]),'EXACT_ACTUAL_CAGE_AND_ANCHORAGE_RESISTANCE_HELD','UPPER_KEYED_FLANGE_TENSION_ONLY_FULL_SIGNED_TIE_NOT_ACCEPTED','SIGNED_LOWER_PATH_AND_SITE_RESISTANCE_HELD'],holds:[...source.sourceHolds,...l.holds],evidence:{comparisonOnly:true,structuralAdequacyAccepted:false,wholeCageAccepted:false,signedTieAccepted:false,constructionReady:false}}
}

/** Certified finite path comparisons under declared relative cuboidal translation. */
export const barPairClearance=(a:Bar,b:Bar,m:V)=>pairClear(discretise(a),discretise(b),m)
export const barStockClearance=(a:Bar,b:Box,m:V)=>stockClear(discretise(a),b,m)
