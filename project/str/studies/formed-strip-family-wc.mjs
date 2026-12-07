/** A load-free negative witness for one retained source occurrence, never a design check. */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = new URL('../../../', import.meta.url)
const artifacts = {
  mat: ['project/mat/studies/whole-house-service-baseline.json', '049161ebac29b24e0acc7d8085302fca906fe9d2'],
  matAuthor: ['project/mat/studies/whole-house-service-baseline.py', 'e1c4e1a645ee707622c9bcc7a064fcd430715a63'],
  str: ['project/str/studies/steel-precast-east-ns.json', 'c2e3d89f45542153586040c7a3986e5d9b258faf'],
}
const portId = 'family-wet-room-port-trial'
const parts = { portId, tailPart: 'plain-retained-wc-tail', terminalPart: 'above-floor-demountable-terminal-and-support' }
const origin = [0, 0]
const trial = (id, boreShiftXYMm = origin, tailShiftXYMm = origin) => ({
  ...parts, id, boreShiftXYMm, tailShiftXYMm, terminalShiftXYMm: origin, hypotheticalMinimumRadialAnnulusMm: null,
})
const controls = [
  trial('nominal-author-centres'),
  trial('independent-former-25-north', [0, 25]),
  trial('independent-former-25-south', [0, -25]),
  trial('diagonal-former-15-east-20-north', [15, 20]),
  trial('common-bore-tail-25-north-fixed-terminal', [0, 25], [0, 25]),
]
const must = (condition, why) => { if (!condition) throw new TypeError(why) }
const finite = v => typeof v === 'number' && Number.isFinite(v)
const tuple = (v, n) => Array.isArray(v) && v.length === n && Array.from(v).every(finite)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const readRepository = path => readFileSync(new URL(path, root))
const only = (rows, id) => {
  const matches = Array.isArray(rows) ? rows.filter(row => row?.id === id) : []
  must(matches.length === 1, 'Missing or ambiguous source occurrence: ' + id)
  return matches[0]
}
function boundText(read, [path, expected]) {
  const bytes = read(path)
  must(bytes instanceof Uint8Array, 'Expected actual source bytes: ' + path)
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
  must(blob === expected, 'Stale authentic WC witness source: ' + path)
  return Buffer.from(bytes).toString('utf8')
}

function fixedColumnEnvelope(cabinet, radius, clearance, centre) {
  const [x, y] = centre
  const { westX, eastX, southY, northY } = cabinet
  const edgeReservesMm = [x - radius - westX, eastX - x - radius, y - radius - southY, northY - y - radius]
  must(edgeReservesMm.every(finite), 'Non-finite fixed-column result')
  return {
    edgeReservesMm, // West, east, south, north.
    minimumReserveMm: Math.min(...edgeReservesMm),
    signedMarginAgainstAuthoredClearanceMm: Math.min(...edgeReservesMm) - clearance,
  }
}
function region(cabinet, radius, clearance) {
  const land = radius + clearance
  return { xMm: [cabinet.westX + land, cabinet.eastX - land], yMm: [cabinet.southY + land, cabinet.northY - land] }
}

