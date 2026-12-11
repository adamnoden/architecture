import { drawRearEndPlate } from './rear-endplate-view.js'
import { drawUpperEnvelopeCore } from './upper-envelope-core-view.js'
import type { EnvelopeArch } from './upper-envelope-core-kernel.js'
import { projectOccupiedPlan, drawOccupiedPlan, type OccupiedPlanSource } from './occupied-plan.js'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint } from '../../core/identity.js'
import { layoutRevision } from '../georgian/layout-revision.js'
import { readBoundOccupiedServices } from './occupied-services.js'
import type { CurrentDesignResolution } from './resolve.js'
import { admitSteelPrecastSettings, calculateSteelPrecast, type BeamModel, type SteelPrecastGeometry } from './steel-precast-kernel.js'
import { runSteelGroundCut, steelGroundCutPaths } from './structural-steel-ground-cut.js'
import { drawSteelPrecastComparison } from './steel-precast-view.js'

export const steelPrecastDefaultsPath = 'project/str/studies/steel-precast-inputs.json'
const root = new URL('../../../', import.meta.url)
const serviceBaselinePath = 'project/mat/studies/whole-house-service-baseline.json'
const inputPaths = ['project/str/studies/current-house-welded-network.json', 'project/str/studies/north-roof-seat-inboard-inputs.json', 'project/str/studies/north-roof-seat-inputs.json', 'project/str/studies/rear-endplate-inputs.json', 'project/str/studies/upper-wall-termination-inputs.json', 'project/str/studies/upper-envelope-core-inputs.json', ...steelGroundCutPaths, 'project/str/studies/steel-precast-ground-cut-inputs.json', steelPrecastDefaultsPath, serviceBaselinePath, 'project/str/studies/steel-precast-sources.json', 'project/str/studies/open-loggia-support.json', 'project/str/studies/physical-slab-join.json',
  'compiler/reference-house/georgian/layout-revision.ts', 'compiler/reference-house/current-design/steel-precast-kernel.ts',
  'compiler/reference-house/current-design/structural-steel-precast.ts', 'compiler/reference-house/current-design/steel-precast-view.ts',
  'compiler/reference-house/current-design/precast-floor-kernel.ts', 'compiler/reference-house/current-design/portal-bearing-kernel.ts',
  'compiler/reference-house/current-design/steel-stability-kernel.ts', 'compiler/reference-house/current-design/stair-bearing-kernel.ts',
  'compiler/reference-house/current-design/service-spine-kernel.ts',
  'compiler/reference-house/current-design/beam-statics-kernel.ts',
  'compiler/reference-house/current-design/upper-wall-floor-kernel.ts',
  'compiler/reference-house/current-design/whole-floor-gravity-kernel.ts',
  'compiler/reference-house/current-design/upper-envelope-core-kernel.ts',
  'compiler/reference-house/current-design/north-roof-seat-kernel.ts',
  'compiler/reference-house/georgian/roof-surfaces.ts',
  'compiler/reference-house/current-design/upper-envelope-core-view.ts',
  'compiler/reference-house/current-design/occupied-upper-wall-edits.ts',
  'compiler/reference-house/current-design/rear-endplate-kernel.ts',
  'compiler/reference-house/current-design/rear-endplate-view.ts',
  'compiler/reference-house/current-design/occupied-plan.ts',
  'compiler/reference-house/current-design/masonry-spine-kernel.ts',
  'compiler/reference-house/current-design/transverse-cap-kernel.ts'] as const
const read = (path: string) => readFileSync(new URL(path, root))
type Wall = { id: string; a: [number, number]; b: [number, number]; structuralCore: [number, number]; holes: number[][]; faceFinish: [number, number] }
type FloorSource = { floor_fields: Array<{ id: string; direction: string; rectangle: number[]; axis_span: number }>;
  actual_roof: { north_frames_x: number[]; seat_y: number[] };
  finite_floor_frame: { stair: { midlanding_slab: { NSsupport_axes: number[] }; midlanding_post_core: number[];
    midlanding_beam: { west_RC_sill_receiver: number[]; receiver_top: number; receiver_bottom: number } } } }
