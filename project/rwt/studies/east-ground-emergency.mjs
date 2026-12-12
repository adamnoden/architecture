import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { eastGround, lane } from './east-ground-outfall.mjs'
import { evaluateEastGroundObservation, observationGeometry } from
  '../../../compiler/reference-house/current-design/east-ground-observation.ts'

const datum = 'occupied-HAD-ground-FFL-Z0'
const read = path => readFileSync(new URL(path, import.meta.url))
const json = path => JSON.parse(read(path))
const blob = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const rectangle = value => Array.isArray(value) && value.length === 4 &&
  value.every(Number.isFinite) && value[2] > 0 && value[3] > 0
const continuation = (ids, start) => Array.isArray(ids) && ids.length > 1 && ids[0] === start &&
  new Set(ids).size === ids.length && ids.every(id => typeof id === 'string' &&
    id === id.trim() && /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(id))

export function firstHarmAssessment(evidence) {
  const unresolved = reason => ({ status: 'unassessed', actualFirstHarmZMm: null, reason })
  if (evidence === null || evidence === undefined) return unresolved('actual-cut-and-flood-connection-absent')
  if (evidence.datum !== datum) return unresolved('occupied-ground-ffl-basis-absent-or-incompatible')
  if (!Array.isArray(evidence.sillXYZMm) || evidence.sillXYZMm.length !== 3 || !evidence.sillXYZMm.every(Number.isFinite)) {
    return unresolved('sill-or-susceptible-entry-xyz-absent')
  }
  if (!evidence.connectedFloodPath || !Number.isFinite(evidence.adverseToleranceMm)) {
    return unresolved('connected-flood-path-or-tolerance-absent')
  }
  return unresolved('no-admitted-source-for-actual-harm')
}

export function readEmergencyStudy() {
  const study = json('./east-ground-emergency-case.json')
  const bytes = read('./east-ground-observation.json')
  const observation = JSON.parse(bytes)
  const method = read('../../../compiler/reference-house/current-design/east-ground-observation.ts')
  if (study.schema !== 'rwt-east-ground-emergency-study/1' ||
      blob(bytes) !== study.observationSource.inputBlob || blob(method) !== study.observationSource.methodBlob ||
      observation.sources.some(source => blob(read('../../../' + source.path)) !== source.blob)) {
    throw new Error('Missing or stale archived observation and occupied source bindings')
  }
  const receiving = json('./selected-receiving-interface.json')
  if (receiving.qualifiedFirstHarm !== null) throw new Error('Actual harm requires a newly reviewed source and connection')
  return { study, observation, ground: eastGround(),
    had: json('../../had/studies/water-replan.json') }
}

