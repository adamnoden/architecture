import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { readStairRouteDocument } from '../../../../compiler/reference-house/current-design/engineering-document.js'
import { compileStairRoute, roofMinusWalkingMinimum } from '../../../../compiler/reference-house/current-design/stair-route.js'

// Comparison inputs, not current-house defaults. Only the upper geometry changes.
const authored = { northShiftMm: 200, southDestinationPastRidgeMm: 25, passingLiftMm: 1545, rejectingLiftMm: 1544 }
const document = await readStairRouteDocument(readGeorgianDesignSnapshot())
const provenancePaths = ['compiler/reference-house/georgian/section-source.ts', 'compiler/reference-house/georgian/layout-revision.ts', 'compiler/reference-house/georgian/roof-surfaces.ts', 'compiler/reference-house/current-design/stair-route.ts']
const implementationBlobs = Object.fromEntries(provenancePaths.map(path => { const blob = document.bindings.implementations[path]; assert.ok(blob, `Missing source binding ${path}`); return [path, blob] }))
const original = document.stages.stairRoute.case
const lowerBefore = compileStairRoute(original)
let v = structuredClone(original)
const s = { ...v.stair, id: 'LOFT/upper-only-NORTH-200', originXYMm: [v.stair.originXYMm[0], v.stair.originXYMm[1] + authored.northShiftMm] as const,
  landingDepthMm: v.stair.landingDepthMm - authored.northShiftMm }
const [x, y] = s.originXYMm, width = s.flightWidthMm, run = (s.risers / 2 - 1) * s.goingMm
const fullWidth = 2 * width + s.wellGapMm, length = run + s.landingDepthMm
const upperX = x + width + s.wellGapMm, routeX = upperX + (width - v.occupation.stairRailProjectionMm) / 2
v = { ...v, loftOption: { stair: s, aperture: { id: 'LOFT/upper-only-opening', rectanglesXYWHMm: [[x, y, fullWidth, length]] },
  eavesRiseMm: 0, routeBodyWidthMm: v.occupation.personDiameterMm, upperArrivalDepthMm: width,
  routePointsXYMm: [[routeX, y - s.goingMm], [routeX, v.roof.ridgeInset + authored.southDestinationPastRidgeMm]] } }
const baseline = compileStairRoute(v)
const threshold = baseline.loftOption!.minimumEavesRiseForDeclaredRouteMm
const atLift = (lift: number) => compileStairRoute({ ...v, loftOption: { ...v.loftOption!, eavesRiseMm: lift } })
const boundary = atLift(threshold), passing = atLift(authored.passingLiftMm), rejecting = atLift(authored.rejectingLiftMm)
assert.ok(passing.loftOption!.minimumWholeRouteHeadroomMm >= v.screen.loftHeightMm)
assert.ok(rejecting.loftOption!.minimumWholeRouteHeadroomMm < v.screen.loftHeightMm)
assert.deepEqual(passing.headroom, lowerBefore.headroom)
assert.deepEqual(passing.plan, lowerBefore.plan)
assert.deepEqual(v.stair, original.stair)
assert.deepEqual(v.aperture, original.aperture)
const q = baseline.loftOption!, section = q.stairSection as typeof baseline.section
const f = (n: number) => n.toFixed(3)
const pitchRise = (v.levels.storageDeckMm - v.levels.firstMm) / s.risers
const midZ = v.levels.firstMm + pitchRise * s.risers / 2
const bearerMaximum = midZ - v.levels.firstMm
const envelopeArea = boundary.loftOption!.roofEnvelope.addedGrossElevationAreaMm2 / 1e6
const comparison = [7700, 8050].map(eavesMm => ({ eavesMm, pitchDeg: 50, borrowedRoofNormalMm: 620.7, addedLiningNormalMm: 15,
  planLossMm: 10, verticalLossMm: 20, coordinateMm: [upperX + width + 10, y - 10],
  clearanceMm: eavesMm + (v.roof.courtInset - (upperX + width + 10)) * Math.tan(50 * Math.PI / 180) - (620.7 + 15) / Math.cos(50 * Math.PI / 180) - 20 - v.levels.storageDeckMm,
  disposition: 'REJECT_AS_INSTALLED_ROUTE: borrowed depth; nominal receiver, engagement and restraint absent' }))