type SurfaceSource = { inner_axis_rectangle_mm: number[]; gross_surface_m2: number; bridge_m2: number; residual_m2: number }
interface ComparisonOccupiedModel {
  servicesInterface: { plant: { riser: number[] } }
  upperWalls: Wall[]; groundWalls: Wall[]; stair: number[]; void: number[]; court: number[]; envelope: number; shell: number
  finishRewind: { dry: { total: number } }
  openings: { GROUND: { wall: string; centre: number; width: number }[] }
  openingRewinds?: { level: string; wall: string; interval?: readonly number[]; operation: string }[]
  pantrystandardDoor?: { inheritedDoor?: { rough?: readonly number[] } }
  pantryReplacement?: { oldShelfComparisonDeleted?: boolean }
  archOpeningRegister: { GROUND: { wall: string; centre: number; width: number; head: number; radialRingTrial: number }[]; FIRST: (EnvelopeArch & {radialRingTrial:number})[] }
  exteriorPortGeometry: { id: string; level: number; wall: string; p: number[]; localZ: number; r: number }[]
  outerServiceArch: { rawY: number[]; ringTop: number; supports: { axisX: number; nodeAxesY: number[] } }
  sections: { groundFFL: number; firstFFL: number; atticDatum: number;
    groundFloorRC: { top: number };
    loggiaSoffit: { insulation: number; railLathTerritory: number; mineralProtection: number } }
  insulatedPortal: { coreAxial: number; rawCrown: number; ring: number }
  roofDevelopment: { eavesDatum: number; pitch: number; ridgeInset: number; overhang: number; totalNormal: number; normalLayers: [string, number][]; protectedCeiling: {top:number} }
  roofSelectionComparison: { retained: { ridge: number } }
  stairFinishRewind: { provisionalEqualFlightWidth: number }
  stairGuard: { finishedAperture: number[]; lowerFlightX: number[]; upperFlightX: number[];
    treadGeometry: { bearingAxesY: number[] }; minimumDeclaredHeadrooms: { upperArrivalBelowRoofControl: number } }
  lowCillWindowGuard: { opening: { sill: number; head: number; rawJambs: number[] };
    supportEnquiry: { retainedPlateAtZ: number; legsY: number[]; retainedBasePlateEW: number[]; substrate: string } }
}

function bind(resolved: CurrentDesignResolution, reader = read) {
  const binding = resolved.disciplineBindings.find(v => v.id === 'str-steel-precast-comparison')
  if (!binding) throw new Error('Steel/precast comparison requires its current source family')
  const observed = Object.fromEntries(inputPaths.map(path => {
    const bytes = reader(path), blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
    if (binding.identities[path] !== blob) throw new Error(`Stale steel/precast source: ${path}`)
    return [path, { bytes, blob }]
  }))
  const occupied = readBoundOccupiedServices(resolved)
  return { binding, observed, occupied, sourceDigest: sha256SemanticFingerprint({ structural: binding.digest, occupied: occupied.binding.digest }) }
}

