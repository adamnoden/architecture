import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { tsImport } from 'tsx/esm/api'

const { limits, section, pier } = await tsImport('./east-heel.ts', import.meta.url)
const r = JSON.parse(readFileSync(new URL('east-heel.json', import.meta.url), 'utf8'))
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' vs ' + y)
const s = section(r.roof, 6000, 6250, 140, 262.5)
test('live retained compile, occupied arches and receiver catalogue reproduce both artifacts', () => {
  execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('east-heel-proof.ts', import.meta.url)), '--check'])
  assert.equal(r.levels.storageDeckMm, null)
  assert.deepEqual([r.roof.eaves, r.levels.upperCeilingMm, r.ceilingTop], [6800, 6550, 6690])
  assert.deepEqual([s.left[1].x, s.ridge.x, s.right[1].x, s.span], [8082.5, 9875, 11667.5, 3585])
  for (const end of [s.left, s.right]) {
    close(end[1].weather, 6955.047296337)
    for (const p of end) close(p.weather - p.raw, 300)
  }
  close(r.normalReserve, 271.892336111)
  close(r.horizontalMargin, -67.594239734)
  assert.throws(() => section(r.roof, 4000, 4250, 140, 262.5))
  assert.throws(() => section({ ...r.roof, ridgeInset: 2100 }, 6000, 6250, 140, 262.5))
})
test('independent setting extremes govern opposite edges, with first 0.001 mm failures', () => {
  const check = (m, h, z) => limits(s, 6690, 10, 10, m, h, z)
  const { lower, upper, budget } = check(0, 0, 6780)
  close(lower, 6707.688832407)
  close(upper, 6902.405760266)
  close(budget, 194.716927858)
  for (const { free, vertical, normal } of r.seats) {
    const z = free.seat
    const corners = [-10, 10].flatMap(ds => [-10, 10].flatMap(dr => s.left.map(p =>
      [z + ds - p.raw - dr, p.weather + dr - z - ds])))
    close(free.below, Math.min(...corners.map(c => c[0])))
    close(free.above, Math.min(...corners.map(c => c[1])))
    close(vertical.above, free.above - 110)
    close(normal.above, free.above - 110 / Math.cos(25 * Math.PI / 180))
    close(check(free.below, free.above, z).width, 0)
    assert.ok(check(free.below + .001, free.above, z).below < 0)
    assert.ok(check(free.below, free.above + .001, z).above < 0)
  }
  assert.deepEqual(r.seats.map(t => [t.free.seat, t.vertical.above > 0, t.normal.above > 0]),
    [[6780, true, true], [6800, false, false], [6850, false, false]])
  assert.ok(check(0, 110, 6792.405).above > 0 && check(0, 110, 6792.406).above < 0)
  close(limits(s, 6700, 10, 10, 0, 0, 6780).lower, 6710)
  const thinner = section({ ...r.roof, buildDepth: 290 }, 6000, 6250, 140, 262.5)
  close(limits(thinner, 6690, 10, 10, 0, 0, 6780).budget, budget - 10)
  assert.throws(() => check(-1, 110, 6780))
  assert.throws(() => check(0, NaN, 6780))
})
test('23 mm to ground jamb cannot certify a clear arch or an uninterrupted pier', () => {
  const [a, b, c] = r.strips
  assert.equal(a.walls[1].ground.jamb.margin, 23)
  close(a.walls[0].first.radial.margin, 100 - 215 * 15 / 17)
  close(a.walls[1].ground.radial.margin, -144.414914029)
  assert.ok(b.walls[0].first.radial.margin > 0 && b.walls[1].ground.radial.margin < 0)
  close(r.radial.width, 265.879203618)
  assert.equal(r.exclusion.spare, -57)
  for (const w of c.walls) for (const g of [w.ground, w.first]) assert.ok(g.radial.margin > 0)
  const edge = r.radial.hi
  assert.ok(pier(r.outer.ground, edge - 250, edge - .001).radial.margin > 0)
  assert.ok(pier(r.outer.ground, edge - 250, edge + .001).radial.margin < 0)
  assert.throws(() => pier(r.court.first.slice(1), 6000, 6250))
  assert.throws(() => pier(r.court.first.map(a => ({ ...a, spring: a.head })), 6000, 6250))
})
