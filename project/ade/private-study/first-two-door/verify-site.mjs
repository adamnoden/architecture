// Inspect the real locally assembled Pages tree. Graph titles and node IDs are public.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join, relative, resolve } from 'node:path'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
const root = resolve(process.argv[2])
const markers = [
  'first-two-door/', 'private-study/first-two-door', 'verifiedBed4Barrier',
  'development-rooms.ts', 'Two doors, one corridor', 'Ovids-House-RC3675-coordinated-source.zip',
  'd8ac19399057b59ef99553d905861a5115ff706b551239b5e13bedda65ec47e4',
  'cf5b5a93250475920662dad5d78ef303688e29e85548557bfd3b83169beec9e3',
  '2f36805faa35f00629cb09c3c5c709e71b185e0b45def15b910bc411b2b0b6e3',
  '5f3032c6fd0a370a2ddaaf6e97bff3fe7798520c41a62210c0c4822e4f31d8f8'
]
const digest = b => createHash('sha256').update(b).digest('hex')
const bytes = f => readFileSync(join(import.meta.dirname, f))
const forbidden = new Set(readdirSync(import.meta.dirname).map(f => digest(bytes(f))))
function inspect(name, data) {
  assert(!forbidden.has(digest(data)) && !/\.zip$/i.test(name) &&
    !data.subarray(0, 4).equals(Buffer.from('504b0304','hex')), 'Private asset or ZIP ' + name)
  for (const token of markers) {
    assert(!name.includes(token) && !data.includes(token), 'Private marker ' + token + ' in ' + name)
  }
}
for (const data of [bytes('index.html'), bytes('pins.json'), Buffer.from('export default "verifiedBed4Barrier"'),
                    Buffer.from('504b0304','hex')]) {
  assert.throws(() => inspect('assets/renamed.js', data), /Private/)
}
let count = 0, graph = 0
function visit(path) {
  const s = lstatSync(path)
  if (s.isDirectory()) {
    for (const f of readdirSync(path)) visit(join(path, f))
    return
  }
  assert(s.isFile(), path)
  const content = readFileSync(path)
  inspect(relative(root, path), content)
  if (content.includes('ADE-FIRST-TWO-DOOR-DIAGNOSTIC')) graph++
  count++
}
for (const f of ['index.html','dataplate.json','ovids-house.pdf','ovids-house-primer.pdf','ovids-house-print-edition.pdf']) {
  assert(lstatSync(join(root, f)).size > 0, f)
}
visit(root)
console.log({ count, graph, rejectedControls: 4 })
