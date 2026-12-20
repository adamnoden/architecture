import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const base = 'b82f217965650974f366b879ccec1dddd6d6dcd2'
const [repo = '.', mode] = process.argv.slice(2)
assert(mode === undefined || mode === '--check', 'Usage: node east-rainwater-handoff.mjs <repository path> [--check]')
const root = resolve(repo)
const studies = 'project/rwt/studies'
const had = 'project/had/studies'
const inputPaths = [
  ...['east-ground-warning.json', 'east-ground-warning-observation.json', 'east-ground-downstream.json',
    'east-ground-outfall.mjs', 'east-ground-warning-hydraulics.mjs', 'east-ground-warning-replay.ts',
    'selected-receiving-interface.json', 'fork-outlet-joint.json', 'forked-side-outlet.json'].map(name => join(studies, name)),
  join(had, 'court-intake-selection.json'), join(had, 'water-replan.json'), 'project/mat/studies/plant-threshold.json',
]
const inputs = new Map(inputPaths.map(path => {
  const frozen = execFileSync('git', ['-C', root, 'show', base + ':' + path], { maxBuffer: 2 ** 22 })
  assert(frozen.equals(readFileSync(join(root, path))), 'Source differs from pinned input: ' + path)
  return [path, frozen.toString('utf8')]
}))
const read = (directory, name) => JSON.parse(inputs.get(join(directory, name)))
const observation = read(studies, 'east-ground-warning-observation.json')
const warning = read(studies, 'east-ground-warning.json')
const limits = read(studies, 'east-ground-downstream.json')
const intake = read(had, 'court-intake-selection.json')
const model = read(had, 'water-replan.json')
const { eastGround } = await import(pathToFileURL(join(root, studies, 'east-ground-outfall.mjs')))
const { screenEastGroundWarningHydraulics } = await import(pathToFileURL(join(root, studies, 'east-ground-warning-hydraulics.mjs')))
const { crew, wet } = eastGround()
const [chamberX, chamberY, chamberLength, chamberWidth] = warning.chamber.planMm
const terminalX = chamberX + chamberLength
const chamberRim = warning.chamber.rimZMm
const targetX = chamberX + chamberLength / 2
const [highNearY, highFarY] = [warning.highLaneYRangeMm[0], warning.highLaneYRangeMm[0] + warning.outletClearWidthMm]
const [lowX, lowNearY, lowLength, lowWidth] = warning.ordinaryLanePlanMm
const lowFarY = lowNearY + lowWidth
const [landingX, landingY, landingWidth, landingDepth] = observation.landingPlan
const returnX = landingX + landingWidth
const [reachX, reachBedZ] = warning.highProfileXZMm.at(-1)
const reach = warning.extendedReach
const endBedZ = reachBedZ - reach.lengthMm / reach.fallDenominator
const portal = model.model.openings.GROUND.find(opening => opening.id === model.model.outerServiceArch.sourceOpening)
const [deckX, deckY, deckWidth, deckDepth] = model.renewal.servicePlatformRegions[1]
const [eyeX, eyeY, floorZ] = observation.observer.feet
const eyeZ = floorZ + observation.observer.eyeHeight
const { eyePlanTolerance: planTol, eyeHeightTolerance: heightTol } = observation.observer
const sharedStage = limits.rejectedSensitivity.sharedStageZMm

// Reproduce the flush saved-document comparison at its declared stage.
// The sight target, an entire wetted strip at chamber midspan, is a handoff hypothesis.
const stageZ = -1663
const comparisonTailZ = -1800
const floorComparison = JSON.parse(execFileSync(process.execPath, [join(root, studies, 'east-ground-downstream-sweep.mjs'),
  '--repo', root, '--downstream', join(root, studies, 'east-ground-downstream.json'),
  '--chamber', String(stageZ), '--drainable-chamber'], { encoding: 'utf8' })).drainableChamberComparison
