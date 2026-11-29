import type { SteelPrecastGeometry, SteelPrecastSettings, BeamLoad, BeamPoint } from './steel-precast-kernel.js'
import { compressionOnlyPadContact } from './portal-bearing-kernel.js'

export interface StairWestBearingSettings {
  readonly schema: 'str-stair-west-bearing-settings/1'
  readonly support: 'steel-sill' | 'masonry-padstone'
  readonly coldFaceEndAllowanceMm: number
  readonly requiredNominalBeamBearingMm: number
  readonly requiredRemainingBeamBearingMm: number
  readonly padstoneLengthMm: number
  readonly padstoneDepthMm: number
}
export function admitStairWestBearingSettings(input: unknown): StairWestBearingSettings {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected stair west bearing settings')
  const v = input as Record<string, unknown>
  if (Object.keys(v).sort().join(',') !== 'coldFaceEndAllowanceMm,padstoneDepthMm,padstoneLengthMm,requiredNominalBeamBearingMm,requiredRemainingBeamBearingMm,schema,support'
    || v.schema !== 'str-stair-west-bearing-settings/1' || !['steel-sill', 'masonry-padstone'].includes(String(v.support))
    || ['coldFaceEndAllowanceMm', 'requiredNominalBeamBearingMm', 'requiredRemainingBeamBearingMm', 'padstoneLengthMm', 'padstoneDepthMm']
      .some(k => typeof v[k] !== 'number' || !Number.isFinite(v[k]) || (v[k] as number) <= 0)) {
    throw new TypeError('Unsupported explicit stair west bearing settings')
  }
  return structuredClone(v) as unknown as StairWestBearingSettings
}

/** A new masonry spandrel receiver is proposed; no resistance or material is inherited from the source RC sill. */
export function stairWestBearingGeometry(g: SteelPrecastGeometry, s: SteelPrecastSettings, steelTopMm: number) {
  const st = g.stair, p = s.stairWestBearing, [coldX, southY, width, length] = st.westSillXYWHMm
  const warmX = coldX + width, midY = st.bearingAxesYMm[1], beamCutXMm = coldX + p.coldFaceEndAllowanceMm
  const nominalBearingMm = warmX - beamCutXMm, remainingBearingMm = nominalBearingMm - s.bearingToleranceEachMm
  if (nominalBearingMm <= 0) throw new TypeError('Stair west beam has no positive nominal contact in the wall core')
  const padXYXYMm = [coldX, midY - p.padstoneLengthMm / 2, warmX, midY + p.padstoneLengthMm / 2] as const
  const beamBearingCentreXMm = (beamCutXMm + warmX) / 2
  const steelBottomMm = steelTopMm - s.sections.floor.depthMm, padTopMm = steelBottomMm - s.bearingBedMm
  const padBottomMm = padTopMm - p.padstoneDepthMm
  const pocketLengthMm = s.sections.floor.widthMm + 2 * (s.fireSideMm + s.bearingToleranceEachMm)
  const pocketXYXYMm = [coldX, midY - pocketLengthMm / 2, warmX, midY + pocketLengthMm / 2] as const
  const pocketZMm = [padTopMm, steelTopMm + s.fireSideMm] as const
  const landingDeltaMm = (s.firstFflMm - g.referenceFirstFflMm) / 2
  const windowSillMm = st.referenceWindowSillMm + landingDeltaMm
  const guardBaseMm = st.referenceGuardBaseMm + landingDeltaMm
  const padWithinSourceTerritory = padXYXYMm[1] >= southY && padXYXYMm[3] <= southY + length
  const windowInsideSourceTerritory = st.westWindowYMm[0] >= southY && st.westWindowYMm[1] <= southY + length
  const padAndSteelBelowWindow = padBottomMm >= st.groundSupportTopMm && steelTopMm + s.fireSideMm <= windowSillMm
  const transverseSteelFitsAtBothChallenges = s.sections.floor.widthMm + 2 * s.bearingToleranceEachMm <= p.padstoneLengthMm
  const pocketFitsOverPad = pocketLengthMm <= p.padstoneLengthMm
  return { selected: p.support, active: p.support === 'masonry-padstone', padXYXYMm,
    padWidthMm: width, padLengthMm: p.padstoneLengthMm, padDepthMm: p.padstoneDepthMm,
    beamCutXMm, beamBearingCentreXMm, nominalBearingMm, remainingBearingMm,
    nominalContactXYXYMm: [beamCutXMm, midY - s.sections.floor.widthMm / 2, warmX, midY + s.sections.floor.widthMm / 2],
    steelTopMm, steelBottomMm, padTopMm, padBottomMm, bedMm: s.bearingBedMm, pocketXYXYMm, pocketZMm,
    coldFaceEndAllowanceMm: p.coldFaceEndAllowanceMm,
    windowSillMm, windowHeadMm: st.referenceWindowHeadMm, windowYMm: st.westWindowYMm,
    guard: { baseMm: guardBaseMm, sourceLegsYMm: st.guardLegsYMm,
      sourceBasePlateXMm: st.referenceGuardBasePlateXMm, sourceSubstrate: st.referenceGuardSubstrate,
      sourceSillZMm: st.referenceWestSillZMm, baseAbovePadTopMm: guardBaseMm - padTopMm,
      legCentresInsidePadPlan: st.guardLegsYMm.map(y => y >= padXYXYMm[1] && y <= padXYXYMm[3]),
      sourceFixingsTransferToPad: false as const, replacementGuardFixingsAccepted: false as const },
    geometryChecks: { padWithinSourceTerritory, windowInsideSourceTerritory, padAndSteelBelowWindow,
      transverseSteelFitsAtBothChallenges, pocketFitsOverPad, nominalSeat: nominalBearingMm >= p.requiredNominalBeamBearingMm,
      remainingSeat: remainingBearingMm >= p.requiredRemainingBeamBearingMm,
      endEnvelopeAllowance: p.coldFaceEndAllowanceMm >= s.fireSideMm },
    geometryScreen: padWithinSourceTerritory && windowInsideSourceTerritory && padAndSteelBelowWindow
      && transverseSteelFitsAtBothChallenges && pocketFitsOverPad && nominalBearingMm >= p.requiredNominalBeamBearingMm
      && remainingBearingMm >= p.requiredRemainingBeamBearingMm && p.coldFaceEndAllowanceMm >= s.fireSideMm }
}

