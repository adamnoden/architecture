/** Piecewise-uniform loads and point forces on two finite seats. No stiffness or product capacity is assumed. */
export function simpleBeamStatics(spanMm: number,
  loads: readonly { fromMm: number; toMm: number; knM: number }[], points: readonly { atMm: number; kn: number }[],
  supportPositionsMm: readonly [number, number] = [0, spanMm]) {
  return beamStatics(spanMm, loads, points, supportPositionsMm, false)
}

/** Linear signed-load superposition, including uplift transferred from finite overhangs.
 * This does not qualify a hold-down or compression-only support. */
export function signedSimpleBeamStatics(spanMm: number,
  loads: readonly { fromMm: number; toMm: number; knM: number }[], points: readonly { atMm: number; kn: number }[],
  supportPositionsMm: readonly [number, number] = [0, spanMm]) {
  return beamStatics(spanMm, loads, points, supportPositionsMm, true)
}

function beamStatics(spanMm: number,
  loads: readonly { fromMm: number; toMm: number; knM: number }[], points: readonly { atMm: number; kn: number }[],
  supportPositionsMm: readonly [number, number], signed: boolean) {
  const [a, b] = supportPositionsMm
  if (!Number.isFinite(spanMm) || spanMm <= 0 || ![a, b].every(Number.isFinite) || a < 0 || b > spanMm || a >= b
    || loads.some(q => ![q.fromMm, q.toMm, q.knM].every(Number.isFinite) || q.fromMm < 0 || q.toMm > spanMm || q.fromMm >= q.toMm || (!signed && q.knM < 0))
    || points.some(p => ![p.atMm, p.kn].every(Number.isFinite) || p.atMm < 0 || p.atMm > spanMm || (!signed && p.kn < 0))) {
    throw new TypeError('Simple beam supports finite downward loads within a positive span only')
  }
  const totalN = loads.reduce((s, q) => s + q.knM * (q.toMm - q.fromMm), 0) + points.reduce((s, p) => s + p.kn * 1000, 0)
  const momentAtLeft = loads.reduce((s, q) => s + q.knM * (q.toMm - q.fromMm) * (q.fromMm + q.toMm) / 2, 0)
    + points.reduce((s, p) => s + p.kn * 1000 * p.atMm, 0)
  const rb = (momentAtLeft - totalN * a) / (b - a), ra = totalN - rb
  const pos = (v: number) => Math.max(0, v)
  const moment = (x: number) => ra * pos(x - a) + rb * pos(x - b) - loads.reduce((s, q) => s + q.knM / 2 * (pos(x - q.fromMm) ** 2 - pos(x - q.toMm) ** 2), 0)
    - points.reduce((s, p) => s + p.kn * 1000 * pos(x - p.atMm), 0)
  const shear = (x: number) => (x >= a ? ra : 0) + (x >= b ? rb : 0) - loads.reduce((s, q) => s + q.knM * (pos(x - q.fromMm) - pos(x - q.toMm)), 0)
    - points.reduce((s, p) => s + (x >= p.atMm ? p.kn * 1000 : 0), 0)
  // Each interval has constant distributed load: shear is linear and moment quadratic.
  // Split slope searches at the exact moment zeros so overhangs and point loads cannot hide an extremum.
  const knots = [...new Set([0, spanMm, a, b, ...loads.flatMap(q => [q.fromMm, q.toMm]), ...points.map(p => p.atMm)])].sort((x, y) => x - y)
  const momentCandidates = [...knots], slopeKnots = [...knots]
  for (let k = 0; k < knots.length - 1; k++) {
    const lo = knots[k], hi = knots[k + 1], mid = (lo + hi) / 2
    const w = loads.filter(q => q.fromMm < mid && mid < q.toMm).reduce((n, q) => n + q.knM, 0)
    const m = moment(mid), v = shear(mid)
    if (w !== 0) {
      const xm = mid + v / w
      if (xm > lo && xm < hi) momentCandidates.push(xm)
      const d = v * v + 2 * w * m
      if (d >= 0) for (const x of [mid + (v - Math.sqrt(d)) / w, mid + (v + Math.sqrt(d)) / w]) if (x > lo && x < hi) slopeKnots.push(x)
    } else if (v !== 0) {
      const x = mid - m / v
      if (x > lo && x < hi) slopeKnots.push(x)
    }
  }
  slopeKnots.sort((x, y) => x - y)
  const maxMomentAtMm = momentCandidates.reduce((best, x) => Math.abs(moment(x)) > Math.abs(moment(best)) ? x : best, 0)
  const shearSides = knots.flatMap(x => [shear(x), shear(x) - (x === a ? ra : 0) - (x === b ? rb : 0)
    + points.filter(p => p.atMm === x).reduce((n, p) => n + p.kn * 1000, 0)])
  const summary = { reactionsKn: [ra / 1000, rb / 1000] as const, totalKn: totalN / 1000,
    equilibriumResidualKn: (ra + rb - totalN) / 1000, momentResidualKnm: (ra * a + rb * b - momentAtLeft) / 1e6,
    maximumMomentKnm: Math.abs(moment(maxMomentAtMm)) / 1e6, maxMomentAtMm,
    maximumShearKn: Math.max(...shearSides.map(Math.abs)) / 1000,
    minimumSignedMomentKnm: Math.min(...momentCandidates.map(moment)) / 1e6 }
  return { a, b, totalN, momentAtLeft, ra, rb, pos, moment, shear, knots, momentCandidates, slopeKnots, summary }
}

