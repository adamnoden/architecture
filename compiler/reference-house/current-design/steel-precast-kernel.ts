import { admitNorthRoofSeatChoice, calculateNorthRoofSeat, type NorthRoofSeatChoice, type NorthRoofSeatSource } from './north-roof-seat-kernel.js'
import { admitRearEndPlateSettings, calculateRearEndPlateGeometry, type RearEndPlateSettings } from './rear-endplate-kernel.js'
import { admitOccupiedUpperWallEdits, applyOccupiedUpperWallEdits, type OccupiedUpperWallEdits } from './occupied-upper-wall-edits.js'
import { admitRearEastOpeningVerticalChoice, admitRearEastPantryContinuityChoice, calculateWholeFloorGravity, type RearEastOpeningVerticalChoice, type RearEastPantryContinuityChoice, type RearEastPantryContinuitySource } from './whole-floor-gravity-kernel.js'
import { admitEnvelopeCoreChoice, type EnvelopeCoreChoice, type EnvelopeCoreSource } from './upper-envelope-core-kernel.js'
import { admitSteelGroundCutSettings, type SteelGroundCutSettings } from './steel-precast-ground-settings.js'
import { elasticBeamResponse } from './beam-statics-kernel.js'
import { admitPrecastLayoutSettings, calculatePrecastFloor, type PrecastLayoutSettings } from './precast-floor-kernel.js'
import { admitPortalBearingSettings, calculatePortalBearings, portalSupportGeometry, type PortalBearingSettings } from './portal-bearing-kernel.js'
import { admitSteelSection, admitSteelStabilitySettings, calculateSteelStability, type SteelSection, type SteelStabilitySettings } from './steel-stability-kernel.js'
import { admitStairWestBearingSettings, stairWestBearingGeometry, calculateStairWestBearing, type StairWestBearingSettings } from './stair-bearing-kernel.js'
import { calculateEastUpperWallLoads } from './upper-wall-floor-kernel.js'
import { calculateTransverseCapBoundary } from './transverse-cap-kernel.js'
import { calculateMasonrySpineBoundary } from './masonry-spine-kernel.js'
import { calculateServiceSpine } from './service-spine-kernel.js'
export type { SteelSection } from './steel-stability-kernel.js'
/** Conventional simply-supported comparison. No filesystem, UI or inherited RC reactions. */
export interface PrecastStairConstruction {
  readonly waistNormalMm: number
  readonly landingDepthMm: number
  readonly concreteWeightKnM3: number
  readonly flightFinishKnM2: number
  readonly landingFinishKnM2: number
  readonly imposedKnM2: number
  readonly finishDepthMm: number
  readonly endBlockLengthMm: number
  readonly postWidthMm: number
  readonly postMassKgM: number
  readonly postAreaCm2: number
  readonly postIxxCm4: number
}
const stairConstructionFields = ['waistNormalMm', 'landingDepthMm', 'concreteWeightKnM3', 'flightFinishKnM2',
  'landingFinishKnM2', 'imposedKnM2', 'finishDepthMm', 'endBlockLengthMm', 'postWidthMm', 'postMassKgM', 'postAreaCm2', 'postIxxCm4'] as const
export interface SteelPrecastSettings {
  readonly schema: 'str-steel-precast-settings/8' | 'str-steel-precast-settings/9' | 'str-steel-precast-settings/10'
  readonly northRoofSeat?: NorthRoofSeatChoice | null
  readonly upperEnvelopeCore?: EnvelopeCoreChoice | null
  readonly rearEastOpeningVerticalTrial?: RearEastOpeningVerticalChoice | null
  readonly rearEastPantryContinuityTrial?: RearEastPantryContinuityChoice | null
  readonly rearEndPlate?: RearEndPlateSettings | null
  readonly upperWallEdits: OccupiedUpperWallEdits
  readonly groundCut: SteelGroundCutSettings | null
  readonly bathWestPad: { readonly lengthMm: number; readonly depthMm: number; readonly requiredNominalBearingMm: number; readonly requiredRemainingBearingMm: number }
  readonly serviceSpineSupport: 'steel-cap' | 'masonry-ns-east' | 'masonry-ns-east-split'
  readonly layout: PrecastLayoutSettings
  readonly portalBearing: PortalBearingSettings
  readonly stability: SteelStabilitySettings
  readonly stairWestBearing: StairWestBearingSettings
  readonly caseId: string
  readonly firstFflMm: number
  readonly groundCeilingMm: number
  readonly plankDepthMm: number
  readonly plankSelfWeightKnM2: number
  readonly finishDepthMm: number
  readonly finishLoadKnM2: number
  readonly camberReserveMm: number
  readonly settingReserveMm: number
  readonly bearingBedMm: number
  readonly soffitReserveMm: number
  readonly fireSideMm: number
  readonly portalPlacement: 'beside-planks' | 'below-planks'
  readonly bathReceiver: 'pier-lintel' | 'direct-wall'
  readonly nominalSteelBearingMm: number
  readonly opposedJointMm: number
  readonly bearingToleranceEachMm: number
  readonly steelYieldMpa: number
  readonly steelEMpa: number
  readonly permanentFactor: number
  readonly variableFactor: number
  readonly imposedLoadKnM2: number
  readonly deflectionRatio: number
  readonly masonryWeightKnM3: number
  readonly plasterWeightKnM3: number
  readonly upperWallHeightMm: number
  readonly plasterEachMm: number
  readonly roofPermanentChallengeKnM2: number
  readonly roofVariableChallengeKnM2: number
  readonly stairConstruction: PrecastStairConstruction
  readonly stairBeamOffsetFromVoidMm: number
  readonly padstoneLengthMm: number
  readonly padstoneWidthMm: number
  readonly minimumArchClearanceMm: number
  readonly sections: Readonly<Record<'floor' | 'edge' | 'portal' | 'sill' | 'lintel', SteelSection>>
}
export const steelPrecastStageFields = ['schema', 'northRoofSeat', 'rearEndPlate', 'upperEnvelopeCore', 'rearEastOpeningVerticalTrial', 'rearEastPantryContinuityTrial', 'upperWallEdits', 'groundCut', 'bathWestPad', 'serviceSpineSupport', 'layout', 'portalBearing', 'stability', 'stairWestBearing', 'caseId', 'firstFflMm', 'groundCeilingMm', 'plankDepthMm',
  'plankSelfWeightKnM2', 'finishDepthMm', 'finishLoadKnM2', 'camberReserveMm', 'settingReserveMm',
  'bearingBedMm', 'soffitReserveMm', 'fireSideMm', 'portalPlacement', 'bathReceiver', 'nominalSteelBearingMm',
  'opposedJointMm', 'bearingToleranceEachMm', 'steelYieldMpa', 'steelEMpa', 'permanentFactor',
  'variableFactor', 'imposedLoadKnM2', 'deflectionRatio', 'masonryWeightKnM3', 'plasterWeightKnM3',
  'upperWallHeightMm', 'plasterEachMm', 'roofPermanentChallengeKnM2', 'roofVariableChallengeKnM2',
  'stairConstruction', 'stairBeamOffsetFromVoidMm', 'padstoneLengthMm', 'padstoneWidthMm',
  'minimumArchClearanceMm', 'sections'] as const

export function admitSteelPrecastSettings(input: unknown): SteelPrecastSettings {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected steel/precast settings')
  const value = input as Record<string, unknown>
  if (typeof value.schema !== 'string' || !['str-steel-precast-settings/8', 'str-steel-precast-settings/9', 'str-steel-precast-settings/10'].includes(value.schema)) throw new TypeError('Unsupported steel/precast case schema')
  const fields = steelPrecastStageFields.filter(k => (k !== 'northRoofSeat' || Object.hasOwn(value, k))
    && (k !== 'rearEndPlate' || value.schema !== 'str-steel-precast-settings/8')
    && (k !== 'upperEnvelopeCore' || value.schema === 'str-steel-precast-settings/10')
    && (k !== 'rearEastOpeningVerticalTrial' && k !== 'rearEastPantryContinuityTrial'
      || value.schema === 'str-steel-precast-settings/10' && Object.hasOwn(value, k)))
  if (Object.keys(value).length !== fields.length || fields.some(key => !Object.hasOwn(value, key))) {
    throw new TypeError('Steel/precast settings require exactly the authored fields; derived identities are not editable')
  }
  if (typeof value.serviceSpineSupport !== 'string' || !['steel-cap', 'masonry-ns-east', 'masonry-ns-east-split'].includes(String(value.serviceSpineSupport)) || typeof value.caseId !== 'string' || !value.caseId.trim()
    || !['beside-planks', 'below-planks'].includes(String(value.portalPlacement))
    || !['pier-lintel', 'direct-wall'].includes(String(value.bathReceiver))) throw new TypeError('Unsupported steel/precast case')
  for (const key of steelPrecastStageFields) {
    if (['schema', 'northRoofSeat', 'rearEndPlate', 'upperEnvelopeCore', 'rearEastOpeningVerticalTrial', 'rearEastPantryContinuityTrial', 'upperWallEdits', 'groundCut', 'bathWestPad', 'serviceSpineSupport', 'layout', 'portalBearing', 'stability', 'stairWestBearing', 'caseId', 'portalPlacement', 'bathReceiver', 'sections', 'stairConstruction'].includes(key)) continue
    if (typeof value[key] !== 'number' || !Number.isFinite(value[key]) || value[key] < 0) throw new TypeError(`Invalid finite nonnegative ${key}`)
  }
  const s = value as unknown as SteelPrecastSettings
  if (!s.bathWestPad || Object.keys(s.bathWestPad).sort().join(',') !== 'depthMm,lengthMm,requiredNominalBearingMm,requiredRemainingBearingMm'
    || Object.values(s.bathWestPad).some(v => !Number.isFinite(v) || v <= 0)
    || s.bathWestPad.requiredRemainingBearingMm > s.bathWestPad.requiredNominalBearingMm) throw new TypeError('Unsupported bath west pad settings')
  if (Object.hasOwn(s, 'northRoofSeat')) admitNorthRoofSeatChoice(s.northRoofSeat)
  if (s.schema !== 'str-steel-precast-settings/8') admitRearEndPlateSettings(s.rearEndPlate)
  if (s.schema === 'str-steel-precast-settings/10') admitEnvelopeCoreChoice(s.upperEnvelopeCore)
  if (Object.hasOwn(s, 'rearEastOpeningVerticalTrial')) admitRearEastOpeningVerticalChoice(s.rearEastOpeningVerticalTrial)
  if (Object.hasOwn(s, 'rearEastPantryContinuityTrial')) admitRearEastPantryContinuityChoice(s.rearEastPantryContinuityTrial)
  admitOccupiedUpperWallEdits(s.upperWallEdits)
  admitSteelGroundCutSettings(s.groundCut)
  admitPrecastLayoutSettings(s.layout)
  admitPortalBearingSettings(s.portalBearing)
  admitSteelStabilitySettings(s.stability)
  admitStairWestBearingSettings(s.stairWestBearing)
  if (s.firstFflMm <= s.groundCeilingMm || s.plankDepthMm <= 0 || s.steelEMpa <= 0 || s.steelYieldMpa <= 0
    || s.deflectionRatio <= 0 || s.padstoneLengthMm <= 0 || s.padstoneWidthMm <= 0
    || s.permanentFactor < 1 || s.variableFactor < 1) throw new TypeError('Unsupported comparison dimensions or action factors')
  if (!s.stairConstruction || Object.keys(s.stairConstruction).sort().join(',') !== [...stairConstructionFields].sort().join(',')
    || stairConstructionFields.some(k => !Number.isFinite(s.stairConstruction[k]) || s.stairConstruction[k] <= 0)) throw new TypeError('Unsupported positive stair construction')
  if (!s.sections || Object.keys(s.sections).sort().join(',') !== 'edge,floor,lintel,portal,sill') throw new TypeError('Expected five explicit section roles')
  for (const section of Object.values(s.sections)) admitSteelSection(section)
  return structuredClone(s)
}

