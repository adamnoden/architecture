import { readFileSync, writeFileSync } from 'node:fs'
import { compileStairRoute } from '../../../../compiler/reference-house/current-design/stair-route.js'
import { ringRoofHeight } from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
import { authorLoftRouteComparisons, loftRouteInputs, readLoftRouteComparisons } from './source.js'

type Point = readonly [number, number]
type Rect = readonly [number, number, number, number]
const ink = '#14313b', secondary = '#4e646b', pale = '#dae5e5', gray = '#9aa9a8'
const water = '#24676d', route = '#126485', deck = '#e3efe6', failure = '#a0412e', ochre = '#8d571d'

const [outputPath, savedNativePath] = process.argv.slice(2)
const documents = savedNativePath
  ? authorLoftRouteComparisons(JSON.parse(readFileSync(savedNativePath, 'utf8')) as Parameters<typeof authorLoftRouteComparisons>[0])
  : await readLoftRouteComparisons()
const selected = documents.finishedEastTrim
const firstDraft = selected.stages.stairRoute.case
const loft = firstDraft.loftOption!
const finished = loft.continuity!.finishedSection!
const [trial, lowRoof, originalTrim] = [
  selected, documents.finishedDeepRoofAdverse, documents.finishedEastTrimAdverse,
].map(document => compileStairRoute(document.stages.stairRoute.case).loftOption!.continuity!)
const [min, lowMin, trimMin] = [trial, lowRoof, originalTrim].map(c => c.finishedWalking.minimum!)
if (!min || !lowMin || !trimMin) throw Error('The plate needs computed finished section results for all three trials')
const { plan, section } = trial
const [west, east] = plan.flightXYWHMm
const [leftEdge, southEdge, apertureWidth, apertureDepth] = plan.aperture.rectanglesXYWHMm[0]
const cutEast = leftEdge + apertureWidth, cutNorth = southEdge + apertureDepth
const { firstMm, storageDeckMm, upperCeilingMm } = firstDraft.levels
const [trim, , header] = finished.solids
const draft = loftRouteInputs.finishedTrial
const receiver = draft.arrivalHeader
if (trial.finishedWalking.state === 'unavailable') throw Error('The finished header section is missing')
const headerClearance = Math.min(...trial.finishedWalking.componentChecks
  .filter(check => check.objectId === header.id).map(check => check.clearanceMm))
if (!Number.isFinite(headerClearance)) throw Error('The finite header must be replayed over the first-floor approach')
const roof = section.roof
const scale = 50
const roofAngle = roof.pitchDeg * Math.PI / 180
const normalToVertical = (finished.roof.structureNormalMm + finished.roof.finishNormalMm) / Math.cos(roofAngle)
const adverseRoofLoss = finished.setting.verticalMm + finished.setting.planMm * Math.tan(roofAngle)
const roofWeather = (x: number, y: number) => ringRoofHeight(roof, x, y)
const headTarget = firstDraft.screen.loftHeightMm
const fmt = (n: number) => String(+n.toFixed(1))
const mark = (n: number) => `${n >= 0 ? '+' : '−'}${fmt(Math.abs(n))}`
const [xCtrl, yCtrl] = min.xyMm
const targetZ = storageDeckMm + headTarget

