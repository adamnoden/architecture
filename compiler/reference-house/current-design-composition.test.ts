import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { sha256SemanticFingerprint } from '../core/identity.js'
import { inspectHostedOpening } from './construction-bay/opening-inspection.js'
import { compileCurrentDesignBundle, prepareCurrentDesignCompile } from './current-design/compile.js'
import { applyDesignEdit, beginDesignEdit, editBase, type EditOperation, type EditorState } from './current-design/edit.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { analysisTicket, currentAnalysisOutput, runRevisionAnalysis } from './current-design/revision-analysis.js'

// Nominal source comparisons only: these windows are not selected installed products.
// The ground occurrence is outside the Study's south-window-0 aperture.
const ground = { bayId: 'COMPOSITION-GROUND', level: 'GROUND', openingId: 'GROUND/south-window-1', hostWallId: 'GROUND/outer-south' } as const
const upper = { bayId: 'COMPOSITION-FIRST', level: 'FIRST', openingId: 'FIRST/south-window-0', hostWallId: 'FIRST/outer-south' } as const
const accepted = readGeorgianDesignSnapshot()
const start = () => beginDesignEdit(accepted, 'eight-front-composition', 'SPECIMEN-EIGHT-FRONT-COMPOSITION')
const opening = (state: EditorState, ref: typeof ground | typeof upper) =>
  state.design.storeys[ref.level].openings.find(item => item.id === ref.openingId)!

function apply(state: EditorState, operations: readonly EditOperation[]) {
  const result = applyDesignEdit(state, { schema: 'current-design-edit/1', units: 'mm', base: editBase(state), operations }, [])
  assert.equal(result.status, 'applied')
  return result.state
}

function controls() {
  const baseline = start()
  const a: EditOperation = { kind: 'resize-opening', level: ground.level, openingId: ground.openingId,
    hostWallId: ground.hostWallId, widthMm: opening(baseline, ground).widthMm + 100 }
  const b: EditOperation = { kind: 'move-opening', level: upper.level, openingId: upper.openingId,
    hostWallId: upper.hostWallId, centreMm: opening(baseline, upper).centreMm + 100 }
  return { baseline, a, b, onlyA: apply(baseline, [a]), onlyB: apply(baseline, [b]), both: apply(baseline, [a, b]) }
}

test('two independent admitted opening edits commute through ordinary plans and inspection, with sections explicitly withheld', async t => {
  const { baseline, a, b, onlyA, onlyB, both } = controls()
  const acceptedBefore = JSON.stringify(accepted)
  const states = [baseline, onlyA, onlyB, both]
  const bundles = await Promise.all(states.map(state => compileCurrentDesignBundle(state.design)))
  const [base, resultA, resultB, composed] = bundles
  assert.deepEqual(base!.plans.plans.FIRST, resultA!.plans.plans.FIRST)
  assert.deepEqual(base!.plans.plans.GROUND, resultB!.plans.plans.GROUND)
  assert.notDeepEqual(base!.plans.plans.GROUND, resultA!.plans.plans.GROUND)
  assert.notDeepEqual(base!.plans.plans.FIRST, resultB!.plans.plans.FIRST)
  assert.deepEqual(composed!.plans.plans.GROUND, resultA!.plans.plans.GROUND)
  assert.deepEqual(composed!.plans.plans.FIRST, resultB!.plans.plans.FIRST)
  assert.deepEqual(apply(baseline, [b, a]).design, both.design)
  assert.deepEqual(apply(onlyA, [b]).design, both.design)
  assert.deepEqual(apply(onlyB, [a]).design, both.design)
  assert.equal(new Set(bundles.map(bundle => bundle.source.planDigest)).size, 4)

  for (const [i, state] of states.entries()) {
    const bundle = bundles[i]!
    assert.equal(bundle.source.planDigest, sha256SemanticFingerprint(state.design))
    assert.deepEqual(bundle.plans.source, bundle.source)
    assert.equal(bundle.plans.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
    assert.deepEqual(bundle.plans.disciplineBindings, [])
    assert.deepEqual(bundle.plans.diagnostics, base!.plans.diagnostics)
    assert.equal(bundle.plans.diagnostics[0]?.code, 'CANDIDATE_INTERPRETATION_LIMITS')
    assert.equal(bundle.stairCorrespondence, null)
    for (const domain of [bundle.occupiedServices, bundle.selectedWaterEvent]) {
      assert.equal(domain.status, 'unavailable')
      if (domain.status === 'unavailable') assert.equal(domain.diagnostics[0]?.code, 'DOMAIN_REQUIRES_ACCEPTED_SOURCE')
    }
    // Do not manufacture a section for an API that supplies plan apertures only.
    for (const ref of [ground, upper]) {
      const inspection = inspectHostedOpening(state.design, ref)
      const sourceOpening = opening(state, ref)
      assert.equal(inspection.source.planDigest, bundle.source.planDigest)
      assert.equal(inspection.row.widthMm, sourceOpening.widthMm)
      assert.deepEqual(inspection.row.axisIntervalMm,
        [sourceOpening.centreMm - sourceOpening.widthMm / 2, sourceOpening.centreMm + sourceOpening.widthMm / 2])
      assert.equal(inspection.row.unresolved.verticalExtent.state, 'unresolved')
      assert.deepEqual(inspection.sourceBindings, [])
    }
    t.diagnostic(JSON.stringify({ run: ['baseline', 'A-ground-width', 'B-first-position', 'AB-composed'][i],
      source: bundle.source, planHashes: Object.fromEntries(Object.entries(bundle.plans.plans)
        .map(([level, plan]) => [level, sha256SemanticFingerprint(plan)])),
      section: 'unavailable: nominal plan aperture has unresolved sill/head',
      diagnostics: bundle.plans.diagnostics.map(item => item.code),
      occupiedServices: bundle.occupiedServices.status, selectedWaterEvent: bundle.selectedWaterEvent.status }))
  }
  const cli = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(both.design), encoding: 'utf8' })
  assert.equal(cli.status, 0, cli.stderr)
  assert.deepEqual(JSON.parse(cli.stdout), composed)
  assert.equal(JSON.stringify(readGeorgianDesignSnapshot()), acceptedBefore)
})

