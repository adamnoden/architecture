import assert from 'node:assert/strict'
import test from 'node:test'
import { readEastWebJunctionStudy } from '../../project/str/studies/east-web-junction.js'
import { admitWebJunctionChoice, webJunctionGeometry, webJunctionInPlaneDemand } from '../../project/str/studies/east-web-junction-kernel.js'

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`)
const study = await readEastWebJunctionStudy()
const base = study.geometry

test('actual source sections and both placement tolerances determine a physically drawable web connection', () => {
  assert.equal(base.source.primary.id, '254x254x73 UC'); assert.equal(base.source.secondary.id, '203x203x60 UC')
  assert.equal(base.source.primaryAxisXMm, 9300); assert.equal(base.source.secondaryAxisYMm, 3700)
  assert.equal(base.seatWidthMm, 320); assert.equal(base.nominalJointMm, 70)
  assert.equal(base.minimumBodyJointMm, 20); assert.equal(base.minimumBearingEachMm, 75)
  close(base.primaryBottomMm, 3195.9); close(base.secondaryBottomMm, 3245.4)
  close(base.primaryFlatWebZMm[0], 3230.1); close(base.primaryFlatWebZMm[1], 3415.8)
  close(base.actualFlatWebWeldLengthMm, 126.7)
  assert.equal(base.requiredPrimaryNorthCutMm, 3885)
  assert.deepEqual(base.primaryBearingIntervalsYMm, [[2550, 2750], [3650, 3885]])
  assert.deepEqual(base.primaryBearingCentresYMm, [2650, 3767.5])
  assert.deepEqual(base.shiftedPrimaryBeds.map(v => v.lengthsMm), [[225, 210], [200, 235], [175, 260]])
  close(base.bridge.primaryBearingMm, 57.3); assert.equal(base.bridge.clearSpanMm, 20)
  assert.ok(base.allNecessaryGeometryChecks)
  assert.equal(study.currentFloorWasRecompiledForNewSeat, false)
  assert.equal(study.coupledConnectionForcesDerived, false); assert.equal(study.activeSavedHouseDependency, false)
})

test('the equal-depth control, insufficient cope and doubled lining cannot inherit a geometry pass', () => {
  const equal = webJunctionGeometry({ ...base.source, secondary: base.source.primary }, base.choice)
  assert.equal(equal.geometryChecks.lowerFlangeClearsPrimaryRoot, false)
  const shortCope = webJunctionGeometry(base.source, { ...base.choice, topCopeDepthMm: 34.2 })
  assert.equal(shortCope.geometryChecks.copeClearsUpperPrimaryRoot, false)
  const doubled = webJunctionGeometry(base.source, { ...base.choice, primaryLiningCutout: false })
  assert.equal(doubled.geometryChecks.bridgeRestoresDatumOnce, false)
  close(doubled.bridge.primaryBridgeTopMm - base.source.bearingTopMm, 15)
  const loose = webJunctionGeometry(base.source, { ...base.choice, shopRelativeAllowanceMm: 6 })
  assert.equal(loose.allNecessaryGeometryChecks, false)
  const bulkyTool = webJunctionGeometry(base.source, { ...base.choice, toolDiameterMm: 65 })
  assert.equal(bulkyTool.geometryChecks.westToolEnvelopeFits, true)
  assert.equal(bulkyTool.geometryChecks.eastRadialToolEnvelopeFits, false)
})

test('tolerance edits resize real seats and lining stock while source sections stay controls', () => {
  const larger = webJunctionGeometry(base.source, { ...base.choice, bodySettingMm: 35 })
  assert.equal(larger.nominalJointMm, 90); assert.equal(larger.seatWidthMm, 360)
  assert.equal(larger.minimumBearingEachMm, 75); assert.equal(larger.minimumBodyJointMm, 20)
  assert.ok(larger.stockMm3.secondarySeatIncludingBridge > base.stockMm3.secondarySeatIncludingBridge)
  assert.equal(larger.requiredPrimaryNorthCutMm, 3905)
  assert.deepEqual(larger.source.primary, base.source.primary)
  assert.deepEqual(larger.source.secondary, base.source.secondary)
  const thickerBridge = webJunctionGeometry(base.source, { ...base.choice, bridgeThicknessMm: 15 })
  close(thickerBridge.stockMm3.secondarySeatIncludingBridge - base.stockMm3.secondarySeatIncludingBridge,
    (base.secondaryFullFlangeStartXMm - base.source.serviceCoreEastFaceXMm) * base.seatWidthMm * 5)
  assert.equal(thickerBridge.geometryChecks.bridgeRestoresDatumOnce, false)
})

test('four-bolt in-plane forces close independently and scale without inventing a joint classification', () => {
  const r = webJunctionInPlaneDemand(base, { fyKn: 7, fzKn: -41, mxKnm: .963076 })
  r.forceResidualKn.forEach(v => close(v, 0)); close(r.momentResidualKnm, 0)
  const independentPolar = 4 * (50 ** 2 + 30 ** 2)
  close(r.bolts[0].fyKn, 7 / 4 + .963076 * 1000 * 30 / independentPolar)
  close(r.bolts[0].fzKn, -41 / 4 - .963076 * 1000 * 50 / independentPolar)
  const twice = webJunctionInPlaneDemand(base, { fyKn: 14, fzKn: -82, mxKnm: 1.926152 })
  twice.bolts.forEach((b, k) => { close(b.fyKn, 2 * r.bolts[k].fyKn); close(b.fzKn, 2 * r.bolts[k].fzKn) })
  const withDoublers = webJunctionGeometry(base.source, { ...base.choice, webDoublerEachMm: 10 })
  const bare = webJunctionInPlaneDemand(base, { fyKn: 0, fzKn: 0, mxKnm: .963076 })
  const plated = webJunctionInPlaneDemand(withDoublers, { fyKn: 0, fzKn: 0, mxKnm: .963076 })
  assert.ok(bare.notchNominalTorsion.webOnlyControlMpa > bare.notchNominalTorsion.elasticShearYieldReferenceMpa)
  close(bare.notchNominalTorsion.netTMaxShearMpa, plated.notchNominalTorsion.netTMaxShearMpa)
  assert.equal(withDoublers.netT.doublerTorsionBenefitCredited, false)
  assert.ok(withDoublers.plateStockKg > base.plateStockKg)
  assert.equal(r.outOfPlaneActionsAndPryingAccepted, false); assert.equal(r.installedAcceptance, false)
  close(r.unpreloadedRelativeHoleClearanceRollRad, 2 / Math.hypot(50, 30))
  close(r.unpreloadedRelativeHoleClearanceRollRad, 2 * r.oneHoleRadialClearanceRollReferenceRad)
})

test('missing preload/surface evidence never becomes slip acceptance, and zero friction stays explicit', () => {
  const g = webJunctionGeometry(base.source, { ...base.choice, slipFactor: 0 })
  const r = webJunctionInPlaneDemand(g, { fyKn: 0, fzKn: 0, mxKnm: 1 })
  assert.equal(r.referenceOnly.maximumSlipRatio, null); assert.equal(r.preloadAndSurfaceConditionVerified, false)
  const zero = webJunctionInPlaneDemand(base, { fyKn: 0, fzKn: 0, mxKnm: 0 })
  assert.equal(zero.maximumBoltKn, 0); assert.equal(zero.notchNominalTorsion.tongueTwistRad, 0)
  assert.throws(() => admitWebJunctionChoice({ ...base.choice, guessedPass: true }), /fields/)
  assert.throws(() => admitWebJunctionChoice({ ...base.choice, boltHoleMm: 0 }), /dimensions/)
  assert.throws(() => webJunctionInPlaneDemand(base, { fyKn: NaN, fzKn: 0, mxKnm: 0 }), /finite/)
  assert.throws(() => webJunctionInPlaneDemand(base, { fyKn: 0, fzKn: 0, mxKnm: 0, myKnm: 5 } as never), /out-of-plane/)
})
