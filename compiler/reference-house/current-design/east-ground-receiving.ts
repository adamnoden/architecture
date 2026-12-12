import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { eastGroundReceiving, type EastGroundReceivingReference } from '../../../project/rwt/studies/east-ground-outfall.mjs'
import { readCurrentCourtIntake } from '../../../project/rwt/studies/selected-water-event.mjs'
import { sha256SemanticFingerprint } from '../../core/identity.js'
import type { DrawingSceneV2 } from '../../publication-drawing-v2/model.js'
import type { CurrentDesignResolution } from './resolve.js'
import { admitObservationChoice, evaluateEastGroundObservation, observationGeometry, knownGroundInterfaces, type ObservationSource, type KnownGroundInterfaceInput } from './east-ground-observation.js'
import { receivingObservationDrawings, receivingFailureLongitudinalDrawing, receivingKnownGroundInterfaceDrawing } from '../../../project/rwt/studies/receiving-observation-drawings.mjs'

const receivingPath = 'project/rwt/studies/selected-receiving-interface.json'
const sourcePath = 'project/rwt/studies/east-ground-outfall.mjs'
const portId = 'east-receiver-far-end'
const observationPath = 'project/rwt/studies/east-ground-observation.json'
const observationMethodPath = 'compiler/reference-house/current-design/east-ground-observation.ts'
const observationRendererPath = 'project/rwt/studies/receiving-observation-drawings.mjs'
const hadPath = 'project/had/studies/water-replan.json'

type Pair = readonly [number, number]
interface SpillBoundary {
  readonly id: string
  readonly fromXY: Pair
  readonly toXY: Pair
  readonly crestMustBeStrictlyAboveFaultedWaterZ: number
}
type ReceivingReference = EastGroundReceivingReference & {
  readonly qualifiedFirstHarm: number | null
  readonly east: { readonly directedSpillBoundary: {
    readonly nonSpillBoundaries: readonly SpillBoundary[]
    readonly additionalWaveSplashMovementToleranceMm: number | null
  }; readonly terminal: { readonly bed: readonly Pair[]; readonly waterClear: number } }
}
interface BoundGroundCatchSource {
  readonly renewal?: { readonly maintenanceCatchDrain?: KnownGroundInterfaceInput['catchDrain'] }
  readonly passage?: { readonly maintenanceTrackReceivingWaterMaximumTrial?: number }
}
type NativeSchedule = ReturnType<typeof eastGroundReceiving> & {
  readonly basin: readonly [number, number, number, number]
  readonly rim: number
  readonly low: Pair
  readonly high: Pair
}
export interface EastGroundContainmentSettings {
  readonly nonSpillCrestZMm: Readonly<Record<string, number | null>>
  /** Authored comparison allowance only; no qualification is implied. */
  readonly additionalAllowanceMm: number | null
}

function defaultContainment(receiving: ReceivingReference, nativeRimMm: number): EastGroundContainmentSettings {
  return {
    nonSpillCrestZMm: Object.fromEntries(receiving.east.directedSpillBoundary.nonSpillBoundaries.map(row => [row.id, nativeRimMm])),
    additionalAllowanceMm: receiving.east.directedSpillBoundary.additionalWaveSplashMovementToleranceMm,
  }
}

function admitContainment(input: unknown, receiving: ReceivingReference): EastGroundContainmentSettings {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== 2 ||
      !Object.hasOwn(input, 'nonSpillCrestZMm') || !Object.hasOwn(input, 'additionalAllowanceMm')) {
    throw new Error('Expected only source-keyed non-spill crests and a declared comparison allowance')
  }
  const value = input as EastGroundContainmentSettings
  const ids = receiving.east.directedSpillBoundary.nonSpillBoundaries.map(row => row.id).sort()
  if (!value.nonSpillCrestZMm || typeof value.nonSpillCrestZMm !== 'object' || Array.isArray(value.nonSpillCrestZMm) ||
      Object.keys(value.nonSpillCrestZMm).sort().join('\0') !== ids.join('\0') ||
      Object.values(value.nonSpillCrestZMm).some(z => z !== null && (typeof z !== 'number' || !Number.isFinite(z)))) {
    throw new Error('Non-spill crests require every exact source boundary ID with a finite level or explicit null')
  }
  if (value.additionalAllowanceMm !== null && (typeof value.additionalAllowanceMm !== 'number' ||
      !Number.isFinite(value.additionalAllowanceMm) || value.additionalAllowanceMm < 0)) {
    throw new Error('The declared comparison allowance must be non-negative and finite or explicit null')
  }
  return value
}

