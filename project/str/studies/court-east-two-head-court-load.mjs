/** G124 court relocation: coupled signed load comparison only. The finite
 * planar frame, stepped link flexibility and local foot/cap lever duties
 * remain separate. No site, actual joint, worker or physical admission. */
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {buildAxialReceiver,rectangularTube,coupleAdapter,steppedLinkBound} from './court-east-two-head-frame.mjs'
import {readCoupledSource,coupleMastRows} from './court-east-receiver-coupled-adverse.mjs'
import {readCourtReceiverSource,courtReceiverChoice,compareCourtReceiver} from './court-east-two-head-court.mjs'

const sum=a=>a.reduce((s,x)=>s+x,0)
const dot=(a,b)=>sum(a.map((x,i)=>x*b[i]))
const close=(a,b,t=1e-6)=>Math.abs(a-b)<t
const positive=x=>Number.isFinite(x)&&x>0
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const span=(a,b)=>a.map((x,i)=>x-b[i])
const densityKgPerMm3=7850e-9,gravity=9.81
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const digest=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')

/** Actual segment bare mass at its midpoint. Gravity displacement from
 * virtual work with fixed root, force Y at tip and vertical selfweight.
 * Minor out-of-plane coupling, joints, shear and torsion not solved. */
export function steppedLinkGravity(points,tube,E){
 const segments=points.slice(1).map((b,i)=>{
  const a=points[i],len=Math.hypot(...span(b,a)),massKg=len*tube.areaMm2*densityKgPerMm3
  assert(positive(len)&&positive(massKg),'Invalid finite gravity segment')
  return {a,b,len,massKg,weightKn:massKg*gravity/1000,centroidMm:a.map((x,j)=>(x+b[j])/2)}
 })
 const weights=segments.map(s=>({pointMm:s.centroidMm.slice(0,2),weightKn:s.weightKn})),W=sum(weights.map(w=>w.weightKn))
 const centroidMm=[0,1,2].map(i=>sum(segments.map(s=>s.centroidMm[i]*s.weightKn))/W)
 const gauss=[[-Math.sqrt(3/5),5/9],[0,8/9],[Math.sqrt(3/5),5/9]]
 const lineWeightN=tube.areaMm2*densityKgPerMm3*gravity
 let previousLength=0,previousYIntegral=0,tipYDisplacementMm=0
 for(const s of segments){
  const [ny,nz]=[(s.b[1]-s.a[1])/s.len,(s.b[2]-s.a[2])/s.len]
  for(const [g,w] of gauss){
   const t=s.len*(g+1)/2,currentY=s.a[1]+ny*t,currentZ=s.a[2]+nz*t,tipLength=previousLength+t
   const integratedY=previousYIntegral+s.a[1]*t+ny*t*t/2
   const nGravity=-lineWeightN*tipLength*nz,mGravity=-lineWeightN*(integratedY-currentY*tipLength)
   const nUnit=ny,mUnit=currentZ-points[0][2]
   tipYDisplacementMm+=s.len*w/2*(nUnit*nGravity/(E*tube.areaMm2)+mUnit*mGravity/(E*tube.iYmm4))
  }
  previousLength+=s.len;previousYIntegral+=s.len*(s.a[1]+s.b[1])/2
 }
 const maxY=Math.max(...points.flatMap(p=>points.map(q=>Math.abs(p[1]-q[1])))),maxX=Math.max(...points.flatMap(p=>points.map(q=>Math.abs(p[0]-q[0]))))
 const grossSelfWeightUpperMpa=W*1000*(1/tube.areaMm2+maxY*tube.depthMm/(2*tube.iYmm4)+maxX*tube.widthMm/(2*tube.iZmm4))
 return {weightKn:W,centroidMm,weights,segments,tipYDisplacementMm,grossSelfWeightUpperMpa,
  approximatePlanarElasticOnly:true,actualFittedLinkWeightAndResistanceAccepted:false}
}

