import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const phaseSupports = {
  installed: ['installed'],
  overlap: ['installed', 'receiver'],
  moving: ['installed', 'receiver'],
  clear: ['receiver'],
  receiver: ['receiver'],
}
const phaseIds = Object.keys(phaseSupports)
const supportIds = ['installed', 'receiver']
const cylinderId = 'actual-cylinder-full-profile'
const homeId = 'actual-vessel-home-conservative-box'
const vector = (value, size) => Array.isArray(value) && value.length === size && value.every(Number.isFinite)
const interval = value => vector(value, 2) && value[0] < value[1]
const box = (value, dimensions) => vector(value, dimensions * 2) &&
  value.slice(dimensions).every((extent, axis) => extent > 0 && Number.isFinite(value[axis] + extent))
const named = value => typeof value === 'string' && value.trim().length > 0

export function readPlantSupportTransferStudy() {
  return JSON.parse(readFileSync(new URL('./plant-support-transfer-case.json', import.meta.url), 'utf8'))
}

function assertStudy(study) {
  if (study?.schema !== 'had-plant-support-transfer-case/1' ||
      !Object.hasOwn(study, 'transfer')) {
    throw new TypeError('Expected an explicit Plant support transfer case')
  }
  if (study.transfer === null) return
  const { kind, settingEachMm, cgBoxMm, contacts, phases, movingHardware } = study.transfer ?? {}
  if (kind !== 'synthetic-comparison' || !Number.isFinite(settingEachMm) || settingEachMm < 0 ||
      !vector(cgBoxMm, 4) || cgBoxMm[0] > cgBoxMm[2] || cgBoxMm[1] > cgBoxMm[3] ||
      !contacts || !phases ||
      !Array.isArray(movingHardware) || !movingHardware.length ||
      movingHardware.some(item => !named(item?.id) || !box(item.boxMm, 3)) ||
      new Set(movingHardware.map(item => item.id)).size !== movingHardware.length) {
    throw new TypeError('Expected synthetic tolerance, CG limits, fixed and receiving contacts, phases and complete hardware bounds in mm')
  }
  for (const support of supportIds) {
    const group = contacts[support]
    if (!Array.isArray(group) || group.some(contact => !named(contact?.id) || !box(contact.padMm, 2) ||
        !box(contact.seatMm, 2) || (contact.floorMm !== null && !box(contact.floorMm, 2)) ||
        !interval(contact.guaranteedStrokeMm)) || new Set(group.map(contact => contact.id)).size !== group.length) {
      throw new TypeError(`Expected distinct ${support} contacts with pad, seat, floor-bearing and guaranteed stroke data`)
    }
  }
  for (const [index, id] of phaseIds.entries()) {
    const previous = phaseIds[index - 1]
    if (!interval(phases[id]) || (previous && phases[id][0] !== phases[previous][1])) {
      throw new TypeError('Expected five positive phases forming one contiguous stroke')
    }
  }
  if (study.transfer.capture !== undefined && (!Array.isArray(study.transfer.capture) ||
      study.transfer.capture.some(item => !named(item?.id) || !supportIds.includes(item.support) || item.evidence !== 'synthetic' ||
        !interval(item.guaranteedStrokeMm)) ||
      new Set(study.transfer.capture.map(item => item.id)).size !== study.transfer.capture.length)) {
    throw new TypeError('Expected distinct synthetic capture states with guaranteed whole-stroke intervals')
  }
  const datum = study.transfer.datum
  if (datum !== undefined && (datum?.name !== 'occupied-ground-FFL' ||
      ![datum.lowestBearingZMm, datum.lowestRetainedFromBearingMm, datum.reliefOutletFromBearingMm, datum.highestRetainedFromBearingMm].every(Number.isFinite) ||
      datum.reliefOutletFromBearingMm < 0 || datum.highestRetainedFromBearingMm < datum.reliefOutletFromBearingMm ||
      datum.highestRetainedFromBearingMm < datum.lowestRetainedFromBearingMm ||
      !vector(datum.verticalStrokeMm, 2) || datum.verticalStrokeMm[0] > datum.verticalStrokeMm[1])) {
    throw new TypeError('Expected finite common-datum bearing, relief, highest retained point and vertical stroke bounds')
  }
}

