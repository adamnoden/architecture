import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sha256SemanticFingerprint, stableJsonStringify } from '../compiler/core/identity.js'
import { readEngineeringDocumentIdentity, readSteelPrecastDocument } from '../compiler/reference-house/current-design/engineering-document.js'

export const workingHousePath = 'project/ccr/studies/working-house-comparison.json'
export const studyBayPath = 'project/ias/studies/removable-study-bay/request.json'
const accountPath = 'project/ccr/studies/source-coverage.json'
const repository = new URL('../', import.meta.url)
const gitBlob = (bytes: Buffer) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const encode = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const choices = (document: { schema: unknown, design: unknown, stages: unknown }) =>
  ({ schema: document.schema, design: document.design, stages: document.stages })

/** Explicit review repair ONLY for an implementation-only change to one of the
 * two enumerated saved documents. Never admit a stale document, invent a binding,
 * alter choices or repin an existing result. Their producers must rerun. */
function reviewImplementationBinding(
  oldBytes: Buffer, expectedOldBlob: string, reviewedPaths: readonly string[], label: string,
) {
  assert.match(expectedOldBlob, /^[a-f0-9]{40}$/)
  assert.equal(gitBlob(oldBytes), expectedOldBlob, `${label} original blob differs from review target`)
  const old = JSON.parse(oldBytes.toString('utf8'))
  assert.deepEqual(Object.keys(old).sort(), ['bindings', 'design', 'schema', 'stages'])
  assert.equal(old.schema, 'current-engineering-document/1')
  assert.deepEqual(Object.keys(old.bindings).sort(), ['authoredDefaults', 'disciplines', 'implementations'])
  assert.ok(reviewedPaths.length && new Set(reviewedPaths).size === reviewedPaths.length, 'Name distinct reviewed implementation paths')

  const current = readSteelPrecastDocument(old.design)
  assert.equal(stableJsonStringify(current.design), stableJsonStringify(old.design), 'Authored design is not the current accepted basis')
  assert.equal(stableJsonStringify(old.bindings.disciplines), stableJsonStringify(current.bindings.disciplines), 'Discipline binding drift needs separate source review')
  assert.equal(stableJsonStringify(old.bindings.authoredDefaults), stableJsonStringify(current.bindings.authoredDefaults), 'Authored-default drift needs separate source review')
  const prior: Record<string, string> = old.bindings.implementations
  const actual = current.bindings.implementations
  assert.ok(Object.values(prior).every(blob => typeof blob === 'string' && /^[a-f0-9]{40}$/.test(blob)), 'Invalid prior implementation identity')
  const changed = [...new Set([...Object.keys(prior), ...Object.keys(actual)])].sort()
    .filter(path => prior[path] !== actual[path])
  assert.deepEqual(changed, [...reviewedPaths].sort(), 'Observed implementation difference does not exactly match the reviewed paths')
  assert.throws(() => readEngineeringDocumentIdentity(old), /Stale engineering source or implementation binding/)
  const candidate = { ...old, bindings: current.bindings }
  assert.equal(stableJsonStringify(choices(candidate)), stableJsonStringify(choices(old)))
  const identity = readEngineeringDocumentIdentity(candidate)
  assert.equal(identity.digest, sha256SemanticFingerprint(candidate), 'Shared admission does not reproduce the exact candidate identity')
  const documentBytes = encode(candidate)
  const newBlob = gitBlob(documentBytes)
  return { documentBytes, identity,
    report: { expectedOldBlob, newBlob, identity,
      authoredChoicesSHA256: sha256SemanticFingerprint(choices(old)),
      changed: changed.map(path => ({ path, old: prior[path] ?? null, current: actual[path] ?? null })) },
  }
}

