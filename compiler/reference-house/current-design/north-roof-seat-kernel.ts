import {upperEnvelopeArchCircle, type EnvelopeArch} from './upper-envelope-core-kernel.js'
import { compressionOnlyPadContact } from './portal-bearing-kernel.js'
import { ringRoofHeight, type RingRoofSource } from '../georgian/roof-surfaces.js'

/** Authored comparison, never an inferred wallhead or inherited roof reaction. */
export interface NorthRoofSeatChoice {
  readonly schema: 'str-north-roof-seat-choice/1'
  readonly offsetFromEastPadXMm: number
  readonly heelWidthXMm: number
  readonly heelLengthYMm: number
  readonly masonryHeadZMm: number
  readonly lowerBedMm: number
  readonly receiverDepthMm: number
  readonly receiverWidthXMm: number
  readonly receiverLengthYMm: number
  readonly upperBedMm: number
  readonly soleThicknessMm: number
  readonly minimumWebDepthMm: number
  readonly settingEachMm: number
  readonly roofRiseMm: number
  readonly primaryNormalDepthMm: number
  readonly upliftRestraint: boolean
  readonly lateralRestraint: boolean
  readonly installation: 'before-roof-cover' | 'under-closed-roof'
  readonly installationLiftMm: number
  readonly toolWidthAlongMm: number
  readonly toolHeightBelowSoleMm: number
  readonly toolOffsetXMm: number
  readonly toolStandOffYMm: number
  readonly primaryWidthMm: number
  readonly hipWidthMm: number
  readonly cleatReservationEachMm: number
  readonly courtPrimaryTermination: 'at-court-wall' | 'full-eave'
  readonly toolTopBelowSoleMm: number
  readonly localPrivateCeilingDepthMm: number
}
const numeric = ['offsetFromEastPadXMm', 'heelWidthXMm', 'heelLengthYMm', 'masonryHeadZMm', 'lowerBedMm',
  'receiverDepthMm', 'receiverWidthXMm', 'receiverLengthYMm', 'upperBedMm', 'soleThicknessMm', 'minimumWebDepthMm', 'settingEachMm', 'roofRiseMm', 'primaryNormalDepthMm', 'installationLiftMm', 'toolWidthAlongMm', 'toolHeightBelowSoleMm', 'toolOffsetXMm', 'toolStandOffYMm', 'primaryWidthMm', 'hipWidthMm', 'cleatReservationEachMm', 'toolTopBelowSoleMm', 'localPrivateCeilingDepthMm'] as const