function compareCaptureAndDatum(transfer, profile, occupiedInterface, report) {
  const capture = phaseIds.map(phase => {
    const stroke = transfer.phases[phase]
    const supports = phaseSupports[phase].map(support => {
      const guaranteed = (transfer.capture ?? []).filter(item => item.support === support &&
        item.guaranteedStrokeMm[0] <= stroke[0] && item.guaranteedStrokeMm[1] >= stroke[1])
      if (!guaranteed.length) report(phase, 'missing-positive-capture',
        `No ${support} captive restraint is declared through the whole stroke ${stroke.join('–')} mm`)
      return { support, captureIds: guaranteed.map(item => item.id) }
    })
    return { phase, supports, evidence: 'synthetic', physicallyQualified: false }
  })
  const datum = transfer.datum
  if (!datum || !occupiedInterface) {
    report('installed', 'missing-common-datum-input',
      'Bind the factory lowest bearing, relief outlet and highest retained point to the occupied source interface before screening the vertical stroke')
    return { capture, datum: null }
  }
  const reliefOutletZMm = datum.lowestBearingZMm + datum.reliefOutletFromBearingMm
  const reliefMismatchMm = reliefOutletZMm - occupiedInterface.reliefOutletZMm
  const lowestRetainedZMm = datum.lowestBearingZMm + datum.verticalStrokeMm[0] + datum.lowestRetainedFromBearingMm
  const highestRetainedZMm = datum.lowestBearingZMm + datum.verticalStrokeMm[1] + datum.highestRetainedFromBearingMm
  const headReserveMm = profile.heightMm - highestRetainedZMm - transfer.settingEachMm
  if (Math.abs(reliefMismatchMm) > 1e-6) report('installed', 'relief-datum-mismatch',
    `The factory relief outlet differs from the bound occupied interface by ${reliefMismatchMm} mm; re-author the service interface rather than inherit its fit`)
  if (lowestRetainedZMm < 0 || headReserveMm < 0) report('moving', 'datum-exceeds-cargo-profile',
    `The complete retained assembly needs lower bound >=0 and nonnegative height reserve: lower ${lowestRetainedZMm} mm, head ${headReserveMm} mm`)
  return { capture, datum: { reliefOutletZMm, reliefMismatchMm, lowestRetainedZMm, highestRetainedZMm, headReserveMm,
    evidence: 'synthetic', physicallyQualified: false } }
}

function contactExtent([x, y, width, depth], setting) {
  return [x + setting, y + setting, x + width - setting, y + depth - setting]
}

function contactOverlap(pad, seat) {
  return [Math.max(pad[0], seat[0]), Math.max(pad[1], seat[1]),
    Math.min(pad[2], seat[2]), Math.min(pad[3], seat[3])]
}

function contactCorners([left, south, right, north]) {
  if (left >= right || south >= north) return []
  return [[left, south], [right, south], [right, north], [left, north]]
}

function cross([ax, ay], [bx, by], [px, py]) {
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax)
}

function convexHull(points) {
  const sorted = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .filter((point, index, order) => !index || point[0] !== order[index - 1][0] || point[1] !== order[index - 1][1])
  const chain = order => {
    const result = []
    for (const point of order) {
      while (result.length >= 2 && cross(result.at(-2), result.at(-1), point) <= 0) result.pop()
      result.push(point)
    }
    return result.slice(0, -1)
  }
  return [...chain(sorted), ...chain(sorted.reverse())]
}

function minimumCgReserve(polygon, [left, south, right, north]) {
  if (polygon.length < 3) return null
  const cgCorners = [[left, south], [right, south], [right, north], [left, north]]
  return Math.min(...polygon.flatMap((start, index) => {
    const end = polygon[(index + 1) % polygon.length]
    const edgeLength = Math.hypot(end[0] - start[0], end[1] - start[1])
    return cgCorners.map(cg => cross(start, end, cg) / edgeLength)
  }))
}

