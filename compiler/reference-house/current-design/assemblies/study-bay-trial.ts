import { sha256SemanticFingerprint } from '../../../core/identity.js'
import type { StudyRoomKit } from './study-room-kit.js'
import type { compileStudyRoomAssembly } from './study-room-assembly.js'

// Authored trial assumptions, not a hardware catalogue or installation acceptance.
const referenceParameters = {
  widthInsetMm: 2, faceBottomCutMm: 2, thicknessMm: 12, thicknessToleranceMm: .15,
  sleeveLengthMm: 12.8, sleeveLengthToleranceMm: .05, sleeveOutsideDiameterMm: 5, sleeveDiameterToleranceMm: .05,
  washerStackMm: 3, washerStackToleranceMm: .2, washerOutsideDiameterMm: 16,
  screwLengthMm: 20, screwLengthToleranceMm: .2, minimumThreadEntryMm: 3.5, minimumTipReserveMm: .35,
  padThicknessMm: 5.8, padThicknessToleranceMm: .1, padFrontFromCoreMm: 13.5, padSettingToleranceMm: .05, landThicknessMm: 3, landLevelToleranceMm: .15, minimumLandContactMm: 5,
  maximumBowMm: .3, setUncertaintyMm: .15, sideMachiningToleranceMm: .15,
  widthStrain: .012, thicknessStrain: .0188, longitudinalGrowthMm: 1,
  sideSlotWidthMm: 9.5, slotWidthToleranceMm: .1, sideSlotHeightMm: 7, fastenerEdgeXMm: 40, fastenerEdgeZMm: 60,
  landCentreOffsetMm: 95, landWidthMm: 40, landRearFromCoreMm: 9, landFrontFromCoreMm: 20,
  pullCentreOffsetMm: 95, pullCentreOffsetZMm: 24.25, pullProjectionMm: 35, pullHeadDepthMm: 8,
  fingerThicknessMm: 25, bodyRadiusMm: 300, bodySettingMm: 5, frontStandoffMm: 210, drawMm: 40,
  toolLengthMm: 190, toolRadiusMm: 18, maximumReachMm: 600,
} as const
export type StudyBayTrialParameters = { readonly [K in keyof typeof referenceParameters]: number }
export type StudyBayTrialCase = {
  readonly schema: 'ias-study-bay-trial-case/1'
  readonly openingId: string
  readonly side: 'east'
  readonly row: 'lower'
  readonly parameters: StudyBayTrialParameters
  readonly previousEvidenceDigest?: string
}
export function readStudyBayTrialReferenceCase(): StudyBayTrialCase {
  return { schema: 'ias-study-bay-trial-case/1', openingId: 'GROUND/south-window-0', side: 'east', row: 'lower', parameters: { ...referenceParameters } }
}
export function admitStudyBayTrialCase(value: unknown): StudyBayTrialCase {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('INVALID_STUDY_BAY_TRIAL_CASE')
  const v = value as Record<string, unknown>, p = v.parameters
  if (Object.keys(v).some(k => !['schema', 'openingId', 'side', 'row', 'parameters', 'previousEvidenceDigest'].includes(k))
    || v.schema !== 'ias-study-bay-trial-case/1' || typeof v.openingId !== 'string' || v.side !== 'east' || v.row !== 'lower'
    || !p || typeof p !== 'object' || Array.isArray(p)
    || (v.previousEvidenceDigest !== undefined && typeof v.previousEvidenceDigest !== 'string')) throw new TypeError('INVALID_STUDY_BAY_TRIAL_CASE')
  const values = p as Record<string, unknown>
  if (Object.keys(values).length !== Object.keys(referenceParameters).length || Object.keys(values).some(k => !(k in referenceParameters))
    || Object.keys(referenceParameters).some(k => typeof values[k] !== 'number' || !Number.isFinite(values[k]) || (values[k] as number) < 0)) throw new TypeError('INVALID_STUDY_BAY_TRIAL_PARAMETERS')
  return value as StudyBayTrialCase
}
type Assembly = ReturnType<typeof compileStudyRoomAssembly>
type Box = readonly [number, number, number, number]
const overlap = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
function insideBands(box: Box, bands: readonly Box[]) {
  const cuts = [...new Set([box[1], box[3], ...bands.flatMap(b => [b[1], b[3]]).filter(y => y > box[1] && y < box[3])])].sort((a,b) => a-b)
  return cuts.slice(1).every((end,i) => bands.some(b => b[1] <= cuts[i] && b[3] >= end && b[0] <= box[0] && b[2] >= box[2]))
}

