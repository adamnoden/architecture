import type { SteelPrecastGeometry, SteelPrecastSettings } from './steel-precast-kernel.js'
import type { calculatePrecastFloor } from './precast-floor-kernel.js'
import type { calculateEastUpperWallLoads } from './upper-wall-floor-kernel.js'
import type { calculateSteelStability } from './steel-stability-kernel.js'

interface Beam {
  readonly id: string; readonly a: readonly [number, number]; readonly b: readonly [number, number]
  readonly section: { readonly widthMm: number; readonly depthMm: number }
  readonly supportPositionsMm: readonly number[]
  readonly permanent: { readonly reactionsKn: readonly number[] }
  readonly variable: { readonly reactionsKn: readonly number[] }
}
interface Action { readonly id: string; readonly permanentKn: number; readonly variableKn: number; readonly atXYMm: readonly number[] }
const aggregate = (v: readonly Action[]) => ({ permanentKn: v.reduce((n, a) => n + a.permanentKn, 0),
  variableKn: v.reduce((n, a) => n + a.variableKn, 0),
  permanentFirstMomentsKnm: [0, 1].map(axis => v.reduce((n, a) => n + a.permanentKn * a.atXYMm[axis] / 1000, 0)),
  variableFirstMomentsKnm: [0, 1].map(axis => v.reduce((n, a) => n + a.variableKn * a.atXYMm[axis] / 1000, 0)) })

/** Finite co-planar stock envelopes; no actual cap/lintel connection is implied. */
export function transverseCapLintelIntersection(capExtentXMm: readonly number[], capAxisYMm: number, capWidthMm: number,
  serviceLintel?: Pick<Beam, 'id' | 'a' | 'b' | 'section'>) {
  if (capExtentXMm.length !== 2 || ![...capExtentXMm, capAxisYMm, capWidthMm].every(Number.isFinite)
    || capExtentXMm[1] <= capExtentXMm[0] || capWidthMm <= 0 || serviceLintel && (
      ![...serviceLintel.a, ...serviceLintel.b, serviceLintel.section.widthMm].every(Number.isFinite)
      || serviceLintel.a[0] !== serviceLintel.b[0] || serviceLintel.b[1] <= serviceLintel.a[1] || serviceLintel.section.widthMm <= 0)) {
    throw new TypeError('Invalid transverse cap and service-lintel stock envelope')
  }
  const [start, end] = capExtentXMm
  const envelopeIntersectionXYXYMm = serviceLintel ? [
    Math.max(start, serviceLintel.a[0] - serviceLintel.section.widthMm / 2),
    Math.max(capAxisYMm - capWidthMm / 2, serviceLintel.a[1]),
    Math.min(end, serviceLintel.a[0] + serviceLintel.section.widthMm / 2),
    Math.min(capAxisYMm + capWidthMm / 2, serviceLintel.b[1]),
  ] : null
  const c = envelopeIntersectionXYXYMm
  return { otherMemberId: serviceLintel?.id ?? null, envelopeIntersectionXYXYMm,
    coplanarServiceLintelEnvelopeOverlap: c !== null && c[0] < c[2] && c[1] < c[3] }
}

