import type { calculatePrecastFloor } from './precast-floor-kernel.js'

export interface SteelSection {
  readonly id: string
  readonly depthMm: number
  readonly widthMm: number
  readonly massKgM: number
  readonly ixxCm4: number
  readonly iyyCm4: number
  readonly webThicknessMm: number
  readonly flangeThicknessMm: number
  readonly rootRadiusMm: number
  readonly plasticModulusCm3: number
  readonly warpingDm6: number
  readonly torsionCm4: number
  readonly areaCm2: number
}
const sectionNumbers = ['depthMm', 'widthMm', 'massKgM', 'ixxCm4', 'iyyCm4', 'webThicknessMm',
  'flangeThicknessMm', 'rootRadiusMm', 'plasticModulusCm3', 'warpingDm6', 'torsionCm4', 'areaCm2'] as const
export function admitSteelSection(input: unknown): SteelSection {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected explicit rolled I/H section properties')
  const s = input as SteelSection
  if (Object.keys(s).sort().join(',') !== ['id', ...sectionNumbers].sort().join(',')
    || typeof s.id !== 'string' || !s.id.trim() || sectionNumbers.some(k => !Number.isFinite(s[k]) || s[k] <= 0)
    || s.widthMm <= s.webThicknessMm + 2 * s.rootRadiusMm
    || s.depthMm <= 2 * (s.flangeThicknessMm + s.rootRadiusMm)) throw new TypeError('Unsupported positive rolled section properties')
  return structuredClone(s)
}

export interface SteelStabilitySettings {
  readonly schema: 'str-steel-stability-settings/1'
  readonly shearModulusMpa: number
  readonly crossSectionResistanceFactor: number
  readonly memberResistanceFactor: number
}
export function admitSteelStabilitySettings(input: unknown): SteelStabilitySettings {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected steel stability settings')
  const s = input as SteelStabilitySettings
  if (Object.keys(s).sort().join(',') !== 'crossSectionResistanceFactor,memberResistanceFactor,schema,shearModulusMpa'
    || s.schema !== 'str-steel-stability-settings/1' || !Number.isFinite(s.shearModulusMpa) || s.shearModulusMpa <= 0
    || !Number.isFinite(s.crossSectionResistanceFactor) || s.crossSectionResistanceFactor < 1
    || !Number.isFinite(s.memberResistanceFactor) || s.memberResistanceFactor < 1) throw new TypeError('Unsupported steel stability settings')
  return structuredClone(s)
}

/** SCI P362 Table 5.1 rounded limits, pure major-axis bending only; no axial force or torsion. */
export function classifyRolledSection(section: SteelSection, yieldMpa: number) {
  const s = admitSteelSection(section)
  if (!Number.isFinite(yieldMpa) || yieldMpa <= 0) throw new TypeError('Expected positive authored yield strength')
  const flangeOutstandMm = (s.widthMm - s.webThicknessMm - 2 * s.rootRadiusMm) / 2
  const clearWebMm = s.depthMm - 2 * (s.flangeThicknessMm + s.rootRadiusMm)
  const flangeRatio = flangeOutstandMm / s.flangeThicknessMm, webRatio = clearWebMm / s.webThicknessMm
  // The next higher tabulated strength is conservative between the two published columns.
  const strengthColumnMpa = yieldMpa <= 275 ? 275 : yieldMpa <= 355 ? 355 : null
  const flangeLimits = strengthColumnMpa === 275 ? [8, 9, 12] : [7, 8, 11]
  const webLimits = strengthColumnMpa === 275 ? [66, 76, 114] : [58, 67, 100]
  const grade = (ratio: number, limits: number[]) => { const index = limits.findIndex(v => ratio <= v); return index < 0 ? 4 : index + 1 }
  const flangeClass = strengthColumnMpa === null ? null : grade(flangeRatio, flangeLimits)
  const webClass = strengthColumnMpa === null ? null : grade(webRatio, webLimits)
  return { basis: 'SCI P362 Table 5.1; rounded tabular limits; pure bending' as const,
    flangeOutstandMm, clearWebMm, flangeRatio, webRatio, strengthColumnMpa,
    flangeLimits: strengthColumnMpa === null ? null : flangeLimits, webLimits: strengthColumnMpa === null ? null : webLimits,
    flangeClass, webClass, sectionClass: flangeClass === null || webClass === null ? null : Math.max(flangeClass, webClass) }
}