export interface BeamLoad {
  readonly fromMm: number
  readonly toMm: number
  readonly permanentKnM: number
  readonly variableKnM: number
  readonly source: string
}
export interface BeamPoint {
  readonly atMm: number
  readonly permanentKn: number
  readonly variableKn: number
  readonly source: string
}
export interface BeamModel {
  readonly id: string
  readonly role: 'floor' | 'edge' | 'portal' | 'sill' | 'lintel'
  readonly a: readonly [number, number]
  readonly b: readonly [number, number]
  readonly supports: readonly [string, string]
  readonly floorTributaryMm: number
  readonly wallCoreMm: number
  readonly wallLoadedLengthMm: number
  readonly roofTributaryMm: number
}

/** Macaulay integration: exact equilibrium and elastic deflection, constant EI, downward loads only. */
export function analyseSimpleBeam(spanMm: number, section: Pick<SteelSection, 'ixxCm4'>, eMpa: number,
  loads: readonly { fromMm: number; toMm: number; knM: number }[], points: readonly { atMm: number; kn: number }[],
  supportPositionsMm: readonly [number, number] = [0, spanMm]) {
  return elasticBeamResponse(spanMm, section, eMpa, loads, points, supportPositionsMm)
}

export interface SteelPrecastGeometry {
  readonly northRoofSeatSource?: Omit<NorthRoofSeatSource, 'coreCells' | 'pads' | 'currentFirstFflMm' | 'stockHeightBudgetMm' | 'proposedMasonryBaseZMm' | 'portalSection' | 'internalWallFinishBoxesXYXYMm'>
  readonly upperEnvelopeCoreSource?: EnvelopeCoreSource
  readonly rearEastOpenArchPreference?: readonly number[]
  readonly rearEastPantryContinuitySource?: RearEastPantryContinuitySource
  readonly floorSupportWalls: readonly { readonly id: string; readonly a: readonly [number, number]; readonly b: readonly [number, number]; readonly core: readonly number[]; readonly holes: readonly (readonly number[])[] }[]
  readonly upperWalls: readonly { readonly id: string; readonly a: readonly [number, number]; readonly b: readonly [number, number]; readonly core: readonly number[]; readonly faceFinish: readonly number[] }[]
  readonly serviceRiserReservationXYWHMm: readonly number[] | null
  readonly easternFloorPenetrationRequirements: readonly { readonly id: string; readonly rectXYXYMm: readonly number[]; readonly status: string }[]
  readonly floorLiningDepthMm: number
  readonly floorOuterOpenings: { readonly south: readonly (readonly number[])[]; readonly north: readonly (readonly number[])[]; readonly courtWest: readonly (readonly number[])[]; readonly courtEast: readonly (readonly number[])[]; readonly courtSouth: readonly (readonly number[])[] }
  readonly referenceGroundFflMm: number
  readonly referenceFirstFflMm: number
  readonly referenceAtticDatumMm: number
  readonly referenceEavesMm: number
  readonly referenceRidgeMm: number
  readonly stair: {
    readonly risers: number; readonly goingMm: number; readonly footprintXYWHMm: readonly number[]; readonly finishedFlightWidthBeforeRailMm: number
    readonly bearingAxesYMm: readonly number[]; readonly flightCentreXMm: readonly number[]; readonly landingNorthAxisYMm: number
    readonly sourcePostXYWHMm: readonly number[]; readonly westSillXYWHMm: readonly number[]; readonly headerFloorTributaryMm: number
    readonly finishedWestEdgeMm: number; readonly referenceWindowSillMm: number; readonly referenceWindowHeadMm: number
    readonly referenceGuardBaseMm: number; readonly referenceUpperHeadroomMm: number; readonly groundSupportTopMm: number
    readonly westWindowYMm: readonly number[]; readonly guardLegsYMm: readonly number[]
    readonly referenceGuardBasePlateXMm: readonly number[]; readonly referenceGuardSubstrate: string
    readonly referenceWestSillZMm: readonly number[]
    readonly upperWindowYMm: readonly number[]; readonly upperWindowOuterCrownMm: number
    readonly allWestOpeningsYMm: readonly (readonly number[])[]; readonly westRoofTributaryMm: number
    readonly southWallExtentXMm: readonly number[]; readonly southWallOpeningsXMm: readonly (readonly number[])[]
    readonly southWallCoreYMm: readonly number[]
  }
  readonly entranceVoidXYWHMm: readonly number[]
  readonly archOuterCrownMm: number
  readonly loggiaSoffitLayersMm: number
  readonly floorEnvelopeXYXYMm: readonly number[]
  readonly courtXYWHMm: readonly number[]
  readonly floorFields: readonly { readonly id: string; readonly rectangleXYXYMm: readonly number[]; readonly direction: string; readonly spanMm: number }[]
  readonly grossSourceFloorAreaM2: number
  readonly bridgeAreaM2: number
  readonly residualAreaM2: number
  readonly westGallerySupportXMm: number
  readonly rearReceivingWall: { readonly axisYMm: number; readonly coreYMm: readonly number[]; readonly extentXMm: readonly number[]; readonly openingsXMm: readonly (readonly number[])[] }
  readonly eastArchReceiver: { readonly wallAxisXMm: number; readonly coreWidthMm: number; readonly finishedInsideXMm: number;
    readonly openingYMm: readonly number[]; readonly archOuterCrownMm: number; readonly groundSupportAxesYMm: readonly number[];
    readonly allOpeningsYMm: readonly (readonly number[])[]; readonly floorTributaryMm: number; readonly roofTributaryMm: number }
  readonly beams: readonly BeamModel[]
}

