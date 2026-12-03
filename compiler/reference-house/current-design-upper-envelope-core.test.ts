import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { calculateUpperEnvelopeCore, admitEnvelopeCoreChoice } from './current-design/upper-envelope-core-kernel.js'
import { calculateSteelPrecast } from './current-design/steel-precast-kernel.js'
import { envelopeProjectionResponseBounds } from './current-design/whole-floor-gravity-kernel.js'
import { signedElasticBeamResponse } from './current-design/beam-statics-kernel.js'
import { readSteelPrecastDocument, compileEngineeringDocument } from './current-design/engineering-document.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { beginEngineeringEdit, applyEngineeringEdit, engineeringBase, engineeringTicket, currentEngineeringReply,
  replayEngineeringEdit, saveEngineeringEdit, editableEnvelopeCoreId } from './current-design/engineering-edit.js'
import { runEditorEngineeringRequest } from '../../project/ade/browser-editor/engineering-api.js'
import { renderDrawingSceneV2Svg } from '../publication-drawing-v2/svg.js'

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'))
const close = (a: number, b: number, tol = 1e-8) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`)
const wire = (v: unknown) => JSON.parse(JSON.stringify(v))
function fixture() {
  const old = read('project/str/studies/steel-precast-rear-endplate.json'), g = old.geometry
  const m = read('project/had/studies/water-replan.json').model
  const field = (id: string) => g.floorFields.find((f: { id: string }) => f.id === id).rectangleXYXYMm
  const source = { outerAxesXYXYMm: g.floorEnvelopeXYXYMm,
    courtAxesXYXYMm: [field('west-stair-gallery')[2], field('south-W-gallery')[3], field('east-gallery')[0], field('above-loggia')[1]],
    coreWidthMm: g.eastArchReceiver.coreWidthMm, firstArches: m.archOpeningRegister.FIRST,
    firstPorts: m.exteriorPortGeometry.filter((p: { level: number }) => p.level === 1).map((p: any) => ({
      id: p.id, wall: p.wall, alongMm: p.p[p.wall.endsWith('west') || p.wall.endsWith('east') ? 1 : 0], localZMm: p.localZ, radiusMm: p.r })) }
  const settings = { ...old.settings, upperWallEdits: read('project/str/studies/upper-wall-termination-inputs.json') }
  const choice = read('project/str/studies/upper-envelope-core-inputs.json')
  return { old, source, settings, choice, geometry: { ...g, upperEnvelopeCoreSource: source } }
}
test('eight disjoint core additions conserve the raw source fixture and asymmetric plan moments', () => {
  const f = fixture(), q = calculateUpperEnvelopeCore(f.source, f.geometry.upperWalls,
    f.settings.upperWallHeightMm, f.settings.masonryWeightKnM3, f.choice)
  assert.equal(q.walls.length, 8); close(q.inventory.grossPermanentKn, 591.976)
  close(q.inventory.afterClearProfilesKn, 440.9131783800377)
  close(q.inventory.internalOverlapKn, 14.0833); close(q.inventory.addedPermanentKn, 426.8298783800377)
  close(q.inventory.permanentFirstMomentsKnm[0], 2553.931231233108)
  close(q.inventory.permanentFirstMomentsKnm[1], 2613.109251023156)
  close(q.inventory.forceResidualKn, 0)
  // Independent plan areas: nine140-square T intersections and one140x215.
  close(q.overlapDomains.reduce((s, r) => s + r.areaMm2, 0), 9 * 140 ** 2 + 140 * 215)
  assert.equal(q.overlapDomains.length, 10)
  assert.deepEqual(q.walls.flatMap(w => w.portsAlreadyInsideWindowVoid).sort(), ['principal-bath-condensate', 'principal-bath-exhaust'])
  assert.equal(q.actualVerticalGeometryAccepted, false); assert.equal(q.finishesAndHardwareIncluded, false)
  assert.equal(q.actualContactAndResistanceAccepted, false)
  // Independently integrate all25 clear arches; no shared circular primitive.
  let archArea = 0
  for (const a of f.source.firstArches) {
    const half = a.width / 2, rise = a.head - a.spring, radius = (half * half + rise * rise) / (2 * rise), n = 2048
    let sum = 0
    for (let i = 0; i <= n; i++) {
      const x = -half + a.width * i / n
      const clearHeight = a.spring - a.sill - (radius - rise) + Math.sqrt(Math.max(0, radius * radius - x * x))
      sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * clearHeight
    }
    archArea += sum * (a.width / n) / 3
  }
  const circles = f.source.firstPorts.filter((p: { id: string }) => !p.id.startsWith('principal-bath')).reduce((s: number, p: { radiusMm: number }) => s + Math.PI * p.radiusMm ** 2, 0)
  close((62 * 3.1 - (archArea + circles) / 1e6) * .14 * 22, q.inventory.afterClearProfilesKn, 1e-6)
})

test('ports within the jambs and arch cap subtract no stock twice', () => {
  const f = fixture()
  const source = { ...f.source, firstArches: [
    { id: 'window', wall: 'outer-north', centre: 6000, width: 1000, sill: 900, spring: 2100, head: 2500 }
  ], firstPorts: [] }
  const run = (alongMm: number, localZMm: number) => calculateUpperEnvelopeCore({
    ...source, firstPorts: [{ id: 'port', wall: 'outer-north', alongMm, localZMm, radiusMm: 20 }]
  }, [], 3100, 22, f.choice)
  const baseline = calculateUpperEnvelopeCore(source, [], 3100, 22, f.choice)
  for (const [along, height] of [[6000, 1500], [6000, 2100], [6000, 2480], [6480, 2090]]) {
    const result = run(along, height)
    assert.deepEqual(result.inventory, baseline.inventory)
    assert.deepEqual(result.walls.flatMap(w => w.portsAlreadyInsideWindowVoid), ['port'])
  }
  for (const [along, height] of [[6000, 910], [6480, 2100], [6000, 2481], [6490, 1500]]) {
    assert.throws(() => run(along, height), /Unresolved port\/arch union/)
  }
  close(baseline.inventory.addedPermanentKn - run(6000, 700).inventory.addedPermanentKn,
    Math.PI * 20 ** 2 * source.coreWidthMm * 22 / 1e9)
})

test('finite receivers get the added cores once, preserving prior roots and qualifying partial-width cells', () => {
  const f = fixture(), control = calculateSteelPrecast(f.old.geometry, f.settings)
  const r = calculateSteelPrecast(f.geometry, { ...f.settings, schema: 'str-steel-precast-settings/10', upperEnvelopeCore: f.choice })
  const a = control.wholeFloorGravity, b = r.wholeFloorGravity
  if (a.status !== 'computed-boundary-ledger' || b.status !== 'computed-boundary-ledger' || !b.upperEnvelopeCoreStock) throw Error('Expected stock boundary')
  close(b.audit.source.permanentKn - a.audit.source.permanentKn, 426.8298783800377)
  for (let k = 0; k < 2; k++) close(b.audit.source.permanentFirstMomentsKnm[k] - a.audit.source.permanentFirstMomentsKnm[k], b.upperEnvelopeCoreStock.inventory.permanentFirstMomentsKnm[k])
  close(b.audit.source.variableKn, a.audit.source.variableKn)
  assert.deepEqual(b.origins.filter(o => !o.id.startsWith('envelope-core/')), a.origins)
  assert.deepEqual(r.precastFloor, control.precastFloor)
  assert.equal(b.origins.filter(o => o.id.startsWith('envelope-core/')).length, 8)
  assert.ok(b.audit.maximumAbsoluteResidualKnOrKnm < 1e-9)
  const routes = b.envelopeReceiverPaths!
  close(routes.reduce((s, p) => s + p.permanentKn, 0), 426.8298783800377)
  // The32 formerly mislabelled floor/masonry cells are additional to already
  // explicit partial-width steel contacts at the roomward lintels.
  close(routes.filter(p => !p.fullOriginalCoreWidthContained && p.kind !== 'finite-steel-plan-contact')
    .reduce((s, p) => s + p.permanentKn, 0), 2.67344)
  assert.ok(routes.some(p => !p.fullOriginalCoreWidthContained && p.kind === 'finite-steel-plan-contact'))
  assert.ok(b.diagnostics.some(v => v.startsWith('ENVELOPE_FULL_CORE_LOAD_DISTRIBUTION_REQUIRED')))
  assert.ok(b.terminalCuts.some(c => c.originId.startsWith('envelope-core/') && c.openingTransferRequired))
  const court = routes.filter(p => p.wallId === 'court-north' && p.receiverId === 'portal-court')
  close(court.reduce((s, p) => s + p.permanentKn, 0), 17.910285752974)
  assert.ok(routes.some(p => p.wallId === 'court-north' && p.receiverId !== 'portal-court'))
  assert.ok(b.envelopeFloorProductDemands!.some(p => p.envelopePieceIds.length && p.ultimateMaximumMomentUpperKnm >= p.ultimate.maximumMomentKnm))
  assert.ok(b.beamTransfers.some(p => p.elastic.lineProjectionBound))
  assert.equal(r.upperWallEditAssessment.sourceBudgetMemberScreensApplicable, false)
  assert.equal(r.stability.sourceBudgetComparisonApplicable, false)
  assert.equal(r.rearCommonBearing.componentProxyComparisonApplicable, false)
  assert.ok(r.stability.members.every(m => m.bearingOnly.screen === 'withheld-for-envelope-core-addition'))
  const noRear = calculateSteelPrecast(f.geometry, { ...f.settings, schema: 'str-steel-precast-settings/10',
    rearEndPlate: null, upperWallEdits: { ...f.settings.upperWallEdits, walls: [] }, upperEnvelopeCore: f.choice })
  assert.equal(noRear.stability.sourceBudgetComparisonApplicable, false)
  assert.equal(noRear.rearCommonBearing.componentProxyComparisonApplicable, false)
  assert.equal(b.completeHouseInventory, false); assert.equal(b.actualReceiverAndCoupleResistanceAccepted, false)
})

test('internal T retreat transfers ownership without inventing or losing core mass; unsupported clear profiles fail closed', () => {
  const f = fixture(), w = f.old.geometry.upperWalls.find((v: { id: string }) => v.id === 'bed2-east')
  const run = (y: number) => calculateSteelPrecast(f.geometry, { ...f.settings, schema: 'str-steel-precast-settings/10', upperEnvelopeCore: f.choice,
    upperWallEdits: { ...f.settings.upperWallEdits, walls: [...f.settings.upperWallEdits.walls,
      { id: 'FIRST/bed2-east', fromMm: [w.a[0], y], toMm: w.b }] } })
  const outer = f.geometry.floorEnvelopeXYXYMm[1], a = run(outer - 70), b = run(outer + 70)
  const aa = a.wholeFloorGravity, bb = b.wholeFloorGravity
  if (aa.status !== 'computed-boundary-ledger' || bb.status !== 'computed-boundary-ledger') throw Error('Expected boundary')
  close(bb.upperEnvelopeCoreStock!.inventory.addedPermanentKn - aa.upperEnvelopeCoreStock!.inventory.addedPermanentKn, 1.33672)
  const finishLine = f.settings.upperWallHeightMm * (w.faceFinish[0] + w.faceFinish[1]) * f.settings.plasterWeightKnM3 / 1e6
  close(bb.audit.source.permanentKn - aa.audit.source.permanentKn, -finishLine * .14)
  const malformed = structuredClone(f.source); malformed.firstPorts[0].localZMm = 4000
  assert.throws(() => calculateUpperEnvelopeCore(malformed, f.geometry.upperWalls, 3100, 22, f.choice), /complete FIRST port/)
  assert.throws(() => calculateUpperEnvelopeCore(f.source, f.geometry.upperWalls, 2500, 22, f.choice), /minor-segment/)
  assert.throws(() => admitEnvelopeCoreChoice({ ...f.choice, inventedResistance: true }), /Unsupported/)
  const absent = calculateSteelPrecast(f.old.geometry, f.settings), off = calculateSteelPrecast(f.old.geometry,
    { ...f.settings, schema: 'str-steel-precast-settings/10', upperEnvelopeCore: null })
  assert.deepEqual(off.wholeFloorGravity, absent.wholeFloorGravity)
})

test('lower opening intervals reattribute known cuts without inferring jamb reactions', () => {
  const f = fixture()
  const compile = (geometry = f.old.geometry) => {
    const g = calculateSteelPrecast(geometry, f.settings).wholeFloorGravity
    if (g.status !== 'computed-boundary-ledger') throw Error('Expected known gravity ledger')
    return g
  }
  const baseline = compile()
  const shifted = (ranges: number[][]) => compile({ ...f.old.geometry, floorSupportWalls: f.old.geometry.floorSupportWalls
    .map((w: { id: string }) => w.id === 'rear-east' ? { ...w, holes: ranges } : w) })
  const assertPartition = (ledger: typeof baseline) => {
    const schedule = ledger.openingActionSchedule, flagged = ledger.terminalCuts.filter(c => c.openingTransferRequired)
    const groups = [...schedule.apertures, ...schedule.held]
    assert.equal(groups.reduce((n, g) => n + g.cutCount, 0), flagged.length)
    for (const force of ['permanentKn', 'variableKn'] as const) {
      close(groups.reduce((n, g) => n + g[force], 0), flagged.reduce((n, r) => n + r[force], 0))
      const moment = force === 'permanentKn' ? 'permanentFirstMomentsKnm' : 'variableFirstMomentsKnm'
      for (const axis of [0, 1]) close(groups.reduce((n, g) => n + g[moment][axis], 0),
        flagged.reduce((n, r) => n + r[force] * r.atXYMm[axis] / 1000, 0))
    }
    assert.equal(schedule.transferAndResistanceAccepted, false)
    assert.ok(schedule.apertures.every(a => !a.transferAndResistanceAccepted))
  }
  const edited = shifted([[8250, 9150], [10650, 11450]])
  const overlap = shifted([[8250, 9150], [10450, 11350], [10700, 11200]])
  for (const v of [baseline, edited, overlap]) assertPartition(v)
  assert.equal(edited.audit.source.permanentKn, baseline.audit.source.permanentKn)
  const rear = (v: typeof baseline) => v.openingActionSchedule.apertures.filter(a => a.wallId === 'rear-east')
  assert.deepEqual(rear(edited).map(a => a.intervalMm).sort(), [[10650, 11450], [8250, 9150]])
  assert.notDeepEqual(rear(edited).map(a => a.permanentFirstMomentsKnm), rear(baseline).map(a => a.permanentFirstMomentsKnm))
  assert.ok(overlap.openingActionSchedule.held.some(h => h.receiverId === 'rear-east' && h.reason === 'multiple-openings'))
  assert.ok(baseline.openingActionSchedule.held.some(h => h.reason === 'multiple-wall-contacts'))
})

test('line-resultant moment/deflection bounds cover signed UDL and finite overhang controls', () => {
  const section = { ixxCm4: 4570 }, E = 205000, span = 4000
  for (const seats of [[0, 4000], [500, 3500]] as const) for (const interval of [[0, 1500], [1000, 2500], [3000, 4000]]) for (const force of [8, -8]) {
    const width = interval[1] - interval[0]
    const uniform = signedElasticBeamResponse(span, section, E, [{ fromMm: interval[0], toMm: interval[1], knM: force * 1000 / width }], [], seats)
    const point = signedElasticBeamResponse(span, section, E, [], [{ atMm: (interval[0] + interval[1]) / 2, kn: force }], seats)
    const bound = envelopeProjectionResponseBounds(span, seats, E, section.ixxCm4, Math.abs(force) * width / 4)
    assert.ok(Math.abs(uniform.maximumMomentKnm - point.maximumMomentKnm) <= bound.maximumMomentErrorKnm + 1e-9)
    assert.ok(Math.abs(uniform.maximumDeflectionMm - point.maximumDeflectionMm) <= bound.maximumDeflectionErrorMm + 1e-9)
  }
})

test('one saved atomic stock choice and ordinary height edits share CLI/API, undo and stale protection', async () => {
  const f = fixture(), doc = readSteelPrecastDocument(readGeorgianDesignSnapshot())
  let state = beginEngineeringEdit({ ...doc, stages: { steelPrecast: f.settings } }, 'envelope-core')
  const original = state, before = await runEditorEngineeringRequest({ ticket: engineeringTicket(state, 'before') })
  const applied = applyEngineeringEdit(state, { schema: 'current-engineering-edit/1', units: 'mm', base: engineeringBase(state),
    operation: { kind: 'replace-steel-envelope-core-choice', assemblyId: editableEnvelopeCoreId, choice: f.choice } })
  assert.equal(applied.status, 'applied'); if (applied.status !== 'applied') throw Error('Choice rejected')
  state = applied.state
  const ticket = engineeringTicket(state, 'stock'), response = await runEditorEngineeringRequest({ ticket })
  assert.ok(response.steelPrecast!.envelopeCoreSvg?.includes('Upper enclosure cores'))
  assert.equal(before.steelPrecast!.envelopeCoreSvg, undefined)
  const saved = JSON.parse(saveEngineeringEdit(state)), compiled = await compileEngineeringDocument(saved)
  assert.equal(response.steelPrecast!.envelopeCoreSvg,
    renderDrawingSceneV2Svg(compiled.engineering.steelPrecast!.drawings.envelopeCore!))
  assert.deepEqual(response.steelPrecast!.gravity, compiled.engineering.steelPrecast!.wholeFloorGravity)
  const live = compiled.engineering.steelPrecast!.wholeFloorGravity
  if (live.status !== 'computed-boundary-ledger') throw Error('Expected current source stock')
  // Later occupied-overlay window sill/width changes are bound by the compiler;
  // they must not be replaced by the raw source fixture used in the pure controls.
  close(live.upperEnvelopeCoreStock!.inventory.addedPermanentKn, 427.33140048749914)
  close(live.upperEnvelopeCoreStock!.inventory.permanentFirstMomentsKnm[0], 2553.9357480750514)
  close(live.upperEnvelopeCoreStock!.inventory.permanentFirstMomentsKnm[1], 2618.8107392386464)
  const opened = live.openingActionSchedule
  const apertures = opened.apertures
  const rear = apertures.find(a => a.wallId === 'rear-east' && a.intervalMm[0] === 10450)!
  assert.deepEqual(rear.intervalMm, [10450, 11350])
  assert.equal(rear.alongAxis, 0)
  close(rear.permanentKn, 28.508438464404847)
  close(rear.variableKn, 4.646956636716051)
  close(rear.permanentFirstMomentsKnm[0], 310.73467486306157)
  const south = apertures.find(a => a.wallId === 'outer-south' && a.intervalMm[0] === 9400)!
  assert.deepEqual(south.receiverChannels.map(c => c.receiverId).sort(), ['outer-south', 'wall-junction/outer-south'])
  close(south.permanentKn, 25.28529365623975)
  close(south.variableKn, 6.17869539468814)
  assert.equal(opened.total.cutCount, live.terminalCuts.filter(c => c.openingTransferRequired).length)
  assert.ok(opened.maximumAbsolutePartitionResidualKnOrKnm < 1e-8)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(saved), encoding: 'utf8', maxBuffer: 48 * 1024 * 1024 })).engineering.steelPrecast
  assert.deepEqual(cli.wholeFloorGravity, wire(response.steelPrecast!.gravity))
  const taller = applyEngineeringEdit(state, { schema: 'current-engineering-edit/1', units: 'mm', base: engineeringBase(state),
    operation: { kind: 'set-steel-floor-input', inputId: 'upperWallHeightMm', value: f.settings.upperWallHeightMm + 10 } })
  assert.equal(taller.status, 'applied'); if (taller.status !== 'applied') throw Error('Height edit rejected')
  const changed = await runEditorEngineeringRequest({ ticket: engineeringTicket(taller.state, 'taller') })
  assert.notDeepEqual(changed.steelPrecast!.gravity, response.steelPrecast!.gravity)
  assert.notEqual(changed.steelPrecast!.envelopeCoreSvg, response.steelPrecast!.envelopeCoreSvg)
  assert.equal(currentEngineeringReply(state, ticket, before), undefined)
  assert.equal(currentEngineeringReply(state, ticket, response), response)
  const undo = replayEngineeringEdit(state, engineeringBase(state), 'undo')
  assert.equal(undo.status, 'applied'); if (undo.status !== 'applied') throw Error('Undo rejected')
  assert.deepEqual(undo.state.document, original.document)
})