test('accepted nominal and occupied drawings stay comparisons; candidate bindings cannot inherit their evidence', async () => {
  const baseline = await compileCurrentDesignBundle(accepted)
  assert.equal(baseline.plans.status, 'NOMINAL_PLAN_ONLY')
  assert.equal(baseline.occupiedServices.status, 'compiled')
  assert.equal(baseline.stairCorrespondence?.status, 'different-source-geometry')
  const drawings = await prepareCurrentDesignCompile(accepted).occupiedServiceDrawings()
  assert.equal(drawings.applicability.nominalPlanApplicability.state, 'withheld-for-source-correspondence')
  assert.ok(drawings.applicability.nominalPlanApplicability.diagnostics.some(item => item.code === 'STAIR_PLAN_SOURCE_SPLIT'))
  const { both } = controls()
  await assert.rejects(prepareCurrentDesignCompile(both.design).occupiedServiceDrawings(), /applicable selected HAD source/)
  const masquerading = { ...both.design, source: accepted.source }
  assert.throws(() => prepareCurrentDesignCompile(masquerading), /differs from the current Georgian layout inputs/)
  assert.deepEqual(await compileCurrentDesignBundle(accepted), baseline)
})

test('adverse composition is rejected atomically and an earlier completion cannot become the composed current result', async () => {
  const { baseline, a, both } = controls()
  const before = await compileCurrentDesignBundle(baseline.design)
  const bad: EditOperation = { kind: 'move-opening', level: upper.level, openingId: upper.openingId,
    hostWallId: upper.hostWallId, centreMm: baseline.design.envelope.widthMm + opening(baseline, upper).widthMm }
  const rejected = applyDesignEdit(baseline,
    { schema: 'current-design-edit/1', units: 'mm', base: editBase(baseline), operations: [a, bad] }, [])
  assert.equal(rejected.status, 'rejected')
  if (rejected.status !== 'rejected') throw new Error('Adverse composition must not apply')
  assert.equal(rejected.diagnostic.code, 'geometry-invalid')
  assert.equal(rejected.state, baseline)
  assert.deepEqual(await compileCurrentDesignBundle(rejected.state.design), before)
  const earlier = analysisTicket(baseline, 'baseline-completion', 'current-design-bundle/1')
  const current = analysisTicket(both, 'composed-completion', 'current-design-bundle/1')
  const reply = await runRevisionAnalysis(baseline, earlier, new AbortController().signal, compileCurrentDesignBundle)
  assert.equal(reply.status, 'complete')
  assert.equal(currentAnalysisOutput(both, current, reply), undefined)
  const fresh = await runRevisionAnalysis(both, current, new AbortController().signal, compileCurrentDesignBundle)
  assert.equal(currentAnalysisOutput(both, current, fresh)?.source.planDigest, sha256SemanticFingerprint(both.design))
})
