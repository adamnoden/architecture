import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { segmentBoxDistance, segmentDistance } from './service-interface-geometry.mjs'

const vector = (value, size) => Array.isArray(value) && value.length === size && value.every(Number.isFinite)
const atGround = p => [...p, 0]

export function readGuardedRestStudy() {
  return JSON.parse(readFileSync(new URL('./plant-guarded-rest-case.json', import.meta.url), 'utf8'))
}

export function compareGuardedRest(review, study) {
  if (review?.schema !== 'had-plant-exchange-review/1' || review.datum !== 'occupied-ground-FFL' ||
      review.completeOperationDemonstrated !== false || typeof review.sourceDigest !== 'string') {
    throw new TypeError('The fitted east-deck study needs the ordinary occupied-FFL Plant exchange review')
  }
  const { eastRestExtensionMm: extension, clearGateYMm, southLeafWidthMm,
    westGuardAndGateBandsMm, outsideRetreatPathMm } = study
  if (study.schema !== 'had-plant-guarded-rest-case/1' ||
      !Number.isFinite(extension) || extension < 0 || !vector(clearGateYMm, 2) ||
      !Number.isFinite(southLeafWidthMm) || !vector(westGuardAndGateBandsMm, 3) ||
      westGuardAndGateBandsMm.some(n => n <= 0) || !Array.isArray(outsideRetreatPathMm) ||
      outsideRetreatPathMm.length !== 2 || !outsideRetreatPathMm.every(p => vector(p, 2))) {
    throw new TypeError('Expected a non-negative rest extension, gate bands and interval, split and two retreat points')
  }

  const { deckPlanMm: [west, south, width, depth], guardMm, openingYMm } = review.geometry
  const [fixedGuardDepth, separation, gateDepth] = westGuardAndGateBandsMm
  const gateX = west + fixedGuardDepth + separation
  const [gateLow, gateHigh] = clearGateYMm
  const northLeafWidthMm = gateHigh - gateLow - southLeafWidthMm
  const east = west + width
  const north = south + depth
  const { settingEachMm: setting, requiredClearanceMm: required } = review
  const operatorRadiusMm = review.throat.operatorWidthComparisonMm / 2
  if (southLeafWidthMm <= 0 || northLeafWidthMm <= 0 || gateLow < openingYMm[0] || gateHigh > openingYMm[1]) {
    throw new RangeError('Expected two nonzero gate leaves within the fitted opening projection')
  }

  const leafPark = [
    [gateX, gateLow - southLeafWidthMm, -1, gateDepth, southLeafWidthMm, 2],
    [gateX, gateHigh, -1, gateDepth, northLeafWidthMm, 2],
  ]
  const fixedGuards = [
    [west, south + guardMm, -1, fixedGuardDepth, gateLow - south - guardMm, 2],
    [west, gateHigh, -1, fixedGuardDepth, north - guardMm - gateHigh, 2],
  ]
  const southPocketReserveMm = leafPark[0][1] - (south + guardMm)
  const northPocketReserveMm = north - guardMm - (leafPark[1][1] + northLeafWidthMm)
  const leafToFixedGuardAfterSettingMm = separation - 2 * setting
  // The union covers the full stroke of both translating rectangular leaves.
  const gateMotion = [gateX, leafPark[0][1], -1, gateDepth,
    leafPark[1][1] + northLeafWidthMm - leafPark[0][1], 2]
  const [retreatStart, retreatEnd] = outsideRetreatPathMm
  const retreatBounds = {
    west: Math.min(retreatStart[0], retreatEnd[0]) - west,
    east: east - guardMm - Math.max(retreatStart[0], retreatEnd[0]),
    south: Math.min(retreatStart[1], retreatEnd[1]) - south - guardMm,
    north: north - guardMm - Math.max(retreatStart[1], retreatEnd[1]),
    movingLeaves: segmentBoxDistance(atGround(retreatStart), atGround(retreatEnd), gateMotion) - setting,
  }
  const retreatMinimumMm = Math.min(...Object.values(retreatBounds)) - operatorRadiusMm - setting
  const loads = review.loads.map(load => {
    const { pathMm, radiusMm } = load.profile
    const [restX, restY] = pathMm.at(-1)
    const lastApproach = pathMm.at(-2)
    const rest = [restX + extension, restY]
    if (lastApproach[1] !== restY || lastApproach[0] >= west || restX <= west + guardMm) {
      throw new RangeError('Expected the existing east-going approach through the west deck edge')
    }
    const approachToRest = [atGround(lastApproach), atGround(rest)]
    const restRelativeToHinge = [rest[0] - gateX, rest[1] - gateLow]
    const hingedGateCrossesRestCentre = restRelativeToHinge.every(n => n > 0) &&
      Math.hypot(...restRelativeToHinge) < gateHigh - gateLow
    const fullPath = [...pathMm.slice(0, -1), rest]
    const humanCargoMinimumMm = Math.min(...fullPath.slice(1).map((end, index) =>
      segmentDistance(atGround(fullPath[index]), atGround(end), atGround(retreatStart), atGround(retreatEnd)))) -
      radiusMm - operatorRadiusMm - 2 * setting
    const afterSettingMm = {
      openGatePass: Math.min(...[...leafPark, ...fixedGuards]
        .map(leaf => segmentBoxDistance(...approachToRest, leaf))) - radiusMm - setting,
      gateMovesAtInteriorHold: segmentBoxDistance(atGround(lastApproach), atGround(lastApproach), gateMotion) - radiusMm - setting,
      gateMovesAtNewRest: segmentBoxDistance(atGround(rest), atGround(rest), gateMotion) - radiusMm - setting,
      restEastEdge: east - guardMm - rest[0] - radiusMm - setting,
      restSouthEdge: rest[1] - south - guardMm - radiusMm - setting,
      restNorthEdge: north - guardMm - rest[1] - radiusMm - setting,
      cargoClearOfRetreat: humanCargoMinimumMm,
    }
    const extensionToKnownObjectsMm = Math.min(...review.geometry.objects.map(({ boxMm }) =>
      segmentBoxDistance(atGround([restX, restY]), atGround(rest),
        [boxMm[0], boxMm[1], -1, boxMm[3], boxMm[4], 2]))) - radiusMm - setting
    const failures = Object.entries({ ...afterSettingMm, extensionToKnownObjectsMm })
      .filter(([, margin]) => margin < required).map(([id]) => id)
    return { id: load.id, rest, afterSettingMm, extensionToKnownObjectsMm,
      oldWestGuardClearanceMm: restX - west - guardMm - radiusMm - setting,
      hingedGateCrossesRestCentre, failures, inheritedCargoFailures: load.failures }
  })
  const geometryClears = Math.min(southPocketReserveMm, northPocketReserveMm) > setting &&
    leafToFixedGuardAfterSettingMm > 0 && retreatMinimumMm >= required &&
    loads.every(load => !load.failures.length && !load.inheritedCargoFailures.length)
  return { sourceDigest: review.sourceDigest,
    status: geometryClears ? 'declared-gate-and-rest-geometry-clears-operation-withheld' : 'unfit-declared-gate-or-rest',
    guardMm, required, southPocketReserveMm, northPocketReserveMm, leafToFixedGuardAfterSettingMm, retreatMinimumMm, loads,
    supportedTransfer: 'unproved-native-restraint-wheel-bearing-and-exterior-receiver',
    drainState: 'unproved-factory-low-point-air-admission-isolation-and-residual-capture',
    operationalPermission: false }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { readEngineeringDocument, compileEngineeringDocument } =
    await import('../../../compiler/reference-house/current-design/engineering-document.ts')
  const { readGeorgianDesignSnapshot } = await import('../../../compiler/reference-house/current-design/georgian-source.ts')
  const { readCurrentDesignResolution } = await import('../../../compiler/reference-house/current-design/resolve.ts')
  const { readInletSourceEnvelopeCase } = await import('../../../compiler/reference-house/current-design/inlet-source-envelope.ts')
  const base = await readEngineeringDocument(readGeorgianDesignSnapshot())
  const inlet = readInletSourceEnvelopeCase(readCurrentDesignResolution()).sourceEnvelope
  const document = { ...base, stages: { roofPitch: base.stages.roofPitch,
    inletSourceEnvelope: { ...inlet.settings, splitPlantRoom: inlet.splitPlantRoom } } }
  const result = await compileEngineeringDocument(document)
  console.log(JSON.stringify(compareGuardedRest(result.engineering.plantExchangeReview, readGuardedRestStudy()), null, 2))
}