export interface UnrestrainedBeamInput {
  readonly lengthMm: number
  readonly elasticModulusMpa: number
  readonly shearModulusMpa: number
  readonly yieldMpa: number
  readonly memberResistanceFactor: number
  readonly crossSectionResistanceFactor: number
  readonly ultimateMomentKnm: number
  readonly ultimateShearKn: number
  readonly uniformMomentFactor: number
  readonly endConnection: 'bearing-only' | 'positive-bottom-flange'
  readonly loading: 'top-flange' | 'normal'
}

/** SCI P360 (2011), equations 2.13, 2.18–2.20 and section 3.3. Conditional unnotched-member comparison. */
export function unrestrainedRolledBeam(section: SteelSection, input: UnrestrainedBeamInput) {
  const s = admitSteelSection(section), v = input
  if ([v.lengthMm, v.elasticModulusMpa, v.shearModulusMpa, v.yieldMpa, v.memberResistanceFactor,
    v.crossSectionResistanceFactor, v.uniformMomentFactor].some(n => !Number.isFinite(n) || n <= 0)
    || v.memberResistanceFactor < 1 || v.crossSectionResistanceFactor < 1 || v.uniformMomentFactor < 1
    || [v.ultimateMomentKnm, v.ultimateShearKn].some(n => !Number.isFinite(n) || n < 0)
    || !['bearing-only', 'positive-bottom-flange'].includes(v.endConnection) || !['top-flange', 'normal'].includes(v.loading)) {
    throw new TypeError('Unsupported finite unrestrained beam comparison')
  }
  const classification = classifyRolledSection(s, v.yieldMpa)
  const lengthFactor = (v.endConnection === 'bearing-only' ? 1.2 : 1) + (v.loading === 'top-flange' ? .2 : 0)
  const effectiveLengthMm = lengthFactor * v.lengthMm + 2 * s.depthMm
  const iz = s.iyyCm4 * 1e4, it = s.torsionCm4 * 1e4, iw = s.warpingDm6 * 1e12
  const elasticCriticalMomentKnm = v.uniformMomentFactor * Math.PI / effectiveLengthMm
    * Math.sqrt(v.elasticModulusMpa * iz * v.shearModulusMpa * it)
    * Math.sqrt(1 + Math.PI ** 2 * v.elasticModulusMpa * iw / (effectiveLengthMm ** 2 * v.shearModulusMpa * it)) / 1e6
  const elasticModulusMm3 = 2 * s.ixxCm4 * 1e4 / s.depthMm
  const modulusMm3 = classification.sectionClass === null || classification.sectionClass === 4 ? null
    : classification.sectionClass <= 2 ? s.plasticModulusCm3 * 1e3 : elasticModulusMm3
  const slenderness = modulusMm3 === null ? null : Math.sqrt(modulusMm3 * v.yieldMpa / (elasticCriticalMomentKnm * 1e6))
  const aspectRatio = s.depthMm / s.widthMm, curve = aspectRatio <= 2 ? 'b' : aspectRatio <= 3.1 ? 'c' : 'd'
  const alpha = curve === 'b' ? .34 : curve === 'c' ? .49 : .76, beta = .75, plateau = .4
  const phi = slenderness === null ? null : .5 * (1 + alpha * (slenderness - plateau) + beta * slenderness ** 2)
  const reduction = slenderness === null ? null : slenderness <= plateau ? 1
    : Math.min(1, 1 / slenderness ** 2, 1 / (phi! + Math.sqrt(phi! ** 2 - beta * slenderness ** 2)))
  const bucklingResistanceKnm = modulusMm3 === null ? null : reduction! * modulusMm3 * v.yieldMpa / v.memberResistanceFactor / 1e6
  const shearAreaMm2 = s.areaCm2 * 100 - 2 * s.widthMm * s.flangeThicknessMm
    + (s.webThicknessMm + 2 * s.rootRadiusMm) * s.flangeThicknessMm
  if (shearAreaMm2 <= 0) throw new TypeError('Nonpositive rolled-section shear area')
  const plasticShearResistanceKn = shearAreaMm2 * v.yieldMpa / (Math.sqrt(3) * v.crossSectionResistanceFactor * 1000)
  const shearRatio = v.ultimateShearKn / plasticShearResistanceKn
  const momentRatio = bucklingResistanceKnm === null ? null : v.ultimateMomentKnm / bucklingResistanceKnm
  return { endConnection: v.endConnection, loading: v.loading, comparisonLengthMm: v.lengthMm,
    uniformMomentFactor: v.uniformMomentFactor, lengthFactor, effectiveLengthMm, classification,
    elasticCriticalMomentKnm, modulusMm3, curve, alpha, beta, plateau, slenderness, phi, reduction,
    bucklingResistanceKnm, ultimateMomentKnm: v.ultimateMomentKnm, momentRatio,
    shearAreaMm2, plasticShearResistanceKn, ultimateShearKn: v.ultimateShearKn, shearRatio,
    shearInteractionMayBeIgnoredInThisPureBendingComparison: shearRatio <= .5,
    screen: momentRatio === null ? 'unsupported-section-class' as const : shearRatio > .5 ? 'shear-interaction-required' as const
      : momentRatio > 1 ? 'fails-buckling-comparison' as const : 'within-buckling-comparison' as const,
    installedRestraintAndMemberAcceptance: false as const }
}

