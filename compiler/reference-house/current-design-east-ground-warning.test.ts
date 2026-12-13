import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { readEastGroundWarningSource } from './current-design/east-ground-receiving.js'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { compileEngineeringDocument, readSteelPrecastDocument } from './current-design/engineering-document.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'

test('the saved east ground warning stage draws and diagnoses the same changed boundary', async () => {
  const design = readGeorgianDesignSnapshot()
  const compile = prepareCurrentDesignCompile(design)
  const document = readSteelPrecastDocument(design)
  const { receiving } = await compile.readEastGroundReceivingCase()
  const { sourceDigest } = readEastGroundWarningSource(resolveCurrentDesign(design))
  const nativeReceiving = await compile.eastGroundReceiving(receiving)
  const replay = (configuration: string, chamberWaterZMm: number | null, downstreamWaterZMm: number | null) => ({
    ...document, stages: { eastGroundReceiving: {
      farEndWaterLevelMm: receiving.farEndWaterLevelMm,
      containment: { ...receiving.containment, warning: { configuration, chamberWaterZMm, downstreamWaterZMm, sourceDigest } },
    } },
  })
  const retained = await compileEngineeringDocument(replay('retained', null, null))
  const retainedWarning = retained.engineering.eastGroundReceiving!.warning!
  assert.equal(retainedWarning.status, 'rejected')
  assert.equal(retainedWarning.candidate, null)
  assert.equal(retainedWarning.hydraulics, null)
  assert.equal(retainedWarning.warningBeforeHarm, 'withheld')
  assert.ok(retainedWarning.diagnostics.some(row => row.code === 'EAST_WARNING_RETAINED_NO_WITNESS'))

  const alternativeDocument = replay('flush-independent-break', -1663, -1800)
  const stale = structuredClone(alternativeDocument)
  stale.stages.eastGroundReceiving.containment.warning.sourceDigest = '0'.repeat(64)
  await assert.rejects(compileEngineeringDocument(stale), /Stale east ground warning source binding/)
  const alternative = await compileEngineeringDocument(alternativeDocument)
  const warning = alternative.engineering.eastGroundReceiving!.warning!
  assert.equal(warning.status, 'withheld')
  assert.equal(warning.source.sourceDigest, sourceDigest)
  const receivingSource = alternative.engineering.eastGroundReceiving!
  assert.equal(warning.source.inputs[receivingSource.method.sourcePath], receivingSource.method.gitBlob)
  for (const [path, blob] of Object.entries(receivingSource.source.inputs)) assert.equal(warning.source.inputs[path], blob)
  assert.equal(warning.hydraulics?.status, 'within-declared-screen')
  assert.equal(warning.observation.qualifiedFirstHarmZMm, null)
  assert.equal(warning.warningBeforeHarm, 'withheld')
  assert.equal(warning.candidate?.outletCrestZMm, warning.candidate?.reach.endBedZMm)
  assert.equal(warning.candidate?.outletXMm, warning.candidate!.chamberPlanMm[0] + warning.candidate!.chamberPlanMm[2])

  const failing = await compileEngineeringDocument(replay('flush-independent-break', -1633, -1800))
  const rejected = failing.engineering.eastGroundReceiving!.warning!
  assert.equal(rejected.status, 'rejected')
  assert.equal(rejected.warningBeforeHarm, 'withheld')
  assert.ok(rejected.diagnostics.some(row => row.code === 'reach-stage-too-high'))
  assert.ok(failing.coordinationDiagnostics.some(row => row.code === 'reach-stage-too-high'))
  assert.deepEqual(retained.plans, alternative.plans)
  assert.deepEqual(alternative.plans, failing.plans)
  for (const bundle of [retained, alternative, failing]) {
    const receivingResult = bundle.engineering.eastGroundReceiving!
    for (const key of ['schedule', 'containment', 'source', 'drawing', 'planDrawing'] as const) {
      assert.deepEqual(receivingResult[key], nativeReceiving[key])
    }
  }
  assert.notEqual(warning.source.caseDigest, rejected.source.caseDigest)
  assert.notEqual(alternative.manifest.find(row => row.stage === 'eastGroundReceiving')?.resultDigest,
    failing.manifest.find(row => row.stage === 'eastGroundReceiving')?.resultDigest)
  const planStatus = rejected.warningPlanDrawing.primitives.find(row => row.id === 'trial-chamber-status')
  const sectionStage = rejected.warningSectionDrawing.primitives.find(row => row.id === 'chamber-limits')
  assert.equal(planStatus?.metadata?.status, 'rejected')
  assert.equal(sectionStage?.metadata?.stageZMm, -1633)
  assert.notDeepEqual(rejected.warningPlanDrawing, warning.warningPlanDrawing)
  assert.notDeepEqual(rejected.warningSectionDrawing, warning.warningSectionDrawing)
  for (const drawing of [warning.warningPlanDrawing, warning.warningSectionDrawing]) {
    assert.equal(drawing.primitives.find(row => row.id === 'title')?.metadata?.caseDigest, warning.source.caseDigest)
  }

  const roof = await compile.readRoofPitchCase()
  const alteredRoof = await compileEngineeringDocument({ ...alternativeDocument, stages: {
    ...alternativeDocument.stages, roofPitch: { pitchDeg: roof.roof.pitchDeg + 1 },
  } })
  const withheld = alteredRoof.manifest.find(row => row.stage === 'eastGroundReceiving')?.applicability
  assert.equal(withheld?.state, 'withheld-for-stage-change')
  assert.equal(withheld?.controllingStage, 'roofPitch')
  assert.equal(alteredRoof.engineering.eastGroundReceiving?.warning?.source.applicability, 'occupied-source-comparison-only')

  const cli = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
    { input: JSON.stringify(alternativeDocument), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  assert.equal(cli.status, 0, cli.stderr)
  assert.deepEqual(JSON.parse(cli.stdout).engineering.eastGroundReceiving.warning, JSON.parse(JSON.stringify(warning)))
})

test('archived and flush edge chambers retain distinct strict lower bounds, and terminal loss is a separate failure', async () => {
  const design = readGeorgianDesignSnapshot()
  const compile = prepareCurrentDesignCompile(design)
  const { sourceDigest } = readEastGroundWarningSource(resolveCurrentDesign(design))
  const { receiving } = await compile.readEastGroundReceivingCase()
  const trialContainment = (configuration: string, chamberWaterZMm: number, downstreamWaterZMm: number | null) =>
    ({ ...receiving.containment, warning: { configuration, chamberWaterZMm, downstreamWaterZMm, sourceDigest } })
  const trial = (configuration: string, chamberWaterZMm: number, downstreamWaterZMm: number | null) =>
    compile.eastGroundReceiving({ ...receiving, containment: trialContainment(configuration, chamberWaterZMm, downstreamWaterZMm) })
  const archived = (await trial('archived-raised-break', -1640, -1800)).warning!
  assert.ok(Math.abs(archived.hydraulics!.minimumChamberStageExclusiveZMm + 1658.69076) < 0.001)
  assert.ok(Math.abs(archived.hydraulics!.maximumChamberStageExclusiveZMm! + 1633.06673) < 0.001)
  assert.ok((await trial('archived-raised-break', -1633, -1800)).warning!.diagnostics.some(row => row.code === 'reach-stage-too-high'))
  assert.ok((await trial('archived-raised-break', -1663, -1800)).warning!.diagnostics.some(row => row.code === 'outlet-stage-too-low'))
  const flush = (await trial('flush-independent-break', -1663, -1800)).warning!
  assert.equal(flush.hydraulics?.status, 'within-declared-screen')
  assert.equal(flush.hydraulics?.minimumChamberStageExclusiveZMm, archived.hydraulics!.minimumChamberStageExclusiveZMm - 35)
  const changedOrdinary = await compile.eastGroundReceiving({ ...receiving, farEndWaterLevelMm: receiving.farEndWaterLevelMm - 20,
    containment: trialContainment('flush-independent-break', -1663, -1800),
  })
  assert.deepEqual(changedOrdinary.warning?.hydraulics, flush.hydraulics)
  const terminalLoss = (await trial('flush-independent-break', -1663, -1760)).warning!
  assert.deepEqual(terminalLoss.hydraulics?.failures, ['terminal-tailwater-submerges-outlet'])
  const rim = (await trial('flush-independent-break', flush.candidate!.chamberRimZMm, -1800)).warning!
  assert.equal(rim.chamberRimReserveMm, 0)
  assert.ok(rim.diagnostics.some(row => row.code === 'EAST_WARNING_CHAMBER_RIM_REACHED'))
  const unknown = (await trial('flush-independent-break', -1663, null)).warning!
  assert.equal(unknown.hydraulics?.status, 'withheld-missing-stage')
  assert.equal(unknown.warningBeforeHarm, 'withheld')

  const containment = trialContainment('flush-independent-break', -1663, -1800)
  await assert.rejects(compile.eastGroundReceiving({ ...receiving,
    containment: { ...containment, warning: { ...containment.warning, provenIndependent: true } },
  }), /two explicit nullable water levels/)
  await assert.rejects(compile.eastGroundReceiving({ ...receiving, warning: containment.warning }),
    /Expected a versioned east ground receiving case/)
})
