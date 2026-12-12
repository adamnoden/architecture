import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { admitObservationChoice, evaluateEastGroundObservation, observationGeometry, type ObservationSource, type ObservationChoice } from './current-design/east-ground-observation.js'
import { compileEngineeringDocument, readEngineeringDocument } from './current-design/engineering-document.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'

const source = () => JSON.parse(readFileSync(new URL('../../project/rwt/studies/east-ground-observation.json', import.meta.url), 'utf8')) as ObservationSource

test('continuous sight fan and occupied approach reject a hidden target, opaque guard, intervening bar and missing floor', () => {
  const s = source(), choice = { caseId: s.candidate.id }
  const g = observationGeometry(s, choice, -1300, -1600)
  const run = (geometry = g, edit: ObservationChoice = choice) => evaluateEastGroundObservation(geometry, edit)
  const a = run()
  assert.equal(a.optical.status, 'within-declared-optical-comparison')
  assert.equal(a.approach.status, 'within-declared-occupied-volume-comparison')
  if (s.candidate.target.crossSectionClearY) {
    assert.deepEqual(g.targetSegmentXYZMm?.map(p => p[1]), s.candidate.continuationProfile.clearY)
    assert.equal(a.optical.rays.length, 16, 'Both lip ends participate in the continuous visibility envelope')
  }
  assert.equal(a.warning.actualFirstHarm, null)
  assert.equal(a.warning.observationBeforeHarmProved, false)
  assert.equal(a.warning.declaredLocalNormalWaterComparison.nominalSeparationMm, 85)
  assert.equal(a.warning.declaredLocalNormalWaterComparison.reserveMm, 75)
  assert.equal(run({ ...g, normalTargetWaterMaximumZMm: -1525 }).warning.declaredLocalNormalWaterComparison.status,
    'rejected-target-wet-at-declared-local-water')
  if (s.candidate.endpointEnergyComparison) {
    assert.equal(a.endpointEnergy?.capacityAccepted, false)
    assert.ok(a.endpointEnergy?.rows.every(row => Number.isFinite(row.endpointScreenHeadMarginMm)))
    const e = s.candidate.endpointEnergyComparison.inputs
    assert.equal(a.endpointEnergy?.rows.length, (e.comparisonWidths ?? [e.clearWidth]).length * e.flowLps.length)
    assert.deepEqual([...new Set(a.endpointEnergy?.rows.map(row => row.clearWidthMm))], e.comparisonWidths ?? [e.clearWidth])
  } else assert.equal(a.endpointEnergy, null)
  const missing = run(observationGeometry(s, { caseId: s.current.id }, -1300, -1600), { caseId: s.current.id })
  assert.equal(missing.geometry.continuationProfile, null)
  assert.equal(missing.geometry.settledBoundary, null)
  assert.equal(missing.endpointEnergy, null)
  assert.equal(missing.warning.declaredLocalNormalWaterComparison.maximumWaterZMm, null)
  const depressed = s.rejectedComparisons?.find(c => c.id === 'exposed-guarded-apron')
  assert.ok(depressed)
  const old = run(observationGeometry(s, { caseId: depressed.id }, -1300, -1600), { caseId: depressed.id })
  assert.equal(old.warning.normalDiscrimination.status, 'rejected-permitted-boundary-water-can-wet-target')
  const mismatched = structuredClone(s)
  if (mismatched.candidate.endpointEnergyComparison) {
    Object.assign(mismatched.candidate.endpointEnergyComparison.inputs, { endBedZ: -1800 })
  }
  if (mismatched.candidate.endpointEnergyComparison) {
    assert.throws(() => observationGeometry(mismatched, choice, -1300, -1600, [3.60375, 4.43895]), /must match this profile/)
  }
  assert.equal(run(g, { ...choice, opaqueGuard: true }).optical.status, 'rejected-occluded')
  const f = g.observerFeetXYZMm!, t = g.targetXYZMm!, guardY = s.candidate.guard.planeY
  const guardX = f[0] + (t[0] - f[0]) * (guardY - f[1]) / (t[1] - f[1])
  const centralBar = { id: 'adverse-centre-bar', boxXYZSizeMm: [guardX - 8, guardY - 10, 100, 16, 20, 975] as const }
  const bar = run({ ...g, solids: [...g.solids, centralBar] })
  assert.ok(bar.optical.obstructionIds.includes(centralBar.id), 'A solid between corner rays must still reject the continuous fan')
  assert.equal(run({ ...g, floorPatches: g.floorPatches.filter(p => p.id !== 'RWT-RETURN-LANDING') }).approach.status, 'rejected-approach')
  assert.equal(run({ ...g, approachPathXYZMm: g.approachPathXYZMm.slice(0, -1) }).approach.status, 'rejected-approach', 'The swept route must actually arrive at the observer')
  const hiddenChoice = { ...choice, targetXMm: 16000 }
  const hidden = run(observationGeometry(s, hiddenChoice, -1300, -1600), hiddenChoice)
  assert.equal(hidden.geometry.sectionXMm, 16000)
  assert.equal(hidden.optical.status, 'rejected-occluded')
  assert.equal(run({ ...g, eyePlanToleranceMm: 100 }).optical.status, 'rejected-occluded')
  const earlyHarm = run(g, { ...choice, hypotheticalFirstHarmZMm: -1325 })
  assert.equal(earlyHarm.warning.hypotheticalThreshold?.status, 'rejected-hypothetical-harm-before-warning')
  assert.equal(earlyHarm.warning.actualFirstHarm, null)
  assert.throws(() => admitObservationChoice({ ...choice, actualFirstHarm: -1200 }), /actual harm cannot be supplied/)
})