export interface ErectionPiece {
  readonly partId: string
  readonly cases: readonly { readonly shiftMm: number; readonly reactionKn: number; readonly eccentricityMm: number }[]
}
/** Any subset may have been placed. Opposite-signed actions cannot cancel a one-sided erection stage. */
export function erectionTorqueEnvelope(pieces: readonly ErectionPiece[]) {
  if (new Set(pieces.map(p => p.partId)).size !== pieces.length || pieces.some(p => !p.partId || p.cases.length === 0
    || new Set(p.cases.map(c => c.shiftMm)).size !== p.cases.length
    || !p.cases.some(c => c.shiftMm === 0) || p.cases.some(c => ![c.shiftMm, c.reactionKn, c.eccentricityMm].every(Number.isFinite) || c.reactionKn < 0))) {
    throw new TypeError('Expected unique erection pieces with finite compression reactions and a nominal case')
  }
  const torque = (c: ErectionPiece['cases'][number]) => c.reactionKn * c.eccentricityMm / 1000
  const pattern = (direction: -1 | 1, placement: boolean) => {
    const selected = pieces.flatMap(p => {
      const cases = placement ? p.cases : p.cases.filter(c => c.shiftMm === 0)
      const c = cases.reduce((a, b) => direction * torque(b) > direction * torque(a) ? b : a)
      return direction * torque(c) > 1e-12 ? [{ partId: p.partId, ...c, torqueKnm: torque(c) }] : []
    })
    return { pieces: selected, reactionKn: selected.reduce((n, p) => n + p.reactionKn, 0),
      torqueKnm: selected.reduce((n, p) => n + p.torqueKnm, 0) }
  }
  const nominalPositive = pattern(1, false), nominalNegative = pattern(-1, false)
  const shiftedPositive = pattern(1, true), shiftedNegative = pattern(-1, true)
  const nominal = pieces.map(p => p.cases.find(c => c.shiftMm === 0)!)
  return { pieceCount: pieces.length, allPlacedNominalReactionKn: nominal.reduce((n, c) => n + c.reactionKn, 0),
    allPlacedNominalTorqueKnm: nominal.reduce((n, c) => n + torque(c), 0),
    maximumSingleNominalPieceTorqueKnm: Math.max(0, ...nominal.map(c => Math.abs(torque(c)))),
    nominal: { positiveFirst: nominalPositive, negativeFirst: nominalNegative,
      maximumAbsoluteTorqueKnm: Math.max(nominalPositive.torqueKnm, -nominalNegative.torqueKnm) },
    placementChallenge: { basis: 'Maximum over the supplied discrete positions; not a continuous placement interval bound.' as const,
      positiveFirst: shiftedPositive, negativeFirst: shiftedNegative,
      maximumAbsoluteTorqueKnm: Math.max(shiftedPositive.torqueKnm, -shiftedNegative.torqueKnm) },
    erectionSequenceAndRestraintAccepted: false as const }
}

