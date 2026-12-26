import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {compareSplitHeadSensitivity,recoverSplitFootForces} from './court-east-two-head-split-adverse.mjs'
import {readSplitInputs,splitBoxChoice} from './court-east-two-head-split.mjs'

const s=readSplitInputs(),r=compareSplitHeadSensitivity({source:s}),[vertical,combined]=r.models
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,a+' differs from '+b)
const pass=t=>t.rows.every(c=>c.movementScreenPass)
const at=(model,k)=>model.samples.find(v=>v.equalPerHeadVerticalTrialKnPerMm===k)

test('selected asymmetric split source has correlated rows and full coupled compliance, non-ideal cap has actual gravity bias',()=>{
 assert.deepEqual(r.splitChoice,splitBoxChoice)
 assert.deepEqual(r.sourceGeometry.guideRowsMm,[6680,6840]);assert.deepEqual(r.sourceGeometry.headsMm,[[4500,8050],[4500,9875]])
 assert.equal(r.sourceGeometry.headPitchMm,1825);assert.equal(r.sourceGeometry.headBaseZMm,-180)
 const C=r.sourceGeometry.frameComplianceMmPerKn
 close(C[0][1],C[1][0]);assert(C[0][1]>0&&C[0][0]*C[1][1]>C[0][1]**2)
 const g=r.sourceGeometry.headGravityCompressionKn,t=at(combined,100)
 close(t.gravityBiasRowsMm[0],(g[1]-g[0])*6860/(100*1825))
 assert(t.gravityBiasRowsMm[0]<0&&t.baseComplianceMmPerKn[0][1]>0)
 assert(pass(combined.fixed));for(const row of combined.fixed.rows)assert(row.compatibilityResidualMm.every(x=>Math.abs(x)<1e-6))
})

test('strict finite head crossing is conditional: 75 fails, 100 passes only the optimistic paired movement screen',()=>{
 assert(!pass(at(combined,75)));assert(pass(at(combined,100)))
 assert(combined.crossing.strictPassKnPerMm>vertical.crossing.strictPassKnPerMm)
 for(const model of r.models){
  const c=model.crossing
  assert(c&&c.conditionalOnly&&!c.globalMinimumProven&&c.actualRequiredHeadStiffness===null)
  assert(c.strictPassKnPerMm-c.strictFailKnPerMm<1e-6)
  assert(!pass(c.nearFail));assert(pass(c.nearPass));assert(c.nearPass.rows.every(x=>x.wholeMastBowPlusTwistMm<x.movementLimitMm))
 }
 assert.equal(r.actualHeadStiffness,null);assert.equal(r.actualFoundationResistance,null)
 assert(!r.actualCombinedHouseState&&!r.actualStructuralAcceptance&&!r.actualRenewalAcceptance)
})

test('both signed finite head actions close spatial cap wrench, not merely two point heads, and individual anchor tension exceeds net uplift',()=>{
 const [p,u]=at(combined,100).rows
 assert(p.forceOnReceiverKn[0]>0&&p.forceOnReceiverKn[1]<0&&u.forceOnReceiverKn[0]<0&&u.forceOnReceiverKn[1]>0)
 assert(p.capDuties[1].individualFootTensionKn>p.capDuties[1].netHeadTensionKn+1)
 assert(u.capDuties[0].individualFootTensionKn>u.capDuties[0].netHeadTensionKn+1)
 for(const row of [p,u]){
  assert(row.capWrenchAudit.forceResidualKn.every(x=>Math.abs(x)<1e-5));assert(row.capWrenchAudit.momentResidualKnm.every(x=>Math.abs(x)<1e-5))
  assert(Math.abs(row.capWrenchAudit.pointHeadUnclosedMomentKnm[1])>1.5)
  close(row.capDuties.reduce((v,h)=>v+h.topAboutCapAxisMomentKnm[1],0),-row.capWrenchAudit.pointHeadUnclosedMomentKnm[1])
  for(const h of row.capDuties){
   const [x,y]=h.netReactionKn
   close(h.bottomAboutShaftAxisMomentKnm[0]-h.topAboutCapAxisMomentKnm[0],-.57*y)
   close(h.bottomAboutShaftAxisMomentKnm[1]-h.topAboutCapAxisMomentKnm[1],.57*x)
   assert.equal(h.actualShearAnchorageAndShaftResistance,null)
   assert.deepEqual(h.feet.map(f=>f.fromCapAxisMm[0]),[-172.5,-72.5])
   assert(h.feet[0].nominalMemberBoxProjectionToShaftEdgeMm>0&&h.feet[0].nominalMemberBoxProjectionToShaftEdgeMm<1)
   assert(h.feet[0].adverseMemberBoxProjectionToShaftEdgeMm<0)
   assert(h.feet.every(f=>f.projectionIsNotDirectBearingOrRequiredCapResistance&&f.actualFootplateAnchorCageCapacity===null))
  }
 }
})

