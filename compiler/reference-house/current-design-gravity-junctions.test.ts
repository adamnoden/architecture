import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { calculateSteelPrecast } from './current-design/steel-precast-kernel.js'
import { calculateWholeFloorGravity, type GravityPad } from './current-design/whole-floor-gravity-kernel.js'

const source = () => JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`)
const current = () => { const s = source(); return calculateSteelPrecast(s.geometry, s.settings) }

test('remaining finite seats retain support axes, account for real steel stock and expose partial flange bearing', () => {
  const r = current(), x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw Error('Expected known ledger')
  for (const [id, end, expectedAxis] of [['rear-wet', 1, r.geometry.floorEnvelopeXYXYMm[3]],
    ['study-north-cap', 0, r.geometry.floorEnvelopeXYXYMm[0]], ['service-spine-bridge', 0, 2550], ['service-spine-bridge', 1, 3850]] as const) {
    const b = r.beams.find(b => b.id === id)!, axis = b.a[0] === b.b[0] ? 1 : 0
    close(b.a[axis] + b.supportPositionsMm[end], expectedAxis)
    const p: (typeof x.locatedPadInterfaces)[number] = x.locatedPadInterfaces.find(seat => seat.memberId === id && seat.end === end)!
    assert.ok(p.planContactContained)
    close(p.reactionXYMm[axis], expectedAxis)
    assert.equal(p.completePadDemand, false); assert.equal(p.receiverResistanceAccepted, false)
    assert.ok(x.diagnostics.includes(`PAD_SELFWEIGHT_UNQUANTIFIED/${p.padId}`))
    assert.ok(!x.origins.some(o => o.id === `pad/${p.padId}`))
    close(x.origins.find(o => o.id === `steel/${id}`)!.permanentKn, b.section.massKgM * b.spanMm * 9.81 / 1e6)
  }
  for (const p of x.locatedPadInterfaces.filter(p => p.memberId === 'service-spine-bridge')) {
    assert.equal(p.coreWallId, 'service-spine'); close(p.contactWidthMm, 140); close(p.fullFlangeWidthMm, 254.6)
  }
  const b = r.beams.find(b => b.id === 'service-spine-bridge')!
  close(b.spanMm - b.supportSpanMm, 300)
  assert.ok(x.unresolvedCoupleObligations.some(v => v.interfaceId === 'service-spine-bridge/transverse-load-entry'))
})

test('wall junction partition conserves every gross-wall origin and retains unsupported outer tails', () => {
  const r = current(), x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw Error('Expected known ledger')
  assert.equal(x.locatedPadInterfaces.length, 21)
  assert.deepEqual(x.unresolvedReceiverIds, ['internal-wall/bath-north/unassigned-junction',
    'internal-wall/rear-wet-east/unassigned-junction'])
  const missing = x.terminalCuts.filter(c => c.status === 'unlocated-cut')
  for (const id of ['bath-north', 'rear-wet-east']) {
    const w = x.internalUpperWallInventory.walls.find(w => w.id === id)!
    const cuts = missing.filter(c => c.originId === `internal-wall/${id}`)
    close(cuts.reduce((n, c) => n + c.permanentKn, 0), w.lineKnM * .2625)
    assert.ok(cuts.every(c => c.atXYMm[w.alongAxis] > 11737.5))
  }
  assert.ok(x.locatedWallJunctions.some(j => j.receivingWallIds.includes('study-L-return')))
  assert.ok(x.locatedWallJunctions.some(j => j.originId === 'internal-wall/rear-divider' && j.extentMm[1] === 12000
    && j.receivingWallIds.includes('loggia-east-weather')), 'Actual wall body, not its clipped floor-support interval, controls the junction')
  assert.ok(x.locatedWallJunctions.some(j => j.receivingWallIds.length > 1))
  assert.ok(x.locatedWallJunctions.every(j => !j.lowerPathAndResistanceAccepted && !j.junctionLoadSharingAccepted))
  assert.ok(x.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.equal(x.completeHouseProof, false)
})

test('missing actual junction and a real aperture restore obligations without discarding mass or changing the floor', () => {
  const r = current(), x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw Error('Expected known ledger')
  assert.throws(() => calculateSteelPrecast({ ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.filter(w => w.id !== 'study-L-return') }, r.settings), /Missing floor support wall/)
  const missing = calculateSteelPrecast({ ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.map(w => w.id === 'study-L-return'
    ? { ...w, core: w.core.map(v => v + 200) } : w) }, r.settings)
  const a = missing.wholeFloorGravity
  if (a.status !== 'computed-boundary-ledger') throw Error('Expected known ledger')
  assert.ok(a.unresolvedReceiverIds.includes('internal-wall/bed2-L-return/unassigned-junction'))
  assert.deepEqual(a.origins, x.origins)
  assert.deepEqual(missing.precastFloor.units, r.precastFloor.units)
  assert.deepEqual(missing.precastFloor.gravity, r.precastFloor.gravity)
  assert.ok(missing.precastFloor.diagnostics.some(d => d.code === 'PRECAST_LAYOUT_UNALLOCATED'))
  const opened = calculateSteelPrecast({ ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.map(w => w.id === 'study-L-return'
    ? { ...w, holes: [[2750, 3150]] } : w) }, r.settings).wholeFloorGravity
  if (opened.status !== 'computed-boundary-ledger') throw Error('Expected known ledger')
  assert.ok(opened.locatedWallJunctions.some(j => j.originId === 'internal-wall/bed2-L-return' && j.openingTransferRequired))
  assert.deepEqual(opened.origins, x.origins)
  assert.ok(opened.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
})

test('source-derived narrow contact rejects shortened, shifted, missing-core and aperture controls', () => {
  const r = current(), x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger') throw Error('Expected known ledger')
  const pads: GravityPad[] = x.locatedPadInterfaces.map(p => ({ id: p.padId, atXYMm: x.origins.find(o => o.id === `pad/${p.padId}`)?.atXYMm ?? p.reactionXYMm,
    ...(x.origins.find(o => o.id === `pad/${p.padId}`) ? { permanentKn: x.origins.find(o => o.id === `pad/${p.padId}`)!.permanentKn } : {}),
    receiver: { memberId: p.memberId, end: p.end as 0 | 1, rectXYXYMm: p.rectXYXYMm,
      beamContactXYXYMm: p.beamContactXYXYMm, sourcePlanGeometryScreen: p.planContactContained,
      ...(p.coreWallId ? { coreWallId: p.coreWallId } : {}) } }))
  const target = 'service-spine-bridge/seat-0'
  const fail = (values: GravityPad[], geometry = r.geometry) => {
    const result = calculateWholeFloorGravity(geometry, r.settings, r.precastFloor, r.beams, values)
    if (result.status !== 'computed-boundary-ledger') throw Error('Expected known ledger')
    assert.ok(result.unresolvedReceiverIds.includes('service-spine-bridge/physical-end-0'))
    assert.deepEqual(result.origins, x.origins)
    assert.ok(result.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  }
  fail(pads.map(p => p.id === target ? { ...p, receiver: { ...p.receiver!, coreWallId: 'missing-wall' } } : p))
  fail(pads.map(p => p.id === target ? { ...p, receiver: { ...p.receiver!, beamContactXYXYMm: [9299, 2400, 9301, 2700] } } : p))
  fail(pads, { ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.map(w => w.id === 'service-spine'
    ? { ...w, core: w.core.map(v => v + 200) } : w) })
  fail(pads, { ...r.geometry, floorSupportWalls: r.geometry.floorSupportWalls.map(w => w.id === 'service-spine'
    ? { ...w, holes: [...w.holes, [2450, 2600]] } : w) })
})

test('individually located rear pad contacts do not conceal coincident physical top flanges', () => {
  const r = current(), joint = r.rearCommonBearing
  assert.ok(joint.planFootprintScreen)
  assert.equal(joint.assembledJointGeometryAccepted, false)
  assert.ok(joint.steelStockClash)
  const overlap = joint.steelOverlapXYXYMm!, z = joint.topFlangeOverlapZMm!
  close(overlap[2] - overlap[0], 147.3); close(overlap[3] - overlap[1], 140); close(z[1] - z[0], 12.7)
  assert.ok(r.diagnostics.some(d => d.code === 'REAR_COMMON_STEEL_STOCK_CLASH'))
  const thinner = calculateSteelPrecast(r.geometry, { ...r.settings, padstoneWidthMm: 100 })
  close(thinner.rearCommonBearing.steelOverlapXYXYMm![3] - thinner.rearCommonBearing.steelOverlapXYXYMm![1], 100)
  const separated = calculateSteelPrecast({ ...r.geometry, beams: r.geometry.beams.map(b => b.id === 'rear-wet'
    ? { ...b, a: [b.a[0], b.a[1] + 200] as const } : b) }, r.settings)
  assert.equal(separated.rearCommonBearing.steelStockClash, false)
  assert.equal(separated.rearCommonBearing.steelOverlapXYXYMm, null)
  assert.equal(separated.rearCommonBearing.assembledJointGeometryAccepted, false)
  assert.equal(separated.wholeFloorGravity.completeHouseProof, false)
})
