import { sha256SemanticFingerprint } from '../core/identity.js'
import type { compileStudyRoomKitProjection } from './current-design/assemblies/study-room-kit-projection.js'

type StudyRoom = ReturnType<typeof compileStudyRoomKitProjection>
type PlanBox = readonly [number, number, number, number]
type Box = readonly [number, number, number, number, number, number]

// Published #1778 comparison allowances, in millimetres. Neither a rig
// specification nor a declaration of product dimensions or physical capacity.
const driverHeadSpaceMm = 8
const driverWithdrawalMm = 30
const driverStanceSetbackMm = 40
const earlyDrawMm = 0.5
const lowShoulderZMm = 600
const driverHandleMm = 75
export const studyBayDPullComparison = {
  // Häfele 903.09.260 supplies the diameter and centres. The projection
  // and hand challenge are assumptions carried forward from #1778.
  parameters: { pullProjectionMm: 60, pullHeadDepthMm: 16, fingerThicknessMm: 40 },
  fixingCentresMm: 225,
} as const

function intersects(a: PlanBox, b: PlanBox) {
  return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
}

function insideRoom(box: PlanBox, bands: readonly PlanBox[]) {
  const [left, rear, right, front] = box
  const cuts = [rear, ...bands.flatMap(band => [band[1], band[3]])
    .filter(y => rear < y && y < front).sort((a, b) => a - b), front]
  return cuts.slice(1).every((end, index) => bands.some(band =>
    band[0] <= left && band[1] <= cuts[index] && right <= band[2] && end <= band[3]
  ))
}

function plan(box: Box): PlanBox {
  return [box[0], box[1], box[3], box[4]]
}

function intersectsSolid(a: Box, b: Box) {
  return intersects(plan(a), plan(b)) && a[2] < b[5] && b[2] < a[5]
}

/** Checks the original installed toes only. The historical bench study supplies
 * no verified substitute for them. All access envelopes are geometric screens. */
