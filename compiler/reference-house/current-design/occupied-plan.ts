import type { DrawingPrimitiveV2, DrawingSceneV2 } from '../../publication-drawing-v2/model.js'
import type { SteelPrecastGeometry } from './steel-precast-kernel.js'

type XY = readonly [number, number]
type SourceWall = { id: string; a: XY; b: XY; structuralCore: readonly number[]; faceFinish?: readonly number[]; finishedFaces?: readonly number[]; holes?: readonly (readonly number[])[] }
type Opening = { id: string; wall: string; centre: number; width: number; kind: string }
export interface OccupiedPlanSource {
  shell: number; envelope: number; court: readonly number[]; stair: readonly number[]; void: readonly number[]
  groundWalls: readonly SourceWall[]; upperWalls: readonly SourceWall[]
  openings: { GROUND: readonly Opening[]; FIRST: readonly Opening[] }
  sections: { groundFFL: number; firstFFL: number }
}
const finite = (a: unknown, n: number): a is readonly number[] => Array.isArray(a) && a.length === n && a.every(Number.isFinite)

/** Project the already edited structural walls. Never replay an edit or import a nominal-plan receipt here. */
export function projectOccupiedPlan(source: OccupiedPlanSource, geometry: SteelPrecastGeometry,
  editedIds: readonly string[], steelFirstFflMm: number, occupiedBindingDigest: string) {
  if (![source.shell, source.envelope, source.sections.groundFFL, source.sections.firstFFL, steelFirstFflMm].every(Number.isFinite)
    || source.shell <= 0 || source.envelope <= 0 || [source.court, source.stair, source.void].some(r => !finite(r, 4) || r[2] <= 0 || r[3] <= 0)) throw new TypeError('Incomplete occupied plan source')
  const effective = new Map(geometry.upperWalls.map(w => [w.id, w]))
  if (effective.size !== geometry.upperWalls.length || effective.size !== source.upperWalls.length || source.upperWalls.some(w => !effective.has(w.id))) throw new TypeError('Occupied plan and structural upper-wall identities differ')
  const effectiveGround = new Map(geometry.floorSupportWalls.map(w => [w.id, w]))
  if (effectiveGround.size !== geometry.floorSupportWalls.length || effectiveGround.size !== source.groundWalls.length || source.groundWalls.some(w => !effectiveGround.has(w.id))) throw new TypeError('Occupied plan and structural ground-wall identities differ')
  const edited = new Set(editedIds)
  const levels = (['GROUND', 'FIRST'] as const).map(level => {
    const originals = level === 'FIRST' ? source.upperWalls : source.groundWalls
    const ids = new Set<string>()
    const walls = originals.map(original => {
      if (ids.has(original.id)) throw new TypeError(`Duplicate occupied wall ${level}/${original.id}`)
      ids.add(original.id)
      if (!finite(original.structuralCore, 2)) throw new TypeError(`Missing occupied core ${level}/${original.id}`)
      const sourceLayers = finite(original.finishedFaces, 2)
        ? [original.structuralCore[0] - original.finishedFaces[0], original.finishedFaces[1] - original.structuralCore[1]] : original.faceFinish
      const w = level === 'FIRST' ? effective.get(original.id)! : { ...effectiveGround.get(original.id)!, faceFinish: sourceLayers }

      if (!finite(w.a, 2) || !finite(w.b, 2) || !finite(w.core, 2) || !finite(w.faceFinish, 2)
        || w.core[0] >= w.core[1] || w.faceFinish.some(x => x < 0)
        || !((w.a[0] === w.b[0]) !== (w.a[1] === w.b[1]))) throw new TypeError(`Unsupported occupied wall ${level}/${original.id}`)
      const along = w.a[1] === w.b[1] ? 0 : 1, id = `${level}/${original.id}`
      const extent = [Math.min(w.a[along], w.b[along]), Math.max(w.a[along], w.b[along])]
      const apertures = (original.holes ?? []).map((interval, i) => {
        if (!finite(interval, 2) || interval[0] >= interval[1]) throw new TypeError(`Invalid aperture ${id}/${i}`)
        return { id: `${id}/aperture-${i}`, hostId: id, alongIntervalMm: [...interval],
          containedInHost: interval[0] >= extent[0] && interval[1] <= extent[1] }
      })
      const cuts = [...new Set([extent[0], extent[1], ...apertures.flatMap(a => a.alongIntervalMm.map(x => Math.min(extent[1], Math.max(extent[0], x))))])].sort((a, b) => a - b)
      const solidIntervalsMm = cuts.slice(0, -1).flatMap((from, i) => {
        const to = cuts[i + 1], mid = (from + to) / 2
        return apertures.some(a => mid >= a.alongIntervalMm[0] && mid <= a.alongIntervalMm[1]) ? [] : [[from, to]]
      })
      return { id, a: [...w.a], b: [...w.b], alongAxis: along, coreNormalBandMm: [...w.core],
        faceFinishMm: finite(original.faceFinish, 2) ? [...original.faceFinish] : null, surfaceBuildUpMm: [...w.faceFinish], finishedNormalBandMm: [w.core[0] - w.faceFinish[0], w.core[1] + w.faceFinish[1]],
        sourceCoreNormalBandMm: [...original.structuralCore], sourceGeometryChanged: JSON.stringify([w.a, w.b, w.core]) !== JSON.stringify([original.a, original.b, original.structuralCore]),
        apertures, solidIntervalsMm, edited: edited.has(id) }
    })
    const openingIds = new Set<string>()
    const openings = source.openings[level].map(o => {
      if (!o.id || openingIds.has(o.id) || !['outer-south', 'outer-north', 'outer-west', 'outer-east', 'court-south', 'court-north', 'court-west', 'court-east'].includes(o.wall)
        || ![o.centre, o.width].every(Number.isFinite) || o.width <= 0) throw new TypeError(`Unsupported occupied envelope aperture ${level}/${o.id}`)
      openingIds.add(o.id)
      return { id: `${level}/${o.id}`, wall: o.wall, centre: o.centre, width: o.width, kind: o.kind }
    })
    return { level, walls, envelopeOpenings: openings }
  })
  const diagnostics = levels.flatMap(l => l.walls.flatMap(w => w.apertures.filter(a => w.edited && !a.containedInHost).map(a => ({
    code: 'OCCUPIED_APERTURE_OUTSIDE_EDITED_HOST', objectId: w.id, interfaceId: a.id,
    message: `${a.id} extends beyond its edited host. Aperture coordinates are retained; its room, door and junction arrangement needs redesign.` }))))
  return { schema: 'occupied-wall-plan/1' as const, units: 'mm' as const, occupiedBindingDigest,
    shellMm: source.shell, envelopeReservationMm: source.envelope, courtXYWHMm: [...source.court],
    stairReservationXYWHMm: [...source.stair], entranceVoidXYWHMm: [...source.void], levels,
    datums: { occupiedGroundFflMm: source.sections.groundFFL, occupiedFirstFflMm: source.sections.firstFFL,
      steelFirstFflMm, verticallyCoordinated: false as const }, diagnostics,
    aperturePlacementBasis: 'Authored absolute along-host intervals; normal translation follows the host. Apertures do not move along or resize with endpoints.',
    roomFitAndServicesRecomputed: false as const, architecturalAdoptionAccepted: false as const,
    structuralWallMassBasis: 'Gross internal wall line budget; drawn apertures do not deduct structural wall mass' }
}
export type OccupiedPlan = ReturnType<typeof projectOccupiedPlan>

