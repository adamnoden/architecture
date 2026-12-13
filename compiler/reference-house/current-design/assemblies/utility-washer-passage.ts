import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pointRectDistance } from '../../../../project/had/studies/service-interface-geometry.mjs'
import { sha256SemanticFingerprint } from '../../../core/identity.js'
import { deriveBoundOccupiedServiceHouse, readNativeOccupiedServiceBinding } from '../../../../project/had/studies/current-house-service-outputs.mjs'

type Point = [number, number]
type Rect = [number, number, number, number] // x, y, width, depth in mm
type OccupiedWasherModel = {
  shell: number
  envelope: number
  sections: { groundFFL: number }
  groundWalls: { id: string; finishedFaces: Point; faceFinish: Point; holes?: Point[] }[]
  groundFurniture: Record<string, Rect>
  utilityDisposition: { opening: Point; operation: string }
  plantReferenceDoor: {
    northHingeReference: Point; fullyOpenEastLeaf: Rect; leafReference: Point
    operatorCentrePath: Point[]; retainedBodyRadius: number
  }
  internalArchControls: { elbowOutsideArch: { plan: Rect; fullZ: Point } }
  architecturalServices: {
    utility: { washerFirstRest: Rect; rackFoot: Rect; rackPost: Rect; seatPlan: Rect[] }
    plant: {
      cylinder: { station: Rect; workingEast: Rect }
      primaryBuffer: { station: Rect }
      riserGross: Rect; controlsHydraulics: Rect
    }
    emitters: { id: string; completePlanWithValvesAndBrackets: Rect }[]
  }
}
const root = new URL('../../../../', import.meta.url)
const reach = (r: Rect, axis: 0 | 1) => r[axis] + r[axis + 2]!
const centre = (r: Rect): Point => [r[0] + r[2] / 2, r[1] + r[3] / 2]
const bounds = (x0: number, y0: number, x1: number, y1: number): Rect => [x0, y0, x1 - x0, y1 - y0]
const segment = (a: Point, b: Point) => bounds(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))
const distance = (a: Rect, b: Rect) => Math.hypot(...([0, 1] as const).map(i => Math.max(a[i] - reach(b, i), b[i] - reach(a, i), 0)))
const overlap = (a: Rect, b: Rect) => ([0, 1] as const).map(i => Math.max(0, Math.min(reach(a, i), reach(b, i)) - Math.max(a[i], b[i])))
const trial = (path: string) => {
  const bytes = readFileSync(new URL(path, root))
  return { data: JSON.parse(bytes.toString('utf8')), evidence: { path, gitBlob: createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex') } }
}

/** Check one fixed-yaw route. An axial translation sweeps the entire union box. */
function sweptLegs(path: Point[], width: number, depth: number, obstacles: Record<string, Rect>) {
  return path.slice(1).map((to, i) => {
    const from = path[i]!
    if (from[0] !== to[0] && from[1] !== to[1]) throw new Error('Utility washer passage requires an axial translation')
    const [x, y, dx, dy] = segment(from, to)
    const box: Rect = [x - width / 2, y - depth / 2, dx + width, dy + depth]
    const ranked = Object.entries(obstacles).map(([id, r]) => ({ id, distanceMm: distance(box, r) })).sort((a, b) => a.distanceMm - b.distanceMm)
    return { box, closest: ranked[0]!, contacts: ranked.filter(result => result.distanceMm === 0).map(result => result.id) }
  })
}

/** Any upright yaw contains this disk. A blocked compulsory centre cut rejects all yaws. */
function blockingCut(jambs: Point, northFace: number, w9: Rect, radius: number) {
  const offset = w9[1] - northFace
  if (offset < 0 || offset >= radius) throw new Error('W9 trial is outside the utility north-face cut proof')
  const halfChord = Math.sqrt(radius ** 2 - offset ** 2)
  const feasible: Point = [jambs[0] + radius, jambs[1] - radius]
  const excluded: Point = [w9[0] - halfChord, reach(w9, 0) + halfChord]
  if (feasible[0] >= feasible[1]) throw new Error('No nonzero passage at utility jambs')
  return { centreCutYMm: northFace, radiusMm: radius, feasibleCentreX: feasible, w9ExclusionX: excluded,
    blocked: excluded[0] < feasible[0] && excluded[1] > feasible[1] }
}

/** A distance field is 1-Lipschitz. The sampled maximum plus half a grid diagonal encloses the continuous domain. */
function emptyNorthDiskBound(room: Rect, obstacles: Rect[], exclusiveWork: Rect, centreInset: number) {
  const xIntervals = Math.ceil(room[2] / 10)
  const yIntervals = Math.ceil(room[3] / 10)
  const dx = room[2] / xIntervals
  const dy = room[3] / yIntervals
  const cover = Math.hypot(dx, dy) / 2
  let maximum = 0
  let stationaryMaximum = 0
  for (let i = 0; i <= xIntervals; i++) {
    for (let j = 0; j <= yIntervals; j++) {
      const localX = dx * i
      const localY = dy * j
      const point = [room[0] + localX, room[1] + localY]
      const clearance = Math.min(localX, room[2] - localX, room[3] - localY,
        ...obstacles.map(box => pointRectDistance(point, box)))
      stationaryMaximum = Math.max(stationaryMaximum, clearance)
      const workInset = Math.min(point[0]! - exclusiveWork[0], reach(exclusiveWork, 0) - point[0]!,
        point[1]! - exclusiveWork[1], reach(exclusiveWork, 1) - point[1]!)
      // Only omit a grid cell when its whole cover lies inside the forbidden inset.
      if (workInset <= centreInset + cover) maximum = Math.max(maximum, clearance)
    }
  }
  return { sampledMaximumMm: maximum, gridCoverRadiusMm: cover, continuousUpperBoundMm: maximum + cover,
    stationaryOnlyUpperBoundMm: stationaryMaximum + cover }
}

export function runUtilityWasherPassage() {
  const binding = readNativeOccupiedServiceBinding()
  const house = deriveBoundOccupiedServiceHouse(binding)
  const h = house.model as unknown as OccupiedWasherModel
  const u = h.architecturalServices.utility
  const p = h.architecturalServices.plant
  const door = h.plantReferenceDoor
  const firstRelease = trial('project/ias/studies/utility-first-release.json')
  const south = trial('project/mat/studies/balanced-service-architecture.json')
  const north = trial('project/mat/studies/plant-room-rewind.json')
  const utilityWall = h.groundWalls.find((w: { id: string }) => w.id === 'utility-north')
  const plantWall = h.groundWalls.find((w: { id: string }) => w.id === 'plant-intermediate-arch')
  const northWall = h.groundWalls.find((w: { id: string }) => w.id === 'plant-north')
  if (!utilityWall || !plantWall?.holes?.length || !northWall || !h.utilityDisposition.operation.startsWith('OPENARCH') ||
    !utilityWall.holes?.some((hole: Point) => hole.every((x, i) => x === h.utilityDisposition.opening[i]))) {
    throw new Error('Utility washer passage requires the occupied open arch and Plant partition')
  }
  const [southFace, northFace] = utilityWall.finishedFaces
  const [plantSouth, plantNorth] = plantWall.finishedFaces
  const [rawWest, rawEast] = h.utilityDisposition.opening
  const jambs: Point = [rawWest + utilityWall.faceFinish[0], rawEast - utilityWall.faceFinish[1]]
  const west = door.northHingeReference[0]
  const east = h.shell - h.envelope
  const restOne: Rect = u.washerFirstRest
  const [width, depth] = restOne.slice(2)
  const native = firstRelease.data.native
  if (firstRelease.evidence.gitBlob !== house.inputs[firstRelease.evidence.path] || width !== native.width || depth !== native.closedDepth ||
    restOne.some((x, i) => x !== firstRelease.data.geometry.rest[i])) {
    throw new Error('Utility washer passage requires the bound native first-rest occurrence')
  }
  const w9: Rect = south.data.W9VestibuleHost.unitAndBasePlan
  const westTrial = north.data.rejectedLocalControls.find((v: { id: string }) => v.id === 'W9-west200')
  const northTrial: Rect = north.data.proposal.W9
  const frontDepth = south.data.W9VestibuleHost.frontTrialField[3]
  const northFront: Rect = [northTrial[0], northTrial[1] - frontDepth, northTrial[2], frontDepth]
  const emitter = h.architecturalServices.emitters.find(e => e.id === 'plant-N')?.completePlanWithValvesAndBrackets
  if (!emitter) throw new Error('Utility washer passage requires the occupied Plant emitter')
  const [pierWest, pierEast] = plantWall.holes[0]
  const parkedLeaf: Rect = door.fullyOpenEastLeaf
  const plantWestPier = bounds(west, plantSouth, pierWest + plantWall.faceFinish[0], plantNorth)
  const plantEastPier = bounds(pierEast - plantWall.faceFinish[1], plantSouth, east, plantNorth)
  // The hinge radius to the leaf's far corner encloses the moving leaf horizontally.
  const leafEastX = west + Math.hypot(door.leafReference[0], door.leafReference[1] / 2)
  const westJamb = bounds(west, southFace, jambs[0], northFace)
  const eastJamb = bounds(jambs[1], southFace, east, northFace)
  const fixtures = Object.fromEntries(Object.entries<Rect>(h.groundFurniture).filter(([id]) => id !== 'service-utility-washer'))
  const obstacles = { ...fixtures, 'utility-rack-foot': u.rackFoot, 'utility-rack-post': u.rackPost,
    ...Object.fromEntries(u.seatPlan.map((box: Rect, i: number) => [`utility-sink-seat-${i + 1}`, box])),
    'west-room-limit': bounds(0, h.envelope, west, plantNorth),
    'east-primary-finish': bounds(east, h.envelope, h.shell, plantNorth),
    'utility-west-jamb': westJamb, 'utility-east-jamb': eastJamb, 'plant-west-pier': plantWestPier, 'plant-east-pier': plantEastPier,
    'plant-reference-leaf-plan-enclosure': bounds(west, northFace, leafEastX, plantSouth) }
  const archX = (jambs[0] + jambs[1]) / 2
  const vestibuleY = (northFace + plantSouth) / 2
  const [operatorTurn, operatorArrival] = door.operatorCentrePath.slice(1)
  const operatorRadius = door.retainedBodyRadius + 25 // inherited plan allowance
  if (operatorTurn[0] !== operatorArrival[0]) throw new Error('Utility comparison requires the retained northbound operator leg')
  const operatorEastX = operatorTurn[0] + operatorRadius
  const restTwoX = (operatorEastX + east) / 2
  const path: Point[] = [centre(restOne), [archX, centre(restOne)[1]], [archX, vestibuleY], [restTwoX, vestibuleY]]
  const clearLegs = sweptLegs(path, width, depth, obstacles)
  const restTwo = sweptLegs([path[3]!, path[3]!], width, depth, obstacles)[0]!.box
  const operatorSegments = (door.operatorCentrePath).slice(1).map((to, i) => segment(door.operatorCentrePath[i], to))
  const operatorRestClearance = Math.min(...operatorSegments.map(line => distance(line, restTwo))) - operatorRadius
  const parkedLineY = parkedLeaf[1]
  const northLegEndGap = Math.max(0, parkedLineY - vestibuleY - depth / 2)
  const operatorHalfChord = Math.sqrt(Math.max(0, operatorRadius ** 2 - northLegEndGap ** 2))
  const movingBodyExclusion: Point = [archX - width / 2 - operatorHalfChord, archX + width / 2 + operatorHalfChord]
  const operatorAllowedAtLeaf: Point = [reach(parkedLeaf, 0) + operatorRadius, east - operatorRadius]
  const temporaryConcurrentOperatorBlocked = northLegEndGap < operatorRadius &&
    movingBodyExclusion[0] < operatorAllowedAtLeaf[0] && movingBodyExclusion[1] > operatorAllowedAtLeaf[1]

  // When the trailing edge first clears the jamb, every straight upright alignment
  // still has the same leading-edge Y. At the leaf line the next pier also limits
  // the reference operator, irrespective of the subsequent position of the rest.
  const operatorChord = (gap: number) => Math.sqrt(Math.max(0, operatorRadius ** 2 - gap ** 2))
  const trailingEdgeClearanceY = parkedLineY - northFace - depth
  const washerChord = operatorChord(trailingEdgeClearanceY)
  const pierChord = operatorChord(plantSouth - parkedLineY)
  const transferableCentreX: Point = [jambs[0] + width / 2, jambs[1] - width / 2]
  const possibleOperatorWestX = transferableCentreX[1] - width / 2 - washerChord
  const possibleOperatorEastX = transferableCentreX[0] + width / 2 + washerChord
  const operatorAtClearanceX: Point = [operatorAllowedAtLeaf[0], plantEastPier[0] - pierChord]
  const allAlignedCrossingsBlockOperator = trailingEdgeClearanceY >= 0 && trailingEdgeClearanceY < operatorRadius &&
    plantSouth - parkedLineY >= 0 && plantSouth - parkedLineY < operatorRadius &&
    possibleOperatorWestX < operatorAtClearanceX[0] && possibleOperatorEastX > operatorAtClearanceX[1]

  const retainedPlant: Record<string, Rect> = { cylinder: p.cylinder.station, cylinderWork: p.cylinder.workingEast,
    riser: p.riserGross, buffer: p.primaryBuffer.station, controls: p.controlsHydraulics, emitter }
  const northRoom = bounds(west, plantNorth, east, northWall.finishedFaces[0])
  const { cylinderWork, ...stationaryPlant } = retainedPlant
  // The front field can share cylinder service space in a different phase.
  // The cabinet cannot. Its inscribed disk starts 1.5 mm from the combined centre
  // in every orientation (300 mm centre offset minus 298.5 mm disk radius).
  const centreInset = Math.max(0, frontDepth / 2 - Math.min(northTrial[2], northTrial[3]) / 2)
  // The body must stay north of the partition but the front may project through
  // the existing opening. The centre can be 1.5 mm south of the north face at most.
  const northCentreDomain = bounds(west, plantNorth - centreInset, east, northWall.finishedFaces[0])
  const northBound = emptyNorthDiskBound(northCentreDomain,
    [...Object.values(stationaryPlant), plantWestPier, plantEastPier], cylinderWork, centreInset)
  const northBodyOverlap = Object.fromEntries(Object.entries(retainedPlant).map(([id, box]) => [id, overlap(northTrial, box)]))
  const northFrontOverlap = Object.fromEntries(Object.entries(retainedPlant).map(([id, box]) => [id, overlap(northFront, box)]))
  const vestibuleStrips = [westJamb[2], eastJamb[2]]
  const minimumLongProjection = Math.min(Math.max(w9[2], w9[3]), (w9[2] + w9[3]) / Math.SQRT2)
  const movedBuffer: Rect = north.data.proposal.bufferStation
  const elbow = h.internalArchControls.elbowOutsideArch
  const ffl = h.sections.groundFFL
  const fixedLegs = sweptLegs(path, width, depth, { ...obstacles, 'fixed-W9': w9 })
  const hostileLegs = sweptLegs(path, width, depth, { ...obstacles, 'historical-moved-buffer': movedBuffer })
  const requiredDisk = Math.min(northTrial[2], northTrial[3] + frontDepth) / 2
  return {
    source: { digest: sha256SemanticFingerprint(binding), occupiedInputs: house.inputs, firstRelease: firstRelease.evidence,
      historicalTrials: [south.evidence, north.evidence] },
    geometry: { jambs, wallFacesYMm: [southFace, northFace], plantFacesYMm: [plantSouth, plantNorth], west, east, leafEastX,
      washerMm: [width, depth, native.height], restOne, restTwo, path, ffl,
      overheadElbow: { plan: elbow.plan, z: elbow.fullZ, reserveAboveBareBodyMm: elbow.fullZ[0] - ffl - native.height } },
    fixedW9: { box: w9, cut: blockingCut(jambs, northFace, w9, Math.min(width, depth) / 2), fixedLegs },
    vestibule: { strips: vestibuleStrips, depth: plantSouth - northFace, minimumLongProjection,
      stripsRejectBody: vestibuleStrips.map(strip => Math.max(strip, plantSouth - northFace) < minimumLongProjection),
      westTrial: { box: westTrial.body, front: westTrial.frontField, pierOverlapMm: overlap(westTrial.frontField, plantWestPier),
        parkedLeafOverlapMm: overlap(westTrial.frontField, parkedLeaf) } },
    northW9: { northRoom, northCentreDomain, body: northTrial, front: northFront, retainedPlant, northBodyOverlap, northFrontOverlap, northBound,
      requiredDisk, centreInset, hostBlocked: northBound.continuousUpperBoundMm < requiredDisk },
    bare: { legs: clearLegs, planPass: clearLegs.every(leg => leg.contacts.length === 0),
      jambReserveEachMm: (jambs[1] - jambs[0] - width) / 2, operatorRestClearanceMm: operatorRestClearance,
      temporaryConcurrentOperatorBlocked, parkedLineY, movingBodyExclusion, operatorAllowedAtLeaf,
      alignedOperatorCut: { allAlignedCrossingsBlockOperator, operatorAtClearanceX, possibleOperatorWestX, possibleOperatorEastX },
      handledEnvelope: null, independentSupport: null, loadedHandlingPass: false },
    adverse: { movedBuffer, hostileLegs },
  }
}
