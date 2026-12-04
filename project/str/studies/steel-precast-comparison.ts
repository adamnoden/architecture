import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'

const compile = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const request = await compile.readSteelPrecastCase()
const baseline = await compile.steelPrecastCase(request.comparison)
const variant = (changes: Partial<typeof request.comparison.settings>) => compile.steelPrecastCase({ ...request.comparison,
  settings: { ...request.comparison.settings, ...changes } })
const eastNs = await variant({ caseId: 'east-ns-uncapped-long-25-camber', serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25 })
const rearEndPlate = await variant({ caseId: 'rear-endplate-long-ns-candidate', schema: 'str-steel-precast-settings/9',
  serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25, rearEndPlate: JSON.parse(readFileSync(new URL('rear-endplate-inputs.json', import.meta.url), 'utf8')) })
assert.ok(rearEndPlate.rearEndPlate?.geometryScreen)
assert.equal(rearEndPlate.rearCommonBearing.steelStockClash, false)
assert.ok(rearEndPlate.rearCommonBearing.planFootprintScreen)
assert.deepEqual(rearEndPlate.precastFloor, eastNs.precastFloor)
assert.deepEqual(rearEndPlate.geometry, eastNs.geometry)
assert.ok(rearEndPlate.wholeFloorGravity.status === 'computed-boundary-ledger' && rearEndPlate.wholeFloorGravity.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
const wallTermination = await variant({ ...rearEndPlate.settings, caseId: 'rear-endplate-terminated-upper-walls',
  upperWallEdits: JSON.parse(readFileSync(new URL('upper-wall-termination-inputs.json', import.meta.url), 'utf8')) })
assert.deepEqual(wallTermination.precastFloor, rearEndPlate.precastFloor)
assert.ok(wallTermination.rearEndPlate?.geometryScreen)
assert.ok(wallTermination.wholeFloorGravity.status === 'computed-boundary-ledger')
assert.equal(wallTermination.wholeFloorGravity.unresolvedReceiverIds.length, 0)
assert.equal(rearEndPlate.wholeFloorGravity.unresolvedReceiverIds.length, 2)
assert.ok(wallTermination.wholeFloorGravity.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
const originalFirstMoments = rearEndPlate.wholeFloorGravity.audit.source.permanentFirstMomentsKnm
const envelopeCore = await variant({ ...wallTermination.settings, caseId: 'rear-endplate-upper-envelope-core-budget',
  schema: 'str-steel-precast-settings/10',
  upperEnvelopeCore: JSON.parse(readFileSync(new URL('upper-envelope-core-inputs.json', import.meta.url), 'utf8')) })
assert.ok(envelopeCore.wholeFloorGravity.status === 'computed-boundary-ledger')
assert.deepEqual(envelopeCore.precastFloor, wallTermination.precastFloor)
assert.ok(envelopeCore.wholeFloorGravity.upperEnvelopeCoreStock)
assert.ok(envelopeCore.drawings.envelopeCore)
assert.ok(envelopeCore.wholeFloorGravity.audit.maximumAbsoluteResidualKnOrKnm < 1e-8)
// The bound occupied overlay includes later window sill/width choices; the raw
// water-replan fixture is a separate control and has a different clear area.
assert.ok(Math.abs(envelopeCore.wholeFloorGravity.upperEnvelopeCoreStock.inventory.addedPermanentKn - 427.33140048749914) < 1e-8)
assert.equal(envelopeCore.stability.sourceBudgetComparisonApplicable, false)
const rearEastVertical = await variant({ ...envelopeCore.settings, caseId: 'rear-east-open-arch-known-vertical-only',
  rearEastOpeningVerticalTrial: { schema: 'str-rear-east-opening-vertical-choice/1', westBearingLengthMm: 200, eastBearingLengthMm: 200 } })
assert.ok(rearEastVertical.wholeFloorGravity.status === 'computed-boundary-ledger')
const { rearEastOpeningVerticalTrial: rearEastVerticalTrial, ...unchangedOpeningLedger } = rearEastVertical.wholeFloorGravity
assert.ok(rearEastVerticalTrial)
assert.deepEqual(unchangedOpeningLedger, envelopeCore.wholeFloorGravity)
assert.equal(rearEastVerticalTrial.sourceOpening.id, 'GROUND/rear-east/aperture-0')
const eastSplit = await variant({ caseId: 'east-ns-transverse-arch-cap', serviceSpineSupport: 'masonry-ns-east-split' })
assert.equal(eastNs.precastFloor.units.length, 41)
assert.equal(eastSplit.precastFloor.units.length, 43)
assert.equal(eastNs.precastFloor.diagnostics.length, 0)
assert.equal(eastSplit.precastFloor.diagnostics.length, 0)
assert.ok(eastSplit.transverseCapBoundary?.geometry.finitePierGeometryScreen)
assert.equal(eastSplit.transverseCapBoundary!.erection.allSampledGlobalCompressionEquilibriaAvailable, false)
assert.ok(eastSplit.upperWallFloor.productDemands.every(p => p.ultimate.maximumMomentKnm < 17))
assert.ok(Math.abs(eastSplit.transverseCapBoundary!.permanentForceResidualKn) < 1e-9)
assert.ok(eastSplit.transverseCapBoundary!.permanentFirstMomentResidualKnm.every(v => Math.abs(v) < 1e-9))
assert.deepEqual(eastNs.upperWallFloor.inventory.inventoryFirstMomentsKnm, eastSplit.upperWallFloor.inventory.inventoryFirstMomentsKnm)
// Match the shared /10 source budget rather than subtracting the older 20/25 mm controls.
const matchedSplit = await variant({ ...envelopeCore.settings, serviceSpineSupport: 'masonry-ns-east-split' })
const matchedGravity = matchedSplit.wholeFloorGravity
assert.ok(matchedGravity.status === 'computed-boundary-ledger' && matchedGravity.splitCapComparison)
const matchedLongSource = envelopeCore.wholeFloorGravity.audit.source, matchedSplitSource = matchedGravity.audit.source
const matchedDelta = {
  permanentKn: matchedSplitSource.permanentKn - matchedLongSource.permanentKn,
  variableKn: matchedSplitSource.variableKn - matchedLongSource.variableKn,
  permanentFirstMomentsKnm: matchedSplitSource.permanentFirstMomentsKnm.map((v, i) => v - matchedLongSource.permanentFirstMomentsKnm[i]),
  variableFirstMomentsKnm: matchedSplitSource.variableFirstMomentsKnm.map((v, i) => v - matchedLongSource.variableFirstMomentsKnm[i]),
}
for (const [actual, independent] of [
  [matchedDelta.permanentKn, 1.8521565376], [matchedDelta.variableKn, .020368],
  ...matchedDelta.permanentFirstMomentsKnm.map((v, i) => [v, [19.33331879416, 6.85297918912][i]]),
  ...matchedDelta.variableFirstMomentsKnm.map((v, i) => [v, [.1904408, .0753616][i]]),
]) assert.ok(Math.abs(actual - independent) < 1e-8)
assert.ok(matchedGravity.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
assert.equal(matchedGravity.splitCapComparison.joinedTransferAccepted, false)
assert.ok(matchedGravity.splitCapComparison.erection.cases[0].signedCoreEdgeMarginMm < 0)
const ground = await variant({ caseId: 'steel-loggia-gravity-cut', groundCut: JSON.parse(readFileSync(new URL('steel-precast-ground-cut-inputs.json', import.meta.url), 'utf8')) })
assert.equal(ground.groundCut?.headCount, 52)
assert.deepEqual(ground.precastFloor, baseline.precastFloor)
assert.deepEqual(ground.beams, baseline.beams)
const shallow = await variant({ caseId: 'retained-350-floor-zone', firstFflMm: baseline.geometry.referenceFirstFflMm })
const stackedPortal = await variant({ caseId: 'portal-below-planks', portalPlacement: 'below-planks' })
const overload = await variant({ caseId: 'adverse-floor-action', imposedLoadKnM2: 50 })
const directBath = await variant({ caseId: 'bath-direct-wall-rejected', bathReceiver: 'direct-wall' })
const narrow = await variant({ caseId: 'narrow-opposed-entrance-rejected', layout: { ...baseline.settings.layout, useWideEntranceBeams: false } })
const changedModule = await variant({ caseId: '900-module-control', layout: { ...baseline.settings.layout, moduleWidthMm: 900 } })
const steelCaps = await variant({ caseId: 'prior-steel-cap-control', portalBearing: { ...baseline.settings.portalBearing, support: 'steel-caps' } })
const narrowWall = await variant({ caseId: '215-portal-wall-rejected', portalBearing: { ...baseline.settings.portalBearing, wallCoreMm: 215 } })
const fullWidthPad = await variant({ caseId: 'full-width-pad-contact-control', portalBearing: { ...baseline.settings.portalBearing, padstoneWidthMm: baseline.settings.portalBearing.wallCoreMm } })
const steelSill = await variant({ caseId: 'prior-stair-steel-sill-control', stairWestBearing: { ...baseline.settings.stairWestBearing, support: 'steel-sill' } })
const heavierFlight = await variant({ caseId: '180-stair-waist-steel-sill-buckling-challenge',
  stairWestBearing: { ...baseline.settings.stairWestBearing, support: 'steel-sill' }, stairConstruction: { ...baseline.settings.stairConstruction, waistNormalMm: 180 } })
const heavierDirectStair = await variant({ caseId: '180-stair-waist-direct-pad-control', stairConstruction: { ...baseline.settings.stairConstruction, waistNormalMm: 180 } })
const shortStairPad = await variant({ caseId: '300-stair-pad-placement-rejected', stairWestBearing: { ...baseline.settings.stairWestBearing, padstoneLengthMm: 300 } })
const shortStairPocket = await variant({ caseId: '350-stair-pad-fire-pocket-rejected', stairWestBearing: { ...baseline.settings.stairWestBearing, padstoneLengthMm: 350 } })
const shortStairSeat = await variant({ caseId: '90-stair-seat-rejected', stairWestBearing: { ...baseline.settings.stairWestBearing, coldFaceEndAllowanceMm: 50 } })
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
assert.ok(baseline.stability.members.every(b => b.bearingOnly.screen === 'within-buckling-comparison'))
assert.ok(baseline.stability.allPlacementContactsRemainCompression)
assert.ok(Math.abs(baseline.stability.nominalFloorPrecastBalance.forceResidualKn) < 1e-9)
assert.ok(baseline.stability.nominalFloorPrecastBalance.firstMomentResidualKnm.every(n => Math.abs(n) < 1e-9))
assert.equal(heavierFlight.beams.find(b => b.id === 'stair-west-sill')!.screen, 'within-elastic-screen')
assert.equal(heavierFlight.stability.members.find(b => b.id === 'stair-west-sill')!.bearingOnly.screen, 'fails-buckling-comparison')
assert.ok(!baseline.beams.some(b => b.id === 'stair-west-sill'))
assert.ok(baseline.stairWestBearing.geometryScreen)
assert.ok(baseline.stairWestBearing.pad!.cases.every(c => c.contactGeometryScreen && c.compressionOnly.converged))
assert.ok(baseline.stairWestBearing.pad!.independentReactionResidualKn.every(v => Math.abs(v) < 1e-9))
assert.ok(shortStairPad.diagnostics.some(d => d.code === 'STAIR_WEST_PAD_GEOMETRY_FAIL'))
assert.ok(shortStairPocket.diagnostics.some(d => d.code === 'STAIR_WEST_PAD_GEOMETRY_FAIL'))
assert.ok(shortStairSeat.diagnostics.some(d => d.code === 'STAIR_WEST_PAD_GEOMETRY_FAIL'))
assert.ok(heavierDirectStair.stability.members.every(b => b.bearingOnly.screen === 'within-buckling-comparison'))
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
const outcome = (r: typeof baseline) => ({ caseId: r.caseId, section: r.section, vertical: r.vertical, stair: r.stair, stairWestBearing: r.stairWestBearing,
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
  stability: { members: r.stability.members.map(b => ({ id: b.id, bearingOnly: b.bearingOnly,
    positiveBottomConnectionControl: b.positiveBottomConnectionControl, finiteBearingOverhangsPresent: b.finiteBearingOverhangsPresent })),
    supportLines: r.stability.supportLines.map(p => ({ id: p.id, completedTorqueKnm: p.allPlacedNominalTorqueKnm,
      nominalMaximumTorqueKnm: p.nominal.maximumAbsoluteTorqueKnm, shiftedMaximumTorqueKnm: p.placementChallenge.maximumAbsoluteTorqueKnm })),
    contactsRemainCompression: r.stability.allPlacementContactsRemainCompression, structuralAndErectionAcceptance: false },
  diagnostics: r.diagnostics, source: r.source })
const { drawings, ...record } = baseline
const withoutDrawings = (r: typeof baseline) => {
  const { drawings, ...record } = r
  if (record.wholeFloorGravity.status !== 'computed-boundary-ledger') return record
  // Aperture actions have one publication witness. Retain the previous
  // gravity response fields in the floor/connection controls without duplication.
  const { openingActionSchedule, ...wholeFloorGravity } = record.wholeFloorGravity
  return { ...record, wholeFloorGravity }
}
const splitGravityReceipt = (g: typeof matchedGravity) => ({
  schema: g.schema, status: g.status, scope: g.scope,
  source: g.audit.source,
  maximumAbsoluteResidualKnOrKnm: g.audit.maximumAbsoluteResidualKnOrKnm,
  fullLedgerSemanticSha256: sha256SemanticFingerprint(g),
  originCount: g.origins.length, terminalCutCount: g.terminalCuts.length,
  unresolvedReceiverIds: g.unresolvedReceiverIds,
  splitCapComparison: g.splitCapComparison,
  completeHouseInventory: false, completeSignedLoadEnvelope: false, completeHouseProof: false,
})
const eastSplitRecord = withoutDrawings(eastSplit)
assert.ok(eastSplit.wholeFloorGravity.status === 'computed-boundary-ledger')
const eastSplitWitness = { ...eastSplitRecord, wholeFloorGravity: splitGravityReceipt(eastSplit.wholeFloorGravity),
  matchedKnownGravityComparison: {
    settings: matchedSplit.settings,
    onlyChangedAuthorChoice: 'serviceSpineSupport: masonry-ns-east → masonry-ns-east-split',
    basis: 'Actual bound common /10 settings with 25 mm camber, upper-wall edits, rear joint and envelope cores. Recompile each selection for all cuts, loads and held couples.',
    longLedgerSemanticSha256: sha256SemanticFingerprint(envelopeCore.wholeFloorGravity),
    longSource: matchedLongSource, split: splitGravityReceipt(matchedGravity), splitMinusLong: matchedDelta,
  } }
const envelopeWitness = (() => {
  const g = envelopeCore.wholeFloorGravity
  if (g.status !== 'computed-boundary-ledger' || !g.upperEnvelopeCoreStock) throw Error('Missing envelope stock witness')
  const stock = g.upperEnvelopeCoreStock, groups = new Map<string, { wallId: string; receiverId: string; kind: string;
    fullOriginalCoreWidthContained: boolean; cellCount: number; permanentKn: number; permanentFirstMomentsKnm: number[] }>()
  for (const r of g.envelopeReceiverPaths!) {
    const key = JSON.stringify([r.wallId, r.receiverId, r.kind, r.fullOriginalCoreWidthContained])
    let v = groups.get(key)
    if (!v) { v = { wallId: r.wallId, receiverId: r.receiverId, kind: r.kind,
      fullOriginalCoreWidthContained: r.fullOriginalCoreWidthContained, cellCount: 0, permanentKn: 0, permanentFirstMomentsKnm: [0, 0] }; groups.set(key, v) }
    v.cellCount++; v.permanentKn += r.permanentKn
    for (let k = 0; k < 2; k++) v.permanentFirstMomentsKnm[k] += r.permanentKn * r.atXYMm[k] / 1000
  }
  return { schema: 'str-upper-envelope-core-witness/1', source: envelopeCore.source,
    caseId: envelopeCore.caseId, settings: envelopeCore.settings,
    scope: 'Opt-in current occupied FIRST enclosure-core stock budget. Exact plan quantity and finite source-cell routing; no selected vertical wall, construction distribution, lower path, product or resistance acceptance.',
    fullLedgerSemanticSha256: sha256SemanticFingerprint(g),
    reproduction: 'Compile the saved steel settings with the current bound source; the complete ledger is returned by the shared compiler, editor API and CLI. This compact receipt omits individual integration cells, which the producer hashes and recomputes.',
    stock: { ...stock, walls: stock.walls.map(({ pieces, ...w }) => ({ ...w, cellCount: pieces.length,
      cellsSemanticSha256: sha256SemanticFingerprint(pieces) })) },
    receivingPaths: [...groups.values()],
    completeAudit: g.audit,
    beamTransfers: g.beamTransfers.map(({ loads, originIds, ...b }) => ({ ...b, sourceLoadCount: loads.length,
      sourceOriginCount: originIds.length, loadsSemanticSha256: sha256SemanticFingerprint(loads) })),
    floorProducts: g.envelopeFloorProductDemands!.map(({ envelopePieceIds, ...p }) => ({ ...p,
      envelopeCellCount: envelopePieceIds.length, envelopeCellIdsSemanticSha256: sha256SemanticFingerprint(envelopePieceIds) })),
    unresolvedReceiverIds: g.unresolvedReceiverIds,
    fullCoreDistributionRequiredCellCount: g.envelopeReceiverPaths!.filter(r => !r.fullOriginalCoreWidthContained).length,
    openingTransferRequiredCutCount: g.terminalCuts.filter(c => c.openingTransferRequired).length,
    openingActionSchedule: g.openingActionSchedule,
    rearEastVerticalTrial: { caseId: rearEastVertical.caseId, source: rearEastVertical.source, result: rearEastVerticalTrial },
    knownReceiverContactDemands: envelopeCore.knownReceiverContactDemands,
    upperWallEditAssessment: envelopeCore.upperWallEditAssessment,
    sourceBudgetStabilityComparisonApplicable: envelopeCore.stability.sourceBudgetComparisonApplicable,
    completeHouseInventory: false, completeHouseProof: false,
    obligations: ['Locate actual wall base and head: plank ends and portal tops are not one datum.',
      'Qualify full-core distribution, physical bedding, floor products, restraint and finite receiver resistance.',
      'Continue loads through lower openings, jambs, arches and foundations.',
      'Add excluded finishes, hardware, roof and other full-house inventory.'] }
})()
const outputs = new Map([
  ['steel-precast-upper-envelope-core.json', JSON.stringify(envelopeWitness, null, 2) + '\n'],
  ['steel-precast-upper-envelope-core.svg', renderDrawingSceneV2Svg(envelopeCore.drawings.envelopeCore!)],
  ['steel-precast-wall-termination.json', JSON.stringify({ schema: 'str-upper-wall-termination-witness/1',
    source: wallTermination.source, caseId: wallTermination.caseId, settings: wallTermination.settings,
    scope: 'Explicit upper-wall termination candidate; original 12000 mm endpoints remain the adverse control. No enclosure, end bond, lower path or resistance acceptance.',
    walls: wallTermination.geometry.upperWalls.filter(w => wallTermination.settings.upperWallEdits.walls.some(e => e.id === `FIRST/${w.id}`)),
    upperWallEditAssessment: wallTermination.upperWallEditAssessment,
    knownReceiverContactDemands: wallTermination.knownReceiverContactDemands,
    audit: wallTermination.wholeFloorGravity.audit,
    changeFromOriginal: {
      permanentKn: wallTermination.wholeFloorGravity.audit.source.permanentKn - rearEndPlate.wholeFloorGravity.audit.source.permanentKn,
      permanentFirstMomentsKnm: wallTermination.wholeFloorGravity.audit.source.permanentFirstMomentsKnm.map((n, i) => n - originalFirstMoments[i]),
      originalUnlocatedCuts: rearEndPlate.wholeFloorGravity.terminalCuts.filter(c => c.status === 'unlocated-cut'),
      candidateUnlocatedCuts: wallTermination.wholeFloorGravity.terminalCuts.filter(c => c.status === 'unlocated-cut'),
      floorBodiesAndQuantitiesUnchanged: true },
    obligations: wallTermination.wholeFloorGravity.obligations,
    completeHouseInventory: false, completeHouseProof: false }, null, 2) + '\n'],
  ['steel-precast-wall-termination-first.svg', renderDrawingSceneV2Svg(wallTermination.drawings.occupiedFirst)],
  ['steel-precast-wall-termination-units.svg', renderDrawingSceneV2Svg(wallTermination.drawings.units)],
  ['steel-precast-rear-endplate.json', JSON.stringify(withoutDrawings(rearEndPlate), null, 2) + '\n'],
  ['steel-precast-rear-endplate.svg', renderDrawingSceneV2Svg(rearEndPlate.drawings.rearJoint!)],
  ['steel-precast-rear-endplate-units.svg', renderDrawingSceneV2Svg(rearEndPlate.drawings.units)],
  ['steel-precast-ground-cut.json', JSON.stringify({ schema: 'str-steel-ground-cut-witness/1', source: ground.source,
    caseId: ground.caseId, numericalPresentation: { derivedDisplayDecimalPlaces: 8, solverChecksUseUnroundedValues: true, unroundedEquilibriumCheckToleranceKnKnm: 1e-7 },
    result: ground.groundCut, controls: { floorAndBeamsUnchangedByGroundCut: true } },
    (key, value) => typeof value === 'number' && key !== 'classificationToleranceKn' ? Number(value.toFixed(8)) : value, 2) + '\n'],
  ['steel-precast-east-ns.json', JSON.stringify(withoutDrawings(eastNs), null, 2) + '\n'],
  ['steel-precast-east-split.json', JSON.stringify(eastSplitWitness, null, 2) + '\n'],
  ['steel-precast-east-ns-units.svg', renderDrawingSceneV2Svg(eastNs.drawings.units)],
  ['steel-precast-east-split-units.svg', renderDrawingSceneV2Svg(eastSplit.drawings.units)],
  ['steel-precast-comparison.json', JSON.stringify({ ...record, adverseCases: [outcome(shallow), outcome(stackedPortal), outcome(overload), outcome(directBath), outcome(narrow), outcome(narrowWall), outcome(heavierFlight), outcome(shortStairPad), outcome(shortStairPocket), outcome(shortStairSeat)],
    changedModuleCase: outcome(changedModule), steelCapControl: outcome(steelCaps), fullWidthPadControl: outcome(fullWidthPad),
    steelSillControl: outcome(steelSill), heavierDirectStairControl: outcome(heavierDirectStair),
    stairSupportChange: { stairNetworkPermanentDeltaKn: baseline.stair.network.totalPermanentKn - steelSill.stair.network.totalPermanentKn,
      stairNetworkVariableDeltaKn: baseline.stair.network.totalVariableKn - steelSill.stair.network.totalVariableKn,
      wholeHouseMassDeltaAvailable: false },
    portalSupportChange: { floorPermanentDeltaKn: baseline.precastFloor.gravity.floorLayerPermanentKn - steelCaps.precastFloor.gravity.floorLayerPermanentKn,
      floorVariableDeltaKn: baseline.precastFloor.gravity.floorLayerVariableKn - steelCaps.precastFloor.gravity.floorLayerVariableKn,
      grossStripAndFloorPermanentDeltaKn: baseline.portalBearings.quantities.extraScopedPermanentKn + baseline.precastFloor.gravity.floorLayerPermanentKn - steelCaps.precastFloor.gravity.floorLayerPermanentKn },
    controls: { independentNonStairBeamResultsUnchangedByDatum: true, stairMassRecomputedWithPitch: true,
      actualStairNetworkGravityBalances: true, floorCoverageUnchangedByPortalPlacement: true } }, null, 2) + '\n'],
  ['occupied-ground-wall-plan.svg', renderDrawingSceneV2Svg(drawings.occupiedGround)],
  ['occupied-first-wall-plan.svg', renderDrawingSceneV2Svg(drawings.occupiedFirst)],
  ['steel-precast-plan.svg', renderDrawingSceneV2Svg(drawings.plan)],
  ['steel-precast-section.svg', renderDrawingSceneV2Svg(drawings.section)],
  ['steel-precast-units.svg', renderDrawingSceneV2Svg(drawings.units)],
  ['steel-precast-portal-bearing.svg', renderDrawingSceneV2Svg(drawings.portalBearing)],
  ['steel-precast-stability.svg', renderDrawingSceneV2Svg(drawings.stability)],
  ['steel-precast-stair-bearing.svg', renderDrawingSceneV2Svg(drawings.stairBearing)],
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
