import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint } from '../../core/identity.js'
import type { DrawingSceneV2 } from '../../publication-drawing-v2/model.js'
import type { eastGroundReceiving } from '../../../project/rwt/studies/east-ground-outfall.mjs'
import { screenEastGroundWarningHydraulics } from '../../../project/rwt/studies/east-ground-warning-hydraulics.mjs'
import { assessEastGroundWarningObservation } from '../../../project/rwt/studies/east-ground-warning-observation.mjs'
import { assessEastGroundDownstream } from '../../../project/rwt/studies/east-ground-downstream.mjs'
import { assessEastGroundTerritories } from '../../../project/rwt/studies/east-ground-territories.mjs'
import { assessEastGroundTerritoryAccess } from '../../../project/rwt/studies/east-ground-territory-access.mjs'
import { renderEastGroundWarningScenes } from './east-ground-warning-drawing.js'

const paths = {
  geometry: 'project/rwt/studies/east-ground-warning.json',
  downstreamGeometry: 'project/rwt/studies/east-ground-downstream.json',
  downstreamMethod: 'project/rwt/studies/east-ground-downstream.mjs',
  territoryGeometry: 'project/rwt/studies/east-ground-territories.json',
  territoryMethod: 'project/rwt/studies/east-ground-territories.mjs',
  territoryAccessGeometry: 'project/rwt/studies/east-ground-territory-access.json',
  territoryAccessMethod: 'project/rwt/studies/east-ground-territory-access.mjs',
  had: 'project/had/studies/water-replan.json',
  observation: 'project/rwt/studies/east-ground-warning-observation.json',
  observationMethod: 'project/rwt/studies/east-ground-warning-observation.mjs',
  hydraulicMethod: 'project/rwt/studies/east-ground-warning-hydraulics.mjs',
  drawingMethod: 'compiler/reference-house/current-design/east-ground-warning-drawing.ts',
  warningAdapter: 'compiler/reference-house/current-design/east-ground-warning.ts',
  receivingAdapter: 'compiler/reference-house/current-design/east-ground-receiving.ts',
} as const

const configurations = ['retained', 'archived-raised-break', 'flush-independent-break'] as const
type Configuration = typeof configurations[number]
type Pair = readonly [number, number]
type Point3 = readonly [number, number, number]
type Plan = readonly [number, number, number, number]
type Schedule = ReturnType<typeof eastGroundReceiving> & { basin: Plan }
interface WarningGeometry {
  schema: 'rwt-east-ground-warning-comparison/1'
  datum: string
  archive: string
  highProfileXZMm: readonly Pair[]
  highLaneYRangeMm: Pair
  witnessLipProfileIndex: number
  extendedReach: {
    lengthMm: number
    fallDenominator: number
    adverseClearWidthMm: number
    maximumInletHeadZMm: number
  }
  chamber: { planMm: Plan; rimZMm: number }
  ordinaryLanePlanMm: Plan
  outletClearWidthMm: number
  adverseOutletClearWidthMm: number
  archivedOutletCrestZMm: number
}

interface Settings {
  readonly configuration: Configuration
  readonly chamberWaterZMm: number | null
  readonly downstreamWaterZMm: number | null
  readonly sourceDigest: string
  readonly downstreamFailure?: 'none' | 'high-blocked' | 'low-blocked' | 'shared-obstruction'
  /** Explicit replay of the new geometry; historical configurations remain distinct. */
  readonly independentTerritories?: true
}

interface WarningReference {
  readonly planDigest: string
  readonly bindingDigest: string
  readonly receiving: unknown
  readonly assignedFlowsLps: readonly number[]
  readonly identities: Readonly<Record<string, string>>
  readonly inputs: Readonly<Record<string, string>>
  readonly method: { sourcePath: string; gitBlob: string }
}

type Diagnostic = { portId: string; code: string; message: string }

