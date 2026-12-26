// Finite planar axial frame comparison. No product, joint, shaft, site or
// out-of-plane approval. Geometry and simultaneous actions are explicit.
import assert from 'node:assert/strict'
const finite=Number.isFinite,positive=x=>finite(x)&&x>0
const close=(a,b,tol=1e-7)=>Math.abs(a-b)<=tol*Math.max(1,Math.abs(a),Math.abs(b))
const zeros=n=>Array.from({length:n},()=>Array(n).fill(0)),vec=n=>Array(n).fill(0)
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
export function rectangularTube(widthMm,depthMm,wallMm){
  assert([widthMm,depthMm,wallMm].every(positive)&&2*wallMm<Math.min(widthMm,depthMm),'Invalid tube')
  const areaMm2=widthMm*depthMm-(widthMm-2*wallMm)*(depthMm-2*wallMm)
  const iYmm4=(widthMm*depthMm**3-(widthMm-2*wallMm)*(depthMm-2*wallMm)**3)/12
  const iZmm4=(depthMm*widthMm**3-(depthMm-2*wallMm)*(widthMm-2*wallMm)**3)/12
  return {widthMm,depthMm,wallMm,areaMm2,minIMm4:Math.min(iYmm4,iZmm4),iYmm4,iZmm4}
}
/** Wrench transfer through a finite positive coupled adapter: extrapolating
 * weights are real reverse forces, not a moment accepted by a pin. */
export function coupleAdapter(sourceZ,receiverZ){
  assert(sourceZ.length===2&&receiverZ.length===2&&[...sourceZ,...receiverZ].every(finite)&&sourceZ[1]>sourceZ[0]&&receiverZ[1]>receiverZ[0],'Invalid row elevations')
  const pitch=receiverZ[1]-receiverZ[0],top=sourceZ.map(z=>(z-receiverZ[0])/pitch),A=[top.map(t=>1-t),top]
  const transfer=q=>{
    assert(q.length===2&&q.every(finite),'Missing adapter row forces')
    const f=A.map(r=>dot(r,q))
    assert(close(f[0]+f[1],q[0]+q[1])&&close(dot(f,receiverZ),dot(q,sourceZ)),'Adapter wrench transfer failed')
    return f
  }
  const back=u=>[0,1].map(i=>A[0][i]*u[0]+A[1][i]*u[1])
  const compliance=C=>[0,1].map(i=>[0,1].map(j=>[0,1].reduce((v,k)=>v+[0,1].reduce((w,l)=>w+A[k][i]*C[k][l]*A[l][j],0),0)))
  return {A,transfer,back,compliance,sourceZ,receiverZ,actualMomentConnectionAccepted:false}
}
// Every DOF is translation in mm, every coefficient kN/mm. Reject a
// mechanism instead of adding an artificial stabilizing spring.
function cholesky(K){
  const n=K.length,L=zeros(n),max=Math.max(...K.map((r,i)=>Math.abs(r[i])))
  assert(positive(max),'Missing structural stiffness')
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
    assert(close(K[i][j],K[j][i]),'Nonsymmetric elastic stiffness')
    const s=K[i][j]-L[i].slice(0,j).reduce((v,l,k)=>v+l*L[j][k],0)
    if(i===j){assert(s>max*1e-12,'Axial frame mechanism or ill-conditioned restraints');L[i][j]=Math.sqrt(s)}
    else L[i][j]=s/L[j][j]
  }
  return L
}
function solve(L,b){
  const n=b.length,x=vec(n),y=vec(n)
  for(let i=0;i<n;i++)y[i]=(b[i]-dot(L[i].slice(0,i),y.slice(0,i)))/L[i][i]
  for(let i=n-1;i>=0;i--)x[i]=(y[i]-x.slice(i+1).reduce((v,a,k)=>v+a*L[i+1+k][i],0))/L[i][i]
  return x
}
/** Nodes mm, forces kN, E N/mm². Per-head spring null=ideal fixed,
 * positive=explicit trial kN/mm; no zero or implicit restraint. */