const result = {
  schema: 'loft-decision-comparison/1', units: 'mm', datum: original.datum, source: original.source, implementationBlobs, authored,
  decision: 'REJECT_CURRENT_ROOF_AND_DIRECT_MIDLANDING_BEARER', routeEstablished: false,
  scope: 'Upper-only roof/opening geometry comparison. The nominal lower source is untouched and is not readmitted. No installed roof, bearer or stair is selected.',
  inputs: { levels: v.levels, roof: v.roof, upper: v.loftOption },
  roofDeckBound: baseline.loft.roofDeckBound,
  cases: [baseline, boundary, rejecting, passing].map((r, i) => ({ id: ['retained', 'mathematical-boundary', 'lift-1544-reject', 'lift-1545-roof-only-pass'][i],
    ...r.loftOption, roofGeometryScreen: r.loftOption!.minimumWholeRouteHeadroomMm >= v.screen.loftHeightMm, compilerCombinedScreen: r.loftOption!.screen, routeEstablished: false })),
  lowerUnchanged: { headroomAndPlanEqual: true, sourceMinimumMm: lowerBefore.headroom.minimumMm, sourceWalkingScreen: lowerBefore.headroom.walkingScreen },
  bearer: { midlandingMm: midZ, galleryMm: v.levels.firstMm, maximumBeforeMemberDepthMm: bearerMaximum, deficitMm: v.screen.walkingHeightMm - bearerMaximum, finiteReceiver: null, installedRouteEstablished: false },
  architecturalCost: { smallestTestedRoofOnlyLiftMm: threshold, eavesAfterMm: v.roof.eaves + threshold, ridgeAfterMm: boundary.loftOption!.roofEnvelope.ridgeAfterMm,
    addedGrossElevationEnvelopeM2: envelopeArea, planAreaChangeM2: 0, pitchDegUnchanged: v.roof.pitchDeg, dormerAdded: false,
    warning: 'Uniform roof elevation only; taller external and courtyard wall envelope. Not a sufficient finished-route redesign.' },
  inheritedFinishedCuts: { provenance: '93384eb5adb364e88c7b85929ed001fa9ad9e976 / project/had/studies/loft-route/finished-section.md; preserved by #1801', cases: comparison, furtherLocalDrop: { lossMm: 25, clearanceMm: comparison[1].clearanceMm - 25 }, originalRoughCut: { archivedUndersideMm: 6550, verticalLossMm: 20, clearanceMm: 6550 - v.levels.storageDeckMm - 20 } },
}