function containmentComparison(receiving: ReceivingReference, schedule: NativeSchedule, settings: EastGroundContainmentSettings) {
  const allowance = settings.additionalAllowanceMm
  const boundaries = receiving.east.directedSpillBoundary.nonSpillBoundaries.map(boundary => {
    const crest = settings.nonSpillCrestZMm[boundary.id]
    const faultWater = boundary.crestMustBeStrictlyAboveFaultedWaterZ
    const reserve = crest === null || allowance === null ? null : crest - faultWater - allowance
    // A crest at/below water already fails even when the extra allowance is unknown.
    const status = crest !== null && (crest <= faultWater || (reserve !== null && reserve <= 0))
      ? 'rejected-non-spill-boundary' as const : reserve === null
        ? 'withheld-unknown-level-or-allowance' as const : 'within-declared-geometry-comparison' as const
    return { ...boundary, crestZMm: crest, faultWaterZMm: faultWater, declaredAllowanceMm: allowance,
      reserveMm: reserve, nominalSeparationAboveFaultMm: crest === null ? null : crest - faultWater, overtoppingDepthAtDeclaredFaultMm: crest === null ? null : Math.max(0, faultWater - crest), status }
  })
  const status = boundaries.some(row => row.status === 'rejected-non-spill-boundary') ? 'rejected-non-spill-boundary' as const
    : boundaries.some(row => row.status === 'withheld-unknown-level-or-allowance') ? 'withheld-unknown-level-or-allowance' as const
      : 'within-declared-geometry-comparison' as const
  const spill = receiving.east.blockedOutletSpill
  const edge = (interval: Pair, z: number) => interval.map(y => [schedule.start, y, z] as const)
  return { settings, status, boundaries, scope: 'Three basin non-spill rims only; divider, channel sides, joins and complete route containment are not checked.',
    sourceComparisonRimZMm: schedule.rim,
    firstEscape: { normalLowMouth: edge(schedule.low, schedule.bed), blockedLowMouthHighCrest: edge(schedule.high, schedule.crest),
      sourceNominatedFullWidthSpillEdge: spill.edge,
      highCrestZMm: schedule.crest,
      declaredFaultWaterZMm: spill.maximumFaultedReceiverWater,
      lowestAuthoredNonSpillCrestZMm: boundaries.every(row => row.crestZMm !== null)
        ? Math.min(...boundaries.map(row => row.crestZMm!)) : null,
      nominatedDirectionEstablished: false as const },
    qualifiedFirstHarmMm: receiving.qualifiedFirstHarm,
    evidence: { physicalContainmentAccepted: false as const, directionProved: false as const,
      siteAccepted: false as const, firstHarmQualified: false as const, allowanceQualified: false as const },
  }
}

