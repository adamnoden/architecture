import { ringRoofHeightAtDistance, type RingRoofSource } from '../georgian/roof-surfaces.js'
import type { compileStairOccupation } from './assemblies/stair-route-occupation.js'
import type { StairRouteGeometry } from './stair-route.js'
import { axialSweep, inside, rectangleCoverage, rectangleIntersection, roofMinusWalkingMinimum, splitRectangle, type Rect, type XY } from './stair-route-geometry.js'
import { compileLoftFinishedSection, expandLoftWalkRegion, validateLoftFinishedSection, type LoftFinishedSection } from './loft-finished-section.js'

export interface LoftContinuityInput {
  readonly firstArrivalRouteId: string
  readonly deck: { readonly id: string; readonly rectanglesXYWHMm: readonly Rect[] }
  readonly standing: { readonly id: string; readonly xywhMm: Rect }
  readonly undersideReserveMm: number
  readonly railProjectionMm: number
  readonly roofPitchDeg?: number
  readonly guardHeightMm: number
  readonly guardIds: readonly string[]
  readonly finishedSection?: LoftFinishedSection
  readonly carrying: { readonly cartonId: string; readonly xyzMm: readonly [number, number, number]; readonly liftMm: number; readonly deposit?: { readonly centerXYMm: XY; readonly returnPointsXYMm: readonly XY[] } }
}
type LoftOption = NonNullable<StairRouteGeometry['loftOption']>
type Diagnostic = { code: string; objectId: string; message: string }
type Clearance = { zone: string; objectId: string; xyMm: XY; clearanceMm: number }
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const positive = (x: unknown): x is number => finite(x) && x > 0
const validPoint = (p: unknown): p is XY => Array.isArray(p) && p.length === 2 && p.every(finite)
const axial = (a: XY, b: XY) => (a[0] === b[0]) !== (a[1] === b[1])
const validRect = (r: unknown): r is Rect => Array.isArray(r) && r.length === 4 && r.every(finite) && r[2] > 0 && r[3] > 0
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(n, high))

export function admitLoftContinuity(v: StairRouteGeometry) {
  const q = v.loftOption!, c = q.continuity, s = q.stair
  const route = v.occupation.routes.find(r => r.id === c?.firstArrivalRouteId)
  if (!route || route.level !== 'FIRST' || route.stairConnection !== 'top-start'
      || route.pointsXYMm[0][0] !== route.pointsXYMm[1][0]) {
    throw new TypeError('Loft continuity requires a source FIRST arrival route with an axial bridge handoff')
  }
  if (!s?.id || ![s.flightWidthMm, s.goingMm, s.wellGapMm, s.landingDepthMm].every(positive)
      || !Array.isArray(s.originXYMm) || s.originXYMm.length !== 2 || !s.originXYMm.every(finite)
      || !Number.isInteger(s.risers) || s.risers < 4 || s.risers % 2 !== 0
      || s.landingDepthMm < s.flightWidthMm || !(v.levels.storageDeckMm > v.levels.upperCeilingMm)
      || !q.aperture?.id || !Array.isArray(q.aperture.rectanglesXYWHMm) || !q.aperture.rectanglesXYWHMm.every(validRect)) {
    throw new TypeError('Loft continuity requires a supported parallel return stair, ceiling aperture and deck datum')
  }
  if (!c?.deck?.id || !Array.isArray(c.deck.rectanglesXYWHMm) || !c.deck.rectanglesXYWHMm.length
      || !c.deck.rectanglesXYWHMm.every(validRect) || !c.standing?.id || !validRect(c.standing.xywhMm)
      || !positive(c.guardHeightMm) || !Array.isArray(c.guardIds) || !c.guardIds.length
      || c.guardIds.some(id => typeof id !== 'string' || !id.length) || new Set(c.guardIds).size !== c.guardIds.length
      || !positive(c.undersideReserveMm) || !finite(c.railProjectionMm) || c.railProjectionMm < 0 || c.railProjectionMm >= s.flightWidthMm
      || !c.carrying?.cartonId || !Array.isArray(c.carrying.xyzMm) || c.carrying.xyzMm.length !== 3
      || !c.carrying.xyzMm.every(positive) || !positive(c.carrying.liftMm)
      || (Object.hasOwn(c, 'roofPitchDeg') && (!positive(c.roofPitchDeg) || c.roofPitchDeg >= 90))) {
    throw new TypeError('Loft continuity requires explicit deck, standing area, rail, stair underside and carrying geometry')
  }
  const ids = [s.id, q.aperture.id, c.deck.id, c.standing.id, c.carrying.cartonId]
  if (ids.some(id => typeof id !== 'string' || !id.length) || new Set(ids).size !== ids.length
      || ids.some(id => [v.stair, v.aperture, ...v.obstructions, ...v.walls, ...v.openings].some(o => o.id === id))) {
    throw new TypeError('Loft continuity requires distinct stable object identities')
  }
  if (q.routePointsXYMm.slice(1).some((b, i) => !axial(q.routePointsXYMm[i], b))) {
    throw new TypeError('Loft gallery requires distinct, axial waypoints')
  }
  const deposit = c.carrying.deposit
  if (Object.hasOwn(c.carrying, 'deposit') && (!deposit || !validPoint(deposit.centerXYMm)
    || !Array.isArray(deposit.returnPointsXYMm) || deposit.returnPointsXYMm.length < 2
    || !deposit.returnPointsXYMm.every(validPoint) || deposit.returnPointsXYMm.slice(1).some((b, i) => !axial(deposit.returnPointsXYMm[i], b)))) {
    throw new TypeError('Loft deposit requires explicit, axial return geometry')
  }
  if (Object.hasOwn(c, 'finishedSection')) validateLoftFinishedSection(c.finishedSection!)
  return c
}