const output = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297">',
  '<title>West stair to the loft — finished section trial</title>',
  `<defs><marker id="route" markerWidth="4" markerHeight="4" refX="3.2" refY="2" orient="auto"><path fill="${route}" d="M0 0L4 2L0 4Z"/></marker></defs>`,
  '<rect width="420" height="297" fill="#fdfdfb"/><g font-family="DejaVu Sans, sans-serif" stroke-linecap="round" stroke-linejoin="round">',
]
const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
function text(x: number, y: number, value: string, size = 3.1, fill = ink, weight = 400, anchor = 'start') {
  output.push(`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${esc(value)}</text>`)
}
function line(points: readonly Point[], stroke = ink, width = .27, dash = '', fill = 'none', arrow = false) {
  output.push(`<polyline points="${points.map(p => p.map(x => x.toFixed(3)).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}${arrow ? ' marker-end="url(#route)"' : ''}/>`)
}
function dot([x, y]: Point, fill = failure) {
  output.push(`<circle cx="${x}" cy="${y}" r="1.15" fill="${fill}" stroke="#fdfdfb" stroke-width=".2"/>`)
}
function panel(project: (p: Point) => Point) {
  const draw = (points: readonly Point[], color?: string, weight?: number, dash?: string, fill?: string, arrow?: boolean) =>
    line(points.map(project), color, weight, dash, fill, arrow)
  const box = ([x, y, w, h]: Rect, fill: string, color = ink, width = .25, dash = '') =>
    draw([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], color, width, dash, fill)
  return { project, draw, box }
}
function dimension(a: Point, b: Point, label: string, vertical = false) {
  line([a, b], secondary, .2)
  for (const [x,y] of [a,b]) line([[x - .8, y + .8], [x + .8, y - .8]], secondary, .27)
  if (vertical) {
    const x = a[0] - 1.75, y = (a[1] + b[1]) / 2
    output.push(`<text transform="translate(${x} ${y}) rotate(-90)" fill="${secondary}" font-size="2.9" text-anchor="middle">${esc(label)}</text>`)
  } else text((a[0] + b[0]) / 2, a[1] - 1.4, label, 2.9, secondary, 400, 'middle')
}

text(16, 18, 'West stair to the loft', 9.0, ink, 700)
text(16, 27, 'Nominal Reference House · Rev 02 · NORTH-200 stacked return', 3.7, secondary)
text(404, 17, 'Finished section trial', 4.7, ink, 700, 'end')
text(404, 26, 'A3 landscape · millimetres · 1 : 50 at 100%', 3.1, secondary, 400, 'end')
line([[16, 34], [404, 34]], ink, .45)

