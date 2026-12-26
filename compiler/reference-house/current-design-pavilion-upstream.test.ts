import assert from 'node:assert/strict'
import test from 'node:test'
import { compileCurrentDesignBundle, prepareCurrentDesignCompile } from './current-design/compile.js'
import { applyDesignEdit, beginDesignEdit, editBase, saveDesignDraft, type EditConsumer, type EditorState } from './current-design/edit.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { currentPlantPavilionOutput, plantPavilionTicket } from './current-design/plant-pavilion.js'
import { currentAnalysisOutput, runRevisionAnalysis } from './current-design/revision-analysis.js'
import { resolveCurrentDesign } from './current-design/resolve.js'

const openingId = 'GROUND/plant-replacement'
const hostWallId = 'GROUND/outer-east'
const consumers: readonly EditConsumer[] = [
  { id: 'pavilion-projection', kind: 'view', dependsOn: [{ objectId: openingId, field: 'widthMm' }] },
  { id: 'pavilion-clearance-receipt', kind: 'evidence', dependsOn: [{ objectId: openingId, field: 'widthMm' }] },
]

function resize(state: EditorState, widthMm: number) {
  const result = applyDesignEdit(state, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(state),
    operations: [{ kind: 'resize-opening', level: 'GROUND', openingId, hostWallId, widthMm }],
  }, consumers)
  assert.equal(result.status, 'applied')
  assert.equal(result.state.revision, state.revision + 1)
  assert.deepEqual(result.effects.map(e => [e.consumerId, e.action]), [
    ['pavilion-projection', 'recompute'], ['pavilion-clearance-receipt', 'stale'],
  ])
  return result.state
}

test('the detached pavilion opening comparison withdraws stale evidence without modifying the accepted HAD and RWT upstream results', async () => {
  const design = readGeorgianDesignSnapshot()
  const originalDesign = JSON.stringify(design)
  const acceptedBefore = await compileCurrentDesignBundle(design)
  assert.equal(acceptedBefore.plans.status, 'NOMINAL_PLAN_ONLY')
  assert.equal(acceptedBefore.occupiedServices.status, 'compiled')
  assert.equal(acceptedBefore.selectedWaterEvent.status, 'compiled')
  const compiler = prepareCurrentDesignCompile(design)
  const resolved = resolveCurrentDesign(design)
  const initial = beginDesignEdit(design, 'pavilion-upstream-edit-proof', 'SPECIMEN-PAVILION-UPSTREAM-COMPARISON')
  const author = (state: EditorState) => compiler.readPlantPavilionCase(JSON.parse(saveDesignDraft(state)))

  const base = await compiler.plantPavilion(await author(initial))
  assert.deepEqual(base.rawY, [3900, 5300])
  assert.deepEqual(base.sleeveMargins, [370, 370])
  const positiveComparison = resize(initial, 1200)
  const active = await author(positiveComparison)
  const ticket = plantPavilionTicket(positiveComparison, active)
  const signal = new AbortController().signal
  const reply = await runRevisionAnalysis(positiveComparison, ticket, signal, () => compiler.plantPavilion(active))
  const admitted = currentPlantPavilionOutput(resolved, positiveComparison, active, reply)
  assert.ok(admitted)
  assert.equal(admitted.status, 'RAW_GEOMETRY_ONLY')
  assert.deepEqual(admitted.rawY, [4000, 5200])
  assert.deepEqual(admitted.sleeveMargins, [270, 270])
  assert.equal(admitted.cargoSurplus, 200)
  assert.deepEqual(admitted.sources, base.sources)
  assert.notEqual(admitted.caseDigest, base.caseDigest)
  assert.equal(admitted.fittedClearance, null)
  assert.equal(admitted.physicalAcceptance, false)

  // The same candidate document cannot masquerade as the selected occupied house.
  const candidate = await compileCurrentDesignBundle(positiveComparison.design)
  assert.equal(candidate.plans.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
  for (const result of [candidate.occupiedServices, candidate.selectedWaterEvent]) {
    if (result.status !== 'unavailable') throw Error('Candidate unexpectedly emitted selected evidence')
    assert.equal(result.diagnostics[0]?.code, 'DOMAIN_REQUIRES_ACCEPTED_SOURCE')
  }
  assert.equal(candidate.stairCorrespondence, null)
  assert.deepEqual(candidate.plans.nominalDimensions, acceptedBefore.plans.nominalDimensions)

  // An adverse edit invalidates the prior successful result and recomputes signed failures.
  const narrowed = resize(positiveComparison, 600)
  const adverse = await author(narrowed)
  const adverseTicket = plantPavilionTicket(narrowed, adverse)
  assert.equal(currentPlantPavilionOutput(resolved, narrowed, active, reply), undefined)
  const substituted = await runRevisionAnalysis(narrowed, adverseTicket, signal, () => admitted)
  assert.equal(currentAnalysisOutput(narrowed, adverseTicket, substituted), admitted)
  assert.equal(currentPlantPavilionOutput(resolved, narrowed, adverse, substituted), undefined)
  const adverseReply = await runRevisionAnalysis(narrowed, adverseTicket, signal, () => compiler.plantPavilion(adverse))
  const failure = currentPlantPavilionOutput(resolved, narrowed, adverse, adverseReply)
  assert.ok(failure)
  assert.equal(failure.status, 'WITHHELD')
  assert.equal(failure.projection, null)
  assert.deepEqual(failure.sleeveMargins, [-30, -30])
  assert.equal(failure.cargoSurplus, -400)
  assert.deepEqual(failure.sources, base.sources)
  assert.equal(failure.siteAcceptance, false)

  // Re-run, not merely retain references to the pre-edit output.
  const acceptedAfter = await compileCurrentDesignBundle(design)
  assert.equal(JSON.stringify(design), originalDesign)
  assert.equal(JSON.stringify(acceptedAfter.occupiedServices), JSON.stringify(acceptedBefore.occupiedServices))
  assert.equal(JSON.stringify(acceptedAfter.selectedWaterEvent), JSON.stringify(acceptedBefore.selectedWaterEvent))
  assert.deepEqual(acceptedAfter.stairCorrespondence, acceptedBefore.stairCorrespondence)
  assert.equal(JSON.stringify(acceptedAfter), JSON.stringify(acceptedBefore))
})
