import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { readStairRouteDocument } from '../../../../compiler/reference-house/current-design/engineering-document.js'
import type { StairRouteGeometry } from '../../../../compiler/reference-house/current-design/stair-route.js'

const studyDoorId = 'GROUND/study-door'
const studyTrial = {
  roughWidthMm: 1050,
  requiredClearMm: 900,
  hawa: { liningPerJambMm: 50, frameFaceMm: 40 },
}

const specSlide = {
  sizingChart: 'https://special-lite.com/wp-content/uploads/2024/03/special-lite-specslide-sizing-chart-measurement-guide.pdf',
  instructions: 'https://special-lite.com/wp-content/uploads/2024/03/special-lite-specslide-installation-instructions.pdf',
  roughToClearIn: 6.5,
  maximumListedClearIn: 52,
  minimumListedClearIn: 26,
  listedIncrementIn: 0.5,
  clearToLeafIn: 8,
  trackExtraIn: 11,
  selfCloseExtraIn: 3.5,
  minimumBlockingIn: [0.75, 3.5],
}

const hawa = {
  catalog: 'https://www.hawa.com/_Resources/Persistent/a/0/d/3/a0d31539ed0eddf06147951c13a5df1704967d07/EN_Brochure_Hawa_Junior_Acoustics_A4.pdf',
  manual: 'https://www.tmhardware.com/files/attachments/9272/Hawa-Acoustic-100B-Wall-Installation.pdf',
  manualDocument: '30428 b, pp. 7, 13, 15, 20 and 21',
  fullOpeningWestOverlapMm: 120,
  frameFaceRangeMm: [30, 60],
  insideWidthRangeMm: [750, 1250],
  leafThicknessRangeMm: [44, 50],
  maximumLeafMassKg: 100,
}

const mmPerInch = 25.4
const reportedMm = (value: number) => Number(value.toFixed(3))
type Interval = readonly [number, number]

function specSlideRow(clearIn: number) {
  if (clearIn < specSlide.minimumListedClearIn || clearIn > specSlide.maximumListedClearIn) return null
  const trackIn = clearIn * 2 + specSlide.trackExtraIn
  return {
    roughMm: reportedMm((clearIn + specSlide.roughToClearIn) * mmPerInch),
    clearMm: reportedMm(clearIn * mmPerInch),
    leafMm: reportedMm((clearIn + specSlide.clearToLeafIn) * mmPerInch),
    trackMm: reportedMm(trackIn * mmPerInch),
    selfCloseTrackMm: reportedMm((trackIn + specSlide.selfCloseExtraIn) * mmPerInch),
  }
}

function screenStudyInterface(source: StairRouteGeometry, input = studyTrial) {
  const door = source.openings.find(opening => opening.id === studyDoorId && opening.kind === 'door')
  const host = source.walls.find(wall => wall.id === door?.hostId)
  const westWall = source.walls.find(wall => wall.id === 'GROUND/outer-west')
  assert.ok(door && host && host.a[1] === host.b[1] && westWall && westWall.a[0] === westWall.b[0], 'Study slider needs its horizontal host and vertical west enclosing wall')
  assert.ok([input.roughWidthMm, input.requiredClearMm, input.hawa.liningPerJambMm, input.hawa.frameFaceMm].every(value => Number.isFinite(value) && value > 0), 'Study slider dimensions must be finite and positive')
  const original: Interval = [door.centreMm - door.widthMm / 2, door.centreMm + door.widthMm / 2]
  const rough: Interval = [original[1] - input.roughWidthMm, original[1]]
  const hostX: Interval = [Math.min(host.a[0], host.b[0]), Math.max(host.a[0], host.b[0])]
  assert.ok(rough[0] >= hostX[0] && rough[1] <= hostX[1], 'Study slider rough opening must stay on its source wall')
  const wallFaceX = westWall.a[0] + westWall.thicknessMm / 2

  const optimisticSpecSlideClearMm = input.roughWidthMm - specSlide.roughToClearIn * mmPerInch
  const increment = specSlide.listedIncrementIn
  const largestFittingRow = specSlideRow(Math.min(specSlide.maximumListedClearIn, Math.floor(optimisticSpecSlideClearMm / mmPerInch / increment) * increment))
  const firstTargetRow = specSlideRow(Math.max(specSlide.minimumListedClearIn, Math.ceil(input.requiredClearMm / mmPerInch / increment) * increment))

  const { liningPerJambMm, frameFaceMm } = input.hawa
  const lined: Interval = [rough[0] + liningPerJambMm, rough[1] - liningPerJambMm]
  const insideWidthMm = lined[1] - lined[0]
  const leafWidthMm = insideWidthMm + frameFaceMm + hawa.fullOpeningWestOverlapMm
  const closedLeafRight = lined[1] + frameFaceMm
  const closedLeaf: Interval = [closedLeafRight - leafWidthMm, closedLeafRight]
  const parkedLeaf: Interval = [lined[0] - leafWidthMm, lined[0]]
  const travelMm = closedLeafRight - parkedLeaf[1]
  const grossWestParkReserveMm = parkedLeaf[0] - wallFaceX
  // This intersection only bounds an ideal guide axis. Actual channel setbacks and
  // guide body, projection, anchors and access have yet to be supplied.
  const guideAxisOuterBound: Interval = [Math.max(closedLeaf[0], parkedLeaf[0]), Math.min(closedLeaf[1], parkedLeaf[1])]
  const hawaWidthInProductRange = insideWidthMm >= hawa.insideWidthRangeMm[0] && insideWidthMm <= hawa.insideWidthRangeMm[1]
    && frameFaceMm >= hawa.frameFaceRangeMm[0] && frameFaceMm <= hawa.frameFaceRangeMm[1]

  return {
    threshold: {
      openingId: door.id, hostId: host.id, wallAxisYMm: host.a[1], hostXMm: hostX,
      nominalWallFacesYMm: [host.a[1] - host.thicknessMm / 2, host.a[1] + host.thicknessMm / 2],
      originalRoughXMm: original, trialRoughXMm: rough, requiredClearMm: input.requiredClearMm,
      westFaceXMm: wallFaceX, grossRoughWestParkingMm: rough[0] - wallFaceX,
    },
    specSlideCasedComparison: {
      source: specSlide,
      minimumNewConstructionBlockingMm: specSlide.minimumBlockingIn.map(size => reportedMm(size * mmPerInch)),
      optimisticInterpolatedClearMm: reportedMm(optimisticSpecSlideClearMm),
      interpolatedRoughAtTargetMm: reportedMm(input.requiredClearMm + specSlide.roughToClearIn * mmPerInch),
      largestFittingRow, firstTargetRow,
      listedWidthScreen: largestFittingRow !== null && largestFittingRow.clearMm >= input.requiredClearMm,
    },
    hawaFullOpeningSectionComparison: {
      source: hawa, liningPerJambMm, frameFaceMm,
      insideXMm: lined, insideWidthMm, insideWidthReserveMm: insideWidthMm - input.requiredClearMm,
      widthInProductRange: hawaWidthInProductRange,
      leafWidthMm, cutTrackLengthMm: 2 * leafWidthMm - hawa.fullOpeningWestOverlapMm,
      closedLeafXMm: closedLeaf, parkedLeafXMm: parkedLeaf, travelMm,
      grossWestParkReserveMm, unobstructedLongitudinalProjectionOnly: grossWestParkReserveMm >= 0,
      idealGuideAxisOuterBoundXMm: guideAxisOuterBound, idealGuideAxisOuterBoundWidthMm: leafWidthMm - travelMm,
      actualGuide: null, actualFittedClearMm: null, trackBacking: null, pull: null, support: null,
      nextCheck: 'Bind the actual rail, stop, pull, guide, and fastener solids to the local floor and wall. Check sliding, parked, and service positions against the stair route.',
    },
    firstFloorReinstatement: {
      nominalAperture: source.aperture,
      nominalAboveCeilingFloorBandZMm: [source.levels.groundCeilingMm, source.levels.firstMm],
      obsoleteInstalledCut: null, revisedInstalledCut: null, floorReinstatement: null,
      required: 'Bind both physical cuts. Determine obsolete cut minus revised cut, floor layers, edge reactions and guard transitions from the same design.',
    },
    revisedGroundStair: {
      priorFinding: 'Straight bare stair plan clear on the shifted comparison. Fitted route remains held.',
      fittedRail: null, stringers: null, supports: null, walkingWitness: null,
    },
    disposition: 'held-fitted-study-slider-and-ground-stair',
  }
}

