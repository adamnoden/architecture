import {compileStudyStructuralRenewal,studyPanelTransferProfile} from './study-structural-renewal.js'
import {deriveStudyLightingCircuit} from './study-lighting-circuit.js'
import { deriveCommonDepthCorner, type CommonDepthCornerChoices } from './study-lighting-common-depth.js'
import { deriveLightingCornerDetail, type LightingCornerDetailInput } from './study-lighting-corner.js'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint } from '../../../core/identity.js'
import { readBoundOccupiedServices } from '../occupied-services.js'
import type { CurrentDesignResolution } from '../resolve.js'
import type { compileStudyRoomKitProjection } from './study-room-kit-projection.js'

export const studyLightingMethod = 'ias-study-lighting/1'
export const studyLightingDefaultsPath = 'project/ias/studies/adaptable-study-lighting.json'
export const studyLightingComponentsPath = 'project/ias/studies/lighting-component-references.json'
export { admitStudyLightingCase, studyLightingStageFields, studyLightingArrangements, type StudyLightingCase } from './study-lighting-case.js'
import { admitStudyLightingCase, type StudyLightingCase } from './study-lighting-case.js'
type Point = readonly [number, number, number]
type Box = readonly [number, number, number, number]
type Projection = ReturnType<typeof compileStudyRoomKitProjection>
const root = new URL('../../../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root))
const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex')
export const readStudyLightingReferenceCase = () => admitStudyLightingCase(JSON.parse(read(studyLightingDefaultsPath).toString('utf8')))
export function readLightingComponents() {
  const data = JSON.parse(read(studyLightingComponentsPath).toString('utf8'))
  if (data.schema !== 'ias-lighting-component-references/1') throw new TypeError('Unsupported lighting component reference schema')
  return data as {
    circuitDesign: Parameters<typeof deriveStudyLightingCircuit>[2], cornerConstruction: LightingCornerDetailInput['construction'], localHomeRunCandidate: LightingCornerDetailInput['homeRuns'], localHomeRunSupportReference: LightingCornerDetailInput['support'], commonDepthCornerCandidate: CommonDepthCornerChoices,
    socket: { plateWidthMm: number; plateHeightMm: number; recommendedBoxDepthMm: number; bodyDepthMm: number },
    backBox: { widthMm: number; heightMm: number; depthMm: number }, plug: { widthMm: number; heightMm: number; depthMm: number; insertedProjectionMm: number },
    deskLamp: { baseDiameterMm: number; leadLengthMm: number }, floorLamp: { baseDiameterMm: number; leadLengthMm: number },
    wallLamp: { manufacturer:string;reference:string;leadLengthMm:number; shadeWidthMm: number; shadeHeightMm: number; wallPlateDiameterMm:number; authoredDownwardEnvelopeZFromMountMm:readonly number[]; reservedCompleteProjectionMm: number },
    wallTaskLamp: { wallPlateDiameterMm: number; maximumReachMm: number; shadeDiameterMm: number; shadeHeightMm: number },
    projectRequirements: { fixedBoundaryDepthMm: number; removableFaceDepthMm: number; localCarrierDepthReserveMm: number; bayWidthMm: number;
      doorStopMm: number;  socketGripNormalMm: number;
      panelRoomwardDrawMm: number; parkingSquareMm: number; wallModuleWidthMm: number; wallModuleHeightMm: number;
      wallModuleMaximumInstalledMassKg: number; wallModuleCentreOfGravityNormalMm: number;
      ceilingSurfaceBaseDiameterMm: number; ceilingCompleteFittingEnvelopeMm: readonly number[] }
  }
}
const intersects = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
const length = (path: readonly Point[]) => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, j) => v - path[i][j])), 0)

