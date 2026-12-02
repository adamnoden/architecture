import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { beginEngineeringEdit, engineeringTicket } from './current-design/engineering-edit.js'
import { runEditorEngineeringRequest } from '../../project/ade/browser-editor/engineering-api.js'
import { readFileSync } from 'node:fs'
import { calculateSteelPrecast, admitSteelPrecastSettings } from './current-design/steel-precast-kernel.js'
import { calculateWholeFloorGravity } from './current-design/whole-floor-gravity-kernel.js'
import { drawSteelPrecastComparison } from './current-design/steel-precast-view.js'
import { drawRearEndPlate } from './current-design/rear-endplate-view.js'
import { calculateRearEndPlateGeometry } from './current-design/rear-endplate-kernel.js'
import { readSteelPrecastDocument, compileEngineeringDocument } from './current-design/engineering-document.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'

const source = () => JSON.parse(readFileSync('project/str/studies/steel-precast-east-ns.json', 'utf8'))
const choice = () => JSON.parse(readFileSync('project/str/studies/rear-endplate-inputs.json', 'utf8'))
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`)
const run = (edits: object = {}) => { const d = source(); return calculateSteelPrecast(d.geometry,
  { ...d.settings, schema: 'str-steel-precast-settings/9', rearEndPlate: { ...choice(), ...edits } }) }

test('source openings screen both plates, including the wider parent alone', () => {
  const d = source(), settings = { ...d.settings, schema: 'str-steel-precast-settings/9', rearEndPlate: choice() }
  const baseline = calculateRearEndPlateGeometry(d.geometry, settings)!
  close(baseline.nearestDoorPlanGapMm!, 27.5)
  assert.ok(baseline.geometryScreen)
  const wall = d.geometry.floorSupportWalls.find((w: { id: string }) => w.id === 'rear-west')!
  wall.holes.push([2700, 2760])
  const adverse = calculateRearEndPlateGeometry(d.geometry, settings)!
  assert.ok(adverse.plates[0].xyzxyzMm[0] > 2760, 'Child plate clears the added opening')
  assert.ok(adverse.parentFullSeatScreen, 'Receiving beam flange and seat remain clear')
  assert.equal(adverse.plateClearsSourceOpenings, false)
  assert.equal(adverse.geometryScreen, false)
  close(adverse.nearestDoorPlanGapMm!, -7.5)
  wall.holes[wall.holes.length - 1] = [2700, adverse.plates[1].xyzxyzMm[0]]
  const touching = calculateRearEndPlateGeometry(d.geometry, settings)!
  assert.ok(touching.plateClearsSourceOpenings)
  close(touching.nearestDoorPlanGapMm!, 0)
})

test('real paired plates remove stock clash, retain floor and walls, and fit finite seat/holes', () => {
  const d = source(), control = calculateSteelPrecast(d.geometry, d.settings), r = run(), j = r.rearEndPlate!
  assert.ok(control.rearCommonBearing.steelStockClash)
  assert.equal(r.rearCommonBearing.steelStockClash, false)
  assert.ok(r.rearCommonBearing.planFootprintScreen)
  assert.equal(r.stability.sourceBudgetComparisonApplicable, false)
  assert.ok(r.stability.members.every(m => m.bearingOnly.screen === 'withheld-for-joint-edit'))
  assert.ok(j.geometryScreen); assert.ok(j.holes.every(h => h.geometryScreen))
  close(j.childEndYMm, 8782.5); close(j.plateInterfaceYMm, 8792.5); close(j.parentStartYMm, 8802.5)
  close(Math.min(...j.holes.map(h => h.webToolReserveMm)), 5.7)
  close(Math.min(...j.holes.map(h => h.flangeToolReserveMm)), 19.9)
  assert.deepEqual(r.precastFloor, control.precastFloor)
  assert.deepEqual(r.geometry, control.geometry)
  assert.equal(j.fabricatedJointAccepted, false)
  assert.ok(r.beams.every(b => !b.sourceBudgetScreenApplicable && b.screen === 'withheld-for-joint-edit'))
  const parent = r.beams.find(b => b.id === 'rear-wet')!
  close(parent.a[1] + parent.supportPositionsMm[0], 8862.5)
  close(j.settings.parentSeatLengthMm - r.settings.bearingToleranceEachMm, 95)
  assert.equal(r.rearCommonBearing.assembledJointGeometryAccepted, false)
  assert.ok(drawRearEndPlate(r)!.primitives.some(p => p.id === 'plate-section-1'))
  const sheet = drawSteelPrecastComparison(r).stability
  assert.ok(sheet.primitives.some(p => p.id === 'stability-withdrawn-title'))
  assert.ok(!sheet.primitives.some(p => p.id.startsWith('stability-member-')))
})

test('joint keeps every physical root, transfers child once and retains offset moments', () => {
  const d = source(), baseline = calculateSteelPrecast(d.geometry, d.settings), r = run(), x = r.wholeFloorGravity, b = baseline.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger' || b.status !== 'computed-boundary-ledger') throw Error('Expected known gravity')
  assert.deepEqual(x.unresolvedReceiverIds, b.unresolvedReceiverIds)
  assert.ok(!x.terminalCuts.some(c => c.receiverId.includes('stair-east-north/physical-end-1')))
  assert.equal(x.locatedPadInterfaces.filter(p => p.memberId === 'stair-east-north').length, 0)
  assert.equal(x.origins.filter(o => o.kind === 'joint-plate-selfweight').length, 2)
  assert.deepEqual(x.origins.filter(o => !['steel-selfweight', 'joint-plate-selfweight'].includes(o.kind)),
    b.origins.filter(o => o.kind !== 'steel-selfweight'))
  const plateG = r.rearEndPlate!.plates.reduce((n, p) => n + p.permanentKn, 0)
  const removedSteelG = (.140 * d.settings.sections.edge.massKgM + .020 * d.settings.sections.floor.massKgM) * 9.81 / 1000
  close(x.audit.source.permanentKn - b.audit.source.permanentKn, plateG - removedSteelG)
  close(x.audit.source.variableKn, b.audit.source.variableKn)
  assert.ok(x.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.ok(x.unresolvedCoupleObligations.some(c => c.interfaceId.includes('child-end-offset') && Math.abs(c.permanentFirstMomentsKnm[1]) > .01))
  assert.ok(x.unresolvedCoupleObligations.some(c => c.interfaceId.includes('floor-top-contact-offset')))
  const child = x.beamTransfers.find(t => t.id === 'stair-east-north')!, parent = x.beamTransfers.find(t => t.id === 'rear-wet')!
  assert.ok(x.beamTransfers.indexOf(child) < x.beamTransfers.indexOf(parent))
  close(child.permanent.reactionsKn[1], 3.141580258125453)
  close(child.variable.reactionsKn[1], 1.0682658390336226)
  assert.ok(parent.originIds.includes('steel/stair-east-north'))
  assert.ok(parent.originIds.includes('joint-plate/rear-wet-endplate'))
  assert.equal(r.rearEndPlate!.demand!.interfaceCouplesIncludedInParentBending, false)
  assert.equal(x.completeHouseProof, false)
})

test('authored changes recompute mass/geometry and adverse joint contacts cannot inherit a pass', () => {
  const r = run(), thicker = run({ plateThicknessMm: 20 }), tool = run({ requiredToolRadiusMm: 30 }), short = run({ parentSeatLengthMm: 90 })
  close(thicker.rearEndPlate!.parentStartYMm, r.rearEndPlate!.parentStartYMm)
  close(thicker.rearEndPlate!.childEndYMm, r.rearEndPlate!.childEndYMm - 20)
  assert.ok(thicker.rearEndPlate!.plates[0].permanentKn > r.rearEndPlate!.plates[0].permanentKn)
  assert.equal(thicker.rearEndPlate!.geometryScreen, false, 'Thicker plates now intrude into the unchanged stair void')
  assert.equal(tool.rearEndPlate!.geometryScreen, false)
  assert.equal(short.rearEndPlate!.parentFullSeatScreen, false)
  assert.equal(run({ requiredRemainingSeatMm: 100 }).rearEndPlate!.parentFullSeatScreen, false)
  const dFloor = source()
  const differentPlankTarget = calculateSteelPrecast(dFloor.geometry, { ...r.settings, nominalSteelBearingMm: 120 })
  assert.equal(differentPlankTarget.rearEndPlate!.parentFullSeatScreen, true, 'Precast-on-steel seat targets do not set the independent rear steel-to-masonry comparator')
  assert.ok(tool.diagnostics.some(d => d.code === 'REAR_ENDPLATE_GEOMETRY_FAIL'))
  assert.equal(run({ boltRowsBelowTopMm: [80, 81] }).rearEndPlate!.geometryScreen, false)
  assert.equal(run({ holeDiameterMm: 70, requiredToolRadiusMm: 1, requiredHoleEdgeMm: 1 }).rearEndPlate!.geometryScreen, false)
  const narrow = run({ parentPlateWidthMm: 160, boltColumnOffsetsMm: [40, 70] })
  assert.equal(narrow.rearEndPlate!.geometryScreen, false)
  assert.ok(narrow.wholeFloorGravity.status === 'computed-boundary-ledger' && narrow.wholeFloorGravity.unresolvedReceiverIds.some(id => id.includes('outside-joint-top-contact')))
  const d = source()
  const w = d.geometry.upperWalls.find((w: {id: string}) => w.id === 'bed2-L-north')
  const joined = calculateSteelPrecast(d.geometry, { ...r.settings, upperWallEdits: { schema: 'str-occupied-upper-wall-edits/1', units: 'mm',
    walls: [{ id: 'FIRST/bed2-L-north', fromMm: w.a, toMm: [w.b[0] - 100, w.b[1]] }] } })
  assert.ok(joined.upperWallEditAssessment.invalidatedEvidence.some(s => s.includes('room/opening/junction')))
  assert.ok(joined.upperWallEditAssessment.invalidatedEvidence.some(s => s.includes('rear-common')))
  assert.throws(() => calculateSteelPrecast({ ...d.geometry, floorSupportWalls: d.geometry.floorSupportWalls.filter((w: {id: string}) => w.id !== 'rear-west') },
    { ...r.settings }), /Missing or inconsistent/)
  assert.throws(() => admitSteelPrecastSettings({ ...d.settings, rearEndPlate: choice() }), /exactly/)
  assert.throws(() => admitSteelPrecastSettings({ ...r.settings, rearEndPlate: { ...choice(), fabricatedJointAccepted: true } }), /Invalid authored/)
  const x = r.wholeFloorGravity
  if (x.status !== 'computed-boundary-ledger' || !x.explicitJointInterfaces) throw Error('Expected explicit joint')
  const joints = x.explicitJointInterfaces
  const pads = x.locatedPadInterfaces.map(p => {
    const root = x.origins.find(o => o.id === `pad/${p.padId}`)
    return { id: p.padId, atXYMm: root?.atXYMm ?? p.reactionXYMm, ...(root ? { permanentKn: root.permanentKn } : {}),
      receiver: { memberId: p.memberId, end: p.end as 0 | 1, rectXYXYMm: p.rectXYXYMm, beamContactXYXYMm: p.beamContactXYXYMm,
        sourcePlanGeometryScreen: p.planContactContained, ...(p.coreWallId ? { coreWallId: p.coreWallId } : {}) } }
  })
  const bad = calculateWholeFloorGravity(r.geometry, r.settings, r.precastFloor, r.beams, pads, joints.map(j => ({ ...j,
    plateTopContactXYXYMm: [2930, j.jointIntervalMm[0], 2950, j.jointIntervalMm[1]],
    plates: j.plates.map(p => ({ ...p, atXYMm: [2942.5, p.atXYMm[1]] as const })) })))
  if (bad.status !== 'computed-boundary-ledger') throw Error('Expected known gravity')
  assert.ok(bad.unresolvedReceiverIds.some(id => id.startsWith('outside-joint-top-contact/')))
  close(bad.audit.source.permanentKn, x.audit.source.permanentKn)
  assert.ok(bad.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  assert.throws(() => calculateWholeFloorGravity(r.geometry, r.settings, r.precastFloor, r.beams, [], [...joints, ...joints]), /Invalid explicit gravity joint/)
})

test('same versioned saved engineering document compiles the joint, reverses it and rejects stale bindings', async () => {
  const d = readSteelPrecastDocument(readGeorgianDesignSnapshot())
  const stage = { ...d.stages.steelPrecast, schema: 'str-steel-precast-settings/9', rearEndPlate: choice(), serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25 }
  const candidate = { ...d, stages: { steelPrecast: stage } }
  const loaded = JSON.parse(JSON.stringify(candidate))
  assert.deepEqual(loaded.stages, candidate.stages)
  const r = await compileEngineeringDocument(loaded)
  assert.ok(r.engineering.steelPrecast!.rearEndPlate!.geometryScreen)
  assert.equal(r.engineering.steelPrecast!.rearCommonBearing.steelStockClash, false)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(loaded), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })).engineering.steelPrecast
  // Compare the actual JSON wire contract; JSON serializes signed zero as zero.
  const wire = (v: unknown) => JSON.parse(JSON.stringify(v))
  assert.deepEqual(cli.wholeFloorGravity, wire(r.engineering.steelPrecast!.wholeFloorGravity))
  assert.deepEqual(cli.rearEndPlate, wire(r.engineering.steelPrecast!.rearEndPlate))
  const ticket = engineeringTicket(beginEngineeringEdit(loaded, 'rear-endplate-shared-clients'), 'joint')
  const api = await runEditorEngineeringRequest({ ticket })
  assert.deepEqual(wire(api.steelPrecast!.gravity), cli.wholeFloorGravity)
  assert.deepEqual(api.steelPrecast!.designDiagnostics, cli.diagnostics)
  assert.ok(api.steelPrecast!.unitsSvg.includes('joint-plate-stair-north-endplate'))
  assert.ok(!api.steelPrecast!.designDiagnostics.some(d => d.code === 'REAR_COMMON_STEEL_STOCK_CLASH'))
  const control = await compileEngineeringDocument({ ...candidate, stages: { steelPrecast: { ...stage, rearEndPlate: null } } })
  assert.ok(control.engineering.steelPrecast!.rearCommonBearing.steelStockClash)
  await assert.rejects(() => compileEngineeringDocument({ ...candidate, bindings: { ...candidate.bindings, implementations: {} } }), /Stale engineering/)
})