/** Apply link gravity as force at its physical receiver joint plus a real
 * two-row couple for the eccentric Y lever to its actual bare centroid. */
function receiverGravity(links,receiverNodes){
 const pitch=receiverNodes[1].zMm-receiverNodes[0].zMm
 assert(positive(pitch)&&receiverNodes[0].yMm===receiverNodes[1].yMm,'Receiver gravity line changed')
 const y=receiverNodes[0].yMm
 const Mx=-sum(links.map(l=>l.gravity.weightKn*(l.gravity.centroidMm[1]-y)))/1000
 const couple=-Mx*1000/pitch
 const loads=receiverNodes.map((n,i)=>({node:n.id,fyKn:i===0?-couple:couple,fzKn:-links[i].gravity.weightKn}))
 const checkForce=sum(loads.map(l=>l.fyKn)),checkMoment=-sum(loads.map((l,i)=>l.fyKn*receiverNodes[i].zMm))/1000
 assert(close(checkForce,0)&&close(checkMoment,Mx),'Link gravity wrench not transferred')
 return {loads,extraCoupleKn:[-couple,couple],eccentricMomentXKnm:Mx,forceResidualKn:checkForce,momentResidualKnm:checkMoment-Mx,actualAdapterGravityConnectionAccepted:false}
}

/** The frame reactions act at real post feet, NOT shaft centres. Translating
 * each to the actual lowered cap head emits a local force and moment duty.
 * Toe/anchor lever is purely an uplift equilibrium comparison. */
function capFootDuty({atMm,headMm,reaction,anchorX,toeX}){
 const forceKn=[0,-reaction.fyKn,-reaction.fzKn],leverMm=span(atMm,headMm)
 const momentKnm=cross(leverMm,forceKn).map(v=>v/1000)
 const lift=Math.max(0,-reaction.fzKn)
 assert(positive(toeX-atMm[0])&&anchorX.every(x=>x>atMm[0]&&x<toeX),'Invalid anchor/toe trial')
 const prying=anchorX.map(x=>{
  const factor=(toeX-atMm[0])/(toeX-x),anchorTensionKn=lift*factor,toeCompressionKn=anchorTensionKn-lift
  assert(close(anchorTensionKn*(toeX-x),lift*(toeX-atMm[0])),'Uplift lever not in balance')
  return {anchorX:x,toeX,factor,anchorTensionKn,toeCompressionKn,
   tensionAndToeResistanceAccepted:false}
 })
 return {atMm,headMm,leverMm,forceKn,momentKnm,footPureUpliftKn:lift,prying,
  localShearAndMomentResistance:null,actualPedestalStiffness:null,actualAnchorAndCapResistance:null}
}

function frameFromGeometry(route,E,fy,k){
 const c=route.choice,g=route.geometry.frame
 const byPoint=p=>{const n=g.nodes.find(n=>n.xyz.every((x,i)=>x===p[i]));assert(n,'Member endpoint absent from actual geometry');return n.id}
 const nodes=g.nodes.map(n=>({id:n.id,yMm:n.xyz[1],zMm:n.xyz[2]}))
 assert(g.nodes.every(n=>n.xyz[0]===c.frameXmm),'Planar receiver left its actual plane')
 const members=g.members.map(m=>{
  const t=rectangularTube(m.section.outerX,m.section.outerDepth,m.section.wall)
  assert(close(t.areaMm2,m.section.areaMm2),'Source section changed')
  assert(close(m.lengthMm,Math.hypot(...span(m.a,m.b))),'Stale member length')
  return {id:m.id,a:byPoint(m.a),b:byPoint(m.b),...t}
 })
 const feet=c.legYsMm.map(y=>byPoint([c.frameXmm,y,c.footZmm]))
 const guideIds=c.receiverRowsZmm.map(z=>byPoint([c.frameXmm,c.legYsMm[1],z]))
 const supports=feet.map(node=>({node,lateralKnPerMm:k,axialKnPerMm:k}))
 return {frame:buildAxialReceiver({nodes,members,supports,guideNodeIds:guideIds,steelEMpa:E,steelComparisonMpa:fy}),
  receiverNodes:guideIds.map(id=>nodes.find(n=>n.id===id)),footNodes:feet.map(id=>nodes.find(n=>n.id===id))}
}
function signedLinkDuty(link,forceKn,grade){
 const gross=link.maxGrossStressPerKnMpa*Math.abs(forceKn)+link.gravity.grossSelfWeightUpperMpa
 const root=link.points.at(-1),w=link.gravity
 const gravityRootMomentKnm=cross(span(w.centroidMm,root),[0,0,-w.weightKn]).map(v=>v/1000)
 return {forceKn,grossNormalStressUpperMpa:gross,comparisonBenchmarkMpa:grade,grossComparisonPass:gross<grade,
  rootMomentOnReceiverKnm:[link.rootMomentXKnmPerKn*forceKn+gravityRootMomentKnm[0],gravityRootMomentKnm[1],link.rootMomentZKnmPerKn*forceKn],
  actualJointResistanceAccepted:false,actualLateralStabilityAccepted:false}
}

