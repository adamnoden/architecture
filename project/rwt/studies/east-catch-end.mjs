import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const sourcePaths = {
  had: 'project/had/studies/water-replan.json',
  mat: 'project/mat/studies/upper-access-renewal.json',
  rwt: 'project/rwt/studies/selected-receiving-interface.json',
}
const mainReceiverId = 'RWT-EAST-MAIN-BASIN'
const vector = (value, size) => Array.isArray(value) && value.length === size && value.every(Number.isFinite)
const box = (value, dimensions) => vector(value, 2 * dimensions) && value.slice(dimensions).every(n => n > 0)
const gitBlob = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')

export function readCatchEndStudy(file = new URL('./east-catch-end-case.json', import.meta.url)) {
  const study = JSON.parse(readFileSync(file, 'utf8'))
  const sources = Object.fromEntries(Object.entries(sourcePaths).map(([key, path]) => {
    const bytes = readFileSync(new URL('../../../' + path, import.meta.url))
    if (study.sourceBlobs?.[path] !== gitBlob(bytes)) {
      throw new Error(`Missing or stale east catch source binding: ${path}`)
    }
    return [key, JSON.parse(bytes)]
  }))
  return { study, sources }
}

export function compareCatchEnd(study, { had, mat, rwt }) {
  const { transition, chamber, comparisonAllowanceMm: allowance } = study
  const { inlet, outlet, pipeOD, pipeWall } = had.renewal.maintenanceCatchDrain
  const capture = mat.preferredJoint.capture
  const { pipeStartX, pipeCentreY, pipeInvertStart, pipeEnd, receivingWaterMaximum } = capture
  const east = rwt.east
  const chute = east.terminal
  const [inletX, centreY, inletZ] = inlet
  const [endX, endY, endZ] = outlet
  if (centreY !== endY || centreY !== chute.farLip[1] ||
      pipeStartX !== inletX || pipeCentreY !== centreY || pipeInvertStart !== inletZ ||
      pipeEnd[0] !== endX || pipeEnd[1] !== endZ || pipeOD !== capture.pipeOD || pipeWall !== capture.pipeWall ||
      endX <= inletX || endZ >= inletZ ||
      chute.bed.length !== 2 || chute.bed[0][0] >= chute.bed[1][0]) {
    throw new RangeError('Expected the coincident, straight falling HAD/MAT catch and the two-point east chute control')
  }
  if (study.schema !== 'rwt-east-catch-end-case/1' ||
      !box(transition?.envelopeXYZUVW, 3) || !vector(transition.outletXYZ, 3) ||
      !Number.isFinite(transition.socketX) || !box(chamber?.outerXYWH, 2) ||
      ![chamber.wallThicknessMm, chamber.rimZMm, chamber.maximumLocalWaterZMm, allowance].every(Number.isFinite) ||
      chamber.wallThicknessMm <= 0 || allowance < 0 ||
      (chamber.destination !== null && (typeof chamber.destination !== 'string' ||
        chamber.destination !== chamber.destination.trim() ||
        !/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(chamber.destination)))) {
    throw new TypeError('Expected finite end and chamber geometry, a declared allowance and a destination ID or null')
  }

  const [outX, outY, outZ] = transition.outletXYZ
  const [fitX, fitY, fitZ, fitWidth, fitDepth, fitHeight] = transition.envelopeXYZUVW
  const { socketX } = transition
  const [pitX, pitY, pitWidth, pitDepth] = chamber.outerXYWH
  const { wallThicknessMm: wall, rimZMm, maximumLocalWaterZMm } = chamber
  const [railSouth, railNorth] = chute.support.railInnerFacesY
  const faultWater = east.blockedOutletSpill.maximumFaultedReceiverWater
  const radius = pipeOD / 2
  const pipeSlope = (endZ - inletZ) / (endX - inletX)
  const invertAt = x => inletZ + (x - inletX) * pipeSlope
  const socketInvert = invertAt(socketX)
  if (socketX <= inletX || socketX >= endX || outX <= socketX || outZ >= socketInvert || fitZ !== outZ ||
      socketX < fitX || socketX > fitX + fitWidth || outX - radius < fitX || outX + radius > fitX + fitWidth ||
      centreY - radius < fitY || centreY + radius > fitY + fitDepth ||
      outY - radius < fitY || outY + radius > fitY + fitDepth ||
      socketInvert - pipeWall < fitZ || socketInvert + pipeOD - pipeWall > fitZ + fitHeight ||
      2 * wall >= Math.min(pitWidth, pitDepth) || maximumLocalWaterZMm >= rimZMm) {
    throw new RangeError('The transition bounding box must contain both end reservations and fall to a clear chamber')
  }

  const [[chuteStartX, chuteStartZ], [chuteEndX, chuteEndZ]] = chute.bed
  const chuteSlope = (chuteEndZ - chuteStartZ) / (chuteEndX - chuteStartX)
  const wallContactsX = [pipeOD - pipeWall, pipeOD - 2 * pipeWall, 0, -pipeWall]
    .map(offset => chuteStartX + (invertAt(chuteStartX) + offset - chuteStartZ) / (chuteSlope - pipeSlope))
    .filter(x => x >= Math.max(chuteStartX, inletX) && x <= Math.min(chuteEndX, endX))
  const chamberInner = [pitX + wall, pitY + wall, pitX + pitWidth - wall, pitY + pitDepth - wall]
  const margins = {
    fittingToChutePlanMm: chute.grossPlan[0] - (fitX + fitWidth),
    chamberToChutePlanMm: chute.grossPlan[0] - (pitX + pitWidth),
    chamberToMainBasinPlanMm: east.receiverBounds[0] - (pitX + pitWidth),
    fittingBetweenSourceRailFacesMm: Math.min(fitY - railSouth, railNorth - fitY - fitDepth),
    mouthInsideChamberMm: Math.min(outX - radius - chamberInner[0], outY - radius - chamberInner[1],
      chamberInner[2] - outX - radius, chamberInner[3] - outY - radius),
    externalFaultToRimMm: rimZMm - faultWater,
    rimBelowMouthMm: outZ - rimZMm,
  }
  const previousAirGapMm = endZ - receivingWaterMaximum
  const declaredAirGapMm = outZ - maximumLocalWaterZMm
  const sameDestination = chamber.destination === mainReceiverId
  const sharedPoolExceedsReceivingLimitMm = faultWater - receivingWaterMaximum
  const adverse = Object.entries(margins).filter(([, margin]) => margin <= allowance).map(([name]) => name)
  if (declaredAirGapMm - allowance < previousAirGapMm) adverse.push('reduced-air-gap')
  if (sameDestination) adverse.push('shared-east-main-basin-destination')

  return {
    status: adverse.length ? 'rejected-declared-comparison'
      : 'local-geometry-clears-downstream-operation-withheld',
    adverse,
    existing: { wallContactsX, previousAirGapMm, mainReceiverId, faultWater,
      sharedPoolExceedsReceivingLimitMm },
    proposal: { socketInvert, straightRunRemovedMm: endX - socketX,
      outletXYZ: transition.outletXYZ, chamberInner, margins,
      allowance, declaredAirGapMm, remainingAirGapMm: declaredAirGapMm - allowance,
      ifSharedPoolExceedsProposedLimitMm: faultWater - maximumLocalWaterZMm,
      destination: chamber.destination, clearIndependentContinuationProved: false,
      blockedLocalChamberOperationAllowed: false, physicalOperationProved: false,
      qualifiedFirstHarmZMm: null },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { study, sources } = readCatchEndStudy(process.argv[2])
  console.log(JSON.stringify(compareCatchEnd(study, sources), null, 2))
}
