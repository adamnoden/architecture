import { admitSteelSection, type SteelSection } from '../../../compiler/reference-house/current-design/steel-stability-kernel.js'

/** Bounded fabrication study. It does not classify or release a structural connection. */
export interface WebJunctionChoice {
  schema: 'str-east-web-junction/1'
  primarySetdownMm: number
  secondarySetdownMm: number
  primaryLiningMm: number
  secondaryLiningMm: number
  bridgeThicknessMm: number
  primaryBridgePackerMm: number
  primaryLiningCutout: boolean
  primaryEndMarginMm: number
  copeClearanceMm: number
  topCopeDepthMm: number
  copeRootRadiusMm: number
  webDoublerEachMm: number
  endplateWidthMm: number
  endplateHeightMm: number
  endplateThicknessMm: number
  endplateBelowSecondaryMm: number
  boltGaugeMm: number
  boltPitchMm: number
  boltDiameterMm: number
  boltHoleMm: number
  boltStressAreaMm2: number
  boltUltimateMpa: number
  boltFactor: number
  slipFactor: number
  slipResistanceFactor: number
  weldLegMm: number
  weldEndAllowanceMm: number
  shopRelativeAllowanceMm: number
  toolDiameterMm: number
  bodySettingMm: number
  headSettingMm: number
  remainingFloorBearingMm: number
  residualBodyJointMm: number
  steelDensityKgM3: number
}
const fields = ['schema', 'primarySetdownMm', 'secondarySetdownMm', 'primaryLiningMm', 'secondaryLiningMm',
  'bridgeThicknessMm', 'primaryBridgePackerMm', 'primaryLiningCutout', 'primaryEndMarginMm', 'copeClearanceMm',
  'topCopeDepthMm', 'copeRootRadiusMm', 'webDoublerEachMm', 'endplateWidthMm', 'endplateHeightMm', 'endplateThicknessMm',
  'endplateBelowSecondaryMm', 'boltGaugeMm', 'boltPitchMm', 'boltDiameterMm', 'boltHoleMm', 'boltStressAreaMm2',
  'boltUltimateMpa', 'boltFactor', 'slipFactor', 'slipResistanceFactor', 'weldLegMm', 'weldEndAllowanceMm',
  'shopRelativeAllowanceMm', 'toolDiameterMm', 'bodySettingMm', 'headSettingMm', 'remainingFloorBearingMm', 'residualBodyJointMm', 'steelDensityKgM3'] as const

export function admitWebJunctionChoice(value: unknown): WebJunctionChoice {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Expected explicit web-junction choice')
  const v = value as Record<string, unknown>
  if (Object.keys(v).sort().join(',') !== [...fields].sort().join(',') || v.schema !== 'str-east-web-junction/1'
    || typeof v.primaryLiningCutout !== 'boolean'
    || fields.some(k => !['schema', 'primaryLiningCutout'].includes(k)
      && (typeof v[k] !== 'number' || !Number.isFinite(v[k]) || (v[k] as number) < 0))) throw new TypeError('Unsupported web-junction fields')
  const q = v as unknown as WebJunctionChoice
  if ([q.endplateWidthMm, q.endplateHeightMm, q.endplateThicknessMm, q.boltGaugeMm, q.boltPitchMm, q.boltDiameterMm,
    q.boltStressAreaMm2, q.boltUltimateMpa, q.boltFactor, q.slipResistanceFactor, q.weldLegMm,
    q.remainingFloorBearingMm, q.steelDensityKgM3].some(x => x <= 0) || q.boltHoleMm < q.boltDiameterMm || q.slipFactor > 1)
    throw new TypeError('Unsupported web-junction dimensions or comparison law')
  return structuredClone(q)
}

export interface WebJunctionSource {
  primary: SteelSection
  secondary: SteelSection
  primaryAxisXMm: number
  secondaryAxisYMm: number
  bearingTopMm: number
  primaryPhysicalCutsYMm: readonly [number, number]
  primaryOpeningYMm: readonly [number, number]
  primaryMasonryExtentYMm: readonly [number, number]
  serviceCoreEastFaceXMm: number
  secondaryEastCutXMm: number
  yieldMpa: number
  shearModulusMpa: number
}

