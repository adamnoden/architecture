import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { compileEngineeringDocument, readSteelPrecastDocument } from './current-design/engineering-document.js'

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`)

test('eastern NS alternative preserves the bounded actual wall inventory and independently balances changed product and direct loads', async () => {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const ew = await c.steelPrecastCase(q.comparison)
  const ns = await c.steelPrecastCase({ ...q.comparison, settings: { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east' } })
  assert.equal(ns.precastFloor.units.length, 41); assert.equal(ew.precastFloor.units.length, 45)
  assert.equal(ns.precastFloor.quantities.headBlockPieces, 0); assert.equal(ns.precastFloor.diagnostics.length, 0)
  for (const r of [ew, ns]) {
    const p = r.upperWallFloor
    assert.deepEqual(p.axisDomainXYXYMm, [9300, 332.5, 11667.5, 8290])
    // Independent source-width/height/finish take-off, before opening/intersection relief.
    close(p.inventory.grossPermanentKn, 12.896 * 3.85 + 13.082 * (2.3675 + 1.79) + 13.268 * 2.3675 + 18.197 * 2.3675)
    close(p.inventory.forceResidualKn, 0); p.inventory.firstMomentResidualKnm.forEach(v => close(v, 0))
    close(p.gravity.forceResidualKn, 0); p.gravity.firstMomentResidualKnm.forEach(v => close(v, 0))
    const rear = p.walls.find(w => w.id === 'rear-east-principal')!
    assert.equal(rear.supported.length, 0)
    close(rear.directRemainder.reduce((n, a) => n + a.permanentKn, 0), 18.197 * 2.3675)
    assert.ok(rear.directRemainder.every(v => v.collinearReceiverCandidates.includes('rear-east')))
    close(r.precastFloor.gravity.permanentBalanceResidualKn, 0)
    r.precastFloor.gravity.permanentFirstMomentResidualKnm.forEach(v => close(v, 0))
  }
  assert.deepEqual(ns.upperWallFloor.inventory.inventoryFirstMomentsKnm, ew.upperWallFloor.inventory.inventoryFirstMomentsKnm)
  const body = ns.precastFloor.units.find(u => u.id === 'east-south/P1')!
  const demand = ns.upperWallFloor.productDemands.find(u => u.id === body.id)!
  const wall = ns.upperWallFloor.walls.find(w => w.id === 'bed3-L-north')!
  const a = body.bearings[0].centreMm - body.rect[1], b = body.bearings[1].centreMm - body.rect[1]
  const pointX = wall.normalCentroidMm - body.rect[1], pointKn = wall.lineKnM * body.widthMm / 1000
  const floorG = body.permanentKn, floorQ = body.variableKn, l = body.lengthMm
  const leftG = (floorG * (b - l / 2) + pointKn * (b - pointX)) / (b - a)
  const rightG = floorG + pointKn - leftG
  close(demand.permanent.reactionsKn[0], leftG); close(demand.permanent.reactionsKn[1], rightG)
  close(demand.ultimate.reactionsKn[0], ns.settings.permanentFactor * leftG + ns.settings.variableFactor * floorQ * (b - l / 2) / (b - a))
  assert.ok(demand.ultimate.maximumMomentKnm > 86 && demand.ultimate.maximumMomentKnm < 87)
  assert.ok(demand.ultimate.maximumMomentKnm > demand.floorOnlyUltimateControl.maximumMomentKnm)
  assert.equal(demand.stiffnessPrestressShearAndResistanceAccepted, false)
  assert.equal(demand.adjacentJointLoadRedistributionIncluded, false)
  assert.ok(ns.upperWallFloor.actions.some(v => v.partKind === 'joint-closure'))
  assert.equal(ns.serviceSpine, null); assert.ok(ns.masonryServiceSpine)
  assert.ok(!ns.precastFloor.topology.supports.some(v => v.id === 'service-spine-cap'))
  // Full 7.9575 m cap less the 1.6 m finite lintel, including both 150 mm seats.
  close(ns.masonryServiceSpine.removedCapStock.removedSteelMassKg, (7.9575 - 1.6) * 73.1)
  assert.deepEqual(ns.geometry.serviceRiserReservationXYWHMm, ew.geometry.serviceRiserReservationXYWHMm)
  assert.deepEqual(ns.geometry.stair, ew.geometry.stair)
})

test('direct bath cut and local service lintel count remapped floor and actual upper-wall mass once, with finite compression-only pad demands', async () => {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const settings = { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east' }
  const run = (changes: object) => c.steelPrecastCase({ ...q.comparison, settings: { ...settings, ...changes } })
  const ns = await run({}), boundary = ns.masonryServiceSpine!, bath = ns.beams.find(b => b.id === 'bath-north')!
  assert.ok(boundary.bathWest.geometryScreen)
  close(bath.a[0], 9230); close(bath.supportPositionsMm[0], 70); close(bath.supportSpanMm, 2361.6)
  close(boundary.bathWest.nominalBearingMm, 140); close(boundary.bathWest.remainingBearingMm, 115)
  close(boundary.bathWest.receivingWallFinishAllowanceMm, 2)
  close(boundary.bathFloorRemap.permanentKn, bath.remappedFloorPermanentKn)
  assert.ok(bath.points.some(p => p.source.includes('gallery floor') && p.atMm < bath.supportPositionsMm[0]))
  close(boundary.forceResidualKn.permanent, 0); close(boundary.forceResidualKn.variable, 0)
  close(boundary.unresolvedFirstMomentCouplesKnm.permanent[1], 0)
  close(boundary.unresolvedFirstMomentCouplesKnm.variable[1], 0)
  assert.ok(boundary.unresolvedFirstMomentCouplesKnm.permanent.some(v => Math.abs(v) > 0))
  assert.equal(boundary.actualCoupleRestraintAccepted, false)
  const bridge = ns.beams.find(b => b.id === 'service-spine-bridge')!
  const wallLoad = bridge.loads.filter(v => v.source.includes('direct gross upper wall'))
  close(wallLoad.reduce((n, v) => n + v.permanentKnM * (v.toMm - v.fromMm) / 1000, 0), 12.896 * 1.2)
  close(wallLoad[0].fromMm, 2650 - bridge.a[1])
  close(wallLoad.at(-1)!.toMm + bridge.a[1], 3850)
  assert.deepEqual(boundary.bridgeOutputs.map(v => v.atXYMm), [[9300, 2550], [9300, 3850]])
  for (const v of boundary.bathWest.cases) {
    close(v.permanent.totalKn, bath.permanent.totalKn); close(v.variable.totalKn, bath.variable.totalKn)
    close(v.independentForceResidualKn, 0); close(v.independentFirstMomentResidualKnm, 0)
    assert.ok(v.compressionOnly.converged)
    close(v.compressionOnly.forceResidualKn!, 0); v.compressionOnly.firstMomentResidualKnm!.forEach(x => close(x, 0))
  }
  const adverse = await run({ bathWestPad: { ...settings.bathWestPad, lengthMm: 200 } })
  assert.ok(adverse.diagnostics.some(d => d.code === 'BATH_WEST_PAD_GEOMETRY_FAIL'))
  assert.deepEqual(adverse.precastFloor, ns.precastFloor)
  close(boundary.bathWest.minimumGallerySeatMm!, 100)
  close(boundary.bathWest.requiredPocketLengthMm, 354.6)
  const shortSeat = await run({ layout: { ...settings.layout, nominalMasonryBearingMm: 80 } })
  assert.ok(shortSeat.diagnostics.some(d => d.code === 'BATH_WEST_PAD_GEOMETRY_FAIL'))
  const shortPocket = await run({ bathWestPad: { ...settings.bathWestPad, lengthMm: 300 } })
  assert.ok(shortPocket.diagnostics.some(d => d.code === 'BATH_WEST_PAD_GEOMETRY_FAIL'))
  const zero = await run({ upperWallHeightMm: 0 })
  close(zero.upperWallFloor.inventory.grossPermanentKn, 0)
  for (const p of zero.upperWallFloor.productDemands) {
    close(p.ultimate.maximumMomentKnm, p.floorOnlyUltimateControl.maximumMomentKnm)
    p.ultimate.reactionsKn.forEach((v, i) => close(v, p.floorOnlyUltimateControl.reactionsKn[i]))
  }
  assert.deepEqual(zero.precastFloor, ns.precastFloor)
  assert.ok(zero.beams.find(v => v.id === 'bath-north')!.ultimate.maximumMomentKnm < bath.ultimate.maximumMomentKnm)
  await assert.rejects(run({ serviceSpineSupport: 'pretend-rigid-wall' }), /Unsupported/)
  const longer = (await run({ padstoneLengthMm: 400 })).masonryServiceSpine!
  close(longer.forceResidualKn.permanent, 0); close(longer.forceResidualKn.variable, 0)
  close(longer.unresolvedFirstMomentCouplesKnm.permanent[1], 0)
  close(longer.unresolvedFirstMomentCouplesKnm.variable[1], 0)
})

test('source service aperture proposals are visible against the actual units without cutting or deducting the gross reservation', async () => {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const ns = await c.steelPrecastCase({ ...q.comparison, settings: { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east' } })
  assert.equal(ns.servicePenetrations.length, 3)
  const plant = ns.servicePenetrations.find(v => v.id === 'plant-riser-proposed-trimmed-aperture')!
  assert.deepEqual(plant.rectXYXYMm, [9440, 4760, 9905, 5305])
  assert.match(plant.status.toLowerCase(), /not permission to drill/)
  assert.equal(plant.bodyIntersections[0].unitId, 'east-south/P1')
  close(plant.bodyIntersections[0].requirementEdgeToBodyEdgesMm[0], 65)
  assert.ok(ns.servicePenetrations.every(p => p.bodyIntersections.length > 0 && !p.openingMassDeducted && !p.productOpeningAndServiceBoundaryAccepted))
  assert.equal(ns.precastFloor.evidence.exactServiceHolesJoined, false)
})

test('the saved NS option compiles identically through the shared document and public CLI', async () => {
  const doc = readSteelPrecastDocument(readGeorgianDesignSnapshot())
  doc.stages.steelPrecast = { ...doc.stages.steelPrecast, serviceSpineSupport: 'masonry-ns-east' }
  const saved = JSON.parse(JSON.stringify(doc)), bundle = await compileEngineeringDocument(saved)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(saved), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }))
  assert.deepEqual(cli, JSON.parse(JSON.stringify(bundle)))
})

test('the short transverse arch cap replaces long-unit wall bending and preserves the failing erection control', async () => {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const split = await c.steelPrecastCase({ ...q.comparison, settings: { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east-split' } })
  const cap = split.transverseCapBoundary!
  assert.equal(split.precastFloor.units.length, 43); assert.equal(split.precastFloor.diagnostics.length, 0)
  assert.ok(cap.geometry.finitePierGeometryScreen)
  assert.ok(cap.serviceLintelJunction.gravityBranchesAreUnjoinedAtThisCrossing)
  assert.ok(split.diagnostics.some(v => v.code === 'TRANSVERSE_CAP_SERVICE_LINTEL_JUNCTION_REQUIRED'))
  assert.deepEqual(cap.geometry.archXMm, [9650, 10925])
  assert.deepEqual(cap.geometry.finiteBearingTerritoriesXMm, [[9350, 9650], [10925, 11225]])
  close(cap.stock.massKg, 2.3616 * 73.1)
  close(cap.permanentForceResidualKn, 0); close(cap.variableForceResidualKn, 0)
  cap.permanentFirstMomentResidualKnm.forEach(v => close(v, 0)); cap.variableFirstMomentResidualKnm.forEach(v => close(v, 0))
  close(split.upperWallFloor.inventory.grossPermanentKn, 178.5314025)
  assert.equal(split.upperWallFloor.actions.length, 0)
  assert.ok(split.upperWallFloor.productDemands.every(p => p.ultimate.maximumMomentKnm < 17))
  const bridge = split.beams.find(b => b.id === 'plant-intermediate-bridge')!
  close(bridge.spanMm, 1875); close(bridge.supportSpanMm, 1575)
  close(cap.applied.permanentKn, cap.stock.permanentKn
    + split.precastFloor.receiverLoads.find(v => v.id === 'plant-intermediate-cap')!.permanentKn
    + split.upperWallFloor.walls.find(v => v.id === 'bed3-L-north')!.lineKnM * 2.3616)
  assert.equal(cap.erection.allSampledGlobalCompressionEquilibriaAvailable, false)
  assert.ok(cap.erection.cases.some(v => Math.abs(v.eccentricityMm) > 70 && !v.compressionOnlyGlobalEquilibriumAvailable))
  assert.equal(cap.erection.temporaryRestraintAndLocalContactsAccepted, false)
  const long20 = await c.steelPrecastCase({ ...q.comparison, settings: { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east' } })
  assert.ok(long20.diagnostics.some(v => v.code === 'PRECAST_CAMBER_ALLOWANCE_REVIEW_REQUIRED'))
  const long25 = await c.steelPrecastCase({ ...q.comparison, settings: { ...long20.settings, camberReserveMm: 25 } })
  assert.ok(!long25.diagnostics.some(v => v.code === 'PRECAST_CAMBER_ALLOWANCE_REVIEW_REQUIRED'))
  assert.deepEqual(long25.precastFloor, long20.precastFloor)
  close(long25.section.ordinaryMarginMm, long20.section.ordinaryMarginMm - 5)
})

test('independent split seats preserve the openings and reroute both held tails without hiding erection loss', async () => {
  const { compareSplitHeads, splitHeadTrial } = await import('../../project/str/studies/split-cap-receivers.js')
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const settings = { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east-split' as const }
  const split = await c.steelPrecastCase({ ...q.comparison, settings })
  const g = split.wholeFloorGravity
  assert.ok(g.status === 'computed-boundary-ledger')
  assert.deepEqual(split.masonryServiceSpine!.geometry.doorYMm, [2750, 3650])
  assert.deepEqual(split.transverseCapBoundary!.geometry.archXMm, [9650, 10925])
  const trial = compareSplitHeads(split, splitHeadTrial)
  close(trial.trimOnlyRemainingMm, 197.7)
  assert.ok(trial.trimOnlyRemainingMm < settings.padstoneLengthMm)
  close(trial.gap, 14.1)
  close(trial.clearanceReserveMm, -10.9)
  close(trial.seatGapMm, 30)
  assert.deepEqual(trial.westBed, {
    nominalProjectionMm2: 400, boundsXYXYMm: [9370, 3630, 9650, 3770],
    lengthMm: 280, stockShortfallMm: 20, overhangMm: 20, openingTransferRequired: false,
  })
  assert.ok(trial.flangeAndBedSpacingOnly)
  close(trial.soffitMarginMm, 20.9)
  close(trial.galleryBearingAfterLossMm, 75)
  assert.deepEqual(trial.seam.map(l => l.originId).sort(),
    ['floor/closure-87', 'floor/closure-88', 'floor/closure-89', 'internal-wall/bed3-L-north'])
  const endpoints = [...trial.door.ends, ...trial.transverse.ends]
  assert.deepEqual(endpoints.map(e => e.atXYMm), [[9285, 2550], [9285, 3850], [9510, 3700], [11075, 3700]])
  const oldKg = (1.6 + 2.3616) * 73.1
  const newKg = 1.6 * 23.1 + 2.3116 * 73.1 + (.14 * 1.6 + 2.2916 * .2546) * .02 * 7850
  close(trial.audit.source.permanentKn - g.audit.source.permanentKn, (newKg - oldKg) * .00981)
  close(trial.audit.source.variableKn, g.audit.source.variableKn)
  assert.ok(trial.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  const nominal = compareSplitHeads(split, { ...splitHeadTrial, excludeDoorProjection: false })
  assert.deepEqual(nominal.westBed.boundsXYXYMm, [9350, 3630, 9650, 3770])
  assert.equal(nominal.westBed.openingTransferRequired, true)
  assert.equal(nominal.westBed.stockShortfallMm, 0)
  close(nominal.seatGapMm, 10)
  close(nominal.transverse.ends[0].permanentKn, 25.46580381)
  close(nominal.transverse.ends[0].variableKn, 5.07608426)
  const expected = [[10.09635689, 1.02458601], [15.25224565, 1.61218417], [25.62852460, 5.10851930], [44.77841465, 9.15384053]]
  endpoints.forEach((e, i) => {
    close(e.permanentKn, expected[i][0])
    close(e.variableKn, expected[i][1])
  })
  assert.ok(trial.door.free.permanentKnm > 0 && trial.transverse.free.permanentKnm < 0)
  assert.ok(trial.bareEdgeReserveMm < 0 && trial.platedEdgeReserveMm < 0)
  assert.ok(trial.erection.allSampledGlobalCompressionEquilibriaAvailable)
  const change = (v: Partial<typeof splitHeadTrial>) => compareSplitHeads(split, { ...splitHeadTrial, ...v })
  assert.equal(change({ plateMm: 5 }).erection.allSampledGlobalCompressionEquilibriaAvailable, false)
  const thicker = change({ plateMm: 30 })
  close(thicker.platedEdgeReserveMm, 1.24853096)
  close(thicker.soffitMarginMm, 10.9)
  close(thicker.transverse.ends[1].permanentKn, 45.06717208)
  assert.ok(change({ plateMm: 45 }).soffitMarginMm < 0)
  assert.equal(change({ settingEachMm: 5 }).flangeAndBedSpacingOnly, false)
  assert.equal(change({ seatWidthMm: 120 }).flangeAndBedSpacingOnly, false)
  assert.throws(() => change({ plateMm: NaN }), /Positive/)
  assert.throws(() => compareSplitHeads({ ...split, beams: split.beams.filter(b => b.id !== 'service-spine-bridge') }, splitHeadTrial), /Missing door/)
  const altered = await c.steelPrecastCase({ ...q.comparison, settings: { ...settings, imposedLoadKnM2: settings.imposedLoadKnM2 + 1 } })
  const heavier = compareSplitHeads(altered, splitHeadTrial)
  assert.ok(heavier.transverse.ends[1].variableKn > trial.transverse.ends[1].variableKn)
  assert.deepEqual(heavier.stock, trial.stock)
  assert.ok(split.transverseCapBoundary!.serviceLintelJunction.gravityBranchesAreUnjoinedAtThisCrossing)
  assert.equal(trial.assembledJointAccepted, false)
})
