// Private replay only. No server, editor entry, admission, shared profile or deployed assets.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { build } from 'esbuild'
import puppeteer from 'puppeteer'
import { readGeorgianDesignSnapshot } from '../../compiler/reference-house/current-design/georgian-source.js'
import { prepareRoomUseComparison } from '../../compiler/reference-house/room-use/comparison.js'
import { compileRoomUseEvidence } from '../../compiler/reference-house/room-use/evidence.js'
import { roomUseIntent } from '../../compiler/reference-house/room-use/intent.js'

const basis = await prepareRoomUseComparison(readGeorgianDesignSnapshot())
const revision = basis.sourceRevision
const study = roomUseIntent(revision, 'study')
const reading = roomUseIntent(revision, 'dry-reading-room')
const receipts = [study, reading].map(intent => compileRoomUseEvidence(basis, intent))
assert.equal(receipts[1].diagnostics.length, 4)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const { outputFiles: [bundle] } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './project/ade/browser-editor/room-use-draft.ts'
      export * from './project/ade/browser-editor/room-use-draft-lock.ts'
      export * from './compiler/reference-house/room-use/evidence.ts'
    `,
  },
  bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'api',
})
const dir = await mkdtemp(join(tmpdir(), 'ade-private-'))
const origin = 'http://127.0.0.1/'
const keep = { kind: 'keep', intent: reading }
const reset = { kind: 'reset' }
const undo = { kind: 'undo' }
const redo = { kind: 'redo' }
const save = (page, raw, action) => page.evaluate((r, a) => window.save(r, a), raw, action)
const raw = page => page.evaluate(() => localStorage.getItem(api.roomUseStorageKey))
async function load(page) {
  await page.goto(origin)
  await page.addScriptTag({ content: bundle.text })
  const actual = await page.evaluate(({ basis, study, reading }) => {
    const source = basis.sourceRevision
    const lock = (key, run) => navigator.locks.request(key, run)
    window.save = (expected, action) => {
      const review = action.kind === 'keep' && api.compileRoomUseEvidence(basis, action.intent)
      return api.persistLockedRoomUseDraft(lock, localStorage, expected, action, source,
        () => !review || api.isCurrentRoomUseEvidence(basis, review.intent, review))
    }
    window.restore = () => api.readRoomUseCheckpoint(localStorage.getItem(api.roomUseStorageKey), source)
    window.parseFile = async () => api.readRoomUseDraft(await document.querySelector('input').files[0].text(), source)
    return JSON.stringify([study, reading].map(i => api.compileRoomUseEvidence(basis, i)))
  }, { basis, study, reading })
  assert.equal(actual, JSON.stringify(receipts))
}

let browser
try {
  browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
  const [a, b] = await Promise.all([browser.newPage(), browser.newPage()])
  for (const page of [a, b]) {
    await page.setRequestInterception(true)
    page.on('request', req => req.url() === origin
      ? req.respond({ contentType: 'text/html', body: '<input type="file">' })
      : req.abort())
    await load(page)
  }
  assert.equal(await raw(a), null)
  // Queue two writers against the same empty checkpoint behind a real Web Lock.
  await a.evaluate(() => new Promise(ready => {
    window.held = navigator.locks.request(api.roomUseStorageKey, () => new Promise(release => {
      window.release = release
      ready()
    }))
  }))
  await b.evaluate(action => {
    window.first = window.save(null, action)
    action.intent.use = 'study'
    action.kind = 'reset'
  }, keep)
  // A can be hidden while B queues its request. Animation frames may stop
  // after the initial query, so observe the actual queue on a timer.
  const pending = n => a.waitForFunction(async count =>
    (await navigator.locks.query()).pending.filter(x => x.name === api.roomUseStorageKey).length === count, { polling: 50 }, n)
  await pending(1)
  await a.evaluate(() => {
    window.second = window.save(null, { kind: 'reset' }).then(() => 'unexpected write', e => e.message)
  })
  await pending(2)
  assert.equal(await raw(b), null)
  await a.evaluate(() => { window.release(); return window.held })
  const kept = await b.evaluate(() => window.first)
  assert.deepEqual(kept.view.intent, reading)
  assert.match(await a.evaluate(() => window.second), /changed. Restore/)
  assert.equal(await raw(a), kept.raw)
  await load(a)
  assert.deepEqual(await a.evaluate(() => window.restore()), kept.view)
  const undone = await save(a, kept.raw, undo)
  assert.equal(undone.view.intent, null)
  const again = await save(a, undone.raw, redo)
  assert.deepEqual(again.view, kept.view)
  assert.notEqual(again.raw, kept.raw)
  await assert.rejects(save(b, kept.raw, reset), /changed. Restore/)
  assert.equal(await raw(b), again.raw)

  const client = await a.createCDPSession()
  await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dir })
  await a.evaluate(source => {
    const text = api.writeRoomUseDraft(window.restore().intent, source)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    link.download = 'reading.json'
    link.click()
  }, revision)
  const file = join(dir, 'reading.json')
  let bytes
  for (let i = 0; i < 100 && !bytes; i++) {
    await sleep(100)
    bytes = await readFile(file, 'utf8').catch(() => null)
  }
  assert.equal(bytes, JSON.stringify(reading))
  const cleared = await save(a, again.raw, reset)
  assert.equal(cleared.view.canReset, false)
  await (await b.$('input')).uploadFile(file)
  const imported = await b.evaluate(() => window.parseFile())
  assert.deepEqual(imported, reading)
  assert.equal(await raw(b), cleared.raw)
  const restored = await save(b, cleared.raw, { kind: 'keep', intent: imported })
  assert.deepEqual(restored.view, kept.view)

  // Re-encode a control against the historical revision recorded in room-use-workflow-result.md.
  const old = '2d0434217eabcdaab9df107981042700072a4a2d9354e661b01f7a81490b89bc'
  assert.notEqual(old, revision)
  await assert.rejects(a.evaluate((text, source) => api.readRoomUseDraft(text, source),
    bytes.replace(revision, old), revision), /stale or invalid/)
  assert.equal(await raw(a), restored.raw)
  await a.evaluate(() => localStorage.setItem(api.roomUseStorageKey, '{'))
  await assert.rejects(save(b, restored.raw, reset), /changed. Restore/)
  await assert.rejects(save(b, '{', keep), /invalid JSON/)
  assert.equal(await raw(a), '{')
  const recovered = await save(b, '{', reset)
  assert.deepEqual(recovered.view, cleared.view)
  assert.equal(await raw(a), recovered.raw)
  console.log({ browser: await browser.version(), revision, document: basis.documentDigest,
    receipts: hash(JSON.stringify(receipts)), bundle: hash(bundle.contents), portable: hash(bytes) })
} finally {
  await browser?.close()
  await rm(dir, { recursive: true, force: true })
}
