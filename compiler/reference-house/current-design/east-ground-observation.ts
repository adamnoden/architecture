import { segmentBoxDistance } from '../../../project/had/studies/service-interface-geometry.mjs'
import { lane } from '../../../project/rwt/studies/east-ground-outfall.mjs'

export type ObservationPoint = readonly [number, number, number]
export type ObservationBox = readonly [number, number, number, number, number, number]
export interface ObservationSolid { readonly id: string; readonly boxXYZSizeMm: ObservationBox }
export interface ObservationGeometry {
  readonly sectionXMm: number
  readonly targetXYZMm: ObservationPoint | null
  readonly targetSegmentXYZMm: readonly [ObservationPoint, ObservationPoint] | null
  readonly observerFeetXYZMm: ObservationPoint | null
  readonly observerEyeHeightMm: number
  readonly eyeHeightToleranceMm: number
  readonly eyePlanToleranceMm: number
  readonly approachPathXYZMm: readonly ObservationPoint[]
  readonly bodyRadiusMm: number
  readonly bodyHeightMm: number
  readonly toleranceMm: number
  readonly solids: readonly ObservationSolid[]
  readonly floorPatches: readonly ObservationSolid[]
  readonly serviceTerritories: readonly ObservationSolid[]
  readonly wetTerritories: readonly ObservationSolid[]
  readonly supportTerritories: readonly ObservationSolid[]
  readonly guardsDefined: boolean
  readonly localWaterLevelZMm: number | null
  readonly actualFirstHarm: null
  readonly warningActivationBasinZMm: number
  readonly boundaryMaximumWaterZMm: number
  readonly highApronClearYMm: readonly [number, number] | null
  readonly continuationProfile: { readonly xZMouth: readonly [number, number]; readonly xZEnd: readonly [number, number]; readonly clearY: readonly [number, number]; readonly xZPoints?: readonly (readonly [number, number])[]; readonly normalTargetWaterMaximum?: number; readonly normalTargetWaterAllowanceMm?: number; readonly bedLevelToleranceMm?: number } | null
  readonly normalTargetWaterMaximumZMm: number | null
  readonly normalTargetWaterAllowanceMm: number | null
  readonly bedLevelToleranceMm: number | null
  readonly endpointEnergyComparison: ObservationSource['candidate']['endpointEnergyComparison'] | null
  readonly settledBoundary: ObservationSource['candidate']['settledBoundary'] | null
}
export interface ObservationChoice {
  readonly caseId: string
  readonly minimumEyeHeightMm?: number
  readonly targetXMm?: number
  readonly opaqueGuard?: boolean
  /** Deliberately hypothetical connected threshold; cannot replace missing actual harm. */
  readonly hypotheticalFirstHarmZMm?: number | null
}

interface MinMax { readonly id: string; readonly min: ObservationPoint; readonly max: ObservationPoint }
export interface ObservationSource {
  readonly identity: string
  readonly revision: number
  readonly datum: string
  readonly sources: readonly { readonly path: string; readonly blob: string }[]
  readonly section: { readonly coordinate: number }
  readonly current: { readonly id: string }
  readonly candidate: {
    readonly id: string
    readonly continuationProfile: NonNullable<ObservationGeometry['continuationProfile']>
    readonly target: { readonly xy: readonly [number, number]; readonly crossSectionClearY?: readonly [number, number]; readonly profileSide?: 'upstream' | 'downstream' }
    readonly observer: { readonly feet: ObservationPoint; readonly bodyRadius: number; readonly bodyHeight: number; readonly bodyTolerance: number; readonly eyeHeight: number; readonly eyeHeightTolerance: number; readonly eyeXYTolerance: number }
    readonly approach: { readonly points: readonly ObservationPoint[]; readonly floorPatches: readonly MinMax[] }
    readonly guard: { readonly id: string; readonly planeY: number; readonly extentX: readonly [number, number]; readonly thickness: number; readonly toeZ: readonly [number, number]; readonly topRailZ: readonly [number, number]; readonly verticalBarSection: number; readonly verticalBarCentresX: readonly number[]; readonly verticalBarZ: readonly [number, number] }
    readonly supportReservations: { readonly beamCentresX: readonly number[]; readonly beamWidthX: number; readonly beamY: readonly [number, number]; readonly beamZ: readonly [number, number]; readonly pierCentresXY: readonly (readonly [number, number])[]; readonly pierPlanSize: readonly [number, number]; readonly pierZ: readonly [number, number] }
    readonly serviceExclusions: readonly MinMax[]
    readonly firstHarm: null
    readonly endpointEnergyComparison?: { readonly role: string; readonly adverseCrestZ: number; readonly inputs: { readonly flowLps: readonly number[]; readonly clearWidth: number; readonly comparisonWidths?: readonly number[]; readonly bedZ: number; readonly endBedZ: number; readonly tailZ: number; readonly length: number } }
    readonly settledBoundary?: { readonly id: string; readonly planeX: number; readonly bedZ: number; readonly maximumWaterZ: number; readonly clearY: readonly [number, number] }
    readonly wetCorridorReservation: MinMax
    readonly additionalSolids?: readonly MinMax[]
    readonly holds: readonly string[]
  }
  readonly rejectedComparisons?: readonly ObservationSource['candidate'][]
}

