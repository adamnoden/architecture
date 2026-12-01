import assert from 'node:assert/strict'
import test from 'node:test'
import { elasticBeamResponse, signedElasticBeamResponse } from './current-design/beam-statics-kernel.js'
import { readFileSync } from 'node:fs'
import { drawSteelPrecastComparison, steelPlanInteraction } from './current-design/steel-precast-view.js'
import { calculateSteelPrecast } from './current-design/steel-precast-kernel.js'
import { calculateWholeFloorGravity, type GravityPad } from './current-design/whole-floor-gravity-kernel.js'
const E = 210000, I = 10000, EI = E * I * 1e4
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`)
test('signed elastic full UDL, reversal, cancellation and rigidity scaling match independent closed forms', () => {
  const L = 6000, w = 10
  const run = (load: number, e = E) => signedElasticBeamResponse(L, { ixxCm4: I }, e, [{ fromMm: 0, toMm: L, knM: load }], [])
  const down = run(w), up = run(-w), stiff = run(w, 2 * E)
  close(down.maximumDeflectionMm, 5 * w * L ** 4 / (384 * EI)); close(down.maxDeflectionAtMm, L / 2)
  close(up.maximumDeflectionMm, down.maximumDeflectionMm); close(up.reactionsKn[0], -down.reactionsKn[0])
  close(stiff.maximumDeflectionMm, down.maximumDeflectionMm / 2); close(stiff.maximumMomentKnm, down.maximumMomentKnm)
  const zero = signedElasticBeamResponse(L, { ixxCm4: I }, E, [{ fromMm: 0, toMm: L, knM: w }, { fromMm: 0, toMm: L, knM: -w }], [])
  close(zero.maximumMomentKnm, 0); close(zero.maximumDeflectionMm, 0)
  assert.throws(() => elasticBeamResponse(L, { ixxCm4: I }, E, [], [{ atMm: 1, kn: -1 }]), /downward/)
  assert.throws(() => signedElasticBeamResponse(L, { ixxCm4: 0 }, E, [], []), /positive/)
})
test('opposite point forces have zero total load but nonzero off-knot opposite deflection extrema', () => {
  const L = 6000, P = 30000
  const r = signedElasticBeamResponse(L, { ixxCm4: I }, E, [], [{ atMm: L / 3, kn: P / 1000 }, { atMm: 2 * L / 3, kn: -P / 1000 }])
  close(r.totalKn, 0); close(r.reactionsKn[0], P / 3000); close(r.reactionsKn[1], -P / 3000)
  close(r.maximumMomentKnm, P * L / 9e6)
  close(r.maximumDeflectionMm, 2 * Math.sqrt(6) * P * L ** 3 / (2187 * EI))
  const x = L * Math.sqrt(2 / 27)
  assert.ok(Math.min(Math.abs(r.maxDeflectionAtMm - x), Math.abs(r.maxDeflectionAtMm - (L - x))) < 1e-7)
})
test('a short loaded overhang governs deflection between supports and retains the negative remote reaction', () => {
  const a = 100, l = 4000, P = 30000
  const r = signedElasticBeamResponse(a + l, { ixxCm4: I }, E, [], [{ atMm: 0, kn: P / 1000 }], [a, a + l])
  close(r.reactionsKn[0], P * (a + l) / l / 1000); close(r.reactionsKn[1], -P * a / l / 1000)
  close(r.maximumMomentKnm, P * a / 1e6)
  close(r.maximumDeflectionMm, P * a * l ** 2 / (9 * Math.sqrt(3) * EI))
  close(r.maxDeflectionAtMm, a + l * (1 - 1 / Math.sqrt(3)))
  assert.ok(r.maximumDeflectionMm > P * a ** 2 * (a + l) / (3 * EI))
  r.supportDeflectionsMm.forEach(v => close(v, 0))
})
test('actual known member response recomputes after wall/load/stiffness edits without borrowing the earlier proxy screen', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const run = (settings: object) => calculateSteelPrecast(source.geometry, { ...source.settings, ...settings })
  const baseline = run({}), x = baseline.wholeFloorGravity
  assert.equal(x.status, 'computed-boundary-ledger'); if (x.status !== 'computed-boundary-ledger') return
  const cap = x.beamTransfers.find(b => b.id === 'study-north-cap')!, trimmer = x.beamTransfers.find(b => b.id === 'stair-east-south')!
  assert.ok(cap.elastic.ultimate.maximumMomentKnm > baseline.beams.find(b => b.id === cap.id)!.ultimate.maximumMomentKnm * 1.7)
  assert.ok(trimmer.elastic.service.maximumDeflectionMm > baseline.beams.find(b => b.id === trimmer.id)!.service.maximumDeflectionMm)
  const stiffer = run({ steelEMpa: source.settings.steelEMpa * 2 }).wholeFloorGravity
  assert.equal(stiffer.status, 'computed-boundary-ledger'); if (stiffer.status !== 'computed-boundary-ledger') return
  close(stiffer.audit.source.permanentKn, x.audit.source.permanentKn)
  for (const member of x.beamTransfers) {
    const changed: typeof member = stiffer.beamTransfers.find(b => b.id === member.id)!
    close(changed.elastic.service.maximumDeflectionMm, member.elastic.service.maximumDeflectionMm / 2)
    close(changed.elastic.ultimate.maximumMomentKnm, member.elastic.ultimate.maximumMomentKnm)
    assert.equal(changed.elastic.fullMemberAcceptance, false)
  }
  const wall = source.geometry.upperWalls.find((w: { id: string }) => w.id === 'bed2-L-north')
  const moved = run({ upperWallEdits: { schema: 'str-occupied-upper-wall-edits/1', units: 'mm', walls: [{ id: `FIRST/${wall.id}`,
    fromMm: [wall.a[0], wall.a[1] + 250], toMm: [wall.b[0], wall.b[1] + 250] }] } }).wholeFloorGravity
  assert.equal(moved.status, 'computed-boundary-ledger'); if (moved.status !== 'computed-boundary-ledger') return
  assert.notEqual(moved.beamTransfers.find(b => b.id === cap.id)!.elastic.service.maximumDeflectionMm, cap.elastic.service.maximumDeflectionMm)
  close(moved.audit.source.permanentKn, x.audit.source.permanentKn)
  const adverse = run({ finishLoadKnM2: 50 }).wholeFloorGravity
  assert.equal(adverse.status, 'computed-boundary-ledger'); if (adverse.status !== 'computed-boundary-ledger') return
  assert.ok(adverse.beamTransfers.some(b => b.elastic.exceedsEitherKnownLoadComparator))
  assert.equal(adverse.completeHouseProof, false)
})
test('actual pad plan interfaces retain reaction eccentricity and reject missing, shifted or fictitiously shortened contacts', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const r = calculateSteelPrecast(source.geometry, source.settings), x = r.wholeFloorGravity
  assert.equal(x.status, 'computed-boundary-ledger'); if (x.status !== 'computed-boundary-ledger') return
  assert.equal(x.locatedPadInterfaces.length, 21)
  assert.ok(x.locatedPadInterfaces.every(p => p.planContactContained && !p.completePadDemand && !p.belowPadLoadPathAccepted && !p.receiverResistanceAccepted))
  const portal = x.locatedPadInterfaces.find(p => p.padId === 'portal-court/west')!
  assert.deepEqual(portal.reactionXYMm, r.portalBearings.pads.find(p => p.id === portal.padId)!.bearingCentreXYMm)
  assert.notEqual(portal.reactionXYMm[0], (portal.rectXYXYMm[0] + portal.rectXYXYMm[2]) / 2)
  const pads: GravityPad[] = x.origins.filter(o => o.kind === 'declared-pad-selfweight').map(o => {
    const id = o.id.slice('pad/'.length), p = x.locatedPadInterfaces.find(p => p.padId === id)!
    return { id, permanentKn: o.permanentKn, atXYMm: o.atXYMm, receiver: { memberId: p.memberId, end: p.end as 0 | 1,
      rectXYXYMm: p.rectXYXYMm, beamContactXYXYMm: p.beamContactXYXYMm, sourcePlanGeometryScreen: true } }
  })
  for (const p of x.locatedPadInterfaces.filter(p => !x.origins.some(o => o.id === `pad/${p.padId}`))) pads.push({ id: p.padId, atXYMm: p.reactionXYMm, receiver: { memberId: p.memberId, end: p.end as 0 | 1, rectXYXYMm: p.rectXYXYMm, beamContactXYXYMm: p.beamContactXYXYMm, sourcePlanGeometryScreen: true, ...(p.coreWallId ? { coreWallId: p.coreWallId } : {}) } })
  const run = (values: GravityPad[]) => calculateWholeFloorGravity(r.geometry, r.settings, r.precastFloor, r.beams, values)
  const unchanged = run(pads); assert.equal(unchanged.status, 'computed-boundary-ledger')
  if (unchanged.status !== 'computed-boundary-ledger') return
  assert.deepEqual(unchanged.audit, x.audit)
  const without = run(pads.map(p => p.id === portal.padId ? { ...p, receiver: undefined } : p))
  assert.equal(without.status, 'computed-boundary-ledger'); if (without.status !== 'computed-boundary-ledger') return
  assert.ok(without.unresolvedReceiverIds.includes('portal-court/physical-end-0'))
  const moved = run(pads.map(p => p.id === portal.padId ? { ...p, atXYMm: [p.atXYMm[0] + 300, p.atXYMm[1]],
    receiver: { ...p.receiver!, rectXYXYMm: p.receiver!.rectXYXYMm.map((v, k) => k % 2 === 0 ? v + 300 : v) } } : p))
  assert.equal(moved.status, 'computed-boundary-ledger'); if (moved.status !== 'computed-boundary-ledger') return
  assert.ok(moved.unresolvedReceiverIds.includes('portal-court/physical-end-0'))
  const tiny = run(pads.map(p => p.id === portal.padId ? { ...p, receiver: { ...p.receiver!, beamContactXYXYMm:
    [portal.reactionXYMm[0] - 1, portal.reactionXYMm[1] - 1, portal.reactionXYMm[0] + 1, portal.reactionXYMm[1] + 1] } } : p))
  assert.equal(tiny.status, 'computed-boundary-ledger'); if (tiny.status !== 'computed-boundary-ledger') return
  assert.ok(tiny.unresolvedReceiverIds.includes('portal-court/physical-end-0'))
  close(tiny.audit.source.permanentKn, x.audit.source.permanentKn)
  assert.ok(tiny.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
})
test('wall centroid allocations do not conceal a core overhanging its beam flange', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const wall = source.geometry.upperWalls.find((w: { id: string }) => w.id === 'bed2-L-north')
  const run = (offset: number) => calculateSteelPrecast(source.geometry, { ...source.settings, upperWallEdits: {
    schema: 'str-occupied-upper-wall-edits/1', units: 'mm', walls: [{ id: `FIRST/${wall.id}`,
      fromMm: [wall.a[0], wall.a[1] + offset], toMm: [wall.b[0], wall.b[1] + offset] }] } })
  const inside = run(50), overhanging = run(100), a = inside.wholeFloorGravity, b = overhanging.wholeFloorGravity
  assert.equal(a.status, 'computed-boundary-ledger'); assert.equal(b.status, 'computed-boundary-ledger')
  if (a.status !== 'computed-boundary-ledger' || b.status !== 'computed-boundary-ledger') return
  const warning = (x: typeof a) => x.obligations.filter(o => o.code === 'STR_WALL_CORE_OVERHANGS_LINE_RECEIVER'
    && 'objectId' in o && o.objectId === `FIRST/${wall.id}` && 'interfaceId' in o && o.interfaceId === 'study-north-cap')
  assert.equal(warning(a).length, 0); assert.equal(warning(b).length, 1)
  close(a.audit.source.permanentKn, b.audit.source.permanentKn)
  assert.ok(b.beamTransfers.find(v => v.id === 'study-north-cap')!.originIds.includes(`internal-wall/${wall.id}`))
  assert.equal(b.completeHouseProof, false)
})
test('authored wall cores draw above void masks and retain their actual thickness', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const result = calculateSteelPrecast(source.geometry, source.settings), view = drawSteelPrecastComparison(result)
  const plan = view.plan.primitives, lastMask = Math.max(...['court', 'stair-void', 'entrance-void'].map(id => plan.findIndex(p => p.id === id)))
  for (const wall of result.geometry.upperWalls) {
    const index = plan.findIndex(p => p.id === `upper-wall-core-FIRST/${wall.id}`), primitive = plan[index]
    assert.ok(index > lastMask)
    assert.equal(primitive.kind, 'rect'); if (primitive.kind !== 'rect') continue
    close(wall.a[1] === wall.b[1] ? primitive.height : primitive.width, (wall.core[1] - wall.core[0]) / 75)
  }
})
test('interactive wall coordinates use the same transform and occupied source as the printed plan', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const result = calculateSteelPrecast(source.geometry, source.settings), plan = drawSteelPrecastComparison(result).plan
  const interaction = steelPlanInteraction(result.geometry), t = interaction.modelToPaper
  const originalScale = t.xScale
  t.xScale = 999
  assert.equal(steelPlanInteraction(result.geometry).modelToPaper.xScale, originalScale)
  t.xScale = originalScale
  assert.equal(interaction.schema, 'str-steel-plan-interaction/1')
  assert.equal(interaction.paperWidthMm, plan.widthMm); assert.equal(interaction.paperHeightMm, plan.heightMm)
  assert.ok(interaction.viewBox.every(Number.isFinite) && interaction.viewBox[2] > 0 && interaction.viewBox[3] > 0)
  for (const wall of result.geometry.upperWalls) {
    const p = plan.primitives.find(p => p.id === `upper-wall-FIRST/${wall.id}`)!
    assert.equal(p.kind, 'line'); if (p.kind !== 'line') continue
    close(p.a.x, t.xOffset + wall.a[0] * t.xScale); close(p.a.y, t.yOffset + wall.a[1] * t.yScale)
    close((p.b.x - t.xOffset) / t.xScale, wall.b[0]); close((p.b.y - t.yOffset) / t.yScale, wall.b[1])
  }
})

test('finite lintel stock retains support axes and source loading, with contact-only pad masses explicit', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const r = calculateSteelPrecast(source.geometry, source.settings), x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  assert.deepEqual(x.unresolvedReceiverIds, ['internal-wall/bath-north/unassigned-junction', 'internal-wall/rear-divider/unassigned-junction', 'internal-wall/rear-wet-east/unassigned-junction'])
  for (const id of ['east-arch-lintel', 'stair-west-upper-lintel']) {
    const b = r.beams.find(b => b.id === id)!, h = source.settings.padstoneLengthMm / 2
    const axes = id === 'east-arch-lintel' ? r.eastArchReceiver.supportingAxesYMm : r.westStairReceiver.supportingAxesYMm
    close(b.a[1], axes[0] - h); close(b.b[1], axes[1] + h)
    close(b.a[1] + b.supportPositionsMm[0], axes[0]); close(b.a[1] + b.supportPositionsMm[1], axes[1])
    close((b.spanMm - b.supportSpanMm) * b.section.massKgM * 9.81 / 1e6, 0.0679833)
    close(b.spanMm - b.supportSpanMm, 2 * h)
    close(b.supportPositionsMm[0], h); close(b.supportPositionsMm[1], b.spanMm - h)
    for (const q of b.loads.filter(q => q.source.includes('authored roof') || q.source.includes('gross upper masonry'))) {
      close(q.fromMm, h); close(q.toMm, b.spanMm - h)
    }
    const stock = x.origins.find(o => o.id === `steel/${id}`)!
    close(stock.permanentKn, b.spanMm * b.section.massKgM * 9.81 / 1e6)
    for (const end of [0, 1]) {
      const p = x.locatedPadInterfaces.find(p => p.padId === `${id}/seat-${end}`)!
      assert.ok(p.planContactContained)
      close(p.beamContactXYXYMm[3] - p.beamContactXYXYMm[1], 2 * h)
      assert.ok(x.diagnostics.includes(`PAD_SELFWEIGHT_UNQUANTIFIED/${p.padId}`))
      assert.ok(!x.origins.some(o => o.id === `pad/${p.padId}`))
    }
  }
  const blocked = calculateSteelPrecast({ ...source.geometry, eastArchReceiver: { ...source.geometry.eastArchReceiver,
    allOpeningsYMm: [...source.geometry.eastArchReceiver.allOpeningsYMm, [5900, 6100]] } }, source.settings)
  if (blocked.wholeFloorGravity.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  assert.ok(blocked.wholeFloorGravity.unresolvedReceiverIds.includes('east-arch-lintel/physical-end-0'))
  assert.deepEqual(blocked.precastFloor.units, r.precastFloor.units)
  assert.deepEqual(blocked.precastFloor.gravity, r.precastFloor.gravity)
  const contacts: GravityPad[] = x.locatedPadInterfaces.map(p => ({ id: p.padId, atXYMm: p.reactionXYMm,
    receiver: { memberId: p.memberId, end: p.end as 0 | 1, rectXYXYMm: p.rectXYXYMm,
      beamContactXYXYMm: p.beamContactXYXYMm, sourcePlanGeometryScreen: p.planContactContained } }))
  const bad = contacts.map(p => p.id === 'east-arch-lintel/seat-0' ? { ...p, receiver: { ...p.receiver!,
    rectXYXYMm: p.receiver!.rectXYXYMm.map((v, i) => i === 1 ? v + 1 : v) } } : p)
  const failed = calculateWholeFloorGravity(r.geometry, r.settings, r.precastFloor, r.beams, bad)
  if (failed.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  assert.ok(failed.unresolvedReceiverIds.includes('east-arch-lintel/physical-end-0'))
  assert.ok(failed.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.ok(x.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
})

test('entrance finite ends retain actual pier axes and restore unresolved cuts for an opening or narrow pad', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const r = calculateSteelPrecast(source.geometry, source.settings), x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  for (const id of ['entrance-west', 'entrance-east']) {
    const b = r.beams.find(b => b.id === id)!, original = source.geometry.beams.find((b: {id:string}) => b.id === id)
    close(b.a[1], original.a[1] - 70); close(b.b[1], original.b[1] + 70)
    close(b.a[1] + b.supportPositionsMm[0], original.a[1]); close(b.a[1] + b.supportPositionsMm[1], original.b[1])
    close((b.spanMm - b.supportSpanMm) * b.section.massKgM * 9.81 / 1e6, 0.10039554)
    for (const end of [0, 1]) {
      const p = x.locatedPadInterfaces.find(p => p.padId === `${id}/seat-${end}`)!
      assert.ok(p.planContactContained)
      assert.ok(x.diagnostics.includes(`PAD_SELFWEIGHT_UNQUANTIFIED/${p.padId}`))
    }
  }
  const narrow = calculateSteelPrecast(source.geometry, { ...source.settings, padstoneLengthMm: 250 })
  if (narrow.wholeFloorGravity.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  for (const id of ['entrance-west', 'entrance-east']) for (const end of [0, 1])
    assert.ok(narrow.wholeFloorGravity.unresolvedReceiverIds.includes(`${id}/physical-end-${end}`))
  assert.deepEqual(narrow.precastFloor, r.precastFloor)
  assert.ok(narrow.wholeFloorGravity.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  const blocked = calculateSteelPrecast({ ...source.geometry, floorOuterOpenings: { ...source.geometry.floorOuterOpenings,
    south: [...source.geometry.floorOuterOpenings.south, [4650, 4950]] } }, source.settings)
  const adverse = blocked.wholeFloorGravity
  if (adverse.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  assert.ok(adverse.unresolvedReceiverIds.includes('entrance-west/physical-end-0'))
  assert.deepEqual(blocked.precastFloor.units, r.precastFloor.units)
  assert.deepEqual(blocked.precastFloor.gravity, r.precastFloor.gravity)
  assert.ok(adverse.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
})

test('shared rear and south contacts carry actual known cut actions while retained placement and underface stay unqualified', () => {
  const source = JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
  const r = calculateSteelPrecast(source.geometry, source.settings), x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  for (const [id, end] of [['rear-wet', 0], ['stair-east-south', 0], ['stair-east-north', 1]] as const) {
    const b = r.beams.find(b => b.id === id)!
    close(b.spanMm - b.supportSpanMm, id === 'rear-wet' ? 140 : 70)
    const p = x.locatedPadInterfaces.find(p => p.memberId === id && p.end === end)!
    assert.ok(p.planContactContained)
    close(p.reactionXYMm[1], id === 'stair-east-south' ? 2650 : 8852.5)
    assert.ok(!x.origins.some(o => o.id === `pad/${p.padId}`))
  }
  for (const group of r.knownReceiverContactDemands) {
    const ids = group.contacts.map(c => x.locatedPadInterfaces.find(p => p.memberId === c.memberId && p.end === c.end)!.padId)
    const cuts = x.terminalCuts.filter(c => ids.some(id => c.receiverId === `pad/${id}/beam-seat`))
    close(group.permanentKn, cuts.reduce((n, c) => n + c.permanentKn, 0))
    close(group.variableKn, cuts.reduce((n, c) => n + c.variableKn, 0))
    for (const k of [0, 1]) close(group.permanentFirstMomentsKnm[k], cuts.reduce((n, c) => n + c.permanentKn * c.atXYMm[k] / 1000, 0))
    assert.equal(group.completePadUnderfaceDemand, false); assert.equal(group.padSelfweightIncluded, false)
    assert.equal(group.receiverResistanceAccepted, false)
  }
  const thinner = calculateSteelPrecast(source.geometry, { ...source.settings, padstoneWidthMm: 100 })
  close(thinner.beams.find(b => b.id === 'rear-wet')!.spanMm - thinner.beams.find(b => b.id === 'rear-wet')!.supportSpanMm, 100)
  const tooWide = calculateSteelPrecast(source.geometry, { ...source.settings, padstoneWidthMm: 200 }).wholeFloorGravity
  if (tooWide.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  assert.ok(tooWide.unresolvedReceiverIds.includes('rear-wet/physical-end-0'))
  assert.ok(tooWide.unresolvedReceiverIds.includes('stair-east-south/physical-end-0'))
  const shiftedCore = calculateSteelPrecast({ ...source.geometry, rearReceivingWall: { ...source.geometry.rearReceivingWall,
    coreYMm: source.geometry.rearReceivingWall.coreYMm.map((y: number) => y + 200) } }, source.settings).wholeFloorGravity
  if (shiftedCore.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  assert.ok(shiftedCore.unresolvedReceiverIds.includes('rear-wet/physical-end-0'))
  assert.ok(shiftedCore.unresolvedReceiverIds.includes('stair-east-north/physical-end-1'))
  assert.ok(shiftedCore.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  const loaded = calculateSteelPrecast(source.geometry, { ...source.settings, finishLoadKnM2: source.settings.finishLoadKnM2 + 1 })
  assert.notEqual(loaded.knownReceiverContactDemands.find(p => p.id === 'rear-common')!.permanentKn,
    r.knownReceiverContactDemands.find(p => p.id === 'rear-common')!.permanentKn)
  const blocked = calculateSteelPrecast({ ...source.geometry, rearReceivingWall: { ...source.geometry.rearReceivingWall,
    openingsXMm: [...source.geometry.rearReceivingWall.openingsXMm, [2750, 3060]] } }, source.settings)
  if (blocked.wholeFloorGravity.status !== 'computed-boundary-ledger') throw new Error('Expected ledger')
  assert.ok(blocked.wholeFloorGravity.unresolvedReceiverIds.includes('rear-wet/physical-end-0'))
  assert.ok(blocked.wholeFloorGravity.unresolvedReceiverIds.includes('stair-east-north/physical-end-1'))
  assert.ok(blocked.knownReceiverContactDemands.find(p => p.id === 'rear-common')!.contacts.every(p => !p.planContactContained))
  assert.ok(blocked.wholeFloorGravity.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.deepEqual(blocked.precastFloor, r.precastFloor)
})
