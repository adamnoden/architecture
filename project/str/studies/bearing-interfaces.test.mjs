import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { tsImport } from 'tsx/esm/api'

const { around, header, inside, lining, seat, transfer } = await tsImport('./bearing-interfaces.ts', import.meta.url)
const { study: s, court: c, adopted, physicalAcceptance } = JSON.parse(readFileSync(new URL('bearing-interfaces.json', import.meta.url), 'utf8'))
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b)
test('both upstream replays and current joined receipt and drawing agree', () => {
  execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('bearing-interfaces-proof.ts', import.meta.url)), '--check'])
  assert.equal(adopted, false)
  assert.equal(physicalAcceptance, false)
})
test('all independent extremes retain the full flange, then fail at the first undersize', () => {
  const { x, y } = s.trial
  assert.deepEqual(x.pad, [2819.5, 3119.5])
  assert.deepEqual(x.host, [2817.5, 3121.5])
  assert.deepEqual(y.pad, [2578, 2722])
  assert.deepEqual(y.host, [2576, 2724])
  close(x.minimumPad, 151.3)
  close(s.fixedWestPadMin, 198.65)
  close(s.fixedWestHostMin, 202.65)
  for (const a of [x, y]) {
    for (const f of [-1, 1]) for (const p of [-1, 1]) for (const h of [-1, 1]) {
      assert.ok(a.contact[0]+f >= a.pad[0]+p && a.contact[1]+f <= a.pad[1]+p)
      assert.ok(a.pad[0]+p >= a.host[0]+h && a.pad[1]+p <= a.host[1]+h)
    }
  }
  assert.deepEqual(inside(y.contact, around(2650, 143), 2), [-.5, -.5])
  assert.deepEqual(inside(y.pad, around(2650, 147), 2), [-.5, -.5])
  assert.ok(inside(y.contact, around(2650, 143.999), 2)[0] < 0)
  assert.equal(s.firstLoss.originalX[0], -2)
  assert.equal(s.firstLoss.independentStarterX[0], -2)
  assert.deepEqual(s.starter.y, [33.5, 33.5])
  assert.throws(() => seat([2817.5, 2580, 3016.15, 2720], [2817.5, 2580, 3117.5, 2720]))
})
test('fixed Study and protected faces consume the full lower target', () => {
  assert.deepEqual(s.northProtectedX, [2914.5, 3121.5])
  assert.equal(s.eastClear, 181.5)
  assert.deepEqual(s.spaces, [23, 23])
  assert.equal(lining(23, 10, 8, 2, [1, 2]), 0)
  for (const m of s.margins) assert.deepEqual(Object.values(m), [-4, -1, 0, -1, -1, -1, -1])
  assert.throws(() => lining(23, 10, 7, 2, [1, 2]))
  assert.throws(() => lining(23, 10, 8, 1, [1, 2]))
})
test('direct moments at P36, independent finite strip intersection and setting', () => {
  assert.deepEqual(c.head, [7950, 6100])
  assert.deepEqual(c.margins, [362.5, 97.5])
  assert.deepEqual(c.clearY, [5865, 6135])
  close(c.deltaY, 72.645484161885)
  close(c.rawAboveCrown, 107.405760265687)
  for (const [i, q] of c.cases.entries()) {
    close(q.aboutHead[2], -1)
    close(q.aboutHead[3], (6100 - q.y)/1000)
    close(q.aboutHead[4], .1325)
    assert.deepEqual(q.edgeMy, [.0625, .2025])
    close(q.overlap, i ? 135 : 232.645484161885)
    close(q.worst, q.overlap - 10)
  }
  assert.deepEqual(transfer([6000, 6250], c.clearY, c.core, [8082.5, 6125], 0).aboutHead.slice(3), [0, 0, 0])
  assert.equal(transfer([6200, 6450], c.clearY, c.core, c.head, 10).overlap, 0)
})
test('header edge, first miss and drain loss remain distinct', () => {
  assert.deepEqual(c.dpc, [7975, 8190])
  assert.equal(c.drop, 0)
  assert.equal(c.shifts[0].glassLeft, 72.5)
  assert.equal(c.shifts[1].margins[1], 0)
  assert.equal(c.shifts[2].uncovered, 1)
  close(header(c.core, c.dpc, c.drain, 37.501).uncovered, .001)
  assert.equal(c.shifts[3].uncovered, 95)
  assert.equal(c.shifts[3].drainLost, 50)
  assert.equal(c.recenteredWeatherOverlap, 10)
})
