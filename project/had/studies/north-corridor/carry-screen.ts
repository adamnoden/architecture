import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { resolveCurrentDesign } from '../../../../compiler/reference-house/current-design/resolve.js'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { readStairRouteDocument } from '../../../../compiler/reference-house/current-design/engineering-document.js'
import { readStairRouteCase, compileStairRoute } from '../../../../compiler/reference-house/current-design/stair-route.js'
import { ringRoofHeightAtDistance } from '../../../../compiler/reference-house/georgian/roof-surfaces.js'

const document = await readStairRouteDocument(readGeorgianDesignSnapshot())
const native = await readStairRouteCase(resolveCurrentDesign(document.design), 'historical-deck')
const result = compileStairRoute(native)
assert.ok(native.levels.storageDeckMm !== null && result.loft)
const originatingMain = 'b82f217965650974f366b879ccec1dddd6d6dcd2'
const sourcePaths = [
  'compiler/reference-house/georgian/layout-revision.ts',
  'compiler/reference-house/georgian/section-source.ts',
  'compiler/reference-house/georgian/roof-surfaces.ts',
  'compiler/reference-house/current-design/stair-route.ts',
]
const implementationBlobs = Object.fromEntries(sourcePaths.map(path => {
  const blob = document.bindings.implementations[path]
  assert.ok(blob, `Missing stair source binding ${path}`)
  return [path, blob]
}))

// Declared inputs from the earlier +5675 comparison brief. Its roof and stair coordinates are unbound.
const deckTrialMm = 5675
const arrivalDepthMm = 1100
const earlierArrivalWidthMm = 531.5
const roof = result.loft.roofDeckBound.witness
const earlierProxyDimensionsMm = [700, 550, 2000] as const
const earlierLiftMm = 300
const [proxyDepthMm, proxyWidthMm, proxyHeightMm] = native.occupation.payloadXYZMm
const liftMm = native.occupation.payloadLiftMm
assert.deepEqual(native.occupation.payloadXYZMm, earlierProxyDimensionsMm)
assert.equal(liftMm, earlierLiftMm)
const tilt = [proxyWidthMm, proxyDepthMm].map(depthMm => {
  // For axial pitch angle t from upright, run = h sin(t) + d cos(t),
  // height = h cos(t) + d sin(t). The box only gets shorter after t = 2 atan(d/h).
  const diagonalMm = Math.hypot(proxyHeightMm, depthMm)
  const alpha = Math.atan2(depthMm, proxyHeightMm)
  const maximumAngle = Math.asin(arrivalDepthMm / diagonalMm) - alpha
  const breakEvenAngle = 2 * alpha
  assert.ok(maximumAngle < breakEvenAngle)
  const depthAtAngle = (angle: number) => proxyHeightMm * Math.sin(angle) + depthMm * Math.cos(angle)
  const verticalAtAngle = (angle: number) => proxyHeightMm * Math.cos(angle) + depthMm * Math.sin(angle)
  const fits = [roof.weatherZMm, roof.representedUndersideZMm].map(overheadMm => {
    const heightAvailableMm = overheadMm - deckTrialMm - liftMm
    const angle = Math.acos(heightAvailableMm / diagonalMm) + alpha
    return { overheadMm, heightAvailableMm, angleDeg: angle * 180 / Math.PI, planDepthMm: depthAtAngle(angle),
      minimumContinuousAxialClearDepthMm: depthAtAngle(Math.min(angle, Math.PI / 2 - alpha)) }
  })
  return { depthMm, widthMm: proxyWidthMm + proxyDepthMm - depthMm, maximumAngleDeg: maximumAngle * 180 / Math.PI,
    bestVerticalProjectionInLandingMm: Math.min(proxyHeightMm, verticalAtAngle(maximumAngle)),
    breakEvenAngleDeg: breakEvenAngle * 180 / Math.PI, breakEvenDepthMm: depthAtAngle(breakEvenAngle), fits }
})

// Reuse the explicit NORTH-200 geometry from the loft-decision study as a separate sensitivity.
// Its loft route is not the revised north-corridor stair.
const s = { ...native.stair, id: 'CARRY/private-deck-height-sensitivity',
  originXYMm: [native.stair.originXYMm[0], native.stair.originXYMm[1] + 200] as const,
  landingDepthMm: native.stair.landingDepthMm - 200 }