test('ordinary RWT bundle replays current, raised alternative and hidden failure without awarding warning before harm', async () => {
  const design = readGeorgianDesignSnapshot(), compile = prepareCurrentDesignCompile(design)
  const document = await readEngineeringDocument(design)
  const { receiving } = await compile.readEastGroundReceivingCase()
  const settings = { farEndWaterLevelMm: receiving.farEndWaterLevelMm, containment: receiving.containment }
  for (const path of ['compiler/reference-house/current-design/east-ground-observation.ts', 'project/rwt/studies/receiving-observation-drawings.mjs']) {
    assert.match(document.bindings.implementations[path]!, /^[a-f0-9]{40}$/)
    await assert.rejects(compileEngineeringDocument({ ...document,
      bindings: { ...document.bindings, implementations: { ...document.bindings.implementations, [path]: 'stale-method' } },
      stages: { eastGroundReceiving: { ...settings, observation: { caseId: source().candidate.id } } } }), /Stale engineering source/)
  }
  const s = source(), run = (observation: unknown) => compileEngineeringDocument({ ...document, stages: { eastGroundReceiving: { ...settings, observation } } })
  const current = await run({ caseId: s.current.id })
  const after = await run({ caseId: s.candidate.id })
  const failed = await run({ caseId: s.candidate.id, opaqueGuard: true, hypotheticalFirstHarmZMm: -1325 })
  const [a, b, c] = [current, after, failed].map(r => r.engineering.eastGroundReceiving!)
  assert.equal(a.observation.optical.status, 'withheld-missing-target-observer-or-guard')
  assert.equal(b.observation.optical.status, 'within-declared-optical-comparison')
  assert.equal(c.observation.optical.status, 'rejected-occluded')
  assert.equal(c.observation.warning.hypotheticalThreshold?.status, 'rejected-hypothetical-harm-before-warning')
  assert.deepEqual(a.schedule, b.schedule, 'An observation edit does not silently change the existing native hydraulic model')
  assert.deepEqual(after.plans, current.plans)
  for (const r of [a, b, c]) {
    assert.equal(r.wholeRouteAdmission, 'withheld')
    assert.equal(r.observation.warning.actualFirstHarm, null)
    assert.equal(r.observation.warning.localWaterLevelZMm, null)
    assert.equal(r.observation.warning.observationBeforeHarmProved, false)
    for (const scene of [r.observationDrawing, r.observationPlanDrawing, r.failureLongitudinalDrawing]) {
      const ids = scene.primitives.map(p => p.id)
      assert.equal(new Set(ids).size, ids.length, 'Each scene primitive must retain an unambiguous inspection identity')
    }
  }
  assert.notEqual(a.source.caseDigest, b.source.caseDigest)
  assert.notEqual(after.documentIdentity.digest, failed.documentIdentity.digest)
  const cliDocument = { ...document, stages: { eastGroundReceiving: { ...settings, observation: { caseId: s.candidate.id } } } }
  const cli = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(cliDocument), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  assert.equal(cli.status, 0, cli.stderr)
  assert.deepEqual(JSON.parse(cli.stdout).engineering.eastGroundReceiving.observation, JSON.parse(JSON.stringify(b.observation)))
})
