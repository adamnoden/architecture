import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { comparePlantSupportTransfer, readOccupiedExchange, readPlantSupportTransferStudy } from './plant-support-transfer.mjs'
import { drawCassette } from './plant-cassette-drawing.mjs'

// Use the same compiled independent branch for the route, cold cut graph and
// factory-drain comparison. All points here are local to occupied FFL.
export function readReleaseBasis({ inletResult, isolation }) {
  const branch = inletResult.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison
  const drain = inletResult.storeDrain.comparison
  assert.equal(branch.sourceIndependent, true)
  assert.equal(drain.source.branchBinding, branch.sourceBindingDigest)
  assert.equal(drain.source.groundFflMm, branch.groundFflMm)
  assert.equal(drain.proposal.restoreLowProfileMetalBlankBeforeCargo, true)
  assert.equal(drain.proposal.moduleReleasedOnlyAfterDrainAndCapture, true)
  assert.equal(isolation.workAuthorised, false)
  const paths = branch.paths.map(({id, points, removable, centrelineLengthMm, stock}) => ({
    id, points, removable, centrelineLengthMm,
    referenceWaterKg: stock.reduce((sum, segment) => sum + segment.referenceWaterKg, 0),
  }))
  assert.deepEqual(paths.filter(p => p.removable).map(p => p.id).sort(), ['plant/store-removable-drop', 'plant/store-terminal'])
  const station = role => isolation.stations.find(s => s.role === role).localPointMm
  for (const [id, start, end] of [
    ['store-fixed', 'common-outlet-tee', 'store-high-split'],
    ['store-removable-drop', 'store-high-split', 'store-low-split'],
    ['store-terminal', 'store-low-split', 'store-factory-port'],
    ['tree-fixed', 'common-outlet-tee', 'cold-tree-interface'],
  ]) {
    const {points} = paths.find(p => p.id === 'plant/' + id)
    assert.deepEqual(points[0], station(start))
    assert.deepEqual(points.at(-1), station(end))
  }
  const cuts = isolation.cases.map(c => ({
    id: c.id, assumed: c.assumedBoundaryState,
    arms: Object.fromEntries(isolation.stations.flatMap((s, i) =>
      ['store-high-split','store-low-split','store-factory-port'].includes(s.role)
        ? [[s.role, Object.fromEntries(s.incidentArms.map((arm,j) => [arm, c.possibleFeedsByStationArm[i][j]]))]]
        : [])),
  }))
  const verified = cuts.find(c => c.id === 'cold-maintenance-verified-boundaries')
  const drained = 'independently-isolated-depressurised-and-drained'
  assert.deepEqual(verified.assumed, { lodge: 'verified-shut-intact', indoor: 'verified-shut-intact', store: drained, tree: drained })
  for (const arms of Object.values(verified.arms))
    for (const feeds of Object.values(arms)) assert.deepEqual(feeds, [])
  return {
    branch: branch.id, binding: branch.sourceBindingDigest, stationDigest: isolation.stationInventoryDigest,
    paths, cuts, cold: station('store-factory-port'), support: branch.replacementMode,
    obligations: isolation.unchangedObligations, actualDrainableLitres: isolation.actualDrainableLitres,
    workAuthorised: isolation.workAuthorised, drain: drain.factoryDesign, sequence: drain.sequence,
    cargo: drain.cargoDemand, application: drain.cargoApplication,
  }
}

// Square fixed to the jacket centre. Rotation of the whole gauge preserves
// the offset vector in local coordinates. Independent yaw can align a corner
// exactly with that vector. Radial extras are charged outside the whole square.
export function squareScreen(radius, offset, side, extra = 0) {
  assert.ok([radius, side].every(x => Number.isFinite(x) && x > 0))
  assert.ok(Number.isFinite(extra) && extra >= 0 && offset.length === 2 && offset.every(Number.isFinite))
  const [x, y] = offset.map(Math.abs)
  const available = radius - extra
  const centre = Math.hypot(x, y)
  const fitsPoint = available >= centre
  return {
    alignedLimit: fitsPoint ? Math.sqrt(2 * available ** 2 - (x - y) ** 2) - x - y : null,
    alignedSpare: available - Math.hypot(x + side / 2, y + side / 2),
    yawLimit: fitsPoint ? Math.SQRT2 * (available - centre) : null,
    yawSpare: available - centre - side / Math.SQRT2,
  }
}