const [x, y] = s.originXYMm
const flightRunMm = (s.risers / 2 - 1) * s.goingMm
const routeX = x + s.flightWidthMm + s.wellGapMm + (s.flightWidthMm - native.occupation.stairRailProjectionMm) / 2
const deckOnly = { ...native, levels: { ...native.levels, storageDeckMm: deckTrialMm } }
const loftOption = {
  stair: s, aperture: { id: 'CARRY/private-upper-opening', rectanglesXYWHMm: [[x, y, 2 * s.flightWidthMm + s.wellGapMm, flightRunMm + s.landingDepthMm]] },
  eavesRiseMm: 0, routeBodyWidthMm: native.occupation.personDiameterMm, upperArrivalDepthMm: arrivalDepthMm,
  routePointsXYMm: [[routeX, y - s.goingMm], [routeX, native.roof.ridgeInset + 25]] as const,
} satisfies NonNullable<typeof native.loftOption>
assert.throws(() => compileStairRoute({ ...deckOnly, loftOption }), /unsupported stair-route level datums/i)
const deckBound = compileStairRoute(deckOnly)
assert.ok(deckBound.loft)
assert.deepEqual(deckBound.headroom, result.headroom)
assert.deepEqual(deckBound.plan, result.plan)
const nativeLayerDepth = native.levels.storageDeckMm - native.levels.upperCeilingMm
const upperCeilingTrialMm = deckTrialMm - nativeLayerDepth
const trial = compileStairRoute({ ...deckOnly, levels: { ...deckOnly.levels, upperCeilingMm: upperCeilingTrialMm }, loftOption })
assert.ok(trial.loft)
assert.equal(trial.loftOption?.screen, false)
assert.equal(trial.loft.roofDeckBound.state, 'impossible-with-declared-depth')
const walk = trial.loftOption!
const necessaryLimitAtFixedRoofMm = deckTrialMm - Math.max(0, native.screen.loftHeightMm - walk.minimumWholeRouteHeadroomMm)
const minimumDeckOverFirstFloorWalkMm = native.levels.firstMm + native.screen.walkingHeightMm + nativeLayerDepth
const maximumDeckForLoftWalkAtRidgeMm = roof.representedUndersideZMm - native.screen.loftHeightMm
assert.ok(minimumDeckOverFirstFloorWalkMm > maximumDeckForLoftWalkAtRidgeMm)

// The roof band is the difference between two concentric, axis-aligned squares.
const requiredWeatherFaceMm = deckTrialMm + native.screen.loftHeightMm
const pitch = Math.tan(native.roof.pitchDeg * Math.PI / 180)
const ridgeDistanceMm = native.roof.courtInset / 2
const bandHalfWidthMm = (roof.weatherZMm - requiredWeatherFaceMm) / pitch
const outerBandDistanceMm = ridgeDistanceMm - bandHalfWidthMm
const innerBandDistanceMm = ridgeDistanceMm + bandHalfWidthMm
const bandWidthMm = 2 * bandHalfWidthMm
assert.equal(native.roof.ridgeInset, ridgeDistanceMm)
assert.ok(outerBandDistanceMm > 0 && bandHalfWidthMm > 0)
assert.ok(innerBandDistanceMm < native.roof.courtInset && native.roof.courtInset < native.roof.shell / 2)
assert.ok(Math.abs(ringRoofHeightAtDistance(native.roof, outerBandDistanceMm) - requiredWeatherFaceMm) < 1e-8)
assert.ok(Math.abs(ringRoofHeightAtDistance(native.roof, innerBandDistanceMm) - requiredWeatherFaceMm) < 1e-8)

