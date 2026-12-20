import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { prepareCurrentDesignCompile } from '../../../../compiler/reference-house/current-design/compile.js'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { compileStairOccupation, type StairOccupationInput } from '../../../../compiler/reference-house/current-design/assemblies/stair-route-occupation.js'
import { lookupDesignWall, type DesignSnapshot, type StoreyObjectId } from '../../../../compiler/reference-house/current-design/snapshot.js'
import { entryVoid } from '../../../../compiler/reference-house/georgian/layout-revision.js'
import { createPlanPaperProjection } from '../../../../compiler/publication-drawing/projection.js'
import { renderDrawingSceneV2SvgWithTokens } from '../../../../compiler/publication-drawing-v2/svg.js'
import { PUBLICATION_DRAWING_TOKENS } from '../../../../compiler/publication-drawing/tokens.js'
import type { DrawingPrimitiveV2 } from '../../../../compiler/publication-drawing-v2/model.js'
import { createNorthCorridorCandidate, northCorridorIds as ids, trialBeds } from './source.js'

type XY = readonly [number, number]
type Rect = readonly [number, number, number, number]
const fitting = { frameEachMm: 41, leafGapEachMm: 22, leafThicknessMm: 44 }
const bodyDiameterMm = 600

const overlaps = ([x, y, w, h]: Rect, [xx, yy, ww, hh]: Rect) =>
  x < xx + ww && x + w > xx && y < yy + hh && y + h > yy

