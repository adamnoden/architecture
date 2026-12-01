import type { SteelPrecastGeometry, SteelPrecastSettings } from './steel-precast-kernel.js'
import type { calculatePrecastFloor } from './precast-floor-kernel.js'
import type { calculateSteelStability } from './steel-stability-kernel.js'

/** Independent transverse strips on a linear, compression-only bed. Demand only. */
export function transverseStripContact(forceKnM: number, momentKnmM: number, widthMm: number) {
  if (![forceKnM, momentKnmM, widthMm].every(Number.isFinite) || forceKnM < 0 || widthMm <= 0) {
    throw new TypeError('Finite nonnegative strip force, finite moment and positive bed width required')
  }
  const eccentricityMm = forceKnM ? momentKnmM * 1000 / forceKnM : 0
  const noContact = forceKnM === 0 ? momentKnmM !== 0 : Math.abs(eccentricityMm) >= widthMm / 2
  if (noContact) return { equilibriumAvailable: false, eccentricityMm: forceKnM ? eccentricityMm : null,
    contactWidthMm: null, minimumPressureMpa: null, peakPressureMpa: null, pressureResistanceAccepted: false as const }
  const full = Math.abs(eccentricityMm) <= widthMm / 6
  const contactWidthMm = full ? widthMm : 3 * (widthMm / 2 - Math.abs(eccentricityMm))
  return { equilibriumAvailable: true, eccentricityMm, contactWidthMm,
    minimumPressureMpa: full ? forceKnM / widthMm * (1 - 6 * Math.abs(eccentricityMm) / widthMm) : 0,
    peakPressureMpa: full ? forceKnM / widthMm * (1 + 6 * Math.abs(eccentricityMm) / widthMm) : 2 * forceKnM / contactWidthMm,
    pressureResistanceAccepted: false as const }
}

interface Beam {
  readonly id: string
  readonly a: readonly [number, number]
  readonly b: readonly [number, number]
  readonly sourceAxisDomainMm: readonly [number, number]
  readonly supportPositionsMm: readonly [number, number]
  readonly section: { readonly massKgM: number }
  readonly permanent: { readonly reactionsKn: readonly number[] }
  readonly variable: { readonly reactionsKn: readonly number[] }
}
interface Action {
  readonly id: string
  readonly permanentKn: number
  readonly variableKn: number
  readonly atXYMm: readonly [number, number]
}
const aggregate = (actions: readonly Action[]) => ({
  permanentKn: actions.reduce((n, a) => n + a.permanentKn, 0),
  variableKn: actions.reduce((n, a) => n + a.variableKn, 0),
  permanentFirstMomentsKnm: [0, 1].map(axis => actions.reduce((n, a) => n + a.permanentKn * a.atXYMm[axis] / 1000, 0)),
  variableFirstMomentsKnm: [0, 1].map(axis => actions.reduce((n, a) => n + a.variableKn * a.atXYMm[axis] / 1000, 0)),
})

