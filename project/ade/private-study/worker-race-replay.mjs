// Disposable real-worker review. The first authentic compiler reply is delayed,
// not replaced. A separate transport-integrity control changes one returned field.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'
import puppeteer from 'puppeteer'

const root = process.argv[2]
const entry = '/architecture/room-use.html'
const files = new Map()
for (const file of readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile())) {
  const path = join(file.parentPath, file.name)
  files.set('/architecture' + path.slice(root.length), readFileSync(path))
}
assert.equal(files.size, 3)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
for (const [path, bytes] of files) console.log(path, hash(bytes))
const server = createServer((req, res) => {
  if (!files.has(req.url)) return res.writeHead(404).end()
  res.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': req.url.endsWith('.html') ? 'text/html' : req.url.endsWith('.js') ? 'text/javascript' : 'text/css' }).end(files.get(req.url))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
const downloads = await mkdtemp(join(tmpdir(), 'ade-worker-race-'))
try {
  browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  console.log(await browser.version())
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.evaluateOnNewDocument(() => {
    const trace = window.workerTrace = { sent: [], received: [], delivered: [] }
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (message, ...args) {
      trace.sent.push(message.requestId)
      return post.call(this, message, ...args)
    }
    const add = Worker.prototype.addEventListener
    Worker.prototype.addEventListener = function (type, listener, options) {
      if (type !== 'message') return add.call(this, type, listener, options)
      return add.call(this, type, function (event) {
        const id = event.data.requestId
        trace.received.push(id)
        const deliver = value => { trace.delivered.push(id); listener.call(this, value) }
        if (trace.received.length === 1) {
          window.deliverHeldReview = () => deliver(event)
        } else if (window.corruptNextReview) {
          window.corruptNextReview = false
          // Only the transport control is altered. It starts with a real worker result.
          const data = structuredClone(event.data)
          data.review.intent.sourceRevision = '0'.repeat(64)
          deliver(new MessageEvent('message', { data }))
        } else deliver(event)
      }, options)
    }
  })
  await page.goto('http://127.0.0.1:' + server.address().port + entry)
  await page.waitForSelector('main:not([hidden])')
  await page.click('#find-study')
  const key = 'ovid-room-use-draft/1'
  const raw = () => page.evaluate(k => localStorage.getItem(k), key)
  const receipt = () => page.$eval('#receipt', el => el.textContent)
  const blank = async () => {
    assert.equal(await receipt(), '')
    assert.equal(await page.$eval('#review-panel', el => el.hidden), true)
    assert.equal(await page.$eval('#commit', el => el.disabled), true)
    assert.equal(await page.$eval('#current-room-receipt', el => JSON.parse(el.textContent).intent.use), 'study')
    assert.equal(await page.$eval('#plan-status', el => el.dataset.mode), 'accepted')
    for (const id of ['geometry-status', 'changed-outputs', 'proposal-status', 'evidence-rows', 'schedule-rows']) {
      assert.equal(await page.$eval('#' + id, el => el.textContent), '', id)
    }
    assert.equal(await raw(), null)
  }
  const ready = () => page.waitForSelector('#commit:enabled')
  await page.select('#room-use', 'dry-reading-room')
  await page.click('#review')
  await page.waitForFunction(() => Boolean(window.deliverHeldReview))
  await blank()
  // Supersede the in-flight reply via real selection and then submit again.
  await page.select('#room-use', 'study')
  await blank()
  await page.select('#room-use', 'dry-reading-room')
  await page.click('#review')
  await ready()
  const fresh = await receipt()
  assert.equal(JSON.parse(fresh).proposed.intent.use, 'dry-reading-room')
  assert.equal(JSON.parse(fresh).proposed.evidence.rows.length, 4)
  assert.ok(JSON.parse(fresh).proposed.evidence.rows.every(r => r.state === 'withdrawn' && !Object.hasOwn(r, 'comparisonDigest')))
  await page.evaluate(() => window.deliverHeldReview())
  // The actual stale callback runs and its queued continuation settles before inspection.
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)))
  const trace = await page.evaluate(() => window.workerTrace)
  assert.equal(trace.sent.length, 2)
  assert.deepEqual(trace.received, trace.sent)
  assert.deepEqual(trace.delivered, [trace.sent[1], trace.sent[0]])
  assert.notEqual(trace.sent[0], trace.sent[1])
  assert.equal(await receipt(), fresh)
  assert.equal(await raw(), null)
  console.log('Authentic reversed worker reply order; fresh receipt retained, draft unchanged')

  // Transport integrity failure: change only revision in the next genuine reply,
  // then repeat the same supported operation with unmodified output.
  await page.select('#room-use', 'study')
  await blank()
  await page.select('#room-use', 'dry-reading-room')
  await page.evaluate(() => { window.corruptNextReview = true })
  await page.click('#review')
  await page.waitForFunction(() => document.querySelector('#error').textContent.includes('does not match the selected room use and source revision'))
  await blank()
  await page.click('#review')
  await ready()
  assert.equal(await receipt(), fresh)
  assert.equal(await raw(), null)
  assert.equal(await page.evaluate(() => window.workerTrace.sent.length), 4)
  assert.deepEqual(errors, [])
  console.log('Corrupted transport rejected; exact authentic review recovered without draft write')

  // A malformed portable intent must clear even a previously completed, unkept
  // review. The real chooser and file reader exercise the private import path.
  const malformed = join(downloads, 'malformed.json')
  await writeFile(malformed, '{')
  const choose = async file => {
    const [picker] = await Promise.all([page.waitForFileChooser(), page.click('#import')])
    await picker.accept([file])
  }
  await choose(malformed)
  await page.waitForFunction(() => document.querySelector('#error').textContent.includes('Import rejected.'))
  await blank()
  const portable = join(downloads, 'portable.json')
  await writeFile(portable, JSON.stringify(JSON.parse(fresh).proposed.intent))
  await choose(portable)
  await ready()
  assert.equal(await receipt(), fresh)
  assert.equal(await raw(), null)
  assert.equal(await page.evaluate(() => window.workerTrace.sent.length), 5)
  console.log('Malformed actual file chooser clears a live proposal; valid intent restores exact review')
} finally {
  await browser?.close()
  server.close()
  await rm(downloads, { recursive: true, force: true })
}