function authenticatedFixture(read) {
  const mat = JSON.parse(boundText(read, artifacts.mat))
  const author = boundText(read, artifacts.matAuthor)
  const str = JSON.parse(boundText(read, artifacts.str))
  const wc = mat.interfaces?.familyWetRoom
  must(tuple(wc?.port, 3) && tuple(wc?.column, 4) && finite(wc.aboveFloorTerminalSupportEnvelope),
    'Expected the actual familyWetRoom bore, fixed column and above-floor terminal')
  const [x, y, boreDiameter] = wc.port, [westX, southY, width, length] = wc.column
  const terminalDiameter = wc.aboveFloorTerminalSupportEnvelope
  const withdrawal = /^(\d+)terminal\/support abovefloor isdemountable andneverpassesthrough(\d+)bore; plain(\d+)tail andqualifiedfloorsealretained\./.exec(wc.withdrawalBoundary)
  must(withdrawal && Number(withdrawal[1]) === terminalDiameter && Number(withdrawal[2]) === boreDiameter,
    'Unsupported family WC withdrawal parts')
  const tailDiameter = Number(withdrawal[3])
  must(tailDiameter > 0 && tailDiameter < boreDiameter && boreDiameter < terminalDiameter && width > 0 && length > 0,
    'Unsuited retained plain tail, bore or above-floor terminal')
  const clearanceRule = /family=rewinds\['familyWetRoom'\];col=family\['column'\];px,py,pd=family\['port'\]\nfor d in \[pd,family\['aboveFloorTerminalSupportEnvelope'\]\]:\n assert min\(px-d\/2-col\[0\],col\[0\]\+col\[2\]-px-d\/2,py-d\/2-col\[1\],col\[1\]\+col\[3\]-py-d\/2\)>=(\d+)\n/.exec(author)
  must(clearanceRule, 'Missing MAT authored minimum for both fixed-column envelopes')
  const clearance = Number(clearanceRule[1]), cabinet = { westX, eastX: westX + width, southY, northY: southY + length }
  const boreRadius = boreDiameter / 2, terminalRadius = terminalDiameter / 2
  const centre = [x, y], boreRect = [x - boreRadius, y - boreRadius, x + boreRadius, y + boreRadius]
  for (const [radius, keys] of [[boreRadius, ['floorBoreX', 'floorBoreY']], [terminalRadius, ['terminalX', 'terminalY']]]) {
    const projected = fixedColumnEnvelope(cabinet, radius, clearance, centre)
    must(projected.minimumReserveMm >= clearance
      && same(projected.edgeReservesMm, keys.flatMap(key => wc.columnReserves[key])),
    'MAT fixed-column reserve does not match the authored occurrence')
  }
  must(str.source?.files?.[artifacts.mat[0]] === artifacts.mat[1] && str.settings?.serviceSpineSupport === 'masonry-ns-east',
    'STR north-south fixture is not bound to this MAT source')
  const requirement = only(str.geometry?.easternFloorPenetrationRequirements, portId)
  const penetration = only(str.servicePenetrations, portId)
  must(same(requirement.rectXYXYMm, boreRect) && same(penetration.rectXYXYMm, boreRect)
    && requirement.status === wc.status && penetration.boundingRectangleIntersectionOnly === true
    && penetration.openingMassDeducted === false && penetration.productOpeningAndServiceBoundaryAccepted === false
    && penetration.bodyIntersections?.length === 1 && penetration.bodyIntersections[0].unitId === 'east-south/P2'
    && penetration.bodyIntersections[0].prestressCuttingAndTrimmerAccepted === false,
  'Not the retained unqualified family WC crossing on the STR trial')
  const beam = only(str.beams, 'bath-north')
  must(tuple(beam.a, 2) && tuple(beam.b, 2) && beam.a[1] === beam.b[1] && beam.a[0] < beam.b[0]
    && finite(beam.section?.widthMm) && beam.section.widthMm > 0 && finite(wc.lowBranchAxisX),
  'Expected the actual east-west bath-north flange and separate WC low branch')
  const flange = { memberId: beam.id, xExtentMm: [beam.a[0], beam.b[0]], southFaceYMm: beam.a[1] - beam.section.widthMm / 2 }
  return {
    centre, boreRadius, tailRadius: tailDiameter / 2, terminalRadius, cabinet, clearance, flange,
    terminalCentreBounds: region(cabinet, terminalRadius, clearance), boreCentreBounds: region(cabinet, boreRadius, clearance),
    lowBranchAxisOffsetXMm: wc.lowBranchAxisX - x,
  }
}

