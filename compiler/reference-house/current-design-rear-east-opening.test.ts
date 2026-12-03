import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { calculateSteelPrecast, admitSteelPrecastSettings } from './current-design/steel-precast-kernel.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { readSteelPrecastDocument } from './current-design/engineering-document.js'
import { beginEngineeringEdit, applyEngineeringEdit, engineeringBase, engineeringTicket, replayEngineeringEdit, saveEngineeringEdit } from './current-design/engineering-edit.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { runEditorEngineeringRequest } from '../../project/ade/browser-editor/engineering-api.js'

const choice = { schema: 'str-rear-east-opening-vertical-choice/1' as const, westBearingLengthMm: 200, eastBearingLengthMm: 200 }
const read = (name: string) => JSON.parse(readFileSync('project/str/studies/' + name + '.json', 'utf8'))
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`)
function fixture() {
  const r = read('steel-precast-rear-endplate')
  return { stage: { ...r.settings, schema: 'str-steel-precast-settings/10', upperEnvelopeCore: null,
    upperWallEdits: read('upper-wall-termination-inputs') },
    geo: { ...r.geometry, rearEastOpenArchPreference: [8250, 9150] } }
}

test('optional bearing comparison conserves the named cuts and exposes the unresisted transverse first moments', () => {
  const { stage, geo } = fixture()
  const run = (c: unknown) => calculateSteelPrecast(geo, { ...stage, rearEastOpeningVerticalTrial: c }).wholeFloorGravity
  const off = run(null), on = run(choice), narrower = run({ ...choice, westBearingLengthMm: 180, eastBearingLengthMm: 250 })
  if (off.status !== 'computed-boundary-ledger' || on.status !== 'computed-boundary-ledger' || narrower.status !== 'computed-boundary-ledger') {
    throw Error('Expected current long-NS source comparison')
  }
  const { rearEastOpeningVerticalTrial: out, ...unchanged } = on
  assert.ok(out); assert.deepEqual(unchanged, off)
  assert.equal(out.sourceOpening.id, 'GROUND/rear-east/aperture-0')
  assert.deepEqual(out.sourceOpening.intervalMm, [8250, 9150])
  assert.deepEqual(out.trialPlanBearings.west.rectXYXYMm, [8050, 8182.5, 8250, 8397.5])
  assert.deepEqual(out.trialPlanBearings.east.rectXYXYMm, [9150, 8182.5, 9350, 8397.5])
  assert.deepEqual(out.trialPlanBearings.west.resultantXYMm, [8150, 8290])
  assert.deepEqual(out.trialPlanBearings.east.resultantXYMm, [9250, 8290])
  const prior = off.terminalCuts.filter(c => c.receiverId === 'rear-east' && c.openingTransferRequired && c.atXYMm[0] < 9250)
  assert.equal(prior.length, 4)
  for (const [action, field] of [['permanent', 'permanentKn'], ['variable', 'variableKn']] as const) {
    const g = out[action]
    close(g.westForceKn + g.eastForceKn, prior.reduce((n, c) => n + c[field], 0))
    close(g.westForceKn * 8.15 + g.eastForceKn * 9.25, prior.reduce((n, c) => n + c[field] * c.atXYMm[0] / 1000, 0))
    close((g.westForceKn + g.eastForceKn) * 8.29 + g.unresolvedTransverseFirstMomentKnm,
      prior.reduce((n, c) => n + c[field] * c.atXYMm[1] / 1000, 0))
  }
  close(out.permanent.westForceKn, 12.095502954545431)
  close(out.permanent.eastForceKn, 12.102697045454565)
  close(out.permanent.unresolvedTransverseFirstMomentKnm, 0.4593272500000012)
  close(out.variable.unresolvedTransverseFirstMomentKnm, 0.17595)
  assert.equal(out.horizontalArchThrustComputed, false)
  assert.equal(out.headStockSelfWeightIncluded, false)
  assert.equal(out.actualHeadOrArchGeometryAccepted, false)
  assert.equal(out.transverseResistanceAccepted, false)
  assert.equal(out.actualContactAndMasonryResistanceAccepted, false)
  assert.equal(out.foundationTransferAccepted, false)
  assert.equal(out.completeLoadEnvelopeAccepted, false)
  assert.equal(out.designAdopted, false)
  assert.deepEqual(narrower.rearEastOpeningVerticalTrial!.sourceOpening, out.sourceOpening)
  assert.notEqual(narrower.rearEastOpeningVerticalTrial!.permanent.westForceKn, out.permanent.westForceKn)
  close(narrower.rearEastOpeningVerticalTrial!.permanent.unresolvedTransverseFirstMomentKnm, out.permanent.unresolvedTransverseFirstMomentKnm)
})

test('missing preference, moved aperture, foreign choice fields and encroaching trial footprints fail closed', () => {
  const { stage, geo } = fixture(), settings = { ...stage, rearEastOpeningVerticalTrial: choice }
  const noSource = { ...geo, rearEastOpenArchPreference: undefined }
  const changed = { ...geo, floorSupportWalls: geo.floorSupportWalls.map((w: { id: string }) =>
    w.id === 'rear-east' ? { ...w, holes: [[8300, 9200], [10450, 11350]] } : w) }
  assert.throws(() => calculateSteelPrecast(noSource, settings), /bound occupied open-arch preference/)
  assert.throws(() => calculateSteelPrecast(changed, settings), /exact source opening/)
  const overlapping = { ...geo, floorSupportWalls: geo.floorSupportWalls.map((w: { id: string }) =>
    w.id === 'rear-east' ? { ...w, holes: [[8250, 9150], [8700, 8900], [10450, 11350]] } : w) }
  assert.throws(() => calculateSteelPrecast(overlapping, settings), /exact source opening/)
  for (const c of [{ ...choice, westBearingLengthMm: 700 }, { ...choice, eastBearingLengthMm: 1301 }]) {
    assert.throws(() => calculateSteelPrecast(geo, { ...settings, rearEastOpeningVerticalTrial: c }), /wholly on solid source wall/)
  }
  for (const c of [{ ...choice, westBearingLengthMm: 0 }, { ...choice, eastBearingLengthMm: Infinity }, { ...choice, openingId: 'GROUND/rear-east/aperture-1' }]) {
    assert.throws(() => admitSteelPrecastSettings({ ...settings, rearEastOpeningVerticalTrial: c }), /authored rear-east|positive rear-east/)
  }
  assert.throws(() => calculateSteelPrecast(geo, { ...settings, serviceSpineSupport: 'masonry-ns-east-split', rearEndPlate: null }),
    /supported long-NS gravity boundary/)
})

test('bound public request, saved document, editor API and CLI replay the same optional vertical comparison', async () => {
  const design = readGeorgianDesignSnapshot(), compile = prepareCurrentDesignCompile(design)
  const { comparison } = await compile.readSteelPrecastCase()
  const { stage } = fixture(), settings = { ...stage, upperEnvelopeCore: read('upper-envelope-core-inputs'), rearEastOpeningVerticalTrial: choice }
  const direct = await compile.steelPrecastCase({ ...comparison, settings })
  if (direct.wholeFloorGravity.status !== 'computed-boundary-ledger') throw Error('Expected bound gravity result')
  const out = direct.wholeFloorGravity.rearEastOpeningVerticalTrial!
  assert.deepEqual(out.sourceOpening.intervalMm, [8250, 9150])
  const doc = readSteelPrecastDocument(design), state = beginEngineeringEdit({ ...doc, stages: { steelPrecast: settings } }, 'rear-east-vertical')
  const api = await runEditorEngineeringRequest({ ticket: engineeringTicket(state, 'vertical') })
  assert.deepEqual(api.steelPrecast!.gravity, direct.wholeFloorGravity)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: saveEngineeringEdit(state), encoding: 'utf8', maxBuffer: 48 * 1024 * 1024 })).engineering.steelPrecast
  assert.deepEqual(cli.wholeFloorGravity.rearEastOpeningVerticalTrial, JSON.parse(JSON.stringify(out)))
  const changed = applyEngineeringEdit(state, { schema: 'current-engineering-edit/1', units: 'kN/m2', base: engineeringBase(state),
    operation: { kind: 'set-steel-floor-input', inputId: 'imposedLoadKnM2', value: settings.imposedLoadKnM2 * 2 } })
  assert.equal(changed.status, 'applied')
  if (changed.status !== 'applied') throw Error('Expected ordinary edit to retain the explicit trial')
  const edited = await runEditorEngineeringRequest({ ticket: engineeringTicket(changed.state, 'more-q') })
  assert.equal(edited.steelPrecast!.gravity.status, 'computed-boundary-ledger')
  if (edited.steelPrecast!.gravity.status !== 'computed-boundary-ledger') throw Error('Expected edited gravity')
  close(edited.steelPrecast!.gravity.rearEastOpeningVerticalTrial!.variable.eastForceKn, 2 * out.variable.eastForceKn)
  close(edited.steelPrecast!.gravity.rearEastOpeningVerticalTrial!.permanent.eastForceKn, out.permanent.eastForceKn)
  const undo = replayEngineeringEdit(changed.state, engineeringBase(changed.state), 'undo')
  assert.equal(undo.status, 'applied')
  if (undo.status === 'applied') assert.equal(saveEngineeringEdit(undo.state), saveEngineeringEdit(state))
  await assert.rejects(async () => compile.steelPrecastCase({ ...comparison, bindingDigest: 'stale', settings }), /Stale or unsupported/)
})
