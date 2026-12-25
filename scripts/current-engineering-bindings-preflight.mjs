import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'

const family = 'current-engineering-document/'
const schema = family + '1'
const groups = ['authoredDefaults', 'disciplines', 'implementations']
export const acceptedPaths = Object.freeze([
  'project/ccr/studies/working-house-comparison.json',
  'project/had/studies/plant-exchange-operation/existing.document.json',
  'project/had/studies/plant-exchange-operation/failing.document.json',
  'project/had/studies/plant-exchange-operation/wider.document.json',
  'project/ias/studies/removable-study-bay/request.json',
  'project/rwt/studies/failure-replay/existing.json',
  'project/rwt/studies/failure-replay/higher-rims.json',
  'project/rwt/studies/failure-replay/low-rims.json',
])
// The existing current-design-stair-route test explicitly requires this old
// saved comparator to be stale. Never refresh it with today's documents.
export const historical = Object.freeze({
  'compiler/reference-house/fixtures/stair-route-2d61c828.json': '6d4668bc0fef2e9f687586f43a957f0884b7ddb5',
})
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const sorted = x => [...x].sort()
const decoder = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const staleBindingError = 'Stale engineering source or implementation binding; explicitly read and review a refreshed document'
const error = e => e instanceof Error ? e.message : String(e)
export const gitBlob = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')

// Compare all identities; missing and unexpected maps/keys are never invisible.
export function bindingDelta(saved, observed) {
  if (!object(saved) || !object(observed)) throw Error('Malformed binding map')
  const extras = sorted(new Set([...Object.keys(saved), ...Object.keys(observed)])).filter(k => !groups.includes(k))
  if (extras.length) throw Error('Unknown binding groups: ' + extras.join(', '))
  const changes = []
  for (const group of groups) {
    const old = saved[group], now = observed[group]
    if (!object(old) || !object(now)) throw Error('Malformed binding group: ' + group)
    const valid = group === 'disciplines' ? /^[0-9a-f]{64}$/ : /^[0-9a-f]{40}$/
    for (const key of sorted(new Set([...Object.keys(old), ...Object.keys(now)]))) {
      const had = Object.hasOwn(old,key), has = Object.hasOwn(now,key)
      if ((had && (typeof old[key] !== 'string' || !valid.test(old[key]))) ||
          (has && (typeof now[key] !== 'string' || !valid.test(now[key])))) throw Error('Malformed binding identity: ' + group + '/' + key)
      if (!had || !has || old[key] !== now[key]) changes.push({
        group, key, kind: !had ? 'added' : !has ? 'removed' : 'changed',
        before: had ? old[key] : null, after: has ? now[key] : null,
      })
    }
  }
  return changes
}

// All JSON is parsed once, including schema strings represented by escapes.
// Record top-level and nested instances, not a grep-only count.
function instances(root) {
  const found = [], pending = [[root,'']]
  while (pending.length) {
    const [value,pointer] = pending.pop()
    if (value === null || typeof value !== 'object') continue
    if (typeof value.schema === 'string' && value.schema.startsWith(family))
      found.push({ pointer, schema: value.schema })
    for (const [key,child] of Object.entries(value)) {
      if (child !== null && typeof child === 'object') pending.push([child,pointer+'/'+key.replaceAll('~','~0').replaceAll('/','~1')])
    }
  }
  return found
}

// Count raw schema property/string pairs, including escaped key/value spellings.
// JSON.parse alone loses overwritten duplicate keys or duplicate parent objects.
// Comparing the lexical count with parsed hits refuses concealed family docs,
// without imposing a new serialization convention on unrelated JSON.
function lexicalInstances(raw) {
  const token = /"(?:[^"\\]|\\[\s\S])*"/g
  const stringValue = /"(?:[^"\\]|\\[\s\S])*"/y
  let count = 0
  for (let match; (match=token.exec(raw));) {
    if (match[0]!=='"schema"' && (!match[0].includes('\\') || JSON.parse(match[0])!=='schema')) continue
    let i=token.lastIndex
    while (/\s/.test(raw[i]??'')) i++
    if (raw[i++]!==':') continue
    while (/\s/.test(raw[i]??'')) i++
    if(raw[i]!=='"') continue
    stringValue.lastIndex=i
    const value=stringValue.exec(raw)
    if(value && JSON.parse(value[0]).startsWith(family)) count++
  }
  return count
}