function compareSupports(phase, stroke, support, transfer, report) {
  const contacts = transfer.contacts[support].filter(({ guaranteedStrokeMm: [from, to] }) =>
    from <= stroke[0] && to >= stroke[1])
  if (!contacts.length) {
    report(phase, 'absent-support', `${support} has no contact guaranteed through the whole stroke ${stroke.join('–')} mm`)
    return { support, contacts: [], seatCgReserveMm: null, floorCgReserveMm: null }
  }
  const seats = []
  const floor = []
  for (const contact of contacts) {
    const inset = footprint => contactExtent(footprint, transfer.settingEachMm)
    const overlap = contactCorners(contactOverlap(inset(contact.padMm), inset(contact.seatMm)))
    const ground = contact.floorMm === null ? [] : contactCorners(inset(contact.floorMm))
    if (!overlap.length) {
      report(phase, 'no-positive-contact-overlap', `${support}/${contact.id} needs positive pad-to-seat bearing in both axes after setting`)
    }
    if (!ground.length) {
      report(phase, 'absent-support', `${support}/${contact.id} needs positive floor bearing through the whole phase after setting`)
    }
    if (overlap.length && ground.length) {
      seats.push(...overlap)
      floor.push(...ground)
    }
  }
  const seatCgReserveMm = minimumCgReserve(convexHull(seats), transfer.cgBoxMm)
  const floorCgReserveMm = minimumCgReserve(convexHull(floor), transfer.cgBoxMm)
  for (const [interfaceName, reserve] of [['pad-to-seat', seatCgReserveMm], ['floor bearing', floorCgReserveMm]]) {
    if (reserve !== null && reserve <= 0) {
      report(phase, 'cg-outside-support-polygon', `${support} ${interfaceName} needs the entire adverse CG range strictly inside its support polygon (${reserve} mm)`)
    }
  }
  return { support, contacts: contacts.map(contact => contact.id), seatCgReserveMm, floorCgReserveMm }
}

function compareHardware(hardware, profile, setting, report) {
  return hardware.map(({ id, boxMm: [x, y, z, width, depth, height] }) => {
    const radius = Math.max(...[x, x + width].flatMap(px => [y, y + depth].map(py => Math.hypot(px, py))))
    const radialReserveMm = profile.radiusMm - radius - setting
    const headReserveMm = profile.heightMm - z - height - setting
    // FFL is the cargo gauge's lower datum. Actual floor contacts are handled as bearing, not free space.
    if (radialReserveMm < 0 || headReserveMm < 0 || z < 0) {
      report('moving', 'hardware-exceeds-cargo-profile', `${id} exceeds the complete moving reservation: radial ${radialReserveMm} mm, head ${headReserveMm} mm, lower bound ${z} mm`)
    }
    return { id, radialReserveMm, headReserveMm, floorDatumReserveMm: z }
  })
}

function readSourceGeometry(review) {
  const cylinders = Array.isArray(review?.loads) ? review.loads.filter(item => item?.id === cylinderId) : []
  const [load] = cylinders
  const { profile, failures } = load ?? {}
  const geometry = review?.geometry
  const home = Array.isArray(geometry?.objects) && geometry.objects.find(item => item?.id === homeId)?.boxMm
  if (review?.schema !== 'had-plant-exchange-review/1' || review.units !== 'mm' ||
      review.datum !== 'occupied-ground-FFL' || review.completeOperationDemonstrated !== false ||
      typeof review.sourceDigest !== 'string' || !/^[0-9a-f]{64}$/.test(review.sourceDigest) ||
      cylinders.length !== 1 || !box(home, 3) || home[3] !== home[4] ||
      !box(geometry.roomPlanMm, 2) ||
      !Array.isArray(failures) || !Array.isArray(profile?.pathMm) || profile.pathMm.length < 3 ||
      !profile.pathMm.every(point => vector(point, 2)) ||
      ![profile.radiusMm, profile.heightMm, review.requiredClearanceMm, review.settingEachMm]
        .every(value => Number.isFinite(value) && value > 0)) {
    throw new TypeError('Expected the ordinary occupied-FFL Plant exchange review with its complete cylinder profile')
  }
  const installedCentreMm = [home[0] + home[3] / 2, home[1] + home[4] / 2]
  const cargoCentreMm = profile.pathMm[0]
  const captureOffsetMm = Math.hypot(...installedCentreMm.map((coordinate, index) => coordinate - cargoCentreMm[index]))
  const remainingRadialGaugeMm = profile.radiusMm - home[3] / 2 - captureOffsetMm
  const remainingBareHeightMm = profile.heightMm - home[5]
  return { load, installedCentreMm, cargoCentreMm, captureOffsetMm, remainingRadialGaugeMm, remainingBareHeightMm,
    jacketMm: [home[3], home[5]], cargoMm: [2 * profile.radiusMm, profile.heightMm],
    occupiedFloorDatumMm: home[2], westAndSouthFinishMm: geometry.roomPlanMm.slice(0, 2) }
}

