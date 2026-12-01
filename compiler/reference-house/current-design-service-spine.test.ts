import assert from 'node:assert/strict'
import test from 'node:test'
import { transverseStripContact, calculateServiceSpine } from './current-design/service-spine-kernel.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`)

test('transverse bed demand matches independent rectangular and triangular integrals and rejects missing equilibrium', () => {
  const centred = transverseStripContact(10, 0, 100)
  close(centred.peakPressureMpa!, .1); close(centred.minimumPressureMpa!, .1)
  const full = transverseStripContact(10, .1, 100)
  close(full.eccentricityMm!, 10); close(full.peakPressureMpa!, .16); close(full.minimumPressureMpa!, .04)
  const triangle = transverseStripContact(3, .12, 100)
  close(triangle.contactWidthMm!, 30); close(triangle.peakPressureMpa!, .2)
  close(triangle.peakPressureMpa! * triangle.contactWidthMm! / 2, 3)
  close(50 - triangle.contactWidthMm! / 3, triangle.eccentricityMm!)
  const mirror = transverseStripContact(3, -.12, 100)
  close(mirror.peakPressureMpa!, triangle.peakPressureMpa!); close(mirror.eccentricityMm!, -40)
  assert.equal(transverseStripContact(3, .15, 100).equilibriumAvailable, false)
  assert.equal(transverseStripContact(0, 1, 100).equilibriumAvailable, false)
  close(transverseStripContact(0, 0, 100).peakPressureMpa!, 0)
  assert.throws(() => transverseStripContact(-1, 0, 100), /nonnegative/)
  assert.throws(() => transverseStripContact(1, NaN, 100), /finite/)
  assert.throws(() => transverseStripContact(1, 0, 0), /positive/)
})

