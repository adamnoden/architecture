import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { calculateSteelPrecast, admitSteelPrecastSettings } from './current-design/steel-precast-kernel.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { readSteelPrecastDocument } from './current-design/engineering-document.js'
import { beginEngineeringEdit, engineeringTicket, saveEngineeringEdit } from './current-design/engineering-edit.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import type { RearEastPantryContinuityChoice } from './current-design/whole-floor-gravity-kernel.js'
import { runEditorEngineeringRequest } from '../../project/ade/browser-editor/engineering-api.js'

const read = (name: string) => JSON.parse(readFileSync('project/str/studies/' + name + '.json', 'utf8'))
const baselineChoice = { schema: 'str-rear-east-pantry-continuity-choice/1', mode: 'retained-cut',
  hypotheticalCoreFootprintXYXYMm: null } as const satisfies RearEastPantryContinuityChoice
const compare = (rect: RearEastPantryContinuityChoice['hypotheticalCoreFootprintXYXYMm']) =>
  ({ ...baselineChoice, mode: 'continuous-core-hypothesis', hypotheticalCoreFootprintXYXYMm: rect }) as const
const close = (a: number, b: number) => assert.ok(Math.abs(a-b) < 1e-8, a + ' != ' + b)
const rect = [10450, 8182.5, 11350, 8397.5] as const
const halfWidth = [10450, 8182.5, 11350, 8290] as const

function scopedGravity(result: ReturnType<typeof calculateSteelPrecast>) {
  const gravity = result.wholeFloorGravity
  assert.equal(gravity.status, 'computed-boundary-ledger')
  if (gravity.status !== 'computed-boundary-ledger') throw new Error('Expected live whole-floor gravity ledger')
  return gravity
}

