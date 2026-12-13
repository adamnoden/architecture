import assert from 'node:assert/strict'

const datum = 'occupied-HAD-ground-FFL-Z0'
const axes = [0, 1, 2]
const finite = (row, count) => Array.isArray(row) && row.length === count && row.every(Number.isFinite)
const positiveBox = (row, dimensions) => finite(row, dimensions * 2) && row.slice(dimensions).every(size => size > 0)
const ordered = row => finite(row, 2) && row[0] < row[1]
const end = (box, axis) => box[axis] + box[axis + 3]
const overlap = (a, b) => axes.every(axis => a[axis] <= end(b, axis) && b[axis] <= end(a, axis))
const solid = (id, box) => ({ id, box })
const deck = (plan, bottom, top) => [plan[0], plan[1], bottom, plan[2], plan[3], top - bottom]

// Clip the convex hull of the eye box and the target segment to each solid's Y slab.
// Bounding that section in X and Z can withhold a clear ray, but cannot miss an obscured ray.
function blocksSight(eyes, targets, box, tolerance) {
  const near = box[1] - tolerance
  const far = end(box, 1) + tolerance
  const vertices = [...eyes, ...targets]
  const clipped = vertices.filter(point => point[1] >= near && point[1] <= far)
  for (const [index, start] of vertices.entries()) {
    for (const finish of vertices.slice(index + 1)) {
      const dy = finish[1] - start[1]
      if (dy === 0) continue
      for (const face of [near, far]) {
        const ratio = (face - start[1]) / dy
        if (ratio >= 0 && ratio <= 1) clipped.push(start.map((coordinate, axis) => coordinate + ratio * (finish[axis] - coordinate)))
      }
    }
  }
  return clipped.length > 0 && [0, 2].every(axis =>
    Math.max(...clipped.map(point => point[axis])) >= box[axis] - tolerance &&
    Math.min(...clipped.map(point => point[axis])) <= end(box, axis) + tolerance)
}

function containsFootprint(body, floors) {
  const intervals = floors.filter(floor => end(floor, 2) === body[2] &&
    floor[1] <= body[1] && end(floor, 1) >= end(body, 1))
    .map(floor => [floor[0], end(floor, 0)])
    .sort(([a], [b]) => a - b)
  let covered = body[0]
  for (const [start, finish] of intervals) if (start <= covered) covered = Math.max(covered, finish)
  return covered >= end(body, 0)
}

function readPortal(had) {
  const arch = had?.model?.outerServiceArch
  const opening = had?.model?.openings?.GROUND?.find(candidate => candidate.id === arch?.sourceOpening)
  assert(opening?.wall === 'outer-east' && finite([had.model.shell, opening.centre, opening.width,
    opening.jambFinishEach, had.renewal.operatorDeckZ], 5), 'Missing current occupied east service portal')
  const halfWidth = opening.width / 2 - opening.jambFinishEach
  assert(halfWidth > 0, 'East service portal has no finished clear width')
  return {
    id: opening.id, planeXMm: had.model.shell, finishedYMm: [opening.centre - halfWidth, opening.centre + halfWidth],
    walkingDeckZMm: had.renewal.operatorDeckZ, sillZMm: Number.isFinite(opening.sill) ? opening.sill : null,
  }
}

