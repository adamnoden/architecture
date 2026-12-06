import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { inspectHostedOpening } from './construction-bay/opening-inspection.js'
import { compileCurrentDesign, compileCurrentDesignBundle } from './current-design/compile.js'
import { applyDesignEdit, beginDesignEdit, editBase, inspectDraftGeometry, loadDesignDraft, saveDesignDraft, type EditorState } from './current-design/edit.js'
import { createFreeStandingPartitionSpecimen } from './current-design/editor-specimen.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { analysisTicket, currentAnalysisOutput, runRevisionAnalysis } from './current-design/revision-analysis.js'
import { admitDesignSnapshot } from './current-design/snapshot.js'

const ref = { bayId: 'AUDIT-WORKROOM', level: 'GROUND', openingId: 'GROUND/workroom-door', hostWallId: 'GROUND/movable-wall' } as const
const start = () => beginDesignEdit(createFreeStandingPartitionSpecimen(readGeorgianDesignSnapshot()), 'audit-session', 'SPECIMEN-AUDIT')
const move = (state: EditorState, centreMm: number) => applyDesignEdit(state, {
  schema: 'current-design-edit/1', units: 'mm', base: editBase(state),
  operations: [{ kind: 'move-opening', level: ref.level, openingId: ref.openingId, hostWallId: ref.hostWallId, centreMm }],
}, [
  { id: 'aperture-view', kind: 'view', dependsOn: [{ objectId: ref.openingId, field: 'centreMm' }] },
  { id: 'position-bound-evidence', kind: 'evidence', dependsOn: [{ objectId: ref.openingId, field: 'centreMm' }] },
])
const row = (design: EditorState['design']) => inspectHostedOpening(design, ref).row

