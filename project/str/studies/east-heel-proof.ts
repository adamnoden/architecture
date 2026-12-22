import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { readCurrentDesignResolution } from '../../../compiler/reference-house/current-design/resolve.js'
import { readBoundOccupiedServices } from '../../../compiler/reference-house/current-design/occupied-services.js'
import { currentRoofZ, layoutFamilySource } from '../../../compiler/reference-house/georgian/layout-family.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import type { DrawingPrimitiveV2 } from '../../../compiler/publication-drawing-v2/model.js'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import { limits, pier, section, type Arch } from './east-heel.js'

const { levels, roof } = await prepareCurrentDesignCompile(readGeorgianDesignSnapshot()).readStairRouteCase()
const { design: d, roofBuildZone, sectionAssemblyChoices: { roofCeiling: ceiling, layers } } = layoutFamilySource
const { inner, finish } = d.section
const offset = layers.weather + layers.cavity
assert.equal(levels.storageDeckMm, null)
assert.equal(levels.upperCeilingMm, ceiling.top - ceiling.member - ceiling.lining)
assert.equal(layers.innerIncludingFinish, inner + finish)
assert.equal(d.envelope, offset + inner + finish)
assert.equal(roof.buildDepth, roofBuildZone)
assert.equal(roof.shell - roof.courtInset, d.court.x + d.court.width)
const s = section(roof, 6000, 6250, inner, offset)
for (const p of [...s.left, s.ridge, ...s.right]) assert.equal(currentRoofZ(p.x, s.y), p.weather)

// Read only plan and opening data from the occupied comparison. Its raised
// weather datum, normal layer recipe and protected ceiling do not apply here.
type WallArch = Arch & { wall: string }
const m = readBoundOccupiedServices(readCurrentDesignResolution()).house.model as unknown as {
  archOpeningRegister: Record<'GROUND' | 'FIRST', WallArch[]>, envelope: number, finishRewind: { dry: { total: number } }
}
assert.equal(m.envelope - m.finishRewind.dry.total, offset + inner)
type Port = { wallId: string, xyMm: number[], clearGroundAlongIntervalMm: number[], sourceFloorLoopCoreWidthMm: number }
const ports: Port[] = JSON.parse(readFileSync(new URL('north-portal-receiving-proof.json', import.meta.url), 'utf8')).catalogue.ports
function support(wall: string, x: number) {
  const matches = ports.filter(p => p.wallId === wall && p.clearGroundAlongIntervalMm?.[0] <= s.y && p.clearGroundAlongIntervalMm[1] >= s.y)
  assert.equal(matches.length, 1)
  const { xyMm, clearGroundAlongIntervalMm: openingGap, sourceFloorLoopCoreWidthMm } = matches[0]
  assert.equal(xyMm[0], x)
  assert.equal(sourceFloorLoopCoreWidthMm, inner)
  function arches(level: 'GROUND' | 'FIRST') {
    return m.archOpeningRegister[level].filter(a => a.wall === wall)
      .map(({ id, centre, width, head, spring, radialRingTrial }) => ({ id, centre, width, head, spring, radialRingTrial }))
  }
  const ground = arches('GROUND'), first = arches('FIRST')
  assert.deepEqual(openingGap, [Math.max(...ground.filter(a => a.centre < s.y).map(a => a.centre + a.width / 2)),
    Math.min(...ground.filter(a => a.centre > s.y).map(a => a.centre - a.width / 2))])
  return { wall, xyMm, openingGap, ground, first }
}
const court = support('court-east', s.left[1].x), outer = support('outer-east', s.right[1].x)
function strip(y: number) {
  const half = (s.north - s.south) / 2, south = y - half, north = y + half
  const cut = section(roof, south, north, inner, offset)
  assert.deepEqual(cut.left, s.left)
  assert.deepEqual(cut.right, s.right)
  return { south, north, walls: [court, outer].map(w => ({ wall: w.wall,
    first: pier(w.first, south, north), ground: pier(w.ground, south, north) })) }
}
const requested = strip(s.y)
function common(key: 'radial' | 'exclusion') {
  const gaps = requested.walls.flatMap(w => [w.first[key], w.ground[key]])
  const lo = Math.max(...gaps.map(g => g.lo)), hi = Math.min(...gaps.map(g => g.hi))
  return { lo, hi, width: hi - lo, spare: hi - lo - (s.north - s.south) }
}
const radial = common('radial'), exclusion = common('exclusion')
const strips = [requested, strip(court.xyMm[1]), strip((radial.lo + radial.hi) / 2)]
const cos = Math.cos(roof.pitchDeg * Math.PI / 180)
const seatError = 10, roofError = 10, top = 110
const trial = (z: number, h: number) => limits(s, ceiling.top, seatError, roofError, 0, h, z)
const seats = [6780, 6800, 6850].map(z => ({ free: trial(z, 0), vertical: trial(z, top), normal: trial(z, top / cos) }))
const receipt = {
  scope: 'Retained east roof • local geometry only • mm • unadopted • no load or resistance',
  roof, levels, ceilingTop: ceiling.top, inner, offset, court, outer, strips, radial, exclusion, section: s,
  normalReserve: roof.buildDepth * cos, horizontalMargin: s.minRaw - ceiling.top, seatError, roofError, seats,
}

