import {sha256SemanticFingerprint as digest,stableJsonStringify} from '../core/identity.js'
import type {XY,Rect,Box} from './structural-court-east-restraint.js'
interface Load {forceKn:number;atXYMm:XY}
interface Piece extends Load {id:string;rect:Rect}
interface NativeRoute extends Load {pieceId:string;receiverId:string;kind:string}
interface InternalRoute extends Load {kind:'native-floor-part'|'native-direct-remainder';receiverIds:readonly string[];extentMm:XY}
interface InternalWall {id:string;alongAxis:0|1;extentMm:XY;coreMm:XY;faceFinishMm:XY;lineKnM:number;normalCentroidMm:number;heightBudgetMm:number;grossPermanentKn:number;grossCentroidXYMm:XY;routes:readonly InternalRoute[]}
type Id='west'|'east'|'south'|'north'
interface Seat {id:Id;kind:'steel'|'plank'|'direct-wall-trial';supportId:string;box:Box}
interface Plate {id:string;box:Box}
interface Envelope {id:string;rectXYXYMm:Rect;heightBudgetMm:number;weightKnM3:number;forceKn:number;firstMomentsKnm:XY;pieces:readonly Piece[];routes:readonly NativeRoute[];otherEnvelopeOwnedCells:readonly {wallId:string;id:string;rect:Rect;forceKn:number}[]}
export interface JoinedBaseSource {
 schema:'str-court-east-joined-base-source/1';basis:{caseDigest:string;[k:string]:unknown};localDomain:Rect
 envelope:Envelope;eastEnvelope:Envelope
 internalWalls:readonly InternalWall[]
 support:{portalContactRect:Rect;portalTopZMm:number;padRect:Rect;padTopZMm:number;padBottomZMm:number;wallId:string;wallRect:Rect;wallOpeningRangesMm:readonly XY[];wallTopTrialZMm:number;wallTopBasis:string;hostRect:Rect;plankZMm:XY;firstFflMm:number;groundCeilingMm:number;camberAndSettingMm:number}
 floorStock:readonly {id:string;kind:'unit'|'closure';rect:Rect}[]
 previousComparison:{revision:string;identity:string;opening:Rect;trough:Rect;cleat:Box;oldBridge:unknown;unchangedTieReceiverReceipt:unknown}
 control:{id:string;rect:Rect;kind:string;permanentKn:number};nativeGravityIdentity:string
}
export interface JoinedBaseCandidate {
 schema:'str-court-east-joined-base-case/1';units:'mm';datum:'native /10 ground FFL';id:'portal-court/east/joined-upper-base'
 sourceIdentity:string;previousComparisonIdentity:string;relativeSettingMm:10
 main:Plate;stem:Plate;seats:readonly Seat[]
}
const method='str-court-east-joined-base/1',EPS=1e-7
const near=(a:number,b:number)=>Math.abs(a-b)<EPS
const finite=(a:unknown,n:number):a is number[]=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
const isRect=(r:unknown):r is Rect=>finite(r,4)&&r[2]>r[0]&&r[3]>r[1]
const isBox=(b:unknown):b is Box=>finite(b,6)&&b[3]>b[0]&&b[4]>b[1]&&b[5]>b[2]
const isRange=(r:unknown):r is XY=>finite(r,2)&&r[1]>r[0]
const plan=(b:Box):Rect=>[b[0],b[1],b[3],b[4]]
const intersect=(a:Rect,b:Rect):Rect|null=>{const r:Rect=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];return isRect(r)?r:null}
const area=(r:Rect|null)=>r?(r[2]-r[0])*(r[3]-r[1]):0
const center=(r:Rect):XY=>[(r[0]+r[2])/2,(r[1]+r[3])/2]
const gap=(a:Rect,b:Rect)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
const margin=(o:Rect,i:Rect)=>Math.min(i[0]-o[0],i[1]-o[1],o[2]-i[2],o[3]-i[3])
const width=(r:Rect,a:0|1)=>r[a+2]-r[a]
const wallRect=(w:InternalWall):Rect=>w.alongAxis===0?[w.extentMm[0],w.coreMm[0],w.extentMm[1],w.coreMm[1]]:[w.coreMm[0],w.extentMm[0],w.coreMm[1],w.extentMm[1]]
const sameZ=(a:Box,b:Box)=>near(a[2],b[2])&&near(a[5],b[5])
const exact=(o:unknown,k:readonly string[])=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))
const sha=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const cut=(r:Rect,a:0|1,lo:number,hi:number):Rect=>a===0?[lo,r[1],hi,r[3]]:[r[0],lo,r[2],hi]
/** Disjoint exact rectangular partition clipped to union; never double-count overlapped plate plans. */
function clips(r:Rect,plans:readonly Rect[],outside=false) {
 const xs=[...new Set([r[0],r[2],...plans.flatMap(p=>[p[0],p[2]]).filter(x=>x>r[0]&&x<r[2])])].sort((a,b)=>a-b),ys=[...new Set([r[1],r[3],...plans.flatMap(p=>[p[1],p[3]]).filter(y=>y>r[1]&&y<r[3])])].sort((a,b)=>a-b)
 return xs.slice(0,-1).flatMap((x,i)=>ys.slice(0,-1).flatMap((y,j)=>{const q:Rect=[x,y,xs[i+1],ys[j+1]];return plans.some(p=>margin(p,q)>=0)!==outside?[q]:[]}))
}
const overlapUnion=(r:Rect,p:readonly Rect[])=>clips(r,p).reduce((x,q)=>x+area(q),0)
const sum=(loads:readonly Load[])=>{
 const forceKn=loads.reduce((a,l)=>a+l.forceKn,0),firstMomentsKnm:XY=[loads.reduce((a,l)=>a+l.forceKn*l.atXYMm[0]/1000,0),loads.reduce((a,l)=>a+l.forceKn*l.atXYMm[1]/1000,0)]
 return {forceKn,firstMomentsKnm,atXYMm:forceKn>EPS?[firstMomentsKnm[0]*1000/forceKn,firstMomentsKnm[1]*1000/forceKn] as XY:null}
}
type Total=ReturnType<typeof sum>
const subtract=(a:Total,b:Total):Total=>{const forceKn=a.forceKn-b.forceKn,firstMomentsKnm:XY=[a.firstMomentsKnm[0]-b.firstMomentsKnm[0],a.firstMomentsKnm[1]-b.firstMomentsKnm[1]];return {forceKn,firstMomentsKnm,atXYMm:forceKn>EPS?[firstMomentsKnm[0]*1000/forceKn,firstMomentsKnm[1]*1000/forceKn]:null}}
const aggregate=(totals:readonly Total[])=>sum(totals.flatMap(t=>t.atXYMm?[{forceKn:t.forceKn,atXYMm:t.atXYMm}]:[]))
const balanced=(t:Total)=>near(t.forceKn,0)&&t.firstMomentsKnm.every(v=>near(v,0))
export const joinedBaseSourceIdentity=(s:JoinedBaseSource)=>digest(s)
export const joinedBaseCandidateIdentity=(c:JoinedBaseCandidate)=>digest(c)
export function admitJoinedBase(input:unknown):JoinedBaseCandidate {
 if(!exact(input,['schema','units','datum','id','sourceIdentity','previousComparisonIdentity','relativeSettingMm','main','stem','seats']))throw new TypeError('Expected exact joined-base schema')
 const c=input as JoinedBaseCandidate
 if(c.schema!=='str-court-east-joined-base-case/1'||c.units!=='mm'||c.datum!=='native /10 ground FFL'||c.id!=='portal-court/east/joined-upper-base'||!sha(c.sourceIdentity)||!sha(c.previousComparisonIdentity)||c.relativeSettingMm!==10
  ||!exact(c.main,['id','box'])||c.main.id!=='court-north-arm'||!isBox(c.main.box)||!exact(c.stem,['id','box'])||c.stem.id!=='joined-divider-rear-east-stem'||!isBox(c.stem.box)
  ||!Array.isArray(c.seats)||c.seats.length!==4||c.seats.map(s=>s.id).join(',')!=='west,east,south,north')throw new TypeError('Invalid joined-base object')
 const expected=[['steel','portal-court/east'],['plank','east-gallery-north/P1'],['direct-wall-trial','loggia-east-weather'],['direct-wall-trial','loggia-east-weather']]
 c.seats.forEach((s,i)=>{if(!exact(s,['id','kind','supportId','box'])||!isBox(s.box)||s.kind!==expected[i][0]||s.supportId!==expected[i][1])throw new TypeError('Invalid finite seat')})
 return structuredClone(c)
}
export function editJoinedBaseStem(input:unknown,edit:unknown) {
 const c=admitJoinedBase(input)
 if(!exact(edit,['schema','units','baseRevision','objectId','box']))throw new TypeError('Invalid joined-base edit')
 const e=edit as {schema:string;units:string;baseRevision:string;objectId:string;box:Box}
 if(e.schema!=='str-court-east-joined-base-stem-edit/1'||e.units!=='mm'||e.baseRevision!==joinedBaseCandidateIdentity(c)||e.objectId!==c.stem.id)throw new Error('Stale or unlocated joined-base edit')
 return admitJoinedBase({...c,stem:{...c.stem,box:e.box}})
}
function validateSource(s:JoinedBaseSource,c:JoinedBaseCandidate) {
 stableJsonStringify(s)
 if(s.schema!=='str-court-east-joined-base-source/1'||joinedBaseSourceIdentity(s)!==c.sourceIdentity||s.previousComparison.identity!==c.previousComparisonIdentity)throw new Error('Stale native joined-base source or previous comparison')
 if(!sha(s.basis.caseDigest)||!sha(s.previousComparison.revision)||!sha(s.nativeGravityIdentity)||!isRect(s.localDomain)||!isRect(s.envelope.rectXYXYMm)||s.envelope.id!=='court-north'||!Number.isFinite(s.envelope.weightKnM3)||s.envelope.weightKnM3<=0||!Number.isFinite(s.envelope.heightBudgetMm)||s.envelope.heightBudgetMm<=0||s.control.id!=='east-gallery/P4')throw new Error('Invalid source identity or native envelope')
 if(!s.internalWalls.some(w=>w.id==='rear-divider')||!s.internalWalls.some(w=>w.id==='rear-east')||s.support.wallId!=='loggia-east-weather'||!s.floorStock.some(w=>w.id==='east-gallery-north/P1')||!s.floorStock.some(w=>w.id==='over-loggia/P1')||!s.floorStock.some(w=>w.id==='north-east/P1'))throw new Error('Missing source wall or stock')
 if(![s.support.portalContactRect,s.support.padRect,s.support.wallRect,s.support.hostRect,s.previousComparison.opening,s.previousComparison.trough,s.control.rect,...s.floorStock.map(f=>f.rect),...s.envelope.otherEnvelopeOwnedCells.map(p=>p.rect)].every(isRect)||!isBox(s.previousComparison.cleat)||!isRange(s.support.plankZMm)||!Array.isArray(s.support.wallOpeningRangesMm)||!s.support.wallOpeningRangesMm.every(isRange)||!s.support.wallTopBasis)throw new Error('Invalid source geometry')
 if(new Set(s.floorStock.map(p=>p.id)).size!==s.floorStock.length||new Set(s.internalWalls.map(p=>p.id)).size!==s.internalWalls.length)throw new Error('Missing or duplicate source origins')
 for(const env of [s.envelope,s.eastEnvelope]) {
 if(!['court-north','court-east'].includes(env.id)||!isRect(env.rectXYXYMm)||env.heightBudgetMm<=0||env.weightKnM3<=0||!finite(env.firstMomentsKnm,2)||env.pieces.length===0||env.pieces.length!==env.routes.length||new Set(env.pieces.map(p=>p.id)).size!==env.pieces.length||new Set(env.routes.map(p=>p.pieceId)).size!==env.routes.length)throw new Error('Missing or duplicate enclosure origins')
 for(const p of env.pieces) {
  const route=env.routes.find(r=>r.pieceId===p.id)
  if(!isRect(p.rect)||!finite(p.atXYMm,2)||!Number.isFinite(p.forceKn)||p.forceKn<0||!route||!route.receiverId||!near(route.forceKn,p.forceKn)||!route.atXYMm.every((x,i)=>near(x,p.atXYMm[i])))throw new Error('Unlocated or altered native envelope route')
 }
 const t=sum(env.pieces)
 if(!near(t.forceKn,env.forceKn)||!t.firstMomentsKnm.every((v,i)=>near(v,env.firstMomentsKnm[i])))throw new Error('Unbalanced native envelope origins')
 }
 for(const w of s.internalWalls) {
  if(!w.id||![0,1].includes(w.alongAxis)||!isRange(w.extentMm)||!isRange(w.coreMm)||!Number.isFinite(w.lineKnM)||w.lineKnM<=0||!Number.isFinite(w.normalCentroidMm)||!finite(w.grossCentroidXYMm,2)||!w.routes.length)throw new Error('Invalid native internal wall')
  const sorted=[...w.routes].sort((a,b)=>a.extentMm[0]-b.extentMm[0]);let cursor=w.extentMm[0]
  for(const route of sorted) {
   const q=wallRect(w),allocated=cut(q,w.alongAxis,route.extentMm[0],route.extentMm[1]),expected=[...center(allocated)];expected[1-w.alongAxis]=w.normalCentroidMm
   if(!isRange(route.extentMm)||!near(route.extentMm[0],cursor)||!near(route.forceKn,w.lineKnM*width(allocated,w.alongAxis)/1000)||!finite(route.atXYMm,2)||!route.atXYMm.every((v,i)=>near(v,expected[i])))throw new Error('Gapped/duplicated or unbalanced native internal route')
   cursor=route.extentMm[1]
  }
  const t=sum(w.routes)
  if(!near(cursor,w.extentMm[1])||!near(t.forceKn,w.grossPermanentKn)||!t.atXYMm?.every((v,i)=>near(v,w.grossCentroidXYMm[i])))throw new Error('Unbalanced native internal origin')
 }
}
interface Slice extends Load {wallId:string;originId:string;receiverIds:readonly string[];routeKind:string;rect:Rect}
function allocate(s:JoinedBaseSource,c:JoinedBaseCandidate) {
 const plans=[plan(c.main.box),plan(c.stem.box)],selected:Slice[]=[],retainedSlices:Slice[]=[],partialCore: {wallId:string;rect:Rect;coveredAreaMm2:number;fullAreaMm2:number}[]=[],wallRows:{id:string;source:Total;selected:Total;retained:Total;balance:Total}[]=[]
 const row=(id:string,t:Total)=>{const a=sum(selected.filter(x=>x.wallId===id)),retained=sum(retainedSlices.filter(x=>x.wallId===id));wallRows.push({id,source:t,selected:a,retained,balance:subtract(t,aggregate([a,retained]))})}
 for(const env of [s.envelope,s.eastEnvelope]) {
  for(const p of env.pieces) {
   const q=clips(p.rect,plans),a=q.reduce((x,r)=>x+area(r),0),r=env.routes.find(v=>v.pieceId===p.id)!
   const original={wallId:env.id,originId:p.id,receiverIds:[r.receiverId],routeKind:r.kind,rect:p.rect,forceKn:p.forceKn,atXYMm:p.atXYMm}
   if(!a){retainedSlices.push(original);continue}
   if(near(a,area(p.rect)))selected.push(original)
   else {
    const density=env.heightBudgetMm*env.weightKnM3/1e9
    // Partial profile cells cannot use a uniform weight/centroid interpolation.
    if(!near(p.forceKn,density*area(p.rect))||!p.atXYMm.every((v,i)=>near(v,center(p.rect)[i])))throw new Error('Cannot partially reallocate nonprismatic native envelope cell '+p.id)
    const slice=(rect:Rect)=>({...original,rect,forceKn:density*area(rect),atXYMm:center(rect)})
    selected.push(...q.map(slice))
    retainedSlices.push(...clips(p.rect,plans,true).map(slice))
   }
  }
  row(env.id,sum(env.pieces))
 }
 const unrelatedProjections:{id:string;projectedAreaMm2:number;kind:'internal-gross'|'envelope-owned'}[]=[]
 for(const w of s.internalWalls) {
  const q=wallRect(w)
  if(!['rear-divider','rear-east'].includes(w.id)) {
   const a=overlapUnion(q,plans);if(a>EPS)unrelatedProjections.push({id:w.id,projectedAreaMm2:a,kind:'internal-gross'})
   continue
  }
  const a=w.alongAxis
  for(const r of w.routes) {
   const cuts=[...new Set([r.extentMm[0],r.extentMm[1],...plans.flatMap(p=>[p[a],p[a+2]]).filter(v=>v>r.extentMm[0]&&v<r.extentMm[1])])].sort((x,y)=>x-y)
   cuts.slice(0,-1).forEach((lo,i)=>{
    const hi=cuts[i+1],rect=cut(q,a,lo,hi),covered=overlapUnion(rect,plans)
    const at:[number,number]=[...center(rect)];at[1-a]=w.normalCentroidMm
    const slice={wallId:w.id,originId:w.id+'/'+r.extentMm.join('..'),receiverIds:r.receiverIds,routeKind:r.kind,rect,forceKn:w.lineKnM*(hi-lo)/1000,atXYMm:at}
    if(covered<=EPS){retainedSlices.push(slice);return}
    if(!near(covered,area(rect))){partialCore.push({wallId:w.id,rect,coveredAreaMm2:covered,fullAreaMm2:area(rect)});retainedSlices.push(slice);return}
    selected.push(slice)
   })
  }
  row(w.id,sum(w.routes))
 }
 const other=s.envelope.otherEnvelopeOwnedCells.flatMap(p=>{const a=overlapUnion(p.rect,plans);return a>EPS?[{id:p.wallId,pieceId:p.id,areaMm2:a}]:[]})
 for(const id of [...new Set(other.map(x=>x.id))])unrelatedProjections.push({id,projectedAreaMm2:other.filter(x=>x.id===id).reduce((n,x)=>n+x.areaMm2,0),kind:'envelope-owned'})
 const keys=[...new Set(selected.map(x=>JSON.stringify([x.routeKind,x.receiverIds])))]
 const dueToPreviousReceivers=keys.map(key=>{const [routeKind,receiverIds]=JSON.parse(key);return {routeKind,receiverIds,selected:sum(selected.filter(x=>JSON.stringify([x.routeKind,x.receiverIds])===key)),retainedFromTheseFourRoots:sum(retainedSlices.filter(x=>JSON.stringify([x.routeKind,x.receiverIds])===key))}})
 const allOrigins=[...s.envelope.pieces.map(p=>({wallId:s.envelope.id,originId:p.id,load:p})),...s.eastEnvelope.pieces.map(p=>({wallId:s.eastEnvelope.id,originId:p.id,load:p})),...s.internalWalls.filter(w=>['rear-east','rear-divider'].includes(w.id)).flatMap(w=>w.routes.map(r=>({wallId:w.id,originId:w.id+'/'+r.extentMm.join('..'),load:r})))]
 const originConservation=allOrigins.map(o=>{const a=sum(selected.filter(p=>p.wallId===o.wallId&&p.originId===o.originId)),b=sum(retainedSlices.filter(p=>p.wallId===o.wallId&&p.originId===o.originId)),source=sum([o.load]);return {wallId:o.wallId,originId:o.originId,source,selected:a,retained:b,balance:subtract(source,aggregate([a,b]))}})
 const originFailures=originConservation.filter(o=>!balanced(o.balance))
 const a=selected.filter(p=>p.wallId==='rear-divider'),b=selected.filter(p=>p.wallId==='rear-east')
 const internalCoreProjectionOverlapMm2=a.reduce((n,p)=>n+b.reduce((m,q)=>m+area(intersect(p.rect,q.rect)),0),0)
 return {wallRows,selectedSlices:selected,retainedSlices,dueToPreviousReceivers,originConservationFailures:originFailures,originCount:allOrigins.length,selected:sum(selected),partialCore,unrelatedProjections,internalCoreProjectionOverlapMm2,internalGrossBasisPreserved:true,
  nativeOriginConservation:wallRows.every(w=>balanced(w.balance))&&!originFailures.length,physicalUnionMasonryQuantityAccepted:false,fullGravityRerunAccepted:false}
}
function geometry(s:JoinedBaseSource,c:JoinedBaseCandidate) {
 const m=plan(c.main.box),n=plan(c.stem.box),plans=[m,n],t=c.relativeSettingMm,unionAreaMm2=area(m)+area(n)-area(intersect(m,n))
 const mainStemOverlapAreaMm2=area(intersect(m,n)),mainStemContactAreaMm2=near(m[3],n[1])&&sameZ(c.main.box,c.stem.box)?Math.max(0,Math.min(m[2],n[2])-Math.max(m[0],n[0]))*(c.main.box[5]-c.main.box[2]):0
 const seatChecks=c.seats.map(v=>{
  const footprint=plan(v.box),axisXYMm=center(footprint),isDirect=v.kind==='direct-wall-trial'
  const support=v.kind==='steel'?s.support.portalContactRect:v.kind==='plank'?s.support.hostRect:s.support.wallRect
  const supportZ=v.kind==='steel'?s.support.portalTopZMm:v.kind==='plank'?s.support.plankZMm[1]:s.support.wallTopTrialZMm
  const marginMm=margin(support,footprint),cleatGapMm=gap(footprint,plan(s.previousComparison.cleat)),openingGapMm=gap(footprint,s.previousComparison.opening),troughGapMm=gap(footprint,s.previousComparison.trough)
  const stockGaps=isDirect?[...s.floorStock.map(f=>({id:f.id,gapMm:gap(footprint,f.rect),overlapAreaMm2:area(intersect(footprint,f.rect))})),{id:'portal-court/east/pad',gapMm:gap(footprint,s.support.padRect),overlapAreaMm2:area(intersect(footprint,s.support.padRect))},{id:'portal-court/east/steel',gapMm:gap(footprint,s.support.portalContactRect),overlapAreaMm2:area(intersect(footprint,s.support.portalContactRect))},{id:'previous-cleat',gapMm:gap(footprint,plan(s.previousComparison.cleat)),overlapAreaMm2:area(intersect(footprint,plan(s.previousComparison.cleat)))}].sort((a,b)=>a.gapMm-b.gapMm):[]
  const minStockGapMm=stockGaps.length?stockGaps[0].gapMm:null,clashes=stockGaps.filter(q=>q.overlapAreaMm2>EPS)
  const topContact=near(v.box[5],c.main.box[2])&&near(overlapUnion(footprint,plans),area(footprint))
  const bottomContact=near(v.box[2],supportZ)
  const wallOpeningOverlapIds=isDirect?s.support.wallOpeningRangesMm.flatMap((h,i)=>footprint[3]+t>h[0]&&footprint[1]-t<h[1]?[i]:[]):[]
  const relativeSettingGeometry=marginMm>=t&&!wallOpeningOverlapIds.length&&(!isDirect||minStockGapMm!==null&&minStockGapMm>=t)&&(isDirect||cleatGapMm>=t&&(v.kind==='steel'||openingGapMm>=t&&troughGapMm>=t))
  return {id:v.id,kind:v.kind,supportId:v.supportId,axisXYMm,footprint,planAreaMm2:area(footprint),supportPlanMarginMm:marginMm,remainingSupportMarginAfterRelativeSettingMm:marginMm-t,
   cleatGapMm,openingGapMm,troughGapMm,stockGaps,clashes,wallOpeningOverlapIds,minStockGapMm,relativeStockSettingSpareMm:minStockGapMm===null?null:minStockGapMm-t,opposing20MmSettingSpareMm:minStockGapMm===null?null:minStockGapMm-2*t,
   topContact,bottomContact,relativeSettingGeometry,finiteGeometry:topContact&&bottomContact&&relativeSettingGeometry&&!clashes.length,actualBedPressureAndStrengthAccepted:false}
 })
 const d=c.seats[2].box,e=c.seats[3].box,sp=plan(d),np=plan(e),directBlockContactAreaMm2=near(sp[3],np[1])&&sameZ(d,e)?Math.max(0,Math.min(sp[2],np[2])-Math.max(sp[0],np[0]))*(d[5]-d[2]):0
 const directUnionAreaMm2=area(sp)+area(np)-area(intersect(sp,np))
 const cleatVerticalClearanceMm=c.main.box[2]-s.previousComparison.cleat[5],panelVerticalClearanceAfterMovementMm=c.main.box[2]-s.support.plankZMm[1]-s.support.camberAndSettingMm-25
 const cn=s.envelope.rectXYXYMm,ce=s.eastEnvelope.rectXYXYMm
 const courtNorthNormalMarginMm=Math.min(cn[1]-m[1],m[3]-cn[3]),courtEastNormalMarginMm=Math.min(ce[0]-m[0],m[2]-ce[2])
 const courtNormalCoverage=courtNorthNormalMarginMm>=t&&courtEastNormalMarginMm>=t&&!!intersect(cn,m)&&!!intersect(ce,m)
 // Local stock was extracted only over this source domain. Reserve the whole relative shift.
 const domainContained=[...plans,...c.seats.map(v=>plan(v.box))].every(p=>margin(s.localDomain,p)>=t)
 const mainStemGeometry=mainStemOverlapAreaMm2===0&&mainStemContactAreaMm2>0&&sameZ(c.main.box,c.stem.box)
 const directBlockGeometry=area(intersect(sp,np))===0&&directBlockContactAreaMm2>0
 const seatOverlapAreaMm2=c.seats.reduce((v,a,i)=>v+c.seats.slice(i+1).reduce((n,b)=>n+area(intersect(plan(a.box),plan(b.box))),0),0)
 const divider=s.internalWalls.find(w=>w.id==='rear-divider')!,rear=s.internalWalls.find(w=>w.id==='rear-east')!,dividerNormalMarginMm=Math.min(divider.coreMm[0]-n[0],n[2]-divider.coreMm[1]),rearEastNormalMarginMm=Math.min(rear.coreMm[0]-n[1],n[3]-rear.coreMm[1])
 const northFootTopEdgeReserveMm=n[3]-np[3],upperBedReserveMm=s.support.firstFflMm-c.main.box[5]
 return {mainStemContactAreaMm2,mainStemOverlapAreaMm2,unionAreaMm2,plateUnionEnvelopeVolumeM3:unionAreaMm2*(c.main.box[5]-c.main.box[2])/1e9,directBlockContactAreaMm2,directUnionAreaMm2,directBlockEnvelopeVolumeM3:directUnionAreaMm2*(d[5]-d[2])/1e9,
  seatChecks,seatOverlapAreaMm2,courtNormalCoverage,courtNorthNormalMarginMm,courtEastNormalMarginMm,dividerNormalMarginMm,rearEastNormalMarginMm,northFootTopEdgeReserveMm,domainContained,mainStemGeometry,directBlockGeometry,cleatVerticalClearanceMm,panelVerticalClearanceAfterMovementMm,upperBedReserveMm,
  nominalGeometry:domainContained&&mainStemGeometry&&directBlockGeometry&&courtNormalCoverage&&dividerNormalMarginMm>=t&&rearEastNormalMarginMm>=t&&northFootTopEdgeReserveMm>=t&&!seatOverlapAreaMm2&&seatChecks.every(v=>v.finiteGeometry)&&cleatVerticalClearanceMm>=50&&panelVerticalClearanceAfterMovementMm>=0&&upperBedReserveMm>=10,
  wallTopTrialOnly:true,topCollectorAndFeetConnectionAccepted:false,opposingIndependentSettingAccepted:false}
}
function equilibrium(a:ReturnType<typeof allocate>,c:JoinedBaseCandidate) {
 const arm=aggregate(a.wallRows.filter(w=>w.id==='court-north'||w.id==='court-east').map(w=>w.selected)),stem=aggregate(a.wallRows.filter(w=>w.id==='rear-divider'||w.id==='rear-east').map(w=>w.selected))
 const axes=c.seats.map(s=>center(plan(s.box))),[w,e,s,n]=axes
 const finiteLaw=!!arm.atXYMm&&!!stem.atXYMm&&e[0]>w[0]&&n[1]>s[1]
 let reactions:{id:Id;forceKn:number;atXYMm:XY}[]=[]
 if(finiteLaw&&arm.atXYMm&&stem.atXYMm) {
  const re=(arm.firstMomentsKnm[0]*1000-arm.forceKn*w[0])/(e[0]-w[0]),rw=arm.forceKn-re,rn=(stem.firstMomentsKnm[1]*1000-stem.forceKn*s[1])/(n[1]-s[1]),rs=stem.forceKn-rn
  if(Math.abs(rs)>EPS)reactions=[{id:'west',forceKn:rw,atXYMm:[w[0],arm.atXYMm[1]]},{id:'east',forceKn:re,atXYMm:[e[0],arm.atXYMm[1]]},{id:'south',forceKn:rs,atXYMm:[(stem.firstMomentsKnm[0]*1000-rn*n[0])/rs,s[1]]},{id:'north',forceKn:rn,atXYMm:n}]
 }
 const result=sum(reactions),balance=subtract(a.selected,result)
 const contact=reactions.map(r=>{
  const rect=plan(c.seats.find(s=>s.id===r.id)!.box),centroid=center(rect),eccentricityXYMm:XY=[r.atXYMm[0]-centroid[0],r.atXYMm[1]-centroid[1]],kernIndex=6*(Math.abs(eccentricityXYMm[0])/width(rect,0)+Math.abs(eccentricityXYMm[1])/width(rect,1)),edgeMarginMm=Math.min(r.atXYMm[0]-rect[0],rect[2]-r.atXYMm[0],r.atXYMm[1]-rect[1],rect[3]-r.atXYMm[1])
  return {...r,centroid,eccentricityXYMm,kernIndex,fullFaceCompressionShortcutPass:r.forceKn>0&&kernIndex<=1,edgeMarginMm,edgeMarginAfterRelativeSettingMm:edgeMarginMm-c.relativeSettingMm,meanDemandMpa:1000*r.forceKn/area(rect),finitePositiveContact:r.forceKn>0&&edgeMarginMm>=c.relativeSettingMm,actualPressureDistributionAccepted:false}
 })
 return {method:'two explicitly partitioned equilibria; arm X split, both Y at actual arm resultant; stem Y split, north X at foot centre, south X solved from actual first moment; stiffness/sharing between four seats not determined',arm,stem,reactions,contact,result,balance,forceAndFirstMomentsBalanced:balanced(balance),finitePositiveContact:contact.length===4&&contact.every(r=>r.finitePositiveContact),fullFaceCompressionShortcutPass:contact.length===4&&contact.every(r=>r.fullFaceCompressionShortcutPass),actualStiffnessBearingAndCoupleResistanceAccepted:false}
}
export interface JoinedReceipt {stage:string;method:string;settingsDigest:string;resultDigest:string;evidence:'comparison-only'}
const receipt=(stage:string,settings:unknown,result:unknown):JoinedReceipt=>({stage,method,settingsDigest:digest({method,settings}),resultDigest:digest(result),evidence:'comparison-only'})
export function compileJoinedBase(source:JoinedBaseSource,input:unknown,previous:readonly JoinedReceipt[]=[]) {
 const candidate=admitJoinedBase(input);validateSource(source,candidate)
 const allocation=allocate(source,candidate),g=geometry(source,candidate),e=equilibrium(allocation,candidate),control=source.control
 const envelopeRows=allocation.wallRows.filter(w=>['court-north','court-east'].includes(w.id)),internalRows=allocation.wallRows.filter(w=>['rear-east','rear-divider'].includes(w.id))
 const receipts=[receipt('enclosure-reallocation',{source:source.envelope,east:source.eastEnvelope,main:candidate.main,selected:allocation.selectedSlices.filter(w=>['court-north','court-east'].includes(w.wallId))},envelopeRows),
  receipt('internal-reallocation',{source:source.internalWalls,stem:candidate.stem,main:candidate.main},internalRows),receipt('finite-stock',{support:source.support,stock:source.floorStock,previous:source.previousComparison,candidate},g),
  receipt('four-seat-comparison',{allocation:candidate,source:joinedBaseSourceIdentity(source),ledger:allocation.selected},e),
  receipt('unrelated-source-unit',control,control),receipt('previous-tie-receiver-comparison',source.previousComparison.unchangedTieReceiverReceipt,source.previousComparison.unchangedTieReceiverReceipt)]
 const previousEvidence=previous.map(p=>{const q=receipts.find(r=>r.stage===p.stage);return {stage:p.stage,state:q&&digest(q)===digest(p)?'retained':'withdrawn',previousResultDigest:p.resultDigest,currentResultDigest:q?.resultDigest??null}})
 const diagnostics=['JOINED_BASE_COMPARISON_ONLY','NATIVE_FULL_GRAVITY_LEDGER_NOT_REISSUED','WALL_TOP_BED_AND_COLLECTOR_STIFFNESS_UNQUALIFIED','SOURCE_INTERNAL_GROSS_PHYSICAL_OVERLAP_NOT_DEDUCTED','FULL_SIGNED_ENVELOPE_AND_PRODUCT_RESISTANCE_HELD',...(g.nominalGeometry?[]:['JOINED_BASE_GEOMETRY_FAILED']),...(allocation.partialCore.length?['PARTIAL_INTERNAL_CORE_NOT_REALLOCATED']:[]),...(allocation.unrelatedProjections.length?['ADJACENT_SOURCE_STOCK_NOT_REALLOCATED']:[]),...(!e.fullFaceCompressionShortcutPass?['FULL_FACE_COMPRESSION_SHORTCUT_FAILED']:[]),...(!e.finitePositiveContact||!e.forceAndFirstMomentsBalanced?['FINITE_EQUILIBRIUM_COMPARISON_FAILED']:[])]
 return {schema:'str-court-east-joined-base-replay/1',source,candidate,revision:joinedBaseCandidateIdentity(candidate),checks:{geometry:g,allocation,equilibrium:e,control},receipts,previousEvidence,diagnostics,evidence:{comparisonOnly:true,sourceLedgerIdentityWithdrawnForCandidate:source.nativeGravityIdentity,nominalGeometryAndReallocationComparison:g.nominalGeometry&&allocation.nativeOriginConservation&&!allocation.partialCore.length&&!allocation.unrelatedProjections.length&&e.forceAndFirstMomentsBalanced&&e.finitePositiveContact,actualStructuralAdequacyAccepted:false,actualPhysicalMasonryOwnershipAccepted:false,constructionRelease:false}}
}