/** Source construction belongs to the existing occupied-service/room-kit path. No independent house fixture. */
export function lightingBasis(resolved: CurrentDesignResolution, projection: Projection) {
  const { house, binding } = readBoundOccupiedServices(resolved)
  const { kit, wallTransition, roomAssembly } = projection
  if (wallTransition.status !== 'DEVELOPMENT_COMPARISON' || kit.source.currentPlanBasis !== resolved.design.source.id
    || kit.source.bindingDigest !== binding.digest) throw new Error('IAS_LIGHTING_STALE_ROOM_INTERFACE')
  const model = house.model as unknown as { groundWalls:{id:string;a:number[];b:number[];t:number;holes?:number[][];structuralCore?:number[]}[];internalArchControls:{head:number;spring:number;radialRing:number};architecturalServices:{utility:{electricalWorkingField:number[]};emitters:{id:string;level:number;completePlanWithValvesAndBrackets:number[];bottomLocal:number;topLocal:number}[];electrical:{phaseHotA:number[];nominalAperPhase:number};otherServiceDuties:{id:string;path:number[][]}[]};groundFurniture: Record<string, number[]>; kitchenOccurrence: {
    station: number[]; cooking: { footprint: number[]; top: number } } }
  const furniture = model.groundFurniture
  const table = furniture['dining-table1200x800'], worker = furniture['dining-chair-west-south']
  const kitchen = model.kitchenOccurrence
  if (![table, worker, kitchen?.cooking?.footprint, kitchen?.station].every(rect => Array.isArray(rect) && rect.length === 4 && rect.every(Number.isFinite) && rect[2] > 0 && rect[3] > 0)
    || !Number.isFinite(kitchen?.cooking?.top)) throw new Error('IAS_LIGHTING_CURRENT_KITCHEN_UNAVAILABLE')
  const skirting = wallTransition.field.retainedSkirtingEndPiecesXMm
  if (!skirting) throw new Error('IAS_LIGHTING_CURRENT_DOOR_SKIRT_UNAVAILABLE')
  return {
    source: { room: kit.source, roomKitCaseDigest: kit.caseDigest, wallTransitionDigest: wallTransition.source.transitionCaseDigest,
      occupiedBindingDigest: binding.digest, inputsSHA256: { [studyLightingDefaultsPath]: sha256(read(studyLightingDefaultsPath)), [studyLightingComponentsPath]: sha256(read(studyLightingComponentsPath)) } },
    room: { bands: kit.bands, occupied: kit.occupied, openings: kit.wall.boundRoomOpenings.map(value => {
      const opening = value as typeof value & { spring?: unknown }
      if (typeof opening.spring !== 'number' || !Number.isFinite(opening.spring) || opening.spring >= opening.head) throw new Error('IAS_LIGHTING_OPENING_ARCH_UNAVAILABLE')
      return { ...value, spring: opening.spring }
    }), door: kit.door,
      generalDepthMm: kit.wall.referenceDepthMm, ceilingZMm: wallTransition.field.ceilingZMm,
      floorFaces: kit.floor.parts.flatMap(piece => piece.facePieces), walls: roomAssembly.walls.map(wall => ({ id: wall.id, axis: wall.axis, fixedMm: wall.fixedMm, fromMm: wall.fromMm, toMm: wall.toMm,
        pieces: wall.pieces.map(piece => ({ id: piece.id, box: piece.faceBox })) })),
      southModuleXZMm: wallTransition.field.moduleXZMm, grilleXZMm: kit.grilleKeepOut.box,
      skirtingTopMm: roomAssembly.design.bottomMm, settingMm: roomAssembly.design.settingMm,
      retainedSkirtingEndXMm: skirting[0], retainedSkirtingDrawMm: wallTransition.field.retainedSkirtingFirstDrawMm },
    electrical:{furnitureXYWHMm:Object.entries(furniture),furnitureSolids:Object.entries(furniture).map(([id,p])=>{const e=model.architecturalServices.emitters.find(e=>e.level===0&&id==='service-emitter-'+e.id),r=e?.completePlanWithValvesAndBrackets??p;return{id,box:[r[0]!,r[1]!,e?.bottomLocal??0,r[2]!,r[3]!,e?e.topLocal-e.bottomLocal:wallTransition.field.ceilingZMm],authority:e?'actual complete emitter plan and local z-range':'actual footprint conservatively extruded from floor to ceiling; no cabinet height inferred'}}),consumerWorkingFieldXYWHMm:model.architecturalServices.utility.electricalWorkingField,consumerStationXYWHMm:furniture['service-utility-electricalStation'],incoming:model.architecturalServices.otherServiceDuties.find(r=>r.id==='power-incoming'),dryDistribution:model.architecturalServices.otherServiceDuties.find(r=>r.id==='power-distribution'),phaseLoadA:model.architecturalServices.electrical.phaseHotA,nominalAperPhase:model.architecturalServices.electrical.nominalAperPhase,walls:model.groundWalls,arch:model.internalArchControls,serviceRoutes:model.architecturalServices.otherServiceDuties.filter(r=>r.path?.length)},
    kitchen: { tableXYWHMm: table as number[], workerXYWHMm: worker as number[], sinkXYWHMm: kitchen.station as number[],
      cookingXYWHMm: kitchen.cooking.footprint as number[], cookingTopMm: kitchen.cooking.top as number },
  }
}
export type LightingBasis = ReturnType<typeof lightingBasis>