function readReference(resolved: CurrentDesignResolution) {
  const binding = resolved.disciplineBindings.find(value => value.id === 'rwt-conditional-receiving')
  if (!binding) throw new Error('East ground reception requires an applicable current RWT source')
  const intake = readCurrentCourtIntake()
  const bytes = readFileSync(new URL('../../../' + receivingPath, import.meta.url))
  const receivingBlob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
  if (binding.identities[receivingPath] !== receivingBlob || binding.identities[intake.path] !== intake.blob) {
    throw new Error('The east outfall input differs from the resolved current RWT source binding')
  }
  const gitBlob = binding.identities[sourcePath]
  if (!gitBlob) throw new Error('Missing current east outfall method identity')
  const receiving = JSON.parse(bytes.toString('utf8')) as ReceivingReference
  const hadBytes = readFileSync(new URL('../../../' + hadPath, import.meta.url))
  const hadBlob = createHash('sha1').update(`blob ${hadBytes.length}\0`).update(hadBytes).digest('hex')
  if (binding.identities[hadPath] !== hadBlob) throw new Error('Known ground catch input differs from the resolved current RWT source binding')
  const had = JSON.parse(hadBytes.toString('utf8')) as BoundGroundCatchSource
  if (!had.renewal?.maintenanceCatchDrain || !Number.isFinite(had.passage?.maintenanceTrackReceivingWaterMaximumTrial)) {
    throw new Error('Known ground interfaces require the actual bound HAD maintenance catch and its distinct receiving requirement')
  }
  const observationBytes = readFileSync(new URL('../../../' + observationPath, import.meta.url))
  const observationBlob = createHash('sha1').update(`blob ${observationBytes.length}\0`).update(observationBytes).digest('hex')
  if (binding.identities[observationPath] !== observationBlob) throw new Error('East observation source differs from the current RWT binding')
  const observationSource = JSON.parse(observationBytes.toString('utf8')) as ObservationSource
  const observationMethodBlob = binding.identities[observationMethodPath]
  const observationRendererBlob = binding.identities[observationRendererPath]
  if (!observationMethodBlob || !observationRendererBlob) throw new Error('Missing current east observation method or renderer identity')
  for (const row of observationSource.sources) {
    if (binding.identities[row.path] !== row.blob) throw new Error('East observation predecessor source is stale: ' + row.path)
  }
  const boundaries = receiving.east.directedSpillBoundary?.nonSpillBoundaries
  if (!Array.isArray(boundaries) || boundaries.length !== 3 || new Set(boundaries.map(row => row.id)).size !== boundaries.length ||
      boundaries.some(row => !row.id || ![...row.fromXY, ...row.toXY, row.crestMustBeStrictlyAboveFaultedWaterZ].every(Number.isFinite))) {
    throw new Error('East reception requires the three located source non-spill boundaries')
  }
  const assignedFlowsLps = [intake.model.incoming.duty, intake.model.incoming.longBackup]
  const maximumLevelMm = receiving.east.blockedOutletSpill.farEndMaximumWater
  // The later native receiving comparison authors one common rim for these
  // three sides. Preserve it; the interface's missing allowance stays unknown.
  const nativeRimMm = (eastGroundReceiving(receiving, assignedFlowsLps, maximumLevelMm) as NativeSchedule).rim
  if (!Number.isFinite(nativeRimMm)) throw new Error('The native receiving comparison has no authored rim')
  return {
    planDigest: binding.applicability.planDigest, bindingDigest: binding.digest, receiving,
    inputs: { [receivingPath]: receivingBlob, [intake.path]: intake.blob, [observationPath]: observationBlob, [hadPath]: hadBlob },
    method: { id: 'RWT-06-EAST-GROUND-OUTFALL', sourcePath, gitBlob, entryPoints: ['eastGroundReceiving', 'lane'] },
    assignedFlowsLps, maximumLevelMm, nativeRimMm, observationSource, observationBlob,
    catchDrain: had.renewal.maintenanceCatchDrain, catchReceivingMaximumWaterZMm: had.passage!.maintenanceTrackReceivingWaterMaximumTrial!, hadBlob,
    observationMethod: { id: 'RWT-EAST-GROUND-OBSERVATION-GEOMETRY', sourcePath: observationMethodPath,
      gitBlob: observationMethodBlob, rendererPath: observationRendererPath, rendererGitBlob: observationRendererBlob },
  }
}

export function readEastGroundReceivingCase(resolved: CurrentDesignResolution) {
  const reference = readReference(resolved)
  return {
    schema: 'rwt-east-ground-receiving-request/1' as const,
    design: resolved.design,
    receiving: {
      schema: 'rwt-east-ground-receiving-case/1' as const,
      planDigest: reference.planDigest, bindingDigest: reference.bindingDigest,
      portId, farEndWaterLevelMm: reference.maximumLevelMm,
      containment: defaultContainment(reference.receiving, reference.nativeRimMm),
      observation: { caseId: reference.observationSource.current.id },
    },
  }
}