const marks: DrawingPrimitiveV2[] = []
function label(id: string, x: number, y: number, value: string, role: 'marker' | 'note' | 'label' = 'note') {
  marks.push({ kind: 'text', id, x, y, value, role })
}
function line(id: string, x1: number, y1: number, x2: number, y2: number, dashed = false) {
  marks.push({ kind: 'line', id, a: { x: x1, y: y1 }, b: { x: x2, y: y2 },
    role: dashed ? 'secondary' : 'profile', dash: dashed ? 'datum' : 'none' })
}
const fmt = (n: number) => String(+n.toFixed(3))
const x = (u: number) => 14 + (u - d.court.x - d.court.width) / 25
const y = (z: number) => 82 - (z - levels.upperCeilingMm) / 25
label('title', 12, 10, 'STR    /    EAST WING     •     Retained roof   +   local bearing envelope', 'marker')
label('status', 207, 10, 'UNADOPTED     /     geometry only     /     mm')
line('rule', 12, 14, 285, 14)
label('section', 12, 22, '01    X–Z   /   Y' + s.y + '    •    1:25    •    ' + roof.pitchDeg + '°    •    no loft', 'marker')
label('ridge', x(s.ridge.x) - 19, y(s.ridge.weather) - 4, 'X' + s.ridge.x + '   Z' + fmt(s.ridge.weather))
for (const [side, end, face, dir] of [
  ['court', s.left, roof.shell - roof.courtInset, -1], ['outer', s.right, roof.shell, 1],
] as const) {
  const [a, b, c] = end
  line(side, x(face), y(roof.eaves), x(s.ridge.x), y(s.ridge.weather))
  line(side + '-raw', x(face), y(roof.eaves - roof.buildDepth), x(s.ridge.x), y(s.ridge.raw), true)
  for (const p of [a, c]) line(side + p.x, x(p.x), y(p.raw), x(p.x), 89)
  line(side + '-axis', x(b.x), y(b.weather) - 4, x(b.x), 100, true)
  label(side + '-id', x(b.x) - 10, 105, side + '   X' + b.x)
  line(side + '-tick', x(b.x) - 1, 98, x(b.x) + 1, 96)
  label(side + '-eave', x(b.x) + dir * 5 - 9, 61, 'Z' + roof.eaves)
}
for (const z of [levels.upperCeilingMm, ceiling.top]) line('ceiling-' + z, x(s.left[2].x + finish), y(z), x(s.right[2].x - finish), y(z))
label('ceiling', 76, 74, 'Ceiling    Z' + levels.upperCeilingMm + ' – ' + ceiling.top)
label('reserve', 89, 55, 'Dashed skin')
label('depth', 89, 60, roof.buildDepth + ' vertical')
line('span', x(s.left[1].x), 97, x(s.right[1].x), 97)
label('span-id', 84, 94, s.span + '   core axes')
label('detail', 202, 22, '02    Court core    /    1:5', 'marker')
const dx = (u: number) => 205 + (u - s.left[0].x) / 5
const dy = (z: number) => 29 + (s.left[2].weather - z) / 5
const [a, b, c] = s.left
for (const key of ['weather', 'raw'] as const) {
  line(key, dx(a.x), dy(a[key]), dx(c.x), dy(c[key]), key === 'raw')
  label(key + '-id', 237, dy(c[key]) + 1, key + '   ' + fmt(c[key]))
  label(key + '-low', 237, dy(a[key]) + 1, 'low   ' + fmt(a[key]))
}
for (const p of [a, c]) line('edge' + p.x, dx(p.x), dy(p.weather), dx(p.x), 106, true)
line('width', dx(a.x), 106, dx(c.x), 106)
label('width-id', 212, 111, inner + '  core')
const trialSeat = seats[0].free
for (const [name, z] of [['cap', trialSeat.upper], ['seat', trialSeat.seat], ['floor', trialSeat.lower]] as const) {
  line(name, dx(a.x), dy(z), dx(c.x), dy(z), name !== 'seat')
  label(name + '-id', 237, dy(z) + 1, name + '   ' + fmt(z))
}
label('top-room', 209, dy(trialSeat.seat) - 10, 'h ≤ ' + fmt(trialSeat.above))
label('base-room', 209, dy(trialSeat.seat) + 8, 'm ≤ ' + fmt(trialSeat.below))
line('table', 12, 116, 285, 116)
label('trials', 12, 124, '03    Local seat    /    ±' + seatError + ' seat and ±' + roofError + ' roof in Z', 'marker')
label('limit', 155, 124, '04    Along-wall checks    /    signed Y gaps', 'marker')
const row = (i: number, values: (string | number)[]) => values.forEach((v, j) =>
  label('cell-' + i + '-' + j, [12, 35, 58, 81, 116][j], 132 + 7 * i, typeof v === 'string' ? v : fmt(v)))
