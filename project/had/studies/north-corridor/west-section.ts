import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { sha256SemanticFingerprint } from '../../../../compiler/core/identity.js'
import { layoutRevision } from '../../../../compiler/reference-house/georgian/layout-revision.js'
import { createNorthCorridorCandidate, northCorridorIds } from './source.js'

type Band = readonly [number, number]
type Rect = readonly [number, number, number, number]
type Wall = { id: string; a: Band; b: Band; structuralCore: Band; faceFinish: Band; holes: Band[] }
type Basis = {
  stair: Rect
  groundWalls: Wall[]
  sections: { firstFFL: number; firstFloorRC: { top: number; bottom: number } }
  stairGuard: { finishedAperture: Rect }
}
type Concrete = {
  floor_fields: { id: string; rectangle: Rect }[]
  wet_wall_beam: { axis_x: number; section: { b: number } }
  finite_floor_frame: {
    long_trimmer: { axis_x: number; section: { b: number } }
    stair: { midlanding_beam: { top: number } }
  }
}
type Grid = {
  girders: Record<string, { datum: number; heads: { id: string; u: number; offset: number }[] }>
}

const repositoryRoot = new URL('../../../../', import.meta.url)
const sourceBlobs: Record<string, string> = {}
async function bindSource(path: string) {
  const bytes = await readFile(new URL(path, repositoryRoot))
  sourceBlobs[path] = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
  return bytes.toString()
}
const readSource = async <T>(path: string): Promise<T> => JSON.parse(await bindSource(path)) as T
const occupied = await readSource<Basis>('project/had/studies/open-north-loggia.json')
const concrete = await readSource<Concrete>('project/str/studies/open-loggia-support.json')
const grid = await readSource<Grid>('project/str/studies/current-house-grid.json')
const floorRings = await readSource<{ newLoops: { outer: { coreWidthDepth: Band } } }>('project/str/studies/current-house-floor-stops.json')
await bindSource('compiler/reference-house/georgian/layout-revision.ts')
await bindSource('project/had/studies/north-corridor/source.ts')

const band = (centre: number, width: number): Band => [centre - width / 2, centre + width / 2]
const overlap = (a: Band, b: Band) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]))
const gap = (a: Band, b: Band) => Math.max(0, Math.max(a[0], b[0]) - Math.min(a[1], b[1]))
const nominal = createNorthCorridorCandidate()
const { westReturn, westShoulder, wall } = northCorridorIds
const first = nominal.storeys.FIRST
const returnWall = first.partitions.find(partition => partition.id === westReturn)
const shoulder = first.partitions.find(partition => partition.id === westShoulder)
const corridor = first.partitions.find(partition => partition.id === wall)
const partition = nominal.assemblies.find(assembly => assembly.id === nominal.assemblyRefs.partition)
assert.ok(returnWall && shoulder && corridor && partition)
assert.equal(returnWall.from[0], returnWall.to[0])
assert.deepEqual(returnWall.from, shoulder.to)
assert.deepEqual(returnWall.to, corridor.from)

const returnAxisX = returnWall.from[0]
const returnY: Band = [returnWall.from[1], returnWall.to[1]]
const nominalReturnX = band(returnAxisX, partition.depthMm)
const westCutX = nominalReturnX[0]
const nominalStair = layoutRevision.stair
const nominalStairY: Band = [nominalStair.y, nominalStair.y + nominalStair.length]
const nominalStairX: Band = [nominalStair.x, nominalStair.x + nominalStair.width]
const stairNorth = nominalStairY[1]
const nominalMidlanding = [stairNorth - nominalStair.landing, stairNorth] as const
const nominalMidlandingZ = nominal.storeys.GROUND.elevationMm + nominalStair.floorRise / 2
const occupiedRawY: Band = [occupied.stair[1], occupied.stair[1] + occupied.stair[3]]
const occupiedRawX: Band = [occupied.stair[0], occupied.stair[0] + occupied.stair[2]]
assert.ok([nominalStairX, occupiedRawX].every(([from, to]) => westCutX > from && westCutX < to))