/** Necessary signed erection equilibrium with the entire cap selfweight and no later stabilisers. */
export function transverseCapErection(erection: ReturnType<typeof calculateSteelStability>['supportLines'][number],
  coreWidthMm: number, capSelfKn: number) {
  if (![coreWidthMm, capSelfKn].every(Number.isFinite) || coreWidthMm <= 0 || capSelfKn <= 0) {
    throw new TypeError('Expected positive transverse cap erection dimensions and own weight')
  }
  const cases = [erection.placementChallenge.negativeFirst, erection.placementChallenge.positiveFirst].map(p => {
    const forceKn = p.reactionKn + capSelfKn, eccentricityMm = forceKn ? p.torqueKnm * 1000 / forceKn : 0
    return { pieces: p.pieces, floorReactionKn: p.reactionKn, completeCapSelfweightKn: capSelfKn,
      forceKn, torqueKnm: p.torqueKnm, eccentricityMm,
      compressionOnlyGlobalEquilibriumAvailable: forceKn === 0 || Math.abs(eccentricityMm) < coreWidthMm / 2 }
  })
  return { basis: 'Supplied signed body-position endpoints and one-sided subsets. Entire cap own weight is included, even across its local arch. Upper walls, finishes, site grout and imposed load provide no erection stabilisation. Global equilibrium is a necessary condition only; passing is not a local bed or installed restraint design.',
    sourceEnvelope: erection, cases,
    allSampledGlobalCompressionEquilibriaAvailable: cases.every(v => v.compressionOnlyGlobalEquilibriumAvailable),
    temporaryRestraintAndLocalContactsAccepted: false as const }
}