// No writer. Functions are supplied by the real canonical compiler in main().
// Only diagnostics are cached by exact design; every current document gets
// independent canonical admission, including when another document is stale.
export function inspectDocuments(entries, { readIdentity, readFreshBindings }) {
  const expected = new Set([...acceptedPaths,...Object.keys(historical)])
  const seen = new Set(), found = [], problems = [], documents = [], cache = new Map()
  const start = performance.now()
  let count = 0, bytesRead = 0
  for (const {path, blob, bytes} of entries) {
    count++; bytesRead += bytes.length
    if (seen.has(path)) { problems.push({path,error:'Duplicate tracked path'}); continue }
    seen.add(path)
    if (gitBlob(bytes) !== blob) { problems.push({path,error:'Tracked blob mismatch'}); continue }
    let parsed, raw
    try { raw = decoder.decode(bytes); parsed = JSON.parse(raw) }
    catch(e) { problems.push({path,error:'Malformed tracked JSON: '+error(e)}); continue }
    const hits = instances(parsed)
    if (lexicalInstances(raw)!==hits.length) {
      problems.push({path,error:'Ambiguous or concealed engineering document schema'})
      continue
    }
    if (!hits.length) {
      if (expected.has(path)) problems.push({path,error:'Expected engineering document schema missing'})
      continue
    }
    found.push({path,blob,hits})
    if (!expected.has(path) || hits.length !== 1 || hits[0].pointer !== '' || hits[0].schema !== schema) {
      problems.push({path,error:'Unreviewed engineering document inventory or schema',hits})
      continue
    }
    if (Object.hasOwn(historical,path)) {
      if (blob !== historical[path]) problems.push({path,error:'Historical stale fixture identity changed'})
      else documents.push({path,blob,parsed,historical:true})
      continue
    }
    if (!bytes.equals(Buffer.from(JSON.stringify(parsed,null,2)+'\n'))) {
      problems.push({path,error:'Noncanonical current document serialization (including possible duplicate keys)'})
      continue
    }
    documents.push({path,blob,parsed})
  }
  for (const path of sorted(expected)) if (!seen.has(path)) problems.push({path,error:'Missing tracked engineering document'})
  const scanMs = performance.now()-start
  const outcomes = []
  for (const {path,blob,parsed,historical:isHistorical} of documents) {
    if (isHistorical) {
      try { readIdentity(parsed); problems.push({path,error:'Historical fixture unexpectedly admitted'}) }
      catch(e) { if(error(e)!==staleBindingError) problems.push({path,error:'Historical stale fixture failed unexpectedly: '+error(e)}) }
      continue
    }
    try {
      const identity = readIdentity(parsed)
      outcomes.push({path,blob,admitted:true,identity,changes:[]})
    } catch(e) {
      let changes = null, diagnosticError = null
      try {
        const key = JSON.stringify(parsed.design)
        if (!cache.has(key)) cache.set(key, readFreshBindings(parsed.design))
        changes = bindingDelta(parsed.bindings, cache.get(key))
      } catch (detail) { diagnosticError = error(detail) }
      const message = error(e)
      outcomes.push({path,blob,admitted:false,error:message,changes,diagnosticError})
      problems.push({path,error:message})
    }
  }
  return {
    schema:'current-engineering-bindings-preflight/1',
    passed:problems.length===0 && outcomes.length===acceptedPaths.length,
    scannedJsonFiles:count, scannedJsonBytes:bytesRead,
    inventory:found.sort((a,b)=>a.path.localeCompare(b.path)),
    documents:outcomes.sort((a,b)=>a.path.localeCompare(b.path)), problems,
    elapsed:{scanMs,admissionMs:performance.now()-start-scanMs},
  }
}

export function assertTrackedFlags(output) {
  for (const row of output.split('\0').filter(Boolean)) {
    // ls-files -v: lowercase = assume-unchanged; S = skip-worktree.
    if (!row.startsWith('H ')) throw Error('Hidden or invalid tracked index state: '+row)
  }
}

export async function main(argv = process.argv.slice(2)) {
  if (argv.length!==1 || !/^[0-9a-f]{40}$/.test(argv[0])) throw Error('Supply the exact expected checkout SHA')
  const root = fileURLToPath(new URL('../',import.meta.url))
  const git = (...args) => execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false','-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024})
  const assertCheckout = () => {
    if(git('rev-parse','HEAD').trim()!==argv[0]) throw Error('Wrong checkout SHA')
    assertTrackedFlags(git('ls-files','-v','-z'))
    if(git('status','--porcelain=v1','--untracked-files=all').length) throw Error('Checkout must be clean')
  }
  assertCheckout()
  const rows = git('ls-files','--stage','-z').split('\0').filter(Boolean)
  function* entries() {
    for (const row of rows) {
      const match = /^(\d+) ([0-9a-f]{40}) (\d)\t([\s\S]+)$/.exec(row)
      if (!match || match[3]!=='0') throw Error('Malformed or unmerged tracked entry')
      const [,mode,blob,,path] = match
      if (!path.endsWith('.json')) continue
      const absolute = resolve(root,path)
      if (!['100644','100755'].includes(mode) || !lstatSync(absolute).isFile()) throw Error('Nonregular tracked JSON: '+path)
      yield {path,blob,bytes:readFileSync(absolute)}
    }
  }
  const {readEngineeringDocumentIdentity,readSteelPrecastDocument} =
    await import('../compiler/reference-house/current-design/engineering-document.js')
  const report = inspectDocuments(entries(), {
    readIdentity:readEngineeringDocumentIdentity,
    readFreshBindings:design=>readSteelPrecastDocument(design).bindings,
  })
  assertCheckout()
  process.stdout.write(JSON.stringify({head:argv[0],...report},null,2)+'\n')
  if (!report.passed) process.exitCode=1
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  main().catch(e=>{console.error('Engineering binding preflight refused: '+error(e));process.exitCode=1})
