import { signedSimpleBeamStatics, signedElasticBeamResponse } from './beam-statics-kernel.js'
import { calculateWholeInternalUpperWallLoads } from './upper-wall-floor-kernel.js'
import { calculateUpperEnvelopeCore } from './upper-envelope-core-kernel.js'
import type { SteelPrecastGeometry, SteelPrecastSettings } from './steel-precast-kernel.js'
import type { calculatePrecastFloor } from './precast-floor-kernel.js'
import { transverseCapErection, transverseCapLintelIntersection, type calculateTransverseCapBoundary } from './transverse-cap-kernel.js'
import { calculateSteelStability } from './steel-stability-kernel.js'

type XY = readonly [number, number]
type Floor = ReturnType<typeof calculatePrecastFloor>
type TransverseCap = Pick<ReturnType<typeof calculateTransverseCapBoundary>, 'geometry' | 'stock' | 'serviceLintelJunction' | 'erection'>
export interface GravityBeam {
  readonly id: string; readonly a: XY; readonly b: XY; readonly spanMm: number
  readonly section: { readonly widthMm: number; readonly massKgM: number; readonly ixxCm4: number; readonly depthMm: number }
  readonly supportPositionsMm: readonly number[]; readonly floorReceiverId: string | null
}
export interface GravityOrigin {
  readonly id: string; readonly kind: string; readonly permanentKn: number; readonly variableKn: number
  readonly atXYMm: XY; readonly basis: string
}
export interface GravityCut {
  readonly originId: string; readonly receiverId: string; readonly permanentKn: number; readonly variableKn: number
  readonly atXYMm: XY; readonly status: 'located-cut' | 'unlocated-cut'; readonly openingTransferRequired: boolean
}
export interface GravityCouple {
  readonly originId: string; readonly interfaceId: string
  readonly permanentFirstMomentsKnm: readonly number[]; readonly variableFirstMomentsKnm: readonly number[]
}
export interface GravityPad {
  readonly id: string; readonly permanentKn?: number; readonly atXYMm: XY
  readonly receiver?: { readonly memberId: string; readonly end: 0 | 1
    readonly rectXYXYMm: readonly number[]; readonly beamContactXYXYMm: readonly number[]; readonly sourcePlanGeometryScreen: boolean
    readonly coreWallId?: string }
}
/** An explicit physical joint supplies a load path, never connection capacity.
 * Floor replacement is bounded to an increasing child-end-1 -> parent-start
 * gap on the same longitudinal receiver. Other topologies fail closed. */
export interface GravityJoint {
  readonly childId: string; readonly end: 0 | 1; readonly parentId: string
  readonly transferAtXYMm: XY; readonly floorReceiverId: string
  readonly jointIntervalMm: readonly [number, number]
  readonly plateTopContactXYXYMm: readonly number[]
  readonly plates: readonly { readonly id: string; readonly permanentKn: number; readonly atXYMm: XY }[]
}
const EPS = 1e-7

/** Exact finite JSON evidence, with ordered arrays and order-independent object keys.
 * The live erection witness is generated separately and is never replaced by the receipt.
 * Do not make the editor's browser-side admission graph depend on a Node-only hash. */
function sameFiniteErectionEvidence(live: unknown, receipt: unknown): boolean {
  if (live === null || typeof live !== 'object') {
    return (live === null || typeof live === 'string' || typeof live === 'boolean' || Number.isFinite(live)) && live === receipt
  }
  if (Array.isArray(live)) {
    return Array.isArray(receipt) && live.length === receipt.length
      && live.every((value, i) => sameFiniteErectionEvidence(value, receipt[i]))
  }
  if (receipt === null || typeof receipt !== 'object' || Array.isArray(receipt)) return false
  const prototype = Object.getPrototypeOf(receipt)
  if (prototype !== Object.prototype && prototype !== null) return false
  const a = live as Record<string, unknown>, b = receipt as Record<string, unknown>
  const definedKeys = (value: Record<string, unknown>) => Object.keys(value).filter(key => value[key] !== undefined)
  const keys = definedKeys(a)
  return keys.length === definedKeys(b).length
    && keys.every(key => Object.hasOwn(b, key) && sameFiniteErectionEvidence(a[key], b[key]))
}
/** Absolute error from replacing a finite vertical line profile by its exact
 * resultant. M(x,u) is 1-Lipschitz in load position u. For deflection, differentiate
 * the three Macaulay terms and the two fixed-height seat integration constants.
 * This deliberately loose bound also covers signed pre-existing loads/overhangs. */
export function envelopeProjectionResponseBounds(spanMm: number, seats: readonly number[], eMpa: number, ixxCm4: number, deviationKnMm: number) {
  if (![spanMm, eMpa, ixxCm4, deviationKnMm, ...seats].every(Number.isFinite) || spanMm <= 0 || eMpa <= 0 || ixxCm4 <= 0
    || deviationKnMm < 0 || seats.length !== 2 || seats[0] < 0 || seats[1] > spanMm || seats[1] <= seats[0]) throw new TypeError('Invalid finite line-projection error domain')
  const length = seats[1] - seats[0], primitiveDerivativeBound = spanMm ** 3 / (3 * length) + spanMm ** 2 / 2
  return { maximumMomentErrorKnm: deviationKnMm / 1000,
    maximumDeflectionErrorMm: 2 * primitiveDerivativeBound * (1 + spanMm / length) * 1000 / (eMpa * ixxCm4 * 1e4) * deviationKnMm }
}
const total = (rows: readonly { permanentKn: number; variableKn: number; atXYMm: XY }[]) => ({
  permanentKn: rows.reduce((v, r) => v + r.permanentKn, 0), variableKn: rows.reduce((v, r) => v + r.variableKn, 0),
  permanentFirstMomentsKnm: [0, 1].map(k => rows.reduce((v, r) => v + r.permanentKn * r.atXYMm[k] / 1000, 0)),
  variableFirstMomentsKnm: [0, 1].map(k => rows.reduce((v, r) => v + r.variableKn * r.atXYMm[k] / 1000, 0)),
})

/** Independent root/terminal accounting. Unlocated cuts and required couples
 * remain explicit obligations; balancing them does not qualify a receiver. */
export function auditWholeFloorGravity(origins: readonly GravityOrigin[], cuts: readonly GravityCut[], couples: readonly GravityCouple[]) {
  const ids = new Set(origins.map(v => v.id))
  if (ids.size !== origins.length) throw new Error('Duplicate whole-floor gravity origin')
  for (const v of [...cuts, ...couples]) if (!ids.has(v.originId)) throw new Error(`Unknown gravity origin ${v.originId}`)
  const perOrigin = origins.map(origin => {
    const delivered = total(cuts.filter(v => v.originId === origin.id)), source = total([origin])
    const correction = couples.filter(v => v.originId === origin.id)
    const permanentFirstMomentResidualKnm = source.permanentFirstMomentsKnm.map((v, k) => delivered.permanentFirstMomentsKnm[k]
      + correction.reduce((n, r) => n + r.permanentFirstMomentsKnm[k], 0) - v)
    const variableFirstMomentResidualKnm = source.variableFirstMomentsKnm.map((v, k) => delivered.variableFirstMomentsKnm[k]
      + correction.reduce((n, r) => n + r.variableFirstMomentsKnm[k], 0) - v)
    const residuals = [delivered.permanentKn - origin.permanentKn, delivered.variableKn - origin.variableKn,
      ...permanentFirstMomentResidualKnm, ...variableFirstMomentResidualKnm]
    if (residuals.some(v => !Number.isFinite(v) || Math.abs(v) > EPS)) throw new Error(`Gravity origin force/first-moment closure failed: ${origin.id}`)
    return { id: origin.id, permanentForceResidualKn: residuals[0], variableForceResidualKn: residuals[1],
      permanentFirstMomentResidualKnm, variableFirstMomentResidualKnm }
  })
  return { source: total(origins), delivered: total(cuts), perOrigin,
    maximumAbsoluteResidualKnOrKnm: Math.max(0, ...perOrigin.flatMap(v => [Math.abs(v.permanentForceResidualKn), Math.abs(v.variableForceResidualKn),
      ...v.permanentFirstMomentResidualKnm.map(Math.abs), ...v.variableFirstMomentResidualKnm.map(Math.abs)])),
    balanceIncludesExplicitUnlocatedCutsAndCoupleObligations: true as const }
}

export interface RearEastOpeningVerticalChoice {
  readonly schema: 'str-rear-east-opening-vertical-choice/1'
  readonly westBearingLengthMm: number
  readonly eastBearingLengthMm: number
}

/** The author supplies just two trial plan-support lengths. The owning
 * occupied source, not this choice, supplies the wall, aperture and axis. */
export function admitRearEastOpeningVerticalChoice(input: unknown): RearEastOpeningVerticalChoice | null {
  if (input === null) return null
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).sort().join(',') !== 'eastBearingLengthMm,schema,westBearingLengthMm') {
    throw new TypeError('Expected only the authored rear-east vertical choice and bearing lengths')
  }
  const c = input as Record<string, unknown>
  const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
  if (c.schema !== 'str-rear-east-opening-vertical-choice/1' || !positive(c.westBearingLengthMm) || !positive(c.eastBearingLengthMm)) {
    throw new TypeError('Expected two explicit finite positive rear-east trial bearing lengths in mm')
  }
  return { schema: c.schema, westBearingLengthMm: c.westBearingLengthMm, eastBearingLengthMm: c.eastBearingLengthMm }
}

