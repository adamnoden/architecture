import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { compileEngineeringDocument, readEngineeringDocument } from './current-design/engineering-document.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'

async function reference() {
  const design = readGeorgianDesignSnapshot(), compile = prepareCurrentDesignCompile(design)
  const document = await readEngineeringDocument(design)
  const { receiving } = await compile.readEastGroundReceivingCase()
  const baseline = await compile.eastGroundReceiving(receiving)
  return { compile, document, receiving, baseline }
}

function geometryCase(r: Awaited<ReturnType<typeof reference>>, additionalAllowanceMm: number, reserveMm: number) {
  return { farEndWaterLevelMm: r.receiving.farEndWaterLevelMm,
    containment: { additionalAllowanceMm, nonSpillCrestZMm: Object.fromEntries(r.baseline.containment.boundaries.map(row =>
      [row.id, row.faultWaterZMm + additionalAllowanceMm + reserveMm])) } }
}

test('the saved receiving stage distinguishes native geometry, declared comparison and actual admission', async () => {
  const r = await reference()
  const settings = { farEndWaterLevelMm: r.receiving.farEndWaterLevelMm, containment: r.receiving.containment }
  const document = { ...r.document, stages: { eastGroundReceiving: settings } }
  const baseline = await compileEngineeringDocument(document)
  const a = baseline.engineering.eastGroundReceiving!
  assert.deepEqual(a.schedule, r.baseline.schedule)
  assert.equal(a.status, 'within-receiving-sensitivity')
  assert.equal(a.containment.status, 'withheld-unknown-level-or-allowance')
  assert.equal(a.comparisonStatus, 'withheld')
  assert.equal(a.wholeRouteAdmission, 'withheld')
  assert.ok(a.containment.boundaries.every(row => row.crestZMm === a.schedule.rim && row.reserveMm === null))
  assert.equal(a.containment.qualifiedFirstHarmMm, null)
  assert.equal(a.containment.evidence.directionProved, false)
  assert.ok(a.diagnostics.some(row => row.code === 'WHOLE_ROUTE_AND_NORTH_BOUNDARY_UNCOMPUTED'))

  const plausible = geometryCase(r, 50, 50)
  const editedDocument = { ...document, stages: { eastGroundReceiving: plausible } }
  const after = await compileEngineeringDocument(editedDocument)
  const b = after.engineering.eastGroundReceiving!
  assert.equal(b.containment.status, 'within-declared-geometry-comparison')
  assert.equal(b.comparisonStatus, 'within-declared-comparison')
  assert.equal(b.wholeRouteAdmission, 'withheld')
  assert.ok(b.containment.boundaries.every(row => row.reserveMm === 50))
  assert.deepEqual(b.schedule, a.schedule, 'Authored rim comparison does not alter the native flow model')
  assert.deepEqual(after.plans, baseline.plans)
  assert.notEqual(after.documentIdentity.digest, baseline.documentIdentity.digest)
  assert.notEqual(after.manifest.find(row => row.stage === 'eastGroundReceiving')!.resultDigest,
    baseline.manifest.find(row => row.stage === 'eastGroundReceiving')!.resultDigest)
  assert.ok(b.diagnostics.some(row => row.code === 'DIRECTED_SPILL_ADMISSION_WITHHELD'))
  for (const row of b.containment.boundaries) {
    const section = b.drawing.primitives.find(item => item.id === `non-spill-${row.id}`)
    const plan = b.planDrawing.primitives.find(item => item.id === `non-spill-${row.id}`)
    assert.equal(section?.metadata?.crestZMm, row.crestZMm)
    assert.equal(plan?.metadata?.crestZMm, row.crestZMm)
  }
  const low = b.planDrawing.primitives.find(row => row.id === 'normal-low-mouth')
  const high = b.planDrawing.primitives.find(row => row.id === 'blocked-low-mouth-high-crest')
  assert.equal(low?.metadata?.clearWidthMm, b.schedule.low[1] - b.schedule.low[0])
  assert.equal(high?.metadata?.clearWidthMm, b.schedule.high[1] - b.schedule.high[0])
  assert.notEqual(high?.metadata?.clearWidthMm, b.containment.firstEscape.sourceNominatedFullWidthSpillEdge[1][1]
    - b.containment.firstEscape.sourceNominatedFullWidthSpillEdge[0][1])

  const rejected = await compileEngineeringDocument({ ...document, stages: { eastGroundReceiving: {
    ...plausible, containment: { ...plausible.containment,
      nonSpillCrestZMm: Object.fromEntries(b.containment.boundaries.map(row => [row.id, b.containment.firstEscape.highCrestZMm])) } } } })
  const c = rejected.engineering.eastGroundReceiving!
  assert.equal(c.containment.status, 'rejected-non-spill-boundary')
  assert.equal(c.comparisonStatus, 'rejected')
  assert.equal(c.wholeRouteAdmission, 'withheld')
  assert.ok(c.containment.boundaries.every(row => row.overtoppingDepthAtDeclaredFaultMm! > 0))
  assert.equal(c.status, a.status, 'Hydraulic sensitivity and rejected side escape are separate findings')
  assert.equal(c.containment.evidence.siteAccepted, false)
  const cli = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(editedDocument), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  assert.equal(cli.status, 0, cli.stderr)
  assert.deepEqual(JSON.parse(cli.stdout).engineering.eastGroundReceiving, JSON.parse(JSON.stringify(b)))
})