test('authored split steel edit recalculates coupled finite evidence and withdraws previous structural/cap receipts',()=>{
 const changed=compareSplitHeadSensitivity({source:s,choice:{...splitBoxChoice,memberWall:splitBoxChoice.memberWall+1},previous:r.receipts})
 assert.notDeepEqual(changed.sourceGeometry.frameComplianceMmPerKn,r.sourceGeometry.frameComplianceMmPerKn)
 assert.notEqual(changed.models[1].crossing.strictPassKnPerMm,combined.crossing.strictPassKnPerMm)
 assert.deepEqual(changed.previousEvidence,[{stage:'rootActions',state:'retained'},{stage:'splitGeometry',state:'withdrawn'},
  {stage:'splitStructural',state:'withdrawn'},{stage:'finiteBase',state:'withdrawn'},{stage:'unrelated',state:'retained'}])
})

test('changed exact native floor unit invalidates finite-cap evidence without losing unrelated proof',()=>{
 const native=structuredClone(s.native);native.stock.units.find(u=>u.id==='over-loggia/P1').rect[0]+=1
 const canonical=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))
 const {identity,...body}=native;native.identity=createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex');assert.notEqual(native.identity,identity)
 const stale=compareSplitHeadSensitivity({source:s,native,previous:r.receipts})
 assert.equal(stale.sourceGeometry.northSlot.actual[1],r.sourceGeometry.northSlot.actual[1]+1)
 assert.equal(stale.splitGeometryCurrent,false);assert.equal(stale.models,null);assert.equal(stale.receipts.finiteBase,null)
 assert.deepEqual(stale.previousEvidence,[{stage:'rootActions',state:'retained'},{stage:'splitGeometry',state:'withdrawn'},
  {stage:'splitStructural',state:'withdrawn'},{stage:'finiteBase',state:'withdrawn'},{stage:'unrelated',state:'retained'}])
})

test('invalid stiffness and collinear force samples cannot manufacture a fitted local cap map',()=>{
 assert.throws(()=>compareSplitHeadSensitivity({source:s,stiffnessTrials:[0,100]}),/Increasing positive/)
 assert.throws(()=>compareSplitHeadSensitivity({source:s,stiffnessTrials:[100,50]}),/Increasing positive/)
 assert.throws(()=>recoverSplitFootForces({nativeCurrent:true,directCases:[{forces:[1,-1]},{forces:[-2,2]}],gravity:{heads:[{},{}]}},[2,-1]),/cannot uniquely recover/)
})

test('an unreviewed baseline root or native identity cannot masquerade as the current pinned receiver',()=>{
 const stale=structuredClone(s);stale.loaded.cases[0].header.find(h=>h.id==='portal-court/west').root.FyKn+=.1
 assert.throws(()=>compareSplitHeadSensitivity({source:stale}),/Unreviewed split baseline source override/)
 const staleNative=structuredClone(s);staleNative.native.stock.units.find(u=>u.id==='over-loggia/P1').rect[0]+=1
 assert.throws(()=>compareSplitHeadSensitivity({source:staleNative}),/Unreviewed split baseline source override/)
})
