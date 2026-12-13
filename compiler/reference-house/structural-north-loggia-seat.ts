import { signedSimpleBeamStatics } from './current-design/beam-statics-kernel.js'
import type { EnvelopeArch } from './current-design/upper-envelope-core-kernel.js'
import { ringRoofHeight, type RingRoofSource } from './georgian/roof-surfaces.js'

type Rect = readonly [number, number, number, number]
type Box = readonly [number, number, number, number, number, number]
type XY = readonly [number, number]

const portalIds = ['portal-court', 'portal-garden'] as const
type PortalId = typeof portalIds[number]

type Capture = 'unlocated' | 'proposed'
export interface PortalEnd {
  readonly id: `${PortalId}/west` | `${PortalId}/east`
  readonly wallId: string
  readonly reactionXYMm: readonly number[]
  readonly steelContactXYXYMm: readonly number[]
  readonly padXYXYMm: readonly number[]
  readonly padTopZMm: number
  readonly padBottomZMm: number
  readonly wallCoreXMm: readonly number[]
  readonly wallExtentYMm: readonly number[]
  readonly lowerReceiver: 'compression-only-pad'
  readonly footingId: null
}

export interface NorthLoggiaSource {
  readonly roof: RingRoofSource
  readonly normalLayersMm: readonly (readonly [string, number])[]
  readonly firstFflZMm: number
  readonly steelTopZMm: number
  readonly steelBottomZMm: number
  readonly upperBedAtSteelMm: number
  readonly firstArches: readonly (EnvelopeArch & { readonly radialRingMm: number })[]
  readonly portals: readonly {
    readonly id: PortalId
    readonly wallId: string
    readonly wallFacesYMm: XY
    readonly seatYMm: number
    readonly ends: readonly [PortalEnd, PortalEnd]
    readonly contactCells: readonly { readonly id: string; readonly rect: readonly number[] }[]
  }[]
}

export interface NorthLoggiaSeatChoice {
  readonly roofRiseMm: number
  readonly primaryDepthNormalMm: number
  readonly masonryHeadZMm: number
  readonly receiverSizeMm: XY
  readonly receiverDepthMm: number
  readonly lowerBedMm: number
  readonly bearingSizeMm: XY
  readonly upperBedMm: number
  readonly soleDepthMm: number
  readonly settingEachMm: number
  readonly minimumHeelStockMm: number
  readonly heelCapture: Capture
  readonly transferToPortal: Capture
  readonly footingCapture: Readonly<Record<PortalEnd['id'], Capture>>
}

const footprint = (x: number, y: number, size: XY, setting = 0): Rect =>
  [x - size[0] / 2 - setting, y - size[1] / 2 - setting, x + size[0] / 2 + setting, y + size[1] / 2 + setting]
const area = (r: readonly number[]) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1])
const withZ = (r: Rect, lo: number, hi: number): Box => [r[0], r[1], lo, r[2], r[3], hi]
const contains = (r: Rect, a: Rect) => r[0] <= a[0] && r[1] <= a[1] && r[2] >= a[2] && r[3] >= a[3]
const intersect = (a: Rect, b: readonly number[]): Rect =>
  [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]

type RestraintWitness = Pick<NorthLoggiaSeatChoice, 'heelCapture' | 'transferToPortal' | 'footingCapture'>

const isCapture = (value: unknown): value is Capture => value === 'unlocated' || value === 'proposed'

function validateRestraintWitness(choice: RestraintWitness) {
  if (!isCapture(choice.heelCapture) || !isCapture(choice.transferToPortal)
    || Object.keys(choice.footingCapture).length !== portalIds.length * 2
    || !portalIds.every(id => isCapture(choice.footingCapture[`${id}/west`]) && isCapture(choice.footingCapture[`${id}/east`]))) {
    throw new TypeError('Expected one declared capture state at each interface')
  }
}

