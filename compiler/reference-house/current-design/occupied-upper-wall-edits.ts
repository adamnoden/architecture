import type { SteelPrecastGeometry } from './steel-precast-kernel.js'

type XY = readonly [number, number]
export interface OccupiedUpperWallEdits {
  readonly schema: 'str-occupied-upper-wall-edits/1'
  readonly units: 'mm'
  readonly walls: readonly { readonly id: string; readonly fromMm: XY; readonly toMm: XY }[]
}
const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype
const exact = (v: unknown, keys: string[]): v is Record<string, unknown> => record(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k))
const xy = (v: unknown): v is XY => Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number' && Number.isFinite(x))
export function admitOccupiedUpperWallEdits(input: unknown): OccupiedUpperWallEdits {
  if (!exact(input, ['schema', 'units', 'walls']) || input.schema !== 'str-occupied-upper-wall-edits/1' || input.units !== 'mm' || !Array.isArray(input.walls)) {
    throw new TypeError('Expected versioned occupied upper-wall placements in mm')
  }
  const ids = new Set<string>()
  for (const w of input.walls) {
    if (!exact(w, ['id', 'fromMm', 'toMm']) || typeof w.id !== 'string' || !w.id.startsWith('FIRST/') || !w.id.slice(6).trim()
      || ids.has(w.id) || !xy(w.fromMm) || !xy(w.toMm)
      || !((w.fromMm[0] === w.toMm[0] && w.fromMm[1] < w.toMm[1]) || (w.fromMm[1] === w.toMm[1] && w.fromMm[0] < w.toMm[0]))) {
      throw new TypeError('Occupied upper-wall placements require unique FIRST IDs and increasing orthogonal endpoints')
    }
    ids.add(w.id)
  }
  return structuredClone(input) as unknown as OccupiedUpperWallEdits
}

/** Only upper-wall load placement changes. Ground supports, beams, openings,
 * rooms and junctions do not move or inherit acceptance from this candidate. */
export function applyOccupiedUpperWallEdits(g: SteelPrecastGeometry, input: unknown): SteelPrecastGeometry {
  const edits = admitOccupiedUpperWallEdits(input)
  if (!edits.walls.length) return g
  const source = new Map(g.upperWalls.map(w => [`FIRST/${w.id}`, w]))
  if (source.size !== g.upperWalls.length) throw new TypeError('Duplicate source occupied upper-wall IDs')
  const changed = new Map(edits.walls.map(e => {
    const old = source.get(e.id)
    if (!old) throw new TypeError(`Missing occupied upper wall ${e.id}`)
    const along = old.a[0] === old.b[0] ? 1 : 0, normal = 1 - along
    if (e.fromMm[normal] !== e.toMm[normal]) throw new TypeError(`Unsupported occupied wall rotation ${e.id}`)
    // Source wall endpoints can reach shell junctions beyond the inner floor
    // axes; edits may use that existing whole occupied-wall coordinate domain.
    const domain = [0, 1].map(n => [Math.min(g.floorEnvelopeXYXYMm[n], ...g.upperWalls.flatMap(w => [w.a[n], w.b[n]])),
      Math.max(g.floorEnvelopeXYXYMm[n + 2], ...g.upperWalls.flatMap(w => [w.a[n], w.b[n]]))])
    if ([e.fromMm, e.toMm].some(p => p.some((v, n) => v < domain[n][0] || v > domain[n][1]))) {
      throw new TypeError(`Occupied wall leaves the supported source domain ${e.id}`)
    }
    const shift = e.fromMm[normal] - old.a[normal]
    return [old.id, { ...old, a: e.fromMm, b: e.toMm, core: old.core.map(v => v + shift) }] as const
  }))
  return { ...g, upperWalls: g.upperWalls.map(w => changed.get(w.id) ?? w) }
}