/** Constant-EI Macaulay response on two finite seats. Signed loads use bilateral
 * ideal supports: a negative reaction is an unresolved hold-down duty. */
export function elasticBeamResponse(spanMm: number, section: { readonly ixxCm4: number }, eMpa: number,
  loads: readonly { fromMm: number; toMm: number; knM: number }[], points: readonly { atMm: number; kn: number }[],
  supportPositionsMm: readonly [number, number] = [0, spanMm]) {
  return beamElasticResponse(spanMm, section, eMpa, loads, points, supportPositionsMm, false)
}
export function signedElasticBeamResponse(spanMm: number, section: { readonly ixxCm4: number }, eMpa: number,
  loads: readonly { fromMm: number; toMm: number; knM: number }[], points: readonly { atMm: number; kn: number }[],
  supportPositionsMm: readonly [number, number] = [0, spanMm]) {
  return beamElasticResponse(spanMm, section, eMpa, loads, points, supportPositionsMm, true)
}
function beamElasticResponse(spanMm: number, section: { readonly ixxCm4: number }, eMpa: number,
  loads: readonly { fromMm: number; toMm: number; knM: number }[], points: readonly { atMm: number; kn: number }[],
  supportPositionsMm: readonly [number, number], signed: boolean) {
  if (!Number.isFinite(eMpa) || eMpa <= 0 || !Number.isFinite(section.ixxCm4) || section.ixxCm4 <= 0) {
    throw new TypeError('Beam elastic response requires positive finite E and second moment')
  }
  const { a, b, totalN, momentAtLeft, ra, rb, pos, moment, shear, knots, momentCandidates, slopeKnots } = (signed ? signedSimpleBeamStatics : simpleBeamStatics)(spanMm, loads, points, supportPositionsMm)
  const integral = (x: number) => (ra * pos(x - a) ** 3 + rb * pos(x - b) ** 3) / 6 - loads.reduce((s, q) => s + q.knM / 24 * (pos(x - q.fromMm) ** 4 - pos(x - q.toMm) ** 4), 0)
    - points.reduce((s, p) => s + p.kn * 1000 / 6 * pos(x - p.atMm) ** 3, 0)
  const c1 = (integral(a) - integral(b)) / (b - a), c0 = -integral(a) - c1 * a
  const deflection = (x: number) => (integral(x) + c1 * x + c0) / (eMpa * section.ixxCm4 * 1e4)
  const slopeNumerator = (x: number) => (ra * pos(x - a) ** 2 + rb * pos(x - b) ** 2) / 2 - loads.reduce((s, q) => s + q.knM / 6 * (pos(x - q.fromMm) ** 3 - pos(x - q.toMm) ** 3), 0)
    - points.reduce((s, p) => s + p.kn * 1000 / 2 * pos(x - p.atMm) ** 2, 0) + c1
  const root = (f: (x: number) => number, left: number, right: number) => {
    let lo = left, hi = right
    const negativeAtLeft = f(lo) < 0
    for (let i = 0; i < 64; i++) { const mid = (lo + hi) / 2; if ((f(mid) < 0) === negativeAtLeft) lo = mid; else hi = mid }
    return (lo + hi) / 2
  }
  const deflectionCandidates = [...slopeKnots]
  for (let k = 0; k < slopeKnots.length - 1; k++) if (slopeNumerator(slopeKnots[k]) * slopeNumerator(slopeKnots[k + 1]) < 0) {
    deflectionCandidates.push(root(slopeNumerator, slopeKnots[k], slopeKnots[k + 1]))
  }
  const maxMomentAtMm = momentCandidates.reduce((best, x) => Math.abs(moment(x)) > Math.abs(moment(best)) ? x : best, 0)
  const maxDeflectionAtMm = deflectionCandidates.reduce((best, x) => Math.abs(deflection(x)) > Math.abs(deflection(best)) ? x : best, 0)
  const shearSides = knots.flatMap(x => [shear(x), shear(x) - (x === a ? ra : 0) - (x === b ? rb : 0)
    + points.filter(p => p.atMm === x).reduce((n, p) => n + p.kn * 1000, 0)])
  return { reactionsKn: [ra / 1000, rb / 1000] as const, totalKn: totalN / 1000,
    equilibriumResidualKn: (ra + rb - totalN) / 1000, momentResidualKnm: (ra * a + rb * b - momentAtLeft) / 1e6,
    maximumMomentKnm: Math.abs(moment(maxMomentAtMm)) / 1e6, maxMomentAtMm,
    maximumShearKn: Math.max(...shearSides.map(Math.abs)) / 1000,
    minimumSignedMomentKnm: Math.min(...momentCandidates.map(moment)) / 1e6,
    maximumDeflectionMm: Math.abs(deflection(maxDeflectionAtMm)), maxDeflectionAtMm,
    supportPositionsMm, supportDeflectionsMm: [deflection(a), deflection(b)] }
}
