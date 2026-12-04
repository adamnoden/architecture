import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { signedSimpleBeamStatics, simpleBeamStatics } from './current-design/beam-statics-kernel.js'
import { auditWholeFloorGravity, calculateWholeFloorGravity } from './current-design/whole-floor-gravity-kernel.js'
import { applyOccupiedUpperWallEdits } from './current-design/occupied-upper-wall-edits.js'
import { calculateSteelPrecast } from './current-design/steel-precast-kernel.js'
import { calculateSteelStability } from './current-design/steel-stability-kernel.js'
import { transverseCapErection } from './current-design/transverse-cap-kernel.js'
import { beginEngineeringEdit, applyEngineeringEdit, engineeringBase, engineeringTicket, replayEngineeringEdit, currentEngineeringReply, saveEngineeringEdit } from './current-design/engineering-edit.js'
import { compileEngineeringDocument, readSteelPrecastDocument } from './current-design/engineering-document.js'
import { readEditorSteelDocument, runEditorEngineeringRequest } from '../../project/ade/browser-editor/engineering-api.js'

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`)
async function current() {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const r = await c.steelPrecastCase({ ...q.comparison, settings: { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25 } })
  assert.equal(r.wholeFloorGravity.status, 'computed-boundary-ledger')
  return r
}
test('signed finite-seat statics preserve uplift, exact superposition and interior moment extrema', () => {
  const q = signedSimpleBeamStatics(4000, [], [{ atMm: 0, kn: 12 }], [1000, 4000]).summary
  close(q.reactionsKn[0], 16); close(q.reactionsKn[1], -4); close(q.maximumMomentKnm, 12)
  const up = signedSimpleBeamStatics(4000, [{ fromMm: 0, toMm: 4000, knM: -10 }], []).summary
  close(up.maximumMomentKnm, 20); close(up.maxMomentAtMm, 2000); close(up.reactionsKn[0], -20)
  const mixed = signedSimpleBeamStatics(4000, [{ fromMm: 0, toMm: 4000, knM: 10 }], [{ atMm: 1000, kn: -8 }]).summary
  close(mixed.reactionsKn[0], 14); close(mixed.reactionsKn[1], 18)
  assert.throws(() => simpleBeamStatics(4000, [], [{ atMm: 1000, kn: -8 }]), /downward/)
})
test('known physical roots balance independently without adding aggregate stair or beam reactions as mass', async () => {
  const r = await current(), x = r.wholeFloorGravity
  assert.equal(x.status, 'computed-boundary-ledger'); if (x.status !== 'computed-boundary-ledger') return
  const source = x.origins.reduce((n, a) => n + a.permanentKn, 0)
  close(x.audit.source.permanentKn, source)
  close(x.internalUpperWallInventory.inventory.grossPermanentKn, 547.6928875)
  assert.equal(x.internalUpperWallInventory.walls.length, r.geometry.upperWalls.length)
  assert.ok(x.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.ok(x.unresolvedReceiverIds.length > 0)
  assert.ok(x.terminalCuts.some(c => c.openingTransferRequired))
  assert.equal(x.completeHouseInventory, false); assert.equal(x.completeHouseProof, false)
  assert.ok(x.beamTransfers.find(b => b.id === 'study-north-cap')!.originIds.includes('internal-wall/bed2-L-north'))
  const roots = x.origins.filter(a => a.kind === 'steel-selfweight')
  close(roots.reduce((n, a) => n + a.permanentKn, 0), r.beams.reduce((n, b) => n + b.spanMm * b.section.massKgM * 9.81 / 1e6, 0))
})
test('upper-wall translation changes real allocations and first moments while preserving mass and floor layout', async () => {
  const r = await current(), w = r.geometry.upperWalls.find(w => w.id === 'bed2-L-north')!
  const edits = { schema: 'str-occupied-upper-wall-edits/1', units: 'mm', walls: [{ id: `FIRST/${w.id}`, fromMm: [w.a[0], w.a[1] + 250], toMm: [w.b[0], w.b[1] + 250] }] }
  const changed = calculateSteelPrecast(r.geometry, { ...r.settings, upperWallEdits: edits })
  const a = r.wholeFloorGravity, b = changed.wholeFloorGravity
  assert.equal(a.status, 'computed-boundary-ledger'); assert.equal(b.status, 'computed-boundary-ledger')
  if (a.status !== 'computed-boundary-ledger' || b.status !== 'computed-boundary-ledger') return
  const origin = a.origins.find(o => o.id === `internal-wall/${w.id}`)!
  close(a.audit.source.permanentKn, b.audit.source.permanentKn)
  close(b.audit.source.permanentFirstMomentsKnm[1] - a.audit.source.permanentFirstMomentsKnm[1], origin.permanentKn * 0.25)
  assert.notDeepEqual(a.beamTransfers, b.beamTransfers)
  assert.deepEqual(r.precastFloor, changed.precastFloor)
  assert.ok(b.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  const extended = calculateSteelPrecast(r.geometry, { ...r.settings, upperWallEdits: { ...edits, walls: [{ id: `FIRST/${w.id}`, fromMm: w.a, toMm: [w.b[0] + 100, w.b[1]] }] } })
  assert.equal(extended.wholeFloorGravity.status, 'computed-boundary-ledger')
  if (extended.wholeFloorGravity.status === 'computed-boundary-ledger') {
    const wall = a.internalUpperWallInventory.walls.find(v => v.id === w.id)!
    close(extended.wholeFloorGravity.audit.source.permanentKn - a.audit.source.permanentKn, wall.lineKnM * 0.1)
  }
})
test('missing IDs, rotations, unsupported scheme, outside-domain geometry and duplicate origins cannot acquire a passing result', async () => {
  const r = await current(), w = r.geometry.upperWalls.find(w => w.id === 'bed2-L-north')!
  const apply = (walls: unknown[]) => applyOccupiedUpperWallEdits(r.geometry, { schema: 'str-occupied-upper-wall-edits/1', units: 'mm', walls })
  assert.throws(() => apply([{ id: 'FIRST/missing', fromMm: [0, 1000], toMm: [1000, 1000] }]), /Missing/)
  assert.throws(() => apply([{ id: `FIRST/${w.id}`, fromMm: [1000, 1000], toMm: [1000, 2000] }]), /rotation/)
  const row = { id: `FIRST/${w.id}`, fromMm: w.a, toMm: w.b }
  assert.throws(() => apply([row, row]), /unique/)
  assert.throws(() => apply([{ ...row, toMm: [1e6, w.b[1]] }]), /domain/)
  const x = r.wholeFloorGravity; if (x.status !== 'computed-boundary-ledger') return
  assert.throws(() => auditWholeFloorGravity([...x.origins, x.origins[0]], x.terminalCuts, x.unresolvedCoupleObligations), /Duplicate/)
  assert.throws(() => auditWholeFloorGravity(x.origins, x.terminalCuts.slice(1), x.unresolvedCoupleObligations), /closure/)
  const missing = calculateWholeFloorGravity(r.geometry, r.settings, r.precastFloor, r.beams.filter(b => b.id !== 'stair-upper-header'))
  assert.equal(missing.status, 'computed-boundary-ledger')
  if (missing.status === 'computed-boundary-ledger') assert.ok(missing.unresolvedReceiverIds.includes('missing-beam/stair-upper-header'))
})
test('steel-only editor operation, shared API and compile agree; undo, save/reload and stale reply protection retain exact revisions', async () => {
  const document = readEditorSteelDocument(), state = beginEngineeringEdit(document, 'steel-test')
  const before = await runEditorEngineeringRequest({ ticket: engineeringTicket(state, 'before') })
  assert.equal(before.roof, null); assert.ok(before.steelPrecast)
  const wall = before.steelPrecast.walls.find(w => w.id === 'FIRST/bed2-L-north')!
  const changed = applyEngineeringEdit(state, { schema: 'current-engineering-edit/1', units: 'mm', base: engineeringBase(state), operation: {
    kind: 'set-steel-upper-wall', wallId: wall.id, fromMm: wall.a, toMm: [wall.b[0] + 100, wall.b[1]],
  } })
  assert.equal(changed.status, 'applied'); if (changed.status !== 'applied') return
  const ticket = engineeringTicket(changed.state, 'after'), after = await runEditorEngineeringRequest({ ticket })
  const compile = await compileEngineeringDocument(JSON.parse(saveEngineeringEdit(changed.state)))
  assert.deepEqual(after.steelPrecast!.gravity, compile.engineering.steelPrecast!.wholeFloorGravity)
  assert.ok(after.steelPrecast!.planSvg.includes('upper-wall-FIRST/bed2-L-north'))
  assert.notEqual(before.steelPrecast!.planSvg, after.steelPrecast!.planSvg)
  const restored = beginEngineeringEdit(JSON.parse(saveEngineeringEdit(changed.state)), 'reload')
  assert.deepEqual(restored.document, changed.state.document)
  const undo = replayEngineeringEdit(changed.state, engineeringBase(changed.state), 'undo')
  assert.equal(undo.status, 'applied'); assert.deepEqual(undo.state.document, state.document)
  assert.equal(currentEngineeringReply(changed.state, ticket, before), undefined)
  assert.equal(currentEngineeringReply(changed.state, ticket, after), after)
})


const splitStudyInput = (name: string) => JSON.parse(readFileSync(new URL(
  '../../project/str/studies/' + name + '.json', import.meta.url), 'utf8'))
async function matchedSplitFloor() {
  const design = readGeorgianDesignSnapshot(), compiler = prepareCurrentDesignCompile(design)
  const { comparison } = await compiler.readSteelPrecastCase()
  const settings = { ...comparison.settings, schema: 'str-steel-precast-settings/10' as const, camberReserveMm: 25,
    serviceSpineSupport: 'masonry-ns-east-split' as const, rearEndPlate: splitStudyInput('rear-endplate-inputs'),
    upperWallEdits: splitStudyInput('upper-wall-termination-inputs'), upperEnvelopeCore: splitStudyInput('upper-envelope-core-inputs') }
  return { design, comparison, compiler, settings }
}
function computedGravity(r: ReturnType<typeof calculateSteelPrecast>) {
  const g = r.wholeFloorGravity
  if (g.status !== 'computed-boundary-ledger') throw Error('Expected the common masonry-spine ledger')
  return g
}
test('split and long spans share an equal known-gravity source boundary without joining the clashing stock', async () => {
  const { comparison, compiler, settings } = await matchedSplitFloor()
  const long = await compiler.steelPrecastCase({ ...comparison, settings: { ...settings, serviceSpineSupport: 'masonry-ns-east' } })
  const split = await compiler.steelPrecastCase({ ...comparison, settings })
  const l = computedGravity(long), x = computedGravity(split), c = x.splitCapComparison!
  assert.equal(l.splitCapComparison, undefined)
  // Independently tallied unit and closure rectangles, member lengths and actual cap tails.
  close(l.audit.source.permanentKn, 1561.859411858215)
  close(l.audit.source.variableKn, 218.26061342000003)
  close(x.audit.source.permanentKn - l.audit.source.permanentKn, 1.8521565376)
  close(x.audit.source.variableKn - l.audit.source.variableKn, 0.020368)
  for (const [i, expected] of [19.33331879416, 6.85297918912].entries()) {
    close(x.audit.source.permanentFirstMomentsKnm[i] - l.audit.source.permanentFirstMomentsKnm[i], expected)
  }
  for (const [i, expected] of [0.1904408, 0.0753616].entries()) {
    close(x.audit.source.variableFirstMomentsKnm[i] - l.audit.source.variableFirstMomentsKnm[i], expected)
  }
  const stockKinds = new Set(['steel-selfweight', 'floor-body-or-closure-envelope'])
  assert.deepEqual(x.origins.filter(o => !stockKinds.has(o.kind)).map(o => o.id),
    l.origins.filter(o => !stockKinds.has(o.kind)).map(o => o.id))
  for (const s of x.origins.filter(o => !stockKinds.has(o.kind))) {
    const prior = l.origins.find(o => o.id === s.id)!
    close(s.permanentKn, prior.permanentKn); close(s.variableKn, prior.variableKn)
    s.atXYMm.forEach((v, i) => close(v, prior.atXYMm[i]))
  }
  assert.equal(x.internalUpperWallInventory.walls.length, 17)
  assert.equal(c.bridgeStockAlreadyCountedMm, 1875)
  assert.deepEqual(c.additionalStockTails.map(t => t.extentXMm), [[9300, 9350], [11225, 11661.6]])
  close(c.stock.lengthMm, 2361.6)
  close(c.additionalStockTails.reduce((v, t) => v + t.permanentKn, 0), .3489462126)
  close(c.bridgeStockAlreadyCountedPermanentKn + c.additionalStockTails.reduce((v, t) => v + t.permanentKn, 0), c.stock.permanentKn)
  assert.deepEqual(c.geometry.finiteBearingTerritoriesXMm, [[9350, 9650], [10925, 11225]])
  assert.deepEqual(c.junction.envelopeIntersectionXYXYMm, [9300, 3572.7, 9427.3, 3827.3])
  assert.equal(c.erection.allSampledGlobalCompressionEquilibriaAvailable, false)
  assert.equal(c.erection.cases.length, 2)
  assert.equal(c.erection.cases[0].compressionOnlyGlobalEquilibriumAvailable, false)
  assert.equal(c.erection.cases[1].compressionOnlyGlobalEquilibriumAvailable, true)
  close(c.erection.cases[0].signedCoreEdgeMarginMm, -1.0160776357094)
  close(c.erection.cases[1].signedCoreEdgeMarginMm, .91589034603618)
  assert.equal(c.joinedTransferAccepted, false); assert.equal(c.structuralAcceptance, false)
  assert.equal(x.completeSignedLoadEnvelope, false); assert.equal(x.completeHouseProof, false)
  assert.ok(x.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  const held = x.terminalCuts.filter(r => r.receiverId.startsWith('unjoined-cap-lintel-overlap/'))
  assert.ok(held.some(r => r.receiverId.endsWith('/service-spine-bridge')))
  assert.ok(held.some(r => r.receiverId.endsWith('/plant-intermediate-bridge')))
  assert.ok(held.some(r => r.originId === 'steel/plant-intermediate-cap-west-tail'))
  assert.ok(held.every(r => r.status === 'unlocated-cut'))
  for (const receiverId of ['plant-intermediate-bridge/ideal-west-seat-held', 'service-spine-bridge/ideal-end-1-seat-held-at-cap-clash']) {
    const seat = x.terminalCuts.filter(r => r.receiverId === receiverId)
    assert.ok(seat.length > 0 && seat.every(r => r.status === 'unlocated-cut'))
  }
  assert.ok(x.locatedPadInterfaces.every(p => p.memberId !== 'service-spine-bridge' || p.end !== 1))
  for (const [originId, bearing, centroid] of [
    ['floor/east-south/P2', [3572.7, 3690], 3631.35], ['floor/east-plant-bath/P2', [3710, 3827.3], 3768.65],
  ] as const) {
    const r = c.directTailEntryComparisons.find(row => row.originId === originId)!
    assert.deepEqual(r.nominalFactoryBearingStripYMm, bearing)
    close(r.atXYMm[1], centroid)
    assert.equal(r.nominalFactoryStripWithinSourceCore, false)
    assert.equal(r.disposition, 'held-outside-core')
    assert.ok(x.terminalCuts.some(row => row.originId === originId && row.receiverId === 'plant-intermediate-cap-tail/held-outside-core'
      && row.status === 'unlocated-cut'))
  }
  assert.ok(c.directTailEntryComparisons.some(r => r.originId.startsWith('floor/closure-')
    && r.nominalFactoryBearingStripYMm === null && r.disposition === 'held-unresolved-distribution'))
  assert.ok(c.directTailEntryComparisons.some(r => r.originId === 'steel/plant-intermediate-cap-east-tail' && r.disposition === 'nominal-plan-cut'))
  assert.ok(c.directTailEntryComparisons.every(r => !r.actualContactOrLoadSpreadAccepted))
  assert.ok(x.unresolvedCoupleObligations.some(r => r.interfaceId === 'plant-intermediate-bridge/transverse-load-entry'
    && r.permanentFirstMomentsKnm[1] !== 0))
  assert.throws(() => calculateWholeFloorGravity(split.geometry, settings, split.precastFloor,
    split.beams.filter(b => b.id !== 'plant-intermediate-bridge'), [], [], split.transverseCapBoundary), /current transverse cap|actual stock/)
  assert.throws(() => calculateWholeFloorGravity(split.geometry, settings, split.precastFloor,
    split.beams.filter(b => b.id !== 'service-spine-bridge'), [], [], split.transverseCapBoundary), /actual stock/)
  const junction = split.transverseCapBoundary!.serviceLintelJunction
  for (const serviceLintelJunction of [
    { ...junction, coplanarServiceLintelEnvelopeOverlap: false, gravityBranchesAreUnjoinedAtThisCrossing: false },
    { ...junction, envelopeIntersectionXYXYMm: [9300, 3572.7, 9420, 3827.3] },
  ]) {
    assert.throws(() => calculateWholeFloorGravity(split.geometry, settings, split.precastFloor, split.beams, [], [], {
      ...split.transverseCapBoundary!, serviceLintelJunction,
    }), /actual stock/)
  }
  assert.throws(() => calculateWholeFloorGravity(split.geometry, settings, split.precastFloor, split.beams, [], [], {
    ...split.transverseCapBoundary!, geometry: { ...split.transverseCapBoundary!.geometry, finiteBearingTerritoriesXMm: [[9427.3, 9650], [10925, 11225]] },
  }), /current transverse cap/)
  const sample10 = calculateSteelStability([], split.precastFloor, { ...settings, bearingToleranceEachMm: 10 })
    .supportLines.find(r => r.id === 'plant-intermediate-cap')!
  const staleStage = transverseCapErection(sample10, c.geometry.sourceCoreYMm[1] - c.geometry.sourceCoreYMm[0], c.stock.permanentKn)
  assert.equal(staleStage.allSampledGlobalCompressionEquilibriaAvailable, true)
  assert.ok(staleStage.cases.every(r => Math.abs(r.eccentricityMm) < 70))
  const canonicalStage = split.transverseCapBoundary!.erection
  // JSON object order must not determine the exact signed evidence comparison.
  const reorderedStage = JSON.parse(JSON.stringify(canonicalStage, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).reverse()) : value))
  assert.notEqual(JSON.stringify(reorderedStage), JSON.stringify(canonicalStage))
  const reordered = calculateWholeFloorGravity(split.geometry, settings, split.precastFloor, split.beams, [], [], {
    ...split.transverseCapBoundary!, erection: reorderedStage,
  })
  assert.equal(reordered.status, 'computed-boundary-ledger')
  if (reordered.status === 'computed-boundary-ledger') assert.deepEqual(reordered.splitCapComparison!.erection, c.erection)
  for (const erection of [staleStage, { ...canonicalStage, cases: [] },
    { ...canonicalStage, allSampledGlobalCompressionEquilibriaAvailable: true },
    { ...canonicalStage, cases: [{ ...canonicalStage.cases[0], eccentricityMm: Number.NaN }, ...canonicalStage.cases.slice(1)] },
    { ...canonicalStage, unadmittedFlag: true }]) {
    assert.throws(() => calculateWholeFloorGravity(split.geometry, settings, split.precastFloor, split.beams, [], [], {
      ...split.transverseCapBoundary!, erection,
    }), /current floor and sampled placement/)
  }
  const w = split.geometry.upperWalls.find(w => w.id === 'bed3-L-north')!
  const shifted = await compiler.steelPrecastCase({ ...comparison, settings: { ...settings, upperWallEdits: {
    ...settings.upperWallEdits, walls: [...settings.upperWallEdits.walls, { id: `FIRST/${w.id}`,
      fromMm: [w.a[0], w.a[1] + 40], toMm: [w.b[0], w.b[1] + 40] }],
  } } })
  const shiftedLedger = computedGravity(shifted)
  const wall = shiftedLedger.splitCapComparison!.directTailEntryComparisons.find(r =>
    r.originId === 'internal-wall/bed3-L-north' && r.extentXMm[0] >= 11225)!
  assert.deepEqual(wall.directUpperWallCoreYMm, [3670, 3810])
  assert.equal(wall.directUpperWallCoreWithinReceiver, false)
  assert.ok(wall.atXYMm[1] > 3630 && wall.atXYMm[1] < 3770)
  assert.equal(wall.disposition, 'held-outside-core')
  assert.ok(shiftedLedger.terminalCuts.some(r => r.originId === wall.originId && r.receiverId === 'plant-intermediate-cap-tail/held-outside-core'
    && r.status === 'unlocated-cut'))
  assert.ok(shiftedLedger.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.deepEqual(split.geometry.floorSupportWalls.find(w => w.id === 'rear-east')!.holes, [[8250, 9150], [10450, 11350]])
})
test('saved split floor, CLI and editor replay the same ledger, and moving the aligned upper wall reroutes the actual action', async () => {
  const { design, compiler, comparison, settings } = await matchedSplitFloor()
  const direct = await compiler.steelPrecastCase({ ...comparison, settings })
  const expected = computedGravity(direct)
  const doc = readSteelPrecastDocument(design)
  const state = beginEngineeringEdit({ ...doc, stages: { steelPrecast: settings } }, 'split-gravity')
  const saved = saveEngineeringEdit(state)
  const api = await runEditorEngineeringRequest({ ticket: engineeringTicket(state, 'split') })
  assert.deepEqual(api.steelPrecast!.gravity, expected)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: saved, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })).engineering.steelPrecast
  assert.deepEqual(cli.wholeFloorGravity, JSON.parse(JSON.stringify(expected)))
  const id = 'internal-wall/bed3-L-north', w = direct.geometry.upperWalls.find(w => w.id === 'bed3-L-north')!
  const changed = applyEngineeringEdit(state, { schema: 'current-engineering-edit/1', units: 'mm', base: engineeringBase(state),
    operation: { kind: 'set-steel-upper-wall', wallId: `FIRST/${w.id}`, fromMm: [w.a[0], w.a[1] + 250], toMm: [w.b[0], w.b[1] + 250] } })
  assert.equal(changed.status, 'applied')
  if (changed.status !== 'applied') throw Error('Expected an actual wall translation')
  const edited = await runEditorEngineeringRequest({ ticket: engineeringTicket(changed.state, 'moved') })
  const x = edited.steelPrecast!.gravity
  if (x.status !== 'computed-boundary-ledger') throw Error('Expected edited split ledger')
  const root = expected.origins.find(o => o.id === id)!, next = x.origins.find(o => o.id === id)!
  close(next.permanentKn, root.permanentKn)
  close(next.atXYMm[1] - root.atXYMm[1], 250)
  assert.notDeepEqual(x.terminalCuts.filter(r => r.originId === id), expected.terminalCuts.filter(r => r.originId === id))
  assert.ok(edited.steelPrecast!.applicability.editedObjectIds.includes(`FIRST/${w.id}`))
  assert.equal(edited.steelPrecast!.applicability.sourceBudgetStabilityProductAndBearingEvidenceApplicable, false)
  assert.equal(edited.steelPrecast!.applicability.occupiedHouseAdopted, false)
  assert.equal(x.splitCapComparison!.joinedTransferAccepted, false)
  assert.equal(x.splitCapComparison!.erection.allSampledGlobalCompressionEquilibriaAvailable, false)
  assert.ok(x.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  const undo = replayEngineeringEdit(changed.state, engineeringBase(changed.state), 'undo')
  assert.equal(undo.status, 'applied')
  if (undo.status === 'applied') assert.equal(saveEngineeringEdit(undo.state), saved)
})
