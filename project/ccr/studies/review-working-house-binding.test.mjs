import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { readEngineeringDocumentIdentity, readSteelPrecastDocument } from '../../../compiler/reference-house/current-design/engineering-document.ts'
import { reviewStudyBayBinding, reviewWorkingHouseBinding, studyBayPath, workingHousePath } from '../../../scripts/review-working-house-binding.ts'
const root = new URL('../../../', import.meta.url)
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
const path = 'compiler/reference-house/current-design/east-ground-warning.ts'
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const blob = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const saved = read(workingHousePath)
const account = read('project/ccr/studies/source-coverage.json')
const fresh = { ...saved, bindings: readSteelPrecastDocument(saved.design).bindings }
function reviewedInput(old) {
  const bytes = encode(old), expected = blob(bytes)
  return { bytes, expected, accountBytes: encode({ ...account, gitBlobs: { ...account.gitBlobs, [workingHousePath]: expected } }) }
}
function makeStale() {
  const old = structuredClone(fresh)
  old.bindings.implementations[path] = '0'.repeat(40)
  return old
}
test('the canonical working-house document admits its actual saved bindings', () => {
  assert.deepEqual(saved.bindings, fresh.bindings)
  assert.equal(account.gitBlobs[workingHousePath], blob(readFileSync(new URL(workingHousePath, root))))
  assert.deepEqual(readEngineeringDocumentIdentity(saved), readEngineeringDocumentIdentity(fresh))
})
test('one explicit implementation change refreshes exact saved choices through actual shared identity', () => {
  const old = makeStale(), input = reviewedInput(old)
  assert.throws(() => readEngineeringDocumentIdentity(old), /Stale engineering/)
  const result = reviewWorkingHouseBinding(input.bytes, input.accountBytes, input.expected, [path])
  const candidate = JSON.parse(result.documentBytes)
  assert.deepEqual(candidate, fresh)
  assert.deepEqual(readEngineeringDocumentIdentity(candidate), result.identity)
  const next = JSON.parse(result.accountBytes), prior = JSON.parse(input.accountBytes)
  assert.deepEqual(next, { ...prior, gitBlobs: { ...prior.gitBlobs, [workingHousePath]: blob(result.documentBytes) } })
  // A valid new stage choice is a different identity; it cannot claim the
  // unchanged authored comparison's reviewed identity or original Git blob.
  const changed = structuredClone(candidate)
  changed.stages.distributedFloor.cornerWidthsMm.SW += 20
  assert.notDeepEqual(readEngineeringDocumentIdentity(changed), result.identity)
  assert.throws(() => reviewWorkingHouseBinding(encode(changed), input.accountBytes, input.expected, [path]), /original blob/)
})
test('reject mismatched account, unreviewed method, forged current binding, invalid stage and stale defaults', () => {
  const old = makeStale(), input = reviewedInput(old)
  assert.throws(() => reviewWorkingHouseBinding(input.bytes, input.accountBytes, '1'.repeat(40), [path]), /original blob/)
  assert.throws(() => reviewWorkingHouseBinding(input.bytes, encode({ ...account, gitBlobs: {} }), input.expected, [path]), /Source account/)
  assert.throws(() => reviewWorkingHouseBinding(input.bytes, input.accountBytes, input.expected, ['unreviewed']), /implementation difference/)
  assert.throws(() => reviewWorkingHouseBinding(input.bytes, input.accountBytes, input.expected, [path, 'unreviewed']), /implementation difference/)
  const forged = structuredClone(fresh)
  forged.bindings.implementations[path] = '1'.repeat(40)
  assert.throws(() => readEngineeringDocumentIdentity(forged), /Stale engineering/)
  const invalid = makeStale()
  invalid.stages.distributedFloor.derivedReceipt = 'not an authored field'
  const invalidInput = reviewedInput(invalid)
  assert.throws(() => reviewWorkingHouseBinding(invalidInput.bytes, invalidInput.accountBytes, invalidInput.expected, [path]), /Unknown distributed floor engineering setting/)
  const drift = makeStale()
  const defaultPath = Object.keys(drift.bindings.authoredDefaults)[0]
  drift.bindings.authoredDefaults[defaultPath] = '0'.repeat(40)
  const driftInput = reviewedInput(drift)
  assert.throws(() => reviewWorkingHouseBinding(driftInput.bytes, driftInput.accountBytes, driftInput.expected, [path]), /Authored-default drift/)
})

test('the explicitly checked Study-bay request admits only its reviewed implementation transition, without an account entry', () => {
  const request = read(studyBayPath)
  const actual = readSteelPrecastDocument(request.design).bindings
  assert.deepEqual(request.bindings, actual)
  assert.equal(Object.hasOwn(account.gitBlobs, studyBayPath), false)
  const old = structuredClone(request)
  old.bindings.implementations[path] = '0'.repeat(40)
  const bytes = encode(old), expected = blob(bytes)
  const refreshed = reviewStudyBayBinding(bytes, expected, [path])
  assert.deepEqual(JSON.parse(refreshed.documentBytes), request)
  assert.deepEqual(readEngineeringDocumentIdentity(request), refreshed.identity)
  assert.equal(Object.hasOwn(refreshed, 'accountBytes'), false)
  const altered = structuredClone(old)
  altered.stages.studyRoomKit.wallBayTrial.parameters.fingerThicknessMm += 1
  assert.throws(() => reviewStudyBayBinding(encode(altered), expected, [path]), /original blob/)
  const absentTrial = structuredClone(old)
  delete absentTrial.stages.studyRoomKit.wallBayTrial
  const absentBytes = encode(absentTrial)
  assert.throws(() => reviewStudyBayBinding(absentBytes, blob(absentBytes), [path]), /Expected the saved Study-bay trial/)
})
