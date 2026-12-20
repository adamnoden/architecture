import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { compileEngineeringDocument, readSteelPrecastDocument } from './current-design/engineering-document.js'
import { analyseSimpleBeam } from './current-design/steel-precast-kernel.js'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { runSteelPrecastCase } from './current-design/structural-steel-precast.js'
import { admitPrecastLayoutSettings, calculatePrecastFloor, partitionPrecastWidth } from './current-design/precast-floor-kernel.js'
import { compressionOnlyPadContact } from './current-design/portal-bearing-kernel.js'
import { classifyRolledSection, unrestrainedRolledBeam, erectionTorqueEnvelope, calculateSteelStability } from './current-design/steel-stability-kernel.js'

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`)
const design = readGeorgianDesignSnapshot()

test('simple beam equilibrium, moment and deflection match independent closed-form UDL and eccentric point solutions', () => {
  const section = { id: 'test', depthMm: 300, widthMm: 200, massKgM: 1, ixxCm4: 10000 }
  const l = 6000, e = 210000, i = 1e8, w = 10
  const full = analyseSimpleBeam(l, section, e, [{ fromMm: 0, toMm: l, knM: w }], [])
  close(full.reactionsKn[0], 30); close(full.reactionsKn[1], 30)
  close(full.maximumShearKn, 30)
  close(full.maximumMomentKnm, w * l ** 2 / 8 / 1e6)
  close(full.maximumDeflectionMm, 5 * w * l ** 4 / (384 * e * i))
  close(full.maxDeflectionAtMm, l / 2)
  const a = 2000, p = 30
  const point = analyseSimpleBeam(l, section, e, [], [{ atMm: a, kn: p }])
  close(point.reactionsKn[0], 20); close(point.reactionsKn[1], 10)
  close(point.maximumMomentKnm, 40)
  const x = l - Math.sqrt((l * l - a * a) / 3)
  close(point.maxDeflectionAtMm, x)
  close(point.maximumDeflectionMm, p * 1000 * a * (l - x) / (6 * l * e * i) * (l * l - a * a - (l - x) ** 2))
  const partial = analyseSimpleBeam(l, section, e, [{ fromMm: 1000, toMm: 3000, knM: 10 }], [])
  close(partial.reactionsKn[0], 40 / 3); close(partial.reactionsKn[1], 20 / 3)
  close(partial.equilibriumResidualKn, 0); close(partial.momentResidualKnm, 0)
  assert.throws(() => analyseSimpleBeam(l, section, e, [{ fromMm: 0, toMm: l + 1, knM: w }], []), /within/)
  assert.throws(() => analyseSimpleBeam(l, { ...section, ixxCm4: NaN }, e, [], []), /positive/)
  const overhang = 250, supported = l - 2 * overhang
  const finite = analyseSimpleBeam(l, section, e, [{ fromMm: 0, toMm: l, knM: w }], [], [overhang, l - overhang])
  close(finite.reactionsKn[0], 30); close(finite.reactionsKn[1], 30)
  close(finite.maximumMomentKnm, w * (supported ** 2 / 8 - overhang ** 2 / 2) / 1e6)
  close(finite.minimumSignedMomentKnm, -w * overhang ** 2 / 2 / 1e6)
  close(finite.maximumDeflectionMm, w * (5 * supported ** 4 / 384 - overhang ** 2 * supported ** 2 / 16) / (e * i))
  finite.supportDeflectionsMm.forEach(v => close(v, 0))
  const endLoad = analyseSimpleBeam(l, section, e, [], [{ atMm: 0, kn: 30 }], [1000, 5000])
  close(endLoad.reactionsKn[0], 37.5); close(endLoad.reactionsKn[1], -7.5)
  close(endLoad.maximumShearKn, 30)
  close(endLoad.maximumMomentKnm, 30); close(endLoad.maxDeflectionAtMm, 0)
  close(endLoad.maximumDeflectionMm, 30000 * 1000 ** 2 * 5000 / (3 * e * i))
  assert.throws(() => analyseSimpleBeam(l, section, e, [], [], [2000, 1000]), /within/)
})

test('unrestrained steel comparison reproduces the published SCI P360 example and refuses unsupported capacity', () => {
  const section = { id: '305x165x46 UB', depthMm: 306.6, widthMm: 165.7, massKgM: 46.1, ixxCm4: 9899,
    iyyCm4: 896, webThicknessMm: 6.7, flangeThicknessMm: 11.8, rootRadiusMm: 8.9,
    plasticModulusCm3: 720, warpingDm6: .195, torsionCm4: 22.2, areaCm2: 58.7 }
  const input = { lengthMm: 7000, elasticModulusMpa: 210000, shearModulusMpa: 81000, yieldMpa: 275,
    memberResistanceFactor: 1, crossSectionResistanceFactor: 1, ultimateMomentKnm: 96.25, ultimateShearKn: 27.5,
    uniformMomentFactor: 1.35, endConnection: 'positive-bottom-flange' as const, loading: 'normal' as const }
  const normal = unrestrainedRolledBeam(section, input), top = unrestrainedRolledBeam(section, { ...input, loading: 'top-flange' })
  // P360 Appendix A Example 1 rounds effective lengths to 7610/9010 and printed results to 3 significant figures.
  assert.ok(Math.abs(normal.elasticCriticalMomentKnm - 121) < .4)
  assert.ok(Math.abs(normal.bucklingResistanceKnm! - 106) < .4)
  assert.ok(Math.abs(top.elasticCriticalMomentKnm - 97.8) < .1)
  assert.ok(Math.abs(top.bucklingResistanceKnm! - 91.5) < .1)
  assert.equal(normal.screen, 'within-buckling-comparison'); assert.equal(top.screen, 'fails-buckling-comparison')
  assert.equal(normal.classification.sectionClass, 1)
  const bearing = unrestrainedRolledBeam(section, { ...input, loading: 'top-flange', endConnection: 'bearing-only' })
  close(bearing.effectiveLengthMm, 1.4 * 7000 + 2 * 306.6)
  assert.ok(bearing.bucklingResistanceKnm! < top.bucklingResistanceKnm!)
  const short = unrestrainedRolledBeam(section, { ...input, lengthMm: 500, uniformMomentFactor: 1 })
  close(short.reduction!, 1); close(short.bucklingResistanceKnm!, 720 * .275)
  for (const r of [normal, top, bearing, short]) {
    assert.ok(r.reduction! <= 1 && r.reduction! <= 1 / r.slenderness! ** 2)
    assert.ok(r.bucklingResistanceKnm! <= r.elasticCriticalMomentKnm)
    assert.equal(r.installedRestraintAndMemberAcceptance, false)
  }
  const class3 = { ...section, flangeThicknessMm: 6.2 }
  assert.equal(classifyRolledSection(class3, 275).sectionClass, 3)
  close(unrestrainedRolledBeam(class3, input).modulusMm3!, 2 * section.ixxCm4 * 1e4 / section.depthMm)
  const class4 = unrestrainedRolledBeam({ ...section, flangeThicknessMm: 2 }, input)
  assert.equal(class4.screen, 'unsupported-section-class'); assert.equal(class4.bucklingResistanceKnm, null)
  assert.equal(unrestrainedRolledBeam(section, { ...input, yieldMpa: 460 }).bucklingResistanceKnm, null)
  assert.equal(unrestrainedRolledBeam(section, { ...input, ultimateShearKn: 1000 }).screen, 'shear-interaction-required')
  assert.throws(() => unrestrainedRolledBeam({ ...section, torsionCm4: 0 }, input), /positive/)
})

test('erection patterns retain one-sided torque even when the completed load cancels', () => {
  const pieces = [{ partId: 'left', cases: [{ shiftMm: 0, reactionKn: 10, eccentricityMm: -100 }, { shiftMm: -25, reactionKn: 11, eccentricityMm: -125 }] },
    { partId: 'right', cases: [{ shiftMm: 0, reactionKn: 10, eccentricityMm: 100 }, { shiftMm: 25, reactionKn: 9, eccentricityMm: 125 }] }]
  const r = erectionTorqueEnvelope(pieces)
  close(r.allPlacedNominalTorqueKnm, 0); close(r.allPlacedNominalReactionKn, 20)
  close(r.nominal.maximumAbsoluteTorqueKnm, 1); close(r.placementChallenge.maximumAbsoluteTorqueKnm, 1.375)
  assert.deepEqual(r.placementChallenge.negativeFirst.pieces.map(p => p.partId), ['left'])
  const mirror = erectionTorqueEnvelope(pieces.map(p => ({ ...p, cases: p.cases.map(c => ({ ...c, shiftMm: -c.shiftMm, eccentricityMm: -c.eccentricityMm })) })))
  close(mirror.placementChallenge.positiveFirst.torqueKnm, 1.375)
  close(erectionTorqueEnvelope([]).nominal.maximumAbsoluteTorqueKnm, 0)
  assert.throws(() => erectionTorqueEnvelope([pieces[0], pieces[0]]), /unique/)
  assert.throws(() => erectionTorqueEnvelope([{ ...pieces[0], cases: [{ shiftMm: 0, reactionKn: -1, eccentricityMm: 10 }] }]), /compression/)
})

test('located prefab erection reactions balance each shifted body and flag the governing sill independently of elastic screening', async () => {
  const c = prepareCurrentDesignCompile(design), q = await c.readSteelPrecastCase(), r = await c.steelPrecastCase(q.comparison), st = r.stability
  assert.equal(st.bodies.length, r.precastFloor.units.length + 1)
  const ownWeight = r.precastFloor.units.reduce((n, u) => n + u.areaM2 * u.selfWeightKnM2, 0)
    + r.precastFloor.quantities.headBlockVolumeM3 * r.settings.layout.solidConcreteWeightKnM3
  close(st.nominalFloorPrecastBalance.appliedKn, ownWeight)
  close(st.nominalFloorPrecastBalance.forceResidualKn, 0); st.nominalFloorPrecastBalance.firstMomentResidualKnm.forEach(v => close(v, 0))
  assert.ok(st.allPlacementContactsRemainCompression)
  for (const body of st.bodies) for (const v of body.cases) {
    close(v.forceResidualKn!, 0); close(v.normalFirstMomentResidualKnm!, 0)
    if (v.contacts.length === 2) {
      const [a, b] = v.contacts
      const expectedRight = body.selfWeightKn * (v.centroidMm - a.centreMm) / (b.centreMm - a.centreMm)
      close(v.reactions[1].reactionKn, expectedRight); close(v.reactions[0].reactionKn, body.selfWeightKn - expectedRight)
    }
  }
  for (const b of st.members) {
    assert.equal(b.bearingOnly.classification.sectionClass, 1)
    assert.equal(b.bearingOnly.screen, 'within-buckling-comparison')
    const beam = r.beams.find(v => v.id === b.id)!
    close(b.floorEccentricActions.reduce((n, x) => n + x.permanentKn, 0), beam.floorPermanentKn)
    close(b.floorEccentricActions.reduce((n, x) => n + x.variableKn, 0), beam.floorVariableKn)
    assert.equal(b.finiteBearingOverhangsPresent, beam.supportSpanMm < beam.spanMm)
    assert.equal(b.connectionNotchesOverhangsAndCombinedTorsionAccepted, false)
  }
  const spine = st.supportLines.find(v => v.id === 'service-spine-cap')!
  assert.ok(spine.nominal.maximumAbsoluteTorqueKnm > Math.abs(spine.allPlacedNominalTorqueKnm))
  assert.ok(spine.placementChallenge.maximumAbsoluteTorqueKnm > spine.nominal.maximumAbsoluteTorqueKnm)
  const priorSill = await c.steelPrecastCase({ ...q.comparison, settings: { ...r.settings,
    stairWestBearing: { ...r.settings.stairWestBearing, support: 'steel-sill' } } })
  const sill = priorSill.stability.members.find(v => v.id === 'stair-west-sill')!
  assert.ok(sill.bearingOnly.momentRatio! > .99 && sill.bearingOnly.momentRatio! < 1)
  const moreStair = await c.steelPrecastCase({ ...q.comparison, settings: { ...r.settings,
    stairWestBearing: { ...r.settings.stairWestBearing, support: 'steel-sill' },
    stairConstruction: { ...r.settings.stairConstruction, waistNormalMm: 180 } } })
  assert.equal(moreStair.beams.find(v => v.id === sill.id)!.screen, 'within-elastic-screen')
  assert.equal(moreStair.stability.members.find(v => v.id === sill.id)!.bearingOnly.screen, 'fails-buckling-comparison')
  const noFinish = await c.steelPrecastCase({ ...q.comparison, settings: { ...r.settings, finishLoadKnM2: 0, imposedLoadKnM2: 0 } })
  assert.deepEqual(noFinish.stability.bodies, st.bodies)
  assert.deepEqual(noFinish.stability.supportLines, st.supportLines)
  const lostContact = calculateSteelStability(r.beams, r.precastFloor, { ...r.settings, bearingToleranceEachMm: 150 })
  assert.equal(lostContact.allPlacementContactsRemainCompression, false)
  assert.equal(st.structuralAndErectionAcceptance, false)
})

test('direct stair pad removes the sill, recomputes finite reactions and keeps masonry and guard consequences explicit', async () => {
  const c = prepareCurrentDesignCompile(design), q = await c.readSteelPrecastCase(), r = await c.steelPrecastCase(q.comparison)
  const p = r.stairWestBearing, b = r.beams.find(v => v.id === 'stair-midlanding')!, d = p.pad!, w = p.wallContinuation!
  assert.equal(p.selected, 'masonry-padstone'); assert.ok(p.geometryScreen)
  assert.ok(!r.beams.some(v => v.id === 'stair-west-sill')); assert.equal(p.quantities!.removedCrossedSteelJoints, 1)
  assert.deepEqual(p.padXYXYMm, [262.5, 7057.5, 402.5, 7457.5])
  close(p.nominalBearingMm, 115); close(p.remainingBearingMm, 90); close(p.beamBearingCentreXMm, 345)
  close(p.padTopMm, 1400.9); close(p.padBottomMm, 1200.9); close(b.supportSpanMm, 2597.5)
  close(b.spanMm, 2655); close(b.supportPositionsMm[0], 57.5)
  close(d.selfPermanentKn, .14 * .4 * .2 * 25)
  close(d.permanentKn, b.permanent.reactionsKn[0] + d.selfPermanentKn)
  for (const v of d.cases) {
    assert.ok(v.contactGeometryScreen && v.fullFlangeContact && v.compressionOnly.converged)
    for (const [key, pointKey, actions] of [['permanentKnM', 'permanentKn', v.permanent], ['variableKnM', 'variableKn', v.variable]] as const) {
      // Independent moment sum about the unchanged eastern post axis, in global coordinates.
      const atX = v.actionXYMm[0], right = b.b[0]
      const moment = b.loads.reduce((n, l) => n + l[key] * (l.toMm - l.fromMm) / 1000
        * (right - b.a[0] - (l.fromMm + l.toMm) / 2), 0)
        + b.points.reduce((n, x) => n + x[pointKey] * (right - b.a[0] - x.atMm), 0)
      close(actions.reactionsKn[0], moment / (right - atX))
      close(actions.forceResidualKn, 0); close(actions.firstMomentResidualKnm, 0)
    }
    close(v.compressionOnly.forceResidualKn!, 0); v.compressionOnly.firstMomentResidualKnm!.forEach(n => close(n, 0))
  }
  const n = d.nominal, expectedPeak = n.forceKn * 1000 / (140 * 400) * (1 + 6 * Math.abs(n.eccentricityMm[0]) / 140)
  close(n.compressionOnly.peakPressureMpa!, expectedPeak)
  assert.ok(d.cases.some(v => v.compressionOnly.contactAreaMm2! < 140 * 400))
  d.independentReactionResidualKn.forEach(v => close(v, 0))
  assert.deepEqual(p.windowYMm, [6900, 7900]); close(p.guard.baseMm, 1900)
  assert.deepEqual(p.guard.sourceLegsYMm, [7100, 7700]); assert.deepEqual(p.guard.legCentresInsidePadPlan, [true, false])
  assert.match(p.guard.sourceSubstrate, /RC140/); assert.equal(p.guard.sourceFixingsTransferToPad, false)
  close(p.guard.baseAbovePadTopMm, 499.1); assert.equal(p.structuralAcceptance, false)
  close(w.grossStripVolumeM3, .14 * 2.1 * 2.105)
  close(w.netMasonryVolumeM3, w.grossStripVolumeM3 - p.quantities!.padVolumeM3 - w.pocketVolumeM3)
  close(w.permanentKn, d.permanentKn + w.netMasonryVolumeM3 * r.settings.masonryWeightKnM3)
  assert.equal(w.includedInStairNetwork, false)
  close(r.stair.network.externalReceivers.find(v => v.id === 'stair-west-pad-underface')!.permanentKn, d.permanentKn)
  close(r.stair.network.permanentBalanceResidualKn, 0); close(r.stair.network.variableBalanceResidualKn, 0)
  const run = (changes: object) => c.steelPrecastCase({ ...q.comparison, settings: { ...r.settings,
    stairWestBearing: { ...r.settings.stairWestBearing, ...changes } } })
  const control = await run({ support: 'steel-sill' })
  assert.ok(control.beams.some(v => v.id === 'stair-west-sill')); assert.equal(control.stairWestBearing.pad, null)
  close(r.stair.network.totalPermanentKn - control.stair.network.totalPermanentKn,
    d.selfPermanentKn + (p.quantities!.additionalMidbeamModelMassKg - p.quantities!.removedSillMassKg) * 9.81 / 1000)
  close(r.stair.network.totalVariableKn, control.stair.network.totalVariableKn)
  assert.deepEqual(r.precastFloor, control.precastFloor)
  for (const bad of [{ padstoneLengthMm: 300 }, { padstoneLengthMm: 350 }, { coldFaceEndAllowanceMm: 50 }]) {
    const rejected = await run(bad)
    assert.ok(!rejected.stairWestBearing.geometryScreen)
    assert.ok(rejected.diagnostics.some(d => d.code === 'STAIR_WEST_PAD_GEOMETRY_FAIL'))
  }
})

test('compression-only pad demand reproduces independent rectangular, triangular-strip and corner-triangle solutions', () => {
  const central = compressionOnlyPadContact(60, [0, 0], 200, 300)
  close(central.contactAreaMm2!, 60000); close(central.peakPressureMpa!, 1)
  const full = compressionOnlyPadContact(60, [10, 15], 200, 300)
  close(full.contactAreaMm2!, 60000); close(full.peakPressureMpa!, 1.6)
  const strip = compressionOnlyPadContact(60, [60, 0], 200, 300)
  close(strip.contactAreaMm2!, 3 * (100 - 60) * 300)
  close(strip.peakPressureMpa!, 2 * 60000 / (120 * 300))
  // For a triangular footprint with a plane pressure peak at the corner, the force centroid is a/4,b/4 from that corner.
  const corner = compressionOnlyPadContact(60, [60, 90], 200, 300)
  close(corner.contactAreaMm2!, 160 * 240 / 2); close(corner.peakPressureMpa!, 3 * 60000 / (160 * 240 / 2))
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const reflected = compressionOnlyPadContact(60, [sx * 60, sy * 90], 200, 300)
    close(reflected.contactAreaMm2!, corner.contactAreaMm2!); close(reflected.peakPressureMpa!, corner.peakPressureMpa!)
    close(reflected.forceResidualKn!, 0); reflected.firstMomentResidualKnm!.forEach(v => close(v, 0))
    assert.equal(reflected.resistanceAccepted, false)
  }
  assert.equal(compressionOnlyPadContact(60, [100, 0], 200, 300).converged, false)
  assert.throws(() => compressionOnlyPadContact(-1, [0, 0], 200, 300), /finite/)
})

test('the real occupied stair, void, transfer walls and independent load cases drive the comparison', async () => {
  const compile = prepareCurrentDesignCompile(design), request = await compile.readSteelPrecastCase()
  const r = await compile.steelPrecastCase(request.comparison)
  assert.deepEqual(r.geometry.stair.footprintXYWHMm, [417.5, 4432.5, 2400, 4335])
  close(r.section.requiredOrdinaryFloorZoneMm, 664.6); close(r.section.ordinaryMarginMm, 35.4)
  close(r.section.archClearanceMm, 130); close(r.stair.riseMm, 190)
  close(r.entrance.widthLossMm, 134.6); close(r.stair.finishedTrimmerClearanceMm, 26.35)
  close(r.floorCoverage.areaResidualM2, 0)
  assert.equal(r.floorCoverage.precastPanelizationComplete, false)
  assert.equal(r.evidence.structuralAcceptance, false)
  assert.ok(r.beams.every(b => b.screen === 'within-elastic-screen'))
  const wet = r.beams.find(b => b.id === 'rear-wet')!
  close(wet.supportSpanMm, 2815); close(wet.spanMm, 2955); assert.ok(wet.loads.some(q => q.source.startsWith('gross upper masonry')))
  close(r.rearCommonBearing.combinedUltimateReactionKn, wet.ultimate.reactionsKn[0] + r.beams.find(b => b.id === 'stair-east-north')!.ultimate.reactionsKn[1])
  assert.ok(r.rearCommonBearing.planFootprintScreen)
  assert.equal(r.rearCommonBearing.receivingCapacityAndStairLandingAccepted, false)
  for (const b of r.beams) { close(b.ultimate.equilibriumResidualKn, 0); close(b.ultimate.momentResidualKnm, 0) }
  close(r.stair.flight.bearingSpanMm, 2925); close(r.stair.flight.widthMm, 1094)
  close(r.stair.flight.permanentKnM2, 25 * (0.17 / Math.cos(Math.atan(190 / 300)) + 0.190 / 2) + 0.9)
  close(r.stair.flight.upperEndDepthMm, 300)
  close(r.stair.landing.firstFflMm, 1900); close(r.stair.landing.steelTopMm, 1665)
  close(r.stair.window.sillMm, 1925); close(r.stair.window.guardUpstandAboveSteelMm, 235)
  assert.ok(r.stair.post.sourceTerritoryScreen); assert.ok(r.stair.window.sourceCoreScreen)
  close(r.stair.network.permanentBalanceResidualKn, 0); close(r.stair.network.variableBalanceResidualKn, 0)
  const header = r.beams.find(b => b.id === 'stair-upper-header')!, trimmer = r.beams.find(b => b.id === 'stair-east-south')!
  for (const id of ['stair-upper-header', 'stair-midlanding']) {
    assert.ok(r.beams.find(b => b.id === id)!.section.widthMm >= r.bearing.requiredOpposedSeatMm, 'Flights and adjacent units need opposed seats')
  }
  close(trimmer.points[0].permanentKn, header.permanent.reactionsKn[1])
  close(trimmer.a[1] + trimmer.points[0].atMm, 4332.5)
  assert.equal(r.stair.post.stabilityConnectionsAndBaseAccepted, false)
  const lintel = r.beams.find(b => b.id === 'east-arch-lintel')!, bath = r.beams.find(b => b.id === 'bath-north')!
  assert.deepEqual(r.eastArchReceiver.openingYMm, [6273, 7527])
  assert.deepEqual(r.eastArchReceiver.supportingAxesYMm, [6000, 7800])
  assert.equal(r.eastArchReceiver.directPierAvailable, false)
  close(lintel.supportSpanMm, 1800); close(lintel.spanMm, 2100); close(lintel.points[0].atMm, 650)
  close(lintel.points[0].permanentKn, bath.permanent.reactionsKn[1])
  close(lintel.points[0].variableKn, bath.variable.reactionsKn[1])
  close(r.eastArchReceiver.roomwardShiftMm, 5.9)
  assert.ok(r.eastArchReceiver.padsClearOpeningsScreen && r.eastArchReceiver.envelopeFitsScreen)
  assert.equal(r.eastArchReceiver.connectionsArchPierAndGroundAccepted, false)
  assert.deepEqual(r.westStairReceiver.openingYMm, [4100, 5100])
  assert.deepEqual(r.westStairReceiver.supportingAxesYMm, [3900, 5300])
  assert.ok(r.westStairReceiver.padsClearOpeningsScreen && r.westStairReceiver.envelopeFitsScreen)
  const westLintel = r.beams.find(b => b.id === 'stair-west-upper-lintel')!
  close(westLintel.points[0].permanentKn, header.permanent.reactionsKn[0])
  close(westLintel.supportSpanMm, 1400); close(westLintel.spanMm, 1700)
  close(westLintel.points[0].atMm, 582.5)
  close(r.stairSouthBearing.loadEccentricityMm, -25)
  assert.deepEqual(r.stairSouthBearing.padXMm, [2817.5, 3117.5])
  assert.ok(r.stairSouthBearing.footprintScreen && r.stairSouthBearing.linearFullCompressionScreen)
})

test('direct portal seats remove two caps, retain actual finite contacts and count floor, pad and wall actions once', async () => {
  const c = prepareCurrentDesignCompile(design), { comparison } = await c.readSteelPrecastCase(), r = await c.steelPrecastCase(comparison)
  const p = r.portalBearings, s = r.settings, q = p.quantities
  assert.equal(q.removedCapCount, 2); assert.equal(q.removedCrossedSteelJoints, 4)
  assert.ok(p.geometryScreen); assert.equal(p.pads.length, 4)
  assert.ok(!r.precastFloor.topology.supports.some(v => v.id === 'loggia-west-cap' || v.id === 'loggia-east-cap'))
  close(q.extraPlanEnvelopeM2, 2 * .1875 * 4.25)
  close(q.removedCapMassKg, 2 * 3.9175 * 73.1)
  close(q.padVolumeM3, 4 * .2 * .3 * .2)
  assert.equal(r.section.portalToWallCapEnvelopeGapMm, null)
  close(r.section.portalPadstoneBedMm!, 10); close(r.section.portalFinishAndSettingMarginMm, 10.4)
  close(r.section.portalSteelBottomMm, r.section.plankEndBottomMm)
  for (const pad of p.pads) {
    close(pad.nominalBearingMm, 163.75); close(pad.afterPositionLossMm, 138.75); close(pad.plankBeamGapMm, 63.75)
    assert.ok(pad.geometryScreen && pad.ultimate.fullCompressionLinearScreen && pad.ultimateAfterPositionLoss.fullCompressionLinearScreen)
    for (const challenge of pad.transversePlacementChallenges) {
      assert.ok(!challenge.action.fullCompressionLinearScreen)
      assert.ok(challenge.action.compressionOnly.converged)
      assert.ok(challenge.action.compressionOnly.contactAreaMm2! < 200 * 300)
      assert.ok(challenge.action.compressionOnly.peakPressureMpa! > pad.ultimateAfterPositionLoss.compressionOnly.peakPressureMpa!)
      close(challenge.action.compressionOnly.forceResidualKn!, 0)
      challenge.action.compressionOnly.firstMomentResidualKnm!.forEach(v => close(v, 0))
    }
  }
  for (const b of r.beams.filter(v => v.role === 'portal')) {
    close(b.spanMm, 3245); close(b.supportSpanMm, 3081.25)
    close(b.nominalSupportAreasMm2[0], 163.75 * 205.8)
    const end = p.pads.filter(v => v.id.startsWith(b.id))
    close(end[1].bearingCentreXYMm[0] - end[0].bearingCentreXYMm[0], b.supportSpanMm)
  }
  for (const key of ['permanentKn', 'variableKn'] as const) {
    const total = p.wallBoundary.reduce((n, w) => n + w[key], 0)
    const portal = r.beams.filter(b => b.role === 'portal').reduce((n, b) => n + b[key === 'permanentKn' ? 'permanent' : 'variable'].totalKn, 0)
    const floor = r.precastFloor.receiverLoads.filter(v => p.walls.some(w => w.id === v.id)).reduce((n, v) => n + v[key], 0)
    const wallG = p.walls.reduce((n, w) => n + w.widthMm * w.lengthMm * (r.section.topBearingSteelTopMm - r.geometry.referenceGroundFflMm) / 1e9 * s.masonryWeightKnM3, 0)
      + q.padVolumeM3 * (s.layout.solidConcreteWeightKnM3 - s.masonryWeightKnM3)
    close(total, portal + floor + (key === 'permanentKn' ? wallG : 0))
  }
  for (const balance of [p.boundaryBalance.permanent, p.boundaryBalance.variable]) {
    close(balance.forceResidualKn, 0); balance.firstMomentResidualKnm.forEach(v => close(v, 0))
  }
  const run = (changes: object) => c.steelPrecastCase({ ...comparison, settings: { ...s, portalBearing: { ...s.portalBearing, ...changes } } })
  const caps = await run({ support: 'steel-caps' })
  close(caps.section.portalToWallCapEnvelopeGapMm!, .4); close(caps.portalBearings.quantities.extraPlanEnvelopeM2, 0)
  close(caps.precastFloor.gravity.floorLayerPermanentKn, 498.9585591080001)
  const narrow = await run({ wallCoreMm: 215 })
  assert.ok(narrow.diagnostics.some(d => d.code === 'PORTAL_PADSTONE_GEOMETRY_FAIL'))
  close(narrow.portalBearings.pads[0].nominalBearingMm, 107.5); close(narrow.portalBearings.pads[0].plankBeamGapMm, 7.5)
  const fullWidth = await run({ padstoneWidthMm: 327.5 })
  assert.ok(fullWidth.portalBearings.pads.every(v => !v.ultimate.fullCompressionLinearScreen))
  assert.equal(p.connectionThermalAndStructuralAcceptance, false)
  await assert.rejects(run({ accidentalField: 0 }), /Unsupported/)
})

test('located floor units close the actual domain, preserve finite seats and independently balance force and both first moments', async () => {
  const c = prepareCurrentDesignCompile(design), q = await c.readSteelPrecastCase(), r = await c.steelPrecastCase(q.comparison), f = r.precastFloor
  assert.equal(f.units.length, 45); assert.equal(f.quantities.hollowcoreUnits, 43); assert.equal(f.quantities.solidSpanningUnits, 2)
  assert.equal(f.quantities.headBlockPieces, 1); assert.deepEqual(f.diagnostics, [])
  assert.ok(f.coverage.geometricAllocationComplete); close(f.coverage.referenceDomainAreaM2, 100.6602)
  close(f.coverage.sourceAreaResidualM2, 0)
  assert.ok(f.units.every(u => u.bearings.every(b => b.finiteExtent && b.geometryScreen)))
  assert.ok(f.units.every(u => !u.productResistanceAndLiftingAccepted))
  close(f.coverage.areasM2['precast-stair-arrival-counted-in-stair'], 1.094 * .100)
  assert.ok(!f.closures.some(v => v.kind === 'precast-stair-arrival-counted-in-stair'))
  const all = [...f.units, ...f.closures]
  close(f.gravity.floorLayerPermanentKn, all.reduce((n, u) => n + u.permanentKn, 0))
  close(f.gravity.floorLayerVariableKn, all.reduce((n, u) => n + u.variableKn, 0))
  close(f.quantities.siteClosureVolumeEnvelopeM3, f.closures.filter(v => v.kind !== 'precast-head-block-on-bath-beam').reduce((n, u) => n + u.areaM2 * .2, 0))
  for (const key of ['permanentKn', 'variableKn'] as const) {
    close(all.reduce((n, u) => n + u[key], 0), f.receiverLoads.reduce((n, p) => n + p[key], 0))
    for (const axis of [0, 1] as const) {
      const applied = all.reduce((n, u) => n + u[key] * (u.rect[axis] + u.rect[axis + 2]) / 2000, 0)
      const reacted = f.receiverLoads.reduce((n, p) => n + p.loads.reduce((v, l) => v + l[key] *
        ((axis === 0 ? p.axis === 'x' : p.axis === 'y') ? l.bearingCentreMm : (l.crossMm[0] + l.crossMm[1]) / 2) / 1000, 0), 0)
      close(applied, reacted)
    }
  }
  assert.ok(f.receiverLoads.some(p => p.loads.some(l => Math.abs(l.permanentEccentricMomentKnm) > .01)))
  assert.equal(f.gravity.receiverEccentricityResistanceAccepted, false)
  assert.equal(f.evidence.wholeStructureGravityJoined, false)
  const shiftedHole = calculatePrecastFloor({ ...r.geometry, entranceVoidXYWHMm: [4885, 417.5, 2600, 2317.5] }, r.settings)
  assert.ok(shiftedHole.diagnostics.some(d => d.code === 'PRECAST_UNIT_OVER_VOID'))
  assert.ok(shiftedHole.diagnostics.some(d => d.code === 'PRECAST_REFERENCE_AREA_MISMATCH'))
})

test('unit reactions replace floor tributary guesses and the study cap joins the actual stair transfer network', async () => {
  const c = prepareCurrentDesignCompile(design), q = await c.readSteelPrecastCase(), r = await c.steelPrecastCase(q.comparison)
  const receiver = (id: string) => r.precastFloor.receiverLoads.find(p => p.id === id)!
  const beam = (id: string) => r.beams.find(b => b.id === id)!
  assert.equal(r.beams.length, 14)
  for (const id of ['entrance-west', 'entrance-east', 'rear-wet', 'bath-north', 'study-north-cap']) {
    close(beam(id).floorPermanentKn, receiver(id).permanentKn)
    close(beam(id).floorVariableKn, receiver(id).variableKn)
  }
  close(beam('stair-upper-header').floorPermanentKn, receiver('stair-header').permanentKn)
  close(beam('stair-east-south').floorPermanentKn + beam('stair-east-north').floorPermanentKn, receiver('stair-edge').permanentKn)
  close(beam('stair-east-south').points[1].permanentKn, beam('study-north-cap').permanent.reactionsKn[1])
  close(beam('stair-east-south').a[1] + beam('stair-east-south').points[1].atMm, 3247.5)
  close(beam('bath-north').floorPermanentKn, r.precastFloor.quantities.headBlockVolumeM3 * 25 + r.precastFloor.coverage.areasM2['precast-head-block-on-bath-beam'] * 2.1)
  assert.equal(beam('stair-west-upper-lintel').floorPermanentKn, 0, 'NS arrival units deliver their reaction through the header, not a second west-wall floor strip')
  assert.ok(r.beams.every(b => b.floorTributaryMm === 0 && !b.loads.some(v => v.source === 'explicit floor tributary challenge')))
  const bridge = beam('service-spine-bridge'), [a, b] = bridge.sourceAxisDomainMm
  const expected = receiver('service-spine-cap').loads.reduce((n, l) => n + l.permanentKn *
    Math.max(0, Math.min(b, l.crossMm[1]) - Math.max(a, l.crossMm[0])) / (l.crossMm[1] - l.crossMm[0]), 0)
  close(bridge.floorPermanentKn, expected); close(bridge.supportSpanMm, 1300); close(bridge.spanMm, 1600)
  close(r.stair.network.permanentBalanceResidualKn, 0); close(r.stair.network.variableBalanceResidualKn, 0)
})

test('module, joint and material changes recalculate units and loads; inadequate opposed steel seats fail', async () => {
  const c = prepareCurrentDesignCompile(design), { comparison } = await c.readSteelPrecastCase()
  const run = (layout: Partial<typeof comparison.settings.layout>) => c.steelPrecastCase({ ...comparison,
    settings: { ...comparison.settings, layout: { ...comparison.settings.layout, ...layout } } })
  const base = await run({}), changed = await run({ moduleWidthMm: 900 }), joint = await run({ jointMm: 20 }), dense = await run({ solidConcreteWeightKnM3: 30 })
  assert.notEqual(changed.precastFloor.units.length, base.precastFloor.units.length)
  assert.deepEqual(changed.precastFloor.diagnostics, []); close(changed.precastFloor.coverage.sourceAreaResidualM2, 0)
  assert.deepEqual(changed.vertical, base.vertical)
  assert.deepEqual(changed.beams.filter(b => b.role === 'portal'), base.beams.filter(b => b.role === 'portal'))
  assert.ok(joint.precastFloor.quantities.siteClosureVolumeEnvelopeM3 > base.precastFloor.quantities.siteClosureVolumeEnvelopeM3)
  const solidVolume = base.precastFloor.units.filter(u => u.type === 'solid-precast').reduce((n, u) => n + u.areaM2 * .2, 0)
    + base.precastFloor.closures.reduce((n, u) => n + u.concreteVolumeM3, 0)
  close(dense.precastFloor.gravity.floorLayerPermanentKn - base.precastFloor.gravity.floorLayerPermanentKn, 5 * solidVolume)
  close(dense.precastFloor.gravity.floorLayerVariableKn, base.precastFloor.gravity.floorLayerVariableKn)
  const narrow = await run({ useWideEntranceBeams: false })
  assert.ok(narrow.precastFloor.diagnostics.some(d => d.code === 'PRECAST_BEARING_GEOMETRY_FAIL' && d.detail.includes('entrance')))
  assert.equal(narrow.precastFloor.coverage.geometricAllocationComplete, false)
  close(narrow.entrance.widthLossMm, 27.3); close(base.entrance.revisedWidthMm, base.precastFloor.entrance.clearWidthBetweenFireEnvelopesMm)
  await assert.rejects(run({ jointMm: 0 }), /Unsupported/)
  await assert.rejects(c.steelPrecastCase({ ...comparison, settings: { ...comparison.settings, schema: 'str-steel-precast-settings/1' } }), /Unsupported/)
  assert.throws(() => admitPrecastLayoutSettings({ ...comparison.settings.layout, typo: 1 }), /Unsupported/)
  const partition = (width: number) => partitionPrecastWidth(width, comparison.settings.layout)
  assert.deepEqual(partition(2400).map(p => p.widthMm), [1190, 1190])
  assert.deepEqual(partition(2500).map(p => p.widthMm), [1190, 640, 640])
  assert.deepEqual(partition(405).map(p => p.widthMm), [395])
  close(partition(2500).reduce((n, p) => n + p.widthMm + comparison.settings.layout.jointMm, 0), 2500)
  assert.throws(() => partition(10), /narrower/)
})

test('datum, portal position and adverse actions recompute their own consequences and preserve independent controls', async () => {
  const c = prepareCurrentDesignCompile(design), { comparison } = await c.readSteelPrecastCase()
  const run = (settings: object) => c.steelPrecastCase({ ...comparison, settings: { ...comparison.settings, ...settings } })
  const base = await run({}), shallow = await run({ firstFflMm: 3450 }), stacked = await run({ portalPlacement: 'below-planks' })
  assert.ok(shallow.diagnostics.some(d => d.code === 'FLOOR_ZONE_TOO_SHALLOW'))
  assert.deepEqual(shallow.beams.filter(b => !b.id.startsWith('stair-')), base.beams.filter(b => !b.id.startsWith('stair-')))
  assert.ok(base.stair.flight.permanentKnM2 > shallow.stair.flight.permanentKnM2)
  assert.ok(base.stair.post.permanentKn > shallow.stair.post.permanentKn)
  close(base.stair.window.sillMm - shallow.stair.window.sillMm, 175)
  close(base.vertical.ridgeMm - shallow.vertical.ridgeMm, 350)
  assert.ok(stacked.diagnostics.some(d => d.code === 'PORTAL_THERMAL_ARCH_CLASH'))
  assert.deepEqual(stacked.floorCoverage, base.floorCoverage)
  const heavy = await run({ imposedLoadKnM2: 50 })
  assert.ok(heavy.diagnostics.some(d => d.code === 'BEAM_ELASTIC_SCREEN_FAIL'))
  assert.deepEqual(heavy.beams.filter(b => b.role === 'portal'), base.beams.filter(b => b.role === 'portal'))
  const nearEdge = await run({ stairBeamOffsetFromVoidMm: 100 })
  close(nearEdge.stair.finishedTrimmerClearanceMm, 1.35)
  const shifted = await run({ stairBeamOffsetFromVoidMm: 90 })
  assert.ok(shifted.diagnostics.some(d => d.code === 'STAIR_TRIMMER_CLASH'))
  assert.notEqual(shifted.beams.find(b => b.id === 'stair-east-south')!.service.totalKn, base.beams.find(b => b.id === 'stair-east-south')!.service.totalKn)
  const heavyStair = await run({ stairConstruction: { ...comparison.settings.stairConstruction, concreteWeightKnM3: 250 } })
  assert.ok(heavyStair.diagnostics.some(d => d.code === 'BEAM_ELASTIC_SCREEN_FAIL'))
  assert.deepEqual(heavyStair.beams.filter(b => !b.id.startsWith('stair-')), base.beams.filter(b => !b.id.startsWith('stair-')))
  close(heavyStair.stair.network.permanentBalanceResidualKn, 0)
  const widePost = await run({ stairConstruction: { ...comparison.settings.stairConstruction, postWidthMm: 220 } })
  assert.ok(widePost.diagnostics.some(d => d.code === 'STAIR_POST_ENVELOPE_FAIL'))
  const directBath = await run({ bathReceiver: 'direct-wall' })
  assert.ok(directBath.diagnostics.some(d => d.code === 'BATH_DIRECT_PIER_UNAVAILABLE'))
  assert.deepEqual(directBath.stair, base.stair)
  const tooSmallPad = await run({ padstoneLengthMm: 200 })
  assert.ok(tooSmallPad.diagnostics.some(d => d.code === 'REAR_COMMON_BEARING_GEOMETRY_FAIL'))
  await assert.rejects(run({ steelEMpa: 0 }), /Unsupported/)
  await assert.rejects(run({ adopted: true }), /authored fields/)
  await assert.rejects(c.steelPrecastCase({ ...comparison, bindingDigest: 'stale' }), /Stale/)
  assert.throws(() => runSteelPrecastCase(resolveCurrentDesign(design), comparison, () => Buffer.from('{}')), /Stale/)
})

test('saved engineering document, public CLI and shared compiler agree and withhold source-house applicability', async () => {
  const doc = readSteelPrecastDocument(design)
  const bundle = await compileEngineeringDocument(JSON.parse(JSON.stringify(doc)))
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(doc), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }))
  assert.deepEqual(cli, JSON.parse(JSON.stringify(bundle)))
  assert.ok(bundle.manifest.filter(v => v.stage !== 'steelPrecast').every(v => v.applicability?.controllingStage === 'steelPrecast'))
  assert.equal(bundle.engineering.steelPrecast!.source.caseDigest, cli.engineering.steelPrecast!.source.caseDigest)
  assert.ok(bundle.coordinationDiagnostics.some(v => v.code === 'STEEL_PRECAST_NOT_JOINED_TO_SOURCE_HOUSE'))
  const stale = { ...doc, bindings: { ...doc.bindings, authoredDefaults: { ...doc.bindings.authoredDefaults, 'project/str/studies/steel-precast-inputs.json': 'stale' } } }
  await assert.rejects(compileEngineeringDocument(stale), /Stale engineering/)

  const kernel = 'compiler/reference-house/current-design/portal-bearing-kernel.ts'
  const saved = doc.bindings.implementations[kernel]
  assert.match(saved, /^[0-9a-f]{40}$/)
  const changed = (saved.startsWith('0') ? '1' : '0') + saved.slice(1)
  const stalePortal = { ...doc, bindings: { ...doc.bindings, implementations: {
    ...doc.bindings.implementations, [kernel]: changed,
  } } }
  await assert.rejects(compileEngineeringDocument(stalePortal), /Stale engineering source or implementation binding/)
})