function validateChoice(choice: NorthLoggiaSeatChoice) {
  const { receiverSizeMm, bearingSizeMm, settingEachMm, minimumHeelStockMm, lowerBedMm, upperBedMm } = choice
  const positive = [choice.primaryDepthNormalMm, choice.masonryHeadZMm, choice.receiverDepthMm, choice.soleDepthMm,
    ...receiverSizeMm, ...bearingSizeMm]
  const nonNegative = [choice.roofRiseMm, settingEachMm, minimumHeelStockMm, lowerBedMm, upperBedMm]
  if (receiverSizeMm.length !== 2 || bearingSizeMm.length !== 2
    || ![...positive, ...nonNegative].every(Number.isFinite) || positive.some(v => v <= 0)
    || nonNegative.some(v => v < 0)) {
    throw new TypeError('Expected explicit finite seat geometry')
  }
  validateRestraintWitness(choice)
}

function compareArchEnvelope(arch: NorthLoggiaSource['firstArches'][number], sourceFirstFflZMm: number,
  [westX, eastX]: XY, headZMm: number) {
  const halfWidth = arch.width / 2, rise = arch.head - arch.spring
  if (![arch.centre, halfWidth, rise, arch.spring, arch.radialRingMm].every(Number.isFinite)
    || halfWidth <= 0 || rise <= 0 || rise > halfWidth || arch.radialRingMm <= 0) {
    throw new TypeError(`Invalid current arch envelope: ${arch.id}`)
  }
  const radius = (halfWidth ** 2 + rise ** 2) / (2 * rise)
  const outerRadius = radius + arch.radialRingMm
  const distanceX = Math.max(westX - arch.centre, arch.centre - eastX, 0)
  if (distanceX > outerRadius) return []
  const maxExtradosZMm = sourceFirstFflZMm + arch.head - radius + Math.sqrt(outerRadius ** 2 - distanceX ** 2)
  const jambClearanceMm = distanceX - halfWidth
  return [{ id: arch.id, maxExtradosZMm, headClearanceMm: headZMm - maxExtradosZMm, jambClearanceMm }]
}

/** Check one inboard section over current finite portal interfaces. A tension test exercises
 * the named interfaces independently of the unavailable signed roof response and resistance. */
