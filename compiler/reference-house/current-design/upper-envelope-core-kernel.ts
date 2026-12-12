/** Source-derived stock addition, not a located wall-height or resistance proof. */
export type EnvelopeSide = 'outer-south' | 'outer-north' | 'outer-west' | 'outer-east'
  | 'court-south' | 'court-north' | 'court-west' | 'court-east'
type XY = readonly [number, number]
export interface EnvelopeCoreChoice { readonly schema: 'str-upper-envelope-core-choice/1'; readonly maximumSliceMm: number }
export interface EnvelopeArch { readonly id: string; readonly wall: string; readonly centre: number; readonly width: number; readonly sill: number; readonly spring: number; readonly head: number }
export interface EnvelopePort { readonly id: string; readonly wall: string; readonly alongMm: number; readonly localZMm: number; readonly radiusMm: number }
export interface EnvelopeCoreSource {
  readonly outerAxesXYXYMm: readonly number[]; readonly courtAxesXYXYMm: readonly number[]; readonly coreWidthMm: number
  readonly firstArches: readonly EnvelopeArch[]; readonly firstPorts: readonly EnvelopePort[]
}
export interface EnvelopeCorePiece {
  readonly id: string; readonly wallId: EnvelopeSide; readonly alongAxis: number; readonly rectXYXYMm: readonly number[]
  readonly permanentKn: number; readonly atXYMm: XY; readonly profileDeviationKnMm: number
}
const EPS = 1e-7
const finite = (a: readonly number[], n: number) => a.length === n && a.every(Number.isFinite)
const ordered = (values: readonly number[], lo: number, hi: number) => [...values, lo, hi].filter(v => v >= lo && v <= hi).sort((a, b) => a - b)
  .filter((v, i, a) => !i || v - a[i - 1] > EPS)
const rect = (r: readonly number[]) => finite(r, 4) && r[0] < r[2] && r[1] < r[3]
export function admitEnvelopeCoreChoice(input: unknown): EnvelopeCoreChoice | null {
  if (input === null) return null
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected explicit envelope core-stock choice or null')
  const v = input as Record<string, unknown>
  if (Object.keys(v).sort().join(',') !== 'maximumSliceMm,schema' || v.schema !== 'str-upper-envelope-core-choice/1'
    || typeof v.maximumSliceMm !== 'number' || !Number.isFinite(v.maximumSliceMm) || v.maximumSliceMm < 1 || v.maximumSliceMm > 200) {
    throw new TypeError('Unsupported envelope core-stock choice; numerical slice must be 1–200 mm')
  }
  return structuredClone(v) as unknown as EnvelopeCoreChoice
}
type Shape = { id: string; centre: number; half: number; radius: number; constant: number; multiplier: number }
/** Shared segmental-arch circle; local levels remain on the source storey datum. */
export function upperEnvelopeArchCircle(a: Pick<EnvelopeArch, 'width' | 'spring' | 'head'>) {
  const rise=a.head-a.spring,half=a.width/2
  if (![a.width,a.spring,a.head].every(Number.isFinite)||half<=0||rise<=0||rise>half) throw new TypeError('Unsupported source segmental arch circle')
  const radius=(half**2+rise**2)/(2*rise)
  return {radius,centreZ:a.spring-(radius-rise)}
}
/** Exact zeroth/first along-axis moments of an admitted circular clear profile. */
function clearMoments(shape: Shape, from: number, to: number) {
  const lo = Math.max(from - shape.centre, -shape.half), hi = Math.min(to - shape.centre, shape.half)
  if (hi <= lo) return [0, 0] as const
  const primitive = (u: number) => {
    const root = Math.sqrt(Math.max(0, shape.radius ** 2 - u ** 2))
    const circle = (u * root + shape.radius ** 2 * Math.asin(Math.max(-1, Math.min(1, u / shape.radius)))) / 2
    const area = shape.constant * u + shape.multiplier * circle
    const localFirst = shape.constant * u ** 2 / 2 - shape.multiplier * root ** 3 / 3
    return [area, shape.centre * area + localFirst]
  }
  const a = primitive(lo), b = primitive(hi)
  return [b[0] - a[0], b[1] - a[1]] as const
}

/** Horizontal bands own complete corner blocks; vertical bands stop between them.
 * Existing INTERNAL gross cores own intersections. Only the new additions lose that stock. */
