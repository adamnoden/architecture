/** G124 split upper/lower reversible two-head RECEIVER comparison. No design adoption.
 * The two necks are short, continuous shear/axial links, not loaded rail pins. Rigid end shoes and fixed cap feet are optimistic comparison boundaries. End
 * rotations are explicit neck DOFs, not independent fixed springs.
 * The actual shaft, force-rated joints and simultaneous whole-house state remain held.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readCollectorSource,validateCollectorNative,archGeometry} from './court-east-collector.mjs'
import {compareReceiver} from './court-east-guide-receiver.mjs'
import {coupleMastRows} from './court-east-receiver-coupled-adverse.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const norm=v=>Math.hypot(...v)
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const add=(a,b)=>a.map((x,i)=>x+b[i])
const scale=(a,s)=>a.map(x=>x*s)
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const sep=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
const plan=b=>[b[0],b[1],b[3],b[4]]
const sep3=(a,b)=>Math.max(...[0,1,2].flatMap(i=>[a[i]-b[i+3],b[i]-a[i+3]]))
const box=(a,r)=>[...a.map((v,i)=>v-r[i]),...a.map((v,i)=>v+r[i])]
const expand=(b,r)=>[...b.slice(0,3).map(v=>v-r),...b.slice(3).map(v=>v+r)]
const midpoint=(a,b)=>scale(add(a,b),.5)
function memberBox(a,b,r){
 return [...a.map((x,i)=>Math.min(x,b[i])-r),...a.map((x,i)=>Math.max(x,b[i])+r)]
}
function clip(a,b,axis,lo,hi){
 const d=b[axis]-a[axis]
 if(Math.abs(d)<1e-12)return a[axis]>=lo && a[axis]<=hi ? [a,b] : null
 const t=[(lo-a[axis])/d,(hi-a[axis])/d].sort((x,y)=>x-y)
 const u=Math.max(0,t[0]),v=Math.min(1,t[1])
 return u<=v?[add(a,scale(sub(b,a),u)),add(a,scale(sub(b,a),v))]:null
}
function nearest(rect,pieces,allowance){
 return pieces.map(p=>({id:p.id,marginMm:sep(rect,p.rect)-allowance})).sort((a,b)=>a.marginMm-b.marginMm)
}
// Full finite round outer envelope of a square member. For pairs with a
// common node, welded end cut/mitre/gusset detail is required separately.
function segmentDistance(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c),A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w)
 const p=A*C-B*B,clamp=x=>Math.max(0,Math.min(1,x))
 const candidates=[[0,clamp(E/C)],[1,clamp((B+E)/C)],[clamp(-D/A),0],[clamp((B-D)/A),1]]
 if(p>1e-12){const t=(B*E-C*D)/p,v=(A*E-B*D)/p;if(t>=0&&t<=1&&v>=0&&v<=1)candidates.push([t,v])}
 return Math.min(...candidates.map(([s,t])=>norm(add(w,sub(scale(u,s),scale(v,t))))))
}
function interference(model,q){
 const hits=[],crosses=[],r=Math.SQRT2*q.memberSide/2
 let intentionalJointPairs=0
 for(let i=0;i<model.bars.length;i++)for(let j=i+1;j<model.bars.length;j++){
  const a=model.bars[i],b=model.bars[j]
  if([a.aPoint,a.bPoint].some(p=>[b.aPoint,b.bPoint].some(v=>norm(sub(p,v))<1e-8))){intentionalJointPairs++;continue}
  // Box prefilter; the square section is enclosed in a circle of radius r.
  const aa=memberBox(a.aPoint,a.bPoint,r),bb=memberBox(b.aPoint,b.bPoint,r)
  if(sep3(aa,bb)>0)continue
  const separation=segmentDistance(a.aPoint,a.bPoint,b.aPoint,b.bPoint)
  if(separation<2*r)hits.push({a:a.id,b:b.id,centrelineSeparationMm:separation,outerEnvelopeMarginMm:separation-2*r})
  if(separation<1e-6)crosses.push({a:a.id,b:b.id})
 }
 return {nonIncidentConservativeEnvelopeHits:hits.sort((a,b)=>a.outerEnvelopeMarginMm-b.outerEnvelopeMarginMm),interiorCrossings:crosses,
  intentionalJointPairs,weldedEndGeometryVerified:false,finiteNonIncidentFitAccepted:hits.length===0}
}
export function readSplitInputs(){
 const collector=readCollectorSource(),guide=compareReceiver()
 const grid=read('current-house-grid.json'),foundation=read('current-house-joined-foundation.json')
 const loaded=read('court-east-collector-loaded-replay.json'),had=read('../../had/studies/open-north-loggia.json')
 const native=collector.native
 return {collector,guide,grid,foundation,loaded,had,native}
}
export const splitChoice={southY:7835,northY:9100,directNorthY:9875,neckX:4377.5,southNeckX:4300,southSection:[100,60],northSection:[28,160],
 bottomCouplerZ:3000,topCouplerZ:3970,upperFrameX:4270,upperSouthTopY:7950,upperNorthTopY:9100,
 memberSide:50,memberWall:5,sheetHalfWidth:30,baseZ:-180,settingEachMm:20,motionMm:3,weldToeMm:4,
 shoeXY:[120,180],shoeThicknessMm:20,neckLowZ:3370,neckHighZ:3770,stemWidth:100,toolDiameterMm:57.4,toolLengthMm:400,elbowClearMm:25,
 upperLevels:[4160,5320,6450,6680,6840],lowerLevels:[-180,1050,2100,2800],
 E:210000,G:81000,densityKgPerMm3:7850e-9,linkThickness:20,linkWidthY:78}
export const splitRevisedChoice={...splitChoice,localNarrowing:true,sheetHalfWidth:50,upperFrameX:4245,northSection:[60,160],proposedNorthSlotWidthMm:165}
export const splitSingleEdgeChoice={...splitRevisedChoice,northNeckX:4396.25,preserveWestFloorEdge:true}
export const splitBoxChoice={...splitSingleEdgeChoice,rigidTransition:true,transitionPlateMm:12,proposedNorthSlotWidthMm:226.25}
function makeFrame(s,q){
 const nodes=[],bars=[],necks=[],crossingNecks=[],rigidBoxes=[],byId=new Map(),node=(id,point,fixed=false,rotation=false)=>{
  assert(!byId.has(id),'duplicate '+id); const n={id,point,fixed,rotation,index:nodes.length}; nodes.push(n);byId.set(id,n);return n
 }
 const A=q.memberSide**2-(q.memberSide-2*q.memberWall)**2,I=(q.memberSide**4-(q.memberSide-2*q.memberWall)**4)/12
 const pair=new Set(),bar=(a,b,group='truss',aOffset=[0,0,0],bOffset=[0,0,0])=>{
  const ids=[a.id,b.id].sort().join('|')
  if(pair.has(ids))return
  pair.add(ids); const aPoint=add(a.point,aOffset),bPoint=add(b.point,bOffset),length=norm(sub(bPoint,aPoint))
  assert(length>0,'zero bar')
  bars.push({id:ids,group,a:a.id,b:b.id,aOffset,bOffset,aPoint,bPoint,lengthMm:length,areaMm2:A,IweakMm4:I,box:memberBox(aPoint,bPoint,q.memberSide/Math.SQRT2),massKg:A*length*q.densityKgPerMm3})
 }
 const [P28,P29]=['P28','P29'].map(id=>s.grid.heads.find(h=>h.id===id))
 assert(P28.xy[0]===P29.xy[0]&&P29.xy[1]>P28.xy[1]&&P28.siteResistance===null&&P29.siteResistance===null)
 const ny=3,indices=Array.from({length:ny},(_,i)=>i),last=ny-1
 const makeGrid=(id,levels,xy)=>{
  const g=levels.map((z,k)=>[0,1].map(i=>indices.map(j=>{
   const p=xy(z,j,k); return node(`${id}-${k}-${i}-${j}`,[p[0]+(i?1:-1)*q.sheetHalfWidth,p[1],z],id==='lower'&&k===0)
  })))
  // Every rectangular face is triangulated. This is a three-dimensional
  // double-sheet frame, not a planar cantilever assigned lateral fixity.
  for(let k=0;k<g.length;k++){
   for(let i=0;i<2;i++)for(let j=0;j<last;j++)bar(g[k][i][j],g[k][i][j+1])
   for(let j=0;j<ny;j++)bar(g[k][0][j],g[k][1][j])
   for(let j=0;j<last;j++){if((j+k)%2)bar(g[k][0][j],g[k][1][j+1]);else bar(g[k][1][j],g[k][0][j+1])}
   if(k+1===g.length)continue
   for(let i=0;i<2;i++)for(let j=0;j<ny;j++)bar(g[k][i][j],g[k+1][i][j])
   for(let i=0;i<2;i++)for(let j=0;j<last;j++){if((i+j+k)%2)bar(g[k][i][j],g[k+1][i][j+1]);else bar(g[k][i][j+1],g[k+1][i][j])}
   for(let j=0;j<ny;j++){if((j+k)%2)bar(g[k][0][j],g[k+1][1][j]);else bar(g[k][1][j],g[k+1][0][j])}
  }
  return g
 }
 const L=makeGrid('lower',q.lowerLevels,(z,j)=>{
  const f=(z-q.baseZ)/(q.bottomCouplerZ-q.baseZ),south=P28.xy[1]+f*(q.southY-P28.xy[1]),north=P29.xy[1]+f*(q.northY-P29.xy[1])
  const southX=q.neckX+f*(q.southNeckX-q.neckX),northX=q.neckX+f*((q.northNeckX??q.neckX)-q.neckX);const ys=[south,(south+north)/2,north]
  const X=southX+(ys[j]-south)/(north-south)*(northX-southX);return [X,ys[j]]
 })
 const U=makeGrid('upper',q.upperLevels,(z,j)=>{
  // Roomward move above the floor avoids the retained mast. At the two
  // guide rows the middle node is exactly at the mast’s load ordinate.
  const t=Math.min(1,Math.max(0,(z-q.topCouplerZ)/(q.upperLevels[2]-q.topCouplerZ)))
  const x=q.upperFrameX,south=q.southY+t*(q.upperSouthTopY-q.southY),north=q.northY
  const mid=(south+north)/2+t*(s.guide.mastCentreMm[1]-(south+north)/2)
  return [x,[south,mid,north][j]]
 })
 for(const [j,x,y,w,d] of [[0,q.southNeckX,q.southY,...q.southSection],[2,q.northNeckX??q.neckX,q.northY,...q.northSection]]){
  const low=node(`neck-${j}-low`,[x,y,q.bottomCouplerZ],false,true),up=node(`neck-${j}-up`,[x,y,q.topCouplerZ],false,true)
  // Finite solid neck with local shoe/gusset transitions. Rotations restrained
  // at the shoes is an optimistic comparison, never an admitted restraint.
  const transitionNodes=q.localNarrowing?[low,node(`neck-${j}-bottom-transition`,[x,y,q.neckLowZ],false,true),node(`neck-${j}-top-transition`,[x,y,q.neckHighZ],false,true),up]:[low,up]
  function piece(a,b,w,d,id){
   const length=b.point[2]-a.point[2],area=w*d,Ix=w*d**3/12,Iy=d*w**3/12
   assert(length>0,'Invalid stem elevation')
   const max=Math.max(w,d),min=Math.min(w,d),J=max*min**3/3*(1-.63*min/max+.052*(min/max)**5)
   return {id,a:a.id,b:b.id,width:w,depth:d,length,area,Ix,Iy,J,
    box:[x-w/2,y-d/2,a.point[2],x+w/2,y+d/2,b.point[2]],
    massKg:area*length*q.densityKgPerMm3}
  }
  if(q.localNarrowing){
   const a=transitionNodes
   necks.push(piece(a[0],a[1],Math.max(w,q.stemWidth),d,`neck-${j}-lower-stem`))
   const c=piece(a[1],a[2],w,d,`neck-${j}`)
   necks.push(c);crossingNecks.push(c)
   necks.push(piece(a[2],a[3],Math.max(w,q.stemWidth),d,`neck-${j}-upper-stem`))
  }else{const c=piece(low,up,w,d,`neck-${j}`);necks.push(c);crossingNecks.push(c)}
  if(q.rigidTransition){
   // Two distinct X/Y attachment coordinates on each box. Grid nodes are
   // rigid slaves of the finite shoe body (an optimistic elastic limit,
   // never asserted box stiffness). No long fan rays cross panel members.
   for(const [hub,grid,next] of [[low,L.at(-1),L.at(-2)],[up,U[0],U[1]]]){
    const attach=[]
    for(const i of [0,1]){
     const e=grid[i][j],m=grid[i][1],v=sub(m.point,e.point),f=(q.transitionInwardMm??150)/Math.abs(v[1])
     const near=node(hub.id+'-offset-'+i,add(e.point,scale(v,f)))
     attach.push(e,near)
     const oldIndex=bars.findIndex(b=>(b.a===e.id&&b.b===m.id)||(b.a===m.id&&b.b===e.id))
     assert(oldIndex>=0,'Missing panel edge');bars.splice(oldIndex,1)
     bar(near,m,'shoe-exit-chord');bar(near,next[i][j],'shoe-exit-diagonal')
     // Triangulate the shortened panel from its new attachment, rather
     // than retaining an old diagonal which crossed the shoe exit.
     if((hub===low&&i===0)||(hub===up&&i===1)){
      bar(near,next[i][1],'shoe-exit-diagonal')
      bar(near,grid[1-i][1],'shoe-exit-cross')
     }
    }
    const all=[box(hub.point,[q.shoeXY[0]/2,q.shoeXY[1]/2,q.shoeThicknessMm/2]),...attach.map(n=>box(n.point,Array(3).fill(q.memberSide/Math.SQRT2)))]
    const B=[...Array.from({length:3},(_,i)=>Math.min(...all.map(b=>b[i]))),...Array.from({length:3},(_,i)=>Math.max(...all.map(b=>b[i+3])))]
    const dim=B.slice(3).map((v,i)=>v-B[i]),t=q.transitionPlateMm
    assert(dim.every(d=>d>2*t),'Invalid closed shoe box')
    const massKg=(dim.reduce((a,b)=>a*b,1)-dim.reduce((a,b)=>a*(b-2*t),1))*q.densityKgPerMm3
    attach.forEach(n=>{assert(!n.master);n.master=hub.id})
    rigidBoxes.push({id:hub.id+'-closed-transition',master:hub.id,attach:attach.map(n=>n.id),box:B,thicknessMm:t,dimensionMm:dim,massKg,
     centroid:midpoint(B.slice(0,3),B.slice(3)),actualRigidBoxPlateAndWeldResistanceAccepted:false})
   }
  }else for(const i of [0,1]){
   for(const h of (j===0?[0,1]:[1,2])){
    const offset=[(i===0?-1:1)*40,(h===j?(j===0?-1:1):(j===0?1:-1))*60,0]
    bar(low,L.at(-1)[i][h],'lower-shoe-fan',offset)
    bar(up,U[0][i][h],'upper-shoe-fan',offset)
    const otherOffset=offset
    bar(low,L.at(-2)[i][h],'lower-shoe-fan',otherOffset)
    bar(up,U[1][i][h],'upper-shoe-fan',otherOffset)
   }
  }
 }
 // Finite lower level feet to the actual two heads. The centre grid node
 // at the base is NOT a third head: its restraint is removed and it becomes
 // a spanning bottom chord, not invented field support.
 for(const i of [0,1])for(let j=1;j<last;j++)L[0][i][j].fixed=false
 if(q.rigidTransition){
  // The closed node and diagonal exiting its separate attachment
  // supersede the old panel diagonal at that corner. Remove the old
  // crossed stock, not merely its collision warning.
  const superseded=new Set(['upper-0-1-2|upper-1-1-1','upper-0-1-0|upper-1-1-1','lower-2-0-1|lower-3-0-0','lower-2-0-1|lower-3-0-2',
   'lower-3-0-0|lower-3-1-1','upper-0-0-1|upper-0-1-2','lower-3-0-2|lower-3-1-1','upper-0-0-1|upper-0-1-0'])
  for(let i=bars.length-1;i>=0;i--)if(superseded.has(bars[i].id))bars.splice(i,1)
 }
 for(let i=bars.length-1;i>=0;i--){const a=byId.get(bars[i].a),b=byId.get(bars[i].b);if(a.master&&a.master===b.master)bars.splice(i,1)}
 const mid=(ny-1)/2,guideNodes=q.upperLevels.slice(-2).map((_,i)=>[U[U.length-2+i][0][mid],U[U.length-2+i][1][mid]])
 const guideLoads=guideNodes.map(pair=>{
  // Introduce signed Fy with the true mast x line: distribute equal wrench,
  // not force-only, between the two finite guide sheet centre-lines.
  const [a,b]=pair.map(n=>n.point[0]),x=s.guide.mastCentreMm[0]
  return {positions:pair.map(n=>n.point),loadNodeIds:pair.map(n=>n.id),weights:[(b-x)/(b-a),(x-a)/(b-a)],x}
 })
 return {nodes,bars,necks,crossingNecks,rigidBoxes,guideLoads,byId,headEdgeIndex:last,headIds:[P28.id,P29.id]}
}
function solve(A,b){
 const a=A.map((r,i)=>[...r,b[i]]),N=a.length
 for(let k=0;k<N;k++){
  let p=k;for(let i=k+1;i<N;i++)if(Math.abs(a[i][k])>Math.abs(a[p][k]))p=i
  assert(Math.abs(a[p][k])>1e-8,'Unrestrained frame mechanism')
  ;[a[k],a[p]]=[a[p],a[k]]
  for(let i=k+1;i<N;i++){const f=a[i][k]/a[k][k]; if(f===0)continue; for(let j=k;j<=N;j++)a[i][j]-=f*a[k][j]}
 }
 const x=new Array(N)
 for(let i=N-1;i>=0;i--){let v=a[i][N];for(let j=i+1;j<N;j++)v-=a[i][j]*x[j];x[i]=v/a[i][i]}
 return x
}
function elasticFrame(model,q,native){
 const safeBand=[native.stock.zMm[0]-50,native.stock.zMm[1]+50]
 const {nodes,bars,necks,rigidBoxes,guideLoads,byId}=model
 let N=0; for(const n of nodes){if(n.master){n.dof=null;continue}n.dof=N;N+=n.rotation?6:3}
 const K=Array.from({length:N},()=>Array(N).fill(0))
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const assemble=(ids,M)=>{for(let i=0;i<ids.length;i++)for(let j=0;j<ids.length;j++)K[ids[i]][ids[j]]+=M[i][j]}
 const barCoefficients=b=>{
  const an=byId.get(b.a),cn=byId.get(b.b),a=an.master?byId.get(an.master):an,c=cn.master?byId.get(cn.master):cn,d=scale(sub(b.bPoint,b.aPoint),1/b.lengthMm)
  const av=[...scale(d,-1),...(a.rotation?scale(cross(sub(b.aPoint,a.point),d),-1):[])],
   bv=[...d,...(c.rotation?cross(sub(b.bPoint,c.point),d):[])]
  return {indices:[...av.map((_,i)=>a.dof+i),...bv.map((_,i)=>c.dof+i)],coefficients:[...av,...bv]}
 }
 for(const b of bars){
  const {indices,coefficients}=barCoefficients(b),k=q.E*b.areaMm2/b.lengthMm
  assemble(indices,coefficients.map(x=>coefficients.map(y=>k*x*y)))
 }
 // Continuous prismatic neck, local axis +Z. Finite beam with two end
 // translations AND rotations; actual welded plates/gussets carry those
 // moments to spatial truss bars through the explicit 40/60 mm offsets.
 // Timoshenko comparative shear stiffness, rectangle torsion approximation.
 function neckStiffness(n){
  const L=n.length,A=n.area,a=byId.get(n.a).dof,b=byId.get(n.b).dof,ids=[...Array.from({length:6},(_,i)=>a+i),...Array.from({length:6},(_,i)=>b+i)]
  const m=Array.from({length:12},()=>Array(12).fill(0))
  const pair=(i,j,k)=>{m[i][i]+=k;m[j][j]+=k;m[i][j]-=k;m[j][i]-=k}
  pair(2,8,q.E*A/L);pair(5,11,q.G*n.J/L)
  const bend=(I,indices,signs)=>{
   const phi=12*q.E*I/(5/6*q.G*A*L*L),k=q.E*I/((1+phi)*L**3)
   const a=[[12,6*L,-12,6*L],[6*L,(4+phi)*L*L,-6*L,(2-phi)*L*L],[-12,-6*L,12,-6*L],[6*L,(2-phi)*L*L,-6*L,(4+phi)*L*L]]
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)m[indices[i]][indices[j]]+=a[i][j]*k*signs[i]*signs[j]
  }
  bend(n.Iy,[0,4,6,10],[1,1,1,1]);bend(n.Ix,[1,3,7,9],[1,-1,1,-1])
  return {ids,m}
 }
 for(const n of necks){const {ids,m}=neckStiffness(n);assemble(ids,m)}
 const free=nodes.flatMap(n=>n.fixed||n.master?[]:Array.from({length:n.rotation?6:3},(_,i)=>n.dof+i)),reduced=free.map(i=>free.map(j=>K[i][j]))
 const solveLoad=f=>{const u=Array(N).fill(0),r=solve(reduced,free.map(i=>f[i]));free.forEach((i,j)=>u[i]=r[j]);assert(Math.max(...free.map(i=>Math.abs(dot(K[i],u)-f[i])))<1e-3,'Unbalanced free DOF');return u}
 const unit=guideLoads.map(load=>{
  const f=Array(N).fill(0);load.loadNodeIds.forEach((id,i)=>f[byId.get(id).dof+1]=load.weights[i]*1000)
  const u=solveLoad(f),at=guideLoads.map(g=>g.loadNodeIds.reduce((sum,id,i)=>sum+g.weights[i]*u[byId.get(id).dof+1],0))
  return {at,u}
 })
 const C=unit.map((_,i)=>unit.map(j=>j.at[i]))
 assert(Math.abs(C[0][1]-C[1][0])<1e-8&&C[0][0]>0&&C[1][1]>0&&C[0][0]*C[1][1]>C[0][1]**2,'Non-positive compliance')
 const action=(forces,gravity=true)=>{
  const load=Array(N).fill(0)
  for(let j=0;j<forces.length;j++)guideLoads[j].loadNodeIds.forEach((id,i)=>load[byId.get(id).dof+1]+=forces[j]*1000*guideLoads[j].weights[i])
  function weightAt(id,point,W){
   const n=byId.get(id),m=n.master?byId.get(n.master):n
   load[m.dof+2]-=W
   if(m.rotation)cross(sub(point,m.point),[0,0,-W]).forEach((v,i)=>load[m.dof+3+i]+=v)
  }
  if(gravity){
   for(const b of [...bars,...necks])for(const [id,point] of [[b.a,b.aPoint??byId.get(b.a).point],[b.b,b.bPoint??byId.get(b.b).point]])weightAt(id,point,b.massKg*9.81/2)
   for(const b of rigidBoxes)weightAt(b.master,b.centroid,b.massKg*9.81)
  }
  const u=solveLoad(load),reaction=K.map((row,i)=>(dot(row,u)-load[i])/1000)
  const pts=nodes.filter(n=>!n.master).map(n=>({id:n.id,point:n.point,appliedKn:load.slice(n.dof,n.dof+3).map(v=>v/1000),
   appliedCoupleKnm:n.rotation?load.slice(n.dof+3,n.dof+6).map(v=>v/1e6):[0,0,0],
   reactionKn:n.fixed?reaction.slice(n.dof,n.dof+3):[0,0,0]}))
  const sumF=[0,0,0],sumM=[0,0,0]
  for(const p of pts){const F=add(p.appliedKn,p.reactionKn);F.forEach((x,i)=>sumF[i]+=x)
   cross(p.point,F).forEach((x,i)=>sumM[i]+=x/1000+p.appliedCoupleKnm[i])}
  assert(norm(sumF)<1e-6&&norm(sumM)<1e-6,'Global force/moment residual')
  const rows=bars.map(b=>{const {indices,coefficients}=barCoefficients(b),
    disp=indices.reduce((v,i,j)=>v+u[i]*coefficients[j],0),force=q.E*b.areaMm2/b.lengthMm*disp/1000,
    Euler=Math.PI**2*q.E*b.IweakMm4/b.lengthMm**2/1000
   return {id:b.id,forceKn:force,grossStressMpa:force*1000/b.areaMm2,idealPinnedEulerKn:Euler,compressionOverEuler:Math.max(0,-force)/Euler}
  })
  const through=necks.map(n=>{const {ids,m}=neckStiffness(n),disp=ids.map(i=>u[i]),endForce=m.map(row=>dot(row,disp)),
   stress=Math.max(...[0,6].map(i=>Math.abs(endForce[i+2])/n.area+Math.abs(endForce[i+3])*n.depth/(2*n.Ix)+Math.abs(endForce[i+4])*n.width/(2*n.Iy)))
   const zLo=safeBand[0],zHi=safeBand[1],z0=n.box[2],L=n.length
   // Exact cubic Timoshenko shape corresponding to the element's shear
   // parameter: endpoints and derivative roots, not end-difference as fit.
   function peak(I,c,rot,sign){
    const phi=12*q.E*I/(5/6*q.G*n.area*L*L),a=disp[c],b=disp[6+c],r=disp[rot]*sign,t=disp[6+rot]*sign
    const poly=[a*(1+phi),(-phi*a+phi*b)+L*r*(1+phi/2)-L*t*phi/2,(-3*a+3*b)-L*r*(2+phi/2)+L*t*(-1+phi/2),2*a-2*b+L*(r+t)].map(v=>v/(1+phi))
    const lo=Math.max(0,(zLo-z0)/L),hi=Math.min(1,(zHi-z0)/L)
    if(lo>hi)return null
    const [A,B,C,D]=poly,disc=4*C*C-12*D*B,roots=Math.abs(D)>1e-12&&disc>=0?[(-2*C+Math.sqrt(disc))/(6*D),(-2*C-Math.sqrt(disc))/(6*D)]:Math.abs(C)>1e-12&&Math.abs(D)<=1e-12?[-B/(2*C)]:[]
    return Math.max(...[lo,hi,...roots.filter(x=>x>lo&&x<hi)].map(x=>Math.abs(A+B*x+C*x*x+D*x*x*x)))
   }
   const fittedFloorPeakXmm=peak(n.Iy,0,4,1),fittedFloorPeakYmm=peak(n.Ix,1,3,-1)
   return {id:n.id,fittedFloorPeakXmm,fittedFloorPeakYmm,endDisplacementMm:[0,1,2].map(i=>disp[i+6]-disp[i]),lowerForceKn:endForce.slice(0,3).map(v=>v/1000),
    lowerMomentKnm:endForce.slice(3,6).map(v=>v/1e6),upperForceKn:endForce.slice(6,9).map(v=>v/1000),upperMomentKnm:endForce.slice(9,12).map(v=>v/1e6),
    grossNormalStressMpa:stress,actualShoeRotationAndShearAccepted:false}
  })
  const heads=[0,model.headEdgeIndex].map((j,i)=>({id:model.headIds[i],footReactions:pts.filter(p=>p.id===`lower-0-0-${j}`||p.id===`lower-0-1-${j}`).map(p=>({at:p.point,reactionKn:p.reactionKn})),
   reactionKn:pts.filter(p=>p.id===`lower-0-0-${j}`||p.id===`lower-0-1-${j}`).reduce((s,p)=>add(s,p.reactionKn),[0,0,0])}))
  return {forces,guideDisplacementMm:guideLoads.map(g=>g.loadNodeIds.reduce((v,id,i)=>v+u[byId.get(id).dof+1]*g.weights[i],0)),
   heads,forceResidualKn:sumF,momentResidualKnm:sumM,maxBarGrossStressMpa:Math.max(...rows.map(x=>Math.abs(x.grossStressMpa))),
   maxEulerRatio:Math.max(...rows.map(x=>x.compressionOverEuler)),criticalBars:rows.sort((a,b)=>b.compressionOverEuler-a.compressionOverEuler).slice(0,6),through,
   foundationResistanceAccepted:false,rigidFootAndRigidShoePlateComparisonOnly:true}
 }
 return {C,action}
}
function geometry(s,q,model,native){
 const allowance=2*q.settingEachMm+q.motionMm+q.weldToeMm,pieces=[...native.stock.units,...native.stock.closures]
 const seat=native.geometry.seats.find(x=>x.id==='portal-court/west')
 const pad=[...seat.padRect.slice(0,2),seat.padZ[0],...seat.padRect.slice(2),seat.padZ[1]]
 const steel=[...seat.steelContact.slice(0,2),native.geometry.steelZ[0],...seat.steelContact.slice(2),native.geometry.steelZ[1]]
 const walls=s.had.upperWalls,returnWall=walls.find(x=>x.id==='rear-west-return'),rear=walls.find(x=>x.id==='rear-west')
 const furniture=Object.entries(s.had.upperFurniture).map(([id,r])=>({id,rect:[r[0],r[1],r[0]+r[2],r[1]+r[3]]}))
 const wallRect=[returnWall.structuralCore[0],returnWall.a[1],returnWall.structuralCore[1],returnWall.b[1]]
 const rearRect=[rear.a[0],rear.structuralCore[0],rear.b[0],rear.structuralCore[1]]
 const memberR=q.memberSide/Math.SQRT2
 const crossings=model.crossingNecks.map(n=>{
  const p=plan(n.box),rows=nearest(p,pieces,allowance),direct=n.id.endsWith('2')?nearest([p[0],q.directNorthY-n.depth/2,p[2],q.directNorthY+n.depth/2],pieces,allowance):null
  const x=(p[0]+p[2])/2,shoeAt=z=>box([x,(p[1]+p[3])/2,z],[q.shoeXY[0]/2,q.shoeXY[1]/2,q.shoeThicknessMm/2])
  const shoes=[shoeAt(q.bottomCouplerZ),shoeAt(q.topCouplerZ)]
  const topFurniture=nearest(plan(shoes[1]),furniture,allowance).slice(0,4)
  // Horizontal socket approaches the exposed roomward face; this is a full
  // swept length, not an axial socket that is smaller than its access hole.
  const socketAt=z=>[x-q.shoeXY[0]/2-q.toolLengthMm,p[1]+n.depth/2-q.toolDiameterMm/2,z-q.toolDiameterMm/2,
   x-q.shoeXY[0]/2,p[1]+n.depth/2+q.toolDiameterMm/2,z+q.toolDiameterMm/2]
  const socket=[socketAt(q.bottomCouplerZ),socketAt(q.topCouplerZ)]
  const cap=s.grid.heads.find(h=>h.id==='P28')
  const capReserve=n.id.endsWith('0')?Math.min(p[0]-(cap.xy[0]-cap.capXY[0]/2),p[1]-(cap.xy[1]-cap.capXY[1]/2),cap.xy[0]+cap.capXY[0]/2-p[2],cap.xy[1]+cap.capXY[1]/2-p[3])-allowance:null
  const topWardrobe=furniture.find(f=>f.id==='bed4-island-wardrobe'),directRect=direct?[p[0],q.directNorthY-n.depth/2,p[2],q.directNorthY+n.depth/2]:null
  return {id:n.id,box:n.box,nearestFloor:rows.slice(0,4),floorClear:rows[0].marginMm>0,padGapMm:sep3(n.box,pad)-allowance,portalSteelGapMm:sep3(n.box,steel)-allowance,
   capReserve,shoes,socket,toolNotThroughNeck:true,minimumToolPocketClearDiameterMm:q.toolDiameterMm+2*( allowance+q.elbowClearMm),
   lowerToolCeilingReserveMm:native.geometry.groundClear-socket[0][5]-allowance,upperToolFloorReserveMm:socket[1][2]-native.geometry.firstFfl-allowance,
   topFurniture,upperCoreGapMm:sep(p,wallRect)-allowance,upperRearCoreGapMm:sep(p,rearRect)-allowance,
   directP29:{floor:direct?.slice(0,4)??null,wardrobeGapMm:directRect?sep(directRect,topWardrobe.rect)-allowance:null},
   actualWorkerRouteAndReversibleCouplerAccepted:false}
 })
 const stems=model.necks.filter(n=>n.id.includes('stem')).map(n=>{
  const inFloor=n.box[2]-allowance-50<native.stock.zMm[1]&&n.box[5]+allowance+50>native.stock.zMm[0]
  return {id:n.id,box:n.box,verticalFloorReserveMm:Math.max(native.stock.zMm[0]-n.box[5],n.box[2]-native.stock.zMm[1])-50-allowance,
   nearestFloor:inFloor?nearest(plan(n.box),pieces,allowance)[0]:null,
   padGapMm:sep3(n.box,pad)-allowance,portalSteelGapMm:sep3(n.box,steel)-allowance}
 })
 const nonNeckFloor=[],steelHits=[],roofHits=[],archHits=[],furnitureHits=[]
 const roofUnder=(x,y)=>{const r=s.collector.roof,d=Math.min(x,y,r.shell-x,r.shell-y);return r.eaves+Math.min(d,r.courtInset-d)*Math.tan(r.pitchDeg*Math.PI/180)-r.buildDepth}
 for(const b of model.bars){
  const a=b.aPoint,c=b.bPoint,reach=memberR+allowance
  const clipFloor=clip(a,c,2,native.stock.zMm[0]-50-reach,native.stock.zMm[1]+50+reach)
  if(clipFloor){const p=plan(memberBox(...clipFloor,memberR));const k=nearest(p,pieces,allowance)[0];if(k.marginMm<=0)nonNeckFloor.push({id:b.id,...k})}
  for(const [name,o] of [['pad',pad],['portal',steel]]){
   const z=clip(a,c,2,o[2]-reach,o[5]+reach)
   if(z){const m=sep3(memberBox(...z,memberR),o)-allowance;if(m<=0)steelHits.push({id:b.id,stock:name,marginMm:m})}
  }
  const bnd=expand(b.box,allowance)
  if(bnd[5]>s.collector.ceiling.topZ){
   const v=Math.min(...[bnd[0],bnd[3]].flatMap(x=>[bnd[1],bnd[4]].map(y=>roofUnder(x,y))))-bnd[5]
   if(v<=0)roofHits.push({id:b.id,marginMm:v})
  }
  if(bnd[2]<native.geometry.firstFfl+2200&&bnd[5]>native.geometry.firstFfl){
   const r=nearest(plan(b.box),furniture,allowance)[0];if(r.marginMm<=0)furnitureHits.push({id:b.id,...r})
  }
  // Conservative swept segment clipped to actual upper court/garden core
  // bands, with both side settings. Check the radial outer arch extent.
  for(const [side,y,wall] of [['court',s.collector.wallCoreFaces.court,'court-north'],['garden',s.collector.wallCoreFaces.garden,'outer-north']]){
   const cl=clip(a,c,1,y[0]-reach,y[1]+reach)
   if(!cl)continue
   const bounds=expand(memberBox(...cl,memberR),allowance)
   if(bounds[5]<native.geometry.firstFfl)continue
   for(const arch of native.geometry.arches.filter(v=>v.wall===wall)){
    const g=archGeometry(arch,native.geometry.firstFfl),lo=Math.max(g.extX[0],bounds[0]),hi=Math.min(g.extX[1],bounds[3]);if(lo>hi)continue
    const d=Math.max(lo-g.centre,g.centre-hi,0),z=g.centreZ+Math.sqrt(Math.max(0,g.ro*g.ro-d*d))
    if(bounds[2]<=z)archHits.push({id:b.id,arch:g.id,marginMm:bounds[2]-z})
   }
  }
 }
 const rigidBoxChecks=model.rigidBoxes.map(b=>{
  const floorZ=native.stock.zMm,overFloor=b.box[2]-allowance-50<floorZ[1]&&b.box[5]+allowance+50>floorZ[0]
  const attached=new Set(b.attach),nonincident=[]
  for(const m of model.bars){
   if(attached.has(m.a)||attached.has(m.b))continue
   const cl=clip(m.aPoint,m.bPoint,2,b.box[2]-memberR,b.box[5]+memberR)
   if(cl){const margin=sep3(memberBox(...cl,memberR),b.box);if(margin<=0)nonincident.push({id:m.id,marginMm:margin})}
  }
  const c=crossings.find(n=>b.id.startsWith(n.id+'-')),tool=c.socket[b.id.includes('-low-')?0:1]
  return {id:b.id,box:b.box,floorStock:overFloor?nearest(plan(b.box),pieces,allowance)[0]:null,
   padGapMm:sep3(b.box,pad)-allowance,steelGapMm:sep3(b.box,steel)-allowance,
   upperFurniture:b.box[5]>native.geometry.firstFfl?nearest(plan(b.box),furniture,allowance)[0]:null,
   nonincidentMemberEnvelopeHits:nonincident,ownToolSweepMarginMm:sep3(b.box,tool)-allowance,
   actualOpenToolPocketAndBoxStiffnessAccepted:false}
 })
 const allEnvelope=[...model.bars,...model.rigidBoxes,...model.necks].map(b=>b.box)
 const upperEnvelope=allEnvelope.filter(b=>b[5]>native.geometry.firstFfl),lowerEnvelope=allEnvelope.filter(b=>b[2]<native.geometry.firstFfl)
 const enclosure=boxes=>[Math.min(...boxes.map(b=>b[0])),Math.min(...boxes.map(b=>b[1])),Math.max(...boxes.map(b=>b[3])),Math.max(...boxes.map(b=>b[4]))]
 const newUpperWallBoundary=enclosure(upperEnvelope),newLowerWallBoundary=enclosure(lowerEnvelope)
 const occupiedReturn=upperEnvelope.some(b=>sep(plan(b),wallRect)<0),occupiedRear=upperEnvelope.some(b=>sep(plan(b),rearRect)<0)
 const lowerWall=s.had.groundWalls.find(w=>w.id==='loggia-west-weather')
 const substitution=(w,all)=>{const x=[all[0],all[2]],f=w.finishedFaces;return {id:w.id,authoredCore:w.structuralCore,authoredFinishedFaces:f,
   sweptStockX:x,settingAndMovementEnvelopeX:[x[0]-allowance,x[1]+allowance],minimumWestFaceChangeMm:Math.max(0,f[0]-x[0]+allowance),
   minimumEastFaceChangeMm:Math.max(0,x[1]+allowance-f[1]),actualWallSubstitutionAndProtectedRouteAccepted:false}}
 const wallSubstitutions=[substitution(returnWall,newUpperWallBoundary),substitution(lowerWall,newLowerWallBoundary)]
 return {allowance,pieces:pieces.length,crossings,stems,nonNeckFloor,steelHits,roofHits,archHits,furnitureHits,
  newUpperWallBoundary,newLowerWallBoundary,occupiedReturn,occupiedRear,rigidBoxChecks,wallSubstitutions,dryFrameSubstitutionRequired:true,
  wallFireThermalWaterClosureAccepted:false,completeFittedRenewalAccepted:false}
}
export function compileSplit(s=readSplitInputs(),q=splitChoice,native=s.native){
 validateCollectorNative(native)
 assert(q.settingEachMm>=20&&q.motionMm>=3&&q.weldToeMm>=4&&q.E===s.loaded.section.steelEMpa&&q.G===s.loaded.section.shearModulusMpa&&q.toolDiameterMm===2*s.loaded.choice.anchorToolRadiusMm)
 const model=makeFrame(s,q),g=geometry(s,q,model,native),e=elasticFrame(model,q,native)
 const current=native.identity===s.native.identity
 const massKg=[...model.bars,...model.necks,...model.rigidBoxes].reduce((v,b)=>v+b.massKg,0)
 // Guide link is a finite, roomward 20×78 plate bending about Z, not
 // simultaneous roof acceptance. Include its ideal rigid-root flex.
 const mastFaceX=s.guide.mastCentreMm[0]-s.loaded.collectorChoice.mastWidthXMm/2
 const frameFaceX=q.upperFrameX+q.sheetHalfWidth+q.memberSide/2
 const L=mastFaceX-frameFaceX,linkArea=q.linkThickness*q.linkWidthY,I=q.linkThickness*q.linkWidthY**3/12
 const linkC=1000*(L**3/(3*q.E*I)+L/(q.G*linkArea*5/6))
 const link={lengthMm:L,box:[frameFaceX,s.guide.mastCentreMm[1]-q.linkWidthY/2,s.guide.rows[0].rowZMm[0]-q.linkThickness/2,mastFaceX,s.guide.mastCentreMm[1]+q.linkWidthY/2,s.guide.rows[0].rowZMm[0]+q.linkThickness/2],
  ceilingReserveMm:s.guide.rows[0].rowZMm[0]-q.linkThickness/2-g.allowance-s.collector.ceiling.topZ,
  mastSideToeReserveMm:(s.loaded.collectorChoice.mastWidthYMm-q.linkWidthY)/2-q.weldToeMm-1,
  lateralComplianceMmPerKn:[[linkC,0],[0,linkC]],actualWeldAndReversibleGuideLinkAccepted:false}
 const directCases=current?s.guide.rows.map(r=>({id:r.id,...e.action(r.forceOnReceiverKn)})):null
 const gravity=e.action([0,0])
 const weights=[...model.bars,...model.necks].map(b=>({pointMm:midpoint(b.aPoint??model.byId.get(b.a).point,b.bPoint??model.byId.get(b.b).point).slice(0,2),weightKn:b.massKg*9.81/1000})).concat(model.rigidBoxes.map(b=>({pointMm:b.centroid.slice(0,2),weightKn:b.massKg*9.81/1000})))
 const nodes=model.nodes.map(({id,point,fixed,master})=>({id,point,fixed,master}))
 const coupled=current?coupleMastRows({prior:s.guide,loaded:s.loaded,grid:s.grid,foundation:s.foundation,nativeStock:s.native.stock},{receiverComplianceMmPerKn:e.C,linkComplianceMmPerKn:link.lateralComplianceMmPerKn,receiverFreeDisplacementMm:gravity.guideDisplacementMm,headIds:model.headIds,weights,loadPointXyMm:s.guide.mastCentreMm}):null
 const coupledCases=coupled?.rows.map(c=>({id:c.id,paired:c,frame:e.action(c.forceOnReceiverKn)}))??null
 const worstX=coupledCases?Math.max(...coupledCases.flatMap(c=>c.frame.through.filter(n=>n.id==='neck-2').map(n=>n.fittedFloorPeakXmm))):null
 const actualWest=native.stock.units.find(n=>n.id==='north-west-inner/P1'),actualEast=native.stock.units.find(n=>n.id==='over-loggia/P1')
 const gap=actualEast.rect[0]-actualWest.rect[2],requiredNorthSlotMm=worstX===null?null:q.northSection[0]+2*(2*q.settingEachMm+q.weldToeMm+Math.max(q.motionMm,worstX))
 const proposed=q.proposedNorthSlotWidthMm??null
 const centreX=q.northNeckX??q.neckX,proposedFaces=proposed===null?null:q.preserveWestFloorEdge?[actualWest.rect[2],actualWest.rect[2]+proposed]:[centreX-proposed/2,centreX+proposed/2]
 const westBearing=actualWest.bearings.find(b=>b.supportId==='loggia-west-weather'),eastBearing=actualEast.bearings.find(b=>b.supportId==='loggia-west-weather')
 const proposedLedges=proposedFaces?[
  {id:actualWest.id,oldSeat:westBearing,shiftMm:proposedFaces[0]-actualWest.rect[2],bearingIfExistingSeat:westBearing.afterPositionLossMm+proposedFaces[0]-actualWest.rect[2],newBearingIntervalMm:[proposedFaces[0]-westBearing.nominalMm,proposedFaces[0]]},
  {id:actualEast.id,oldSeat:eastBearing,shiftMm:proposedFaces[1]-actualEast.rect[0],bearingIfExistingSeat:eastBearing.afterPositionLossMm-(proposedFaces[1]-actualEast.rect[0]),newBearingIntervalMm:[proposedFaces[1],proposedFaces[1]+eastBearing.nominalMm]}
 ]:null
 const floorLedger=read('steel-precast-upper-envelope-core.json')
 assert.equal(floorLedger.source.caseDigest,s.native.basis.caseDigest,'stale existing floor case')
 const existingFloorDuties=[actualWest,actualEast].map((u,i)=>{const f=floorLedger.floorProducts.find(v=>v.id===u.id),k=i===0?1:0
  return {id:u.id,sourceCaseDigest:floorLedger.source.caseDigest,permanentKn:f.permanent.reactionsKn[k],variableKn:f.variable.reactionsKn[k],ultimateKn:f.ultimate.reactionsKn[k],
   existingOnly:true,newGeometryRequiresFreshNativeLedger:true}})
 const splitY=actualWest.rect[1],joint=s.native.settings.jointMm,northStart=splitY+joint
 const reAuthoredEastUnits=q.preserveWestFloorEdge&&proposedFaces?{
   priorId:actualEast.id,southUnit:[actualEast.rect[0],actualEast.rect[1],actualEast.rect[2],splitY],
   closure:[actualEast.rect[0],splitY,actualEast.rect[2],northStart],
   northUnit:[proposedFaces[1],northStart,actualEast.rect[2],actualEast.rect[3]],
   unitWidthsMm:[splitY-actualEast.rect[1],actualEast.rect[3]-northStart],jointMm:joint,
   allNewUnitBearingsAndLoadsRequireNativeReplay:true
  }:null
 const girder=s.grid.girders['loggia-W'],girderRect=[girder.datum-girder.width/2,girder.extent[0],girder.datum+girder.width/2,girder.extent[1]]
 const ledgePlanWithinGirder=proposedLedges?.map((l,i)=>{const u=i===0?actualWest:actualEast,r=[l.newBearingIntervalMm[0],i===1&&reAuthoredEastUnits?northStart:u.rect[1],l.newBearingIntervalMm[1],u.rect[3]]
  const pad=native.geometry.seats.find(x=>x.id==='portal-court/west').padRect
  return {id:l.id,rect:r,nominalPadPlanSeparationMm:sep(r,pad),projectedGirderReserveMm:Math.min(r[0]-girderRect[0],r[1]-girderRect[1],girderRect[2]-r[2],girderRect[3]-r[3]),
   actualNewVerticalContinuousReceiverAccepted:false}})??null
 const ribSweep=reAuthoredEastUnits?(()=>{
  const y0=northStart,y1=actualEast.rect[3],r=q.memberSide/Math.SQRT2,allow=g.allowance,candidates=[]
  for(const b of model.bars){let c=clip(b.aPoint,b.bPoint,2,q.baseZ-r-allow,native.stock.zMm[0]+r+allow)
   if(c)c=clip(...c,1,y0-r-allow,y1+r+allow)
   if(c)candidates.push({id:b.id,eastMm:Math.max(c[0][0],c[1][0])+r})}
  for(const b of [...model.necks,...model.rigidBoxes])if(b.box[1]-allow<y1&&b.box[4]+allow>y0&&b.box[2]-allow<native.stock.zMm[0]&&b.box[5]+allow>q.baseZ)candidates.push({id:b.id,eastMm:b.box[3]})
  const worst=candidates.sort((a,b)=>b.eastMm-a.eastMm)[0]
  return {stripY:[y0,y1],worst,strictWestFaceMm:worst.eastMm+allow,trialWestFaceMm:proposedFaces[1],marginMm:proposedFaces[1]-worst.eastMm-allow,
   actualRibConstructionAndResistanceAccepted:false}
 })():null
 const actualSideReserves=proposedFaces&&requiredNorthSlotMm!==null?[centreX-proposedFaces[0]-requiredNorthSlotMm/2,proposedFaces[1]-centreX-requiredNorthSlotMm/2]:null
 const northSlot={actual:[actualWest.rect[2],actualEast.rect[0]],gapMm:gap,peakElasticXmm:worstX,requiredStrictWidthMm:requiredNorthSlotMm,
  proposedWidthMm:proposed,proposedFaces,proposedLedges,reAuthoredEastUnits,ribSweep,existingFloorDuties,girderRect,ledgePlanWithinGirder,proposedSideReservesMm:actualSideReserves,
  actualNewLedgeGeometryAndLoadPathAccepted:false,
  excessRequiredMm:requiredNorthSlotMm===null?null:Math.max(0,requiredNorthSlotMm-gap),reAuthoredFloorPiecesRequired:requiredNorthSlotMm!==null&&requiredNorthSlotMm>=gap,
  nativeStockCutAllowed:false}
 const priorNativeIdentity=s.native.identity
 const receipts={geometry:digest([native.identity,q,g]),structural:current?digest([q,priorNativeIdentity,e.C,gravity,coupledCases]):null,unrelated:s.collector.inheritedUnrelated}
 return {schema:'str-court-east-two-head-split/1',candidate:q,priorNativeIdentity,geometry:g,interference:interference(model,q),nodes,bars:model.bars,necks:model.necks,rigidBoxes:model.rigidBoxes,
  loadPointXyMm:s.guide.mastCentreMm,guideLoads:model.guideLoads,receiverComplianceMmPerKn:e.C,link,headIds:model.headIds,
  directCases,gravity,coupledCases,northSlot,weights,massKg,siteResistance:null,nativeCurrent:current,receipts,simultaneousHouseState:false,receiverAcceptance:false,renewalAcceptance:false,physicalAcceptance:false,
  conclusion:'Split the reversible receiver at the floor. Two permanent finite through-carriers, upper guide space truss and lower two-head braced frame are independent of the renewable rail. Formed dry wall substitution, actual shear/rotation connections, shaft stiffness and tool/worker routes are obligations, not a result of this optimistic fixed-foot comparison.'}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(compileSplit(readSplitInputs(),splitBoxChoice),null,2))
