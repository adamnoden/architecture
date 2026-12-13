import type { RingRoofSource } from '../georgian/roof-surfaces.js'
import { rectangleCoverage, roofMinusWalkingMinimum, type Rect, type XY } from './stair-route-geometry.js'

export interface LoftFinishedSection {
  readonly id: string
  readonly roof: {
    readonly id: string
    readonly coverageXYWHMm: readonly Rect[]
    readonly structureNormalMm: number
    readonly finishNormalMm: number
  }
  readonly setting: { readonly planMm: number; readonly verticalMm: number }
  readonly requiredSolidIds: readonly string[]
  readonly solids: readonly {
    readonly id: string
    readonly role: 'landing' | 'bearing' | 'ceiling'
    readonly xywhMm: Rect
    readonly bottomMm: number
    readonly topMm: number
  }[]
}

type WalkDomain = {
  readonly zone: string
  readonly region: Rect
  readonly z: (x: number, y: number) => number
  readonly lowerZ?: (x: number, y: number) => number
}

type Witness = { readonly zone: string; readonly objectId: string; readonly xyMm: XY; readonly clearanceMm: number }

const nonnegative = (value: number) => Number.isFinite(value) && value >= 0
const positive = (value: number) => nonnegative(value) && value > 0
const validRect = (value: Rect) => Array.isArray(value) && value.length === 4
  && value.every(Number.isFinite) && positive(value[2]) && positive(value[3])
const validId = (value: string) => typeof value === 'string' && value.trim().length > 0

export function validateLoftFinishedSection(input: LoftFinishedSection) {
  if (!input || !validId(input.id) || !input.roof || !validId(input.roof.id)
      || !Array.isArray(input.roof.coverageXYWHMm) || !input.roof.coverageXYWHMm.every(validRect)
      || !positive(input.roof.structureNormalMm) || !positive(input.roof.finishNormalMm)
      || !input.setting || !nonnegative(input.setting.planMm) || !nonnegative(input.setting.verticalMm)
      || !Array.isArray(input.requiredSolidIds) || !input.requiredSolidIds.every(validId)
      || !Array.isArray(input.solids) || !input.solids.every(s => s && validId(s.id) && validRect(s.xywhMm)
        && ['landing', 'bearing', 'ceiling'].includes(s.role)
        && Number.isFinite(s.bottomMm) && Number.isFinite(s.topMm) && s.bottomMm < s.topMm)) {
    throw new TypeError('Finished loft section requires finite roof, finish, setting and local solid geometry')
  }
  if (new Set([input.id, input.roof.id, ...input.solids.map(s => s.id)]).size !== input.solids.length + 2
      || new Set(input.requiredSolidIds).size !== input.requiredSolidIds.length
      || input.requiredSolidIds.some(id => id === input.id || id === input.roof.id)) {
    throw new TypeError('Finished loft section components require distinct source IDs')
  }
}

export function expandLoftWalkRegion([x, y, w, d]: Rect, allowance: number): Rect {
  return [x - allowance, y - allowance, w + 2 * allowance, d + 2 * allowance]
}

function contact(a: Rect, b: Rect): Rect | null {
  const x = Math.max(a[0], b[0]), y = Math.max(a[1], b[1])
  const w = Math.min(a[0] + a[2], b[0] + b[2]) - x
  const d = Math.min(a[1] + a[3], b[1] + b[3]) - y
  return w >= 0 && d >= 0 ? [x, y, w, d] : null
}

export function compileLoftFinishedSection(
  input: LoftFinishedSection | undefined, roof: RingRoofSource, requiredMm: number,
  domains: readonly WalkDomain[], routePass: boolean,
) {
  const incomplete = (reason: string) => ({
    state: 'unavailable' as const, requiredMm, minimum: null, reason,
  })
  if (!input) return incomplete('No finite finished roof, landing or bearing section is authored for this route.')
  if (!input.solids.some(s => s.role === 'bearing') || !input.solids.some(s => s.role === 'ceiling' || s.role === 'landing')) {
    return incomplete('The finished section is missing finite landing/ceiling or bearing geometry.')
  }
  const requiredSolids = input.solids.filter(s => input.requiredSolidIds.includes(s.id))
  if (requiredSolids.length && (!requiredSolids.some(s => s.role === 'bearing') || !requiredSolids.some(s => s.role !== 'bearing'))) {
    return incomplete('The authored component inventory is incomplete.')
  }
  const missing = input.requiredSolidIds.find(id => !input.solids.some(s => s.id === id))
  if (missing) return incomplete(`Missing finite component ${missing}.`)
  if (!requiredSolids.length) return incomplete('The authored component inventory is empty.')
  const uncovered = domains.find(d => !rectangleCoverage(d.region, input.roof.coverageXYWHMm))
  if (uncovered) return incomplete(`The finite finished roof does not cover ${uncovered.zone}.`)

  const buildDepth = (input.roof.structureNormalMm + input.roof.finishNormalMm)
    / Math.cos(roof.pitchDeg * Math.PI / 180)
  const finishedRoof = { ...roof, buildDepth }
  const loss = input.setting.verticalMm
  const roofChecks = domains.map(({ zone, region, z }): Witness => {
    const result = roofMinusWalkingMinimum(region, finishedRoof, z)
    return { zone, objectId: input.roof.id, xyMm: result.xyMm, clearanceMm: result.clearanceMm - loss }
  })
  const solidChecks = domains.flatMap(({ zone, region, z, lowerZ }) => input.solids.flatMap((solid): Witness[] => {
    const hit = contact(region, solid.xywhMm)
    if (!hit) return []
    const [x, y, w, d] = hit
    const footZ = lowerZ ?? z
    const near = footZ(x, y), far = footZ(x, y + d)
    // Ignore the occupied underside of a walking surface at or below foot level.
    if (solid.topMm <= Math.min(near, far)) return []
    // Clip to where the volume can still reach the pitch line. Within each
    // domain both vertical envelope limits are affine in station (Y).
    const limit = near !== far && solid.topMm < Math.max(near, far)
      ? y + d * (solid.topMm - near) / (far - near) : undefined
    const lo = limit !== undefined && near > far ? limit : y
    const hi = limit !== undefined && near < far ? limit : y + d
    const corners: XY[] = [[x, lo], [x + w, lo], [x, hi], [x + w, hi]]
    const high = corners.reduce((a, b) => z(...a) >= z(...b) ? a : b)
    return [{ zone, objectId: solid.id, xyMm: high, clearanceMm: solid.bottomMm - z(...high) - loss }]
  }))
  const minimum = [...roofChecks, ...solidChecks].reduce((a, b) => a.clearanceMm <= b.clearanceMm ? a : b)
  return {
    state: routePass && minimum.clearanceMm >= requiredMm ? 'trial-clear' as const : 'trial-conflict' as const,
    requiredMm, minimum, finishedRoof, setting: input.setting, componentChecks: solidChecks,
    sourceSectionId: input.id,
    assembly: 'declared-trial-geometry-installation-unbound' as const,
    reason: !routePass ? 'The source route has a separate plan, approach or represented envelope conflict.' : null,
  }
}