text(16, 46, 'Plan', 5.3, ink, 700)
text(16, 53, 'First-floor handoff and loft deck superimposed', 3.0, secondary)
const p = panel(([x,y]) => [30 + x / scale, 229 - y / scale])
const [, , courtWidth, courtHeight] = firstDraft.shell.courtXYWHMm
const [courtWest, courtSouth] = firstDraft.shell.courtXYWHMm
p.box([courtWest, courtSouth, 1350, courtHeight], '#f2f2ee', gray)
text(...p.project([courtWest + 120, courtSouth + Math.min(2050, courtWidth / 2)]), 'Court', 3.3, secondary)
p.box([0, 1400, firstDraft.shell.envelopeMm, 7000], pale, secondary)
for (const opening of firstDraft.openings.filter(o => o.hostId === 'FIRST/outer-west' && o.kind === 'window')) {
  if (opening.centreMm < 1800 || opening.centreMm > 8400) continue
  p.box([0, opening.centreMm - opening.widthMm / 2, firstDraft.shell.envelopeMm, opening.widthMm], '#fdfdfb', secondary)
  p.draw([[260, opening.centreMm - opening.widthMm / 2], [260, opening.centreMm + opening.widthMm / 2]], water)
}
for (const r of plan.deck.rectanglesXYWHMm) p.box(r, deck, water, .35)
p.box(plan.launchXYWHMm, '#e6eff4', route, .2, '2 1')
for (const r of [west, east, plan.midlandingXYWHMm]) p.box(r, 'white')
for (const { xyzMm: [x,y] } of section.noses) {
  const [a,,b] = x < east[0] ? west : east
  p.draw([[a,y], [a+b,y]], secondary, .16)
}
for (const box of plan.aperture.rectanglesXYWHMm) p.box(box, 'none', ochre, .45, '1.6 1')
p.box(trim.xywhMm, '#eed9bc', ochre, .3)
p.box(header.xywhMm, '#eed9bc', ochre, .3)
for (const seat of [receiver.westSeat, receiver.eastSeat]) {
  p.box([seat.xMm[0], header.xywhMm[1], seat.xMm[1] - seat.xMm[0], header.xywhMm[3]], ochre, ochre, .4)
}
p.draw([[cutEast, 1750], [cutEast, 8560]], ochre, .25, '3 1 .5 1')
for (const motion of trial.walking.motions) p.draw([motion.fromXYMm, motion.toXYMm], route, .76, '', 'none', true)
dot(p.project([xCtrl, yCtrl]))
const pointToEastTrim = p.project([cutEast + 80, 5600])
line([pointToEastTrim, [100, pointToEastTrim[1]], [105, pointToEastTrim[1] - 5]], ochre, .27)
text(107, pointToEastTrim[1] - 5, 'East trimmer', 2.8, ochre)
text(107, pointToEastTrim[1] - .6, 'envelope only', 2.6, secondary)
const arrivalHeaderPoint = p.project([header.xywhMm[0] + header.xywhMm[2], receiver.axisYMm])
line([arrivalHeaderPoint, [118, arrivalHeaderPoint[1]], [120, arrivalHeaderPoint[1] + 8]], ochre, .25)
text(120, arrivalHeaderPoint[1] + 12, 'Header trial', 2.8, ochre, 500, 'middle')
text(...p.project([3900, 1900]), 'Loft bay', 3.0, water, 700, 'end')
text(19, 67, 'N', 3.1, ink, 700, 'middle')
line([[19, 76], [19, 69]], route, .48, '', 'none', true)
const planTop = p.project([0, cutNorth])[1]
dimension([p.project([leftEdge, cutNorth])[0], planTop - 4], [p.project([cutEast, cutNorth])[0], planTop - 4], `${fmt(apertureWidth)} clear`)
dimension([26, p.project([0, southEdge])[1]], [26, planTop], `${fmt(apertureDepth)} clear`, true)
text(16, 207, `Clear cut X${fmt(leftEdge)}–${fmt(cutEast)}  ·  Y${fmt(southEdge)}–${fmt(cutNorth)}`, 2.95, secondary)
text(16, 213, `Two ${west[2]} flights  ·  ${loft.stair.wellGapMm} well  ·  ${loft.stair.landingDepthMm} midlanding`, 2.95, secondary)

