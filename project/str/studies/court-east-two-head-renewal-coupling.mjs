/** G124 successor: transformed spatial frame with independent finite
 * six-mode cap springs and imposed state motions. All stiffnesses are trials,
 * not inferred cap, shaft, house or renewal resistance. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {compileSplit,readSplitInputs,splitBoxChoice} from './court-east-two-head-split.mjs'
import {coupleMastRows} from './court-east-receiver-coupled-adverse.mjs'
import {compilePinLoaded,readPinLoadedSource} from './court-east-pin-loaded.mjs'
const hash=v=>createHash('sha256').update(JSON.stringify(v??null)).digest('hex')
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,f)=>a.map(v=>v*f)
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=a=>Math.hypot(...a),zero=()=>[0,0,0],positive=v=>Number.isFinite(v)&&v>0,near=(a,b,t=1e-6)=>Math.abs(a-b)<t
// Rotation scaled by 1000mm; generalized DOFs are work-conjugate mm and N.
const SCALE=1000
const kv=(i,v=1)=>[[i,v]]
const combine=(...rows)=>{const m=new Map();for(const r of rows)for(const [i,v] of r)m.set(i,(m.get(i)??0)+v);return [...m].filter(([,v])=>v!==0)}
const times=(r,f)=>r.map(([i,v])=>[i,v*f])
const evalRow=(r,u)=>r.reduce((s,[i,v])=>s+v*u[i],0)
const addLoad=(f,r,v)=>{for(const [i,c] of r)f[i]+=c*v}
function translate(t,r,lever){
 const [x,y,z]=lever
 return [combine(t[0],times(r[1],z),times(r[2],-y)),combine(t[1],times(r[2],x),times(r[0],-z)),combine(t[2],times(r[0],y),times(r[1],-x))]
}
function factor(K){
 const n=K.length,L=Array.from({length:n},()=>Array(n).fill(0))
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
  let x=K[i][j];for(let k=0;k<j;k++)x-=L[i][k]*L[j][k]
  if(i===j){assert(x>1e-7,'Unrestrained or non-positive generalized frame');L[i][j]=Math.sqrt(x)}
  else L[i][j]=x/L[j][j]
 }
 return b=>{const y=Array(n).fill(0),x=Array(n).fill(0)
  for(let i=0;i<n;i++){let v=b[i];for(let j=0;j<i;j++)v-=L[i][j]*y[j];y[i]=v/L[i][i]}
  for(let i=n-1;i>=0;i--){let v=y[i];for(let j=i+1;j<n;j++)v-=L[j][i]*x[j];x[i]=v/L[i][i]}
  assert(Math.max(...K.map((r,i)=>Math.abs(dot(r,x)-b[i])))<.003,'Generalized free DOF force residual')
  return x
 }
}
const trials=[{id:'fixed-reference',translationKnPerMm:null,rotationKnmPerRad:null},
 ...[100,150,250,500].flatMap(k=>[1e3,1e4,1e5].map(r=>({id:'k'+k+'-r'+r,translationKnPerMm:[k,k,k],rotationKnmPerRad:[r,r,r]})))]
export const renewalCapTrials=trials
function stiffness(split,source,trial){
 const q=split.candidate,byId=new Map(split.nodes.map(n=>[n.id,n])),rotating=new Set(split.necks.flatMap(n=>[n.a,n.b]))
 const caps=split.headIds.map(id=>{const a=source.grid.heads.find(h=>h.id===id);assert(a&&a.siteResistance===null);return {id,origin:[...a.xy,a.capZ[0]],topZ:a.capZ[1],head:a}})
 const fixed=trial.translationKnPerMm===null
 assert(fixed===(trial.rotationKnmPerRad===null),'Mixed fixed/finite trial')
 if(!fixed)assert([trial.translationKnPerMm,trial.rotationKnmPerRad].every(x=>Array.isArray(x)&&x.length===3&&x.every(positive)),'Nonpositive or missing cap stiffness')
 let N=0;const refs=new Map()
 for(const n of split.nodes){if(n.fixed||n.master)continue;refs.set(n.id,{t:[kv(N),kv(N+1),kv(N+2)],r:rotating.has(n.id)?[kv(N+3,1/SCALE),kv(N+4,1/SCALE),kv(N+5,1/SCALE)]:[[],[],[]]});N+=rotating.has(n.id)?6:3}
 for(const h of caps){h.dof=fixed?null:N;h.t=fixed?[[],[],[]]:[kv(N),kv(N+1),kv(N+2)];h.r=fixed?[[],[],[]]:[kv(N+3,1/SCALE),kv(N+4,1/SCALE),kv(N+5,1/SCALE)];if(!fixed)N+=6}
 const footCap=n=>{const a=caps.find(h=>h.origin[1]===n.point[1]&&h.topZ===n.point[2]);assert(a,'Missing finite foot cap');return a}
 const maps=(id,point)=>{const n=byId.get(id);assert(n);if(n.fixed){const h=footCap(n);return {t:translate(h.t,h.r,sub(point,h.origin)),r:h.r}}
  const m=n.master?byId.get(n.master):n,R=refs.get(m.id);assert(R)
  return {t:translate(R.t,R.r,sub(point,m.point)),r:R.r}}
 const K=Array.from({length:N},()=>Array(N).fill(0))
 const outer=(a,b,k)=>{for(const [i,x] of a)for(const [j,y] of b)K[i][j]+=k*x*y}
 const matrix=(rows,M)=>{for(let i=0;i<rows.length;i++)for(let j=0;j<rows.length;j++)if(M[i][j])outer(rows[i],rows[j],M[i][j])}
 const bars=split.bars.map(b=>{
  const d=mul(sub(b.bPoint,b.aPoint),1/b.lengthMm),u=maps(b.a,b.aPoint).t,v=maps(b.b,b.bPoint).t
  const row=combine(...u.map((x,i)=>times(x,-d[i])),...v.map((x,i)=>times(x,d[i])))
  const k=q.E*b.areaMm2/b.lengthMm;outer(row,row,k);return {b,row,k,d}
 })
 const necks=split.necks.map(n=>{
  const L=n.length,A=n.area,am=maps(n.a,byId.get(n.a).point),bm=maps(n.b,byId.get(n.b).point),rows=[...am.t,...am.r,...bm.t,...bm.r]
  const M=Array.from({length:12},()=>Array(12).fill(0))
  const pair=(i,j,k)=>{M[i][i]+=k;M[j][j]+=k;M[i][j]-=k;M[j][i]-=k}
  pair(2,8,q.E*A/L);pair(5,11,q.G*n.J/L)
  function bend(I,indices,signs){
   const phi=12*q.E*I/(5/6*q.G*A*L*L),k=q.E*I/((1+phi)*L**3)
   const a=[[12,6*L,-12,6*L],[6*L,(4+phi)*L*L,-6*L,(2-phi)*L*L],[-12,-6*L,12,-6*L],[6*L,(2-phi)*L*L,-6*L,(4+phi)*L*L]]
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)M[indices[i]][indices[j]]+=a[i][j]*k*signs[i]*signs[j]
  }
  bend(n.Iy,[0,4,6,10],[1,1,1,1]);bend(n.Ix,[1,3,7,9],[1,-1,1,-1]);matrix(rows,M)
  return {n,rows,M}
 })
 const spring=fixed?null:[...trial.translationKnPerMm.map(k=>1000*k),...trial.rotationKnmPerRad.map(k=>1e6*k/SCALE**2)]
 if(!fixed)for(const h of caps)for(let i=0;i<6;i++)K[h.dof+i][h.dof+i]+=spring[i]
 const solve=factor(K),g=Array(N).fill(0),footWeight=new Map(split.nodes.filter(n=>n.fixed).map(n=>[n.id,0]))
 function weight(id,point,W){addLoad(g,maps(id,point).t[2],-W);if(footWeight.has(id))footWeight.set(id,footWeight.get(id)+W)}
 for(const b of [...split.bars,...split.necks])for(const [id,pt] of [[b.a,b.aPoint??byId.get(b.a).point],[b.b,b.bPoint??byId.get(b.b).point]])weight(id,pt,b.massKg*9.81/2)
 for(const b of split.rigidBoxes)weight(b.master,b.centroid,b.massKg*9.81)
 const guides=split.guideLoads.map(l=>combine(...l.loadNodeIds.map((id,i)=>times(maps(id,byId.get(id).point).t[1],l.weights[i]))))
 const unit=guides.map(r=>{const f=Array(N).fill(0);addLoad(f,r,1000);return solve(f)})
 const C=guides.map(r=>unit.map(u=>evalRow(r,u)))
 assert(C[0][0]>0&&C[1][1]>0&&near(C[0][1],C[1][0],1e-8)&&C[0][0]*C[1][1]>C[0][1]*C[1][0],'Nonreciprocal guide flexibility')
 function imposed(f,motion){assert(Array.isArray(motion)&&motion.length===2&&motion.every(v=>v.length===6&&v.every(Number.isFinite)),'Invalid same-state cap motion')
  const a=[...f];if(fixed)assert(motion.flat().every(x=>x===0),'Cannot assign movement to fixed cap trial')
  else for(let j=0;j<2;j++)for(let i=0;i<6;i++)a[caps[j].dof+i]+=spring[i]*motion[j][i]
  return a
 }
 const motions0=[[0,0,0,0,0,0],[0,0,0,0,0,0]]
 const free=motion=>{const u=solve(imposed(g,motion));return guides.map(r=>evalRow(r,u))}
 function action(Q,motion=motions0){
  assert(Array.isArray(Q)&&Q.length===2&&Q.every(Number.isFinite),'Invalid signed guide action')
  const f=imposed(g,motion)
  Q.forEach((q,i)=>addLoad(f,guides[i],q*1000));const u=solve(f)
  const feet=new Map(split.nodes.filter(n=>n.fixed).map(n=>[n.id,{id:n.id,at:n.point,reactionKn:[0,0,footWeight.get(n.id)/1000]}]))
  for(const {b,row,k,d} of bars){const F=mul(d,k*evalRow(row,u)/1000)
   if(feet.has(b.a))feet.get(b.a).reactionKn=sub(feet.get(b.a).reactionKn,F)
   if(feet.has(b.b))feet.get(b.b).reactionKn=add(feet.get(b.b).reactionKn,F)
  }
  const heads=caps.map((h,j)=>{
   const rows=[...feet.values()].filter(p=>p.at[1]===h.origin[1])
   const R=rows.reduce((r,v)=>add(r,v.reactionKn),zero())
   const M=rows.reduce((r,v)=>add(r,mul(cross(sub(v.at,h.origin),v.reactionKn),1/1000)),zero())
   const mt=rows.reduce((r,v)=>add(r,mul(cross(sub(v.at,[...h.head.xy,h.topZ]),v.reactionKn),1/1000)),zero())
   const disp=fixed?Array(6).fill(0):u.slice(h.dof,h.dof+6)
   const rel=sub(disp,motion[j]),springWrench=fixed?null:rel.map((v,i)=>-v*spring[i]/1000)
   // Rotation-scale=1000, so generalized kN component equals kNm.
   if(!fixed)assert([...R,...M].every((v,i)=>near(v,springWrench[i],1e-5)),'Four-foot vs cap spring wrench error')
   return {id:h.id,shaftOriginMm:h.origin,feet:rows,reactionOnFrameKn:R,momentAtCapTopKnm:mt,momentAtShaftKnm:M,capMotionGeneralizedMm:disp,imposedGridMotionGeneralizedMm:motion[j],relativeSpringMotionMm:rel,
    signedSpringWorkKnMm:fixed?null:dot(mul(springWrench,-1),rel),actualAnchorAndCapResistance:null}
  })
  let sumF=zero(),sumM=zero()
  function wrench(p,F){sumF=add(sumF,F);sumM=add(sumM,mul(cross(p,F),1/1000))}
  for(const b of [...split.bars,...split.necks])for(const pt of [b.aPoint??byId.get(b.a).point,b.bPoint??byId.get(b.b).point])wrench(pt,[0,0,-b.massKg*9.81/2000])
  for(const b of split.rigidBoxes)wrench(b.centroid,[0,0,-b.massKg*9.81/1000])
  split.guideLoads.forEach((l,i)=>l.loadNodeIds.forEach((id,j)=>wrench(byId.get(id).point,[0,l.weights[j]*Q[i],0])))
  for(const p of feet.values())wrench(p.at,p.reactionKn)
  assert(norm(sumF)<1e-6&&norm(sumM)<1e-5,'Full signed cap-frame wrench residual')
  const peak=necks.map(({n,rows,M})=>{
   const d=rows.map(r=>evalRow(r,u)),z0=n.box[2],L=n.length
   const endForces=M.map(r=>dot(r,d))
   function p(I,c,rot,sign){
    const phi=12*q.E*I/(5/6*q.G*n.area*L*L),a=d[c],b=d[6+c],r=d[rot]*sign,t=d[rot+6]*sign,
     z=[a*(1+phi),(-phi*a+phi*b)+L*r*(1+phi/2)-L*t*phi/2,(-3*a+3*b)-L*r*(2+phi/2)+L*t*(-1+phi/2),2*a-2*b+L*(r+t)].map(v=>v/(1+phi))
    const lo=Math.max(0,(source.native.stock.zMm[0]-50-z0)/L),hi=Math.min(1,(source.native.stock.zMm[1]+50-z0)/L)
    const [A,B,C,D]=z,disc=4*C*C-12*D*B,roots=Math.abs(D)>1e-12&&disc>=0?[(-2*C+Math.sqrt(disc))/(6*D),(-2*C-Math.sqrt(disc))/(6*D)]:Math.abs(C)>1e-12&&Math.abs(D)<=1e-12?[-B/(2*C)]:[]
    const displacement=lo>hi?null:Math.max(...[lo,hi,...roots.filter(x=>x>lo&&x<hi)].map(x=>Math.abs(A+B*x+C*x*x+D*x*x*x)))
    // Linear Timoshenko: shear strain = centreline slope - section angle.
    // Whole-element slope extrema and uniform shear bound either sign.
    const extremum=Math.abs(D)>1e-12?-C/(3*D):null
    const slope=Math.max(...[0,1,...(extremum!==null&&extremum>0&&extremum<1?[extremum]:[])].map(x=>Math.abs((B+2*C*x+3*D*x*x)/L)))
    return {displacement,maxSectionAngleRad:slope+Math.abs(endForces[c])/(5/6*q.G*n.area)}
   }
   const px=p(n.Iy,0,4,1),py=p(n.Ix,1,3,-1),yaw=Math.max(Math.abs(d[5]),Math.abs(d[11]))
   // Conservative point sweep: successive section rotations can move any
   // point by at most half-diagonal times the sum of absolute angles.
   const sectionRotationPointBoundMm=Math.hypot(n.width,n.depth)/2*(px.maxSectionAngleRad+py.maxSectionAngleRad+yaw)
   const axialBoundMm=Math.max(Math.abs(d[2]),Math.abs(d[8]))
   return {id:n.id,floorPeakXmm:px.displacement,floorPeakYmm:py.displacement,sectionAngleBoundsRad:[py.maxSectionAngleRad,px.maxSectionAngleRad,yaw],
    sectionRotationPointBoundMm,axialBoundMm,expandedFloorBandCoversDeformedSection:axialBoundMm+sectionRotationPointBoundMm<50,endForcesNAndNmm:endForces}
  })
  return {heads,forceResidualKn:sumF,momentResidualKnm:sumM,guideDisplacementMm:guides.map(r=>evalRow(r,u)),neckMotion:peak,
   maximumGrossBarStressMpa:Math.max(...bars.map(({b,row,k})=>Math.abs(k*evalRow(row,u))/b.areaMm2)),capResistanceAccepted:false}
 }
 return {C,free,action,motions0}
}

/** PSD block reciprocity bound. If actual passive foundation flexibility is
 * [[Cww,c],[c^T,Cee]], |c^T Fw| <= sqrt(Cee * Fw^T Cww Fw).
 * This is a robust sufficient bound for one specified west wrench, not a
 * substitute for unknown actual Cww, Cee, c, east force or joint equilibrium.
 */