const keys = ['schema', ...numeric, 'upliftRestraint', 'lateralRestraint', 'installation', 'courtPrimaryTermination'].sort().join(',')
export function admitNorthRoofSeatChoice(input: unknown): NorthRoofSeatChoice | null {
  if (input === null) return null
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected explicit north roof seat choice or null')
  const v = input as Record<string, unknown>
  if (Object.keys(v).sort().join(',') !== keys || v.schema !== 'str-north-roof-seat-choice/1'
    || numeric.some(k => typeof v[k] !== 'number' || !Number.isFinite(v[k]))
    || numeric.filter(k => !['offsetFromEastPadXMm', 'masonryHeadZMm', 'roofRiseMm', 'toolOffsetXMm'].includes(k)).some(k => (v[k] as number) < 0)
    || ['heelWidthXMm', 'heelLengthYMm', 'receiverWidthXMm', 'receiverLengthYMm', 'receiverDepthMm', 'soleThicknessMm', 'primaryNormalDepthMm', 'primaryWidthMm', 'hipWidthMm', 'toolWidthAlongMm', 'toolHeightBelowSoleMm', 'localPrivateCeilingDepthMm', 'minimumWebDepthMm'].some(k => (v[k] as number) <= 0)
    || typeof v.upliftRestraint !== 'boolean' || typeof v.lateralRestraint !== 'boolean'
    || !['at-court-wall','full-eave'].includes(String(v.courtPrimaryTermination))
    || !['before-roof-cover', 'under-closed-roof'].includes(String(v.installation))) {
    throw new TypeError('Unsupported north roof seat settings; no actions, capacity or approval may be injected')
  }
  return structuredClone(v) as unknown as NorthRoofSeatChoice
}
export interface NorthRoofSeatSource {
  readonly roof: RingRoofSource
  readonly normalLayersMm: readonly (readonly [string, number])[]
  readonly sourceFirstFflMm: number
  readonly currentFirstFflMm: number
  readonly stockHeightBudgetMm: number
  readonly proposedMasonryBaseZMm: number
  readonly privateCeilingTopControlZMm: number
  readonly internalWallFinishBoxesXYXYMm: readonly { readonly id: string; readonly rect: readonly number[] }[]
  readonly firstArches: readonly (EnvelopeArch & {readonly radialRingMm:number})[]
  readonly firstPurlin: {readonly courtSeatOffsetYMm:number;readonly widthTangentMm:number;readonly depthNormalMm:number}
  readonly portalSection: { readonly steelTopMm: number; readonly steelBottomMm: number; readonly beamWidthMm: number; readonly padstoneDepthMm: number; readonly padstoneBedMm: number }
  readonly coreCells: readonly { readonly id: string; readonly rectXYXYMm: readonly number[]; readonly receiverId: string; readonly routeKind: string }[]
  readonly pads: readonly { readonly id: string; readonly reactionXYMm: readonly number[]; readonly wallId: string }[]
}
const EPS = 1e-7
const rectArea = (r: readonly number[]) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1])
/** Union clipping handles internal/envelope T junctions without double-counting plan contact. */
function coverage(rect: readonly number[], cells: NorthRoofSeatSource['coreCells']) {
  const hits = cells.flatMap(c => {
    const r = [Math.max(rect[0], c.rectXYXYMm[0]), Math.max(rect[1], c.rectXYXYMm[1]),
      Math.min(rect[2], c.rectXYXYMm[2]), Math.min(rect[3], c.rectXYXYMm[3])]
    return rectArea(r) > 0 ? [{ ...c, intersectionXYXYMm: r }] : []
  })
  const axis = (k: number) => [...new Set([rect[k], rect[k + 2], ...hits.flatMap(c => [c.intersectionXYXYMm[k], c.intersectionXYXYMm[k + 2]])])].sort((a, b) => a - b)
  const xs = axis(0), ys = axis(1)
  let area = 0
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const x = (xs[i - 1] + xs[i]) / 2, y = (ys[j - 1] + ys[j]) / 2
    if (hits.some(c => x >= c.intersectionXYXYMm[0] && x <= c.intersectionXYXYMm[2]
      && y >= c.intersectionXYXYMm[1] && y <= c.intersectionXYXYMm[3])) area += (xs[i] - xs[i - 1]) * (ys[j] - ys[j - 1])
  }
  return { areaMm2: area, unallocatedAreaMm2: Math.max(0, rectArea(rect) - area), cells: hits }
}

