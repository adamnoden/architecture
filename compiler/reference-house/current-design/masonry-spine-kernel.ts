import type { SteelPrecastGeometry, SteelPrecastSettings, BeamLoad, BeamPoint } from './steel-precast-kernel.js'
import type { calculatePrecastFloor } from './precast-floor-kernel.js'
import type { calculateEastUpperWallLoads } from './upper-wall-floor-kernel.js'
import { simpleBeamStatics } from './beam-statics-kernel.js'
import { compressionOnlyPadContact } from './portal-bearing-kernel.js'

interface Beam {
  readonly id: string; readonly a: readonly [number, number]; readonly b: readonly [number, number]
  readonly sourceAxisDomainMm: readonly [number, number]; readonly supportPositionsMm: readonly [number, number]
  readonly section: { readonly widthMm: number; readonly massKgM: number }
  readonly loads: readonly BeamLoad[]; readonly points: readonly BeamPoint[]
  readonly permanent: { readonly reactionsKn: readonly number[] }
  readonly variable: { readonly reactionsKn: readonly number[] }
}
type Floor = ReturnType<typeof calculatePrecastFloor>
interface Action { id: string; permanentKn: number; variableKn: number; atXYMm: readonly number[] }
const aggregate = (v: readonly Action[]) => ({ permanentKn: v.reduce((n, a) => n + a.permanentKn, 0),
  variableKn: v.reduce((n, a) => n + a.variableKn, 0),
  permanentFirstMomentsKnm: [0, 1].map(axis => v.reduce((n, a) => n + a.permanentKn * a.atXYMm[axis] / 1000, 0)),
  variableFirstMomentsKnm: [0, 1].map(axis => v.reduce((n, a) => n + a.variableKn * a.atXYMm[axis] / 1000, 0)) })