export function buildAxialReceiver(input){
  const {nodes,members,supports,guideNodeIds,steelEMpa,densityKgM3=7850,gravityMps2=9.81,steelComparisonMpa}=input
  assert(nodes?.length>=3&&members?.length&&supports?.length===2&&guideNodeIds?.length===2,'Incomplete two-head layout')
  assert([steelEMpa,densityKgM3,gravityMps2,steelComparisonMpa].every(positive),'Missing material comparison')
  const byId=new Map()
  nodes.forEach((n,i)=>{
    assert(typeof n.id==='string'&&n.id&&!byId.has(n.id)&&[n.yMm,n.zMm].every(finite),'Invalid or duplicate node')
    assert(!nodes.slice(0,i).some(p=>p.yMm===n.yMm&&p.zMm===n.zMm),'Coincident unmerged joint')
    byId.set(n.id,i)
  })
  const idx=id=>{assert(byId.has(id),'Unknown receiver node '+id);return byId.get(id)}
  const n=2*nodes.length,K=zeros(n),kg=vec(n),ids=new Set(),pairs=new Set()
  const physicalMembers=members.map(m=>{
    assert(typeof m.id==='string'&&m.id&&!ids.has(m.id)&&[m.areaMm2,m.minIMm4].every(positive),'Invalid member stock')
    ids.add(m.id)
    const a=idx(m.a),b=idx(m.b),pair=[a,b].sort((p,q)=>p-q).join(':')
    assert(a!==b&&!pairs.has(pair),'Duplicate/coincident member');pairs.add(pair)
    const dy=nodes[b].yMm-nodes[a].yMm,dz=nodes[b].zMm-nodes[a].zMm,len=Math.hypot(dy,dz)
    assert(positive(len),'Zero member length')
    const c=dy/len,s=dz/len,d=[2*a,2*a+1,2*b,2*b+1],v=[-c,-s,c,s]
    const axialStiffnessKnPerMm=steelEMpa*m.areaMm2/(1000*len)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)K[d[i]][d[j]]+=axialStiffnessKnPerMm*v[i]*v[j]
    const massKg=m.areaMm2*len*densityKgM3*1e-9,weightKn=massKg*gravityMps2/1000
    kg[2*a+1]-=weightKn/2;kg[2*b+1]-=weightKn/2
    return {...m,lengthMm:len,massKg,weightKn,axialStiffnessKnPerMm,pinnedEulerComparisonKn:Math.PI**2*steelEMpa*m.minIMm4/(1000*len**2),d,v}
  })
  assert(supports[0].node!==supports[1].node&&nodes[idx(supports[0].node)].yMm!==nodes[idx(supports[1].node)].yMm,'Two separated heads are mandatory')
  assert(nodes[idx(supports[0].node)].zMm===nodes[idx(supports[1].node)].zMm,'Unsupported differing base datums')
  const supportDofs=new Map()
  for(const s of supports)for(const [j,k] of [s.lateralKnPerMm,s.axialKnPerMm].entries()){
    assert(k===null||positive(k),'Unknown/zero head stiffness cannot be solved')
    supportDofs.set(2*idx(s.node)+j,k)
  }
  const Ktotal=K.map(r=>r.slice()),free=[]
  for(let i=0;i<n;i++){
    if(supportDofs.get(i)===null)continue
    free.push(i);const k=supportDofs.get(i)
    if(k!==undefined)Ktotal[i][i]+=k
  }
  const L=cholesky(free.map(i=>free.map(j=>Ktotal[i][j])))
  assert(guideNodeIds[0]!==guideNodeIds[1],'Two distinct guide levels required')
  const guides=guideNodeIds.map(id=>2*idx(id))
  assert(guides.every(d=>free.includes(d))&&nodes[guides[0]/2].zMm!==nodes[guides[1]/2].zMm,'Invalid guide rows')
  function response(guideForcesKn,{selfWeight=true,extraNodalLoads=[]}={}){
    assert(guideForcesKn.length===2&&guideForcesKn.every(finite),'Missing simultaneous row forces')
    const f=selfWeight?kg.slice():vec(n)
    guideForcesKn.forEach((v,i)=>{f[guides[i]]+=v})
    for(const load of extraNodalLoads){
      assert([load.fyKn,load.fzKn].every(finite),'Invalid nodal load')
      const d=idx(load.node)*2;f[d]+=load.fyKn;f[d+1]+=load.fzKn
    }
    const ur=solve(L,free.map(i=>f[i])),u=vec(n)
    free.forEach((d,i)=>{u[d]=ur[i]})
    const internal=K.map(row=>dot(row,u)),r=internal.map((v,i)=>v-f[i])
    for(let i=0;i<n;i++)if(!supportDofs.has(i))assert(close(r[i],0,1e-6),'Unbalanced free receiver joint')
    const headReactions=supports.map(s=>{
      const d=2*idx(s.node),p=nodes[d/2]
      if(s.lateralKnPerMm!==null)assert(close(r[d],-s.lateralKnPerMm*u[d],1e-6),'Shear spring force inconsistent')
      if(s.axialKnPerMm!==null)assert(close(r[d+1],-s.axialKnPerMm*u[d+1],1e-6),'Axial spring force inconsistent')
      return {id:s.id??s.node,node:s.node,yMm:p.yMm,zMm:p.zMm,fyKn:r[d],fzKn:r[d+1],positiveFzMeansCompression:true,headResistanceAccepted:false}
    })
    const y0=headReactions[0].yMm,z0=headReactions[0].zMm
    let fy=0,fz=0,mx=0
    nodes.forEach((p,i)=>{
      const ry=f[2*i]+(supportDofs.has(2*i)?r[2*i]:0),rz=f[2*i+1]+(supportDofs.has(2*i+1)?r[2*i+1]:0)
      fy+=ry;fz+=rz;mx+=((p.yMm-y0)*rz-(p.zMm-z0)*ry)/1000
    })
    assert([fy,fz,mx].every(a=>close(a,0,1e-6)),'Receiver global planar equilibrium failed')
    const memberActions=physicalMembers.map(m=>{
      const axialKn=m.axialStiffnessKnPerMm*dot(m.v,m.d.map(d=>u[d])),stressMpa=axialKn*1000/m.areaMm2
      return {id:m.id,a:m.a,b:m.b,axialKn,positiveMeansTension:true,grossStressMpa:stressMpa,
        grossComparisonRatio:Math.abs(stressMpa)/steelComparisonMpa,
        pinnedEulerCompressionComparisonRatio:Math.max(0,-axialKn)/m.pinnedEulerComparisonKn,actualMemberResistanceAccepted:false}
    })
    return {guideForcesKn,guideDisplacementMm:guides.map(i=>u[i]),headReactions,
      nodes:nodes.map((p,i)=>({id:p.id,dyMm:u[2*i],dzMm:u[2*i+1]})),memberActions,
      forceMomentResidual:[fy,fz,mx],wholeSpaceEquilibriumAccepted:false,actualResistanceAccepted:false}
  }
  const unit=[response([1,0],{selfWeight:false}),response([0,1],{selfWeight:false})]
  const receiverComplianceMmPerKn=guides.map((_,i)=>unit.map(r=>r.guideDisplacementMm[i]))
  assert(close(receiverComplianceMmPerKn[0][1],receiverComplianceMmPerKn[1][0]),'Reciprocal compliance failed')
  const receiverFreeDisplacementMm=response([0,0]).guideDisplacementMm
  return {nodes,physicalMembers:physicalMembers.map(({d,v,...m})=>m),supports,
    massKg:physicalMembers.reduce((a,m)=>a+m.massKg,0),selfWeightKn:physicalMembers.reduce((a,m)=>a+m.weightKn,0),
    weightPoints:physicalMembers.map(m=>({id:m.id,yMm:(nodes[idx(m.a)].yMm+nodes[idx(m.b)].yMm)/2,zMm:(nodes[idx(m.a)].zMm+nodes[idx(m.b)].zMm)/2,weightKn:m.weightKn})),
    receiverComplianceMmPerKn,receiverFreeDisplacementMm,response,
    assumption:'Pin-jointed planar axial comparison; joints, lateral stability, actual foundation and fitted renewal held',actualStructuralAcceptance:false}
}

