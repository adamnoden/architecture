import test from 'node:test'
import assert from 'node:assert/strict'
import {compileRenewalAxis,readRenewalAxisInputs,zeroDisturbanceComparison,finiteCylinderRadialLoss} from './court-east-two-head-renewal-axis.mjs'
const s=readRenewalAxisInputs(),base=compileRenewalAxis(s),near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
test('actual retained selected 21 pin, sleeve, cheeks and standby relief have finite source-fed geometry',()=>{
 assert.equal(base.selectedPin,'21-inward-cheeks-compact')
 assert.equal(base.exactSelectedPinGeometryCurrent,true)
 const g=base.detail
 assert.deepEqual(g.pinCentreMm,[7950,7275,-1024.7279411764707])
 assert.equal(g.pinDiameterMm,21)
 assert.deepEqual(g.pinYmm,[7218,7332])
 assert.deepEqual(g.initialPinInsertionY,[7104,7332])
 assert.deepEqual(g.sleeveYmm,[7247,7303])
 assert.equal(g.sleeveBoreMm,23)
 assert.equal(g.sleeveOuterMm,29)
 assert.deepEqual(g.cheekYmm,[[7230,7245],[7305,7320]])
 assert.deepEqual(g.shoeReliefPlanMm,[7925,7229,7975,7300])
 near(g.fittedTransportGaugeMm,196.58823529411757)
 near(g.fittedThroatMm,230)
})
test('preassembled leading retainer cannot pass native sleeve or slot; actual end-capture method unproved',()=>{
 const i=base.installation
 near(i.preassembledLeadingRetainerThroughSleeveRadialReserveMm,-3)
 near(i.preassembledLeadingRetainerThroughCheekRadialReserveMm,-3)
 assert.equal(i.leadingRetainerMustBeInstalledAfterInsertion,true)
 assert.equal(i.trailingRetainerDoesNotEnterCheek,true)
 near(i.retainedEndOverlapAfterShopMm,2)
 near(i.retainerToCheekAxialGapMm,6)
 near(i.retainerSweepToFlankingRiserXGapMm,30.5)
 near(i.northRetainerEndToDropNominalAxialMm,93)
 near(i.northRetainerEndToDropAfterOpposingClearanceMm,48)
 assert.equal(i.actualRetentionFastenerAndInstallationToolSpecified,false)
 assert.equal(i.fullInsertionAndBothPositiveEndCapturesVerified,false)
 near(base.conditionalFactoredMovingProfileReentryReserveMm,1.5469989145138627)
 assert.equal(base.actualMovingProfileReentryAccepted,false)
})
test('independent full axis fails, measured-only sensitivity has tiny strict coupled headroom',()=>{
 const i=base.independentSetting,m=base.measuredCojigSensitivity
 near(i.axis.reserveMm,-.10869791033731507)
 near(m.axis.reserveMm,.03160833349536889)
 near(m.axis.strictMaxDifferentialMm,.26763330775982846)
 near(m.axis.maxAdditionalCollinearDifferentialMm,.06763330775982846)
 near(m.axis.maxAdditionalOrthogonalDifferentialMm,.17784146710615106)
 near(base.combinedMaximumSameRelativeRotationRad,.001127204558724592)
 near(finiteCylinderRadialLoss(10.5,56,Math.atan(.2/60)),.09339166650463111)
 assert.equal(i.allConditionalGeometryPositive,false)
 assert.equal(m.allConditionalGeometryPositive,true)
 assert.equal(base.fullAxisMeasured,false)
})
test('same-direction straight face is 1.5mm, not gross 2.5mm rounded-slot travel',()=>{
 const a=base.measuredCojigSensitivity
 near(a.slot.straightHalfLengthMm,8.5)
 near(a.slot.grossLengthReserveMm,2.5)
 near(a.slot.flatFaceContactReserveMm,1.5)
 near(a.axialY.minimumIntegralSleeveSideGapAfterShopMm,1)
 near(a.axialY.integralSleeveSideGapAfterDisturbanceMm,1)
 assert.equal(a.axialY.actualAxialSideRestraintAccepted,false)
 assert.equal(a.slot.actualFullLoadedContactAreaAccepted,false)
 assert.equal(a.slot.curvedEndOrFrictionIsNotPositiveLongitudinalRestraint,true)
 near(a.gap.worstDownTakeupMm,1.25)
 near(a.gap.worstUpTakeupMm,3.75)
 near(a.gap.fullSignedReversalFreeTravelMm,4)
 near(a.gap.geometricAfterTakeupSlopeMm,.6676470588235294)
 near(a.gap.factoredRemainingMm,.525546959957857)
 near(base.conditionalElasticComparisons[0].remainingMm,.6658894393785182)
 near(base.conditionalElasticComparisons[1].remainingMm,.5727378976352467)
 assert.equal(base.signedSequence[1].sleeveFace,'upper bore')
 assert.equal(base.signedSequence[1].cheekFaces,'lower slot faces at both cheeks')
 assert.equal(base.signedSequence[2].sleeveFace,'lower bore')
 assert.equal(base.signedSequence[2].cheekFaces,'upper slot faces at both cheeks')
 assert.ok(base.signedSequence.every(v=>v.release===false))
 assert.equal(base.priorWitness.actualReleaseAuthority,false)
 assert.equal(base.releaseAuthority,false)
})
test('coupled simultaneous thermal/relative grid trial consumes both axis and seat reserves',()=>{
 // Each adverse component alone fits the measured-only baseline; combined
 // rotation and radial drift exhaust it without granting actual release.
 const d={...zeroDisturbanceComparison,sameRelativeRotationRad:.001,additionalRadialCentreOffsetMm:.01,
  sharedGridVerticalClosingMm:.35,thermalVerticalClosingMm:.12,measurementUncertaintyMm:.02,
  additionalLongitudinalTravelMm:.3}
 const x=compileRenewalAxis(s,{disturbance:d,prior:base}),m=x.measuredCojigSensitivity
 assert.ok(m.axis.reserveMm<0)
 assert.ok(m.gap.rotationClosureMm>.05)
 near(m.gap.thermalAndPreseatAdditionalTakeupMm,.02)
 assert.ok(m.gap.factoredRemainingMm<0)
 assert.equal(m.allConditionalGeometryPositive,false)
 assert.equal(x.actualThermalCoefficientsOrTemperaturesAssumed,false)
 assert.equal(x.westP28P29ToEastP36P37SharedGridDeformationKnown,false)
 assert.equal(x.releaseAuthority,false)
 const states=Object.fromEntries(x.previousEvidence.map(v=>[v.stage,v.disposition]))
 assert.equal(states.combinedDisturbance,'withdrawn-stale')
 assert.equal(states.geometry,'preserved')
 assert.equal(states.conditionalElastic,'preserved')
 assert.equal(states.independentPinWitness,'never-credited')
})
test('axial Y excursion and length differential must fit the integral sleeve side gaps together',()=>{
 const trial=compileRenewalAxis(s,{disturbance:{...zeroDisturbanceComparison,additionalAxialYTravelMm:.6,sleeveLengthGrowthMm:.3,cheekSpanLossMm:.2}})
 const a=trial.measuredCojigSensitivity
 near(a.axialY.integralSleeveSideGapAfterDisturbanceMm,-.1)
 assert.equal(a.allConditionalGeometryPositive,false)
 assert.equal(trial.releaseAuthority,false)
})
test('authored finite slot mutation replays geometry and destroys straight-face reserve despite gross fit',()=>{
 const changed={...s.authoredRenewal,pin:{...s.authoredRenewal.pin,slotLengthMm:37}}
 const x=compileRenewalAxis(s,{authoredRenewal:changed,prior:base}),m=x.measuredCojigSensitivity
 assert.equal(x.detail.slotWidthXmm,37)
 near(m.slot.grossLengthReserveMm,1)
 near(m.slot.flatFaceContactReserveMm,0)
 assert.equal(m.flatVerticalContactTravelComparisonPass,false)
 assert.equal(x.exactSelectedPinGeometryCurrent,false)
 assert.equal(x.conditionalElasticComparisons,null)
 assert.equal(m.gap.factoredRemainingMm,null)
 const states=Object.fromEntries(x.previousEvidence.map(v=>[v.stage,v.disposition]))
 for(const k of ['geometry','conditionalElastic','combinedDisturbance'])assert.equal(states[k],'withdrawn-stale')
 for(const k of ['retainedRailBudget','unrelatedHaunch','retainedShoeTool'])assert.equal(states[k],'preserved')
 assert.equal(states.independentPinWitness,'never-credited')
 assert.equal(x.releaseAuthority,false)
})
test('reject missing, malformed or out-of-domain disturbance rather than credit as zero',()=>{
 assert.throws(()=>compileRenewalAxis(s,{disturbance:{sameRelativeRotationRad:0}}),/Every unknown needs/)
 assert.throws(()=>compileRenewalAxis(s,{disturbance:{...zeroDisturbanceComparison,cheekSpanLossMm:61}}),/erased finite stock/)
 assert.equal(base.actualIndependentSupportVerified,false)
 assert.equal(base.actualStructuralResistanceAccepted,false)
})
