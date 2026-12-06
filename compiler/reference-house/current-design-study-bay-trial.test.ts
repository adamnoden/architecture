import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { readEngineeringDocument, compileEngineeringDocument } from './current-design/engineering-document.js'
import { compileStudyBayTrial, readStudyBayTrialReferenceCase } from './current-design/assemblies/study-bay-trial.js'

const saved = JSON.parse(readFileSync(new URL('../../project/ccr/studies/working-house-comparison.json', import.meta.url), 'utf8'))
const compile = prepareCurrentDesignCompile(saved.design)
const baseCase = { schema: 'ias-study-room-kit-case/1', units: 'mm', ...saved.stages.studyRoomKit }
const reference = readStudyBayTrialReferenceCase()
const run = (overrides: object = {}) => compile.studyRoomKit({ ...baseCase, wallBayTrial: reference, ...overrides }, saved.stages.distributedFloor)
const pending = run()

test('bay trial resolves opening adjacency in the current assembly, preserving the independent controls', async () => {
  const [r, control] = await Promise.all([pending, compile.studyRoomKit(baseCase, saved.stages.distributedFloor)])
  assert.equal(control.bayTrial, undefined)
  assert.equal(control.bayTrialSvg, null)
  assert.deepEqual(r.kit.floor, control.kit.floor)
  assert.deepEqual(r.roomAssembly, control.roomAssembly)
  const bay = r.bayTrial!
  assert.equal(bay.state, 'trial-geometry-only')
  assert.deepEqual(bay.selected!.sourceFaceXZMm, [2651.5, 151.5, 2998.5, 880])
  assert.deepEqual(bay.selected!.sizeMm, [343, 726.5, 12])
  assert.equal(bay.claims.physicalEvidence, false)
  assert.equal(bay.claims.capacity, 'unqualified')
  assert.ok(bay.checks!.minimumAxialFloatMm > 0)
  assert.ok(bay.checks!.faceDepthReserveMm > .1)
  assert.ok(r.bayTrialSvg?.includes(bay.source.digest))
})

test('source opening and module edits recompute the bay without carrying an old indexed face or physical receipt', async () => {
  const baseline = await pending
  const [moved, wider] = await Promise.all([
    run({ opening: { id: 'GROUND/south-window-0', hostId: 'GROUND/outer-south', occupiedCentreMm: 2120 },
      wallBayTrial: { ...reference, previousEvidenceDigest: baseline.bayTrial!.source.digest } }),
    run({ wallPanelWidthMm: 450 }),
  ])
  assert.equal(moved.bayTrial!.selected!.trialFaceXZMm[0], baseline.bayTrial!.selected!.trialFaceXZMm[0] + 20)
  assert.notEqual(moved.bayTrial!.source.digest, baseline.bayTrial!.source.digest)
  assert.equal(moved.bayTrial!.checks!.physicalEvidenceInvalidated, true)
  assert.deepEqual(moved.kit.floor, baseline.kit.floor)
  assert.deepEqual(moved.roomAssembly.walls.find(w => w.id === 'west'), baseline.roomAssembly.walls.find(w => w.id === 'west'))
  // The 700 mm pier still subdivides into two equal columns at both 420/450.
  // A width edit must change the assembly binding even when this bay is equal.
  assert.deepEqual(wider.bayTrial!.selected!.sizeMm, baseline.bayTrial!.selected!.sizeMm)
  assert.notEqual(wider.bayTrial!.source.assemblyInputDigest, baseline.bayTrial!.source.assemblyInputDigest)
  assert.deepEqual(wider.kit.floor, baseline.kit.floor)
})

test('bad grips, slots, thickness and references produce explicit rejected or withheld evidence', async () => {
  const cases = await Promise.all([
    ...[{ fingerThicknessMm: 40 }, { sideSlotWidthMm: 5.1 }, { thicknessMm: 14 },
      { landWidthMm: 0 }, { landFrontFromCoreMm: 0 }, { thicknessMm: 0 }, { sleeveLengthMm: 0 }, { landRearFromCoreMm: 21 }, { landRearFromCoreMm: 19 }, { landThicknessMm: 0 }].map(change =>
      run({ wallBayTrial: { ...reference, parameters: { ...reference.parameters, ...change } } })),
    run({ wallBayTrial: { ...reference, openingId: 'MISSING' } }),
  ])
  for (const result of cases.slice(0, -1)) {
    assert.equal(result.bayTrial!.state, 'geometry-rejected')
    assert.ok(result.bayTrial!.diagnostics.length)
    assert.equal(result.bayTrial!.claims.physicalEvidence, false)
  }
  assert.equal(cases.at(-1)!.bayTrial!.state, 'source-withheld')
  assert.equal(cases.at(-1)!.bayTrialSvg, null)
})

