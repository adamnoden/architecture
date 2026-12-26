/** G124: paired receiver flexibility and signed equilibrium. Ideal elastic
 * screens only; no site stiffness, fitted joint, global load or capacities. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {compareReceiver} from './court-east-guide-receiver.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const finite=v=>Number.isFinite(v)
const pos=v=>finite(v)&&v>0
const sum=a=>a.reduce((s,v)=>s+v,0)
const dot=(a,b)=>sum(a.map((x,i)=>x*b[i]))
const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0]
const add=(...matrices)=>[0,1].map(i=>[0,1].map(j=>sum(matrices.map(m=>m[i][j]))))
const mult=(matrix,x)=>matrix.map(row=>dot(row,x))
const zero=()=>[[0,0],[0,0]]
const point2=p=>Array.isArray(p)&&p.length===2&&p.every(finite)
const flex=(a,b,EI)=>Math.min(a,b)**2*(3*Math.max(a,b)-Math.min(a,b))/(6*EI)*1000 // mm/kN
const near=(a,b,tol=1e-7)=>Math.abs(a-b)<=tol

/** A physical linear elastic flexibility must be symmetric and PSD. Do not
 * quietly use an indefinite matrix (which could supply fictitious restraint). */
export function checkCompliance(c,label='row flexibility'){
 assert(Array.isArray(c)&&c.length===2&&c.every(point2), 'Invalid '+label)
 const scale=Math.max(Number.MIN_VALUE,...c.flat().map(Math.abs)),eps=1e-10*scale
 assert(c[0][0]>=0&&c[1][1]>=0&&Math.abs(c[0][1]-c[1][0])<=eps,'Non-reciprocal '+label)
 assert(c[0][0]*c[1][1]-c[0][1]*c[1][0]>=-eps*scale,'Indefinite '+label)
 return c
}
export function linkFlexibility(stiffnessKnPerMm){
 assert(Array.isArray(stiffnessKnPerMm)&&stiffnessKnPerMm.length===2&&stiffnessKnPerMm.every(pos),'Invalid link stiffness')
 return [[1/stiffnessKnPerMm[0],0],[0,1/stiffnessKnPerMm[1]]]
}

/** Exact Euler-Bernoulli virtual-work integral for continuous varying I.
 * Segment limits absolute Z. The support is notionally fixed at first Z;
 * finite head-pair rotations/shear are added separately, never assumed met. */
export function columnCompliance(segments,rowZMm,E){
 assert(Array.isArray(segments)&&segments.length>0&&point2(rowZMm)&&rowZMm[1]>rowZMm[0]&&pos(E),'Invalid column geometry')
 assert(segments.every((s,i)=>point2(s.zMm)&&s.zMm[1]>s.zMm[0]&&pos(s.IwMm4)&&(!i||s.zMm[0]===segments[i-1].zMm[1])),'Gapped/invalid column segments')
 assert(segments[0].zMm[0]<rowZMm[0]&&segments.at(-1).zMm[1]>=rowZMm[1],'Column does not reach the actual guide elevations')
 const c=rowZMm.map(a=>rowZMm.map(b=>1000*sum(segments.map(s=>{
  const lo=s.zMm[0],d=Math.max(0,Math.min(a,b,s.zMm[1])-lo),x=a-lo,y=b-lo
  return (x*y*d-(x+y)*d*d/2+d**3/3)/(E*s.IwMm4)
 }))))
 return checkCompliance(c,'continuous column flexibility')
}

/** Two actual vertical heads provide a coupled rotation term, not two
 * independent guide-row springs. null explicitly denotes ideal rigidity
 * for a diagnostic comparison, NOT a property of the real heads. */
export function headPairFlexibility(rowZMm,baseZ,headPitchMm,axialStiffnessKnPerMm=[null,null],lateralStiffnessKnPerMm=null){
 assert(point2(rowZMm)&&rowZMm[1]>rowZMm[0]&&finite(baseZ)&&rowZMm[0]>baseZ&&pos(headPitchMm),'Invalid head flexibility geometry')
 assert(Array.isArray(axialStiffnessKnPerMm)&&axialStiffnessKnPerMm.length===2&&[...axialStiffnessKnPerMm,lateralStiffnessKnPerMm].every(v=>v===null||pos(v)),'Invalid finite head stiffness')
 const reciprocal=k=>k===null?0:1/k
 const rotation=sum(axialStiffnessKnPerMm.map(reciprocal))/headPitchMm**2,translation=reciprocal(lateralStiffnessKnPerMm)
 return checkCompliance(rowZMm.map(a=>rowZMm.map(b=>translation+(a-baseZ)*(b-baseZ)*rotation)),'head-pair flexibility')
}

