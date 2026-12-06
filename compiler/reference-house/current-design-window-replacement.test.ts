import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { admitWindowReplacementCase, deriveWindowReplacement } from './current-design/assemblies/window-replacement-kernel.js'

const root = new URL('../../', import.meta.url)
const design = readGeorgianDesignSnapshot()
const compile = prepareCurrentDesignCompile(design)
const reference = await compile.readWindowReplacementCase()
const clone = () => structuredClone(reference)
const codes = (r: ReturnType<typeof deriveWindowReplacement>) => r.diagnostics.map(d => d.code)
const cli = (replacement: unknown) => JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--window-replacement', '-'], {
  cwd: root, input: JSON.stringify({ schema: 'oas-window-replacement-request/1', design, replacement }), encoding: 'utf8', timeout: 180000,
}))

test('current occupied bay, alternative opening and adverse opening replay through the ordinary CLI and share geometry/views', () => {
  assert.deepEqual(reference.opening, { id: 'GROUND/north-window-0', hostId: 'GROUND/outer-north', centreMm: 2100, widthMm: 1000, sillZMm: 750, springZMm: 2550, crownZMm: 2850 })
  assert.equal(reference.source.wallDepthMm, 429.5)
  assert.equal(reference.source.exteriorGradeZMm, -1800)
  const current = cli(reference)
  const alternative = clone(); alternative.revision = 'north-reading-wider-alternative'; alternative.opening.widthMm = 1100; alternative.opening.centreMm = 2250
  const credible = cli(alternative)
  const adverse = clone(); adverse.revision = 'north-reading-too-narrow'; adverse.opening.widthMm = 920
  const failed = cli(adverse)
  assert.equal(current.geometry, 'KEEP_CANDIDATE_GEOMETRY')
  assert.equal(credible.geometry, 'KEEP_CANDIDATE_GEOMETRY')
  assert.equal(failed.geometry, 'REVISE')
  assert.ok(codes(failed).includes('WINDOW_REPLACEMENT_FRAME_FIT_CONFLICT'))
  assert.equal(current.dimensions.jambReserveMm, 12)
  assert.equal(credible.dimensions.jambReserveMm, 62)
  assert.equal(failed.dimensions.jambReserveMm, -28)
  assert.ok(Math.abs(current.dimensions.headReserveMm - 12) < 1e-7)
  assert.equal(current.dimensions.requiredDrawMm, 460)
  assert.equal(current.dimensions.drawReserveMm, 140)
  assert.equal(current.dimensions.sillAboveAuthoredGradeMm, 2550)
  assert.equal(current.dimensions.crownAboveAuthoredGradeMm, 4650)
  assert.equal(current.dimensions.routeWidthReserveMm, 78)
  assert.deepEqual(current.frame, credible.frame)
  assert.deepEqual(current.frame, failed.frame)
  assert.deepEqual(current.plan.blockers, [])
  assert.notDeepEqual(current.plan.toolFieldXYWHMm, credible.plan.toolFieldXYWHMm)
  assert.notEqual(current.caseDigest, credible.caseDigest)
  assert.equal(current.evidence.unchangedControl, credible.evidence.unchangedControl)
  assert.equal(current.evidence.sourceOpening, 'EXACT_BOUND_OCCURRENCE')
  assert.equal(credible.evidence.sourceOpening, 'WITHDRAWN_FOR_OPENING_EDIT')
  assert.ok(credible.evidence.withdrawn.length)
  for (const result of [current, credible, failed]) {
    assert.equal(result.acceptance, 'HOLD_ON_NAMED_EVIDENCE')
    assert.equal(result.evidence.fixingCapacity, 'NOT_QUALIFIED')
    assert.equal(result.evidence.weatherPerformance, 'NOT_QUALIFIED')
    assert.equal(result.evidence.safeHandling, 'NOT_QUALIFIED')
    assert.match(result.drawings.headJambSillSvg, new RegExp(`Raw ${result.opening.widthMm}; frame 922`))
    assert.match(result.drawings.headJambSillSvg, new RegExp(result.geometry))
    assert.match(result.drawings.planSvg, /Handling envelope 1122/)
  }
  assert.notEqual(current.drawings.headJambSillSvg, credible.drawings.headJambSillSvg)
})