const screen = screenEastGroundWarningHydraulics({
  flowsLps: [intake.incoming.duty, intake.incoming.longBackup],
  reach: { startBedZMm: reachBedZ, endBedZMm: endBedZ, lengthMm: reach.lengthMm,
    clearWidthMm: reach.adverseClearWidthMm, maximumInletHeadZMm: reach.maximumInletHeadZMm },
  outlet: { crestZMm: endBedZ, clearWidthMm: warning.adverseOutletClearWidthMm },
  chamberStageZMm: stageZ, terminalTailwaterZMm: comparisonTailZ,
})
const [minStage, maxStage] = [screen.minimumChamberStageExclusiveZMm, screen.maximumChamberStageExclusiveZMm]
const freeTail = screen.terminalTailwaterUpperZMm
const eyes = [-planTol, planTol].flatMap(dx => [-planTol, planTol].flatMap(dy =>
  [-heightTol, heightTol].map(dz => [eyeX + dx, eyeY + dy, eyeZ + dz])))
const rayAt = (eye, target, axis, coordinate) => {
  const t = (coordinate - eye[axis]) / (target[axis] - eye[axis])
  assert(t >= 0 && t <= 1)
  return eye.map((ordinate, index) => ordinate + t * (target[index] - ordinate))
}
function envelope(stages, axis, coordinate, component) {
  const all = eyes.flatMap(eye => stages.flatMap(stage => [highNearY, highFarY].map(y =>
    rayAt(eye, [targetX, y, stage], axis, coordinate)[component])))
  return [Math.min(...all), Math.max(...all)]
}
const guardY = envelope([minStage, maxStage], 0, returnX, 1)
const guardZ = envelope([minStage, maxStage], 0, returnX, 2)
const apertureX = envelope([minStage, maxStage], 2, chamberRim, 0)
const apertureY = envelope([minStage, maxStage], 2, chamberRim, 1)
const mouthGap = lowNearY - highFarY
const landingFlood = sharedStage - crew.groundZ
const lowClearing = crew.stairY[0] + observation.observer.bodyRadius + observation.tolerance - lowFarY
const highClearing = crew.stairY[0] + observation.observer.bodyRadius + observation.tolerance - highFarY
assert.equal(terminalX, lowX + lowLength)
assert.equal(terminalX, 20100)
assert.equal(targetX, 19500)
assert.equal(returnX, 17400)
assert.equal(crew.groundZ, -1800)
assert.equal(freeTail, -1760)
assert.equal(mouthGap, 550)
assert.equal(chamberRim - stageZ, 73)
assert.equal(landingFlood, 61)
assert(guardZ.every(z => z > 0 && z < observation.guard.topRailZ[1]))
assert(apertureX[0] > chamberX && apertureX[1] < terminalX)
assert(apertureY[0] > chamberY && apertureY[1] < chamberY + chamberWidth)

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const f = value => Number(value.toFixed(3))
const num = value => Number.isInteger(value) ? String(value).replace('-', '−') : f(value).toFixed(3).replace('-', '−')
const outward = ([min, max]) => num(Math.floor(min)) + '–' + num(Math.ceil(max))
const out = []
const add = element => out.push(element)
const line = (x1, y1, x2, y2, cls = 'edge') => add('<line class="' + cls + '" x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '"/>')
const poly = (points, cls = 'edge') => add('<polyline class="' + cls + '" points="' + points.map(p => p.map(f).join(',')).join(' ') + '"/>')
const rect = (x, y, w, h, cls = 'edge') => add('<rect class="' + cls + '" x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '"/>')
const dot = (x, y, radius, cls) => add('<circle class="' + cls + '" cx="' + f(x) + '" cy="' + f(y) + '" r="' + radius + '"/>')
const label = (x, y, value, cls = 'label', anchor = 'start') =>
  add('<text class="' + cls + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + anchor + '">' + escape(value) + '</text>')
const notes = (x, y, rows) => rows.forEach((value, index) => label(x, y + index * 16, value, 'note'))
const x = X => 97 + (X - 12000) * 0.087
const y = Y => 145 + (9500 - Y) * 0.087
const z = Z => 744 - Z * 0.087
const plan = ([X, Y, width, depth], cls) => rect(x(X), y(Y + depth), width * 0.087, depth * 0.087, cls)
const pLine = (x1, y1, x2, y2, cls) => line(x(x1), y(y1), x(x2), y(y2), cls)
const sLine = (x1, z1, x2, z2, cls) => line(x(x1), z(z1), x(x2), z(z2), cls)
const station = (X, yy, string, cls = 'dim') => {
  line(x(X), yy - 11, x(X), yy + 4, cls)
  label(x(X), yy - 16, string, cls, 'middle')
}
const leader = (x1, y1, x2, y2, string, cls = 'note') => {
  line(x1, y1, x2, y2, 'leader')
  dot(x1, y1, 2, 'ink')
  label(x2 + 4, y2 + 3, string, cls)
}

add(`<svg xmlns="http://www.w3.org/2000/svg" width="1330" height="1050" viewBox="0 0 1330 1050" role="img" aria-labelledby="title desc">
<title id="title">East rainwater receiving and access</title>
<desc id="desc">Plan and occupied section of the rejected shared east drainage boundary. The two mouths, sightline, finite aperture and dry landing conditions are dimensioned along with unresolved connections.</desc>
<style>
.paper{fill:#fbfaf5}.ink{fill:#252b29}.title{font:34px Georgia,serif;fill:#252b29}.sub{font:14px Georgia,serif;fill:#4e5651}
.label,.note,.minor,.kicker,.dim,.wettext,.holdtext{font-family:Arial,Helvetica,sans-serif;fill:#252b29}
.label{font-size:13px;font-weight:bold}.note{font-size:12px}.minor{font-size:10px;fill:#5e6862}.kicker{font-size:11px;letter-spacing:1.2px;font-weight:bold}
.dim{font-size:11px;fill:#58655d;stroke-width:0.7}.wettext{font-size:12px;fill:#20586a;font-weight:bold}.holdtext{font-size:12px;fill:#973a25;font-weight:bold}
.edge,.cut,.ghost,.grid,.rule,.trial,.wet,.wetfill,.dry,.obs,.leader,.dim,.hold,.stair,.flow{stroke-linejoin:round;stroke-linecap:round}
line.dim{stroke:#58655d}.edge{stroke:#343d37;stroke-width:1;fill:none}.cut{stroke:#252b29;stroke-width:2.1;fill:none}
.grid{stroke:#bcc5bb;stroke-width:0.7;stroke-dasharray:2 5;fill:none}.rule{stroke:#959e92;stroke-width:0.7;fill:none}
.ghost{stroke:#8a938b;stroke-width:1;stroke-dasharray:5 4;fill:#eeefe8;fill-opacity:0.35}
.trial{stroke:#6b7770;stroke-width:1.2;stroke-dasharray:6 4;fill:none}.dry{stroke:#586b5b;stroke-width:1.1;fill:#e9eee4}
.wet{stroke:#267088;stroke-width:1.4;fill:none}.wetfill{stroke:#267088;stroke-width:1.1;fill:#e3edf0}
.flow{stroke:#267088;stroke-width:1.3;stroke-dasharray:5 4;fill:none;marker-end:url(#arrow)}
.hold{stroke:#9a4833;stroke-width:1.7;stroke-dasharray:5 3;fill:none}.obs{stroke:#927033;stroke-width:1.25;fill:none;stroke-dasharray:5 3}
.leader{stroke:#6c746f;stroke-width:0.65}.stair{stroke:#879486;stroke-width:0.7}.shade{fill:#eef0e9;stroke:none}
</style>
<defs><marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#267088"/></marker></defs>`)
rect(0, 0, 1330, 1050, 'paper')
label(57, 58, 'East rainwater receiving and access', 'title')
label(57, 84, 'Retain two separate continuations beyond the mouths. Verify the warning and dry escape in the occupied section.', 'sub')
label(1273, 48, 'OVID’S HOUSE', 'kicker', 'end')
label(1273, 69, 'PRE-SITE COORDINATION', 'minor', 'end')
line(57, 100, 1273, 100, 'rule')

label(57, 124, 'PLAN', 'kicker')
label(1030, 124, 'RECEIVING BOUNDARY', 'kicker')
;[returnX, targetX, terminalX, crew.footEnd].forEach(X => line(x(X), 145, x(X), 472, 'grid'))
station(returnX, 145, 'X' + returnX)
station(targetX, 145, 'X' + targetX)
station(terminalX, 145, 'X' + terminalX)
station(crew.footEnd, 145, 'X' + crew.footEnd)
const planNorthEdge = 9500
plan([deckX, deckY, deckWidth, Math.min(deckY + deckDepth, planNorthEdge) - deckY], 'ghost')
label(110, 163, 'Upper deck continues north', 'minor')
plan(wet.basin, 'wetfill')
pLine(model.model.shell, portal.centre - portal.width / 2 + portal.jambFinishEach,
  model.model.shell, portal.centre + portal.width / 2 - portal.jambFinishEach, 'cut')
label(108, 258, 'Occupied portal', 'note')
label(108, 274, 'Sill unbound', 'holdtext')
plan([wet.start, wet.high[0], wet.end - wet.start, wet.high[1] - wet.high[0]], 'ghost')
plan([wet.start, wet.low[0], wet.end - wet.start, wet.low[1] - wet.low[0]], 'ghost')
plan([reachX, highNearY, reach.lengthMm, highFarY - highNearY], 'wetfill')
plan(warning.chamber.planMm, 'wetfill')
plan(warning.ordinaryLanePlanMm, 'wetfill')
plan(observation.landingPlan, 'dry')
plan([returnX, crew.stairY[0], crew.stairEnd - returnX, crew.stairY[1] - crew.stairY[0]], 'dry')
plan([crew.stairEnd, crew.stairY[0], crew.footEnd - crew.stairEnd, crew.stairY[1] - crew.stairY[0]], 'trial')
const tread = (crew.stairEnd - returnX) / 11
for (let index = 1; index < 11; index++) pLine(returnX + index * tread, crew.stairY[0], returnX + index * tread, crew.stairY[1], 'stair')
label(x(18450), y(8790), 'Trial descent', 'note')
label(x(20825), y(8940), 'Trial landing', 'note')
label(x(20825), y(8750), 'Z' + num(crew.groundZ), 'label')
pLine(returnX, landingY, returnX, crew.stairY[0], 'hold')
dot(x(eyeX), y(eyeY), 3.5, 'ink')
label(x(eyeX) - 6, y(eyeY) - 10, 'E', 'label', 'end')
pLine(eyeX, eyeY, targetX, highNearY, 'obs')
pLine(eyeX, eyeY, targetX, highFarY, 'obs')
pLine(targetX, highNearY, targetX, highFarY, 'obs')
plan([apertureX[0], apertureY[0], apertureX[1] - apertureX[0], apertureY[1] - apertureY[0]], 'obs')
pLine(terminalX, highNearY, terminalX, highFarY, 'cut')
pLine(terminalX, lowNearY, terminalX, lowFarY, 'cut')
pLine(terminalX, (highNearY + highFarY) / 2, terminalX + 700, (highNearY + highFarY) / 2, 'flow')
pLine(terminalX, (lowNearY + lowFarY) / 2, terminalX + 700, (lowNearY + lowFarY) / 2, 'flow')
line(x(terminalX) + 12, y(highFarY), x(terminalX) + 12, y(lowNearY), 'dim')
line(x(terminalX) + 8, y(highFarY), x(terminalX) + 16, y(highFarY), 'dim')
line(x(terminalX) + 8, y(lowNearY), x(terminalX) + 16, y(lowNearY), 'dim')
label(x(terminalX) + 18, (y(highFarY) + y(lowNearY)) / 2, mouthGap + ' gap', 'minor')
label(x(18880), y(7550), 'Ordinary lane', 'wettext', 'end')
label(x(18200), y(6475) - 6, 'High reach', 'wettext', 'middle')
label(x(19500), y(6000) + 21, 'Chamber', 'note', 'middle')
notes(1030, 151, ['X20100 in occupied house datum.', 'Continuation arrows are schematic.'])
label(1030, 201, 'ORDINARY MOUTH', 'wettext')
notes(1030, 222, ['Y' + lowNearY + '–' + lowFarY + ', ' + lowWidth + ' mm clear.', 'Invert and tailwater unbound.'])
label(1030, 274, 'EMERGENCY MOUTH', 'wettext')
notes(1030, 295, ['Y' + highNearY + '–' + highFarY + ', ' + (highFarY - highNearY) + ' mm clear.', 'Flush crest Z' + num(endBedZ) + '.', 'Tailwater strictly below Z' + num(freeTail) + '.'])
label(1030, 377, 'SHARED BOUNDARY REJECTED', 'holdtext')
notes(1030, 399, ['The 550 mm gap provides no separation.', 'Both continuations need independent', 'receiving levels, spill paths and clearing.', 'Their site connection remains unbound.'])
line(57, 490, 1273, 490, 'rule')

label(57, 517, 'OCCUPIED SECTION', 'kicker')
label(224, 517, 'Sight fan projected onto high-route X/Z. Staff stair shown beyond.', 'minor')
label(1030, 517, 'FINITE SIGHT AND ACCESS', 'kicker')
;[returnX, targetX, terminalX].forEach(X => line(x(X), 544, x(X), 951, 'grid'))
sLine(deckX, 0, deckX + deckWidth, 0, 'cut')
sLine(landingX, 0, returnX, 0, 'trial')
sLine(deckX, model.renewal.upperDeck.bottomZ, deckX + deckWidth, model.renewal.upperDeck.bottomZ, 'edge')
sLine(deckX, 0, deckX, 900, 'cut')
label(99, 732, 'Z0 walking deck', 'note')
label(104, 665, 'Portal X' + model.model.shell, 'note')
label(104, 684, 'Lowest connected susceptible entry unbound', 'holdtext')
const steps = [[returnX, 0]]
for (let index = 1; index <= 12; index++) {
  const last = steps.at(-1)
  steps.push([last[0], last[1] - 150])
  if (index < 12) steps.push([last[0] + tread, last[1] - 150])
}
steps.push([crew.footEnd, crew.groundZ])
poly(steps.map(([X, Z]) => [x(X), z(Z)]), 'trial')
label(x(crew.footEnd), z(crew.groundZ) + 24, 'Walking Z' + num(crew.groundZ), 'label', 'end')
sLine(wet.basin[0], wet.bed, wet.start, wet.bed, 'cut')
sLine(wet.start, wet.bed, wet.start, wet.crest, 'cut')
const profile = [...warning.highProfileXZMm, [chamberX, endBedZ], [terminalX, endBedZ]]
poly(profile.map(([X, Z]) => [x(X), z(Z)]), 'wet')
sLine(chamberX, chamberRim, terminalX, chamberRim, 'trial')
rect(x(chamberX), z(stageZ), x(terminalX) - x(chamberX), z(endBedZ) - z(stageZ), 'wetfill')
sLine(chamberX, stageZ, terminalX, stageZ, 'wet')
label(x(14570), z(wet.crest) - 10, 'High crest Z' + num(wet.crest), 'wettext')
label(x(17750), z(chamberRim) - 18, 'Rim Z' + num(chamberRim), 'note')
label(x(17675), z(stageZ) + 29, 'Declared chamber Z' + num(stageZ), 'wettext')
leader(x(terminalX), z(endBedZ), x(terminalX) + 17, z(endBedZ) - 46, 'Crest Z' + num(endBedZ))
sLine(terminalX + 75, sharedStage, crew.footEnd, sharedStage, 'hold')
label(x(crew.footEnd), z(sharedStage) - 9, 'Shared stage Z' + num(sharedStage), 'holdtext', 'end')
dot(x(eyeX), z(eyeZ), 4, 'ink')
sLine(eyeX, 0, eyeX, eyeZ, 'grid')
label(x(eyeX) - 7, z(eyeZ) - 13, 'E · eye Z' + num(eyeZ), 'label', 'end')
sLine(eyeX, eyeZ, targetX, stageZ, 'obs')
dot(x(targetX), z(stageZ), 3.5, 'ink')
sLine(returnX, 0, returnX, guardZ[0], 'hold')
sLine(returnX, guardZ[1], returnX, observation.guard.topRailZ[1], 'hold')
label(x(returnX) + 10, z(1150), 'East return guard', 'holdtext')
label(x(returnX) + 10, z(1150) + 17, 'Its finite opening is unbound.', 'note')
label(x(targetX), z(stageZ) + 58, 'X' + targetX + ' water target', 'note', 'middle')
notes(1030, 544, ['Eye E: X' + eyeX + ', Y' + eyeY + ', Z' + eyeZ + '.', 'Eye spread: ±' + planTol + ' plan, ±' + heightTol + ' height.'])
label(1030, 595, 'EAST RETURN AT X' + returnX, 'label')
notes(1030, 617, ['Sight fan Y' + outward(guardY) + ' / Z' + outward(guardZ) + '.', 'An opaque return would hide this target.', 'Bind actual guard and clear thickness.'])
label(1030, 682, 'CHAMBER AT X' + targetX, 'label')
notes(1030, 704, ['Rim-plane fan X' + outward(apertureX) + ',', 'Y' + outward(apertureY) + ' at Z' + num(chamberRim) + '.', 'Outward-rounded bounds across the', 'flush stage window. At declared stage', 'the water sits ' + (chamberRim - stageZ) + ' mm below the rim.'])
label(1030, 803, 'DRY WORK AND RETREAT', 'label')
notes(1030, 825, ['At least ' + lowClearing + ' mm in plan to low mouth', 'and ' + highClearing + ' mm to high from the trial stair.', 'Bind support, cover and debris sweep', 'from a dry working bay with a first rest.', 'If connected, shared water covers the', 'trial lower landing by ' + landingFlood + ' mm.'])
label(57, 933, 'FUTURE 1:' + floorComparison.fallDenominator + ' HIGH FLOOR COMPARISON', 'kicker')
notes(57, 953, [floorComparison.profileXZMm.map(([X, Z]) => `X${X}/Z${num(Z)}`).join(' → ') + '.',
  `Chamber fall ${num(floorComparison.chamberFallMm)} mm, with ${num(floorComparison.adverseChamberFallMm)} mm left after opposite ${floorComparison.endpointSensitivityMm} mm endpoint errors.`])
line(57, 977, 1273, 977, 'rule')
label(57, 1000, 'Dimensions in mm. Occupied finished floor Z0. Solid mouths and drawn access are comparison geometry. Amber marks the trial sightline.', 'minor')
label(57, 1019, 'Hold admission pending a fault-only signal, the first connected susceptible entry, clearance of both outlets, and an independently dry onward route.', 'minor')
label(1273, 1019, 'SOURCE ' + base.slice(0, 12), 'minor', 'end')
add('</svg>')

const result = out.join('\n') + '\n'
const dest = new URL('east-rainwater-handoff.svg', import.meta.url)
if (mode === '--check') assert.equal(readFileSync(dest, 'utf8'), result, 'Drawing is stale')
else writeFileSync(dest, result)