function rearEastOpeningVerticalTrial(g: SteelPrecastGeometry, choice: RearEastOpeningVerticalChoice,
  apertureActions: readonly (ReturnType<typeof total> & { wallId: string; alongAxis: number; intervalMm: readonly number[]; cutCount: number })[]) {
  const wall = g.floorSupportWalls.find(w => w.id === 'rear-east'), interval = g.rearEastOpenArchPreference
  const finiteInterval = (v: readonly number[]) => v.length === 2 && v.every(Number.isFinite) && v[0] < v[1]
  if (!wall || !interval || !finiteInterval(interval) || !finiteInterval(wall.core)
    || ![...wall.a, ...wall.b].every(Number.isFinite) || wall.a[1] !== wall.b[1]
    || wall.a[1] <= wall.core[0] || wall.a[1] >= wall.core[1] || wall.holes.some(h => !finiteInterval(h))) {
    throw new TypeError('Rear-east vertical trial requires the bound occupied open-arch preference and actual wall core')
  }
  const [lo, hi] = interval, core = wall.core, axisY = wall.a[1]
  const [wallLo, wallHi] = [Math.min(wall.a[0], wall.b[0]), Math.max(wall.a[0], wall.b[0])]
  const sameInterval = (a: readonly number[]) => a[0] === lo && a[1] === hi
  const holeIndex = wall.holes.findIndex(sameInterval)
  const wanted = apertureActions.filter(a => a.wallId === wall.id && a.alongAxis === 0 && sameInterval(a.intervalMm))
  const intersectsOtherOpening = wall.holes.some(h => !sameInterval(h) && lo < h[1] && hi > h[0])
  if (wall.holes.filter(sameInterval).length !== 1 || intersectsOtherOpening || wanted.length !== 1 || !wanted[0].cutCount) {
    throw new TypeError('Rear-east vertical trial requires one exact source opening and assigned aperture action')
  }
  const source = wanted[0], west = [lo - choice.westBearingLengthMm, lo], east = [hi, hi + choice.eastBearingLengthMm]
  if ([west, east].some(x => !finiteInterval(x) || x[0] < wallLo || x[1] > wallHi
    || wall.holes.some(h => x[0] < h[1] && x[1] > h[0]))) {
    throw new TypeError('Rear-east trial bearing must fit wholly on solid source wall clear of every opening')
  }
  const [xW, xE] = [west, east].map(x => (x[0] + x[1]) / 2)
  const phase = (forceKn: number, momentsKnm: readonly number[]) => {
    const right = (momentsKnm[0] - forceKn * xW / 1000) / ((xE - xW) / 1000)
    const left = forceKn - right, deliveredX = (left * xW + right * xE) / 1000
    const deliveredY = (left + right) * axisY / 1000
    const unresolvedTransverseFirstMomentKnm = momentsKnm[1] - deliveredY
    const result = { westForceKn: left, eastForceKn: right, unresolvedTransverseFirstMomentKnm,
      forceResidualKn: left + right - forceKn, longitudinalFirstMomentResidualKnm: deliveredX - momentsKnm[0],
      transverseFirstMomentAccountingResidualKnm: deliveredY + unresolvedTransverseFirstMomentKnm - momentsKnm[1],
      trialWouldRequireUpliftRestraint: left < -EPS || right < -EPS }
    if ([right, left, unresolvedTransverseFirstMomentKnm].some(v => !Number.isFinite(v))
      || [result.forceResidualKn, result.longitudinalFirstMomentResidualKnm, result.transverseFirstMomentAccountingResidualKnm]
        .some(v => !Number.isFinite(v) || Math.abs(v) > EPS)) throw new Error('Rear-east vertical trial action balance failed')
    return result
  }
  return { schema: 'str-rear-east-opening-vertical-trial/1' as const, choice,
    sourceOpening: { id: `GROUND/${wall.id}/aperture-${holeIndex}`, wallId: wall.id, axisYMm: axisY, intervalMm: interval,
      cutCount: source.cutCount, permanentKn: source.permanentKn, variableKn: source.variableKn,
      permanentFirstMomentsKnm: source.permanentFirstMomentsKnm, variableFirstMomentsKnm: source.variableFirstMomentsKnm },
    trialPlanBearings: { west: { rectXYXYMm: [west[0], core[0], west[1], core[1]], resultantXYMm: [xW, axisY] },
      east: { rectXYXYMm: [east[0], core[0], east[1], core[1]], resultantXYMm: [xE, axisY] } },
    permanent: phase(source.permanentKn, source.permanentFirstMomentsKnm),
    variable: phase(source.variableKn, source.variableFirstMomentsKnm),
    scope: 'Known vertical aperture actions only on two trial centrelines. Transverse first-moment debt is reported, not resisted. The existing terminal ledger, former pantry cut and couple obligations are unchanged.',
    headStockSelfWeightIncluded: false as const, actualHeadOrArchGeometryAccepted: false as const,
    horizontalArchThrustComputed: false as const, transverseResistanceAccepted: false as const,
    actualContactAndMasonryResistanceAccepted: false as const, foundationTransferAccepted: false as const,
    completeLoadEnvelopeAccepted: false as const, designAdopted: false as const,
  }
}

type PantryRect = readonly [number, number, number, number]
export interface RearEastPantryContinuityChoice {
  readonly schema: 'str-rear-east-pantry-continuity-choice/1'
  readonly mode: 'retained-cut' | 'continuous-core-hypothesis'
  readonly hypotheticalCoreFootprintXYXYMm: PantryRect | null
}
export interface RearEastPantryContinuitySource {
  /** Exact rough interval of the removed leaf, not proof of infill. */
  readonly formerPantryIntervalMm: readonly number[] | null
  readonly lowerReceiver: { readonly id: string; readonly a: XY; readonly b: XY; readonly width: number;
    readonly z: readonly [number, number] } | null
}
const pantryRect = (v: unknown): v is PantryRect => Array.isArray(v) && v.length === 4
  && v.every(Number.isFinite) && v[0] < v[2] && v[1] < v[3]
const pantryInterval = (v: readonly number[] | null | undefined): v is readonly [number, number] =>
  !!v && v.length === 2 && v.every(Number.isFinite) && v[0] < v[1]

export function admitRearEastPantryContinuityChoice(input: unknown): RearEastPantryContinuityChoice | null {
  if (input === null) return null
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).sort().join(',') !== 'hypotheticalCoreFootprintXYXYMm,mode,schema') {
    throw new TypeError('Expected only the explicit rear-east former pantry continuity hypothesis')
  }
  const c = input as Record<string, unknown>
  const r = c.hypotheticalCoreFootprintXYXYMm
  if (c.schema !== 'str-rear-east-pantry-continuity-choice/1'
    || c.mode !== 'retained-cut' && c.mode !== 'continuous-core-hypothesis'
    || r !== null && (!pantryRect(r) || c.mode === 'retained-cut')) {
    throw new TypeError('Invalid rear-east former pantry continuity hypothesis')
  }
  return { schema: c.schema, mode: c.mode, hypotheticalCoreFootprintXYXYMm: r === null ? null : [...r] }
}

function rearEastPantryContinuityTrial(g: SteelPrecastGeometry, choice: RearEastPantryContinuityChoice,
  assignedApertures: readonly { aperture: { wallId: string; alongAxis: number; intervalMm: readonly number[] }; cuts: GravityCut[] }[]) {
  const input = g.rearEastPantryContinuitySource
  const wall = g.floorSupportWalls.find(w => w.id === 'rear-east'), opening = input?.formerPantryIntervalMm
  const core = wall?.core, axisY = wall?.a[1]
  const sourceBase = wall && pantryInterval(opening) && pantryInterval(core) && axisY !== undefined
    && [...wall.a, ...wall.b].every(Number.isFinite) && axisY === wall.b[1] && core[0] < axisY && axisY < core[1]
    && opening[0] >= Math.min(wall.a[0], wall.b[0]) && opening[1] <= Math.max(wall.a[0], wall.b[0])
    && wall.holes.every(pantryInterval) ? { wall, opening, core, axisY } : null
  const matchOpening = (v: readonly number[]) => sourceBase !== null && v[0] === sourceBase.opening[0] && v[1] === sourceBase.opening[1]
  const source = sourceBase && sourceBase.wall.holes.filter(matchOpening).length === 1
    && !sourceBase.wall.holes.some(h => !matchOpening(h) && h[0] < sourceBase.opening[1] && h[1] > sourceBase.opening[0])
    ? sourceBase : null
  const matching = assignedApertures.filter(a => a.aperture.wallId === source?.wall.id
    && a.aperture.alongAxis === 0 && matchOpening(a.aperture.intervalMm))
  const cuts = matching.length === 1 ? matching[0].cuts : null
  const lower = input?.lowerReceiver
  const lowerFootprint: PantryRect | null = lower && [...lower.a, ...lower.b, lower.width].every(Number.isFinite)
    && lower.a[1] === lower.b[1] && lower.b[0] > lower.a[0] && lower.width > 0 && pantryInterval(lower.z)
    ? [lower.a[0], lower.a[1] - lower.width / 2, lower.b[0], lower.b[1] + lower.width / 2] : null
  const required: PantryRect | null = source ? [source.opening[0], source.core[0], source.opening[1], source.core[1]] : null
  const assumed = choice.hypotheticalCoreFootprintXYXYMm
  const contains = (outer: PantryRect, inner: PantryRect) => inner[0] >= outer[0] - EPS && inner[1] >= outer[1] - EPS
    && inner[2] <= outer[2] + EPS && inner[3] <= outer[3] + EPS
  const sourceWallExtent: PantryRect | null = source ? [Math.min(source.wall.a[0], source.wall.b[0]), source.core[0],
    Math.max(source.wall.a[0], source.wall.b[0]), source.core[1]] : null
  const planGate = !source || !required || !cuts?.length ? 'source-cut-missing-or-unassigned'
    : choice.mode === 'retained-cut' ? 'retained-cut'
    : !assumed ? 'hypothetical-footprint-missing'
    : !sourceWallExtent || !contains(sourceWallExtent, assumed) || !contains(assumed, required)
      || source.wall.holes.some(h => !matchOpening(h) && h[0] < assumed[2] - EPS && h[1] > assumed[0] + EPS)
      ? 'hypothetical-core-does-not-cover-source-cut'
    : !lower || !lowerFootprint || !contains(lowerFootprint, assumed) ? 'no-finite-lower-plan-receiver'
    : 'hypothetical-plan-fit-contact-held'
  const baseline = cuts ? total(cuts) : null
  const projection = planGate === 'hypothetical-plan-fit-contact-held' && cuts && lower && baseline ? (() => {
    const actions = cuts.map(c => {
      const atXYMm: XY = [c.atXYMm[0], lower.a[1]]
      const offsetM = (c.atXYMm[1] - atXYMm[1]) / 1000
      return { originId: c.originId, sourceAtXYMm: c.atXYMm, atXYMm, permanentKn: c.permanentKn, variableKn: c.variableKn,
        unresolvedPermanentTransverseFirstMomentKnm: c.permanentKn * offsetM,
        unresolvedVariableTransverseFirstMomentKnm: c.variableKn * offsetM }
    })
    const projected = total(actions)
    const permanentDebtKnm = actions.reduce((n, a) => n + a.unresolvedPermanentTransverseFirstMomentKnm, 0)
    const variableDebtKnm = actions.reduce((n, a) => n + a.unresolvedVariableTransverseFirstMomentKnm, 0)
    const residuals = [projected.permanentKn - baseline.permanentKn, projected.variableKn - baseline.variableKn,
      projected.permanentFirstMomentsKnm[0] - baseline.permanentFirstMomentsKnm[0],
      projected.permanentFirstMomentsKnm[1] + permanentDebtKnm - baseline.permanentFirstMomentsKnm[1],
      projected.variableFirstMomentsKnm[0] - baseline.variableFirstMomentsKnm[0],
      projected.variableFirstMomentsKnm[1] + variableDebtKnm - baseline.variableFirstMomentsKnm[1]]
    if (residuals.some(v => !Number.isFinite(v) || Math.abs(v) > EPS)) throw new Error('Former pantry comparison lost source action equilibrium')
    return { actions, projected, permanentDebtKnm, variableDebtKnm,
      maximumAbsoluteResidualKnOrKnm: Math.max(...residuals.map(Math.abs)) }
  })() : null
  return { schema: 'str-rear-east-pantry-continuity-trial/1' as const, planGate,
    sourceOpening: source ? { wallId: source.wall.id, intervalMm: source.opening, axisYMm: source.axisY,
      cutCount: cuts?.length ?? 0, assignedCharacteristicActions: baseline } : null,
    requiredCoreFootprintXYXYMm: required, hypotheticalCoreFootprintXYXYMm: assumed,
    namedLowerGridReceiver: lower && lowerFootprint
      ? { id: lower.id, footprintXYXYMm: lowerFootprint, candidateTopMm: lower.z[1] } : null,
    hypotheticalCentrelineProjection: projection,
    missingForActualTransfer: ['HAD/STR solid-wall or infill authority with exact clear service penetrations',
      'source-bound bearing top and bottom, bedding and transfer resistance',
      'additional stock weight and verified receiver/foundation continuation'],
    currentTerminalLedgerChanged: false as const, actualContactAndMasonryResistanceAccepted: false as const,
    additionalStockSelfWeightIncluded: false as const, foundationTransferAccepted: false as const, designAdopted: false as const }
}

/** Matched nominal vertical gravity for the long and split masonry-spine arrangements.
 * Existing component wall/roof proxy loads and aggregate reactions are not
 * physical roots here. Each root retains its identity through named transfers. */
