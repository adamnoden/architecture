import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import type { DrawingPrimitiveV2 } from '../../../compiler/publication-drawing-v2/model.js'
import { studyTransfer, type Grid } from './stair-south-transfer.js'

const compile = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const { comparison } = await compile.readSteelPrecastCase()
const steel = await compile.steelPrecastCase({ ...comparison, settings: { ...comparison.settings,
  caseId: 'rear-endplate-long-ns-candidate', schema: 'str-steel-precast-settings/9',
  serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25,
  rearEndPlate: JSON.parse(readFileSync(new URL('rear-endplate-inputs.json', import.meta.url), 'utf8')) } })
const ledger = steel.wholeFloorGravity
assert.ok(ledger.status === 'computed-boundary-ledger')
const pads = ledger.locatedPadInterfaces.filter(p => p.padId === 'stair-south-seat')
assert.equal(pads.length, 1)
const pad = pads[0]
assert.equal(pad.memberId, 'stair-east-south')
assert.equal(pad.belowPadLoadPathAccepted, false)
const receiver = 'pad/' + pad.padId + '/beam-seat'
const cuts = ledger.terminalCuts.filter(t => t.receiverId === receiver)
assert.ok(cuts.length > 0)
for (const t of cuts) assert.deepEqual(t.atXYMm, pad.reactionXYMm)

const bytes = readFileSync(new URL('current-house-grid.json', import.meta.url))
const gridBlob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
assert.equal(gridBlob, steel.source.files['project/str/studies/current-house-grid.json'])
const grid: Grid = JSON.parse(bytes.toString())
const result = studyTransfer(grid, pad.reactionXYMm, pad.rectXYXYMm)
const wall = steel.geometry.floorSupportWalls.find(w => w.id === 'study-L-north')
assert.ok(wall && wall.a[1] === result.cuts.K.origin[1])
const receipt = {
  schema: 'str-stair-south-transfer/1', source: { gridBlob, caseDigest: steel.source.caseDigest,
    bindingDigest: steel.source.bindingDigest, receiver, terminalCount: cuts.length },
  scope: 'Unit downward action only. Conditional grid equilibrium. No assigned pile loads, vertical transfer, stiffness or capacity acceptance.',
  convention: 'XY mm east/north. Up positive. [Fx,Fy,Fz,Mx,My,Mz] in kN and kNm per kN. External P13 side, balancing cut on that body.',
  wallOpeningsAboveLinkXMm: wall.holes, ...result,
  actualHeadReactions: null, belowPadLoadPathAccepted: false, structuralAcceptance: false, adopted: false,
}

