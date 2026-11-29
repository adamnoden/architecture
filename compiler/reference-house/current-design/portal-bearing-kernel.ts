import type { SteelPrecastGeometry, SteelPrecastSettings } from './steel-precast-kernel.js'
import type { calculatePrecastFloor, Rect } from './precast-floor-kernel.js'

export interface PortalBearingSettings {
  readonly schema: 'str-portal-bearing-settings/1'
  readonly support: 'steel-caps' | 'masonry-padstones'
  readonly wallCoreMm: number
  readonly requiredNominalBeamBearingMm: number
  readonly padstoneWidthMm: number
  readonly padstoneLengthMm: number
  readonly padstoneDepthMm: number
}

export function admitPortalBearingSettings(input: unknown): PortalBearingSettings {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected portal bearing settings')
  const v = input as Record<string, unknown>
  if (Object.keys(v).sort().join(',') !== 'padstoneDepthMm,padstoneLengthMm,padstoneWidthMm,requiredNominalBeamBearingMm,schema,support,wallCoreMm'
    || v.schema !== 'str-portal-bearing-settings/1' || !['steel-caps', 'masonry-padstones'].includes(String(v.support))
    || ['wallCoreMm', 'requiredNominalBeamBearingMm', 'padstoneWidthMm', 'padstoneLengthMm', 'padstoneDepthMm'].some(k => typeof v[k] !== 'number' || !Number.isFinite(v[k]) || (v[k] as number) <= 0)) {
    throw new TypeError('Unsupported explicit portal bearing settings')
  }
  return structuredClone(v) as unknown as PortalBearingSettings
}

const wallIds = ['loggia-west-weather', 'loggia-east-weather'] as const

