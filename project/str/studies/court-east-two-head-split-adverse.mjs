/** G124 independent selected split-box challenge. Global rigid-base modes and
 * fixed-foot spatial reaction recovery are comparative lower-order witnesses,
 * not actual cap/mast/foundation stiffness, fitted renewal or resistance. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {compileSplit,readSplitInputs,splitBoxChoice} from './court-east-two-head-split.mjs'
import {coupleMastRows,headPairFlexibility} from './court-east-receiver-coupled-adverse.mjs'

const sum=a=>a.reduce((s,v)=>s+v,0),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,f)=>a.map(v=>v*f)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const z=()=>[0,0,0],near=(a,b,t=1e-6)=>Math.abs(a-b)<t,positive=v=>Number.isFinite(v)&&v>0
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const kTrials=[10,25,50,75,100,150,250,500,1000]

/** Fixed-foot linear stress recovery under *new* adjusted paired Q. Gravity
 * and two noncollinear actual signed source case vectors determine the
 * affine map. Verify it independently against the original paired result.
 * Do not combine signed cases as if they were simultaneous design actions. */
export function recoverSplitFootForces(split,forces){
 assert(split.nativeCurrent&&split.directCases?.length===2&&split.gravity?.heads?.length===2,'Need current split elastic source')
 assert(Array.isArray(forces)&&forces.length===2&&forces.every(Number.isFinite),'Invalid paired forces')
 const [p,s]=split.directCases,[a,b]=p.forces,[c,d]=s.forces,det=a*d-b*c
 assert(Math.abs(det)>1e-8*Math.max(1,...[a,b,c,d].map(v=>v*v)),'Signed source vectors cannot uniquely recover local forces')
 const [u,v]=[(d*forces[0]-c*forces[1])/det,(-b*forces[0]+a*forces[1])/det]
 const heads=split.gravity.heads.map((g,i)=>{
  const gp=g.footReactions,pp=p.heads[i].footReactions,sp=s.heads[i].footReactions
  assert(g.id===p.heads[i].id&&g.id===s.heads[i].id,'Changed foot identity')
  const footReactions=gp.map((f,j)=>{
   assert.deepEqual(f.at,pp[j].at);assert.deepEqual(f.at,sp[j].at)
   return {at:f.at,reactionKn:add(f.reactionKn,add(scale(sub(pp[j].reactionKn,f.reactionKn),u),scale(sub(sp[j].reactionKn,f.reactionKn),v)))}
  })
  return {id:g.id,footReactions,reactionKn:footReactions.reduce((R,f)=>add(R,f.reactionKn),z())}
 })
 return {headForces:heads,sourceCaseDeterminant:det,linearCombination:[u,v],scope:'Recomputed fixed-foot reaction map for the new Q; rigid base motion alone leaves relative member forces. Local cap bending/rotation, slip and asymmetric restraint redistribution are not modelled.'}
}

function capDuties(source,split,heads){
 const allowance=split.geometry.allowance,half=split.candidate.memberSide/2
 return heads.map(h=>{
  const cap=source.grid.heads.find(p=>p.id===h.id),f=source.foundation.heads.find(p=>p.id===h.id)
  assert(cap&&f&&cap.siteResistance===null&&cap.xy.every((x,i)=>x===f.xy[i]),'Head identity/stiffness not admitted')
  const [bottomZ,topZ]=cap.capZ,top=[...cap.xy,topZ],shaft=[...cap.xy,bottomZ],r=cap.shaftDiameter/2
  const feet=h.footReactions.map(a=>{
   const lever=sub(a.at,top),d=lever.slice(0,2).map(Math.abs),nominalRadius=Math.hypot(...d.map(x=>x+half)),expandedRadius=Math.hypot(...d.map(x=>x+half+allowance))
   assert.equal(lever[2],0,'Foot moved off actual cap top')
   return {...a,fromCapAxisMm:lever,compressionKn:Math.max(0,a.reactionKn[2]),tensionKn:Math.max(0,-a.reactionKn[2]),
    nominalMemberBoxCapEdgeReserveMm:Math.min(...d.map((x,i)=>cap.capXY[i]/2-x-half)),
    adverseMemberBoxCapEdgeReserveMm:Math.min(...d.map((x,i)=>cap.capXY[i]/2-x-half-allowance)),
    nominalMemberBoxProjectionToShaftEdgeMm:r-nominalRadius,
    adverseMemberBoxProjectionToShaftEdgeMm:r-expandedRadius,
    projectionIsNotDirectBearingOrRequiredCapResistance:true,actualFootplateAnchorCageCapacity:null}
  })
  const momentAt=origin=>feet.reduce((M,a)=>add(M,scale(cross(sub(a.at,origin),a.reactionKn),1/1000)),z())
  return {id:h.id,axisMm:cap.xy,capXY:cap.capXY,capZ:cap.capZ,shaftDiameterMm:cap.shaftDiameter,
   reactionConvention:'On frame; the cap/ground load is the opposite sign.',netReactionKn:h.reactionKn,
   topAboutCapAxisMomentKnm:momentAt(top),bottomAboutShaftAxisMomentKnm:momentAt(shaft),
   individualFootTensionKn:sum(feet.map(f=>f.tensionKn)),netHeadTensionKn:Math.max(0,-h.reactionKn[2]),feet,
   actualShearAnchorageAndShaftResistance:null,actualLocalCapRotationStiffness:null,actualFloorTransferAcceptance:false}
 })
}
function auditCapWrench(source,split,coupled,cap){
 const baseZ=source.guide.baseZ,o=[...cap[0].axisMm,baseZ],external=coupled.heads.externalMomentKnm
 const residualF=cap.reduce((r,h)=>add(r,h.netReactionKn),[coupled.heads.externalFxKn,coupled.heads.externalFyKn,-coupled.heads.weightKn])
 const residualM=cap.reduce((r,h)=>add(r,add(h.topAboutCapAxisMomentKnm,scale(cross(sub([...h.axisMm,baseZ],o),h.netReactionKn),1/1000))),external)
 assert([...residualF,...residualM].every(x=>near(x,0,1e-5)),'Finite cap wrench does not close')
 return {forceResidualKn:residualF,momentResidualKnm:residualM,pointHeadUnclosedMomentKnm:coupled.heads.residualMomentKnm,
  actualCapShearDistributionAccepted:false,actualFoundationResistance:null}
}

