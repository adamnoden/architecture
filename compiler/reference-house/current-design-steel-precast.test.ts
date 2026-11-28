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

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`)
const design = readGeorgianDesignSnapshot()

test('simple beam equilibrium, moment and deflection match independent closed-form UDL and eccentric point solutions', () => {
  const section = { id: 'test', depthMm: 300, widthMm: 200, massKgM: 1, ixxCm4: 10000 }
  const l = 6000, e = 210000, i = 1e8, w = 10
  const full = analyseSimpleBeam(l, section, e, [{ fromMm: 0, toMm: l, knM: w }], [])
  close(full.reactionsKn[0], 30); close(full.reactionsKn[1], 30)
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
})

test('the real occupied stair, void, transfer walls and independent load cases drive the comparison', async () => {
  const compile = prepareCurrentDesignCompile(design), request = await compile.readSteelPrecastCase()
  const r = await compile.steelPrecastCase(request.comparison)
  assert.deepEqual(r.geometry.stair.footprintXYWHMm, [417.5, 4432.5, 2400, 4335])
  close(r.section.requiredOrdinaryFloorZoneMm, 664.6); close(r.section.ordinaryMarginMm, 35.4)
  close(r.section.archClearanceMm, 120.4); close(r.stair.riseMm, 190)
  close(r.entrance.widthLossMm, 134.6); close(r.stair.finishedTrimmerClearanceMm, 26.35)
  close(r.floorCoverage.areaResidualM2, 0)
  assert.equal(r.floorCoverage.precastPanelizationComplete, false)
  assert.equal(r.evidence.structuralAcceptance, false)
  assert.ok(r.beams.every(b => b.screen === 'within-elastic-screen'))
  const wet = r.beams.find(b => b.id === 'rear-wet')!
  close(wet.spanMm, 2815); assert.ok(wet.loads.some(q => q.source.startsWith('gross upper masonry')))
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
  close(trimmer.points[0].atMm, 1682.5)
  assert.equal(r.stair.post.stabilityConnectionsAndBaseAccepted, false)
  const lintel = r.beams.find(b => b.id === 'east-arch-lintel')!, bath = r.beams.find(b => b.id === 'bath-north')!
  assert.deepEqual(r.eastArchReceiver.openingYMm, [6273, 7527])
  assert.deepEqual(r.eastArchReceiver.supportingAxesYMm, [6000, 7800])
  assert.equal(r.eastArchReceiver.directPierAvailable, false)
  close(lintel.spanMm, 1800); close(lintel.points[0].atMm, 500)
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
  close(westLintel.points[0].atMm, 432.5)
  close(r.stairSouthBearing.loadEccentricityMm, -25)
  assert.deepEqual(r.stairSouthBearing.padXMm, [2817.5, 3117.5])
  assert.ok(r.stairSouthBearing.footprintScreen && r.stairSouthBearing.linearFullCompressionScreen)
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
  assert.equal(r.beams.length, 15)
  for (const id of ['entrance-west', 'entrance-east', 'rear-wet', 'bath-north', 'study-north-cap']) {
    close(beam(id).floorPermanentKn, receiver(id).permanentKn)
    close(beam(id).floorVariableKn, receiver(id).variableKn)
  }
  close(beam('stair-upper-header').floorPermanentKn, receiver('stair-header').permanentKn)
  close(beam('stair-east-south').floorPermanentKn + beam('stair-east-north').floorPermanentKn, receiver('stair-edge').permanentKn)
  close(beam('stair-east-south').points[1].permanentKn, beam('study-north-cap').permanent.reactionsKn[1])
  close(beam('stair-east-south').points[1].atMm, 597.5)
  close(beam('bath-north').floorPermanentKn, r.precastFloor.quantities.headBlockVolumeM3 * 25 + r.precastFloor.coverage.areasM2['precast-head-block-on-bath-beam'] * 2.1)
  assert.equal(beam('stair-west-upper-lintel').floorPermanentKn, 0, 'NS arrival units deliver their reaction through the header, not a second west-wall floor strip')
  assert.ok(r.beams.every(b => b.floorTributaryMm === 0 && !b.loads.some(v => v.source === 'explicit floor tributary challenge')))
  const bridge = beam('service-spine-bridge'), a = bridge.a[1], b = bridge.b[1]
  const expected = receiver('service-spine-cap').loads.reduce((n, l) => n + l.permanentKn *
    Math.max(0, Math.min(b, l.crossMm[1]) - Math.max(a, l.crossMm[0])) / (l.crossMm[1] - l.crossMm[0]), 0)
  close(bridge.floorPermanentKn, expected); close(bridge.spanMm, 1300)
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
})
