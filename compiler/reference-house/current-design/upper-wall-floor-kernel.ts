import { simpleBeamStatics } from './beam-statics-kernel.js'
import type { SteelPrecastGeometry, SteelPrecastSettings } from './steel-precast-kernel.js'
import type { calculatePrecastFloor } from './precast-floor-kernel.js'

function calculateWallLoads(g: SteelPrecastGeometry, s: SteelPrecastSettings, floor: ReturnType<typeof calculatePrecastFloor>, wholeInternal: boolean) {
  const bayIds = ['east-south', 'east-plant-bath', 'east-bath-north']
  const units = wholeInternal ? floor.units : floor.units.filter(u => bayIds.includes(u.bayId))
  const parts = [
    ...units.map(u => ({ id: u.id, rect: u.rect, direction: u.direction, bearings: u.bearings,
      kind: 'factory-unit' as const })),
    ...(wholeInternal ? floor.closures.flatMap(c => {
      if (c.reactions.length !== 2) return []
      const supports = c.reactions.map(r => floor.topology.supports.find(p => p.id === r.supportId))
      if (supports.some(p => !p) || supports[0]!.axis !== supports[1]!.axis || c.reactions[0].bearingCentreMm === c.reactions[1].bearingCentreMm) return []
      return [{ id: c.id, rect: c.rect, direction: supports[0]!.axis === 'y' ? 'NS' as const : 'EW' as const,
        bearings: c.reactions.map(r => ({ supportId: r.supportId, centreMm: r.bearingCentreMm })), kind: 'joint-closure' as const }]
    }) : floor.closures.filter(c => c.kind === 'grouted-unit-joint' && bayIds.includes(c.references[0])).map(c => {
      const unit = units.find(u => u.bayId === c.references[0])!
      return { id: c.id, rect: c.rect, direction: unit.direction, bearings: unit.bearings, kind: 'joint-closure' as const }
    })),
  ]
  const spine = floor.topology.supports.find(v => v.id === 'service-spine-wall' || v.id === 'service-spine-cap')!
  const rear = g.floorSupportWalls.find(v => v.id === 'rear-east')!
  // Identical axis domain in both orientations. Gross drawing endpoints outside
  // these axes do not acquire fictitious slab-supported mass.
  const domain = wholeInternal ? [
    Math.min(g.floorEnvelopeXYXYMm[0], ...g.upperWalls.flatMap(w => [w.a[0], w.b[0]])),
    Math.min(g.floorEnvelopeXYXYMm[1], ...g.upperWalls.flatMap(w => [w.a[1], w.b[1]])),
    Math.max(g.floorEnvelopeXYXYMm[2], ...g.upperWalls.flatMap(w => [w.a[0], w.b[0]])),
    Math.max(g.floorEnvelopeXYXYMm[3], ...g.upperWalls.flatMap(w => [w.a[1], w.b[1]])),
  ] : [spine.atMm, g.floorEnvelopeXYXYMm[1], g.floorEnvelopeXYXYMm[2], rear.a[1]]
  const walls = g.upperWalls.flatMap(w => {
    const along = w.a[0] !== w.b[0] ? 0 : 1, normal = 1 - along
    if (w.a[normal] !== w.b[normal] || w.a[along] === w.b[along]
      || w.core.length !== 2 || w.faceFinish.length !== 2
      || ![...w.a, ...w.b, ...w.core, ...w.faceFinish].every(Number.isFinite)
      || w.core[0] >= w.core[1] || w.faceFinish.some(v => v < 0)) throw new TypeError(`Unsupported axis-aligned upper masonry ${w.id}`)
    const coreKnM = (w.core[1] - w.core[0]) * s.upperWallHeightMm * s.masonryWeightKnM3 / 1e6
    const finishKnM = w.faceFinish.map(v => v * s.upperWallHeightMm * s.plasterWeightKnM3 / 1e6)
    const lineKnM = coreKnM + finishKnM[0] + finishKnM[1]
    const normalCentroidMm = lineKnM === 0 ? (w.core[0] + w.core[1]) / 2 : (coreKnM * (w.core[0] + w.core[1]) / 2
      + finishKnM[0] * (w.core[0] - w.faceFinish[0] / 2)
      + finishKnM[1] * (w.core[1] + w.faceFinish[1] / 2)) / lineKnM
    const from = Math.max(domain[along], Math.min(w.a[along], w.b[along]))
    const to = Math.min(domain[along + 2], Math.max(w.a[along], w.b[along]))
    if (to <= from || w.a[normal] < domain[normal] || w.a[normal] > domain[normal + 2]) return []
    const directSeats = floor.topology.supports.filter(p => p.axis === (normal === 0 ? 'x' : 'y')
      && normalCentroidMm >= p.atMm - p.widthMm / 2 && normalCentroidMm <= p.atMm + p.widthMm / 2)
      .map(p => ({ id: p.id, from: p.extentMm[0], to: p.extentMm[1], normalBandMm: [p.atMm - p.widthMm / 2, p.atMm + p.widthMm / 2],
        coreNormalBandContained: w.core[0] >= p.atMm - p.widthMm / 2 - 1e-7 && w.core[1] <= p.atMm + p.widthMm / 2 + 1e-7 }))
    const supported = parts.flatMap(p => {
      const pn = p.direction === 'NS' ? 1 : 0, pc = 1 - pn
      const lo = Math.max(from, p.rect[along]), hi = Math.min(to, p.rect[along + 2])
      if (hi <= lo || normalCentroidMm < p.rect[normal] || normalCentroidMm >= p.rect[normal + 2]) return []
      const seatCuts = [...new Set([lo, hi, ...directSeats.flatMap(v => [Math.max(lo, Math.min(hi, v.from)), Math.max(lo, Math.min(hi, v.to))])])].sort((a, b) => a - b)
      return seatCuts.slice(0, -1).flatMap((subLo, i) => {
      const subHi = seatCuts[i + 1], mid = (subLo + subHi) / 2
      if (directSeats.some(v => mid >= v.from && mid <= v.to)) return []
      const forceKn = lineKnM * (subHi - subLo) / 1000
      const at: [number, number] = [0, 0]; at[along] = (subLo + subHi) / 2; at[normal] = normalCentroidMm
      const a = p.bearings[0].centreMm, b = p.bearings[1].centreMm
      const fraction = (at[pn] - a) / (b - a)
      return [{ wallId: w.id, partId: p.id, partKind: p.kind, assignedPartNormalBandMm: [p.rect[normal], p.rect[normal + 2]],
        coreNormalBandContained: w.core[0] >= p.rect[normal] - 1e-7 && w.core[1] <= p.rect[normal + 2] + 1e-7, extentMm: [subLo, subHi], lineKnM, forceKn, atXYMm: at,
        unitLoading: along === pn ? 'distributed' as const : 'point' as const,
        normalExtentMm: along === pn ? [subLo, subHi] : [normalCentroidMm, normalCentroidMm],
        receiverLoading: along === pn ? 'point' as const : 'strip' as const,
        receiverCrossMm: along === pn ? [normalCentroidMm, normalCentroidMm] : [subLo, subHi],
        reactions: p.bearings.map((v, i) => ({ supportId: v.supportId, bearingCentreMm: v.centreMm,
          crossMm: along === pn ? [normalCentroidMm, normalCentroidMm] : [subLo, subHi],
          crossCentreMm: at[pc], forceKn: forceKn * (i ? fraction : 1 - fraction) })),
      }]
      })
    })
    const cuts = [...new Set([from, to, ...supported.flatMap(v => v.extentMm), ...directSeats.flatMap(v => [Math.max(from, Math.min(to, v.from)), Math.max(from, Math.min(to, v.to))])])].sort((a, b) => a - b)
    const directRemainder = cuts.slice(0, -1).flatMap((lo, i) => {
      const hi = cuts[i + 1], mid = (lo + hi) / 2
      const matches = supported.filter(v => v.extentMm[0] <= mid && v.extentMm[1] >= mid)
      if (matches.length > 1) throw new Error(`Upper wall ${w.id} is allocated to overlapping spanning parts`)
      if (matches.length) return []
      const at: [number, number] = [0, 0]; at[along] = mid; at[normal] = normalCentroidMm
      return [{ extentMm: [lo, hi], permanentKn: lineKnM * (hi - lo) / 1000, atXYMm: at,
        collinearReceiverCandidates: directSeats.filter(v => mid >= v.from && mid <= v.to).map(v => v.id),
        actualReceiverAndStrengthAccepted: false as const }]
    })
    const centre: [number, number] = [0, 0]; centre[along] = (from + to) / 2; centre[normal] = normalCentroidMm
    return [{ id: w.id, alongAxis: along, axisNormalMm: w.a[normal], extentMm: [from, to],
      coreMm: w.core, faceFinishMm: w.faceFinish, heightBudgetMm: s.upperWallHeightMm,
      lineKnM, normalCentroidMm, grossPermanentKn: lineKnM * (to - from) / 1000, grossCentroidXYMm: centre,
      directSeatFootprints: directSeats.filter(p => p.from < to && p.to > from), supported, directRemainder }]
  })
  const footprintDiagnostics = walls.flatMap(w => [
    ...w.directSeatFootprints.filter(p => !p.coreNormalBandContained).map(p => ({ code: 'STR_WALL_CORE_OVERHANGS_LINE_RECEIVER',
      objectId: `FIRST/${w.id}`, interfaceId: p.id, coreNormalBandMm: w.coreMm, receiverNormalBandMm: p.normalBandMm,
      message: `The full core of FIRST/${w.id} projects beyond ${p.id}. Its centroid-line reaction is not a full-width bearing or load-spread proof.` })),
    ...w.supported.filter(p => !p.coreNormalBandContained).map(p => ({ code: 'STR_WALL_FOOTPRINT_DISTRIBUTION_REQUIRED',
      objectId: `FIRST/${w.id}`, interfaceId: p.partId, coreNormalBandMm: w.coreMm, receiverNormalBandMm: p.assignedPartNormalBandMm,
      message: `The core of FIRST/${w.id} crosses the normal edge of ${p.partId}. Actual unit/joint load distribution needs resolution beyond this centroid-line budget.` })),
  ])
  const actions = walls.flatMap(w => w.supported)
  const receiverLoads = actions.flatMap(a => a.reactions.map(r => ({
    id: `${a.wallId}/${a.partId}/${r.supportId}`, wallId: a.wallId, partId: a.partId,
    supportId: r.supportId, kind: a.receiverLoading, crossMm: r.crossMm, crossCentreMm: r.crossCentreMm,
    bearingCentreMm: r.bearingCentreMm, permanentKn: r.forceKn, variableKn: 0,
  })))
  const productDemands = units.map(u => {
    const n = u.direction === 'NS' ? 1 : 0, start = u.rect[n], own = actions.filter(a => a.partId === u.id)
    const support: [number, number] = [u.bearings[0].centreMm - start, u.bearings[1].centreMm - start]
    const analyse = (gf: number, qf: number, includeWalls: boolean) => simpleBeamStatics(u.lengthMm, [
      { fromMm: 0, toMm: u.lengthMm, knM: (gf * u.permanentKn + qf * u.variableKn) * 1000 / u.lengthMm },
      ...(includeWalls ? own.filter(a => a.unitLoading === 'distributed').map(a => ({ fromMm: a.normalExtentMm[0] - start,
        toMm: a.normalExtentMm[1] - start, knM: gf * a.lineKnM })) : []),
    ], includeWalls ? own.filter(a => a.unitLoading === 'point').map(a => ({ atMm: a.atXYMm[n] - start, kn: gf * a.forceKn })) : [], support).summary
    return { id: u.id, lengthMm: u.lengthMm, bearingSpanMm: u.bearingSpanMm, wallActionIds: own.map(a => `${a.wallId}/${a.partId}`),
      permanent: analyse(1, 0, true), variable: analyse(0, 1, true), ultimate: analyse(s.permanentFactor, s.variableFactor, true),
      floorOnlyUltimateControl: analyse(s.permanentFactor, s.variableFactor, false),
      stiffnessPrestressShearAndResistanceAccepted: false as const, adjacentJointLoadRedistributionIncluded: false as const }
  })
  const appliedKn = actions.reduce((n, a) => n + a.forceKn, 0)
  const appliedFirstMomentsKnm = [0, 1].map(axis => actions.reduce((n, a) => n + a.forceKn * a.atXYMm[axis] / 1000, 0))
  const reactedFirstMomentsKnm = [0, 1].map(axis => receiverLoads.reduce((n, a) => {
    const p = floor.topology.supports.find(p => p.id === a.supportId)!
    return n + a.permanentKn * ((axis === 0 ? p.axis === 'x' : p.axis === 'y') ? a.bearingCentreMm : a.crossCentreMm) / 1000
  }, 0))
  const grossPermanentKn = walls.reduce((n, w) => n + w.grossPermanentKn, 0)
  const direct = walls.flatMap(w => w.directRemainder)
  const inventoryFirstMomentsKnm = [0, 1].map(axis => walls.reduce((n, w) => n + w.grossPermanentKn * w.grossCentroidXYMm[axis] / 1000, 0))
  const allocatedFirstMomentsKnm = [0, 1].map(axis => appliedFirstMomentsKnm[axis]
    + direct.reduce((n, a) => n + a.permanentKn * a.atXYMm[axis] / 1000, 0))
  return { axisDomainXYXYMm: domain, walls, actions, receiverLoads, productDemands, footprintDiagnostics,
    loadPlacementBasis: 'Centroid-line gravity and first moments, not full-width contact or adjacent unit/joint redistribution' as const,
    inventory: { grossPermanentKn, spanningPermanentKn: appliedKn,
      directRemainderPermanentKn: direct.reduce((n, a) => n + a.permanentKn, 0),
      forceResidualKn: appliedKn + direct.reduce((n, a) => n + a.permanentKn, 0) - grossPermanentKn,
      inventoryFirstMomentsKnm, firstMomentResidualKnm: allocatedFirstMomentsKnm.map((v, i) => v - inventoryFirstMomentsKnm[i]),
      directRemainderIsNotAnAcceptedLoadPath: true as const },
    gravity: { appliedKn, reactedKn: receiverLoads.reduce((n, a) => n + a.permanentKn, 0), appliedFirstMomentsKnm, reactedFirstMomentsKnm,
      forceResidualKn: receiverLoads.reduce((n, a) => n + a.permanentKn, 0) - appliedKn,
      firstMomentResidualKnm: reactedFirstMomentsKnm.map((v, i) => v - appliedFirstMomentsKnm[i]) },
    floorLayerMassChanged: false as const, wholeHouseWallInventoryJoined: false as const,
    productAndJointLoadTransferAccepted: false as const }
}

/** Retained eastern comparison: unchanged source domain and quantities. */
export function calculateEastUpperWallLoads(g: SteelPrecastGeometry, s: SteelPrecastSettings, floor: ReturnType<typeof calculatePrecastFloor>) {
  return { schema: 'str-east-upper-wall-transfer/1' as const,
    scope: 'Gross source wall portions on eastern factory bodies and associated grouted joints. No opening/intersection deductions; selected height/density budgets. Other wall portions, direct upper-wall beams, roof and complete house mass are separate.',
    ...calculateWallLoads(g, s, floor, false) }
}

/** All source INTERNAL wall axis intervals; enclosure and roof are not inferred. */
export function calculateWholeInternalUpperWallLoads(g: SteelPrecastGeometry, s: SteelPrecastSettings, floor: ReturnType<typeof calculatePrecastFloor>) {
  return { schema: 'str-whole-internal-upper-wall-transfer/1' as const,
    scope: 'All source internal upper-wall axis intervals at authored gross height/density/finish budgets. No opening or intersection deductions. Exterior/court enclosure, roof, actual receiver resistance and complete house mass remain separate.',
    ...calculateWallLoads(g, s, floor, true), wholeInternalWallInventoryJoined: true as const }
}