export function compileStudyBayTrial(kit: StudyRoomKit, assembly: Assembly, request: StudyBayTrialCase, methodIdentity: string | undefined) {
  const p = request.parameters
  const validMethodIdentity = typeof methodIdentity === 'string' && /^[a-f0-9]{40}$/.test(methodIdentity)
  const source = { roomId: kit.source.roomId, kitBindingDigest: kit.source.bindingDigest,
    assemblyInputDigest: assembly.source.inputDigest, method: 'ias-study-bay-trial/1', methodGitBlob: validMethodIdentity ? methodIdentity : null,
    digest: sha256SemanticFingerprint({ kit: kit.source, assembly: assembly.source, methodGitBlob: validMethodIdentity ? methodIdentity : null, request: { ...request, previousEvidenceDigest: undefined } }) }
  const wall = assembly.walls.find(w => w.id === 'south')
  const opening = wall?.reserves.find(r => r.id === request.openingId && r.role === 'retained-mineral-window-surround')
  const piece = opening && wall?.pieces.find(part => Math.abs(part.box[0] - opening.box[2]) < 1e-6 && part.box[1] === assembly.design.bottomMm)
  const diagnostic = (code: string, detail: string) => ({ code, detail, severity: 'error' as const })
  const missing = !validMethodIdentity || !wall || !opening || !piece || assembly.face !== 'oak'
  if (missing) return { schema: 'ias-study-bay-trial/1', state: 'source-withheld' as const, source, request,
    selected: null, geometry: null, checks: null, diagnostics: [validMethodIdentity
      ? diagnostic('IAS_BAY_SOURCE_UNAVAILABLE', 'The named south opening must have an east-adjacent lower oak face in this exact assembly.')
      : diagnostic('IAS_BAY_METHOD_IDENTITY_UNAVAILABLE', 'A current audited 40-character Git blob identity is required; no method receipt may be reused without it.')],
    claims: { physicalEvidence: false, installedAcceptance: false, capacity: 'unqualified' as const } }
  const [a, sourceBottom, c, d] = piece.faceBox
  const b = sourceBottom + p.faceBottomCutMm
  const trialFaceXZMm: Box = [a + p.widthInsetMm, b, c - p.widthInsetMm, d]
  const width = trialFaceXZMm[2] - trialFaceXZMm[0], height = d - b
  const cx = (a + c) / 2, cz = (b + d) / 2, finishY = wall.fixedMm, coreY = finishY - kit.wall.referenceDepthMm
  const at = (x: number, z: number) => [x, z] as const
  const retainers = [-1, 1].flatMap(x => [-1, 1].map(z => ({ id: `${x < 0 ? 'left' : 'right'}-${z < 0 ? 'lower' : 'upper'}`,
    centreXZMm: at(cx + x * (width / 2 - p.fastenerEdgeXMm), cz + z * (height / 2 - p.fastenerEdgeZMm)), slotMm: [p.sideSlotWidthMm, p.sideSlotHeightMm] as const })))
    .concat([{ id: 'centre-datum', centreXZMm: at(cx, cz), slotMm: [p.sleeveOutsideDiameterMm + .2, p.sideSlotHeightMm] as const }])
  const lands = [-1, 1].map(sign => ({ id: sign < 0 ? 'left-land' : 'right-land', centreXMm: cx + sign * p.landCentreOffsetMm,
    widthMm: p.landWidthMm, topZMm: b, fromCoreYMm: [p.landRearFromCoreMm, p.landFrontFromCoreMm] as const }))
  const pulls = [-1, 1].map(sign => ({ centreXZMm: at(cx + sign * p.pullCentreOffsetMm, cz + p.pullCentreOffsetZMm), projectionMm: p.pullProjectionMm }))
  const thicknessMaximum = (p.thicknessMm + p.thicknessToleranceMm) * (1 + p.thicknessStrain)
  const widthGrowth = width * p.widthStrain + 2 * p.sideMachiningToleranceMm
  const widthReserve = piece.box[2] - piece.box[0] - width - widthGrowth
  const slotXTravel = (p.sideSlotWidthMm - p.slotWidthToleranceMm - p.sleeveOutsideDiameterMm - p.sleeveDiameterToleranceMm) / 2
  const slotXDemand = (width / 2 - p.fastenerEdgeXMm) * p.widthStrain + 2 * p.sideMachiningToleranceMm
  const slotZTravel = (p.sideSlotHeightMm - p.sleeveOutsideDiameterMm - p.sleeveDiameterToleranceMm) / 2
  const slotZDemand = p.longitudinalGrowthMm / 2 + 2 * p.sideMachiningToleranceMm
  const minimumAxialFloat = p.sleeveLengthMm - p.sleeveLengthToleranceMm - thicknessMaximum
  const faceMaximumFromCore = p.padFrontFromCoreMm + p.padSettingToleranceMm + Math.max(thicknessMaximum, p.sleeveLengthMm + p.sleeveLengthToleranceMm) + p.maximumBowMm + p.setUncertaintyMm
  const dryMinimumThickness = p.thicknessMm - p.thicknessToleranceMm
  const adverseBackPositions = [p.padFrontFromCoreMm - p.padSettingToleranceMm,
    p.padFrontFromCoreMm + p.padSettingToleranceMm + p.sleeveLengthMm + p.sleeveLengthToleranceMm - dryMinimumThickness]
  const minimumLandContact = Math.min(...adverseBackPositions.map(back => Math.max(0,
    Math.min(back + dryMinimumThickness, p.landFrontFromCoreMm) - Math.max(back, p.landRearFromCoreMm))))
  const mappedServiceAperturesBehindFace = wall.reserves.filter(r => r.role === 'independent-service-opening' && overlap(piece.faceBox, r.box)).map(r => r.id)
  const minimumThreadEntry = p.screwLengthMm - p.screwLengthToleranceMm - (p.sleeveLengthMm + p.sleeveLengthToleranceMm) - p.washerStackMm - p.washerStackToleranceMm
  const maximumThreadEntry = p.screwLengthMm + p.screwLengthToleranceMm - (p.sleeveLengthMm - p.sleeveLengthToleranceMm) - p.washerStackMm + p.washerStackToleranceMm
  const fingerThroat = p.pullProjectionMm - p.pullHeadDepthMm
  const bodyCentre = [cx, finishY + p.bodyRadiusMm + p.frontStandoffMm] as const
  const bodyBox: Box = [bodyCentre[0] - p.bodyRadiusMm - p.bodySettingMm, bodyCentre[1] - p.bodyRadiusMm - p.bodySettingMm,
    bodyCentre[0] + p.bodyRadiusMm + p.bodySettingMm, bodyCentre[1] + p.bodyRadiusMm + p.bodySettingMm]
  const padRearMinimum = p.padFrontFromCoreMm - p.padSettingToleranceMm - p.padThicknessMm - p.padThicknessToleranceMm
  const fixedBackingEnd = assembly.layersMm.fixedAirPlane + assembly.layersMm.fixedSetting + assembly.layersMm.fixedMineralMaximum
  const toeSkirtClearance = b - p.landThicknessMm - p.landLevelToleranceMm - assembly.design.bottomMm
  const toolToBodyReserve = p.frontStandoffMm - p.bodySettingMm - p.toolLengthMm
  const reaches = retainers.map(r => Math.hypot(r.centreXZMm[0] - cx, p.bodyRadiusMm + p.frontStandoffMm))
  const furnitureClashes = kit.occupied.filter(([, box]) => overlap(bodyBox, box)).map(([id]) => id)
  const toolBoxes = retainers.map(r => ({ id: r.id, boxXYMm: [r.centreXZMm[0] - p.toolRadiusMm, finishY,
    r.centreXZMm[0] + p.toolRadiusMm, finishY + p.toolLengthMm] as Box }))
  const toolClashes = toolBoxes.flatMap(t => kit.occupied.filter(([, box]) => overlap(t.boxXYMm, box)).map(([id]) => ({ retainer: t.id, obstacle: id })))
  const occupiedEnvelopesInsideRoom = insideBands(bodyBox, kit.bands) && toolBoxes.every(t => insideBands(t.boxXYMm, kit.bands))
  const widthInside = width > 0 && height > 0 && retainers.every(r => Math.abs(r.centreXZMm[0] - cx) < width / 2 && Math.abs(r.centreXZMm[1] - cz) < height / 2)
  const dimensionsSupported = [p.thicknessMm, p.sleeveLengthMm, p.landWidthMm, p.landThicknessMm, p.padThicknessMm,
    p.sideSlotWidthMm, p.sideSlotHeightMm, p.washerOutsideDiameterMm, p.screwLengthMm].every(v => v > 0)
    && p.landFrontFromCoreMm > p.landRearFromCoreMm && p.landCentreOffsetMm + p.landWidthMm / 2 <= width / 2
  const checks = { widthMm: width, heightMm: height, widthGrowthMm: widthGrowth, widthReserveMm: widthReserve,
    thicknessMaximumMm: thicknessMaximum, minimumAxialFloatMm: minimumAxialFloat, faceMaximumFromCoreMm: faceMaximumFromCore,
    faceDepthReserveMm: kit.wall.referenceDepthMm - faceMaximumFromCore, slotXTravelMm: slotXTravel, slotXDemandMm: slotXDemand,
    slotZTravelMm: slotZTravel, slotZDemandMm: slotZDemand, minimumThreadEntryMm: minimumThreadEntry, maximumThreadEntryMm: maximumThreadEntry,
    padRearMinimumFromCoreMm: padRearMinimum, backingEndFromCoreMm: fixedBackingEnd, padBackingReserveMm: padRearMinimum - fixedBackingEnd,
    toeSkirtClearanceMm: toeSkirtClearance, toolToBodyReserveMm: toolToBodyReserve, maximumToolApproachPlanReachMm: Math.max(...reaches), reachScope: 'Plan distance only; shoulder height, 3D posture, force and actual loaded handling remain unqualified',
    slotXReserveMm: slotXTravel - slotXDemand, fingerThroatMm: fingerThroat, minimumPullProjectionForFingersMm: p.fingerThicknessMm + p.pullHeadDepthMm,
    bodyBoxXYMm: bodyBox, furnitureClashes, toolClashes, occupiedEnvelopesInsideRoom,
    minimumAdverseLandContactMm: minimumLandContact, landOverlapMm: Math.max(0, Math.min(p.padFrontFromCoreMm + p.thicknessMm, p.landFrontFromCoreMm) - Math.max(p.padFrontFromCoreMm, p.landRearFromCoreMm)),
    physicalEvidenceInvalidated: request.previousEvidenceDigest !== undefined && request.previousEvidenceDigest !== source.digest }
  const diagnostics = [
    ...(!dimensionsSupported ? [diagnostic('IAS_BAY_DIMENSIONS_OUTSIDE_DOMAIN', 'Thickness, sleeve, pad, screw, washer, slots and hard lands require positive dimensions and bounded bearing geometry.')] : []),
    ...(padRearMinimum < fixedBackingEnd ? [diagnostic('IAS_BAY_PAD_BACKING_CLASH', 'Adverse machined pad rear intersects the independently retained mineral board.')] : []),
    ...(minimumLandContact < p.minimumLandContactMm ? [diagnostic('IAS_BAY_INSUFFICIENT_LAND_CONTACT', 'The maximally floated adverse face lacks the declared minimum toe contact.')] : []),
    ...(toeSkirtClearance < 0 ? [diagnostic('IAS_BAY_LAND_SKIRT_CLASH', 'Toe and level tolerance intersect the independently retained skirt.')] : []),
    ...(toolToBodyReserve < 0 || Math.max(...reaches) > p.maximumReachMm ? [diagnostic('IAS_BAY_TOOL_BODY_OR_REACH_CLASH', 'The bounded straight tool approach conflicts with the torso or declared reach.')] : []),
    ...(!widthInside ? [diagnostic('IAS_BAY_FACE_OR_RETAINER_OUTSIDE_DOMAIN', 'Face and retainers must remain within the source allocation.')] : []),
    ...(widthReserve < 0 || slotXTravel < slotXDemand || slotZTravel < slotZDemand ? [diagnostic('IAS_BAY_MOVEMENT_CONFLICT', 'Adverse width or slot travel consumes the available clearance.')] : []),
    ...(minimumAxialFloat <= 0 ? [diagnostic('IAS_BAY_SLEEVE_CLAMPS_FACE', 'The wet/thick face reaches the shortest sleeve; restraint would clamp the timber.')] : []),
    ...(faceMaximumFromCore > kit.wall.referenceDepthMm ? [diagnostic('IAS_BAY_DEPTH_EXCEEDED', 'Thickness, bow and setting exceed the current finish datum.')] : []),
    ...(minimumThreadEntry < p.minimumThreadEntryMm || maximumThreadEntry > p.padThicknessMm - p.padThicknessToleranceMm - p.minimumTipReserveMm ? [diagnostic('IAS_BAY_THREAD_GEOMETRY_REJECTED', 'Screw entry is outside the explicitly assumed geometric interval; no strength rating inferred.')] : []),
    ...(fingerThroat < p.fingerThicknessMm ? [diagnostic('IAS_BAY_GRIP_INACCESSIBLE', 'Declared finger thickness exceeds the pull throat.')] : []),
    ...(furnitureClashes.length || toolClashes.length || !occupiedEnvelopesInsideRoom ? [diagnostic('IAS_BAY_OCCUPIED_APPROACH_CLASH', 'Declared body or tool plan intersects actual occupied furniture or leaves the source room.')] : []),
  ]
  return { schema: 'ias-study-bay-trial/1', state: diagnostics.length ? 'geometry-rejected' as const : 'trial-geometry-only' as const, source, request,
    selected: { pieceId: piece.id, openingId: opening.id, allocationXZMm: piece.box, sourceFaceXZMm: piece.faceBox, trialFaceXZMm,
      sizeMm: [width, height, p.thicknessMm], coreYMm: coreY, finishYMm: finishY, retainedFinishDepthMm: kit.wall.referenceDepthMm },
    geometry: { retainers, lands, pulls, padFrontYMm: coreY + p.padFrontFromCoreMm, bodyCentreXYMm: bodyCentre, toolBoxes },
    checks, diagnostics, claims: { physicalEvidence: false, installedAcceptance: false, capacity: 'unqualified' as const },
    comparison: { fixedControl: 'KEEP: fixed wainscot with independent existing G1 cover provides equivalent mapped service access.',
      screwedTrial: diagnostics.length ? 'REJECT current geometric assumptions' : 'KEEP for a physical finish-renewal trial only', mappedServiceAperturesBehindFace },
    sequence: ['Set a stable padded first rest before releasing fasteners.', 'Hold a pull before releasing the fifth screw; retain all sleeves and washers.',
      `Draw ${p.drawMm} mm roomward without lifting; adjacent faces and fixed return stay installed.`,
      'Support the complete face before releasing the pulls. Reverse onto both hard lands; do not use screws to force a misfit.',
      'Restore every sleeve, washer and screw; quarantine a missing retainer, damaged edge or unseated land.'],
    remaining: ['Centre datum is match-drilled and gauged against the actual sleeve; positional assembly fit remains a physical hold', 'Anchor, substrate, rail/pad and thread capacities', 'Pull attachment and loaded handling', 'Permanent protective-plane penetrations and seals',
      'Physical moisture, bow, repeated operation and retention tests', 'AABB plan envelopes do not qualify 3D posture, force, first-rest transfer or actual hands/tools'],
  }
}