// Reuse the existing finite walk kernel with new FIRST room geometry. Nothing in
// this call claims the route connects to a stair or transfers the base stair proof.
export async function inspectNorthCorridorPlan(design: DesignSnapshot) {
  const nominal = readGeorgianDesignSnapshot()
  const baseStair = await prepareCurrentDesignCompile(nominal).readStairRouteCase()
  assert.deepEqual(design.envelope, nominal.envelope, 'A changed envelope needs a new plan-walk source binding')
  assert.equal(design.assemblies.find(a => a.id === design.assemblyRefs.envelope)?.depthMm, baseStair.shell.envelopeMm,
    'A changed envelope reservation needs a new plan-walk source binding')
  const { FIRST: floor } = design.storeys
  const wall = (id: StoreyObjectId) => lookupDesignWall(design, 'FIRST', id)
  const depth = (id: StoreyObjectId) => {
    const assembly = design.assemblies.find(a => a.id === wall(id).assemblyId)
    if (!assembly) throw new Error(`Missing drawing reservation at ${id}`)
    return assembly.depthMm
  }
  const door = (id: StoreyObjectId) => {
    const o = floor.openings.find(opening => opening.id === id)
    if (!o || o.kind !== 'door' || o.operation.leaves !== 1) throw new Error(`Missing single-leaf door ${id}`)
    return o
  }
  const hallY = wall(ids.wall).from[1]
  const hallNorth = hallY - depth(ids.wall) / 2
  const { court } = design.envelope
  const courtNorth = court.y + court.depth + depth('FIRST/court-north')
  const courtWest = court.x - depth('FIRST/court-west')
  const courtEast = court.x + court.width + depth('FIRST/court-east')
  const westFace = wall(ids.westReturn).from[0] + depth(ids.westReturn) / 2
  const eastCapX = wall(ids.eastCap).from[0]
  const eastFace = eastCapX - depth(ids.eastCap) / 2
  const turnY = (courtNorth + hallNorth) / 2
  const westTurnX = (courtWest + westFace) / 2
  const eastTurnX = (courtEast + eastFace) / 2
  const westApproach: XY = [westTurnX, court.y + court.depth - 200]
  const westCorner: XY = [westTurnX, turnY]
  const eastCorner: XY = [eastTurnX, turnY]
  const roomSideY = hallY + 700
  const enSuiteY = wall(ids.eastShoulder).from[1]
  const b4X = door(ids.bedroom4Door).centreMm
  const principalX = door(ids.principalDoor).centreMm
  const wetX = door(ids.enSuiteDoor).centreMm
  const route = (id: string, pointsXYMm: XY[]) => ({ id, level: 'FIRST', stairConnection: 'none', pointsXYMm }) as const
  const routes = [
    route('both-hall-turns', [westApproach, westCorner, eastCorner, [eastTurnX, westApproach[1]]]),
    route('independent-bedroom-4', [westApproach, westCorner, [b4X, turnY], [b4X, roomSideY]]),
    route('independent-principal', [westApproach, westCorner, [principalX, turnY], [principalX, roomSideY]]),
    route('principal-to-en-suite', [[principalX, roomSideY], [wetX, roomSideY], [wetX, enSuiteY - 550]]),
  ]
  const openings = [
    ...baseStair.openings.filter(o => o.level === 'GROUND'),
    ...floor.openings.map(o => ({
      id: o.id, hostId: o.hostWallId, level: 'FIRST' as const, centreMm: o.centreMm,
      widthMm: o.widthMm, kind: o.kind, swing: o.kind === 'door' ? o.operation.swing : 'left' as const,
      hinge: o.kind === 'door' ? o.operation.hinge ?? 'low' : 'low' as const,
      leaves: o.kind === 'door' ? o.operation.leaves : 1 as const,
    })),
  ]
  const walls = [
    ...baseStair.walls.filter(w => w.level === 'GROUND' || w.id.includes('/outer-') || w.id.includes('/court-')),
    ...floor.partitions.map(w => ({ id: w.id, a: w.from, b: w.to, level: 'FIRST' as const, thicknessMm: depth(w.id) })),
  ]
  const furniture: StairOccupationInput['furniture'] = Object.entries(trialBeds).map(([id, b]) =>
    ({ id: `${id}/bed-proxy`, level: 'FIRST', xywhMm: [b.x, b.y, b.width, b.depth] }))
  const occupation = compileStairOccupation({ ...baseStair, walls, openings,
    occupation: { ...baseStair.occupation, personDiameterMm: bodyDiameterMm,
      doorAssembly: fitting, furniture, routes,
      doorStates: openings.filter(o => o.kind === 'door').map(o => ({
        openingId: o.id, state: [ids.bedroom4Door, ids.principalDoor, ids.enSuiteDoor].includes(o.id as StoreyObjectId) ? 'open' : 'closed',
      })),
    },
  })
  const bedroomEntries = [[ids.bedroom4Door, ids.bedroom4], [ids.principalDoor, ids.principal]] as const
  const doors = bedroomEntries.map(([id, roomId]) => {
    const o = door(id)
    const host = wall(o.hostWallId)
    if (o.hostWallId !== ids.wall || host.from[1] !== host.to[1] || host.from[0] >= host.to[0]) {
      throw new Error(`The walk study requires a forward eastbound corridor host for ${id}`)
    }
    const room = floor.rooms.find(r => r.id === roomId)
    if (!room) throw new Error(`Missing receiving room ${roomId}`)
    const lo = o.centreMm - o.widthMm / 2
    const hi = o.centreMm + o.widthMm / 2
    const fittedSide = fitting.frameEachMm + fitting.leafGapEachMm
    const arc = o.widthMm - 2 * fittedSide
    const half = fitting.leafThicknessMm / 2
    const highHinge = o.operation.hinge === 'high'
    const datum = host.from[1]
    const swingSign = o.operation.swing === 'left' ? 1 : -1
    const sideY = datum + swingSign * (depth(o.hostWallId) / 2 + 1)
    const inward = room.boxes.some(b => lo >= b.x && hi <= b.x + b.width && sideY >= b.y && sideY <= b.y + b.depth)
    const hinge = highHinge ? hi - fittedSide : lo + fittedSide
    // Entire quarter-turn leaf capsule lies within this conservative rectangle.
    const sweep: Rect = [highHinge ? hinge - arc - half : hinge - half,
      swingSign === 1 ? datum - half : datum - arc - half, arc + 2 * half, arc + 2 * half]
    const relevant = occupation.floorSolidsXYWHMm.FIRST.filter(s => !s.id.startsWith(`${id}/`))
    const hostDepth = depth(o.hostWallId)
    const roughAperture: Rect = [lo, datum - hostDepth / 2, o.widthMm, hostDepth]
    const roughApertureObstructions = [...new Set(relevant.filter(s => overlaps(roughAperture, s.rect)).map(s => s.id))]
    const sweepConflicts = relevant.filter(s => overlaps(sweep, s.rect)).map(s => s.id)
    const parked = occupation.floorSolidsXYWHMm.FIRST.find(s => s.id === `${id}/open/leaf-0`)
    if (!parked) throw new Error(`No parked-leaf proxy for ${id}`)
    const parkedConflicts = relevant.filter(s => overlaps(parked.rect, s.rect)).map(s => s.id)
    return { id, roughIntervalMm: [lo, hi], fittedClearMm: o.widthMm - 2 * fitting.frameEachMm - fitting.leafThicknessMm,
      inward, roughApertureObstructions, sweepBoundingBoxMm: sweep, sweepConflicts, parkedBoxMm: parked.rect, parkedConflicts }
  })
  const turnWidths = [courtWest - westFace, eastFace - courtEast]
  const minimumHallMm = Math.min(hallNorth - courtNorth, ...turnWidths)
  const allowanceMm = 50
  const targetMm = 900
  const masonrySensitivity = [170, 194, 245].map(finishedDepthMm => {
    const retainedAxisHallMm = hallY - finishedDepthMm / 2 - courtNorth
    const retainedAxisEastFace = eastCapX - finishedDepthMm / 2
    const retainedAxisEastJambGapMm = retainedAxisEastFace - doors[1].roughIntervalMm[1]
    return { finishedDepthMm, retainedAxisHallMm, afterAllowanceMm: retainedAxisHallMm - allowanceMm,
      minimumNorthShiftForTargetMm: Math.max(0, targetMm + allowanceMm - retainedAxisHallMm),
      northShiftToPreserveHallFaceMm: (finishedDepthMm - depth(ids.wall)) / 2,
      retainedAxisEastTurnAfterAllowanceMm: retainedAxisEastFace - courtEast - allowanceMm,
      retainedAxisEastJambGapMm,
      minimumEastCapShiftForRoughOpeningMm: Math.max(0, -retainedAxisEastJambGapMm),
      eastShiftToPreserveJambGapMm: eastFace - retainedAxisEastFace,
    }
  })
  return {
    schema: 'north-corridor-plan-study/1',
    planDigest: prepareCurrentDesignCompile(design).source.planDigest,
    hall: { courtNorthMm: courtNorth, hallNorthMm: hallNorth, turnWidthsMm: turnWidths, minimumHallMm, afterAllowanceMm: minimumHallMm - allowanceMm,
      allowanceMm, targetMm, masonrySensitivity, eastRoughJambToCapMm: eastFace - doors[1].roughIntervalMm[1] },
    doors,
    routes: occupation.routes.map(r => ({ id: r.id, pathMm: routes.find(x => x.id === r.id)!.pointsXYMm, body: r.body })),
    withheld: ['selected-masonry-build-up', 'installed-door-hardware', 'stair-connection-and-guarding',
      'carry-and-loading', 'service-clearance', 'structural-support-and-restraint'],
  }
}

