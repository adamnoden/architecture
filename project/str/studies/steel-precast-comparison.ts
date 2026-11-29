import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'

const compile = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const request = await compile.readSteelPrecastCase()
const baseline = await compile.steelPrecastCase(request.comparison)
const variant = (changes: Partial<typeof request.comparison.settings>) => compile.steelPrecastCase({ ...request.comparison,
  settings: { ...request.comparison.settings, ...changes } })
const shallow = await variant({ caseId: 'retained-350-floor-zone', firstFflMm: baseline.geometry.referenceFirstFflMm })
const stackedPortal = await variant({ caseId: 'portal-below-planks', portalPlacement: 'below-planks' })
const overload = await variant({ caseId: 'adverse-floor-action', imposedLoadKnM2: 50 })
const directBath = await variant({ caseId: 'bath-direct-wall-rejected', bathReceiver: 'direct-wall' })
const narrow = await variant({ caseId: 'narrow-opposed-entrance-rejected', layout: { ...baseline.settings.layout, useWideEntranceBeams: false } })
const changedModule = await variant({ caseId: '900-module-control', layout: { ...baseline.settings.layout, moduleWidthMm: 900 } })
const steelCaps = await variant({ caseId: 'prior-steel-cap-control', portalBearing: { ...baseline.settings.portalBearing, support: 'steel-caps' } })
const narrowWall = await variant({ caseId: '215-portal-wall-rejected', portalBearing: { ...baseline.settings.portalBearing, wallCoreMm: 215 } })
const fullWidthPad = await variant({ caseId: 'full-width-pad-contact-control', portalBearing: { ...baseline.settings.portalBearing, padstoneWidthMm: baseline.settings.portalBearing.wallCoreMm } })
assert.ok(shallow.diagnostics.some(d => d.code === 'FLOOR_ZONE_TOO_SHALLOW'))
assert.ok(stackedPortal.diagnostics.some(d => d.code === 'PORTAL_THERMAL_ARCH_CLASH'))
assert.ok(overload.diagnostics.some(d => d.code === 'BEAM_ELASTIC_SCREEN_FAIL'))
assert.ok(directBath.diagnostics.some(d => d.code === 'BATH_DIRECT_PIER_UNAVAILABLE'))
assert.ok(narrow.precastFloor.diagnostics.some(d => d.code === 'PRECAST_BEARING_GEOMETRY_FAIL'))
assert.notEqual(changedModule.precastFloor.units.length, baseline.precastFloor.units.length)
assert.ok(baseline.portalBearings.geometryScreen)
assert.ok(narrowWall.diagnostics.some(d => d.code === 'PORTAL_PADSTONE_GEOMETRY_FAIL'))
assert.ok(fullWidthPad.portalBearings.pads.every(p => !p.ultimate.fullCompressionLinearScreen))
assert.ok(Math.abs(steelCaps.section.portalToWallCapEnvelopeGapMm! - .4) < 1e-9)
assert.ok(baseline.portalBearings.pads.every(p => p.transversePlacementChallenges.every(c => c.action.compressionOnly.converged)))
assert.equal(changedModule.precastFloor.diagnostics.length, 0)
assert.equal(baseline.precastFloor.diagnostics.length, 0)
assert.ok(Math.abs(baseline.precastFloor.coverage.sourceAreaResidualM2) < 1e-9)
assert.ok(Math.abs(baseline.precastFloor.gravity.permanentBalanceResidualKn) < 1e-9)
assert.ok(Math.abs(baseline.precastFloor.gravity.variableBalanceResidualKn) < 1e-9)
assert.ok(baseline.precastFloor.gravity.permanentFirstMomentResidualKnm.every(n => Math.abs(n) < 1e-9))
assert.deepEqual(changedModule.vertical, baseline.vertical)
assert.deepEqual(changedModule.beams.filter(b => b.role === 'portal'), baseline.beams.filter(b => b.role === 'portal'))
assert.deepEqual(directBath.stair, baseline.stair)
assert.deepEqual(shallow.beams.filter(b => !b.id.startsWith('stair-')), baseline.beams.filter(b => !b.id.startsWith('stair-')),
  'A floor datum change preserves independent fixed-height wall and floor challenges')