export function drawStudyBayTrial(result: ReturnType<typeof compileStudyBayTrial>) {
  if (!result.selected || !result.geometry || !result.checks) return null
  const { selected: s, geometry: g, checks: c } = result, p = result.request.parameters
  const [x0,z0,x1,z1] = s.trialFaceXZMm, scale = .45, left = 45, top = 55
  const point = ([x,z]: readonly number[]) => [left + (x-x0)*scale, top + (z1-z)*scale]
  const holes = g.retainers.map(r => { const [x,y] = point(r.centreXZMm); return `<circle cx="${x}" cy="${y}" r="2" fill="none" stroke="#222"/><text x="${x+4}" y="${y+2}" font-size="3">${r.id}</text>` }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="420mm" viewBox="0 0 420 420"><title>One Study bay: source-bound trial geometry</title><rect width="420" height="420" fill="white"/><g font-family="sans-serif" fill="#222"><text x="15" y="18" font-size="7">Study bay — trial geometry, no installed acceptance</text><text x="15" y="29" font-size="4">${s.pieceId}</text><text x="15" y="38" font-size="4">${(x1-x0).toFixed(2)} × ${(z1-z0).toFixed(2)} × ${p.thicknessMm} mm · elevation 1:2.222 at actual size</text><rect x="${left}" y="${top}" width="${(x1-x0)*scale}" height="${(z1-z0)*scale}" fill="#eee5d7" stroke="#222" stroke-width=".4"/>${holes}<text x="220" y="65" font-size="5">Core → room section, 2:1</text><rect x="220" y="80" width="15" height="80" fill="#ddd"/><rect x="${220+p.padFrontFromCoreMm*2}" y="80" width="${p.thicknessMm*2}" height="80" fill="#eee5d7" stroke="#222"/><path d="M${220 + 2*s.retainedFinishDepthMm} 75V165" stroke="#777" stroke-dasharray="2 2"/><text x="220" y="178" font-size="4">27 mm retained finish datum</text><text x="220" y="188" font-size="4">Adverse face ${c.faceMaximumFromCoreMm.toFixed(3)} mm</text><text x="220" y="198" font-size="4">Finger throat ${c.fingerThroatMm} mm</text><text x="220" y="208" font-size="4">Thread entry ${c.minimumThreadEntryMm.toFixed(2)}–${c.maximumThreadEntryMm.toFixed(2)} mm</text><text x="220" y="228" font-size="4">${result.state}</text><text x="15" y="405" font-size="3">${result.source.digest}</text></g></svg>`
}