export function compareSplitHeadSensitivity({source=null,choice=splitBoxChoice,native,stiffnessTrials=kTrials,previous=null}={}){
 // The baseline may be injected for repeat comparison, but must be the exact
 // current source. Only the separate native parameter is a geometry fixture
 // that can trigger withdrawal; an altered baseline could otherwise bless
 // stale forces as current by comparing its native identity with itself.
 const currentSource=readSplitInputs()
 if(source!==null)assert.equal(digest(source),digest(currentSource),'Unreviewed split baseline source override')
 else source=currentSource
 if(native===undefined)native=source.native
 assert(Array.isArray(stiffnessTrials)&&stiffnessTrials.length>=2&&stiffnessTrials.every((x,i)=>positive(x)&&(!i||x>stiffnessTrials[i-1])),'Increasing positive trial stiffness required')
 const split=compileSplit(source,choice,native),prior=source.guide,rows=prior.rows[0].rowZMm,baseZ=prior.baseZ
 const G=split.gravity.heads.map(h=>h.reactionKn[2]),pitches=split.headIds.map(id=>source.grid.heads.find(h=>h.id===id).xy)
 assert(pitches[0][0]===pitches[1][0]&&pitches[1][1]>pitches[0][1],'The global X rotation comparison needs equal-X ordered actual heads')
 const pitch=pitches[1][1]-pitches[0][1],sourcePins=prior.pins
 const receipts={rootActions:digest([sourcePins,source.loaded.cases.map(c=>[c.id,c.header.find(h=>h.id==='portal-court/west').root,rows])]),splitGeometry:split.receipts.geometry,
  splitStructural:split.receipts.structural,finiteBase:null,unrelated:split.receipts.unrelated}
 const current=split.nativeCurrent&&split.coupledCases!==null,models=[]
 const optionsFor=k=>{
  const g=k===null?0:(G[1]-G[0])/(k*pitch)
  return {gravityBiasRowsMm:rows.map(x=>(x-baseZ)*g),gravityBaseRotationAboutXRad:-g}
 }
 function solve(k,includeCommonLateral,capRecovery=true){
  const g=optionsFor(k),lateralPair=k===null||!includeCommonLateral?null:2*k,base=headPairFlexibility(rows,baseZ,pitch,[k,k],lateralPair)
  const answer=coupleMastRows({prior,loaded:source.loaded,grid:source.grid,foundation:source.foundation,nativeStock:native.stock},
   {receiverComplianceMmPerKn:split.receiverComplianceMmPerKn,linkComplianceMmPerKn:split.link.lateralComplianceMmPerKn,
    receiverFreeDisplacementMm:add(split.gravity.guideDisplacementMm,g.gravityBiasRowsMm),baseComplianceMmPerKn:base,
    headIds:split.headIds,weights:split.weights,loadPointXyMm:split.loadPointXyMm})
  return {equalPerHeadVerticalTrialKnPerMm:k,equalPerHeadLateralTrialKnPerMm:includeCommonLateral?k:null,totalPairLateralTrialKnPerMm:lateralPair,
   baseComplianceMmPerKn:base,...g,rows:answer.rows.map(c=>{
    // Signed vertical settlement and rotation under total steel plus paired row actions.
    const normal=c.heads.compressionPositiveKn,settlement=normal.map(n=>k===null?0:-n/k),theta=(settlement[1]-settlement[0])/pitch,
     yTrans=lateralPair===null?0:c.heads.externalFyKn/lateralPair
    assert(c.baseRowsMm.every((v,i)=>near(v+g.gravityBiasRowsMm[i],yTrans-theta*(rows[i]-baseZ))), 'Rigid base movement does not match actual signed heads')
    let cap=null,audit=null
    if(capRecovery){
     const recovered=recoverSplitFootForces(split,c.forceOnReceiverKn)
     cap=capDuties(source,split,recovered.headForces)
     assert(cap.every((h,i)=>near(h.netReactionKn[2],normal[i])), 'Point and spatial head vertical forces disagree')
     audit=auditCapWrench(source,split,c,cap)
    }
    return {id:c.id,rootLoad:c.rootLoad,forceOnReceiverKn:c.forceOnReceiverKn,actualMastGuideRowsMm:c.actualMastGuideRowsMm,
     compatibilityResidualMm:c.compatibilityResidualMm,wholeMastBowPlusTwistMm:c.wholeMastBowPlusTwistMm,movementLimitMm:c.limitMm,
     movementScreenPass:c.movementScreenPass,capCentreSettlementMm:settlement,baseRigidRotationAboutXRad:theta,baseRigidLateralYmm:yTrans,
     headPointEquilibrium:c.heads,capDuties:cap,capWrenchAudit:audit,actualFoundationStiffness:null,actualRenewalAccepted:false}
   })}
 }
 const pass=t=>t.rows.every(c=>c.movementScreenPass)
 if(current){
  // Audit independent affine force recovery against the actual split compiler's
  // full fixed-foot elastic solve for both signed paired action vectors.
  for(const c of split.coupledCases){
   const r=recoverSplitFootForces(split,c.paired.forceOnReceiverKn)
   for(let i=0;i<2;i++)for(let j=0;j<r.headForces[i].footReactions.length;j++){
    assert(r.headForces[i].footReactions[j].reactionKn.every((v,d)=>near(v,c.frame.heads[i].footReactions[j].reactionKn[d])), 'Local force recovery disagrees with exact signed fixed-foot result')
   }
  }
  for(const includeCommonLateral of [false,true]){
   const fixed=solve(null,includeCommonLateral),samples=stiffnessTrials.map(k=>solve(k,includeCommonLateral))
   let crossing=null,monotone=true
   for(let i=1;i<samples.length;i++)if(samples[i].rows.some((r,j)=>r.wholeMastBowPlusTwistMm>samples[i-1].rows[j].wholeMastBowPlusTwistMm+1e-8))monotone=false
   for(let i=1;i<samples.length;i++)if(!pass(samples[i-1])&&pass(samples[i])){
    let lo=stiffnessTrials[i-1],hi=stiffnessTrials[i]
    for(let j=0;j<35;j++){
     const middle=(lo+hi)/2
     if(pass(solve(middle,includeCommonLateral,false)))hi=middle;else lo=middle
    }
    crossing={sampleBracketKnPerMm:[stiffnessTrials[i-1],stiffnessTrials[i]],strictFailKnPerMm:lo,strictPassKnPerMm:hi,
     nearFail:solve(lo,includeCommonLateral),nearPass:solve(hi,includeCommonLateral),
     conditionalOnly:true,globalMinimumProven:false,actualRequiredHeadStiffness:null}
    break
   }
   models.push({name:includeCommonLateral?'equal vertical plus equal lateral springs':'equal vertical, ideal rigid lateral translation',fixed,samples,
    crossing,monotoneOnSampleGridOnly:monotone})
  }
  receipts.finiteBase=digest([receipts.splitStructural,stiffnessTrials,G,models])
 }
 return {schema:'str-court-east-two-head-split-adverse/1',sourcePins,splitChoice:choice,splitGeometryCurrent:current,
  splitPriorNativeIdentity:split.priorNativeIdentity,splitReceipt:split.receipts,receipts,previousEvidence:previous?Object.keys(receipts).map(stage=>({stage,state:receipts[stage]!==null&&JSON.stringify(receipts[stage])===JSON.stringify(previous[stage])?'retained':'withdrawn'})):null,
  sourceGeometry:{guideRowsMm:rows,headPitchMm:pitch,headBaseZMm:baseZ,headsMm:pitches,northSlot:split.northSlot,
   actualSplitMassKg:split.massKg,headGravityCompressionKn:G,frameComplianceMmPerKn:split.receiverComplianceMmPerKn,
   linkComplianceMmPerKn:split.link.lateralComplianceMmPerKn,frameGravityRowsMm:split.gravity.guideDisplacementMm},
  models:current?models:null,actualHeadStiffness:null,actualCapResistance:null,actualFoundationResistance:null,
  actualCombinedHouseState:false,actualStructuralAcceptance:false,actualPhysicalAcceptance:false,actualRenewalAcceptance:false,
  scope:'Optimistic linear global rigid-base rotation and common lateral movement only. Finite trial threshold is a bounded crossing of these sampled assumptions, NOT an actual stiffness requirement or sufficient design. Includes unequal gravity settlement; local cap/pedestal bending, yaw and transverse slip/rocking, soil, steel joints, floor clearance under finite base and renewal held. Spatial cap wrenches are reaction-based load duties, not resistance.'}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const value=JSON.stringify(compareSplitHeadSensitivity(),null,2)+'\n',path=new URL('court-east-two-head-split-adverse-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(path,value)
 else if(process.argv.includes('--check'))assert.equal(digest(readFileSync(path,'utf8')),digest(value),'Stale split finite-head adverse replay')
 else process.stdout.write(value)
}
