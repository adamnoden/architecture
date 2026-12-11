import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { compileStairRoute } from './current-design/stair-route.js'
import { readLoftRouteComparisons } from '../../project/had/studies/loft-route/source.js'

const documents = readLoftRouteComparisons()
const solve = (document: Awaited<typeof documents>[keyof Awaited<typeof documents>]) =>
  compileStairRoute(document.stages.stairRoute.case)
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 0.001, `${actual} vs ${expected}`)

test('native, supported alternate and lower stair control retain their distinct source geometry', async () => {
  const d = await documents
  const native = solve(d.native), lower = solve(d.north200), primary = solve(d.south50Degree), wider = solve(d.southWider)
  assert.equal(native.loft.fullRoute, 'unsupported-no-authored-loft-stair')
  assert.equal(native.loftOption, null)
  assert.equal(native.headroom.walkingScreen, false)
  assert.equal(lower.headroom.walkingScreen, true)
  const trial = primary.loftOption!.continuity!, alternate = wider.loftOption!.continuity!
  assert.equal(trial.walking.pass, true)
  assert.equal(trial.carrying.pass, true)
  assert.equal(trial.carrying.deposit!.pass, true)
  near(trial.section.minimumWalking.clearanceMm, 2272.198)
  near(trial.carrying.minimum.clearanceMm, 172.466)
  near(trial.carrying.deposit!.minimumCartonReserve.clearanceMm, 255.015)
  assert.deepEqual(trial.carrying.deposit!.finalXYZMm, [2050, 770, 100])
  assert.equal(alternate.walking.pass, true)
  assert.equal(alternate.carrying.pass, true)
  assert.equal(alternate.plan.flightXYWHMm[0][2], 1150)
  assert.notDeepEqual(trial.plan.galleryPointsXYMm, alternate.plan.galleryPointsXYMm)
  assert.notEqual(primary.revisionDigest, wider.revisionDigest)
  for (const result of [primary, wider, solve(d.southRetainedPitch)]) {
    assert.deepEqual(result.headroom, lower.headroom)
    assert.deepEqual(result.plan.aperture, lower.plan.aperture)
    assert.equal(result.evidence.architecturalAdoption, false)
  }
})

test('roof, ceiling packages, deck break, guard opening and swept turn are distinct adverse cases', async () => {
  const d = await documents
  const control = solve(d.south50Degree)
  const noRoof = solve(d.retainedRoofAdverse).loftOption!.continuity!
  const lowRoof = solve(d.carryingRoofAdverse).loftOption!.continuity!
  const opening = solve(d.eastCeilingLipAdverse).loftOption!.continuity!
  const gap = solve(d.deckGapAdverse).loftOption!.continuity!
  assert.equal(noRoof.walking.pass, false)
  assert.equal(lowRoof.walking.pass, true)
  assert.equal(lowRoof.carrying.pass, false)
  assert.equal(opening.walking.pass, false)
  assert.equal(opening.section.minimumWalking.objectId, 'LOFT/stair-aperture')
  assert.equal(opening.section.minimumWalking.clearanceMm, -162)
  assert.equal(gap.walking.pass, false)
  assert.equal(gap.section.minimumWalking.clearanceMm, control.loftOption!.continuity!.section.minimumWalking.clearanceMm)
  const original = d.south50Degree.stages.stairRoute.case
  const lowerLip = compileStairRoute({ ...original, aperture: {
    ...original.aperture, rectanglesXYWHMm: [[417.5, 4082.5, 1100, 4085], [1517.5, 4032.5, 1300, 4135]],
  } })
  assert.ok(lowerLip.diagnostics.some(d => d.code === 'LOFT_LOWER_APERTURE_CONFLICT'))
  const missingGuard = compileStairRoute({ ...original, obstructions: original.obstructions.slice(1) })
  assert.ok(missingGuard.diagnostics.some(d => d.code === 'LOFT_DECK_GUARD_CONFLICT'))
  const yawWitness = control.loftOption!.continuity!.carrying.motions.find(m => m.zone === 'west-quarter-turn')!
  const guard = { id: 'adverse/yaw-fin', role: 'guard', xywhMm: [yawWitness.fromXYMm[0] - 1, yawWitness.fromXYMm[1] + 386, 2, 1],
    bottomMm: 7300, topMm: 7350 } as const
  const blocked = compileStairRoute({ ...original, obstructions: [...original.obstructions, guard] }).loftOption!.continuity!
  assert.equal(blocked.walking.pass, true)
  assert.equal(blocked.carrying.pass, false)
  assert.deepEqual(blocked.carrying.motions.filter(m => m.obstructionIds.includes(guard.id)).map(m => m.zone), ['west-quarter-turn'])
})

test('ordinary bundle CLI replays native, changed plan and real aperture conflict', async () => {
  const d = await documents
  for (const document of [d.native, d.south50Degree, d.southWider, d.eastCeilingLipAdverse]) {
    const expected = solve(document)
    const cli = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'], {
      input: JSON.stringify(document), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    })
    assert.equal(cli.status, 0, cli.stderr)
    const replay = JSON.parse(cli.stdout)
    assert.deepEqual(replay.engineering.stairRoute, JSON.parse(JSON.stringify(expected)))
    assert.equal(replay.candidateViews.revisionDigest, expected.revisionDigest)
    assert.deepEqual(replay.candidateViews.plan.loft, expected.plan.loft)
    assert.deepEqual(replay.candidateViews.section.loft, JSON.parse(JSON.stringify(expected.section)).loft)
    assert.ok(replay.manifest.some((r: { applicability?: { controllingStage: string } }) => r.applicability?.controllingStage === 'stairRoute'))
  }
})
