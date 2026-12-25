import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { constants, cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

// The real saved-document compiler reads authored source bytes. Mutate a
// disposable mirror, never the live project while other workers run checks.
test('east receiving territory and occupied access source edits rebind saved comparison evidence', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url))
  const parent = mkdtempSync(join(tmpdir(), 'rwt-east-territories-'))
  const mirror = join(parent, 'repository')
  try {
    cpSync(root, mirror, { recursive: true, mode: constants.COPYFILE_FICLONE, filter: source => {
      const first = relative(root, source).split(/[\\/]/)[0]
      return !['.git', 'node_modules', '.vitepress'].includes(first)
    } })
    symlinkSync(join(root, 'node_modules'), join(mirror, 'node_modules'), 'dir')
    writeFileSync(join(mirror, '.east-territory-proof.ts'), PROOF)
    const result = spawnSync(process.execPath, ['--import', 'tsx', '.east-territory-proof.ts'], {
      cwd: mirror, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
    })
    assert.equal(result.status, 0, result.stdout + '\n' + result.stderr)
    assert.match(result.stdout, /PASS: saved east receiving territory/)
  } finally {
    rmSync(parent, { recursive: true, force: true })
  }
})

const PROOF = String.raw`import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { sha256SemanticFingerprint } from './compiler/core/identity.js'
import { readGeorgianDesignSnapshot } from './compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from './compiler/reference-house/current-design/compile.js'
import { resolveCurrentDesign } from './compiler/reference-house/current-design/resolve.js'
import { readEastGroundWarningSource } from './compiler/reference-house/current-design/east-ground-receiving.js'
import { compileEngineeringDocument, readSteelPrecastDocument } from './compiler/reference-house/current-design/engineering-document.js'

const design = readGeorgianDesignSnapshot()
const compiler = prepareCurrentDesignCompile(design)
const { receiving } = await compiler.readEastGroundReceivingCase()
const document = readSteelPrecastDocument(design)
const warningSource = () => readEastGroundWarningSource(resolveCurrentDesign(document.design))
const digest = () => warningSource().sourceDigest
const native = await compiler.eastGroundReceiving(receiving)
const save = (sourceDigest = digest(), downstreamWaterZMm = -1800, downstreamFailure = 'none') => ({
  ...document, stages: { eastGroundReceiving: {
    farEndWaterLevelMm: receiving.farEndWaterLevelMm,
    containment: { ...receiving.containment, warning: {
      configuration: 'flush-independent-break', chamberWaterZMm: -1663,
      downstreamWaterZMm, sourceDigest, downstreamFailure, independentTerritories: true,
    } },
  } },
})
const replay = caseDocument => compileEngineeringDocument(JSON.parse(JSON.stringify(caseDocument)))
const warning = bundle => bundle.engineering.eastGroundReceiving.warning
const unrelated = bundle => bundle.manifest.filter(row => row.stage !== 'eastGroundReceiving')
const resultDigest = bundle => bundle.manifest.find(row => row.stage === 'eastGroundReceiving').resultDigest
// Exact held G17 predecessor ticket and sole changed warning-method blob.
const heldMethodBlob = 'b7b2a30fae33ccc3fc1c59870aacb7b8b9922c6d'
const heldWarningDigest = '972f54a58e0d7e56f266de6802f8f909b2c7aa73a0a8e8ba7c444bb22519c938'
const accessMethodPath = 'project/rwt/studies/east-ground-territory-access.mjs'
const currentSource = warningSource()
const methodBytes = readFileSync(accessMethodPath)
const actualMethodBlob = createHash('sha1').update('blob ' + methodBytes.length + '\0').update(methodBytes).digest('hex')
assert.equal(currentSource.inputs[accessMethodPath], actualMethodBlob)
assert.notEqual(actualMethodBlob, heldMethodBlob)
assert.notEqual(currentSource.sourceDigest, heldWarningDigest)
await assert.rejects(replay(save(heldWarningDigest)), /Stale east ground warning source binding/)
// Isolate the method boundary even if other authored sources subsequently change.
const oldMethodOnlyDigest = sha256SemanticFingerprint({
  planDigest: receiving.planDigest, bindingDigest: receiving.bindingDigest,
  inputs: { ...currentSource.inputs, [accessMethodPath]: heldMethodBlob },
})
assert.notEqual(oldMethodOnlyDigest, currentSource.sourceDigest)
if (oldMethodOnlyDigest !== heldWarningDigest)
  await assert.rejects(replay(save(oldMethodOnlyDigest)), /Stale east ground warning source binding/)
const saved = save()
const control = await replay(saved)
const initial = warning(control)
const retainedEvidence = bundle => {
  assert.deepEqual(unrelated(bundle), unrelated(control))
  const result = bundle.engineering.eastGroundReceiving
  for (const key of ['schedule', 'containment', 'source', 'drawing', 'planDrawing'])
    assert.deepEqual(result[key], native[key])
  assert.equal(warning(bundle).warningBeforeHarm, 'withheld')
  assert.equal(warning(bundle).downstream.warningBeforeHarm, 'withheld')
  assert.equal(warning(bundle).downstream.dryEscape, 'withheld')
}
assert.equal(initial.status, 'withheld')
assert.equal(initial.source.sourceDigest, saved.stages.eastGroundReceiving.containment.warning.sourceDigest)
assert.equal(initial.source.inputs[accessMethodPath], actualMethodBlob)
assert.equal(initial.downstream.planGapMm, 550)
assert.equal(initial.downstream.rejectedSensitivity.dividerReserveMm, -1)
assert.equal(initial.downstream.rejectedSensitivity.highFreeDischargeReserveMm, -21)
assert.equal(initial.downstream.independence, 'withheld')
retainedEvidence(control)

const stageFailure = await replay(save(digest(), -1760))
assert.equal(warning(stageFailure).source.sourceDigest, initial.source.sourceDigest)
assert.notEqual(warning(stageFailure).source.caseDigest, initial.source.caseDigest)
assert.notEqual(resultDigest(stageFailure), resultDigest(control))
assert.ok(warning(stageFailure).hydraulics.failures.includes('terminal-tailwater-submerges-outlet'))
assert.equal(warning(stageFailure).territoryComparison.status, 'rejected')
assert.equal(warning(stageFailure).status, 'rejected')
retainedEvidence(stageFailure)

const shared = await replay(save(digest(), -1739, 'shared-obstruction'))
assert.equal(warning(shared).status, 'rejected')
assert.ok(warning(shared).downstream.failures.includes('SHARED_DOWNSTREAM_OBSTRUCTION'))
assert.equal(warning(shared).downstream.independence, 'rejected')
assert.equal(warning(shared).downstream.emergencyAvailability, 'rejected')
retainedEvidence(shared)

const accessPath = 'project/rwt/studies/east-ground-territory-access.json'
const territoryPath = 'project/rwt/studies/east-ground-territories.json'
const geometryPath = 'project/rwt/studies/east-ground-warning.json'
const access = bundle => warning(bundle).territoryAccess
const territory = bundle => warning(bundle).territoryComparison
assert.ok(territory(control), 'the saved stage must actually compute the independent receiving comparison')
assert.equal(territory(control).wholeRouteAdmission, 'withheld')
assert.equal(territory(control).comparisonStatus, 'within-declared-local-geometry-and-screens')
assert.equal(territory(control).status, 'withheld')
assert.equal(territory(control).local.mouthGapMm, 550)
assert.equal(territory(control).local.terminalGapMm, 850)
assert.equal(territory(control).local.minimumDryGapMm, 350)
assert.equal(territory(control).hydraulics.high.terminalTailwaterUpperZMm, -1760)
assert.equal(territory(control).hydraulics.low.externalTailwaterUpperExclusiveZMm, -1928)
assert.equal(territory(control).hydraulics.highApron.status, 'within-declared-screen')
assert.equal(territory(control).hydraulics.lowApron.status, 'within-declared-screen')
assert.equal(territory(control).hydraulics.highApron.terminalTailwaterUpperZMm, -1930)
assert.equal(territory(control).hydraulics.lowApron.terminalTailwaterUpperZMm, -2098)
assert.ok(territory(control).hydraulics.shallowApronRejection.high.failures.includes('no-chamber-stage-window'))
assert.ok(territory(control).hydraulics.shallowApronRejection.low.failures.includes('no-chamber-stage-window'))
assert.deepEqual(territory(control).hydraulics.low.profileXZMm, [[16000,-1725],[17400,-1753],[17400,-1893],[20100,-1923]])
assert.ok(Math.abs(territory(control).hydraulics.high.adverseChamberFallReserveMm - 3.333333) < 0.001)
assert.equal(territory(control).survey.status, 'withheld')
assert.equal(territory(control).topology.status, 'withheld')
assert.deepEqual(territory(control).siteAvailability, {high:'zero',low:'zero'})
assert.deepEqual(territory(control).topology.requirements.routeAnchors.high.centreXYZMm, [21300,6075,-1925])
assert.deepEqual(territory(control).topology.requirements.routeAnchors.low.centreXYZMm, [21300,7475,-2093])
assert.deepEqual(territory(control).topology.requirements.routeAnchors.north.centreXYZMm, [5000,16650,null])
const occupiedPortal = territory(control).firstHarm.requirements.actualServicePortal
assert.equal(occupiedPortal.id, 'east-outdoor-water-portal')
assert.equal(occupiedPortal.planeXMm, 12000)
assert.deepEqual(occupiedPortal.finishedYMm, [6300,7500])
assert.equal(occupiedPortal.authoredSillZMm, null)
assert.equal(territory(control).firstHarm.requirements.adverseWitnessMarkUpperZMm, -1695)
assert.equal(territory(control).firstHarm.firstConnected, null)
assert.equal(access(control).status, 'within-declared-comparison')
assert.equal(access(control).warningBeforeHarm, 'withheld')
assert.equal(access(control).dryEscape, 'withheld')
assert.equal(access(control).dry.reserveMm, 300)
assert.equal(access(control).dry.bypassWidthMm, 900)
assert.equal(access(control).geometry.deckTopZMm, -1200)
assert.ok(access(control).extendedClearing.stations.break.geometry.debrisPathXYZMm.length > 1)
assert.ok(access(control).extendedClearing.stations.high.geometry.debrisPathXYZMm.length > 1)
const highClearing = bundle => access(bundle).extendedClearing.stations.high
const highBaseline = highClearing(control)
assert.equal(highBaseline.survey.transitReserveMm, 11.125)
assert.equal(highBaseline.comparison.transitBottomZMm, -1685.5625)
assert.deepEqual(highBaseline.requirements.surveyedTransitBottomRangeExclusiveZMm,
  highBaseline.comparison.nominalTransitBottomRangeExclusiveZMm)
assert.equal(access(control).extendedClearing.physicalAdmission, 'withheld')
assert.ok(access(control).extendedClearing.stations.low.geometry.debrisPathXYZMm.length > 1)
assert.ok(access(control).sight.guardReserveMm > 0)
assert.ok(access(control).sight.coverReserveMm > 0)
assert.ok(initial.source.inputs[territoryPath])
assert.ok(initial.source.inputs[accessPath])
const legacyDocument = save()
delete legacyDocument.stages.eastGroundReceiving.containment.warning.independentTerritories
const legacy = await replay(legacyDocument)
assert.equal(warning(legacy).territoryComparison, null)
assert.equal(warning(legacy).territoryAccess, null)
assert.equal(warning(legacy).status, 'withheld')
assert.deepEqual(warning(legacy).hydraulics, initial.hydraulics)
retainedEvidence(legacy)

// The native saved case may require a stricter tailwater than its authored
// maximum. Do not feed the new low continuation the looser authoring limit.
const stricterDocument = save()
stricterDocument.stages.eastGroundReceiving.farEndWaterLevelMm = -1620
const stricter = await replay(stricterDocument)
const stricterNative = await compiler.eastGroundReceiving({ ...receiving, farEndWaterLevelMm: -1620 })
assert.equal(warning(stricter).source.sourceDigest, initial.source.sourceDigest)
assert.notEqual(warning(stricter).source.caseDigest, initial.source.caseDigest)
assert.deepEqual(unrelated(stricter), unrelated(control))
for (const key of ['schedule', 'containment', 'source', 'drawing', 'planDrawing'])
  assert.deepEqual(stricter.engineering.eastGroundReceiving[key], stricterNative[key])
assert.deepEqual(warning(stricter).hydraulics, initial.hydraulics)
assert.deepEqual(territory(stricter).hydraulics.high, territory(control).hydraulics.high)
assert.ok(Math.abs(territory(stricter).hydraulics.low.first.inletHeadReserveMm + 4.747555200394) < 0.001)
assert.ok(territory(stricter).failures.includes('LOW_FIRST_REACH_STAGE_TOO_HIGH'))
assert.ok(stricter.coordinationDiagnostics.some(row => row.code === 'LOW_FIRST_REACH_STAGE_TOO_HIGH'))
assert.equal(territory(stricter).wholeRouteAdmission, 'withheld')

// Each edit lives in real authored JSON in the isolated mirror. The previously
// saved document must fail for each source boundary; a refreshed one must reveal the affected geometry,
// without reauthoring an unrelated stage or pretending the site holds are gone.
const staleProven = new Set()
const mutateSource = async (path, edit, inspect) => {
  const bytes = readFileSync(path, 'utf8')
  try {
    const source = JSON.parse(bytes)
    edit(source)
    writeFileSync(path, JSON.stringify(source, null, 2) + '\n')
    if (!staleProven.has(path)) {
      await assert.rejects(replay(saved), /Stale east ground warning source binding/)
      staleProven.add(path)
    }
    const refreshed = await replay(save())
    const next = warning(refreshed)
    assert.notEqual(next.source.sourceDigest, initial.source.sourceDigest)
    assert.notEqual(next.source.caseDigest, initial.source.caseDigest)
    assert.notEqual(next.source.inputs[path], initial.source.inputs[path])
    assert.notEqual(resultDigest(refreshed), resultDigest(control))
    retainedEvidence(refreshed)
    inspect(refreshed)
  } finally { writeFileSync(path, bytes) }
}
// A positive surveyed interval is insufficient if it excludes the unchanged
// swept nominal path. These are explicitly synthetic survey edits, not site evidence.
await mutateSource(accessPath, source => {
  Object.assign(source.survey.extendedClearing.high, {
    maximumInterveningSolidCrestZMm: -1715, stationaryGuideIntrusionMm: 100,
  })
}, changed => {
  const high = highClearing(changed)
  const code = 'SURVEY_EXTENDED_CLEARING_NOMINAL_TRANSIT_OUTSIDE_SURVEY_HIGH'
  assert.equal(high.survey.transitReserveMm, 5)
  assert.deepEqual(high.requirements.surveyedTransitBottomRangeExclusiveZMm, [-1685, -1680])
  assert.deepEqual(high.geometry, highBaseline.geometry)
  assert.equal(high.comparison.transitBottomZMm, highBaseline.comparison.transitBottomZMm)
  assert.equal(access(changed).status, 'rejected')
  assert.equal(warning(changed).status, 'rejected')
  assert.ok(access(changed).failures.includes(code))
  assert.ok(changed.coordinationDiagnostics.some(row => row.code === code))
  assert.equal(access(changed).extendedClearing.physicalAdmission, 'withheld')
  assert.deepEqual(territory(changed), territory(control))
})
await mutateSource(accessPath, source => {
  Object.assign(source.survey.extendedClearing.high, {
    maximumInterveningSolidCrestZMm: -1716, stationaryGuideIntrusionMm: 104,
  })
}, changed => {
  const high = highClearing(changed)
  assert.equal(high.survey.transitReserveMm, 2)
  assert.deepEqual(high.requirements.surveyedTransitBottomRangeExclusiveZMm, [-1686, -1684])
  assert.deepEqual(high.geometry, highBaseline.geometry)
  assert.equal(high.comparison.transitBottomZMm, highBaseline.comparison.transitBottomZMm)
  assert.equal(access(changed).status, 'within-declared-comparison')
  assert.equal(access(changed).extendedClearing.status, 'conditional-local-comparison')
  assert.equal(warning(changed).status, 'withheld')
  assert.equal(access(changed).extendedClearing.physicalAdmission, 'withheld')
  assert.deepEqual(territory(changed), territory(control))
})

for (const [edit, code] of [
  [source => { source.connectedFloodStageZMm = -1300 }, 'DRY_RETREAT_FLOODED'],
  [source => { source.guardOpening.yRangeMm = [7460, 7540] }, 'GUARD_SIGHT_OCCLUDED'],
  [source => { source.coverOpening.xRangeMm = [19400, 19500] }, 'COVER_SIGHT_OCCLUDED'],
  [source => { source.workDeck.clearBypassXRangeMm = [21000, 21600] }, 'DRY_BYPASS_TOO_NARROW'],
  [source => { source.extendedClearing.captureAndGuide.continuousPositiveCapture = false }, 'EXTENDED_CLEARING_GUIDE_OR_CAPTURE_UNCONTROLLED'],
  [source => { source.normalWitnessStageUpperZMm = -1715 }, 'NORMAL_WITNESS_WETTING'],
  [source => { source.survey.connectedFloodStageUpperZMm = -1300; source.survey.applicableFloodAllowanceMm = 100 }, 'SURVEY_DRY_RETREAT_FLOODED'],
  [source => { source.survey.normalWitnessWettingUpperZMm = -1715 }, 'SURVEY_NORMAL_WITNESS_WETTING'],
  [source => { source.survey.firstConnectedHarmOpening = { id: 'synthetic-opening', thresholdZMm: -1250,
    equivalentWitnessStageAtFirstHarmZMm: -1695, additionalAllowanceMm: 0, hydraulicPathId: 'synthetic-connected-path' } }, 'SURVEY_FIRST_HARM_BEFORE_OR_AT_SIGNAL'],
]) {
  await mutateSource(accessPath, edit, changed => {
    assert.equal(access(changed).status, 'rejected')
    assert.ok(access(changed).failures.includes(code), JSON.stringify(access(changed).failures))
    assert.deepEqual(territory(changed), territory(control))
    assert.ok(changed.coordinationDiagnostics.some(row => row.code === code))
  })
}

// Mouth-width edit is a separate real source change affecting both old gap and
// newly connected receiving geometry, rather than a receipt-only invalidation.
await mutateSource(geometryPath, source => { source.outletClearWidthMm -= 1 }, changed => {
  assert.equal(warning(changed).downstream.planGapMm, 551)
  assert.notDeepEqual(territory(changed), territory(control))
  assert.equal(territory(changed).local.mouthGapMm, 551)
  assert.equal(territory(changed).wholeRouteAdmission, 'withheld')
})

const highObstruction = await replay(save(digest(), -1800, 'high-blocked'))
assert.equal(territory(highObstruction).creditedAvailability.high, 'zero')
assert.equal(territory(highObstruction).status, 'rejected')
assert.equal(territory(highObstruction).wholeRouteAdmission, 'withheld')
retainedEvidence(highObstruction)
const lowObstruction = await replay(save(digest(), -1800, 'low-blocked'))
assert.equal(territory(lowObstruction).creditedAvailability.low, 'zero')
assert.equal(territory(lowObstruction).creditedAvailability.high, 'conditional')
assert.equal(territory(lowObstruction).wholeRouteAdmission, 'withheld')
retainedEvidence(lowObstruction)
const unknownHighTail = await replay(save(digest(), null))
assert.equal(territory(unknownHighTail).comparisonStatus, 'withheld')
assert.equal(territory(unknownHighTail).creditedAvailability.high, 'zero')
assert.equal(territory(unknownHighTail).wholeRouteAdmission, 'withheld')
retainedEvidence(unknownHighTail)

for (const [edit, code] of [
  [source => { source.local.wallThicknessMm = 275 }, 'TERRITORY_LOCAL_LINERS_TOUCH_OR_OVERLAP'],
  [source => { source.local.wallEndShortfallMm = 1 }, 'TERRITORY_LINER_TERMINAL_END_BYPASS'],
  [source => { source.local.inletDropMm = 50 }, 'HIGH_APRON_NO_CHAMBER_STAGE_WINDOW'],
  [source => { source.low.externalTailwaterZMm = -1928 }, 'LOW_SECOND_TERMINAL_TAILWATER_SUBMERGES_OUTLET'],
  [source => { source.survey.highMouthMaximumStageZMm = -1760 }, 'HIGH_MOUTH_FLOODED'],
  [source => { source.survey.lowMouthMaximumStageZMm = -1928 }, 'LOW_MOUTH_FLOODED'],
  [source => { source.survey.highFinalMaximumStageZMm = -1930 }, 'HIGH_FINAL_TAIL_FLOODED'],
  [source => { source.survey.lowFinalMaximumStageZMm = -2098 }, 'LOW_FINAL_TAIL_FLOODED'],
]) {
  await mutateSource(territoryPath, edit, changed => {
    assert.equal(territory(changed).status, 'rejected')
    assert.ok(territory(changed).failures.includes(code), JSON.stringify(territory(changed).failures))
    assert.equal(territory(changed).wholeRouteAdmission, 'withheld')
    const availability = territory(changed).creditedAvailability
    if (code.startsWith('HIGH_') || code.startsWith('TERRITORY_')) assert.equal(availability.high, 'zero')
    if (code.startsWith('LOW_') || code.startsWith('TERRITORY_')) assert.equal(availability.low, 'zero')
    assert.ok(changed.coordinationDiagnostics.some(row => row.code === code))
  })
}

// Admissible *synthetic* survey values are not authority for a site. One
// millimetre of saddle reserve passes only the conditional envelope; equality
// rejects both flood territories even with separate local concrete liners.
const syntheticSurvey = {
  highMouthMaximumStageZMm: -1800, lowMouthMaximumStageZMm: -1950,
  highFinalMaximumStageZMm: -1950, lowFinalMaximumStageZMm: -2120,
  highFloodMaximumStageZMm: -1800, lowFloodMaximumStageZMm: -1950,
  externalFloodMaximumStageZMm: -2000, additionalFloodAllowanceMm: 5,
  lowestReconnectionSaddleZMm: -1794,
}
await mutateSource(territoryPath, source => { source.survey = syntheticSurvey }, changed => {
  const result = territory(changed)
  assert.equal(result.survey.reserves.reconnectionSaddleMm, 1)
  assert.equal(result.survey.status, 'within-declared-envelope')
  assert.equal(result.status, 'withheld')
  assert.equal(result.wholeRouteAdmission, 'withheld')
  assert.equal(result.siteAccepted, false)
})
await mutateSource(territoryPath, source => {
  source.survey = { ...syntheticSurvey, lowestReconnectionSaddleZMm: -1795 }
}, changed => {
  const result = territory(changed)
  assert.equal(result.survey.reserves.reconnectionSaddleMm, 0)
  assert.equal(result.survey.status, 'rejected')
  assert.ok(result.failures.includes('SHARED_TERRITORY_SADDLE_REACHED'))
  assert.deepEqual(result.creditedAvailability, {high:'zero',low:'zero'})
  assert.ok(changed.coordinationDiagnostics.some(row => row.code === 'SHARED_TERRITORY_SADDLE_REACHED'))
})
// Missing/inconsistent flood maxima cannot hide a known final-tail bypass.
await mutateSource(territoryPath, source => {
  Object.assign(source.survey, {
    highMouthMaximumStageZMm: -2000, highFinalMaximumStageZMm: -1931,
    highFloodMaximumStageZMm: -2000, lowestReconnectionSaddleZMm: -1950,
    additionalFloodAllowanceMm: 0,
  })
}, changed => {
  const result = territory(changed)
  assert.equal(result.survey.status, 'rejected')
  assert.ok(result.failures.includes('HIGH_FLOOD_MAXIMUM_BELOW_FINAL'))
  assert.ok(result.failures.includes('SHARED_TERRITORY_SADDLE_REACHED'))
  assert.deepEqual(result.creditedAvailability, {high:'zero',low:'zero'})
  assert.equal(result.wholeRouteAdmission, 'withheld')
})
// A partial survey cannot hide a known mouth reaching a pair saddle or
// an occupied opening reached at the adverse witness mark. Its labelled
// values are synthetic negative controls, never site evidence.
await mutateSource(territoryPath, source => {
  source.survey.highMouthMaximumStageZMm = -1800
  source.siteTopology = {
    surveyRef:'synthetic-reconnection-control', inventoryComplete:false,
    northFarEndMaximumStageZMm:null, northFloodMaximumStageZMm:null,
    routes:{high:null,low:null,north:null},
    pairs:[{routes:['high','low'],lowestSurfaceSaddleZMm:-1800,subsurfaceConnection:'unbound',complete:false,evidenceRef:null}],
  }
  source.firstHarmSurvey = {
    surveyRef:'synthetic-occupied-entry-control', inventoryComplete:false,
    openings:[{id:occupiedPortal.id,wall:occupiedPortal.wall,centreMm:occupiedPortal.centreMm,rawWidthMm:occupiedPortal.rawWidthMm,finishedWidthMm:occupiedPortal.finishedWidthMm,authoredSillZMm:occupiedPortal.authoredSillZMm,jambFinishEachMm:occupiedPortal.jambFinishEachMm,
      connection:'connected',thresholdZMm:0,equivalentWitnessStageAtEntryLowerZMm:-1695,
      additionalAllowanceMm:0,evidenceRef:'synthetic-only',hydraulicPathId:'synthetic-connected-path'}],
    additionalEntryPaths:[],
  }
}, changed => {
  const result = territory(changed)
  assert.equal(result.status, 'rejected')
  assert.ok(result.failures.includes('SHARED_SITE_SURFACE_SADDLE_REACHED_HIGH_LOW'))
  assert.ok(result.failures.includes('FIRST_HARM_ENTRY_BEFORE_OR_AT_WITNESS'))
  assert.deepEqual(result.creditedAvailability, {high:'zero',low:'zero'})
  assert.deepEqual(result.siteAvailability, {high:'zero',low:'zero'})
  assert.equal(result.firstHarm.firstConnected, null)
  assert.equal(result.firstHarm.firstKnownConnected.id,occupiedPortal.id)
  assert.ok(changed.coordinationDiagnostics.some(row=>row.code==='SHARED_SITE_SURFACE_SADDLE_REACHED_HIGH_LOW'))
  assert.ok(changed.coordinationDiagnostics.some(row=>row.code==='FIRST_HARM_ENTRY_BEFORE_OR_AT_WITNESS'))
})
console.log('PASS: saved east receiving territory')
`;
