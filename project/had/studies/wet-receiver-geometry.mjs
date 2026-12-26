// Source-plan screen only: no actual fitting, foundations or load transfer.
import assert from 'node:assert/strict'
import { tubeBoxGap } from './wet-terminal-assembly.mjs'
export const settings={mast:[12125,5982,200,650],setting:10,reserve:15,operatorWidth:650}
const proj=p=>[p[0],p[1],0], box=r=>[r[0],r[1],-1,r[2],r[3],2], plan=b=>[b[0],b[1],b[3],b[4]]
const x1=r=>r[0]+r[2], y1=r=>r[1]+r[3]
const gap=(a,b)=>{const x=Math.max(a[0]-x1(b),b[0]-x1(a)),y=Math.max(a[1]-y1(b),b[1]-y1(a));return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)}
const expand=(r,k)=>[r[0]-k,r[1]-k,r[2]+2*k,r[3]+2*k]
const valid=r=>r?.length===4&&r.every(Number.isFinite)&&r[2]>0&&r[3]>0
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
const corners=r=>[[r[0],r[1]],[x1(r),r[1]],[x1(r),y1(r)],[r[0],y1(r)]]
function hull(points){const ps=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=rows=>{const h=[];for(const p of rows){while(h.length>=2&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}return h.slice(0,-1)};return [...half(ps),...half(ps.slice().reverse())]}
export function optimisticBearingHull(feet,loads,inset=0){
 assert(feet.length&&loads.length&&inset>=0);const rs=feet.map(r=>[r[0]+inset,r[1]+inset,r[2]-2*inset,r[3]-2*inset]);assert(rs.every(valid),'inset consumes footprint')
 const polygon=hull(rs.flatMap(corners));assert(polygon.length>=3)
 const margins=loads.map(p=>Math.min(...polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length];return cross(a,b,p)/Math.hypot(b[0]-a[0],b[1]-a[1])})))
 return {inset,polygon,margins,minimum:Math.min(...margins),allInside:margins.every(m=>m>0),scope:'Optimistic reaction polygon only; actual finite bearing and load transfer held.'}
}
export function compareWetReceiverGeometry(binding,s=settings){
 const d=binding.sourceReceipt,r=d.renewalInput,p=d.source.protectedPlan,g=binding.geometry,loads=r.terminal.centres,set=s.setting,reserve=s.reserve
 assert.equal(d.schema,'had-wet-terminal-result/1');assert.equal(d.physicalAcceptance,false);assert(valid(s.mast)&&set>=0&&reserve>0&&s.operatorWidth>=600)
 assert.equal(loads.length,4);assert.equal(d.utilityRemoval.stages.length,4)
 const chute=g.receiver.terminal.grossPlan,common=g.wallSupport.fullX[1],railSouth=g.receiver.terminal.support.railInnerFacesY[0],release=g.receiver.maintenance.supportRelease
 const checks=g.reentryChecks;assert.equal(checks.length,74);assert(valid(chute)&&Number.isFinite(common)&&Number.isFinite(railSouth))
 const platform=checks.find(c=>c.id==='E-fixed-service-platform-1');assert(platform,'missing fixed platform reentry')
 const rect=c=>[c.axesXYZMm[0][0],c.axesXYZMm[1][0],c.axesXYZMm[0][1]-c.axesXYZMm[0][0],c.axesXYZMm[1][1]-c.axesXYZMm[1][0]]
 const tubes=[...d.fan.lower.routes,...d.fan.exterior.routes].map((t,i)=>({id:`${i<4?'lower':'upper'}:${t.id}`,points:t.pointsMm,radius:t.radiusMm+t.sagittaMm}))
 const retained=d.source.retained.paths.map(t=>({id:t.id,points:t.pointsMm,radius:t.radiusWithSupportsMm}))
 const fixed={dock:p.dock,heatPump:p.heatPump,D2:p.eastReceiver,spill:p.eastSpill,foul:d.source.foulStack,cartridge:chute,gallery:g.galleryPlan,stage:p.utilityStage,platform:rect(platform)}
 const tubeGap=(t,m)=>tubeBoxGap(t.points.map(proj),box(m),t.radius)
 function check(m,hp=p.heatPump){
  assert(valid(m)&&valid(hp));const planMargins=Object.fromEntries(Object.entries({...fixed,heatPump:hp}).map(([k,b])=>[k,gap(expand(m,set),expand(b,set))]));planMargins.weather=m[0]-r.weatherFaceX-set
  const conditionalCommonSupportMargin=m[0]-common-2*set
  const routeRadialSettingMargins=Object.fromEntries(tubes.map(t=>[t.id,tubeGap(t,m)-set]))
  const routeMargins=Object.fromEntries(tubes.map(t=>[t.id,tubeGap(t,expand(m,set))]))
  const retainedPathMargins=Object.fromEntries(retained.map(t=>[t.id,tubeGap(t,expand(m,set))]))
  const retainedBoxMargins=Object.fromEntries(d.source.retained.boxes.map(b=>[b.id,gap(expand(m,set),expand(plan(b.boxMm),set))]))
  const sweepMargins=Object.fromEntries(d.utilityRemoval.stages.map(t=>[t.id,gap(expand(m,set),plan(t.box))]))
  const pedestrianAndDryMargins=[...r.walkwayRects,...r.dryRects].map(b=>gap(expand(m,set),expand(b,set)))
  // A positive separating projected axis proves all-Z clearance; nonpositive is withdrawal, not a 3D collision claim.
  const reentry=checks.map(c=>{const gs=c.axesXYZMm.slice(0,2).flatMap((v,i)=>v?[Math.max(m[i]-v[1],v[0]-m[i]-m[i+2])]:[]);return {id:c.id,z:c.axesXYZMm[2],margin:gs.length?Math.max(...gs)-Math.max(2*set,c.opposingSettingMm):null}})
  assert(reentry.some(c=>c.id===platform.id&&c.margin!==null))
  // A shaft-radius proxy for the extension only; actual extension stock/tool remains unknown.
  const socketExtensionMargins=release.y.map(y=>tubeGap({points:[[release.x,y],[release.headX,y]],radius:release.shaftRadius},expand(m,set))-set)
  const minimum=Math.min(conditionalCommonSupportMargin,...[planMargins,routeMargins,retainedPathMargins,retainedBoxMargins,sweepMargins].flatMap(Object.values),...pedestrianAndDryMargins,...socketExtensionMargins,...reentry.map(c=>c.margin).filter(v=>v!==null))
  const overlapArea=Math.max(0,Math.min(x1(m),x1(chute))-Math.max(m[0],chute[0]))*Math.max(0,Math.min(y1(m),y1(chute))-Math.max(m[1],chute[1]))
  return {mast:m,heatPump:hp,planMargins,conditionalCommonSupportMargin,routeRadialSettingMargins,routeMargins,retainedPathMargins,retainedBoxMargins,sweepMargins,pedestrianAndDryMargins,reentry,socketExtensionMargins,cartridgeOverlapArea:overlapArea,minimum,screenMeetsReserve:minimum>=reserve&&reentry.every(c=>c.margin!==null)}
 }
 const pinned=check(s.mast),old=check(r.terminal.oldMast)
 const ax=Math.ceil(common+2*set+reserve),northFan=Math.max(...tubes.flatMap(t=>t.points.map(q=>q[1]+t.radius))),ay=Math.ceil(northFan+set+reserve)
 const grossRail=checks.find(c=>c.id==='E-track-rail-6525');assert(grossRail?.axesXYZMm[1]);const railGrossLength=grossRail.axesXYZMm[1][0]-2*set-reserve-ay
 const maxLength=chute[1]-2*set-reserve-ay,railFaceLength=railSouth-2*set-reserve-ay,socketLength=Math.min(...release.y)-release.shaftRadius-2*set-reserve-ay
 assert(socketLength>0&&maxLength>0,'no north footprint')
 const bodyOnly=[ax,ay,s.mast[2],Math.floor(maxLength)],A=[ax,ay,s.mast[2],Math.floor(Math.min(maxLength,railGrossLength,socketLength))]
 const fanEast=Math.max(...tubes.flatMap(t=>t.points.map(q=>q[0]+t.radius)))
 const B=[Math.ceil(fanEast+set+reserve),y1(p.dock)+2*set+reserve,s.mast[2],s.mast[3]],shiftedHp=[x1(B)+2*set+reserve,...p.heatPump.slice(1)]
 const hullRaw=optimisticBearingHull([A,B],loads),hull10=optimisticBearingHull([A,B],loads,set),hull20=optimisticBearingHull([A,B],loads,2*set)
 let lo=0,hi=Math.min(A[2],B[2],A[3],B[3])/2-.00001;if(hullRaw.allInside)for(let i=0;i<48;i++){const m=(lo+hi)/2;if(optimisticBearingHull([A,B],loads,m).allInside)lo=m;else hi=m}
 const eastStandingHpX=x1(B)+s.operatorWidth+2*set,minEastStanceX=x1(B)+set+s.operatorWidth/2,reach=loads.map(q=>Math.max(0,minEastStanceX-q[0]-r.terminal.jacketOD/2))
 const rr=r.terminal.personRadius,left=r.weatherFaceX+rr,right=shiftedHp[0]-rr,central=loads.filter(q=>q[0]===loads[1][0]).sort((a,b)=>a[1]-b[1]);assert.equal(central.length,2)
 const ylo=d.renewal.terminal.dryOperator.centreLimits[2],yhi=d.renewal.terminal.dryOperator.centreLimits[3],mid=(central[0][1]+central[1][1])/2
 const maxNearY=Math.max(...[ylo,yhi,Math.max(ylo,Math.min(yhi,mid))].map(y=>Math.min(...central.map(q=>Math.abs(y-q[1])))))
 const upperBound=Math.hypot(Math.max(Math.abs(left-central[0][0]),Math.abs(right-central[0][0])),maxNearY)-rr-r.terminal.jacketOD/2-r.terminal.settingEach
 const platformLimit=rect(platform)[1]-2*set-reserve
 return {schema:'had-wet-receiver-geometry/1',settings:s,loads,fixed,old,pinned,singleFootHull:optimisticBearingHull([s.mast],loads),shortened:{bodyOnly:check(bodyOnly),candidate:check(A),maxLength,railFaceLength,railGrossLength,socketLength,actualRailStockAndRelease:null},east:{fanEast,rawGap:p.heatPump[0]-fanEast,B,currentB:check(B),shiftedB:check(B,shiftedHp),shiftedHp,shift:shiftedHp[0]-p.heatPump[0],oneMmLess:check(B,[shiftedHp[0]-1,...shiftedHp.slice(1)]),hullRaw,hull10,hull20,maxOptimisticInset:lo},platform:{limitY:platformLimit,westMaxLength:platformLimit-ay,eastMaxLength:platformLimit-B[1],eastLengthDeficit:B[3]-(platformLimit-B[1]),necessaryFanNorthEdgeReductionForExistingMast:Math.max(0,northFan-(platformLimit-s.mast[3]-set-reserve)),movePlatformNorthForWestCandidate:y1(A)+2*set+reserve-fixed.platform[1],movePlatformNorthForBodyOnly:y1(bodyOnly)+2*set+reserve-fixed.platform[1]},dry:{ordinaryNorth:d.renewal.terminal.dryOperator,exclusiveDock:d.renewal.terminal.exclusiveDock,westStripWidth:p.eastReceiver[0]-r.weatherFaceX,requiredBodyWidth:s.operatorWidth,eastStandingHpX,eastStandingShift:eastStandingHpX-p.heatPump[0],minEastStanceX,reach,reachLimit:r.terminal.reachLimit,shiftedPocketUpperBound:upperBound,completeDryRenewal:false},actual:{footings:null,portalStockAndBearings:null,loadPath:null,fittedJointAndTools:null,dryApproach:null,receivers:null},completeReceiverProved:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false}
}