function admitSettings(input: unknown): Settings {
  if (input === null || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !['configuration', 'chamberWaterZMm', 'downstreamWaterZMm', 'sourceDigest', 'downstreamFailure', 'independentTerritories'].includes(key)) ||
      !['configuration', 'chamberWaterZMm', 'downstreamWaterZMm', 'sourceDigest'].every(key => Object.hasOwn(input, key))) {
    throw new TypeError('East warning requires a configuration, two explicit nullable water levels and a source digest')
  }
  const value = input as Settings
  if (value.downstreamFailure !== undefined && !['none', 'high-blocked', 'low-blocked', 'shared-obstruction'].includes(value.downstreamFailure)) {
    throw new TypeError('Unknown east downstream failure case')
  }
  if (!configurations.includes(value.configuration) ||
      [value.chamberWaterZMm, value.downstreamWaterZMm].some(z => z !== null && !Number.isFinite(z))) {
    throw new TypeError('East warning requires a known configuration and finite water levels or explicit null')
  }
  if (typeof value.sourceDigest !== 'string' || !/^[a-f0-9]{64}$/.test(value.sourceDigest)) {
    throw new TypeError('The east warning source digest must be a SHA-256 identity')
  }
  if (value.independentTerritories !== undefined && (value.independentTerritories !== true || value.configuration !== 'flush-independent-break')) {
    throw new TypeError('Independent receiving territories require the flush comparison and explicit true')
  }
  if (value.configuration === 'retained' && [value.chamberWaterZMm, value.downstreamWaterZMm].some(z => z !== null)) {
    throw new TypeError('The retained receiver has no authored warning chamber or separate terminal levels')
  }
  return value
}

