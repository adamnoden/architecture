import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import type { DrawingSceneV2, DrawingPrimitiveV2 } from '../../../compiler/publication-drawing-v2/model.js'
import { exteriorApertures } from '../../../compiler/reference-house/georgian/exterior-isometrics.js'
import { ringRoofHeightAtDistance } from '../../../compiler/reference-house/georgian/roof-surfaces.js'

const compile = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const request = await compile.readSteelPrecastCase()
const baseline = await compile.steelPrecastCase(request.comparison)
const variant = (changes: Partial<typeof request.comparison.settings>) => compile.steelPrecastCase({ ...request.comparison,
  settings: { ...request.comparison.settings, ...changes } })
const saved = JSON.parse(readFileSync(new URL('steel-precast-rear-endplate.json', import.meta.url), 'utf8'))
const rearEndPlate = await variant({ caseId: 'rear-endplate-long-ns-candidate', schema: 'str-steel-precast-settings/9',
  serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25,
  rearEndPlate: JSON.parse(readFileSync(new URL('rear-endplate-inputs.json', import.meta.url), 'utf8')) })
assert.deepEqual(rearEndPlate.settings, saved.settings)
assert.ok(rearEndPlate.rearEndPlate?.geometryScreen)
assert.deepEqual(rearEndPlate.source, saved.source)
assert.deepEqual(rearEndPlate.section, saved.section)

// Retain the current lower-stair section and façade. The steel trial's vertical
// result translates an older roof, so only its native floor and portal screens apply.
const { levels, roof, source: stairSource } = await compile.readStairRouteCase()
assert.equal(levels.storageDeckMm, null)
assert.equal(levels.firstMm, rearEndPlate.geometry.referenceFirstFflMm)
assert.equal(levels.groundMm, rearEndPlate.geometry.referenceGroundFflMm)
const ridgeMm = ringRoofHeightAtDistance(roof, roof.ridgeInset)
const windows = exteriorApertures().filter(o => o.level === 'FIRST' && o.kind === 'window')
const [opening] = windows
assert.ok(opening && windows.every(w => w.head === opening.head && w.sill === opening.sill))
const { firstFflMm, minimumArchClearanceMm } = rearEndPlate.settings
const { archOuterCrownMm } = rearEndPlate.geometry
const zone = rearEndPlate.section.availableOrdinaryFloorZoneMm
const drop = firstFflMm - rearEndPlate.section.portalInsulatedSoffitMm
const threshold = archOuterCrownMm + minimumArchClearanceMm + drop
const height = levels.upperCeilingMm - levels.groundMm
const equalClear = (height - zone) / 2
const target = 3000 // requested two-room clear-height control, mm
async function fixedRoofRow(id: string, floor: number, ceiling = floor - zone) {
  const trial = await variant({ ...rearEndPlate.settings, caseId: 'fixed-roof-' + id,
    firstFflMm: floor, groundCeilingMm: ceiling })
  const s = trial.section
  assert.equal(s.portalInsulatedSoffitMm, floor - drop)
  assert.equal(s.requiredOrdinaryFloorZoneMm, rearEndPlate.section.requiredOrdinaryFloorZoneMm)
  const portalMarginMm = s.archClearanceMm - minimumArchClearanceMm
  assert.equal(trial.diagnostics.some(d => d.code === 'PORTAL_THERMAL_ARCH_CLASH'), portalMarginMm < 0)
  assert.equal(trial.diagnostics.some(d => d.code === 'FLOOR_ZONE_TOO_SHALLOW'), s.ordinaryMarginMm < 0)
  const windowAt = (shift: number) => ({ sillZMm: opening.sill + shift, headZMm: opening.head + shift,
    sillAboveFloorMm: opening.sill + shift - floor, headMarginMm: levels.upperCeilingMm - opening.head - shift })
  return { id, caseDigest: trial.source.caseDigest, firstFflMm: floor, groundClearMm: ceiling - levels.groundMm,
    upperClearMm: levels.upperCeilingMm - floor, zoneMm: s.availableOrdinaryFloorZoneMm,
    stackMarginMm: s.ordinaryMarginMm, portalSoffitMm: s.portalInsulatedSoffitMm,
    archClearanceMm: s.archClearanceMm, portalMarginMm, fixedWindow: windowAt(0),
    translatedWindow: windowAt(floor - levels.firstMm) }
}
const tight = await fixedRoofRow('two-clear', levels.upperCeilingMm - target, levels.groundMm + target)
const equal = await fixedRoofRow('equal', levels.upperCeilingMm - equalClear)
const limit = await fixedRoofRow('threshold', threshold)
const full = await fixedRoofRow('full', firstFflMm)
const adverse = await fixedRoofRow('below-threshold', threshold - 1)
// A millimetre of extra camber allowance consumes the entire nominal fit at the limit.
const deeper = await variant({ ...rearEndPlate.settings, caseId: 'fixed-roof-extra-camber', firstFflMm: threshold,
  groundCeilingMm: threshold - zone, camberReserveMm: rearEndPlate.settings.camberReserveMm + 1 })