export function compileStudyBayRemoval(room: StudyRoom, methodGitBlob: string) {
  const { bayTrial, kit, roomAssembly } = room
  const methodAvailable = /^[a-f0-9]{40}$/.test(methodGitBlob)
  const identity = {
    bayTrialDigest: bayTrial?.source.digest ?? null,
    methodGitBlob: methodAvailable ? methodGitBlob : null,
  }
  const source = { ...identity, digest: sha256SemanticFingerprint(identity) }
  const claims = { loadedHandling: false, physicalEvidence: false, installedAcceptance: false } as const
  const wall = roomAssembly.walls.find(candidate => candidate.id === 'south')
  const sourceId = bayTrial?.selected?.pieceId ?? bayTrial?.request.openingId ?? kit.source.roomId
  const diagnostic = (code: string, detail: string, affectedId = sourceId) => ({ code, detail, sourceId: affectedId })
  if (!methodAvailable || !bayTrial?.selected || !bayTrial.geometry || !bayTrial.checks || !wall) {
    return {
      schema: 'ias-study-bay-removal/1' as const, state: 'source-withheld' as const,
      decision: 'source-withheld' as const, claims, source,
      approach: null, withdrawal: null,
      diagnostics: [methodAvailable
        ? diagnostic('IAS_BAY_REMOVAL_SOURCE_UNAVAILABLE', 'A current, source-bound lower oak bay trial is required.')
        : diagnostic('IAS_BAY_REMOVAL_METHOD_UNAVAILABLE', 'A current method Git blob is required for this comparison.')],
    }
  }

  const { selected, checks, geometry } = bayTrial
  const p = bayTrial.request.parameters
  const serviceApertures = bayTrial.comparison?.mappedServiceAperturesBehindFace
  const serviceReview = !serviceApertures || serviceApertures.length > 0
  const decision = serviceReview ? 'service-access-review-required' as const : 'retain-fixed-with-independent-g1' as const
  const sourceDiagnostics = bayTrial.diagnostics.map(issue => diagnostic(issue.code, issue.detail))
  const occupied = (envelope: PlanBox) => kit.occupied
    .filter(([, obstacle]) => intersects(envelope, obstacle)).map(([id]) => id)
  const [x0, bottom, x1, top] = selected.trialFaceXZMm
  const [allocationLeft, allocationBottom, allocationRight, allocationTop] = selected.allocationXZMm
  const finishY = selected.finishYMm
  const startBack = geometry.padFrontYMm - p.padSettingToleranceMm
  const dryThickness = p.thicknessMm - p.thicknessToleranceMm
  const floatedBack = geometry.padFrontYMm + p.padSettingToleranceMm
    + p.sleeveLengthMm + p.sleeveLengthToleranceMm - dryThickness
  const landRear = selected.coreYMm + p.landRearFromCoreMm
  const landFront = selected.coreYMm + p.landFrontFromCoreMm
  const toeGeometrySupported = p.minimumLandContactMm > 0 && dryThickness > 0
    && p.landThicknessMm > 0 && p.landWidthMm > 0 && landFront > landRear
    && 2 * p.landCentreOffsetMm > p.landWidthMm
  const toeContactAt = (travelMm: number) => Math.min(...[startBack, floatedBack].map(seatedBack => {
    const back = seatedBack + travelMm
    return Math.max(0, Math.min(back + dryThickness, landFront) - Math.max(back, landRear))
  }))
  const earlyDraw = Math.min(earlyDrawMm, p.drawMm)
  const minimumToeContactAtStart = toeContactAt(0)
  const minimumToeContactAtHalfMillimetre = toeContactAt(earlyDraw)
  const minimumToeContactAtFullDraw = toeContactAt(p.drawMm)
  const forwardBearingReserve = toeGeometrySupported && minimumToeContactAtStart >= p.minimumLandContactMm
    ? Math.max(0, landFront - Math.max(startBack, floatedBack) - p.minimumLandContactMm) : 0
  const outwardFloat = checks.widthGrowthMm / 2 + p.setUncertaintyMm
  const panelMinimumX = x0 - outwardFloat
  const panelMaximumX = x1 + outwardFloat
  const panelMaximumZ = top + p.longitudinalGrowthMm
  const dPullParameters = studyBayDPullComparison.parameters
  const nominalPullModel = p.pullProjectionMm === dPullParameters.pullProjectionMm
    && p.pullHeadDepthMm === dPullParameters.pullHeadDepthMm
  const pullRadius = dPullParameters.pullHeadDepthMm / 2
  const fixingOffset = studyBayDPullComparison.fixingCentresMm / 2
  const pullAxisOutside = geometry.pulls.some(({ centreXZMm: [x, z] }) =>
    x0 > x || x > x1 || bottom > z || z > top)
  const dPullFootprintOutside = nominalPullModel && geometry.pulls.some(({ centreXZMm: [x, z] }) =>
    x - pullRadius < x0 || x + pullRadius > x1 || z - fixingOffset - pullRadius < bottom
    || z + fixingOffset + pullRadius > top)
  const pullSeparation = Math.abs(geometry.pulls[1].centreXZMm[0] - geometry.pulls[0].centreXZMm[0])
  const pullPairClash = pullSeparation === 0 || (nominalPullModel && pullSeparation <= 2 * (pullRadius + outwardFloat))
  const pullEnvelopeKnown = nominalPullModel && !pullAxisOutside && !dPullFootprintOutside && !pullPairClash
  const earliestPullY = startBack + dryThickness
  const latestPullFrontY = selected.coreYMm + checks.faceMaximumFromCoreMm + p.pullProjectionMm
  const pullParts: Box[] = pullEnvelopeKnown ? geometry.pulls.flatMap(({ centreXZMm: [x, z] }) => {
    const left = x - pullRadius - outwardFloat
    const right = x + pullRadius + outwardFloat
    const bar: Box = [left, earliestPullY + p.pullProjectionMm - p.pullHeadDepthMm, z - fixingOffset,
      right, latestPullFrontY, z + fixingOffset + p.longitudinalGrowthMm]
    const returns = [z - fixingOffset, z + fixingOffset].map((centreZ): Box => [
      left, earliestPullY, centreZ - pullRadius, right, latestPullFrontY, centreZ + pullRadius + p.longitudinalGrowthMm,
    ])
    return [bar, ...returns]
  }) : []
  const fullyDrawnBackY = startBack + p.drawMm
  const fullyDrawnFrontY = selected.coreYMm + checks.faceMaximumFromCoreMm + p.drawMm
  const drawnPanel = [panelMinimumX, fullyDrawnBackY, bottom, panelMaximumX, fullyDrawnFrontY, panelMaximumZ] as const
  // The part of the continuous normal sweep behind the finished wall datum
  // is charged against the source face allocation and retained return. The
  // room-side portion is checked against the actual occupied plan bands.
  const sweptPanel = [panelMinimumX, startBack, bottom, panelMaximumX, fullyDrawnFrontY, panelMaximumZ] as const
  // Enclose the full axial projection of both pull bodies in the timber's
  // X/Z bounds. This does not model gripping hands or later traverse and yaw.
  const sweptProjection = [panelMinimumX, startBack, bottom, panelMaximumX,
    fullyDrawnFrontY + p.pullProjectionMm, panelMaximumZ] as const
  const roomSideSweep = [panelMinimumX, finishY, panelMaximumX, sweptProjection[4]] as const
  const occupiedSweepClashes = occupied(roomSideSweep)
  const retainedOpeningClashes = wall.reserves.filter(reserve => intersects(
    [panelMinimumX, bottom, panelMaximumX, panelMaximumZ], reserve.box
  )).map(reserve => reserve.id)
  const allocationClear = allocationLeft < panelMinimumX && panelMaximumX < allocationRight
    && allocationBottom < bottom && panelMaximumZ < allocationTop
  const skirtClashes = wall.trims.filter(trim => bottom < trim.heightMm
    && trim.intervalMm[0] < panelMaximumX && panelMinimumX < trim.intervalMm[1]).map(trim => trim.id)

  // The original short driver approach does not also clear the loose stack.
  // Check the farther #1778 low approach, including the axial extraction stroke.
  const [bodyX, originalBodyY] = geometry.bodyCentreXYMm
  const bodyY = originalBodyY + driverStanceSetbackMm
  const bodyRadius = p.bodyRadiusMm + p.bodySettingMm
  const bodyBoxXYMm = [bodyX - bodyRadius, bodyY - bodyRadius, bodyX + bodyRadius, bodyY + bodyRadius] as const
  const approachClashes = occupied(bodyBoxXYMm)
  const toolRear = finishY + p.washerStackMm + p.washerStackToleranceMm + driverHeadSpaceMm + p.toolLengthMm
  const toolSweeps = geometry.retainers.map(retainer => {
    const [x, z] = retainer.centreXZMm
    const box = [x - p.toolRadiusMm, finishY, z - p.toolRadiusMm,
      x + p.toolRadiusMm, toolRear + driverWithdrawalMm, z + p.toolRadiusMm] as const
    const handleY = toolRear - driverHandleMm / 2
    const reach = Math.max(...[handleY, handleY + driverWithdrawalMm].map(y =>
      Math.hypot(x - bodyX, y - bodyY, z - lowShoulderZMm)))
    return { retainerId: retainer.id, box, reachMm: reach, obstacleIds: occupied(plan(box)),
      pullClash: pullParts.some(part => intersectsSolid(box, part)),
      insideRoom: insideRoom(plan(box), kit.bands), bodyClash: intersects(plan(box), bodyBoxXYMm) }
  })
  const bodyInsideRoom = insideRoom(bodyBoxXYMm, kit.bands)
  const toolStrokeReserveMm = driverWithdrawalMm
    - (p.screwLengthMm + p.screwLengthToleranceMm + p.washerStackMm + p.washerStackToleranceMm)
  const approachFailures = [
    ...(p.bodyRadiusMm <= 0 || p.toolRadiusMm <= 0 || p.toolLengthMm <= 0 || p.maximumReachMm <= 0
      ? [diagnostic('IAS_BAY_REMOVAL_APPROACH_DOMAIN_UNSUPPORTED', 'The body, tool and reach require positive declared envelopes.')] : []),
    ...(!bodyInsideRoom || approachClashes.length
      ? [diagnostic('IAS_BAY_REMOVAL_STANCE_BLOCKED', 'The driver stroke stance leaves the finished room or overlaps occupied contents.')] : []),
    ...toolSweeps.filter(tool => !tool.insideRoom || tool.bodyClash || tool.pullClash || tool.obstacleIds.length || tool.reachMm > p.maximumReachMm)
      .map(tool => diagnostic('IAS_BAY_REMOVAL_DRIVER_BLOCKED', 'The full axial driver stroke conflicts with the occupied approach or declared reach.', tool.retainerId)),
    ...(pullAxisOutside || dPullFootprintOutside
      ? [diagnostic('IAS_BAY_REMOVAL_PULL_OUTSIDE_FACE', 'A pull axis or its bounded footprint leaves the selected timber face.')] : []),
    ...(pullPairClash
      ? [diagnostic('IAS_BAY_REMOVAL_PULL_PAIR_CLASH', 'The two pulls share an axis or their bounded footprints overlap.')] : []),
    ...(toolStrokeReserveMm <= 0
      ? [diagnostic('IAS_BAY_REMOVAL_STACK_STROKE_SHORT', 'The driver stroke cannot release the complete adverse fastener stack.')] : []),
  ]
  const approachRejected = approachFailures.length || checks.fingerThroatMm < p.fingerThicknessMm
    || !checks.occupiedEnvelopesInsideRoom || checks.furnitureClashes.length || checks.toolClashes.length
  const retainedFinishClash = !allocationClear || retainedOpeningClashes.length > 0 || skirtClashes.length > 0
  const occupiedDrawClash = p.drawMm <= 0 || fullyDrawnBackY <= finishY
    || !insideRoom(roomSideSweep, kit.bands) || occupiedSweepClashes.length > 0
  const toeBearingLost = Math.min(minimumToeContactAtStart, minimumToeContactAtFullDraw) < p.minimumLandContactMm
  const withdrawalFailures = [
    ...(retainedFinishClash
      ? [diagnostic('IAS_BAY_REMOVAL_RETAINED_FINISH_CLASH', 'The adverse panel sweep intersects its retained allocation, return or skirt.')] : []),
    ...(occupiedDrawClash
      ? [diagnostic('IAS_BAY_REMOVAL_SWEEP_BLOCKED', 'The normal draw does not clear the finished wall and occupied room envelope.')] : []),
    ...(!toeGeometrySupported
      ? [diagnostic('IAS_BAY_REMOVAL_TOE_DOMAIN_UNSUPPORTED', 'The toe screen requires two distinct lands, positive contact and positive component dimensions.')] : []),
    ...(toeGeometrySupported && toeBearingLost
      ? [diagnostic('IAS_BAY_REMOVAL_TOE_BEARING_LOST', 'The installed toes fall below the minimum contact required during normal withdrawal. No independent transfer support is credited.')] : []),
  ]
  const diagnostics = [...sourceDiagnostics, ...approachFailures, ...withdrawalFailures,
    ...(serviceReview ? [diagnostic('IAS_BAY_REMOVAL_SERVICE_ACCESS_REVIEW', 'An unchanged independent service-access route cannot be inferred for this bay.')] : []),
    diagnostic('IAS_BAY_REMOVAL_RECEIVER_UNVERIFIED', 'No verified receiving fixture, retained support capacity or loaded reset evidence.')]
  return {
    schema: 'ias-study-bay-removal/1' as const,
    state: sourceDiagnostics.length || approachFailures.length || withdrawalFailures.length
      ? 'geometry-rejected' as const : 'handling-withheld' as const,
    decision, claims, source, diagnostics, mappedServiceAperturesBehindFace: serviceApertures ?? null,
    priorTrialEvidenceInvalidated: checks.physicalEvidenceInvalidated,
    approach: {
      state: approachRejected ? 'geometry-rejected' as const
        : pullEnvelopeKnown ? 'geometry-screen-only' as const : 'pull-envelope-withheld' as const,
      requiredGripMm: p.fingerThicknessMm, gripThroatMm: checks.fingerThroatMm,
      pullEnvelopeKnown, handClearanceVerified: false,
      bodyBoxXYMm, bodyInsideRoom, toolWithdrawalMm: driverWithdrawalMm, toolStrokeReserveMm,
      toolSweepsXyzMm: toolSweeps, occupiedClashes: approachClashes,
    },
    withdrawal: {
      collisionState: retainedFinishClash || occupiedDrawClash ? 'geometry-rejected' as const
        : pullEnvelopeKnown ? 'geometry-screen-only' as const : 'pull-envelope-withheld' as const,
      drawMm: p.drawMm, requiredToeContactMm: p.minimumLandContactMm, installedToeContactMm: minimumToeContactAtStart,
      forwardBearingReserveMm: forwardBearingReserve,
      earlyDrawMm: earlyDraw, adverseToeContactAtHalfMillimetreMm: minimumToeContactAtHalfMillimetre,
      adverseToeContactAtFullDrawMm: minimumToeContactAtFullDraw, sweptPanelXyzMm: sweptPanel,
      sweptPanelAndPullsXyzMm: pullEnvelopeKnown ? sweptProjection : null,
      drawnPanelXyzMm: drawnPanel, occupiedClashes: occupiedSweepClashes,
      retainedOpeningClashes, skirtClashes,
    },
  }
}