/** Complete cap stock and a transparent gravity cut. No torsional redistribution is invented. */
export function calculateServiceSpine(g: SteelPrecastGeometry, s: SteelPrecastSettings,
  floor: ReturnType<typeof calculatePrecastFloor>, beams: readonly Beam[], stability: ReturnType<typeof calculateSteelStability>) {
  const receiver = floor.receiverLoads.find(p => p.id === 'service-spine-cap')
  const wall = g.floorSupportWalls.find(w => w.id === 'service-spine')
  const bridges = beams.filter(b => b.id === 'service-spine-bridge')
  const bath = beams.find(b => b.id === 'bath-north')
  if (!receiver || !wall || !bath || bridges.length !== 1 || receiver.openingsMm.length !== 1
    || receiver.axis !== 'x' || receiver.material !== 'steel' || wall.a[0] !== receiver.atMm || wall.b[0] !== receiver.atMm) {
    throw new TypeError('Service cap requires its located steel receiver, one actual door bridge, bath transfer and vertical masonry wall')
  }
  const bridge = bridges[0], [start, end] = receiver.extentMm, bridgeExtent = [bridge.a[1], bridge.b[1]] as const
  const bridgeLoadExtent = bridge.sourceAxisDomainMm
  const bridgeSupportAxes = bridge.supportPositionsMm.map(offset => bridge.a[1] + offset)
  const widthMm = wall.core[1] - wall.core[0], x = receiver.atMm
  if (wall.core.length !== 2 || !wall.core.every(Number.isFinite) || widthMm <= 0 || widthMm > s.sections.floor.widthMm
    || (wall.core[0] + wall.core[1]) / 2 !== x
    || start >= bridgeExtent[0] || bridgeExtent[0] >= bridgeExtent[1] || bridgeExtent[1] >= end
    || ![...bridgeLoadExtent, ...bridgeSupportAxes].every(Number.isFinite)
    || bridgeLoadExtent[0] < bridgeExtent[0] || bridgeLoadExtent[0] >= bridgeLoadExtent[1] || bridgeLoadExtent[1] > bridgeExtent[1]
    || bridgeSupportAxes[0] < bridgeExtent[0] || bridgeSupportAxes[0] >= bridgeSupportAxes[1] || bridgeSupportAxes[1] > bridgeExtent[1]
    || bridge.a[0] !== x || bridge.b[0] !== x || bath.a[0] !== x || bath.a[1] < start || bath.a[1] > end
    || bridge.section.massKgM !== s.sections.floor.massKgM
    || receiver.loads.some(r => r.crossMm[0] < start || r.crossMm[1] > end || r.crossMm[0] >= r.crossMm[1])) {
    throw new TypeError('Unsupported finite service cap, centred wall bed within its flange, bridge or incoming bath geometry')
  }
  const steelKnM = s.sections.floor.massKgM * 9.81 / 1000
  const steel = (id: string, lo: number, hi: number): Action => ({ id,
    permanentKn: steelKnM * (hi - lo) / 1000, variableKn: 0, atXYMm: [x, (lo + hi) / 2] })
  const floorActions = (lo: number, hi: number): Action[] => receiver.loads.flatMap(r => {
    const a = Math.max(lo, r.crossMm[0]), b = Math.min(hi, r.crossMm[1])
    if (a >= b) return []
    const fraction = (b - a) / (r.crossMm[1] - r.crossMm[0])
    return [{ id: `floor/${r.partId}`, permanentKn: r.permanentKn * fraction, variableKn: r.variableKn * fraction,
      atXYMm: [r.bearingCentreMm, (a + b) / 2] as const }]
  })
  const applied = [...floorActions(start, end), steel('complete-cap-selfweight', start, end)]
  const bridgeInput = [...floorActions(...bridgeLoadExtent), steel('bridge-selfweight', ...bridgeExtent)]
  // Retained action territory and physical steel stock have different ends.
  // Partition each once; extending a seat does not extend its floor-load domain.
  const directFloorRanges = [[start, bridgeLoadExtent[0]], [bridgeLoadExtent[1], end]]
  const directSteelRanges = [[start, bridgeExtent[0]], [bridgeExtent[1], end]]
  const directlySupported = [...directFloorRanges.flatMap(([lo, hi]) => floorActions(lo, hi)),
    ...directSteelRanges.map(([lo, hi], i) => steel(`direct-cap-selfweight-${i}`, lo, hi))]
  const bridgeOutputs: Action[] = bridgeSupportAxes.map((y, i) => ({ id: `door-pier-${i}`,
    permanentKn: bridge.permanent.reactionsKn[i], variableKn: bridge.variable.reactionsKn[i], atXYMm: [x, y] }))
  const bridgeIn = aggregate(bridgeInput), bridgeOut = aggregate(bridgeOutputs), capIn = aggregate(applied)
  // Moving the eccentric floor action onto the beam axis leaves a free transverse couple.
  // Keep it explicit at the boundary; no share is assigned to an unmodelled end restraint.
  const unresolvedBridgeFirstMomentCoupleKnm = {
    permanent: bridgeIn.permanentFirstMomentsKnm[0] - bridgeOut.permanentFirstMomentsKnm[0],
    variable: bridgeIn.variableFirstMomentsKnm[0] - bridgeOut.variableFirstMomentsKnm[0],
  }
  const delivered = aggregate([...directlySupported, ...bridgeOutputs])
  const residual = (key: 'permanent' | 'variable') => ({
    forceKn: delivered[`${key}Kn`] - capIn[`${key}Kn`],
    firstMomentsKnm: delivered[`${key}FirstMomentsKnm`].map((v, axis) => v
      + (axis === 0 ? unresolvedBridgeFirstMomentCoupleKnm[key] : 0) - capIn[`${key}FirstMomentsKnm`][axis]),
  })
  const bathAction: Action = { id: 'bath-west-transfer', permanentKn: bath.permanent.reactionsKn[0],
    variableKn: bath.variable.reactionsKn[0], atXYMm: bath.a }
  const receivingWall = aggregate([...applied, bathAction])

  // Enumerate all sampled placement/subset choices locally, rather than assuming
  // the globally largest torque also supplies the largest local contact demand.
  const bodies = stability.bodies.filter(b => b.cases.some(c => c.reactions.some(r => r.supportId === receiver.id)))
  const cuts = [...new Set([start, end, ...bridgeExtent, ...bodies.flatMap(b => [...b.crossMm])])].sort((a, b) => a - b)
  const strips = cuts.slice(0, -1).flatMap((lo, i) => {
    const hi = cuts[i + 1], mid = (lo + hi) / 2
    if (lo < start || hi > end || (mid > bridgeExtent[0] && mid < bridgeExtent[1])) return []
    const active = bodies.filter(b => b.crossMm[0] <= lo && b.crossMm[1] >= hi)
    const envelope = (placement: boolean) => {
      let patternsEvaluated = 0, lossOfContactPatterns = 0
      let governing = { forceKnM: steelKnM, momentKnmM: 0, pieces: [] as { partId: string; shiftMm: number }[],
        contact: transverseStripContact(steelKnM, 0, widthMm) }
      const visit = (index: number, force: number, moment: number, pieces: { partId: string; shiftMm: number }[]) => {
        if (index === active.length) {
          patternsEvaluated++
          const contact = transverseStripContact(force, moment, widthMm)
          if (!contact.equilibriumAvailable) lossOfContactPatterns++
          if (!contact.equilibriumAvailable || (governing.contact.equilibriumAvailable
            && contact.peakPressureMpa! > governing.contact.peakPressureMpa!)) governing = { forceKnM: force, momentKnmM: moment, pieces, contact }
          return
        }
        const body = active[index], lengthM = (body.crossMm[1] - body.crossMm[0]) / 1000
        visit(index + 1, force, moment, pieces) // This body has not yet been placed.
        for (const c of body.cases.filter(c => c.compressionContacts && (placement || c.shiftMm === 0))) {
          const r = c.reactions.find(r => r.supportId === receiver.id)!
          visit(index + 1, force + r.reactionKn / lengthM,
            moment + r.reactionKn / lengthM * (r.bearingCentreMm - x) / 1000,
            [...pieces, { partId: body.id, shiftMm: c.shiftMm }])
        }
      }
      visit(0, steelKnM, 0, [])
      return { patternsEvaluated, lossOfContactPatterns, ...governing }
    }
    return [{ extentYMm: [lo, hi], activeBodyIds: active.map(b => b.id), nominal: envelope(false), sampledPlacement: envelope(true) }]
  })
  return { schema: 'str-service-spine-boundary/1' as const,
    scope: 'Located floor actions, complete untrimmed cap stock and separate bath transfer. Excludes wall/upper/roof gravity, connections, actual cut/joint detailing and installed restraint.',
    geometry: { axisXMm: x, capExtentYMm: [start, end], doorYMm: receiver.openingsMm[0], bridgeSupportAxesYMm: bridgeSupportAxes,
      bridgeStockExtentYMm: bridgeExtent, bridgeLoadExtentYMm: bridgeLoadExtent,
      sourceWallCoreXMm: wall.core, wallWidthMm: widthMm },
    capStock: { lengthMm: end - start, massKg: (end - start) / 1000 * s.sections.floor.massKgM,
      permanentKn: steelKnM * (end - start) / 1000, atXYMm: [x, (start + end) / 2],
      outsideBridgePermanentKn: steelKnM * (end - start - (bridgeExtent[1] - bridgeExtent[0])) / 1000,
      jointCutsAndCompleteSteelInventoryAccepted: false as const },
    capApplied: capIn, appliedActions: applied,
    bridge: { applied: bridgeIn, outputs: bridgeOutputs, delivered: bridgeOut, unresolvedBridgeFirstMomentCoupleKnm,
      torsionDistributionAndPierBearingsAccepted: false as const },
    directlySupported: { ...aggregate(directlySupported), actions: directlySupported },
    capBoundary: { delivered, permanentResidual: residual('permanent'), variableResidual: residual('variable'),
      unresolvedBridgeFirstMomentCoupleKnm, actualRestraintAccepted: false as const },
    receivingWall: { ...receivingWall, bathAction, bathCapCrossingOrDirectBearingAccepted: false as const,
      completeMasonryAndGroundActionsJoined: false as const },
    erectionBed: { basis: 'Independent transverse strips outside the door-bridge model span; complete cap own weight plus each local subset and sampled body shift. Rigid transverse cap on linear compression-only bedding; no longitudinal torsional redistribution or substrate flexibility.',
      placementDomain: 'All local subsets of nominal or supplied discrete spanwise body positions. Pairwise body interference and continuous installation tolerances are not checked. Site grout, finishes, imposed load, bath/stair erection, wind and impact are excluded.',
      strips, pairwiseBodyInterferenceChecked: false as const, bridgeBedAndEndCouplesSolved: false as const,
      pressureResistanceAndInstallationAccepted: false as const },
    structuralAcceptance: false as const }
}
