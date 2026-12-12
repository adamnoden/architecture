import { admitStairRouteCase } from './stair-route.js'
import {admitPlantCarrierChoice} from './inlet-plant-carrier-choice.js'
import {admitFirstLightingLiningChoice}from './assemblies/first-lighting-lining-choice.js'
import {firstLightingLiningDefaultsPath}from './assemblies/first-lighting-lining-case.js'
import {admitStoreDrainChoice} from './inlet-store-drain-choice.js'
import {readGroundPocketSettings} from './structural-ground-pocket-settings.js'
import {runGroundPocketComparison} from './structural-ground-pockets.js'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { sha256SemanticFingerprint, stableJsonStringify } from '../../core/identity.js'
import { compileCurrentDesignBundle, prepareCurrentDesignCompile } from './compile.js'
import { readStudyRoomKitReferenceCase } from './assemblies/study-room-kit.js'
import { admitStudyLightingCase, readStudyLightingReferenceCase, studyLightingStageFields, studyLightingDefaultsPath, studyLightingComponentsPath } from './assemblies/study-lighting.js'
import { resolveCurrentDesign, type CurrentDesignResolution } from './resolve.js'
import { readStructuralDpcOriginSettings } from './structural-dpc.js'
import { compileInletAssembly, readInletAssemblySettings } from './inlet-assembly.js'
import { readFixedInletSettings } from './inlet-fixed-entry.js'
import { inletCabinetStageFields } from './inlet-cabinet-copper.js'
import {admitSplitPlantRoomChoice} from './inlet-split-plant-room.js'
import {plantIncidentReleasePaths} from './inlet-plant-release-paths.js'
import {reviewPlantExchange,admitPlantDisconnectChoice} from './plant-exchange.js'
import {readBoundOccupiedServices} from './occupied-services.js'
import { inletSourceEnvelopeFields } from './inlet-source-envelope.js'
import { joinedRcFloorStageFields, savedJoinedRcFloorCase } from './structural-rc-floor.js'
import { verticalRcFloorStageFields, savedVerticalRcFloorCase } from './structural-vertical-floor.js'
import { masonryFrameStageFields, savedMasonryFrameCase } from './structural-masonry-frame.js'
import { floorSectionStageFields, savedFloorSectionCase } from './structural-floor-section.js'
import { upperRoofBearingStageFields, savedUpperRoofBearingCase } from './structural-upper-bearing.js'
import { steelPrecastDefaultsPath, readSteelPrecastSettings } from './structural-steel-precast.js'
import { steelPrecastStageFields } from './steel-precast-kernel.js'

const repository = new URL('../../../', import.meta.url)
const implementationRoots = [
  'compiler/reference-house/current-design/', 'compiler/reference-house/georgian/', 'compiler/core/',
  'compiler/architectural-drawing/', 'compiler/publication-drawing/', 'compiler/publication-drawing-v2/',
] as const
const additionalImplementationFiles = [
  'compiler/units.ts',
  'compiler/reference-house/ade-plan.ts',
  'compiler/reference-house/construction-bay/opening-inspection.ts',
  'compiler/reference-house/internal-partitions.ts',
  'compiler/reference-house/units.ts',
  'project/ccr/studies/source-coverage.ts',
  'project/design-constraints.ts',
  'project/had/studies/inlet-maintenance.mjs',
  'project/had/studies/purge-window-interfaces.mjs',
  'project/had/studies/radiator-maintenance.mjs',
  'project/had/studies/store-discharge-release.mjs',
  'project/had/studies/store-exchange.mjs',
  'project/oas/studies/study-dry-seam.mjs',
  'project/ias/studies/study-furniture-motion.py',
  'project/ias/studies/study-floor-handling.py',
  'project/ias/studies/study-structural-renewal.py',
  'project/bcr/studies/bay-interface-study.py',
  'project/ias/studies/workable-floor-tiles.mjs',
  'project/ias/studies/workable-lining-dimensions.mjs',
  'project/str/studies/retained_components.py',
  'project/str/studies/retained_component_geometry.py',
  'project/str/studies/retained-contact.py',
  'project/str/studies/dry_side_ground_section.py',
  'project/had/studies/closed_service_floor.py',
  'project/str/studies/vertical_rc_floor.py',
  'project/str/studies/vertical_floor_plate.py',
  'project/str/studies/vertical_floor_numerics.py',
  'project/str/studies/service_room_ground.py',
  'project/str/studies/current_finite_rc_joint.py',
  'project/str/studies/finite_joint_geometry.py',
  'project/str/studies/finite_joint_membrane_trace.py',
  'project/str/studies/finite_joint_normal_observer.py',
  'project/str/studies/finite_floor_contour.py',
  'project/str/studies/finite_rc_joint_solid.py',
  'project/str/studies/finite_joint_contact_trace.py',
  'project/str/studies/vertical_floor_views.py',
  'project/str/studies/vertical-floor-requirements.txt',
  'project/str/studies/distributed_floor_compatibility.py',
  'project/str/studies/perforated_floor_condensation.py',
  'project/str/studies/distributed_floor_views.py',
  'project/mat/studies/ring-roof-pitch-case.py',
] as const
const stageKeys = ['stairRoute', 'steelPrecast', 'structuralSuccessor', 'distributedFloor', 'joinedRcFloor', 'verticalRcFloor', 'masonryFrame', 'upperRoofBearing', 'floorSection', 'groundPocketLoads', 'retainedComponents', 'groundSection', 'houseVerticalProfile', 'serviceFloor', 'roofPitch', 'eastGroundReceiving', 'northCollector', 'rearFoulVent', 'inletSillInsert', 'inletFault', 'fixedInlet', 'inletCabinet', 'inletSourceEnvelope', 'plantExchange', 'plantCarrier', 'inletRemovals', 'inletCovers', 'inletAssembly', 'studyRoomKit', 'studyLighting', 'studyLightingLining'] as const
const sourceDatumStages = ['occupiedServices', 'selectedWaterEvent', 'eastGroundReceiving', 'structuralSuccessor', 'distributedFloor', 'joinedRcFloor', 'verticalRcFloor', 'masonryFrame', 'upperRoofBearing', 'floorSection', 'groundPocketLoads',
  'retainedComponents', 'roofPitch', 'northCollector', 'rearFoulVent', 'inletSillInsert', 'inletFault', 'fixedInlet', 'inletCabinet', 'inletSourceEnvelope', 'plantExchange', 'plantCarrier',
  'inletRemovals', 'inletCovers', 'inletAssembly', 'studyRoomKit', 'studyLighting', 'studyLightingLining'] as const
type Settings = Readonly<Record<string, unknown>>
type EngineeringStages = Partial<Readonly<Record<Exclude<typeof stageKeys[number], 'inletCovers' | 'inletRemovals'>, Settings>>> & {
  readonly inletRemovals?: readonly Settings[]
  readonly inletCovers?: readonly Settings[]
}
type SourceBindings = {
  readonly disciplines: Readonly<Record<string, string>>
  readonly implementations: Readonly<Record<string, string>>
  readonly authoredDefaults: Readonly<Record<string, string>>
}

const successorFields = ['northWallWidthMm', 'memberLaw', 'jointLaw', 'boundaryActions'] as const
const distributedFields = ['cornerWidthsMm', 'memberLaw', 'jointLaw', 'membraneLaw', 'edgeBand', 'maxPitchMm', 'edits', 'boundaryCase', 'receivingLaws', 'use'] as const
const retainedFields = ['cutZMm', 'roofRiseMm', 'edits', 'retentionPaths'] as const
const northFields = ['portAxisXYMm', 'dragDemandFactor', 'remoteMainBarShiftMm', 'chordBendRadiusMm',
  'toeTransferIntervalMm', 'keyContactTrial', 'placementToleranceMm', 'yawProbe', 'deadLoadReplay', 'portStrategy', 'dpcOriginAudit'] as const
const foulFields = ['riserAxisXYMm', 'wetStackAirTakeoffZMm', 'terminalZMm', 'buriedReceiving'] as const
const inletFields = ['branch', 'washer', 'cheekMm', 'retainedSideLandMm', 'receiverRailWidthMm',
  'minimumFrontBridgeMm', 'axialTravelMm', 'sideTravelMm', 'closure'] as const
const insertFields = ['eastEdgeMm', 'headZMm', 'plantPressureAxisXMm', 'plantVentOuterZMm'] as const
const faultFields = ['branches'] as const
const assemblyFields = ['plantSouthLegLevelMm', 'splitRoof', 'supportRails'] as const
const removalFields = ['branch', 'drawMm', 'roofAccess', 'washer', 'utilityTaperRemoved', 'preparation'] as const
const studyFields = ['pitchMm', 'wearingFace', 'finishDepthMm', 'groundDeckLevelLossMm', 'firstRestBoardSizeMm', 'ordinaryHandling', 'frameFootClearanceMm', 'floorBorderMinimumMm', 'installedServices', 'floorWorkerTopMm', 'floorPosture', 'wallPanelWidthMm', 'wallFace', 'wallReleaseMm', 'opening', 'oakComposition', 'wallBayTrial'] as const

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
}

