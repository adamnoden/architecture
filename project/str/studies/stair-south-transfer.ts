import assert from 'node:assert/strict'
import { transportFloorInterfaceWrench } from '../../../compiler/reference-house/current-design/structural-floor-interfaces.js'

type XY = readonly [number, number]
type Head = { id: string; xy: XY; capXY: XY; capZ: XY; roles: string[] }
type Girder = { axis: 'x' | 'y'; datum: number; extent: XY; heads: { id: string; u: number; offset: number }[]; z: XY }
type Link = { a: XY; b: XY; start: string; end: string; z: XY }
export type Grid = { heads: Head[]; headCount: number; girders: Record<string, Girder>; crossBeams: Record<string, Link> }

const minus = (a: XY, b: XY): XY => [a[0] - b[0], a[1] - b[1]]
const cross = (a: XY, b: XY) => a[0] * b[1] - a[1] * b[0]
const between = (v: number, [a, b]: XY) => v >= a && v <= b
const point = (v: XY) => v.length === 2 && v.every(x => Number.isInteger(2 * x) && Math.abs(x) < 1e6)

// Half-millimetre lattice, bounded so the determinant and dot product are exact.
export function headPairs(axis: XY, heads: Head[]) {
  assert.ok(point(axis) && heads.every(h => point(h.xy)))
  assert.equal(new Set(heads.map(h => h.id)).size, heads.length)
  assert.equal(new Set(heads.map(h => h.xy.join(','))).size, heads.length)
  let tested = 0
  const containing = []
  for (const [i, a] of heads.entries()) for (const b of heads.slice(i + 1)) {
    tested++
    const u = minus(a.xy, axis), v = minus(b.xy, axis)
    if (cross(u, v) === 0 && u[0] * v[0] + u[1] * v[1] <= 0) containing.push([a.id, b.id])
  }
  const west = heads.filter(h => h.xy[0] < axis[0]).map(h => ({
    id: h.id, distanceMm: Math.hypot(...minus(h.xy, axis)),
  })).sort((a, b) => a.distanceMm - b.distanceMm)
  return { tested, containing, nearestStrictlyWest: west[0] ?? null }
}

// One downward kN. Solve the two first moments about the common head,
// then recover its fraction by force balance. No stiffness or soil model.
export function threeHeadBalance(axis: XY, heads: Head[]) {
  const selected = ['P13', 'P50', 'P51'].map(id => heads.find(h => h.id === id))
  const [west, south, common] = selected
  if (!west || !south || !common) return null
  const u = minus(west.xy, common.xy), v = minus(south.xy, common.xy), d = minus(axis, common.xy)
  const det = cross(u, v)
  if (!det) return null
  const P13 = cross(d, v) / det, P50 = cross(u, d) / det, P51 = 1 - P13 - P50
  const fractions = { P13, P50, P51 }
  const reactions = [west, south, common].map((h, i) =>
    transportFloorInterfaceWrench([0, 0, [P13, P50, P51][i], 0, 0, 0], [...h.xy, 0], [...axis, 0]))
  const residual = [0, 0, -1, 0, 0, 0].map((x, j) => reactions.reduce((r, f) => r + f[j], x))
  assert.ok(residual.every(x => Math.abs(x) < 1e-12))
  return { fractions, residual, compressionOnly: Math.min(P13, P50, P51) >= 0 }
}

export function studyTransfer(grid: Grid, axis: XY, pad: readonly number[]) {
  const { heads, girders, crossBeams } = grid
  assert.equal(heads.length, grid.headCount)
  const pairs = headPairs(axis, heads)
  const head = (id: string) => {
    const h = heads.find(v => v.id === id)
    assert.ok(h, 'Missing grid head ' + id)
    return h
  }
  const west = head('P13'), south = head('P50'), common = head('P51'), east = head('P49')
  const study = girders['study-north'], cloak = girders['cloak-west'], outer = girders['outer-W']
  const turn = crossBeams['study-L-return'], link = crossBeams['study-L-north']
  assert.ok(study && cloak && outer && turn && link, 'Missing grid route')
  const J = turn.a, K = link.b
  assert.equal(study.axis, 'x')
  assert.equal(cloak.axis, 'y')
  assert.equal(outer.axis, 'y')
  assert.deepEqual([turn.start, link.end, link.start], ['study-north', 'study-L-return', 'outer-W'])
  assert.deepEqual(J, [study.extent[0], study.datum])
  assert.ok(axis[1] === study.datum && between(axis[0], study.extent))
  assert.ok(turn.b[0] === J[0] && K[0] === J[0] && between(K[1], [J[1], turn.b[1]]) && K[1] > J[1])
  assert.deepEqual(link.a, west.xy)
  assert.ok(link.a[1] === K[1] && west.xy[0] < K[0])
  for (const member of [cloak, outer, turn, link]) assert.deepEqual(member.z, study.z)
  function seat(g: Girder, name: string, h: Head) {
    const [u, transverse] = g.axis === 'x' ? h.xy : [h.xy[1], h.xy[0]]
    assert.ok(h.roles.includes(name) && transverse === g.datum && between(u, g.extent)
      && g.heads.some(s => s.id === h.id && s.u === u && s.offset === 0) && h.capZ[1] === g.z[1], 'Disconnected ' + h.id)
  }
  seat(study, 'study-north', common)
  seat(study, 'study-north', east)
  seat(cloak, 'cloak-west', common)
  seat(cloak, 'cloak-west', south)
  seat(outer, 'outer-W', west)
  const [x, y] = common.xy, [w, h] = common.capXY
  assert.ok(w > 0 && h > 0 && east.xy[0] > x)
  const cap = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
  const overlapMm = [0, 1].map(i => Math.max(0, Math.min(cap[i + 2], pad[i + 2]) - Math.max(cap[i], pad[i])))
  const P49 = (axis[0] - x) / (east.xy[0] - x)
  const witness = threeHeadBalance(axis, heads)
  assert.ok(witness?.compressionOnly, 'No compression-only witness on this route')
  const cut = (origin: XY) => {
    const external = transportFloorInterfaceWrench([0, 0, witness.fractions.P13, 0, 0, 0], [...west.xy, 0], [...origin, 0])
    return { origin, external, balancingCut: external.map(v => -v) }
  }
  return {
    axis, pad, commonCapXYXYMm: cap, overlapMm, westOfCapMm: cap[0] - axis[0], westOfCentreMm: x - axis[0],
    isolated: { P49, P51: 1 - P49, compressionOnly: P49 >= 0 && P49 <= 1 }, pairs,
    headAxes: { P13: west.xy, P50: south.xy, P51: common.xy, P49: east.xy },
    witness, cuts: { J: cut(J), K: cut(K) },
    gridZMm: study.z, capZMm: common.capZ,
  }
}