text(143, 46, 'Long section through east flight', 5.3, ink, 700)
text(143, 53, `Looking east at X${fmt(cutEast)} · west flight shown in projection`, 3.0, secondary)
const l = panel(([y,z]) => [147 + (y - 1450) / scale, 201 - (z - 3300) / scale])
const yRange = [1450, roof.ridgeInset, cutEast, cutNorth + 220]
const weather = yRange.map((y): Point => [y, roofWeather(cutEast,y)])
const soffit = weather.map(([y,z]): Point => [y, z - normalToVertical])
l.draw([...weather, ...[...soffit].reverse(), weather[0]], water, .39, '', pale)
l.draw(soffit.map(([y,z]): Point => [y,z - adverseRoofLoss]), water, .39, '2 1')
l.draw([[1450,firstMm],[cutNorth+220,firstMm]], secondary, .25, '2 1')
l.draw([[1450,storageDeckMm],[southEdge,storageDeckMm]], water, .65)
l.draw([[1450,upperCeilingMm],[southEdge,upperCeilingMm]], secondary, .26, '1.4 1')
l.box([header.xywhMm[1], header.bottomMm, header.xywhMm[3], header.topMm - header.bottomMm], '#eed9bc', ochre, .32)
const [localX, localY] = l.project([receiver.axisYMm, header.bottomMm])
line([[localX, localY], [localX - 6, localY + 10], [localX - 9, localY + 10]], ochre, .23)
text(localX - 35, localY + 15, `Header soffit ${mark(header.bottomMm - finished.setting.verticalMm)}`, 2.65, ochre)
text(localX - 35, localY + 20, `${fmt(headerClearance)} least over approach`, 2.65, ochre)
for (const [i,r] of [west,east].entries()) {
  const [x, y] = r
  const noses = section.noses.filter(n => n.xyzMm[0] >= x && n.xyzMm[0] <= x+r[2]).map(n => n.xyzMm)
  const points: Point[] = [[i ? y+r[3] : y, i ? section.midlandingZMm : firstMm]]
  for (const [,ny,nz] of noses) points.push([ny, points.at(-1)![1]], [ny,nz])
  l.draw(points, i ? ink : secondary, i ? .46 : .28, i ? '' : '2 1')
  if (i) l.draw(noses.map(([,ny,nz]) => [ny,nz]), route, .38, '2 1')
}
l.draw([[southEdge + east[3], section.midlandingZMm],[cutNorth, section.midlandingZMm]], ink, .46)
l.draw([[1450,targetZ],[southEdge,targetZ]], failure, .23, '1 1')
const [lonX, lonY] = l.project([yCtrl, storageDeckMm])
const lonTop = l.project([yCtrl, storageDeckMm + min.clearanceMm])[1]
line([[lonX, lonY], [lonX, lonTop]], failure, .35)
dot([lonX, lonY]); dot([lonX, lonTop]);
text(lonX + 3, (lonY+lonTop)/2, `${fmt(min.clearanceMm)} clear`, 3.25, failure, 700)
for (const [z, name] of [[firstMm,'First floor'],[section.midlandingZMm,'Midlanding'],[storageDeckMm,'Loft deck']] as const) {
  const y = l.project([1450,z])[1]
  text(288, y - 1.45, `${mark(z)}  ${name}`, 2.9, secondary, 400, 'end')
}
text(...l.project([4500,9375]), `Finished roof trial at ${roof.pitchDeg}°`, 3.1, water, 700)
text(...l.project([5150,8550]), 'Dashed line includes setting loss', 2.75, secondary)
text(143, 207, `${loft.stair.risers} rises at ${fmt(section.riseMm)}  ·  ${loft.stair.goingMm} going  ·  beam cannot cross the arrival throat`, 2.95, secondary)
text(143, 213, `Adverse roof point X${fmt(xCtrl)} / Y${fmt(yCtrl)} · walk Z${fmt(storageDeckMm)}`, 2.95, secondary)

text(301, 46, 'Cross-section at top nose', 5.3, ink, 700)
text(301, 53, `Y${fmt(southEdge)} · west wall to court`, 3.0, secondary)
const c = panel(([x,z]) => [310 + x / scale, 190 - (z - 6050) / scale])
const crossX = [0, roof.ridgeInset, southEdge, courtWest]
const crown = crossX.map((x): Point => [x, roofWeather(x, southEdge)])
const crossUnder = crown.map(([x,z]): Point => [x, z - normalToVertical])
c.draw([...crown,...[...crossUnder].reverse(),crown[0]], water, .41, '', pale)
c.draw(crossUnder.map(([x,z]): Point => [x,z - adverseRoofLoss]), water, .39, '2 1')
c.draw([[east[0],storageDeckMm],[cutEast,storageDeckMm]], route, .6)
c.draw([[east[0],targetZ],[cutEast,targetZ]], failure, .25, '1 1')
c.box([trim.xywhMm[0],trim.bottomMm,trim.xywhMm[2],trim.topMm-trim.bottomMm], '#eed9bc', ochre, .34)
dot(c.project([cutEast, storageDeckMm]))
text(310, 76, `Weather ridge ${mark(roofWeather(roof.ridgeInset,southEdge))}`, 3.1, water, 700)
text(310, 83, `Eaves ${mark(roof.eaves)}  ·  ${roof.pitchDeg}°`, 3.0, secondary)
text(310, 90, `${fmt(finished.roof.structureNormalMm)} + ${finished.roof.finishNormalMm} normal`, 3.0, secondary)
text(310, 192, `Z${fmt(trim.bottomMm)} side soffit`, 3.0, ochre)
text(310, 199, `Setting ${finished.setting.planMm} horizontal / ${finished.setting.verticalMm} vertical`, 2.8, secondary)
text(310, 207, `Standing screen ${headTarget}`, 2.95, secondary)
text(310, 213, 'Receiver and restraint still open', 2.95, secondary)