export function calculateWholeFloorGravity(g: SteelPrecastGeometry, s: SteelPrecastSettings, floor: Floor,
  beams: readonly GravityBeam[], pads: readonly GravityPad[] = [], joints: readonly GravityJoint[] = [], transverseCap: TransverseCap | null = null) {
  if (s.serviceSpineSupport !== 'masonry-ns-east' && s.rearEastOpeningVerticalTrial) {
    throw new TypeError('Rear-east vertical trial requires the supported long-NS gravity boundary')
  }
  if (s.serviceSpineSupport !== 'masonry-ns-east' && s.rearEastPantryContinuityTrial) {
    throw new TypeError('Former pantry continuity comparison requires the supported long-NS gravity boundary')
  }
  if (s.serviceSpineSupport === 'steel-cap') {
    return { status: 'unsupported' as const,
      diagnostic: 'The steel-cap control is outside the common masonry-spine whole-floor boundary', completeHouseProof: false as const }
  }
  const upper = calculateWholeInternalUpperWallLoads(g, s, floor)
  const byBeam = new Map(beams.map(b => [b.id, b]))
  if (byBeam.size !== beams.length) throw new Error('Duplicate physical steel member')
  const origins: GravityOrigin[] = [], cuts: GravityCut[] = [], couples: GravityCouple[] = []
  const diagnostics = new Set<string>()
  const finiteRect = (r: readonly number[]) => r.length === 4 && r.every(Number.isFinite) && r[0] < r[2] && r[1] < r[3]
  const containsPoint = (r: readonly number[], p: XY) => p[0] >= r[0] - EPS && p[0] <= r[2] + EPS && p[1] >= r[1] - EPS && p[1] <= r[3] + EPS
  for (const p of pads) if (p.receiver && (!finiteRect(p.receiver.rectXYXYMm) || !finiteRect(p.receiver.beamContactXYXYMm)
    || ![0, 1].includes(p.receiver.end) || typeof p.receiver.sourcePlanGeometryScreen !== 'boolean')) throw new TypeError(`Invalid finite pad interface ${p.id}`)
  const locatedPadInterfaces: Array<{ padId: string; memberId: string; end: number; reactionXYMm: XY; rectXYXYMm: readonly number[];
    beamContactXYXYMm: readonly number[]; coreWallId?: string; fullFlangeWidthMm: number; contactWidthMm: number;
    planContactContained: boolean; completePadDemand: false; belowPadLoadPathAccepted: false; receiverResistanceAccepted: false }> = []
  type Action = { originId: string; a: XY; b: XY; permanentKn: number; variableKn: number; profileDeviationKnMm?: number;
    projectedEnvelopeExtentMm?: readonly number[]; capDirectWallCoreYMm?: readonly number[] }
  const inbox = new Map<string, Action[]>()
  const axis = (b: GravityBeam) => b.a[0] === b.b[0] ? 1 : 0
  const centre = (a: XY, b: XY): XY => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const jointKey = (j: GravityJoint) => `${j.childId}/end-${j.end}->${j.parentId}`
  const split = s.serviceSpineSupport === 'masonry-ns-east-split'
  const capBeam = byBeam.get('plant-intermediate-bridge')
  const capWall = g.floorSupportWalls.find(w => w.id === 'plant-intermediate-arch')
  const capSupport = floor.topology.supports.find(p => p.id === 'plant-intermediate-cap')
  const cap = transverseCap?.geometry
  const serviceSupport = floor.topology.supports.find(p => p.id === 'service-spine-wall')
  const lintel = byBeam.get('service-spine-bridge')
  const junction = split && capSupport && capBeam
    ? transverseCapLintelIntersection(capSupport.extentMm, capSupport.atMm, capBeam.section.widthMm, lintel) : null
  const clash = junction?.coplanarServiceLintelEnvelopeOverlap ? junction.envelopeIntersectionXYXYMm : null
  const lintelId = junction?.otherMemberId
  const receiptJunction = transverseCap?.serviceLintelJunction
  if (split && (!serviceSupport || serviceSupport.openingsMm.length > 0 && (!lintel || lintel.floorReceiverId !== serviceSupport.id)
    || !junction || !receiptJunction || receiptJunction.otherMemberId !== junction.otherMemberId
    || receiptJunction.coplanarServiceLintelEnvelopeOverlap !== junction.coplanarServiceLintelEnvelopeOverlap
    || receiptJunction.gravityBranchesAreUnjoinedAtThisCrossing !== junction.coplanarServiceLintelEnvelopeOverlap
    || (junction.envelopeIntersectionXYXYMm === null) !== (receiptJunction.envelopeIntersectionXYXYMm === null)
    || junction.envelopeIntersectionXYXYMm?.length !== receiptJunction.envelopeIntersectionXYXYMm?.length
    || junction.envelopeIntersectionXYXYMm && !junction.envelopeIntersectionXYXYMm.every(
      (v, i) => Math.abs(v - (receiptJunction.envelopeIntersectionXYXYMm?.[i] ?? Infinity)) <= EPS))) {
    throw new TypeError('Split whole-floor ledger requires the finite cap/service-lintel overlap from its actual stock')
  }
  const equalBounds = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= EPS)
  if (split !== Boolean(transverseCap) || split && (!cap || !capBeam || !capWall || !capSupport
    || !equalBounds(cap.capExtentXMm, capSupport.extentMm) || cap.axisYMm !== capSupport.atMm
    || capSupport.axis !== 'y' || capBeam.floorReceiverId !== capSupport.id || capBeam.a[1] !== cap.axisYMm
    || !Number.isFinite(capBeam.section.widthMm) || Math.abs(capSupport.widthMm - capBeam.section.widthMm) > EPS
    || capBeam.b[1] !== cap.axisYMm || !equalBounds(cap.bridgePhysicalCutsXMm, [capBeam.a[0], capBeam.b[0]])
    || !equalBounds(cap.bridgeReactionCentresXMm, capBeam.supportPositionsMm.map(x => x + capBeam.a[0]))
    || !equalBounds(cap.sourceCoreYMm, capWall.core) || capWall.a[1] !== cap.axisYMm || capWall.b[1] !== cap.axisYMm
    || Math.abs(capBeam.spanMm - (capBeam.b[0] - capBeam.a[0])) > EPS
    || cap.finiteBearingTerritoriesXMm.length !== 2
    || !equalBounds(cap.finiteBearingTerritoriesXMm[0], [capBeam.a[0], cap.archXMm[0]])
    || !equalBounds(cap.finiteBearingTerritoriesXMm[1], [cap.archXMm[1], capBeam.b[0]])
    || !equalBounds(cap.bridgeReactionCentresXMm, cap.finiteBearingTerritoriesXMm.map(r => (r[0] + r[1]) / 2))
    || capWall.holes.length !== 1 || !equalBounds(capWall.holes[0], cap.archXMm)
    || cap.capExtentXMm[0] > capBeam.a[0] || cap.capExtentXMm[1] < capBeam.b[0]
    || ![transverseCap!.stock.lengthMm, transverseCap!.stock.massKg, transverseCap!.stock.permanentKn, capBeam.section.massKgM].every(Number.isFinite)
    || capBeam.section.massKgM <= 0 || Math.abs(transverseCap!.stock.lengthMm - (cap.capExtentXMm[1] - cap.capExtentXMm[0])) > EPS
    || Math.abs(transverseCap!.stock.massKg - transverseCap!.stock.lengthMm * capBeam.section.massKgM / 1000) > EPS
    || Math.abs(transverseCap!.stock.permanentKn - transverseCap!.stock.massKg * 9.81 / 1000) > EPS
    || transverseCap!.serviceLintelJunction.coplanarServiceLintelEnvelopeOverlap && (!clash || !finiteRect(clash) || !lintelId || !byBeam.has(lintelId)))) {
    throw new TypeError('Split whole-floor ledger requires the current transverse cap stock, physical bridge, masonry core and junction evidence')
  }
  const splitStage = transverseCap && cap && capSupport ? (() => {
    const samples = calculateSteelStability([], floor, s).supportLines.find(line => line.id === capSupport.id)
    if (!samples) throw new TypeError('Missing source transverse cap erection samples')
    const live = transverseCapErection(samples, cap.sourceCoreYMm[1] - cap.sourceCoreYMm[0], transverseCap.stock.permanentKn)
    if (!sameFiniteErectionEvidence(live, transverseCap.erection)) {
      throw new TypeError('Split whole-floor ledger requires erection evidence for its current floor and sampled placement')
    }
    return live
  })() : null
  const finiteXY = (p: readonly number[]) => p.length === 2 && p.every(Number.isFinite)
  const jointEnds = new Set<string>(), plateIds = new Set<string>()
  for (const j of joints) {
    const child = byBeam.get(j.childId), parent = byBeam.get(j.parentId)
    const receiver = floor.topology.supports.find(p => p.id === j.floorReceiverId)
    if (!child || !parent || child === parent || !receiver || j.end !== 1
      || jointEnds.has(`${j.childId}/${j.end}`) || !finiteXY(j.transferAtXYMm)
      || !finiteRect(j.plateTopContactXYXYMm) || j.jointIntervalMm.length !== 2
      || !j.jointIntervalMm.every(Number.isFinite) || j.jointIntervalMm[0] >= j.jointIntervalMm[1]
      || !Array.isArray(j.plates) || !j.plates.length) throw new TypeError('Invalid explicit gravity joint')
    jointEnds.add(`${j.childId}/${j.end}`)
    const n = axis(child), c = 1 - n
    const contact = j.plateTopContactXYXYMm, target = j.transferAtXYMm
    if (axis(parent) !== n || child.a[c] !== child.b[c] || parent.a[c] !== parent.b[c]
      || (receiver.axis === 'x' ? 1 : 0) !== n || child.floorReceiverId !== j.floorReceiverId
      || child.supportPositionsMm.length !== 2 || Math.abs(child.supportPositionsMm[1] - child.spanMm) > EPS
      || Math.abs(child.b[n] - j.jointIntervalMm[0]) > EPS || Math.abs(parent.a[n] - j.jointIntervalMm[1]) > EPS
      || Math.abs(target[n] - j.jointIntervalMm[1]) > EPS || Math.abs(target[c] - parent.a[c]) > parent.section.widthMm / 2 + EPS
      || Math.abs(contact[n] - j.jointIntervalMm[0]) > EPS || Math.abs(contact[n + 2] - j.jointIntervalMm[1]) > EPS
      || !containsPoint(contact, child.b) || !containsPoint(contact, target)
      || joints.some(other => other !== j && other.floorReceiverId === j.floorReceiverId
        && j.jointIntervalMm[0] < other.jointIntervalMm[1] && j.jointIntervalMm[1] > other.jointIntervalMm[0])) {
      throw new TypeError(`Unsupported finite gravity-joint geometry ${jointKey(j)}`)
    }
    for (const plate of j.plates) {
      if (typeof plate.id !== 'string' || !plate.id.trim() || plateIds.has(plate.id)
        || !Number.isFinite(plate.permanentKn) || plate.permanentKn <= 0 || !finiteXY(plate.atXYMm)
        || !containsPoint(contact, plate.atXYMm)) throw new TypeError(`Invalid physical joint plate ${jointKey(j)}`)
      plateIds.add(plate.id)
    }
    diagnostics.add(`JOINT_LOCAL_RESISTANCE_UNPROVED/${jointKey(j)}`)
  }
  const origin = (id: string, kind: string, permanentKn: number, variableKn: number, atXYMm: XY, basis: string) => {
    if (origins.some(v => v.id === id) || ![permanentKn, variableKn, ...atXYMm].every(Number.isFinite)) throw new Error(`Invalid/duplicate physical origin ${id}`)
    origins.push({ id, kind, permanentKn, variableKn, atXYMm, basis }); return id
  }
  type Aperture = { wallId: string; alongAxis: number; intervalMm: readonly number[] }
  type OpeningDomain = { aperture: Aperture; footprintMm: readonly number[] }
  const apertureCuts = new Map<string, { aperture: Aperture; cuts: GravityCut[] }>()
  type HoldReason = 'unlocated-cut' | 'multiple-wall-contacts' | 'multiple-openings' | 'not-wholly-within-opening'
  const heldOpeningCuts = new Map<string, { reason: HoldReason; cuts: GravityCut[] }>()
  const cut = (a: Action, receiverId: string, located: boolean, openingDomains: readonly OpeningDomain[] = [], wallContacts = 1) => {
    const opening = openingDomains.length > 0
    const row: GravityCut = { originId: a.originId, receiverId, permanentKn: a.permanentKn, variableKn: a.variableKn,
      atXYMm: centre(a.a, a.b), status: located ? 'located-cut' : 'unlocated-cut', openingTransferRequired: opening }
    cuts.push(row)
    if (!located) diagnostics.add(`UNLOCATED_RECEIVER/${receiverId}`)
    if (!opening) return
    diagnostics.add(`OPENING_TRANSFER_UNPROVED/${receiverId}`)
    const { aperture, footprintMm } = openingDomains[0]
    const reason = !located ? 'unlocated-cut' : wallContacts > 1 ? 'multiple-wall-contacts'
      : openingDomains.length > 1 ? 'multiple-openings'
      : footprintMm[0] < aperture.intervalMm[0] - EPS || footprintMm[1] > aperture.intervalMm[1] + EPS
        ? 'not-wholly-within-opening' : null
    if (reason) {
      const key = JSON.stringify([reason, receiverId])
      const held = heldOpeningCuts.get(key) ?? { reason, cuts: [] }
      held.cuts.push(row); heldOpeningCuts.set(key, held)
      return
    }
    const key = JSON.stringify([aperture.wallId, aperture.alongAxis, ...aperture.intervalMm])
    const group = apertureCuts.get(key) ?? { aperture, cuts: [] }
    group.cuts.push(row); apertureCuts.set(key, group)
  }
  const overlapsOpening = (footprintMm: readonly number[], h: readonly number[]) => footprintMm[0] === footprintMm[1]
    ? footprintMm[0] > h[0] && footprintMm[0] < h[1] : footprintMm[0] < h[1] && footprintMm[1] > h[0]
  const openingDomains = (wallId: string, alongAxis: number, holes: readonly (readonly number[])[], footprintMm: readonly number[],
    shouldFlag = (h: readonly number[]) => overlapsOpening(footprintMm, h)): OpeningDomain[] =>
    holes.filter(shouldFlag).map(intervalMm => ({ aperture: { wallId, alongAxis, intervalMm }, footprintMm }))
  // Uniform floor/stock intervals can be partitioned exactly, while an envelope
  // profile is already a point resultant of an independently bounded finite cell.
  const splitLine = (a: Action, n: number, edges: readonly number[], emit: (part: Action) => void) => {
    const lo = Math.min(a.a[n], a.b[n]), hi = Math.max(a.a[n], a.b[n])
    if (hi - lo <= EPS) { emit(a); return }
    const stops = [...new Set([lo, hi, ...edges.filter(x => x > lo && x < hi)])].sort((x, y) => x - y)
    for (let i = 1; i < stops.length; i++) {
      const aa: [number, number] = [...a.a], bb: [number, number] = [...a.b]
      aa[n] = stops[i - 1]; bb[n] = stops[i]
      const c = 1 - n
      const normalAt = (x: number) => a.a[c] + (a.b[c] - a.a[c]) * (x - a.a[n]) / (a.b[n] - a.a[n])
      aa[c] = normalAt(aa[n]); bb[c] = normalAt(bb[n])
      const fraction = (bb[n] - aa[n]) / (hi - lo)
      emit({ ...a, a: aa, b: bb, permanentKn: a.permanentKn * fraction, variableKn: a.variableKn * fraction })
    }
  }
  const meetsClash = (a: Action, n: number, footprint?: readonly number[]) => clash !== null && overlapsOpening(
    footprint ?? a.projectedEnvelopeExtentMm ?? [Math.min(a.a[n], a.b[n]), Math.max(a.a[n], a.b[n])], [clash[n], clash[n + 2]])
  const intoBeam = (id: string, a: Action, checkedClash = false) => {
    const b = byBeam.get(id)
    if (!b) { cut(a, `missing-beam/${id}`, false); return }
    const n = axis(b), c = 1 - n
    if (b.a[c] !== b.b[c] || b.b[n] <= b.a[n] || b.supportPositionsMm.length !== 2) throw new Error(`Unsupported physical beam ${id}`)
    if (Math.min(a.a[n], a.b[n]) < b.a[n] - EPS || Math.max(a.a[n], a.b[n]) > b.b[n] + EPS
      || Math.max(Math.abs(a.a[c] - b.a[c]), Math.abs(a.b[c] - b.a[c])) > b.section.widthMm / 2 + EPS) {
      cut(a, `outside-finite-beam-contact/${id}`, false); return
    }
    if (!checkedClash && clash && (b === capBeam || id === lintelId)) {
      splitLine(a, n, [clash[n], clash[n + 2]], row => {
        if (meetsClash(row, n)) cut(row, `unjoined-cap-lintel-overlap/${id}`, false)
        else intoBeam(id, row, true)
      })
      return
    }
    const at = centre(a.a, a.b), delta = [0, 0]; delta[c] = (at[c] - b.a[c]) / 1000
    if (Math.abs(delta[c]) > 1e-12) couples.push({ originId: a.originId, interfaceId: `${id}/transverse-load-entry`,
      permanentFirstMomentsKnm: delta.map(v => v * a.permanentKn), variableFirstMomentsKnm: delta.map(v => v * a.variableKn) })
    const projectedA: [number, number] = [...a.a], projectedB: [number, number] = [...a.b]
    projectedA[c] = projectedB[c] = b.a[c]
    const { projectedEnvelopeExtentMm: _usedOnlyAtMasonryOpening, ...beamAction } = a
    inbox.set(id, [...(inbox.get(id) ?? []), { ...beamAction, a: projectedA, b: projectedB }])
  }
  const capOwnTailOrigins = new Set<string>()
  const directTailEntryComparisons: Array<{
    originId: string; extentXMm: readonly number[]; atXYMm: XY;
    nominalFactoryBearingStripYMm: readonly [number, number] | null;
    nominalFactoryStripWithinSourceCore: boolean | null;
    directUpperWallCoreYMm: readonly number[] | null; directUpperWallCoreWithinReceiver: boolean | null;
    disposition: 'held-at-clash' | 'held-outside-core' | 'held-unresolved-distribution' | 'nominal-plan-cut';
    actualContactOrLoadSpreadAccepted: false;
  }> = []
  const intoCapTail = (a: Action) => {
    if (!cap || !capWall || !capBeam) throw new Error('Missing split cap source')
    const extent = a.projectedEnvelopeExtentMm ?? [Math.min(a.a[0], a.b[0]), Math.max(a.a[0], a.b[0])]
    const at = centre(a.a, a.b)
    const unitBearing = floor.units.find(u => `floor/${u.id}` === a.originId)?.bearings.find(b => b.supportId === capSupport!.id)
    const nominalFactoryBearingStripYMm = unitBearing && unitBearing.nominalMm > 0
      && Math.max(Math.abs(a.a[1] - unitBearing.centreMm), Math.abs(a.b[1] - unitBearing.centreMm)) <= EPS
      ? [unitBearing.centreMm - unitBearing.nominalMm / 2, unitBearing.centreMm + unitBearing.nominalMm / 2] as const : null
    const inCore = (lo: number, hi: number) => lo >= cap.sourceCoreYMm[0] - EPS && hi <= cap.sourceCoreYMm[1] + EPS
    const stripWithinCore = nominalFactoryBearingStripYMm ? inCore(...nominalFactoryBearingStripYMm) : null
    const directUpperWallCoreYMm = a.capDirectWallCoreYMm ?? null
    const directUpperWallCoreWithinReceiver = directUpperWallCoreYMm ? inCore(directUpperWallCoreYMm[0], directUpperWallCoreYMm[1]) : null
    const withinWallLength = extent[0] >= Math.min(capWall.a[0], capWall.b[0]) - EPS
      && extent[1] <= Math.max(capWall.a[0], capWall.b[0]) + EPS
    const domains = openingDomains(capWall.id, 0, capWall.holes, extent)
    const disposition = meetsClash(a, 0) ? 'held-at-clash'
      : !inCore(Math.min(a.a[1], a.b[1]), Math.max(a.a[1], a.b[1])) || !withinWallLength || domains.length > 0 || stripWithinCore === false || directUpperWallCoreWithinReceiver === false ? 'held-outside-core'
      : !(stripWithinCore === true && unitBearing?.geometryScreen === true) && !capOwnTailOrigins.has(a.originId) ? 'held-unresolved-distribution' : 'nominal-plan-cut'
    const receiverId = disposition === 'held-at-clash' ? 'unjoined-cap-lintel-overlap/plant-intermediate-cap-tail'
      : disposition === 'nominal-plan-cut' ? 'plant-intermediate-arch/continuous-cap-core-plan-cut' : `plant-intermediate-cap-tail/${disposition}`
    directTailEntryComparisons.push({ originId: a.originId, extentXMm: extent, atXYMm: at, nominalFactoryBearingStripYMm,
      nominalFactoryStripWithinSourceCore: stripWithinCore, directUpperWallCoreYMm, directUpperWallCoreWithinReceiver,
      disposition, actualContactOrLoadSpreadAccepted: false })
    cut(a, receiverId, disposition === 'nominal-plan-cut', domains)
  }
  const capEntry = (a: Action) => {
    if (!cap || !capBeam) throw new Error('Missing split cap source')
    const [start, end] = cap.capExtentXMm, [lo, hi] = cap.bridgePhysicalCutsXMm
    splitLine(a, 0, [start, lo, hi, end, ...(clash ? [clash[0], clash[2]] : [])], row => {
      const extent = row.projectedEnvelopeExtentMm ?? [Math.min(row.a[0], row.b[0]), Math.max(row.a[0], row.b[0])]
      const mid = (extent[0] + extent[1]) / 2
      if (extent[0] < start - EPS || extent[1] > end + EPS) {
        cut(row, 'outside-finite-cap-stock', false)
      } else if (extent[0] >= lo - EPS && extent[1] <= hi + EPS && mid >= lo && mid <= hi) {
        intoBeam(capBeam.id, row)
      } else if (extent[1] <= lo + EPS || extent[0] >= hi - EPS) {
        intoCapTail(row)
      } else cut(row, 'ambiguous-cap-bridge-edge', false)
    })
  }
  const jointTransfer = (j: GravityJoint, a: Action, use: string) => {
    const from = centre(a.a, a.b), to = j.transferAtXYMm
    const delta = [0, 1].map(k => (from[k] - to[k]) / 1000)
    if (delta.some(v => Math.abs(v) > 1e-12)) couples.push({ originId: a.originId,
      interfaceId: `${jointKey(j)}/${use}-offset`, permanentFirstMomentsKnm: delta.map(v => v * a.permanentKn),
      variableFirstMomentsKnm: delta.map(v => v * a.variableKn) })
    intoBeam(j.parentId, { ...a, a: to, b: to })
  }
  const support = (id: string, a: Action) => {
    const p = floor.topology.supports.find(v => v.id === id)
    if (!p) { cut(a, `missing-floor-support/${id}`, false); return }
    if (p === capSupport && cap) { capEntry(a); return }
    const n = p.axis === 'x' ? 1 : 0, c = 1 - n
    const lo = Math.min(a.a[n], a.b[n]), hi = Math.max(a.a[n], a.b[n])
    const receiverJoints = joints.filter(j => j.floorReceiverId === id)
    const receivers = beams.filter(b => b.floorReceiverId === id).map(b => ({ id: b.id, lo: b.a[n], hi: b.b[n] }))
    for (const j of receiverJoints) {
      const parent = byBeam.get(j.parentId)!
      receivers.push({ id: parent.id, lo: j.jointIntervalMm[1], hi: Math.min(parent.b[n], p.extentMm[1]) })
    }
    if (id === 'service-spine-wall') {
      const bath = byBeam.get('bath-north')
      if (bath) receivers.push({ id: bath.id, lo: bath.a[1] - bath.section.widthMm / 2, hi: bath.a[1] + bath.section.widthMm / 2 })
    }
    const emit = (from: number, to: number, fraction: number) => {
      const aa: [number, number] = [...a.a], bb: [number, number] = [...a.b]; aa[n] = from; bb[n] = to
      const row = { ...a, a: aa, b: bb, permanentKn: a.permanentKn * fraction, variableKn: a.variableKn * fraction }
      const mid = (from + to) / 2
      const gap = receiverJoints.find(j => from >= j.jointIntervalMm[0] - EPS && to <= j.jointIntervalMm[1] + EPS
        && mid > j.jointIntervalMm[0] && mid < j.jointIntervalMm[1])
      if (gap) {
        if (containsPoint(gap.plateTopContactXYXYMm, aa) && containsPoint(gap.plateTopContactXYXYMm, bb)) {
          jointTransfer(gap, row, 'floor-top-contact'); return
        }
        cut(row, `outside-joint-top-contact/${jointKey(gap)}`, false); return
      }
      const matches = receivers.filter(v => mid >= v.lo - EPS && mid <= v.hi + EPS)
      if (matches.length > 1) { cut(row, `ambiguous-beam-contact/${id}`, false); return }
      if (matches.length === 1) { intoBeam(matches[0].id, row); return }
      const located = p.material === 'masonry' && from >= p.extentMm[0] - EPS && to <= p.extentMm[1] + EPS
        && Math.max(Math.abs(aa[c] - p.atMm), Math.abs(bb[c] - p.atMm)) <= p.widthMm / 2 + EPS
      const nominalExtent = [from, to]
      // An actual envelope cell can be wider than its nominal point projection.
      // Preserve the existing cut flag but never assign from its centroid alone.
      const finiteExtent = row.projectedEnvelopeExtentMm ?? nominalExtent
      const wallId = id === 'service-spine-wall' ? 'service-spine' : id
      cut(row, id, located, openingDomains(wallId, n, p.openingsMm, finiteExtent, h => overlapsOpening(nominalExtent, h)))
    }
    if (hi - lo <= EPS) emit(lo, hi, 1)
    else {
      const stops = [...new Set([lo, hi, ...receivers.flatMap(v => [v.lo, v.hi]), ...receiverJoints.flatMap(j => [...j.jointIntervalMm]), ...p.openingsMm.flatMap(v => [...v])]
        .filter(v => v >= lo && v <= hi))].sort((a, b) => a - b)
      for (let i = 0; i < stops.length - 1; i++) emit(stops[i], stops[i + 1], (stops[i + 1] - stops[i]) / (hi - lo))
    }
  }
  const floorAction = (originId: string, r: { supportId: string; bearingCentreMm: number; crossMm: readonly number[]; permanentKn: number; variableKn: number; profileDeviationKnMm?: number;
    projectedEnvelopeExtentMm?: readonly number[] }) => {
    const p = floor.topology.supports.find(v => v.id === r.supportId)
    if (!p) throw new Error(`Missing authored floor receiver ${r.supportId}`)
    const n = p.axis === 'x' ? 1 : 0, c = 1 - n
    const a: [number, number] = [0, 0], b: [number, number] = [0, 0]
    a[n] = r.crossMm[0]; b[n] = r.crossMm[1]; a[c] = b[c] = r.bearingCentreMm
    support(r.supportId, { originId, a, b, permanentKn: r.permanentKn, variableKn: r.variableKn,
      ...(r.profileDeviationKnMm === undefined ? {} : { profileDeviationKnMm: r.profileDeviationKnMm }),
      ...(r.projectedEnvelopeExtentMm === undefined ? {} : { projectedEnvelopeExtentMm: r.projectedEnvelopeExtentMm }) })
  }
  // Only previously unassigned wall portions enter this geometric cut. Existing
  // floor/beam allocations retain priority; no mass or stiffness is invented.
  // At a true junction the union is one terminal interface, not an arbitrary
  // stiffness-free division between overlapping walls.
  const receivingWalls = [
    // Floor support extents are clipped to the floor domain. An actual wall's
    // authored body controls junctions beyond those extents.
    ...floor.topology.supports.filter(p => p.material === 'masonry'
      && !g.floorSupportWalls.some(w => p.id === w.id || p.id === `${w.id}-wall`)).map(p => ({ id: p.id,
      along: p.axis === 'x' ? 1 : 0, rect: p.axis === 'x'
        ? [p.atMm - p.widthMm / 2, p.extentMm[0], p.atMm + p.widthMm / 2, p.extentMm[1]]
        : [p.extentMm[0], p.atMm - p.widthMm / 2, p.extentMm[1], p.atMm + p.widthMm / 2], holes: p.openingsMm })),
    ...g.floorSupportWalls.map(w => {
      const along = w.a[0] === w.b[0] ? 1 : 0
      if (w.a[1 - along] !== w.b[1 - along] || w.core.length !== 2 || w.core[0] >= w.core[1]) throw new TypeError(`Unsupported receiving wall ${w.id}`)
      const lo = Math.min(w.a[along], w.b[along]), hi = Math.max(w.a[along], w.b[along])
      return { id: w.id, along, rect: along === 0 ? [lo, w.core[0], hi, w.core[1]] : [w.core[0], lo, w.core[1], hi], holes: w.holes }
    }),
  ]
  if (new Set(receivingWalls.map(w => w.id)).size !== receivingWalls.length
    || receivingWalls.some(w => !finiteRect(w.rect))) throw new TypeError('Invalid or duplicate receiving-wall footprint')
  const locatedWallJunctions: Array<{ originId: string; receiverId: string; extentMm: readonly number[];
    coreNormalMm: readonly number[]; receivingWallIds: string[]; permanentKn: number; atXYMm: XY;
    openingTransferRequired: boolean; lowerPathAndResistanceAccepted: false; junctionLoadSharingAccepted: false }> = []
  const wallJunction = (a: Action, along: number, core: readonly number[]) => {
    const normal = 1 - along, lo = Math.min(a.a[along], a.b[along]), hi = Math.max(a.a[along], a.b[along])
    const candidates = receivingWalls.filter(w => core[0] >= w.rect[normal] - EPS && core[1] <= w.rect[normal + 2] + EPS)
    const edges = [lo, hi, ...candidates.flatMap(w => [w.rect[along], w.rect[along + 2],
      ...w.holes.flatMap(h => w.along === along ? [...h] : [])])]
    const stops = [...new Set(edges.filter(v => v >= lo && v <= hi))].sort((x, y) => x - y)
    for (let i = 0; i < stops.length - 1; i++) {
      const from = stops[i], to = stops[i + 1]
      const matches = candidates.filter(w => from >= w.rect[along] - EPS && to <= w.rect[along + 2] + EPS)
      const aa: [number, number] = [...a.a], bb: [number, number] = [...a.b]; aa[along] = from; bb[along] = to
      const row = { ...a, a: aa, b: bb, permanentKn: a.permanentKn * (to - from) / (hi - lo), variableKn: 0 }
      if (!matches.length) { cut(row, `${a.originId}/unassigned-junction`, false); continue }
      const ids = matches.map(w => w.id).sort(), receiverId = `wall-junction/${ids.join('+')}`
      // A perpendicular wall's aperture must clear the full upper-wall core;
      // a parallel aperture is checked against this actual interval.
      const domains = matches.flatMap(w => openingDomains(w.id, w.along, w.holes,
        w.along === along ? [from, to] : core))
      const opening = domains.length > 0
      cut(row, receiverId, true, domains, matches.length)
      locatedWallJunctions.push({ originId: a.originId, receiverId, extentMm: [from, to], coreNormalMm: core,
        receivingWallIds: ids, permanentKn: row.permanentKn, atXYMm: centre(aa, bb), openingTransferRequired: opening,
        lowerPathAndResistanceAccepted: false, junctionLoadSharingAccepted: false })
    }
  }
  const beamRect = (b: GravityBeam) => axis(b) === 0
    ? [b.a[0], b.a[1] - b.section.widthMm / 2, b.b[0], b.a[1] + b.section.widthMm / 2]
    : [b.a[0] - b.section.widthMm / 2, b.a[1], b.a[0] + b.section.widthMm / 2, b.b[1]]
  const containedRect = (body: readonly number[], load: readonly number[]) => load[0] >= body[0] - EPS && load[1] >= body[1] - EPS
    && load[2] <= body[2] + EPS && load[3] <= body[3] + EPS
  const floorParts = [...floor.units.map(p => ({ ...p, kind: 'factory-unit' as const })),
    ...floor.closures.flatMap(p => {
      if (p.reactions.length !== 2) return []
      const supports = p.reactions.map(r => floor.topology.supports.find(s => s.id === r.supportId))
      if (supports.some(p => !p) || supports[0]!.axis !== supports[1]!.axis || p.reactions[0].bearingCentreMm === p.reactions[1].bearingCentreMm) return []
      return [{ id: p.id, rect: p.rect, direction: supports[0]!.axis === 'x' ? 'EW' : 'NS',
        bearings: p.reactions.map(r => ({ supportId: r.supportId, centreMm: r.bearingCentreMm })), kind: 'joint-closure' as const }]
    })]
  const splitBoxes = [...floorParts.map(p => p.rect), ...beams.map(beamRect), ...receivingWalls.map(w => w.rect),
    ...joints.map(j => j.plateTopContactXYXYMm),
    ...(clash ? [clash] : []),
    ...(cap && capBeam ? [[cap.capExtentXMm[0], cap.axisYMm - capBeam.section.widthMm / 2,
      cap.capExtentXMm[1], cap.axisYMm + capBeam.section.widthMm / 2]] : [])]
  const envelope = s.upperEnvelopeCore ? (() => {
    if (!g.upperEnvelopeCoreSource) throw new TypeError('Missing source-derived FIRST envelope core inventory')
    const edges = (k: number) => [...splitBoxes.flatMap(r => [r[k], r[k + 2]]),
      ...receivingWalls.filter(w => w.along === k).flatMap(w => w.holes.flatMap(h => [...h])),
      ...beams.filter(b => axis(b) === k).flatMap(b => b.supportPositionsMm.map(x => b.a[k] + x))]
    return calculateUpperEnvelopeCore(g.upperEnvelopeCoreSource, g.upperWalls, s.upperWallHeightMm, s.masonryWeightKnM3,
      s.upperEnvelopeCore, { x: edges(0), y: edges(1) })
  })() : null
  const envelopeFloorEntries: Array<{ pieceId: string; wallId: string; partId: string; permanentKn: number; atXYMm: XY; profileDeviationKnMm: number }> = []
  const envelopeRoutes: Array<{ pieceId: string; wallId: string; receiverId: string; kind: string; permanentKn: number; atXYMm: XY;
    fullOriginalCoreWidthContained: boolean; distributionAndVerticalContactAccepted: false }> = []
  if (envelope) for (const w of envelope.walls) {
    const id = origin(`envelope-core/${w.id}`, 'upper-envelope-core-stock-addition', w.permanentKn, 0, w.atXYMm,
      'Source FIRST arched/circular clear profiles and disjoint core plan stock; internal gross roots own overlaps; unlocated shared height budget, no finishes')
    for (const p of w.pieces) {
      const action: Action = { originId: id, a: p.atXYMm, b: p.atXYMm, permanentKn: p.permanentKn, variableKn: 0 }
      const normal = 1 - w.alongAxis
      const fullCoreWidth = (box: readonly number[]) => w.rectXYXYMm[normal] >= box[normal] - EPS
        && w.rectXYXYMm[normal + 2] <= box[normal + 2] + EPS
      const emitRoute = (receiverId: string, kind: string, fullOriginalCoreWidthContained: boolean) => envelopeRoutes.push({
        pieceId: p.id, wallId: w.id, receiverId, kind, permanentKn: p.permanentKn, atXYMm: p.atXYMm,
        fullOriginalCoreWidthContained, distributionAndVerticalContactAccepted: false })
      // Finite steel has priority over the generic perimeter support line.
      const onSteel = beams.filter(b => axis(b) === w.alongAxis && containedRect(beamRect(b), p.rectXYXYMm))
      if (onSteel.length > 1) { cut(action, `envelope/${w.id}/ambiguous-steel`, false); emitRoute('ambiguous-steel', 'unlocated', false); continue }
      if (onSteel.length === 1) {
        const b = onSteel[0], full = fullCoreWidth(beamRect(b))
        if (!full) diagnostics.add(`ENVELOPE_FULL_CORE_LOAD_DISTRIBUTION_REQUIRED/${w.id}/${b.id}`)
        const collision = (b === capBeam || b.id === lintelId) && meetsClash(action, w.alongAxis,
          [p.rectXYXYMm[w.alongAxis], p.rectXYXYMm[w.alongAxis + 2]])
        const receiver = collision ? `unjoined-cap-lintel-overlap/${b.id}` : b.id
        if (collision) cut(action, receiver, false)
        else intoBeam(b.id, { ...action, profileDeviationKnMm: p.profileDeviationKnMm })
        emitRoute(receiver, collision ? 'unlocated' : 'finite-steel-plan-contact', full); continue
      }
      const onWalls = receivingWalls.filter(v => containedRect(v.rect, p.rectXYXYMm))
      if (onWalls.length) {
        const names = onWalls.map(w => w.id).sort(), receiver = `wall-junction/${names.join('+')}`
        const domains = onWalls.flatMap(v => {
          const footprint = [p.rectXYXYMm[v.along], p.rectXYXYMm[v.along + 2]]
          return openingDomains(v.id, v.along, v.holes, footprint, h => footprint[0] < h[1] - EPS && footprint[1] > h[0] + EPS)
        })
        const full = onWalls.some(v => fullCoreWidth(v.rect))
        if (!full) diagnostics.add(`ENVELOPE_FULL_CORE_LOAD_DISTRIBUTION_REQUIRED/${w.id}/${receiver}`)
        cut(action, receiver, true, domains, onWalls.length); emitRoute(receiver, 'nominal-core-cell-plan-contact', full); continue
      }
      const onFloor = floorParts.filter(v => containedRect(v.rect, p.rectXYXYMm))
      if (onFloor.length === 1) {
        const part = onFloor[0], n = part.direction === 'NS' ? 1 : 0, cross = 1 - n
        const a = part.bearings[0].centreMm, b = part.bearings[1].centreMm
        if (Math.abs(b - a) <= EPS) throw new TypeError('Coincident envelope floor receivers')
        const fraction = (p.atXYMm[n] - a) / (b - a)
        const spanDeviation = w.alongAxis === n ? p.profileDeviationKnMm
          : p.permanentKn * (p.rectXYXYMm[n + 2] - p.rectXYXYMm[n]) / 4
        envelopeFloorEntries.push({ pieceId: p.id, wallId: w.id, partId: part.id, permanentKn: p.permanentKn,
          atXYMm: p.atXYMm, profileDeviationKnMm: spanDeviation })
        for (let end = 0; end < 2; end++) {
          const force = p.permanentKn * (end ? fraction : 1 - fraction)
          const crossDeviation = w.alongAxis === cross ? Math.abs(force / p.permanentKn) * p.profileDeviationKnMm
            : Math.abs(force) * (p.rectXYXYMm[cross + 2] - p.rectXYXYMm[cross]) / 4
          floorAction(id, { supportId: part.bearings[end].supportId, bearingCentreMm: part.bearings[end].centreMm,
            crossMm: [p.atXYMm[cross], p.atXYMm[cross]], permanentKn: force, variableKn: 0, profileDeviationKnMm: crossDeviation,
            projectedEnvelopeExtentMm: [p.rectXYXYMm[cross], p.rectXYXYMm[cross + 2]] })
        }
        const full = fullCoreWidth(part.rect)
        if (!full) diagnostics.add(`ENVELOPE_FULL_CORE_LOAD_DISTRIBUTION_REQUIRED/${w.id}/${part.id}`)
        emitRoute(part.id, part.kind, full); continue
      }
      const receiver = `envelope/${w.id}/${onFloor.length ? 'ambiguous-floor' : 'no-finite-plan-receiver'}`
      cut(action, receiver, false); emitRoute(receiver, 'unlocated', false)
    }
  }
  for (const p of [...floor.units, ...floor.closures]) {
    const id = origin(`floor/${p.id}`, 'floor-body-or-closure-envelope', p.permanentKn, p.variableKn,
      [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2], 'Current authored full-rectangle floor/finish/closure budgets; no hole-volume deduction')
    for (const r of p.reactions) floorAction(id, r)
  }
  for (const w of upper.walls) {
    const id = origin(`internal-wall/${w.id}`, 'gross-internal-wall-budget', w.grossPermanentKn, 0,
      w.grossCentroidXYMm, 'Source INTERNAL wall axis interval; authored height/density/finish; no opening/intersection deductions')
    for (const r of upper.receiverLoads.filter(v => v.wallId === w.id)) floorAction(id, r)
    for (const r of w.directRemainder) {
      const a: [number, number] = [...r.atXYMm], b: [number, number] = [...r.atXYMm]
      a[w.alongAxis] = r.extentMm[0]; b[w.alongAxis] = r.extentMm[1]
      const action = { originId: id, a, b, permanentKn: r.permanentKn, variableKn: 0 }
      if (r.collinearReceiverCandidates.length === 1) {
        const receiver = r.collinearReceiverCandidates[0]
        support(receiver, receiver === capSupport?.id && w.alongAxis === 0 ? { ...action, capDirectWallCoreYMm: w.coreMm } : action)
      } else wallJunction(action, w.alongAxis, w.coreMm)
    }
  }
  for (const b of beams) {
    const id = origin(`steel/${b.id}`, 'steel-selfweight', b.section.massKgM * b.spanMm * 9.81 / 1e6, 0,
      centre(b.a, b.b), 'Physical member span and authored section mass once')
    intoBeam(b.id, { originId: id, a: b.a, b: b.b, permanentKn: origins.at(-1)!.permanentKn, variableKn: 0 })
  }
  const capTails: Array<{ originId: string; extentXMm: readonly number[]; permanentKn: number }> = []
  if (cap && capBeam) for (const [side, lo, hi] of [
    ['west', cap.capExtentXMm[0], capBeam.a[0]], ['east', capBeam.b[0], cap.capExtentXMm[1]],
  ] as const) {
    if (hi - lo <= EPS) continue
    const a: XY = [lo, cap.axisYMm], b: XY = [hi, cap.axisYMm]
    const permanentKn = (hi - lo) * capBeam.section.massKgM * 9.81 / 1e6
    const originId = origin(`steel/plant-intermediate-cap-${side}-tail`, 'steel-selfweight', permanentKn, 0,
      centre(a, b), 'Untrimmed cap stock outside its separately counted local bridge; not a coordinated installed assembly')
    capTails.push({ originId, extentXMm: [lo, hi], permanentKn })
    capOwnTailOrigins.add(originId)
    capEntry({ originId, a, b, permanentKn, variableKn: 0 })
  }
  for (const j of joints) for (const plate of j.plates) {
    const id = origin(`joint-plate/${plate.id}`, 'joint-plate-selfweight', plate.permanentKn, 0, plate.atXYMm,
      'Actual authored plate mass at its own plan centroid; connection resistance remains unqualified')
    jointTransfer(j, { originId: id, a: plate.atXYMm, b: plate.atXYMm, permanentKn: plate.permanentKn, variableKn: 0 }, 'plate-selfweight')
  }
  const st = g.stair, sc = s.stairConstruction, stairAxis = st.footprintXYWHMm[0] + st.footprintXYWHMm[2] + s.stairBeamOffsetFromVoidMm
  const [headerY, midY] = st.bearingAxesYMm, westX = g.floorEnvelopeXYXYMm[0]
  const run = midY - headerY, rise = (s.firstFflMm - g.referenceGroundFflMm) / st.risers
  const pitch = Math.atan(rise / st.goingMm), flightArea = run * st.finishedFlightWidthBeforeRailMm / 1e6
  const waist = sc.waistNormalMm / Math.cos(pitch), flightG = ((waist + rise / 2) / 1000 * sc.concreteWeightKnM3 + sc.flightFinishKnM2) * flightArea
  const flightQ = sc.imposedKnM2 * flightArea
  const point = (originId: string, beamId: string, at: XY, permanentKn: number, variableKn: number) => intoBeam(beamId,
    { originId, a: at, b: at, permanentKn, variableKn })
  for (const [i, x] of st.flightCentreXMm.entries()) {
    const id = origin(`stair/flight-${i}`, 'stair-flight', flightG, flightQ, [x, (headerY + midY) / 2], 'Actual projected flight area, waist and steps, with authored finish and Q')
    if (i === 0) cut({ originId: id, a: [x, headerY], b: [x, headerY], permanentKn: flightG / 2, variableKn: flightQ / 2 }, 'ground-flight-toe', true)
    else point(id, 'stair-upper-header', [x, headerY], flightG / 2, flightQ / 2)
    point(id, 'stair-midlanding', [x, midY], flightG / 2, flightQ / 2)
  }
  const steelTop = s.firstFflMm - s.finishDepthMm - s.camberReserveMm - s.settingReserveMm - s.plankDepthMm - s.bearingBedMm
  const extraG = Math.max(0, s.firstFflMm - sc.finishDepthMm - steelTop - s.bearingBedMm - waist)
    * sc.endBlockLengthMm * st.finishedFlightWidthBeforeRailMm / 1e9 * sc.concreteWeightKnM3
  const block = origin('stair/formed-upper-end-block', 'stair-end-block', extraG, 0,
    [st.flightCentreXMm[1], headerY + sc.endBlockLengthMm / 2], 'Additional formed depth beyond the already counted inclined waist')
  const toMid = extraG * sc.endBlockLengthMm / (2 * run)
  point(block, 'stair-upper-header', [st.flightCentreXMm[1], headerY], extraG - toMid, 0)
  point(block, 'stair-midlanding', [st.flightCentreXMm[1], midY], toMid, 0)
  const landingEnd = st.landingNorthAxisYMm, area = (stairAxis - westX) * (landingEnd - midY) / 1e6
  const landingG = (sc.landingDepthMm / 1000 * sc.concreteWeightKnM3 + sc.landingFinishKnM2) * area, landingQ = sc.imposedKnM2 * area
  const landing = origin('stair/landing', 'stair-landing', landingG, landingQ, [(westX + stairAxis) / 2, (midY + landingEnd) / 2], 'Actual landing rectangle, thickness and finish once')
  intoBeam('stair-midlanding', { originId: landing, a: [westX, midY], b: [stairAxis, midY], permanentKn: landingG / 2, variableKn: landingQ / 2 })
  cut({ originId: landing, a: [westX, landingEnd], b: [stairAxis, landingEnd], permanentKn: landingG / 2, variableKn: landingQ / 2 }, 'landing-rear-wall-at-half-height', true)
  const height = steelTop - s.sections.edge.depthMm - st.groundSupportTopMm
  const post = origin('stair/post-self', 'stair-post', height * sc.postMassKgM * 9.81 / 1e6, 0, [stairAxis, midY], 'Authored post mass and actual height; incoming beam reactions are transfers')
  cut({ originId: post, a: [stairAxis, midY], b: [stairAxis, midY], permanentKn: origins.at(-1)!.permanentKn, variableKn: 0 }, 'straight-post-base', true)
  for (const p of pads) {
    if (p.permanentKn === undefined) { diagnostics.add(`PAD_SELFWEIGHT_UNQUANTIFIED/${p.id}`); continue }
    const id = origin(`pad/${p.id}`, 'declared-pad-selfweight', p.permanentKn, 0, p.atXYMm, 'Only an explicitly dimensioned selected pad; ordinary nominal contact areas do not invent mass')
    cut({ originId: id, a: p.atXYMm, b: p.atXYMm, permanentKn: p.permanentKn, variableKn: 0 }, `pad/${p.id}`, true)
  }
  // Stable scheme connections, not parsed descriptions or nearest-member rules.
  const parent = (id: string, end: number): string | null => {
    const joint = joints.find(j => j.childId === id && j.end === end)
    if (joint) return joint.parentId
    if (id === 'stair-upper-header') return end === 0 ? 'stair-west-upper-lintel' : 'stair-east-south'
    if (id === 'study-north-cap' && end === 1) return 'stair-east-south'
    if (id === 'bath-north' && end === 1) return byBeam.has('east-arch-lintel') ? 'east-arch-lintel' : null
    if (id === 'stair-midlanding' && end === 0 && byBeam.has('stair-west-sill')) return 'stair-west-sill'
    return null
  }
  const state = new Map<string, number>(), ordered: string[] = []
  const visit = (id: string) => {
    if (state.get(id) === 1) throw new Error('Cycle in physical steel gravity transfers')
    if (state.get(id) === 2) return
    state.set(id, 1)
    for (const child of beams.filter(b => [0, 1].some(i => parent(b.id, i) === id))) visit(child.id)
    state.set(id, 2); ordered.push(id)
  }
  beams.forEach(b => visit(b.id))
  const beamTransfers: Array<{ id: string; originIds: string[]; loads: Action[]; permanent: ReturnType<typeof signedSimpleBeamStatics>['summary']; variable: ReturnType<typeof signedSimpleBeamStatics>['summary']; ultimate: ReturnType<typeof signedSimpleBeamStatics>['summary']; elastic: { service: ReturnType<typeof signedElasticBeamResponse>; ultimate: ReturnType<typeof signedElasticBeamResponse>; elasticStressMpa: number; elasticYieldComparatorMpa: number; serviceDeflectionComparatorMm: number; exceedsEitherKnownLoadComparator: boolean; fullMemberAcceptance: false; supportSettlementIncluded: false; torsionAndConnectionResistanceAccepted: false; deflectionBasis: string; jointInterfaceCouplesIncluded: false; jointForceOnlyComparison: boolean; lineProjectionBound?: { service: ReturnType<typeof envelopeProjectionResponseBounds>; ultimate: ReturnType<typeof envelopeProjectionResponseBounds>; exactResultantFirstMoments: true; basis: string } } }> = []
  for (const id of ordered) {
    const b = byBeam.get(id)!, n = axis(b), rows = inbox.get(id) ?? []
    const analysed = (actions: Action[], field: 'permanentKn' | 'variableKn', factor = 1) => signedSimpleBeamStatics(b.spanMm,
      actions.filter(a => Math.abs(a.b[n] - a.a[n]) > EPS).map(a => ({ fromMm: Math.min(a.a[n], a.b[n]) - b.a[n],
        toMm: Math.max(a.a[n], a.b[n]) - b.a[n], knM: factor * a[field] * 1000 / Math.abs(a.b[n] - a.a[n]) })),
      actions.filter(a => Math.abs(a.b[n] - a.a[n]) <= EPS).map(a => ({ atMm: a.a[n] - b.a[n], kn: factor * a[field] })),
      b.supportPositionsMm as [number, number]).summary
    const ids = [...new Set(rows.map(r => r.originId))]
    const response = (gf: number, qf: number) => signedElasticBeamResponse(b.spanMm, b.section, s.steelEMpa,
      rows.filter(a => Math.abs(a.b[n] - a.a[n]) > EPS).map(a => ({ fromMm: Math.min(a.a[n], a.b[n]) - b.a[n],
        toMm: Math.max(a.a[n], a.b[n]) - b.a[n], knM: (gf * a.permanentKn + qf * a.variableKn) * 1000 / Math.abs(a.b[n] - a.a[n]) })),
      rows.filter(a => Math.abs(a.b[n] - a.a[n]) <= EPS).map(a => ({ atMm: a.a[n] - b.a[n], kn: gf * a.permanentKn + qf * a.variableKn })),
      b.supportPositionsMm as [number, number])
    const service = response(1, 1), ultimate = response(s.permanentFactor, s.variableFactor)
    const deviation = rows.reduce((v, a) => v + (a.profileDeviationKnMm ?? 0), 0)
    const serviceBound = envelopeProjectionResponseBounds(b.spanMm, b.supportPositionsMm, s.steelEMpa, b.section.ixxCm4, deviation)
    const ultimateBound = envelopeProjectionResponseBounds(b.spanMm, b.supportPositionsMm, s.steelEMpa, b.section.ixxCm4, deviation * s.permanentFactor)
    const elasticStressMpa = (ultimate.maximumMomentKnm + ultimateBound.maximumMomentErrorKnm) * 1e6 / (2 * b.section.ixxCm4 * 1e4 / b.section.depthMm)
    const serviceDeflectionComparatorMm = (b.supportPositionsMm[1] - b.supportPositionsMm[0]) / s.deflectionRatio
    beamTransfers.push({ id, originIds: ids, loads: rows, permanent: analysed(rows, 'permanentKn'), variable: analysed(rows, 'variableKn'),
      ultimate: analysed(rows.map(a => ({ ...a, permanentKn: s.permanentFactor * a.permanentKn + s.variableFactor * a.variableKn })), 'permanentKn'),
      elastic: { service, ultimate, elasticStressMpa, elasticYieldComparatorMpa: s.steelYieldMpa, serviceDeflectionComparatorMm,
        exceedsEitherKnownLoadComparator: elasticStressMpa > s.steelYieldMpa || service.maximumDeflectionMm + serviceBound.maximumDeflectionErrorMm > serviceDeflectionComparatorMm, fullMemberAcceptance: false, supportSettlementIncluded: false, torsionAndConnectionResistanceAccepted: false,
        ...(deviation ? { lineProjectionBound: { service: serviceBound, ultimate: ultimateBound, exactResultantFirstMoments: true as const,
          basis: 'Finite profile slices use exact force/centroid point resultants. Absolute moment and Macaulay deflection errors are bounded by integrated weighted positional deviations; comparators include those bounds.' } } : {}),
        jointInterfaceCouplesIncluded: false, jointForceOnlyComparison: joints.some(j => j.childId === id || j.parentId === id),
        deflectionBasis: joints.some(j => j.childId === id || j.parentId === id)
          ? 'Force-only relative bending on two fixed-height bilateral ideal seats. Exported joint offset couples, joint stiffness and support movement are excluded; no complete joint/member demand.'
          : 'Relative bending on two fixed-height bilateral ideal seats; no support movement or connection flexibility' } })
    for (const originId of ids) {
      const own = rows.filter(r => r.originId === originId), gg = analysed(own, 'permanentKn'), qq = analysed(own, 'variableKn')
      for (const end of [0, 1]) {
        const at: [number, number] = [...b.a]; at[n] += b.supportPositionsMm[end]
        const action = { originId, a: at, b: at, permanentKn: gg.reactionsKn[end], variableKn: qq.reactionsKn[end] }
        const next = parent(id, end)
        if (next) {
          const joint = joints.find(j => j.childId === id && j.end === end)
          if (joint) jointTransfer(joint, action, 'child-end')
          else intoBeam(next, action)
          continue
        }
        if (b === capBeam && cap && capWall) {
          const territory = cap.finiteBearingTerritoriesXMm[end]
          const footprint = [territory[0], cap.sourceCoreYMm[0], territory[1], cap.sourceCoreYMm[1]]
          const clear = cap.finitePierGeometryScreen && finiteRect(footprint) && containsPoint(footprint, at)
            && territory[1] - territory[0] >= s.padstoneLengthMm - EPS
            && territory[0] >= Math.min(capWall.a[0], capWall.b[0]) - EPS
            && territory[1] <= Math.max(capWall.a[0], capWall.b[0]) + EPS
            && !overlapsOpening(territory, cap.archXMm) && (!clash || !overlapsOpening(territory, [clash[0], clash[2]]))
          // Both end points are trial reactions from an ideal bilateral beam.
          // The known clash at the west seat is a held obligation, not masonry.
          cut(action, `plant-intermediate-bridge/ideal-${end ? 'east' : 'west'}-${clear ? 'pier-plan-cut' : 'seat-held'}`, clear)
          continue
        }
        if (id === lintelId && clash) {
          const seat = end === 0 ? [b.a[n], b.a[n] + 2 * b.supportPositionsMm[0]]
            : [b.a[n] + 2 * b.supportPositionsMm[1] - b.spanMm, b.b[n]]
          if (overlapsOpening(seat, [clash[n], clash[n + 2]])) {
            cut(action, `${id}/ideal-end-${end}-seat-held-at-cap-clash`, false)
            continue
          }
        }
        const padMatches = pads.filter(p => p.receiver?.memberId === id && p.receiver.end === end)
        if (padMatches.length === 1) {
          const pad = padMatches[0], r = pad.receiver!, c = r.beamContactXYXYMm
          const along = end === 0 ? [b.a[n], b.a[n] + 2 * b.supportPositionsMm[0]]
            : [b.a[n] + 2 * b.supportPositionsMm[1] - b.spanMm, b.b[n]]
          const footprint = n === 0 ? [along[0], b.a[1] - b.section.widthMm / 2, along[1], b.a[1] + b.section.widthMm / 2]
            : [b.a[0] - b.section.widthMm / 2, along[0], b.a[0] + b.section.widthMm / 2, along[1]]
          // Explicit narrow-wall seats use the actual source core intersection,
          // never a caller-supplied smaller flange or an assumed load spread.
          const coreWall = r.coreWallId === undefined ? undefined : g.floorSupportWalls.find(w => w.id === r.coreWallId)
          let coreScreen = r.coreWallId === undefined
          if (coreWall) {
            const wa = coreWall.a[0] === coreWall.b[0] ? 1 : 0
            if (wa === n && coreWall.core.length === 2 && coreWall.core.every(Number.isFinite) && coreWall.core[0] < coreWall.core[1]) {
              const caxis = 1 - n
              footprint[caxis] = Math.max(footprint[caxis], coreWall.core[0])
              footprint[caxis + 2] = Math.min(footprint[caxis + 2], coreWall.core[1])
              coreScreen = r.rectXYXYMm[n] >= Math.min(coreWall.a[n], coreWall.b[n]) - EPS
                && r.rectXYXYMm[n + 2] <= Math.max(coreWall.a[n], coreWall.b[n]) + EPS
                && r.rectXYXYMm[caxis] >= coreWall.core[0] - EPS && r.rectXYXYMm[caxis + 2] <= coreWall.core[1] + EPS
                && !coreWall.holes.some(h => r.rectXYXYMm[n] < h[1] && r.rectXYXYMm[n + 2] > h[0])
            }
          }
          const contained = coreScreen && finiteRect(footprint) && footprint.every((v, k) => Math.abs(v - c[k]) <= EPS)
            && r.sourcePlanGeometryScreen && containsPoint(r.rectXYXYMm, [c[0], c[1]])
            && containsPoint(r.rectXYXYMm, [c[2], c[3]]) && containsPoint(c, at)
          if (!locatedPadInterfaces.some(p => p.padId === pad.id && p.memberId === id && p.end === end)) {
            locatedPadInterfaces.push({ padId: pad.id, memberId: id, end, reactionXYMm: at, rectXYXYMm: r.rectXYXYMm,
              beamContactXYXYMm: c, ...(r.coreWallId === undefined ? {} : { coreWallId: r.coreWallId }),
              fullFlangeWidthMm: b.section.widthMm, contactWidthMm: c[3 - n] - c[1 - n],
              planContactContained: contained, completePadDemand: false, belowPadLoadPathAccepted: false, receiverResistanceAccepted: false })
          }
          if (contained) { cut(action, `pad/${pad.id}/beam-seat`, true); continue }
          diagnostics.add(`PAD_PLAN_CONTACT_UNRESOLVED/${pad.id}`)
        } else if (padMatches.length > 1) diagnostics.add(`AMBIGUOUS_PAD_RECEIVER/${id}/${end}`)
        const postEnd = id === 'stair-midlanding' && end === 1 || id === 'stair-east-south' && end === 1 || id === 'stair-east-north' && end === 0
        const receiver = postEnd ? 'straight-post-base' : `${id}/physical-end-${end}`
        // This is a member/end action cut, not an admitted wall/arch/soil reaction.
        cut(action, receiver, postEnd)
      }
    }
  }
  const audit = auditWholeFloorGravity(origins, cuts, couples)
  const assignedCuts = [...apertureCuts.values()].flatMap(group => group.cuts)
  const heldCuts = [...heldOpeningCuts.values()].flatMap(group => group.cuts)
  const flaggedCuts = cuts.filter(c => c.openingTransferRequired)
  const source = total(flaggedCuts), conserved = total([...assignedCuts, ...heldCuts])
  const components = (r: typeof source) => [r.permanentKn, r.variableKn, ...r.permanentFirstMomentsKnm, ...r.variableFirstMomentsKnm]
  const accounted = new Set([...assignedCuts, ...heldCuts]), partitionComponents = components(conserved)
  const residual = Math.max(...components(source).map((v, k) => Math.abs(v - partitionComponents[k])))
  if (assignedCuts.length + heldCuts.length !== flaggedCuts.length || flaggedCuts.some(c => !accounted.has(c))
    || !Number.isFinite(residual) || residual > EPS) {
    throw new Error('Opening action schedule force/first-moment closure failed')
  }
  // Only a partition of the existing vertical terminal cuts. No load is sent
  // on to jambs, no equilibrium couple is reassigned, and no resistance is admitted.
  const openingActionSchedule = {
    scope: 'Known characteristic vertical actions already flagged at lower opening cuts. Coordinates and first moments use the global plan datum. No jamb reactions, interface couples, opening selfweight or resistance.',
    total: { cutCount: flaggedCuts.length, ...source },
    apertures: [...apertureCuts.values()].map(({ aperture, cuts }) => {
      const receiverChannels = new Map<string, GravityCut[]>()
      for (const row of cuts) {
        const channel = receiverChannels.get(row.receiverId) ?? []
        channel.push(row); receiverChannels.set(row.receiverId, channel)
      }
      return { ...aperture, cutCount: cuts.length, ...total(cuts),
        receiverChannels: [...receiverChannels].map(([receiverId, rows]) => ({ receiverId, cutCount: rows.length, ...total(rows) })),
        transferAndResistanceAccepted: false as const }
    }),
    held: [...heldOpeningCuts.values()].map(({ reason, cuts }) => ({ reason, receiverId: cuts[0].receiverId,
      cutCount: cuts.length, ...total(cuts) })),
    maximumAbsolutePartitionResidualKnOrKnm: residual,
    transferAndResistanceAccepted: false as const,
  }
  const envelopeFloorProductDemands = envelope ? floor.units.map(u => {
    const n = u.direction === 'NS' ? 1 : 0, start = u.rect[n]
    const old = upper.actions.filter(a => a.partId === u.id), added = envelopeFloorEntries.filter(p => p.partId === u.id)
    const seats: [number, number] = [u.bearings[0].centreMm - start, u.bearings[1].centreMm - start]
    const analyse = (gf: number, qf: number) => signedSimpleBeamStatics(u.lengthMm, [
      { fromMm: 0, toMm: u.lengthMm, knM: (gf * u.permanentKn + qf * u.variableKn) * 1000 / u.lengthMm },
      ...old.filter(a => a.unitLoading === 'distributed').map(a => ({ fromMm: a.normalExtentMm[0] - start,
        toMm: a.normalExtentMm[1] - start, knM: gf * a.lineKnM })),
    ], [
      ...old.filter(a => a.unitLoading === 'point').map(a => ({ atMm: a.atXYMm[n] - start, kn: gf * a.forceKn })),
      ...added.map(a => ({ atMm: a.atXYMm[n] - start, kn: gf * a.permanentKn })),
    ], seats).summary
    const permanent = analyse(1, 0), variable = analyse(0, 1), ultimate = analyse(s.permanentFactor, s.variableFactor)
    const projectionErrorKnm = added.reduce((v, a) => v + a.profileDeviationKnMm, 0) / 1000
    return { id: u.id, envelopePieceIds: added.map(a => a.pieceId), permanent, variable, ultimate,
      envelopeProjectionMomentErrorKnm: projectionErrorKnm,
      ultimateMaximumMomentUpperKnm: ultimate.maximumMomentKnm + s.permanentFactor * projectionErrorKnm,
      reactionBasis: 'Exact vertical force and first moments of source core slices plus existing gross internal-wall and floor budgets',
      momentBasis: 'Exact-resultant point projection; add the explicit absolute line-profile moment-error bound',
      fullWidthDistributionAccepted: false as const, productPrestressShearAndResistanceAccepted: false as const }
  }) : undefined
  const splitCapComparison = transverseCap && cap && capBeam && splitStage ? {
    geometry: cap, stock: transverseCap.stock,
    bridgeStockAlreadyCountedMm: capBeam.spanMm,
    bridgeStockAlreadyCountedPermanentKn: origins.find(o => o.id === `steel/${capBeam.id}`)!.permanentKn,
    additionalStockTails: capTails, directTailEntryComparisons,
    junction: transverseCap.serviceLintelJunction,
    erection: { basis: splitStage.basis, cases: splitStage.cases.map(c => ({ ...c,
      signedCoreEdgeMarginMm: (cap.sourceCoreYMm[1] - cap.sourceCoreYMm[0]) / 2 - Math.abs(c.eccentricityMm) })),
      allSampledGlobalCompressionEquilibriaAvailable: splitStage.allSampledGlobalCompressionEquilibriaAvailable,
      temporaryRestraintAndLocalContactsAccepted: false as const },
    basis: 'Separate as-drawn stock counted once. Overlap entries and insufficient tail-core footprint or load spread stay held; ideal bridge reaction locations are force-only comparison cuts, not a coordinated load path.',
    joinedTransferAccepted: false as const, structuralAcceptance: false as const,
  } : null
  const obligations = [
    ...(splitCapComparison?.junction.coplanarServiceLintelEnvelopeOverlap ? [{
      code: 'STR_SPLIT_CAP_LINTEL_CLASH_HELD', objectId: 'steel/plant-intermediate-bridge', interfaceId: 'plant-intermediate-cap/service-spine-bridge',
      message: 'Untrimmed cap and lintel envelopes overlap. Keep the separate stock and held entry/seat actions; safe cuts, connection and substituted load path remain unresolved.',
    }] : []),
    ...(splitCapComparison && !splitCapComparison.erection.allSampledGlobalCompressionEquilibriaAvailable ? [{
      code: 'STR_SPLIT_CAP_ERECTION_EQUILIBRIUM_UNAVAILABLE', objectId: 'steel/plant-intermediate-bridge', interfaceId: 'plant-intermediate-cap/erection',
      message: 'At least one supplied one-sided erection sample needs restraint outside the masonry core; later masonry, grout and finishes do not stabilise that stage.',
    }] : []),
    ...(envelope ? [{ code: 'STR_UPPER_ENVELOPE_VERTICAL_CONTACT_UNQUALIFIED', objectId: 'FIRST/envelope-core', interfaceId: 'upper-envelope-core-stock',
      message: 'This is a source-derived core-stock budget. Actual wall bases, receiver bedding/camber, wallhead/roof option, finishes and hardware remain unselected; plan location does not qualify the vertical or lower path.' }] : []),
    ...upper.footprintDiagnostics,
    ...joints.map(j => ({ code: 'STR_GRAVITY_JOINT_LOCAL_RESISTANCE_REQUIRED', objectId: `steel/${j.childId}`,
      interfaceId: jointKey(j), message: `The physical top contact and force path at ${jointKey(j)} are represented. Plates, welds/bolts, local flange/web, eccentric transfer, moment/restraint and installation resistance remain unqualified.` })),
    ...beamTransfers.filter(b => b.elastic.exceedsEitherKnownLoadComparator).map(b => ({ code: 'STR_KNOWN_GRAVITY_ELASTIC_COMPARATOR_EXCEEDED',
      objectId: `steel/${b.id}`, interfaceId: b.id, message: `The known-load bending/deflection comparison is exceeded at ${b.id}; this member needs redesign before adding excluded actions.` })),
    ...beamTransfers.filter(b => [...b.elastic.service.reactionsKn, ...b.elastic.ultimate.reactionsKn].some(v => v < -EPS)).map(b => ({
      code: 'STR_KNOWN_GRAVITY_UPLIFT_RESTRAINT_REQUIRED', objectId: `steel/${b.id}`, interfaceId: b.id,
      message: `The known-load bilateral comparison requires uplift restraint at ${b.id}; excluded house weight supplies no automatic acceptance.` })),
    ...cuts.filter(c => c.status === 'unlocated-cut').map(c => ({ code: 'STR_GRAVITY_RECEIVER_UNLOCATED', objectId: c.originId, interfaceId: c.receiverId,
      message: `A physical receiving path is unresolved for ${c.originId} at ${c.receiverId}.` })),
    ...cuts.filter(c => c.openingTransferRequired).map(c => ({ code: 'STR_GRAVITY_OPENING_TRANSFER_REQUIRED', objectId: c.originId, interfaceId: c.receiverId,
      message: `Load crosses an opening at ${c.receiverId}; the arch/lintel transfer is not qualified.` })),
    ...couples.filter(c => [...c.permanentFirstMomentsKnm, ...c.variableFirstMomentsKnm].some(v => Math.abs(v) > 1e-10)).map(c => ({
      code: 'STR_GRAVITY_COUPLE_RESISTANCE_REQUIRED', objectId: c.originId, interfaceId: c.interfaceId,
      message: `The eccentric entry at ${c.interfaceId} needs an actual coupled restraint and resistance check.` })),
  ]
  return { schema: 'str-whole-floor-known-gravity-boundary/1' as const, status: 'computed-boundary-ledger' as const,
    scope: envelope ? 'Nominal source floor and closure envelopes, all INTERNAL gross upper-wall budgets plus disjoint source FIRST enclosure-core additions, physical steel, stair bodies/post and explicit pads. Added profiles preserve force/first moments with bounded beam projection error. No roof/proxy reactions or physical wall-height acceptance.'
      : 'Nominal source floor and closure envelopes, all source INTERNAL gross upper-wall budgets, physical steel, stair bodies/post and explicitly supplied pads. Every root counted once. Generic wall/roof beam challenges and RC/native reactions are not imported.',
    origins, terminalCuts: cuts, unresolvedCoupleObligations: couples, beamTransfers, locatedPadInterfaces, locatedWallJunctions, internalUpperWallInventory: upper, audit, openingActionSchedule,
    ...(splitCapComparison ? { splitCapComparison } : {}),
    ...(s.rearEastOpeningVerticalTrial ? { rearEastOpeningVerticalTrial: rearEastOpeningVerticalTrial(g, s.rearEastOpeningVerticalTrial, openingActionSchedule.apertures) } : {}),
    ...(s.rearEastPantryContinuityTrial ? { rearEastPantryContinuityTrial: rearEastPantryContinuityTrial(g, s.rearEastPantryContinuityTrial, [...apertureCuts.values()]) } : {}),
    ...(envelope ? { upperEnvelopeCoreStock: envelope, envelopeReceiverPaths: envelopeRoutes, envelopeFloorEntries, envelopeFloorProductDemands } : {}),
    ...(joints.length ? { explicitJointInterfaces: joints.map(j => ({ ...j,
      localResistanceAccepted: false as const, jointMomentCapacityAccepted: false as const })) } : {}),
    unresolvedReceiverIds: [...new Set(cuts.filter(r => r.status === 'unlocated-cut').map(r => r.receiverId))],
    excludedInventory: [envelope ? 'FIRST enclosure non-core materials/finishes/hardware and all roof cut actions; actual physical wall-height quantities' : 'FIRST exterior/court enclosure and roof cut actions', 'unquantified bearing beds, ties, core fills, fire encasement and unspecified pads',
      'permanent service/fixture loads beyond the authored finish budget', 'lower masonry/arch and foundation selfweight'],
    obligations, diagnostics: [...diagnostics], actualReceiverAndCoupleResistanceAccepted: false as const,
    completeHouseInventory: false as const, completeSignedLoadEnvelope: false as const, completeHouseProof: false as const }
}