export function compareEmergencyGround({ study, observation, ground, had }, options = {}) {
  const { wet, crew } = ground
  const g = study.highChannel
  const basin = study.highOpenBasin
  if (![g?.planMm, basin?.planMm, study.ordinaryLaneReservationMm, study.drySideBenchReservationMm].every(rectangle) ||
      ![g.fallDenominator, g.maximumFarWaterZMm, basin.rimZMm, basin.outletCrestZMm, basin.outletClearWidthMm,
        basin.maximumDownstreamWaterZMm, study.combinedPlanAllowanceMm].every(Number.isFinite) ||
      g.fallDenominator <= 0 || basin.outletClearWidthMm <= 0 || study.combinedPlanAllowanceMm < 0) {
    throw new TypeError('The open receiving study requires complete finite geometry, outlet and tailwater')
  }
  const [gx, gy, gl, gw] = g.planMm
  const [bx, by, bl, bw] = basin.planMm
  const [lx, ly, ll, lw] = study.ordinaryLaneReservationMm
  const [sx, sy, sl, sw] = study.drySideBenchReservationMm
  const tolerance = study.combinedPlanAllowanceMm
  const archived = observation.candidate.settledBoundary
  const firstHarm = firstHarmAssessment(Object.hasOwn(options, 'firstHarmEvidence')
    ? options.firstHarmEvidence : study.actualFirstHarmEvidence)
  if (gx !== archived.planeX || gy !== archived.clearY[0] || gy + gw !== archived.clearY[1] ||
      gx + gl !== bx || lx !== gx || lx + ll !== bx + bl || ly !== wet.low[0] || ly + lw !== wet.low[1]) {
    throw new RangeError('The proposed receivers must join the bound high endpoint and distinct ordinary lane')
  }
  const normal = options.normalContinuationIds ?? study.normalContinuationIds
  const emergency = options.emergencyContinuationIds ?? study.emergencyContinuationIds
  if (!continuation(normal, 'RWT-ORDINARY-LOW-LANE') || !continuation(emergency, 'RWT-ARCHIVED-HIGH-ENDPOINT')) {
    throw new TypeError('Expected both declared continuation chains, with canonical IDs and their source lanes')
  }
  const water = options.farWaterZMm ?? g.maximumFarWaterZMm
  const width = options.clearWidthMm ?? gw / 2
  if (!Number.isFinite(water) || !Number.isFinite(width) || width <= 0 || width > gw) {
    throw new RangeError('Expected a finite declared water level and a positive clear channel width within the proposal')
  }
  const flows = wet.flows.map(row => row.flowLps)
  const choice = { caseId: observation.candidate.id, ...options.observation }
  if (choice.caseId !== observation.candidate.id) throw new RangeError('The study is bound to the archived raised observation case')
  const geometry = observationGeometry(observation, choice, wet.crest, wet.tail, flows)
  const seen = evaluateEastGroundObservation(geometry, choice)
  const support = observation.candidate.supportReservations
  const [pierX, pierY] = support.pierCentresXY.find(([x, y]) => x === gx && y < gy)
  const [pierWidth, pierDepth] = support.pierPlanSize
  const endBed = archived.bedZ - gl / g.fallDenominator
  const margins = {
    inletSideMm: Math.min(gy - by, by + bw - gy - gw) - tolerance,
    highBasinToOrdinaryMm: ly - by - bw - tolerance,
    channelToPierMm: gy - pierY - pierDepth / 2 - tolerance,
    highBasinRimMm: basin.rimZMm - water,
    highBasinToStaffStairMm: crew.stairY[0] - (by + bw),
    benchBeyondPierMm: sx - pierX - pierWidth / 2 - tolerance,
    benchToChannelMm: gy - sy - sw - tolerance,
    benchToBasinMm: bx - sx - sl - tolerance,
  }
  const rows = flows.map(flowLps => {
    const result = lane(flowLps, width, archived.bedZ, endBed, water, gl)
    const outletCriticalDepthMm = 1000 * Math.cbrt((flowLps / (basin.outletClearWidthMm / 2)) ** 2 / 9.81)
    const unSubmergedOutletRequiredHeadMm = basin.outletCrestZMm + 5 + 2 * outletCriticalDepthMm
    return { flowLps, width, water, requiredHeadMm: result.requiredHead,
      archivedBoundaryHeadReserveMm: archived.maximumWaterZ - result.requiredHead,
      unSubmergedOutletRequiredHeadMm, outletReserveMm: water - unSubmergedOutletRequiredHeadMm }
  })
  const failures = [
    ...(emergency.some(id => normal.includes(id)) ? ['shared-downstream-continuation'] : []),
    ...Object.entries(margins).filter(([, mm]) => mm <= 0).map(([name]) => name),
    ...(rows.some(row => row.archivedBoundaryHeadReserveMm <= 0) ? ['higher-tailwater-consumes-high-channel-head'] : []),
    ...(rows.some(row => row.outletReserveMm <= 0) || basin.maximumDownstreamWaterZMm >= basin.outletCrestZMm - 5
      ? ['declared-outlet-cannot-hold-stage-with-free-control'] : []),
    ...(seen.status !== 'within-declared-geometry-only-warning-withheld' ? ['unsafe-or-occluded-observation'] : []),
    ...(seen.warning.hypotheticalThreshold?.status.startsWith('rejected') ? ['hypothetical-connected-opening-first'] : []),
  ]
  return { status: failures.length ? 'rejected-declared-comparison' : 'unassessed',
    failures, archive: study.observationSource, datum, margins, rows,
    localGeometry: { channelStartXZMm: [gx, archived.bedZ], channelEndXZMm: [bx, endBed], highBasinPlanMm: basin.planMm },
    observation: { optical: seen.optical.status, approach: seen.approach.status,
      normalWaterSeparation: seen.warning.declaredLocalNormalWaterComparison, hypotheticalThreshold: seen.warning.hypotheticalThreshold },
    firstHarm, portalInterface: {
      source: 'project/had/studies/water-replan.json#/model/outerServiceArch',
      id: had.model.outerServiceArch.sourceOpening, eastPlaneXMm: had.model.shell,
      finishedYMm: had.model.outerServiceArch.finishedY, walkingDeckZMm: had.renewal.operatorDeckZ,
      sillZMm: null, firstHarmThresholdToleranceMm: null, connectedFloodPath: null },
    actualSiteDestinationIndependence: 'unassessed', actualNormalState: 'unassessed', actualBlockedState: 'unassessed',
    warningBeforeHarm: 'unassessed', qualifiedFirstHarm: null,
    wholeRouteAdmission: 'withheld' }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(compareEmergencyGround(readEmergencyStudy()), null, 2))
}
