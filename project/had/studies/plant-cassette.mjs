import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { comparePlantSupportTransfer, readOccupiedExchange, readPlantSupportTransferStudy } from './plant-support-transfer.mjs'
import { drawCassette } from './plant-cassette-drawing.mjs'

const read = name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url), 'utf8'))

// The independent drain and fixed station are development comparisons. Keep their
// local coordinates separate from the floor profile's absolute elevations.
export function readReleaseBasis() {
  const water = read('incoming-water')
  const station = read('inlet-fixed-station')
  const drain = read('inlet-local-pocket.results').storeDrain.comparison
  assert.equal(water.packet, 'HAD-INLET-RESOLUTION')
  assert.equal(water.selection, station.selection)
  assert.equal(water.adoption.adopted, false)
  assert.deepEqual(Object.keys(station.rows).sort(), ['I0', 'P0', 'U0'])
  assert.deepEqual(station.paths.plant.at(-1), station.removal.plantSplit)
  assert.equal(station.removal.completeDryLoadAndMotionProved, false)
  assert.equal(drain.proposal.restoreLowProfileMetalBlankBeforeCargo, true)
  assert.equal(drain.proposal.moduleReleasedOnlyAfterDrainAndCapture, true)
  return {
    selection: water.selection, cuts: water.station.functionalCuts,
    fixed: station.paths.plant, drop: station.paths.removablePlantDrop,
    cold: station.removal.factoryColdPort, support: station.removal.support,
    drain: drain.factoryDesign, sequence: drain.sequence, cargo: drain.cargoDemand,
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

// A numerical necessary screen only. Missing as-built bounds stay unknown.
export function heightScreen(height, port, trial) {
  if (trial === null) return null
  const { installedB, portFromB, maxRise, projection, allowance, lower, upper } = trial
  assert.ok([installedB, portFromB, maxRise, projection, allowance, lower, upper].every(Number.isFinite))
  assert.ok(Math.min(installedB, portFromB, maxRise, projection, allowance) >= 0 && upper > lower)
  const mismatch = installedB + portFromB - port
  const top = Math.max(upper, installedB + portFromB + maxRise + projection) + allowance
  return { mismatch, lower, spare: height - top, fits: mismatch === 0 && lower >= 0 && top <= height }
}

export function compareCassette({ review, destination, services }, basis, side = 560) {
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
  assert.deepEqual(basis.cuts.find(c => c.work === 'Plant/cold bridge')?.cuts, ['P0'])
  const cargo = basis.cargo
  assert.equal(cargo.completeDryDesignCeilingKg + cargo.residualDesignCeilingKg, cargo.completeColdCargoDesignCeilingKg)
  assert.ok(Math.abs(cargo.completeColdCargoDesignCeilingKg * 9.81 * cargo.dynamicFactor - cargo.oneWheelActionIncludingDynamicN) < 1e-6)
  assert.equal(cargo.actualMassOrRatedCapacity, false)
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
  const result = compareCassette(await readOccupiedExchange(), readReleaseBasis())
  const svg = drawCassette(result)
  for (const [ext, data] of [['json', JSON.stringify(result, null, 2) + '\n'], ['svg', svg]]) {
    const file = new URL('./plant-cassette.' + ext, import.meta.url)
    if (process.argv[2] === '--write') writeFileSync(file, data)
    else assert.equal(readFileSync(file, 'utf8'), data, 'Stale Plant cassette ' + ext)
  }
  console.log(result.status, result.square)
}