const { axis: A, headAxes: { P13, P49, P50, P51 }, cuts: { J, K } } = result
const scale = 25
const marks: DrawingPrimitiveV2[] = []
const x = (u: number) => 16 + (u - P13[0]) / scale
const y = (v: number) => 45 + (P13[1] - v) / scale
const point = ([u, v]: readonly number[]) => ({ x: x(u), y: y(v) })
function label(id: string, x: number, y: number, value: string, role: 'marker' | 'note' | 'label' = 'note') {
  marks.push({ kind: 'text', id, x, y, value, role })
}
function line(id: string, x1: number, y1: number, x2: number, y2: number, dashed = false) {
  marks.push({ kind: 'line', id, a: { x: x1, y: y1 }, b: { x: x2, y: y2 },
    role: dashed ? 'secondary' : 'profile', dash: dashed ? 'datum' : 'none' })
}
function box(id: string, [a,b,c,d]: readonly number[], fill: 'none' | 'faint') {
  marks.push({ kind: 'rect', id, x: x(a), y: y(d), width: (c-a)/scale, height: (d-b)/scale,
    stroke: 'secondary', fill })
}
const fmt = (v: number) => String(+v.toFixed(6))
label('title', 12, 10, 'STR   /   STUDY STAIR     •     South seat to ground grid', 'marker')
label('scope', 12, 16, 'Unit downward force at A   /   N up   /   selected axes in mm   /   1:25   /   conditional comparison only')
line('top', 12, 21, 285, 21)
box('P51-cap', result.commonCapXYXYMm, 'faint')
box('pad', result.pad, 'none')
for (const [name, a, b] of [
  ['study-L-north', P13, K.origin], ['study-L-return', K.origin, J.origin],
  ['study-north', J.origin, P51], ['cloak-west', P51, P50], ['east', P51, P49],
] as const) {
  const p = point(a), q = point(b)
  line(name, p.x, p.y, q.x, q.y, name === 'east')
}
for (const [id, v] of Object.entries({ P13, P49, P50, P51, A, J: J.origin, K: K.origin })) {
  const p = point(v)
  marks.push({ kind: 'rect', id: 'dot-' + id, x: p.x - .8, y: p.y - .8, width: 1.6, height: 1.6, fill: 'ink' })
  const offset = id === 'J' ? -6 : id === 'A' ? 7 : -5
  label('label-' + id, p.x - (id === 'J' || id === 'P50' ? 7 : 2), p.y + offset, id, 'marker')
}
for (const [i, [lo, hi]] of wall.holes.entries()) {
  line('opening-' + i, x(lo), 38, x(hi), 38, true)
  label('opening-label-' + i, x(lo), 35, (hi - lo) + ' opening in wall above')
}
label('north', 44, 51, 'study-L-north   /   ' + (K.origin[0] - P13[0]))
label('return', x(J.origin[0]) - 32, 57, 'study-L-return   /   ' + (K.origin[1] - J.origin[1]))
label('study', x(P51[0]) + 15, y(P51[1]) - 5, 'study-north')
label('cloak', x(P51[0]) + 4, 103, 'cloak-west   /   ' + (P51[1] - P50[1]))
label('pad-label', 16, 85, 'A   /   stair-south-seat    (' + A.join(', ') + ')', 'marker')
label('offset', 16, 92, result.westOfCentreMm + ' west of P51 centre   /   ' + result.westOfCapMm + ' outside cap')
label('overlap', 16, 99, 'Pad outline overlaps shaded cap by ' + result.overlapMm.join(' × ') + ' in plan only.')
label('span', 16, 110, 'P13 is the nearest head strictly west of A   /   ' + result.pairs.nearestStrictlyWest!.distanceMm.toFixed(1))
label('gap', 16, 117, 'Vertical pad-to-grid transfer remains unproved.')
line('division', 204, 27, 204, 137)
label('pair', 211, 32, '01    /    Isolated line fails', 'marker')
label('pair-result', 211, 40, 'P49   ' + fmt(result.isolated.P49) + '       P51   ' + fmt(result.isolated.P51))
label('none', 211, 47, 'No containing pair among ' + result.pairs.tested + ' tested.')
label('three', 211, 60, '02    /    Possible fractions only', 'marker')
Object.entries(result.witness.fractions).forEach(([id, f], i) => label('fraction-' + id, 211, 68 + i * 7, id + '     ' + fmt(f)))
label('cut', 211, 96, '03    /    P13 side, external actions', 'marker')
label('units', 211, 103, 'Fz in kN   /   Mx, My in kNm per kN')
for (const [name, c] of Object.entries(result.cuts)) {
  label('cut-' + name, 211, name === 'J' ? 112 : 120, name + '    ' + c.external.slice(2,5).map(fmt).join('   /   '))
}
label('balance', 211, 129, 'Balancing cut takes opposite signs.')
line('foot', 12, 143, 285, 143)
label('interpret', 12, 151, 'My is torsion on the north–south return and bending on the transverse link only for a single route.', 'marker')
label('limit', 12, 158, 'Parallel paths share the aggregate demand. Joint continuity, reinforcement, anchorage, pile reactions and resistance remain unresolved.')
const svg = renderDrawingSceneV2Svg({ widthMm: 297, heightMm: 168, viewId: 'STR-STUDY-SOUTH',
  scaleDenominator: scale, sourceId: sha256SemanticFingerprint(receipt), title: 'Study stair south seat', description: receipt.scope, primitives: marks })
const mode = process.argv[2]
assert.ok(mode === '--check' || mode === '--write', 'Choose --check or --write')
for (const [ext, data] of [['json', JSON.stringify(receipt, null, 2) + '\n'], ['svg', svg]]) {
  const file = new URL('stair-south-transfer.' + ext, import.meta.url)
  if (mode === '--check') assert.equal(readFileSync(file, 'utf8'), data, 'Stale stair transfer ' + ext)
  else writeFileSync(file, data)
}
console.log(JSON.stringify({ mode, gridBlob, receiver, pairs: result.pairs, witness: result.witness }))