// Stepped continuous link under Y force at first point, rigid coupled
// receiver at last. Euler energy: shear and joint flexibility omitted.
export function steppedLinkBound(points,tube,steelEMpa){
  assert(points.length>=2&&points.every(p=>p.length===3&&p.every(finite))&&positive(steelEMpa),'Invalid stepped link')
  const {areaMm2,iYmm4,iZmm4,depthMm,widthMm}=tube
  assert([areaMm2,iYmm4,iZmm4,depthMm,widthMm].every(positive),'Invalid link section')
  const origin=points[0],integral=(a,b,l)=>l*(a*a+a*b+b*b)/3
  let axial=0,bendingX=0,bendingZ=0,lengthMm=0,maxGrossStressPerKn=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],l=Math.hypot(...b.map((v,k)=>v-a[k]))
    assert(positive(l),'Zero length link segment')
    const cy=(b[1]-a[1])/l
    lengthMm+=l;axial+=1000*l*cy*cy/(steelEMpa*areaMm2)
    bendingX+=1000*integral(origin[2]-a[2],origin[2]-b[2],l)/(steelEMpa*iYmm4)
    bendingZ+=1000*integral(origin[0]-a[0],origin[0]-b[0],l)/(steelEMpa*iZmm4)
    for(const p of [a,b])maxGrossStressPerKn=Math.max(maxGrossStressPerKn,1000*(Math.abs(cy)/areaMm2+Math.abs(origin[2]-p[2])*depthMm/(2*iYmm4)+Math.abs(origin[0]-p[0])*widthMm/(2*iZmm4)))
  }
  return {points,tube,lengthMm,axialComplianceMmPerKn:axial,bendingXComplianceMmPerKn:bendingX,bendingZComplianceMmPerKn:bendingZ,
    optimisticComplianceMmPerKn:axial+bendingX+bendingZ,maxGrossStressPerKnMpa:maxGrossStressPerKn,
    rootMomentXKnmPerKn:-(origin[2]-points.at(-1)[2])/1000,rootMomentZKnmPerKn:(origin[0]-points.at(-1)[0])/1000,
    actualMomentConnectionAccepted:false,actualResistanceAccepted:false}
}