/** Independent signed equilibrium about the first actual head. The two
 * vertical normals cancel only one horizontal moment component. A chosen
 * symmetric net shear split with opposed transverse shear closes yaw
 * algebraically; its uncaptured residual overturning and resistance remain. */
export function headPairEquilibrium({pointsMm,baseZ,rowZMm,loadPointXyMm,forceKn,forceXKn=[0,0],weights}){
 assert(Array.isArray(pointsMm)&&pointsMm.length===2&&pointsMm.every(point2),'Invalid head coordinates')
 assert(pos(Math.hypot(...pointsMm[1].map((x,i)=>x-pointsMm[0][i])))&&finite(baseZ)&&point2(rowZMm)&&rowZMm[0]>baseZ&&rowZMm[1]>rowZMm[0]&&point2(loadPointXyMm)&&point2(forceKn)&&point2(forceXKn),'Invalid head actions')
 assert(Array.isArray(weights)&&weights.every(w=>point2(w.pointMm)&&finite(w.weightKn)&&w.weightKn>=0),'Invalid bare steel weights')
 const o=pointsMm[0],span=pointsMm[1].map((x,i)=>(x-o[i])/1000),pitch=Math.hypot(...span),u=span.map(x=>x/pitch),v=[u[1],-u[0]]
 const W=sum(weights.map(w=>w.weightKn)),fy=sum(forceKn),fx=sum(forceXKn)
 const m=[
  -sum(forceKn.map((f,i)=>f*(rowZMm[i]-baseZ)/1000)) - sum(weights.map(w=>w.weightKn*(w.pointMm[1]-o[1])/1000)),
  sum(forceXKn.map((f,i)=>f*(rowZMm[i]-baseZ)/1000)) + sum(weights.map(w=>w.weightKn*(w.pointMm[0]-o[0])/1000)),
  (fy*(loadPointXyMm[0]-o[0])-fx*(loadPointXyMm[1]-o[1]))/1000
 ]
 const north=-dot(m.slice(0,2),v)/pitch,south=W-north
 const half=[-fx/2,-fy/2],opposed=(m[2]+cross2(span,half))/pitch
 const nxy=half.map((x,i)=>x+opposed*v[i]),sxy=nxy.map((x,i)=>(i===1?-fy:-fx)-x)
 const residual=[m[0]+span[1]*north,m[1]-span[0]*north,m[2]+cross2(span,nxy)]
 const residualForce=[fx+sxy[0]+nxy[0],fy+sxy[1]+nxy[1],north+south-W]
 return {pointsMm,pitchMm:pitch*1000,baseZ,externalFyKn:fy,externalFxKn:fx,weightKn:W,externalMomentKnm:m,
  compressionPositiveKn:[south,north],requiredTensionKn:[south,north].map(n=>Math.max(0,-n)),
  necessaryCompressionOnlyRejected:[south,north].some(n=>n<0),
  minimumYawClosingShearPairTrialKn:[sxy,nxy],opposedTransverseHeadShearKn:opposed,
  residualMomentKnm:residual,residualForceKn:residualForce,
  twoCentresAloneCloseAllMoments:residual.every(x=>near(x,0)),headShearDistributionIsOnlyAnEquilibriumWitness:true,
  actualHeadResistance:null,actualJointResistance:null,actualHeadStiffness:null}
}

/** Entire mast response, with exact stationary points on each beam segment.
 * Do not infer peak from movement at the support elevations alone. */
