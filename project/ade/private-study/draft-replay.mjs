// Disposable, synthetic private editor exercise. No user profile or Pages assembly.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import puppeteer from 'puppeteer'

const root = process.argv[2]
const files = new Map()
for (const file of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue
  const path = join(file.parentPath, file.name)
  files.set('/architecture' + path.slice(root.length), await readFile(path))
}
assert.equal(files.size, 3)
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }
const server = createServer((req, res) => {
  if (!files.has(req.url)) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': mime[extname(req.url)], 'Cache-Control': 'no-store' }).end(files.get(req.url))
})
const key = 'ovid-room-use-draft/1'
const bath = 'ovid-family-bath-door-session/1'
const reading = 'dry-reading-room'
const raw = (p, k = key) => p.evaluate(name => localStorage.getItem(name), k)
const click = async (p, id) => {
  await p.bringToFront()
  await p.waitForSelector('#' + id + ':enabled')
  await p.click('#' + id)
}
const ready = p => p.waitForSelector('main:not([hidden])')
const kept = p => p.waitForSelector('#draft-status[data-kept="true"][data-use="dry-reading-room"]')
const held = p => p.waitForFunction(() => document.querySelector('#draft-status').textContent.includes('Another tab changed'))
const reset = async p => {
  await click(p, 'draft-reset')
  await p.waitForFunction(() => document.querySelector('#notice').textContent.includes('Reset to Study.'))
  const state = JSON.parse(await raw(p))
  assert.deepEqual(state.timeline, [null])
  assert.equal(state.cursor, 0)
  await p.waitForSelector('#draft-reset:disabled')
}
const choose = async (p, file) => {
  const [picker] = await Promise.all([p.waitForFileChooser(), click(p, 'import')])
  await picker.accept([file])
}
const dir = await mkdtemp(join(tmpdir(), 'draft-proof-'))
let browser
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  console.log(await browser.version())
  const open = async context => {
    const p = await context.newPage()
    p.on('pageerror', () => console.error('page error'))
    await p.goto('http://127.0.0.1:' + server.address().port + '/architecture/room-use.html')
    await ready(p)
    return p
  }
  const ctx = browser.defaultBrowserContext()
  const a = await open(ctx)
  assert.equal(await raw(a), null)
  await a.evaluate(k => localStorage.setItem(k, 'synthetic-neighbour'), bath)
  const revision = await a.$eval('meta[name="study-entry"]', m => m.content.split('/').at(-1))
  assert.match(revision, /^[a-f0-9]{64}$/)
  await click(a, 'find-study')
  await a.select('#room-use', reading)
  await click(a, 'review')
  await click(a, 'commit')
  await kept(a)
  const first = await raw(a)
  const intent = { schema: 'current-room-use/1', roomId: 'GROUND/G-STUDY', sourceRevision: revision, use: reading }
  assert.deepEqual(JSON.parse(first).timeline, [null, intent])
  // Register before the editor on reload. A later window listener cannot
  // reliably stop the editor from handling the same at-target event first.
  await a.evaluateOnNewDocument(k => {
    window.skipped = 0
    window.addEventListener('storage', event => {
      if (event.key !== k) return
      window.lastDraft = event.newValue
      if (window.skipDraft) {
        window.skipped++
        event.stopImmediatePropagation()
      }
    }, true)
  }, key)
  await a.reload()
  await ready(a)
  await kept(a)
  assert.equal(await raw(a), first)
  await (await a.createCDPSession()).send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dir })
  await click(a, 'export')
  const file = join(dir, 'ovid-study-room-use.json')
  let bytes
  for (let i = 0; i < 150 && !bytes; i++) {
    await sleep(100)
    bytes = await readFile(file, 'utf8').catch(() => null)
  }
  assert.equal(bytes, JSON.stringify(intent))
  const portable = await open(await browser.createBrowserContext())
  assert.equal(await raw(portable), null)
  await choose(portable, file)
  await portable.waitForSelector('#commit:enabled')
  assert.equal(await raw(portable), null)
  assert.equal(await portable.$eval('#room-use', el => el.value), reading)
  await click(portable, 'commit')
  await kept(portable)
  assert.deepEqual(JSON.parse(await raw(portable)).timeline, [null, intent])
  await reset(portable)
  await portable.close()
  console.log('draft portable')

  // Reject files against a nonempty history. The escaped duplicate parses to a valid intent.
  const duplicate = bytes.replace('"use":', String.raw`"\u0075se":"study","use":`)
  assert.notEqual(duplicate, bytes)
  assert.deepEqual(JSON.parse(duplicate), intent)
  const stale = '2d0434217eabcdaab9df107981042700072a4a2d9354e661b01f7a81490b89bc'
  assert.notEqual(stale, revision)
  for (const [data, message] of [
    [bytes.replace(revision, stale), 'source revision is stale'],
    [duplicate, 'duplicate fields'], ['{', 'invalid JSON'],
    [JSON.stringify({ ...intent, cursor: 1 }), 'without additional fields']
  ]) {
    const bad = join(dir, 'invalid.json')
    await writeFile(bad, data)
    await choose(a, bad)
    await a.waitForFunction(s => document.querySelector('#error').textContent.includes('Import rejected.') &&
      document.querySelector('#error').textContent.includes(s), {}, message)
    assert.equal(await raw(a), first)
    assert.ok(await a.$eval('#commit', el => el.disabled))
    await kept(a)
  }
  console.log('draft imports')

  // Queue two genuine editor actions behind one Web Lock. Only the first may write.
  const b = await open(ctx)
  await kept(b)
  await b.evaluate(k => {
    void navigator.locks.request(k, () => new Promise(resolve => { window.releaseDraft = resolve }))
  }, key)
  await b.waitForFunction(() => Boolean(window.releaseDraft))
  const pending = n => (n === 1 ? b : a).waitForFunction(async (k, count) =>
    (await navigator.locks.query()).pending.filter(x => x.name === k).length === count, { polling: 50 }, key, n)
  await click(b, 'draft-undo')
  await pending(1)
  await click(a, 'draft-reset')
  await pending(2)
  await b.evaluate(() => window.releaseDraft())
  await held(a)
  await a.waitForFunction(async k => {
    const locks = await navigator.locks.query()
    return ![...locks.held, ...locks.pending].some(x => x.name === k)
  }, {}, key)
  const undo = JSON.parse(await raw(a))
  assert.deepEqual(undo.timeline, [null, intent])
  assert.equal(undo.cursor, 0)
  assert.notEqual(undo.checkpointId, JSON.parse(first).checkpointId)
  await click(b, 'draft-redo')
  await kept(b)
  const aba = await raw(b)
  const { checkpointId, ...rest } = JSON.parse(aba)
  assert.notEqual(checkpointId, JSON.parse(first).checkpointId)
  assert.deepEqual({ ...rest, checkpointId: JSON.parse(first).checkpointId }, JSON.parse(first))
  await a.bringToFront()
  await a.waitForFunction(value => window.lastDraft === value, {}, aba)
  await held(a)
  for (const id of ['draft-undo', 'draft-reset', 'export', 'import']) assert.ok(await a.$eval('#' + id, el => el.disabled))
  await click(a, 'restore')
  await kept(a)
  assert.equal(await raw(a), aba)
  // Miss both notifications on purpose. A stale click must compare the exact
  // checkpoint even when the remote tab has returned to the same logical state.
  await a.evaluate(() => { window.skipDraft = true })
  await click(b, 'draft-undo')
  await b.waitForSelector('#draft-redo:enabled')
  await click(b, 'draft-redo')
  await kept(b)
  const latest = await raw(b)
  assert.notEqual(JSON.parse(latest).checkpointId, checkpointId)
  assert.deepEqual({ ...JSON.parse(latest), checkpointId }, JSON.parse(aba))
  await a.bringToFront()
  await a.waitForFunction(value => window.skipped === 2 && window.lastDraft === value, {}, latest)
  assert.ok(await a.$eval('#draft-reset', el => !el.disabled))
  await a.evaluate(() => { window.skipDraft = false })
  await click(a, 'draft-reset')
  await held(a)
  assert.equal(await raw(a), latest)
  await click(a, 'restore')
  await kept(a)
  // Same decoded object and id, different exact storage bytes.
  await b.evaluate(k => localStorage.setItem(k, ' ' + localStorage.getItem(k)), key)
  await held(a)
  await click(a, 'restore')
  await kept(a)
  assert.equal(await raw(a), ' ' + latest)
  console.log('draft conflict')

  await b.evaluate(k => localStorage.setItem(k, '{'), key)
  await held(a)
  await click(a, 'restore')
  await a.waitForFunction(() => document.querySelector('#error').textContent.includes('Restore failed.'))
  assert.equal(await raw(a), '{')
  await a.reload()
  await ready(a)
  await a.waitForSelector('#draft-reset:enabled')
  assert.equal(await raw(a), '{')
  assert.ok(await a.$eval('#export', el => el.disabled))
  await reset(a)
  const empty = await raw(a)
  await a.reload()
  await ready(a)
  assert.equal(await raw(a), empty)
  assert.equal(await raw(a, bath), 'synthetic-neighbour')
  console.log('draft recovery')
} finally {
  await browser?.close()
  server.close()
  await rm(dir, { recursive: true, force: true })
}
