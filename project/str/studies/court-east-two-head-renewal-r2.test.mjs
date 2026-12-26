import test from 'node:test'
import assert from 'node:assert/strict'
import {compileRenewalR2,readRenewalR2Source,renewalR2Trial} from './court-east-two-head-renewal-r2.mjs'
const source=readRenewalR2Source(),base=compileRenewalR2({source})
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)
test('exact source phase, actual P44 stock and held positive capture',()=>{
 const g=base.geometry,c=g.clearances
 assert.equal(base.sourceCurrent,true);assert.equal(g.localEnvelopePositive,true)
 assert.deepEqual(g.postPlan,[9275,7425,9325,7475]);assert.deepEqual(g.capPlan,[8850,7375,9750,8025]);assert.deepEqual(g.capZ,[-750,-180])
 near(g.railBottomAtCentreMm,-1068.235294117647);near(g.dropNominalMm,318.235294117647)
 near(c.shaftProjectionNominalGapMm,25);near(c.minimumPostShaftGapUnderRelativeSettingMm,5)
 near(c.haunchAfterSettingMm,485);near(c.capToFullCouplingYAfterRouteReserveMm,-30)
 near(c.capToFullCouplingNominalVerticalOverlapMm,31.764705882353)
 assert.equal(g.fullCouplingMinimumSourceXmm,9925);near(c.capToFullCouplingXAfterRouteReserveMm,130);near(c.capToCarriageYAfterRouteReserveMm,48.5)
 assert.ok(g.movingFullWidthStock.every(v=>v.forwardAndReverseXmm[0]>g.capPlan[2]));assert.equal(g.carriageBudgetIsNotActualFittedStock,true)
 near(c.sideKeeperToMovingLowerFaceAfterRouteReserveMm,4.470588235294);near(g.sourceTool.oldReachDeficitMm,-1280)
 assert.equal(base.actualR2PositiveCapture,null);assert.equal(base.actualReleaseAuthority,false);assert.equal(base.physicalAcceptance,false)
})
test('paired endpoint actions reverse without combining their extrema',()=>{
 const u=base.actions.at(-2),d=base.actions.at(-1)
 near(u.railTransferKn,2.13259737858);near(u.simultaneousR1DownKn,9.887320618406)
 near(u.postWrench.momentKnm[0],-.373204541251);near(u.shaftWrench.momentKnm[0],-.906353885896)
 near(d.railTransferKn,-7.589624843643);near(d.simultaneousR1DownKn,.165098396184)
 near(d.postWrench.momentKnm[0],1.328184347637);near(d.shaftWrench.momentKnm[0],3.225590558548)
 for(const a of base.actions){assert.ok(a.residualMomentKnm.every(v=>Math.abs(v)<1e-10));assert.equal(a.actualPositiveLoadTransferAccepted,false)}
})
test('additional movement and 55 high keeper reject strict envelope, preserve action',()=>{
 const high=compileRenewalR2({source,choice:{...renewalR2Trial,sideKeeperHeightMm:55},previous:base})
 near(high.geometry.clearances.sideKeeperToMovingLowerFaceAfterRouteReserveMm,-.529411764706)
 assert.equal(high.geometry.localEnvelopePositive,false);assert.equal(high.receipts.conditionalEnvelope,null)
 assert.equal(high.receipts.localSignedActions,base.receipts.localSignedActions)
 near(base.geometry.strictMaximumKeeperHeightAtTrialMm,54.470588235294)
 const m=compileRenewalR2({source,movementMm:[0,0,5],previous:base})
 assert.equal(m.geometry.localEnvelopePositive,false);assert.equal(m.receipts.conditionalEnvelope,null)
 assert.equal(m.receipts.localSignedActions,base.receipts.localSignedActions)
})
test('authored longitudinal source or phase changes recompute and withdraw stale credit',()=>{
 let changed=structuredClone(source);changed.water.renewal.joint.reinforcingUFrame.innerFrameX[0]=9650
 let result=compileRenewalR2({source:changed,previous:base})
 assert.equal(result.geometry.fullCouplingMinimumSourceXmm,9650);assert.equal(result.geometry.phaseClear,false)
 assert.equal(result.sourceCurrent,false);assert.equal(result.receipts.conditionalEnvelope,null);assert.ok(result.withdrawn.includes('localGeometryComparison'))
 assert.equal(result.receipts.unrelatedPin,base.receipts.unrelatedPin)
 changed=structuredClone(source);changed.water.renewal.joint.railReference.supportX[1]+=1
 result=compileRenewalR2({source:changed,previous:base})
 assert.equal(result.geometry.stationXmm,9301);assert.notEqual(result.conditionalFactoredR2UpliftKn,base.conditionalFactoredR2UpliftKn)
 assert.equal(result.sourceCurrent,false);assert.equal(result.receipts.localSignedActions,null)
 changed=structuredClone(source);changed.water.renewal.selectedWithdrawal='WEST'
 result=compileRenewalR2({source:changed,previous:base})
 assert.equal(result.geometry.phaseClear,false);assert.equal(result.receipts.conditionalEnvelope,null)
})
