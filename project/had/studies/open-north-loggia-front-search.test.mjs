import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Inspect the production expressions without running the top-level generator.
// Only the test's link probe observes calls to the real distance method.
const source = readFileSync(new URL('./open-north-loggia.mjs', import.meta.url), 'utf8')
function section(start, stop) {
  const i = source.indexOf(start)
  const j = source.indexOf(stop, i)
  assert.ok(i >= 0 && j > i && source.lastIndexOf(start) === i)
  return source.slice(i, j)
}
const math = section('const clamp=', 'const outerDefs=')
const search = section('function frontSearch(', 'candidate.frontRooms=[]')
const { sr, frontSearch } = Function(math + search + ';return {sr,frontSearch}')()
const probe = Function('sr', 'obs', 'radius',
  section('const bounded=v=>', 'function connectors(p)') + ';return link')

function check(p, q, rect, fallback) {
  const calls = []
  const link = probe((a, b, r) => {
    calls.push([a, b, r])
    return sr(a, b, r)
  }, [['item', rect]], 305)
  assert.equal(link(p, q), sr(p, q, rect) >= 305 - 1e-8)
  assert.deepEqual(calls, fallback ? [[p, q, rect]] : [])
}

test('only strict four-direction separation screens a bounded axis link', () => {
  const ulp = 2 ** -44
  const limit = 305 - 1e-8
  for (const g of [limit - ulp, limit, limit + ulp, 305, 306 - ulp, 306, 306 + ulp, 307]) {
    for (const r of [[g,-1,1,2], [-1-g,-1,1,2], [-1,g,2,1], [-1,-1-g,2,1]]) {
      const q = r[2] === 1 ? [0,1] : [1,0]
      check([0,0], q, r, g <= 306)
      check(q, [0,0], r, g <= 306)
      check([0,0], [-0,0], r, g <= 306)
      check([0,0], [1,1], r, true)
    }
  }
})

test('unbounded coordinates and exceptional rectangles still use exact distance', () => {
  for (const sign of [-1, 1]) {
    for (const x of [1e6, 1e6 + 1, NaN, Infinity]) {
      check([sign*x,0], [sign*x,1], [0,0,10,10], x !== 1e6)
      check([0,0], [0,1], [sign*x,0,10,10], x !== 1e6)
    }
  }
  for (const w of [0, -1, -0, Infinity, NaN, 1e6 + 1]) {
    check([0,0], [1,0], [800,0,w,1], true)
    check([0,0], [1,0], [800,0,1,w], true)
  }
  for (const rect of [[800,0,1], [800,0,1,1,1]]) check([0,0], [1,0], rect, true)
})

test('first failure short-circuits and final witnesses still use the first exact minimum', () => {
  const visited = []
  const items = [['far',[800,0,1,1]], ['edge',[306,0,1,1]], ['blocked',[0,0,1,1]], ['later',null]]
  const link = probe((a, b, r) => {
    visited.push(r)
    return sr(a, b, r)
  }, items, 305)
  assert.equal(link([0,0],[0,1]), false)
  assert.deepEqual(visited, [items[1][1], items[2][1]])
  const same = [['a',[100,700,100,500]], ['b',[100,700,100,500]]]
  for (const obs of [same, same.toReversed()]) {
    const path = frontSearch([761.5,761.5],[1000,800],obs,'bed2')
    assert.equal(path.pass, true)
    assert.equal(path.controlling.obstacle, obs[0][0])
    const d = path.points.slice(1).map((p,i) => sr(path.points[i],p,obs[0][1]) - 300)
    assert.equal(path.minimumReserve, Math.min(...d))
    assert.equal(path.controlling.segment, d.indexOf(path.minimumReserve))
  }
  assert.match(frontSearch([761.5,761.5],[1000,800],[['bed',[701,700,150,100]]],'bed2').reason, /endpoint/)
  assert.match(frontSearch([761.5,761.5],[1850,800],[['wall',[1200,500,100,3200]]],'bed2').reason, /connected/)
})