/** Rigid rectangular pad on a linear compression-only bed. Exact polygon integration; demand, not masonry resistance. */
export function compressionOnlyPadContact(forceKn: number, eccentricityMm: readonly number[], widthMm: number, lengthMm: number) {
  if (![forceKn, ...eccentricityMm, widthMm, lengthMm].every(Number.isFinite) || forceKn < 0 || widthMm <= 0 || lengthMm <= 0 || eccentricityMm.length !== 2) {
    throw new TypeError('Expected finite pad contact demand and positive dimensions')
  }
  const unavailable = { converged: false, contactAreaMm2: null, peakPressureMpa: null, forceResidualKn: null, firstMomentResidualKnm: null,
    normalizedContactPolygon: [] as number[][], resistanceAccepted: false as const }
  if (Math.abs(eccentricityMm[0]) >= widthMm / 2 || Math.abs(eccentricityMm[1]) >= lengthMm / 2) return unavailable
  const target = [4, 8 * eccentricityMm[0] / widthMm, 8 * eccentricityMm[1] / lengthMm]
  const evaluate = (c: number[]) => {
    const input = [[-1, -1], [1, -1], [1, 1], [-1, 1]], polygon: number[][] = []
    const value = (v: number[]) => c[0] + c[1] * v[0] + c[2] * v[1]
    for (let i = 0; i < input.length; i++) {
      const a = input[i], b = input[(i + 1) % input.length], pa = value(a), pb = value(b)
      if (pa >= 0) polygon.push(a)
      if ((pa >= 0) !== (pb >= 0)) { const f = pa / (pa - pb); polygon.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]) }
    }
    const integrals = [0, 0, 0, 0, 0, 0] // 1, u, v, u², uv, v²
    for (let i = 1; i + 1 < polygon.length; i++) {
      const v = [polygon[0], polygon[i], polygon[i + 1]]
      const area = Math.abs((v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[2][0] - v[0][0]) * (v[1][1] - v[0][1])) / 2
      const x = v.map(p => p[0]), y = v.map(p => p[1]), sx = x.reduce((n, a) => n + a, 0), sy = y.reduce((n, a) => n + a, 0)
      const xx = x.reduce((n, a) => n + a * a, 0), yy = y.reduce((n, a) => n + a * a, 0), xy = x.reduce((n, a, j) => n + a * y[j], 0)
      const values = [area, area * sx / 3, area * sy / 3, area * (sx * sx + xx) / 12, area * (sx * sy + xy) / 12, area * (sy * sy + yy) / 12]
      values.forEach((value, j) => { integrals[j] += value })
    }
    const [i0, ix, iy, ixx, ixy, iyy] = integrals, jacobian = [[i0, ix, iy], [ix, ixx, ixy], [iy, ixy, iyy]]
    const residual = jacobian.map((row, i) => row.reduce((n, a, j) => n + a * c[j], 0) - target[i])
    return { polygon, integrals, jacobian, residual, error: Math.max(...residual.map(Math.abs)) }
  }
  let coefficients = [1, 6 * eccentricityMm[0] / widthMm, 6 * eccentricityMm[1] / lengthMm], state = evaluate(coefficients)
  for (let iteration = 0; iteration < 40 && state.error > 1e-10; iteration++) {
    const matrix = state.jacobian.map((row, i) => [...row, -state.residual[i]])
    for (let col = 0; col < 3; col++) {
      const pivot = [col, ...Array.from({ length: 2 - col }, (_, j) => col + j + 1)].reduce((p, j) => Math.abs(matrix[j][col]) > Math.abs(matrix[p][col]) ? j : p, col)
      ;[matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]]
      if (Math.abs(matrix[col][col]) < 1e-14) return unavailable
      const divisor = matrix[col][col]; matrix[col] = matrix[col].map(v => v / divisor)
      for (let row = 0; row < 3; row++) if (row !== col) { const f = matrix[row][col]; matrix[row] = matrix[row].map((v, j) => v - f * matrix[col][j]) }
    }
    let improved = false
    for (let step = 1; step >= 1 / 1024; step /= 2) {
      const trial = coefficients.map((v, i) => v + step * matrix[i][3]), next = evaluate(trial)
      if (next.error < state.error) { coefficients = trial; state = next; improved = true; break }
    }
    if (!improved) return unavailable
  }
  if (state.error > 1e-10) return unavailable
  const mean = forceKn * 1000 / (widthMm * lengthMm)
  return { converged: true, contactAreaMm2: state.integrals[0] * widthMm * lengthMm / 4,
    peakPressureMpa: Math.max(...state.polygon.map(v => mean * (coefficients[0] + coefficients[1] * v[0] + coefficients[2] * v[1]))),
    forceResidualKn: state.residual[0] * forceKn / 4,
    firstMomentResidualKnm: state.residual.slice(1).map((v, i) => v * forceKn * [widthMm, lengthMm][i] / 8000),
    normalizedContactPolygon: state.polygon, resistanceAccepted: false as const }
}
/** The occupied source remains unchanged; these two explicit candidate wall cores own their consequences. */
export function portalSupportGeometry(source: SteelPrecastGeometry, s: SteelPrecastSettings): SteelPrecastGeometry {
  if (s.portalBearing.support === 'steel-caps') return source
  for (const id of wallIds) {
    const w = source.floorSupportWalls.find(v => v.id === id)
    if (!w || w.a[0] !== w.b[0] || w.a[1] >= w.b[1]) throw new TypeError(`Unsupported portal receiving wall ${id}`)
  }
  return { ...source, floorSupportWalls: source.floorSupportWalls.map(w => wallIds.some(id => id === w.id)
    ? { ...w, core: [w.a[0] - s.portalBearing.wallCoreMm / 2, w.a[0] + s.portalBearing.wallCoreMm / 2] } : w) }
}

interface PortalBeamActions {
  readonly id: string; readonly role: string; readonly a: readonly number[]; readonly b: readonly number[]
  readonly spanMm: number
  readonly loads: readonly { readonly fromMm: number; readonly toMm: number; readonly permanentKnM: number; readonly variableKnM: number }[]
  readonly points: readonly { readonly atMm: number; readonly permanentKn: number; readonly variableKn: number }[]
  readonly permanent: { readonly reactionsKn: readonly number[] }
  readonly variable: { readonly reactionsKn: readonly number[] }
}
interface Action {
  id: string; permanentKn: number; variableKn: number; atXYMm: readonly [number, number]
}