function compare(f, choice) {
  const keys = Object.keys(controls[0])
  must(choice && Object.getPrototypeOf(choice) === Object.prototype && Object.keys(choice).length === keys.length
    && keys.every(k => Object.hasOwn(choice, k)) && typeof choice.id === 'string' && choice.id.trim(),
  'Unsupported authored trial fields; no installed approval input is accepted')
  must(Object.keys(parts).every(k => choice[k] === parts[k]), 'Unsupported WC occurrence or part selection')
  const { boreShiftXYMm, tailShiftXYMm, terminalShiftXYMm, hypotheticalMinimumRadialAnnulusMm: minimum } = choice
  must([boreShiftXYMm, tailShiftXYMm, terminalShiftXYMm].every(v => tuple(v, 2))
    && (minimum === null || (finite(minimum) && minimum >= 0)), 'Expected finite signed shifts and a non-negative or unknown comparison annulus')
  const translate = shift => f.centre.map((v, i) => v + shift[i])
  const bore = translate(boreShiftXYMm), tail = translate(tailShiftXYMm), terminal = translate(terminalShiftXYMm)
  const differential = bore.map((v, i) => v - tail[i])
  const eccentricity = Math.hypot(...differential)
  const idealBudget = f.boreRadius - f.tailRadius
  const minimumSeparation = idealBudget - eccentricity
  must([...bore, ...tail, ...terminal, eccentricity].every(finite)
    && (minimum === null || finite(eccentricity + minimum)), 'Non-finite derived WC trial geometry')
  must(bore[0] - f.boreRadius >= f.flange.xExtentMm[0] && bore[0] + f.boreRadius <= f.flange.xExtentMm[1],
    'Bore leaves the surveyed comparison span of bath-north')
  const { xMm, yMm } = f.terminalCentreBounds
  const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v))
  const nearestCoaxialCentre = [clamp(bore[0], xMm), clamp(bore[1], yMm)]
  const nearestEccentricity = Math.hypot(bore[0] - nearestCoaxialCentre[0], bore[1] - nearestCoaxialCentre[1])
  must(finite(nearestEccentricity), 'Non-finite distance to the fixed cabinet bounds')
  return {
    id: choice.id,
    planeCentres: { formedBoreXYMm: bore, plainTailXYMm: tail, aboveFloorTerminalXYMm: terminal },
    idealAnnulus: {
      boreMinusTailXYMm: differential, eccentricityMm: eccentricity, radiusBudgetMm: idealBudget,
      minimumSeparationMm: minimumSeparation,
      anyPositiveAnnulusRuledOut: eccentricity >= idealBudget,
      hypotheticalMinimumRadialAnnulusMm: minimum,
      hypotheticalEccentricityPlusMinimumMm: minimum === null ? null : eccentricity + minimum,
      // Keep the sum for illustration; rounding can hide a positive requirement at tangency.
      hypotheticalMinimumRuledOut: minimum === null ? null : minimum > minimumSeparation,
    },
    separateFlange: { nominalBareBoreGeometricClearanceMm: f.flange.southFaceYMm - (bore[1] + f.boreRadius) },
    fixedColumn: {
      boreProjection: fixedColumnEnvelope(f.cabinet, f.boreRadius, f.clearance, bore),
      chosenAboveFloorTerminal: fixedColumnEnvelope(f.cabinet, f.terminalRadius, f.clearance, terminal),
      counterfactualIfTerminalFollowsBore: fixedColumnEnvelope(f.cabinet, f.terminalRadius, f.clearance, bore),
      counterfactualIfTailAndTerminalRemainCoaxial: {
        nearestCentreWithinAuthoredTerminalBoundsXYMm: nearestCoaxialCentre,
        smallestEccentricityToBoreMm: nearestEccentricity,
        anyPositiveAnnulusRuledOut: nearestEccentricity >= idealBudget,
      },
    },
  }
}

/** Reproduce the signed controls from real source bytes; injected readers cannot admit different bytes. */
export function formedStripFamilyWcWitness(trials = controls, read = readRepository) {
  must(Array.isArray(trials) && trials.length > 0 && typeof read === 'function', 'Expected a list of geometric trials and a bytes reader')
  const f = authenticatedFixture(read)
  const cases = Array.from(trials, t => compare(f, t))
  return {
    schema: 'str-formed-strip-family-wc-negative-witness/1',
    scope: 'One author-centred horizontal crossing comparison. No surveyed or installed tolerance, section, structure, service approval or design selection.',
    sourceGitBlobs: Object.fromEntries(Object.values(artifacts)),
    parts: {
      ...parts, boreDiameterMm: f.boreRadius * 2, plainTailOuterDiameterMm: f.tailRadius * 2, aboveFloorTerminalEnvelopeMm: f.terminalRadius * 2,
      lowBranchAxisOffsetXMm: f.lowBranchAxisOffsetXMm,
    },
    fixedColumn: {
      ...f.cabinet, minimumAuthoredClearanceMm: f.clearance,
      boreCentreBounds: f.boreCentreBounds, aboveFloorTerminalCentreBounds: f.terminalCentreBounds,
    },
    flange: f.flange,
    unresolvedActualSeal: {
      selectedSealOrSleeve: null, allowableRadialAnnulusMm: null,
      exteriorSleeveOrCollarExtentAtSteelLevelMm: null, requiredStructuralSeparatorMm: null,
    },
    cases,
    installedOrStructuralAcceptance: false,
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  console.log(JSON.stringify(formedStripFamilyWcWitness(), null, 2))
}
