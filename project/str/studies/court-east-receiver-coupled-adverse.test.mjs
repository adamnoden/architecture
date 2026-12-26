import test from 'node:test'
import assert from 'node:assert/strict'
import {readCoupledSource,compareCoupledAdverses,coupleMastRows,headPairFlexibility,columnCompliance,linkFlexibility,headPairEquilibrium,checkCompliance} from './court-east-receiver-coupled-adverse.mjs'

const source=readCoupledSource(),comparison=compareCoupledAdverses(source),trials=comparison.comparisons
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,a+' differs from '+b)
const allclose=(a,b,t=1e-6)=>{assert.equal(a.length,b.length);a.forEach((x,i)=>close(x,b[i],t))}
const z=source.prior.rows[0].rowZMm,baseZ=source.prior.baseZ,pitch=source.prior.headPitchMm
const zero=[[0,0],[0,0]]
const noAcceptance=r=>assert.deepEqual([r.actualSignedHouseState,r.physicalAcceptance,r.structuralAcceptance,r.constructionReadiness],[false,false,false,false])

test('paired analytical compatibility exactly recovers both source G123 independent 50 kN/mm rows and signed norms',()=>{
 const r=trials[0].result
 for(const [i,row] of r.rows.entries()){
  const prior=source.prior.rows[i],native=source.loaded.cases[i].masts.find(x=>x.id==='portal-court/west').twoIndependentRows.finiteTrials.find(x=>x.independentLateralSpringEachKnPerMm===50)
  allclose(row.forceOnReceiverKn,prior.forceOnReceiverKn)
  allclose(row.heads.compressionPositiveKn,prior.bareSteel.normalsKn)
  close(row.wholeMastBowPlusTwistMm,native.bowPlusConservativeTwistMm)
  allclose(row.compatibilityResidualMm,[0,0])
  assert(Math.abs(row.mastPeak.yMm)>Math.max(...row.actualMastGuideRowsMm.map(Math.abs)))
  assert(row.movementScreenPass&&row.heads.necessaryCompressionOnlyRejected)
  assert(!row.heads.twoCentresAloneCloseAllMoments)
  close(row.heads.residualMomentKnm[1],-0.54858324592656)
 }
 noAcceptance(r)
})

test('actual hollow and continuous 32 × 547 solid crossings fail even with ideal fixed new heads; local neck is a different question',()=>{
 close(comparison.original.hollowIwMm4,268737664)
 close(comparison.original.solidIwMm4,1138153333.3333333)
 const [,hollow,solid,neck,local]=trials
 close(hollow.result.rows[1].wholeMastBowPlusTwistMm,6.509207283503749)
 close(neck.result.rows[1].wholeMastBowPlusTwistMm,4.439512166803845)
 close(solid.result.rows[1].wholeMastBowPlusTwistMm,2.234797875302527)
 close(local.result.rows[1].wholeMastBowPlusTwistMm,2.2808599793942586)
 assert(hollow.result.rows.every(r=>!r.movementScreenPass))
 assert(neck.result.rows.every(r=>!r.movementScreenPass))
 assert(local.result.rows.every(r=>r.movementScreenPass))
 assert(local.result.rows[0].heads.necessaryCompressionOnlyRejected)
 assert.notDeepEqual(neck.result.rows[0].forceOnReceiverKn,trials[0].result.rows[0].forceOnReceiverKn)
 for(const c of trials)noAcceptance(c.result)
})

test('compression-only failure of the full original solid is independent of chosen weight centroid for the old reactions',()=>{
 const r=comparison.compressionOnlyIdealCentroidBound
 close(r.minimumWeightKn,22.233434588453598)
 close(r.minimumKg,2266.405156825035)
 close(r.optimalOffsetMm,912.2483848115828)
 close(r.solidMassKg,2237.3442)
 assert(r.fullOriginalSolidFailsAtAnyCentroid)
})