/** Source geometry only. RC section resistances, forces and previous pass/fail flags are deliberately not inputs. */
function geometryFrom(bound: ReturnType<typeof bind>, includeEnvelopeCore = false, includeRearEastTrial = false,
  includePantryContinuityTrial = false, includeNorthRoofSeat = false): SteelPrecastGeometry {
  const service = JSON.parse(bound.observed[serviceBaselinePath].bytes.toString()) as {
    plant: { formedOpeningProposal: number[]; openingStatus: string };
    interfaces: { familyBathDrop: { port: { centre: number[]; formedDiameter: number; scope: string } };
      familyWetRoom: { port: number[]; status: string } }
  }
  const rectangular = (r: number[]) => [r[0], r[1], r[0] + r[2], r[1] + r[3]]
  const round = (x: number, y: number, diameter: number) => [x - diameter / 2, y - diameter / 2, x + diameter / 2, y + diameter / 2]
  const bathPort = service.interfaces.familyBathDrop.port, wetPort = service.interfaces.familyWetRoom.port
  const m = bound.occupied.house.model as unknown as ComparisonOccupiedModel
  if (!Array.isArray(m.upperWalls) || !Array.isArray(m.groundWalls) || !m.insulatedPortal || !m.sections.loggiaSoffit
    || !m.roofDevelopment || !m.roofSelectionComparison || !m.stairFinishRewind || !m.stairGuard || !m.lowCillWindowGuard
    || !m.outerServiceArch || !m.openings || !m.finishRewind
    || [m.stair, m.void, m.court].some(r => !Array.isArray(r) || r.length !== 4 || !r.every(Number.isFinite))) {
    throw new Error('Current occupied source lacks the declared steel/precast geometry')
  }
  const roofGeometry=JSON.parse(bound.observed['project/str/studies/current-house-welded-network.json'].bytes.toString()) as {frames:{id:string;rows:{x:number}[]}[];sections:{secondary:{B:number;H:number}}}
  const ordinaryRows=roofGeometry.frames.find(f=>f.id==='ordinary')?.rows
  if(includeNorthRoofSeat&&(!ordinaryRows?.length||ordinaryRows.some(r=>!Number.isFinite(r.x))))throw new TypeError('Missing source ordinary purlin geometry')
  const floor = JSON.parse(bound.observed['project/str/studies/open-loggia-support.json'].bytes.toString()) as FloorSource
  const surface = JSON.parse(bound.observed['project/str/studies/physical-slab-join.json'].bytes.toString()) as SurfaceSource
  const wall = (id: string, upper = true) => {
    const v = ((upper ? m.upperWalls : m.groundWalls) as Wall[]).find(w => w.id === id)
    if (!v || !v.structuralCore) throw new Error(`Missing current wall: ${id}`)
    return v
  }
  const [outerWest, outerSouth, outerEast, outerNorth] = surface.inner_axis_rectangle_mm
  const [loggiaWest, loggiaEast] = floor.actual_roof.north_frames_x
  const [courtNorth, gardenNorth] = floor.actual_roof.seat_y
  const wet = wall('rear-wet-east'), rear = wall('rear-west', false), bath = wall('bath-north')
  const studyNorth = wall('study-cloak-north', false)
  const southCourt = floor.floor_fields.find(f => f.id === 'south-W-gallery')!.rectangle[3]
  const core = (w: Wall) => w.structuralCore[1] - w.structuralCore[0]
  const plain = { floorTributaryMm: 0, wallCoreMm: 0, wallLoadedLengthMm: 0, roofTributaryMm: 0 }
  const beams: BeamModel[] = [
    ...[courtNorth, gardenNorth].map((y, i): BeamModel => ({ ...plain, id: i ? 'portal-garden' : 'portal-court', role: 'portal',
      a: [loggiaWest, y], b: [loggiaEast, y], supports: ['west weather wall / arch-pier junction', 'east weather wall / arch-pier junction'],
      wallCoreMm: m.insulatedPortal.coreAxial, wallLoadedLengthMm: loggiaEast - loggiaWest,
      roofTributaryMm: (gardenNorth - courtNorth) / 2 })),
    { ...plain, id: 'rear-wet', role: 'floor', a: [wet.a[0], rear.a[1]], b: [wet.a[0], outerNorth],
      supports: ['rear-west wall beside stair landing', 'outer-north solid pier between windows'],
      floorTributaryMm: (loggiaWest - outerWest) / 2, wallCoreMm: core(wet), wallLoadedLengthMm: outerNorth - rear.a[1] },
    { ...plain, id: 'stair-east', role: 'edge', a: [m.stair[0] + m.stair[2], studyNorth.a[1]], b: [m.stair[0] + m.stair[2], rear.a[1]],
      supports: ['study-cloak-north solid wall', 'rear-west wall beside rear-wet bearing'] },
    ...['bed2-east', 'bed3-west'].map((id, i): BeamModel => {
      const w = wall(id)
      return { ...plain, id: i ? 'entrance-east' : 'entrance-west', role: 'edge', a: [w.a[0], outerSouth], b: [w.a[0], southCourt],
        supports: ['outer-south pier beside entrance', 'court-south pier beside door'], wallCoreMm: core(w), wallLoadedLengthMm: w.b[1] - outerSouth }
    }),
    { ...plain, id: 'bath-north', role: 'floor', a: [bath.a[0], bath.a[1]], b: [outerEast, bath.a[1]],
      supports: ['service-spine solid wall', 'outer-east wall above actual arched water opening'], wallCoreMm: core(bath), wallLoadedLengthMm: outerEast - bath.a[0] },
  ]
  const soffit = m.sections.loggiaSoffit
  const stairSource = floor.finite_floor_frame.stair
  const headerY = m.stairGuard.treadGeometry.bearingAxesY[0]
  const stairUpperWindow = m.archOpeningRegister.GROUND.find(o => o.wall === 'outer-west' && o.centre - o.width / 2 < headerY && o.centre + o.width / 2 > headerY)
  if (!stairUpperWindow) throw new Error('Expected actual west stair-header window in the source arch register')
  const openingRanges = (id: string) => m.openings.GROUND.filter(o => o.wall === id).map(o => [o.centre - o.width / 2, o.centre + o.width / 2])
  const field = (id: string) => {
    const f = floor.floor_fields.find(f => f.id === id)
    if (!f) throw new TypeError(`Missing envelope core source field ${id}`)
    return f.rectangle
  }
  const rearEastArchPreferences = includeRearEastTrial ? m.openingRewinds?.filter(o =>
    o.level === 'GROUND' && o.wall === 'rear-east' && o.operation === 'OPEN ARCH preferred') ?? [] : []
  if (includeRearEastTrial && rearEastArchPreferences.length !== 1) {
    throw new TypeError('The rear-east vertical trial requires one bound occupied open-arch preference')
  }
  const rearEastPantryContinuitySource = includePantryContinuityTrial ? (() => {
    const grid = JSON.parse(bound.observed['project/str/studies/current-house-grid.json'].bytes.toString()) as {
      crossBeams?: Record<string, { a: [number, number]; b: [number, number]; width: number; z: [number, number] }>
    }
    const lower = grid.crossBeams?.['rear-E']
    const former = m.pantryReplacement?.oldShelfComparisonDeleted === true
      ? m.pantrystandardDoor?.inheritedDoor?.rough : undefined
    const stillOperating = former && m.openings.GROUND.some(o => o.wall === 'rear-east'
      && o.centre - o.width / 2 < former[1] && o.centre + o.width / 2 > former[0])
    return { formerPantryIntervalMm: !stillOperating && former ? former : null,
      lowerReceiver: lower ? { id: 'rear-E', ...lower } : null }
  })() : undefined
  return { ...(includeNorthRoofSeat ? { northRoofSeatSource: { roof: { shell: m.shell, courtInset: m.court[0],
      ridgeInset: m.roofDevelopment.ridgeInset, overhang: m.roofDevelopment.overhang, eaves: m.roofDevelopment.eavesDatum,
      pitchDeg: m.roofDevelopment.pitch, buildDepth: m.roofDevelopment.totalNormal / Math.cos(m.roofDevelopment.pitch * Math.PI / 180) },
      normalLayersMm: m.roofDevelopment.normalLayers, sourceFirstFflMm: m.sections.firstFFL,
      privateCeilingTopControlZMm:m.roofDevelopment.protectedCeiling.top,
      firstArches:m.archOpeningRegister.FIRST.map(a=>({...a,radialRingMm:a.radialRingTrial})),
      firstPurlin:{courtSeatOffsetYMm:1000*Math.min(...ordinaryRows!.map(r=>r.x)),widthTangentMm:roofGeometry.sections.secondary.B,depthNormalMm:roofGeometry.sections.secondary.H} } } : {}),
    ...(includeRearEastTrial ? { rearEastOpenArchPreference: rearEastArchPreferences[0].interval } : {}),
    ...(rearEastPantryContinuitySource ? { rearEastPantryContinuitySource } : {}),
    ...(includeEnvelopeCore ? { upperEnvelopeCoreSource: {
      outerAxesXYXYMm: surface.inner_axis_rectangle_mm,
      courtAxesXYXYMm: [field('west-stair-gallery')[2], field('south-W-gallery')[3], field('east-gallery')[0], field('above-loggia')[1]],
      coreWidthMm: 2 * (m.envelope - m.finishRewind.dry.total - outerWest),
      firstArches: m.archOpeningRegister.FIRST,
      firstPorts: m.exteriorPortGeometry.filter(p => p.level === 1).map(p => ({ id: p.id, wall: p.wall,
        alongMm: p.p[p.wall.endsWith('west') || p.wall.endsWith('east') ? 1 : 0], localZMm: p.localZ, radiusMm: p.r })) } } : {}),
    floorSupportWalls: m.groundWalls.map(w => ({ id: w.id, a: w.a, b: w.b, core: w.structuralCore, holes: w.holes ?? [] })),
    upperWalls: m.upperWalls.map(w => ({ id: w.id, a: w.a, b: w.b, core: w.structuralCore, faceFinish: w.faceFinish })),
    serviceRiserReservationXYWHMm: m.servicesInterface?.plant?.riser ?? null,
    easternFloorPenetrationRequirements: [
      { id: 'plant-riser-proposed-trimmed-aperture', rectXYXYMm: rectangular(service.plant.formedOpeningProposal), status: service.plant.openingStatus },
      { id: 'family-bath-formed-port-requirement', rectXYXYMm: round(bathPort.centre[0], bathPort.centre[1], bathPort.formedDiameter), status: bathPort.scope },
      { id: 'family-wet-room-port-trial', rectXYXYMm: round(wetPort[0], wetPort[1], wetPort[2]), status: service.interfaces.familyWetRoom.status },
    ],
    floorLiningDepthMm: m.finishRewind.dry.total,
    floorOuterOpenings: { south: openingRanges('outer-south'), north: openingRanges('outer-north'), courtWest: openingRanges('court-west'), courtEast: openingRanges('court-east'), courtSouth: openingRanges('court-south') },
    referenceGroundFflMm: m.sections.groundFFL, referenceFirstFflMm: m.sections.firstFFL, referenceAtticDatumMm: m.sections.atticDatum,
    referenceEavesMm: m.roofDevelopment.eavesDatum, referenceRidgeMm: m.roofSelectionComparison.retained.ridge,
    stair: { risers: layoutRevision.stair.risers, goingMm: layoutRevision.stair.going, footprintXYWHMm: m.stair,
      finishedFlightWidthBeforeRailMm: m.stairFinishRewind.provisionalEqualFlightWidth,
      bearingAxesYMm: m.stairGuard.treadGeometry.bearingAxesY,
      flightCentreXMm: [m.stairGuard.lowerFlightX, m.stairGuard.upperFlightX].map(r => (r[0] + r[1]) / 2),
      landingNorthAxisYMm: stairSource.midlanding_slab.NSsupport_axes[1], sourcePostXYWHMm: stairSource.midlanding_post_core,
      westSillXYWHMm: stairSource.midlanding_beam.west_RC_sill_receiver,
      headerFloorTributaryMm: floor.floor_fields.find(f => f.id === 'west-south')!.axis_span / 2,
      finishedWestEdgeMm: m.stairGuard.finishedAperture[0], referenceWindowSillMm: m.lowCillWindowGuard.opening.sill,
      referenceWindowHeadMm: m.lowCillWindowGuard.opening.head, referenceGuardBaseMm: m.lowCillWindowGuard.supportEnquiry.retainedPlateAtZ,
      westWindowYMm: m.lowCillWindowGuard.opening.rawJambs, guardLegsYMm: m.lowCillWindowGuard.supportEnquiry.legsY,
      referenceGuardBasePlateXMm: m.lowCillWindowGuard.supportEnquiry.retainedBasePlateEW,
      referenceGuardSubstrate: m.lowCillWindowGuard.supportEnquiry.substrate,
      referenceWestSillZMm: [stairSource.midlanding_beam.receiver_bottom, stairSource.midlanding_beam.receiver_top],
      referenceUpperHeadroomMm: m.stairGuard.minimumDeclaredHeadrooms.upperArrivalBelowRoofControl,
      groundSupportTopMm: m.sections.groundFloorRC.top,
      upperWindowYMm: [stairUpperWindow.centre - stairUpperWindow.width / 2, stairUpperWindow.centre + stairUpperWindow.width / 2],
      upperWindowOuterCrownMm: stairUpperWindow.head + stairUpperWindow.radialRingTrial,
      allWestOpeningsYMm: m.openings.GROUND.filter(o => o.wall === 'outer-west').map(o => [o.centre - o.width / 2, o.centre + o.width / 2]),
      westRoofTributaryMm: (floor.floor_fields.find(f => f.id === 'west-stair-gallery')!.rectangle[2] - outerWest) / 2,
      southWallExtentXMm: [studyNorth.a[0], studyNorth.b[0]], southWallOpeningsXMm: studyNorth.holes, southWallCoreYMm: studyNorth.structuralCore },
    entranceVoidXYWHMm: m.void, archOuterCrownMm: m.insulatedPortal.rawCrown + m.insulatedPortal.ring,
    loggiaSoffitLayersMm: soffit.insulation + soffit.railLathTerritory + soffit.mineralProtection,
    floorEnvelopeXYXYMm: surface.inner_axis_rectangle_mm, courtXYWHMm: m.court,
    floorFields: floor.floor_fields.map(f => ({ id: f.id, rectangleXYXYMm: f.rectangle, direction: f.direction, spanMm: f.axis_span })),
    grossSourceFloorAreaM2: surface.gross_surface_m2, bridgeAreaM2: surface.bridge_m2, residualAreaM2: surface.residual_m2,
    westGallerySupportXMm: loggiaWest, rearReceivingWall: { axisYMm: rear.a[1], coreYMm: rear.structuralCore,
      extentXMm: [rear.a[0], rear.b[0]], openingsXMm: rear.holes },
    eastArchReceiver: { wallAxisXMm: m.outerServiceArch.supports.axisX,
      coreWidthMm: 2 * (m.envelope - m.finishRewind.dry.total - outerWest), finishedInsideXMm: m.shell - m.envelope,
      openingYMm: m.outerServiceArch.rawY, archOuterCrownMm: m.outerServiceArch.ringTop,
      groundSupportAxesYMm: m.outerServiceArch.supports.nodeAxesY,
      allOpeningsYMm: m.openings.GROUND.filter(o => o.wall === 'outer-east').map(o => [o.centre - o.width / 2, o.centre + o.width / 2]),
      floorTributaryMm: floor.floor_fields.find(f => f.id === 'east-strip')!.axis_span / 2,
      roofTributaryMm: (outerEast - floor.floor_fields.find(f => f.id === 'east-gallery')!.rectangle[0]) / 2 }, beams }
}

