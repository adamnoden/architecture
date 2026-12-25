// Run from repo root: node project/ade/private-study/superseded-error-replay.mjs ARTIFACT old|fixed
// The outgoing revision is corrupted deliberately; the actual worker computes the rejection.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import puppeteer from 'puppeteer'
const root = resolve(process.argv[2]), expectation = process.argv[3]
assert.ok(['old', 'fixed'].includes(expectation))
const entry = '/architecture/room-use.html', files = new Map()
for (const file of readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile())) {
  const path = join(file.parentPath, file.name)
  files.set('/architecture' + path.slice(root.length), readFileSync(path))
}
assert.equal(files.size, 3)
for (const [path, bytes] of files) console.log(path, createHash('sha256').update(bytes).digest('hex'))
const server = createServer((req, res) => {
  if (!files.has(req.url)) return res.writeHead(404).end()
  res.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': req.url.endsWith('.html') ? 'text/html' : req.url.endsWith('.js') ? 'text/javascript' : 'text/css' }).end(files.get(req.url))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  console.log(await browser.version())
  const page = await (await browser.createBrowserContext()).newPage(), pageErrors = []
  page.on('pageerror', e => pageErrors.push(e.message))
  await page.evaluateOnNewDocument(() => {
    const trace = window.race = { sent: [], received: [], delivered: [] }
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (raw, ...args) {
      let data = raw
      if (window.injectCompilerRejection) {
        window.injectCompilerRejection = false
        data = structuredClone(raw)
        data.roomUse.intent.sourceRevision = '0'.repeat(64)
      }
      trace.sent.push({ requestId: data.requestId, revision: data.roomUse.intent.sourceRevision })
      return post.call(this, data, ...args)
    }
    const add = Worker.prototype.addEventListener
    Worker.prototype.addEventListener = function (type, listener, options) {
      if (type !== 'message') return add.call(this, type, listener, options)
      return add.call(this, type, function (event) {
        trace.received.push(event.data)
        const deliver = () => { trace.delivered.push(event.data.requestId); listener.call(this, event) }
        if (trace.received.length === 1) window.releaseHeldActualError = deliver
        else deliver()
      }, options)
    }
  })
  await page.goto('http://127.0.0.1:' + server.address().port + entry)
  await page.waitForSelector('main:not([hidden])')
  await page.click('#find-study')
  const read = id => page.$eval('#' + id, el => el.textContent)
  const raw = () => page.evaluate(() => localStorage.getItem('ovid-room-use-draft/1'))
  const error = () => read('error')
  const blank = async () => {
    assert.equal(await read('receipt'), '')
    assert.equal(await page.$eval('#review-panel', el => el.hidden), true)
    assert.equal(await page.$eval('#commit', el => el.disabled), true)
    assert.equal(JSON.parse(await read('current-room-receipt')).intent.use, 'study')
    assert.equal(await raw(), null)
  }
  const workerError = /Room-use source revision is stale or invalid/
  await page.select('#room-use', 'dry-reading-room')
  await page.evaluate(() => { window.injectCompilerRejection = true })
  await page.click('#review')
  await page.waitForFunction(() => Boolean(window.releaseHeldActualError))
  const held = await page.evaluate(() => window.race.received[0])
  assert.match(held.error, workerError)
  assert.equal(await error(), '')
  await blank()
  // Begin-only action: actual file chooser, cancellation (no file input change).
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('#import')])
  await chooser.cancel()
  assert.equal(await error(), '')
  assert.equal(await raw(), null)
  assert.equal(await page.evaluate(() => window.race.delivered.length), 0)
  await page.evaluate(async () => {
    window.releaseHeldActualError()
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
  await page.waitForSelector('#review:enabled')
  assert.deepEqual(await page.evaluate(() => window.race.delivered), [held.requestId])
  await blank()
  if (expectation === 'old') assert.match(await error(), workerError)
  else {
    assert.equal(await error(), '', 'superseded authentic worker error must stay hidden')
    assert.equal(await read('notice'), 'Review superseded. Review room use again.')
  }
  console.log('Chooser cancellation superseded authentic worker error:', (await error()) || '(none)', '| notice:', await read('notice'))
  // Fresh current worker error must still be visible.
  await page.evaluate(() => { window.injectCompilerRejection = true })
  await page.click('#review')
  await page.waitForFunction(() => document.querySelector('#error').textContent.includes('Room-use source revision is stale or invalid'))
  assert.match((await page.evaluate(() => window.race.received[1])).error, workerError)
  await blank()
  await page.waitForSelector('#review:enabled')
  console.log('Current worker rejection remains visible')
  await page.click('#review')
  await page.waitForSelector('#commit:enabled')
  assert.equal(await error(), '')
  const review = JSON.parse(await read('receipt')).proposed
  assert.equal(review.intent.use, 'dry-reading-room')
  assert.ok(review.evidence.rows.every(row => row.state === 'withdrawn' && !Object.hasOwn(row, 'comparisonDigest')))
  assert.equal(await raw(), null)
  const trace = await page.evaluate(() => window.race)
  assert.equal(trace.sent.length, 3)
  assert.ok(trace.sent[0].revision === trace.sent[1].revision && trace.sent[0].revision === '0'.repeat(64))
  assert.notEqual(trace.sent[2].revision, trace.sent[0].revision)
  assert.deepEqual(trace.delivered, trace.received.map(received => received.requestId))
  assert.deepEqual(pageErrors, [])
  console.log('Current genuine review recovered; checkpoint unchanged')
} finally {
  await browser?.close()
  server.close()
}