function destinationAtRest(review, load, guardedRest, report) {
  const interiorApproachMm = load.profile.pathMm.at(-2)
  if (!guardedRest) return { interiorApproachMm, restMm: null, status: 'guarded-rest-not-requested' }
  const guardedCylinder = Array.isArray(guardedRest.loads) && guardedRest.loads.find(item => item?.id === cylinderId)
  if (guardedRest.sourceDigest !== review.sourceDigest || guardedRest.operationalPermission !== false ||
      guardedRest.required !== review.requiredClearanceMm ||
      !Array.isArray(guardedCylinder?.failures) || !Array.isArray(guardedCylinder?.inheritedCargoFailures) ||
      !vector(guardedCylinder?.rest, 2) || guardedCylinder.rest[1] !== interiorApproachMm[1] ||
      guardedCylinder.rest[0] < load.profile.pathMm.at(-1)[0] ||
      !vector([guardedCylinder.afterSettingMm?.gateMovesAtNewRest, guardedCylinder.afterSettingMm?.openGatePass], 2)) {
    throw new TypeError('Expected the guarded-rest comparison for the same Plant exchange source')
  }
  const { gateMovesAtNewRest: gateMovingMm, openGatePass: gateOpenMm } = guardedCylinder.afterSettingMm
  const requiredMm = review.requiredClearanceMm
  const clears = guardedRest.status === 'declared-gate-and-rest-geometry-clears-operation-withheld' &&
    !guardedCylinder.failures.length && !guardedCylinder.inheritedCargoFailures.length &&
    Math.min(gateMovingMm, gateOpenMm) >= requiredMm
  if (!clears) report('route-to-rest', 'upstream-route-rejected', 'Resolve the guarded-rest geometry failures before extending the route')
  return { interiorApproachMm, restMm: guardedCylinder.rest, gateMovingMm, gateOpenMm, requiredMm,
    status: clears ? 'conditional-geometry-only' : 'geometry-rejected', thresholdBearingQualified: false }
}

