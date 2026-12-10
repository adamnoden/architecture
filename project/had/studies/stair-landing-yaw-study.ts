import { compileStairRoute, type StairRouteGeometry } from '../../../compiler/reference-house/current-design/stair-route.js'
import { compileStairOccupation } from '../../../compiler/reference-house/current-design/assemblies/stair-route-occupation.js'

type XY = readonly [number, number]
type XYZ = readonly [number, number, number]
type Rect = readonly [number, number, number, number]
export type UpperLandingOneYawCase = Readonly<{
  schema: 'had-upper-landing-one-yaw-case/1'
  mode: 'landing-quarter-turn' | 'broad-doorway-probe'
  routeId: string
  openingId: string
  payloadXYZMm: XYZ
  pivotXYMm: XY
}>

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const pointRect = ([px, py]: XY, [x, y, w, h]: Rect) =>
  Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h))
const roomForDisk = ([px, py]: XY, [x, y, w, h]: Rect, radius: number) =>
  Math.min(px - x, x + w - px, py - y, y + h - py) - radius
const intersect = (a: Rect, b: Rect): XY => [
  Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]),
  Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]),
]

/** Bounded object-only study: one upright quarter-turn, after the nominal stair. */
export function prepareUpperLandingOneYawStudy(source: StairRouteGeometry) {
  const v = structuredClone(source)
  if (v.source.basis !== 'nominal' || v.loftOption) throw new TypeError('Expected a nominal ground-to-first stair study only')
  const native = compileStairRoute(v)
  const flat = native.section.flatDomains.find(domain => domain.id === 'top-arrival')
  const depth = native.arrivalReview.availableDepthMm
  if (!flat || depth === null || !native.arrivalReview.pass) throw new TypeError('A full native bounded upper arrival is required')
  const [x, y, w, h] = flat.xywhMm
  const topY = y + h, rail = v.occupation.stairRailProjectionMm
  const landing: Rect = [x, topY - depth, w, depth]
  const railReserved: Rect = [x, topY - depth, w - rail, depth]
  const solids = native.occupation.floorSolidsXYWHMm.FIRST
  const limits = { nominalPlanOnly: true, handlers: false, heightAssessed: false, wholeCarry3D: false,
    installedOrEngineeringAcceptance: false, adoption: false, loft: false } as const

  const leg = (id: string, pointsXYMm: readonly XY[], payloadXYZMm: XYZ, startsAtTop = false) => {
    const routes = [{ id, level: 'FIRST' as const, stairConnection: startsAtTop ? 'top-start' as const : 'none' as const, pointsXYMm }]
    return compileStairOccupation({ ...v, occupation: { ...v.occupation, payloadXYZMm, routes } }).routes[0].payloadPlan
  }

  return (q: UpperLandingOneYawCase) => {
    if (!q || Object.getPrototypeOf(q) !== Object.prototype
        || Object.keys(q).sort().join(',') !== 'mode,openingId,payloadXYZMm,pivotXYMm,routeId,schema'
        || q.schema !== 'had-upper-landing-one-yaw-case/1' || (q.mode !== 'landing-quarter-turn' && q.mode !== 'broad-doorway-probe')
        || !Array.isArray(q.payloadXYZMm) || q.payloadXYZMm.length !== 3 || q.payloadXYZMm.some(value => !finite(value) || value <= 0)
        || !Array.isArray(q.pivotXYMm) || q.pivotXYMm.length !== 2 || !q.pivotXYMm.every(finite)) throw new TypeError('Invalid explicit one-turn trial')
    const route = v.occupation.routes.find(r => r.id === q.routeId && r.level === 'FIRST' && r.stairConnection === 'top-start')
    const opening = v.openings.find(o => o.id === q.openingId && o.level === 'FIRST' && o.kind === 'door')
    const wall = opening && v.walls.find(item => item.id === opening.hostId)
    const leaves = opening ? solids.filter(s => s.id.startsWith(opening.id + '/open/leaf-')) : []
    if (!route || route.pointsXYMm.length !== 4 || !opening || !wall || wall.a[1] !== wall.b[1] || leaves.length !== 1) throw new TypeError('Expected unchanged axial native branch to one already-open horizontal-hosted door')
    const [top, bridge, approach, end] = route.pointsXYMm
    const hostY = wall.a[1]
    if (top[0] !== x + (w - rail) / 2 || top[1] !== topY || top[0] !== bridge[0]
        || bridge[1] !== approach[1] || approach[0] !== opening.centreMm || end[0] !== opening.centreMm
        || (approach[1] - hostY) * (end[1] - hostY) >= 0) throw new TypeError('Route does not join native landing and opposite sides of the named source doorway')
    const [wide, thin, vertical] = q.payloadXYZMm
    const [px, py] = q.pivotXYMm
    const context = { schema: 'had-upper-landing-one-yaw-result/1', sourceId: v.source.id, stairCaseId: v.id,
      input: q, landingXYWHMm: landing, railReservedXYWHMm: railReserved, flatSectionXYWHMm: flat.xywhMm, opening, limits } as const

    if (q.mode === 'broad-doorway-probe') {
      if (py !== hostY) throw new TypeError('Broad-side adverse probe must be at the authored host line')
      const rect: Rect = [px - wide / 2, py - thin / 2, wide, thin]
      const atOpening = leg('broad-doorway-probe', [bridge, [px, bridge[1]], q.pivotXYMm], q.payloadXYZMm)
      const overlap = intersect(rect, leaves[0].rect)
      const exactLeafOverlap = overlap.every(value => value > 0) ? { objectId: leaves[0].id, extentXYMm: overlap } : null
      return { ...context, status: exactLeafOverlap ? 'REJECTED_BY_EXACT_LEAF_OVERLAP' : 'NO_YAW_PROVED_AT_DOORWAY', atOpening, exactLeafOverlap } as const
    }

    if (px !== top[0] || py <= Math.min(topY, bridge[1]) || py >= Math.max(topY, bridge[1])) throw new TypeError('Turn pivot must be inside the native first axial leg')
    const radius = Math.hypot(wide / 2, thin / 2)
    const margin = {
      landingMm: roomForDisk(q.pivotXYMm, landing, radius),
      railReservedMm: roomForDisk(q.pivotXYMm, railReserved, radius),
      flatSectionMm: roomForDisk(q.pivotXYMm, flat.xywhMm, radius),
    }
    const nearest = solids.map(s => ({ objectId: s.id, reserveMm: pointRect(q.pivotXYMm, s.rect) - radius }))
      .sort((a, b) => a.reserveMm - b.reserveMm)[0]
    const before = leg('before-yaw', [top, q.pivotXYMm], q.payloadXYZMm, true)
    const after = leg('after-yaw', [q.pivotXYMm, bridge, approach, end], [thin, wide, vertical])
    const lateralLeafReserveMm = Math.max(opening.centreMm - thin / 2 - leaves[0].rect[0] - leaves[0].rect[2],
                                         leaves[0].rect[0] - opening.centreMm - thin / 2)
    const clear = before.pass && after.pass && Object.values(margin).every(value => value > 0) && nearest.reserveMm > 0
    return { ...context, status: clear ? 'CONTINUOUS_2D_OBJECT_ONLY' : 'NOT_PROVED', quarterTurnDeg: 90, radiusMm: radius,
      enclosureMargin: margin, nearestSolid: nearest, before, after, lateralLeafReserveMm } as const
  }
}