interface MidlandingActions {
  readonly a: readonly [number, number]
  readonly spanMm: number
  readonly loads: readonly BeamLoad[]
  readonly points: readonly BeamPoint[]
  readonly permanent: { readonly reactionsKn: readonly number[] }
  readonly variable: { readonly reactionsKn: readonly number[] }
}

/** Local pad demands and an explicitly separate spandrel-weight continuation. Whole-house combination remains open. */
export function calculateStairWestBearing(g: SteelPrecastGeometry, s: SteelPrecastSettings,
  d: ReturnType<typeof stairWestBearingGeometry>, beam: MidlandingActions) {
  if (!d.active) return { ...d, pad: null, wallContinuation: null, quantities: null, structuralAcceptance: false as const }
  const [x0, y0, x1, y1] = d.padXYXYMm, centre = [(x0 + x1) / 2, (y0 + y1) / 2]
  const padVolumeM3 = d.padWidthMm * d.padLengthMm * d.padDepthMm / 1e9
  const padSelfPermanentKn = padVolumeM3 * s.layout.solidConcreteWeightKnM3
  const inputTotals = (key: 'permanentKnM' | 'variableKnM', pointKey: 'permanentKn' | 'variableKn') => ({
    forceKn: beam.loads.reduce((n, q) => n + q[key] * (q.toMm - q.fromMm) / 1000, 0) + beam.points.reduce((n, p) => n + p[pointKey], 0),
    firstMomentKnMm: beam.loads.reduce((n, q) => n + q[key] * (q.toMm - q.fromMm) / 1000 * (q.fromMm + q.toMm) / 2, 0)
      + beam.points.reduce((n, p) => n + p[pointKey] * p.atMm, 0),
  })
  const gInput = inputTotals('permanentKnM', 'permanentKn'), qInput = inputTotals('variableKnM', 'variableKn')
  const cases = [...new Set([0, s.bearingToleranceEachMm])].flatMap(endContactLossMm =>
    [...new Set([0, -s.bearingToleranceEachMm, s.bearingToleranceEachMm])].map(transverseActionShiftMm => {
      const contactXMm = [d.beamCutXMm + endContactLossMm, x1]
      const bearingLengthMm = contactXMm[1] - contactXMm[0], atX = (contactXMm[0] + contactXMm[1]) / 2
      const atY = centre[1] + transverseActionShiftMm
      const flangeYMm = [atY - s.sections.floor.widthMm / 2, atY + s.sections.floor.widthMm / 2]
      const contactYMm = [Math.max(y0, flangeYMm[0]), Math.min(y1, flangeYMm[1])]
      const left = atX - beam.a[0], right = beam.spanMm
      const reactions = (v: typeof gInput) => {
        const rb = (v.firstMomentKnMm - v.forceKn * left) / (right - left), ra = v.forceKn - rb
        return { reactionsKn: [ra, rb], forceResidualKn: ra + rb - v.forceKn,
          firstMomentResidualKnm: (ra * left + rb * right - v.firstMomentKnMm) / 1000 }
      }
      const permanent = reactions(gInput), variable = reactions(qInput)
      const beamUltimateKn = s.permanentFactor * permanent.reactionsKn[0] + s.variableFactor * variable.reactionsKn[0]
      const forceKn = beamUltimateKn + s.permanentFactor * padSelfPermanentKn
      const eccentricityMm = [beamUltimateKn * (atX - centre[0]) / forceKn, beamUltimateKn * (atY - centre[1]) / forceKn]
      const compressionOnly = compressionOnlyPadContact(forceKn, eccentricityMm, d.padWidthMm, d.padLengthMm)
      const fullFlangeContact = flangeYMm[0] >= y0 && flangeYMm[1] <= y1
      const contactAreaMm2 = Math.max(0, bearingLengthMm) * Math.max(0, contactYMm[1] - contactYMm[0])
      return { endContactLossMm, transverseActionShiftMm, bearingLengthMm, contactXMm, contactYMm, fullFlangeContact,
        actionXYMm: [atX, atY], permanent, variable, beamUltimateKn, forceKn, eccentricityMm,
        steelToPadMeanPressureMpa: contactAreaMm2 > 0 ? beamUltimateKn * 1000 / contactAreaMm2 : null,
        contactGeometryScreen: bearingLengthMm >= (endContactLossMm === 0 ? s.stairWestBearing.requiredNominalBeamBearingMm
          : s.stairWestBearing.requiredRemainingBeamBearingMm) && fullFlangeContact,
        compressionOnly }
    }))
  const nominal = cases.find(c => c.endContactLossMm === 0 && c.transverseActionShiftMm === 0)!
  const padPermanentKn = beam.permanent.reactionsKn[0] + padSelfPermanentKn, padVariableKn = beam.variable.reactionsKn[0]
  const strip = g.stair.westSillXYWHMm, stripTopMm = d.windowSillMm, stripBottomMm = g.stair.groundSupportTopMm
  const grossStripVolumeM3 = strip[2] * strip[3] * (stripTopMm - stripBottomMm) / 1e9
  const pocketVolumeM3 = (d.pocketXYXYMm[2] - d.pocketXYXYMm[0]) * (d.pocketXYXYMm[3] - d.pocketXYXYMm[1])
    * (d.pocketZMm[1] - d.pocketZMm[0]) / 1e9
  const netMasonryVolumeM3 = grossStripVolumeM3 - padVolumeM3 - pocketVolumeM3
  const stripCentre = [strip[0] + strip[2] / 2, strip[1] + strip[3] / 2]
  const netMasonryPermanentKn = netMasonryVolumeM3 * s.masonryWeightKnM3
  const wallFirstMomentsKnm = stripCentre.map((v, i) => (grossStripVolumeM3 * s.masonryWeightKnM3 * v
    - (padVolumeM3 + pocketVolumeM3) * s.masonryWeightKnM3 * centre[i]) / 1000)
  const padFirstMomentsKnm = centre.map((v, i) => (beam.permanent.reactionsKn[0] * nominal.actionXYMm[i] + padSelfPermanentKn * v) / 1000)
  return { ...d,
    pad: { selfPermanentKn: padSelfPermanentKn, permanentKn: padPermanentKn, variableKn: padVariableKn,
      ultimateKn: s.permanentFactor * padPermanentKn + s.variableFactor * padVariableKn, nominal, cases,
      permanentFirstMomentsKnm: padFirstMomentsKnm,
      variableFirstMomentsKnm: nominal.actionXYMm.map(v => beam.variable.reactionsKn[0] * v / 1000),
      independentReactionResidualKn: [nominal.permanent.reactionsKn[0] - beam.permanent.reactionsKn[0],
        nominal.variable.reactionsKn[0] - beam.variable.reactionsKn[0]],
      challengeBasis: 'Contact loss removes the cold edge of bedding while retaining the nominal steel and loads; both midbeam reactions are recomputed. Three transverse action positions are local contact challenges, not a complete installed displacement or erection analysis.',
      resistanceAccepted: false as const },
    wallContinuation: { scope: 'New masonry spandrel over the former sill plan territory, from ground support top to raised window sill, less pad and reserved beam/fire/bed pocket. This is not an adopted material or proved load spread. Excludes pocket fill/bedding/fire-lining mass, upper wall/piers, frame, guard, finishes, lateral actions and foundations. Do not add this downstream total to its upstream pad reaction.',
      planXYWHMm: strip, bottomMm: stripBottomMm, topMm: stripTopMm, grossStripVolumeM3, pocketVolumeM3, netMasonryVolumeM3,
      netMasonryPermanentKn, permanentKn: padPermanentKn + netMasonryPermanentKn, variableKn: padVariableKn,
      permanentFirstMomentsKnm: wallFirstMomentsKnm.map((v, i) => v + padFirstMomentsKnm[i]),
      variableFirstMomentsKnm: nominal.actionXYMm.map(v => padVariableKn * v / 1000),
      includedInStairNetwork: false as const, pocketClosureAndMassAccepted: false as const, loadSpreadMasonryAndGroundAccepted: false as const },
    quantities: { padVolumeM3, padSelfPermanentKn, displacedMasonryVolumeM3: padVolumeM3,
      removedSillCount: 1, removedCrossedSteelJoints: 1, removedSillMassKg: strip[3] / 1000 * s.sections.sill.massKgM,
      additionalMidbeamModelLengthMm: g.floorEnvelopeXYXYMm[0] - d.beamCutXMm,
      additionalMidbeamModelMassKg: (g.floorEnvelopeXYXYMm[0] - d.beamCutXMm) / 1000 * s.sections.floor.massKgM,
      wholeHouseMassDeltaAvailable: false as const },
    structuralAcceptance: false as const }
}