function mastSolve(caseRecord,section,rowZMm,cReceiver,cLink,cBase,dReceiver){
 const mast=caseRecord.masts.find(x=>x.id==='portal-court/west'),header=caseRecord.header.find(x=>x.id===mast.id)
 assert(mast&&header&&mast.twoIndependentRows.rowZMm.every((z,i)=>z===rowZMm[i]),'Stale actual guide elevation')
 const L=mast.freeLengthMm,a=rowZMm.map(z=>z-rowZMm[1]+L),EI=section.steelEMpa*section.IstrongMm4,F=header.root.FyKn,M=-header.root.MxAtMastTopKnm*1000
 const free=z=>F*flex(z,L,EI)+1000*M*z*z/(2*EI)
 const cM=a.map(z=>a.map(x=>flex(z,x,EI))),cSupport=add(cReceiver,cLink,cBase),c=add(cM,cSupport)
 checkCompliance(c)
 const d=a.map(free),rhs=d.map((v,i)=>v-dReceiver[i]),det=c[0][0]*c[1][1]-c[0][1]*c[1][0]
 assert(det>0,'Singular paired support problem')
 const q=[(c[1][1]*rhs[0]-c[0][1]*rhs[1])/det,(c[0][0]*rhs[1]-c[1][0]*rhs[0])/det] // load ON receiver
 const r=q.map(f=>-f),y=z=>free(z)+sum(r.map((f,i)=>f*flex(z,a[i],EI)))
 const nodes=[0,...a]
 for(const [lo,hi] of [[0,a[0]],[a[0],L]]){
  const active=a.map(x=>x>=(lo+hi)/2)
  const A=-F-sum(r.map((f,i)=>active[i]?f:0)),B=2*L*F+2*M+sum(r.map((f,i)=>active[i]?2*a[i]*f:0)),C=sum(r.map((f,i)=>active[i]?0:f*a[i]**2))
  const disc=B*B-4*A*C
  const roots=Math.abs(A)>1e-12&&disc>=0?[(-B+Math.sqrt(disc))/(2*A),(-B-Math.sqrt(disc))/(2*A)]:Math.abs(A)<=1e-12&&Math.abs(B)>1e-12?[-C/B]:[]
  nodes.push(...roots.filter(z=>z>lo&&z<hi))
 }
 const peak=nodes.map(z=>({zMm:rowZMm[1]-L+z,yMm:y(z)})).sort((a,b)=>Math.abs(b.yMm)-Math.abs(a.yMm))[0]
 const twistEdge=Math.abs(header.root.MzKnm*1e6*L/(section.shearModulusMpa*section.illustrativeTorsionConstantMm4))*section.dimensionsMm[0]/2
 const actualRow=a.map(y),supportRow=mult(cSupport,q).map((v,i)=>v+dReceiver[i]),closure=actualRow.map((v,i)=>v-supportRow[i])
 assert(closure.every(x=>near(x,0,1e-6)),'Paired force/displacement compatibility not closed')
 const max=Math.abs(peak.yMm)+twistEdge,root=header.root,baseFy=-root.FyKn+sum(q)
 // Reaction on mast at base; Mx positive is negative displacement.
 const mxBalance=root.MxAtMastTopKnm-root.FyKn*L/1000+sum(q.map((f,i)=>f*a[i]/1000))
 return {id:caseRecord.id,rootLoad:root,rowZMm,forceOnReceiverKn:q,forceOnMastKn:r,
  freeRowMm:d,mastComplianceMmPerKn:cM,receiverOnlyRowsMm:mult(cReceiver,q),
  baseRowsMm:mult(cBase,q),linkSlipRowsMm:mult(cLink,q),receiverTotalRowsMm:supportRow,
  actualMastGuideRowsMm:actualRow,compatibilityResidualMm:closure,mastPeak:peak,conservativeFreeTwistEdgeMm:twistEdge,
  wholeMastBowPlusTwistMm:max,limitMm:mast.screen.limitMm,movementScreenPass:max<mast.screen.limitMm,
  fixedMastBaseReaction:{FyKn:baseFy,MxKnm:-mxBalance,MzKnm:-root.MzKnm,
   forceMomentEquilibriumOnly:true,actualFixedMastBaseAccepted:false}}
}

/** Reading the G123 comparison revalidates its exact raw input pins including
 * current native-derived loaded replay, actual grid/foundation identities,
 * HAD and MAT interfaces. Nothing is inferred from unreviewed source bytes. */