/** Single-sided masonry and local door lintel. No hidden longitudinal cap or masonry beam stiffness. */
export function calculateMasonrySpineBoundary(g: SteelPrecastGeometry, s: SteelPrecastSettings, floor: Floor,
  beams: readonly Beam[], upper: ReturnType<typeof calculateEastUpperWallLoads>,
  remapped: readonly Floor['receiverLoads'][number]['loads'][number][], remappedUpper: readonly Action[]) {
  const receiver = floor.receiverLoads.find(p => p.id === 'service-spine-wall')!
  const wall = g.floorSupportWalls.find(w => w.id === 'service-spine')!
  const bath = beams.find(b => b.id === 'bath-north')!, bridge = beams.find(b => b.id === 'service-spine-bridge')!
  if (!receiver || !wall || !bath || !bridge || receiver.openingsMm.length !== 1 || wall.core.length !== 2
    || !wall.core.every(Number.isFinite) || wall.core[0] >= wall.core[1] || (wall.core[0] + wall.core[1]) / 2 !== receiver.atMm
    || receiver.material !== 'masonry' || receiver.opposed || bath.a[0] !== wall.core[0]) throw new TypeError('Unsupported single-sided masonry service boundary')
  const x = receiver.atMm, [start, end] = receiver.extentMm, bridgeRange = bridge.sourceAxisDomainMm
  if (![...bridgeRange, ...bridge.supportPositionsMm].every(Number.isFinite)
    || bridgeRange[0] < bridge.a[1] || bridgeRange[0] >= bridgeRange[1] || bridgeRange[1] > bridge.b[1]
    || bridge.supportPositionsMm[0] < 0 || bridge.supportPositionsMm[0] >= bridge.supportPositionsMm[1]
    || bridge.supportPositionsMm[1] > bridge.b[1] - bridge.a[1]) throw new TypeError('Unsupported finite masonry bridge action domain or support axes')
  const bathRange = [bath.a[1] - s.sections.floor.widthMm / 2, bath.a[1] + s.sections.floor.widthMm / 2]
  const floorActions = (lo: number, hi: number): Action[] => receiver.loads.flatMap(r => {
    const a = Math.max(lo, r.crossMm[0]), b = Math.min(hi, r.crossMm[1])
    if (a >= b) return []
    return [{ id: `floor/${r.partId}`, permanentKn: r.permanentKn * (b - a) / (r.crossMm[1] - r.crossMm[0]),
      variableKn: r.variableKn * (b - a) / (r.crossMm[1] - r.crossMm[0]), atXYMm: [r.bearingCentreMm, (a + b) / 2] }]
  })
  const directRanges = [[start, bridgeRange[0]], [bridgeRange[1], bathRange[0]], [bathRange[1], end]]
  if (directRanges.some(([lo, hi]) => lo >= hi)) throw new TypeError('Unsupported ordering of door bridge and bath footprint')
  const directFloor = directRanges.flatMap(([lo, hi]) => floorActions(lo, hi))
  const remainingFloor = [...floorActions(start, bathRange[0]), ...floorActions(bathRange[1], end)]
  const upperDirect = upper.walls.filter(w => w.alongAxis === 1 && w.axisNormalMm === x)
    .flatMap(w => w.directRemainder.flatMap((r, i) => [[r.extentMm[0], Math.min(r.extentMm[1], bathRange[0])],
      [Math.max(r.extentMm[0], bathRange[1]), r.extentMm[1]]].filter(([lo, hi]) => hi > lo).map(([lo, hi]): Action => ({
        id: `upper-direct/${w.id}/${i}`, permanentKn: w.lineKnM * (hi - lo) / 1000, variableKn: 0,
        atXYMm: [r.atXYMm[0], (lo + hi) / 2] }))))
  const upperSpanning = upper.receiverLoads.filter(r => r.supportId === receiver.id).map((r): Action => ({
    id: `upper-spanning/${r.id}`, permanentKn: r.permanentKn, variableKn: 0, atXYMm: [r.bearingCentreMm, r.crossCentreMm] }))
  const upperDirectOutsideBridge = upper.walls.filter(w => w.alongAxis === 1 && w.axisNormalMm === x)
    .flatMap(w => w.directRemainder.flatMap((r, i) => directRanges.map(([a, b]) => [Math.max(a, r.extentMm[0]), Math.min(b, r.extentMm[1])])
      .filter(([lo, hi]) => hi > lo).map(([lo, hi]): Action => ({ id: `upper-direct/${w.id}/${i}`,
        permanentKn: w.lineKnM * (hi - lo) / 1000, variableKn: 0, atXYMm: [r.atXYMm[0], (lo + hi) / 2] }))))
  const bridgeSelf: Action = { id: 'local-door-lintel-selfweight', permanentKn: (bridge.b[1] - bridge.a[1]) / 1000 * bridge.section.massKgM * .00981,
    variableKn: 0, atXYMm: [x, (bridge.a[1] + bridge.b[1]) / 2] }
  const bathReaction: Action = { id: 'bath-west-finite-seat', permanentKn: bath.permanent.reactionsKn[0],
    variableKn: bath.variable.reactionsKn[0], atXYMm: [x, bath.a[1]] }
  const width = wall.core[1] - wall.core[0], pad = s.bathWestPad, nominalBearingMm = width
  const padSelfKn = width * pad.lengthMm * pad.depthMm / 1e9 * s.layout.solidConcreteWeightKnM3
  const padSelf: Action = { id: 'bath-west-pad-selfweight', permanentKn: padSelfKn, variableKn: 0, atXYMm: [x, bath.a[1]] }
  const input = aggregate([...remainingFloor, ...upperDirect, ...upperSpanning, bridgeSelf, bathReaction, padSelf])
  const bridgeOutputs: Action[] = bridge.supportPositionsMm.map((offset, i) => ({ id: `door-pier-${i}`, atXYMm: [x, bridge.a[1] + offset],
    permanentKn: bridge.permanent.reactionsKn[i], variableKn: bridge.variable.reactionsKn[i] }))
  const delivered = aggregate([...directFloor, ...upperDirectOutsideBridge, ...upperSpanning, ...bridgeOutputs, bathReaction, padSelf])
  // Beam-axis remapping cannot magically supply the source's transverse couple.
  const unresolvedFirstMomentCouplesKnm = { permanent: input.permanentFirstMomentsKnm.map((v, i) => v - delivered.permanentFirstMomentsKnm[i]),
    variable: input.variableFirstMomentsKnm.map((v, i) => v - delivered.variableFirstMomentsKnm[i]) }

  const remainingBearingMm = nominalBearingMm - s.bearingToleranceEachMm
  const analyse = (gFactor: number, qFactor: number, leftMm: number) => simpleBeamStatics(bath.b[0] - bath.a[0],
    bath.loads.map(l => ({ fromMm: l.fromMm, toMm: l.toMm, knM: gFactor * l.permanentKnM + qFactor * l.variableKnM })),
    bath.points.map(p => ({ atMm: p.atMm, kn: gFactor * p.permanentKn + qFactor * p.variableKn })),
    [leftMm - bath.a[0], bath.b[0] - bath.a[0]]).summary
  const cases = [false, true].flatMap(loss => [-s.bearingToleranceEachMm, 0, s.bearingToleranceEachMm].map(shiftMm => {
    const actualLengthMm = nominalBearingMm - (loss ? s.bearingToleranceEachMm : 0)
    const atX = wall.core[1] - actualLengthMm / 2
    const permanent = analyse(1, 0, atX), variable = analyse(0, 1, atX)
    const gKn = permanent.reactionsKn[0] + padSelfKn, qKn = variable.reactionsKn[0]
    const forceKn = s.permanentFactor * gKn + s.variableFactor * qKn
    const eccentricityMm = (s.permanentFactor * permanent.reactionsKn[0] + s.variableFactor * variable.reactionsKn[0]) * (atX - x) / forceKn
    const transverseEccentricityMm = (s.permanentFactor * permanent.reactionsKn[0] + s.variableFactor * variable.reactionsKn[0]) * shiftMm / forceKn
    const compressionOnly = compressionOnlyPadContact(forceKn, [eccentricityMm, transverseEccentricityMm], width, pad.lengthMm)
    return { endPositionLossMm: loss ? s.bearingToleranceEachMm : 0, transverseActionShiftMm: shiftMm,
      beamActionXMm: atX, nominalBearingMm: actualLengthMm, permanent, variable, permanentKn: gKn, variableKn: qKn, forceKn,
      eccentricityMm: [eccentricityMm, transverseEccentricityMm], compressionOnly,
      independentForceResidualKn: permanent.equilibriumResidualKn, independentFirstMomentResidualKnm: permanent.momentResidualKnm }
  }))
  const gallerySeatLengthsMm = floor.units.filter(u => remapped.some(r => r.partId === u.id)).map(u =>
    Math.max(0, Math.min(u.rect[2], bath.b[0]) - Math.max(u.rect[0], bath.a[0])))
  const minimumGallerySeatMm = gallerySeatLengthsMm.length ? Math.min(...gallerySeatLengthsMm) : null
  const requiredGallerySeatMm = s.nominalSteelBearingMm + s.bearingToleranceEachMm
  const requiredPocketLengthMm = s.sections.floor.widthMm + 2 * (s.fireSideMm + s.bearingToleranceEachMm)
  const receivingWallFinishAllowanceMm = g.floorLiningDepthMm - s.fireSideMm
  const geometryScreen = nominalBearingMm >= pad.requiredNominalBearingMm && remainingBearingMm >= pad.requiredRemainingBearingMm
    && minimumGallerySeatMm !== null && minimumGallerySeatMm >= requiredGallerySeatMm && pad.lengthMm >= requiredPocketLengthMm
    && pad.lengthMm / 2 < Math.min(bath.a[1] - receiver.openingsMm[0][1], end - bath.a[1])
    && receivingWallFinishAllowanceMm >= 0
  return { schema: 'str-masonry-service-spine/1' as const,
    scope: 'Single-sided gallery floor and bounded eastern upper-wall actions; bath finite-seat reaction and local door lintel. No longitudinal service cap. Ground-wall selfweight, other upper/roof actions, actual pad strength and complete house response remain separate.',
    geometry: { axisXMm: x, sourceWallCoreXMm: wall.core, extentYMm: receiver.extentMm, doorYMm: receiver.openingsMm[0] },
    removedCapStock: { lengthMm: end - start, retainedLocalLintelLengthMm: bridge.b[1] - bridge.a[1],
      removedSteelLengthMm: end - start - (bridge.b[1] - bridge.a[1]),
      removedSteelMassKg: (end - start - (bridge.b[1] - bridge.a[1])) / 1000 * s.sections.floor.massKgM },
    bathFloorRemap: { rule: 'Gallery reactions within the bath flange footprint move once from the direct masonry boundary onto its actual west overhang.',
      sourceActions: remapped, ...aggregate(remapped.map(r => ({ id: r.partId, permanentKn: r.permanentKn, variableKn: r.variableKn,
        atXYMm: [r.bearingCentreMm, (r.crossMm[0] + r.crossMm[1]) / 2] }))) },
    bathUpperWallRemap: { actions: remappedUpper, ...aggregate(remappedUpper) },
    unresolvedBathRemapTransverseCoupleKnm: {
      permanent: remapped.reduce((n, r) => n + r.permanentKn * ((r.crossMm[0] + r.crossMm[1]) / 2 - bath.a[1]) / 1000, 0)
        + remappedUpper.reduce((n, r) => n + r.permanentKn * (r.atXYMm[1] - bath.a[1]) / 1000, 0),
      variable: remapped.reduce((n, r) => n + r.variableKn * ((r.crossMm[0] + r.crossMm[1]) / 2 - bath.a[1]) / 1000, 0),
      endRestraintDistributionAccepted: false as const },
    applied: input, delivered, forceResidualKn: { permanent: delivered.permanentKn - input.permanentKn, variable: delivered.variableKn - input.variableKn },
    unresolvedFirstMomentCouplesKnm, actualCoupleRestraintAccepted: false as const, directFloor, upperDirect, bridgeOutputs, bathReaction,
    bathWest: { geometryScreen, nominalBearingMm, remainingBearingMm, gallerySeatLengthsMm, minimumGallerySeatMm, requiredGallerySeatMm, requiredPocketLengthMm,
      physicalCutXMm: bath.a[0], nominalReactionXMm: x, loadedOverhangMm: x - bath.a[0],
      padXYXYMm: [wall.core[0], bath.a[1] - pad.lengthMm / 2, wall.core[1], bath.a[1] + pad.lengthMm / 2],
      padActionScope: 'Bath beam vertical reaction and pad selfweight only. Adjacent direct floor and upper/ground masonry on the pad tails, actual bath torsional end moments and full wall response are excluded; these are partial demands, not the complete installed pad.',
      padDepthMm: pad.depthMm, padSelfKn, receivingWallFinishAllowanceMm, cases,
      finishPocketActualFitAndResistanceAccepted: false as const },
    structuralAcceptance: false as const }
}
