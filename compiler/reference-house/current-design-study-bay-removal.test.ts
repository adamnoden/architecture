import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { compileStudyBayTrial, readStudyBayTrialReferenceCase } from './current-design/assemblies/study-bay-trial.js'
import { compileStudyBayRemoval, studyBayDPullComparison } from './study-bay-removal.js'

const saved = JSON.parse(readFileSync(new URL('../../project/ccr/studies/working-house-comparison.json', import.meta.url), 'utf8'))
const method = readFileSync(new URL('./study-bay-removal.ts', import.meta.url))
const methodGitBlob = createHash('sha1').update(`blob ${method.length}\0`).update(method).digest('hex')
const original = readStudyBayTrialReferenceCase()
const documentedGripChallenge = {
  ...original, parameters: { ...original.parameters, fingerThicknessMm: studyBayDPullComparison.parameters.fingerThicknessMm },
}
const deeperPullComparison = {
  ...documentedGripChallenge,
  parameters: { ...documentedGripChallenge.parameters, ...studyBayDPullComparison.parameters },
}

test('the native Study kit recomputes the removal screen and preserves independent controls', async () => {
  const compile = prepareCurrentDesignCompile(saved.design)
  const run = (change: object) => compile.studyRoomKit({
    schema: 'ias-study-room-kit-case/1', units: 'mm', ...saved.stages.studyRoomKit,
    // The native SW structure, floor and furniture stay in the comparison.
    // Do not rerun the separately owned floor-cassette handling experiment.
    ordinaryHandling: undefined, ...change,
  }, saved.stages.distributedFloor)
  const baseline = await run({ wallBayTrial: documentedGripChallenge })
  const current = compileStudyBayRemoval(baseline, methodGitBlob)
  assert.equal(current.decision, 'retain-fixed-with-independent-g1')
  assert.equal(current.state, 'geometry-rejected')
  assert.equal(current.approach?.state, 'geometry-rejected')
  assert.equal(current.approach?.gripThroatMm, 27)
  assert.equal(current.approach?.requiredGripMm, 40)
  assert.equal(current.approach?.toolSweepsXyzMm.length, 5)
  assert.equal(current.approach?.handClearanceVerified, false)
  assert.ok(Math.abs(current.withdrawal!.installedToeContactMm - 5.45) < 1e-8)
  assert.ok(Math.abs(current.withdrawal!.adverseToeContactAtHalfMillimetreMm - 4.95) < 1e-8)
  assert.ok(Math.abs(current.withdrawal!.forwardBearingReserveMm - .45) < 1e-8)
  assert.equal(current.withdrawal?.adverseToeContactAtFullDrawMm, 0)
  assert.ok(current.diagnostics.some(issue => issue.code === 'IAS_BAY_REMOVAL_TOE_BEARING_LOST'))
  assert.deepEqual(baseline.bayTrial?.comparison?.mappedServiceAperturesBehindFace, [])
  assert.equal(current.claims.loadedHandling, false)

  const opening = baseline.kit.opening
  const move = (distanceMm: number) => run({
    opening: { id: opening.id, hostId: opening.hostId, occupiedCentreMm: opening.occupiedCentreMm + distanceMm },
    wallBayTrial: { ...deeperPullComparison, previousEvidenceDigest: baseline.bayTrial!.source.digest },
  })
  const shifted = await move(20)
  const alternate = compileStudyBayRemoval(shifted, methodGitBlob)
  assert.equal(shifted.bayTrial?.selected?.sizeMm[0], 333)
  assert.equal(alternate.approach?.state, 'geometry-screen-only')
  assert.equal(alternate.approach?.gripThroatMm, 44)
  assert.equal(alternate.withdrawal?.collisionState, 'geometry-screen-only')
  assert.equal(alternate.withdrawal?.sweptPanelAndPullsXyzMm?.[4],
    alternate.withdrawal!.sweptPanelXyzMm[4] + 60)
  assert.equal(alternate.withdrawal?.occupiedClashes.length, 0)
  assert.equal(alternate.withdrawal?.retainedOpeningClashes.length, 0)
  assert.equal(alternate.withdrawal?.sweptPanelXyzMm[4], current.withdrawal?.sweptPanelXyzMm[4])
  assert.notDeepEqual(alternate.withdrawal?.sweptPanelXyzMm, current.withdrawal?.sweptPanelXyzMm)
  assert.notDeepEqual(alternate.approach?.toolSweepsXyzMm, current.approach?.toolSweepsXyzMm)
  assert.notEqual(alternate.source.digest, current.source.digest)
  assert.equal(alternate.priorTrialEvidenceInvalidated, true)
  assert.equal(alternate.claims.loadedHandling, false)
  assert.equal(shifted.kit.opening.evidence.state, 'stale')
  assert.deepEqual(shifted.kit.grilleKeepOut, baseline.kit.grilleKeepOut)
  assert.deepEqual(shifted.kit.floor, baseline.kit.floor)
  assert.deepEqual(shifted.roomAssembly.walls.find(wall => wall.id === 'west'),
    baseline.roomAssembly.walls.find(wall => wall.id === 'west'))

  const blocked = await move(235)
  const failure = compileStudyBayRemoval(blocked, methodGitBlob)
  assert.equal(failure.approach?.gripThroatMm, 44)
  assert.equal(failure.approach?.state, 'geometry-rejected')
  assert.equal(failure.approach?.bodyInsideRoom, false)
  assert.ok(failure.diagnostics.some(issue => issue.code === 'IAS_BAY_REMOVAL_STANCE_BLOCKED'))
  assert.equal(failure.priorTrialEvidenceInvalidated, true)

  const trialInBaseline = (request: typeof original) =>
    compileStudyBayTrial(baseline.kit, baseline.roomAssembly, request, baseline.bayTrial!.source.methodGitBlob!)
  const absentBay = trialInBaseline({ ...original, openingId: 'MISSING' })
  const withheld = compileStudyBayRemoval({ ...baseline, bayTrial: absentBay }, methodGitBlob)
  assert.equal(withheld.state, 'source-withheld')
  assert.equal(withheld.withdrawal, null)
  assert.equal(withheld.diagnostics[0].code, 'IAS_BAY_REMOVAL_SOURCE_UNAVAILABLE')
  assert.equal(compileStudyBayRemoval(baseline, '').diagnostics[0].code, 'IAS_BAY_REMOVAL_METHOD_UNAVAILABLE')
  const outsideBay = trialInBaseline({ ...deeperPullComparison,
    parameters: { ...deeperPullComparison.parameters, pullCentreOffsetMm: 1000 } })
  const outside = compileStudyBayRemoval({ ...baseline, bayTrial: outsideBay }, methodGitBlob)
  assert.ok(outside.diagnostics.some(issue => issue.code === 'IAS_BAY_REMOVAL_PULL_OUTSIDE_FACE'))
  assert.equal(outside.withdrawal?.sweptPanelAndPullsXyzMm, null)
  const coincidentBay = trialInBaseline({ ...deeperPullComparison,
    parameters: { ...deeperPullComparison.parameters, pullCentreOffsetMm: 0 } })
  const coincident = compileStudyBayRemoval({ ...baseline, bayTrial: coincidentBay }, methodGitBlob)
  assert.ok(coincident.diagnostics.some(issue => issue.code === 'IAS_BAY_REMOVAL_PULL_PAIR_CLASH'))
  assert.equal(coincident.approach?.state, 'geometry-rejected')
  const unsupportedToes = trialInBaseline({ ...deeperPullComparison,
    parameters: { ...deeperPullComparison.parameters, minimumLandContactMm: 0, landCentreOffsetMm: 0 } })
  const toeFailure = compileStudyBayRemoval({ ...baseline, bayTrial: unsupportedToes }, methodGitBlob)
  assert.ok(toeFailure.diagnostics.some(issue => issue.code === 'IAS_BAY_REMOVAL_TOE_DOMAIN_UNSUPPORTED'))
  assert.equal(toeFailure.withdrawal?.forwardBearingReserveMm, 0)
})

test('the saved Study plates reproduce from current engineering bindings', () => {
  const generator = fileURLToPath(new URL(
    '../../publication/specimens/drawing-offensive/detail/study-window-bay/study-bay-review-plates.mjs',
    import.meta.url,
  ))
  execFileSync(process.execPath, ['--import', 'tsx', generator, '--check'])
})