export function readCoupledSource(){
 const prior=compareReceiver(),loaded=read('court-east-collector-loaded-replay.json'),grid=read('current-house-grid.json'),foundation=read('current-house-joined-foundation.json'),nativeStock=read('court-east-positive-native-source.json').stock
 assert.equal(prior.structuralAcceptance,false)
 return {prior,loaded,grid,foundation,nativeStock}
}
export function coupleMastRows(source,options){
 const {prior,loaded,grid,foundation}=source
 const {receiverComplianceMmPerKn:cR,linkComplianceMmPerKn:cL,baseComplianceMmPerKn:cB=zero(),receiverFreeDisplacementMm:dR=[0,0],headIds,headPointsMm,weights,loadPointXyMm=prior.mastCentreMm,forceXPerYRatio=0,headBaseZMm=prior.baseZ}=options
 for(const [label,c] of [['receiver',cR],['link',cL],['base',cB]])checkCompliance(c,label)
 assert(point2(dR)&&finite(forceXPerYRatio),'Invalid receiver free displacement or link skew')
 const rows=prior.rows[0].rowZMm,headBase=headBaseZMm
 assert(prior.rows.every(r=>r.rowZMm.every((z,i)=>z===rows[i])),'Changed guide elevations')
 assert(finite(headBase)&&headBase<rows[0],'Invalid head base elevation')
 let points,heads
 if(headIds){
  assert(Array.isArray(headIds)&&headIds.length===2&&headIds[0]!==headIds[1],'Require two distinct actual heads')
  heads=headIds.map(id=>{
   const h=grid.heads.find(x=>x.id===id),f=foundation.heads.find(x=>x.id===id)
   assert(h&&f&&h.siteResistance===null&&h.capZ[1]===headBase&&h.xy.every((x,i)=>x===f.xy[i]),'Head identity/authority mismatch')
   return {id,xy:h.xy,capZ:h.capZ,capXY:h.capXY,siteResistance:null,
    namedSuctionState:f.named_N_Cx_Cy['uniform roof suction only'],retainedShellSuctionState:f.named_N_Cx_Cy['retained shell plus uniform suction']}
  })
  points=heads.map(h=>h.xy)
  if(headPointsMm)assert.deepEqual(headPointsMm,points,'Cannot move an existing head by assertion')
 }else{
  assert(Array.isArray(headPointsMm)&&headPointsMm.length===2&&headPointsMm.every(point2),'Require actual head IDs or explicit proposed geometry')
  points=headPointsMm;heads=points.map(xy=>({xy,siteResistance:null,proposedGeometryOnly:true}))
 }
 return {schema:'str-court-east-receiver-coupled/1',sourcePins:prior.pins,
  comparison:'Signed correlated unit-roof actions only. Old fixed mast base, ideal linear elasticity, no actual support/shaft/link/contact acceptance. Separate link, body and support rotation; no shear distortion, local slip, unverified weight/preload or simultaneous-state credit. Optional link skew adds Fx to equilibrium only: weak-axis, torsional and out-of-plane displacement are not solved.',
  assumptions:{receiverComplianceMmPerKn:cR,linkComplianceMmPerKn:cL,baseComplianceMmPerKn:cB,receiverFreeDisplacementMm:dR,loadPointXyMm,forceXPerYRatio,weights},
  heads,baseZ:headBase,rows:loaded.cases.map(c=>{
   const result=mastSolve(c,loaded.section,rows,cR,cL,cB,dR)
   return {...result,forceXOnReceiverKn:result.forceOnReceiverKn.map(f=>f*forceXPerYRatio),
    heads:headPairEquilibrium({pointsMm:points,baseZ:headBase,rowZMm:rows,loadPointXyMm,forceKn:result.forceOnReceiverKn,
     forceXKn:result.forceOnReceiverKn.map(f=>f*forceXPerYRatio),weights})}
  }),
  actualSignedHouseState:false,actualReceiverResistance:null,physicalAcceptance:false,structuralAcceptance:false,constructionReadiness:false}
}

const areaRect=([b,h])=>b*h
const Irect=([b,h])=>b*h**3/12
const density=7850,gravity=9.81
const steelWeightKn=(area,length)=>area*length*density*1e-9*gravity/1000
/** Explicit old lightweight and solid bounds, new narrow continuous neck
 * and local-only neck. New neck is an owner-requested comparison, not an
 * installed section. These adverse tests cannot be mistaken for adoption. */
