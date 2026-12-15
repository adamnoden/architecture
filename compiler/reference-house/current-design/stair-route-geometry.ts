import { ringRoofHeight, type RingRoofSource } from '../georgian/roof-surfaces.js'

export type XY = readonly [number, number]
export type Rect = readonly [number, number, number, number]

export function rectangleIntersection(a: Rect, b: Rect): Rect | null {
  const x = Math.max(a[0], b[0]), y = Math.max(a[1], b[1])
  const width = Math.min(a[0] + a[2], b[0] + b[2]) - x
  const depth = Math.min(a[1] + a[3], b[1] + b[3]) - y
  return width > 0 && depth > 0 ? [x, y, width, depth] : null
}

export function splitRectangle(r: Rect, boundaries: readonly Rect[]) {
  const xs = cuts(r[0], r[0] + r[2], boundaries.flatMap(b => [b[0], b[0] + b[2]]))
  const ys = cuts(r[1], r[1] + r[3], boundaries.flatMap(b => [b[1], b[1] + b[3]]))
  return xs.slice(1).flatMap((x, i) => ys.slice(1).map((y, j): Rect => [xs[i], ys[j], x - xs[i], y - ys[j]]))
}

export function axialSweep(a: XY, b: XY, halfX: number, halfY: number): Rect {
  return [Math.min(a[0], b[0]) - halfX, Math.min(a[1], b[1]) - halfY,
    Math.abs(a[0] - b[0]) + 2 * halfX, Math.abs(a[1] - b[1]) + 2 * halfY]
}

export function cuts(start: number, end: number, values: readonly number[]) {
  return [...new Set([start, ...values.filter(v => v > start && v < end), end])].sort((a, b) => a - b)
}

export function inside([x, y, w, h]: Rect, xx: number, yy: number) {
  return xx >= x && xx <= x + w && yy >= y && yy <= y + h
}

export function rectangleCoverage(r: Rect, openings: readonly Rect[]) {
  return splitRectangle(r, openings).every(([x, y, w, h]) =>
    openings.some(o => inside(o, x + w / 2, y + h / 2)))
}

/** Existing ring law is affine between these branch lines. Clip them to the represented rectangle. */
export function roofMinusWalkingMinimum(r: Rect, roof: RingRoofSource, walkingZ: (x: number, y: number) => number) {
  const [x, y, w, h] = r, n = roof.shell, ridge = roof.ridgeInset
  const lines: readonly (readonly [number, number, number])[] = [
    [1, 0, -x], [1, 0, -x - w], [0, 1, -y], [0, 1, -y - h],
    [1, -1, 0], [1, 1, -n], [1, 0, -n / 2], [0, 1, -n / 2],
    [1, 0, -ridge], [1, 0, -n + ridge], [0, 1, -ridge], [0, 1, -n + ridge],
  ]
  let minimum: { xyMm: XY; clearanceMm: number } | undefined
  for (const [i, [a, b, c]] of lines.entries()) {
    for (const [aa, bb, cc] of lines.slice(i + 1)) {
      const determinant = a * bb - aa * b
      if (determinant === 0) continue
      const xx = (b * cc - bb * c) / determinant, yy = (c * aa - cc * a) / determinant
      if (xx < x - 1e-8 || xx > x + w + 1e-8 || yy < y - 1e-8 || yy > y + h + 1e-8) continue
      const clearanceMm = ringRoofHeight(roof, xx, yy) - roof.buildDepth - walkingZ(xx, yy)
      if (!minimum || clearanceMm < minimum.clearanceMm) minimum = { xyMm: [xx, yy], clearanceMm }
    }
  }
  if (!minimum) throw new RangeError('A finite roof projection rectangle is required')
  return minimum
}