function sourceBytes(path: string) {
  const bytes = readFileSync(new URL('../../../' + path, import.meta.url))
  return { bytes, blob: createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex') }
}

export function bindEastGroundWarningSources(reference: WarningReference) {
  const binding = Object.fromEntries(Object.values(paths).map(path => [path, sourceBytes(path)]))
  if (binding[paths.had].blob !== reference.identities[paths.had]) {
    throw new Error('The east warning assessment differs from the bound current HAD source')
  }
  const inputs = {
    ...reference.inputs,
    [reference.method.sourcePath]: reference.method.gitBlob,
    ...Object.fromEntries(Object.entries(binding).map(([path, value]) => [path, value.blob])),
  }
  const sourceDigest = sha256SemanticFingerprint({ planDigest: reference.planDigest, bindingDigest: reference.bindingDigest, inputs })
  return { binding, inputs, sourceDigest }
}

function comparisonGeometry(source: WarningGeometry, schedule: Schedule, configuration: Configuration) {
  if (configuration === 'retained') return null
  const [startX, startBedZMm] = source.highProfileXZMm.at(-1)!
  const [firstX] = source.highProfileXZMm[0]
  const [southY, northY] = source.highLaneYRangeMm
  const reach = source.extendedReach
  const endX = startX + reach.lengthMm
  const endBedZMm = startBedZMm - reach.lengthMm / reach.fallDenominator
  const [chamberX, chamberY, chamberLength, chamberWidth] = source.chamber.planMm
  const [ordinaryX, ordinaryY, ordinaryLength, ordinaryWidth] = source.ordinaryLanePlanMm
  const [lipX, lipZ] = source.highProfileXZMm[source.witnessLipProfileIndex]
  if (source.schema !== 'rwt-east-ground-warning-comparison/1' ||
      schedule.start !== firstX ||
      schedule.high[0] !== southY || northY > schedule.high[1] || northY <= southY ||
      endX !== chamberX || southY < chamberY || northY > chamberY + chamberWidth ||
      ordinaryX !== startX || ordinaryX + ordinaryLength !== chamberX + chamberLength ||
      ordinaryY !== schedule.low[0] || ordinaryY + ordinaryWidth !== schedule.low[1] ||
      chamberY + chamberWidth >= ordinaryY || source.outletClearWidthMm > northY - southY ||
      source.adverseOutletClearWidthMm > source.outletClearWidthMm ||
      reach.adverseClearWidthMm > northY - southY) {
    throw new Error('The warning comparison no longer joins the bound receiving and ordinary lanes')
  }

  const flush = configuration === 'flush-independent-break'
  const outletX = chamberX + chamberLength
  const terminalEdgeXyMm: readonly [Pair, Pair] | null = flush
    ? [[outletX, southY], [outletX, southY + source.outletClearWidthMm]] : null
  return {
    highProfileXZMm: source.highProfileXZMm,
    highLaneYMm: source.highLaneYRangeMm,
    channelEndBedZMm: endBedZMm,
    channelPlanMm: [startX, southY, reach.lengthMm, northY - southY] as const,
    chamberPlanMm: source.chamber.planMm,
    chamberRimZMm: source.chamber.rimZMm,
    ordinaryLanePlanMm: source.ordinaryLanePlanMm,
    outletCrestZMm: flush ? endBedZMm : source.archivedOutletCrestZMm,
    outletClearWidthMm: source.outletClearWidthMm,
    outletXMm: terminalEdgeXyMm?.[0][0] ?? null,
    terminalEdgeXyMm,
    targetSegmentXYZMm: [[lipX, southY, lipZ], [lipX, northY, lipZ]] as const satisfies readonly [Point3, Point3],
    reach: { startBedZMm, endBedZMm, lengthMm: reach.lengthMm, clearWidthMm: reach.adverseClearWidthMm,
      maximumInletHeadZMm: reach.maximumInletHeadZMm },
    adverseOutletClearWidthMm: source.adverseOutletClearWidthMm,
  }
}

function warningDiagnostic(code: string, message: string): Diagnostic {
  return { portId: 'east-receiver-warning', code, message }
}

const holdDiagnostics = [
  warningDiagnostic('EAST_WARNING_DESTINATION_UNBOUND', 'The ordinary and emergency exits require separately bounded site terrain and terminal tailwater.'),
  warningDiagnostic('EAST_WARNING_FIRST_HARM_UNQUALIFIED', 'No source qualifies the first connected harmful opening and threshold.'),
  warningDiagnostic('EAST_WARNING_SIGNAL_UNQUALIFIED', 'A visible wet-flow signal before harm has not been qualified.'),
] as const

export function runEastGroundWarning(input: unknown, schedule: Schedule, reference: WarningReference) {
  const { receiving, assignedFlowsLps } = reference
  const settings = admitSettings(input)
  const { binding, inputs, sourceDigest } = bindEastGroundWarningSources(reference)
  if (settings.sourceDigest !== sourceDigest) {
    throw new Error('Stale east ground warning source binding; explicitly read and review a refreshed case')
  }
  // The high endpoint has its own declared head cap, independent of native low-lane tailwater.
  const source = JSON.parse(binding[paths.geometry].bytes.toString('utf8')) as WarningGeometry
  const candidate = comparisonGeometry(source, schedule, settings.configuration)
  const had = JSON.parse(binding[paths.had].bytes.toString('utf8')) as { renewal: { servicePlatformRegions: readonly Plan[] } }
  const observation = assessEastGroundWarningObservation({
    had,
    receiving,
    candidate: candidate ? JSON.parse(binding[paths.observation].bytes.toString('utf8')) : null,
    targetSegmentXYZMm: candidate?.targetSegmentXYZMm ?? null,
  })
  const hydraulics = candidate && screenEastGroundWarningHydraulics({
    flowsLps: assignedFlowsLps,
    reach: candidate.reach,
    outlet: { crestZMm: candidate.outletCrestZMm, clearWidthMm: candidate.adverseOutletClearWidthMm },
    chamberStageZMm: settings.chamberWaterZMm,
    terminalTailwaterZMm: settings.downstreamWaterZMm,
  })
  const mouths = candidate?.outletXMm != null ? {
      high: { xMm: candidate.outletXMm, yRangeMm: [candidate.terminalEdgeXyMm![0][1], candidate.terminalEdgeXyMm![1][1]] as const,
        freeDischargeStageUpperExclusiveZMm: hydraulics ? hydraulics.terminalTailwaterUpperZMm : null },
      low: { xMm: candidate.ordinaryLanePlanMm[0] + candidate.ordinaryLanePlanMm[2],
        yRangeMm: [candidate.ordinaryLanePlanMm[1], candidate.ordinaryLanePlanMm[1] + candidate.ordinaryLanePlanMm[3]] as const,
        freeDischargeStageUpperExclusiveZMm: null },
    } : null
  const downstream = assessEastGroundDownstream({
    expectedDatum: source.datum,
    source: JSON.parse(binding[paths.downstreamGeometry].bytes.toString('utf8')),
    mouths,
    failure: settings.downstreamFailure,
  })
  const territoryComparison = settings.independentTerritories && candidate && mouths ? assessEastGroundTerritories({
    source: JSON.parse(binding[paths.territoryGeometry].bytes.toString('utf8')),
    candidate, schedule, flowsLps: assignedFlowsLps,
    // The declared native tail is already checked against its source cap;
    // a lower saved level tightens this continuation screen.
    nativeLowCapZMm: schedule.tail,
    chamberWaterZMm: settings.chamberWaterZMm, downstreamWaterZMm: settings.downstreamWaterZMm,
    failure: settings.downstreamFailure ?? 'none', expectedDatum: source.datum,
    // Bind the actual native receiving source and occupied HAD opening inventory,
    // not a nominated numerical sill or invented site terminal. Only the
    // authored mark/tolerance enters the first-harm comparison.
    receiving, had, witnessSource: JSON.parse(binding[paths.territoryAccessGeometry].bytes.toString('utf8')),
  }) : null
  const revisedHigh = territoryComparison?.hydraulics?.high
  const revisedLow = territoryComparison?.hydraulics?.low
  const highLimits = revisedHigh && revisedHigh.maximumChamberStageExclusiveZMm !== null &&
    revisedHigh.maximumChamberStageExclusiveZMm > revisedHigh.minimumChamberStageExclusiveZMm
    ? [revisedHigh.minimumChamberStageExclusiveZMm, revisedHigh.maximumChamberStageExclusiveZMm] as const : null
  const territoryAccess = territoryComparison && mouths ? assessEastGroundTerritoryAccess({
    source: JSON.parse(binding[paths.territoryAccessGeometry].bytes.toString('utf8')),
    observation: JSON.parse(binding[paths.observation].bytes.toString('utf8')),
    warning: source, mouths, had,
    localTerritories: territoryComparison.local,
    lowBreak: revisedLow?.breakBay ?? null, lowProfileXZMm: revisedLow?.profileXZMm ?? null,
    receivingSurvey: territoryComparison.survey,
    highStageLimitsExclusiveZMm: highLimits,
    lowTerminalBedZMm: revisedLow?.profileXZMm.at(-1)?.[1] ?? null,
    highTerminalBedZMm: revisedHigh?.profileXZMm.at(-1)?.[1] ?? null,
  }) : null
  const geometry = observation.geometry
  const failedObservation = observation.approach.status === 'blocked-or-unsupported' ||
    (!settings.independentTerritories && (observation.optical.status === 'occluded' ||
      (geometry?.normalSeparationMm != null && geometry.normalSeparationMm <= 0)))
  const rimReserveMm = candidate && settings.chamberWaterZMm !== null
    ? candidate.chamberRimZMm - settings.chamberWaterZMm : null
  const overtopsRim = rimReserveMm !== null && rimReserveMm <= 0
  const status = !candidate || (!settings.independentTerritories && hydraulics?.status === 'rejected-declared-screen') || failedObservation || overtopsRim || downstream.status === 'rejected'
    || territoryComparison?.status === 'rejected' || territoryAccess?.status === 'rejected'
    ? 'rejected' as const : 'withheld' as const
  const diagnostics = [
    ...holdDiagnostics,
    ...(territoryComparison?.failures ?? []).map(code => warningDiagnostic(code, 'Independent receiving territory comparison rejects the declared condition.')),
    ...(territoryComparison?.holds ?? []).map(code => warningDiagnostic(code, 'Independent receiving territory has an unresolved site or physical boundary.')),
    ...(territoryAccess?.failures ?? []).map(code => warningDiagnostic(code, 'Independent territory dry-access comparison rejects the declared condition.')),
    ...(territoryAccess?.holds ?? []).map(code => warningDiagnostic(code, 'Independent territory access remains conditional upon physical or surveyed evidence.')),
    ...downstream.failures.map(code => warningDiagnostic(code, 'The source-bound downstream receiving comparison rejects this failure case.')),
    ...downstream.holds.map(code => warningDiagnostic(code, 'Downstream receiving geometry or evidence is missing; independence, warning and escape remain withheld.')),
    ...(!candidate ? [warningDiagnostic('EAST_WARNING_RETAINED_NO_WITNESS', 'The retained under-deck outlets have no authored visible warning or dry standing position.')] : []),
    ...(overtopsRim ? [warningDiagnostic('EAST_WARNING_CHAMBER_RIM_REACHED',
      'The chamber stage reaches its comparison rim. Retained water and directed discharge are withdrawn.')] : []),
    ...(settings.independentTerritories ? [] : hydraulics?.failures ?? []).map(code => warningDiagnostic(code, 'The declared east warning hydraulic comparison fails this bound.')),
    ...(settings.independentTerritories ? [] : hydraulics?.holds ?? []).map(code => warningDiagnostic(code, 'The east warning hydraulic comparison requires an explicit level.')),
    ...observation.diagnostics.map(message => warningDiagnostic('EAST_WARNING_OCCUPIED_OBSERVATION', settings.independentTerritories ? `Retained upstream observation comparison: ${message}` : message)),
  ]
  const drawings = renderEastGroundWarningScenes({
    schedule,
    basinPlanMm: schedule.basin,
    deckPlanMm: had.renewal.servicePlatformRegions[1],
    portal: { id: observation.portal.id, xMm: observation.portal.planeXMm, finishedYMm: observation.portal.finishedYMm,
      walkingDeckZMm: observation.portal.walkingDeckZMm, sillZMm: observation.portal.sillZMm },
    observation: geometry?.targetSegmentXYZMm ? {
      feetXYZMm: geometry.observerFeetXYZMm, eyeXYZMm: geometry.observerEyeXYZMm,
      approachXYZMm: geometry.approachPathXYZMm, landingPlanMm: geometry.landingPlanMm,
      guard: { xRangeMm: geometry.guard.extentXMm, yMm: geometry.guard.planeYMm, clearSlotXMm: geometry.guard.adverseSlotXMm,
        toeZMm: geometry.guard.toeZMm, railZMm: geometry.guard.topRailZMm },
      targetXYZMm: geometry.targetSegmentXYZMm, status: observation.optical.status, approachStatus: observation.approach.status,
    } : null,
    candidate, hydraulics, status, diagnosticCodes: diagnostics.map(row => row.code),
  })
  const caseDigest = sha256SemanticFingerprint({ sourceDigest, settings, assignedFlowsLps, schedule })
  const bindDrawing = (drawing: DrawingSceneV2): DrawingSceneV2 => ({
    ...drawing, primitives: drawing.primitives.map(row => row.id === 'title'
      ? { ...row, metadata: { ...row.metadata, caseDigest } } : row),
  })
  return {
    schema: 'rwt-east-ground-warning-result/1' as const,
    source: { datum: source.datum, archive: source.archive, inputs, sourceDigest, caseDigest, applicability: 'occupied-source-comparison-only' as const },
    settings, status, diagnostics, hydraulics, observation, candidate, downstream, chamberRimReserveMm: rimReserveMm,
    warningPlanDrawing: bindDrawing(drawings.warningPlanDrawing),
    warningSectionDrawing: bindDrawing(drawings.warningSectionDrawing),
    territoryComparison, territoryAccess,
    warningBeforeHarm: 'withheld' as const,
  }
}