// A square-band disk centre must sit r inside the outer square and at least r outside
// the inner square. The farthest it can get from the inner square is sqrt(2)(width−r),
// at a corner. This also bounds the smaller side of any rectangle in any orientation.
const largestDiskRadiusMm = (2 - Math.SQRT2) * bandWidthMm
const largestDiskDiameterMm = 2 * largestDiskRadiusMm
assert.ok(Math.abs(Math.SQRT2 * (bandWidthMm - largestDiskRadiusMm) - largestDiskRadiusMm) < 1e-8)
assert.ok(native.occupation.personDiameterMm > largestDiskDiameterMm)
assert.ok(Math.min(s.flightWidthMm, arrivalDepthMm) > largestDiskDiameterMm)
const receipt = {
  schema: 'north-corridor-carry-rejection/1', units: 'mm', datum: native.datum,
  provenance: { originatingMain, source: native.source.id, implementationBlobs,
    sourceRevision: result.revisionDigest, north200Comparison: 'project/had/studies/loft-decision/proof.ts',
    north200SensitivityRevision: trial.revisionDigest },
  nominalSource: {
    roof: native.roof, levels: native.levels, fullLoftRoute: result.loft.fullRoute,
    groundToFirstWalkingScreen: result.headroom.walkingScreen,
    bareWeatherPeakMm: roof.weatherZMm, representedUndersidePeakMm: roof.representedUndersideZMm,
    sourceDeckBound: result.loft.roofDeckBound.state,
    scope: 'The roof depth is a vertical reserve. The maximum weather face is an absolute overhead bound for this roof.',
  },
  earlierTrialInputs: {
    deckTrialMm, arrivalDepthMm, earlierArrivalWidthMm, proxyDimensionsMm: earlierProxyDimensionsMm, liftMm: earlierLiftMm,
    uprightWidthDeficitMm: proxyWidthMm - earlierArrivalWidthMm,
    scope: 'Earlier comparison dimensions from the brief. Its measured width is retained as historical evidence and is not regenerated by this nominal-source replay.',
  },
  deckHeightSensitivity: {
    deckTrialMm, state: deckBound.loft.roofDeckBound.state,
    maximumRepresentedWalkingMm: deckBound.loft.maximumHeadroomMm,
    maximumWeatherUprightCarryReserveMm: roof.weatherZMm - deckTrialMm - proxyHeightMm - liftMm,
    groundToFirstPlanAndHeadroomUnchangedInDeckOnlyCheck: true,
  },
  weatherOnlyArrivalBand: {
    scope: 'Whole retained nominal roof at +5675 before any roof depth. An axis-aligned rectangle must stay wholly to one side of the inner square. Any oriented rectangle contains a disk with its smaller side as diameter.',
    requiredWeatherFaceMm, outerBandDistanceMm, innerBandDistanceMm, bandWidthMm,
    axisAlignedRectangleMaximumShortSideMm: bandWidthMm,
    anyOrientationRectangleShortSideUpperBoundMm: largestDiskDiameterMm,
    nativePersonDiameterMm: native.occupation.personDiameterMm,
    nativePersonDiameterDeficitMm: native.occupation.personDiameterMm - largestDiskDiameterMm,
    north200ArrivalDimensionsMm: [s.flightWidthMm, arrivalDepthMm],
    north200ArrivalShortSideDeficitMm: Math.min(s.flightWidthMm, arrivalDepthMm) - largestDiskDiameterMm,
  },
  north200SectionSensitivity: {
    scope: 'Existing NORTH-200 upper geometry under retained nominal roof, with explicitly lowered deck and ceiling for this sensitivity only.',
    nativeLevelDatumRefusal: 'Unsupported stair-route level datums',
    nativeUpperCeilingMm: native.levels.upperCeilingMm, separatelyLoweredUpperCeilingMm: upperCeilingTrialMm,
    minimumWalkMm: walk.minimumWholeRouteHeadroomMm, witness: walk.controllingRoofWitness,
    necessaryLimitAtFixedRoofMm, deckLimitIsNotSufficient: true, ordinaryCombinedScreen: walk.screen,
  },
  superimposedWalks: {
    scope: 'Applies where one level deck directly overlays a retained first-floor walk. Overlap in the selected scheme is unverified.',
    minimumDeckOverFirstFloorWalkMm, maximumDeckForLoftWalkAtRidgeMm,
    gapMm: minimumDeckOverFirstFloorWalkMm - maximumDeckForLoftWalkAtRidgeMm,
    maximumPermissibleVerticalRoofDepthAtRidgeMm: roof.weatherZMm - native.screen.loftHeightMm - minimumDeckOverFirstFloorWalkMm,
  },
  landingTiltComparison: {
    scope: 'Necessary axial projections of a rigid box with the declared 300 mm lift. The ridge fit values are optimistic overhead bounds and do not represent a supported manoeuvre.',
    arrivalDepthMm, tilt,
  },
  selectedCorridor: {
    walkingEstablished: false, supportedCarryEstablished: false,
    fittedRoofStairAndSupport: null,
    nextTest: 'Bind the revised tread and deck footprint, finished roof, rails, guards and support contacts through a continuous arrival transition. Check walking before carrying.',
  },
}

const output = new URL('./carry-screen.json', import.meta.url)
const contents = JSON.stringify(receipt, null, 2) + '\n'
if (process.argv.includes('--write')) await writeFile(output, contents)
else assert.equal(await readFile(output, 'utf8'), contents, 'Carry receipt differs from the current source replay')
console.log(`North corridor carry comparison: ${deckBound.loft.maximumHeadroomMm.toFixed(3)} mm maximum represented walking headroom; supported carrying remains held.`)