const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const text = (a: number, b: number, value: string, size = 15, fill = '#252620') => `<text x="${a}" y="${b}" font-size="${size}" fill="${fill}">${xml(value)}</text>`
const line = (a: number, b: number, c: number, d: number, color = '#34382f', dash = '') => `<path d="M${a},${b}L${c},${d}" fill="none" stroke="${color}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`
const rect = (a: number, b: number, w: number, h: number, fill = 'none', stroke = '#34382f') => `<rect x="${a}" y="${b}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1020" viewBox="0 0 1440 1020"><rect width="1440" height="1020" fill="#f8f6ef"/><g font-family="Arial, sans-serif">${body}</g></svg>\n`
let plate = text(42, 49, 'THE CURRENT ROOF CANNOT CONTAIN THE LOFT STAIR', 27)
plate += text(42, 79, 'Upper-only comparison · nominal Rev 02 · no dormer · no installed route selected', 17)
plate += text(42, 110, `Whole upper route: ${f(q.minimumWholeRouteHeadroomMm)} → ${f(passing.loftOption!.minimumWholeRouteHeadroomMm)} mm (roof-only +1545 mm)`, 18, '#953d2f')
plate += text(42, 144, 'PLAN · upper trial solid / unchanged lower outline dashed', 16)
const px = (n: number) => 60 + n * .032, py = (n: number) => 580 - n * .032
const pr = (r: readonly number[], fill?: string, stroke?: string) => rect(px(r[0]), py(r[1] + r[3]), r[2] * .032, r[3] * .032, fill, stroke)
plate += pr([0, 0, v.shell.sizeMm, v.shell.sizeMm])
plate += pr(v.shell.courtXYWHMm, '#e9e6dc')
for (const w of v.walls.filter(w => w.level === 'FIRST')) plate += line(px(w.a[0]), py(w.a[1]), px(w.b[0]), py(w.b[1]), '#9c9c90')
plate += `<g stroke-dasharray="6 5">${pr([original.stair.originXYMm[0], original.stair.originXYMm[1], fullWidth, run + original.stair.landingDepthMm])}</g>`
plate += pr([x, y, width, run], '#dbe3d9') + pr([upperX, y, width, run], '#dbe3d9') + pr([x, y + run, fullWidth, s.landingDepthMm], '#dbe3d9')
for (let i = 0; i <= s.risers / 2 - 1; i++) {
  const yy = y + i * s.goingMm
  plate += line(px(x), py(yy), px(x + width), py(yy), '#6c7469') + line(px(upperX), py(yy), px(upperX + width), py(yy), '#6c7469')
}
plate += pr([upperX, y - width, width, width], '#e4eada')
const route = v.loftOption!.routePointsXYMm
plate += line(px(route[0][0]), py(route[0][1]), px(route[1][0]), py(route[1][1]), '#36745c')
plate += `<circle cx="${px(upperX + width)}" cy="${py(y)}" r="5" fill="#a93e31"/>`
plate += text(42, 624, `Upper cut ${fullWidth} × ${length}; flight ${width}; midlanding ${s.landingDepthMm} mm`, 15)
plate += text(42, 650, `Controlling east edge: X${upperX + width} / Y${y} / deck +${v.levels.storageDeckMm}`, 15)
plate += text(42, 676, 'South route ends near ridge; no lower room or stair moved.', 15)
plate += text(610, 175, 'CONTINUOUS UNFOLDED UPPER SECTION', 18)
plate += text(610, 201, 'Finite-width roof envelope; affine pitch line and full landings', 15)
const sx = (n: number) => 625 + n * .064, sz = (n: number) => 748 - (n - 3200) * .064
const halfBody = v.loftOption!.routeBodyWidthMm / 2
const galleryDomain = [routeX - halfBody, Math.min(route[0][1], route[1][1]) - halfBody, 2 * halfBody, Math.abs(route[0][1] - route[1][1]) + 2 * halfBody] as const
const minRoof = (domain: Parameters<typeof roofMinusWalkingMinimum>[0]) => roofMinusWalkingMinimum(domain, v.roof, () => 0).clearanceMm
const walk = [
  { name: 'west flight', len: run, z0: v.levels.firstMm + pitchRise, z1: midZ, roof: minRoof(section.cells[0].xywhMm) },
  { name: 'midlanding', len: fullWidth, z0: midZ, z1: midZ, roof: minRoof(section.landing.xywhMm) },
  { name: 'east flight', len: run, z0: midZ + pitchRise, z1: v.levels.storageDeckMm, roof: minRoof(section.cells[1].xywhMm) },
  { name: 'arrival', len: width, z0: v.levels.storageDeckMm, z1: v.levels.storageDeckMm, roof: minRoof(section.approaches.topArrival) },
  { name: 'south route', len: Math.abs(route[0][1] - route[1][1]), z0: v.levels.storageDeckMm, z1: v.levels.storageDeckMm, roof: minRoof(galleryDomain) },
]
let distance = 0
let precedingZ = v.levels.firstMm
plate += line(sx(-100), sz(precedingZ), sx(0), sz(precedingZ))
for (const a of walk) {
  plate += line(sx(distance), sz(precedingZ), sx(distance), sz(a.z0))
  plate += line(sx(distance), sz(a.z0), sx(distance + a.len), sz(a.z1))
  plate += line(sx(distance), sz(a.z0 + v.screen.walkingHeightMm), sx(distance + a.len), sz(a.z1 + v.screen.walkingHeightMm), '#7f8e77', '6 4')
  plate += line(sx(distance), sz(a.roof), sx(distance + a.len), sz(a.roof), '#a34836')
  plate += line(sx(distance), sz(a.roof + authored.passingLiftMm), sx(distance + a.len), sz(a.roof + authored.passingLiftMm), '#326d58')
  plate += line(sx(distance), 760, sx(distance), 780, '#a6a595')
  plate += text(sx(distance + 50), 802, a.name, 12)
  distance += a.len
  precedingZ = a.z1
}
plate += text(610, 252, 'Green: roof-only +1545; red: retained represented underside', 15)
plate += text(610, 277, 'Dashed: 2000 mm above pitch / landing; dimensions in mm', 15)
plate += text(610, 833, 'Each zone uses its complete finite-domain lower roof envelope.', 14)
plate += text(610, 858, 'Conservative horizontal envelopes are connected by zone, not nosing samples.', 14)
plate += text(42, 732, 'DIRECT MIDLANDING BEARER: REJECT', 17, '#953d2f')
plate += text(42, 760, `+${midZ} − +${v.levels.firstMm} = ${bearerMaximum} mm before member depth`, 15)
plate += text(42, 786, `${v.screen.walkingHeightMm - bearerMaximum} mm short over gallery; finite inboard receiver absent.`, 15)
plate += text(42, 886, `Necessary tested roof-only change: eaves +${v.roof.eaves} → +${f(v.roof.eaves + threshold)}; ridge +${f(boundary.loftOption!.roofEnvelope.ridgeAfterMm)}`, 17)
plate += text(42, 916, `Cost: ${f(envelopeArea)} m² added external/courtyard elevation envelope; no plan-area or pitch change.`, 17)
plate += text(42, 948, '300 mm is a represented vertical reserve, not a selected finished roof. Support and roof assembly must change together.', 16, '#953d2f')
plate += text(42, 980, 'Exact branch extrema and witnesses: result.json · Regenerate: node --import tsx project/had/studies/loft-decision/proof.ts --write', 13)