function exactKeys(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return object(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}

function settings(value: unknown, allowed: readonly string[], name: string): Settings {
  if (!object(value) || Object.keys(value).some(key => !allowed.includes(key))) {
    throw new TypeError(`Unknown ${name} engineering setting or derived identity supplied`)
  }
  return value
}

function select<T extends object>(value: T, fields: readonly string[]): Settings {
  return Object.fromEntries(Object.entries(value).filter(([key]) => fields.includes(key)))
}

function implementationFiles(directory: string): string[] {
  return readdirSync(new URL(directory, repository), { withFileTypes: true }).flatMap(entry => {
    const path = directory + entry.name
    if (entry.isDirectory()) return implementationFiles(path + '/')
    return entry.isFile() && path.endsWith('.ts') && !path.endsWith('.test.ts') ? [path] : []
  }).sort()
}

function sourceBindings(resolved: CurrentDesignResolution): SourceBindings {
  const paths = [...implementationRoots.flatMap(implementationFiles), ...additionalImplementationFiles].sort()
  return {
    disciplines: Object.fromEntries(resolved.disciplineBindings.map(binding => [binding.id, binding.digest]).sort(([a], [b]) => a.localeCompare(b))),
    authoredDefaults: Object.fromEntries(['project/ias/studies/crafted-study-handling-plan.json', studyLightingDefaultsPath, studyLightingComponentsPath,firstLightingLiningDefaultsPath, steelPrecastDefaultsPath].map(path => {
      const bytes = readFileSync(new URL(path, repository))
      return [path, createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')]
    })),
    implementations: Object.fromEntries(paths.map(path => {
      const bytes = readFileSync(new URL(path, repository))
      return [path, createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')]
    })),
  }
}

function acceptedCompile(design: unknown) {
  const resolved = resolveCurrentDesign(design)
  if (resolved.design.source.kind !== 'georgian-layout-revision') {
    throw new TypeError('Engineering stages require the accepted current design basis')
  }
  return { resolved, compile: prepareCurrentDesignCompile(resolved.design) }
}

export async function readRetainedInletComparisonDocument(design: unknown) {
  const { resolved, compile } = acceptedCompile(design)
  const [north, foul, sill] = await Promise.all([
    compile.readNorthCollectorCase(), compile.readRearFoulVentCase(), compile.readInletSillInsertCase(),
  ])
  if (!('collector' in north) || !('vent' in foul)) throw new Error('Current engineering cases are unavailable')
  const [fault, removals] = await Promise.all([
    compile.readInletFaultCase(sill.insert), compile.readInletRemovalCases(sill.insert),
  ])
  const removalCases = removals.map(({ removal }) => ({ ...removal, roofAccess: 'clear-strip-comparison' as const }))
  const covers = await compile.readInletCoverCases({ insertCase: sill.insert, removalCases })
  return {
    schema: 'current-engineering-document/1' as const,
    design: resolved.design,
    bindings: sourceBindings(resolved),
    stages: {
      northCollector: { ...select(north.collector, northFields), dpcOriginAudit: readStructuralDpcOriginSettings(resolved) },
      rearFoulVent: select(foul.vent, foulFields),
      inletSillInsert: select(sill.insert, insertFields),
      inletFault: select(fault.fault, faultFields),
      inletRemovals: removalCases.map(removal => select(removal, removalFields)).sort((a, b) => String(a.branch).localeCompare(String(b.branch))),
      inletCovers: covers.map(({ cover }) => select(cover, inletFields)).sort((a, b) => String(a.branch).localeCompare(String(b.branch))),
      inletAssembly: readInletAssemblySettings(resolved),
      studyRoomKit: select({ ...readStudyRoomKitReferenceCase(), finishDepthMm: 15, installedServices: 'wall-hung-candidate',
        frameFootClearanceMm: 5, firstRestBoardSizeMm: [300, 300],
        ordinaryHandling: JSON.parse(readFileSync(new URL('project/ias/studies/crafted-study-handling-plan.json', repository), 'utf8')) }, studyFields),
    },
  }
}

export async function readEngineeringDocument(design: unknown) {
  const retained = await readRetainedInletComparisonDocument(design)
  const { compile } = acceptedCompile(design)
  const roof = await compile.readRoofPitchCase()
  const { inletRemovals: _removals, inletCovers: _covers, inletAssembly: _assembly, ...stages } = retained.stages
  return { ...retained, stages: { ...stages, roofPitch: { pitchDeg: roof.roof.pitchDeg }, fixedInlet: readFixedInletSettings() } }
}

/** Explicit opt-in review document; existing callers do not silently adopt a lighting stage. */
export async function readStudyLightingDocument(design: unknown) {
  const document = await readEngineeringDocument(design)
  const { schema: _schema, units: _units, ...lighting } = readStudyLightingReferenceCase()
  return { ...document, stages: { roofPitch: document.stages.roofPitch, studyRoomKit: document.stages.studyRoomKit, studyLighting: lighting } }
}

/** Explicit optional lining comparison; canonical authored stages stay untouched. */
export async function readStudyLightingLiningDocument(design:unknown){
 const document=await readStudyLightingDocument(design),{compile}=acceptedCompile(design),request=await compile.readStudyLightingLiningCase()
 return{...document,stages:{...document.stages,studyLightingLining:{choice:request.choice}}}
}

/** Explicit finite Plant comparison. The inlet source request and carrier share one saved document. */
export async function readPlantCarrierDocument(design:unknown){
 const document=await readEngineeringDocument(design),{compile}=acceptedCompile(design),inlet=await compile.readInletSourceEnvelopeCase(),carrier=await compile.readPlantCarrierCase()
 return{...document,stages:{inletSourceEnvelope:{...inlet.sourceEnvelope.settings,splitPlantRoom:inlet.sourceEnvelope.splitPlantRoom,storeDrain:inlet.sourceEnvelope.storeDrain},plantCarrier:{choice:carrier.choice}}}
}

/** Explicit stair-route document; source geometry is sampled once, then all replays use its saved case. */
export async function readStairRouteDocument(design: unknown) {
  const { resolved, compile } = acceptedCompile(design)
  return { schema: 'current-engineering-document/1' as const, design: resolved.design, bindings: sourceBindings(resolved),
    stages: { stairRoute: { case: await compile.readStairRouteCase() } } }
}

/** One conventional structural comparison, with no implicit execution or adoption of the RC alternatives. */
export function readSteelPrecastDocument(design: unknown) {
  const { resolved } = acceptedCompile(design)
  return { schema: 'current-engineering-document/1' as const, design: resolved.design,
    bindings: sourceBindings(resolved), stages: { steelPrecast: readSteelPrecastSettings() } }
}

function branchSettings(value: unknown, fields: readonly string[], name: string) {
  if (!Array.isArray(value) || !value.length) throw new TypeError(`Specify at least one ${name} branch`)
  const seen = new Set<unknown>()
  return value.map(input => {
    const selected = settings(input, fields, name)
    if (!['utility', 'plant'].includes(selected.branch as string) || seen.has(selected.branch)) {
      throw new TypeError(`Specify each bound ${name} branch at most once`)
    }
    seen.add(selected.branch)
    return selected
  }).sort((a, b) => String(a.branch).localeCompare(String(b.branch)))
}

function admitStages(value: unknown): EngineeringStages {
  if (!object(value) || !Object.keys(value).length || Object.keys(value).some(key => !(stageKeys as readonly string[]).includes(key))) {
    throw new TypeError('Specify at least one supported engineering stage')
  }
  const stages: EngineeringStages = {
    ...(Object.hasOwn(value, 'stairRoute') ? { stairRoute: { case: admitStairRouteCase(settings(value.stairRoute, ['case'], 'stair route').case) as unknown as Settings } } : {}),
    ...(Object.hasOwn(value, 'steelPrecast') ? { steelPrecast: settings(value.steelPrecast, steelPrecastStageFields, 'steel/precast') } : {}),
    ...(Object.hasOwn(value, 'structuralSuccessor') ? { structuralSuccessor: settings(value.structuralSuccessor, successorFields, 'structural successor') } : {}),
    ...(Object.hasOwn(value, 'distributedFloor') ? { distributedFloor: settings(value.distributedFloor, distributedFields, 'distributed floor') } : {}),
    ...(Object.hasOwn(value, 'joinedRcFloor') ? { joinedRcFloor: settings(value.joinedRcFloor, joinedRcFloorStageFields, 'joined RC floor') } : {}),
    ...(Object.hasOwn(value, 'verticalRcFloor') ? { verticalRcFloor: settings(value.verticalRcFloor, verticalRcFloorStageFields, 'vertical RC floor') } : {}),
    ...(Object.hasOwn(value, 'masonryFrame') ? { masonryFrame: settings(value.masonryFrame, masonryFrameStageFields, 'masonry frame') } : {}),
    ...(Object.hasOwn(value, 'groundPocketLoads') ? { groundPocketLoads: readGroundPocketSettings(value.groundPocketLoads) } : {}),
    ...(Object.hasOwn(value, 'floorSection') ? { floorSection: settings(value.floorSection, floorSectionStageFields, 'floor section') } : {}),
    ...(Object.hasOwn(value, 'upperRoofBearing') ? { upperRoofBearing: settings(value.upperRoofBearing, upperRoofBearingStageFields, 'upper roof bearing') } : {}),
    ...(Object.hasOwn(value, 'retainedComponents') ? { retainedComponents: settings(value.retainedComponents, retainedFields, 'retained components') } : {}),
    ...(Object.hasOwn(value, 'groundSection') ? { groundSection: settings(value.groundSection, ['caseId', 'settings'], 'ground section') } : {}),
    ...(Object.hasOwn(value, 'houseVerticalProfile') ? { houseVerticalProfile: settings(value.houseVerticalProfile, [], 'house vertical profile') } : {}),
    ...(Object.hasOwn(value, 'serviceFloor') ? { serviceFloor: settings(value.serviceFloor, ['caseId', 'settings'], 'service floor') } : {}),
    ...(Object.hasOwn(value, 'roofPitch') ? { roofPitch: settings(value.roofPitch, ['pitchDeg'], 'roof pitch') } : {}),
    ...(Object.hasOwn(value, 'eastGroundReceiving') ? { eastGroundReceiving: settings(value.eastGroundReceiving, ['farEndWaterLevelMm', 'containment'], 'east ground receiving') } : {}),
    ...(Object.hasOwn(value, 'northCollector') ? { northCollector: settings(value.northCollector, northFields, 'north collector') } : {}),
    ...(Object.hasOwn(value, 'rearFoulVent') ? { rearFoulVent: settings(value.rearFoulVent, foulFields, 'rear foul vent') } : {}),
    ...(Object.hasOwn(value, 'inletSillInsert') ? { inletSillInsert: settings(value.inletSillInsert, insertFields, 'inlet sill insert') } : {}),
    ...(Object.hasOwn(value, 'inletFault') ? { inletFault: settings(value.inletFault, faultFields, 'inlet fault') } : {}),
    ...(Object.hasOwn(value, 'fixedInlet') ? { fixedInlet: settings(value.fixedInlet, Object.keys(readFixedInletSettings()), 'fixed inlet') } : {}),
    ...(Object.hasOwn(value, 'plantExchange') ? {plantExchange:(()=>{const stage=settings(value.plantExchange,['choice'],'plant disconnect');return{choice:admitPlantDisconnectChoice(stage.choice)}})()} : {}),
    ...(Object.hasOwn(value, 'inletSourceEnvelope') ? { inletSourceEnvelope: (()=>{const stage=settings(value.inletSourceEnvelope,[...inletSourceEnvelopeFields,'splitPlantRoom','storeDrain'],'inlet source envelope');return{...stage,...(Object.hasOwn(stage,'storeDrain')?{storeDrain:admitStoreDrainChoice(stage.storeDrain)}:{}),...(Object.hasOwn(stage,'splitPlantRoom')?{splitPlantRoom:admitSplitPlantRoomChoice(stage.splitPlantRoom)}:{})}})() } : {}),
    ...(Object.hasOwn(value,'plantCarrier')?{plantCarrier:{choice:admitPlantCarrierChoice(settings(value.plantCarrier,['choice'],'Plant carrier').choice)}}:{}),
    ...(Object.hasOwn(value, 'inletCabinet') ? { inletCabinet: settings(value.inletCabinet, inletCabinetStageFields, 'inlet cabinet') } : {}),
    ...(Object.hasOwn(value, 'inletRemovals') ? { inletRemovals: branchSettings(value.inletRemovals, removalFields, 'inlet removal') } : {}),
    ...(Object.hasOwn(value, 'inletCovers') ? { inletCovers: branchSettings(value.inletCovers, inletFields, 'inlet cover') } : {}),
    ...(Object.hasOwn(value, 'inletAssembly') ? { inletAssembly: settings(value.inletAssembly, assemblyFields, 'inlet assembly') } : {}),
    ...(Object.hasOwn(value, 'studyRoomKit') ? { studyRoomKit: settings(value.studyRoomKit, studyFields, 'Study room kit') } : {}),
    ...(Object.hasOwn(value, 'studyLighting') ? { studyLighting: settings(value.studyLighting, studyLightingStageFields, 'Study lighting') } : {}),
    ...(Object.hasOwn(value,'studyLightingLining')?{studyLightingLining:{choice:admitFirstLightingLiningChoice(settings(value.studyLightingLining,['choice'],'Study lighting lining').choice)}}:{}),
  }
  return stages
}

function prepareEngineeringDocument(input: unknown) {
  if (!exactKeys(input, ['schema', 'design', 'bindings', 'stages']) || input.schema !== 'current-engineering-document/1') {
    throw new TypeError('Expected a versioned current engineering document with design, source bindings and stages')
  }
  const { resolved, compile } = acceptedCompile(input.design)
  const observedBindings = sourceBindings(resolved)
  if (!exactKeys(input.bindings, ['disciplines', 'implementations', 'authoredDefaults'])
      || stableJsonStringify(input.bindings) !== stableJsonStringify(observedBindings)) {
    throw new Error('Stale engineering source or implementation binding; explicitly read and review a refreshed document')
  }
  const stages = admitStages(input.stages)
  if (stages.stairRoute) {
    const source = admitStairRouteCase(stages.stairRoute.case).source
    if (source.basis !== 'nominal' || source.id !== resolved.design.source.id) throw new Error('Unsupported stair-route source basis: this adapter admits explicit nominal-origin candidates only')
    const known = Object.assign({}, ...resolved.disciplineBindings.map(binding => binding.identities), observedBindings.implementations) as Record<string, string>
    if (!source.references['compiler/reference-house/georgian/layout-revision.ts'] || Object.entries(source.references).some(([path, blob]) => known[path] !== blob)) throw new Error('Stale or missing stair-route source reference')
  }
  if (stages.studyLighting && !stages.studyRoomKit) throw new Error('Study lighting requires the sole explicit saved studyRoomKit stage')
  if (stages.studyLighting) admitStudyLightingCase({ schema: 'ias-study-lighting-case/1', units: 'mm', ...stages.studyLighting })
  if(stages.studyLightingLining&&(!stages.studyLighting||!stages.studyRoomKit))throw Error('Study lighting lining requires the same explicit saved studyLighting and studyRoomKit stages')
  if(stages.plantExchange&&!stages.inletSourceEnvelope)throw Error('Plant disconnect trial requires the same saved inletSourceEnvelope stage')
  if(stages.plantCarrier&&!stages.inletSourceEnvelope)throw Error('Plant carrier requires the same saved inletSourceEnvelope stage')
  if(stages.groundPocketLoads&&(!stages.floorSection||!stages.inletSourceEnvelope||!stages.groundSection))throw Error('Ground pocket loads require sole saved floorSection, inletSourceEnvelope and groundSection stages')
  if (stages.floorSection && (!stages.upperRoofBearing || typeof stages.floorSection.thicknessMm !== 'number' || !Number.isFinite(stages.floorSection.thicknessMm) || stages.floorSection.thicknessMm < 200 || stages.floorSection.thicknessMm > 250)) throw new Error('Floor section requires sole saved upperRoofBearing controls and explicit finite thickness 200..250 mm')
  if (stages.upperRoofBearing && !stages.masonryFrame) throw new Error('Upper roof bearing requires the sole saved masonryFrame controls and distributed floor')
  if (stages.houseVerticalProfile && !stages.groundSection) throw new Error('The house vertical profile requires the sole saved groundSection stage')
  if (stages.serviceFloor && !stages.groundSection) throw new Error('The service floor requires an explicit saved groundSection stage; its floor levels cannot be supplied independently')
  const document = { schema: input.schema, design: resolved.design, bindings: observedBindings, stages }
  const documentIdentity = {
    digest: sha256SemanticFingerprint(document),
    planDigest: compile.source.planDigest,
    sourceBindingsDigest: sha256SemanticFingerprint(observedBindings),
  }
  return { resolved, compile, observedBindings, stages, documentIdentity }
}

/** Same admission and identity as the heavy compiler, without running analysis. */
export function readEngineeringDocumentIdentity(input: unknown) {
  return prepareEngineeringDocument(input).documentIdentity
}

export async function compileEngineeringDocument(input: unknown) {
  const { resolved, compile, observedBindings, stages, documentIdentity } = prepareEngineeringDocument(input)
  const engineering: {
    stairRoute?: Awaited<ReturnType<typeof compile.stairRouteCase>>
    steelPrecast?: Awaited<ReturnType<typeof compile.steelPrecastCase>>
    structuralSuccessor?: Awaited<ReturnType<typeof compile.structuralSuccessorCase>>
    distributedFloor?: Awaited<ReturnType<typeof compile.distributedFloorCase>>
    joinedRcFloor?: Awaited<ReturnType<typeof compile.joinedRcFloorCase>>
    verticalRcFloor?: Awaited<ReturnType<typeof compile.verticalRcFloorCase>>
    masonryFrame?: Awaited<ReturnType<typeof compile.masonryFrameCase>>
    upperRoofBearing?: Awaited<ReturnType<typeof compile.upperRoofBearingCase>>
    floorSection?: Awaited<ReturnType<typeof compile.floorSectionCase>>
    groundPocketLoads?: ReturnType<typeof runGroundPocketComparison>
    retainedComponents?: Awaited<ReturnType<typeof compile.retainedComponentCase>>
    groundSection?: Awaited<ReturnType<typeof compile.groundSectionCase>>
    houseVerticalProfile?: Awaited<ReturnType<typeof compile.houseVerticalProfileCase>>
    serviceFloor?: Awaited<ReturnType<typeof compile.serviceFloorCase>>
    roofPitch?: Awaited<ReturnType<typeof compile.roofPitch>>
    eastGroundReceiving?: Awaited<ReturnType<typeof compile.eastGroundReceiving>>
    northCollector?: Awaited<ReturnType<typeof compile.northCollectorCase>>
    rearFoulVent?: Awaited<ReturnType<typeof compile.rearFoulVent>>
    inletSillInsert?: Awaited<ReturnType<typeof compile.inletSillInsert>>
    inletFault?: Awaited<ReturnType<typeof compile.inletFault>>
    fixedInlet?: Awaited<ReturnType<typeof compile.fixedInletCase>>
    inletSourceEnvelope?: Awaited<ReturnType<typeof compile.inletSourceEnvelopeCase>>
    plantColdIsolationReview?: ReturnType<typeof plantIncidentReleasePaths> | null
    plantExchangeReview?: ReturnType<typeof reviewPlantExchange> | null
    plantCarrier?: Awaited<ReturnType<typeof compile.plantCarrierCase>>
    inletCabinet?: Awaited<ReturnType<typeof compile.inletCabinetCase>>
    inletRemovals?: readonly Awaited<ReturnType<typeof compile.inletRemoval>>[]
    inletCovers?: readonly Awaited<ReturnType<typeof compile.inletCover>>[]
    inletAssembly?: ReturnType<typeof compileInletAssembly>
    studyRoomKit?: Awaited<ReturnType<typeof compile.studyRoomKit>>
    studyLighting?: Awaited<ReturnType<typeof compile.studyLighting>>
    studyLightingLining?: Awaited<ReturnType<typeof compile.studyLightingLining>>
  } = {}
  const manifest: { stage: string; settingsDigest: string; resultDigest: string; controls: readonly string[]; dependsOn: readonly string[];
    applicability?: { state: 'withheld-for-stage-change' | 'withheld-for-source-correspondence'; controllingStage: 'stairRoute' | 'steelPrecast' | 'roofPitch' | 'groundSection' | 'joinedRcFloor' | 'verticalRcFloor' | 'masonryFrame' | 'upperRoofBearing' | 'floorSection' | 'inletCabinet' | 'inletSourceEnvelope' | 'stairCorrespondence';
      additionalControllingStages?: readonly string[]; reason: string } }[] = []
  const coordinationDiagnostics: { code: string; objectId?: string; state: 'uncoordinated-comparisons'; stages: readonly string[]; message: string }[] = []
  const recordResult = (stage: string, settings: unknown, result: unknown, upstream: readonly string[] = []) => {
    manifest.push({ stage, settingsDigest: sha256SemanticFingerprint(settings), resultDigest: sha256SemanticFingerprint(result),
      controls: object(settings) && Object.keys(settings).length ? Object.keys(settings).sort().map(key => `stages.${stage}.${key}`) : ['design'],
      dependsOn: ['design', 'bindings.disciplines', 'bindings.implementations', ...upstream] })
  }
  let savedFloor:ReturnType<typeof savedFloorSectionCase>|undefined
  let savedInlet:unknown
  const base = await compileCurrentDesignBundle(resolved.design)
  recordResult('plans', {}, base.plans)
  recordResult('occupiedServices', {}, base.occupiedServices)
  recordResult('selectedWaterEvent', {}, base.selectedWaterEvent)
  if (base.stairCorrespondence) recordResult('stairCorrespondence', {}, base.stairCorrespondence, ['plans', 'occupiedServices'])
  if (stages.stairRoute) {
    engineering.stairRoute = await compile.stairRouteCase(stages.stairRoute.case)
    recordResult('stairRoute', stages.stairRoute, engineering.stairRoute)
    coordinationDiagnostics.push(...engineering.stairRoute.diagnostics.map(d => ({ ...d, state: 'uncoordinated-comparisons' as const, stages: ['stairRoute'] })))
    const reason = 'The saved stair-route case is an explicit source-bound candidate. Its stair, aperture, wall, door, level, roof and obstruction edits do not adopt or regenerate nominal plans, structural members, services or prior handling evidence.'
    for (const row of manifest.filter(item => item.stage !== 'stairRoute')) row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'stairRoute', reason }
  }
  if (stages.eastGroundReceiving) {
    if (!exactKeys(stages.eastGroundReceiving, ['farEndWaterLevelMm', 'containment'])) {
      throw new TypeError('The saved east receiving stage requires its level and complete source-keyed containment comparison')
    }
    const request = await compile.readEastGroundReceivingCase()
    engineering.eastGroundReceiving = await compile.eastGroundReceiving({ ...request.receiving, ...stages.eastGroundReceiving })
    recordResult('eastGroundReceiving', stages.eastGroundReceiving, engineering.eastGroundReceiving)
    coordinationDiagnostics.push(...engineering.eastGroundReceiving.diagnostics.map(row => ({ ...row,
      state: 'uncoordinated-comparisons' as const, stages: ['eastGroundReceiving'] })))
  }
  if (stages.steelPrecast) {
    const request = await compile.readSteelPrecastCase()
    engineering.steelPrecast = await compile.steelPrecastCase({ ...request.comparison, settings: stages.steelPrecast })
    recordResult('steelPrecast', stages.steelPrecast, engineering.steelPrecast, ['occupiedServices', 'bindings.authoredDefaults'])
    coordinationDiagnostics.push(...engineering.steelPrecast.diagnostics.map(d => ({ ...d,
      state: 'uncoordinated-comparisons' as const, stages: ['steelPrecast'] })))
  }
  if (stages.roofPitch) {
    if (!exactKeys(stages.roofPitch, ['pitchDeg'])) throw new TypeError('The saved roof stage requires its authored pitch')
    const request = await compile.readRoofPitchCase()
    engineering.roofPitch = await compile.roofPitch({ ...request.roof, ...stages.roofPitch })
    recordResult('roofPitch', stages.roofPitch, engineering.roofPitch)
    const water = manifest.find(row => row.stage === 'selectedWaterEvent')!
    water.dependsOn = [...water.dependsOn, 'roofPitch']
    if (engineering.roofPitch.evidence.state === 'withheld-for-pitch-change') {
      water.applicability = { state: 'withheld-for-stage-change', controllingStage: 'roofPitch',
        reason: 'The returned water event retains its bound reference roof. It is not a recomputed event or applicable proof for the edited roof pitch.' }
      const receiving = manifest.find(row => row.stage === 'eastGroundReceiving')
      if (receiving) {
        receiving.dependsOn = [...receiving.dependsOn, 'roofPitch']
        receiving.applicability = { state: 'withheld-for-stage-change', controllingStage: 'roofPitch',
          reason: 'The east receiving calculation retains its source catchment and duty; changing roof pitch does not recompute or admit that upstream water route.' }
      }
    }
  }
  if (stages.structuralSuccessor) {
    const request = await compile.readStructuralSuccessorCase()
    if (!object(request.successor.comparison)) throw new Error('The bound structural successor case is unavailable')
    engineering.structuralSuccessor = await compile.structuralSuccessorCase({ ...request.successor,
      comparison: { ...request.successor.comparison, ...stages.structuralSuccessor } })
    recordResult('structuralSuccessor', stages.structuralSuccessor, engineering.structuralSuccessor)
  }
  let sharedDistributedFloor: Readonly<Record<string, unknown>> | undefined
  if (stages.distributedFloor) {
    const request = await compile.readDistributedFloorCase()
    if (!object(request.floor.comparison) || !object(request.floor.comparison.componentCase)) throw new Error('The current distributed floor inputs are unavailable')
    const { edits, ...authored } = stages.distributedFloor
    sharedDistributedFloor = { ...request.floor.comparison, ...authored,
      componentCase: { ...request.floor.comparison.componentCase, edits: edits ?? request.floor.comparison.componentCase.edits } }
    engineering.distributedFloor = await compile.distributedFloorCase({ ...request.floor, comparison: sharedDistributedFloor })
    recordResult('distributedFloor', stages.distributedFloor, engineering.distributedFloor)
  }
  if (stages.joinedRcFloor) {
    const request = await compile.readJoinedRcFloorCase()
    engineering.joinedRcFloor = await compile.joinedRcFloorCase(savedJoinedRcFloorCase(request.joined,
      stages.joinedRcFloor, sharedDistributedFloor))
    recordResult('joinedRcFloor', stages.joinedRcFloor, engineering.joinedRcFloor, ['distributedFloor'])
    const component = manifest.find(row => row.stage === 'distributedFloor')!
    component.applicability = { state: 'withheld-for-stage-change', controllingStage: 'joinedRcFloor',
      reason: 'The shared floor geometry feeds the joined portal. This separate floor-component replay retains its surrogate northern receivers and pressure boundary; its head actions are not the joined RC response. Use the joinedRcFloor result for this assembled comparison.' }
  }
  if (stages.verticalRcFloor) {
    const request = await compile.readVerticalRcFloorCase()
    engineering.verticalRcFloor = await compile.verticalRcFloorCase(savedVerticalRcFloorCase(request.vertical,
      stages.verticalRcFloor, sharedDistributedFloor))
    recordResult('verticalRcFloor', stages.verticalRcFloor, engineering.verticalRcFloor, ['distributedFloor'])
    const component = manifest.find(row => row.stage === 'distributedFloor')!
    component.applicability = { state: 'withheld-for-stage-change', controllingStage: 'verticalRcFloor',
      reason: 'The shared aperture geometry feeds the vertical RC plate. The separate membrane replay excludes actual plate bending and gravity; use verticalRcFloor for its coupled vertical comparison. Neither result supplies missing receiving resistance or installed acceptance.' }
    const joined = manifest.find(row => row.stage === 'joinedRcFloor')
    if (joined) {
      joined.dependsOn = [...joined.dependsOn, 'verticalRcFloor']
      joined.applicability = { state: 'withheld-for-stage-change', controllingStage: 'verticalRcFloor',
        reason: 'This earlier joined portal replay omits the actual vertical plate self-weight and finite clear-core normal bearings. It cannot be combined with or substitute for the verticalRcFloor head response.' }
    }
  }
  let sharedMasonryFrame: ReturnType<typeof savedMasonryFrameCase> | undefined
  if (stages.masonryFrame) {
    const request = await compile.readMasonryFrameCase()
    sharedMasonryFrame = savedMasonryFrameCase(request.masonry, stages.masonryFrame, sharedDistributedFloor)
  }
  if (stages.masonryFrame && !stages.upperRoofBearing) {
    engineering.masonryFrame = await compile.masonryFrameCase(sharedMasonryFrame!)
    recordResult('masonryFrame', stages.masonryFrame, engineering.masonryFrame, ['distributedFloor'])
    if (engineering.masonryFrame.roofCoupling) {
      const reason = 'The coupled structural roof retains ring master Z6600 and heel Z6860 mm, with no qualified roof-weather datum. The nominal/MAT weather geometry is a different source comparison; neither its roofPitch field nor the retained water event is evidence for this coupled structure.'
      for (const companion of ['roofPitch', 'selectedWaterEvent', 'eastGroundReceiving']) {
        const row = manifest.find(item => item.stage === companion)
        if (!row) continue
        const previous = row.applicability
        row.dependsOn = [...new Set([...row.dependsOn, 'masonryFrame'])]
        row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'masonryFrame',
          ...(previous ? { additionalControllingStages: [...new Set([previous.controllingStage,
            ...(previous.additionalControllingStages ?? [])])].filter(value => value !== 'masonryFrame') } : {}),
          reason: [previous?.reason, reason].filter(Boolean).join(' ') }
      }
      coordinationDiagnostics.push({ code: 'COUPLED_ROOF_WEATHER_NOT_COORDINATED', state: 'uncoordinated-comparisons',
        stages: ['masonryFrame', ...(engineering.roofPitch ? ['roofPitch'] : []), 'selectedWaterEvent'], message: reason })
    }
    for (const stage of ['distributedFloor', 'joinedRcFloor', 'verticalRcFloor']) {
      const preceding = manifest.find(row => row.stage === stage)
      if (!preceding) continue
      if (stage !== 'distributedFloor') preceding.dependsOn = [...new Set([...preceding.dependsOn, 'masonryFrame'])]
      preceding.applicability = { state: 'withheld-for-stage-change', controllingStage: 'masonryFrame',
        reason: 'The separate masonry arch and straight frame replace the former curved RC load path. Earlier membrane/curved-frame responses cannot substitute for or be added to this actual joined gravity response. All remain unqualified comparisons.' }
    }
  }
  let sharedUpperRoofBearing: ReturnType<typeof savedUpperRoofBearingCase> | undefined
  if (stages.upperRoofBearing) {
    const request = await compile.readUpperRoofBearingCase()
    sharedUpperRoofBearing = savedUpperRoofBearingCase(request.bearing, stages.upperRoofBearing, sharedMasonryFrame!)
  }
  if (stages.upperRoofBearing && !stages.floorSection) {
    engineering.upperRoofBearing = await compile.upperRoofBearingCase(sharedUpperRoofBearing!)
    recordResult('upperRoofBearing', stages.upperRoofBearing, engineering.upperRoofBearing, ['distributedFloor', 'stages.masonryFrame'])
    const reason = 'Compression-only upper masonry seats replace the intermediate bilateral roof paths in one actual floor/roof/52-head comparison. Source-ground-0 axial point bearings and the inherited ring have no qualified weather datum, finite pad pressure/sliding, complete wall/roof load or installed acceptance.'
    for (const stage of ['distributedFloor', 'joinedRcFloor', 'verticalRcFloor', 'roofPitch', 'selectedWaterEvent', 'eastGroundReceiving']) {
      const row = manifest.find(item => item.stage === stage)
      if (!row) continue
      const previous = row.applicability
      if (stage !== 'distributedFloor') row.dependsOn = [...new Set([...row.dependsOn, 'upperRoofBearing'])]
      row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'upperRoofBearing',
        ...(previous ? { additionalControllingStages: [...new Set([previous.controllingStage, ...(previous.additionalControllingStages ?? [])])] } : {}),
        reason: [previous?.reason, reason].filter(Boolean).join(' ') }
    }
    coordinationDiagnostics.push({ code: 'UPPER_MASONRY_ROOF_SEATS_UNQUALIFIED', state: 'uncoordinated-comparisons',
      stages: ['upperRoofBearing', ...(engineering.roofPitch ? ['roofPitch'] : []), 'selectedWaterEvent'], message: reason })
  }
  if (stages.floorSection) {
    const request = await compile.readFloorSectionCase()
    savedFloor=savedFloorSectionCase(request.section, stages.floorSection, sharedUpperRoofBearing!)
    engineering.floorSection = await compile.floorSectionCase(savedFloor)
    recordResult('floorSection', stages.floorSection, engineering.floorSection, ['distributedFloor', 'stages.masonryFrame', 'stages.upperRoofBearing'])
  }
  if (stages.retainedComponents) {
    const request = await compile.readRetainedComponentCase()
    engineering.retainedComponents = await compile.retainedComponentCase({ ...request.retained,
      cutZMm: stages.retainedComponents.cutZMm ?? request.retained.cutZMm,
      roofRiseMm: stages.retainedComponents.roofRiseMm ?? request.retained.roofRiseMm,
      componentCase: { ...request.retained.componentCase,
        edits: stages.retainedComponents.edits ?? request.retained.componentCase.edits,
        retentionPaths: stages.retainedComponents.retentionPaths ?? request.retained.componentCase.retentionPaths } })
    recordResult('retainedComponents', stages.retainedComponents, engineering.retainedComponents)
  }
  if (stages.groundSection) {
    if (!exactKeys(stages.groundSection, ['caseId', 'settings'])) throw new Error('The saved ground section requires its explicit case ID and authored settings')
    const request = await compile.readGroundSectionCase()
    engineering.groundSection = await compile.groundSectionCase({ ...request.ground, ...stages.groundSection })
    recordResult('groundSection', stages.groundSection, engineering.groundSection)
  }
  if (stages.houseVerticalProfile) {
    if (!engineering.groundSection) throw new Error('The house vertical profile requires its computed ground section')
    const request = await compile.readHouseVerticalProfileCase()
    engineering.houseVerticalProfile = await compile.houseVerticalProfileCase({ ...request.profile,
      groundCase: engineering.groundSection.authoredCase })
    recordResult('houseVerticalProfile', stages.houseVerticalProfile, engineering.houseVerticalProfile, ['groundSection'])
  }
  if (stages.serviceFloor) {
    if (!engineering.groundSection) throw new Error('The service floor requires its computed saved groundSection stage')
    if (!exactKeys(stages.serviceFloor, ['caseId', 'settings'])) throw new Error('The saved service floor requires only its explicit case ID and authored settings')
    const request = await compile.readServiceFloorCase(engineering.groundSection)
    engineering.serviceFloor = await compile.serviceFloorCase({ ...request.serviceFloor, ...stages.serviceFloor }, engineering.groundSection)
    recordResult('serviceFloor', stages.serviceFloor, engineering.serviceFloor, ['groundSection'])
  }
  const linkedPort = stages.northCollector?.portStrategy === 'linked-west-foul-route'
  let westVentCase: unknown
  const compileWestVent = async (settings: Settings) => {
    const request = await compile.readRearFoulVentCase()
    if (!('vent' in request)) throw new Error('The bound rear foul vent case is unavailable')
    westVentCase = { ...request.vent, ...settings }
    engineering.rearFoulVent = await compile.rearFoulVent(westVentCase)
    recordResult('rearFoulVent', settings, engineering.rearFoulVent)
  }
  if (linkedPort) {
    if (!stages.rearFoulVent) throw new Error('The linked north collector requires an explicit saved west foul vent stage')
    await compileWestVent(stages.rearFoulVent)
  }
  if (stages.northCollector) {
    const request = await compile.readNorthCollectorCase()
    if (!('collector' in request)) throw new Error('The bound north collector case is unavailable')
    engineering.northCollector = await compile.northCollectorCase({ ...request.collector, ...stages.northCollector },
      linkedPort ? westVentCase : undefined)
    recordResult('northCollector', stages.northCollector, engineering.northCollector, linkedPort ? ['rearFoulVent'] : [])
  }
  if (stages.rearFoulVent && !linkedPort) await compileWestVent(stages.rearFoulVent)
  const sill = stages.inletSillInsert || stages.inletFault || stages.fixedInlet || stages.inletRemovals || stages.inletCovers
    ? await compile.readInletSillInsertCase() : undefined
  const insertCase = sill ? { ...sill.insert, ...stages.inletSillInsert } : undefined
  const insertDependency = stages.inletSillInsert ? ['inletSillInsert'] : []
  if (stages.inletSillInsert) {
    engineering.inletSillInsert = await compile.inletSillInsert(insertCase)
    recordResult('inletSillInsert', stages.inletSillInsert, engineering.inletSillInsert)
  }
  if (stages.inletFault) {
    const request = await compile.readInletFaultCase(insertCase)
    engineering.inletFault = await compile.inletFault({ ...request.fault, ...stages.inletFault }, insertCase)
    recordResult('inletFault', stages.inletFault, engineering.inletFault, insertDependency)
  }
  if (stages.fixedInlet) {
    if (!stages.inletSillInsert || !stages.inletFault || !engineering.inletSillInsert || !engineering.inletFault) {
      throw new Error('The fixed inlet requires explicit saved insert and fault stages; no historical carrier is substituted')
    }
    const request = await compile.readFixedInletCase()
    const fault = await compile.readInletFaultCase(insertCase)
    engineering.fixedInlet = await compile.fixedInletCase({ ...request.fixed,
      settings: { ...request.fixed.settings, ...stages.fixedInlet } }, {
      insertCase, faultCase: { ...fault.fault, ...stages.inletFault },
    })
    if (engineering.fixedInlet.source.insertCaseDigest !== engineering.inletSillInsert.source.caseDigest
        || engineering.fixedInlet.source.faultCaseDigest !== engineering.inletFault.source.caseDigest) {
      throw new Error('The fixed inlet does not match its saved upstream insert and fault results')
    }
    recordResult('fixedInlet', stages.fixedInlet, engineering.fixedInlet, ['inletSillInsert', 'inletFault'])
  }
  const removalCases = []
  if (stages.inletRemovals) {
    const requests = await compile.readInletRemovalCases(insertCase)
    const results = []
    for (const removal of stages.inletRemovals) {
      const request = requests.find(request => request.removal.branch === removal.branch)
      if (!request) throw new Error('The requested inlet removal branch is unavailable')
      const selected = { ...request.removal, ...removal }
      const result = await compile.inletRemoval(selected, insertCase)
      removalCases.push(selected)
      results.push(result)
      recordResult(`inletRemovals/${removal.branch}`, removal, result, insertDependency)
    }
    engineering.inletRemovals = results
  }
  if (stages.inletCovers) {
    const sources = { insertCase, ...(stages.inletRemovals ? { removalCases } : {}) }
    const requests = await compile.readInletCoverCases(sources)
    const results = []
    for (const cover of stages.inletCovers) {
      const request = requests.find(request => request.cover.branch === cover.branch)
      if (!request) throw new Error('The requested inlet branch is unavailable')
      const result = await compile.inletCover({ ...request.cover, ...cover }, sources)
      results.push(result)
      recordResult(`inletCovers/${cover.branch}`, cover, result, [...insertDependency,
        ...(stages.inletRemovals?.some(removal => removal.branch === cover.branch) ? [`inletRemovals/${cover.branch}`] : [])])
    }
    engineering.inletCovers = results
  }
  if (stages.inletAssembly) {
    if (!engineering.inletSillInsert || !engineering.inletFault || !engineering.inletRemovals || !engineering.inletCovers) {
      throw new Error('The joined inlet requires explicit insert, fault, both removals and both covers in the saved document')
    }
    engineering.inletAssembly = compileInletAssembly(resolved, stages.inletAssembly, {
      insert: engineering.inletSillInsert, fault: engineering.inletFault, removals: engineering.inletRemovals, covers: engineering.inletCovers,
    })
    recordResult('inletAssembly', stages.inletAssembly, engineering.inletAssembly, ['inletSillInsert', 'inletFault',
      'inletRemovals/utility', 'inletRemovals/plant', 'inletCovers/utility', 'inletCovers/plant'])
  }
  if (stages.inletCabinet) {
    const request = await compile.readInletCabinetCase()
    engineering.inletCabinet = await compile.inletCabinetCase({ ...request.cabinet,
      settings: { ...request.cabinet.settings, ...stages.inletCabinet } })
    recordResult('inletCabinet', stages.inletCabinet, engineering.inletCabinet)
    const reason = 'The copper cabinet changes the incoming route, supports, operating space and renewal sequence. Retained occupied-service and former inlet outputs keep their source arrangement; they are not coordinated drawings or acceptance for this candidate.'
    const previousInletStages = new Set(['occupiedServices', 'inletSillInsert', 'inletFault', 'fixedInlet', 'inletRemovals', 'inletCovers', 'inletAssembly'])
    const affected = manifest.filter(row => previousInletStages.has(row.stage.split('/')[0]))
    for (const row of affected) {
      const previous = row.applicability
      row.dependsOn = [...new Set([...row.dependsOn, 'inletCabinet'])]
      row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'inletCabinet',
        ...(previous ? { additionalControllingStages: [...new Set([previous.controllingStage,
          ...(previous.additionalControllingStages ?? [])])].filter(value => value !== 'inletCabinet') } : {}),
        reason: [previous?.reason, reason].filter(Boolean).join(' ') }
    }
    coordinationDiagnostics.push({ code: 'COPPER_CABINET_SERVICES_NOT_COORDINATED', state: 'uncoordinated-comparisons',
      stages: ['inletCabinet', ...affected.map(row => row.stage)], message: reason })

  }
  if (stages.inletSourceEnvelope) {
    const request = await compile.readInletSourceEnvelopeCase()
    const {splitPlantRoom,storeDrain,...sourceSettings}=stages.inletSourceEnvelope,{splitPlantRoom:_boundCurrentPlantRoom,storeDrain:_boundCurrentStoreDrain,...baseCase}=request.sourceEnvelope
    savedInlet={ ...baseCase,
      ...(splitPlantRoom?{splitPlantRoom:admitSplitPlantRoomChoice(splitPlantRoom)}:{}),...(storeDrain?{storeDrain:admitStoreDrainChoice(storeDrain)}:{}),settings: { ...request.sourceEnvelope.settings, ...sourceSettings } }
    engineering.inletSourceEnvelope = await compile.inletSourceEnvelopeCase(savedInlet, engineering.groundSection, engineering.houseVerticalProfile)
    // Project the already-compiled, fitted branch once. Do not rebind upstream
    // hydraulic/ground/structural evidence to a downstream maintenance review.
    const branch=engineering.inletSourceEnvelope.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison
    if(stages.plantExchange&&!branch)throw Error('Plant disconnect trial requires the represented fitted branch')
    engineering.plantColdIsolationReview=branch?plantIncidentReleasePaths(branch.incidentStations.stations):null
    const occupiedModel=readBoundOccupiedServices(resolved).house.model as any,plant=occupiedModel.architecturalServices.plant,
      emitter=occupiedModel.architecturalServices.emitters.find((e:any)=>e.id==='plant-N')
    const station=plant.primaryBuffer.station,emitterPlan=emitter.completePlanWithValvesAndBrackets
    engineering.plantExchangeReview=branch?reviewPlantExchange(branch,{buffer:{centreMm:[station[0]+station[2]/2,station[1]+station[3]/2],completeDiameterMm:plant.primaryBuffer.completeDiameter,article:plant.primaryBuffer.article,bodyDiameterMm:plant.primaryBuffer.body[2],bodyHeightMm:plant.primaryBuffer.height,maxRetainedHeightMm:plant.primaryBuffer.maxRetainedHeight,dryMassKg:plant.primaryBuffer.dryFullKg[0]},
      emitter:{boxMm:[emitterPlan[0],emitterPlan[1],emitter.bottomLocal,emitterPlan[2],emitterPlan[3],emitter.topLocal-emitter.bottomLocal]}},stages.plantExchange?admitPlantDisconnectChoice(stages.plantExchange.choice):undefined):null
    recordResult('inletSourceEnvelope', stages.inletSourceEnvelope, engineering.inletSourceEnvelope, [...(engineering.groundSection?['groundSection']:[]),...(engineering.houseVerticalProfile?['houseVerticalProfile']:[])])
    if(engineering.plantColdIsolationReview)manifest.push({stage:'plantColdIsolationReview',settingsDigest:sha256SemanticFingerprint(stages.inletSourceEnvelope),
      resultDigest:sha256SemanticFingerprint(engineering.plantColdIsolationReview),controls:['stages.inletSourceEnvelope'],dependsOn:['inletSourceEnvelope','bindings.implementations']})
    if(engineering.plantExchangeReview){
      if(stages.plantExchange)recordResult('plantExchange',stages.plantExchange,engineering.plantExchangeReview.disconnectReview,['inletSourceEnvelope'])
      recordResult('plantExchangeReview',{inletSourceEnvelope:stages.inletSourceEnvelope,disconnectTrial:stages.plantExchange??null},engineering.plantExchangeReview,['inletSourceEnvelope',...(stages.plantExchange?['plantExchange']:[])])
      for(const row of engineering.plantExchangeReview.disconnectReview.interfaces){
       if(row.state==='UNASSESSED')coordinationDiagnostics.push({code:'PLANT_DISCONNECT_UNASSESSED',objectId:row.id,state:'uncoordinated-comparisons',stages:['plantExchangeReview'],message:row.unknown.join(', ')})
       for(const failure of row.failures)coordinationDiagnostics.push({code:'PLANT_DISCONNECT_GEOMETRY_REJECTED',objectId:row.id,state:'uncoordinated-comparisons',stages:['plantExchangeReview'],message:failure})
      }
      coordinationDiagnostics.push({code:'PLANT_EXCHANGE_OPERATION_NOT_DEMONSTRATED',state:'uncoordinated-comparisons',stages:['plantExchangeReview'],message:engineering.plantExchangeReview.firstOperationalStop})
      for(const load of engineering.plantExchangeReview.loads)for(const failure of load.failures)coordinationDiagnostics.push({code:'PLANT_EXCHANGE_GEOMETRY_REJECTED',objectId:load.id,state:'uncoordinated-comparisons',stages:['plantExchangeReview'],message:failure})
    }
    const reason = 'The source-envelope comparison authors boundary restrictions and a whole internal service-hub replacement. Neither the retained occupied network nor earlier inlet/cabinet outputs include that source or room; their former fault and operating claims are withheld.'
    const previousStages = new Set(['occupiedServices', 'inletSillInsert', 'inletFault', 'fixedInlet', 'inletCabinet', 'inletRemovals', 'inletCovers', 'inletAssembly'])
    const affected = manifest.filter(row => previousStages.has(row.stage.split('/')[0]))
    for (const row of affected) {
      const previous = row.applicability
      row.dependsOn = [...new Set([...row.dependsOn, 'inletSourceEnvelope'])]
      row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'inletSourceEnvelope',
        ...(previous ? { additionalControllingStages: [...new Set([previous.controllingStage,
          ...(previous.additionalControllingStages ?? [])])].filter(value => value !== 'inletSourceEnvelope') } : {}),
        reason: [previous?.reason, reason].filter(Boolean).join(' ') }
    }
    coordinationDiagnostics.push({ code: 'INLET_SOURCE_AND_ROOM_REPLAN_NOT_COORDINATED', state: 'uncoordinated-comparisons',
      stages: ['inletSourceEnvelope', ...affected.map(row => row.stage)], message: reason })
  }
  if(stages.plantCarrier){
    const request=await compile.readPlantCarrierCase()
    engineering.plantCarrier=await compile.plantCarrierCase({...request,choice:admitPlantCarrierChoice(stages.plantCarrier.choice)},savedInlet,engineering.groundSection,engineering.houseVerticalProfile)
    recordResult('plantCarrier',stages.plantCarrier,engineering.plantCarrier,['inletSourceEnvelope',...(engineering.groundSection?['groundSection']:[]),...(engineering.houseVerticalProfile?['houseVerticalProfile']:[])])
    coordinationDiagnostics.push({code:'PLANT_CARRIER_RECEIVER_NOT_ADOPTED',state:'uncoordinated-comparisons',stages:['plantCarrier','inletSourceEnvelope'],message:'Finite carrier uses the explicitly unadopted occupied RC receiver in local FFL coordinates. Actual floor/wall/anchor/collar, operating thermal clearance and cold release remain unqualified; steel/precast reception is not inferred.'})
  }
  if(stages.groundPocketLoads){
    engineering.groundPocketLoads=runGroundPocketComparison(resolved,stages.groundPocketLoads,savedFloor!,engineering.floorSection!,savedInlet,engineering.groundSection!,engineering.houseVerticalProfile)
    recordResult('groundPocketLoads',stages.groundPocketLoads,engineering.groundPocketLoads,['floorSection','inletSourceEnvelope','groundSection',...(engineering.houseVerticalProfile?['houseVerticalProfile']:[])])
    coordinationDiagnostics.push(...engineering.groundPocketLoads.diagnostics.map(row=>({...row,state:'uncoordinated-comparisons' as const,stages:['groundPocketLoads','floorSection','inletSourceEnvelope']})))
  }
  if (stages.studyRoomKit) {
    engineering.studyRoomKit = await compile.studyRoomKit({ schema: 'ias-study-room-kit-case/1', units: 'mm', ...stages.studyRoomKit }, stages.distributedFloor)
    recordResult('studyRoomKit', stages.studyRoomKit, engineering.studyRoomKit, stages.distributedFloor ? ['stages.distributedFloor'] : [])
    const renewal = engineering.studyRoomKit.kit.floor.ordinaryHandling
    if (renewal && 'diagnostics' in renewal && renewal.diagnostics.some(issue => issue.code === 'IAS_ORDINARY_RENEWAL_REQUIRES_CURRENT_PART_PLAN')) {
      coordinationDiagnostics.push({ code: 'STUDY_RENEWAL_PLAN_INAPPLICABLE', state: 'uncoordinated-comparisons',
        stages: ['distributedFloor', 'studyRoomKit'],
        message: 'The saved handling plan does not name the current floor part family. All former renewal witnesses are withheld; author and replay a current plan before claiming renewal.' })
    }
  }
  if (stages.studyLighting) {
    engineering.studyLighting = await compile.studyLighting({ schema: 'ias-study-lighting-case/1', units: 'mm', ...stages.studyLighting }, engineering.studyRoomKit!)
    recordResult('studyLighting', stages.studyLighting, engineering.studyLighting, ['bindings.authoredDefaults', 'studyRoomKit', 'occupiedServices'])
  }
  if(stages.studyLightingLining){
    engineering.studyLightingLining=await compile.studyLightingLining({schema:'ias-first-lighting-lining-case/1',units:'mm',choice:stages.studyLightingLining.choice},{schema:'ias-study-lighting-case/1',units:'mm',...stages.studyLighting},engineering.studyRoomKit!)
    recordResult('studyLightingLining',stages.studyLightingLining,engineering.studyLightingLining,['bindings.authoredDefaults','studyLighting','studyRoomKit'])
    coordinationDiagnostics.push({code:'STUDY_LIGHTING_LINING_UNADOPTED',state:'uncoordinated-comparisons',stages:['studyLightingLining','studyLighting'],message:'Explicit optional lining geometry; actual supplied shell/support, seal/fire/air/acoustic, material, own-cable, installed and owner acceptance remain unqualified.'})
  }
  if (engineering.floorSection) {
    const reason = 'The authored section replaces plate/membrane stiffness, work maps, actual mass and upper body starts in one roof/floor/52-head solve. Nominal plans and fixed-origin pressures are explicit controls; finish, stairs, services, weather tributaries, joints and reinforcement have not been adopted.'
    for (const stage of ['distributedFloor', 'joinedRcFloor', 'verticalRcFloor', 'masonryFrame', 'upperRoofBearing', 'roofPitch', 'selectedWaterEvent', 'eastGroundReceiving', 'houseVerticalProfile', 'serviceFloor', 'studyRoomKit', 'studyLighting', 'studyLightingLining', 'occupiedServices']) {
      const row = manifest.find(item => item.stage === stage)
      if (!row) continue
      const previous = row.applicability
      if (stage !== 'distributedFloor') row.dependsOn = [...new Set([...row.dependsOn, 'floorSection'])]
      row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'floorSection',
        ...(previous ? { additionalControllingStages: [...new Set([previous.controllingStage, ...(previous.additionalControllingStages ?? [])])] } : {}),
        reason: [previous?.reason, reason].filter(Boolean).join(' ') }
    }
    coordinationDiagnostics.push({ code: 'FLOOR_SECTION_NOT_ARCHITECTURALLY_ADOPTED', state: 'uncoordinated-comparisons',
      stages: ['floorSection', 'selectedWaterEvent', 'houseVerticalProfile', 'serviceFloor', 'studyRoomKit'], message: reason })
    if (engineering.floorSection.seatedWetSupport) coordinationDiagnostics.push({ code: 'SEATED_WET_SUPPORT_NOT_ADOPTED', state: 'uncoordinated-comparisons',
      stages: ['floorSection', 'occupiedServices', 'selectedWaterEvent', 'studyRoomKit'],
      message: 'The seated wet beam, original RC piers and finite normal pads use this same floor/roof/foundation model. Empty pier-head recesses remain explicit; bearing material, reinforcement/development, local joints, stair/service access and independent finish/thermal/air/weather closure remain unqualified. Bearing tension, friction and beam-column moment fixity are not credited.' })
    if (engineering.floorSection.wetBeamCutRecovery) coordinationDiagnostics.push({ code: 'WET_BEAM_COMPLETE_ENVELOPE_UNAVAILABLE', state: 'uncoordinated-comparisons',
      stages: ['floorSection'], message: 'STR/wet-wall-support: '+engineering.floorSection.wetBeamCutRecovery.scope })
    if (engineering.floorSection.wetGridCutRecovery) coordinationDiagnostics.push({ code: 'WET_GRID_COMPLETE_ENVELOPE_UNAVAILABLE', state: 'uncoordinated-comparisons',
      stages: ['floorSection'], message: 'STR/wet-wall-support/grid: '+engineering.floorSection.wetGridCutRecovery.scope })
    if (engineering.floorSection.finiteJointComparison) coordinationDiagnostics.push(...engineering.floorSection.finiteJointComparison.diagnostics.map(row=>({...row,state:'uncoordinated-comparisons' as const,stages:['floorSection']})))
    if (engineering.floorSection.lowerMasonryComparison) coordinationDiagnostics.push(...engineering.floorSection.lowerMasonryComparison.diagnostics.map(row=>({...row,state:'uncoordinated-comparisons' as const,stages:['floorSection']})))
    if (engineering.floorSection.cageComparison) coordinationDiagnostics.push(...engineering.floorSection.cageComparison.diagnostics.map(row => ({
      ...row, stages: ['floorSection'],
    })))
    for (const conflict of engineering.floorSection.servicePenetrations.conflicts) {
      coordinationDiagnostics.push({ code: 'UNQUALIFIED_SERVICE_PENETRATION', state: 'uncoordinated-comparisons',
        stages: ['floorSection', 'occupiedServices'],
        message: `${engineering.floorSection.servicePenetrations.sourcePath}#PV.DCRequiredRoutes/${conflict.routeIndex}/${conflict.segmentIndex} intersects actual slab material at ${JSON.stringify(conflict.intervalXYZMm)}. ${conflict.preExistingAt200Mm ? 'This conflict already exists at RC200.' : 'This intersection enters the added slab band.'} No new hole, qualified envelope or service fit is inferred.` })
    }
    for (const conflict of engineering.floorSection.servicePenetrations.additionalMaterialConflicts) {
      coordinationDiagnostics.push({ code: 'UNQUALIFIED_SERVICE_PENETRATION', state: 'uncoordinated-comparisons',
        stages: ['floorSection', 'occupiedServices'],
        message: `${engineering.floorSection.servicePenetrations.sourcePath}#PV.DCRequiredRoutes/${conflict.routeIndex}/${conflict.segmentIndex} intersects actual ${conflict.solidId} at ${JSON.stringify(conflict.intervalXYZMm)}. This beam/post material replaces the omitted slab footprint; no new hole, qualified envelope or service fit is inferred.` })
    }
  }
  if (engineering.groundSection) {
    const sourceReason = 'The retained source output does not adopt the saved ground-section levels, raised walls or service-floor arrangement; its drawing and prior evidence remain source comparisons.'
    const rcReason = `The independent joined RC comparison retains source ground FFL0 and cap top−180, while this ground section supplies FFL${engineering.groundSection.native.levelsMm.ffl}. No coordinated datum transformation or raised-ground structural adoption is supported.`
    const affected = manifest.filter(row => (sourceDatumStages as readonly string[]).includes(row.stage.split('/')[0]))
    for (const row of affected) {
      const previous = row.applicability
      row.dependsOn = [...new Set([...row.dependsOn, 'groundSection'])]
      row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'groundSection',
        ...(previous ? { additionalControllingStages: [...new Set([previous.controllingStage,
          ...(previous.additionalControllingStages ?? [])])].filter(value => value !== 'groundSection') } : {}),
        reason: [previous?.reason, ['joinedRcFloor', 'verticalRcFloor', 'masonryFrame', 'upperRoofBearing', 'floorSection'].includes(row.stage) ? rcReason : sourceReason].filter(Boolean).join(' ') }
    }
    coordinationDiagnostics.push({ code: 'GROUND_STAGE_OUTPUTS_NOT_COORDINATED', state: 'uncoordinated-comparisons',
      stages: ['groundSection', ...affected.map(row => row.stage)], message: sourceReason })
    if (engineering.joinedRcFloor || engineering.verticalRcFloor || engineering.masonryFrame || engineering.upperRoofBearing || engineering.floorSection) coordinationDiagnostics.push({ code: 'RC_GROUND_DATUM_NOT_COORDINATED',
      state: 'uncoordinated-comparisons', stages: [...(engineering.joinedRcFloor ? ['joinedRcFloor'] : []), ...(engineering.verticalRcFloor ? ['verticalRcFloor'] : []), ...(engineering.masonryFrame ? ['masonryFrame'] : []), ...(engineering.upperRoofBearing ? ['upperRoofBearing'] : []), ...(engineering.floorSection ? ['floorSection'] : []), 'groundSection'], message: rcReason })
  }
  if (base.stairCorrespondence?.diagnostics.length) {
    coordinationDiagnostics.push(...base.stairCorrespondence.diagnostics)
    const affected = ['occupiedServices', 'selectedWaterEvent', 'structuralSuccessor', 'distributedFloor', 'joinedRcFloor',
      'verticalRcFloor', 'masonryFrame', 'upperRoofBearing', 'floorSection', 'retainedComponents', 'houseVerticalProfile']
    for (const row of manifest.filter(item => affected.includes(item.stage))) {
      const previous = row.applicability
      row.applicability = { state: previous?.state ?? 'withheld-for-source-correspondence', controllingStage: previous?.controllingStage ?? 'stairCorrespondence',
        ...(previous ? { additionalControllingStages: [...new Set([...(previous.additionalControllingStages ?? []), 'stairCorrespondence'])] } : {}),
        reason: [previous?.reason, ...base.stairCorrespondence.diagnostics.map(issue => issue.message)].filter(Boolean).join(' ') }
    }
  }
  if (engineering.steelPrecast) {
    coordinationDiagnostics.push(...engineering.steelPrecast.occupiedPlan.diagnostics.map(d => ({ ...d, state: 'uncoordinated-comparisons' as const, stages: ['steelPrecast'] })))
    const reason = 'Steel/precast is a separately computed structural and vertical comparison. Returned source plans, roof, stair, services, RC actions and foundation results have not been recomputed for this scheme.'
    for (const row of manifest.filter(v => v.stage !== 'steelPrecast')) {
      const previous = row.applicability
      row.applicability = { state: 'withheld-for-stage-change', controllingStage: 'steelPrecast',
        ...(previous ? { additionalControllingStages: [...new Set([previous.controllingStage, ...(previous.additionalControllingStages ?? [])])] } : {}),
        reason: [previous?.reason, reason].filter(Boolean).join(' ') }
    }
    coordinationDiagnostics.push({ code: 'STEEL_PRECAST_NOT_JOINED_TO_SOURCE_HOUSE', state: 'uncoordinated-comparisons',
      stages: ['steelPrecast', ...manifest.filter(v => v.stage !== 'steelPrecast').map(v => v.stage)], message: reason })
  }
  const completedBindings = sourceBindings(resolveCurrentDesign(resolved.design))
  if (stableJsonStringify(completedBindings) !== stableJsonStringify(observedBindings)) {
    throw new Error('Engineering sources or implementations changed during compilation; review the changes and rerun the document')
  }
  return {
    ...base, ...(engineering.stairRoute ? { plans: { ...base.plans, basisRole: 'nominal-baseline-comparison-only' as const, stairRouteCandidateDigest: engineering.stairRoute.revisionDigest }, candidateViews: { revisionDigest: engineering.stairRoute.revisionDigest, plan: engineering.stairRoute.plan, section: engineering.stairRoute.section } } : {}), schema: 'current-engineering-bundle/1' as const, documentIdentity, engineering, manifest, coordinationDiagnostics,
    evidence: {
      state: 'conditional-stage-comparisons' as const,
      installedAcceptance: false as const,
      scope: 'Stage settings describe conditional alternatives. They do not change nominal plans or adopted discipline sources. No joined load, hydraulic, wet closure or handling acceptance follows from running them together.',
    },
  }
}
