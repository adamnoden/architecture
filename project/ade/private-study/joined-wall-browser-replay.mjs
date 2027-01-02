// Isolated diagnostic only. This is NOT the integrated Study UI, its draft
// history, entry authorization or a public release. Run at repository root:
// PUPPETEER_EXECUTABLE_PATH=/path/to/chrome node --import tsx \
//   project/ade/private-study/joined-wall-browser-replay.mjs /tmp/unique-proof
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { build } from 'esbuild'
import puppeteer from 'puppeteer'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { loadJoinedWallReference } from './joined-wall-reference.js'

const [arg] = process.argv.slice(2)
assert.ok(arg, 'Specify a new disposable output directory, not a site build')
const output = resolve(arg)
await mkdir(output, { recursive: true })
assert.equal((await readdir(output)).length, 0, 'Use a fresh evidence directory')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const json = value => JSON.stringify(value)
const hashJson = value => sha(json(value))
const save = (name, bytes) => writeFile(join(output, name), bytes)
const design = readGeorgianDesignSnapshot()
const native = await loadJoinedWallReference(design)
const receipt = native.receipt
const expected = {
  candidateId: receipt.candidateId,
  operation: receipt.operation,
  before: { groundHash: receipt.before.groundHash, firstHash: receipt.before.firstHash },
  after: { groundHash: receipt.after.groundHash, firstHash: receipt.after.firstHash },
  changes: receipt.changes,
  effects: receipt.effects,
  ordinaryRejection: receipt.ordinaryRejection,
  adverseRejection: receipt.adverseRejection,
}
assert.deepEqual(receipt.controls, {
  groundChanged: true, firstUnchanged: true, openingRowUnchanged: true, openingCutoutUnchanged: true,
})
assert.equal(receipt.changes.length, 7)
assert.equal(receipt.before.openingRow.openingId, 'GROUND/cloak-door')
assert.deepEqual(receipt.before.openingRow.axisIntervalMm, [1700, 2500])
assert.equal(receipt.after.hostNodes[0].point.y - receipt.before.hostNodes[0].point.y, 100)
assert.equal(receipt.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
assert.equal(receipt.occupiedServices.status, 'unavailable')
assert.equal(receipt.selectedWaterEvent.status, 'unavailable')
assert.equal(receipt.stairCorrespondence, null)
assert.ok(receipt.effects.some(effect => effect.action === 'stale' && effect.consumerId === 'study-fitted'))
assert.ok(receipt.effects.some(effect => effect.action === 'stale' && effect.consumerId === 'cloak-installation-evidence'))
assert.notEqual(receipt.before.groundHash, receipt.after.groundHash)
assert.equal(receipt.before.firstHash, receipt.after.firstHash)
assert.equal(receipt.before.openingRowHash, receipt.after.openingRowHash)
assert.equal(receipt.before.openingCutoutHash, receipt.after.openingCutoutHash)
assert.equal(receipt.ordinaryRejection.code, 'unsupported-operation')
assert.ok(['geometry-invalid', 'unsupported-topology'].includes(receipt.adverseRejection.code))
const area = boxes => boxes.reduce((sum, box) => sum + box.width * box.depth, 0)
for (const [id, delta] of [['GROUND/G-STUDY', 140000], ['GROUND/G-CLOAK', -140000]]) {
  const room = receipt.changes.find(item => item.objectId === id && item.field === 'boxes')
  assert.equal(area(room.after) - area(room.before), delta)
}
assert.notEqual(native.beforeSvg, native.afterSvg)

// Bundle the candidate's exact browser entry and all actual compiler
// dependencies; no alias, replacement, native receipt, or mock computed value
// enters this browser program. Only its source snapshot arrives over HTTP.
const browserEntry = `
import { compareJoinedWallInBrowser } from './joined-wall-browser.ts'
const el = id => document.getElementById(id)
el('run').addEventListener('click', async () => {
  el('run').disabled = true
  try {
    const response = await fetch('/input.json', { cache: 'no-store' })
    if (!response.ok) throw new Error('Source unavailable')
    const actual = await compareJoinedWallInBrowser(await response.json())
    el('receipt').textContent = JSON.stringify(actual.receipt)
    el('before').src = 'data:image/svg+xml,' + encodeURIComponent(actual.beforeSvg)
    el('after').src = 'data:image/svg+xml,' + encodeURIComponent(actual.afterSvg)
    await Promise.all([el('before').decode(), el('after').decode()])
    el('status').textContent = 'Browser result available (diagnostic only)'
    el('status').dataset.state = 'complete'
  } catch (error) {
    el('status').textContent = String(error)
    el('status').dataset.state = 'failed'
  } finally {
    el('run').disabled = false
  }
})
`
const result = await build({
  stdin: { contents: browserEntry, sourcefile: 'joined-wall-diagnostic-entry.ts', resolveDir: resolve('project/ade/private-study'), loader: 'ts' },
  bundle: true,
  platform: 'browser',
  format: 'iife',
  write: false,
  target: 'chrome120',
  metafile: true,
})
assert.equal(result.outputFiles.length, 1)
const script = result.outputFiles[0].contents
const paths = Object.keys(result.metafile.inputs)
assert.ok(paths.some(path => path.endsWith('/joined-wall-browser.ts')))
assert.ok(paths.some(path => path.endsWith('/current-design/edit.ts')))
assert.ok(paths.some(path => path.endsWith('/current-design/candidate-plan.ts')))
const input = json(native.input)
assert.equal(input, json(design))
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Private joined-wall browser diagnostic</title>
<style>body{font:16px system-ui,sans-serif;color:#282828;max-width:1260px;margin:32px auto;padding:0 24px}
section{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0}img{width:100%;border:1px solid #bbb}
pre{overflow:auto;max-height:300px;border:1px solid #bbb;padding:12px;white-space:pre-wrap}
figcaption{padding:8px 0;font-weight:600}</style></head>
<body><h1>Joined-wall diagnostic — isolated browser only</h1>
<p>Fixed nominal geometry comparison. No integrated Study editor, authored house change, or technical admission.</p>
<button id="run" type="button">Run actual browser compiler</button><p id="status" role="status"></p>
<section><figure><img id="before" alt="Nominal candidate before"><figcaption>Before</figcaption></figure>
<figure><img id="after" alt="Nominal candidate after"><figcaption>After</figcaption></figure></section>
<details><summary>Actual browser transaction receipt</summary><pre id="receipt"></pre></details>
<script src="/diagnostic.js"></script></body></html>`
await save('diagnostic.html', html)
await save('diagnostic.js', script)
await save('input.json', input)
await save('native-receipt.json', json(receipt))
await save('native-before.svg', native.beforeSvg)
await save('native-after.svg', native.afterSvg)
await save('browser-metafile.json', json(result.metafile))

const resources = new Map([
  ['/', ['text/html', html]],
  ['/input.json', ['application/json', input]],
  ['/diagnostic.js', ['text/javascript', script]],
])
const requests = []
const server = createServer((req, res) => {
  requests.push(req.url)
  const item = resources.get(req.url)
  if (!item) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': item[0], 'Cache-Control': 'no-store' }).end(item[1])
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
  await page.goto('http://127.0.0.1:' + server.address().port + '/')
  await page.click('#run')
  await page.waitForFunction(() => ['complete','failed'].includes(document.querySelector('#status').dataset.state), { timeout: 15000 })
  assert.equal(await page.$eval('#status', element => element.dataset.state), 'complete',
    await page.$eval('#status', element => element.textContent))
  const browserRaw = await page.$eval('#receipt', element => element.textContent)
  assert.equal(browserRaw, json(expected))
  const diagrams = {}
  for (const [name, nativeSvg] of [['before', native.beforeSvg], ['after', native.afterSvg]]) {
    const raw = await page.$eval('#' + name, element => decodeURIComponent(element.getAttribute('src').slice('data:image/svg+xml,'.length)))
    assert.equal(raw, nativeSvg, name + ' SVG differs from native')
    await save('browser-' + name + '.svg', raw)
    diagrams[name] = sha(raw)
  }
  assert.deepEqual(errors, [])
  assert.equal(requests.filter(path => path === '/input.json').length, 1)
  await save('browser-receipt.json', browserRaw)
  await page.screenshot({ path: join(output, 'browser-diagnostic.png'), fullPage: true })
  // Bound source bytes explicitly, not just the package lock or the bundle name.
  const sourcePaths = paths.filter(path => path.endsWith('.ts') && !path.includes('diagnostic-entry')).sort()
  const sourceSha256 = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha(await readFile(resolve(path)))])))
  for (const path of ['project/ade/private-study/joined-wall-reference.ts','project/ade/private-study/joined-wall-browser-replay.mjs',
    'compiler/reference-house/current-design/compile.ts','package-lock.json']) sourceSha256[path] = sha(await readFile(path))
  const manifest = {
    scope: 'isolated private joined-wall browser diagnostic; not integrated Study UI evidence',
    head: execFileSync('git', ['rev-parse','HEAD'], { encoding: 'utf8' }).trim(),
    browser: await browser.version(),
    sourceSha256,
    inputSha256: sha(input),
    browserBundleSha256: sha(script),
    diagnosticHtmlSha256: sha(html),
    nativeReceiptSha256: hashJson(receipt),
    browserReceiptSha256: sha(browserRaw),
    expectedReceiptSha256: hashJson(expected),
    diagrams,
    controls: receipt.controls,
    beforePlanDigest: receipt.before.planDigest,
    afterPlanDigest: receipt.after.planDigest,
    ordinaryRejection: receipt.ordinaryRejection,
    adverseRejection: receipt.adverseRejection,
    withheld: { status: receipt.status, occupiedServices: receipt.occupiedServices, selectedWaterEvent: receipt.selectedWaterEvent, stairCorrespondence: receipt.stairCorrespondence },
  }
  await save('manifest.json', json(manifest))
  console.log('Isolated diagnostic PASSED', manifest.browser, manifest.browserReceiptSha256,
    manifest.diagrams, 'input', manifest.inputSha256, 'bundle', manifest.browserBundleSha256)
} finally {
  await browser?.close()
  server.close()
}