assert.equal(deeper.section.archClearanceMm, minimumArchClearanceMm - 1)
assert.ok(deeper.diagnostics.some(d => d.code === 'PORTAL_THERMAL_ARCH_CLASH'))
assert.ok(deeper.section.ordinaryMarginMm > 0)
assert.equal(adverse.portalMarginMm, -1)
assert.equal(limit.portalMarginMm, 0)
assert.equal(limit.translatedWindow.headMarginMm, 0)
assert.equal(full.translatedWindow.headMarginMm, -100)
assert.deepEqual([limit.fixedWindow.sillAboveFloorMm, limit.fixedWindow.headMarginMm], [500, 250])
assert.deepEqual([tight.zoneMm, tight.archClearanceMm, tight.portalMarginMm], [550, -125, -150])
assert.ok(Math.abs(tight.stackMarginMm + 119.6) < 1e-8)
assert.deepEqual([equal.groundClearMm, equal.upperClearMm, equal.archClearanceMm, equal.portalMarginMm], [2925, 2925, -50, -75])
assert.deepEqual([threshold, limit.groundClearMm, limit.upperClearMm, full.groundClearMm, full.upperClearMm], [3700, 3000, 2850, 3100, 2750])
const fixedRoof = {
  schema: 'str-fixed-roof-section/1', units: 'mm', adopted: false, structuralAcceptance: false,
  scope: 'Vertical screens only. Fixed openings require guarding and alignment review. Zero reserve gives no tolerance. No roof lift or loft.',
  sources: { baseline: baseline.source.caseDigest, pairedEndPlate: rearEndPlate.source.caseDigest,
    retainedGeometry: stairSource.geometryDigest, openings: sha256SemanticFingerprint(windows) },
  retained: { ...levels, eavesMm: roof.eaves, ridgeMm, currentZoneMm: levels.firstMm - levels.groundCeilingMm,
    windowCount: windows.length, sillZMm: opening.sill, headZMm: opening.head },
  baselineStackMm: baseline.section.requiredOrdinaryFloorZoneMm, pairedStackMm: rearEndPlate.section.requiredOrdinaryFloorZoneMm,
  archOuterCrownMm, minimumArchClearanceMm, portalDropMm: drop, earliestNominalPortalFflMm: threshold,
  rows: [tight, equal, limit, full], adverse,
  extraCamberAtThreshold: { caseDigest: deeper.source.caseDigest, camberReserveMm: deeper.settings.camberReserveMm,
    archClearanceMm: deeper.section.archClearanceMm, stackMarginMm: deeper.section.ordinaryMarginMm }
}

// Common paper scale. Horizontal offsets separate the façade and portal witnesses.
const scale = 75
const z = (mm: number) => 137 - (mm - levels.groundMm) / scale
const marks: DrawingPrimitiveV2[] = []
function label(id: string, x: number, y: number, value: string, role: 'label' | 'note' | 'marker' = 'note') {
  marks.push({ kind: 'text', id, x, y, value, role })
}
function rule(id: string, x: number, y: number, end: number, bottom = y, datum = false) {
  marks.push({ kind: 'line', id, a: { x, y }, b: { x: end, y: bottom },
    role: datum ? 'secondary' : 'profile', dash: datum ? 'datum' : 'none' })
}
const fmt = (mm: number) => String(Math.round(mm * 1000) / 1000)
label('title', 10, 10, 'STR   /   FLOOR + PORTAL     •     Retained roof, no loft     /     Paired end plates    v9', 'marker')
label('scope', 10, 16, 'Comparison only   ·   Vertical scale 1:75   /   mm   ·   Common ridge +' + fmt(ridgeMm) + '   /   eaves +' + roof.eaves +
  '   /   upper ceiling +' + levels.upperCeilingMm + '   /   arch crown +' + archOuterCrownMm)
rule('top', 10, 20, 286)
const titles = ['Both clear 3000', 'Equal rooms', 'Portal threshold', 'Full floor rise']
const names = ['Zone / stack reserve', 'Soffit / arch gap', 'Gap less required ' + minimumArchClearanceMm,
  'Moved head / margin', 'Fixed sill above FFL']