export function compareCoupledAdverses(source=readCoupledSource(),neckMm=[32,547]){
 assert(point2(neckMm)&&neckMm.every(pos),'Invalid trial narrow neck')
 const {prior,loaded}=source,{trial,baseZ}=prior,rowZMm=prior.rows[0].rowZMm,end=rowZMm[1],h=end-baseZ
 const mast=loaded.cases[0].masts.find(m=>m.id==='portal-court/west'),original=[trial.width,trial.depth]
 const chordDepth=trial.depth-trial.chordPitch,clear=trial.depth-2*chordDepth
 const A=trial.width*chordDepth-(trial.width-2*trial.t)*(chordDepth-2*trial.t)
 assert(A>0&&clear>0&&near(2*A+trial.web*clear,trial.area),'Original hollow spine changed')
 const I=2*((trial.width*chordDepth**3-(trial.width-2*trial.t)*(chordDepth-2*trial.t)**3)/12+A*(trial.chordPitch/2)**2)+trial.web*clear**3/12
 const stock=source.nativeStock
 assert(stock.zMm[0]>baseZ&&stock.zMm[1]<end,'Changed actual stock crossing height')
 const segment=(lo,hi,IwMm4)=>({zMm:[lo,hi],IwMm4})
 const solid=Irect(original),widthArea=areaRect(original),neckI=Irect(neckMm)
 const headIds=['P28','P29'],links=linkFlexibility([50,50]),pointMm=[trial.x,trial.y]
 const t=(name,segments,weightKn,axial=[null,null],lateral=null)=>{
  const cR=segments?columnCompliance(segments,rowZMm,loaded.section.steelEMpa):zero()
  return {name,segments,axialStiffnessTrialKnPerMm:axial,lateralStiffnessTrialKnPerMm:lateral,
   result:coupleMastRows(source,{receiverComplianceMmPerKn:cR,linkComplianceMmPerKn:links,baseComplianceMmPerKn:headPairFlexibility(rowZMm,baseZ,prior.headPitchMm,axial,lateral),headIds,weights:[{pointMm,weightKn}]})}
 }
 const hollow=[segment(baseZ,end,I)],solidSections=[segment(baseZ,end,solid)],stockH=stock.zMm[1]-stock.zMm[0]
 const narrowed=[segment(baseZ,stock.zMm[0],solid),segment(stock.zMm[0],stock.zMm[1],neckI),segment(stock.zMm[1],end,solid)]
 const comparisons=[
  t('G123 independent row spring reference',null,steelWeightKn(trial.area,h)),
  t('G123 actual hollow section, optimistic fixed head',hollow,steelWeightKn(trial.area,h)),
  t('G123 solid envelope, optimistic fixed head',solidSections,steelWeightKn(widthArea,h)),
  t('full-height solid narrow neck', [segment(baseZ,end,neckI)],steelWeightKn(areaRect(neckMm),h)),
  t('solid envelope except local floor neck; perfect head only',narrowed,steelWeightKn(widthArea,h-stockH)+steelWeightKn(areaRect(neckMm),stockH)),
  t('solid envelope with finite vertical head springs',solidSections,steelWeightKn(widthArea,h),[100,100]),
  t('solid envelope with softer vertical head springs',solidSections,steelWeightKn(widthArea,h),[50,50])
 ]
 // Compression-only necessary total mass even if bare weight centroid is
 // optimally placed between P28/P29, holding G123's actual correlated pair.
 const momentP=prior.rows.find(c=>c.id==='unit-normal-pressure').mxKnm,momentS=-prior.rows.find(c=>c.id==='unit-normal-suction').mxKnm
 const minimumW=(momentP+momentS)/(prior.headPitchMm/1000)
 assert(momentP>0&&momentS>0&&mast.screen.limitMm===loaded.collectorChoice.movementScreenMm)
 return {sourcePins:prior.pins,ownerNarrowNeckTrialMm:neckMm,actualFloorStockZMm:stock.zMm,
  original:{areaMm2:trial.area,hollowIwMm4:I,solidIwMm4:solid},
  compressionOnlyIdealCentroidBound:{minimumWeightKn:minimumW,minimumKg:minimumW*1000/gravity,
   optimalOffsetMm:prior.headPitchMm*momentP/(momentP+momentS),solidMassKg:prior.rows[0].solidEnvelope.kg,
   fullOriginalSolidFailsAtAnyCentroid:prior.rows[0].solidEnvelope.weightKn<minimumW,
   scope:'Original G123 reactions, zero other preload, not a coupled new candidate.'},
  comparisons,physicalAcceptance:false,structuralAcceptance:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
 console.log(JSON.stringify(compareCoupledAdverses(),null,2))