function renderPlan(design: DesignSnapshot, result: Awaited<ReturnType<typeof inspectNorthCorridorPlan>>) {
  const scaleDenominator = 50
  const scene = prepareCurrentDesignCompile(design).plans({ scaleDenominator }).plans.FIRST
  const { widthMm, depthMm, court } = design.envelope
  const margin = (scene.widthMm - widthMm / scaleDenominator) / 2
  const p = createPlanPaperProjection({ scaleDenominator, modelBounds: { x: 0, y: 0, width: widthMm, height: depthMm },
    paperOrigin: { x: margin, y: margin } })
  const label = (id: string, xy: XY, value: string, role: 'label' | 'note' | 'marker' = 'label'): DrawingPrimitiveV2 => ({
    kind: 'text', id, ...p.point(...xy), value, role, anchor: 'middle',
  })
  const lines = (id: string, points: readonly XY[]): DrawingPrimitiveV2[] => points.slice(1).map((to, i) => ({
    kind: 'line', id: `${id}-${i}`, a: p.point(...points[i]), b: p.point(...to), role: 'secondary', dash: 'provisional',
  }))
  const labelDoor = (door: typeof result.doors[number], y: number) => label(`${door.id}-dimension`,
    [(door.roughIntervalMm[0] + door.roughIntervalMm[1]) / 2, y],
    `${(door.roughIntervalMm[1] - door.roughIntervalMm[0]).toLocaleString('en-GB')} rough / ${door.fittedClearMm} clear proxy`, 'note')
  const annotated: DrawingPrimitiveV2[] = [
    ...Object.entries(trialBeds).map(([id, b]): DrawingPrimitiveV2 => (
      { kind: 'rect', id: `${id}-bed-proxy`, ...p.rect({ ...b, height: b.depth }), stroke: 'secondary', fill: 'faint' })),
    ...result.routes.flatMap(r => lines(r.id, r.pathMm)),
    ...result.doors.map(({ id, parkedBoxMm: [x, y, width, height] }): DrawingPrimitiveV2 =>
      ({ kind: 'rect', id: `${id}-parked`, ...p.rect({ x, y, width, height }), fill: 'context' })),
    label('title', [6000, 12650], 'First floor · north corridor', 'marker'),
    label('north', [11600, 12500], 'N ↑', 'marker'),
    label('bedroom4', [3650, 10950], 'Bedroom 4'),
    label('principal', [10100, 10950], 'Principal'),
    label('en-suite', [10800, 7600], 'En suite'),
    label('hall', [6000, 8975], `North corridor · ${result.hall.minimumHallMm} mm modeled`, 'note'),
    label('court', [court.x + court.width / 2, court.y + court.depth / 2], 'Courtyard'),
    { kind: 'rect', id: 'entrance-void', ...p.rect({ ...entryVoid, height: entryVoid.depth }),
      stroke: 'secondary', dash: 'overhead', fill: 'none' },
    label('entrance-void-label', [entryVoid.x + entryVoid.width / 2, entryVoid.y + entryVoid.depth / 2], 'Open to hall', 'note'),
    label('stair-connection-held', [1860, 7500], 'Stair opening withheld', 'note'),
    ...result.doors.map(door => labelDoor(door, 10450)),
    label('bedroom2', [2500, 1800], 'Bedroom 2'),
    label('bedroom3', [10500, 1800], 'Bedroom 3'),
    label('family-bath', [10900, 5900], 'Family bath'),
    label('body-route-legend', [6000, -275], 'Dashes trace a 600 mm body in the held-open trial states.', 'note'),
    label('scope', [6000, -650], 'Geometric candidate. Installed doors, masonry support and stair connection remain open.', 'note'),
  ]
  return renderDrawingSceneV2SvgWithTokens({ ...scene, viewId: 'HAD-NORTH-CORRIDOR-PLAN',
    title: 'First floor · north corridor', description: 'Source-owned north corridor plan and 600 mm body witnesses. Nominal wall and door reservations.',
    primitives: [...scene.primitives, ...annotated] },
  { ...PUBLICATION_DRAWING_TOKENS, textMm: { label: 3.4, note: 2.65, marker: 4.8 } })
}

async function main() {
  const design = createNorthCorridorCandidate()
  const result = await inspectNorthCorridorPlan(design)
  assert.equal(result.hall.minimumHallMm, 975)
  assert.deepEqual(result.doors.map(door => [door.fittedClearMm, door.inward, door.roughApertureObstructions,
    door.sweepConflicts, door.parkedConflicts]), [[924, true, [], [], []], [924, true, [], [], []]])
  assert(result.routes.every(r => r.body.pass), JSON.stringify(result.routes))
  const arg = process.argv[2]
  if (arg === '--design') process.stdout.write(JSON.stringify(design) + '\n')
  else if (arg === '--result') process.stdout.write(JSON.stringify(result, null, 2) + '\n')
  else if (arg === '--write' || arg === '--check') {
    const outputs = { 'plan.svg': renderPlan(design, result), 'result.json': JSON.stringify(result, null, 2) + '\n' }
    for (const [name, content] of Object.entries(outputs)) {
      const output = new URL(name, import.meta.url)
      if (arg === '--write') writeFileSync(output, content)
      else assert.equal(readFileSync(output, 'utf8'), content, `Stale ${name}`)
    }
  } else throw new Error('Expected --design, --result, --write or --check')
}

if (import.meta.main) await main()