export function reviewWorkingHouseBinding(
  oldBytes: Buffer, accountBytes: Buffer, expectedOldBlob: string, reviewedPaths: readonly string[],
) {
  assert.equal(gitBlob(oldBytes), expectedOldBlob, 'Working-house original blob differs from review target')
  const account = JSON.parse(accountBytes.toString('utf8'))
  assert.equal(account.gitBlobs?.[workingHousePath], expectedOldBlob, 'Source account is not bound to the reviewed original')
  const result = reviewImplementationBinding(oldBytes, expectedOldBlob, reviewedPaths, 'Working-house')
  // The saved document is globally checked, not itself a discipline input.
  // Touch precisely this one source-account entry, never repin other findings.
  const nextAccount = { ...account, gitBlobs: { ...account.gitBlobs, [workingHousePath]: result.report.newBlob } }
  return { ...result, accountBytes: encode(nextAccount) }
}

/** The checked Study-bay request is not a source-account entry. Its exact
 * admitted wall-bay trial and all other choices must remain unchanged. */
export function reviewStudyBayBinding(oldBytes: Buffer, expectedOldBlob: string, reviewedPaths: readonly string[]) {
  assert.equal(gitBlob(oldBytes), expectedOldBlob, 'Study-bay original blob differs from review target')
  const old = JSON.parse(oldBytes.toString('utf8'))
  assert.ok(old.stages?.studyRoomKit?.wallBayTrial && old.stages?.distributedFloor,
    'Expected the saved Study-bay trial and its distributed-floor choice')
  return reviewImplementationBinding(oldBytes, expectedOldBlob, reviewedPaths, 'Study-bay')
}

function run(rawArgs: readonly string[]) {
  const studyBay = rawArgs[0] === '--study-bay'
  const args = studyBay ? rawArgs.slice(1) : rawArgs
  assert.ok(args.length >= 3 && ['--review', '--write'].includes(args[0]!),
    'Usage: review-working-house-binding.ts [--study-bay] (--review|--write) EXPECTED_OLD_DOCUMENT_GIT_BLOB REVIEWED_IMPLEMENTATION_PATH [...]')
  const [mode, expectedOldBlob, ...paths] = args
  const documentPath = new URL(studyBay ? studyBayPath : workingHousePath, repository), sourceAccountPath = new URL(accountPath, repository)
  const old = readFileSync(documentPath), account = readFileSync(sourceAccountPath)
  if (studyBay) {
    assert.ok(!Object.hasOwn(JSON.parse(account.toString('utf8')).gitBlobs, studyBayPath),
      'Study-bay request unexpectedly belongs to the source account; review the account first')
    const candidate = reviewStudyBayBinding(old, expectedOldBlob!, paths)
    if (mode === '--write') {
      assert.deepEqual(readFileSync(documentPath), old, 'Document changed since review')
      assert.deepEqual(readFileSync(sourceAccountPath), account, 'Source account changed since review')
      try {
        writeFileSync(documentPath, candidate.documentBytes)
        assert.deepEqual(readEngineeringDocumentIdentity(JSON.parse(readFileSync(documentPath, 'utf8'))), candidate.identity)
        assert.deepEqual(readFileSync(sourceAccountPath), account, 'Shared source account changed during Study-bay review')
      } catch (error) {
        writeFileSync(documentPath, old)
        throw error
      }
    }
    console.log(JSON.stringify({ mode, documentPath: studyBayPath, ...candidate.report }, null, 2))
    return
  }
  const candidate = reviewWorkingHouseBinding(old, account, expectedOldBlob!, paths)
  if (mode === '--write') {
    assert.deepEqual(readFileSync(documentPath), old, 'Document changed since review')
    assert.deepEqual(readFileSync(sourceAccountPath), account, 'Source account changed since review')
    try {
      writeFileSync(documentPath, candidate.documentBytes)
      writeFileSync(sourceAccountPath, candidate.accountBytes)
      assert.deepEqual(readEngineeringDocumentIdentity(JSON.parse(readFileSync(documentPath, 'utf8'))), candidate.identity)
    } catch (error) {
      writeFileSync(documentPath, old)
      writeFileSync(sourceAccountPath, account)
      throw error
    }
  }
  console.log(JSON.stringify({ mode, ...candidate.report }, null, 2))
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run(process.argv.slice(2))