export function checkNorthLoggiaSeat(source: NorthLoggiaSource, xMm: number, choice: NorthLoggiaSeatChoice | null) {
  if (!Number.isFinite(xMm) || source.portals.length !== portalIds.length
    || source.portals.some((p, i) => p.id !== portalIds[i] || p.ends[0].id !== `${p.id}/west` || p.ends[1].id !== `${p.id}/east`)) {
    throw new TypeError('Expected a finite north-loggia section and the paired court and garden portal bearings')
  }
  if (choice) validateChoice(choice)
  const basePrimary = source.normalLayersMm.find(([layer]) => layer === 'primary')?.[1]
  if (!basePrimary || !source.normalLayersMm.every(([, depth]) => Number.isFinite(depth) && depth > 0)) {
    throw new TypeError('Expected current roof layer geometry')
  }
  const cos = Math.cos(source.roof.pitchDeg * Math.PI / 180)
  if (Math.abs(source.normalLayersMm.reduce((total, [, depth]) => total + depth, 0) / cos - source.roof.buildDepth) > 1e-6) {
    throw new TypeError('Current roof layer stack does not match its source geometry')
  }
  const roof = { ...source.roof, eaves: source.roof.eaves + (choice?.roofRiseMm ?? 0),
    buildDepth: source.roof.buildDepth + ((choice?.primaryDepthNormalMm ?? basePrimary) - basePrimary) / cos }
  const roofHeight = (x: number, y: number) => ringRoofHeight(roof, x, y)
  const yMin = roof.shell - roof.courtInset - roof.overhang, yMax = roof.shell + roof.overhang
  const roofProfile = [...new Set([yMin, roof.shell - roof.courtInset, roof.shell - roof.ridgeInset, roof.shell, yMax,
    ...source.portals.flatMap(p => [p.seatYMm, ...p.wallFacesYMm])])].sort((a, b) => a - b)
    .map(yMm => ({ yMm, weatherZMm: roofHeight(xMm, yMm), undersideZMm: roofHeight(xMm, yMm) - roof.buildDepth }))
  const diagnostics: { code: string; interfaceId: string }[] = []
  const heels = source.portals.map(portal => {
    const id = `north-roof/${portal.id}`, centreXYMm = [xMm, portal.seatYMm] as const
    const masonryBaseZMm = source.steelTopZMm + source.upperBedAtSteelMm
    const { contactCells, ...portalDatum } = portal
    const portalGeometry = { ...portalDatum, steelTopZMm: source.steelTopZMm, steelBottomZMm: source.steelBottomZMm }
    if (!choice) {
      diagnostics.push({ code: 'NORTH_LOGGIA_NO_LOCATED_HEEL', interfaceId: id })
      return { id, centreXYMm, portal: portalGeometry, masonryBaseZMm: null, masonryHeadZMm: null,
        receiverBoxXYZXYZMm: null, soleBoxXYZXYZMm: null, bearingGeometryScreen: false }
    }
    const foot = footprint(...centreXYMm, choice.bearingSizeMm)
    const footWithSetting = footprint(...centreXYMm, choice.bearingSizeMm, choice.settingEachMm)
    const receiver = footprint(...centreXYMm, choice.receiverSizeMm)
    // Source wall cells are disjoint. Only those assigned to this named portal can support its receiver.
    const receiverContact = contactCells.map(cell => ({ id: cell.id, rect: intersect(receiver, cell.rect) }))
      .filter(cell => area(cell.rect) > 0)
    const unallocatedReceiverAreaMm2 = Math.max(0, area(receiver) - receiverContact.reduce((n, cell) => n + area(cell.rect), 0))
    const receiverBottom = choice.masonryHeadZMm + choice.lowerBedMm
    const receiverTop = receiverBottom + choice.receiverDepthMm
    const soleBottom = receiverTop + choice.upperBedMm, soleTop = soleBottom + choice.soleDepthMm
    const cornerYs = [footWithSetting[1], footWithSetting[3]]
    const cornerXs = [footWithSetting[0], footWithSetting[2]]
    const onNorthSlope = cornerYs.every(y => roof.shell - y <= Math.min(...cornerXs, roof.shell - cornerXs[1], y))
    // Within the ordinary north slope the minimum is at a Y-extent; never extend this check into a hip corner.
    const adverseRoofBottomZMm = onNorthSlope ? Math.min(...cornerYs.map(y => roofHeight(xMm, y))) - roof.buildDepth : null
    const heelStockAfterSettingMm = adverseRoofBottomZMm === null ? null : adverseRoofBottomZMm - soleTop
    const archComparisons = source.firstArches.filter(arch => arch.wall === portal.wallId)
      .flatMap(arch => compareArchEnvelope(arch, source.firstFflZMm,
        [receiver[0] - choice.settingEachMm, receiver[2] + choice.settingEachMm], choice.masonryHeadZMm))
    const archEnvelopeScreen = archComparisons.every(arch => arch.headClearanceMm >= 0 && arch.jambClearanceMm >= 0)
    const bearingGeometryScreen = archEnvelopeScreen && contains(receiver, footWithSetting) && unallocatedReceiverAreaMm2 < 1e-6
      && choice.masonryHeadZMm > masonryBaseZMm && heelStockAfterSettingMm !== null
      && heelStockAfterSettingMm >= choice.minimumHeelStockMm
    if (!bearingGeometryScreen) diagnostics.push({ code: 'NORTH_LOGGIA_FINITE_BEARING_REQUIRED', interfaceId: id })
    const undersideAtSoleEdgesZMm = [foot[1], foot[3]].map(y => roofHeight(xMm, y) - roof.buildDepth)
    return { id, centreXYMm, portal: portalGeometry, masonryBaseZMm, masonryHeadZMm: choice.masonryHeadZMm,
      receiverBoxXYZXYZMm: withZ(receiver, receiverBottom, receiverTop), soleBoxXYZXYZMm: withZ(foot, soleBottom, soleTop),
      receiverContact, unallocatedReceiverAreaMm2, heelStockAfterSettingMm, undersideAtSoleEdgesZMm, archComparisons, bearingGeometryScreen }
  })
  return { xMm, nominalEaveZMm: source.roof.eaves, raisedEaveZMm: roof.eaves, firstFflZMm: source.firstFflZMm,
    roofProfile, heels, diagnostics, bearingResistanceQualified: false as const }
}

