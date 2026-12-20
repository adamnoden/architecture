import { sha256SemanticFingerprint } from '../core/identity.js'
import { inspectResolvedHostedOpening } from './construction-bay/opening-inspection.js'
import { compileCurrentDesignBundle } from './current-design/compile.js'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { lookupDesignWall, type DesignSnapshot, type StoreyId, type StoreyObjectId } from './current-design/snapshot.js'

type Point = readonly [number, number]
type Interval = readonly [number, number]
type Axis = 0 | 1
type Storey = DesignSnapshot['storeys'][StoreyId]
type Room = Storey['rooms'][number]
type Sides = readonly [readonly Interval[], readonly Interval[]]

export interface PlanRequirements {
  readonly level: StoreyId
  readonly absent: readonly StoreyObjectId[]
  readonly roomInventory?: readonly StoreyObjectId[]
  readonly court?: DesignSnapshot['envelope']['court']
  readonly closedWalls: readonly {
    readonly wallId: StoreyObjectId
    readonly fromMm: Point
    readonly toMm: Point
    readonly allowedOpenings?: readonly StoreyObjectId[]
    readonly joins?: readonly { readonly end: 'from' | 'to'; readonly wallId: StoreyObjectId }[]
  }[]
  readonly roomThresholds: readonly { readonly roomId: StoreyObjectId; readonly doors: readonly {
    readonly openingId: StoreyObjectId
    readonly adjoiningRoomId: StoreyObjectId
  }[] }[]
}

const method = 'orthogonal-plan-requirements/1'
const overlap = (a: Interval, b: Interval) => Math.min(a[1], b[1]) > Math.max(a[0], b[0])
const ordered = (a: number, b: number): Interval => [Math.min(a, b), Math.max(a, b)]

function union(intervals: Interval[]): Interval[] {
  const result: Interval[] = []
  for (const item of intervals.sort((a, b) => a[0] - b[0])) {
    const previous = result.at(-1)
    if (previous && item[0] <= previous[1]) result[result.length - 1] = [previous[0], Math.max(previous[1], item[1])]
    else result.push(item)
  }
  return result
}

function roomSide(room: Room, axis: Axis, face: number, side: 'low' | 'high', aperture: Interval) {
  return union(room.boxes.flatMap(box => {
    const along = axis === 0 ? box.x : box.y
    const end = along + (axis === 0 ? box.width : box.depth)
    const startNormal = axis === 0 ? box.y : box.x
    const endNormal = startNormal + (axis === 0 ? box.depth : box.width)
    const touches = side === 'low' ? startNormal < face && endNormal >= face : startNormal <= face && endNormal > face
    return touches && overlap(aperture, [along, end])
      ? [[Math.max(along, aperture[0]), Math.min(end, aperture[1])] as Interval] : []
  }))
}

/** Remove portions where the same room occupies both sides of a door. */
function exclusiveIntervals(side: readonly Interval[], opposite: readonly Interval[]) {
  return side.flatMap(interval => {
    const cuts = [interval[0], ...opposite.flatMap(([lo, hi]) => [lo, hi]).filter(x => interval[0] < x && x < interval[1]), interval[1]].sort((a, b) => a - b)
    return cuts.slice(1).map((hi, index) => [cuts[index], hi] as Interval)
      .filter(part => part[0] < part[1] && !opposite.some(peer => overlap(part, peer)))
  })
}

function fullWidth(intervals: readonly Interval[], aperture: Interval) {
  return intervals.some(([lo, hi]) => lo === aperture[0] && hi === aperture[1])
}

function requirementReceipt<const T, const C extends string>(code: C, premises: unknown, result: T, satisfied: boolean) {
  return {
    code,
    state: satisfied ? 'satisfied' as const : 'withheld' as const,
    premisesDigest: sha256SemanticFingerprint({ method, code, premises }),
    resultDigest: sha256SemanticFingerprint(result),
    result,
  }
}