/** 3D residual after transferring post reactions and their local cap lever
 * couples to true shaft centres. Do not conflate this with pure point-head
 * equilibrium: local cap couples are themselves unqualified demands. */
function spatialAudit(row,footDuties,weights,loadPoint,rowZ){
 const origin=footDuties[0].headMm,forces=[],moments=[]
 function addAt(p,f,m=[0,0,0]){forces.push(f);moments.push(cross(span(p,origin),f).map((v,i)=>v/1000+m[i]))}
 row.forceOnReceiverKn.forEach((f,i)=>addAt([...loadPoint,rowZ[i]],[0,f,0]))
 weights.forEach(w=>addAt([...w.pointMm,origin[2]],[0,0,-w.weightKn]))
 footDuties.forEach(d=>addAt(d.headMm,d.forceKn.map(v=>-v),d.momentKnm.map(v=>-v)))
 const total=v=>[0,1,2].map(i=>sum(v.map(a=>a[i]))),F=total(forces),M=total(moments)
 assert(F.every(x=>close(x,0))&&close(M[0],0),'Transferred cap torque/force did not close planar state')
 return {residualForceKn:F,residualMomentKnm:M,localCapCouplesNotAdmitted:true,
  outOfPlaneClosureAccepted:false}
}

function compileVariant(courtSource,c,canonical,steel,kTrials){
 const route=compareCourtReceiver(courtSource,c),g=route.geometry,points=g.links.stepped
 const tube=rectangularTube(...c.linkSectionMm),E=steel.steelEMpa,fy=steel.steelYieldMpa
 const adapter=coupleAdapter(g.links.mastRowsZMm,g.links.receiverRowsZMm)
 assert.deepEqual(g.links.mastRowsZMm,canonical.prior.rows[0].rowZMm)
 const links=points.map(p=>({...steppedLinkBound(p,tube,E),gravity:steppedLinkGravity(p,tube,E)}))
 const linkFlex=links.map((l,i)=>links.map((_,j)=>i===j?l.optimisticComplianceMmPerKn:0))
 const headPoints=g.heads.map(h=>h.head.xy)
 const calculations=kTrials.map(k=>{
  const {frame,receiverNodes,footNodes}=frameFromGeometry(route,E,fy,k)
  links.forEach((l,i)=>assert.deepEqual(l.points.at(-1),[c.frameXmm,receiverNodes[i].yMm,receiverNodes[i].zMm],'Step not attached to actual row'))
  const gravityTransfer=receiverGravity(links,receiverNodes)
  const free=frame.response([0,0],{extraNodalLoads:gravityTransfer.loads}).guideDisplacementMm
  const freeSource=adapter.back(free).map((v,i)=>v+links[i].gravity.tipYDisplacementMm)
  const frameAtSource=adapter.compliance(frame.receiverComplianceMmPerKn)
  const weights=[...frame.weightPoints.map(w=>({pointMm:[c.frameXmm,w.yMm],weightKn:w.weightKn})),...links.flatMap(l=>l.gravity.weights)]
  const coupled=coupleMastRows(canonical,{receiverComplianceMmPerKn:frameAtSource,linkComplianceMmPerKn:linkFlex,
   receiverFreeDisplacementMm:freeSource,headPointsMm:headPoints,headBaseZMm:c.newCapTopZmm,
   weights,loadPointXyMm:g.links.mastCentre})
  const cases=coupled.rows.map(r=>{
   const q=r.forceOnReceiverKn,p=adapter.transfer(q)
   const response=frame.response(p,{extraNodalLoads:gravityTransfer.loads})
   const sourceReceiverDisplacementMm=adapter.back(response.guideDisplacementMm)
   const linkRowsMm=links.map((l,i)=>l.gravity.tipYDisplacementMm+l.optimisticComplianceMmPerKn*q[i])
   const recovered=sourceReceiverDisplacementMm.map((v,i)=>v+linkRowsMm[i])
   assert(recovered.every((v,i)=>close(v,r.actualMastGuideRowsMm[i])),'Coupled actual row displacement recovery failed')
   const virtualWorkResidualKnmm=dot(q,sourceReceiverDisplacementMm)-dot(p,response.guideDisplacementMm)
   assert(close(virtualWorkResidualKnmm,0),'Rigid adapter virtual work not conserved')
   const headDuties=response.headReactions.map((h,i)=>capFootDuty({
    atMm:[c.frameXmm,footNodes[i].yMm,footNodes[i].zMm],headMm:[...headPoints[i],c.newCapTopZmm],
    reaction:h,anchorX:c.ductXsMm,toeX:c.toeXMm}))
   const linkActions=links.map((l,i)=>signedLinkDuty(l,q[i],fy))
   const maxEuler=Math.max(...response.memberActions.map(m=>m.pinnedEulerCompressionComparisonRatio)),
    maxGross=Math.max(...response.memberActions.map(m=>m.grossComparisonRatio))
   const audit=spatialAudit(r,headDuties,weights,g.links.mastCentre,g.links.mastRowsZMm)
   return {id:r.id,mast:r,sourceGuideForcesKn:q,physicalReceiverRowForcesKn:p,
    frameResponse:response,sourceReceiverDisplacementMm,linkRowsMm,recoveredSourceRowsMm:recovered,virtualWorkResidualKnmm,
    rootAdapterMomentXKnm:q.map((f,i)=>links[i].rootMomentXKnmPerKn*f),
    linkActions,headDuties,spatialAudit:audit,maxEulerComparisonRatio:maxEuler,maxGrossComparisonRatio:maxGross,
    necessaryComparativeScreenPass:r.movementScreenPass&&linkActions.every(l=>l.grossComparisonPass)&&maxEuler<1&&maxGross<1,
    actualForceRatedAdapterAccepted:false,actualSignedHeadCapacityAccepted:false,actualPhysicalAcceptance:false}
  })
  return {effectivePostFootStiffnessTrialKnPerMm:k,footSpringAuthority:'Explicit diagnostic values only; lowered pedestal, cap, shafts and lateral/rotation capacity unverified. null is ideal translationally fixed foot.',
   frameMembers:frame.physicalMembers,weights,frameMassKg:frame.massKg,allBareWeightKn:sum(weights.map(w=>w.weightKn)),
   receiverComplianceMmPerKn:frame.receiverComplianceMmPerKn,sourceProjectedComplianceMmPerKn:frameAtSource,
   receiverFreeRowsMm:free,sourceFreeRowsMm:freeSource,gravityTransfer,cases}
 })
 return {choice:c,geometryReceipts:route.receipts,geometryDigest:digest(g),linkSectionMm:c.linkSectionMm,links,adapter:{A:adapter.A,sourceZ:adapter.sourceZ,receiverZ:adapter.receiverZ},
  retainedGeometryFailures:{roofSteppedMm:g.links.roofStepped.map(r=>r.minMarginMm),roofCornerMm:g.links.roofCorner.map(r=>r.minMarginMm),
   lowerCeilingReserveMm:g.links.lowerCeilingAfterWeatherRelativeMm,frameRoofMm:g.frame.roofMarginMm,
   coverStageMm:g.frame.coverStageAfterIndependentMm,windowProjections:g.frame.windowProjections.length,
   actualFittedRenewalAccepted:g.tools.fullSupportedRenewalProved},
  calculations,actualGeometryAccepted:false,actualStructuralAcceptance:false,actualRenewalAcceptance:false,physicalAcceptance:false}
}

