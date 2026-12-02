import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { calculateSteelPrecast } from './current-design/steel-precast-kernel.js'
import { readSteelPrecastDocument, compileEngineeringDocument } from './current-design/engineering-document.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { beginEngineeringEdit, applyEngineeringEdit, engineeringBase, engineeringTicket, replayEngineeringEdit, currentEngineeringReply, saveEngineeringEdit } from './current-design/engineering-edit.js'
import { runEditorEngineeringRequest } from '../../project/ade/browser-editor/engineering-api.js'

const read = (name: string) => JSON.parse(readFileSync(`project/str/studies/${name}`, 'utf8'))
const edits = () => read('upper-wall-termination-inputs.json')
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`)
const wire = (v: unknown) => JSON.parse(JSON.stringify(v))

test('explicit wall ends remove real weather-layer stock, with independent force and first-moment deltas', () => {
  const old = read('steel-precast-rear-endplate.json')
  const r = calculateSteelPrecast(old.geometry, { ...old.settings, upperWallEdits: edits() })
  const x = r.wholeFloorGravity, control = old.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw Error('Expected known gravity')
  assert.equal(control.unresolvedReceiverIds.length, 2)
  assert.deepEqual(x.unresolvedReceiverIds, [])
  let removed = 0
  const firstMoments = [0, 0]
  for (const e of edits().walls) {
    const w = old.geometry.upperWalls.find((w: { id: string }) => `FIRST/${w.id}` === e.id)
    const along = w.a[0] === w.b[0] ? 1 : 0, normal = 1 - along
    const receiver = old.precastFloor.topology.supports.find((p: { id: string }) => p.id === (along === 0 ? 'outer-east' : 'outer-north'))
    close(e.toMm[along], receiver.atMm + receiver.widthMm / 2)
    close(w.b[along] - e.toMm[along], 262.5)
    const line = old.settings.upperWallHeightMm * ((w.core[1] - w.core[0]) * old.settings.masonryWeightKnM3
      + (w.faceFinish[0] + w.faceFinish[1]) * old.settings.plasterWeightKnM3) / 1e6
    const force = line * (w.b[along] - e.toMm[along]) / 1000
    const at = [...w.a]; at[along] = (w.b[along] + e.toMm[along]) / 2
    // Both authored finish pairs are symmetric; no assumed finish centroid.
    assert.equal(w.faceFinish[0], w.faceFinish[1]); at[normal] = (w.core[0] + w.core[1]) / 2
    removed += force
    for (let n = 0; n < 2; n++) firstMoments[n] += force * at[n] / 1000
    const before = control.origins.find((o: { id: string }) => o.id === `internal-wall/${w.id}`)
    const after = x.origins.find(o => o.id === before.id)!
    close(before.permanentKn - after.permanentKn, force)
  }
  close(removed, 6.86805)
  close(control.audit.source.permanentKn - x.audit.source.permanentKn, removed)
  for (let n = 0; n < 2; n++) close(control.audit.source.permanentFirstMomentsKnm[n] - x.audit.source.permanentFirstMomentsKnm[n], firstMoments[n])
  close(x.audit.source.variableKn, control.audit.source.variableKn)
  assert.ok(x.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.deepEqual(r.precastFloor, old.precastFloor)
  assert.deepEqual(x.origins.filter(o => !edits().walls.some((e: { id: string }) => e.id.slice(6) === o.id.slice('internal-wall/'.length))),
    control.origins.filter((o: { id: string }) => !edits().walls.some((e: { id: string }) => e.id.slice(6) === o.id.slice('internal-wall/'.length))))
  assert.ok(r.upperWallEditAssessment.invalidatedEvidence.some(v => v.includes('room/opening/junction')))
  assert.ok(x.terminalCuts.some(c => c.originId === 'internal-wall/bath-north' && c.openingTransferRequired))
  assert.equal(x.completeHouseInventory, false); assert.equal(x.actualReceiverAndCoupleResistanceAccepted, false)
  // A real 10 mm extension beyond the masonry reintroduces the corresponding cut.
  const adverse = edits(); adverse.walls[0].toMm[0] += 10
  const a = calculateSteelPrecast(old.geometry, { ...old.settings, upperWallEdits: adverse }).wholeFloorGravity
  if (a.status !== 'computed-boundary-ledger') throw Error('Expected known gravity')
  assert.equal(a.unresolvedReceiverIds.length, 1)
  close(a.audit.source.permanentKn - x.audit.source.permanentKn, 13.268 * .010)
})

test('the existing saved wall edit, public CLI and browser API share termination, reversal and stale-reply semantics', async () => {
  const old = read('steel-precast-rear-endplate.json'), doc = readSteelPrecastDocument(readGeorgianDesignSnapshot())
  let state = beginEngineeringEdit({ ...doc, stages: { steelPrecast: old.settings } }, 'wall-termination')
  const original = state
  const before = await runEditorEngineeringRequest({ ticket: engineeringTicket(state, 'original') })
  for (const e of edits().walls) {
    const result = applyEngineeringEdit(state, { schema: 'current-engineering-edit/1', units: 'mm', base: engineeringBase(state),
      operation: { kind: 'set-steel-upper-wall', wallId: e.id, fromMm: e.fromMm, toMm: e.toMm } })
    assert.equal(result.status, 'applied'); if (result.status !== 'applied') throw Error('Wall edit rejected')
    state = result.state
  }
  const ticket = engineeringTicket(state, 'terminated'), after = await runEditorEngineeringRequest({ ticket })
  const saved = JSON.parse(saveEngineeringEdit(state)), result = await compileEngineeringDocument(saved)
  assert.deepEqual(saved.stages.steelPrecast.upperWallEdits, edits())
  assert.deepEqual(after.steelPrecast!.gravity, result.engineering.steelPrecast!.wholeFloorGravity)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(saved), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })).engineering.steelPrecast
  assert.deepEqual(cli.wholeFloorGravity, wire(after.steelPrecast!.gravity))
  assert.notEqual(after.steelPrecast!.planSvg, before.steelPrecast!.planSvg)
  assert.equal(currentEngineeringReply(state, ticket, before), undefined)
  assert.equal(currentEngineeringReply(state, ticket, after), after)
  for (let i = 0; i < 2; i++) {
    const undo = replayEngineeringEdit(state, engineeringBase(state), 'undo')
    assert.equal(undo.status, 'applied'); if (undo.status !== 'applied') throw Error('Undo rejected')
    state = undo.state
  }
  assert.deepEqual(state.document, original.document)
})