type Floor = ReturnType<typeof calculatePrecastFloor>
export interface StabilityMember {
  readonly sourceAxisDomainMm?: readonly [number, number]
  readonly id: string
  readonly section: SteelSection
  readonly a: readonly [number, number]
  readonly b: readonly [number, number]
  readonly spanMm: number
  readonly supportSpanMm: number
  readonly floorReceiverId: string | null
  readonly ultimate: { readonly maximumMomentKnm: number; readonly maximumShearKn: number; readonly minimumSignedMomentKnm: number }
}
interface StabilitySettings {
  readonly stability: SteelStabilitySettings
  readonly steelEMpa: number
  readonly steelYieldMpa: number
  readonly bearingToleranceEachMm: number
  readonly permanentFactor: number
  readonly variableFactor: number
  readonly plankDepthMm: number
  readonly layout: { readonly solidConcreteWeightKnM3: number }
}

/** Own weight of located prefab bodies only. Shift the body and recompute both contact centres and reactions. */
export function calculateSteelStability(members: readonly StabilityMember[], floor: Floor, s: StabilitySettings, sourceBudgetComparisonApplicable = true,
  withheldReason: 'withheld-for-joint-edit' | 'withheld-for-envelope-core-addition' = 'withheld-for-joint-edit') {
  const getSupport = (id: string) => { const support = floor.topology.supports.find(v => v.id === id); if (!support) throw new Error(`Missing erection support ${id}`); return support }
  const bodies = [
    ...floor.units.map(u => ({ id: u.id, kind: u.type, rect: u.rect, normalAxis: u.direction === 'EW' ? 0 : 1,
      selfWeightKn: u.areaM2 * u.selfWeightKnM2, supportIds: u.reactions.map(r => r.supportId) })),
    ...floor.closures.filter(c => c.kind === 'precast-head-block-on-bath-beam').map(c => ({ id: c.id, kind: c.kind, rect: c.rect,
      normalAxis: getSupport(c.reactions[0].supportId).axis === 'x' ? 0 : 1,
      selfWeightKn: c.areaM2 * s.plankDepthMm / 1000 * s.layout.solidConcreteWeightKnM3,
      supportIds: c.reactions.map(r => r.supportId) })),
  ].map(body => {
    const n = body.normalAxis, cross = 1 - n, crossMm = [body.rect[cross], body.rect[cross + 2]] as const
    const cases = [...new Set([0, -s.bearingToleranceEachMm, s.bearingToleranceEachMm])].map(shiftMm => {
      const lo = body.rect[n] + shiftMm, hi = body.rect[n + 2] + shiftMm, centroidMm = (lo + hi) / 2
      const contacts = body.supportIds.map(id => {
        const p = getSupport(id), fromMm = Math.max(lo, p.atMm - p.widthMm / 2), toMm = Math.min(hi, p.atMm + p.widthMm / 2)
        return { supportId: id, fromMm, toMm, bearingLengthMm: Math.max(0, toMm - fromMm), centreMm: (fromMm + toMm) / 2 }
      })
      const validContacts = contacts.every(c => c.bearingLengthMm > 0)
        && (contacts.length === 1 ? centroidMm > contacts[0].fromMm && centroidMm < contacts[0].toMm : contacts[1].centreMm > contacts[0].centreMm)
      const rightFraction = validContacts && contacts.length === 2 ? (centroidMm - contacts[0].centreMm) / (contacts[1].centreMm - contacts[0].centreMm) : null
      const reactions = !validContacts ? [] : contacts.map((c, i) => ({ supportId: c.supportId, crossMm,
        bearingCentreMm: contacts.length === 1 ? centroidMm : c.centreMm,
        reactionKn: body.selfWeightKn * (contacts.length === 1 ? 1 : i ? rightFraction! : 1 - rightFraction!) }))
      const compressionContacts = validContacts && reactions.every(r => r.reactionKn >= 0)
      return { shiftMm, centroidMm, contacts, compressionContacts, reactions,
        forceResidualKn: validContacts ? reactions.reduce((v, r) => v + r.reactionKn, 0) - body.selfWeightKn : null,
        normalFirstMomentResidualKnm: validContacts ? (reactions.reduce((v, r) => v + r.reactionKn * r.bearingCentreMm, 0) - body.selfWeightKn * centroidMm) / 1000 : null }
    })
    return { ...body, crossMm, cases }
  })
  const piecesFor = (supportId: string, axisMm: number, extentMm: readonly [number, number]): ErectionPiece[] => bodies.flatMap(body => {
    const overlap = Math.max(0, Math.min(extentMm[1], body.crossMm[1]) - Math.max(extentMm[0], body.crossMm[0]))
    if (!overlap) return []
    const fraction = overlap / (body.crossMm[1] - body.crossMm[0])
    const cases = body.cases.filter(c => c.compressionContacts).flatMap(c => c.reactions.filter(r => r.supportId === supportId)
      .map(r => ({ shiftMm: c.shiftMm, reactionKn: r.reactionKn * fraction, eccentricityMm: r.bearingCentreMm - axisMm })))
    return cases.some(c => c.shiftMm === 0) ? [{ partId: body.id, cases }] : []
  })
  const supportLines = floor.topology.supports.filter(p => p.material === 'steel').map(p => ({ id: p.id,
    axis: p.axis, atMm: p.atMm, extentMm: p.extentMm, ...erectionTorqueEnvelope(piecesFor(p.id, p.atMm, p.extentMm)) }))
  const beamComparisons = members.map(b => {
    const normal = b.a[0] === b.b[0] ? 0 : 1, along = 1 - normal, extent = b.sourceAxisDomainMm ?? [b.a[along], b.b[along]] as const
    const p = b.floorReceiverId ? floor.receiverLoads.find(r => r.id === b.floorReceiverId) : undefined
    const floorActions = (p?.loads ?? []).flatMap(r => {
      const overlap = Math.max(0, Math.min(extent[1], r.crossMm[1]) - Math.max(extent[0], r.crossMm[0]))
      if (!overlap) return []
      const fraction = overlap / (r.crossMm[1] - r.crossMm[0]), eccentricityMm = r.bearingCentreMm - b.a[normal]
      return [{ partId: r.partId, permanentKn: r.permanentKn * fraction, variableKn: r.variableKn * fraction, eccentricityMm,
        permanentTorqueKnm: r.permanentKn * fraction * eccentricityMm / 1000,
        variableTorqueKnm: r.variableKn * fraction * eccentricityMm / 1000 }]
    })
    const input = { lengthMm: b.spanMm, elasticModulusMpa: s.steelEMpa, shearModulusMpa: s.stability.shearModulusMpa,
      yieldMpa: s.steelYieldMpa, memberResistanceFactor: s.stability.memberResistanceFactor,
      crossSectionResistanceFactor: s.stability.crossSectionResistanceFactor, uniformMomentFactor: 1,
      ultimateMomentKnm: b.ultimate.maximumMomentKnm, ultimateShearKn: b.ultimate.maximumShearKn, loading: 'top-flange' as const }
    return { id: b.id, sectionId: b.section.id,
      bearingOnly: (() => { const r = unrestrainedRolledBeam(b.section, { ...input, endConnection: 'bearing-only' });
        return { ...r, screen: sourceBudgetComparisonApplicable ? r.screen : withheldReason } })(),
      positiveBottomConnectionControl: (() => { const r = unrestrainedRolledBeam(b.section, { ...input, endConnection: 'positive-bottom-flange' });
        return { ...r, screen: sourceBudgetComparisonApplicable ? r.screen : withheldReason } })(),
      finiteBearingOverhangsPresent: b.supportSpanMm < b.spanMm,
      minimumSignedMomentKnm: b.ultimate.minimumSignedMomentKnm,
      floorEccentricActions: floorActions,
      floorPermanentTorqueKnm: floorActions.reduce((v, r) => v + r.permanentTorqueKnm, 0),
      floorVariableTorqueKnm: floorActions.reduce((v, r) => v + r.variableTorqueKnm, 0),
      erection: erectionTorqueEnvelope(piecesFor(b.floorReceiverId ?? '', b.a[normal], extent)),
      connectionNotchesOverhangsAndCombinedTorsionAccepted: false as const }
  })
  const nominalBalance = { appliedKn: 0, reactedKn: 0, appliedFirstMomentsKnm: [0, 0], reactedFirstMomentsKnm: [0, 0] }
  for (const body of bodies) {
    const c = body.cases.find(v => v.shiftMm === 0)!, n = body.normalAxis
    nominalBalance.appliedKn += body.selfWeightKn
    nominalBalance.reactedKn += c.reactions.reduce((v, r) => v + r.reactionKn, 0)
    for (const axis of [0, 1]) {
      nominalBalance.appliedFirstMomentsKnm[axis] += body.selfWeightKn * (body.rect[axis] + body.rect[axis + 2]) / 2000
      nominalBalance.reactedFirstMomentsKnm[axis] += c.reactions.reduce((v, r) => v + r.reactionKn
        * (axis === n ? r.bearingCentreMm : (body.crossMm[0] + body.crossMm[1]) / 2) / 1000, 0)
    }
  }
  return { schema: 'str-steel-stability-comparison/1' as const, sourceBudgetComparisonApplicable,
    method: 'First-generation UK comparison: SCI P362 classification and shear; SCI P360 unrestrained rolled members' as const,
    restraintBasis: 'No floor, grout, masonry or intermediate member restraint credited. End conditions are hypothetical comparison cases, not installed connections.' as const,
    lengthBasis: 'Ordinary members use nominal support-axis spans, not qualified end cuts. Finite-bearing members use their longer full model extent as a proxy; bearing overhangs remain an applicability hold on the simply supported LTB formula. Only portal cuts and the midlanding west cut are located.' as const,
    erectionBasis: 'Unfactored static prefab selfweight only. Independent spanwise body shifts recompute finite contacts and both reactions. Site grout, finishes, imposed loads, flights, landing, wind, impact and restraint capacity are outside this floor-body ledger.' as const,
    placementPositionBasis: 'Nominal and both signed tolerance endpoints are sampled independently for each body. No continuous-interval maximum or complete erection tolerance is claimed.' as const,
    torqueSign: 'Positive eccentricity is towards increasing global X for Y-running supports, or increasing global Y for X-running supports.' as const,
    bodies, supportLines, members: beamComparisons,
    nominalFloorPrecastBalance: { ...nominalBalance, forceResidualKn: nominalBalance.reactedKn - nominalBalance.appliedKn,
      firstMomentResidualKnm: nominalBalance.reactedFirstMomentsKnm.map((v, i) => v - nominalBalance.appliedFirstMomentsKnm[i]) },
    allPlacementContactsRemainCompression: bodies.every(b => b.cases.every(c => c.compressionContacts)),
    structuralAndErectionAcceptance: false as const }
}