/** Plain architectural XY comparison: no inherited furniture, service-route or door-operation verdict. */
export function drawOccupiedPlan(plan: OccupiedPlan, level: 'GROUND' | 'FIRST') {
  const scale = 1 / 75, originX = 16, originY = 184, point = (x: number, y: number) => ({ x: originX + x * scale, y: originY - y * scale })
  const text = (id: string, x: number, y: number, value: string): DrawingPrimitiveV2 => ({ kind: 'text', id, x, y, value, role: 'note' })
  const rect = (id: string, r: readonly number[], fill: 'none' | 'faint' | 'paper' = 'none'): DrawingPrimitiveV2 => ({
    kind: 'rect', id, ...point(r[0], r[3]), width: (r[2] - r[0]) * scale, height: (r[3] - r[1]) * scale, stroke: 'secondary', fill })
  const xyxy = (r: readonly number[]) => [r[0], r[1], r[0] + r[2], r[1] + r[3]]
  const row = plan.levels.find(l => l.level === level)!, e = plan.envelopeReservationMm, S = plan.shellMm, c = plan.courtXYWHMm
  const primitives: DrawingPrimitiveV2[] = [
    { kind: 'rect', id: 'paper-background', x: 0, y: 0, width: 210, height: 240, fill: 'paper' },
    text('title', 16, 12, `Occupied ${level} · actual wall placement`),
    text('scope', 16, 20, 'Source room / opening / stair reference. Edited room fit and vertical coordination held.'),
    rect('outer-envelope', [0, 0, S, S]), rect('inside-envelope', [e, e, S - e, S - e]),
    rect('court', xyxy(c)), rect('court-reservation', [c[0] - e, c[1] - e, c[0] + c[2] + e, c[1] + c[3] + e]),
    rect('stair-reservation', xyxy(plan.stairReservationXYWHMm)),
    ...(level === 'FIRST' ? [rect('entrance-void', xyxy(plan.entranceVoidXYWHMm))] : []),
  ]
  for (const wall of row.walls) {
    for (const [i, interval] of wall.solidIntervalsMm.entries()) {
      const r = wall.alongAxis === 0 ? [interval[0], wall.finishedNormalBandMm[0], interval[1], wall.finishedNormalBandMm[1]]
        : [wall.finishedNormalBandMm[0], interval[0], wall.finishedNormalBandMm[1], interval[1]]
      primitives.push(rect(`${wall.id}/finish-${i}`, r))
      const core = wall.alongAxis === 0 ? [interval[0], wall.coreNormalBandMm[0], interval[1], wall.coreNormalBandMm[1]]
        : [wall.coreNormalBandMm[0], interval[0], wall.coreNormalBandMm[1], interval[1]]
      primitives.push({ ...rect(`${wall.id}/core-${i}`, core, 'faint'), metadata: { objectId: wall.id } })
    }
    for (const aperture of wall.apertures) {
      const a = aperture.alongIntervalMm, n = (wall.coreNormalBandMm[0] + wall.coreNormalBandMm[1]) / 2
      primitives.push({ kind: 'line', id: aperture.id, a: wall.alongAxis === 0 ? point(a[0], n) : point(n, a[0]),
        b: wall.alongAxis === 0 ? point(a[1], n) : point(n, a[1]), role: 'secondary', dash: 'provisional',
        metadata: { hostId: wall.id, containedInHost: aperture.containedInHost } })
    }
  }
  for (const opening of row.envelopeOpenings) {
    const horizontal = opening.wall.endsWith('north') || opening.wall.endsWith('south'), outer = opening.wall.startsWith('outer')
    const n = outer ? opening.wall.endsWith('south') || opening.wall.endsWith('west') ? 0 : S
      : horizontal ? c[1] + (opening.wall.endsWith('north') ? c[3] : 0) : c[0] + (opening.wall.endsWith('east') ? c[2] : 0)
    const a = opening.centre - opening.width / 2, b = opening.centre + opening.width / 2
    primitives.push({ kind: 'line', id: opening.id, a: horizontal ? point(a, n) : point(n, a), b: horizontal ? point(b, n) : point(n, b),
      role: 'cut', metadata: { objectId: opening.id, hostId: opening.wall, apertureKind: opening.kind } })
  }
  const cp = point(c[0] + c[2] / 2 - 200, c[1] + c[3] / 2)
  primitives.push(text('court-label', cp.x, cp.y, 'COURT'), text('legend-1', 16, 199, 'Grey: partition cores. Outline: facing layers and envelope reservation.'),
    text('legend-2', 16, 205, 'Dashed: hosted apertures. Heavy exterior marks: source envelope apertures.'),
    text('legend-3', 16, 211, 'No furniture, door operation, service fit or envelope/core resistance accepted.'),
    text('datum', 16, 219, `Occupied first Z${plan.datums.occupiedFirstFflMm}; steel comparison Z${plan.datums.steelFirstFflMm} mm.`))
  const drawing: DrawingSceneV2 = { widthMm: 210, heightMm: 240, viewId: `OCCUPIED-${level}-WALL-PLAN`, title: `Occupied ${level} wall placement`,
    description: 'Same edited upper-wall geometry as the structural calculation; source apertures and fixed ground context, without inherited fit acceptance.',
    scaleDenominator: 75, sourceId: plan.occupiedBindingDigest, primitives }
  return { drawing, interaction: { schema: 'occupied-plan-interaction/1' as const, units: 'mm' as const,
    paperWidthMm: drawing.widthMm, paperHeightMm: drawing.heightMm, modelToPaper: { xScale: scale, yScale: -scale, xOffset: originX, yOffset: originY },
    viewBox: [12, 22, (S + 600) * scale, (S + 600) * scale] } }
}