// lower and upper are the worst swept elevations of ALL parts over the
// entire route, including tilt and rise, before the adverse top allowance.
// maxRise is the most adverse change in B. Missing bounds stay unknown.
export function heightScreen(height, port, trial) {
  if (trial === null) return null
  const { installedB, portFromB, maxRise, projection, allowance, lower, upper } = trial
  assert.ok([installedB, portFromB, maxRise, projection, allowance, lower, upper].every(Number.isFinite))
  assert.ok(Math.min(installedB, portFromB, maxRise, projection, allowance) >= 0 && upper > lower)
  const mismatch = installedB + portFromB - port
  const top = Math.max(upper, installedB + portFromB + maxRise + projection) + allowance
  return { mismatch, lower, spare: height - top, fits: mismatch === 0 && lower >= 0 && top <= height }
}

export function compareCassette(live, side = 560) {
  const { review, destination, services } = live
  const basis = readReleaseBasis(live)
  const { cylinder, independentSafety: safety } = services.plant
  const port = safety.directTopTP[2]
  const ref = comparePlantSupportTransfer(review, readPlantSupportTransferStudy(), destination,
    { datum: review.datum, reliefOutletZMm: port })
  assert.deepEqual(ref.diagnostics.map(d => d.code), ['missing-qualified-transfer-input'])
  assert.equal(ref.destination.status, 'conditional-geometry-only')
  const g = ref.sourceGeometry
  assert.deepEqual(g.installedCentreMm, cylinder.centre)
  assert.deepEqual(g.jacketMm, [cylinder.body[2], cylinder.height])
  assert.deepEqual(basis.cold, safety.mainsPortTrial)
  assert.deepEqual(basis.drain.lowestWettedPointLocalMm.slice(0, 2), cylinder.centre)
  assert.equal(basis.drain.outerRadiusMm * 2, g.jacketMm[0])
  assert.equal(basis.drain.safetyPortsAndOpenReliefUnchanged, true)
  assert.equal(basis.workAuthorised, false)
  const cargo = basis.cargo
  assert.equal(cargo.completeDryDesignCeilingKg + cargo.residualDesignCeilingKg, cargo.completeColdCargoDesignCeilingKg)
  assert.ok(Math.abs(cargo.completeColdCargoDesignCeilingKg * 9.81 * cargo.dynamicFactor - cargo.oneWheelActionIncludingDynamicN) < 1e-6)
  assert.equal(cargo.actualMassOrRatedCapacity, false)
  assert.equal(basis.application.appliedWheelN, cargo.oneWheelActionIncludingDynamicN)
  const load = review.loads.find(l => l.id === 'actual-cylinder-full-profile')
  assert.equal(load.reverseGeometryIdentical, true)
  const path = load.profile.pathMm
  assert.equal(path[1][1], path[0][1])
  assert.ok(path[1][0] > path[0][0])
  const route = [...path.slice(0, -1), ref.destination.restMm]
  const interior = Math.min(...load.checks.map(c => c.clearanceAfterSettingMm))
  assert.ok(interior >= review.requiredClearanceMm)
  const offset = cylinder.centre.map((v, i) => v - path[0][i])
  const square = squareScreen(load.profile.radiusMm, offset, side)
  const states = ['wet locked', 'cold locked and disconnected', 'restrained withdrawal', 'guarded rest', 'restrained return', 'locked before reconnection']
  return {
    sourceDigest: review.sourceDigest, datum: review.datum, basis, geometry: g,
    ports: { relief: safety.directTopTP, manifoldRelease: safety.firstRelease, element: safety.elementRelease },
    side, offset, square, alignedRejected: square.alignedSpare < 0, freeYawRejected: square.yawSpare < 0,
    route, eastDraw: path[1][0] - path[0][0], interior, destination: ref.destination,
    flatProjectionAndAllowance: load.profile.heightMm - port, actualHeight: null,
    waterOnlyKgAtOneKgPerL: cylinder.orderedMinUsableL,
    comparison: states.map(state => ({ state, verticalSupport: 'same captive running gear', parkingVerticalShare: 0 })),
    actualReactions: null, operationalPermission: false, status: 'held-for-factory-and-floor-evidence',
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const live = await readOccupiedExchange({ includeDrain: true })
  const result = compareCassette(live)
  const svg = drawCassette(result)
  for (const [ext, data] of [['json', JSON.stringify(result, null, 2) + '\n'], ['svg', svg]]) {
    const file = new URL('./plant-cassette.' + ext, import.meta.url)
    if (process.argv[2] === '--write') writeFileSync(file, data)
    else assert.equal(readFileSync(file, 'utf8'), data, 'Stale Plant cassette ' + ext)
  }
  console.log(result.status, result.square)
}