/** Source pose, section dimensions and authored fabrication choices; no inherited gross-UC notch resistance. */
export function webJunctionGeometry(i: WebJunctionSource, choice: unknown) {
  const q = admitWebJunctionChoice(choice), p = i.primary, s = i.secondary
  admitSteelSection(p); admitSteelSection(s)
  const dimensions = [i.primaryAxisXMm, i.secondaryAxisYMm, i.bearingTopMm, ...i.primaryPhysicalCutsYMm,
    ...i.primaryOpeningYMm, ...i.primaryMasonryExtentYMm, i.serviceCoreEastFaceXMm, i.secondaryEastCutXMm, i.yieldMpa, i.shearModulusMpa,
    ...[p, s].flatMap(v => [v.depthMm, v.widthMm, v.flangeThicknessMm, v.webThicknessMm, v.rootRadiusMm])]
  if (!dimensions.every(Number.isFinite) || [i.yieldMpa, i.shearModulusMpa].some(x => x <= 0)
    || i.primaryPhysicalCutsYMm[0] >= i.primaryOpeningYMm[0] || i.primaryOpeningYMm[0] >= i.primaryOpeningYMm[1]
    || i.primaryOpeningYMm[1] >= i.primaryPhysicalCutsYMm[1]) throw new TypeError('Unsupported actual source junction')
  const primaryTopMm = i.bearingTopMm - q.primarySetdownMm, primaryBottomMm = primaryTopMm - p.depthMm
  const secondaryTopMm = i.bearingTopMm - q.secondarySetdownMm, secondaryBottomMm = secondaryTopMm - s.depthMm
  const primaryFlatWebZMm = [primaryBottomMm + p.flangeThicknessMm + p.rootRadiusMm,
    primaryTopMm - p.flangeThicknessMm - p.rootRadiusMm]
  const secondaryFlatWebBottomMm = secondaryBottomMm + s.flangeThicknessMm + s.rootRadiusMm
  const copedTopMm = secondaryTopMm - q.topCopeDepthMm
  const plateBottomMm = secondaryBottomMm - q.endplateBelowSecondaryMm
  const plateTopMm = plateBottomMm + q.endplateHeightMm, plateCentreZMm = (plateBottomMm + plateTopMm) / 2
  const primaryEastFlangeEdgeXMm = i.primaryAxisXMm + p.widthMm / 2
  const primaryWebEastFaceXMm = i.primaryAxisXMm + p.webThicknessMm / 2
  const secondaryWebCutXMm = primaryWebEastFaceXMm + q.endplateThicknessMm
  const secondaryFullFlangeStartXMm = primaryEastFlangeEdgeXMm + q.copeClearanceMm
  const copeLengthMm = secondaryFullFlangeStartXMm - secondaryWebCutXMm
  const webWeldZMm = [Math.max(secondaryFlatWebBottomMm, plateBottomMm) + q.weldEndAllowanceMm,
    Math.min(copedTopMm, plateTopMm) - q.weldEndAllowanceMm]
  // Independent GLOBAL head/body positions can lose their SUM of tolerances at a seat.
  const nominalJointMm = q.residualBodyJointMm + 2 * q.bodySettingMm
  const nominalBearingEachMm = q.remainingFloorBearingMm + q.bodySettingMm + q.headSettingMm
  const seatWidthMm = 2 * nominalBearingEachMm + nominalJointMm
  const requiredPrimaryNorthCutMm = Math.max(i.primaryPhysicalCutsYMm[1],
    i.secondaryAxisYMm + seatWidthMm / 2 + q.primaryEndMarginMm)
  const primaryBearingIntervalsYMm = [[i.primaryPhysicalCutsYMm[0], i.primaryOpeningYMm[0]],
    [i.primaryOpeningYMm[1], requiredPrimaryNorthCutMm]]
  const primaryBearingCentresYMm = primaryBearingIntervalsYMm.map(([a, b]) => (a + b) / 2)
  const shiftedPrimaryBeds = [-q.headSettingMm, 0, q.headSettingMm].map(shiftYMm => {
    const south = Math.max(i.primaryMasonryExtentYMm[0], i.primaryPhysicalCutsYMm[0] + shiftYMm)
    const north = Math.min(i.primaryMasonryExtentYMm[1], requiredPrimaryNorthCutMm + shiftYMm)
    const intervalsYMm = [[south, Math.min(north, i.primaryOpeningYMm[0])],
      [Math.max(south, i.primaryOpeningYMm[1]), north]]
    return { shiftYMm, intervalsYMm, lengthsMm: intervalsYMm.map(([a, b]) => Math.max(0, b - a)),
      centresYMm: intervalsYMm.map(([a, b]) => (a + b) / 2) }
  })
  const bridgePrimaryBearingMm = primaryEastFlangeEdgeXMm - i.serviceCoreEastFaceXMm
  const primaryBridgeTopMm = primaryTopMm + (q.primaryLiningCutout ? 0 : q.primaryLiningMm)
    + q.primaryBridgePackerMm + q.bridgeThicknessMm
  const secondaryBridgeTopMm = secondaryTopMm + q.bridgeThicknessMm
  const bolts = [-1, 1].flatMap(y => [-1, 1].map(z => ({
    yMm: y * q.boltGaugeMm / 2, zMm: z * q.boltPitchMm / 2,
    absoluteYMm: i.secondaryAxisYMm + y * q.boltGaugeMm / 2,
    absoluteZMm: plateCentreZMm + z * q.boltPitchMm / 2,
  })))
  const toolRadiusMm = q.toolDiameterMm / 2
  const toolVerticalReserveMm = Math.min(...bolts.flatMap(b => [b.absoluteZMm - toolRadiusMm - primaryFlatWebZMm[0],
    primaryFlatWebZMm[1] - b.absoluteZMm - toolRadiusMm]))
  const doublerOuterYMm = s.webThicknessMm / 2 + q.webDoublerEachMm
  const toolDoublerReserveMm = q.boltGaugeMm / 2 - toolRadiusMm - doublerOuterYMm - q.weldLegMm
  // East-side reference additionally reserves the secondary's lower flange and a fillet box.
  // These radial envelopes do not establish tool product selection or axial holding access.
  const eastToolFlangeReserveMm = Math.min(...bolts.map(b => b.absoluteZMm - toolRadiusMm
    - secondaryBottomMm - s.flangeThicknessMm - q.weldLegMm))
  const webHeightMm = copedTopMm - secondaryBottomMm - s.flangeThicknessMm
  // Edge-welded cheek plates are NOT a monolithic thick web for Saint-Venant torsion.
  // Their stock/tool envelope is charged, but no stiffness/resistance benefit is credited.
  const effectiveWebMm = s.webThicknessMm
  const openTorsionMm4 = (s.widthMm * s.flangeThicknessMm ** 3 + webHeightMm * effectiveWebMm ** 3) / 3
  const webOnlyControlMm4 = webHeightMm * s.webThicknessMm ** 3 / 3
  const plateEdgeMm = Math.min((q.endplateWidthMm - q.boltGaugeMm) / 2,
    (q.endplateHeightMm - q.boltPitchMm) / 2)
  const geometryChecks = {
    sourceBridgeHasPositiveBearing: bridgePrimaryBearingMm > 0 && copeLengthMm > 0,
    shiftedPrimaryBedsRemainNonzero: shiftedPrimaryBeds.every(v => v.lengthsMm.every(x => x > 0)),
    lowerFlangeClearsPrimaryRoot: secondaryBottomMm - q.weldLegMm - primaryFlatWebZMm[0] >= q.shopRelativeAllowanceMm,
    copeClearsUpperPrimaryRoot: primaryFlatWebZMm[1] - copedTopMm >= q.shopRelativeAllowanceMm,
    endplateFitsPrimaryChannel: plateBottomMm - primaryFlatWebZMm[0] >= q.shopRelativeAllowanceMm
      && primaryFlatWebZMm[1] - plateTopMm >= q.shopRelativeAllowanceMm,
    positiveActualFlatWebWeld: webWeldZMm[1] - webWeldZMm[0] > 0,
    copeRoundingFits: q.copeRootRadiusMm > 0 && q.copeRootRadiusMm < Math.min(q.topCopeDepthMm, copeLengthMm),
    flangeWeldFitsPlateWidth: (q.endplateWidthMm - s.widthMm) / 2 >= q.weldLegMm + q.shopRelativeAllowanceMm,
    boltEdgesExceedHole: plateEdgeMm >= q.boltHoleMm,
    westToolEnvelopeFits: toolVerticalReserveMm >= q.shopRelativeAllowanceMm && toolDoublerReserveMm >= q.shopRelativeAllowanceMm,
    eastRadialToolEnvelopeFits: eastToolFlangeReserveMm >= q.shopRelativeAllowanceMm && toolDoublerReserveMm >= q.shopRelativeAllowanceMm,
    primaryLiningRestoresDatum: Math.abs(primaryTopMm + q.primaryLiningMm - i.bearingTopMm) < 1e-8,
    secondaryLiningRestoresDatum: Math.abs(secondaryTopMm + q.secondaryLiningMm - i.bearingTopMm) < 1e-8,
    bridgeRestoresDatumOnce: Math.abs(primaryBridgeTopMm - i.bearingTopMm) < 1e-8
      && Math.abs(secondaryBridgeTopMm - i.bearingTopMm) < 1e-8,
  }
  const primaryLiningAreaMm2 = p.widthMm * (requiredPrimaryNorthCutMm - i.primaryPhysicalCutsYMm[0])
    - (q.primaryLiningCutout ? bridgePrimaryBearingMm * seatWidthMm : 0)
  const bridgeAreaMm2 = (secondaryFullFlangeStartXMm - i.serviceCoreEastFaceXMm) * seatWidthMm
  const secondaryLiningAreaMm2 = (i.secondaryEastCutXMm - secondaryFullFlangeStartXMm) * seatWidthMm
  const stockMm3 = { primaryLining: primaryLiningAreaMm2 * q.primaryLiningMm,
    secondarySeatIncludingBridge: bridgeAreaMm2 * q.bridgeThicknessMm + secondaryLiningAreaMm2 * q.secondaryLiningMm,
    primaryBridgePacker: bridgePrimaryBearingMm * seatWidthMm * q.primaryBridgePackerMm,
    endplate: q.endplateWidthMm * q.endplateHeightMm * q.endplateThicknessMm,
    twoWebDoublers: 2 * q.webDoublerEachMm * webHeightMm * copeLengthMm }
  if (Object.values(stockMm3).some(v => !Number.isFinite(v) || v < 0) || webHeightMm <= 0 || openTorsionMm4 <= 0)
    throw new TypeError('Junction choice leaves no finite section or stock')
  return { schema: 'str-east-web-junction-geometry/1' as const, source: structuredClone(i), choice: q,
    primaryTopMm, primaryBottomMm, primaryFlatWebZMm, secondaryTopMm, secondaryBottomMm, copedTopMm,
    plateBottomMm, plateTopMm, plateCentreZMm, primaryEastFlangeEdgeXMm, primaryWebEastFaceXMm,
    secondaryWebCutXMm, secondaryFullFlangeStartXMm, copeLengthMm, webWeldZMm,
    actualFlatWebWeldLengthMm: Math.max(0, webWeldZMm[1] - webWeldZMm[0]),
    nominalJointMm, nominalBearingEachMm, minimumBodyJointMm: nominalJointMm - 2 * q.bodySettingMm,
    minimumBearingEachMm: nominalBearingEachMm - q.bodySettingMm - q.headSettingMm,
    seatWidthMm, requiredPrimaryNorthCutMm, primaryBearingIntervalsYMm, primaryBearingCentresYMm, shiftedPrimaryBeds,
    headPlacementLaw: 'Common global placement of the bolted primary/secondary steel assembly versus independent floor-body placement; relative shop allowance is separate. Joint slip/flexibility remains unresolved.',
    bridge: { fromXMm: i.serviceCoreEastFaceXMm, primaryEdgeXMm: primaryEastFlangeEdgeXMm,
      secondaryEdgeXMm: secondaryFullFlangeStartXMm, primaryBearingMm: bridgePrimaryBearingMm,
      clearSpanMm: q.copeClearanceMm, primaryBridgeTopMm, secondaryBridgeTopMm,
      secondaryWeldedPrimaryBearingSlipOnly: true as const },
    bolts, toolVerticalReserveMm, toolDoublerReserveMm, eastToolFlangeReserveMm,
    netT: { webHeightMm, effectiveWebMm, openTorsionMm4, webOnlyControlMm4,
      doublerTorsionBenefitCredited: false as const,
      additiveStripTorsionApproximationOnly: true as const, warpingAndTransitionQualified: false as const },
    stockMm3, plateStockKg: Object.values(stockMm3).reduce((n, v) => n + v, 0) / 1e9 * q.steelDensityKgM3,
    stockExclusions: ['bolt/nut/washer stock', 'weld metal', 'main-member extension and flange copes', 'holes and doubler weld cutbacks'],
    geometryChecks, allNecessaryGeometryChecks: Object.values(geometryChecks).every(Boolean),
    actualToolProductSelected: false as const, connectionClassificationAccepted: false as const, installedAcceptance: false as const }
}