test('finite foundation axial rotation creates off-diagonal flexibility, rejects even full solid at finite stiffness',()=>{
 const c=headPairFlexibility(z,baseZ,pitch,[100,100],null)
 close(c[0][1],2*(z[0]-baseZ)*(z[1]-baseZ)/(100*pitch*pitch))
 close(c[1][0],c[0][1]);assert(c[0][1]>0)
 close(trials[5].result.rows[1].wholeMastBowPlusTwistMm,3.0365137297013485)
 assert(trials[5].result.rows.every(r=>!r.movementScreenPass))
 assert(trials[6].result.rows[1].wholeMastBowPlusTwistMm>trials[5].result.rows[1].wholeMastBowPlusTwistMm)
 const lateral=headPairFlexibility(z,baseZ,pitch,[null,null],10)
 lateral.flat().forEach(x=>close(x,.1))
 assert.deepEqual(headPairFlexibility(z,baseZ,pitch,[null,null]),zero)
})

test('piecewise virtual work is exact for uniform I split and rejects a missing floor segment',()=>{
 const s={zMm:[baseZ,z[1]],IwMm4:100000000},E=source.loaded.section.steelEMpa
 const a=columnCompliance([s],z,E),b=columnCompliance([{...s,zMm:[baseZ,3470]},{...s,zMm:[3470,z[1]]}],z,E)
 allclose(a.flat(),b.flat());close(a[1][1],1000*(z[1]-baseZ)**3/(3*E*s.IwMm4))
 assert.throws(()=>columnCompliance([{...s,zMm:[baseZ,3470]},{...s,zMm:[3670,z[1]]}],z,E),/Gapped/)
 assert.throws(()=>columnCompliance([{...s,zMm:[baseZ,z[1]-1]}],z,E),/does not reach/)
})

test('proposed two-head relocation solves signed wrench including skew and explicitly retains unresolved transverse overturning',()=>{
 const opts={receiverComplianceMmPerKn:zero,baseComplianceMmPerKn:zero,linkComplianceMmPerKn:linkFlexibility([50,50]),
  headPointsMm:[[4600,4540],[4600,7460]],loadPointXyMm:source.prior.mastCentreMm,
  forceXPerYRatio:(4415-4414.3)/(7510-8082.5),
  weights:[{pointMm:[4415,4490],weightKn:3},{pointMm:[4415,7510],weightKn:3}]}
 const r=coupleMastRows(source,opts)
 assert(r.heads.every(h=>h.proposedGeometryOnly&&h.siteResistance===null))
 for(const row of r.rows){
  allclose(row.heads.residualForceKn,[0,0,0])
  close(row.heads.residualMomentKnm[0],0);close(row.heads.residualMomentKnm[2],0)
  assert(Math.abs(row.heads.residualMomentKnm[1])>1)
  const sx=row.forceXOnReceiverKn.reduce((s,x)=>s+x,0),sy=row.forceOnReceiverKn.reduce((s,x)=>s+x,0)
  close(row.heads.externalFxKn,sx)
  close(row.heads.externalMomentKnm[2],(sy*(4414.3-4600)-sx*(8082.5-4540))/1000)
  assert(row.heads.actualHeadResistance===null&&!row.heads.twoCentresAloneCloseAllMoments)
 }
 assert(r.rows[0].heads.requiredTensionKn[1]>0&&r.rows[1].heads.requiredTensionKn[0]>0)
 const shifted=coupleMastRows(source,{...opts,receiverFreeDisplacementMm:[1,1.5]})
 for(const [i,row] of shifted.rows.entries()){
  allclose(row.compatibilityResidualMm,[0,0]);assert.notDeepEqual(row.forceOnReceiverKn,r.rows[i].forceOnReceiverKn)
  allclose(row.actualMastGuideRowsMm,row.receiverTotalRowsMm)
 }
 noAcceptance(r);noAcceptance(shifted)
})