const rearWall = occupied.groundWalls.find(item => item.id === 'rear-west')
const protectedWall = occupied.groundWalls.find(item => item.id === 'protected-stair-east')
assert.ok(rearWall && protectedWall)
assert.ok(westCutX >= rearWall.a[0] && westCutX <= rearWall.b[0] && rearWall.holes.every(([from, to]) => westCutX <= from || westCutX >= to))
const rearCoreY = rearWall.structuralCore
const core = rearCoreY[1] - rearCoreY[0]
const [westFinish, eastFinish] = rearWall.faceFinish
const masonryWidth = core + westFinish + eastFinish
const masonryX: Band = [nominalReturnX[1] - masonryWidth, nominalReturnX[1]]
const masonryCoreX: Band = [masonryX[0] + westFinish, masonryX[1] - eastFinish]
const unchangedAxisCoreX = band(returnAxisX, core)
const nominalShoulderSouthFace = returnY[0] - partition.depthMm / 2
const minimumShoulderAxisY = stairNorth + masonryWidth / 2
const leadingShoulderCoreY = minimumShoulderAxisY - core / 2
const { long_trimmer: trimmer, stair } = concrete.finite_floor_frame
const wet = concrete.wet_wall_beam
const trimmerBand = band(trimmer.axis_x, trimmer.section.b)
const protectedWestBand = protectedWall.structuralCore
const wetBand = band(wet.axis_x, wet.section.b)
const receivingBands = [['stair-trimmer', trimmerBand], ['wet-collector', wetBand], ['protected-stair-wall', protectedWestBand]] as const
const northField = concrete.floor_fields.find(field => field.id === 'NW-W')
assert.ok(northField)
const westGrid = grid.girders['outer-W']!
const bareSoffit = occupied.sections.firstFloorRC.bottom
const occupiedMidlandingZ = stair.midlanding_beam.top
const bareHeadroom = bareSoffit - occupiedMidlandingZ
const walkingScreenMm = 2000