function validateRequirements(requirements: PlanRequirements) {
  if (requirements.level !== 'GROUND' && requirements.level !== 'FIRST') throw new TypeError('Plan requirements need a valid storey')
  if (!requirements.absent.length && !requirements.roomInventory && !requirements.court && !requirements.closedWalls.length && !requirements.roomThresholds.length) {
    throw new TypeError('Plan requirements need at least one geometric obligation')
  }
  const scoped = (id: string) => typeof id === 'string' && id.startsWith(`${requirements.level}/`) && /^[A-Za-z0-9_-]+$/.test(id.slice(requirements.level.length + 1))
  const unique = (ids: readonly string[]) => ids.every(scoped) && new Set(ids).size === ids.length
  const finitePoint = (point: Point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)
  if (!unique(requirements.absent) || !unique(requirements.roomInventory ?? [])
    || !unique(requirements.closedWalls.map(rule => rule.wallId)) || !unique(requirements.roomThresholds.map(rule => rule.roomId))) {
    throw new TypeError('Plan requirements need unique, storey-scoped object IDs')
  }
  if (requirements.court) {
    const { x, y, width, depth } = requirements.court
    if (![x, y, width, depth].every(Number.isFinite) || x < 0 || y < 0 || width <= 0 || depth <= 0) throw new TypeError('Expected finite court bounds')
  }
  for (const { wallId, fromMm, toMm, allowedOpenings, joins } of requirements.closedWalls) {
    if (!finitePoint(fromMm) || !finitePoint(toMm) || (fromMm[0] === toMm[0]) === (fromMm[1] === toMm[1])) {
      throw new TypeError('Closed wall requirements need a finite orthogonal segment')
    }
    if (!unique(allowedOpenings ?? []) || joins?.some(join => join.wallId === wallId || !scoped(join.wallId) || !['from', 'to'].includes(join.end))) {
      throw new TypeError('Closed wall requirements need valid openings and joining walls')
    }
  }
  for (const { roomId, doors } of requirements.roomThresholds) {
    if (!unique(doors.map(door => door.openingId)) || doors.some(door => door.adjoiningRoomId === roomId || !scoped(door.adjoiningRoomId))) {
      throw new TypeError('Threshold requirements need unique doors to distinct, storey-scoped rooms')
    }
  }
}

/** Check authored plan obligations against the same admitted snapshot as the ordinary drawing.
 * Wall spans use plan axes. Thresholds use the authored room reservations at the aperture faces.
 */