/** The isolated vertical probe has zero preload and is not a roof action or a
 * capacity check. Positive values mean uplift on the steel portal. */
export function replayNorthLoggiaUplift(section: ReturnType<typeof checkNorthLoggiaSeat>,
  choice: RestraintWitness, loadedPortalId: PortalId, upliftKn: number) {
  validateRestraintWitness(choice)
  if (!portalIds.includes(loadedPortalId) || !Number.isFinite(upliftKn) || upliftKn <= 0) {
    throw new TypeError('Expected a named court or garden heel and a positive isolated uplift probe')
  }
  const diagnostics: { code: string; interfaceId: string }[] = []
  const portals = section.heels.map(heel => {
    const portal = heel.portal, loaded = portal.id === loadedPortalId
    const [westX, eastX] = portal.ends.map(p => p.reactionXYMm[0])
    if (section.xMm < westX || section.xMm > eastX) throw new TypeError(`Outside finite portal support span: ${portal.id}`)
    const model = signedSimpleBeamStatics(eastX - westX, [], loaded ? [{ atMm: section.xMm - westX, kn: -upliftKn }] : [])
    if (loaded && !heel.bearingGeometryScreen) {
      diagnostics.push({ code: 'NORTH_LOGGIA_HEEL_GEOMETRY_UNRESOLVED', interfaceId: heel.id })
    }
    if (loaded && choice.heelCapture === 'unlocated') {
      diagnostics.push({ code: 'NORTH_LOGGIA_HEEL_CAPTURE_MISSING', interfaceId: `${heel.id}/heel-to-receiver` })
    }
    if (loaded && choice.transferToPortal === 'unlocated') {
      diagnostics.push({ code: 'NORTH_LOGGIA_TRANSFER_TO_PORTAL_MISSING', interfaceId: `${portal.id}/receiver-to-steel` })
    }
    const bearings = portal.ends.map((end, i) => {
      const nominalBearingTensionProbeKn = Math.max(0, -model.summary.reactionsKn[i])
      const lowerCapture = choice.footingCapture[end.id]
      if (nominalBearingTensionProbeKn > 0 && lowerCapture === 'unlocated') {
        diagnostics.push({ code: 'NORTH_LOGGIA_LOWER_RESTRAINT_MISSING', interfaceId: `${end.id}/steel-to-lower-restraint` })
      }
      return { id: end.id, nominalBearingTensionProbeKn, lowerCapture }
    })
    return { id: portal.id, appliedUpliftKn: loaded ? upliftKn : 0,
      equilibriumResidualKn: model.summary.equilibriumResidualKn, momentResidualKnm: model.summary.momentResidualKnm, bearings }
  })
  return { loadedPortalId, upliftKn, basis: 'isolated-topology-probe-at-nominal-compression-resultant-axes-with-zero-preload' as const,
    portals, diagnostics, syntheticPathContinuous: diagnostics.length === 0,
    successorRodForcesCalculated: false as const, signedRoofActionsAdmitted: false as const, restraintResistanceQualified: false as const, foundationAnchorsAuthored: false as const }
}
