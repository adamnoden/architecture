import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import type { DrawingPrimitiveV2 } from '../../../compiler/publication-drawing-v2/model.js'
import { pier, type Arch } from './east-heel.js'
import { around, centre, header, inside, lining, seat, transfer } from './bearing-interfaces.js'

const mode = process.argv[2]
assert.ok(mode === '--check' || mode === '--write')
for (const name of ['stair-south-base.ts', 'east-heel-proof.ts']) {
  execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL(name, import.meta.url)), '--check'])
}
const read = (name: string) => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url), 'utf8'))
const south = read('stair-south-base'), east = read('east-heel')
const model = read('../../had/studies/water-replan').model
const mat = (path: string) => read('../../mat/studies/' + path)
const interiors = mat('interiors-whole-house-assembly')
const dry = model.finishRewind.dry
const coats = [dry.scratch, dry.float, dry.finish]
const reserves = [dry.silicatePreparationTerritory, dry.fitAllowance]
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
assert.equal(sum(coats) + sum(reserves), dry.total)
const named = (rows: { id: string }[], id: string) => {
  const matches = rows.filter(r => r.id === id)
  assert.equal(matches.length, 1, id)
  return matches[0]
}
type Wall = { id: string, a: number[], b: number[], finishedFaces: number[], faceFinish: number[] }
const wall = (id: string) => named(model.groundWalls, id) as Wall
const layers = (named(interiors.systems, 'W-D') as { id: string, layers: [string, number][] }).layers
assert.deepEqual(layers.map(l => l[1]), [...coats, ...reserves])
for (const id of ['G-STUDY', 'G-HALL', 'G-STAIR']) {
  assert.ok((named(interiors.occurrences, id) as { id: string, families: string[] }).families.includes('W-D'))
}
const arm = wall('study-cloak-north'), turn = wall('study-L-return'), cloak = wall('cloak-west')
assert.deepEqual(arm.faceFinish, [dry.total, dry.total])
assert.deepEqual(arm.a, turn.a)
assert.equal(arm.a[1], cloak.b[1])
const trial = seat(south.flange, south.pad)
const { x, y, error, relative } = trial
assert.deepEqual([centre(x.contact), centre(y.contact)], south.axis)
assert.equal(x.host[0], arm.a[0])
const starterX = [south.arm.base[0], south.arm.base[2]], starterY = [south.arm.base[1], south.arm.base[3]]
const starter = { x: inside(x.host, starterX), y: inside(y.host, starterY) }
assert.ok(Math.min(...starter.x, ...starter.y) >= 0)
// HAD ground room split. The north exposed run starts beyond the L return.
// The cloak starts farther east. Neither the door nor a dry service route moves.
const northStart = turn.finishedFaces[1], eastClear = cloak.finishedFaces[0] - x.host[1]
assert.ok(eastClear > 0 && northStart < south.axis[0] && south.axis[0] < x.host[1])
assert.ok(arm.finishedFaces[1] < turn.b[1] && turn.b[1] < wall('protected-west-cross').finishedFaces[0])
const spaces = inside(y.host, arm.finishedFaces)
const margins = spaces.map(room => ({
  named: room - dry.total, bare: room - sum(coats),
  lowerTarget: lining(room, 10, 8, 2, reserves), extraOne: lining(room, 10, 8, 2, reserves, 1),
  thickerFloat: lining(room, 10, 9, 2, reserves), thickerSkim: lining(room, 10, 8, 3, reserves),
  shiftedFixedFace: lining(room - error, 10, 8, 2, reserves),
}))
const fixedWestPadMin = x.contact[1] + relative - x.pad[0]
const study = { fixedWestPadMin, fixedWestHostMin: fixedWestPadMin + 2 * relative, axis: south.axis, trial, starter, starterY, faces: arm.finishedFaces, spaces, layers,
  southStudyX: x.host, northProtectedX: [northStart, x.host[1]], eastClear, margins,
  firstLoss: { pad143: inside(y.contact, around(south.axis[1], 143), relative),
    host147: inside(y.pad, around(south.axis[1], 147), relative),
    originalX: inside([south.pad[0], south.pad[2]], x.host, relative),
    independentStarterX: inside(x.host, starterX, relative) } }

