import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileRenewalAnchorage,renewalAnchorageChoice} from './court-east-two-head-renewal-anchorage.mjs'
import {readSplitInputs,compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'
const source=readSplitInputs(),split=compileSplit(source,splitBoxChoice)
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const model=read('court-east-two-head-renewal-coupling-replay.json').models.find(m=>m.trial.id==='k150-r10000')
const rows=model.rows.map(c=>compileRenewalAnchorage(c.frame,renewalAnchorageChoice,source,split)),[press,suct]=rows
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,a+' differs from '+b)
test('finite cap plate and four rod ports: exact conservative toe and post-frame tool fail, no direct shaft projection',()=>{
 for(const a of rows)for(const [i,h] of a.heads.entries()){
  const g=h.geometry,Y=[8050,9875][i],r=g.reserves
  assert.deepEqual(g.platePlan,[4250,Y-175,4565,Y+175]);assert.deepEqual(g.plateZ,[-205,-180])
  assert.deepEqual(g.capZ,[-750,-180]);assert.equal(g.shaftDiameterMm,400)
  assert.deepEqual(g.feet.map(c=>c.axis),[[4327.5,Y],[4427.5,Y]])
  assert.deepEqual(g.ports.map(p=>p.axisMm),[[4395,Y-105],[4395,Y+105],[4495,Y-105],[4495,Y+105]])
  assert(g.ports.every(p=>p.strips.length===2));assert(g.keys.every(k=>k.topZMm===-205&&k.bottomZMm===-285))
  near(r.plateInCapAfterTwoSettingsMm,10);near(r.minimumFootToeInPlateAfterTwoSettingsMm,-1.855339059327)
  near(r.axisAlignedSquareFootToeTrialMm,8.5);near(g.circumFootToeWestFaceStrictMaximumMm,4248.144660940673)
  near(r.minimumToolInPlateAfterTwoSettingsMm,1.3);near(r.minimumPostFrameToolToFootToeMm,-3.055339059327)
  near(r.minAllStripCoformDuctReserveMm,5);near(r.minStripIndependentDuctReserveMm,-15)
  near(r.minimumStripKeyCoformWithToeMm,6);near(r.minimumStripKeyIndependentWithToeMm,-14)
  near(r.minimumDuctShaftAdverseMm,-25.0609665441);near(r.minimumFootShaftAdverseMm,-51.5872747210);near(r.minimumStripShaftAdverseMm,-65.7536453184)
  near(g.rodHole.maximumRelativeRadialMm,1);near(g.rodHole.radialIndependentSettingReserveMm,-39)
  assert(g.barePortGaugePlanComparison);assert.equal(g.postFrameToolComparison,false);assert.equal(g.nominalFinitePlateAndLocalCoformComparison,false)
  assert.equal(g.rodHole.independentFitAccepted,false);assert.equal(g.actualShaftDirectProjectionAccepted,false)
  assert.equal(g.actualDuctDepthAndRodDevelopment,null);assert.equal(g.actualCompressionStripIsolationAndFit,null)
  assert.equal(g.actualKeySeatingUnderUpliftAndPocketRotation,null);assert.equal(a.actualPhysicalFit,false)
 }
 assert.equal(press.heads[0].geometry.reserves.plateInGirderNominalMm,-175)
 assert.equal(press.heads[1].geometry.reserves.plateInGirderNominalMm,50)
})
test('signed spatial foot actions produce unilateral rod/strip duties and finite opposed keys including depth moments',()=>{
 const expectedT=[[4.38292607449,5.87789538453],[4.92615743106,4.35789781315]],expectedC=[[21.64758314886,0],[3.56238924533,17.10842768871]]
 for(const [i,a] of rows.entries())for(const [j,h] of a.heads.entries()){
  const c=h.centralContactTrial
  near(c.verticalContact.totalRodTensionKn,expectedT[i][j]);near(c.verticalContact.totalStripCompressionKn,expectedC[i][j])
  assert.equal(c.verticalContact.compressionOnlyFeasible,false)
  for(const k of [c,...h.keyDepthEndSensitivity]){
   assert(k.residualAtCapTop.forceKn.every(x=>Math.abs(x)<1e-6))
   assert(k.residualAtCapTop.momentKnm.every(x=>Math.abs(x)<1e-6))
   assert(k.residualAtShaft.momentKnm.every(x=>Math.abs(x)<1e-6))
   assert(k.verticalContact.active.every(p=>p.magnitudeKn>=0));assert(k.keyReactions.every(p=>p.compressionMagnitudeKn>=0))
  }
  assert.notDeepEqual(h.keyDepthEndSensitivity[0].requiredVerticalResultantAndMoments,h.keyDepthEndSensitivity[1].requiredVerticalResultantAndMoments)
  assert.equal(c.actualAnchorAndShearResistance,null)
 }
 const keys=press.heads[1].centralContactTrial.keyReactions
 near(keys[1].forceKn[1],-1.57309697895);near(keys[3].forceKn[1],2.56487046991)
 assert.equal(press.heads[1].centralContactTrial.verticalContact.totalStripCompressionKn,0)
 assert.equal(press.structuralAcceptance,false);assert.equal(suct.receipts.physicalAnchorage,null)
})
test('small actual west-plate trial shift resolves toe only, independent fitting and actual anchorage still rejected',()=>{
 const f=model.rows[0].frame,q=renewalAnchorageChoice
 const compile=choice=>compileRenewalAnchorage(f,choice,source,split)
 const shifted=compile({...q,plateX:[4245,4565]})
 near(shifted.heads[0].geometry.reserves.minimumFootToeInPlateAfterTwoSettingsMm,3.144660940673)
 near(shifted.heads[0].geometry.reserves.plateInCapAfterTwoSettingsMm,5)
 assert(shifted.heads[0].geometry.nominalFinitePlateAndLocalCoformComparison)
 assert.equal(shifted.heads[0].geometry.postFrameToolComparison,false)
 assert.equal(shifted.actualPhysicalFit,false)
 const strip=compile({...q,stripOffsetYMm:44})
 assert(strip.heads[0].geometry.reserves.minAllStripCoformDuctReserveMm<0)
 assert.equal(strip.heads[0].geometry.nominalFinitePlateAndLocalCoformComparison,false)
 assert.notEqual(shifted.receipts.geometry,press.receipts.geometry)
 assert.equal(shifted.receipts.unrelated,press.receipts.unrelated)
 assert.throws(()=>compile({...q,settingEachMm:19}),/weakened/)
 assert.throws(()=>compile({...q,holeDiameterMm:24}),/weakened/)
 const bad=structuredClone(f);bad.heads[0].feet[0].reactionKn[2]+=.1
 assert.throws(()=>compileRenewalAnchorage(bad,q,source,split),/top wrench mismatch/)
})