/** Finite pad geometry and separately owned actions. No pad, masonry, anchor or restraint resistance is inferred. */
export function calculatePortalBearings(source: SteelPrecastGeometry, g: SteelPrecastGeometry, s: SteelPrecastSettings,
  beams: readonly PortalBeamActions[], floor: ReturnType<typeof calculatePrecastFloor>, supportTopMm: number) {
  const p = s.portalBearing, direct = p.support === 'masonry-padstones'
  const wall = (id: string) => g.floorSupportWalls.find(w => w.id === id)!
  const walls = wallIds.map(id => {
    const before = source.floorSupportWalls.find(w => w.id === id)!, after = wall(id)
    const oldWidthMm = before.core[1] - before.core[0], widthMm = after.core[1] - after.core[0]
    const lengthMm = after.b[1] - after.a[1], capLengthMm = g.floorEnvelopeXYXYMm[3] - after.a[1]
    const extraPlanEnvelopeM2 = (widthMm - oldWidthMm) * lengthMm / 1e6
    const widthOnlyExtraMasonryM3 = extraPlanEnvelopeM2 * (supportTopMm - g.referenceGroundFflMm) / 1000
    const capReplacementMasonryM3 = direct ? oldWidthMm * capLengthMm * s.sections.floor.depthMm / 1e9 : 0
    const removedCapMassKg = direct ? capLengthMm / 1000 * s.sections.floor.massKgM : 0
    return { id, sourceCoreMm: before.core, candidateCoreMm: after.core, lengthMm, capLengthMm, widthMm,
      projectionEachFaceMm: (widthMm - oldWidthMm) / 2, extraPlanEnvelopeM2,
      widthOnlyExtraMasonryM3, capReplacementMasonryM3, removedCapMassKg }
  })
  const pads = direct ? beams.filter(b => b.role === 'portal').flatMap(b => wallIds.map((id, end) => {
    const w = wall(id), sign = end === 0 ? 1 : -1, x = w.a[0], y = b.a[1], width = w.core[1] - w.core[0]
    const beamCutX = end === 0 ? b.a[0] : b.b[0], insideFaceX = x + sign * width / 2
    const nominalBearingMm = sign * (insideFaceX - beamCutX), bearingCentreX = (beamCutX + insideFaceX) / 2
    const padCentreX = insideFaceX - sign * p.padstoneWidthMm / 2
    const rect: Rect = [padCentreX - p.padstoneWidthMm / 2, y - p.padstoneLengthMm / 2,
      padCentreX + p.padstoneWidthMm / 2, y + p.padstoneLengthMm / 2]
    const beamFootprint: Rect = [Math.min(beamCutX, insideFaceX), y - s.sections.portal.widthMm / 2,
      Math.max(beamCutX, insideFaceX), y + s.sections.portal.widthMm / 2]
    const opposingPlankEndX = x - sign * (width / 2 - s.layout.nominalMasonryBearingMm)
    const plankBeamGapMm = sign * (beamCutX - opposingPlankEndX)
    const finiteWall = rect[0] >= w.core[0] && rect[2] <= w.core[1] && rect[1] >= w.a[1] && rect[3] <= w.b[1]
      && !w.holes.some(h => rect[1] < h[1] && rect[3] > h[0])
    const geometryScreen = finiteWall && nominalBearingMm >= p.requiredNominalBeamBearingMm
      && nominalBearingMm > s.bearingToleranceEachMm && s.sections.portal.widthMm <= p.padstoneLengthMm
      && beamFootprint[0] >= rect[0] && beamFootprint[2] <= rect[2]
      && plankBeamGapMm >= s.layout.steelSideClearanceMm
    const volumeM3 = p.padstoneWidthMm * p.padstoneLengthMm * p.padstoneDepthMm / 1e9
    const actions: Action[] = [{ id: b.id, permanentKn: b.permanent.reactionsKn[end], variableKn: b.variable.reactionsKn[end], atXYMm: [bearingCentreX, y] },
      { id: 'padstone-selfweight', permanentKn: volumeM3 * s.layout.solidConcreteWeightKnM3, variableKn: 0, atXYMm: [padCentreX, y] }]
    const receiver = floor.receiverLoads.find(r => r.id === id)
    for (const load of receiver?.loads ?? []) {
      const lo = Math.max(rect[1], load.crossMm[0]), hi = Math.min(rect[3], load.crossMm[1])
      if (hi > lo && load.bearingCentreMm >= rect[0] && load.bearingCentreMm <= rect[2]) {
        const fraction = (hi - lo) / (load.crossMm[1] - load.crossMm[0])
        actions.push({ id: `floor/${load.partId}`, permanentKn: load.permanentKn * fraction, variableKn: load.variableKn * fraction,
          atXYMm: [load.bearingCentreMm, (lo + hi) / 2] })
      }
    }
    const aggregate = (gf: number, qf: number, positionLoss = false, beamTransverseShiftMm = 0) => {
      const forceKn = actions.reduce((n, a) => n + gf * a.permanentKn + qf * a.variableKn, 0)
      const firstMomentsKnm = [0, 1].map(axis => actions.reduce((n, a) => n + (gf * a.permanentKn + qf * a.variableKn)
        * (a.atXYMm[axis] - [padCentreX, y][axis]
          + (positionLoss && axis === 0 && a.id !== 'padstone-selfweight' ? sign * s.bearingToleranceEachMm / 2 : 0)
          + (axis === 1 && a.id === b.id ? beamTransverseShiftMm : 0)) / 1000, 0))
      const eccentricityMm = firstMomentsKnm.map(m => forceKn ? m * 1000 / forceKn : 0)
      const meanPressureMpa = forceKn * 1000 / (p.padstoneWidthMm * p.padstoneLengthMm)
      const linearCornerPressuresMpa = [-1, 1].flatMap(sx => [-1, 1].map(sy => meanPressureMpa
        * (1 + sx * 6 * eccentricityMm[0] / p.padstoneWidthMm + sy * 6 * eccentricityMm[1] / p.padstoneLengthMm)))
      return { forceKn, firstMomentsKnm, eccentricityMm, meanPressureMpa, linearCornerPressuresMpa,
        fullCompressionLinearScreen: linearCornerPressuresMpa.every(v => v >= 0),
        compressionOnly: compressionOnlyPadContact(forceKn, eccentricityMm, p.padstoneWidthMm, p.padstoneLengthMm),
        pressureResistanceAccepted: false as const }
    }
    return { id: `${b.id}/${end === 0 ? 'west' : 'east'}`, wallId: id, rect, topMm: supportTopMm,
      bottomMm: supportTopMm - p.padstoneDepthMm, beamFootprint, nominalBearingMm,
      afterPositionLossMm: nominalBearingMm - s.bearingToleranceEachMm, bearingCentreXYMm: [bearingCentreX, y],
      plankBeamGapMm, finiteWall, geometryScreen, volumeM3, actions, padCentreXYMm: [padCentreX, y],
      permanent: aggregate(1, 0), variable: aggregate(0, 1), service: aggregate(1, 1), ultimate: aggregate(s.permanentFactor, s.variableFactor),
      ultimateAfterPositionLoss: aggregate(s.permanentFactor, s.variableFactor, true),
      transversePlacementChallenges: [-1, 1].map(direction => ({ beamShiftMm: direction * s.bearingToleranceEachMm,
        action: aggregate(s.permanentFactor, s.variableFactor, true, direction * s.bearingToleranceEachMm) })),
      positionLossBasis: 'Shorten beam and same-side plank contact by the authored position loss at their outer contact edge; move each reaction centre inward by half that loss. Nominal gravity is retained as the demand challenge.',
      contactBasis: 'Rigid pad and linear compression-only bedding; tension is removed and force plus both first moments are rebalanced. Transverse beam shifts are load-eccentricity challenges, not complete installed-fit acceptance. No material strength or pad bending resistance is credited.',
      padMasonryAndRestraintAccepted: false as const }
  })) : []
  const floorActions = walls.flatMap(w => floor.receiverLoads.find(r => r.id === w.id)?.loads.map(l => ({
    id: `floor/${l.partId}/${w.id}`, wallId: w.id, permanentKn: l.permanentKn, variableKn: l.variableKn,
    atXYMm: [l.bearingCentreMm, (l.crossMm[0] + l.crossMm[1]) / 2] as const })) ?? [])
  // The wall boundary includes the whole floor receiver once. Pad subsets are local checks, never added a second time.
  const wallBoundary = direct ? walls.map(w => {
    const target = wall(w.id), y = (target.a[1] + target.b[1]) / 2, wallPads = pads.filter(v => v.wallId === w.id)
    const padVolumeM3 = wallPads.reduce((n, v) => n + v.volumeM3, 0)
    const grossVolumeM3 = w.widthMm * w.lengthMm * (supportTopMm - g.referenceGroundFflMm) / 1e9
    const masonryVolumeM3 = grossVolumeM3 - padVolumeM3
    const masonryCentre = [0, 1].map(axis => (grossVolumeM3 * [target.a[0], y][axis]
      - wallPads.reduce((n, pad) => n + pad.volumeM3 * pad.padCentreXYMm[axis], 0)) / masonryVolumeM3) as [number, number]
    const actions: Action[] = [...floorActions.filter(a => a.wallId === w.id),
      ...wallPads.flatMap(v => v.actions.filter(a => !a.id.startsWith('floor/'))),
      { id: 'gross-wall-strip-selfweight', permanentKn: masonryVolumeM3 * s.masonryWeightKnM3, variableKn: 0, atXYMm: masonryCentre }]
    return { id: w.id, masonryVolumeM3, padVolumeM3, actions,
      permanentKn: actions.reduce((n, a) => n + a.permanentKn, 0), variableKn: actions.reduce((n, a) => n + a.variableKn, 0),
      permanentFirstMomentsKnm: [0, 1].map(axis => actions.reduce((n, a) => n + a.permanentKn * a.atXYMm[axis] / 1000, 0)),
      variableFirstMomentsKnm: [0, 1].map(axis => actions.reduce((n, a) => n + a.variableKn * a.atXYMm[axis] / 1000, 0)),
      footingAndCombinedMasonryAccepted: false as const }
  }) : []
  const padVolumeM3 = pads.reduce((n, v) => n + v.volumeM3, 0)
  const removedCapMassKg = walls.reduce((n, v) => n + v.removedCapMassKg, 0)
  const extraMasonryM3 = walls.reduce((n, v) => n + v.widthOnlyExtraMasonryM3 + v.capReplacementMasonryM3, 0)
  const appliedActions: Action[] = direct ? [
    ...floorActions,
    ...beams.filter(b => b.role === 'portal').flatMap(b => {
      const position = (at: number) => b.a.map((v, i) => v + (b.b[i] - v) * at / b.spanMm) as [number, number]
      return [...b.loads.map((l, i) => ({ id: `${b.id}/load-${i}`, permanentKn: l.permanentKnM * (l.toMm - l.fromMm) / 1000,
        variableKn: l.variableKnM * (l.toMm - l.fromMm) / 1000, atXYMm: position((l.fromMm + l.toMm) / 2) })),
      ...b.points.map((l, i) => ({ id: `${b.id}/point-${i}`, permanentKn: l.permanentKn, variableKn: l.variableKn, atXYMm: position(l.atMm) }))]
    }),
    ...walls.map(w => ({ id: w.id, permanentKn: w.widthMm * w.lengthMm * (supportTopMm - g.referenceGroundFflMm) / 1e9 * s.masonryWeightKnM3,
      variableKn: 0, atXYMm: [wall(w.id).a[0], (wall(w.id).a[1] + wall(w.id).b[1]) / 2] as const })),
    ...pads.map(pad => ({ id: pad.id + '/pad-for-masonry', permanentKn: pad.volumeM3 * (s.layout.solidConcreteWeightKnM3 - s.masonryWeightKnM3), variableKn: 0,
      atXYMm: pad.padCentreXYMm as [number, number] })),
  ] : []
  const boundaryBalance = (key: 'permanentKn' | 'variableKn') => {
    const expectedKn = appliedActions.reduce((n, a) => n + a[key], 0)
    const expectedMomentsKnm = [0, 1].map(axis => appliedActions.reduce((n, a) => n + a[key] * a.atXYMm[axis] / 1000, 0))
    return { appliedKn: expectedKn, forceResidualKn: wallBoundary.reduce((n, w) => n + w[key], 0) - expectedKn,
      firstMomentResidualKnm: expectedMomentsKnm.map((m, axis) => wallBoundary.reduce((n, w) => n + w[key === 'permanentKn' ? 'permanentFirstMomentsKnm' : 'variableFirstMomentsKnm'][axis], 0) - m) }
  }
  return { selected: p.support, walls, pads, wallBoundary,
    boundaryBalance: { permanent: boundaryBalance('permanentKn'), variable: boundaryBalance('variableKn'),
      scope: 'Applied physical beam loads, complete selected floor receivers, gross wall strips and pad-for-masonry substitution against the two receiving-wall boundaries.' },
    quantities: { removedCapCount: direct ? 2 : 0, removedCrossedSteelJoints: direct ? 4 : 0, removedCapMassKg,
      extraPlanEnvelopeM2: walls.reduce((n, v) => n + v.extraPlanEnvelopeM2, 0), extraMasonryM3, padVolumeM3,
      extraScopedPermanentKn: extraMasonryM3 * s.masonryWeightKnM3 + padVolumeM3 * (s.layout.solidConcreteWeightKnM3 - s.masonryWeightKnM3)
        - removedCapMassKg * 9.81 / 1000,
      basis: 'Gross isolated wall strips above ground FFL, before deductions at intersecting walls; cap replacement and concrete-for-masonry pad substitution counted once. Excludes changed floor, finishes, foundations and upper side-wall loads.' },
    scope: 'Portal gross wall/roof challenges and selfweight, located floor receiver reactions, pads and gross receiving-wall selfweight. Pad action subsets are not additional wall-boundary actions. These are two isolated strips, not a complete house gravity sum.',
    geometryScreen: direct && pads.length === 4 && pads.every(v => v.geometryScreen),
    connectionThermalAndStructuralAcceptance: false as const }
}