row(0, ['Seat Z', 'm max', 'h max', 'After 110 Z', 'After 110 ⟂'])
seats.forEach(({ free, vertical, normal }, i) => row(i + 1, [free.seat, free.below, free.above, vertical.above, normal.above]))
label('budget', 12, 163, 'm + h ≤ ' + fmt(trialSeat.budget) + '    /    110 normal consumes ' + fmt(seats[0].normal.h) + ' vertical.')
strips.slice(0, 2).forEach(({ south, north, walls }, i) => {
  label('strip-' + i, 155, 132 + 16 * i, 'Y' + south + ' – ' + north + '     /     court FIRST radial   ' + fmt(walls[0].first.radial.margin))
  label('gap-' + i, 155, 138 + 16 * i, 'Outer GROUND jamb   ' + fmt(walls[1].ground.jamb.margin) + '     /     radial   ' + fmt(walls[1].ground.radial.margin))
})
label('warning', 155, 163, 'Common gap    /    radial ' + fmt(radial.width) + '    /    full ring setback ' + fmt(exclusion.width))
line('foot', 12, 169, 285, 169)
label('scope', 12, 177, 'Local mineral depth m below seat   +   heel and all upper layers h above. No through tie, capacity or assembly selected.', 'marker')
label('next', 12, 185, 'Resolve the finite arch and seat junction, bearing footprint, anchorage and layer returns before assigning any support.')
const svg = renderDrawingSceneV2Svg({ widthMm: 297, heightMm: 193, viewId: 'STR-EAST-HEEL',
  scaleDenominator: 25, sourceId: sha256SemanticFingerprint(receipt), title: 'East roof heel', description: receipt.scope, primitives: marks })
const mode = process.argv[2]
assert.ok(mode === '--check' || mode === '--write', 'Choose --check or --write')
for (const [ext, data] of [['json', JSON.stringify(receipt, null, 2) + '\n'], ['svg', svg]]) {
  const file = new URL('east-heel.' + ext, import.meta.url)
  if (mode === '--check') assert.equal(readFileSync(file, 'utf8'), data, 'Stale east heel ' + ext)
  else writeFileSync(file, data)
}
console.log({ mode, span: s.span, budget: trialSeat.budget, horizontalMargin: receipt.horizontalMargin })