test('cold boundary cases reject blocked fixings, inward tray collision, cutting protected fabric, insufficient draw and missing weather access', () => {
  const blocked = clone(); blocked.interface.frameRebateToolWidthMm = 15
  assert.ok(codes(deriveWindowReplacement(blocked, { furniture: [] })).includes('WINDOW_REPLACEMENT_FIXING_ACCESS_BLOCKED'))
  const inward = clone(); inward.operation.direction = 'inward'
  assert.ok(codes(deriveWindowReplacement(inward, { furniture: [] })).includes('WINDOW_REPLACEMENT_RETAINED_LAYER_CONFLICT'))
  const cut = clone(); cut.interface.sealCutDepthMm = 13
  assert.ok(codes(deriveWindowReplacement(cut, { furniture: [] })).includes('WINDOW_REPLACEMENT_PROTECTED_LAYER_CUT'))
  const short = clone(); short.operation.drawMm = 350
  assert.ok(codes(deriveWindowReplacement(short, { furniture: [] })).includes('WINDOW_REPLACEMENT_WITHDRAWAL_BLOCKED'))
  const unknown = clone(); unknown.access.weatherAccess = 'unresolved'
  assert.ok(codes(deriveWindowReplacement(unknown, { furniture: [] })).includes('WINDOW_REPLACEMENT_WEATHER_ACCESS_UNRESOLVED'))
  const noBoard = clone(); noBoard.operation.boardRemoved = false
  assert.ok(codes(deriveWindowReplacement(noBoard, { furniture: [] })).includes('WINDOW_REPLACEMENT_FIRST_RELEASE_BLOCKED'))
})

test('normal-offset arch counterexample fails despite superficially positive vertical head subtraction', () => {
  const adverse = clone(); adverse.frame.springZMm = 2580
  const result = deriveWindowReplacement(adverse, { furniture: [] })
  assert.ok(codes(result).includes('WINDOW_REPLACEMENT_FRAME_FIT_CONFLICT'))
  assert.ok((result.dimensions.headReserveMm ?? 0) < 0)
  assert.ok((result.dimensions.headVerticalReserveMm ?? 0) < -16)
  const outsideDomain = clone(); outsideDomain.opening.crownZMm = 3050; outsideDomain.frame.springZMm = 2350
  assert.ok(codes(deriveWindowReplacement(outsideDomain, { furniture: [] })).includes('WINDOW_REPLACEMENT_UNSUPPORTED_ARCH_DOMAIN'))
})

test('saved inspection sheets are the ordinary current compile views, not independent geometry', async () => {
  const result = await compile.windowReplacement(reference)
  assert.equal(readFileSync(new URL('project/oas/studies/window-replacement-head-jamb-sill.svg', root), 'utf8'), result.drawings.headJambSillSvg)
  assert.equal(readFileSync(new URL('project/oas/studies/window-replacement-access.svg', root), 'utf8'), result.drawings.planSvg)
})

test('source geometry, conservative occupied access and references are explicit; stale or malformed source cannot compile', async () => {
  const deeper = clone(); deeper.access.roomWorkDepthMm = 700
  const blocked = deriveWindowReplacement(deeper, { furniture: [{ id: 'source-couch', xywhMm: [800, 9000, 850, 1900] }] })
  assert.ok(codes(blocked).includes('WINDOW_REPLACEMENT_ROOM_ACCESS_BLOCKED'))
  const overlap = clone(); overlap.opening.centreMm = 3700
  assert.ok(codes(deriveWindowReplacement(overlap, { furniture: [], neighboringOpenings: [{ id: 'neighbor', centreMm: 3700, widthMm: 700 }] })).includes('WINDOW_REPLACEMENT_OPENING_OVERLAP'))
  const missing = clone(); missing.opening.id = 'GROUND/missing'
  assert.throws(() => admitWindowReplacementCase(missing), /MISSING_OPENING_REFERENCE/)
  const nan = clone(); nan.frame.depthMm = NaN
  assert.throws(() => admitWindowReplacementCase(nan), /INVALID_FRAME/)
  const nowhere = clone(); nowhere.opening.centreMm = 13000
  assert.ok(codes(deriveWindowReplacement(nowhere, { furniture: [] })).includes('WINDOW_REPLACEMENT_HOST_EDGE_CONFLICT'))
  const noField = clone(); noField.access.roomWorkDepthMm = 0
  assert.throws(() => admitWindowReplacementCase(noField), /INVALID_ACCESS/)
  const extra = { ...clone(), guessedPerformancePass: true }
  assert.throws(() => admitWindowReplacementCase(extra), /INVALID_CASE/)
  const stale = clone(); stale.source.bindingDigest = '0'.repeat(64)
  await assert.rejects(compile.windowReplacement(stale), /STALE_SOURCE_BINDING/)
  const defaults = JSON.parse(readFileSync(new URL('project/oas/studies/window-replacement-case.json', root), 'utf8'))
  assert.match(defaults.status, /no selected product/)
})