export function calculateUpperEnvelopeCore(source: EnvelopeCoreSource,
  internal: readonly { readonly id: string; readonly a: XY; readonly b: XY; readonly core: readonly number[] }[],
  heightBudgetMm: number, weightKnM3: number, choice: EnvelopeCoreChoice,
  splits: { readonly x: readonly number[]; readonly y: readonly number[] } = { x: [], y: [] }) {
  admitEnvelopeCoreChoice(choice)
  const t = source.coreWidthMm
  if (!rect(source.outerAxesXYXYMm) || !rect(source.courtAxesXYXYMm) || !Number.isFinite(t) || t <= 0
    || !Number.isFinite(heightBudgetMm) || heightBudgetMm <= 0 || !Number.isFinite(weightKnM3) || weightKnM3 <= 0
    || [...splits.x, ...splits.y].some(v => !Number.isFinite(v))) throw new TypeError('Invalid envelope core-stock source or budget')
  const o = source.outerAxesXYXYMm, c = source.courtAxesXYXYMm
  if (c[0] - t / 2 <= o[0] + t / 2 || c[1] - t / 2 <= o[1] + t / 2
    || c[2] + t / 2 >= o[2] - t / 2 || c[3] + t / 2 >= o[3] - t / 2) throw new TypeError('Envelope core rings overlap or invert')
  const walls = ([['outer', o], ['court', c]] as const).flatMap(([prefix, r]) => [
    { id: `${prefix}-south` as EnvelopeSide, along: 0, rect: [r[0] - t / 2, r[1] - t / 2, r[2] + t / 2, r[1] + t / 2] },
    { id: `${prefix}-north` as EnvelopeSide, along: 0, rect: [r[0] - t / 2, r[3] - t / 2, r[2] + t / 2, r[3] + t / 2] },
    { id: `${prefix}-west` as EnvelopeSide, along: 1, rect: [r[0] - t / 2, r[1] + t / 2, r[0] + t / 2, r[3] - t / 2] },
    { id: `${prefix}-east` as EnvelopeSide, along: 1, rect: [r[2] - t / 2, r[1] + t / 2, r[2] + t / 2, r[3] - t / 2] },
  ])
  if (walls.some(w => !rect(w.rect))) throw new TypeError('Envelope core is wider than its source ring')
  const ids = new Set(walls.map(w => w.id))
  const seen = new Set<string>()
  for (const a of [...source.firstArches, ...source.firstPorts]) {
    if (!a.id || seen.has(a.id) || !ids.has(a.wall as EnvelopeSide)) throw new TypeError('Missing, duplicate or unknown envelope aperture')
    seen.add(a.id)
  }
  if (new Set(internal.map(w => w.id)).size !== internal.length) throw new TypeError('Duplicate internal core identity')
  const internalRects = internal.map(w => {
    if (!finite(w.a, 2) || !finite(w.b, 2) || !finite(w.core, 2) || w.core[0] >= w.core[1]
      || !((w.a[0] === w.b[0]) !== (w.a[1] === w.b[1]))) throw new TypeError(`Unsupported internal core ${w.id}`)
    const n = w.a[0] === w.b[0] ? 1 : 0, lo = Math.min(w.a[n], w.b[n]), hi = Math.max(w.a[n], w.b[n])
    return { id: w.id, rect: n === 0 ? [lo, w.core[0], hi, w.core[1]] : [w.core[0], lo, w.core[1], hi] }
  })
  const excluded = new Map<string, { wallId: EnvelopeSide; internalIds: string[]; areaMm2: number; atTimesAreaMm3: number[] }>()
  const results = walls.map(w => {
    const along = w.along, normal = 1 - along, lo = w.rect[along], hi = w.rect[along + 2]
    const arches = source.firstArches.filter(a => a.wall === w.id)
    const shapes: Shape[] = arches.map(a => {
      const half = a.width / 2, rise = a.head - a.spring
      if (![a.centre, a.width, a.sill, a.spring, a.head].every(Number.isFinite) || half <= 0 || rise <= 0 || rise > half
        || a.sill < 0 || a.sill >= a.spring || a.head > heightBudgetMm || a.centre - half < lo || a.centre + half > hi) {
        throw new TypeError(`Unsupported complete minor-segment FIRST aperture ${a.id}`)
      }
      const {radius} = upperEnvelopeArchCircle(a)
      return { id: a.id, centre: a.centre, half, radius, constant: a.spring - a.sill - (radius - rise), multiplier: 1 }
    })
    for (const a of arches) for (const b of arches) if (a.id < b.id && Math.abs(a.centre - b.centre) < (a.width + b.width) / 2 - EPS) {
      throw new TypeError('Overlapping FIRST arch profiles require an explicit union, not double relief')
    }
    const ports = source.firstPorts.filter(p => p.wall === w.id), containedPorts: string[] = []
    for (const p of ports) {
      if (![p.alongMm, p.localZMm, p.radiusMm].every(Number.isFinite) || p.radiusMm <= 0
        || p.localZMm - p.radiusMm < 0 || p.localZMm + p.radiusMm > heightBudgetMm
        || p.alongMm - p.radiusMm < lo || p.alongMm + p.radiusMm > hi) throw new TypeError(`Unsupported complete FIRST port ${p.id}`)
      const containing = arches.find(a => {
        const {radius,centreZ:zc}=upperEnvelopeArchCircle(a)
        const dx = p.alongMm - a.centre, dz = p.localZMm - zc
        if (Math.abs(dx) + p.radiusMm > a.width / 2 + EPS || p.localZMm - p.radiusMm < a.sill - EPS) return false
        // The jamb rectangle needs no comparison to the arch circle below the spring.
        if (p.localZMm + p.radiusMm <= a.spring) return true
        const centreDistance = Math.hypot(dx, dz)
        const furthestZ = centreDistance === 0 ? p.localZMm + p.radiusMm : p.localZMm + p.radiusMm * dz / centreDistance
        // If the furthest point is below the spring, the clipped disc's maximum
        // is on the spring chord, already contained by the jamb-width check.
        return furthestZ < a.spring || centreDistance + p.radiusMm <= radius + EPS
      })
      if (containing) { containedPorts.push(p.id); continue }
      if (arches.some(a => p.alongMm + p.radiusMm > a.centre - a.width / 2 && p.alongMm - p.radiusMm < a.centre + a.width / 2
        && p.localZMm + p.radiusMm > a.sill && p.localZMm - p.radiusMm < a.head)) throw new TypeError(`Unresolved port/arch union at ${p.id}`)
      for (const q of ports) if (q.id < p.id && Math.hypot(q.alongMm - p.alongMm, q.localZMm - p.localZMm) < q.radiusMm + p.radiusMm - EPS) {
        throw new TypeError('Overlapping FIRST ports require an explicit union')
      }
      shapes.push({ id: p.id, centre: p.alongMm, half: p.radiusMm, radius: p.radiusMm, constant: 0, multiplier: 2 })
    }
    const solid = (a: number, b: number) => {
      const holes = shapes.map(s => clearMoments(s, a, b))
      return { area: heightBudgetMm * (b - a) - holes.reduce((s, p) => s + p[0], 0),
        first: heightBudgetMm * (b * b - a * a) / 2 - holes.reduce((s, p) => s + p[1], 0) }
    }
    const baseCuts = ordered([...internalRects.flatMap(r => [r.rect[along], r.rect[along + 2]]),
      ...shapes.flatMap(s => [s.centre - s.half, s.centre + s.half]), ...(along === 0 ? splits.x : splits.y)], lo, hi)
    const cuts = baseCuts.flatMap((a, i) => i === baseCuts.length - 1 ? [a]
      : Array.from({ length: Math.ceil((baseCuts[i + 1] - a) / choice.maximumSliceMm) }, (_, j) => a + (baseCuts[i + 1] - a) * j / Math.ceil((baseCuts[i + 1] - a) / choice.maximumSliceMm)))
    const normalCuts = ordered([...internalRects.flatMap(r => [r.rect[normal], r.rect[normal + 2]]), ...(normal === 0 ? splits.x : splits.y)], w.rect[normal], w.rect[normal + 2])
    const pieces: EnvelopeCorePiece[] = []
    for (let i = 0; i < cuts.length - 1; i++) for (let j = 0; j < normalCuts.length - 1; j++) {
      const a = cuts[i], b = cuts[i + 1], na = normalCuts[j], nb = normalCuts[j + 1]
      const overlaps = internalRects.filter(r => (a + b) / 2 > r.rect[along] - EPS && (a + b) / 2 < r.rect[along + 2] + EPS
        && (na + nb) / 2 > r.rect[normal] - EPS && (na + nb) / 2 < r.rect[normal + 2] + EPS)
      const moments = solid(a, b)
      if (overlaps.length) {
        if (Math.abs(heightBudgetMm * (b - a) - moments.area) > 1e-4) throw new TypeError(`Internal core intersects FIRST clear aperture at ${w.id}`)
        const key = `${w.id}/${overlaps.map(r => r.id).sort().join('+')}`, area = (b - a) * (nb - na)
        const at: number[] = [0, 0]; at[along] = (a + b) / 2; at[normal] = (na + nb) / 2
        const row = excluded.get(key) ?? { wallId: w.id, internalIds: overlaps.map(r => r.id).sort(), areaMm2: 0, atTimesAreaMm3: [0, 0] }
        row.areaMm2 += area; for (let k = 0; k < 2; k++) row.atTimesAreaMm3[k] += area * at[k]
        excluded.set(key, row); continue
      }
      if (moments.area < -EPS) throw new Error('Negative core stock; aperture union is not admitted')
      if (moments.area <= EPS) continue
      const at: [number, number] = [0, 0]; at[along] = moments.first / moments.area; at[normal] = (na + nb) / 2
      const left = solid(a, at[along]), right = solid(at[along], b)
      const deviation = Math.max(0, at[along] * left.area - left.first + right.first - at[along] * right.area)
      const box = [...w.rect]; box[along] = a; box[along + 2] = b; box[normal] = na; box[normal + 2] = nb
      pieces.push({ id: `${w.id}/slice-${i}-${j}`, wallId: w.id, alongAxis: along, rectXYXYMm: box,
        permanentKn: moments.area * (nb - na) * weightKnM3 / 1e9, atXYMm: at,
        profileDeviationKnMm: deviation * (nb - na) * weightKnM3 / 1e9 })
    }
    const whole = solid(lo, hi), gross = (hi - lo) * t * heightBudgetMm * weightKnM3 / 1e9
    const net = pieces.reduce((s, p) => s + p.permanentKn, 0)
    const first = [0, 1].map(k => pieces.reduce((s, p) => s + p.permanentKn * p.atXYMm[k] / 1000, 0))
    return { id: w.id, alongAxis: along, rectXYXYMm: w.rect, grossPermanentKn: gross,
      beforeInternalOwnershipKn: whole.area * t * weightKnM3 / 1e9, permanentKn: net, permanentFirstMomentsKnm: first,
      atXYMm: first.map(v => v * 1000 / net) as [number, number], countedClearProfiles: shapes.map(p => p.id),
      portsAlreadyInsideWindowVoid: containedPorts, pieces }
  })
  const overlapDomains = [...excluded.values()].map(r => ({ ...r, permanentKn: r.areaMm2 * heightBudgetMm * weightKnM3 / 1e9,
    permanentFirstMomentsKnm: r.atTimesAreaMm3.map(v => v * heightBudgetMm * weightKnM3 / 1e12) }))
  const sum = (key: 'grossPermanentKn' | 'beforeInternalOwnershipKn' | 'permanentKn') => results.reduce((s, r) => s + r[key], 0)
  const balance = sum('beforeInternalOwnershipKn') - overlapDomains.reduce((s, r) => s + r.permanentKn, 0) - sum('permanentKn')
  if (Math.abs(balance) > 1e-7) throw new Error('Envelope core stock ownership does not conserve mass')
  return { schema: 'str-upper-envelope-core-stock/1' as const, heightBudgetMm, weightKnM3, choice,
    verticalBasis: 'Unlocated authored height budget shared with internal gross roots; no receiver bed, camber or wallhead is selected',
    cornerOwnership: 'South/north own full corner blocks; west/east span between their inner faces',
    internalOwnership: 'Existing internal gross cores retain all intersections; only the new envelope addition is reduced',
    walls: results, overlapDomains, inventory: { grossPermanentKn: sum('grossPermanentKn'),
      afterClearProfilesKn: sum('beforeInternalOwnershipKn'), internalOverlapKn: overlapDomains.reduce((s, r) => s + r.permanentKn, 0),
      addedPermanentKn: sum('permanentKn'), permanentFirstMomentsKnm: [0, 1].map(k => results.reduce((s, r) => s + r.permanentFirstMomentsKnm[k], 0)),
      forceResidualKn: balance }, actualVerticalGeometryAccepted: false as const, finishesAndHardwareIncluded: false as const,
    actualContactAndResistanceAccepted: false as const, completeHouseInventory: false as const }
}