names.forEach((name, i) => label('name-' + i, 10, 148 + 7 * i, name))
fixedRoof.rows.forEach((r, i) => {
  const x = 54 + i * 59, id = r.id + '-', mid = x + roof.ridgeInset / scale, right = x + roof.courtInset / scale
  const top = z(levels.upperCeilingMm), floor = z(r.firstFflMm), bottom = z(levels.groundMm + r.groundClearMm)
  label(id + 'title', x, 26, '0' + (i + 1) + '   /   ' + titles[i], 'marker')
  rule(id + 'roof-a', x, z(roof.eaves), mid, z(ridgeMm))
  rule(id + 'roof-b', mid, z(ridgeMm), right, z(roof.eaves))
  rule(id + 'ceiling', x, top, right)
  rule(id + 'wall', x, top, x, z(levels.groundMm))
  rule(id + 'ground', x, z(levels.groundMm), right)
  marks.push({ kind: 'rect', id: id + 'floor', x, y: floor, width: right - x, height: bottom - floor,
    stroke: 'profile', fill: 'faint' })
  for (const [j, w] of [r.fixedWindow, r.translatedWindow].entries()) {
    marks.push({ kind: 'rect', id: id + 'opening-' + j, x: x + 3 + j * 6, y: z(w.headZMm),
      width: 4, height: (w.headZMm - w.sillZMm) / scale, stroke: 'primary', dash: j ? 'datum' : 'none' })
  }
  label(id + 'upper', x + 18, (floor + top) / 2, r.upperClearMm + ' clear', 'label')
  label(id + 'ffl', x + 18, floor - 2, 'FFL +' + r.firstFflMm, 'marker')
  label(id + 'lower', x + 18, (bottom + z(levels.groundMm)) / 2, r.groundClearMm + ' clear', 'label')
  rule(id + 'soffit', x + 33, z(r.portalSoffitMm), right, z(r.portalSoffitMm))
  rule(id + 'crown', x + 33, z(archOuterCrownMm), right, z(archOuterCrownMm), true)
  const w = r.translatedWindow
  const values = [r.zoneMm + ' / ' + fmt(r.stackMarginMm), r.portalSoffitMm + ' / ' + r.archClearanceMm,
    r.portalMarginMm + (r.portalMarginMm < 0 ? '   SHORT' : r.portalMarginMm === 0 ? '   LIMIT' : '   RESERVE'),
    w.headZMm + ' / ' + w.headMarginMm, String(r.fixedWindow.sillAboveFloorMm)]
  values.forEach((v, j) => label(id + 'value-' + j, x, 148 + 7 * j, v, j === 2 ? 'marker' : 'note'))
})
rule('table', 10, 141, 286)
rule('foot', 10, 181, 286)
label('limit', 10, 188, 'Earliest nominal portal FFL +' + threshold + '   /   zero tolerance margin.   Ordinary stack ' +
  fixedRoof.pairedStackMm + ' versus baseline ' + fixedRoof.baselineStackMm + '.   No adoption or structural approval.', 'marker')
label('windows', 10, 194, 'Upper openings   /   solid = fixed +' + opening.sill + ' to +' + opening.head + ' (' +
  limit.fixedWindow.headMarginMm + ' above head), dashed = moved with floor. Review guarding and alignment.')
label('portal', 10, 200, 'Portal   /   solid = insulated soffit, dashed = retained arch crown. See signed gaps above for near-coincident lines. Horizontal positions schematic.')
const scene: DrawingSceneV2 = { widthMm: 297, heightMm: 210, scaleDenominator: scale, viewId: 'STR-FIXED-ROOF',
  sourceId: sha256SemanticFingerprint(fixedRoof), title: 'Retained roof and portal clearance', description: fixedRoof.scope, primitives: marks }
const mode = process.argv[2]
assert.ok(mode === '--check' || mode === '--write', 'Specify --check or --write')
for (const [ext, bytes] of [['json', JSON.stringify(fixedRoof, null, 2) + '\n'], ['svg', renderDrawingSceneV2Svg(scene)]]) {
  const file = new URL('steel-precast-fixed-roof.' + ext, import.meta.url)
  if (mode === '--check') assert.equal(readFileSync(file, 'utf8'), bytes, 'Stale fixed-roof ' + ext)
  else writeFileSync(file, bytes)
}
console.log(JSON.stringify({ mode, threshold, adopted: fixedRoof.adopted, digest: scene.sourceId }))