export function calculateSteelPrecast(sourceGeometry: SteelPrecastGeometry, input: unknown) {
  const s = admitSteelPrecastSettings(input)
  const geometry = portalSupportGeometry(applyOccupiedUpperWallEdits(sourceGeometry, s.upperWallEdits), s)
  const rearEndPlate = calculateRearEndPlateGeometry(geometry, s)
  const precastFloor = calculatePrecastFloor(geometry, s)
  const er = geometry.eastArchReceiver
  const masonrySpine = s.serviceSpineSupport !== 'steel-cap'
  const spineId = masonrySpine ? 'service-spine-wall' : 'service-spine-cap'
  const upperWallFloor = calculateEastUpperWallLoads(geometry, s, precastFloor)
  const spineWall = geometry.floorSupportWalls.find(w => w.id === 'service-spine')!
  const bathGeometry = geometry.beams.find(v => v.id === 'bath-north')!
  const bathRemapYMm = [bathGeometry.a[1] - s.sections.floor.widthMm / 2, bathGeometry.a[1] + s.sections.floor.widthMm / 2]
  const bathRemap = masonrySpine ? precastFloor.receiverLoads.find(v => v.id === spineId)!.loads.flatMap(r => {
    const lo = Math.max(r.crossMm[0], bathRemapYMm[0]), hi = Math.min(r.crossMm[1], bathRemapYMm[1])
    return hi <= lo ? [] : [{ ...r, crossMm: [lo, hi] as const,
      permanentKn: r.permanentKn * (hi - lo) / (r.crossMm[1] - r.crossMm[0]),
      variableKn: r.variableKn * (hi - lo) / (r.crossMm[1] - r.crossMm[0]) }]
  }) : []
  const bathUpperRemap = masonrySpine ? upperWallFloor.walls.filter(w => w.alongAxis === 1 && w.axisNormalMm === bathGeometry.a[0])
    .flatMap(w => w.directRemainder.flatMap((r, i) => {
      const lo = Math.max(r.extentMm[0], bathRemapYMm[0]), hi = Math.min(r.extentMm[1], bathRemapYMm[1])
      return hi <= lo ? [] : [{ id: `${w.id}/${i}`, permanentKn: w.lineKnM * (hi - lo) / 1000, variableKn: 0,
        atXYMm: [r.atXYMm[0], (lo + hi) / 2] as const }]
    })) : []
  // Shift a narrow lintel roomward only as far as necessary to keep its fire envelope out of the cold-side layers.
  const eastLintelHalfMm = s.sections.lintel.widthMm / 2 + s.fireSideMm
  const eastLintelAxisXMm = er.wallAxisXMm - Math.max(0, eastLintelHalfMm - er.coreWidthMm / 2)
  const screenBeam = (beam: BeamModel, extraLoads: BeamLoad[] = [], points: BeamPoint[] = [],
    supportDetail?: { positionsMm: readonly [number, number]; areasMm2: readonly [number, number]; sourceAxisDomainMm?: readonly [number, number] }) => {
    const section = s.sections[beam.role], spanMm = Math.hypot(beam.b[0] - beam.a[0], beam.b[1] - beam.a[1])
    const directBeam = beam.role === 'portal' && s.portalBearing.support === 'masonry-padstones'
    const portalWall = (id: string) => geometry.floorSupportWalls.find(w => w.id === id)!
    const bearingLengthsMm = directBeam ? [portalWall('loggia-west-weather').core[1] - beam.a[0], beam.b[0] - portalWall('loggia-east-weather').core[0]] : [0, 0]
    const supportPositionsMm = supportDetail?.positionsMm ?? [bearingLengthsMm[0] / 2, spanMm - bearingLengthsMm[1] / 2] as const
    const supportSpanMm = supportPositionsMm[1] - supportPositionsMm[0]
    const nominalSupportAreasMm2 = supportDetail?.areasMm2 ?? (directBeam ? bearingLengthsMm.map(v => v * section.widthMm) : [0, 1].map(() => s.padstoneLengthMm * s.padstoneWidthMm))
    const receiverId = ({ 'stair-east-south': 'stair-edge', 'stair-east-north': 'stair-edge', 'stair-upper-header': 'stair-header',
      'east-arch-lintel': 'outer-east', 'stair-west-upper-lintel': 'outer-west', 'service-spine-bridge': spineId, 'plant-intermediate-bridge': 'plant-intermediate-cap' } as Record<string, string>)[beam.id] ?? beam.id
    const receiver = precastFloor.receiverLoads.find(r => r.id === receiverId), axis = beam.a[0] === beam.b[0] ? 1 : 0
    const sourceDomain: readonly [number, number] = supportDetail?.sourceAxisDomainMm ?? [beam.a[axis], beam.b[axis]]
    const sourceFromMm = sourceDomain[0] - beam.a[axis], sourceToMm = sourceDomain[1] - beam.a[axis]
    const floorLoads: BeamLoad[] = (receiver?.loads ?? []).flatMap(r => {
      const fromMm = Math.max(sourceDomain[0], r.crossMm[0]) - beam.a[axis], toMm = Math.min(sourceDomain[1], r.crossMm[1]) - beam.a[axis]
      return toMm > fromMm ? [{ fromMm, toMm, permanentKnM: r.permanentKn * 1000 / (r.crossMm[1] - r.crossMm[0]),
        variableKnM: r.variableKn * 1000 / (r.crossMm[1] - r.crossMm[0]), source: `precast floor ${receiverId}/${r.partId}` }] : []
    })
    const masonryActions = masonrySpine ? upperWallFloor.receiverLoads.filter(v => v.supportId === receiverId) : []
    const wallLoads: BeamLoad[] = masonryActions.filter(v => v.kind === 'strip').flatMap(r => {
      const lo = Math.max(sourceDomain[0], r.crossMm[0]), hi = Math.min(sourceDomain[1], r.crossMm[1])
      return hi <= lo ? [] : [{ fromMm: lo - beam.a[axis], toMm: hi - beam.a[axis],
        permanentKnM: r.permanentKn * 1000 / (r.crossMm[1] - r.crossMm[0]), variableKnM: 0, source: `upper wall ${r.wallId}/${r.partId}` }]
    })
    const wallPoints: BeamPoint[] = masonryActions.filter(v => v.kind === 'point' && v.crossCentreMm >= sourceDomain[0] && v.crossCentreMm <= sourceDomain[1])
      .map(v => ({ atMm: v.crossCentreMm - beam.a[axis], permanentKn: v.permanentKn, variableKn: 0, source: `upper wall ${v.wallId}/${v.partId}` }))
    const bathRemappedPoints: BeamPoint[] = beam.id === 'bath-north' ? bathRemap.map(r => ({
      atMm: r.bearingCentreMm - beam.a[0], permanentKn: r.permanentKn, variableKn: r.variableKn,
      source: `gallery floor onto bath west overhang ${r.partId}` })) : []
    const upperRemappedPoints: BeamPoint[] = beam.id === 'bath-north' ? bathUpperRemap.map(r => ({
      atMm: r.atXYMm[0] - beam.a[0], permanentKn: r.permanentKn, variableKn: 0,
      source: `spine upper wall onto bath west flange ${r.id}` })) : []
    points = [...points, ...wallPoints, ...bathRemappedPoints, ...upperRemappedPoints]
    const loads: BeamLoad[] = [...floorLoads, ...wallLoads, ...extraLoads,
    { fromMm: 0, toMm: spanMm, permanentKnM: section.massKgM * 9.81 / 1000, variableKnM: 0, source: 'section self weight' }]
    if (beam.wallCoreMm) loads.push({ fromMm: sourceFromMm, toMm: Math.min(sourceToMm, sourceFromMm + beam.wallLoadedLengthMm),
      permanentKnM: (beam.wallCoreMm * s.masonryWeightKnM3 + 2 * s.plasterEachMm * s.plasterWeightKnM3) * s.upperWallHeightMm / 1e6,
      variableKnM: 0, source: 'gross upper masonry and finishes; no opening relief' })
    if (masonrySpine && ['bath-north', 'service-spine-bridge', 'plant-intermediate-bridge'].includes(beam.id)) {
      for (const w of upperWallFloor.walls.filter(w => beam.id === 'bath-north' ? w.id === 'bath-north' : beam.id === 'plant-intermediate-bridge' ? w.id === 'bed3-L-north' : ['wet-spine', 'wet-spine-principal'].includes(w.id))) {
        for (const r of w.directRemainder) {
          const lo = Math.max(sourceDomain[0], r.extentMm[0]), hi = Math.min(sourceDomain[1], r.extentMm[1])
          if (hi > lo) loads.push({ fromMm: lo - beam.a[axis], toMm: hi - beam.a[axis],
            permanentKnM: w.lineKnM, variableKnM: 0, source: `direct gross upper wall ${w.id}; source finishes; no opening relief` })
        }
      }
    }
    if (beam.roofTributaryMm) loads.push({ fromMm: sourceFromMm, toMm: sourceToMm,
      permanentKnM: s.roofPermanentChallengeKnM2 * beam.roofTributaryMm / 1000,
      variableKnM: s.roofVariableChallengeKnM2 * beam.roofTributaryMm / 1000, source: 'authored roof action challenge; not inherited roof reactions' })
    const analyse = (g: number, q: number) => analyseSimpleBeam(spanMm, section, s.steelEMpa,
      loads.map(v => ({ fromMm: v.fromMm, toMm: v.toMm, knM: g * v.permanentKnM + q * v.variableKnM })),
      points.map(v => ({ atMm: v.atMm, kn: g * v.permanentKn + q * v.variableKn })), supportPositionsMm)
    const permanent = analyse(1, 0), variable = analyse(0, 1), service = analyse(1, 1), ultimate = analyse(s.permanentFactor, s.variableFactor)
    const elasticModulusMm3 = 2 * section.ixxCm4 * 1e4 / section.depthMm
    const elasticStressMpa = ultimate.maximumMomentKnm * 1e6 / elasticModulusMm3
    return { ...beam, sourceAxisDomainMm: sourceDomain, floorTributaryMm: 0, floorReceiverId: receiver?.id ?? null,
      floorPermanentKn: floorLoads.reduce((n, r) => n + r.permanentKnM * (r.toMm - r.fromMm) / 1000, 0),
      floorVariableKn: floorLoads.reduce((n, r) => n + r.variableKnM * (r.toMm - r.fromMm) / 1000, 0),
      remappedFloorPermanentKn: bathRemappedPoints.reduce((n, p) => n + p.permanentKn, 0),
      remappedFloorVariableKn: bathRemappedPoints.reduce((n, p) => n + p.variableKn, 0),
      floorLoadBasis: 'located unit and closure reactions; clipped to this member span' as const,
      receiverEccentricityAndRestraintAccepted: false as const,
      loads, points, section, spanMm, supportSpanMm, supportPositionsMm, nominalSupportAreasMm2, permanent, variable, service, ultimate, elasticStressMpa,
      elasticYieldRatio: elasticStressMpa / s.steelYieldMpa,
      deflectionComparatorMm: supportSpanMm / s.deflectionRatio,
      deflectionRatio: service.maximumDeflectionMm / (supportSpanMm / s.deflectionRatio),
      nominalSupportPressureMpa: ultimate.reactionsKn.map((v, i) => v * 1000 / nominalSupportAreasMm2[i]),
      screen: elasticStressMpa <= s.steelYieldMpa && service.maximumDeflectionMm <= supportSpanMm / s.deflectionRatio ? 'within-elastic-screen' as const : 'fails-elastic-screen' as const }
  }
  const entranceReceivers = ['outer-south', 'court-south'].map(id => {
    const p = precastFloor.topology.supports.find(p => p.id === id)
    if (!p || p.axis !== 'y' || p.material !== 'masonry') throw new TypeError(`Missing entrance receiving wall ${id}`)
    return p
  })
  const entranceStock = (b: BeamModel): BeamModel => ({ ...b, role: s.layout.useWideEntranceBeams ? 'floor' : 'edge',
    a: [b.a[0], b.a[1] - entranceReceivers[0].widthMm / 2],
    b: [b.b[0], b.b[1] + entranceReceivers[1].widthMm / 2] })
  const beams = geometry.beams.filter(b => b.id !== 'stair-east').map(original => screenBeam(
    original.id.startsWith('entrance-') ? entranceStock(original)
      : original.id === 'rear-wet' ? { ...original, a: [original.a[0], rearEndPlate?.parentStartYMm ?? original.a[1] - s.padstoneWidthMm / 2],
        b: [original.b[0], original.b[1] + s.padstoneWidthMm / 2] }
      : original.id === 'bath-north' ? { ...original,
        a: masonrySpine ? [spineWall.core[0], original.a[1]] : original.a,
        wallCoreMm: masonrySpine ? 0 : original.wallCoreMm,
        b: [s.bathReceiver === 'pier-lintel' ? eastLintelAxisXMm : er.wallAxisXMm, original.b[1]],
        supports: [original.supports[0], s.bathReceiver === 'pier-lintel' ? 'east-arch-lintel bolted beam joint' : 'outer-east wall above actual arched water opening; direct pier unavailable'] } : original, [], [],
    original.id.startsWith('entrance-') ? {
      sourceAxisDomainMm: [original.a[1], original.b[1]],
      positionsMm: [entranceReceivers[0].widthMm / 2, original.b[1] - original.a[1] + entranceReceivers[0].widthMm / 2],
      areasMm2: entranceReceivers.map(p => p.widthMm * s.sections[s.layout.useWideEntranceBeams ? 'floor' : 'edge'].widthMm) as [number, number],
    } : original.id === 'rear-wet' ? {
      sourceAxisDomainMm: [original.a[1], original.b[1]],
      positionsMm: [rearEndPlate ? rearEndPlate.settings.parentSeatLengthMm / 2 : s.padstoneWidthMm / 2,
        original.b[1] - (rearEndPlate?.parentStartYMm ?? original.a[1] - s.padstoneWidthMm / 2)],
      areasMm2: [(rearEndPlate?.settings.parentSeatLengthMm ?? s.padstoneWidthMm) * s.sections.floor.widthMm, s.padstoneLengthMm * s.padstoneWidthMm],
    } : masonrySpine && original.id === 'bath-north' ? {
      positionsMm: [(spineWall.core[1] - spineWall.core[0]) / 2,
        (s.bathReceiver === 'pier-lintel' ? eastLintelAxisXMm : er.wallAxisXMm) - spineWall.core[0]],
      areasMm2: [(spineWall.core[1] - spineWall.core[0]) * s.sections.floor.widthMm, s.padstoneLengthMm * s.padstoneWidthMm] } : undefined))
  const deepestTopBearingBeamMm = Math.max(s.sections.floor.depthMm, s.sections.edge.depthMm, s.sections.lintel.depthMm)
  const requiredOrdinaryFloorZoneMm = s.finishDepthMm + s.camberReserveMm + s.settingReserveMm + s.plankDepthMm
    + s.bearingBedMm + deepestTopBearingBeamMm + s.soffitReserveMm
  const plankEndTopMm = s.firstFflMm - s.finishDepthMm - s.camberReserveMm - s.settingReserveMm
  const plankEndBottomMm = plankEndTopMm - s.plankDepthMm
  const topBearingSteelTopMm = plankEndBottomMm - s.bearingBedMm
  const directPortal = s.portalBearing.support === 'masonry-padstones'
  const portalSteelTopMm = s.portalPlacement === 'beside-planks'
    ? (directPortal ? plankEndBottomMm + s.sections.portal.depthMm : plankEndTopMm) : topBearingSteelTopMm
  const portalSteelBottomMm = portalSteelTopMm - s.sections.portal.depthMm
  const portalInsulatedSoffitMm = portalSteelBottomMm - geometry.loggiaSoffitLayersMm
  const archClearanceMm = portalInsulatedSoffitMm - geometry.archOuterCrownMm
  const riseMm = (s.firstFflMm - geometry.referenceGroundFflMm) / geometry.stair.risers
  const pitchDegrees = Math.atan(riseMm / geometry.stair.goingMm) * 180 / Math.PI
  const twoRiseGoingMm = 2 * riseMm + geometry.stair.goingMm
  const privateStairDimensionScreen = riseMm >= 150 && riseMm <= 220 && geometry.stair.goingMm >= 220 && geometry.stair.goingMm <= 300
    && pitchDegrees <= 42 && twoRiseGoingMm >= 550 && twoRiseGoingMm <= 700
  // One explicit, acyclic stair load path. Each receiver gets the child's separately computed G and Q reaction.
  const st = geometry.stair, sc = s.stairConstruction
  const stairAxis = st.footprintXYWHMm[0] + st.footprintXYWHMm[2] + s.stairBeamOffsetFromVoidMm
  const [headerY, midY] = st.bearingAxesYMm, westX = geometry.floorEnvelopeXYXYMm[0]
  const westLintelAxisXMm = westX + Math.max(0, eastLintelHalfMm - er.coreWidthMm / 2)
  const flightSpanMm = midY - headerY, flightWidthMm = st.finishedFlightWidthBeforeRailMm
  const landingSpanMm = st.landingNorthAxisYMm - midY, crossSpanMm = stairAxis - westX
  if (flightSpanMm <= sc.endBlockLengthMm || landingSpanMm <= 0 || crossSpanMm <= 0) throw new TypeError('Unsupported stair support geometry')
  const waistVerticalMm = sc.waistNormalMm / Math.cos(pitchDegrees * Math.PI / 180)
  const flightPermanentKnM2 = (waistVerticalMm + riseMm / 2) / 1000 * sc.concreteWeightKnM3 + sc.flightFinishKnM2
  const flightAreaM2 = flightSpanMm * flightWidthMm / 1e6
  const flightEndG = flightPermanentKnM2 * flightAreaM2 / 2, flightEndQ = sc.imposedKnM2 * flightAreaM2 / 2
  const upperEndDepthMm = s.firstFflMm - sc.finishDepthMm - topBearingSteelTopMm - s.bearingBedMm
  const upperEndExtraDepthMm = Math.max(0, upperEndDepthMm - waistVerticalMm)
  const upperEndExtraG = upperEndExtraDepthMm * sc.endBlockLengthMm * flightWidthMm / 1e9 * sc.concreteWeightKnM3
  const upperExtraToMidG = upperEndExtraG * sc.endBlockLengthMm / (2 * flightSpanMm)
  const landingPermanentKnM2 = sc.landingDepthMm / 1000 * sc.concreteWeightKnM3 + sc.landingFinishKnM2
  const landingAreaM2 = crossSpanMm * landingSpanMm / 1e6
  const midlandingFflMm = (s.firstFflMm + geometry.referenceGroundFflMm) / 2
  const midlandingSteelTopMm = midlandingFflMm - sc.finishDepthMm - sc.landingDepthMm - s.bearingBedMm
  const westBearingGeometry = stairWestBearingGeometry(geometry, s, midlandingSteelTopMm)
  const directStairWest = westBearingGeometry.active, midBeamStartX = directStairWest ? westBearingGeometry.beamCutXMm : westX
  const model = (id: string, role: BeamModel['role'], a: readonly [number, number], b: readonly [number, number],
    supports: readonly [string, string], floorTributaryMm = 0): BeamModel => ({ id, role, a, b, supports,
    floorTributaryMm, wallCoreMm: 0, wallLoadedLengthMm: 0, roofTributaryMm: 0 })
  const point = (atMm: number, permanentKn: number, variableKn: number, source: string): BeamPoint => ({ atMm, permanentKn, variableKn, source })
  const transfer = (from: ReturnType<typeof screenBeam>, end: number, atMm: number) => point(atMm,
    from.permanent.reactionsKn[end], from.variable.reactionsKn[end], `reaction from ${from.id} end ${end}`)
  const header = screenBeam(model('stair-upper-header', 'floor', [westLintelAxisXMm, headerY], [stairAxis, headerY],
    ['stair-west-upper-lintel bolted beam joint', 'stair-east-south bolted beam joint'], st.headerFloorTributaryMm), [],
  [point(st.flightCentreXMm[1] - westLintelAxisXMm, flightEndG + upperEndExtraG - upperExtraToMidG, flightEndQ, 'upper flight top, including formed end-block mass')])
  const midBeam = screenBeam(model('stair-midlanding', 'floor', [midBeamStartX, midY], [stairAxis, midY],
    [directStairWest ? 'precast padstone on new west masonry spandrel' : 'west sill beam joint', 'straight stair post at half height; joint unqualified']),
  [{ fromMm: westX - midBeamStartX, toMm: stairAxis - midBeamStartX,
    permanentKnM: landingPermanentKnM2 * landingSpanMm / 2000, variableKnM: sc.imposedKnM2 * landingSpanMm / 2000,
    source: 'half of precast landing on actual NS bearing axes; conservative full beam-width strip' }],
  [point(st.flightCentreXMm[0] - midBeamStartX, flightEndG, flightEndQ, 'lower flight at midlanding'),
    point(st.flightCentreXMm[1] - midBeamStartX, flightEndG + upperExtraToMidG, flightEndQ, 'upper flight at midlanding')],
  directStairWest ? { positionsMm: [westBearingGeometry.beamBearingCentreXMm - midBeamStartX, stairAxis - midBeamStartX],
    areasMm2: [westBearingGeometry.nominalBearingMm * s.sections.floor.widthMm, s.padstoneLengthMm * s.padstoneWidthMm] } : undefined)
  const stairWestBearing = calculateStairWestBearing(geometry, s, westBearingGeometry, midBeam)
  const sillY = st.westSillXYWHMm[1], sillEndY = sillY + st.westSillXYWHMm[3]
  const sill = directStairWest ? null : screenBeam(model('stair-west-sill', 'sill', [westX, sillY], [westX, sillEndY],
    ['outer-west masonry south of landing window', 'outer-west masonry north of landing window']), [], [transfer(midBeam, 0, midY - sillY)])
  const oldTrimmer = geometry.beams.find(b => b.id === 'stair-east')!
  const studySupport = precastFloor.topology.supports.find(p => p.id === 'study-north-cap')!
  const studyCap = screenBeam(model('study-north-cap', 'floor', [westX - s.padstoneWidthMm / 2, studySupport.atMm], [stairAxis, studySupport.atMm],
    ['outer-west solid pier', 'stair-east-south bolted beam joint']), [], [], {
    sourceAxisDomainMm: [westX, stairAxis], positionsMm: [s.padstoneWidthMm / 2, stairAxis - westX + s.padstoneWidthMm / 2],
    areasMm2: [s.padstoneWidthMm * s.sections.floor.widthMm, s.padstoneLengthMm * s.padstoneWidthMm] })
  const southSeatMm = s.padstoneWidthMm, rearSeatMm = s.padstoneWidthMm
  const stairSouth = screenBeam(model('stair-east-south', 'edge', [stairAxis, oldTrimmer.a[1] - southSeatMm / 2], [stairAxis, midY],
    ['study-cloak-north solid wall', 'straight stair post']), [], [transfer(header, 1, headerY - oldTrimmer.a[1] + southSeatMm / 2),
    transfer(studyCap, 1, studySupport.atMm - oldTrimmer.a[1] + southSeatMm / 2)], {
      sourceAxisDomainMm: [oldTrimmer.a[1], midY], positionsMm: [southSeatMm / 2, midY - oldTrimmer.a[1] + southSeatMm / 2],
      areasMm2: [southSeatMm * s.sections.edge.widthMm, s.padstoneLengthMm * s.padstoneWidthMm] })
  const stairNorth = screenBeam(model('stair-east-north', 'edge', [stairAxis, midY], [stairAxis, rearEndPlate?.childEndYMm ?? oldTrimmer.b[1] + rearSeatMm / 2],
    ['straight stair post', rearEndPlate ? 'paired endplates onto rear-wet UC; resistance unqualified' : 'rear-west wall beside rear-wet bearing']), [], [], {
      sourceAxisDomainMm: [midY, rearEndPlate?.childEndYMm ?? oldTrimmer.b[1]], positionsMm: [0, (rearEndPlate?.childEndYMm ?? oldTrimmer.b[1]) - midY],
      areasMm2: [s.padstoneLengthMm * s.padstoneWidthMm, rearSeatMm * s.sections.edge.widthMm] })
  const stairBeams = [stairSouth, stairNorth, header, midBeam, ...(sill ? [sill] : []), studyCap]
  beams.push(...stairBeams)
  const postHeightMm = topBearingSteelTopMm - s.sections.edge.depthMm - st.groundSupportTopMm
  const postSelfG = postHeightMm / 1000 * sc.postMassKgM * 9.81 / 1000
  const postG = stairSouth.permanent.reactionsKn[1] + stairNorth.permanent.reactionsKn[0] + midBeam.permanent.reactionsKn[1] + postSelfG
  const postQ = stairSouth.variable.reactionsKn[1] + stairNorth.variable.reactionsKn[0] + midBeam.variable.reactionsKn[1]
  const postUltimateKn = s.permanentFactor * postG + s.variableFactor * postQ
  const postHalfMm = sc.postWidthMm / 2 + s.fireSideMm
  const postXYWHMm = [stairAxis - postHalfMm, midY - postHalfMm, 2 * postHalfMm, 2 * postHalfMm]
  const postFits = postXYWHMm[0] >= st.sourcePostXYWHMm[0] && postXYWHMm[1] >= st.sourcePostXYWHMm[1]
    && postXYWHMm[0] + postXYWHMm[2] <= st.sourcePostXYWHMm[0] + st.sourcePostXYWHMm[2]
    && postXYWHMm[1] + postXYWHMm[3] <= st.sourcePostXYWHMm[1] + st.sourcePostXYWHMm[3]
  const sillEnvelopeWidthMm = directStairWest ? null : s.sections.sill.widthMm + 2 * s.fireSideMm
  const sillFits = directStairWest ? westBearingGeometry.geometryScreen : sillEnvelopeWidthMm! <= st.westSillXYWHMm[2]
  const landingRearG = landingPermanentKnM2 * landingAreaM2 / 2, landingRearQ = sc.imposedKnM2 * landingAreaM2 / 2
  const externalReceivers = [
    { id: 'ground-flight-toe', permanentKn: flightEndG, variableKn: flightEndQ },
    { id: 'landing-rear-wall-at-half-height', permanentKn: landingRearG, variableKn: landingRearQ },
    { id: 'straight-post-base', permanentKn: postG, variableKn: postQ },
    ...[[header, 0], [stairSouth, 0], [stairNorth, 1], ...(sill ? [[sill, 0], [sill, 1]] : []), [studyCap, 0]].map(([b, end]) => {
      const beam = b as ReturnType<typeof screenBeam>, n = end as number
      return { id: beam.id === header.id ? 'stair-upper-header-to-west-lintel' : rearEndPlate && beam.id === 'stair-east-north' && n === 1
        ? 'stair-east-north-to-rear-wet-endplate' : `${beam.id}-wall-${n}`,
        permanentKn: beam.permanent.reactionsKn[n], variableKn: beam.variable.reactionsKn[n] }
    }),
    ...(stairWestBearing.pad ? [{ id: 'stair-west-pad-underface', permanentKn: stairWestBearing.pad.permanentKn,
      variableKn: stairWestBearing.pad.variableKn }] : []),
  ].map(v => ({ ...v, ultimateKn: s.permanentFactor * v.permanentKn + s.variableFactor * v.variableKn }))
  const beamSelfG = stairBeams.reduce((v, b) => v + b.section.massKgM * 9.81 / 1000 * b.spanMm / 1000, 0)
  const stairFloorG = stairBeams.reduce((v, b) => v + b.floorPermanentKn, 0), stairFloorQ = stairBeams.reduce((v, b) => v + b.floorVariableKn, 0)
  const totalNetworkG = 4 * flightEndG + upperEndExtraG + landingPermanentKnM2 * landingAreaM2 + beamSelfG + postSelfG
    + stairFloorG + (stairWestBearing.pad?.selfPermanentKn ?? 0)
  const totalNetworkQ = 4 * flightEndQ + sc.imposedKnM2 * landingAreaM2 + stairFloorQ
  const landingDeltaMm = midlandingFflMm - (geometry.referenceFirstFflMm + geometry.referenceGroundFflMm) / 2
  const bathBeam = beams.find(b => b.id === 'bath-north')!
  const [eastSouthY, eastNorthY] = er.groundSupportAxesYMm
  const directBathAboveOpening = er.openingYMm[0] < bathBeam.b[1] && bathBeam.b[1] < er.openingYMm[1]
  // Existing support axes stay fixed; physical lintel stock includes full finite seats.
  const finiteLintel = (beam: BeamModel) => ({ ...beam,
    a: [beam.a[0], beam.a[1] - s.padstoneLengthMm / 2] as [number, number],
    b: [beam.b[0], beam.b[1] + s.padstoneLengthMm / 2] as [number, number] })
  const lintelSeats = (axisFromMm: number, axisToMm: number) => ({ sourceAxisDomainMm: [axisFromMm, axisToMm] as const,
    positionsMm: [s.padstoneLengthMm / 2, axisToMm - axisFromMm + s.padstoneLengthMm / 2] as const,
    areasMm2: [s.padstoneLengthMm * s.sections.lintel.widthMm, s.padstoneLengthMm * s.sections.lintel.widthMm] as const })
  const eastLintel = s.bathReceiver === 'pier-lintel' ? screenBeam({ ...finiteLintel(model('east-arch-lintel', 'lintel',
    [eastLintelAxisXMm, eastSouthY], [eastLintelAxisXMm, eastNorthY],
    ['south pier over reserved ground node', 'north pier over reserved ground node'], er.floorTributaryMm)),
  wallCoreMm: er.coreWidthMm, wallLoadedLengthMm: eastNorthY - eastSouthY, roofTributaryMm: er.roofTributaryMm }, [],
  [transfer(bathBeam, 1, bathBeam.b[1] - eastSouthY + s.padstoneLengthMm / 2)], lintelSeats(eastSouthY, eastNorthY)) : null
  if (eastLintel) beams.push(eastLintel)
  const eastPadYMm = [eastSouthY, eastNorthY].map(y => [y - s.padstoneLengthMm / 2, y + s.padstoneLengthMm / 2])
  const eastPadsClear = eastPadYMm.every(pad => !er.allOpeningsYMm.some(h => pad[0] < h[1] && pad[1] > h[0]))
  const eastEnvelopeFits = eastLintelAxisXMm - eastLintelHalfMm >= er.finishedInsideXMm
    && eastLintelAxisXMm + eastLintelHalfMm <= er.wallAxisXMm + er.coreWidthMm / 2
  const eastArchClearanceMm = topBearingSteelTopMm - Math.max(s.sections.floor.depthMm, s.sections.lintel.depthMm)
    - s.fireSideMm - er.archOuterCrownMm
  const westSeatOffsetMm = s.padstoneLengthMm / 2 + 2 * s.bearingToleranceEachMm
  const westSeatYMm = [st.upperWindowYMm[0] - westSeatOffsetMm, st.upperWindowYMm[1] + westSeatOffsetMm]
  const westLintel = screenBeam({ ...finiteLintel(model('stair-west-upper-lintel', 'lintel', [westLintelAxisXMm, westSeatYMm[0]],
    [westLintelAxisXMm, westSeatYMm[1]], ['outer-west south window pier', 'outer-west north window pier'], crossSpanMm / 2)),
  wallCoreMm: er.coreWidthMm, wallLoadedLengthMm: westSeatYMm[1] - westSeatYMm[0], roofTributaryMm: st.westRoofTributaryMm }, [],
  [transfer(header, 0, headerY - westSeatYMm[0] + s.padstoneLengthMm / 2)], lintelSeats(westSeatYMm[0], westSeatYMm[1]))
  beams.push(westLintel)
  const spine = precastFloor.topology.supports.find(p => p.id === spineId)!
  for (const opening of spine.openingsMm) {
    const offset = s.padstoneLengthMm / 2 + 2 * s.bearingToleranceEachMm
    const from = opening[0] - offset, to = opening[1] + offset, half = s.padstoneLengthMm / 2
    beams.push(screenBeam(model('service-spine-bridge', 'floor', [spine.atMm, from - half], [spine.atMm, to + half],
      ['service-spine south door pier', 'service-spine north door pier']), [], [], {
      sourceAxisDomainMm: [from, to], positionsMm: [half, to - from + half],
      areasMm2: [s.padstoneLengthMm * s.sections.floor.widthMm, s.padstoneLengthMm * s.sections.floor.widthMm] }))
  }
  const transverseCap = precastFloor.topology.supports.find(p => p.id === 'plant-intermediate-cap')
  if (transverseCap) {
    if (transverseCap.openingsMm.length !== 1) throw new TypeError('Transverse cap requires one actual arch')
    const opening = transverseCap.openingsMm[0], length = s.padstoneLengthMm
    const cuts = [opening[0] - length, opening[1] + length]
    beams.push(screenBeam(model('plant-intermediate-bridge', 'floor', [cuts[0], transverseCap.atMm], [cuts[1], transverseCap.atMm],
      ['actual transverse wall west arch pier', 'actual transverse wall east arch pier']), [], [], {
      positionsMm: [length / 2, cuts[1] - cuts[0] - length / 2],
      areasMm2: [length, length].map(v => v * (geometry.floorSupportWalls.find(w => w.id === 'plant-intermediate-arch')!.core[1]
        - geometry.floorSupportWalls.find(w => w.id === 'plant-intermediate-arch')!.core[0])) as [number, number] }))
  }
  const westPadYMm = westSeatYMm.map(y => [y - s.padstoneLengthMm / 2, y + s.padstoneLengthMm / 2])
  const westPadsClear = westPadYMm.every(pad => !st.allWestOpeningsYMm.some(h => pad[0] < h[1] && pad[1] > h[0]))
  const westEnvelopeFits = westLintelAxisXMm - eastLintelHalfMm >= westX - er.coreWidthMm / 2
    && westLintelAxisXMm + eastLintelHalfMm <= st.finishedWestEdgeMm
  const westArchClearanceMm = topBearingSteelTopMm - Math.max(header.section.depthMm, westLintel.section.depthMm)
    - s.fireSideMm - st.upperWindowOuterCrownMm
  const southPadCentreXMm = Math.min(Math.max(stairAxis, st.southWallExtentXMm[0] + s.padstoneLengthMm / 2),
    st.southWallExtentXMm[1] - s.padstoneLengthMm / 2)
  const southPadXMm = [southPadCentreXMm - s.padstoneLengthMm / 2, southPadCentreXMm + s.padstoneLengthMm / 2]
  const southEccentricityMm = stairAxis - southPadCentreXMm
  const southPadFits = southPadXMm[0] >= st.southWallExtentXMm[0] && southPadXMm[1] <= st.southWallExtentXMm[1]
    && s.padstoneWidthMm <= st.southWallCoreYMm[1] - st.southWallCoreYMm[0]
    && !st.southWallOpeningsXMm.some(h => southPadXMm[0] < h[1] && southPadXMm[1] > h[0])
    && stairAxis - stairSouth.section.widthMm / 2 >= southPadXMm[0] && stairAxis + stairSouth.section.widthMm / 2 <= southPadXMm[1]
  const southMeanPressureMpa = stairSouth.ultimate.reactionsKn[0] * 1000 / (s.padstoneLengthMm * s.padstoneWidthMm)
  const requiredOpposedSeatMm = 2 * (s.nominalSteelBearingMm + s.bearingToleranceEachMm) + s.opposedJointMm
  const edgeHalfFinishedMm = s.sections.edge.widthMm / 2 + s.fireSideMm
  const stairBeam = stairSouth
  const stairClearanceMm = stairBeam.a[0] - edgeHalfFinishedMm - (geometry.stair.footprintXYWHMm[0] + geometry.stair.footprintXYWHMm[2])
  const west = beams.find(v => v.id === 'entrance-west')!, east = beams.find(v => v.id === 'entrance-east')!
  const revisedEntranceEdgesMm = [Math.max(geometry.entranceVoidXYWHMm[0], west.a[0] + west.section.widthMm / 2 + s.fireSideMm),
    Math.min(geometry.entranceVoidXYWHMm[0] + geometry.entranceVoidXYWHMm[2], east.a[0] - east.section.widthMm / 2 - s.fireSideMm)]
  const fieldAreaM2 = geometry.floorFields.reduce((a, f) => a + (f.rectangleXYXYMm[2] - f.rectangleXYXYMm[0]) * (f.rectangleXYXYMm[3] - f.rectangleXYXYMm[1]) / 1e6, 0)
  const deltaMm = s.firstFflMm - geometry.referenceFirstFflMm
  const rearWet = beams.find(b => b.id === 'rear-wet')!, stair = stairNorth
  const combinedRearReactionKn = rearWet.ultimate.reactionsKn[0] + (rearEndPlate ? 0 : stair.ultimate.reactionsKn[1])
  const rearBearingCentreXMm = rearEndPlate ? rearWet.a[0]
    : (rearWet.ultimate.reactionsKn[0] * rearWet.a[0] + stair.ultimate.reactionsKn[1] * stair.b[0]) / combinedRearReactionKn
  const rearPadXMm = [rearBearingCentreXMm - s.padstoneLengthMm / 2, rearBearingCentreXMm + s.padstoneLengthMm / 2]
  const rearSteelFootprintXMm = rearEndPlate ? [rearWet.a[0] - rearWet.section.widthMm / 2, rearWet.a[0] + rearWet.section.widthMm / 2]
    : [Math.min(rearWet.a[0] - rearWet.section.widthMm / 2, stair.b[0] - stair.section.widthMm / 2),
      Math.max(rearWet.a[0] + rearWet.section.widthMm / 2, stair.b[0] + stair.section.widthMm / 2)]
  // Both members use the same upper-floor top-bearing plane. Their actual
  // finite stock must coexist; separate pad containment does not prove this.
  const rearSteelOverlapXYXYMm = [Math.max(rearWet.a[0] - rearWet.section.widthMm / 2, stair.a[0] - stair.section.widthMm / 2),
    Math.max(rearWet.a[1], stair.a[1]), Math.min(rearWet.a[0] + rearWet.section.widthMm / 2, stair.a[0] + stair.section.widthMm / 2),
    Math.min(rearWet.b[1], stair.b[1])]
  const rearTopFlangeOverlapZMm = [topBearingSteelTopMm - Math.min(rearWet.section.flangeThicknessMm, stair.section.flangeThicknessMm), topBearingSteelTopMm]
  const rearSteelStockClash = rearSteelOverlapXYXYMm[0] < rearSteelOverlapXYXYMm[2]
    && rearSteelOverlapXYXYMm[1] < rearSteelOverlapXYXYMm[3]
  const rw = geometry.rearReceivingWall
  const rearPadYMm = rearEndPlate ? [rearEndPlate.parentStartYMm, rearEndPlate.parentStartYMm + rearEndPlate.settings.parentSeatLengthMm]
    : [rw.axisYMm - s.padstoneWidthMm / 2, rw.axisYMm + s.padstoneWidthMm / 2]
  const rearPadFits = rearPadYMm[0] >= rw.coreYMm[0] && rearPadYMm[1] <= rw.coreYMm[1]
    && rearPadXMm[0] >= rw.extentXMm[0] && rearPadXMm[1] <= rw.extentXMm[1]
    && !rw.openingsXMm.some(h => rearPadXMm[0] < h[1] && rearPadXMm[1] > h[0])
    && rearPadXMm[0] <= rearSteelFootprintXMm[0] && rearPadXMm[1] >= rearSteelFootprintXMm[1]
    && s.padstoneWidthMm <= rw.coreYMm[1] - rw.coreYMm[0]
  const portalBearings = calculatePortalBearings(sourceGeometry, geometry, s, beams, precastFloor,
    directPortal ? portalSteelBottomMm - s.bearingBedMm : topBearingSteelTopMm)
  const portalFinishAndSettingMarginMm = s.firstFflMm - portalSteelTopMm - s.finishDepthMm - s.settingReserveMm
  const stability = calculateSteelStability(beams, precastFloor, s, !rearEndPlate && !s.upperEnvelopeCore,
    s.upperEnvelopeCore ? 'withheld-for-envelope-core-addition' : 'withheld-for-joint-edit')
  const transverseCapBoundary = transverseCap ? calculateTransverseCapBoundary(geometry, s, precastFloor, beams, stability, upperWallFloor) : null
  const serviceSpine = masonrySpine ? null : calculateServiceSpine(geometry, s, precastFloor, beams, stability)
  const masonryServiceSpine = masonrySpine ? calculateMasonrySpineBoundary(geometry, s, precastFloor, beams, upperWallFloor, bathRemap, bathUpperRemap) : null
  const servicePenetrations = geometry.easternFloorPenetrationRequirements.map(p => {
    const rect = p.rectXYXYMm
    if (rect.length !== 4 || !rect.every(Number.isFinite) || rect[0] >= rect[2] || rect[1] >= rect[3]) throw new TypeError(`Invalid source service requirement ${p.id}`)
    const bodyIntersections = precastFloor.units.flatMap(u => {
      const intersection = [Math.max(rect[0], u.rect[0]), Math.max(rect[1], u.rect[1]), Math.min(rect[2], u.rect[2]), Math.min(rect[3], u.rect[3])]
      if (intersection[0] >= intersection[2] || intersection[1] >= intersection[3]) return []
      return [{ unitId: u.id, intersectionXYXYMm: intersection,
        requirementEdgeToBodyEdgesMm: [rect[0] - u.rect[0], rect[1] - u.rect[1], u.rect[2] - rect[2], u.rect[3] - rect[3]],
        prestressCuttingAndTrimmerAccepted: false as const }]
    })
    return { ...p, boundingRectangleIntersectionOnly: true as const, bodyIntersections,
      openingMassDeducted: false as const, productOpeningAndServiceBoundaryAccepted: false as const }
  })
  const ordinaryGuideCamberMm = Math.max(...precastFloor.units.map(u => u.bearingSpanMm)) / 300
  const diagnostics = [
    ...(rearEndPlate ? [{ code: rearEndPlate.geometryScreen ? 'REAR_ENDPLATE_RESISTANCE_AND_CONTACT_REQUIRED' : 'REAR_ENDPLATE_GEOMETRY_FAIL',
      message: rearEndPlate.geometryScreen ? 'The paired endplate candidate relocates the stair reaction onto the UC. Bolt/weld/plate/local steel, plate-top floor contact, rotation, erection, fire and lower receiver resistance remain unqualified.'
        : 'The authored rear endplate candidate fails finite wall, stair, hole/tool or plate geometry; inspect rearEndPlate.' }] : []),
    ...(!masonrySpine ? [{ code: 'EAST_UPPER_WALL_TRANSFER_NOT_JOINED_TO_CAP_CONTROL', message: 'The bounded eastern upper-wall inventory and product demands are reported separately. Their receiver actions are not added to the retained steel-cap control; its floor/bath boundary and older wall challenges are not complete upper-wall or house gravity.' }] : []),
    ...(ordinaryGuideCamberMm > s.camberReserveMm ? [{ code: 'PRECAST_CAMBER_ALLOWANCE_REVIEW_REQUIRED', message: 'The L/300 guide exceeds the authored camber allowance. The guide is not a product maximum or acceptance tolerance; obtain actual manufacture/camber data and reconcile the floor stack.' }] : []),
    ...(transverseCapBoundary?.serviceLintelJunction.coplanarServiceLintelEnvelopeOverlap ? [{ code: 'TRANSVERSE_CAP_SERVICE_LINTEL_JUNCTION_REQUIRED', message: 'The untrimmed short transverse cap overlaps the retained service-door lintel at the same bearing datum. Actual cuts/level/joint and corresponding load redistribution are unselected; their ideal gravity branches are not an adopted joined structure.' }] : []),
    ...(transverseCapBoundary ? [{ code: 'TRANSVERSE_CAP_ERECTION_AND_ARCH_REQUIRED', message: 'The short transverse cap removes long-unit wall bending. Its one-sided erection, finite arch-pier bearings, upper-wall end compression, actual arch crown and service crossings remain unqualified.' }] : []),
    ...(masonrySpine ? [{ code: 'EAST_NS_PRODUCT_AND_MASONRY_REQUIRED', message: 'Eastern NS units remove the long service cap. Actual upper wall portions are partitioned into spanning/product and direct remainders. Long-unit wall point loads, source service openings, crossed wall heads, direct bath pad and masonry/lintel/ground resistance remain unqualified.' }] : []),
    ...(masonryServiceSpine && !masonryServiceSpine.bathWest.geometryScreen ? [{ code: 'BATH_WEST_PAD_GEOMETRY_FAIL', message: 'Bath west physical cut, finite seat, floor overlap, pad or source finish allowance fails.' }] : []),
    ...(directPortal && !portalBearings.geometryScreen ? [{ code: 'PORTAL_PADSTONE_GEOMETRY_FAIL', message: 'The beam bearing, opposing plank clearance, finite pad or receiving wall does not fit the authored geometry.' }] : []),
    ...(directPortal ? [{ code: 'PORTAL_PADSTONE_RESISTANCE_REQUIRED', message: 'Finite seats and compression-only pad demands are derived, including eccentric placement challenges. Pad bending, concrete/masonry strength, full wall stability, beam restraint and ties remain unqualified.' }] : []),
    ...(portalFinishAndSettingMarginMm < 0 ? [{ code: 'PORTAL_FINISH_ZONE_CLASH', message: 'The portal top intrudes into the finish and setting allowances.' }] : []),
    ...(s.firstFflMm - s.groundCeilingMm < requiredOrdinaryFloorZoneMm ? [{ code: 'FLOOR_ZONE_TOO_SHALLOW', message: 'The ordinary top-bearing beam, precast and explicit allowances do not fit.' }] : []),
    ...(archClearanceMm < s.minimumArchClearanceMm ? [{ code: 'PORTAL_THERMAL_ARCH_CLASH', message: 'The insulated beam envelope conflicts with the retained arch or its clearance allowance.' }] : []),
    ...(s.sections.floor.widthMm < requiredOpposedSeatMm ? [{ code: 'OPPOSED_BEARING_TOO_NARROW', message: 'Opposed nominal seats, joint and authored setting tolerances exceed the flange width.' }] : []),
    ...(stairClearanceMm < 0 ? [{ code: 'STAIR_TRIMMER_CLASH', message: 'The fire-envelope allowance intrudes into the selected stair footprint.' }] : []),
    ...(!privateStairDimensionScreen ? [{ code: 'PRIVATE_STAIR_DIMENSION_SCREEN_FAIL', message: 'Rise, going, pitch or 2R+G falls outside the stated England AD K comparison.' }] : []),
    ...(!postFits ? [{ code: 'STAIR_POST_ENVELOPE_FAIL', message: 'The proposed post and fire envelope exceed the source post territory.' }] : []),
    ...(!sillFits ? [{ code: directStairWest ? 'STAIR_WEST_PAD_GEOMETRY_FAIL' : 'STAIR_SILL_ENVELOPE_FAIL',
      message: directStairWest ? 'The stair pad, residual contact, placement envelope or below-window receiver fails the authored geometry.' : 'The proposed sill steel and fire envelope exceed the source wall core.' }] : []),
    ...(directStairWest ? [{ code: 'STAIR_WEST_PAD_RESISTANCE_REQUIRED', message: 'A factory pad replaces the longitudinal sill and crossed steel joint. New masonry spandrel, pad/concentrated bearing, beam restraint, post joint, thermal/fire end and both independent guard fixings remain unqualified. The source RC sill is not retained as hidden support.' }] : []),
    ...(s.bathReceiver === 'direct-wall' && directBathAboveOpening ? [{ code: 'BATH_DIRECT_PIER_UNAVAILABLE', message: 'The bath transfer at Y6500 is above the actual east arched opening, not a solid pier. The direct-wall route has no proved receiver.' }] : []),
    ...(!eastPadsClear || !eastEnvelopeFits || eastArchClearanceMm < s.minimumArchClearanceMm ? [{ code: 'EAST_ARCH_LINTEL_GEOMETRY_FAIL', message: 'The proposed lintel pads, fire envelope or retained arch clearance do not fit.' }] : []),
    ...(!westPadsClear || !westEnvelopeFits || westArchClearanceMm < s.minimumArchClearanceMm ? [{ code: 'WEST_STAIR_LINTEL_GEOMETRY_FAIL', message: 'The upper stair header is above a window; the proposed independent lintel pads, fire envelope or arch clearance do not fit.' }] : []),
    ...(!southPadFits || Math.abs(southEccentricityMm) > s.padstoneLengthMm / 6 ? [{ code: 'STAIR_SOUTH_BEARING_GEOMETRY_FAIL', message: 'The shifted end pad cannot retain the steel footprint and full-compression geometric comparison.' }] : []),
    { code: 'EAST_ARCH_RECEIVER_CAPACITY_REQUIRED', message: 'The ordinary lintel transfers the bath-beam reaction plus explicit wall/floor/roof challenges to the existing side-pier axes. Its bolted joint, pier bearings, genuine arch and ground receivers remain unqualified.' },
    { code: 'PRECAST_STAIR_ENDS_AND_CONNECTIONS_REQUIRED', message: 'Actual flight/landing gravity and transfer reactions are derived. Precast reinforcement/end profiles, bearings, bolted joints, post stability/base, guard upstands and full headroom remain unqualified.' },
    ...(landingDeltaMm !== 0 ? [{ code: 'STAIR_WINDOW_AND_GUARD_CHANGE', message: 'The midlanding, window sill and guard base move by half the floor-datum change; the window head is retained. The source RC-sill guard mounting does not transfer to the new receiver.' }] : []),
    ...beams.filter(b => b.screen !== 'within-elastic-screen').map(b => ({ code: 'BEAM_ELASTIC_SCREEN_FAIL', message: b.id })),
    ...(!rearPadFits ? [{ code: 'REAR_COMMON_BEARING_GEOMETRY_FAIL', message: 'The combined rear-wet/stair bearing does not fit the receiving wall, opening or steel footprints.' }] : []),
    ...(rearSteelStockClash ? [{ code: 'REAR_COMMON_STEEL_STOCK_CLASH', message: 'The rear-wet and north stair beam stock overlaps at their common top-bearing plane. Individually contained pad contacts do not make an assemblable joint; separate the actual ends/seats or redesign the joint before selection.' }] : []),
    { code: 'REAR_COMMON_BEARING_RESISTANCE_REQUIRED', message: 'The wet-wall beam and stair trimmer meet at one receiving wall. Their combined reaction and eccentricity must be designed together; separate nominal pad pressures are not independent capacities.' },
    ...precastFloor.diagnostics.map(d => ({ code: d.code, message: `${d.objectId}: ${d.detail}` })),
    { code: 'PRECAST_PRODUCT_AND_RECEIVER_DESIGN_REQUIRED', message: 'Located units, closures, floor-layer reactions and affected steel screens are derived. Product prestress/lifting, service holes, wall-head blocks, eccentric restraint, ties and the remaining masonry/opening receivers remain unqualified.' },
    ...stability.members.filter(b => b.bearingOnly.screen !== 'within-buckling-comparison')
      .map(b => ({ code: 'BEAM_BUCKLING_COMPARISON_FAIL', message: `${b.id}: ${b.bearingOnly.screen}` })),
    ...(!stability.allPlacementContactsRemainCompression ? [{ code: 'PRECAST_ERECTION_CONTACT_CHALLENGE_FAIL', message: 'A shifted prefab body loses its compression bearing; the remaining torque envelope cannot qualify that placement.' }] : []),
    { code: 'CONNECTION_AND_STABILITY_UNQUALIFIED', message: 'Pure-bending section class, conditional unrestrained buckling and floor-body erection torque envelopes are derived. Actual end restraint, connection notches, finite-bearing overhangs, combined torsion, temporary works, concentrated bearing, diaphragm/ties, fire and installed materials remain unqualified.' },
    ...(s.upperWallEdits.walls.length ? [{ code: 'UPPER_WALL_EDIT_SOURCE_SCREENS_WITHHELD', message: 'Edited upper walls recompute the known-gravity ledger. Earlier gross-wall member, stability, product, bearing and room/junction comparisons are withheld for this load placement; their reference numbers are not new acceptance.' }] : []),
    { code: 'SOURCE_HOUSE_NOT_ADOPTED', message: 'This changed floor and upper datum do not adopt or regenerate the occupied house, foundation reactions, roof, stair headroom, openings or services.' },
  ]
  const lintelPads = [
    ...(eastLintel ? [{ beam: eastLintel, intervals: eastPadYMm, core: [er.wallAxisXMm - er.coreWidthMm / 2, er.wallAxisXMm + er.coreWidthMm / 2], clear: eastPadsClear && eastEnvelopeFits }] : []),
    { beam: westLintel, intervals: westPadYMm, core: [westX - er.coreWidthMm / 2, westX + er.coreWidthMm / 2], clear: westPadsClear && westEnvelopeFits },
  ].flatMap(({ beam, intervals, core, clear }) => intervals.map((interval, end) => ({
    id: `${beam.id}/seat-${end}`, // Contact geometry only: pad depth and selfweight remain unquantified.
    atXYMm: [(core[0] + core[1]) / 2, (interval[0] + interval[1]) / 2] as const,
    receiver: { memberId: beam.id, end: end as 0 | 1, rectXYXYMm: [core[0], interval[0], core[1], interval[1]],
      beamContactXYXYMm: [beam.a[0] - beam.section.widthMm / 2, interval[0], beam.a[0] + beam.section.widthMm / 2, interval[1]], sourcePlanGeometryScreen: clear },
  })))
  const entrancePads = beams.filter(b => b.id.startsWith('entrance-')).flatMap(beam => entranceReceivers.map((p, end) => {
    const lo = beam.a[0] - s.padstoneLengthMm / 2, hi = beam.a[0] + s.padstoneLengthMm / 2
    const clear = lo >= p.extentMm[0] && hi <= p.extentMm[1] && !p.openingsMm.some(h => lo < h[1] && hi > h[0])
      && Math.abs(beam.a[1] + beam.supportPositionsMm[end] - p.atMm) < 1e-7
    return { id: `${beam.id}/seat-${end}`, // Plan contact only; pad depth/selfweight remains unquantified.
      atXYMm: [beam.a[0], p.atMm] as const,
      receiver: { memberId: beam.id, end: end as 0 | 1,
        rectXYXYMm: [lo, p.atMm - p.widthMm / 2, hi, p.atMm + p.widthMm / 2],
        beamContactXYXYMm: [beam.a[0] - beam.section.widthMm / 2, p.atMm - p.widthMm / 2, beam.a[0] + beam.section.widthMm / 2, p.atMm + p.widthMm / 2],
        sourcePlanGeometryScreen: clear } }
  }))
  // Retained component-derived pad placement is a candidate geometry, never a known-load resistance result.
  const southPadYMm = [(st.southWallCoreYMm[0] + st.southWallCoreYMm[1] - s.padstoneWidthMm) / 2, (st.southWallCoreYMm[0] + st.southWallCoreYMm[1] + s.padstoneWidthMm) / 2]
  const receiverPads = [
    { id: 'rear-common/rear-wet-seat', beam: rearWet, end: 0 as const, xs: rearPadXMm, ys: rearPadYMm, clear: rearPadFits },
    ...(!rearEndPlate ? [{ id: 'rear-common/stair-seat', beam: stairNorth, end: 1 as const, xs: rearPadXMm, ys: rearPadYMm, clear: rearPadFits }] : []),
    { id: 'stair-south-seat', beam: stairSouth, end: 0 as const, xs: southPadXMm, ys: southPadYMm, clear: southPadFits },
  ].map(({ id, beam, end, xs, ys, clear }) => ({ id, atXYMm: [(xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2] as const,
    receiver: { memberId: beam.id, end, rectXYXYMm: [xs[0], ys[0], xs[1], ys[1]],
      beamContactXYXYMm: [beam.a[0] - beam.section.widthMm / 2, ys[0], beam.a[0] + beam.section.widthMm / 2, ys[1]],
      sourcePlanGeometryScreen: clear } }))
  const remainingEndPads = [
    { beam: rearWet, end: 1 as const, wall: precastFloor.topology.supports.find(p => p.id === 'outer-north')!, seatMm: s.padstoneWidthMm },
    { beam: studyCap, end: 0 as const, wall: precastFloor.topology.supports.find(p => p.id === 'outer-west')!, seatMm: s.padstoneWidthMm },
    ...beams.filter(b => b.id === 'service-spine-bridge').flatMap(beam => [0, 1].map(end => ({ beam, end: end as 0 | 1, wall: spine, seatMm: s.padstoneLengthMm }))),
  ].map(({ beam, end, wall, seatMm }) => {
    const along = beam.a[0] === beam.b[0] ? 1 : 0
    const at = [beam.a[0], beam.a[1]]; at[along] += beam.supportPositionsMm[end]
    const narrowWallSeat = beam.id === 'service-spine-bridge' && masonrySpine
    const length = narrowWallSeat ? wall.widthMm : s.padstoneLengthMm
    const rect = along === 1 ? [at[0] - length / 2, at[1] - seatMm / 2, at[0] + length / 2, at[1] + seatMm / 2]
      : [at[0] - seatMm / 2, at[1] - length / 2, at[0] + seatMm / 2, at[1] + length / 2]
    const footprint = along === 1 ? [at[0] - beam.section.widthMm / 2, rect[1], at[0] + beam.section.widthMm / 2, rect[3]]
      : [rect[0], at[1] - beam.section.widthMm / 2, rect[2], at[1] + beam.section.widthMm / 2]
    if (narrowWallSeat) {
      const lo = Math.max(footprint[0], spineWall.core[0]), hi = Math.min(footprint[2], spineWall.core[1])
      if (hi > lo) { footprint[0] = lo; footprint[2] = hi }
    }
    const wa = wall.axis === 'x' ? 1 : 0, wn = 1 - wa
    const clear = wall.material === 'masonry' && rect[wa] >= wall.extentMm[0] && rect[wa + 2] <= wall.extentMm[1]
      && rect[wn] >= wall.atMm - wall.widthMm / 2 && rect[wn + 2] <= wall.atMm + wall.widthMm / 2
      && !wall.openingsMm.some(h => rect[wa] < h[1] && rect[wa + 2] > h[0])
    return { id: `${beam.id}/seat-${end}`, atXYMm: [at[0], at[1]] as const,
      receiver: { memberId: beam.id, end, rectXYXYMm: rect, beamContactXYXYMm: footprint, sourcePlanGeometryScreen: clear,
        ...(narrowWallSeat ? { coreWallId: spineWall.id } : {}) } }
  })
  const wholeFloorGravity = calculateWholeFloorGravity(geometry, s, precastFloor, beams, [
    ...lintelPads, ...entrancePads, ...receiverPads, ...remainingEndPads,
    ...portalBearings.pads.map(p => ({ id: p.id, permanentKn: p.volumeM3 * s.layout.solidConcreteWeightKnM3, atXYMm: [p.padCentreXYMm[0], p.padCentreXYMm[1]] as const,
      receiver: { memberId: p.id.split('/')[0], end: p.id.endsWith('/west') ? 0 as const : 1 as const,
        rectXYXYMm: p.rect, beamContactXYXYMm: p.beamFootprint, sourcePlanGeometryScreen: p.geometryScreen } })),
    ...(masonryServiceSpine ? [{ id: 'bath-west', permanentKn: masonryServiceSpine.bathWest.padSelfKn, atXYMm: [(masonryServiceSpine.bathWest.padXYXYMm[0] + masonryServiceSpine.bathWest.padXYXYMm[2]) / 2, (masonryServiceSpine.bathWest.padXYXYMm[1] + masonryServiceSpine.bathWest.padXYXYMm[3]) / 2] as const,
      receiver: { memberId: 'bath-north', end: 0 as const, rectXYXYMm: masonryServiceSpine.bathWest.padXYXYMm,
        beamContactXYXYMm: [bathBeam.a[0], bathBeam.a[1] - bathBeam.section.widthMm / 2, bathBeam.a[0] + masonryServiceSpine.bathWest.nominalBearingMm, bathBeam.a[1] + bathBeam.section.widthMm / 2],
        sourcePlanGeometryScreen: masonryServiceSpine.bathWest.geometryScreen } }] : []),
    ...(stairWestBearing.pad ? [{ id: 'stair-west', permanentKn: stairWestBearing.pad.selfPermanentKn, atXYMm: [(stairWestBearing.padXYXYMm[0] + stairWestBearing.padXYXYMm[2]) / 2, (stairWestBearing.padXYXYMm[1] + stairWestBearing.padXYXYMm[3]) / 2] as const,
      receiver: { memberId: 'stair-midlanding', end: 0 as const, rectXYXYMm: stairWestBearing.padXYXYMm, beamContactXYXYMm: stairWestBearing.nominalContactXYXYMm, sourcePlanGeometryScreen: stairWestBearing.geometryScreen } }] : []),
  ], rearEndPlate ? [{ childId: rearEndPlate.childId, end: 1, parentId: rearEndPlate.parentId,
    transferAtXYMm: rearEndPlate.transferAtXYMm, floorReceiverId: 'stair-edge',
    jointIntervalMm: [rearEndPlate.childEndYMm, rearEndPlate.parentStartYMm],
    plateTopContactXYXYMm: rearEndPlate.topEdgeContactXYXYMm, plates: rearEndPlate.plates }] : [], transverseCapBoundary)
  const northRoofSeat = Object.hasOwn(s, 'northRoofSeat') ? (() => {
    if (!geometry.northRoofSeatSource || wholeFloorGravity.status !== 'computed-boundary-ledger'
      || !wholeFloorGravity.upperEnvelopeCoreStock) throw new TypeError('North roof seat requires explicit current /10 upper core source geometry')
    const native = wholeFloorGravity, stock = native.upperEnvelopeCoreStock!
    const cells = stock.walls.flatMap(w => w.pieces.map(p => {
      const route = native.envelopeReceiverPaths!.find(r => r.pieceId === p.id && r.wallId === w.id)
      if (!route) throw new TypeError(`Missing north roof source core route ${p.id}`)
      return { id: p.id, rectXYXYMm: p.rectXYXYMm, receiverId: route.receiverId, routeKind: route.kind }
    }))
    // Internal gross cores own their T-junction stock; envelope cells already exclude it.
    const internal = geometry.upperWalls.map(w => {
      const a = w.a[0] === w.b[0] ? 1 : 0, lo = Math.min(w.a[a], w.b[a]), hi = Math.max(w.a[a], w.b[a])
      return { id: `internal/${w.id}`, rectXYXYMm: a === 0 ? [lo, w.core[0], hi, w.core[1]] : [w.core[0], lo, w.core[1], hi],
        receiverId: `internal-wall/${w.id}`, routeKind: 'internal-gross-core-projection-only' }
    })
    const envelopeFinishes=stock.walls.map(w=>{const r=[...w.rectXYXYMm],normal=1-w.alongAxis;
      r[normal]-=geometry.floorLiningDepthMm;r[normal+2]+=geometry.floorLiningDepthMm;return{id:`envelope-finish/${w.id}`,rect:r}})
    return calculateNorthRoofSeat({ ...geometry.northRoofSeatSource,
      internalWallFinishBoxesXYXYMm:[...envelopeFinishes,...geometry.upperWalls.map(w=>{const a=w.a[0]===w.b[0]?1:0,lo=Math.min(w.a[a],w.b[a]),hi=Math.max(w.a[a],w.b[a]);
        return{id:w.id,rect:a===0?[lo,w.core[0]-w.faceFinish[0],hi,w.core[1]+w.faceFinish[1]]
          :[w.core[0]-w.faceFinish[0],lo,w.core[1]+w.faceFinish[1],hi]}})], currentFirstFflMm: s.firstFflMm,
      stockHeightBudgetMm: stock.heightBudgetMm, portalSection: {steelTopMm:portalSteelTopMm,steelBottomMm:portalSteelBottomMm,
        beamWidthMm:s.sections.portal.widthMm,padstoneDepthMm:s.portalBearing.padstoneDepthMm,padstoneBedMm:s.bearingBedMm}, proposedMasonryBaseZMm: portalSteelTopMm+s.bearingBedMm, coreCells: [...cells, ...internal],
      pads: native.locatedPadInterfaces.map(p => ({ id: p.padId, reactionXYMm: p.reactionXYMm,
        wallId: portalBearings.pads.find(v => v.id === p.padId)?.wallId ?? 'unqualified-lower-receiver' })) }, s.northRoofSeat ?? null)
  })() : null
  const knownReceiverContactDemands = wholeFloorGravity.status !== 'computed-boundary-ledger' ? [] : [
    { id: 'rear-common', members: (rearEndPlate ? [[rearWet, 0]] : [[rearWet, 0], [stairNorth, 1]]) as readonly (readonly [typeof rearWet, number])[], rect: [rearPadXMm[0], rearPadYMm[0], rearPadXMm[1], rearPadYMm[1]],
      placementBasis: 'Retained component-reaction-derived candidate pad placement; not adopted from known-load demand' },
    { id: 'stair-south', members: [[stairSouth, 0]] as const, rect: [southPadXMm[0], southPadYMm[0], southPadXMm[1], southPadYMm[1]],
      placementBasis: 'Existing shifted candidate pad at the actual source-wall end' },
  ].map(group => {
    const contacts = group.members.map(([beam, end]) => {
      const response = wholeFloorGravity.beamTransfers.find(b => b.id === beam.id)!
      const atXYMm = [beam.a[0], beam.a[1] + beam.supportPositionsMm[end]] as const
      return { memberId: beam.id, end, atXYMm, permanentKn: response.permanent.reactionsKn[end], variableKn: response.variable.reactionsKn[end],
        planContactContained: wholeFloorGravity.locatedPadInterfaces.some(p => p.memberId === beam.id && p.end === end && p.planContactContained) }
    })
    return { id: group.id, candidatePadXYXYMm: group.rect, placementBasis: group.placementBasis, contacts,
      permanentKn: contacts.reduce((n, c) => n + c.permanentKn, 0), variableKn: contacts.reduce((n, c) => n + c.variableKn, 0),
      permanentFirstMomentsKnm: [0, 1].map(k => contacts.reduce((n, c) => n + c.permanentKn * c.atXYMm[k] / 1000, 0)),
      variableFirstMomentsKnm: [0, 1].map(k => contacts.reduce((n, c) => n + c.variableKn * c.atXYMm[k] / 1000, 0)),
      forceOnlyJointComparison: !!rearEndPlate, interfaceCouplesIncluded: false,
      knownIncludedLoadsOnly: true, completePadUnderfaceDemand: false, padSelfweightIncluded: false, receiverResistanceAccepted: false }
  })
  const knownRearForce = knownReceiverContactDemands.find(g => g.id === 'rear-common')
  const currentRearUltimateKn = rearEndPlate && knownRearForce
    ? s.permanentFactor * knownRearForce.permanentKn + s.variableFactor * knownRearForce.variableKn : combinedRearReactionKn
  return { schema: 'str-steel-precast-result/1' as const, caseId: s.caseId, settings: s, geometry, knownReceiverContactDemands, beams: beams.map(b => ({ ...b, sourceBudgetScreenApplicable: s.upperWallEdits.walls.length === 0 && !rearEndPlate && !s.upperEnvelopeCore,
      screen: s.upperEnvelopeCore ? 'withheld-for-envelope-core-addition' as const : rearEndPlate ? 'withheld-for-joint-edit' as const : s.upperWallEdits.walls.length ? 'withheld-for-wall-edit' as const : b.screen })),
    upperWallEditAssessment: { editedObjectIds: s.upperWallEdits.walls.map(w => w.id),
      sourceBudgetMemberScreensApplicable: s.upperWallEdits.walls.length === 0 && !rearEndPlate && !s.upperEnvelopeCore,
      sourceBudgetStabilityProductAndBearingEvidenceApplicable: s.upperWallEdits.walls.length === 0 && !rearEndPlate && !s.upperEnvelopeCore,
      invalidatedEvidence: [...(s.upperEnvelopeCore ? ['prior inventory excluding FIRST envelope cores', 'source-budget member, stability, product, pad and lower-path comparisons before the added enclosure stock'] : []), ...(rearEndPlate ? ['old independent stair-to-wall and rear-wet component member/bearing/stability comparisons', 'old rear-common reaction and pad-placement proof', 'connection, floor-bearing and erection evidence at the replaced stair-tail support'] : []), ...(s.upperWallEdits.walls.length ? ['source-house room/opening/junction coordination', 'member comparisons using fixed gross-wall proxy challenges', 'product, restraint and connection evidence for former load placement'] : [])],
      occupiedHouseAdopted: false as const },
    rearEndPlate: rearEndPlate ? { ...rearEndPlate, demand: wholeFloorGravity.status === 'computed-boundary-ledger' ? (() => {
      const child = wholeFloorGravity.beamTransfers.find(b => b.id === rearEndPlate.childId)!
      const g = child.permanent.reactionsKn[1], q = child.variable.reactionsKn[1], u = s.permanentFactor * g + s.variableFactor * q
      const boltCentreX = rearEndPlate.holes.reduce((n, h) => n + h.xMm, 0) / rearEndPlate.holes.length
      return { childStockEndForceKn: { permanent: g, variable: q, ultimate: u },
        stockEndToParentOffsetMm: rearEndPlate.parentStartYMm - rearEndPlate.childEndYMm,
        stockEndToParentUltimateMomentKnm: u * (rearEndPlate.parentStartYMm - rearEndPlate.childEndYMm) / 1000,
        memberAxisOffsetMm: stairAxis - rearWet.a[0], memberAxisUltimateMomentKnm: u * (stairAxis - rearWet.a[0]) / 1000,
        boltGroupCentreXMm: boltCentreX, boltGroupUltimateEccentricShearMomentKnm: u * (stairAxis - boltCentreX) / 1000,
        parentForceOnlyResponse: wholeFloorGravity.beamTransfers.find(b => b.id === rearEndPlate.parentId)!,
        interfaceCouplesIncludedInParentBending: false, completeJointEnvelopeAccepted: false }
    })() : null } : null, ...(northRoofSeat ? { northRoofSeat } : {}), wholeFloorGravity, precastFloor, portalBearings, stability, stairWestBearing, serviceSpine, masonryServiceSpine, upperWallFloor: { ...upperWallFloor, receiverActionsJoinedToSteelComparison: masonrySpine }, servicePenetrations, transverseCapBoundary,
    section: { availableOrdinaryFloorZoneMm: s.firstFflMm - s.groundCeilingMm, requiredOrdinaryFloorZoneMm,
      ordinaryMarginMm: s.firstFflMm - s.groundCeilingMm - requiredOrdinaryFloorZoneMm,
      plankEndTopMm, plankEndBottomMm, topBearingSteelTopMm, deepestSteelBottomMm: topBearingSteelTopMm - deepestTopBearingBeamMm,
      portalSteelTopMm, portalSteelBottomMm, portalInsulatedSoffitMm, archClearanceMm,
      portalToWallCapEnvelopeGapMm: directPortal ? null : portalSteelBottomMm - topBearingSteelTopMm,
      portalPadstoneBedMm: directPortal ? s.bearingBedMm : null, portalFinishAndSettingMarginMm,
      capPortalConnectionAndThermalAccepted: false as const,
      ordinaryPlankGuideCamberMm: ordinaryGuideCamberMm,
      guideCamberIsNotAnAcceptanceTolerance: true as const },
    vertical: { deltaMm, firstFflMm: s.firstFflMm, atticDatumMm: geometry.referenceAtticDatumMm + deltaMm,
      eavesMm: geometry.referenceEavesMm + deltaMm, ridgeMm: geometry.referenceRidgeMm + deltaMm,
      groundCeilingMm: s.groundCeilingMm, upperHeightRetained: true as const },
    stair: { ...geometry.stair, riseMm, pitchDegrees, twoRiseGoingMm, privateStairDimensionScreen,
      finishedTrimmerClearanceMm: stairClearanceMm, headroomAndStructureAccepted: false as const,
      flight: { bearingSpanMm: flightSpanMm, widthMm: flightWidthMm, horizontalAreaEachM2: flightAreaM2, waistVerticalMm,
        permanentKnM2: flightPermanentKnM2, variableKnM2: sc.imposedKnM2, ordinaryEndPermanentKn: flightEndG, ordinaryEndVariableKn: flightEndQ,
        upperEndDepthMm, upperEndExtraDepthMm, upperEndExtraPermanentKn: upperEndExtraG,
        groundToeRequiredEndDepthMm: geometry.referenceGroundFflMm - sc.finishDepthMm - st.groundSupportTopMm - s.bearingBedMm,
        endReinforcementAndBearingAccepted: false as const },
      landing: { firstFflMm: midlandingFflMm, deltaMm: landingDeltaMm, spanMm: landingSpanMm, areaM2: landingAreaM2,
        permanentKnM2: landingPermanentKnM2, steelTopMm: midlandingSteelTopMm, steelBottomMm: midlandingSteelTopMm - midBeam.section.depthMm },
      post: { axisXYMm: [stairAxis, midY], fireEnvelopeXYWHMm: postXYWHMm, sourceTerritoryScreen: postFits,
        heightToBeamUndersideMm: postHeightMm, permanentKn: postG, variableKn: postQ, ultimateKn: postUltimateKn,
        grossStressMpa: postUltimateKn * 1000 / (sc.postAreaCm2 * 100),
        pinnedEulerLoadKn: Math.PI ** 2 * s.steelEMpa * sc.postIxxCm4 * 1e4 / postHeightMm ** 2 / 1000,
        stabilityConnectionsAndBaseAccepted: false as const },
      window: { sillMm: st.referenceWindowSillMm + landingDeltaMm, headMm: st.referenceWindowHeadMm,
        heightLossMm: landingDeltaMm, guardBaseMm: st.referenceGuardBaseMm + landingDeltaMm,
        guardUpstandAboveSteelMm: st.referenceGuardBaseMm + landingDeltaMm - midlandingSteelTopMm,
        sillSteelAndFireWidthMm: sillEnvelopeWidthMm, sourceCoreScreen: sillFits, guardAndWindowAccepted: false as const },
      limitedHeadrooms: { firstNoseUnderHeaderMm: topBearingSteelTopMm - header.section.depthMm - s.fireSideMm - geometry.referenceGroundFflMm - riseMm,
        upperArrivalBelowRaisedRoofMm: st.referenceUpperHeadroomMm, continuousHeadroomAccepted: false as const },
      network: { memberIds: stairBeams.map(b => b.id), externalReceivers, totalPermanentKn: totalNetworkG, totalVariableKn: totalNetworkQ,
        permanentBalanceResidualKn: externalReceivers.reduce((v, r) => v + r.permanentKn, 0) - totalNetworkG,
        variableBalanceResidualKn: externalReceivers.reduce((v, r) => v + r.variableKn, 0) - totalNetworkQ,
        fullHouseLoadPathAccepted: false as const } },
    bearing: { requiredOpposedSeatMm, availableFloorFlangeMm: s.sections.floor.widthMm,
      spareWidthMm: s.sections.floor.widthMm - requiredOpposedSeatMm, nominalSupportAreaMm2: s.padstoneLengthMm * s.padstoneWidthMm,
      nominalBearingIsNotVerifiedMinimum: true as const },
    entrance: { referenceWidthMm: geometry.entranceVoidXYWHMm[2], revisedEdgesMm: revisedEntranceEdgesMm,
      revisedWidthMm: revisedEntranceEdgesMm[1] - revisedEntranceEdgesMm[0],
      widthLossMm: geometry.entranceVoidXYWHMm[2] - (revisedEntranceEdgesMm[1] - revisedEntranceEdgesMm[0]) },
    rearCommonBearing: { memberIds: [rearWet.id, stair.id], combinedUltimateReactionKn: currentRearUltimateKn, forceOnlyJointComparison: !!rearEndPlate, interfaceCouplesIncluded: false,
      componentProxyComparisonApplicable: !rearEndPlate && !s.upperEnvelopeCore,
      steelStockClash: rearSteelStockClash, steelOverlapXYXYMm: rearSteelStockClash ? rearSteelOverlapXYXYMm : null,
      topFlangeOverlapZMm: rearSteelStockClash ? rearTopFlangeOverlapZMm : null, assembledJointGeometryAccepted: false as const,
      reactionCentreXMm: rearBearingCentreXMm, padXMm: rearPadXMm, steelFootprintXMm: rearSteelFootprintXMm,
      sourceWallCoreYMm: rw.coreYMm, nominalPressureMpa: currentRearUltimateKn * 1000 / (s.padstoneLengthMm * (rearEndPlate?.settings.parentSeatLengthMm ?? s.padstoneWidthMm)),
      planFootprintScreen: rearPadFits, rawStairEndToWallCoreMm: rw.coreYMm[0] - (geometry.stair.footprintXYWHMm[1] + geometry.stair.footprintXYWHMm[3]),
      receivingCapacityAndStairLandingAccepted: false as const },
    eastArchReceiver: { selected: s.bathReceiver, directBathAboveOpening, directPierAvailable: !directBathAboveOpening,
      openingYMm: er.openingYMm, supportingAxesYMm: er.groundSupportAxesYMm, padYMm: eastPadYMm,
      padsClearOpeningsScreen: eastPadsClear, steelAxisXMm: eastLintelAxisXMm,
      roomwardShiftMm: er.wallAxisXMm - eastLintelAxisXMm, envelopeFitsScreen: eastEnvelopeFits,
      fireEnvelopeToArchMm: eastArchClearanceMm, bathReactionUltimateKn: bathBeam.ultimate.reactionsKn[1],
      pierReactionsUltimateKn: eastLintel?.ultimate.reactionsKn ?? null,
      connectionsArchPierAndGroundAccepted: false as const },
    westStairReceiver: { openingYMm: st.upperWindowYMm, supportingAxesYMm: westSeatYMm, padYMm: westPadYMm,
      padsClearOpeningsScreen: westPadsClear, steelAxisXMm: westLintelAxisXMm, roomwardShiftMm: westLintelAxisXMm - westX,
      envelopeFitsScreen: westEnvelopeFits, fireEnvelopeToArchMm: westArchClearanceMm,
      headerReactionUltimateKn: header.ultimate.reactionsKn[0], pierReactionsUltimateKn: westLintel.ultimate.reactionsKn,
      completeThermalArchPierAndGroundAccepted: false as const },
    stairSouthBearing: { wallExtentXMm: st.southWallExtentXMm, padXMm: southPadXMm, loadEccentricityMm: southEccentricityMm,
      footprintScreen: southPadFits, linearFullCompressionScreen: Math.abs(southEccentricityMm) <= s.padstoneLengthMm / 6,
      meanPressureMpa: southMeanPressureMpa,
      linearPressureRangeMpa: [1 - 6 * Math.abs(southEccentricityMm) / s.padstoneLengthMm,
        1 + 6 * Math.abs(southEccentricityMm) / s.padstoneLengthMm].map(v => v * southMeanPressureMpa),
      padAndMasonryResistanceAccepted: false as const },
    floorCoverage: { inheritedFieldAreaM2: fieldAreaM2, bridgeAreaM2: geometry.bridgeAreaM2,
      residualAreaM2: geometry.residualAreaM2, grossSourceFloorAreaM2: geometry.grossSourceFloorAreaM2,
      areaResidualM2: geometry.grossSourceFloorAreaM2 - fieldAreaM2 - geometry.bridgeAreaM2 - geometry.residualAreaM2,
      precastPanelizationComplete: false as const }, diagnostics,
    evidence: { scope: 'located floor gravity, conditional steel bending/buckling, floor-body erection torque envelopes, actual stair network and explicit architectural trade',
      completeLoadPath: false as const, structuralAcceptance: false as const, ownerAcceptance: false as const } }
}