export function crossGridClosureBudget(availableGapMm,westWorkKnMm,otherClosingMm=0,relativeFlexibilityMmPerKn=null){
 assert(positive(availableGapMm)&&Number.isFinite(westWorkKnMm)&&westWorkKnMm>0&&Number.isFinite(otherClosingMm)&&otherClosingMm>=0,'Invalid closure budget')
 assert(relativeFlexibilityMmPerKn===null||positive(relativeFlexibilityMmPerKn),'Invalid differential compliance trial')
 const remainder=availableGapMm-otherClosingMm,bound=relativeFlexibilityMmPerKn===null?null:Math.sqrt(relativeFlexibilityMmPerKn*westWorkKnMm)
 return {availableGapMm,otherClosingMm,remainderMm:remainder,westWorkKnMm,
  strictRobustMaximumEastDifferentialFlexibilityMmPerKn:remainder>0?remainder**2/westWorkKnMm:0,
  conditionalCrossClosureBoundMm:bound,conditionalReserveMm:bound===null?null:remainder-bound,conditionalPass:bound!==null&&remainder-bound>0,
  actualJointCrossCompliance:null,actualSameStateClosureAccepted:false}
}
export function compileRenewalCoupling({choice=splitBoxChoice,trialList=renewalCapTrials,motionByState={},previous=null,otherClosingMm=0,eastDifferentialFlexibilityMmPerKn=null}={}){
 const source=readSplitInputs(),split=compileSplit(source,choice)
 assert(split.nativeCurrent&&split.receipts.structural,'Unadmitted receiver source')
 const pin=compilePinLoaded(readPinLoadedSource()),savedPin=read('court-east-pin-loaded-replay.json')
 assert.equal(hash(pin),hash(savedPin),'Stale pin-loaded receipt')
 const selected=pin.comparisons.find(v=>v.choice.id===pin.selectedComparativeStockId),factored=selected.rows[2]
 const gap=factored.limits.remainingAfterNarrowStripSensitivityMm
 const floor=read('court-east-two-head-floor-replay.json'),rail=read('court-east-rail-renewal-replay.json')
 const north=split.necks.find(n=>n.id==='neck-2'),f=floor.geometry
 const sameFloor=hash(choice)===hash(splitBoxChoice)&&floor.currentNativeBaseline&&floor.nativeCaseDigest===source.native.basis.caseDigest&&
  hash(split.northSlot.proposedFaces)===hash([f.westFloorRect[2],f.newStrip[0]])&&hash(north.box.slice(0,2).concat(north.box.slice(3,5)))===hash(f.neck)&&
  hash(split.northSlot.reAuthoredEastUnits.southUnit)===hash(f.panels[0].rect)&&hash(split.northSlot.reAuthoredEastUnits.northUnit)===hash(f.panels[1].rect)&&
  hash(split.northSlot.reAuthoredEastUnits.closure)===hash(f.closure)&&choice.settingEachMm===floor.choice.settingEachMm&&choice.weldToeMm===floor.choice.toeMm&&north.width===floor.choice.neckWidthMm&&north.depth===floor.choice.neckDepthMm

 const stateIds=source.loaded.cases.map(c=>c.id)
 assert(Object.keys(motionByState).every(k=>stateIds.includes(k)),'Unknown signed state')
 assert(Array.isArray(trialList)&&trialList.length>0&&new Set(trialList.map(t=>t.id)).size===trialList.length,'Bad trial list')
 const returnTop=selected.geometry.returnBox[5],lengths={pinCentreAboveReturnMm:selected.geometry.pin.sleeveZ-returnTop,shoeHighestBearingAboveReturnMm:Math.max(...rail.seat.bearingTopZByX)-returnTop}
 const thermal={...lengths,localFreeStrainProjectionOnly:true,maximumIdenticalAbsoluteIndependentStrainIfOnlyLocalThermalLoss:gap/(lengths.pinCentreAboveReturnMm+lengths.shoeHighestBearingAboveReturnMm),
  alphaPin:null,alphaShoe:null,temperatureField:null,actualGlobalThermalDisplacement:null}
 const models=trialList.map(trial=>{
  const k=stiffness(split,source,trial),rows=source.loaded.cases.map(state=>{
   const motion=motionByState[state.id]??k.motions0,free=k.free(motion)
   const result=coupleMastRows({prior:source.guide,loaded:{...source.loaded,cases:[state]},grid:source.grid,foundation:source.foundation,nativeStock:source.native.stock},
    {receiverComplianceMmPerKn:k.C,linkComplianceMmPerKn:split.link.lateralComplianceMmPerKn,receiverFreeDisplacementMm:free,headIds:split.headIds,weights:split.weights,loadPointXyMm:split.loadPointXyMm}).rows[0]
   const frame=k.action(result.forceOnReceiverKn,motion)
   const ref=split.coupledCases.find(v=>v.id===state.id)
   if(trial.translationKnPerMm===null){
    assert(k.C.flat().every((v,i)=>near(v,split.receiverComplianceMmPerKn.flat()[i],1e-7)),'Fixed matrix mismatch')
    assert(result.forceOnReceiverKn.every((v,i)=>near(v,ref.paired.forceOnReceiverKn[i],1e-6)),'Fixed source force mismatch')
    assert(frame.heads.every((h,i)=>h.feet.every((p,j)=>p.reactionKn.every((v,d)=>near(v,ref.frame.heads[i].footReactions[j].reactionKn[d],1e-6)))),'Fixed foot mismatch')
    assert(frame.neckMotion.every((n,i)=>n.floorPeakXmm===null||near(n.floorPeakXmm,ref.frame.through[i].fittedFloorPeakXmm,1e-6)),'Fixed motion mismatch')
   }
   const neck=frame.neckMotion.find(n=>n.id==='neck-2'),floorRange=split.northSlot.proposedFaces,centre=choice.northNeckX??choice.neckX
   const centrelineOnlyFloorReserveMm=sameFloor&&neck&&floorRange?Math.min(centre-floorRange[0],floorRange[1]-centre)-choice.northSection[0]/2-2*choice.settingEachMm-choice.weldToeMm-Math.max(floor.choice.motionMm,neck.floorPeakXmm):null
   const sectionSweepMm=neck?Math.max(neck.floorPeakXmm,neck.floorPeakYmm)+neck.sectionRotationPointBoundMm:null
   const nominalFloorGapMm=Math.min(f.reserve.neckFloorMm,f.reserve.stripToNeckMm)+f.settingMotionToeAllowanceMm
   const actualFloorReserveMm=sameFloor&&frame.neckMotion.every(n=>n.expandedFloorBandCoversDeformedSection)&&sectionSweepMm!==null?
    nominalFloorGapMm-2*choice.settingEachMm-choice.weldToeMm-Math.max(floor.choice.motionMm,sectionSweepMm):null

   const shoulderReserves=split.geometry.stems.map(stem=>{
    const n=frame.neckMotion.find(a=>a.id===stem.id)
    assert(n,'Missing deformed stem')
    const sweep=n.axialBoundMm+n.sectionRotationPointBoundMm
    return {id:n.id,sourceVerticalReserveMm:stem.verticalFloorReserveMm,verticalSweepBoundMm:sweep,reserveMm:stem.verticalFloorReserveMm-Math.max(0,sweep-choice.motionMm)}
   })
   const south=frame.neckMotion.find(n=>n.id==='neck-0'),southNominal=split.geometry.crossings.find(v=>v.id==='neck-0').nearestFloor[0].marginMm
   const southReserve=southNominal-Math.max(0,Math.max(south.floorPeakXmm,south.floorPeakYmm)+south.sectionRotationPointBoundMm-choice.motionMm)
   const shoulderReserve=Math.min(...shoulderReserves.map(v=>v.reserveMm))
   const work=frame.heads.reduce((s,h)=>s+(h.signedSpringWorkKnMm??0),0)
   return {id:state.id,paired:result,sourceStateCapMotionSpecified:Object.hasOwn(motionByState,state.id),frame,sourceFloorReceiptBound:sameFloor,centrelineOnlyFloorReserveMm,sectionSweepMm,conditionalFloorReserveMm:actualFloorReserveMm,conditionalShoulderReserves:shoulderReserves,conditionalMinimumStemVerticalReserveMm:shoulderReserve,conditionalSouthFloorReserveMm:southReserve,conditionalFloorPass:actualFloorReserveMm!==null&&actualFloorReserveMm>0&&shoulderReserve>0&&southReserve>0,conditionalMovementReserveMm:result.limitMm-result.wholeMastBowPlusTwistMm,crossGridBudget:work>0?crossGridClosureBudget(gap,work,otherClosingMm,eastDifferentialFlexibilityMmPerKn):null}
  })
  return {trial,guideComplianceMmPerKn:k.C,rows,allConditionalMovementPass:rows.every(r=>r.paired.movementScreenPass),allConditionalFloorPass:rows.every(r=>r.conditionalFloorPass)}
 })
 const receipts={pin:pin.receipts.pinElastic,sourceFloor:sameFloor?floor.receipts.geometry:null,sourceFrame:split.receipts.structural,capModes:hash([trialList,motionByState,models]),thermal:hash([lengths,gap]),unrelated:split.receipts.unrelated,actualWitness:null}
 return {schema:'str-court-east-two-head-renewal-coupling/1',sourceIdentity:source.native.identity,choice,models,thermal,gapFactoredConditionalMm:gap,
  receipts,previousEvidence:previous?Object.keys(receipts).map(stage=>({stage,disposition:receipts[stage]===null&&previous[stage]===null?'never-credited':hash(receipts[stage])===hash(previous[stage])?'preserved':'withdrawn-stale'})):[],
  floorScope:'Exact authored north crossing, south crossing stock and four stem shoulder vertical envelopes under trial finite section motion; actual full-frame/rib sweep and structural capacity are held.',actualCapStiffness:null,actualCapAnchorageResistance:null,actualHouseMotion:null,actualCoupledGridFlexibility:null,actualThermalMovement:null,actualRenewalAccepted:false,physicalAcceptance:false}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const a=compileRenewalCoupling(),out=JSON.stringify(a,null,2)+'\n',p=new URL('court-east-two-head-renewal-coupling-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(p,out)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(p,'utf8'),out,'Stale coupled receiver replay')
 else console.log(out)
}