export function compareCourtLoads({courtSource=readCourtReceiverSource(),choice=courtReceiverChoice(courtSource),
  stiffnessTrials=[null,100,50,25,10],linkSectionsMm=[choice.linkSectionMm,[80,40,6]],previous=[]}={}){
 const canonical=readCoupledSource(),steel=JSON.parse(readFileSync(new URL('steel-precast-inputs.json',import.meta.url),'utf8'))
 assert.equal(digest(steel),courtSource.pin.sourceEvidence.steel,'Stale steel comparison source')
 assert.deepEqual(courtSource.loaded,canonical.loaded,'Stale actual collector actions')
 // Rebinding a candidate digest around edited in-memory source records does
 // not authenticate the actual authored baseline. Geometry choices remain
 // explicit mutations, not unreviewed raw-source overrides.
 assert.equal(digest(courtSource),digest(readCourtReceiverSource()),'Unreviewed courtyard baseline source override')
 assert(Array.isArray(stiffnessTrials)&&stiffnessTrials.length>0&&stiffnessTrials.every(k=>k===null||positive(k)),'Invalid foot stiffness comparison')
 const keys=linkSectionsMm.map(s=>s.join('×'));assert(new Set(keys).size===keys.length&&keys.length>0,'Duplicate or missing link stock')
 const variants=linkSectionsMm.map(s=>compileVariant(courtSource,{...choice,linkSectionMm:s},canonical,steel,stiffnessTrials))
 const receipts=[{stage:'retained-signed-root-actions',inputDigest:digest(canonical.prior.pins),resultDigest:digest(canonical.loaded.cases)}]
 for(const [i,v] of variants.entries())receipts.push({stage:'court-coupled-'+keys[i],
  inputDigest:digest([choice.sourceIdentity,v.choice,stiffnessTrials,canonical.prior.pins,steel.steelEMpa,steel.steelYieldMpa]),resultDigest:digest(v)})
 return {schema:'str-court-two-head-load/1',sourceIdentity:choice.sourceIdentity,sourcePins:canonical.prior.pins,
  benchmark:{steelEMpa:steel.steelEMpa,steelComparisonMpa:steel.steelYieldMpa,actualGradeAccepted:false},
  variants,receipts,previousEvidence:previous.map(o=>{const now=receipts.find(r=>r.stage===o.stage);return {stage:o.stage,state:now?.inputDigest===o.inputDigest&&now?.resultDigest===o.resultDigest?'retained':'withdrawn'}}),
  actualSignedHouseCombinationAccepted:false,actualReceiverResistance:null,actualFoundationResistance:null,
  actualStructuralAcceptance:false,actualPhysicalAcceptance:false,actualRenewalAcceptance:false,
  scope:'Finite planar coupled comparison with actual authored frame/step coordinates, bare link/frame gravity, and explicit cap lever demands. Not a complete three-dimensional, shear/slot/joint, buckling, signed house, fitted access or shaft/site proof.'}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const value=JSON.stringify(compareCourtLoads(),null,2)+'\n',path=new URL('court-east-two-head-court-load-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(path,value)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),value,'Stale coupled court load replay')
 else process.stdout.write(value)
}
