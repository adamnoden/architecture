import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { entry, matchesEntry, protocol } from './entry-protocol.js'

test('Study entry needs the exact source marker, URL, response type and status', () => {
  const url = 'https://example.invalid' + entry
  const revision = 'a'.repeat(64)
  const marker = '<meta name="study-entry" content="' + protocol + '/' + revision + '">'
  const html = '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  ' + marker + '\n</head>\n<body></body>\n</html>\n'
  const response = { type: 'basic', status: 200, redirected: false, url, headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' }) }
  const accepts = (text: string, changes = {}) => matchesEntry({ ...response, ...changes } as Response, url, text, revision)
  assert.ok(accepts(html))
  for (const text of ['', html.replace(marker, ''), html.replace(marker, marker + '\n' + marker),
    html.replace(revision, 'b'.repeat(64)), html.replace(protocol, 'study-private/2'), html.slice(0, -9)]) {
    assert.equal(accepts(text), false)
  }
  for (const change of [{ url: url + '?preview' }, { redirected: true }, { type: 'opaque' },
    { status: 206 }, { status: 404 }, { headers: new Headers({ 'Content-Type': 'text/plain' }) }]) {
    assert.equal(accepts(html, change), false)
  }
})

test('the private chooser rechecks entry and draft basis on both sides of its only byte read', () => {
  const source = readFileSync(new URL('./room-use-editor.ts', import.meta.url), 'utf8')
  const start = source.indexOf("fileInput.addEventListener('change'")
  const end = source.indexOf('} catch', start)
  assert.ok(start >= 0 && end > start)
  const handler = source.slice(start, end).split('\n').map(line => line.trim())
  const read = 'const raw = await file.text()'
  const guards = [
    'if (!await check(ticket, sourceRevision) || !current(ticket)) return',
    'if (version !== expectedVersion || !canUseReviewBasis()) return'
  ]
  assert.equal(source.split('file.text()').length, 2)
  assert.deepEqual(handler.slice(handler.indexOf('try {') + 1, -1), [
    ...guards, read, ...guards,
    'const intent = readRoomUseDraft(raw, sourceRevision)',
    'selectStudy()', 'await propose(intent, true)'
  ])
})