const grid = read('current-house-grid'), beam = grid.girders['court-E']
const p36 = named(grid.heads, 'P36') as { id: string, xy: number[], capXY: number[], capZ: number[], roles: string[] }
assert.equal(beam.axis, 'y')
assert.deepEqual(named(beam.heads, p36.id), { id: p36.id, u: p36.xy[1], offset: 0 })
assert.ok(p36.roles.includes('court-E') && p36.xy[0] === beam.datum && p36.capZ[1] === beam.z[1])
const beamX = around(beam.datum, beam.width)
const core = [east.section.left[0].x, east.section.left[2].x]
assert.equal(centre(core), east.section.left[1].x)
const pour = mat('floor-pour-boundary.results'), family = pour.airAndCapillaryRegister.proposedStraightPerimeter
const cuts = family.straightSections.filter((q: { wall: string }) => q.wall === 'court-east')
assert.equal(cuts.length, 1)
const cut = cuts[0], station = cut.stationAlongWall_mm
assert.equal(cut.beam, 'court-E')
assert.deepEqual(cut.beamNormalBounds_mm, beamX)
assert.deepEqual(cut.coreNormalBounds_mm, core)
const face = model.court[0] + model.court[2]
const shell = mat('sw-corner-envelope').occurrence.ordinaryPerpendicularLayers_mm
const [weather, drain, glass, masonry, finish] = shell.map(([, a, b]: [string, number, number]) => [face + a, face + b])
assert.deepEqual(core, masonry)
assert.equal(finish[1], face + model.envelope)
assert.equal(drain[1] - drain[0], cut.drainedGapPlanRetained_mm)
const dpc = cut.centredHeaderNormalBounds_mm, z = pour.actualFloor.stack.innerDpc
assert.deepEqual(dpc, around(centre(core), pour.airAndCapillaryRegister.ordinaryDpcControl.headerWidth))
assert.equal(beam.z[1], z[0])
const drop = z[0] - pour.actualFloor.slab.top
assert.equal(drop, family.clearCavityDepthBelowInnerBandBase_mm)
const eccentricity = centre(core) - beam.datum
const shifts = [0, dpc[1] - core[1], dpc[1] - core[1] + 1, eccentricity].map(dx => header(core, dpc, drain, dx))
assert.equal(shifts[0].glassLeft, cut.glassPlanRemainingAtBand_mm)
const original = east.strips[0], shifted = east.strips[2]
const clearAt = (arches: Arch[]) => pier(arches, original.south, original.north).exclusion
const clear = clearAt(east.court.ground)
assert.deepEqual(clearAt(east.court.first), clear)
const clearY = [clear.lo, clear.hi]
const cases = [shifted, original].map(q => {
  const strip = [q.south, q.north]
  assert.ok(Math.min(...inside(strip, beam.extent, 10)) >= 0)
  return transfer(strip, clearY, core, p36.xy, 10)
})
const passage = grid.crossBeams['passage-S']
assert.equal(passage.a[1], p36.xy[1])
assert.ok(passage.a[0] > beamX[1] && passage.b[0] > passage.a[0])
const low = Math.min(station, ...cases.map(c => c.strip[0] - 10))
const high = Math.max(station, ...cases.map(c => c.strip[1] + 10))
type Member = { a: number[], b: number[], width: number }
function crosses(a: number[], b: number[], width: number) {
  if (a[0] === b[0]) return false
  assert.equal(a[1], b[1])
  return Math.min(a[0], b[0]) <= beamX[1] && Math.max(a[0], b[0]) >= beamX[0]
    && a[1] + width / 2 >= low && a[1] - width / 2 <= high
}
for (const v of Object.values(grid.crossBeams) as Member[]) assert.ok(!crosses(v.a, v.b, v.width))
for (const v of Object.values(grid.girders) as { axis: string, extent: number[], datum: number, width: number }[]) {
  if (v.axis === 'x') assert.ok(!crosses([v.extent[0], v.datum], [v.extent[1], v.datum], v.width))
}
const highestCrown = east.levels.firstMm + Math.max(...east.court.first.map((a: Arch) => a.head + a.radialRingTrial))
const court = { highestCrown, rawAboveCrown: east.section.minRaw - highestCrown, station, deltaY: cases[0].y - station, weather, drain, glass, core, finish, dpc, z, drop,
  beamX, beamY: beam.extent, beamZ: beam.z, head: p36.xy, capX: around(p36.xy[0], p36.capXY[0]),
  capY: around(p36.xy[1], p36.capXY[1]), capZ: p36.capZ, margins: inside(core, beamX), eccentricity,
  clearY, cases, shifts, recenteredWeatherOverlap: weather[1] - shifts[3].moved[0], passageStart: passage.a, transverseSearchY: [low, high] }