/** Rigid elastic four-bolt in-plane demand. Out-of-plane actions/prying require their own connection model. */
export function webJunctionInPlaneDemand(g: ReturnType<typeof webJunctionGeometry>, applied: { fyKn: number; fzKn: number; mxKnm: number }) {
  const { fyKn, fzKn, mxKnm } = applied, q = g.choice
  if (Object.keys(applied).sort().join(',') !== 'fyKn,fzKn,mxKnm' || ![fyKn, fzKn, mxKnm].every(Number.isFinite))
    throw new TypeError('Expected finite declared in-plane demand; out-of-plane actions require a different model')
  const polarMm2 = g.bolts.reduce((n, b) => n + b.yMm ** 2 + b.zMm ** 2, 0)
  const bolts = g.bolts.map(b => {
    const fyKn = applied.fyKn / 4 - mxKnm * 1000 * b.zMm / polarMm2
    const fzKn = applied.fzKn / 4 + mxKnm * 1000 * b.yMm / polarMm2
    return { ...b, fyKn, fzKn, resultantKn: Math.hypot(fyKn, fzKn) }
  })
  const preloadReferenceKn = .7 * q.boltUltimateMpa * q.boltStressAreaMm2 / 1000
  const nominalShearReferenceKn = .6 * q.boltUltimateMpa * q.boltStressAreaMm2 / q.boltFactor / 1000
  const slipReferenceKn = q.slipFactor * preloadReferenceKn / q.slipResistanceFactor
  const torqueNmm = Math.abs(mxKnm) * 1e6
  const netTMaxShearMpa = torqueNmm * Math.max(g.source.secondary.flangeThicknessMm, g.netT.effectiveWebMm) / g.netT.openTorsionMm4
  const webOnlyControlMpa = torqueNmm * g.source.secondary.webThicknessMm / g.netT.webOnlyControlMm4
  return { schema: 'str-east-web-junction-inplane/1' as const, applied, bolts,
    forceResidualKn: [bolts.reduce((n, b) => n + b.fyKn, 0) - fyKn, bolts.reduce((n, b) => n + b.fzKn, 0) - fzKn],
    momentResidualKnm: bolts.reduce((n, b) => n + b.yMm * b.fzKn - b.zMm * b.fyKn, 0) / 1000 - mxKnm,
    maximumBoltKn: Math.max(...bolts.map(b => b.resultantKn)),
    referenceOnly: { preloadReferenceKn, nominalShearReferenceKn, slipReferenceKn,
      maximumNominalShearRatio: Math.max(...bolts.map(b => b.resultantKn)) / nominalShearReferenceKn,
      maximumSlipRatio: slipReferenceKn > 0 ? Math.max(...bolts.map(b => b.resultantKn)) / slipReferenceKn : null },
    notchNominalTorsion: { netTMaxShearMpa, webOnlyControlMpa,
      elasticShearYieldReferenceMpa: g.source.yieldMpa / Math.sqrt(3),
      tongueTwistRad: mxKnm * 1e6 * g.copeLengthMm / (g.source.shearModulusMpa * g.netT.openTorsionMm4),
      nominalStripScreenOnly: true as const },
    // Both primary and endplate use the authored common hole diameter. Their clearances add.
    oneHoleRadialClearanceRollReferenceRad: (q.boltHoleMm - q.boltDiameterMm) / 2 / Math.min(...g.bolts.map(b => Math.hypot(b.yMm, b.zMm))),
    unpreloadedRelativeHoleClearanceRollRad: (q.boltHoleMm - q.boltDiameterMm) / Math.min(...g.bolts.map(b => Math.hypot(b.yMm, b.zMm))),
    preloadAndSurfaceConditionVerified: false as const, weldAndCombinedNotchResistanceAccepted: false as const,
    outOfPlaneActionsAndPryingAccepted: false as const, primaryWebAndFiniteBedResponseAccepted: false as const,
    installedAcceptance: false as const }
}