/** Full rectangle extrema of the existing piecewise-linear ring law occur at corners or its break lines. */
function roofWitnesses(r: readonly number[], roof: RingRoofSource) {
  const xs = [...new Set([r[0], r[2], roof.shell / 2, roof.courtInset / 2, roof.shell - roof.courtInset / 2])].filter(v => v >= r[0] && v <= r[2])
  const ys = [...new Set([r[1], r[3], roof.shell / 2, roof.courtInset / 2, roof.shell - roof.courtInset / 2])].filter(v => v >= r[1] && v <= r[3])
  // Crossing x=y and x=shell-y also changes the nearest-edge plane.
  for (const x of [...xs]) for (const y of [x, roof.shell - x]) if (y >= r[1] && y <= r[3]) ys.push(y)
  for (const y of [...ys]) for (const x of [y, roof.shell - y]) if (x >= r[0] && x <= r[2]) xs.push(x)
  return [...new Set(xs)].flatMap(x => [...new Set(ys)].map(y => [x, y, ringRoofHeight(roof, x, y) - roof.buildDepth] as const))
}
export function calculateNorthRoofSeat(source: NorthRoofSeatSource, choice: NorthRoofSeatChoice | null) {
  if (choice) admitNorthRoofSeatChoice(choice)
  const normal = source.normalLayersMm.reduce((sum, [,d]) => sum+d, 0)
  if (source.normalLayersMm[0]?.[0] !== 'primary' || source.normalLayersMm.some(([,d]) => !Number.isFinite(d) || d <= 0)
    || Math.abs(normal/Math.cos(source.roof.pitchDeg*Math.PI/180)-source.roof.buildDepth) > EPS) {
    throw new TypeError('North roof recipe thickness or primary layer is inconsistent')
  }
  const translation = source.currentFirstFflMm - source.sourceFirstFflMm
  const datum = { sourceFirstFflMm: source.sourceFirstFflMm, currentFirstFflMm: source.currentFirstFflMm,
    roofTranslationMm: translation, stockBudgetTopMm: source.currentFirstFflMm + source.stockHeightBudgetMm,
    stockBudgetIsWallhead: false as const }
  const limits = { structuralAdequacy: false as const, buildabilityAccepted: false as const,
    signedRoofActionsAvailable: false as const, receiverResistanceAccepted: false as const,
    currentHouseAdopted: false as const }
  if (!choice) return { status: 'unsupported-no-located-seat' as const, datum, choice: null, seats: [], geometryScreen: false,
    diagnostics: ['NORTH_ROOF_RECEIVER_DATUM_REQUIRED', 'NORTH_ROOF_SIGNED_ACTIONS_REQUIRED'], ...limits }
  const chosenLayers = source.normalLayersMm.map(([id,d]) => [id,id==='primary'?choice.primaryNormalDepthMm:d] as const)
  const changedDepth = chosenLayers.reduce((sum,[,d])=>sum+d,0)/Math.cos(source.roof.pitchDeg*Math.PI/180)
  const roof = { ...source.roof, buildDepth:changedDepth, eaves: source.roof.eaves + translation + choice.roofRiseMm }
  const receiverTop = choice.masonryHeadZMm + choice.lowerBedMm + choice.receiverDepthMm
  const soleBottom = receiverTop + choice.upperBedMm, soleTop = soleBottom + choice.soleThicknessMm
  const seats = ['portal-court/east', 'portal-garden/east'].map(id => {
    const pad = source.pads.find(p => p.id === id)
    if (!pad) throw new TypeError(`Missing source north roof receiver pad ${id}`)
    const x = pad.reactionXYMm[0] + choice.offsetFromEastPadXMm, y = pad.reactionXYMm[1]
    const w = choice.heelWidthXMm, l = choice.heelLengthYMm, t = choice.settingEachMm
    const foot = [x - w / 2, y - l / 2, x + w / 2, y + l / 2]
    const setting = [foot[0] - t, foot[1] - t, foot[2] + t, foot[3] + t]
    const receiver = [x-choice.receiverWidthXMm/2, y-choice.receiverLengthYMm/2, x+choice.receiverWidthXMm/2, y+choice.receiverLengthYMm/2]
    const receiverCovered = coverage(receiver, source.coreCells)
    const footprintFitsReceiver = setting[0] >= receiver[0]-EPS && setting[1] >= receiver[1]-EPS
      && setting[2] <= receiver[2]+EPS && setting[3] <= receiver[3]+EPS
    const nominal = roofWitnesses(foot, roof), adverse = roofWitnesses(setting, roof)
    const minRoof = Math.min(...nominal.map(p => p[2])), minAdverse = Math.min(...adverse.map(p => p[2]))
    const covered = coverage(setting, source.coreCells)
    const portalId = id.split('/')[0]
    const currentReceiverCells = source.coreCells.filter(c => c.receiverId === portalId && c.routeKind === 'finite-steel-plan-contact')
    const onPortal = coverage(setting, currentReceiverCells), receiverOnPortal = coverage(receiver, currentReceiverCells)
    const minWeb = minRoof - soleTop, minWebAfterSetting = minAdverse - soleTop
    // The taper is cut to the matched underside. This checks reserved stock depth, not weld capacity.
    const wallId=id.includes('court')?'court-north':'outer-north'
    const archComparisons=source.firstArches.filter(a=>a.wall===wallId).flatMap(a=>{
      const {radius,centreZ}=upperEnvelopeArchCircle(a),outer=radius+a.radialRingMm
      if(!Number.isFinite(a.radialRingMm)||a.radialRingMm<=0)throw new TypeError(`Missing source arch radial ring ${a.id}`)
      const near=Math.max(receiver[0],Math.min(receiver[2],a.centre)),dx=near-a.centre
      const adverseNear=Math.max(receiver[0]-t,Math.min(receiver[2]+t,a.centre)),adverseDx=adverseNear-a.centre
      if(Math.abs(adverseDx)>outer)return[]
      const z=Math.abs(dx)<=outer?source.currentFirstFflMm+centreZ+Math.sqrt(Math.max(0,outer**2-dx**2)):null
      const adverseZ=source.currentFirstFflMm+centreZ+Math.sqrt(Math.max(0,outer**2-adverseDx**2))
      const jamb=Math.max(receiver[0]-(a.centre+a.width/2),(a.centre-a.width/2)-receiver[2])-t
      return[{archId:a.id,maxExtradosZMm:z,headClearanceMm:z===null?null:choice.masonryHeadZMm-z,
        maxAdverseExtradosZMm:adverseZ,headClearanceAfterHorizontalSettingMm:choice.masonryHeadZMm-adverseZ,
        receiverWestToClearJambAfterSettingMm:jamb,extradosIsConservativeUpperCircleBound:true as const,
        physicalArchThrustAndReceiverResistanceAccepted:false as const}]
    })
    const headAndArchEnvelopeScreen=archComparisons.every(a=>a.headClearanceAfterHorizontalSettingMm>=-EPS&&a.receiverWestToClearJambAfterSettingMm>=-EPS)
    const geometryScreen = headAndArchEnvelopeScreen && covered.unallocatedAreaMm2 < EPS && receiverCovered.unallocatedAreaMm2 < EPS
      && onPortal.unallocatedAreaMm2 < EPS && receiverOnPortal.unallocatedAreaMm2 < EPS
      && footprintFitsReceiver && choice.masonryHeadZMm > source.proposedMasonryBaseZMm && minWebAfterSetting >= choice.minimumWebDepthMm - EPS
    // The complete fabricated taper touches the roof: spare web stock is not free lifting space.
    const installedLiftClearance = -choice.installationLiftMm
    const toolTop = soleBottom-choice.toolTopBelowSoleMm
    const tool = [x+choice.toolOffsetXMm-choice.toolWidthAlongMm/2, id.includes('court') ? receiver[3]+choice.toolStandOffYMm : receiver[1]-choice.toolStandOffYMm-choice.receiverLengthYMm,
      toolTop-choice.toolHeightBelowSoleMm, x+choice.toolOffsetXMm+choice.toolWidthAlongMm/2,
      id.includes('court') ? receiver[3]+choice.toolStandOffYMm+choice.receiverLengthYMm : receiver[1]-choice.toolStandOffYMm, toolTop]
    const ceilingBottom = source.privateCeilingTopControlZMm+translation-choice.localPrivateCeilingDepthMm
    const wallMargins = source.internalWallFinishBoxesXYXYMm.map(w => ({id:w.id,
      clearanceMm:Math.max(w.rect[0]-tool[3],tool[0]-w.rect[2],w.rect[1]-tool[4],tool[1]-w.rect[3])-t}))
    const sideToolReservationScreen = toolTop+t <= ceilingBottom+EPS && wallMargins.every(w=>w.clearanceMm>=-EPS)
    const installationScreen = choice.installation === 'before-roof-cover' || installedLiftClearance >= -EPS
    return { id: `north-roof/${id}`, centreXYMm: [x, y], lowerPadId: id, lowerPadWallId: pad.wallId,
      lowerPadReactionXYMm: pad.reactionXYMm, offsetToLowerPadMm: [x - pad.reactionXYMm[0], 0],
      nominalFootprintXYXYMm: foot, settingFootprintXYXYMm: setting,
      soleBoxXYZXYZMm: [foot[0], foot[1], soleBottom, foot[2], foot[3], soleTop],
      receiverBoxXYZXYZMm: [receiver[0], receiver[1], choice.masonryHeadZMm + choice.lowerBedMm, receiver[2], receiver[3], receiverTop],
      proposedMasonryBaseZMm: source.proposedMasonryBaseZMm, masonryHeadZMm: choice.masonryHeadZMm, roofUndersideCornersXYZMm: nominal,
      adverseRoofUndersideWitnessesXYZMm: adverse, minRoofUndersideZMm: minRoof,
      minWebDepthMm: minWeb, minWebDepthAfterSettingMm: minWebAfterSetting,
      taperedWebTopXYZMm: nominal, sourceCorePlanAreaMm2: covered.areaMm2, sourceCoreUnallocatedAreaMm2: covered.unallocatedAreaMm2,
      namedPortalReceiverId: portalId, planContactAreaMm2: onPortal.areaMm2, unallocatedAreaMm2: onPortal.unallocatedAreaMm2,
      planCells: covered.cells, receiverPlanCells: receiverCovered.cells, receiverSourceCoreUnallocatedAreaMm2: receiverCovered.unallocatedAreaMm2, receiverUnallocatedAreaMm2: receiverOnPortal.unallocatedAreaMm2, footprintFitsReceiver,
      rigidBedUnitActionSettingComparator: compressionOnlyPadContact(1, [t,t], choice.receiverWidthXMm, choice.receiverLengthYMm),
      upperArchEnvelopeComparisons:archComparisons,headAndArchEnvelopeScreen,
      geometryScreen, installationScreen, installedLiftClearanceMm: installedLiftClearance,
      installationRequiresOpenRoof: choice.installation === 'before-roof-cover',
      installationRequiresOpenCeiling: !sideToolReservationScreen,
      sideToolReservationBoxXYZXYZMm: tool, sideToolReservationScreen, sideToolWallMargins: wallMargins,
      localPrivateCeilingComparison: { topZMm: source.privateCeilingTopControlZMm+translation, bottomZMm: ceilingBottom,
        authoredLocalDepthMm: choice.localPrivateCeilingDepthMm, ceilingPlanContinuationAccepted:false as const,
        topClearanceAfterSettingMm:ceilingBottom-toolTop-t },
      sideToolAccessAccepted: false as const, fixedTaperContactAfterSettingAccepted: false as const,
      taperRequiresSurveyAndCutBeforeRoofErection: true as const,
      requiredSettingHeightCompensationMm: t*Math.tan(roof.pitchDeg*Math.PI/180),
      fullReceiverLoadDistributionAccepted: false as const, belowPadLoadPathAccepted: false as const }
  })
  const roofSection = (() => {
    const x = seats[0].centreXYMm[0]
    return [roof.shell-roof.courtInset-roof.overhang,roof.shell-roof.courtInset, ...seats.map(p => p.centreXYMm[1]), roof.shell-roof.courtInset/2, roof.shell,roof.shell+roof.overhang].sort((a,b)=>a-b).map(y =>
      ({ xMm:x, yMm:y, weatherZMm:ringRoofHeight(roof,x,y), undersideZMm:ringRoofHeight(roof,x,y)-roof.buildDepth }))
  })()
  const terminationY=roof.shell-roof.courtInset-(choice.courtPrimaryTermination==='full-eave'?roof.overhang:0)
  const noseGap=terminationY-seats[0].centreXYMm[0]-choice.primaryWidthMm/2-choice.hipWidthMm/Math.SQRT2
  const courtNose={terminationYMm:terminationY,courtSeatToPrimaryEndMm:seats[0].centreXYMm[1]-terminationY,
    overhangCantileverResistanceAccepted:false as const,clearanceMm:noseGap,clearanceAfterSettingMm:noseGap-choice.settingEachMm,
    hypotheticalNoseTwinCleatClearanceMm:noseGap-2*choice.cleatReservationEachMm,
    barePrimaryNoseScreen:noseGap-choice.settingEachMm>=-EPS,fullRoofFramingAccepted:false as const,
    directSupportedEaveTrimmerRequired:choice.courtPrimaryTermination==='at-court-wall'}
  const rowY=seats[0].centreXYMm[1]+source.firstPurlin.courtSeatOffsetYMm
  const secondaryHalf=(source.firstPurlin.depthNormalMm*Math.sin(roof.pitchDeg*Math.PI/180)
    +source.firstPurlin.widthTangentMm*Math.cos(roof.pitchDeg*Math.PI/180))/2
  const axisGap=rowY-seats[0].centreXYMm[0]-choice.primaryWidthMm/2-choice.hipWidthMm/Math.SQRT2-2*choice.cleatReservationEachMm
  const firstPurlinRow={rowYMm:rowY,secondaryWidthTangentMm:source.firstPurlin.widthTangentMm,
    secondaryDepthNormalMm:source.firstPurlin.depthNormalMm,secondaryYHalfProjectionMm:secondaryHalf,nearFaceYMm:rowY-secondaryHalf,
    axisClearanceWithTwinCleatReservationsMm:axisGap,finiteClearanceWithTwinCleatReservationsMm:axisGap-secondaryHalf,
    finiteClearanceAfterSettingMm:axisGap-secondaryHalf-choice.settingEachMm,
    finiteReservationScreen:axisGap-secondaryHalf-choice.settingEachMm>=-EPS,
    geometryOnlySourceFields:'ordinary.rows[].x; sections.secondary.B/H',connectionAndLayoutAccepted:false as const}
  const geometryScreen = seats.every(p => p.geometryScreen)
  const restraintPresent = choice.upliftRestraint && choice.lateralRestraint
  return { status: 'authored-section-comparison' as const, datum, choice, roof,
    firstPurlinRow, courtNose, roofSection, portalSection:source.portalSection, chosenNormalLayersMm:chosenLayers, sourceNormalLayersMm: source.normalLayersMm, receiverTopZMm: receiverTop, soleTopZMm: soleTop, seats, geometryScreen,
    restraintProposed:restraintPresent, restraintGeometryAndConnectionAccepted:false as const, installationScreen: seats.every(p => p.installationScreen),
    diagnostics: [...(!geometryScreen ? ['NORTH_ROOF_SEAT_GEOMETRY_FAIL'] : []),
      ...(!restraintPresent ? ['NORTH_ROOF_POSITIVE_RESTRAINT_MISSING'] : []),
      ...(seats.some(p => !p.installationScreen) ? ['NORTH_ROOF_INSTALLATION_PATH_FAIL'] : []),
      ...(!courtNose.barePrimaryNoseScreen?['NORTH_ROOF_COURT_HIP_NOSE_CLASH']:[]),
      ...(courtNose.directSupportedEaveTrimmerRequired?['NORTH_ROOF_DIRECT_SUPPORTED_EAVE_TRIMMER_REQUIRED']:[]),
      ...(!firstPurlinRow.finiteReservationScreen?['NORTH_ROOF_FIRST_PURLIN_FINITE_RESERVATION_FAIL']:[]),
      'NORTH_ROOF_NEW_PRIMARY_LAYOUT_NOT_JOINED_TO_FRAME_OR_PURLINS',
      'NORTH_ROOF_SIGNED_ACTIONS_REQUIRED', 'NORTH_ROOF_RECEIVER_AND_CONNECTION_RESISTANCE_REQUIRED',
      'NORTH_ROOF_FIXED_TAPER_CONTACT_AFTER_SETTING_UNQUALIFIED',
      'NORTH_ROOF_NEW_MASS_AND_ACTIONS_NOT_JOINED',
      'NORTH_ROOF_CLOSED_CEILING_SIDE_ACCESS_UNQUALIFIED',
      ...(seats.some(p=>!p.sideToolReservationScreen)?['NORTH_ROOF_SIDE_TOOL_RESERVATION_FAIL']:[]),
      'NORTH_ROOF_OPEN_ROOF_ASSEMBLY_AND_SIDE_RESTRAINT_ACCESS_UNQUALIFIED'],
    invalidatedEvidence: ['historical RC roof reactions and wallhead connection', 'unlocated upper stock budget as wallhead',
      'upper stock quantities/routes at newly located masonry base/head and receiver replacement',
      'new primary plane, court eave trimmer, hip/valley and purlin layout',
      'roof/member/weld/receiver strength and stiffness', 'air, thermal, fire, rainwater and service-access applicability at changed seat'],
    ...limits }
}