// Expected intervals follow the authored centre +/- half-width, before compilation.
test('existing, plausible and failing doorway alternatives preserve IDs and withhold unsupported outputs', async () => {
  const original = start()
  const expected = { original: [1387.5, 2212.5], alternative: [1487.5, 2312.5], rejectedCentre: 2587.5 }
  const before = await compileCurrentDesignBundle(original.design)
  const alternative = move(original, 1900)
  assert.equal(alternative.status, 'applied')
  const after = await compileCurrentDesignBundle(alternative.state.design)
  assert.deepEqual(row(original.design).axisIntervalMm, expected.original)
  assert.deepEqual(row(alternative.state.design).axisIntervalMm, expected.alternative)
  assert.deepEqual(alternative.effects.map(effect => [effect.consumerId, effect.action]), [
    ['aperture-view', 'recompute'], ['position-bound-evidence', 'stale'],
  ])
  const a = inspectHostedOpening(original.design, ref), b = inspectHostedOpening(alternative.state.design, ref)
  assert.deepEqual(b.model.cutout.rect, { ...a.model.cutout.rect, y0: a.model.cutout.rect.y0 + 100, y1: a.model.cutout.rect.y1 + 100 })
  assert.deepEqual([b.row.id, b.row.openingId, b.row.hostWallId, b.row.cutoutId, b.row.widthMm, b.row.hostAssembly],
    [a.row.id, a.row.openingId, a.row.hostWallId, a.row.cutoutId, 825, a.row.hostAssembly])
  assert.notDeepEqual(after.plans.plans.GROUND, before.plans.plans.GROUND)
  assert.deepEqual(after.plans.plans.FIRST, before.plans.plans.FIRST)
  assert.deepEqual(alternative.state.design.storeys.FIRST, original.design.storeys.FIRST)
  for (const bundle of [before, after]) {
    assert.equal(bundle.plans.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
    assert.deepEqual(bundle.plans.disciplineBindings, [])
    assert.equal(bundle.occupiedServices.status, 'unavailable')
    assert.equal(bundle.selectedWaterEvent.status, 'unavailable')
    assert.equal(bundle.stairCorrespondence, null)
  }
  assert.equal(b.row.unresolved.verticalExtent.state, 'unresolved')
  assert.match(b.row.unresolved.verticalExtent.reason, /section source/)
  assert.equal(b.model.plan.adjacencies.length, 0)
  const rejected = move(original, expected.rejectedCentre)
  assert.equal(rejected.status, 'rejected')
  assert.equal(rejected.diagnostic.code, 'geometry-invalid')
  assert.equal(rejected.state, original)
  assert.equal(saveDesignDraft(rejected.state), saveDesignDraft(original))
  assert.deepEqual(await compileCurrentDesignBundle(rejected.state.design), before)
})

test('cold native CLI reload agrees with a clean compile and the inverse restores exact input and output', async () => {
  const original = start(), result = move(original, 1900)
  assert.equal(result.status, 'applied')
  const directory = mkdtempSync(join(tmpdir(), 'ccr-reload-'))
  try {
    const saved = saveDesignDraft(result.state)
    const reloaded = loadDesignDraft(saved, 'cold-load')
    assert.equal(saveDesignDraft(reloaded), saved)
    const path = join(directory, 'design.json')
    writeFileSync(path, JSON.stringify(reloaded.design))
    const native = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', path], {
      cwd: new URL('../../', import.meta.url), encoding: 'utf8',
    }))
    assert.deepEqual(native, JSON.parse(JSON.stringify(await compileCurrentDesignBundle(result.state.design))))
    const inverse = move(result.state, 1800)
    assert.equal(inverse.status, 'applied')
    assert.equal(inverse.state.revision, 2)
    assert.equal(saveDesignDraft(inverse.state), saveDesignDraft(original))
    assert.deepEqual(compileCurrentDesign(inverse.state.design), compileCurrentDesign(original.design))
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('a saved result from A cannot be current for B when every caller identity is reused', async () => {
  const original = start(), edited = move(original, 1900)
  assert.equal(edited.status, 'applied')
  // Cold loading resets revision to zero. IDs are labels, not source authority.
  const other = loadDesignDraft(saveDesignDraft(edited.state), original.sessionId)
  assert.deepEqual(editBase(other), editBase(original))
  assert.equal(other.design.source.id, original.design.source.id)
  const ticketA = analysisTicket(original, 'same-request', 'same-method/1')
  const ticketB = analysisTicket(other, 'same-request', 'same-method/1')
  const signal = new AbortController().signal
  const originalReply = await runRevisionAnalysis(original, ticketA, signal, row)
  const resultA = JSON.parse(JSON.stringify(originalReply)) as typeof originalReply
  const resultB = await runRevisionAnalysis(other, ticketB, signal, row)
  assert.deepEqual(currentAnalysisOutput(original, ticketA, resultA)?.axisIntervalMm, [1387.5, 2212.5])
  assert.deepEqual(currentAnalysisOutput(other, ticketB, resultB)?.axisIntervalMm, [1487.5, 2312.5])
  assert.equal(currentAnalysisOutput(other, ticketB, resultA), undefined)
  assert.equal(currentAnalysisOutput(other, ticketA, resultA), undefined)
  const refused = await runRevisionAnalysis(other, ticketA, signal, row)
  assert.equal(refused.status, 'failed')
  if (refused.status === 'failed') assert.match(refused.message, /design document/)
  const legacy = JSON.parse(JSON.stringify(resultA)) as typeof resultA
  delete (legacy as unknown as Record<string, unknown>).designJson
  assert.equal(currentAnalysisOutput(other, ticketB, legacy), undefined)
})

test('analysis captures its document and ticket before asynchronous work yields', async () => {
  const state = start(), ticket = analysisTicket(state, 'capture', 'opening-row/1')
  const pending = runRevisionAnalysis(state, ticket, new AbortController().signal, row)
  // Deliberately violate TS readonly through a plain transport object to test alias isolation.
  const mutable = state as unknown as { design: { storeys: { GROUND: { openings: { centreMm: number }[] } } } }
  mutable.design.storeys.GROUND.openings[0].centreMm = 1900
  const result = await pending
  assert.equal(result.status, 'complete')
  if (result.status === 'complete') assert.deepEqual(result.output.axisIntervalMm, [1387.5, 2212.5])
  assert.equal(currentAnalysisOutput(state, ticket, result), undefined)
})

test('room name is not room use or ceiling authority; unsupported intent refuses atomically', () => {
  const original = beginDesignEdit(readGeorgianDesignSnapshot(), 'intent-session', 'SPECIMEN-INTENT')
  const before = compileCurrentDesign(original.design)
  for (const operation of [
    { kind: 'rename-room', roomId: 'GROUND/study', label: 'Office' },
    { kind: 'set-room-use', roomId: 'GROUND/study', use: 'bedroom' },
    { kind: 'set-clear-ceiling-height', roomId: 'GROUND/study', heightMm: 2900 },
    { kind: 'set-storey-elevation', level: 'FIRST', elevationMm: 3550 },
  ]) {
    const result = applyDesignEdit(original, { schema: 'current-design-edit/1', units: 'mm', base: editBase(original), operations: [operation] }, [])
    assert.equal(result.status, 'rejected')
    assert.equal(result.diagnostic.code, 'unsupported-operation')
    assert.equal(result.state, original)
    assert.deepEqual(compileCurrentDesign(result.state.design), before)
  }
  const renamed = structuredClone(original.design)
  const room = renamed.storeys.GROUND.rooms[0] as unknown as { label: string; use?: string; clearCeilingHeightMm?: number }
  room.label = 'Renamed room'
  assert.notDeepEqual(admitDesignSnapshot(renamed), original.design)
  assert.deepEqual(compileCurrentDesign(renamed).plans, before.plans)
  assert.match(before.diagnostics[0].message, /Room labels.*withheld/)
  room.use = 'bedroom'
  assert.throws(() => admitDesignSnapshot(renamed), /expected exactly id, label, boxes/)
  delete room.use
  room.clearCeilingHeightMm = 2900
  assert.throws(() => admitDesignSnapshot(renamed), /expected exactly id, label, boxes/)
})


test('ordinary compile and editor share clearance for existing, plausible and failing floor reservations', async () => {
  const original = beginDesignEdit(readGeorgianDesignSnapshot(), 'floor-session', 'SPECIMEN-FLOOR-AUDIT')
  const baseline = compileCurrentDesign(original.design)
  const floor = original.design.assemblyRefs['intermediate-floor']
  for (const [depthMm, expectedClearMm] of [[350, 3100], [450, 3000], [3450, 0], [3500, -50]]) {
    const result = applyDesignEdit(original, { schema: 'current-design-edit/1', units: 'mm', base: editBase(original),
      operations: [{ kind: 'set-assembly-depth', assemblyId: floor, depthMm }] }, [])
    assert.equal(result.status, 'applied')
    const native = await compileCurrentDesignBundle(result.state.design)
    const editor = inspectDraftGeometry(result.state)
    assert.equal(native.plans.nominalGeometry.nominalClearHeightMm, expectedClearMm)
    assert.equal(editor.nominalClearHeightMm, expectedClearMm)
    assert.deepEqual(native.plans.plans, baseline.plans)
    assert.deepEqual(result.state.design.storeys, original.design.storeys)
    const errors = native.plans.diagnostics.filter(finding => finding.code === 'floor-reservation-consumes-storey')
    assert.equal(errors.length, expectedClearMm <= 0 ? 1 : 0)
    assert.equal(editor.diagnostics.length, errors.length)
    if (errors.length) {
      assert.deepEqual(errors[0].input, { objectId: floor, field: 'depthMm' })
      assert.equal(errors[0].severity, 'error')
      assert.equal(errors[0].nominalClearHeightMm, expectedClearMm)
    }
    assert.equal(native.occupiedServices.status, 'unavailable')
    assert.equal(native.selectedWaterEvent.status, 'unavailable')
    assert.equal(native.stairCorrespondence, null)
  }
})