line([[16,220],[404,220]], ink, .45)
text(16, 230, 'East edge at the loft cut', 4.3, ink, 700)
text(16, 236, 'Transverse trim envelope · 1 : 10', 2.9, secondary)
const inset = panel(([x,z]) => [50+(x-cutEast)/10, 269-(z-upperCeilingMm)/10])
const [eastFace,,edgeWidth] = trim.xywhMm
const roughEast = eastFace + draft.inwardProjectionMm
inset.box([eastFace, trim.bottomMm, edgeWidth, trim.topMm - trim.bottomMm], '#eed9bc', ochre, .4)
inset.draw([[cutEast,trim.bottomMm-35],[cutEast,trim.topMm+45]], route, .32, '1 1')
inset.draw([[roughEast,trim.bottomMm-15],[roughEast,trim.topMm+30]], ochre, .32, '1 1')
const minEdge = eastFace - finished.setting.planMm
inset.draw([[minEdge,trim.bottomMm],[minEdge,trim.topMm]], failure, .32, '1 1')
dimension(inset.project([cutEast,trim.bottomMm-68]), inset.project([roughEast,trim.bottomMm-68]), `${fmt(roughEast-cutEast)}`)
text(16, 252, 'Clear extent', 2.9, route)
text(16, 261, `X${fmt(cutEast)}`, 2.9, route, 700)
text(69, 251, `Rough edge X${fmt(roughEast)}`, 2.95, ochre, 700)
text(69, 258, `${draft.inwardProjectionMm} inward finish or member projection`, 2.85, secondary)
text(69, 265, `${fmt(minEdge-cutEast)} gap after ${finished.setting.planMm} inward setting`, 2.85, secondary)
text(69, 272, 'No member across the clear throat', 2.85, secondary)

text(143, 230, 'What the section establishes', 4.3, ink, 700)
text(143, 239, `+${draft.eavesRiseMm} eaves and cleared edge`, 3.15, ink, 700)
text(143, 245, `Finished geometric trial ${fmt(min.clearanceMm)} mm at the controlling point.`, 2.95, secondary)
text(143, 253, `+${loftRouteInputs.eavesRiseMm} eaves at full depth`, 3.15, ink, 700)
text(143, 259, `${fmt(lowMin.clearanceMm)} mm. Reject this finished roof section.`, 2.95, secondary)
text(143, 267, 'Original east rough edge', 3.15, ink, 700)
text(143, 273, `${fmt(trimMin.clearanceMm)} mm at the aperture. Reject the intrusion.`, 2.95, secondary)

text(301, 230, 'Before choosing the stair', 4.3, ink, 700)
text(301, 239, `Header trial at Y${fmt(receiver.axisYMm)}`, 3.15, ink, 700)
text(301, 245, `West core seat X${receiver.westSeat.xMm.join('–')}`, 2.8, secondary)
text(301, 251, `South court core seat X${receiver.eastSeat.xMm.join('–')}`, 2.8, secondary)
text(301, 257, `${fmt(southEdge - receiver.axisYMm)} nose-to-axis. Resolve the integral stair tail.`, 2.8, secondary)
text(301, 263, 'Midlanding to court cross-bearer trial fails.', 2.8, secondary)
text(301, 269, `${fmt(section.midlandingZMm - firstMm)} over Bedroom 4 route before any beam depth.`, 2.8, secondary)

line([[16,282],[404,282]], gray, .28)
text(16, 290, 'Southwest plan origin · ground floor Z0 · dimensions and traces from the nominal compiler trial', 2.8, secondary)
text(404, 290, `Trial ${min.zone} / ${min.objectId.split('/').at(-1)}`, 2.8, secondary, 400, 'end')
output.push('</g></svg>')
const svg = output.join('\n') + '\n'
if (outputPath) writeFileSync(outputPath, svg)
else process.stdout.write(svg)