interface LowerRoute {
  cells: readonly { flight: number; xywhMm: Rect }[]
  landing: { id: string; xywhMm: Rect; zMm: number }
  pitchZ: (flight: number, y: number) => number
  occupation: ReturnType<typeof compileStairOccupation>
  lowerWalkingPass: boolean
}
/** Every open deck edge must meet an adjacent guard reserve or the stair throat. */
function perimeterCovered(deck: readonly Rect[], throat: Rect, guards: readonly Rect[]) {
  const boundaries = [...deck, throat, ...guards]
  return deck.flatMap(d => splitRectangle(d, boundaries)).every(([x, y, w, h]) => {
    const faces = [[0, -1, x, y + h / 2], [0, 1, x + w, y + h / 2],
      [1, -1, y, x + w / 2], [1, 1, y + h, x + w / 2]] as const
    return faces.every(([axis, direction, at, along]) =>
      boundaries.some(b => {
        const other = axis === 0 ? 1 : 0, lo = b[axis], hi = lo + b[axis + 2]
        return b[other] < along && along < b[other] + b[other + 2]
          && (direction === 1 ? lo <= at && at < hi : lo < at && at <= hi)
      }))
  })
}
function roofClearance(zone: string, r: Rect, roof: RingRoofSource, z: (x: number, y: number) => number): Clearance {
  return { zone, objectId: 'ring-roof-underside', ...roofMinusWalkingMinimum(r, roof, z) }
}
const least = (checks: readonly Clearance[]) => checks.reduce((a, b) => a.clearanceMm <= b.clearanceMm ? a : b)