export function readSteelPrecastSettings() { return admitSteelPrecastSettings(JSON.parse(read(steelPrecastDefaultsPath).toString())) }

export function readSteelPrecastCase(resolved: CurrentDesignResolution) {
  const bound = bind(resolved)
  return { schema: 'str-steel-precast-request/1' as const, design: resolved.design,
    comparison: { schema: 'str-steel-precast-case/1' as const, planDigest: bound.binding.applicability.planDigest,
      bindingDigest: bound.sourceDigest, settings: readSteelPrecastSettings() } }
}

export function runSteelPrecastCase(resolved: CurrentDesignResolution, input: unknown, reader = read) {
  const bound = bind(resolved, reader)
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).sort().join(',') !== 'bindingDigest,planDigest,schema,settings') {
    throw new TypeError('Expected the explicit versioned steel/precast case')
  }
  const trial = input as ReturnType<typeof readSteelPrecastCase>['comparison']
  if (trial.schema !== 'str-steel-precast-case/1' || trial.planDigest !== bound.binding.applicability.planDigest || trial.bindingDigest !== bound.sourceDigest) {
    throw new Error('Stale or unsupported steel/precast case binding')
  }
  const settings = admitSteelPrecastSettings(trial.settings)
  const result = calculateSteelPrecast(geometryFrom(bound, Boolean(settings.upperEnvelopeCore), Boolean(settings.rearEastOpeningVerticalTrial),
    Boolean(settings.rearEastPantryContinuityTrial), Object.hasOwn(settings, 'northRoofSeat')), settings)
  const occupiedPlan = projectOccupiedPlan(bound.occupied.house.model as unknown as OccupiedPlanSource, result.geometry,
    result.upperWallEditAssessment.editedObjectIds, result.settings.firstFflMm, bound.occupied.binding.digest)
  const occupiedGround = drawOccupiedPlan(occupiedPlan, 'GROUND'), occupiedFirst = drawOccupiedPlan(occupiedPlan, 'FIRST')
  const envelopeCore = drawUpperEnvelopeCore(result)
  return { ...result, occupiedPlan, occupiedPlanInteraction: occupiedFirst.interaction, groundCut: runSteelGroundCut(result), source: { planDigest: trial.planDigest, bindingDigest: bound.sourceDigest, caseDigest: sha256SemanticFingerprint(trial),
    occupiedBindingDigest: bound.occupied.binding.digest, files: Object.fromEntries(inputPaths.map(p => [p, bound.observed[p].blob])) },
    drawings: { ...drawSteelPrecastComparison(result), rearJoint: drawRearEndPlate(result), occupiedGround: occupiedGround.drawing, occupiedFirst: occupiedFirst.drawing,
      ...(envelopeCore ? { envelopeCore } : {}) } }
}