/** Pure geometry/role comparison. Photometry, acoustics, product admission and installed capacity stay unqualified. */
export function deriveStudyLighting(input: unknown, basis: LightingBasis, components: ReturnType<typeof readLightingComponents>) {
  if(!components.localHomeRunCandidate||!Number.isFinite(components.localHomeRunCandidate.moduleRestFrontExtensionMm))throw new TypeError('IAS_LIGHTING_HOME_RUN_INPUT_INVALID')
  const request = admitStudyLightingCase(input), p = components.projectRequirements, room = basis.room
  const dimensions = [room.generalDepthMm, room.ceilingZMm, ...Object.values(p).filter(value => typeof value !== 'string').flat(), components.backBox.widthMm, components.backBox.heightMm,
    components.backBox.depthMm, components.socket.plateWidthMm, components.socket.plateHeightMm, components.wallTaskLamp.maximumReachMm]
  if (!dimensions.every(v => typeof v === 'number' && Number.isFinite(v) && v > 0)) throw new TypeError('IAS_LIGHTING_COMPONENT_GEOMETRY_INVALID')
  const desk = room.occupied.find(([id]) => id === 'study-desk')?.[1], chair = room.occupied.find(([id]) => id === 'study-chair')?.[1]
  if (!desk || !chair) throw new Error('IAS_LIGHTING_FURNITURE_REQUIRED')
  const north=Math.max(...room.bands.map(b=>b[3]!)),west=Math.min(...room.bands.map(b=>b[0]!)),south=Math.min(...room.bands.map(b=>b[1]!))
  const missingBoundaries:string[]=[]
  const boundaryAt=(id:string,coordinate:number,axis:'x'|'y',side:'min'|'max')=>{
    const a=axis==='y'?1:0,b=axis==='y'?3:2,value=axis==='y'?(side==='min'?0:2):(side==='min'?1:3)
    const bands=room.bands.filter(r=>r[2]!>r[0]!&&r[3]!>r[1]!&&coordinate>=r[a]!&&coordinate<=r[b]!)
    if(!bands.length)missingBoundaries.push(id)
    // A failed geometry retains only its current bounding extent for inspection;
    // the named missing boundary rejects the station, never a historical fallback.
    const values=(bands.length?bands:room.bands).map(r=>r[value]!)
    return side==='min'?Math.min(...values):Math.max(...values)
  }
  const deskSocketY=desk[1]+200, floorLampY=north-350
  const deskWest=boundaryAt('IAS/STUDY/desk-socket',deskSocketY,'y','min')
  const floorWest=boundaryAt('floor-fill',floorLampY,'y','min'),sideEast=boundaryAt('IAS/STUDY/side-socket',1900,'y','max')
  const intrusion = request.serviceTotalDepthMm - room.generalDepthMm
  const right = room.door.rough[0] - p.doorStopMm, left = right - p.bayWidthMm, front = north - intrusion, centre = (left + right) / 2
  const bay: Box = [left, front, right, north], parking: Box = [left, north - p.parkingSquareMm - 150 - components.localHomeRunCandidate.moduleRestFrontExtensionMm, right, north - 150]
  const use: Box = [left, front - components.plug.insertedProjectionMm - p.socketGripNormalMm, right, front]
  const draw: Box = [left, front - p.panelRoomwardDrawMm, right, front]
  const moduleDraw: Box = [left, front - components.wallLamp.reservedCompleteProjectionMm - p.panelRoomwardDrawMm, right, front]
  const gross = request.serviceTotalDepthMm - p.fixedBoundaryDepthMm - p.removableFaceDepthMm, usable = gross - p.localCarrierDepthReserveMm
  const socket: Point = [centre, front, request.socketCentreZMm], westSocket: Point = [deskWest + intrusion, deskSocketY, request.socketCentreZMm]
  const deskBase: Point = [request.lampHand === 'left' ? desk[0] + 140 : desk[2] - 140, desk[1] + 200, 730]
  const deskLead: readonly Point[] = [deskBase, [deskBase[0], deskBase[1], 600], [desk[0] - 30, deskBase[1], 600], westSocket]
  const floorBase: Point = [floorWest + components.floorLamp.baseDiameterMm / 2 + 40, floorLampY, 0]
  const floorLead: readonly Point[] = [floorBase, [floorBase[0], north - 70, 0], [centre, north - 70, 0], socket]
  const sideStand: Box = [sideEast-500,1750,sideEast-200,2050]
  const sideSocket: Point = [sideEast-intrusion,1900,request.socketCentreZMm]
  const sideLead: readonly Point[] = [[sideStand[2] - 140, 1900, 750], [sideStand[2] - 30, 1900, 600], sideSocket]
  const light = (id: string, kind: string, positionMm: Point) => ({ id, kind, positionMm, available: request.failedSourceId !== id })
  const D = light('desk-task', 'desk', deskBase), F = light('floor-fill', 'floor', [floorBase[0], floorBase[1], 1500])
  const T = light('side-task', 'side', [sideStand[0] + 150, 1900, 1050]), W = light('wall-arrival', 'wall', [centre+components.localHomeRunCandidate.stationOffsetXMm, front, 1800])
  const WT = light('wall-task', 'wall-task', [desk[0]+450,boundaryAt('wall-task',desk[0]+450,'x','min')+intrusion,1450])
  const [s0, z0, s1, z1] = room.southModuleXZMm
  const WF = light('wall-fill', 'wall', [(s0+s1)/2,boundaryAt('wall-fill',(s0+s1)/2,'x','min')+intrusion,(z0+z1)/2])
  const C = light('ceiling-general', 'ceiling', [(desk[0]+sideEast)/2, (south + north) / 2, room.ceilingZMm - 175])
  const westStation: Box = [deskWest, westSocket[1] - p.bayWidthMm / 2, deskWest+intrusion,westSocket[1]+p.bayWidthMm/2]
  const westUse: Box = [deskWest+intrusion,westStation[1],deskWest+intrusion+components.plug.insertedProjectionMm + p.socketGripNormalMm, westStation[3]]
  const sideStation: Box = [sideSocket[0], sideSocket[1] - p.bayWidthMm / 2, sideEast,sideSocket[1]+p.bayWidthMm/2]
  const sideUse: Box = [sideSocket[0] - components.plug.insertedProjectionMm - p.socketGripNormalMm, sideStation[1], sideSocket[0], sideStation[3]]
  const serviceStations = [
    { id: 'IAS/STUDY/desk-socket', wallId: 'west', bayPlanMm: westStation, usePlanMm: westUse, centreMm: westSocket,
      localDepthMm: request.serviceTotalDepthMm, usableDepthMm: usable, intendedArrangements: ['portable', 'lamps-with-wall', 'ceiling-with-lamps'] },
    { id: 'IAS/STUDY/side-socket', wallId: 'cloak-west', bayPlanMm: sideStation, usePlanMm: sideUse, centreMm: sideSocket,
      localDepthMm: request.serviceTotalDepthMm, usableDepthMm: usable, intendedArrangements: ['portable'] },
  ]
  const taskProjectionMm = components.wallTaskLamp.maximumReachMm + components.wallTaskLamp.shadeDiameterMm / 2
  const fixedInterfaces = [
    { sourceId: W.id, supportId: 'IAS/STUDY/service-corner/carrier', projectionEnvelopeMm: components.wallLamp.reservedCompleteProjectionMm,
      approach: 'Normal draw to the north service-corner first rest after circuit isolation and temporary support.', qualification: 'UNQUALIFIED_LOAD_AND_PRODUCT' },
    { sourceId: WT.id, supportId: 'IAS/STUDY/south-task/carrier', projectionEnvelopeMm: taskProjectionMm,
      approach: 'Independent south-wall removable carrier; task lamp aiming sweep and cable exit require the actual product trial. No background-lamp mass or 180 mm envelope is reused.', qualification: 'UNQUALIFIED_TASK_CARRIER_AND_LEAD' },
    { sourceId: WF.id, supportId: 'IAS/STUDY/south-module/carrier', projectionEnvelopeMm: components.wallLamp.reservedCompleteProjectionMm,
      approach: 'Existing independent south module; retain actual grille and window release reserves. Added fitting load and electrical enclosure require detail.', qualification: 'UNQUALIFIED_LOAD_AND_PRODUCT' },
    { sourceId: C.id, supportId: 'IAS/STUDY/ceiling-surface-base', projectionEnvelopeMm: p.ceilingCompleteFittingEnvelopeMm[2],
      approach: 'Surface conduit and independently fixed accessible base; isolated source replacement from stable access equipment. No whole-ceiling panel system.', qualification: 'UNQUALIFIED_CEILING_SUPPORT_AND_ACCESS' },
  ]
  const commonGeometryDigest = sha256SemanticFingerprint(room)
  const roleIds = ['arrival', 'desk-reading', 'surrounding-light', 'cleaning-small-objects'] as const
  const arrangements = [
    { id: 'portable', title: 'Portable lamps', sources: [D, F, T], roleSources: [['floor-fill'], ['desk-task', 'side-task'], ['floor-fill', 'side-task'], ['desk-task', 'side-task', 'floor-fill']], fixedLightPoints: 0 },
    { id: 'lamps-with-wall', title: 'Lamps + one wall light', sources: [D, F, W], roleSources: [['wall-arrival'], ['desk-task'], ['floor-fill', 'wall-arrival'], ['desk-task', 'floor-fill', 'wall-arrival']], fixedLightPoints: 1 },
    { id: 'wall-led', title: 'Predominantly wall light', sources: [W, WT, WF], roleSources: [['wall-arrival'], ['wall-task'], ['wall-arrival', 'wall-fill'], ['wall-task', 'wall-arrival', 'wall-fill']], fixedLightPoints: 3 },
    { id: 'ceiling-with-lamps', title: 'One ceiling fitting + lamps', sources: [D, F, C], roleSources: [['ceiling-general'], ['desk-task'], ['ceiling-general', 'floor-fill'], ['ceiling-general', 'desk-task', 'floor-fill']], fixedLightPoints: 1 },
  ].map(({ roleSources, ...item }) => ({ ...item, commonGeometryDigest, roles: roleIds.map((id, i) => ({ id, intendedSourceIds: roleSources[i], liveSourceIds: roleSources[i].filter(id => request.failedSourceId !== id),
    photometricAdequacy: 'UNMEASURED' as const })), photometry: { taskLux: null, surroundingLuminance: null, glareRating: null },
    addedOccupiedStandMm: item.id === 'portable' ? sideStand : null }))
  const diagnostics: { code: string; message: string; objectIds: string[] }[] = []
  const fail = (code: string, message: string, objectIds = ['IAS/STUDY/service-corner']) => diagnostics.push({ code, message, objectIds })
  for(const id of missingBoundaries)fail('IAS_LIGHTING_STATION_BOUNDARY_MISSING',`Current floor has no boundary at station ${id}; its inspection-only bounding extent does not support a station position.`,[id])
  if (components.cornerConstruction.steelThicknessMm > p.localCarrierDepthReserveMm) fail('IAS_LIGHTING_CARRIER_RESERVE_REJECTED', 'Actual steel thickness exceeds the authored carrier reserve; increase the reservation and recheck connected routing depth.')
  if (usable < components.backBox.depthMm || usable < components.cornerConstruction.containmentOutsideDiameterMm) fail('IAS_LIGHTING_DEPTH_REJECTED', 'Actual independently enclosed box/route does not fit the usable local depth; the crafted lining is not spare cavity.')
  if (p.bayWidthMm - components.backBox.widthMm < 2 * (components.cornerConstruction.bendCentrelineRadiusMm + components.cornerConstruction.containmentOutsideDiameterMm / 2)) fail('IAS_LIGHTING_BEND_REJECTED', 'The box leaves insufficient side territory for the authored bend envelope.')
  if (left < west || right > room.bands.at(-1)![2] || room.occupied.some(([, box]) => [bay, use, moduleDraw, parking, sideStand].some(test => intersects(test, box)))) fail('IAS_LIGHTING_ACCESS_REJECTED', 'A local service/use/draw/rest or portable-comparator stand conflicts with actual furniture or room boundaries.')
  for (const station of serviceStations) {
    const obstructions = room.occupied.filter(([, box]) => intersects(station.usePlanMm, box) || intersects(station.bayPlanMm, box)).map(([id]) => id)
    if (station.id.endsWith('side-socket') && intersects(station.usePlanMm, sideStand)) obstructions.push('portable-comparator-side-stand')
    if (obstructions.length) fail('IAS_LIGHTING_STATION_ACCESS_REJECTED', `Local station ${station.id} conflicts with ${obstructions.join(', ')}.`, [station.id, ...obstructions])
  }
  if (request.socketCentreZMm < 450 || request.socketCentreZMm > 1200) fail('IAS_LIGHTING_REACH_ADVERSE', 'Outside the completed research reach comparator; no accessibility acceptance is implied.')
  if (length(deskLead) + 200 > components.deskLamp.leadLengthMm || length(floorLead) + 200 > components.floorLamp.leadLengthMm || length(sideLead) + 200 > components.deskLamp.leadLengthMm) fail('IAS_LIGHTING_LEAD_REJECTED', 'Declared route plus authored slack exceeds reference flex; no circulation extension is credited.')
  if (!request.localWallModule && ['lamps-with-wall', 'wall-led'].includes(request.arrangement)) fail('IAS_LIGHTING_CARRIER_MISSING', 'A fixed wall choice requires its independent carrier; decoration may not carry it.')
  if (request.failedSourceId) fail('IAS_LIGHTING_SOURCE_REMOVED', `Removed source ${request.failedSourceId}; intended roles are not silently reassigned.`, [request.failedSourceId])
  if (request.finishTrial === 'darker-oak') fail('IAS_LIGHTING_FINISH_TRIAL_INVALIDATED', 'Changed finish invalidates reflected-light evidence. No numeric reflectance or substitute photometric pass is invented.')
  const selected = arrangements.find(row => row.id === request.arrangement)!
  if (!selected.roles[0].liveSourceIds.length) fail('IAS_LIGHTING_ARRIVAL_UNAVAILABLE', 'The intended manually switched arrival source is unavailable.')
  const task: Point = [basis.kitchen.tableXYWHMm[0] + 200, basis.kitchen.workerXYWHMm[1] + basis.kitchen.workerXYWHMm[3] / 2, 750]
  const corner = {
    id: 'IAS/STUDY/service-corner', bayPlanMm: bay, totalLiningDepthMm: request.serviceTotalDepthMm, retainedGeneralDepthMm: room.generalDepthMm,
    boundaryDepthMm: p.fixedBoundaryDepthMm, decorativeFaceMm: p.removableFaceDepthMm, carrierReserveMm: p.localCarrierDepthReserveMm,
    grossStandOffMm: gross, connectedUsableRoutingDepthMm: usable, remainingBoxDepthMm: usable - components.backBox.depthMm,
    roomIntrusionMm: intrusion, conservativeFloorTerritoryM2: Math.max(0, intrusion) * p.bayWidthMm / 1e6,
    socketCentreMm: socket, switchCentreMm: [centre, front, 1100], westDeskSocketMm: westSocket, sideSocketMm: sideSocket,
    plateSizeMm: [components.socket.plateWidthMm, components.socket.plateHeightMm], backBoxSizeMm: [components.backBox.widthMm, components.backBox.heightMm, components.backBox.depthMm],
    bayBottomZMm: room.skirtingTopMm + room.settingMm, doorRoughXMm: room.door.rough, jambStopMm: room.door.rough[0] - right,
    retainedSkirtingEndXMm: room.retainedSkirtingEndXMm, retainedSkirtingDrawMm: room.retainedSkirtingDrawMm,
    lowRouteStopXMm: room.retainedSkirtingEndXMm[0] - room.settingMm,
    handUsePlanMm: use, panelDrawPlanMm: draw, completeModuleDrawPlanMm: moduleDraw, firstRestPlanMm: parking,
    normalDrawMm: p.panelRoomwardDrawMm, containmentEnvelopeMm: components.cornerConstruction.containmentOutsideDiameterMm, bendReserveMm: (components.cornerConstruction.bendCentrelineRadiusMm + components.cornerConstruction.containmentOutsideDiameterMm / 2),
    localReplacedNorthPanelIds: room.walls.find(wall => wall.id === 'north-door')!.pieces.filter(piece => intersects(piece.box, [left, room.skirtingTopMm + room.settingMm, right, 2100])).map(piece => piece.id),
    module: { present: request.localWallModule, centreMm: W.positionMm, sizeMm: [p.wallModuleWidthMm, p.wallModuleHeightMm], completeProjectionMm: components.wallLamp.reservedCompleteProjectionMm,
      authoredMassLimitKg: p.wallModuleMaximumInstalledMassKg, gravityDemandN: 9.81 * p.wallModuleMaximumInstalledMassKg,
      authoredMomentNm: 9.81 * p.wallModuleMaximumInstalledMassKg * p.wallModuleCentreOfGravityNormalMm / 1000, capacityQualified: false },
    independentSupport: 'Manufacturer bracket → removable positive-screw metal carrier/temporary support → fixed side rails → declared hard lands → permanent structure. Decoration, air plane and mineral board carry no luminaire or electrical enclosure.',
    electricalBoundary: 'Independent enclosed short riser, box and accessible corner; low run stops before retained door end piece. Separate data territory. Complete circuit/feed, protection, cable size, bend radius, earthing, thermal and penetration design remains an installation duty; no water/PV shared route or exposed custom live busbar.',
    release: ['Ordinary portable loads unplug before furniture movement.', 'Fixed light: identify circuit, isolate and prove dead; socket switching alone does not isolate it.',
      'Support module by temporary stand/tether, unplug the prepared short flex and fused plug from the accessible lighting-only outlet, then undo front screws. Never disconnect inside the fitting for ordinary cassette renewal.',
      'Withdraw complete fitting/carrier normal to wall, park in clear first rest; adjacent wall panels and door reveal remain fixed.',
      'Decoration uses stopped joints around fixed electrical islands. Removing it leaves services independently enclosed/supported.',
      'Repair/refit retention, earthing, strain relief and closures, verify electrical safety and manual operation before reinstating.'],
    acousticCreditDb: null,
  }
  const construction = deriveLightingCornerDetail({ floorBandsMm:room.bands,bayPlanMm: bay, jointMm: room.settingMm, totalDepthMm: request.serviceTotalDepthMm,
    fixedBoundaryMm: p.fixedBoundaryDepthMm, decorativeFaceMm: p.removableFaceDepthMm, bottomZMm: corner.bayBottomZMm, topZMm: 2100,
    moduleCentreZMm: W.positionMm[2], moduleSizeMm: corner.module.sizeMm, completeProjectionMm: corner.module.completeProjectionMm,
    moduleMassLimitKg: corner.module.authoredMassLimitKg,accessoryBodyDepthMm:components.socket.bodyDepthMm, socketCentreZMm: request.socketCentreZMm, firstRestPlanMm: parking,
    normalDrawMm: p.panelRoomwardDrawMm, occupied: room.occupied, ceilingZMm: room.ceilingZMm,
    homeRuns: components.localHomeRunCandidate, support:components.localHomeRunSupportReference, construction: components.cornerConstruction, boxSizeMm: corner.backBoxSizeMm, plateSizeMm: corner.plateSizeMm })
  const localHomeRuns = construction.localHomeRunComparison
  const localHomeRunWallDisposition = room.walls.find(wall => wall.id === 'north-door')!.pieces
    .filter(piece => intersects(piece.box, [localHomeRuns.bayPlanMm[0]!, localHomeRuns.finishBottomZMm, localHomeRuns.bayPlanMm[2]!, 2100]))
    .map(piece => {
      const [a,z,b,top]=piece.box, cutLeft=Math.max(a,localHomeRuns.bayPlanMm[0]!), cutRight=Math.min(b,localHomeRuns.bayPlanMm[2]!)
      const cutBottom=Math.max(z,localHomeRuns.finishBottomZMm), cutTop=Math.min(top,2100)
      return { id:piece.id, sourceBoxMm:piece.box, replacedByCandidateBay:true,
        remainingDecorativeFacesMm:[[a,z,cutLeft,top],[cutRight,z,b,top],[cutLeft,z,cutRight,cutBottom],[cutLeft,cutTop,cutRight,top]]
          .filter(box=>box[2]!>box[0]!&&box[3]!>box[1]!),
        newLocalRetainersQualified:false }
    })
  if (localHomeRuns.bayPlanMm[0]! < west || localHomeRuns.bayPlanMm[2]! > room.bands.at(-1)![2]) fail('IAS_LIGHTING_HOME_RUN_ROOM_BOUNDARY_REJECTED', 'Widened home-run bay leaves the source-bound room wall.')
  const floorLampRadius = components.floorLamp.baseDiameterMm / 2
  const commonDepthCornerComparison = deriveCommonDepthCorner({ bayPlanMm: bay, coreFaceYMm: construction.coreFaceYMm,
    totalDepthMm: request.serviceTotalDepthMm, fixedBoundaryDepthMm: p.fixedBoundaryDepthMm, settingMm: room.settingMm, fixedRails: construction.fixedRails,
    legacyJunctionBodyDepthMm: construction.fixedEnclosures[2]!.bodyDepthMm,
    legacyJunctionAxisDepthMm: construction.fixedEnclosures[2]!.sideEntryAxisDepthMm,
    referenceBoxDepthMm: components.backBox.depthMm, accessoryBodyDepthMm: components.socket.bodyDepthMm,
    insertedPlugProjectionMm: components.plug.insertedProjectionMm, plateSizeMm: corner.plateSizeMm,
    plugSizeMm: [components.plug.widthMm, components.plug.heightMm, components.plug.depthMm],
    steelDensityKgM3Comparison: components.cornerConstruction.steelDensityKgM3Comparison,
    socketCentreZMm: request.socketCentreZMm, switchCentreZMm: 1100, lightCentreZMm: W.positionMm[2],
    fieldBottomZMm: corner.bayBottomZMm, fieldTopZMm: 2100,
    routeDiameterMm: components.cornerConstruction.containmentOutsideDiameterMm,
    collarDiameterMm: components.cornerConstruction.entryCollarOutsideDiameterMm,
    collarLengthMm: components.cornerConstruction.entryCollarAxialLengthMm, mainRestPlanMm: parking,
    parkedModule: construction.firstRelease.parked, floorBandsMm: room.bands,
    occupiedPlanMm: [...room.occupied, ['reserved-floor-lamp', [floorBase[0] - floorLampRadius, floorBase[1] - floorLampRadius, floorBase[0] + floorLampRadius, floorBase[1] + floorLampRadius]]],
  }, components.commonDepthCornerCandidate)
  const circuit=deriveStudyLightingCircuit(basis,construction.localHomeRunComparison,components.circuitDesign,{manufacturer:components.wallLamp.manufacturer,reference:components.wallLamp.reference,leadLengthMm:components.wallLamp.leadLengthMm,shadeWidthMm:components.wallLamp.shadeWidthMm,shadeHeightMm:components.wallLamp.shadeHeightMm,wallPlateDiameterMm:components.wallLamp.wallPlateDiameterMm,authoredDownwardEnvelopeZFromMountMm:components.wallLamp.authoredDownwardEnvelopeZFromMountMm,projectionMm:components.wallLamp.reservedCompleteProjectionMm,plugSpaceWitnessMm:[components.plug.widthMm,components.plug.heightMm,components.plug.insertedProjectionMm]},[...construction.fixedRails.map(r=>({id:r.id,box:[r.xMm[0]!,construction.coreFaceYMm-r.depthMm[1]!,r.zMm[0]!,r.xMm[1]!-r.xMm[0]!,r.depthMm[1]!-r.depthMm[0]!,r.zMm[1]!-r.zMm[0]!]})),...(construction.localHomeRunComparison.saddle?[{id:construction.localHomeRunComparison.saddle.id,box:construction.localHomeRunComparison.saddle.bodyBox},{id:construction.localHomeRunComparison.saddle.id+'/receiver',box:construction.localHomeRunComparison.saddle.receiverBox}]:[])])
  for(const issue of circuit.issues)fail('IAS_LIGHTING_CIRCUIT_REJECTED',issue)
  fail('IAS_LIGHTING_SUPPLY_INSTALLATION_UNQUALIFIED','Named source-bound socket/manual-lighting ways, cables and terminal nets are specified. Actual CU water exposure, supply/earth, board compatibility, fault energy and installed verification remain unearned.',circuit.feeders.map(r=>r.way))
  fail('IAS_LIGHTING_HOME_RUN_ENTRIES_UNQUALIFIED', 'Three independent source-to-enclosure containment paths replace the unresolved shared-riser topology as an unselected development direction. Actual box ports, hardware and device connections remain unqualified; the source interfaces have specified design nets, with actual installed connections unearned.', construction.localHomeRunComparison.sourceInterfaceIds)
  if(construction.localHomeRunComparison.residualGeometryWarnings.some(w=>w.boundary==='tubeFront')) fail('IAS_LIGHTING_FRONT_LINING_MARGIN_UNQUALIFIED','The authored corner retains a failed or small full-lining reserve after both independent settings. Actual box-port/hardware and complete lining detail remain unresolved; improved steel clearance is not whole-installation acceptance.',construction.localHomeRunComparison.routes.slice(0,2).map(r=>r.id))
  for (const issue of construction.localHomeRunComparison.issues) fail('IAS_LIGHTING_HOME_RUN_COMPARISON_REJECTED', issue)
  for (const issue of construction.issues) fail('IAS_LIGHTING_CONSTRUCTION_REJECTED', issue)
  return {
    schema: studyLightingMethod, status: diagnostics.some(d => /REJECTED|MISSING/.test(d.code)) ? 'GEOMETRY_REJECTED' : 'DEVELOPMENT_COMPARISON', request, source: basis.source,
    caseDigest: sha256SemanticFingerprint({ request, basis, components }), circuit, localHomeRunWallDisposition, commonRoom: room, arrangements, selectedArrangement: selected.id, corner, serviceStations, fixedInterfaces, construction, commonDepthCornerComparison,
    leads: { desk: { pathMm: deskLead, routedMm: length(deskLead), suppliedMm: components.deskLamp.leadLengthMm }, floor: { pathMm: floorLead, routedMm: length(floorLead), suppliedMm: components.floorLamp.leadLengthMm },
      side: { pathMm: sideLead, routedMm: length(sideLead), suppliedMm: components.deskLamp.leadLengthMm }, authoredSlackMm: 200 },
    controls: { automationConnected: request.automationConnected, automationRequired: false, ordinaryArrivalWorking: !!selected.roles[0].liveSourceIds.length,
      ordinaryControl: 'Door-side ordinary switch operates fixed wall/ceiling or dedicated floor-lamp socket. Task lamps retain local controls. No dimmer compatibility is assumed.' },
    kitchen: { ...basis.kitchen, taskMm: task, taskPlaneAuthority: '750 mm authored table comparison plane, actual height/food suitability unmeasured',
      fixedFallback: { positionMm: [task[0], task[1], room.ceilingZMm], datumAuthority: 'Current occupied-storey ceiling reference; actual kitchen ceiling must be checked at coordinated technical issue',
        surfaceBaseDiameterMm: p.ceilingSurfaceBaseDiameterMm, fittingEnvelopeMm: p.ceilingCompleteFittingEnvelopeMm, wholeCeilingRequired: false },
      verdict: 'Retain fixed task lighting for central kitchen work. Portable leads across circulation/wet/hot work are rejected; wall-only central coverage/shadows remain unmeasured. Sink/hob/hood lighting keeps its own obligations.', photometricAdequacy: 'UNMEASURED' },
    evidence: { photometry: null, physicalTrial: null, materialAdmission: false, acousticImprovement: false, ownerAcceptance: false, anchorCapacity: false, electricalRelease: false, wholeCeilingMandated: false,
      craftedKitReopened: false, localInterfacesChanged: true }, diagnostics,
  } as const
}
export function compileStudyLighting(resolved: CurrentDesignResolution, input: unknown, kit: Projection, components:ReturnType<typeof readLightingComponents>=readLightingComponents()) {
  const lighting=deriveStudyLighting(input, lightingBasis(resolved, kit), components)
  const room=kit.kit,context=room.structuralConsequence,plan=room.request.ordinaryHandling
  if(!context||!plan)return lighting
  const [x,y,z,w,d,h]=lighting.circuit.sourceBox.boxMm
  const bay=lighting.construction.localHomeRunComparison
  if(lighting.circuit.applianceLead.floorPreparation.status!=='CONDITIONAL_GEOMETRY_WITNESS'||lighting.circuit.issues.some(code=>code.startsWith('appliance-'))){
    const diagnostic={code:'IAS_LIGHTING_APPLIANCE_PREPARATION_REJECTED',message:'All floor-renewal witnesses are withheld until complete appliance preparation clears. Fixed sourcebox, outlet and paid bay remain retained.',objectIds:room.floor.parts.map(p=>p.id)}
    const closedSourceFloorRenewal={schema:'ias-study-structural-renewal-result/1' as const,contextDigest:context.digest,physicalAcceptance:false as const,status:'source-withheld' as const,
      ordinaryHandling:{schema:'ias-study-ordinary-handling-result/1' as const,state:'source-withheld' as const,physicalAcceptance:false as const,
        partCount:room.floor.parts.length,witnessCount:0,parts:[],diagnostics:[diagnostic]}}
    return{...lighting,status:'GEOMETRY_REJECTED' as const,diagnostics:[...lighting.diagnostics,diagnostic],circuit:{...lighting.circuit,closedSourceFloorRenewal}}
  }
  const closedSourceFloorRenewal=compileStudyStructuralRenewal(context,room.floor.parts,room.floor.emitterPlinth,plan,room.floor.installedInlet,{
    volumes:[...lighting.circuit.applianceLead.floorPreparation.retainedGuideFixings,{id:lighting.circuit.sourceBox.id,xyzxyzMm:[x!,y!,z!,x!+w!,y!+d!,z!+h!]},{id:'IAS/STUDY/closed-local-bay',xyzxyzMm:[bay.bayPlanMm[0]!,bay.frontYMm,bay.finishBottomZMm,bay.bayPlanMm[2]!,bay.bayPlanMm[3]!,bay.finishTopZMm]}],
    panelTransfer:studyPanelTransferProfile(room.floor.wearingFaceMm+room.floor.beddingMm),
  })
  const floorPreparation=lighting.circuit.applianceLead.floorPreparation
  const readBox=(value:unknown)=>Array.isArray(value)&&value.length===4&&value.every(n=>typeof n==='number'&&Number.isFinite(n))&&value[0]<value[2]&&value[1]<value[3]?value as readonly number[]:undefined
  const preparedDesk='preparation'in closedSourceFloorRenewal?readBox(closedSourceFloorRenewal.preparation.preparedDeskXYXYMm):undefined
  const candidate='furniture'in closedSourceFloorRenewal?closedSourceFloorRenewal.furniture.candidate:undefined
  const parkedDesk=candidate&&typeof candidate==='object'?readBox((candidate as Readonly<Record<string,unknown>>).deskParkXYXYMm):undefined
  const deskStages=[{stage:'occupied',box:preparedDesk},{stage:'chair-parked',box:preparedDesk},{stage:'desk-and-chair-parked',box:parkedDesk}].map(value=>{
    const box=value.box
    const tray=box&&floorPreparation.trayXYXYMm.map((n,i)=>n+box[i%2]!-floorPreparation.deskXYXYMm[i%2]!)
    return{...value,trayXYXYMm:tray,contained:Boolean(box&&tray&&tray[0]!>=box[0]!+10&&tray[1]!>=box[1]!+10&&tray[2]!<=box[2]!-10&&tray[3]!<=box[3]!-10)}
  })
  const appliancePreparedForFloor={...floorPreparation,deskStages,allDeskStagesContained:deskStages.every(value=>value.contained),
    source:'Same actual closed-volume furniture/preparation result; carried tray remains within its controlling desk footprint.'}
  const closedClear=appliancePreparedForFloor.allDeskStagesContained&&closedSourceFloorRenewal.status==='computed-geometry-witnesses'&&lighting.circuit.applianceLead.floorPreparation.status==='CONDITIONAL_GEOMETRY_WITNESS'
  return{...lighting,status:closedClear?lighting.status:'GEOMETRY_REJECTED' as const,
    diagnostics:[...lighting.diagnostics,...(closedClear?[]:[{code:'IAS_LIGHTING_CLOSED_ROOM_RENEWAL_REJECTED',
      message:'Actual retained local bay/sourcebox conflicts with current floor or furniture renewal.',objectIds:[lighting.circuit.sourceBox.id]}])],
    circuit:{...lighting.circuit,appliancePreparedForFloor,closedSourceFloorRenewal,remaining:lighting.circuit.remaining.filter(row=>!row.startsWith('Complete sourcebox closed pose')).concat(closedClear?[]:['Actual retained sourcebox/bay conflicts with current floor or furniture renewal.']),status:closedClear?lighting.circuit.status:'DESIGN_REJECTED' as const,
      issues:[...lighting.circuit.issues,...(closedClear?[]:['closed-source-floor-renewal-rejected'])]}}

}
export type StudyLightingResult = ReturnType<typeof deriveStudyLighting> & {readonly circuit:ReturnType<typeof deriveStudyLighting>['circuit'] & {readonly appliancePreparedForFloor?:ReturnType<typeof deriveStudyLighting>['circuit']['applianceLead']['floorPreparation'] & {readonly allDeskStagesContained:boolean;readonly deskStages:readonly {readonly stage:string;readonly box?:readonly number[];readonly trayXYXYMm?:readonly number[];readonly contained:boolean}[];readonly source:string};readonly closedSourceFloorRenewal?:ReturnType<typeof compileStudyStructuralRenewal>}}
