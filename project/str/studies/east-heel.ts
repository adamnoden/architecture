import assert from 'node:assert/strict'
import { ringRoofHeight, type RingRoofSource } from '../../../compiler/reference-house/georgian/roof-surfaces.js'

export type Arch = { id: string, centre: number, width: number, head: number, spring: number, radialRingTrial: number }
export function pier(arches: Arch[], south: number, north: number) {
  assert.ok(Number.isFinite(south) && north > south && Number.isFinite(north) && arches.length >= 2)
  const ends = arches.map(a => {
    const half = a.width / 2, rise = a.head - a.spring, ring = a.radialRingTrial
    assert.ok([half, rise, ring, a.centre].every(Number.isFinite) && half >= rise && rise > 0 && ring > 0)
    const radius = (half ** 2 + rise ** 2) / (2 * rise)
    const side = a.centre < (south + north) / 2 ? 'south' : 'north'
    const offset = side === 'south' ? south - a.centre : a.centre - north
    // Concentric segment with radial end cuts. Also screen the floor study's
    // more conservative exclusion of a full ring depth beyond each jamb.
    const jamb = offset - half
    return { id: a.id, side, jamb, radial: jamb - ring * half / radius, exclusion: jamb - ring }
  })
  const limit = (key: 'jamb' | 'radial' | 'exclusion') => {
    const control = ends.reduce((a, b) => a[key] <= b[key] ? a : b)
    const lo = Math.max(...ends.filter(e => e.side === 'south').map(e => south - e[key]))
    const hi = Math.min(...ends.filter(e => e.side === 'north').map(e => north + e[key]))
    assert.ok(Number.isFinite(lo) && Number.isFinite(hi), 'Unbounded pier')
    return { id: control.id, margin: control[key], lo, hi }
  }
  return { jamb: limit('jamb'), radial: limit('radial'), exclusion: limit('exclusion') }
}

export function section(roof: RingRoofSource, south: number, north: number, core: number, offset: number) {
  const outer = roof.shell, court = outer - roof.courtInset, ridge = outer - roof.ridgeInset
  // This domain keeps the nearest edge on the east throughout the rectangle.
  assert.ok(south >= roof.courtInset && north <= court && south < north)
  assert.ok(roof.ridgeInset * 2 === roof.courtInset && core > 0 && offset > 0 && core + offset < roof.ridgeInset)
  const y = (south + north) / 2
  const sample = (x: number) => {
    const weather = ringRoofHeight(roof, x, y)
    assert.equal(ringRoofHeight(roof, x, south), weather)
    assert.equal(ringRoofHeight(roof, x, north), weather)
    return { x, weather, raw: weather - roof.buildDepth }
  }
  const end = (face: number, sign: number) => [offset, offset + core / 2, offset + core].map(d => sample(face + sign * d))
  const left = end(court, 1), right = end(outer, -1)
  const samples = [...left, ...right]
  return { south, north, y, left, right, span: right[1].x - left[1].x, ridge: sample(ridge),
    minRaw: Math.min(...samples.map(p => p.raw)), maxRaw: Math.max(...samples.map(p => p.raw)),
    minWeather: Math.min(...samples.map(p => p.weather)) }
}

// Z in mm. m extends down from the seat, h up. The ceiling is independently fixed.
export function limits(s: ReturnType<typeof section>, ceiling: number, seatError: number, roofError: number,
  m: number, h: number, seat: number) {
  assert.ok([seatError, roofError, m, h].every(v => Number.isFinite(v) && v >= 0))
  assert.ok([seat, ceiling].every(Number.isFinite))
  const floor = Math.max(s.maxRaw + roofError, ceiling) + seatError
  const cap = s.minWeather - seatError - roofError
  return { seat, m, h, lower: floor + m, upper: cap - h, budget: cap - floor,
    below: seat - floor - m, above: cap - seat - h, width: cap - floor - m - h }
}