const result = {
  schema: 'north-corridor-west-section/1', units: 'mm', datum: nominal.datum,
  status: 'held-no-bound-structural-receiver',
  basis: { nominalCandidate: nominal.source, designDigest: sha256SemanticFingerprint(nominal), nominalStair: layoutRevision.id, sourceBlobs },
  nominal: {
    cutXmm: westCutX, returnId: westReturn, returnAxisXmm: returnAxisX, returnYmm: returnY, returnFinishedXmm: nominalReturnX,
    betweenCrossWallFacesMm: returnY[1] - returnY[0] - partition.depthMm,
    onlyPlanProjection: { stairXmm: nominalStairX, stairYmm: nominalStairY, midlandingYmm: nominalMidlanding, midlandingZmm: nominalMidlandingZ },
    shoulderSouthFaceYmm: nominalShoulderSouthFace, firstFFL: first.elevationMm,
    longitudinalGroundPartitionOnReturnAxis: nominal.storeys.GROUND.partitions.find(partition => {
      const [x1, y1] = partition.from, [x2, y2] = partition.to
      return x1 === x2 && x1 === returnAxisX && overlap([Math.min(y1, y2), Math.max(y1, y2)], returnY) > 0
    })?.id ?? null,
  },
  masonrySensitivity: {
    coreMm: core, finishesMm: [westFinish, eastFinish], corridorSideFaceXmm: nominalReturnX[1], finishedXmm: masonryX,
    coreXmm: masonryCoreX, loadedSectionXmm: (masonryCoreX[0] + masonryCoreX[1]) / 2,
    coreIntrusionAtUnchangedShoulderAxisMm: Math.max(0, stairNorth - (returnY[0] - core / 2)),
    finishIntrusionAtUnchangedShoulderAxisMm: Math.max(0, stairNorth - (returnY[0] - masonryWidth / 2)),
    minimumShoulderAxisYmmBeforeSettingAllowance: minimumShoulderAxisY,
    leadingShoulderCoreYmm: leadingShoulderCoreY,
    grossReserveFromStairToCoreMm: leadingShoulderCoreY - stairNorth,
  },
  occupiedComparison: {
    rawOpeningXmm: occupiedRawX, rawOpeningYmm: occupiedRawY,
    finishedOpeningNorthYmm: occupied.stairGuard.finishedAperture[1] + occupied.stairGuard.finishedAperture[3],
    solidRearCoreYmm: rearCoreY, overlapAlongReturnCentreLineMm: overlap(rearCoreY, returnY),
    directReceivingBands: receivingBands.map(([id, xMm]) => ({ id, xMm,
      unchangedAxisCoreGapMm: gap(unchangedAxisCoreX, xMm), unchangedAxisCoreOverlapMm: overlap(unchangedAxisCoreX, xMm),
      preservedHallFaceCoreGapMm: gap(masonryCoreX, xMm), preservedHallFaceCoreOverlapMm: overlap(masonryCoreX, xMm) })),
    ifNewSlabProjectsOverOldOccupiedMidlanding: { bareSoffitZmm: bareSoffit, occupiedMidlandingZmm: occupiedMidlandingZ,
      bareHeadroomMm: bareHeadroom, shortOfWalkingScreenMm: walkingScreenMm - bareHeadroom },
    firstFFL: occupied.sections.firstFFL,
  },
  receivingTest: {
    scope: 'Separate concrete development trial. Source support territories locate the proposed load path. Contact and resistance remain unverified.',
    infillExtentYmmIfRebindingOccupiedFloorToNominalNorthEdge: [stairNorth, occupiedRawY[1]],
    differenceOfNorthEdgesMm: occupiedRawY[1] - stairNorth,
    slabBenchmarkZmm: [bareSoffit, occupied.sections.firstFloorRC.top],
    west: { contactBandXmm: band(westGrid.datum, floorRings.newLoops.outer.coreWidthDepth[0]), groundGrid: 'outer-W', heads: ['P15', 'P16'] },
    east: { contactBandXmm: trimmerBand, groundGrid: 'stair-post', heads: ['P46', 'P47'] },
    separateNorthStrip: { rectXYXYMm: northField.rectangle, contactBandXmm: wetBand, groundGrid: 'wet', heads: ['P47', 'P24'] },
    missing: ['Revised mounted stair and carrying clearance on the same basis', 'Infill and edge bars, seat engagement, restraint and edge load transfer',
      'Recomputed reactions and competing loads down trimmer, wet collector, masonry and grid'],
    installedBearing: null, meshAndAnchorage: null, structuralAcceptance: false,
  },
}

for (const path of [result.receivingTest.west, result.receivingTest.east, result.receivingTest.separateNorthStrip]) {
  assert.ok(path.heads.every(id => grid.girders[path.groundGrid]?.heads.some(head => head.id === id)))
}