test('complete service cap stock partitions into bridge and direct support with independent global first moments', async () => {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase(), r = await c.steelPrecastCase(q.comparison)
  const p = r.serviceSpine!, floor = r.precastFloor.receiverLoads.find(v => v.id === 'service-spine-cap')!
  const length = floor.extentMm[1] - floor.extentMm[0], mass = length / 1000 * r.settings.sections.floor.massKgM
  assert.deepEqual(p.geometry.bridgeSupportAxesYMm, [2550, 3850])
  assert.deepEqual(p.geometry.bridgeStockExtentYMm, [2400, 4000])
  assert.deepEqual(p.geometry.bridgeLoadExtentYMm, [2550, 3850])
  close(p.bridge.applied.permanentKn, r.beams.find(b => b.id === 'service-spine-bridge')!.permanent.totalKn)
  close(p.bridge.applied.variableKn, r.beams.find(b => b.id === 'service-spine-bridge')!.variable.totalKn)
  close(p.capStock.massKg, mass); close(p.capStock.permanentKn, mass * 9.81 / 1000)
  const floorG = floor.loads.reduce((n, a) => n + a.permanentKn, 0), floorQ = floor.loads.reduce((n, a) => n + a.variableKn, 0)
  close(p.capApplied.permanentKn, floorG + p.capStock.permanentKn); close(p.capApplied.variableKn, floorQ)
  for (const key of ['permanent', 'variable'] as const) {
    close(p.capApplied[`${key}Kn`], p.directlySupported[`${key}Kn`] + p.bridge.applied[`${key}Kn`])
    close(p.capBoundary[`${key}Residual`].forceKn, 0)
    p.capBoundary[`${key}Residual`].firstMomentsKnm.forEach(v => close(v, 0))
    close(p.receivingWall[`${key}Kn`], p.capApplied[`${key}Kn`] + p.receivingWall.bathAction[`${key}Kn`])
    for (const axis of [0, 1]) {
      const floorMoment = floor.loads.reduce((n, a) => n + a[`${key}Kn`] * (axis === 0 ? a.bearingCentreMm : (a.crossMm[0] + a.crossMm[1]) / 2) / 1000, 0)
      const steelMoment = key === 'permanent' ? p.capStock.permanentKn * p.capStock.atXYMm[axis] / 1000 : 0
      close(p.capApplied[`${key}FirstMomentsKnm`][axis], floorMoment + steelMoment)
    }
  }
  assert.ok(p.capStock.outsideBridgePermanentKn > 4)
  assert.notEqual(p.bridge.unresolvedBridgeFirstMomentCoupleKnm.permanent, 0)
  assert.equal(p.structuralAcceptance, false)
  assert.equal(p.receivingWall.bathCapCrossingOrDirectBearingAccepted, false)
  assert.equal(p.erectionBed.bridgeBedAndEndCouplesSolved, false)
  assert.ok(p.erectionBed.strips.every(v => v.sampledPlacement.lossOfContactPatterns === 0))
  assert.ok(p.erectionBed.strips.some(v => v.sampledPlacement.contact.contactWidthMm! < 5))
  assert.ok(p.erectionBed.strips.some(v => v.sampledPlacement.contact.peakPressureMpa! > v.nominal.contact.peakPressureMpa!))

  // Same actual actions on a wider hypothetical bed: a local demand control,
  // not a new floor layout, masonry strength or an adopted room alteration.
  const wider = calculateServiceSpine({ ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.map(w => w.id === 'service-spine'
    ? { ...w, core: [w.a[0] - 107.5, w.a[0] + 107.5] } : w) }, r.settings, r.precastFloor, r.beams, r.stability)
  assert.deepEqual(wider.capApplied, p.capApplied)
  assert.deepEqual(wider.bridge, p.bridge)
  assert.ok(Math.max(...wider.erectionBed.strips.map(v => v.sampledPlacement.contact.peakPressureMpa!))
    < Math.max(...p.erectionBed.strips.map(v => v.sampledPlacement.contact.peakPressureMpa!)))
  const withBed = (core: number[]) => ({ ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.map(w => w.id === 'service-spine' ? { ...w, core } : w) })
  const narrow = calculateServiceSpine(withBed([9240, 9360]), r.settings, r.precastFloor, r.beams, r.stability)
  assert.ok(narrow.erectionBed.strips.some(v => v.sampledPlacement.lossOfContactPatterns > 0
    && !v.sampledPlacement.contact.equilibriumAvailable))
  assert.throws(() => calculateServiceSpine(withBed([9250, 9390]), r.settings, r.precastFloor, r.beams, r.stability), /centred wall bed/)
  assert.throws(() => calculateServiceSpine(withBed([9100, 9500]), r.settings, r.precastFloor, r.beams, r.stability), /within its flange/)
  assert.throws(() => calculateServiceSpine(withBed([NaN, 9370]), r.settings, r.precastFloor, r.beams, r.stability), /finite/)
  assert.throws(() => calculateServiceSpine({ ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.filter(w => w.id !== 'service-spine') },
    r.settings, r.precastFloor, r.beams, r.stability), /located/)
  const changed = await c.steelPrecastCase({ ...q.comparison, settings: { ...r.settings, imposedLoadKnM2: r.settings.imposedLoadKnM2 + 1 } })
  assert.ok(changed.serviceSpine!.capApplied.variableKn > p.capApplied.variableKn)
  assert.deepEqual(changed.serviceSpine!.capStock, p.capStock)
  assert.deepEqual(changed.serviceSpine!.erectionBed, p.erectionBed)
  const longerSeats = await c.steelPrecastCase({ ...q.comparison, settings: { ...r.settings, padstoneLengthMm: 400 } })
  const longer = longerSeats.serviceSpine!
  close(longer.capStock.massKg, p.capStock.massKg)
  assert.ok(longer.capStock.outsideBridgePermanentKn < p.capStock.outsideBridgePermanentKn)
  for (const key of ['permanent', 'variable'] as const) {
    close(longer.capBoundary[`${key}Residual`].forceKn, 0)
    longer.capBoundary[`${key}Residual`].firstMomentsKnm.forEach(v => close(v, 0))
  }
  assert.throws(() => calculateServiceSpine(r.geometry, r.settings, r.precastFloor,
    r.beams.map(b => b.id === 'service-spine-bridge' ? { ...b, sourceAxisDomainMm: [2399, 3850] } : b), r.stability), /Unsupported finite/)
})
