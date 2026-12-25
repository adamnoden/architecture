import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sha256SemanticFingerprint, stableJsonStringify } from '../compiler/core/identity.js'
import { readEngineeringDocumentIdentity, readSteelPrecastDocument } from '../compiler/reference-house/current-design/engineering-document.js'

export const workingHousePath = 'project/ccr/studies/working-house-comparison.json'
export const studyBayPath = 'project/ias/studies/removable-study-bay/request.json'
export const acceptedReplayPaths = [
  'project/rwt/studies/failure-replay/existing.json',
  'project/rwt/studies/failure-replay/higher-rims.json',
  'project/rwt/studies/failure-replay/low-rims.json',
  'project/had/studies/plant-exchange-operation/existing.document.json',
  'project/had/studies/plant-exchange-operation/failing.document.json',
  'project/had/studies/plant-exchange-operation/wider.document.json',
] as const
export const acceptedSavedDocumentPaths = [workingHousePath, studyBayPath, ...acceptedReplayPaths] as const
const accountPath = 'project/ccr/studies/source-coverage.json'
const repository = new URL('../', import.meta.url)
const gitBlob = (bytes: Buffer) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const encode = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const choices = (document: { schema: unknown, design: unknown, stages: unknown }) =>
  ({ schema: document.schema, design: document.design, stages: document.stages })

/** Explicit review repair ONLY for an implementation-only change to one of the
 * eight enumerated saved documents. Never admit a stale document, invent a binding,
 * alter choices or repin an existing result. Their producers must rerun. */
function reviewImplementationBinding(
  oldBytes: Buffer, expectedOldBlob: string, reviewedPaths: readonly string[], label: string,
  sameDesignReference?: ReturnType<typeof readSteelPrecastDocument>,
) {
  assert.match(expectedOldBlob, /^[a-f0-9]{40}$/)
  assert.equal(gitBlob(oldBytes), expectedOldBlob, `${label} original blob differs from review target`)
  const old = JSON.parse(oldBytes.toString('utf8'))
  assert.deepEqual(Object.keys(old).sort(), ['bindings', 'design', 'schema', 'stages'])
  assert.equal(old.schema, 'current-engineering-document/1')
  assert.deepEqual(Object.keys(old.bindings).sort(), ['authoredDefaults', 'disciplines', 'implementations'])
  assert.ok(reviewedPaths.length && new Set(reviewedPaths).size === reviewedPaths.length, 'Name distinct reviewed implementation paths')

  const current = sameDesignReference ?? readSteelPrecastDocument(old.design)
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
  assert.equal(stableJsonStringify(JSON.parse(documentBytes.toString('utf8'))), stableJsonStringify(candidate), 'Serialized candidate differs from admitted document')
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

type ReplayInput = { path: string, oldBytes: Buffer, expectedOldBlob: string }

/** These six inputs are live accepted examples, not their derived receipts.
 * Review their entire fixed inventory; reject a missing, unauthorized, duplicate,
 * wrongly staged or differently authored original before changing any file. */
export function reviewAcceptedReplayBindings(
  inputs: readonly ReplayInput[], accountBytes: Buffer, reviewedPaths: readonly string[],
) {
  assert.deepEqual(inputs.map(row => row.path).sort(), [...acceptedReplayPaths].sort(), 'Require the complete enumerated six accepted replay documents')
  const account = JSON.parse(accountBytes.toString('utf8'))
  const originals = acceptedReplayPaths.map(path => {
    const row = inputs.find(value => value.path === path)!
    assert.match(row.expectedOldBlob, /^[a-f0-9]{40}$/)
    assert.equal(gitBlob(row.oldBytes), row.expectedOldBlob, `${path}: original blob differs from review target`)
    assert.ok(!Object.hasOwn(account.gitBlobs, path), `${path}: replay unexpectedly belongs to the source account; review the account first`)
    const old = JSON.parse(row.oldBytes.toString('utf8'))
    const expectedStages = path.startsWith('project/rwt/') ? ['eastGroundReceiving'] : ['inletSourceEnvelope', 'roofPitch']
    assert.deepEqual(Object.keys(old.stages).sort(), expectedStages, `${path}: unexpected authored replay stages`)
    return { ...row, old }
  })
  // The same exact authored design admits the same current binding map; no
  // result or stage is cached. Every original and candidate is independently
  // admitted by readEngineeringDocumentIdentity in reviewImplementationBinding.
  const design = stableJsonStringify(originals[0]!.old.design)
  for (const row of originals) assert.equal(stableJsonStringify(row.old.design), design, `${row.path}: differing authored design needs separate review`)
  const current = readSteelPrecastDocument(originals[0]!.old.design)
  return originals.map(row => ({ path: row.path,
    ...reviewImplementationBinding(row.oldBytes, row.expectedOldBlob, reviewedPaths, row.path, current),
  }))
}

function runAcceptedReplays(args: readonly string[]) {
  const mode = args[0], separator = args.indexOf('--originals')
  assert.ok(['--review', '--write'].includes(mode!) && separator >= 2,
    'Usage: review-working-house-binding.ts --accepted-replays (--review|--write) REVIEWED_IMPLEMENTATION_PATH [...] --originals REPLAY_PATH=ORIGINAL_GIT_BLOB [...]')
  const paths = args.slice(1, separator)
  const records = args.slice(separator + 1).map(value => {
    const [path, expectedOldBlob, extra] = value.split('=')
    assert.ok(path && expectedOldBlob && extra === undefined, 'Expected REPLAY_PATH=ORIGINAL_GIT_BLOB')
    return { path, expectedOldBlob }
  })
  assert.deepEqual(records.map(row => row.path).sort(), [...acceptedReplayPaths].sort(), 'Require the complete enumerated six accepted replay documents')
  const sourceAccountPath = new URL(accountPath, repository), account = readFileSync(sourceAccountPath)
  const inputs = records.map(row => ({ ...row, oldBytes: readFileSync(new URL(row.path, repository)) }))
  const candidates = reviewAcceptedReplayBindings(inputs, account, paths)
  if (mode === '--write') {
    for (const row of inputs) assert.deepEqual(readFileSync(new URL(row.path, repository)), row.oldBytes, `${row.path}: document changed since review`)
    assert.deepEqual(readFileSync(sourceAccountPath), account, 'Source account changed since review')
    for (const { path, current } of candidates[0]!.report.changed) {
      assert.equal(gitBlob(readFileSync(new URL(path, repository))), current, `${path}: implementation changed since review`)
    }
    try {
      for (const row of candidates) writeFileSync(new URL(row.path, repository), row.documentBytes)
      for (const row of candidates) {
        const written = readFileSync(new URL(row.path, repository))
        assert.deepEqual(written, row.documentBytes, `${row.path}: written bytes differ from admitted candidate`)
        assert.deepEqual(readEngineeringDocumentIdentity(JSON.parse(written.toString('utf8'))), row.identity,
          `${row.path}: written document no longer admits the reviewed identity`)
      }
      assert.deepEqual(readFileSync(sourceAccountPath), account, 'Shared source account changed during accepted replay review')
    } catch (error) {
      for (const row of inputs) writeFileSync(new URL(row.path, repository), row.oldBytes)
      throw error
    }
  }
  console.log(JSON.stringify({ mode, documents: candidates.map(row => ({ documentPath: row.path, ...row.report })) }, null, 2))
}

function run(rawArgs: readonly string[]) {
  if (rawArgs[0] === '--accepted-replays') return runAcceptedReplays(rawArgs.slice(1))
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
