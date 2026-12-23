// Disposable loopback simulation only. Never writes into a site or runs Pages assembly.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'
import { join } from 'node:path'
import puppeteer from 'puppeteer'

const [, , study, bath] = process.argv
const files = new Map()
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const pins = readFileSync('scripts/assemble-family-bath-pages.py', 'utf8')
for (const root of [study, bath]) {
  const names = readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
  assert.equal(names.length, root === study ? 3 : 4)
  for (const file of names) {
    const path = join(file.parentPath, file.name)
    const bytes = readFileSync(path)
    if (root === bath) assert.ok(pins.includes('"' + file.name + '": "' + hash(bytes) + '"') ||
      pins.includes('Path("' + file.name + '"): "' + hash(bytes) + '"'))
    else console.log(file.name, hash(bytes))
    files.set('/architecture' + path.slice(root.length), bytes)
  }
}
let mode = 'on'
let release
const entry = '/architecture/room-use.html'
const requests = []
const server = createServer((req, res) => {
  const path = req.url
  const probe = path === entry && req.headers['sec-fetch-dest'] === 'empty'
  requests.push({ path, probe, mode, cache: req.headers['cache-control'] })
  if (path === '/away') return res.end('Elsewhere')
  if (!files.has(path) || (mode === 'off' && path.includes('room-use'))) {
    res.writeHead(404, { 'Cache-Control': 'no-store' }).end()
    return
  }
  if (probe && mode === 'disconnect') return res.destroy()
  if (probe && mode === 'redirect') return res.writeHead(302, { Location: '/away' }).end()
  let bytes = files.get(path)
  if (probe && mode === 'stale') bytes = bytes.toString().replace(/study-private\/1\/[0-9a-f]{64}/, 'study-private/1/' + 'a'.repeat(64))
  if (probe && mode === 'wrong') bytes = bytes.toString().replace('study-private/1', 'study-private/2')
  if (probe && mode === 'missing') bytes = ''
  const send = () => res.writeHead(200, {
    'Cache-Control': 'public, max-age=600',
    'Content-Type': path.endsWith('.html') ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'text/css',
  }).end(bytes)
  if (probe && mode === 'hold') release = send
  else send()
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
const key = 'ovid-room-use-draft/1'
const bathKey = 'ovid-family-bath-door-session/1'
const raw = (page, name = key) => page.evaluate(k => localStorage.getItem(k), name)
const ready = p => p.waitForSelector('main:not([hidden])')
const denied = p => p.waitForFunction(() => document.querySelector('main').hidden &&
  document.querySelector('#entry-status').textContent.includes('unavailable'))
const click = (p, id) => p.click('#' + id)
const review = async p => {
  await click(p, 'find-study')
  await p.select('#room-use', 'dry-reading-room')
  await click(p, 'review')
  await p.waitForSelector('#commit:enabled')
}
const open = async context => {
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => console.error(e.message))
  await page.goto(origin + entry)
  return page
}
const downloads = await mkdtemp(join(tmpdir(), 'study-transfer-'))
let browser
try {
  browser = await puppeteer.launch({ headless: true, ignoreDefaultArgs: ['--disable-back-forward-cache'],
    args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  console.log(await browser.version())
  const ctx = browser.defaultBrowserContext()
  const p = await open(ctx)
  await ready(p)
  await review(p)
  await click(p, 'commit')
  await p.waitForSelector('#draft-undo:enabled')
  const kept = await raw(p)
  assert.equal(JSON.parse(kept).timeline.at(-1).use, 'dry-reading-room')
  const client = await p.createCDPSession()
  await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads })
  await click(p, 'export')
  const file = join(downloads, 'ovid-study-room-use.json')
  let text
  for (let i = 0; i < 100 && !text; i++) {
    await sleep(100)
    text = await readFile(file, 'utf8').catch(() => null)
  }
  assert.equal(text, JSON.stringify(JSON.parse(kept).timeline.at(-1)))
  await click(p, 'draft-undo')
  await p.waitForSelector('#draft-redo:enabled')
  await click(p, 'draft-redo')
  await p.waitForSelector('#draft-undo:enabled')
  await click(p, 'draft-reset')
  await p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).timeline.length === 1, {}, key)
  const [picker] = await Promise.all([p.waitForFileChooser(), click(p, 'import')])
  await picker.accept([file])
  await p.waitForSelector('#commit:enabled')
  assert.equal(await p.$eval('#room-use', field => field.value), 'dry-reading-room')
  console.log('Portable download and file chooser import to review passed')
  const initial = await raw(p)
  assert.deepEqual(JSON.parse(initial).timeline, [null])
  console.log('Review, Keep, Undo, Redo and Reset passed')
  mode = 'hold'
  await click(p, 'commit')
  for (let i = 0; !release && i < 100; i++) await new Promise(resolve => setTimeout(resolve, 25))
  assert.ok(release)
  assert.ok(await p.evaluate(async () => (await navigator.locks.query()).held.some(x => x.name === 'ovid-room-use-draft/1')))
  await p.select('#room-use', 'study')
  mode = 'on'
  release()
  await p.waitForFunction(async () => !(await navigator.locks.query()).held.length)
  assert.equal(await raw(p), initial)
  await review(p)
  console.log('Delayed Keep invalidated under the lock')
  const history = await open(ctx)
  await ready(history)
  let persisted = false
  history.on('console', msg => { if (msg.text() === 'restored from BFCache') persisted = true })
  await history.evaluate(() => window.addEventListener('pageshow', e => { if (e.persisted) console.log('restored from BFCache') }))
  await history.goto(origin + '/away')
  mode = 'off'
  const index = requests.length
  const warm = await open(ctx)
  await denied(warm)
  const observed = requests.slice(index).filter(x => x.path.includes('room-use'))
  assert.deepEqual(observed.map(x => [x.path, x.probe]), [[entry, true]])
  assert.equal(await warm.$eval('#plan', el => el.childElementCount), 0)
  console.log('Warm tab used cached shell and assets, origin saw only', observed)
  await p.bringToFront()
  await click(p, 'commit')
  await denied(p)
  assert.equal(await raw(p), initial)
  assert.equal(requests.filter(x => x.mode === 'off' && x.probe).length, 2)
  console.log('Resident Keep denied, retained bytes intact')
  await history.bringToFront()
  const historyStart = requests.length
  await history.goBack()
  assert.equal(history.url(), origin + entry)
  assert.ok(requests.slice(historyStart).some(x => x.path === entry && x.mode === 'off'))
  await history.waitForFunction(() => !document.querySelector('main') ||
    document.querySelector('#entry-status').textContent.includes('unavailable'))
  console.log('History return held', persisted ? 'BFCache' : 'no BFCache observed')
  const fresh = await browser.createBrowserContext()
  const clean = await fresh.newPage()
  assert.equal((await clean.goto(origin + entry)).status(), 404)
  await fresh.close()
  const door = await ctx.newPage()
  await door.goto(origin + '/architecture/door.html')
  for (const id of ['edit-position', 'try-plausible', 'review']) await click(door, id)
  await door.waitForSelector('#commit:enabled')
  await click(door, 'commit')
  await door.waitForFunction(k => Boolean(localStorage.getItem(k)), {}, bathKey)
  const saved = await raw(door, bathKey)
  await door.reload()
  await door.waitForFunction(() => document.querySelector('#saved-position').textContent.includes('5700'))
  assert.equal(await raw(door, bathKey), saved)
  console.log('Fresh 404 and Family Bath four pins, save and reload passed')
  // Use the exported file and a picker actually opened while admitted. Observe
  // completion of the async change handler, not just a quiet interval in the UI.
  for (const scenario of ['withdraw-before-read', 'withdraw-during-read', 'change-selection']) {
    mode = 'on'
    const tab = await ctx.newPage()
    tab.setDefaultTimeout(12000)
    const early = scenario === 'withdraw-before-read'
    await tab.evaluateOnNewDocument(holdRead => {
      const trace = window.importTrace = { reads: 0, completed: 0, dispatches: 0, settled: false }
      const listen = HTMLInputElement.prototype.addEventListener
      HTMLInputElement.prototype.addEventListener = function (type, listener, options) {
        if (this.id !== 'draft-file' || type !== 'change') return listen.call(this, type, listener, options)
        return listen.call(this, type, async function (event) {
          await listener.call(this, event)
          trace.settled = true
        }, options)
      }
      const post = Worker.prototype.postMessage
      Worker.prototype.postMessage = function (...args) {
        trace.dispatches++
        return post.apply(this, args)
      }
      const read = File.prototype.text
      File.prototype.text = async function () {
        trace.reads++
        const result = await read.call(this)
        trace.completed++
        if (holdRead) await new Promise(resolve => { window.finishImportRead = resolve })
        return result
      }
    }, !early)
    await tab.goto(origin + entry)
    await ready(tab)
    await click(tab, 'find-study')
    if (scenario === 'change-selection') await tab.select('#room-use', 'dry-reading-room')
    assert.equal(await raw(tab), initial)
    const probes = from => requests.slice(from).filter(r => r.probe).map(r => r.mode)
    const opening = requests.length
    const [chooser] = await Promise.all([tab.waitForFileChooser(), click(tab, 'import')])
    assert.deepEqual(probes(opening), ['on'])
    const start = requests.length
    if (early) mode = 'off'
    await chooser.accept([file])
    if (!early) {
      await tab.waitForFunction(() => Boolean(window.finishImportRead))
      assert.deepEqual(probes(start), ['on'])
      if (scenario === 'withdraw-during-read') mode = 'off'
      else await tab.select('#room-use', 'study')
      await tab.evaluate(() => window.finishImportRead())
    }
    await tab.waitForFunction(() => window.importTrace.settled)
    if (scenario === 'change-selection') {
      await ready(tab)
      assert.deepEqual(probes(start), ['on']) // stale ticket fails before fetch
    } else {
      await denied(tab)
      assert.deepEqual(probes(start), early ? ['off'] : ['on', 'off'])
    }
    assert.deepEqual(await tab.evaluate(() => window.importTrace), {
      reads: early ? 0 : 1, completed: early ? 0 : 1, dispatches: 0, settled: true
    })
    assert.equal(await raw(tab), initial)
    assert.equal(await tab.$eval('#room-use', el => el.value), 'study')
    assert.equal(await tab.$eval('#review-panel', el => el.hidden), true)
    assert.equal(await tab.$eval('#receipt', el => el.textContent), '')
    assert.equal(await tab.$eval('#plan-status', el => el.dataset.mode), 'accepted')
    await tab.close()
    console.log(scenario, 'passed', probes(start))
  }
  // Independently prime each resident control, withdraw its entry, then try the effect.
  for (const id of ['draft-reset', 'draft-undo', 'draft-redo', 'download-proposal', 'export', 'import', 'draft-file', 'restore']) {
    mode = 'on'
    const isolated = await browser.createBrowserContext()
    const tab = await open(isolated)
    await ready(tab)
    await review(tab)
    if (id !== 'download-proposal') {
      await click(tab, 'commit')
      await tab.waitForSelector('#draft-undo:enabled')
    }
    if (id === 'draft-redo') {
      await click(tab, 'draft-undo')
      await tab.waitForSelector('#draft-redo:enabled')
    }
    const before = await raw(tab)
    await tab.evaluate(() => {
      window.effects = []
      for (const type of [HTMLAnchorElement, HTMLInputElement]) {
        type.prototype.click = () => window.effects.push(type.name)
      }
    })
    mode = 'off'
    const index = requests.length
    if (id === 'draft-file') {
      await tab.evaluate(intent => {
        const input = document.querySelector('#draft-file')
        const data = new DataTransfer()
        data.items.add(new File([JSON.stringify(intent)], 'review.json'))
        input.files = data.files
        input.dispatchEvent(new Event('change'))
      }, JSON.parse(kept).timeline.at(-1))
    } else {
      await tab.waitForSelector('#' + id + ':enabled')
      await click(tab, id)
    }
    await denied(tab)
    assert.ok(requests.slice(index).some(x => x.mode === 'off' && x.probe))
    assert.equal(await raw(tab), before)
    assert.deepEqual(await tab.evaluate(() => window.effects), [])
    await isolated.close()
    console.log(id, 'held after withdrawal')
  }
  for (const failure of ['wrong', 'stale', 'missing', 'redirect', 'disconnect', 'offline']) {
    mode = 'on'
    const tab = await open(ctx)
    await ready(tab)
    await click(tab, 'find-study')
    await tab.select('#room-use', 'dry-reading-room')
    mode = failure
    if (mode === 'offline') await tab.setOfflineMode(true)
    await click(tab, 'review')
    await denied(tab)
    assert.equal(await raw(tab), initial)
    assert.equal(await raw(tab, bathKey), saved)
    await tab.close()
    console.log(failure, 'denied')
  }
} finally {
  await browser?.close()
  await rm(downloads, { recursive: true, force: true })
  server.close()
}