export function observationGeometry(source: ObservationSource, choice: ObservationChoice, crestZMm: number, boundaryMaximumWaterZMm: number, assignedFlowsLps?: readonly number[]): ObservationGeometry {
  const selected = [source.candidate, ...(source.rejectedComparisons ?? [])].find(c => c.id === choice.caseId)
  if (choice.caseId !== source.current.id && !selected) throw new TypeError('Unknown source observation case ID')
  if (source.candidate.firstHarm !== null) throw new TypeError('Actual first harm requires a separately reviewed sourced interface, not a candidate guess')
  const c = selected ?? source.candidate, o = c.observer, guard = c.guard, s = c.supportReservations
  if (![o.bodyRadius, o.bodyHeight, o.eyeHeight].every(n => Number.isFinite(n) && n > 0) ||
      ![o.bodyTolerance, o.eyeHeightTolerance, o.eyeXYTolerance].every(n => Number.isFinite(n) && n >= 0)) throw new TypeError('Invalid source observer comparison envelope')
  const box = (row: MinMax): ObservationSolid => {
    if (!row.id || ![...row.min, ...row.max].every(Number.isFinite) || row.max.some((v, i) => v <= row.min[i]!)) throw new TypeError('Source solids require stable IDs and positive finite bounds')
    return { id: row.id, boxXYZSizeMm: [...row.min, ...row.max.map((v, i) => v - row.min[i]!)] as unknown as ObservationBox }
  }
  const floorPatches = c.approach.floorPatches.map(box)
  const floorSolids = floorPatches.map(p => ({ ...p, id: p.id + '-solid' }))
  const rail = (id: string, z: readonly [number, number]): ObservationSolid => ({ id, boxXYZSizeMm: [guard.extentX[0], guard.planeY - guard.thickness / 2, z[0], guard.extentX[1] - guard.extentX[0], guard.thickness, z[1] - z[0]] })
  const guards: ObservationSolid[] = [rail(guard.id + '-toe', guard.toeZ), rail(guard.id + '-top', guard.topRailZ),
    ...guard.verticalBarCentresX.map((x, i) => ({ id: guard.id + '-bar-' + i,
      boxXYZSizeMm: [x - guard.verticalBarSection / 2, guard.planeY - guard.thickness / 2, guard.verticalBarZ[0], guard.verticalBarSection, guard.thickness, guard.verticalBarZ[1] - guard.verticalBarZ[0]] as ObservationBox }))]
  const supports: ObservationSolid[] = [
    ...s.beamCentresX.map((x, i) => ({ id: 'proposed-beam-' + i, boxXYZSizeMm: [x - s.beamWidthX / 2, s.beamY[0], s.beamZ[0], s.beamWidthX, s.beamY[1] - s.beamY[0], s.beamZ[1] - s.beamZ[0]] as ObservationBox })),
    ...s.pierCentresXY.map(([x, y], i) => ({ id: 'proposed-pier-' + i, boxXYZSizeMm: [x - s.pierPlanSize[0] / 2, y - s.pierPlanSize[1] / 2, s.pierZ[0], ...s.pierPlanSize, s.pierZ[1] - s.pierZ[0]] as ObservationBox })),
  ]
  const current = choice.caseId === source.current.id
  const p = c.continuationProfile
  const targetX = choice.targetXMm ?? c.target.xy[0]
  const targetUnchanged = targetX === c.target.xy[0]
  if (!current && (targetX < p.xZMouth[0] || targetX > p.xZEnd[0])) throw new RangeError('Observation target outside the authored continuation profile')
  const points = p.xZPoints ?? [p.xZMouth, p.xZEnd]
  if (points.length < 2 || points.some((q, i) => !q.every(Number.isFinite) || (i > 0 && (q[0] < points[i - 1]![0] || (q[0] === points[i - 1]![0] && q[1] === points[i - 1]![1])))) ||
      p.clearY[0] >= p.clearY[1] || !p.clearY.every(Number.isFinite)) throw new TypeError('Source continuation requires a finite ordered profile and positive clear width')
  if (c.target.crossSectionClearY && (c.target.crossSectionClearY[0] !== p.clearY[0] || c.target.crossSectionClearY[1] !== p.clearY[1])) {
    throw new TypeError('An entire lip target must bind the exact source channel clear cross-section')
  }
  const segments = points.slice(1).map((end, i) => [points[i]!, end] as const)
  const segment = segments.find(([a, b]) => b[0] > a[0] && targetX >= a[0] && targetX <= b[0])
  if (!segment) throw new RangeError('Observation target has no authored profile segment')
  const [a, b] = segment
  const step = segments.find(([a, b]) => a[0] === b[0] && targetX === a[0])
  if (!current && step && (!targetUnchanged || !c.target.profileSide)) throw new TypeError('A target at a profile step requires its authored upstream or downstream side')
  const targetZ = step && c.target.profileSide ? step[c.target.profileSide === 'upstream' ? 0 : 1][1]
    : a[1] + (targetX - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
  if (!current && c.endpointEnergyComparison) {
    const e = c.endpointEnergyComparison.inputs, boundary = c.settledBoundary, first = points[0]!, last = points.at(-1)!
    if (!boundary || boundary.planeX !== last[0] || boundary.bedZ !== last[1] || boundary.maximumWaterZ !== e.tailZ ||
        e.bedZ !== first[1] || e.endBedZ !== last[1] || e.length !== last[0] - first[0] ||
        e.clearWidth !== (p.clearY[1] - p.clearY[0]) / 2 ||
        (e.comparisonWidths && JSON.stringify(e.comparisonWidths) !== JSON.stringify([p.clearY[1] - p.clearY[0], e.clearWidth])) ||
        (assignedFlowsLps && JSON.stringify(assignedFlowsLps) !== JSON.stringify(e.flowLps))) {
      throw new TypeError('Endpoint comparison must match this profile, settled boundary, adverse half width and source-assigned events')
    }
  }
  return { sectionXMm: current ? source.section.coordinate : targetX, targetXYZMm: current ? null : [targetX, c.target.xy[1], targetZ],
    targetSegmentXYZMm: !current && c.target.crossSectionClearY ? [[targetX, c.target.crossSectionClearY[0], targetZ], [targetX, c.target.crossSectionClearY[1], targetZ]] : null,
    observerFeetXYZMm: current ? null : o.feet, observerEyeHeightMm: o.eyeHeight, eyeHeightToleranceMm: o.eyeHeightTolerance,
    eyePlanToleranceMm: o.eyeXYTolerance, approachPathXYZMm: current ? [] : c.approach.points, bodyRadiusMm: o.bodyRadius,
    bodyHeightMm: o.bodyHeight, toleranceMm: o.bodyTolerance, floorPatches,
    solids: [...floorSolids, ...(current ? [] : [...guards, ...supports, ...(c.additionalSolids ?? []).map(box)])],
    serviceTerritories: c.serviceExclusions.map(box), supportTerritories: current ? [] : supports,
    // Reserved wet corridor below the walking plane, not a solved local water surface.
    wetTerritories: [box(c.wetCorridorReservation)],
    guardsDefined: !current, localWaterLevelZMm: null, actualFirstHarm: null, warningActivationBasinZMm: crestZMm,
    boundaryMaximumWaterZMm, highApronClearYMm: current ? null : p.clearY, continuationProfile: current ? null : p,
    normalTargetWaterMaximumZMm: current || !targetUnchanged ? null : p.normalTargetWaterMaximum ?? null,
    normalTargetWaterAllowanceMm: current || !targetUnchanged ? null : p.normalTargetWaterAllowanceMm ?? null, bedLevelToleranceMm: current || !targetUnchanged ? null : p.bedLevelToleranceMm ?? null,
    endpointEnergyComparison: current ? null : c.endpointEnergyComparison ?? null, settledBoundary: current ? null : c.settledBoundary ?? null }
}

export function admitObservationChoice(value: unknown): ObservationChoice {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Expected an east observation choice')
  const v = value as ObservationChoice
  const keys = ['caseId', 'minimumEyeHeightMm', 'targetXMm', 'opaqueGuard', 'hypotheticalFirstHarmZMm']
  if (Object.keys(v).some(key => !keys.includes(key)) || typeof v.caseId !== 'string' || !v.caseId ||
      (v.opaqueGuard !== undefined && typeof v.opaqueGuard !== 'boolean') ||
      [v.minimumEyeHeightMm, v.targetXMm, v.hypotheticalFirstHarmZMm].some(n => n !== undefined && n !== null && !Number.isFinite(n)) ||
      (v.minimumEyeHeightMm !== undefined && v.minimumEyeHeightMm <= 0)) {
    throw new TypeError('Unknown or invalid east observation setting; derived safety or actual harm cannot be supplied')
  }
  return v
}

function overlaps(a: ObservationBox, b: ObservationBox) {
  return [0, 1, 2].every(k => a[k]! <= b[k]! + b[k + 3]! && b[k]! <= a[k]! + a[k + 3]!)
}

/** Conservative continuous sight fan: clip every extreme ray to the solid's Y slab,
 * then bound the resulting convex section in X/Z. False rejection is possible;
 * an obstruction between sampled rays cannot earn a false optical pass. */
function sightFanHits(eyes: readonly ObservationPoint[], targets: readonly ObservationPoint[], solid: ObservationBox, tolerance: number) {
  const loY = solid[1] - tolerance, hiY = solid[1] + solid[4] + tolerance
  const points: ObservationPoint[] = []
  if (Math.min(...eyes.map(p => p[1])) <= hiY && Math.max(...eyes.map(p => p[1])) >= loY) {
    // Preserve the entire eye-box cap if this slab cuts through it; extreme
    // target rays alone do not include the cap's intervening face edges.
    points.push(...eyes.map(p => [p[0], Math.max(loY, Math.min(hiY, p[1])), p[2]] as ObservationPoint))
  }
  if (Math.min(...targets.map(p => p[1])) <= hiY && Math.max(...targets.map(p => p[1])) >= loY) {
    points.push(...targets.map(p => [p[0], Math.max(loY, Math.min(hiY, p[1])), p[2]] as ObservationPoint))
  }
  for (const eye of eyes) for (const target of targets) {
    const dy = target[1] - eye[1]
    if (dy === 0) {
      if (eye[1] >= loY && eye[1] <= hiY) points.push(eye, target)
      continue
    }
    const t0 = Math.max(0, Math.min((loY - eye[1]) / dy, (hiY - eye[1]) / dy))
    const t1 = Math.min(1, Math.max((loY - eye[1]) / dy, (hiY - eye[1]) / dy))
    if (t0 <= t1) for (const t of [t0, t1]) points.push(eye.map((v, k) => v + t * (target[k]! - v)) as unknown as ObservationPoint)
  }
  return points.length > 0 && [0, 2].every(k => Math.max(...points.map(p => p[k]!)) >= solid[k]! - tolerance &&
    Math.min(...points.map(p => p[k]!)) <= solid[k]! + solid[k + 3]! + tolerance)
}

/** Exact axis-aligned rectangle-union coverage, applied to a conservative swept route box. */
function supported(box: ObservationBox, patches: readonly ObservationSolid[], tolerance: number) {
  const floor = patches.filter(p => Math.abs(p.boxXYZSizeMm[2] + p.boxXYZSizeMm[5] - box[2]) <= tolerance)
  const xs = [box[0], box[0] + box[3], ...floor.flatMap(p => [p.boxXYZSizeMm[0], p.boxXYZSizeMm[0] + p.boxXYZSizeMm[3]])]
    .filter(x => x >= box[0] && x <= box[0] + box[3]).sort((a, b) => a - b)
  const ys = [box[1], box[1] + box[4], ...floor.flatMap(p => [p.boxXYZSizeMm[1], p.boxXYZSizeMm[1] + p.boxXYZSizeMm[4]])]
    .filter(y => y >= box[1] && y <= box[1] + box[4]).sort((a, b) => a - b)
  return xs.slice(1).every((x, i) => ys.slice(1).every((y, j) => {
    if (x === xs[i] || y === ys[j]) return true
    const mx = (x + xs[i]!) / 2, my = (y + ys[j]!) / 2
    return floor.some(p => mx >= p.boxXYZSizeMm[0] && mx <= p.boxXYZSizeMm[0] + p.boxXYZSizeMm[3] &&
      my >= p.boxXYZSizeMm[1] && my <= p.boxXYZSizeMm[1] + p.boxXYZSizeMm[4])
  }))
}

/** Optical and occupied-volume checks only. This function does not solve water or qualify guarding. */
export function evaluateEastGroundObservation(input: ObservationGeometry, choice: ObservationChoice) {
  const g = structuredClone(input)
  if (choice.targetXMm !== undefined && g.targetXYZMm !== null && choice.targetXMm !== g.targetXYZMm[0]) {
    throw new TypeError('A moved target must be resolved against its authored profile before evaluation')
  }
  const target = g.targetXYZMm
  const targets = g.targetSegmentXYZMm ?? (target ? [target] : [])
  const minimumEyeHeight = choice.minimumEyeHeightMm ?? g.observerEyeHeightMm - g.eyeHeightToleranceMm
  if (minimumEyeHeight > g.observerEyeHeightMm + g.eyeHeightToleranceMm) throw new RangeError('Minimum eye height exceeds the declared eye envelope maximum')
  const feet = g.observerFeetXYZMm
  const eyes: ObservationPoint[] = feet ? [-1, 1].flatMap(dx => [-1, 1].flatMap(dy =>
    [minimumEyeHeight, g.observerEyeHeightMm + g.eyeHeightToleranceMm].map(z =>
      [feet[0] + dx * g.eyePlanToleranceMm, feet[1] + dy * g.eyePlanToleranceMm, feet[2] + z] as ObservationPoint))) : []
  const opaque = choice.opaqueGuard ? g.solids.filter(s => s.id.toLowerCase().includes('guard')).map(s => s.boxXYZSizeMm) : []
  const guardFill: ObservationSolid[] = opaque.length ? [{ id: 'hypothetical-opaque-guard', boxXYZSizeMm: [
    Math.min(...opaque.map(b => b[0])), Math.min(...opaque.map(b => b[1])), Math.min(...opaque.map(b => b[2])),
    Math.max(...opaque.map(b => b[0] + b[3])) - Math.min(...opaque.map(b => b[0])),
    Math.max(...opaque.map(b => b[1] + b[4])) - Math.min(...opaque.map(b => b[1])),
    Math.max(...opaque.map(b => b[2] + b[5])) - Math.min(...opaque.map(b => b[2])),
  ] }] : []
  const solids = [...g.solids, ...guardFill]
  const rays = targets.flatMap((target, targetIndex) => eyes.map((eye, index) => ({ index, targetIndex, eyeXYZMm: eye, targetXYZMm: target,
    obstructions: solids.map(s => ({ id: s.id, clearanceMm: segmentBoxDistance(eye, target, s.boxXYZSizeMm) - g.toleranceMm }))
      .filter(s => s.clearanceMm <= 0),
  })))
  const obstructionIds = targets.length ? solids.filter(s => sightFanHits(eyes, targets, s.boxXYZSizeMm, g.toleranceMm)).map(s => s.id) : []
  const radius = g.bodyRadiusMm + g.toleranceMm
  const approach = g.approachPathXYZMm.slice(1).map((p, i) => {
    const a = g.approachPathXYZMm[i]!
    const box: ObservationBox = [Math.min(a[0], p[0]) - radius, Math.min(a[1], p[1]) - radius, Math.min(a[2], p[2]),
      Math.abs(p[0] - a[0]) + 2 * radius, Math.abs(p[1] - a[1]) + 2 * radius, Math.abs(p[2] - a[2]) + g.bodyHeightMm + g.toleranceMm]
    return { segment: i, bodyBoxXYZSizeMm: box, supported: supported(box, g.floorPatches, g.toleranceMm),
      conflicts: [...solids, ...g.serviceTerritories, ...g.wetTerritories].filter(s => s.boxXYZSizeMm[2] + s.boxXYZSizeMm[5] > box[2] && overlaps(box, s.boxXYZSizeMm)).map(s => s.id) }
  })
  const supportWetConflicts = g.supportTerritories.flatMap(s => g.wetTerritories.filter(w => overlaps(s.boxXYZSizeMm.map((v, k) => k < 3 ? v - g.toleranceMm : v + 2 * g.toleranceMm) as unknown as ObservationBox, w.boxXYZSizeMm))
    .map(w => ({ supportId: s.id, wetTerritoryId: w.id })))
  const supportServiceConflicts = g.supportTerritories.flatMap(s => g.serviceTerritories.filter(w => overlaps(s.boxXYZSizeMm.map((v, k) => k < 3 ? v - g.toleranceMm : v + 2 * g.toleranceMm) as unknown as ObservationBox, w.boxXYZSizeMm))
    .map(w => ({ supportId: s.id, serviceTerritoryId: w.id })))
  const opticalStatus = !target || !feet || !g.guardsDefined ? 'withheld-missing-target-observer-or-guard' as const
    : obstructionIds.length ? 'rejected-occluded' as const : 'within-declared-optical-comparison' as const
  const lastApproachPoint = g.approachPathXYZMm.at(-1)
  const connectsToObserver = !!feet && !!lastApproachPoint && Math.hypot(...feet.map((v, k) => v - lastApproachPoint[k]!)) <= g.toleranceMm
  const approachStatus = !approach.length ? 'withheld-missing-approach' as const
    : !connectsToObserver || approach.some(s => !s.supported || s.conflicts.length) ? 'rejected-approach' as const : 'within-declared-occupied-volume-comparison' as const
  const threshold = choice.hypotheticalFirstHarmZMm ?? null
  const normalNominal = target && g.normalTargetWaterMaximumZMm !== null ? target[2] - g.normalTargetWaterMaximumZMm : null
  const normalReserve = normalNominal !== null && g.normalTargetWaterAllowanceMm !== null && g.bedLevelToleranceMm !== null
    ? normalNominal - g.normalTargetWaterAllowanceMm - g.bedLevelToleranceMm : null
  const endpointEnergy = g.endpointEnergyComparison ? (() => {
    const e = g.endpointEnergyComparison!, p = e.inputs
    return { scope: e.role, method: 'existing RWT lane()', rows: (p.comparisonWidths ?? [p.clearWidth]).flatMap(clearWidthMm => p.flowLps.map(flowLps => {
      const result = lane(flowLps, clearWidthMm, p.bedZ, p.endBedZ, p.tailZ, p.length)
      return { flowLps, clearWidthMm, ...result, adverseCrestZMm: e.adverseCrestZ, endpointScreenHeadMarginMm: e.adverseCrestZ - result.requiredHead }
    })), capacityAccepted: false as const }
  })() : null
  const observationStatus = opticalStatus === 'rejected-occluded' || approachStatus === 'rejected-approach' ||
    supportWetConflicts.length > 0 || supportServiceConflicts.length > 0 ||
    (target !== null && target[2] <= g.boundaryMaximumWaterZMm) || (normalReserve !== null && normalReserve <= 0)
    ? 'rejected-observation-comparison' as const
    : opticalStatus === 'within-declared-optical-comparison' && approachStatus === 'within-declared-occupied-volume-comparison' && normalReserve !== null
      ? 'within-declared-geometry-only-warning-withheld' as const : 'withheld-missing-observation-inputs' as const
  return { schema: 'rwt-east-ground-observation-result/1' as const, caseId: choice.caseId,
    status: observationStatus,
    geometry: { ...g, clearWidthMm: 2 * g.bodyRadiusMm, targetXYZMm: target, observerEyeXYZMm: feet ? [feet[0], feet[1], feet[2] + g.observerEyeHeightMm] as const : null, solids,
      wetTerritories: g.wetTerritories.map(s => ({ ...s, boxXYSizeMm: [s.boxXYZSizeMm[0], s.boxXYZSizeMm[1], s.boxXYZSizeMm[3], s.boxXYZSizeMm[4]] as const })),
      serviceTerritories: g.serviceTerritories.map(s => ({ ...s, boxXYSizeMm: [s.boxXYZSizeMm[0], s.boxXYZSizeMm[1], s.boxXYZSizeMm[3], s.boxXYZSizeMm[4]] as const })),
      supportTerritories: g.supportTerritories.map(s => ({ ...s, boxXYSizeMm: [s.boxXYZSizeMm[0], s.boxXYZSizeMm[1], s.boxXYZSizeMm[3], s.boxXYZSizeMm[4]] as const })) },
    optical: { status: opticalStatus, rays, obstructionIds, minimumEyeHeightMm: minimumEyeHeight,
      method: 'Continuous eye-envelope sight fan; conservative X/Z bound clipped to each obstacle Y slab. Contact and uncertainty are occluded.',
      scope: g.targetSegmentXYZMm ? 'Geometric visibility of the authored clear interior segment only. Fluid containment to that segment, actual visible wet depth, lighting, flow behaviour and detection remain unproved.'
        : 'Visibility of one authored bed point only. Flow spreading, actual wetting of that point, visible wet depth, lighting and detection are unproved.' },
    approach: { status: approachStatus, connectsToObserver, segments: approach, supportWetConflicts, supportServiceConflicts,
      scope: 'Conservative swept upright body boxes on declared closed floor patches; no balance, slipping, loads, guard qualification or splash proof.' },
    warning: { status: 'withheld-actual-first-harm-and-local-water-unknown' as const, actualFirstHarm: null,
      localWaterLevelZMm: g.localWaterLevelZMm, warningActivationBasinZMm: g.warningActivationBasinZMm,
      normalDiscrimination: { status: !target ? 'withheld-missing-target' as const : target[2] <= g.boundaryMaximumWaterZMm
        ? 'rejected-permitted-boundary-water-can-wet-target' as const : 'above-mouth-bound-only-local-water-unknown' as const,
        targetBedZMm: target?.[2] ?? null, mouthBoundaryWaterZMm: g.boundaryMaximumWaterZMm,
        reserveMm: target ? target[2] - g.boundaryMaximumWaterZMm : null },
      declaredLocalNormalWaterComparison: { maximumWaterZMm: g.normalTargetWaterMaximumZMm,
        nominalSeparationMm: normalNominal, waterAllowanceMm: g.normalTargetWaterAllowanceMm, bedToleranceMm: g.bedLevelToleranceMm,
        reserveMm: normalReserve,
        status: normalReserve === null ? 'withheld-no-local-water-requirement-or-allowance' as const
          : normalReserve <= 0 ? 'rejected-target-wet-at-declared-local-water' as const : 'within-declared-local-level-comparison-only' as const },
      hypotheticalThreshold: threshold === null ? null : { zMm: threshold, reserveMm: threshold - g.warningActivationBasinZMm,
        status: threshold <= g.warningActivationBasinZMm ? 'rejected-hypothetical-harm-before-warning' as const : 'hypothetical-level-order-only' as const },
      observationBeforeHarmProved: false as const },
    endpointEnergy, wholeRouteAdmission: 'withheld' as const,
  }
}