const svgText = (x: number, y: number, value: string, size = 15, fill = '#282725') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}">${value}</text>`
const line = (x1: number, y1: number, x2: number, y2: number, color = '#4c4a43', dash = 'none') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.5" stroke-dasharray="${dash}"/>`
const rect = (x: number, y: number, w: number, h: number, fill: string, stroke = '#4c4a43', dash = 'none') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-dasharray="${dash}"/>`
const scale = .16
const startY = Math.min(stairNorth, occupiedRawY[1]) - 420
const extentY = Math.max(returnY[1], rearCoreY[1]) + 240
const panelWidth = (extentY - startY) * scale
const z = (value: number) => 573 - (value - 1200) * scale
const drawPanel = (origin: number, title: string, body: (project: (v: number) => number) => string) => {
  const project = (value: number) => origin + (value - startY) * scale
  const firstZ = title.startsWith('Nominal') ? first.elevationMm : occupied.sections.firstFFL
  return svgText(origin, 103, title, 16)
    + line(origin, z(firstZ), origin + panelWidth, z(firstZ), '#8c897a', '5 4')
    + svgText(origin, z(firstZ) - 7, `+${firstZ} FFL`, 11)
    + body(project)
}
const nominalTitle = 'Nominal Rev 02 · return at X' + westCutX
const nominalPanel = drawPanel(36, nominalTitle, project =>
  line(project(startY), z(nominalMidlandingZ), project(stairNorth), z(nominalMidlandingZ))
  + line(project(stairNorth), z(1280), project(stairNorth), z(3830), '#356968', '5 4')
  + rect(project(returnY[0]), z(first.elevationMm + 660), (returnY[1] - returnY[0]) * scale, 660 * scale, '#e2ddc9')
  + svgText(project(returnY[0]) + 10, z(first.elevationMm + 410), 'Privacy return (cropped)', 12)
  + svgText(project(returnY[0]) + 10, z(first.elevationMm + 240), 'bearing withheld', 13, '#983f32')
  + svgText(project(stairNorth) + 7, z(nominalMidlandingZ) + 25, `Y${stairNorth} stair end`, 12)
  + svgText(project(returnY[0]) + 10, z(first.elevationMm) + 23, `${returnY[0]}–${returnY[1]} return`, 12)
  + svgText(project(startY), 605, 'Revised opening and rails require a same-basis section.', 12))

const occupiedPanel = drawPanel(355, 'Occupied RC comparison at X' + westCutX, project =>
  line(project(startY), z(occupiedMidlandingZ), project(occupiedRawY[1]), z(occupiedMidlandingZ))
  + rect(project(occupiedRawY[1]), z(occupied.sections.firstFloorRC.top), (extentY - occupiedRawY[1]) * scale,
    (occupied.sections.firstFloorRC.top - bareSoffit) * scale, '#c4c2b6')
  + rect(project(rearCoreY[0]), z(bareSoffit), (rearCoreY[1] - rearCoreY[0]) * scale, z(1200) - z(bareSoffit), '#e2ddc9')
  + rect(project(stairNorth), z(occupied.sections.firstFloorRC.top), (occupiedRawY[1] - stairNorth) * scale,
    (occupied.sections.firstFloorRC.top - bareSoffit) * scale, '#f1dada', '#983f32', '4 3')
  + svgText(project(stairNorth) - 27, z(bareSoffit) + 24, `Open below infill, ${bareHeadroom} mm if capped`, 11, '#983f32')
  + svgText(project(occupiedRawY[1]) - 65, z(occupiedMidlandingZ) + 24, `Y${occupiedRawY[1]} raw edge`, 12)
  + svgText(project(rearCoreY[1]) + 5, z(2470), 'Rear core', 11)
  + svgText(project(startY), 605, 'Dashed infill clashes with this occupied stair.', 12))

const plate = `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="670" viewBox="0 0 700 670"><rect width="700" height="670" fill="#f9f7ef"/><g font-family="Arial,sans-serif">`
  + svgText(36, 55, 'West return and stair opening', 27)
  + svgText(36, 80, 'Separate source sections · same scale · dimensions in mm', 14)
  + nominalPanel + occupiedPanel
  + svgText(36, 641, 'Resolve the local edge and its receiving contacts on the revised stair geometry.', 15, '#983f32')
  + '</g></svg>\n'

const outputs = [['west-section.json', `${JSON.stringify(result, null, 2)}\n`], ['west-section.svg', plate]] as const
const mode = process.argv[2]
assert.ok(mode === '--write' || mode === '--check', 'Specify --write or --check')
for (const [filename, bytes] of outputs) {
  const file = new URL(filename, import.meta.url)
  if (mode === '--write') await writeFile(file, bytes)
  else assert.equal(await readFile(file, 'utf8'), bytes, `${filename} needs regeneration`)
}
