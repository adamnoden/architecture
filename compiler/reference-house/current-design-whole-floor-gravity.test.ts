import assert from 'node:assert/strict'
import test from 'node:test'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { signedSimpleBeamStatics, simpleBeamStatics } from './current-design/beam-statics-kernel.js'
import { auditWholeFloorGravity, calculateWholeFloorGravity } from './current-design/whole-floor-gravity-kernel.js'
import { applyOccupiedUpperWallEdits } from './current-design/occupied-upper-wall-edits.js'
import { calculateSteelPrecast } from './current-design/steel-precast-kernel.js'
import { beginEngineeringEdit, applyEngineeringEdit, engineeringBase, engineeringTicket, replayEngineeringEdit, currentEngineeringReply, saveEngineeringEdit } from './current-design/engineering-edit.js'
import { compileEngineeringDocument } from './current-design/engineering-document.js'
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
