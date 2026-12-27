import assert from 'node:assert/strict'
import test from 'node:test'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { applyDesignEdit, beginDesignEdit, editBase, saveDesignDraft } from '../../../compiler/reference-house/current-design/edit.js'
import {
  applyMixedOperation, createMixedBasis, createMixedDraft, mixedEditBase, replayMixedDraft,
  restoreMixedDraft, serializeMixedDraft, type MixedDraft, type MixedOperation,
} from './mixed-draft-contract.js'
import { readProjectedDraftSource } from './projected-draft-source.js'
import {
  projectedPlantRequest, reconstructProjectedPlant, verifyProjectedPlantReply, projectedPlantReplyHash,
  projectionSemanticHash, type ProjectedPlantReply,
} from './plant-projection-contract.js'
import { compileProjectedPlant, currentProjectedPlantOutput } from './plant-projection-native.js'

const source = readProjectedDraftSource()
const basis = createMixedBasis(source.design, source.sourceRevision)
const initial = (session = 'native-mixed-session') => createMixedDraft(basis, session, 'SPECIMEN-ADE-MIXED-PROJECTION-TEST')
const wall = { kind: 'move-joined-wall', coordinateMm: 1300 } as const
const plant = (widthMm: number) => ({ kind: 'resize-plant-opening', widthMm } as const)
function edit(draft: MixedDraft, operation: MixedOperation) {
  const result = applyMixedOperation(draft, mixedEditBase(draft), operation)
  assert.equal(result.status, 'applied')
  return result.draft
}
function history(draft: MixedDraft, direction: 'undo' | 'redo') {
  const result = replayMixedDraft(draft, mixedEditBase(draft), direction)
  assert.equal(result.status, 'applied')
  return result.draft
}
function mixed(widthMm: number) { return edit(edit(initial(), plant(widthMm)), wall) }
function directPlantDocument(candidateId: string, widthMm: number) {
  const state = beginDesignEdit(source.design, 'independent-direct-plant', candidateId)
  const result = applyDesignEdit(state, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(state),
    operations: [{ kind: 'resize-opening', level: 'GROUND', openingId: 'GROUND/plant-replacement',
      hostWallId: 'GROUND/outer-east', widthMm }],
  }, [])
  assert.equal(result.status, 'applied')
  return saveDesignDraft(result.state)
}
test('exact Plant projection is independently authored, never derived by stripping mixed geometry', () => {
  for (const widthMm of [1200, 600]) {
    const forward = mixed(widthMm)
    const reverse = edit(edit(initial('reverse-order-session'), wall), plant(widthMm))
    assert.equal(saveDesignDraft(forward.editor), saveDesignDraft(reverse.editor))
    const a = projectedPlantRequest(forward, 'forward-projection')
    const b = projectedPlantRequest(reverse, 'reverse-projection')
    const p = reconstructProjectedPlant(a, basis), q = reconstructProjectedPlant(b, basis)
    assert.notDeepEqual(a, b)
    assert.deepEqual(p.projection, q.projection)
    assert.equal(p.projection.document, directPlantDocument(p.projection.candidateId, widthMm))
    assert.notEqual(p.projection.document, a.document)
    assert.notEqual(p.projection.candidateId, forward.editor.design.source.id)
    assert.deepEqual(p.projected.design.storeys.FIRST, source.design.storeys.FIRST)
    assert.deepEqual(p.projected.design.storeys.GROUND.rooms, source.design.storeys.GROUND.rooms)
    assert.deepEqual(p.projected.design.storeys.GROUND.partitions, source.design.storeys.GROUND.partitions)
    for (const o of source.design.storeys.GROUND.openings) {
      const actual = p.projected.design.storeys.GROUND.openings.find(x => x.id === o.id)
      assert.deepEqual(actual, o.id === 'GROUND/plant-replacement' ? { ...o, widthMm } : o)
    }
    assert.equal(p.mixed.editor.revision, forward.editor.revision)
    assert.deepEqual(p.mixed.editor.undo, forward.editor.undo)
    assert.deepEqual(p.mixed.editor.redo, forward.editor.redo)
  }
})
test('exact request rejects malformed, stale, forged, relabelled documents and invalid hidden redo', () => {
  const draft = mixed(1200), current = projectedPlantRequest(draft, 'exact-ticket')
  const undone = history(draft, 'undo'), undo = projectedPlantRequest(undone, 'undo-ticket')
  const raw = JSON.parse(undo.portable)
  const bad = [
    null, { ...current, other: true }, { ...current, sourceRevision: '0'.repeat(64) }, { ...current, requestId: '' },
    { ...current, base: { ...current.base, revision: -1 } },
    { ...current, base: { ...current.base, revision: 1 } },
    { ...current, base: { ...current.base, revision: 3 } },
    { ...current, base: { ...current.base, designJson: undo.base.designJson } },
    { ...current, document: undo.document }, { ...current, portable: undo.portable },
    { ...undo, portable: JSON.stringify({ ...raw, timeline: [plant(1200), { ...wall, coordinateMm: 1700 }] }) },
    { ...undo, portable: JSON.stringify({ ...raw, timeline: [plant(1200), plant(1200)] }) },
    { ...undo, portable: undo.portable.replace('"cursor":1', '"cursor":0,"cursor":1') },
    { ...undo, portable: JSON.stringify({ ...raw, candidateId: 'SPECIMEN-ADE-MIXED-RELABELED' }) },
    { ...undo, portable: undo.portable + ' ' },
  ]
  for (const input of bad) assert.throws(() => reconstructProjectedPlant(input, basis))
  const forgery = structuredClone(draft)
  Reflect.set(forgery.editor, 'undo', [])
  assert.throws(() => projectedPlantRequest(forgery, 'forged-live-stack'), /compiler history/)
  const forgedRedo = structuredClone(undone)
  Reflect.set(forgedRedo.editor, 'redo', [])
  assert.throws(() => projectedPlantRequest(forgedRedo, 'forged-redo-stack'), /compiler history/)
  const restored = restoreMixedDraft(serializeMixedDraft(undone), basis, 'new-cold-session')
  assert.equal(reconstructProjectedPlant(undo, basis).projection.document,
    reconstructProjectedPlant(projectedPlantRequest(restored, 'cold-ticket'), basis).projection.document)
  assert.notEqual(restored.editor.sessionId, undone.editor.sessionId)
})
test('actual native 1200 raw-only and 600 withheld, mixed refusal, full fresh output guard', async () => {
  const forward = mixed(1200)
  const active = projectedPlantRequest(forward, 'native-positive-request')
  const positive = await compileProjectedPlant(active, basis)
  assert.equal(positive.result.method, 'ccr-plant-pavilion-aperture/1')
  assert.equal(positive.result.status, 'RAW_GEOMETRY_ONLY')
  assert.deepEqual(positive.result.rawY, [4000, 5200])
  assert.deepEqual(positive.result.sleeveMargins, [270, 270])
  assert.equal(positive.result.cargoSurplus, 200)
  assert.deepEqual(positive.result.projection, [4335, 4495, 4705, 4865].map(y => ({ y, sleeveDiameter: 110 })))
  assert.equal(positive.result.fittedClearance, null)
  assert.equal(positive.result.physicalAcceptance, false)
  assert.equal(positive.result.siteAcceptance, false)
  assert.equal(positive.result.caseDigest, sha256SemanticFingerprint(positive.case))
  assert.equal(positive.result.draftDigest, sha256SemanticFingerprint(positive.case.draft.design))
  assert.equal(positive.result.caseDigest, await projectionSemanticHash(positive.case))
  assert.equal(positive.result.draftDigest, await projectionSemanticHash(positive.case.draft.design))
  assert.deepEqual(await verifyProjectedPlantReply(active, positive, basis), positive)

  const undone = history(forward, 'undo'), redone = history(undone, 'redo')
  const cold = restoreMixedDraft(serializeMixedDraft(forward), basis, 'new-native-session')
  const reverse = edit(edit(initial(), wall), plant(1200))
  for (const changed of [undone, redone, cold, reverse]) {
    // Same old request ID and projected bytes; exact mixed base still differs.
    const current = projectedPlantRequest(changed, active.requestId)
    assert.deepEqual(reconstructProjectedPlant(current, basis).projection, positive.projection)
    assert.equal(await verifyProjectedPlantReply(current, positive, basis), undefined)
  }
  const wrongIdentity = structuredClone(positive)
  Reflect.set(wrongIdentity.projection, 'candidateId', 'SPECIMEN-ADE-PLANT-PROJECTION-WRONG')
  const wrongStatus = structuredClone(positive)
  Reflect.set(wrongStatus.result, 'physicalAcceptance', true)
  const wrongDocument = structuredClone(positive)
  Reflect.set(wrongDocument.projection, 'document', active.document)
  const wrongDigest = structuredClone(positive)
  Reflect.set(wrongDigest.result, 'caseDigest', 'a'.repeat(64))
  for (const changed of [wrongIdentity, wrongStatus, wrongDocument, wrongDigest]) {
    Reflect.set(changed, 'replyHash', await projectedPlantReplyHash(changed))
    assert.equal(await verifyProjectedPlantReply(active, changed, basis), undefined)
  }
  assert.equal(await verifyProjectedPlantReply(active, { ...positive, replyHash: '0'.repeat(64) }, basis), undefined)
  assert.deepEqual(await currentProjectedPlantOutput(active, positive, basis), positive)
  // Coherent fabricated settings and result with fresh content hashes: native
  // source author and actual compiler must reject (signature is tested in Chrome).
  const counterfeit: ProjectedPlantReply = structuredClone(positive)
  Reflect.set(counterfeit.case.aperture, 'settingEach', 11)
  Reflect.set(counterfeit.result, 'caseDigest', sha256SemanticFingerprint(counterfeit.case))
  Reflect.set(counterfeit.result, 'centreMargins', [324, 324])
  Reflect.set(counterfeit.result, 'sleeveMargins', [269, 269])
  Reflect.set(counterfeit.result, 'siblingMargin', 28)
  Reflect.set(counterfeit.result, 'cargoWidth', 900)
  Reflect.set(counterfeit.result, 'cargoSurplus', 300)
  Reflect.set(counterfeit, 'replyHash', await projectedPlantReplyHash(counterfeit))
  assert.ok(await verifyProjectedPlantReply(active, counterfeit, basis))
  assert.equal(await currentProjectedPlantOutput(active, counterfeit, basis), undefined)

  const negative = await compileProjectedPlant(projectedPlantRequest(mixed(600), 'native-withheld-request'), basis)
  assert.equal(negative.result.status, 'WITHHELD')
  assert.deepEqual(negative.result.rawY, [4300, 4900])
  assert.deepEqual(negative.result.sleeveMargins, [-30, -30])
  assert.equal(negative.result.cargoSurplus, -400)
  assert.equal(negative.result.projection, null)
  assert.equal(negative.result.fittedClearance, null)
  assert.equal(negative.result.physicalAcceptance, false)
  assert.equal(negative.result.siteAcceptance, false)
  assert.deepEqual(await verifyProjectedPlantReply(negative.request, negative, basis), negative)
  const compiler = prepareCurrentDesignCompile(source.design)
  const mixedCase = await compiler.readPlantPavilionCase(JSON.parse(active.document))
  await assert.rejects(() => compiler.plantPavilion(mixedCase), /Only the Plant door width may change/)
  console.log(JSON.stringify({
    positive: { projection: positive.projection.candidateId, caseDigest: positive.result.caseDigest,
      draftDigest: positive.result.draftDigest, rawY: positive.result.rawY, sleeveMargins: positive.result.sleeveMargins,
      cargoSurplus: positive.result.cargoSurplus, status: positive.result.status, replyHash: positive.replyHash, sources: positive.result.sources },
    negative: { projection: negative.projection.candidateId, caseDigest: negative.result.caseDigest,
      draftDigest: negative.result.draftDigest, rawY: negative.result.rawY, sleeveMargins: negative.result.sleeveMargins,
      cargoSurplus: negative.result.cargoSurplus, status: negative.result.status, replyHash: negative.replyHash },
    directMixedRefusal: 'Only the Plant door width may change', sourceRevision: basis.sourceRevision,
  }))
})