let rejected = text(42, 55, 'INHERITED 50° COMPARISONS — NOT SOLUTIONS', 27)
rejected += text(42, 90, 'Separate from the retained 25° roof-only bound; archived #1801 premises', 18)
const rx = (n: number) => 90 + (n - 1800) * .45, rz = (n: number) => 700 - (n - 6000) * .12
for (const [i, c] of comparison.entries()) {
  const color = i ? '#436752' : '#a34836'
  const pts = [1900, 2125, c.coordinateMm[0]].map(xx => [rx(xx), rz(c.eavesMm + Math.min(xx, v.roof.courtInset - xx) * Math.tan(50 * Math.PI / 180) - 635.7 / Math.cos(50 * Math.PI / 180) - 20)])
  rejected += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="3"/>`
  rejected += text(640, 235 + i * 100, `Eaves +${c.eavesMm}: ${f(c.clearanceMm)} mm`, 23, color)
  rejected += text(640, 267 + i * 100, i ? 'One geometric section clears; installed support still missing.' : `${f(v.screen.walkingHeightMm - c.clearanceMm)} mm below the 2000 mm screen.`, 16)
}
rejected += line(80, rz(v.levels.storageDeckMm), 590, rz(v.levels.storageDeckMm))
rejected += line(80, rz(v.levels.storageDeckMm + 2000), 590, rz(v.levels.storageDeckMm + 2000), '#8b917d', '6 4')
rejected += text(90, 735, `Deck +${v.levels.storageDeckMm}; east flight edge plus setting loss X${comparison[0].coordinateMm[0]}`, 16)
rejected += text(42, 795, 'Borrowed 620.7 mm occupied roof depth +15 mm lining, both normal to slope; +20 mm adverse vertical loss.', 17)
rejected += text(42, 828, 'These thicknesses are sensitivities, not a matching nominal assembly or a continuous structural load path.', 17)
rejected += text(42, 875, `A further 25 mm local drop makes the +8050 trial ${f(comparison[1].clearanceMm - 25)} mm: reject.`, 18, '#953d2f')
rejected += text(42, 918, `Original east rough cut: ${f(6550 - v.levels.storageDeckMm - 20)} mm; projected top-header seats are not installed bearings.`, 16)
rejected += text(42, 965, 'Retained provenance: 93384eb5adb364e88c7b85929ed001fa9ad9e976 / finished-section.md; main #1801 note.', 14)

const md = `# Loft decision: reject the current arrangement\n\nNo ordinary permanent loft route is established under the current roof. At the fixed +${v.levels.storageDeckMm} deck, the nominal represented ridge offers only ${f(baseline.loft.maximumHeadroomMm)} mm; no opening or plan move can recover 2000 mm. The weather face alone offers less than 2000 mm even with all material omitted.\n\nThe smallest **uniform roof-elevation change on the tested upper geometry** is +${f(threshold)} mm, retaining 25° pitch. This changes eaves +${v.roof.eaves} to +${f(v.roof.eaves + threshold)}, ridge to +${f(boundary.loftOption!.roofEnvelope.ridgeAfterMm)}, and adds ${f(envelopeArea)} m² gross external/courtyard elevation envelope. It is a necessary geometric boundary, not a supported finished design. A roof-only lift of 1544 mm rejects at ${f(rejecting.loftOption!.minimumWholeRouteHeadroomMm)} mm; 1545 mm passes that screen at ${f(passing.loftOption!.minimumWholeRouteHeadroomMm)} mm. The controlling location is the upper east flight/arrival edge X${upperX + width}, Y${y}.\n\nThe upper-only trial copies source flight, going, riser count and width, then authors the inherited 200 mm north shift and 200 mm landing shortening. Its opening is explicit. The south walking route is derived from the rail-clear upper axis to the ridge inset plus 25 mm. Lower stair, aperture, plan and headroom remain exactly unchanged; the source lower result is ${f(lowerBefore.headroom.minimumMm)} mm and is not readmitted by this study. Historical NORTH-200 lower evidence remains separate. The existing combined loft screen also remains false because its recursive occupation anchors retain the untouched lower stair; this report calls only the scalar roof clearance a roof-only pass.\n\nThe direct midlanding bearer independently fails: +${midZ} above the +${v.levels.firstMm} gallery leaves at most ${bearerMaximum} mm, short by ${v.screen.walkingHeightMm - bearerMaximum} mm before depth. A finite inboard receiver, engagement, restraint and continuous load path are absent. Thus **no single scalar change yields an installed route**: roof elevation must move by at least the tested bound, and the bearing topology must independently be resolved. Missing installed geometry stays missing.\n\nThe 300 mm vertical roof reserve is not a finished assembly. The separate rejected plate recalculates only #1801’s controlling 50° cuts using the borrowed 620.7 mm normal roof depth plus 15 mm normal lining, 10 mm plan loss and 20 mm vertical loss. +7700 gives ${f(comparison[0].clearanceMm)} mm; +8050 gives ${f(comparison[1].clearanceMm)} mm but no installed bearing. Neither is selected. No other roof pitches were searched.\n\n## Reproduce\n\n\`node --import tsx project/had/studies/loft-decision/proof.ts --write\` regenerates result.json and both SVG plates. \`--check\` verifies exact bytes against a fresh ordinary source read. The current compiler enumerates all roof branch extrema across full-width flight cells, the complete landing, arrival rectangle and swept south route. The unfolded plate shows their continuous conservative lower roof envelopes; it is not a handful of nosing checks.\n\nInputs: ordinary source-owned nominal layout/section and versioned engineering document; explicit upper study edits above. Method: existing stair compiler and ring-roof branch-extrema kernel. Consumers: this rejection JSON, report and plates only. Evidence affected: loft admissibility and roof-height bounds; installed roof, support, service, guard and carrying evidence remain unavailable. Ground-to-first, north-loggia seat, Print Edition and Study editor are unchanged. This comparison is not construction approval.\n`
const outputs = { 'result.json': JSON.stringify(result, null, 2) + '\n', 'decision.svg': svg(plate), 'comparison.svg': svg(rejected), 'README.md': md }
const dir = dirname(fileURLToPath(import.meta.url))
for (const [name, content] of Object.entries(outputs)) {
  if (process.argv.includes('--write')) await writeFile(join(dir, name), content)
  else assert.equal(await readFile(join(dir, name), 'utf8'), content, `${name} differs; regenerate with --write`)
}
console.log(`Loft decision: ${f(q.minimumWholeRouteHeadroomMm)} → ${f(passing.loftOption!.minimumWholeRouteHeadroomMm)} mm roof-only; installed route false; ${Object.keys(outputs).length} outputs verified.`)