const document = await readStairRouteDocument(readGeorgianDesignSnapshot())
const nominal = document.stages.stairRoute.case
const baseline = screenStudyInterface(nominal)
const narrowing = screenStudyInterface(nominal, { ...studyTrial, roughWidthMm: 990 })
const shift = -800
const westShift = screenStudyInterface({
  ...nominal,
  openings: nominal.openings.map(opening => opening.id === studyDoorId ? { ...opening, centreMm: opening.centreMm + shift } : opening),
})
assert.equal(baseline.specSlideCasedComparison.largestFittingRow?.clearMm, 876.3)
assert.equal(baseline.specSlideCasedComparison.listedWidthScreen, false)
assert.equal(baseline.hawaFullOpeningSectionComparison.insideWidthReserveMm, 50)
assert.equal(narrowing.hawaFullOpeningSectionComparison.insideWidthReserveMm, -10)
assert.equal(baseline.hawaFullOpeningSectionComparison.grossWestParkReserveMm, 772.5)
assert.equal(westShift.hawaFullOpeningSectionComparison.grossWestParkReserveMm, -27.5)
assert.deepEqual(westShift.specSlideCasedComparison, baseline.specSlideCasedComparison)
assert.deepEqual(westShift.firstFloorReinstatement, baseline.firstFloorReinstatement)

const result = {
  schema: 'had-north-corridor-study-interface-comparison/1', units: nominal.units, datum: nominal.datum,
  source: nominal.source, baseline,
  adverse: {
    narrowerRoughMm: narrowing.threshold.trialRoughXMm[1] - narrowing.threshold.trialRoughXMm[0],
    narrowerHawaInsideReserveMm: narrowing.hawaFullOpeningSectionComparison.insideWidthReserveMm,
    hypotheticalWholeDoorShiftMm: shift, shiftedHawaWestParkReserveMm: westShift.hawaFullOpeningSectionComparison.grossWestParkReserveMm,
    shiftedGuideAxisOuterBoundXMm: westShift.hawaFullOpeningSectionComparison.idealGuideAxisOuterBoundXMm,
    specSlideAndReinstatementControlsUnchanged: true,
  },
}

const output = new URL('./study-interface.result.json', import.meta.url)
const rendered = `${JSON.stringify(result, null, 2)}\n`
if (process.argv.includes('--write')) await writeFile(output, rendered)
else {
  assert.ok(process.argv.includes('--check'), 'Use --write or --check')
  assert.equal(await readFile(output, 'utf8'), rendered)
  process.stdout.write('Study interface comparison verified: SpecSlide cased width fails, installed interfaces held\n')
}