// Synthetic strokes declare a guaranteed continuously loaded interval for every contact.
// The two support groups must each be stable on their own through both changeover phases.
// Moving is the local changeover stroke. Departure comes after the receiver-only phase.
// Pad, seat, floor and CG coordinates use cargo-centred XY, and floor rectangles are guaranteed
// bearing areas rather than bounds containing possible contacts. The CG box must conservatively
// cover the vessel, retained parts and residual at its seats and the resulting loaded assemblies at the floor.
// The hardware boxes bound containment through the stroke and route, without modelling dock-part clashes.
// This is a geometric screen. Compliance, reactions, capacity and dynamic stability require actual evidence.
export function comparePlantSupportTransfer(review, study, guardedRest, occupiedInterface) {
  assertStudy(study)
  if (occupiedInterface !== undefined && (occupiedInterface?.datum !== review?.datum ||
      occupiedInterface?.datum !== 'occupied-ground-FFL' || !Number.isFinite(occupiedInterface.reliefOutletZMm))) {
    throw new TypeError('Expected the source-owned occupied-FFL relief outlet datum')
  }
  const { load, ...sourceGeometry } = readSourceGeometry(review)
  const diagnostics = []
  const report = (stage, code, detail) => diagnostics.push({ stage, code, detail })
  if (load.failures.length || sourceGeometry.remainingRadialGaugeMm < 0) {
    report('route-to-rest', 'upstream-route-rejected',
      `Resolve the source cylinder profile failures: ${load.failures.join(', ') || 'body exceeds complete carrier'}`)
  }
  if (sourceGeometry.remainingBareHeightMm < 0) {
    report('moving', 'body-exceeds-cargo-profile',
      `The bare cylinder overruns the complete loaded height by ${-sourceGeometry.remainingBareHeightMm} mm before adding support or hardware`)
  }
  const destination = destinationAtRest(review, load, guardedRest, report)
  const basis = { sourceDigest: review.sourceDigest, sourceGeometry, destination, diagnostics, operationalPermission: false }
  if (study.transfer === null) {
    report('overlap', 'missing-qualified-transfer-input',
      'Author the exact cylinder-to-capture/base interface with approved bearing lands, drained CG range, retained hardware and the fixed/receiving floor-bearing changeover')
    return { ...basis, status: 'held-before-receiver-engagement',
      phases: phaseIds.map(id => ({ id, strokeMm: null, supports: [] })), hardware: [] }
  }

  const transfer = study.transfer
  const phases = phaseIds.map(id => {
    const strokeMm = transfer.phases[id]
    return { id, strokeMm, supports: phaseSupports[id].map(support => compareSupports(id, strokeMm, support, transfer, report)) }
  })
  const hardware = compareHardware(transfer.movingHardware, load.profile, transfer.settingEachMm, report)
  const interfaceScreen = compareCaptureAndDatum(transfer, load.profile, occupiedInterface, report)
  return { ...basis, status: diagnostics.length ? 'rejected-synthetic-transfer' : 'synthetic-necessary-screens-only',
    phases, hardware, ...interfaceScreen }
}

export async function readOccupiedExchange({ includeDrain = false } = {}) {
  const { readEngineeringDocument, compileEngineeringDocument } =
    await import('../../../compiler/reference-house/current-design/engineering-document.ts')
  const { readGeorgianDesignSnapshot } = await import('../../../compiler/reference-house/current-design/georgian-source.ts')
  const { readCurrentDesignResolution } = await import('../../../compiler/reference-house/current-design/resolve.ts')
  const { readInletSourceEnvelopeCase, readLocalUtilityPocketSettings } = await import('../../../compiler/reference-house/current-design/inlet-source-envelope.ts')
  const { readBoundOccupiedServices } = await import('../../../compiler/reference-house/current-design/occupied-services.ts')
  const { compareGuardedRest, readGuardedRestStudy } = await import('./plant-guarded-rest.mjs')
  const base = await readEngineeringDocument(readGeorgianDesignSnapshot())
  const resolution = readCurrentDesignResolution()
  const inlet = readInletSourceEnvelopeCase(resolution).sourceEnvelope
  const services = readBoundOccupiedServices(resolution).house.model.architecturalServices
  const ground = includeDrain
    ? (await import('../../../compiler/reference-house/current-design/structural-ground.ts')).readGroundSectionCase(resolution).ground
    : null
  const document = { ...base, stages: { roofPitch: base.stages.roofPitch,
    ...(ground ? { groundSection: { caseId: ground.caseId, settings: ground.settings } } : {}),
    inletSourceEnvelope: { ...(includeDrain ? readLocalUtilityPocketSettings() : inlet.settings), splitPlantRoom: inlet.splitPlantRoom,
      ...(includeDrain ? { storeDrain: inlet.storeDrain } : {}) } } }
  const result = await compileEngineeringDocument(document)
  const review = result.engineering.plantExchangeReview
  const destination = compareGuardedRest(review, readGuardedRestStudy())
  return { review, destination, services, inletResult: result.engineering.inletSourceEnvelope,
    isolation: result.engineering.plantColdIsolationReview }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { review, destination, services } = await readOccupiedExchange()
  console.log(JSON.stringify(comparePlantSupportTransfer(review, readPlantSupportTransferStudy(), destination,
    { datum: review.datum, reliefOutletZMm: services.plant.independentSafety.directTopTP[2] }), null, 2))
}