assert.ok(baseline.stair.flight.permanentKnM2 > shallow.stair.flight.permanentKnM2, 'The steeper actual precast stair weighs more')
assert.ok(Math.abs(baseline.stair.network.permanentBalanceResidualKn) < 1e-9)
assert.ok(Math.abs(baseline.stair.network.variableBalanceResidualKn) < 1e-9)
assert.deepEqual(stackedPortal.floorCoverage, baseline.floorCoverage)
assert.ok(Math.abs(baseline.floorCoverage.areaResidualM2) < 1e-9)
const outcome = (r: typeof baseline) => ({ caseId: r.caseId, section: r.section, vertical: r.vertical, stair: r.stair,
  portalBearings: { selected: r.portalBearings.selected, quantities: r.portalBearings.quantities, geometryScreen: r.portalBearings.geometryScreen,
    pads: r.portalBearings.pads.map(p => ({ id: p.id, nominalBearingMm: p.nominalBearingMm, afterPositionLossMm: p.afterPositionLossMm,
      plankBeamGapMm: p.plankBeamGapMm, geometryScreen: p.geometryScreen, ultimateKn: p.ultimate.forceKn,
      nominalFullCompression: p.ultimate.fullCompressionLinearScreen, nominalPeakPressureMpa: p.ultimate.compressionOnly.peakPressureMpa,
      positionLossPeakPressureMpa: p.ultimateAfterPositionLoss.compressionOnly.peakPressureMpa,
      transverseChallenges: p.transversePlacementChallenges.map(c => ({ shiftMm: c.beamShiftMm, linearFullCompression: c.action.fullCompressionLinearScreen,
        compressionOnly: c.action.compressionOnly })), resistanceAccepted: false })),
    wallBoundary: r.portalBearings.wallBoundary.map(w => ({ id: w.id, permanentKn: w.permanentKn, variableKn: w.variableKn,
      permanentFirstMomentsKnm: w.permanentFirstMomentsKnm, variableFirstMomentsKnm: w.variableFirstMomentsKnm })),
    connectionThermalAndStructuralAcceptance: false },
  precast: { units: r.precastFloor.units.length, gravity: r.precastFloor.gravity, coverage: r.precastFloor.coverage.areasM2,
    entrance: r.entrance, diagnostics: r.precastFloor.diagnostics },
  beamScreens: r.beams.map(b => ({ id: b.id, screen: b.screen, elasticYieldRatio: b.elasticYieldRatio, deflectionRatio: b.deflectionRatio })),
  diagnostics: r.diagnostics, source: r.source })
const { drawings, ...record } = baseline
const outputs = new Map([
  ['steel-precast-comparison.json', JSON.stringify({ ...record, adverseCases: [outcome(shallow), outcome(stackedPortal), outcome(overload), outcome(directBath), outcome(narrow), outcome(narrowWall)],
    changedModuleCase: outcome(changedModule), steelCapControl: outcome(steelCaps), fullWidthPadControl: outcome(fullWidthPad),
    portalSupportChange: { floorPermanentDeltaKn: baseline.precastFloor.gravity.floorLayerPermanentKn - steelCaps.precastFloor.gravity.floorLayerPermanentKn,
      floorVariableDeltaKn: baseline.precastFloor.gravity.floorLayerVariableKn - steelCaps.precastFloor.gravity.floorLayerVariableKn,
      grossStripAndFloorPermanentDeltaKn: baseline.portalBearings.quantities.extraScopedPermanentKn + baseline.precastFloor.gravity.floorLayerPermanentKn - steelCaps.precastFloor.gravity.floorLayerPermanentKn },
    controls: { independentNonStairBeamResultsUnchangedByDatum: true, stairMassRecomputedWithPitch: true,
      actualStairNetworkGravityBalances: true, floorCoverageUnchangedByPortalPlacement: true } }, null, 2) + '\n'],
  ['steel-precast-plan.svg', renderDrawingSceneV2Svg(drawings.plan)],
  ['steel-precast-section.svg', renderDrawingSceneV2Svg(drawings.section)],
  ['steel-precast-units.svg', renderDrawingSceneV2Svg(drawings.units)],
  ['steel-precast-portal-bearing.svg', renderDrawingSceneV2Svg(drawings.portalBearing)],
])
const check = process.argv.includes('--check')
for (const [name, bytes] of outputs) {
  const path = new URL(name, import.meta.url)
  if (check) assert.equal(readFileSync(path, 'utf8'), bytes, `Stale steel/precast output ${name}`)
  else writeFileSync(path, bytes)
}
process.stdout.write(JSON.stringify({ mode: check ? 'checked' : 'written', files: [...outputs.keys()],
  floorZoneMm: baseline.section.availableOrdinaryFloorZoneMm, ordinaryMarginMm: baseline.section.ordinaryMarginMm,
  archClearanceMm: baseline.section.archClearanceMm, beamScreens: baseline.beams.map(b => [b.id, b.screen]),
  completeFramingAccepted: false }) + '\n')