test('ordinary compiler and saved CLI keep the seven-cut ledger while a full hypothetical footprint fits and a half width fails', async () => {
  const design = readGeorgianDesignSnapshot()
  const compiler = prepareCurrentDesignCompile(design)
  const { comparison } = await compiler.readSteelPrecastCase()
  const stage = { ...read('steel-precast-upper-envelope-core').settings,
    rearEastOpeningVerticalTrial: { schema: 'str-rear-east-opening-vertical-choice/1', westBearingLengthMm: 200, eastBearingLengthMm: 200 } }
  const run = (choice: RearEastPantryContinuityChoice) => compiler.steelPrecastCase({
    ...comparison, settings: { ...stage, rearEastPantryContinuityTrial: choice },
  })
  const existing = await run(baselineChoice), alternative = await run(compare(rect)), failing = await run(compare(halfWidth))
  const base = scopedGravity(existing), candidate = scopedGravity(alternative), adverse = scopedGravity(failing)
  const { rearEastPantryContinuityTrial: b, ...retained } = base
  const { rearEastPantryContinuityTrial: c, ...candidateRest } = candidate
  const { rearEastPantryContinuityTrial: a, ...adverseRest } = adverse
  assert.ok(b && c && a)
  assert.deepEqual([b.planGate,c.planGate,a.planGate],
    ['retained-cut','hypothetical-plan-fit-contact-held','hypothetical-core-does-not-cover-source-cut'])
  assert.deepEqual(candidateRest, retained)
  assert.deepEqual(adverseRest, retained)
  assert.deepEqual(alternative.occupiedPlan, existing.occupiedPlan)
  assert.deepEqual(failing.occupiedPlan, existing.occupiedPlan)
  assert.deepEqual(c.requiredCoreFootprintXYXYMm, rect)
  assert.equal(c.namedLowerGridReceiver?.id, 'rear-E')
  assert.deepEqual(c.namedLowerGridReceiver?.footprintXYXYMm, [7500,7990,11667.5,8590])
  assert.equal(c.namedLowerGridReceiver?.candidateTopMm, -180)
  assert.equal(c.sourceOpening?.cutCount, 7)
  assert.deepEqual(c.sourceOpening, b.sourceOpening)
  assert.deepEqual(c.sourceOpening, a.sourceOpening)
  assert.equal(a.hypotheticalCentrelineProjection, null)
  for (const v of [b,c,a]) {
    assert.equal(v.currentTerminalLedgerChanged,false)
    assert.equal(v.actualContactAndMasonryResistanceAccepted,false)
    assert.equal(v.additionalStockSelfWeightIncluded,false)
    assert.equal(v.foundationTransferAccepted,false)
    assert.equal(v.designAdopted,false)
  }
  const p = c.hypotheticalCentrelineProjection
  assert.ok(p && c.sourceOpening?.assignedCharacteristicActions)
  assert.equal(p.actions.length,7)
  const upstream = retained.terminalCuts.filter(r=>r.receiverId === 'rear-east' && r.openingTransferRequired && r.atXYMm[0] > rect[0] && r.atXYMm[0] < rect[2])
  assert.equal(upstream.length,7)
  assert.deepEqual(p.actions.map(x=>[x.originId,x.sourceAtXYMm,x.permanentKn,x.variableKn]), upstream.map(x=>[x.originId,x.atXYMm,x.permanentKn,x.variableKn]))
  close(p.projected.permanentKn,28.508438464404847)
  close(p.projected.variableKn,4.646956636716051)
  close(p.projected.permanentFirstMomentsKnm[0],310.73467486306157)
  close(p.projected.variableFirstMomentsKnm[0],50.65182734020495)
  close(p.projected.permanentFirstMomentsKnm[1] + p.permanentDebtKnm,236.5333025082129)
  close(p.projected.variableFirstMomentsKnm[1] + p.variableDebtKnm,38.60797051176488)
  close(p.permanentDebtKnm,.1983476382967524)
  close(p.variableDebtKnm,.08469999338882417)
  close(retained.rearEastOpeningVerticalTrial!.permanent.unresolvedTransverseFirstMomentKnm,.45932725)
  close(retained.rearEastOpeningVerticalTrial!.variable.unresolvedTransverseFirstMomentKnm,.17595)

  const absentGeometry = { ...alternative.geometry, rearEastPantryContinuitySource: {
    ...alternative.geometry.rearEastPantryContinuitySource!, lowerReceiver: null } }
  const absent = scopedGravity(calculateSteelPrecast(absentGeometry,
    { ...stage, rearEastPantryContinuityTrial: compare(rect) })).rearEastPantryContinuityTrial!
  assert.equal(absent.planGate,'no-finite-lower-plan-receiver')
  assert.equal(absent.hypotheticalCentrelineProjection,null)
  assert.deepEqual(absent.sourceOpening,c.sourceOpening)
  const absentSource = { ...alternative.geometry, rearEastPantryContinuitySource: {
    ...alternative.geometry.rearEastPantryContinuitySource!, formerPantryIntervalMm: null } }
  const noSource = scopedGravity(calculateSteelPrecast(absentSource,
    { ...stage, rearEastPantryContinuityTrial: compare(rect) })).rearEastPantryContinuityTrial!
  assert.equal(noSource.planGate,'source-cut-missing-or-unassigned')
  assert.equal(noSource.hypotheticalCentrelineProjection,null)
  assert.throws(() => admitSteelPrecastSettings({ ...stage, rearEastPantryContinuityTrial: {
    ...compare(rect), actualContactAccepted: true } }), /only the explicit/)
  assert.throws(() => admitSteelPrecastSettings({ ...stage, rearEastPantryContinuityTrial: {
    ...baselineChoice, hypotheticalCoreFootprintXYXYMm: rect } }), /Invalid rear-east/)

  const document = readSteelPrecastDocument(design)
  for (const [choice, expected] of [[baselineChoice,b],[compare(rect),c],[compare(halfWidth),a]] as const) {
    const state = beginEngineeringEdit({ ...document, stages: { steelPrecast: { ...stage, rearEastPantryContinuityTrial: choice } } }, 'pantry-continuity')
    const cli = JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],
      { input: saveEngineeringEdit(state), encoding:'utf8', maxBuffer:64*1024*1024 })).engineering.steelPrecast
    assert.deepEqual(cli.wholeFloorGravity.rearEastPantryContinuityTrial, JSON.parse(JSON.stringify(expected)))
    if (choice.mode === 'continuous-core-hypothesis' && choice.hypotheticalCoreFootprintXYXYMm === rect) {
      const api = await runEditorEngineeringRequest({ ticket: engineeringTicket(state, 'pantry-continuity') })
      assert.deepEqual(api.steelPrecast!.gravity,candidate)
    }
  }
  await assert.rejects(async () => compiler.steelPrecastCase({
    ...comparison, bindingDigest: 'old', settings: { ...stage, rearEastPantryContinuityTrial: compare(rect) },
  }), /Stale or unsupported/)
})