test('saved engineering document and ordinary CLI retain optional serialisable trial parameters', async () => {
  const refreshed = await readEngineeringDocument(saved.design)
  const document = { ...refreshed, stages: { studyRoomKit: { pitchMm: 300, wearingFace: 'oak', wallBayTrial: reference } } }
  const result = await compileEngineeringDocument(JSON.parse(JSON.stringify(document)))
  assert.equal(result.engineering.studyRoomKit!.bayTrial!.request.parameters.sleeveLengthMm, 12.8)
  const cli = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(document), encoding: 'utf8', maxBuffer: 60 * 1024 * 1024 }))
  assert.equal(cli.engineering.studyRoomKit.bayTrial.source.digest, result.engineering.studyRoomKit!.bayTrial!.source.digest)
  assert.equal(cli.engineering.studyRoomKit.bayTrial.claims.physicalEvidence, false)
})


test('a changed or missing audited method withdraws prior bay evidence', async () => {
  const baseline = await pending
  const method = baseline.bayTrial!.source.methodGitBlob
  assert.ok(method)
  assert.match(method, /^[a-f0-9]{40}$/)
  const changed = compileStudyBayTrial(baseline.kit, baseline.roomAssembly,
    { ...reference, previousEvidenceDigest: baseline.bayTrial!.source.digest }, '0'.repeat(40))
  assert.notEqual(changed.source.digest, baseline.bayTrial!.source.digest)
  assert.equal(changed.checks!.physicalEvidenceInvalidated, true)
  assert.equal(changed.claims.physicalEvidence, false)
  const missing = compileStudyBayTrial(baseline.kit, baseline.roomAssembly, reference, undefined)
  assert.equal(missing.state, 'source-withheld')
  assert.equal(missing.diagnostics[0].code, 'IAS_BAY_METHOD_IDENTITY_UNAVAILABLE')
})

test('each adverse tolerance or access boundary rejects through the same owning bay method', async () => {
  const baseline = await pending
  const plausible = await run({ opening: { id: 'GROUND/south-window-0', hostId: 'GROUND/outer-south', occupiedCentreMm: 2120 } })
  const method = baseline.bayTrial!.source.methodGitBlob
  assert.ok(method)
  assert.equal(baseline.bayTrial!.state, 'trial-geometry-only')
  assert.equal(plausible.bayTrial!.state, 'trial-geometry-only')
  const cases = [
    [{ padThicknessMm: 7 }, 'IAS_BAY_PAD_BACKING_CLASH'],
    [{ faceBottomCutMm: 0 }, 'IAS_BAY_LAND_SKIRT_CLASH'],
    [{ widthStrain: .1 }, 'IAS_BAY_MOVEMENT_CONFLICT'],
    [{ sideSlotHeightMm: 5.1 }, 'IAS_BAY_MOVEMENT_CONFLICT'],
    [{ longitudinalGrowthMm: 10 }, 'IAS_BAY_MOVEMENT_CONFLICT'],
    [{ sleeveLengthMm: 12 }, 'IAS_BAY_SLEEVE_CLAMPS_FACE'],
    [{ maximumBowMm: 1 }, 'IAS_BAY_DEPTH_EXCEEDED'],
    [{ screwLengthMm: 30 }, 'IAS_BAY_THREAD_GEOMETRY_REJECTED'],
    [{ fingerThicknessMm: 40 }, 'IAS_BAY_GRIP_INACCESSIBLE'],
    [{ landRearFromCoreMm: 19 }, 'IAS_BAY_INSUFFICIENT_LAND_CONTACT'],
    [{ frontStandoffMm: 0 }, 'IAS_BAY_TOOL_BODY_OR_REACH_CLASH'],
    [{ maximumReachMm: 100 }, 'IAS_BAY_TOOL_BODY_OR_REACH_CLASH'],
    [{ landWidthMm: 0 }, 'IAS_BAY_DIMENSIONS_OUTSIDE_DOMAIN'],
  ] as const
  for (const [change, code] of cases) {
    const adverse = compileStudyBayTrial(baseline.kit, baseline.roomAssembly,
      { ...reference, parameters: { ...reference.parameters, ...change } }, method)
    assert.equal(adverse.state, 'geometry-rejected', JSON.stringify(change))
    assert.ok(adverse.diagnostics.some(d => d.code === code), code)
    assert.equal(adverse.claims.physicalEvidence, false)
    const changedRoom = compileStudyBayTrial(plausible.kit, plausible.roomAssembly,
      { ...reference, parameters: { ...reference.parameters, ...change } }, method)
    assert.equal(changedRoom.state, 'geometry-rejected', JSON.stringify(change))
    assert.ok(changedRoom.diagnostics.some(d => d.code === code), code)
  }
})