export async function compileCandidatePlanRequirements(input: unknown, requirements: PlanRequirements) {
  validateRequirements(requirements)
  const resolved = resolveCurrentDesign(input)
  const { design } = resolved
  if (design.source.state !== 'candidate') throw new TypeError('Plan requirements require an explicit candidate design')
  const bundle = await compileCurrentDesignBundle(design)
  const { level } = requirements
  const { openings, partitions, rooms } = design.storeys[level]
  const walls = new Map(partitions.map(wall => [wall.id, wall]))
  const roomMap = new Map(rooms.map(room => [room.id, room]))
  const ids = new Set([...openings, ...partitions, ...rooms].map(object => object.id))
  const compiledOpenings = openings.filter(opening => opening.kind === 'door').map(opening => {
    const ref = { level, openingId: opening.id, hostWallId: opening.hostWallId, bayId: 'PLAN-REQUIREMENTS' }
    const inspection = inspectResolvedHostedOpening(resolved, ref)
    const host = lookupDesignWall(design, level, opening.hostWallId)
    const axis: Axis = host.from[1] === host.to[1] ? 0 : 1
    const { x0, y0, x1, y1 } = inspection.model.cutout.rect
    const aperture: Interval = axis === 0 ? [x0, x1] : [y0, y1]
    const faces: Interval = axis === 0 ? [y0, y1] : [x0, x1]
    return { opening, host, axis, aperture, faces }
  })
  const absent = requirements.absent.map(objectId => {
    let present = ids.has(objectId)
    if (!present) {
      try { present = Boolean(lookupDesignWall(design, level, objectId)) } catch { /* Absent from envelope and partition hosts. */ }
    }
    const presence = { objectId, present }
    return requirementReceipt('object-absent', presence, presence, !presence.present)
  })
  const roomInventory = requirements.roomInventory ? (() => {
    const expected = [...requirements.roomInventory].sort()
    const actual = [...roomMap.keys()].sort()
    const unexpected = actual.filter(id => !expected.includes(id))
    const missing = expected.filter(id => !roomMap.has(id))
    return requirementReceipt('room-inventory', { expected, actual }, { unexpected, missing }, !(unexpected.length || missing.length))
  })() : null
  const court = requirements.court ? (() => {
    const expected = requirements.court
    const actual = design.envelope.court
    const same = actual.x === expected.x && actual.y === expected.y && actual.width === expected.width && actual.depth === expected.depth
    return requirementReceipt('court-bounds', { expected, actual }, { expected, actual }, same)
  })() : null
  const closedWalls = requirements.closedWalls.map(rule => {
    const wall = walls.get(rule.wallId)
    const axis: Axis = rule.fromMm[1] === rule.toMm[1] ? 0 : 1
    const normal = 1 - axis
    const required = ordered(rule.fromMm[axis], rule.toMm[axis])
    const actual = wall ? ordered(wall.from[axis], wall.to[axis]) : null
    const continuous = wall !== undefined && actual !== null && wall.from[normal] === rule.fromMm[normal]
      && wall.to[normal] === rule.toMm[normal] && actual[0] <= required[0] && actual[1] >= required[1]
    const breaks = openings.filter(opening => opening.hostWallId === rule.wallId && !rule.allowedOpenings?.includes(opening.id) && overlap(required,
      [opening.centreMm - opening.widthMm / 2, opening.centreMm + opening.widthMm / 2]))
    const joins = (rule.joins ?? []).map(join => {
      const peer = walls.get(join.wallId)
      const at = join.end === 'from' ? rule.fromMm : rule.toMm
      const reaches = ([0, 1] as const).every(i => peer && Math.min(peer.from[i], peer.to[i]) <= at[i] && at[i] <= Math.max(peer.from[i], peer.to[i]))
      return { ...join, peer: peer ?? null, reaches }
    })
    const missingJoinIds = joins.filter(join => !join.reaches).map(join => join.wallId)
    const status = !wall ? 'wall-absent' as const : !continuous ? 'span-not-covered' as const : breaks.length ? 'opening-in-span' as const
      : missingJoinIds.length ? 'join-not-established' as const : 'closed' as const
    return requirementReceipt('closed-wall-span', { rule, wall: wall ?? null, breaks, joins }, {
      wallId: rule.wallId, requiredSpanMm: required, status, apertureIds: breaks.map(opening => opening.id),
      ...(missingJoinIds.length ? { missingJoinIds } : {}),
    }, status === 'closed')
  })
  const roomThresholds = requirements.roomThresholds.map(rule => {
    const room = roomMap.get(rule.roomId)
    const faceCoverage = (target: Room, geometry: typeof compiledOpenings[number]): Sides => {
      const { aperture, axis, faces } = geometry
      return [roomSide(target, axis, faces[0], 'low', aperture), roomSide(target, axis, faces[1], 'high', aperture)]
    }
    const sides = (target: Room, geometry: typeof compiledOpenings[number]): Sides => {
      const [low, high] = faceCoverage(target, geometry)
      return [exclusiveIntervals(low, high), exclusiveIntervals(high, low)]
    }
    const observed = room ? compiledOpenings.flatMap(geometry => {
      const coverage = sides(room, geometry)
      return coverage.some(intervals => intervals.length) ? [{ geometry, coverage }] : []
    }) : []
    const expected = new Set(rule.doors.map(door => door.openingId))
    const unexpected = observed.filter(({ geometry }) => !expected.has(geometry.opening.id)).map(({ geometry }) => geometry.opening.id)
    const declared = rule.doors.map(door => {
      const found = observed.find(({ geometry }) => geometry.opening.id === door.openingId)
      const adjoiningRoom = roomMap.get(door.adjoiningRoomId)
      const adjoining = found && adjoiningRoom ? sides(adjoiningRoom, found.geometry) : null
      const aperture = found?.geometry.aperture ?? null
      const competingRooms = found ? rooms.filter(peer => peer.id !== rule.roomId && peer.id !== door.adjoiningRoomId
        && faceCoverage(peer, found.geometry).some(intervals => intervals.length)).map(peer => peer.id) : []
      const connects = found && adjoining && aperture && !competingRooms.length && (
        fullWidth(found.coverage[0], aperture) && fullWidth(adjoining[1], aperture)
        || fullWidth(found.coverage[1], aperture) && fullWidth(adjoining[0], aperture)
      )
      return {
        result: { ...door, apertureMm: aperture, state: connects ? 'matched' as const : 'missing-or-mismatched' as const,
          ...(competingRooms.length ? { competingRoomIds: competingRooms } : {}) },
        adjoining,
      }
    })
    return requirementReceipt('room-thresholds', { rule, roomBoxes: room?.boxes ?? null, observed,
      adjoining: declared.map(door => ({ coverage: door.adjoining, competing: door.result.competingRoomIds ?? [] })) }, {
      roomId: rule.roomId, roomPresent: room !== undefined, unexpectedDoorIds: unexpected, doors: declared.map(door => door.result),
    }, room !== undefined && !unexpected.length && declared.every(door => door.result.state === 'matched'))
  })
  const receipts = [...absent, ...(roomInventory ? [roomInventory] : []), ...(court ? [court] : []), ...closedWalls, ...roomThresholds]
  return {
    schema: 'current-plan-requirements-result/1' as const,
    method,
    source: bundle.source,
    level,
    plan: bundle.plans.plans[level],
    state: receipts.every(receipt => receipt.state === 'satisfied') ? 'geometry-satisfied' as const : 'withheld' as const,
    receipts,
    withheld: design.coverage,
  }
}