/** Complete short cap stock with one finite bridge; vertical gravity and necessary erection equilibrium only. */
export function calculateTransverseCapBoundary(g: SteelPrecastGeometry, s: SteelPrecastSettings,
  floor: ReturnType<typeof calculatePrecastFloor>, beams: readonly Beam[], stability: ReturnType<typeof calculateSteelStability>,
  upper: ReturnType<typeof calculateEastUpperWallLoads>) {
  const cap = floor.receiverLoads.find(p => p.id === 'plant-intermediate-cap')!
  const wall = g.floorSupportWalls.find(w => w.id === 'plant-intermediate-arch')!
  const beam = beams.find(b => b.id === 'plant-intermediate-bridge')!
  const erection = stability.supportLines.find(v => v.id === cap?.id)!
  if (!cap || !wall || !beam || !erection || cap.axis !== 'y' || cap.openingsMm.length !== 1 || wall.core.length !== 2
    || !wall.core.every(Number.isFinite) || wall.core[0] >= wall.core[1] || (wall.core[0] + wall.core[1]) / 2 !== cap.atMm) throw new TypeError('Unsupported centred transverse cap and actual arch')
  const [start, end] = cap.extentMm, [cutA, cutB] = [beam.a[0], beam.b[0]], opening = cap.openingsMm[0]
  const steelKnM = s.sections.floor.massKgM * .00981, widthMm = wall.core[1] - wall.core[0]
  const actions = (lo: number, hi: number): Action[] => [
    ...cap.loads.flatMap(r => {
      const a = Math.max(lo, r.crossMm[0]), b = Math.min(hi, r.crossMm[1])
      return b <= a ? [] : [{ id: `floor/${r.partId}`, permanentKn: r.permanentKn * (b - a) / (r.crossMm[1] - r.crossMm[0]),
        variableKn: r.variableKn * (b - a) / (r.crossMm[1] - r.crossMm[0]), atXYMm: [(a + b) / 2, r.bearingCentreMm] }]
    }),
    ...upper.walls.filter(w => w.id === 'bed3-L-north').flatMap(w => w.directRemainder.flatMap(r => {
      const a = Math.max(lo, r.extentMm[0]), b = Math.min(hi, r.extentMm[1])
      return b <= a ? [] : [{ id: 'upper-wall/bed3-L-north', permanentKn: w.lineKnM * (b - a) / 1000,
        variableKn: 0, atXYMm: [(a + b) / 2, r.atXYMm[1]] }]
    })),
    { id: 'cap-stock-selfweight', permanentKn: steelKnM * (hi - lo) / 1000, variableKn: 0, atXYMm: [(lo + hi) / 2, cap.atMm] },
  ]
  const all = actions(start, end), bridgeInput = actions(cutA, cutB)
  const directlySupported = [...actions(start, cutA), ...actions(cutB, end)]
  const outputs: Action[] = beam.supportPositionsMm.map((distance, i) => ({ id: `actual-arch-pier-${i}`,
    permanentKn: beam.permanent.reactionsKn[i], variableKn: beam.variable.reactionsKn[i], atXYMm: [beam.a[0] + distance, cap.atMm] }))
  const applied = aggregate(all), delivered = aggregate([...directlySupported, ...outputs]), bridgeApplied = aggregate(bridgeInput)
  const bridgeDelivered = aggregate(outputs)
  const unresolvedBridgeTransverseCoupleKnm = { permanent: bridgeApplied.permanentFirstMomentsKnm[1] - bridgeDelivered.permanentFirstMomentsKnm[1],
    variable: bridgeApplied.variableFirstMomentsKnm[1] - bridgeDelivered.variableFirstMomentsKnm[1] }
  const capSelfKn = steelKnM * (end - start) / 1000
  const padIntervals = [[cutA, opening[0]], [opening[1], cutB]]
  const finitePierGeometryScreen = start <= cutA && cutA < opening[0] && opening[0] < opening[1] && opening[1] < cutB && cutB <= end
    && padIntervals.every(p => p[1] - p[0] >= s.padstoneLengthMm && p[0] >= Math.min(wall.a[0], wall.b[0]) && p[1] <= Math.max(wall.a[0], wall.b[0]))
  const junction = transverseCapLintelIntersection(cap.extentMm, cap.atMm, s.sections.floor.widthMm,
    beams.find(b => b.id === 'service-spine-bridge'))
  const { coplanarServiceLintelEnvelopeOverlap } = junction
  return { schema: 'str-transverse-cap-boundary/1' as const,
    scope: 'Complete short UC stock, actual floor and gross upper wall on its axis extent. Local finite arch bridge plus direct remainder. Concrete pad mass, lower masonry/arch strength, lateral restraint, ties, room/fire/service junctions and whole house are unqualified.',
    geometry: { capExtentXMm: cap.extentMm, axisYMm: cap.atMm, sourceCoreYMm: wall.core, archXMm: opening,
      bridgePhysicalCutsXMm: [cutA, cutB], bridgeReactionCentresXMm: outputs.map(v => v.atXYMm[0]),
      finiteBearingTerritoriesXMm: padIntervals, finitePierGeometryScreen,
      receivingWallAndArchCrownAccepted: false as const },
    stock: { lengthMm: end - start, massKg: (end - start) / 1000 * s.sections.floor.massKgM, permanentKn: capSelfKn },
    serviceLintelJunction: { ...junction,
      basis: 'Untrimmed short cap and retained local service lintel use the same top-bearing datum. These are section envelopes; no cope, level offset, bolted joint, actual contact or transferred force has been selected.',
      gravityBranchesAreUnjoinedAtThisCrossing: coplanarServiceLintelEnvelopeOverlap,
      actualConnectionAndLoadRedistributionAccepted: false as const },
    directRemainderSupportBasis: 'Stock outside the local arch bridge. This geometric partition is not proof of continuous masonry support at the service-lintel crossing or of actual cut/end details.',
    applied, delivered, bridgeApplied, bridgeOutputs: outputs, directlySupported: { actions: directlySupported, ...aggregate(directlySupported) },
    permanentForceResidualKn: delivered.permanentKn - applied.permanentKn, variableForceResidualKn: delivered.variableKn - applied.variableKn,
    unresolvedBridgeTransverseCoupleKnm,
    permanentFirstMomentResidualKnm: delivered.permanentFirstMomentsKnm.map((v, i) => v + (i === 1 ? unresolvedBridgeTransverseCoupleKnm.permanent : 0) - applied.permanentFirstMomentsKnm[i]),
    variableFirstMomentResidualKnm: delivered.variableFirstMomentsKnm.map((v, i) => v + (i === 1 ? unresolvedBridgeTransverseCoupleKnm.variable : 0) - applied.variableFirstMomentsKnm[i]),
    erection: transverseCapErection(erection, widthMm, capSelfKn),
    structuralAcceptance: false as const }
}