const receipt = { scope: 'Unadopted geometry in mm. Downward unit action only. No resistance or assembly approval.',
  sources: { south: sha256SemanticFingerprint(south), east: sha256SemanticFingerprint(east) },
  study, court, adopted: false, physicalAcceptance: false }

const marks: DrawingPrimitiveV2[] = []
function label(id: string, x: number, y: number, value: string, role: 'marker' | 'note' | 'label' = 'note') {
  marks.push({ kind: 'text', id, x, y, value, role })
}
function line(id: string, x1: number, y1: number, x2: number, y2: number, dashed = false) {
  marks.push({ kind: 'line', id, a: { x: x1, y: y1 }, b: { x: x2, y: y2 },
    role: dashed ? 'secondary' : 'profile', dash: dashed ? 'datum' : 'none' })
}
const fmt = (v: number) => String(+v.toFixed(3))
const range = (a: number[]) => a.map(fmt).join(' – ')
function rect(id: string, x: number, y: number, w: number, h: number, shade = false) {
  marks.push({ kind: 'rect', id, x, y, width: w, height: h, stroke: 'secondary', fill: shade ? 'faint' : 'none' })
}
label('title', 12, 10, 'STR    /    BEARING INTERFACES     •     Study stair and east court', 'marker')
label('status', 215, 10, 'UNADOPTED    /    geometry only    /    mm')
line('rule', 12, 15, 285, 15)
line('divider', 142, 21, 142, 186)
label('a', 12, 24, '01    Study    /    Y section at X' + south.axis[0], 'marker')
label('south', 12, 31, 'South   •   Study')
label('north-face', 89, 31, 'North   •   protected route')
const sy = (u: number) => 73 + (u - south.axis[1]) / 2
// Widths at 1:2, vertical breaks between interfaces. No invented pad depth.
for (const [i, [name, extent]] of ([
  ['Flange', y.contact], ['Pad', y.pad], ['Host', y.host], ['Mineral base', starterY],
] as const).entries()) {
  const top = 41 + i * 15
  rect('stack-' + i, sy(extent[0]), top, (extent[1] - extent[0]) / 2, 10, i % 2 === 1)
  label('size-' + i, 49, top + 6, name + '    ' + range(extent))
}
for (const [i, u] of arm.finishedFaces.entries()) {
  line('face-' + i, sy(u), 37, sy(u), 84, true)
  label('face-text-' + i, sy(u) - 4, 36, String(u))
  label('lining-' + i, sy(u) + (i ? -8 : 3), 77, String(spaces[i]))
}
label('scale', 12, 103, 'Widths 1:2    /    Z schematic    /    pad and bed depths held')
label('plan', 12, 114, 'Plan    /    retained length, ±1 per body', 'marker')
label('pad', 12, 122, 'Pad X' + range(x.pad) + '     •     host X' + range(x.host))
label('north', 12, 130, 'Exposed north from X' + northStart + '    /    cloak clear ' + eastClear)
label('setting', 12, 138, 'Worst Y margins   ' + y.flangeToPad[0] + ' flange to pad   /   ' + y.padToHost[0] + ' pad to host')
label('coat', 12, 150, 'Lining per face    /    available ' + spaces[0], 'marker')
label('named', 12, 158, 'Named ' + dry.total + '   /   bare ' + sum(coats) + '    •    deficits ' + -margins[0].named + ' and ' + -margins[0].bare)
label('trial', 12, 166, 'Trial 10 + 8 + 2 + 1 + 2    /    spare ' + margins[0].lowerTarget)
label('hold', 12, 174, 'A 1 mm extra coat fails. Resolve the mixed substrate,')
label('hold2', 12, 181, 'setting and return before any lining or bearing choice.')
label('b', 151, 24, '02    Court east    /    X–Z at MAT Y' + station, 'marker')
label('detail', 151, 31, '1:5    /    occupied finish at X' + finish[1] + '    /    drain ' + (drain[1] - drain[0]))
const cx = (u: number) => 157 + (u - beamX[0]) / 5
const cz = (v: number) => 54 - v / 5
function band(id: string, a: number[], lo: number, hi: number, shade = false) {
  rect(id, cx(a[0]), cz(hi), (a[1] - a[0]) / 5, (hi - lo) / 5, shade)
}
band('grid', beamX, -300, z[0], true)
band('header', dpc, z[0], z[1])
band('wall', core, z[1], 65, true)
band('finish', finish, 0, 65)
band('leaf', weather, z[0], 65, true)
band('insulation', [glass[0], dpc[0]], z[0], z[1])
band('upper-glass', glass, z[1], 65)
line('datum', cx(beam.datum), 38, cx(beam.datum), 96, true)
line('core-axis', cx(centre(core)), 38, cx(centre(core)), 96, true)
line('lever', cx(beam.datum), 37, cx(centre(core)), 37)
label('moment', cx(beam.datum) + 7, 36, String(eccentricity))
label('brick', cx(weather[0]) + 2, 52, 'Brick')
label('glass', cx(glass[0]) + 2, 52, 'Glass')
label('glass2', cx(glass[0]) + 1, 78, fmt(shifts[0].glassLeft))
label('dpc', cx(dpc[0]) + 3, 73, 'Header ' + (dpc[1] - dpc[0]))
label('base', 153, 88, 'Z' + z[0])
label('top', 267, 59, 'Z' + z[1])
label('beam', 161, 100, 'court-E    X' + range(beamX))
label('truncated', 161, 108, 'To Z' + beam.z[0])
label('cap', 231, 103, 'Shared footprint')
label('head', 231, 110, 'P36  X' + p36.xy[0])
label('limit', 151, 121, 'Core X' + range(core) + '     •     header X' + range(dpc))
label('shift', 151, 129, 'West shift limit ' + shifts[1].westShift + '    /    recenter loses ' + shifts[3].uncovered + ' core')
label('ref', 151, 140, 'Separate unit actions about P36    /    kNm per kN', 'marker')
const columns = [151, 180, 211, 237]
for (const [i, title] of ['Y centre', 'Mx', 'My', 'Overlap / worst'].entries()) label('column-' + i, columns[i], 148, title)
for (const [i, c] of cases.entries()) {
  const values = [fmt(c.y), c.aboutHead[3].toFixed(6), c.aboutHead[4].toFixed(4), fmt(c.overlap) + '   /   ' + fmt(c.worst)]
  values.forEach((value, j) => label('v' + i + j, columns[j], 156 + 8 * i, value))
}
label('window', 151, 174, 'Y' + range(clearY) + '    /    ±10 along wall    /    projection only')
label('wet', 151, 181, 'Cavity drop ' + drop + '    /    no demonstrated tray or finite joint')
line('bottom', 12, 189, 285, 189)
label('scope', 12, 197, 'No adopted floor level, member, pressure or pile load. Existing roof retained without loft. Resolve contacts and drainage before use.', 'marker')
const svg = renderDrawingSceneV2Svg({ widthMm: 297, heightMm: 204, viewId: 'STR-BEARING-INTERFACES',
  scaleDenominator: 5, sourceId: sha256SemanticFingerprint(receipt), title: 'Bearing interfaces',
  description: receipt.scope, primitives: marks })
for (const [ext, data] of [['json', JSON.stringify(receipt, null, 2) + '\n'], ['svg', svg]]) {
  const file = new URL('bearing-interfaces.' + ext, import.meta.url)
  if (mode === '--write') writeFileSync(file, data)
  else assert.equal(readFileSync(file, 'utf8'), data, 'Stale bearing interfaces ' + ext)
}
console.log({ mode, spaces, eccentricity, overlaps: cases.map(c => c.overlap) })
