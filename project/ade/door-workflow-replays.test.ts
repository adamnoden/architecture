import assert from 'node:assert/strict'
import test from 'node:test'
import { readGeorgianDesignSnapshot } from '../../compiler/reference-house/current-design/georgian-source.js'
import { applyDesignEdit, beginDesignEdit, editBase, replayDesignEdit, saveDesignDraft } from '../../compiler/reference-house/current-design/edit.js'
import { candidatePlanMethod, createCandidatePlanScene } from '../../compiler/reference-house/current-design/candidate-plan.js'
import { analysisTicket, currentAnalysisOutput, runRevisionAnalysis } from '../../compiler/reference-house/current-design/revision-analysis.js'
import { renderDrawingSceneV2Svg } from '../../compiler/publication-drawing-v2/svg.js'

const openingId = 'FIRST/family-bath-door' as const
const hostWallId = 'FIRST/wet-spine' as const
const plan = (state: ReturnType<typeof beginDesignEdit>, level: 'GROUND' | 'FIRST') => renderDrawingSceneV2Svg(createCandidatePlanScene(state.design, level))
const start = () => beginDesignEdit(readGeorgianDesignSnapshot(), 'door-workflow-replay', 'SPECIMEN-DOOR-WORKFLOW-REPLAY')
const move = (state: ReturnType<typeof start>, centreMm: number) => applyDesignEdit(state, {
  schema: 'current-design-edit/1', units: 'mm', base: editBase(state),
  operations: [{ kind: 'move-opening', level: 'FIRST', openingId, hostWallId, centreMm }],
}, [])

test('existing nominal plan, plausible alternative and deliberate host-end failure use the admitted command', () => {
  const accepted = readGeorgianDesignSnapshot()
  const sourceBefore = JSON.stringify(accepted)
  const state = start()
  const unchanged = move(state, 5900)
  assert.equal(unchanged.status, 'applied')
  assert.equal(unchanged.state, state)
  const result = move(state, 5700)
  assert.equal(result.status, 'applied')
  if (result.status !== 'applied') return
  assert.equal(result.state.revision, 1)
  assert.equal(result.state.undo.length, 1)
  const before = state.design.storeys.FIRST.openings
  const after = result.state.design.storeys.FIRST.openings
  assert.equal(after.filter((o, i) => JSON.stringify(o) !== JSON.stringify(before[i])).length, 1)
  const originalDoor = before.find(o => o.id === openingId)!
  const changedDoor = after.find(o => o.id === openingId)!
  assert.deepEqual({ ...changedDoor, centreMm: originalDoor.centreMm }, originalDoor)
  assert.equal(plan(state, 'GROUND'), plan(result.state, 'GROUND'))
  assert.notEqual(plan(state, 'FIRST'), plan(result.state, 'FIRST'))
  const undo = replayDesignEdit(result.state, editBase(result.state), 'undo', [])
  assert.equal(undo.status, 'applied')
  assert.deepEqual(undo.state.design, state.design)
  const failure = move(state, 3000)
  assert.equal(failure.status, 'rejected')
  assert.equal(failure.state, state)
  assert.equal(saveDesignDraft(failure.state), saveDesignDraft(state))
  if (failure.status === 'rejected') assert.equal(failure.diagnostic.code, 'geometry-invalid')
  assert.equal(JSON.stringify(readGeorgianDesignSnapshot()), sourceBefore)
})

test('an actual candidate-plan analysis receipt cannot supply a different request or revision', async () => {
  const base = start()
  const result = move(base, 5700)
  assert.equal(result.status, 'applied')
  if (result.status !== 'applied') return
  const ticket = analysisTicket(result.state, 'plausible-5700', candidatePlanMethod.id)
  const receipt = await runRevisionAnalysis(result.state, ticket, new AbortController().signal,
    design => renderDrawingSceneV2Svg(createCandidatePlanScene(design, 'FIRST')))
  assert.equal(currentAnalysisOutput(result.state, ticket, receipt), plan(result.state, 'FIRST'))
  assert.equal(currentAnalysisOutput(base, ticket, receipt), undefined)
  assert.equal(currentAnalysisOutput(result.state, { ...ticket, requestId: 'changed-intent' }, receipt), undefined)
})