export function assessEastGroundWarningObservation({ had, receiving, candidate, targetSegmentXYZMm = null, opaqueGuard = false }) {
  const portal = readPortal(had)
  const held = {
    portal, qualifiedFirstHarmZMm: null, qualifiedWarningZMm: null,
    diagnostics: [
      'HAD/RWT: linked lowest susceptible joint, spill path and adverse tolerance not established',
      'RWT: visible local fault flow and normal-rain discrimination not established',
      'DPL/STR/RWT: dry site egress and installed landing, guarding and supports not established',
    ],
  }
  if (portal.sillZMm === null) held.diagnostics.unshift('HAD: occupied east service portal has no authored sill level')
  if (candidate == null) return {
    ...held, geometry: null, optical: { status: 'withheld', obstructionIds: [] }, approach: { status: 'withheld' },
    diagnostics: ['RWT: no visible target or dry observation point authored for the retained receiver', ...held.diagnostics],
  }
  const { observer, guard, tolerance } = candidate
  const start = receiving.east.maintenance.supportRelease.operator
  const patch = receiving.east.maintenance.stage
  const { renewal } = had
  const boxes = [...candidate.landingStructureReservations, ...candidate.channelWallReservations]
  assert(candidate.schema === 'rwt-east-ground-warning-observation/1' && candidate.datum === datum &&
    finite(observer.feet, 3) && finite(start, 3) && candidate.approachAfterReleaseStation.every(p => finite(p, 3)) &&
    finite([observer.bodyRadius, observer.bodyHeight, observer.eyeHeight], 3) &&
    [observer.bodyRadius, observer.bodyHeight, observer.eyeHeight].every(v => v > 0) &&
    [tolerance, observer.eyePlanTolerance, observer.eyeHeightTolerance].every(v => Number.isFinite(v) && v >= 0) &&
    finite([candidate.declaredNormalWaterZ, candidate.normalWaterAllowance], 2) && candidate.normalWaterAllowance >= 0 &&
    [candidate.landingPlan, patch, ...renewal.servicePlatformRegions].every(plan => positiveBox(plan, 2)) &&
    [candidate.landingBottomZ, candidate.landingTopZ, renewal.upperDeck.bottomZ, renewal.upperDeck.topZ].every(Number.isFinite) &&
    candidate.landingTopZ > candidate.landingBottomZ && renewal.upperDeck.topZ > renewal.upperDeck.bottomZ &&
    portal.walkingDeckZMm === renewal.upperDeck.topZ &&
    boxes.every(([id, box]) => id && positiveBox(box, 3)) &&
    [candidate.wetCorridor, candidate.goodsLiftReservation, renewal.hoistWorkingBox].every(box => positiveBox(box, 3)) &&
    [guard.extentX, guard.toeZ, guard.topRailZ, guard.barZ, guard.sightSlotBarsX].every(ordered) &&
    [guard.planeY, guard.thickness, guard.barWidth].every(Number.isFinite) && guard.thickness > 0 && guard.barWidth > 0 &&
    guard.barCentresX.every(Number.isFinite) && guard.sightSlotBarsX.every(x => guard.barCentresX.includes(x)),
    'Invalid occupied east-ground warning observation geometry')
  assert(targetSegmentXYZMm === null || Array.isArray(targetSegmentXYZMm) && targetSegmentXYZMm.length === 2 &&
    targetSegmentXYZMm.every(p => finite(p, 3)) && targetSegmentXYZMm[0][0] === targetSegmentXYZMm[1][0] &&
    targetSegmentXYZMm[0][2] === targetSegmentXYZMm[1][2] && targetSegmentXYZMm[0][1] < targetSegmentXYZMm[1][1],
    'Expected a horizontal clear lip segment across the east ground route')

  const liveDecks = renewal.servicePlatformRegions.map(plan => deck(plan, renewal.upperDeck.bottomZ, renewal.upperDeck.topZ))
  const landing = deck(candidate.landingPlan, candidate.landingBottomZ, candidate.landingTopZ)
  const floors = [...liveDecks, landing]
  const guardBox = ([x0, x1], [z0, z1]) => [x0, guard.planeY - guard.thickness / 2, z0, x1 - x0, guard.thickness, z1 - z0]
  const halfBar = guard.barWidth / 2
  const guardSolids = [
    solid('guard-toe', guardBox(guard.extentX, guard.toeZ)),
    solid('guard-top-rail', guardBox(guard.extentX, guard.topRailZ)),
    ...guard.barCentresX.map(x => solid(`guard-bar-${x}`, guardBox([x - halfBar, x + halfBar], guard.barZ))),
  ]
  if (opaqueGuard) guardSolids.push(solid('opaque-guard-control', guardBox(guard.extentX, [guard.toeZ[0], guard.topRailZ[1]])))
  const solids = [...floors.map((box, i) => solid(`deck-${i}`, box)), ...guardSolids, ...boxes.map(([id, box]) => solid(id, box))]
  const [eyeX, eyeY, feetZ] = observer.feet
  const eyeZ = feetZ + observer.eyeHeight
  const eyes = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].map(c => [
    eyeX + a * observer.eyePlanTolerance, eyeY + b * observer.eyePlanTolerance, eyeZ + c * observer.eyeHeightTolerance,
  ])))
  const obstructionIds = targetSegmentXYZMm === null ? []
    : solids.filter(({ box }) => blocksSight(eyes, targetSegmentXYZMm, box, tolerance)).map(({ id }) => id)
  const optical = { status: targetSegmentXYZMm === null ? 'withheld' : obstructionIds.length ? 'occluded' : 'declared-geometry-clear', obstructionIds }

  const approachPathXYZMm = [start, ...candidate.approachAfterReleaseStation]
  const [stageX, stageY, stageWidth, stageDepth] = patch
  const routeObstacles = [...solids.map(({ box }) => box), renewal.hoistWorkingBox, candidate.wetCorridor,
    candidate.goodsLiftReservation, [stageX, stageY, portal.walkingDeckZMm, stageWidth, stageDepth, 3000 - portal.walkingDeckZMm]]
  const radius = observer.bodyRadius + tolerance
  const routeClear = approachPathXYZMm.slice(1).every((finish, index) => {
    const origin = approachPathXYZMm[index]
    const body = [Math.min(origin[0], finish[0]) - radius, Math.min(origin[1], finish[1]) - radius, origin[2],
      Math.abs(origin[0] - finish[0]) + 2 * radius, Math.abs(origin[1] - finish[1]) + 2 * radius, observer.bodyHeight + tolerance]
    return origin[2] === finish[2] && containsFootprint(body, floors) &&
      !routeObstacles.some(box => end(box, 2) > body[2] && overlap(box, body))
  }) && approachPathXYZMm.at(-1).every((coordinate, axis) => coordinate === observer.feet[axis])
  const approach = { status: routeClear ? 'declared-closed-cover-geometry-clear' : 'blocked-or-unsupported' }
  if (!routeClear) held.diagnostics.unshift('RWT: trial approach lacks continuous closed-floor support or intersects an obstacle')
  if (optical.status === 'occluded') held.diagnostics.unshift('RWT: trial sight fan intersects a declared solid')
  const normalSeparationMm = targetSegmentXYZMm === null ? null
    : targetSegmentXYZMm[0][2] - candidate.declaredNormalWaterZ - candidate.normalWaterAllowance - tolerance
  if (normalSeparationMm !== null && normalSeparationMm <= 0) {
    held.diagnostics.unshift('RWT: trial lip is at or below the declared adverse normal-water comparison')
  }
  return { ...held, optical, approach, geometry: {
    observerFeetXYZMm: observer.feet, observerEyeXYZMm: [eyeX, eyeY, eyeZ], approachPathXYZMm,
    landingPlanMm: candidate.landingPlan, targetSegmentXYZMm, normalSeparationMm,
    guard: {
      planeYMm: guard.planeY, extentXMm: guard.extentX, toeZMm: guard.toeZ, topRailZMm: guard.topRailZ,
      adverseSlotXMm: [guard.sightSlotBarsX[0] + halfBar + tolerance, guard.sightSlotBarsX[1] - halfBar - tolerance],
    },
  } }
}