test('legacy requests retain the native comparison and missing, stale or invented authority fails closed', async () => {
  const r = await reference()
  const { containment: _containment, ...legacy } = r.receiving
  assert.deepEqual((await r.compile.eastGroundReceiving(legacy)).schedule, r.baseline.schedule)
  const plausible = geometryCase(r, 50, 50), [missing] = r.baseline.containment.boundaries
  const crests = { ...plausible.containment.nonSpillCrestZMm }
  delete crests[missing.id]
  await assert.rejects(r.compile.eastGroundReceiving({ ...r.receiving,
    containment: { ...plausible.containment, nonSpillCrestZMm: crests } }), /every exact source boundary ID/)
  await assert.rejects(r.compile.eastGroundReceiving({ ...r.receiving,
    containment: { ...plausible.containment, directionProved: true } }), /only source-keyed/)
  await assert.rejects(r.compile.eastGroundReceiving({ ...r.receiving, bindingDigest: 'stale' }), /Stale east ground/)
  await assert.rejects(r.compile.eastGroundReceiving({ ...r.receiving, farEndWaterLevelMm: r.receiving.farEndWaterLevelMm + 1 }), /exceeds the bound/)
  await assert.rejects(compileEngineeringDocument({ ...r.document,
    bindings: { ...r.document.bindings, implementations: {} }, stages: { eastGroundReceiving: plausible } }), /Stale engineering source/)
  await assert.rejects(compileEngineeringDocument({ ...r.document,
    stages: { eastGroundReceiving: { farEndWaterLevelMm: plausible.farEndWaterLevelMm } } }), /complete source-keyed/)
  const changed = structuredClone(r.document.design)
  const opening = changed.storeys.GROUND.openings[0] as { widthMm: number }
  opening.widthMm -= 1
  await assert.rejects(compileEngineeringDocument({ ...r.document, design: changed,
    stages: { eastGroundReceiving: plausible } }), /differs from the current Georgian layout/)
})

test('roof and ground-level edits withhold wider receiving applicability while retaining the source-only local replay', async () => {
  const r = await reference(), receiving = geometryCase(r, 50, 50)
  const roof = await r.compile.readRoofPitchCase()
  const afterRoof = await compileEngineeringDocument({ ...r.document,
    stages: { eastGroundReceiving: receiving, roofPitch: { pitchDeg: roof.roof.pitchDeg + 1 } } })
  assert.equal(afterRoof.manifest.find(row => row.stage === 'eastGroundReceiving')?.applicability?.controllingStage, 'roofPitch')
  const { ground } = await r.compile.readGroundSectionCase()
  const afterGround = await compileEngineeringDocument({ ...r.document, stages: { eastGroundReceiving: receiving,
    groundSection: { caseId: ground.caseId, settings: { ...ground.settings, serviceZoneMm: Number(ground.settings.serviceZoneMm) + 20 } } } })
  assert.equal(afterGround.manifest.find(row => row.stage === 'eastGroundReceiving')?.applicability?.controllingStage, 'groundSection')
  assert.deepEqual(afterGround.engineering.eastGroundReceiving!.schedule, afterRoof.engineering.eastGroundReceiving!.schedule)
})