export function compileLoftContinuity(v: StairRouteGeometry, lower: LowerRoute) {
  const q: LoftOption = v.loftOption!, c = q.continuity!, s = q.stair, [x, y] = s.originXYMm
  const first = v.levels.firstMm, loft = v.levels.storageDeckMm, ceiling = v.levels.upperCeilingMm
  const pitchDeg = c.roofPitchDeg ?? v.roof.pitchDeg
  const roof = { ...v.roof, eaves: v.roof.eaves + q.eavesRiseMm, pitchDeg,
    buildDepth: v.roof.buildDepth * Math.cos(v.roof.pitchDeg * Math.PI / 180) / Math.cos(pitchDeg * Math.PI / 180) }
  const halfRisers = s.risers / 2, rise = (loft - first) / s.risers, run = (halfRisers - 1) * s.goingMm
  const w = s.flightWidthMm, east = x + w + s.wellGapMm, north = y + run, rail = c.railProjectionMm
  const width = 2 * w + s.wellGapMm, westX = x + (w + rail) / 2, eastX = east + (w - rail) / 2
  const turnY = north + (s.landingDepthMm - rail) / 2, midZ = first + halfRisers * rise
  const launch: Rect = [x, y - w, w, w]
  const arrival: Rect = [east, y - q.upperArrivalDepthMm, w, q.upperArrivalDepthMm]
  const flights: readonly Rect[] = [[x, y, w, run], [east, y, w, run]]
  const clearFlights: readonly Rect[] = [[x + rail, y, w - rail, run], [east, y, w - rail, run]]
  const landing: Rect = [x, north, width, s.landingDepthMm]
  const clearLanding: Rect = [x + rail, north, width - 2 * rail, s.landingDepthMm - rail]
  const clearLaunch: Rect = [x + rail, launch[1], w - rail, launch[3]]
  const clearArrival: Rect = [east, arrival[1], w - rail, arrival[3]]
  const aperture = q.aperture.rectanglesXYWHMm, deck = c.deck.rectanglesXYWHMm
  const shellClear: Rect = [v.shell.envelopeMm, v.shell.envelopeMm, v.shell.sizeMm - 2 * v.shell.envelopeMm, v.shell.sizeMm - 2 * v.shell.envelopeMm]
  const inShell = (r: Rect) => rectangleCoverage(r, [shellClear])
    && !rectangleIntersection(r, v.shell.courtXYWHMm) && !rectangleIntersection(r, v.shell.entranceVoidXYWHMm)
  const pitchZ = (f: number, yy: number) => first + rise * (f === 0
    ? clamp(1 + (yy - y) / s.goingMm, 0, halfRisers)
    : halfRisers + clamp(1 + (north - yy) / s.goingMm, 0, halfRisers))
  const diagnostics: Diagnostic[] = []
  const check = (pass: boolean, code: string, objectId: string, message: string) => {
    if (!pass) diagnostics.push({ code, objectId, message })
    return pass
  }
  const sourceRoute = v.occupation.routes.find(r => r.id === c.firstArrivalRouteId)!
  const [lowerEnd, bridgePoint] = sourceRoute.pointsXYMm
  const bridgeY = bridgePoint[1], gallery = q.routePointsXYMm
  const existingApproachPass = lower.lowerWalkingPass && lower.occupation.routes.every(r => r.body.pass)
    && v.occupation.routes.some(r => r.level === 'GROUND' && r.stairConnection === 'bottom-end')
  check(existingApproachPass, 'LOFT_LOWER_ROUTE_CONFLICT', sourceRoute.id, 'The represented ground-to-first walking route and first-floor handoff do not establish the launch.')
  const firstFloorSolids = [
    ...lower.occupation.floorSolidsXYWHMm.FIRST,
    ...v.aperture.rectanglesXYWHMm.map(rect => ({ id: v.aperture.id, rect })),
  ]
  const guards = v.obstructions.filter(o => c.guardIds.includes(o.id) && o.role === 'guard')
  const guardPass = guards.length === c.guardIds.length && guards.every(o => o.bottomMm <= loft
    && o.topMm >= loft + c.guardHeightMm && inShell(o.xywhMm) && !deck.some(d => rectangleIntersection(d, o.xywhMm))
    && roofClearance(o.id, o.xywhMm, roof, () => o.topMm).clearanceMm >= 0)
    && perimeterCovered(deck, flights[1], guards.map(g => g.xywhMm))
  const shapeChecks = [
    check(guardPass, 'LOFT_DECK_GUARD_CONFLICT', c.deck.id, 'The open deck edges require continuous declared guard reserves outside the clear deck, with an open stair throat.'),
    check(turnY >= north + s.goingMm && clearLanding[3] > 0 && !!rectangleIntersection(clearLanding, landing),
      'LOFT_MIDLANDING_TRANSITION_CONFLICT', s.id, 'The depicted turn must adjoin both pitch transitions within a clear landing.'),
    check([launch, arrival, landing, ...flights, ...aperture, ...deck].every(inShell), 'LOFT_ROUTE_DOMAIN_CONFLICT', s.id, 'A declared stair, opening or deck leaves the interior roof ring.'),
    check(q.upperArrivalDepthMm >= w && rectangleCoverage(arrival, deck)
      && rectangleCoverage(c.standing.xywhMm, deck) && c.standing.xywhMm.slice(2).every(n => n >= v.screen.loftWidthMm)
      && !deck.some(d => aperture.some(a => rectangleIntersection(a, d))),
    'LOFT_DECK_OR_ARRIVAL_CONFLICT', c.deck.id, 'The authored deck must cover the full arrival and standing area without occupying the ceiling opening.'),
    check(gallery[0][0] === eastX && gallery[0][1] <= y && inside(arrival, ...gallery[0]),
      'LOFT_GALLERY_ANCHOR_CONFLICT', c.deck.id, 'The gallery must start on the upper arrival at the rail-clear stair axis.'),
  ]
  const flightSolids = lower.occupation.floorSolidsXYWHMm.FIRST.filter(o =>
    [...flights, landing].some((r, f) => {
      const hit = rectangleIntersection(r, o.rect)
      if (!hit) return false
      const bottom = f === 2 ? midZ : Math.min(pitchZ(f, hit[1]), pitchZ(f, hit[1] + hit[3]))
      return bottom - c.undersideReserveMm < ceiling
    }))
  const launchSolids = firstFloorSolids.filter(o => rectangleIntersection(o.rect, launch))
  if (rectangleIntersection(launch, v.shell.entranceVoidXYWHMm)) {
    check(false, 'LOFT_LAUNCH_CONFLICT', 'entrance-floor-void', 'The loft launch extends over the entrance void.')
  }
  for (const o of [...flightSolids, ...launchSolids]) {
    check(false, 'LOFT_FIRST_FLOOR_SOLID_CONFLICT', o.id, 'The loft stair or launch intersects a represented first-floor solid or void.')
  }
  const firstRooms = v.occupation.routes.filter(r => r.level === 'FIRST').flatMap(r => r.pointsXYMm.slice(1).flatMap((b, i) => {
    const a = r.pointsXYMm[i], body = v.occupation.personDiameterMm / 2
    const sweep = axialSweep(a, b, body, body)
    return [...flights, landing].flatMap((box, f) => {
      const hit = rectangleIntersection(sweep, box)
      if (!hit) return []
      // The incoming body straddles the lower stair nose in its own floor aperture.
      return splitRectangle(hit, v.aperture.rectanglesXYWHMm).flatMap(cell => {
        if (rectangleCoverage(cell, v.aperture.rectanglesXYWHMm)) return []
        const z = f === 2 ? midZ : Math.min(pitchZ(f, cell[1]), pitchZ(f, cell[1] + cell[3]))
        const clearanceMm = z - c.undersideReserveMm - first
        return clearanceMm < v.screen.walkingHeightMm ? [{ routeId: r.id, sweptXYWHMm: cell, clearanceMm }] : []
      })
    })
  }))
  for (const hit of firstRooms) check(false, 'LOFT_FIRST_ROOM_ROUTE_CONFLICT', hit.routeId, 'The new flight soffit obstructs an existing first-floor room approach.')

  const upperBodies = [...flights, landing]
  const apertureSupportPass = upperBodies.every((r, f) => splitRectangle(r, v.aperture.rectanglesXYWHMm).every(cell => {
    if (rectangleCoverage(cell, v.aperture.rectanglesXYWHMm)) return true
    const z = f === 2 ? midZ : Math.min(pitchZ(f, cell[1]), pitchZ(f, cell[1] + cell[3]))
    return z - c.undersideReserveMm >= first
  }))
  check(apertureSupportPass, 'LOFT_LOWER_APERTURE_CONFLICT', v.aperture.id, 'The new stair underside enters the represented first-floor package outside its aperture.')
  const lowerDomains = [
    ...lower.cells.map(f => ({ id: v.stair.id, xywhMm: f.xywhMm, z: (yy: number) => lower.pitchZ(f.flight, yy) })),
    { id: lower.landing.id, xywhMm: lower.landing.xywhMm, z: () => lower.landing.zMm },
  ]
  const stackedChecks = lowerDomains.flatMap(d => upperBodies.flatMap((r, f) => {
    const hit = rectangleIntersection(d.xywhMm, r)
    if (!hit) return []
    const clearanceMm = Math.min(...[hit[1], hit[1] + hit[3]].map(yy =>
      (f === 2 ? midZ : pitchZ(f, yy)) - c.undersideReserveMm - d.z(yy)))
    return [{ objectId: d.id, xywhMm: hit, clearanceMm }]
  }))
  const inadequateStack = stackedChecks.find(s => s.clearanceMm < v.screen.walkingHeightMm)
  check(!inadequateStack, 'LOFT_STACKED_SOFFIT_CONFLICT', inadequateStack?.objectId ?? s.id, 'The new stair underside intersects the existing lower stair walking envelope.')

  function headChecks(zone: string, region: Rect, z: (x: number, y: number) => number, ceilingRegion: Rect | null) {
    const checks = [roofClearance(zone, region, roof, z)]
    if (ceilingRegion) {
      for (const cell of splitRectangle(ceilingRegion, aperture)) {
        if (insideAny(aperture, [cell[0] + cell[2] / 2, cell[1] + cell[3] / 2])) continue
        const [x, y, w, d] = cell
        const corners: XY[] = [[x, y], [x + w, y], [x, y + d], [x + w, y + d]]
        checks.push(least(corners.map(xyMm => ({ zone, objectId: q.aperture.id, xyMm, clearanceMm: ceiling - z(...xyMm) }))))
      }
    }
    return checks
  }
  const insideAny = (boxes: readonly Rect[], p: XY) => boxes.some(b => inside(b, ...p))
  const walkFlightChecks = flights.flatMap((r, f) => headChecks(`flight-${f + 1}`, r, (_, yy) => pitchZ(f, yy), r))
  const walkStairChecks = [
    ...headChecks('first-floor-launch', launch, () => first, launch), ...walkFlightChecks,
    ...headChecks('midlanding', landing, () => midZ, landing),
  ]
  const arrivalCheck = roofClearance('loft-arrival', arrival, roof, () => loft)
  const galleryCheck = roofClearance('loft-standing', c.standing.xywhMm, roof, () => loft)
  const finishedTrace: { zone: string; region: Rect; z: (x: number, y: number) => number; lowerZ: (x: number, y: number) => number }[] = []

  const motions = (box: readonly [number, number, number], lift: number, carton: boolean) => {
    const halfX = box[0] / 2, halfY = box[1] / 2, topHeight = lift + box[2], yawRadius = Math.hypot(halfX, halfY)
    const start: XY = [lowerEnd[0], lowerEnd[1] - halfY], launchEnd: XY = [westX, y - Math.max(halfY, s.goingMm)]
    const firstHandoffXYMm: XY[] = [start, [start[0], bridgeY], [westX, bridgeY], launchEnd]
    const westTurn: XY = [westX, turnY], eastTurn: XY = [eastX, turnY]
    const paths = [
      ...firstHandoffXYMm.slice(1).map((b, i) => ({ zone: 'first-floor-handoff', a: firstHandoffXYMm[i], b, xy: [halfX, halfY] as XY, kind: 'first' as const, z: () => first })),
      { zone: 'west-flight', a: launchEnd, b: westTurn, xy: [halfX, halfY] as XY, kind: 'west' as const, z: (yy: number) => pitchZ(0, yy) },
      ...(carton ? [{ zone: 'west-quarter-turn', a: westTurn, b: westTurn, xy: [yawRadius, yawRadius] as XY, kind: 'landing' as const, z: () => midZ }] : []),
      { zone: 'midlanding-translation', a: westTurn, b: eastTurn, xy: (carton ? [halfY, halfX] : [halfX, halfY]) as XY, kind: 'landing' as const, z: () => midZ },
      ...(carton ? [{ zone: 'east-quarter-turn', a: eastTurn, b: eastTurn, xy: [yawRadius, yawRadius] as XY, kind: 'landing' as const, z: () => midZ }] : []),
      { zone: 'east-flight', a: eastTurn, b: gallery[0], xy: [halfX, halfY] as XY, kind: 'east' as const, z: (yy: number) => pitchZ(1, yy) },
      ...gallery.slice(1).map((b, i) => ({ zone: 'loft-gallery', a: gallery[i], b, xy: [halfX, halfY] as XY, kind: 'gallery' as const, z: () => loft })),
    ]
    const results = paths.map(p => {
      const [hx, hy] = p.xy, sweptXYWHMm = axialSweep(p.a, p.b, hx, hy)
      const lo = Math.min(p.a[1], p.b[1]), hi = Math.max(p.a[1], p.b[1])
      const zHigh = (yy: number) => Math.max(p.z(clamp(yy - hy, lo, hi)), p.z(clamp(yy + hy, lo, hi)))
      const zLow = (yy: number) => Math.min(p.z(clamp(yy - hy, lo, hi)), p.z(clamp(yy + hy, lo, hi)))
      const top = (_: number, yy: number) => zHigh(yy) + topHeight
      // Each max/min is monotone on this axial path. Split at its clamp kinks
      // before evaluating the exact roof/ceiling branch extrema.
      const limits = [lo, hi, y - s.goingMm, north, north + s.goingMm, y]
      const cuts = limits.flatMap(yy => [yy - hy, yy + hy])
      const roofParts = splitRectangle(sweptXYWHMm, cuts.map(yy => [sweptXYWHMm[0], yy, sweptXYWHMm[2], 0] as Rect))
      if (!carton && c.finishedSection) {
        const setting = c.finishedSection.setting.planMm
        const advanced = hy + setting
        const expanded = expandLoftWalkRegion(sweptXYWHMm, setting)
        const boundaries = limits.flatMap(yy => [yy - advanced, yy + advanced])
        const parts = splitRectangle(expanded, boundaries.map(yy => [expanded[0], yy, expanded[2], 0] as Rect))
        const heights = (yy: number) => [p.z(clamp(yy - advanced, lo, hi)), p.z(clamp(yy + advanced, lo, hi))]
        finishedTrace.push(...parts.map(region => ({ zone: p.zone, region,
          z: (_: number, yy: number) => Math.max(...heights(yy)),
          lowerZ: (_: number, yy: number) => Math.min(...heights(yy)),
        })))
      }
      const checks = roofParts.flatMap(r => headChecks(p.zone, r, top, p.kind === 'gallery' ? null : p.kind === 'east'
        ? rectangleIntersection(r, [east, y, w, run + s.landingDepthMm]) : r))
      const free = p.kind === 'west' ? [clearLaunch, clearFlights[0], clearLanding]
        : p.kind === 'east' ? [clearLanding, clearFlights[1], clearArrival, ...deck]
          : p.kind === 'landing' ? [clearLanding] : [...deck]
      const solidHits = p.kind === 'first' ? firstFloorSolids.filter(o => rectangleIntersection(o.rect, sweptXYWHMm)).map(o => o.id) : []
      const bodyHits = v.obstructions.filter(o => {
        const hit = rectangleIntersection(o.xywhMm, sweptXYWHMm)
        if (!hit) return false
        const ys = [hit[1], hit[1] + hit[3]]
        return o.topMm > Math.min(...ys.map(zLow)) + lift
          && o.bottomMm < Math.max(...ys.map(zHigh)) + topHeight
      }).map(o => o.id)
      const planPass = inShell(sweptXYWHMm) && !solidHits.length
        && (p.kind === 'first' || rectangleCoverage(sweptXYWHMm, free))
      const clearance = least(checks)
      return {
        zone: p.zone, fromXYMm: p.a, toXYMm: p.b, sweptXYWHMm, clearance, planPass,
        obstructionIds: [...solidHits, ...bodyHits], pass: planPass && !bodyHits.length && clearance.clearanceMm >= 0,
      }
    })
    const end = gallery.at(-1)!, standingPass = rectangleCoverage(axialSweep(end, end, halfX, halfY), [c.standing.xywhMm])
    const conservativeTreadReserveMm = lift - rise * halfY / s.goingMm
    return { firstHandoffXYMm, motions: results, standingPass, yawRadiusMm: carton ? yawRadius : null, conservativeTreadReserveMm,
      minimum: least(results.map(r => r.clearance)),
      pass: standingPass && results.every(r => r.pass) && (!carton || conservativeTreadReserveMm >= 0) }
  }
  const body = motions([q.routeBodyWidthMm, q.routeBodyWidthMm, v.screen.loftHeightMm], 0, false)
  const carton = motions(c.carrying.xyzMm, c.carrying.liftMm, true)
  const minimumFullWidth = least([...walkStairChecks, arrivalCheck, galleryCheck])
  const minimumWalking = least([minimumFullWidth, ...body.motions.map(m => ({ ...m.clearance, clearanceMm: m.clearance.clearanceMm + v.screen.loftHeightMm }))])
  check(minimumWalking.clearanceMm >= v.screen.loftHeightMm, 'LOFT_WALKING_HEADROOM_CONFLICT', minimumWalking.objectId,
    `The represented ${minimumWalking.zone} provides ${minimumWalking.clearanceMm} mm of walking clearance.`)
  for (const m of body.motions) {
    if (m.zone === 'first-floor-handoff') {
      for (const reservation of v.serviceReservations.filter(r => r.level !== 'GROUND')) {
        if (rectangleIntersection(m.sweptXYWHMm, reservation.xywhMm)) {
          check(false, 'LOFT_HANDOFF_SERVICE_HEIGHT_UNKNOWN', reservation.id, 'A source service reservation overlaps the handoff and has no declared vertical extent.')
        }
      }
    }
    if (!m.planPass) check(false, 'LOFT_WALKING_PLAN_CONFLICT', m.obstructionIds[0] ?? s.id, `The walking envelope leaves the represented clear route at ${m.zone}.`)
    for (const id of m.obstructionIds) check(false, 'LOFT_WALKING_BODY_CONFLICT', id, `The walking envelope intersects a represented body at ${m.zone}.`)
  }
  check(body.standingPass, 'LOFT_DESTINATION_CONFLICT', c.standing.id, 'The walking trace does not end fully within the declared standing area.')
  const walkingPass = shapeChecks.every(Boolean) && body.pass && !diagnostics.length
  const planSetting = c.finishedSection?.setting.planMm ?? 0
  const flightDomains = flights.flatMap((region, f) => {
    const expanded = expandLoftWalkRegion(region, planSetting)
    const direction = f === 0 ? 1 : -1
    const noses = Array.from({ length: halfRisers }, (_, i) => y + i * s.goingMm)
    const cuts = [...noses.map(yy => yy + direction * planSetting), y - direction * planSetting, north - direction * planSetting]
    return splitRectangle(expanded, cuts.map(yy => [expanded[0], yy, expanded[2], 0] as Rect)).map(cell => {
      const adverseTreadY = cell[1] + cell[3] / 2 - direction * planSetting
      const treadZ = first + Math.floor((pitchZ(f, adverseTreadY) - first) / rise + 1e-9) * rise
      return { zone: `flight-${f + 1}`, region: cell,
        z: (_: number, yy: number) => pitchZ(f, clamp(yy + direction * planSetting, y, north)), lowerZ: () => treadZ }
    })
  })
  const landingDomain = { zone: 'midlanding', region: expandLoftWalkRegion(landing, planSetting), z: () => midZ }
  const loftDomains = [
    { zone: 'loft-arrival', region: expandLoftWalkRegion(arrival, planSetting), z: () => loft },
    { zone: 'loft-standing', region: expandLoftWalkRegion(c.standing.xywhMm, planSetting), z: () => loft },
  ]
  const finishedDomains = [...flightDomains, landingDomain, ...loftDomains, ...finishedTrace]
  const finishedWalking = compileLoftFinishedSection(c.finishedSection, roof, v.screen.loftHeightMm,
    finishedDomains, walkingPass)
  for (const m of carton.motions) {
    if (!m.pass) check(false, 'LOFT_CARTON_MOTION_CONFLICT', m.obstructionIds[0] ?? (m.planPass ? m.clearance.objectId : m.zone === 'loft-gallery' ? c.deck.id : s.id), `The declared upright carton motion fails at ${m.zone}.`)
  }
  check(carton.standingPass && carton.conservativeTreadReserveMm >= 0, 'LOFT_CARTON_SUPPORT_CONFLICT', c.carrying.cartonId,
    'The carton fails the destination footprint or conservative lifted clearance above the treads.')
  const deposit = c.carrying.deposit ? reviewDeposit(c.carrying.deposit) : undefined
  if (deposit && !deposit.pass) {
    check(false, 'LOFT_CARTON_DEPOSIT_CONFLICT', deposit.obstructionIds[0] ?? c.carrying.cartonId,
      'The declared bare-carton set-down or independent walking return intersects a represented boundary.')
  }
  const carryingPass = walkingPass && carton.pass && (deposit?.pass ?? true)
  const carrying = { ...carton, state: c.finishedSection ? 'finished-section-carrying-unverified' as const
    : carryingPass ? 'represented-bare-carton-pass' as const : 'represented-bare-carton-conflict' as const,
    pass: !c.finishedSection && carryingPass, carton: c.carrying, ...(deposit ? { deposit } : {}),
    scope: 'Upright bare carton under the roof-envelope comparison, with axial translations, two quarter turns and lifted tread crossing. An authored set-down adds a loft yaw, roll, lowering and independent walking trace. Finished-section carrying, handlers, grip and operation remain unverified.' }

  function reviewDeposit(input: NonNullable<LoftContinuityInput['carrying']['deposit']>) {
    const [width, thickness, height] = c.carrying.xyzMm, lift = c.carrying.liftMm
    const end = gallery.at(-1)!, centre = input.centerXYMm, [cx, cy] = centre
    const yaw = Math.hypot(width / 2, thickness / 2), roll = Math.hypot(height / 2, thickness / 2)
    const centreZ = loft + lift + height / 2
    const footprint: Rect = [cx - height / 2, cy - width / 2, height, width]
    const parts = [
      { id: 'destination-quarter-turn', xywhMm: axialSweep(end, end, yaw, yaw), bottomMm: loft + lift, topMm: loft + lift + height },
      { id: 'destination-translation', xywhMm: axialSweep(end, centre, thickness / 2, width / 2), bottomMm: loft + lift, topMm: loft + lift + height },
      { id: 'destination-roll', xywhMm: axialSweep(centre, centre, roll, width / 2), bottomMm: centreZ - roll, topMm: centreZ + roll },
      { id: 'destination-lowering', xywhMm: footprint, bottomMm: loft, topMm: centreZ + thickness / 2 },
    ]
    const partResults = parts.map(p => {
      const obstructionIds = v.obstructions.filter(o => rectangleIntersection(o.xywhMm, p.xywhMm)
        && o.bottomMm < p.topMm && o.topMm > p.bottomMm).map(o => o.id)
      const clearance = roofClearance(p.id, p.xywhMm, roof, () => p.topMm)
      return { ...p, clearance, obstructionIds, pass: rectangleCoverage(p.xywhMm, [c.standing.xywhMm])
        && !obstructionIds.length && p.bottomMm >= loft && clearance.clearanceMm >= 0 }
    })
    const returnPoints = input.returnPointsXYMm, walker = q.routeBodyWidthMm / 2
    const returnMotions = returnPoints.slice(1).map((b, i) => {
      const sweptXYWHMm = axialSweep(returnPoints[i], b, walker, walker)
      const obstructionIds = [
        ...v.obstructions.filter(o => rectangleIntersection(o.xywhMm, sweptXYWHMm)
          && o.bottomMm < loft + v.screen.loftHeightMm && o.topMm > loft).map(o => o.id),
        ...(rectangleIntersection(footprint, sweptXYWHMm) ? [c.carrying.cartonId] : []),
      ]
      const clearance = roofClearance('independent-return', sweptXYWHMm, roof, () => loft)
      return { sweptXYWHMm, clearance, obstructionIds, pass: !obstructionIds.length && rectangleCoverage(sweptXYWHMm, deck)
        && clearance.clearanceMm >= v.screen.loftHeightMm }
    })
    const last = returnPoints.at(-1)!
    return { centerXYMm: centre, footprintXYWHMm: footprint, finalXYZMm: [height, width, thickness] as const,
      returnPointsXYMm: returnPoints, parts: partResults, returnMotions,
      minimumCartonReserve: least(partResults.map(p => p.clearance)), obstructionIds: [...partResults, ...returnMotions].flatMap(p => p.obstructionIds),
      pass: axial(end, centre) && rectangleCoverage(axialSweep(returnPoints[0], returnPoints[0], walker, walker), [c.standing.xywhMm])
        && last[0] === gallery[0][0] && last[1] === gallery[0][1] && partResults.every(p => p.pass) && returnMotions.every(m => m.pass) }
  }
  const plan = { firstHandoffXYMm: body.firstHandoffXYMm, galleryPointsXYMm: gallery, launchXYWHMm: launch, arrivalXYWHMm: arrival,
    flightXYWHMm: flights, midlandingXYWHMm: landing, aperture: q.aperture, deck: c.deck, standing: c.standing,
    railClearXYWHMm: [...clearFlights, clearLanding], guardIds: c.guardIds, obstructions: v.obstructions, firstRoomIntersections: firstRooms }
  const noses = Array.from({ length: s.risers }, (_, i) => {
    const f = i < halfRisers ? 0 : 1, a = i % halfRisers
    const yy = f === 0 ? y + a * s.goingMm : north - a * s.goingMm
    return { riser: i + 1, xyzMm: [f === 0 ? westX : eastX, yy, first + (i + 1) * rise] as const }
  })
  const section = { noses, roof, floorDatumsMm: [first, loft] as const, ceilingMm: ceiling, riseMm: rise, goingMm: s.goingMm,
    midlandingZMm: midZ, minimumWalking, finishedWalking, stackedChecks, flightChecks: walkFlightChecks }
  const screenSummary = { minimumStairHeadroomMm: least(walkStairChecks).clearanceMm,
    minimumArrivalHeadroomMm: arrivalCheck.clearanceMm, minimumGalleryHeadroomMm: galleryCheck.clearanceMm,
    minimumWholeRouteHeadroomMm: minimumWalking.clearanceMm,
    minimumEavesRiseForDeclaredRouteMm: Math.max(0, q.eavesRiseMm + v.screen.loftHeightMm
      - least([...walkStairChecks, arrivalCheck, galleryCheck].filter(c => c.objectId === 'ring-roof-underside')).clearanceMm),
    roofEnvelope: { eavesBeforeMm: v.roof.eaves, eavesAfterMm: roof.eaves,
      ridgeBeforeMm: ringRoofHeightAtDistance(v.roof, v.roof.ridgeInset), ridgeAfterMm: ringRoofHeightAtDistance(roof, roof.ridgeInset),
      addedGrossElevationAreaMm2: (4 * v.shell.sizeMm + 2 * (v.shell.courtXYWHMm[2] + v.shell.courtXYWHMm[3])) * q.eavesRiseMm },
    screen: walkingPass, stairSection: section, gallerySegments: body.motions.filter(m => m.zone === 'loft-gallery'),
    scope: 'Roof-envelope comparison for the parallel return stair, approach, deck and destination. The finished walking trial has a separate result. Installation, guarding, services, fire, use and adoption remain unresolved.' }
  return { plan, section, walking: { ...body, pass: walkingPass }, finishedWalking, carrying, diagnostics, screenSummary,
    unresolved: ['Finished rail and guard geometry', 'Aperture framing, connections and deck structure', 'Roof and eaves assembly', 'Vertical services', 'Fire strategy and loft use', 'Physical carrying by handlers', 'Design adoption'] }
}