test('arbitrary non-collinear head line exposes the unsupplied cross-axis moment',()=>{
 const p=[[0,0],[3000,4000]],f=[10,-12],fx=[2,-1],weights=[{pointMm:[1300,1500],weightKn:1.5}]
 const r=headPairEquilibrium({pointsMm:p,baseZ,rowZMm:z,loadPointXyMm:[700,4500],forceKn:f,forceXKn:fx,weights})
 close(r.pitchMm,5000);allclose(r.residualForceKn,[0,0,0]);close(r.residualMomentKnm[2],0)
 close(r.residualMomentKnm[0]*.8-r.residualMomentKnm[1]*.6,0)
 assert(!r.twoCentresAloneCloseAllMoments)
})

test('separate mast base force and moment still have explicit unresolved restraint duties',()=>{
 for(const t of trials)for(const r of t.result.rows){
  const L=source.loaded.cases.find(c=>c.id===r.id).masts.find(m=>m.id==='portal-court/west').freeLengthMm
  const arm=r.rowZMm.map(z=>z-r.rowZMm[1]+L)
  close(r.fixedMastBaseReaction.FyKn+r.rootLoad.FyKn+r.forceOnMastKn.reduce((s,x)=>s+x,0),0)
  close(r.fixedMastBaseReaction.MxKnm+r.rootLoad.MxAtMastTopKnm-r.rootLoad.FyKn*L/1000-r.forceOnMastKn.reduce((s,x,i)=>s+x*arm[i]/1000,0),0)
  assert(!r.fixedMastBaseReaction.actualFixedMastBaseAccepted)
 }
})

test('authored neck and stock-height variations recompute only dependent numerical evidence',()=>{
 const wider=compareCoupledAdverses(source,[33,547])
 assert.deepEqual(wider.comparisons.slice(0,3),trials.slice(0,3))
 assert.notDeepEqual(wider.comparisons[3],trials[3])
 assert.notDeepEqual(wider.comparisons[4],trials[4])
 assert.deepEqual(wider.comparisons.slice(5),trials.slice(5))
 const mutated={...source,nativeStock:{...source.nativeStock,zMm:[3470,3671]}}
 const m=compareCoupledAdverses(mutated)
 assert.deepEqual(m.actualFloorStockZMm,[3470,3671])
 assert.deepEqual(m.comparisons.slice(0,4),trials.slice(0,4))
 assert.notDeepEqual(m.comparisons[4],trials[4])
 assert.deepEqual(m.comparisons.slice(5),trials.slice(5))
})

test('inadmissible negative/nonreciprocal/indefinite flexibility and invalid geometry fail closed',()=>{
 for(const c of [[[1,0],[1,1]],[[1,2],[2,1]],[[0,1e-6],[1e-6,0]],[[-1,0],[0,1]]]){
  assert.throws(()=>checkCompliance(c),/reciprocal|Indefinite/)
 }
 assert.throws(()=>linkFlexibility([0,50]),/Invalid/)
 assert.throws(()=>headPairFlexibility(z,baseZ,0,[100,100]),/Invalid/)
 assert.throws(()=>headPairFlexibility(z,baseZ,pitch,[100,-1]),/Invalid/)
 const opts={receiverComplianceMmPerKn:zero,linkComplianceMmPerKn:zero,headIds:['P28','P29'],weights:[]}
 assert.throws(()=>coupleMastRows(source,{...opts,headPointsMm:[[4500,8050],[4500,9876]]}),/Cannot move/)
 assert.throws(()=>coupleMastRows(source,{...opts,headIds:['P28','P28']}),/two distinct/)
 assert.throws(()=>coupleMastRows(source,{...opts,receiverFreeDisplacementMm:[1,NaN]}),/Invalid/)
 assert.throws(()=>coupleMastRows(source,{...opts,weights:[{pointMm:[0,0],weightKn:-1}]}),/Invalid bare steel/)
})