export function runEastGroundReceivingCase(resolved: CurrentDesignResolution, input: unknown) {
  const reference = readReference(resolved)
  const keys = ['schema', 'planDigest', 'bindingDigest', 'portId', 'farEndWaterLevelMm']
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => ![...keys, 'containment', 'observation'].includes(key)) || keys.some(key => !Object.hasOwn(input, key))) {
    throw new Error('Expected a versioned east ground receiving case with one explicit level')
  }
  const trial = input as ReturnType<typeof readEastGroundReceivingCase>['receiving']
  if (trial.schema !== 'rwt-east-ground-receiving-case/1' || trial.portId !== portId) {
    throw new Error('East ground receiving supports only the bound far-end water level')
  }
  if (trial.planDigest !== reference.planDigest || trial.bindingDigest !== reference.bindingDigest) {
    throw new Error('Stale east ground receiving source binding')
  }
  if (!Number.isFinite(trial.farEndWaterLevelMm)) {
    throw new Error('East ground receiving requires a finite far-end water level')
  }

  const schedule = eastGroundReceiving(reference.receiving, reference.assignedFlowsLps, trial.farEndWaterLevelMm) as NativeSchedule
  const containment = containmentComparison(reference.receiving, schedule, Object.hasOwn(input, 'containment')
    ? admitContainment(trial.containment, reference.receiving) : defaultContainment(reference.receiving, reference.nativeRimMm))
  const groundInterfaces = knownGroundInterfaces({
    sources: { had: { path: hadPath, gitBlob: reference.hadBlob },
      receiving: { path: receivingPath, gitBlob: reference.inputs[receivingPath] },
      nativeMethod: { path: sourcePath, gitBlob: reference.method.gitBlob } },
    catchDrain: { ...reference.catchDrain, supportBelow: reference.catchDrain.supportBelow ?? null },
    catchReceivingMaximumWaterZMm: reference.catchReceivingMaximumWaterZMm,
    chute: reference.receiving.east.terminal,
    basin: { boundsXYWHMm: reference.receiving.east.receiverBounds, bedZMm: schedule.bed,
      normalMaximumWaterZMm: reference.receiving.east.maximumWater, declaredFaultWaterZMm: containment.firstEscape.declaredFaultWaterZMm,
      highCrest: { planeX: schedule.start, clearYMm: schedule.high, crestZMm: schedule.crest },
      nonSpillBoundaries: containment.boundaries.map(b => ({ id: b.id, fromXY: b.fromXY, toXY: b.toXY, crestZMm: b.crestZMm })) },
    nativeEvents: schedule.flows.map((f, i) => ({ id: i === 0 ? 'RWT-INWARD-ROOF-AND-COURT' : 'RWT-N-RENEWAL-CONTINGENCY',
      flowLps: f.flowLps, normalWaterZMm: f.low[0].requiredHead, halfOrdinaryClearWaterZMm: f.low[1].requiredHead, blockedLowOutletWaterZMm: f.faultWater })),
  })
  const knownGroundInterfaceResult = { ...groundInterfaces, datum: reference.observationSource.datum,
    method: { ...reference.observationMethod, id: 'RWT-KNOWN-GROUND-INTERFACES', entryPoints: ['knownGroundInterfaces'] } }
  const knownGroundInterfaceDrawing = receivingKnownGroundInterfaceDrawing(knownGroundInterfaceResult)
  const choice = admitObservationChoice(Object.hasOwn(input, 'observation') ? trial.observation : { caseId: reference.observationSource.current.id })
  const evaluatedObservation = evaluateEastGroundObservation(observationGeometry(reference.observationSource, choice, schedule.crest, schedule.tail, reference.assignedFlowsLps), choice)
  const observation = { ...evaluatedObservation, source: { id: reference.observationSource.identity,
    revision: reference.observationSource.revision, datum: reference.observationSource.datum,
    sourcePath: observationPath, gitBlob: reference.observationBlob }, method: reference.observationMethod, holds: reference.observationSource.candidate.holds }
  const observationDrawings = receivingObservationDrawings(observation)
  const failureLongitudinalDrawing = receivingFailureLongitudinalDrawing(observation, schedule, observation.geometry.continuationProfile)
  const source = { planDigest: reference.planDigest, bindingDigest: reference.bindingDigest,
    caseDigest: sha256SemanticFingerprint(trial), inputs: reference.inputs }
  const scaleDenominator = 25
  const top = Math.max(schedule.crest, containment.firstEscape.declaredFaultWaterZMm,
    ...containment.boundaries.flatMap(row => row.crestZMm === null ? [] : [row.crestZMm]))
  const [basinX, basinY, basinWidth, basinDepth] = reference.receiving.east.receiverBounds
  const start = Math.min(schedule.start, basinX)
  const point = (xMm: number, zMm: number) => ({ x: 12 + (xMm - start) / scaleDenominator,
    y: 18 + (top - zMm) / scaleDenominator })
  const primitives: DrawingSceneV2['primitives'] = [
    { kind: 'text', id: 'source-level-key', x: 12, y: 8, role: 'note',
      value: `Source Z${reference.maximumLevelMm} mm` },
    { kind: 'text', id: 'trial-level-key', x: 12, y: 13, role: 'note',
      value: `Trial Z${schedule.tail} mm at X${schedule.end}` },
    { kind: 'line', id: 'bed', a: point(schedule.start, schedule.bed), b: point(schedule.end, schedule.endBed),
      role: 'primary', metadata: { xStartMm: schedule.start, xEndMm: schedule.end, planDigest: source.planDigest, bindingDigest: source.bindingDigest } },
    ...([
      { id: 'source-level', level: reference.maximumLevelMm, role: 'secondary' },
      { id: 'trial-level', level: schedule.tail, role: 'primary' },
    ] as const).map(({ id, level, role }) => ({ kind: 'line' as const, id, role,
      a: point(schedule.end - 300, level), b: point(schedule.end, level),
      metadata: { portId, xMm: schedule.end, zMm: level, planDigest: source.planDigest,
        bindingDigest: source.bindingDigest, caseDigest: source.caseDigest } })),
    { kind: 'line', id: 'declared-fault-water', role: 'secondary',
      a: point(basinX, containment.firstEscape.declaredFaultWaterZMm),
      b: point(basinX + basinWidth, containment.firstEscape.declaredFaultWaterZMm),
      metadata: { zMm: containment.firstEscape.declaredFaultWaterZMm } },
    { kind: 'text', id: 'fault-water-label', x: point(basinX, containment.firstEscape.declaredFaultWaterZMm).x,
      y: point(basinX, containment.firstEscape.declaredFaultWaterZMm).y + 4, role: 'note',
      value: `Declared fault water Z${containment.firstEscape.declaredFaultWaterZMm} mm` },
    ...(containment.firstEscape.lowestAuthoredNonSpillCrestZMm === null ? [] : [{
      kind: 'text' as const, id: 'lowest-rim-label', x: point(basinX, top).x,
      y: point(basinX, containment.firstEscape.lowestAuthoredNonSpillCrestZMm).y - 2, role: 'note' as const,
      value: `Lowest authored basin rim Z${containment.firstEscape.lowestAuthoredNonSpillCrestZMm} mm`,
    }]),
    ...containment.boundaries.flatMap(row => row.crestZMm === null ? [] : [{
      kind: 'line' as const, id: `non-spill-${row.id}`, role: 'primary' as const,
      a: point(row.fromXY[0], row.crestZMm), b: point(row.toXY[0], row.crestZMm),
      metadata: { boundaryId: row.id, crestZMm: row.crestZMm, status: row.status },
    }]),
  ]
  const drawing: DrawingSceneV2 = {
    viewId: 'RWT-E-GROUND-OUTFALL-SECTION', sourceId: portId,
    title: 'East ground outfall · low channel and three basin rim comparisons',
    description: 'Projected east section: native low channel bed and water levels; separate high crest noted. Three basin rims only; complete directed containment remains unproved.',
    widthMm: 24 + (schedule.end - start) / scaleDenominator,
    heightMm: 42 + (top - schedule.endBed) / scaleDenominator,
    scaleDenominator, primitives: [...primitives,
      { kind: 'text', id: 'high-crest-key', x: 12, y: 27 + (top - schedule.endBed) / scaleDenominator, role: 'note',
        value: `Separate high crest Z${schedule.crest}; low mouth Z${schedule.bed} mm.` },
      { kind: 'text', id: 'rim-level-key', x: 12, y: 33 + (top - schedule.endBed) / scaleDenominator, role: 'note',
        value: containment.boundaries.map(row => `${row.id}: ${row.crestZMm === null ? 'unknown' : row.crestZMm}`).join(' / ') + ' mm; allowance unqualified.' },
    ],
  }
  const planScale = 50
  const planPoint = ([x, y]: Pair) => ({ x: 12 + (x - basinX) / planScale,
    y: 12 + (basinY + basinDepth - y) / planScale })
  const [cx, cy, cw, cd] = reference.receiving.east.blockedOutletSpill.requiredContinuation
  const rectangle = (id: string, x: number, y: number, width: number, depth: number): DrawingSceneV2['primitives'] => [
    { kind: 'rect', id, x: planPoint([x, y + depth]).x, y: planPoint([x, y + depth]).y,
      width: width / planScale, height: depth / planScale, stroke: 'secondary',
      metadata: { xMm: x, yMm: y, widthMm: width, depthMm: depth } },
  ]
  const planDrawing: DrawingSceneV2 = {
    viewId: 'RWT-E-GROUND-CONTAINMENT-PLAN', sourceId: portId, title: 'East receiver · declared spill and non-spill edges',
    description: 'Source-bound basin and continuation; authored rim levels are geometric comparisons, not accepted retaining works.',
    widthMm: 24 + (Math.max(basinX + basinWidth, cx + cw) - basinX) / planScale,
    heightMm: 48 + basinDepth / planScale, scaleDenominator: planScale,
    primitives: [...rectangle('receiver', basinX, basinY, basinWidth, basinDepth), ...rectangle('continuation', cx, cy, cw, cd),
      { kind: 'text', id: 'plan-dimensions', x: 12, y: 7, role: 'note',
        value: `Basin ${basinWidth} x ${basinDepth}; continuation ${cw} mm` },
      ...rectangle('normal-low-channel', schedule.start, schedule.low[0], schedule.end - schedule.start, schedule.low[1] - schedule.low[0]),
      ...rectangle('fault-high-channel', schedule.start, schedule.high[0], schedule.end - schedule.start, schedule.high[1] - schedule.high[0]),
      ...([
        ['normal-low-mouth', containment.firstEscape.normalLowMouth],
        ['blocked-low-mouth-high-crest', containment.firstEscape.blockedLowMouthHighCrest],
      ] as const).map(([id, ends]) => ({ kind: 'line' as const, id, role: 'primary' as const,
        a: planPoint([ends[0][0], ends[0][1]]), b: planPoint([ends[1][0], ends[1][1]]),
        metadata: { crestZMm: ends[0][2], clearWidthMm: ends[1][1] - ends[0][1] } })),
      ...containment.boundaries.map(row => ({ kind: 'line' as const, id: `non-spill-${row.id}`, role: 'primary' as const,
        a: planPoint(row.fromXY), b: planPoint(row.toXY), metadata: { boundaryId: row.id,
          crestZMm: row.crestZMm ?? undefined, status: row.status } })),
      { kind: 'text', id: 'channel-key', x: 12, y: 20 + basinDepth / planScale, role: 'note',
        value: `Low ${schedule.low[1] - schedule.low[0]} / high ${schedule.high[1] - schedule.high[0]} mm; divider ${schedule.low[0] - schedule.high[1]} mm.` },
      { kind: 'text', id: 'plan-rim-key', x: 12, y: 26 + basinDepth / planScale, role: 'note',
        value: containment.boundaries.map(row => `${row.id} ${row.crestZMm === null ? '?' : row.crestZMm}`).join(' / ') },
      { kind: 'text', id: 'plan-scope-key', x: 12, y: 32 + basinDepth / planScale, role: 'note',
        value: 'Three basin rims only; complete direction unproved.' },
      { kind: 'text', id: 'boundary-coordinate-key', x: 12, y: 38 + basinDepth / planScale, role: 'note',
        value: `West X${basinX}; mouths X${schedule.start}; boundary X${schedule.end} mm` },
    ],
  }
  const hydraulicStatus = schedule.flows.every(row => row.ordinaryReserve > 0 && row.faultReserve > 0 && row.downstreamSeparation > 0)
    ? 'within-receiving-sensitivity' as const : 'exceeds-receiving-sensitivity' as const
  const comparisonStatus = hydraulicStatus === 'exceeds-receiving-sensitivity' || containment.status === 'rejected-non-spill-boundary'
    ? 'rejected' as const : containment.status === 'withheld-unknown-level-or-allowance'
      ? 'withheld' as const : 'within-declared-comparison' as const
  return { schema: 'rwt-east-ground-receiving-result/1' as const,
    status: hydraulicStatus, hydraulicStatus, comparisonStatus, wholeRouteAdmission: 'withheld' as const,
    comparisonScope: 'Existing native receiving hydraulics and three basin rims only; observation is separately classified and warning before harm remains withheld.',
    observationComparisonStatus: observation.status,
    source, method: reference.method, schedule, containment, drawing, planDrawing, observation, knownGroundInterfaces: knownGroundInterfaceResult,
    receivingAssemblyComparisonStatus: knownGroundInterfaceResult.arrangementStatus, knownGroundInterfaceDrawing,
    observationDrawing: observationDrawings.section, observationPlanDrawing: observationDrawings.plan, failureLongitudinalDrawing,
    diagnostics: [{ portId, code: 'SITE_AND_INSTALLED_ADMISSION_OUTSIDE_SCOPE',
      message: 'Bounded subcritical level comparison. Survey, spill direction, actual losses and installed admission remain open.' },
      { portId, code: 'DIRECTED_SPILL_ADMISSION_WITHHELD',
        message: 'Authored rim levels and an unqualified allowance cannot establish continuous retaining works, joins, erosion resistance or a lawful downstream destination.' },
      { portId, code: 'FIRST_HARMFUL_WETTING_LEVEL_UNQUALIFIED',
        message: 'The nominated spill edge and fault-water demand do not establish the first harmful fabric or threshold level.' },
      { portId, code: 'OBSERVATION_BEFORE_HARM_WITHHELD', message: 'A source-bound optical and occupied-volume comparison cannot establish local apron water depth, detection time or actual first harmful entry.' },
      { portId, code: 'CATCH_RECEIVER_CONNECTION_UNLOCATED', message: 'The catch outlet lies in the main basin plan, but its declared distinct receiver footprint and partition are absent. Shared-pool comparisons are conditional; actual connection and first harm remain unknown.' },
      ...(knownGroundInterfaceResult.pipeChuteConflict.status === 'rejected-uncut-direct-run' ? [{ portId, code: 'DIRECT_CATCH_RUN_INTERSECTS_UNCUT_CHUTE',
        message: 'The source straight catch pipe wall and uncut chute bed intersect in their shared centre-Y section. Reject that simultaneous arrangement; no penetration, connection, reroute or actual installed harm is assumed.' }] : []),
      ...(observation.status === 'rejected-observation-comparison' ? [{ portId, code: 'OBSERVATION_GEOMETRY_REJECTED',
        message: 'The observation comparison fails a sightline, occupied approach, spatial reservation or declared normal-water discrimination check; a native hydraulic comparison cannot override this rejection.' }] : []),
      { portId, code: 'WHOLE_ROUTE_AND_NORTH_BOUNDARY_UNCOMPUTED',
        message: 'This local east comparison does not compute the north boundary, roof-to-court connection, divider/channel retaining sides, or their continuous wet joins. Full-route admission is withheld.' },
      ...containment.boundaries.filter(row => row.status !== 'within-declared-geometry-comparison').map(row => ({
        portId: row.id, code: row.status !== 'rejected-non-spill-boundary' ? 'NON_SPILL_BOUNDARY_INPUT_UNKNOWN'
          : row.crestZMm! <= row.faultWaterZMm ? 'NON_SPILL_BOUNDARY_AT_OR_BELOW_FAULT_WATER' : 'DECLARED_NON_SPILL_ALLOWANCE_INSUFFICIENT',
        message: `${row.id}: ${row.status}; use the source fault-water bound and a separately qualified allowance before admitting a direction.`,
      })),
    ],
  }
}
