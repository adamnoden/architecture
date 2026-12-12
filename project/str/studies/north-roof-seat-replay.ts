import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import { readEngineeringDocumentIdentity, readSteelPrecastDocument } from '../../../compiler/reference-house/current-design/engineering-document.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import type { NorthRoofSeatChoice } from '../../../compiler/reference-house/current-design/north-roof-seat-kernel.js'

const root = new URL('../../../', import.meta.url)
const inboardInputPath='project/str/studies/north-roof-seat-inboard-inputs.json'
const inputPath = 'project/str/studies/north-roof-seat-inputs.json'
const comparisonBaseSha='bed78169f6e509ba472f02a313d95fafaf35047e'
const receiptPath = 'project/str/studies/north-roof-seat-replay.json'
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
/** Assemble current authored choices; the old generated comparison is never an input. */
export function northRoofSeatDocument() {
  const document = readSteelPrecastDocument(readGeorgianDesignSnapshot())
  return { ...document, stages: { steelPrecast: { ...document.stages.steelPrecast,
    schema: 'str-steel-precast-settings/10', caseId: 'north-roof-seat-current-source',
    serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25,
    rearEndPlate: read('project/str/studies/rear-endplate-inputs.json'),
    upperWallEdits: read('project/str/studies/upper-wall-termination-inputs.json'),
    upperEnvelopeCore: read('project/str/studies/upper-envelope-core-inputs.json'), northRoofSeat: null as NorthRoofSeatChoice | null } } }
}
export async function replayNorthRoofSeat() {
  const document = northRoofSeatDocument(), choice = read(inputPath) as NorthRoofSeatChoice,inboard=read(inboardInputPath) as NorthRoofSeatChoice
  const compile=prepareCurrentDesignCompile(document.design),request=await compile.readSteelPrecastCase()
  const currentBaseline=await compile.steelPrecastCase({...request.comparison,settings:document.stages.steelPrecast})
  const sourcePrimary=currentBaseline.geometry.northRoofSeatSource!.normalLayersMm[0][1]
  const cases: {id:string;choice:NorthRoofSeatChoice|null;portalWallCoreMm?:number}[] = [
    { id: 'current-no-located-seat', choice: null },
    { id: 'A-low-profile', choice },
    { id:'plausible-14mm-sole',choice:{...choice,soleThicknessMm:14}},
    { id: 'failing-200mm-primary-without-rise', choice: { ...choice, primaryNormalDepthMm:200,roofRiseMm:0 } },
    { id: 'failing-deeper-profile', choice: { ...choice, soleThicknessMm: 24 } },
    { id: 'failing-displaced-bearing', choice: { ...choice, offsetFromEastPadXMm: 0 } },
    { id: 'failing-lost-uplift-restraint', choice: { ...choice, upliftRestraint: false } },
    { id:'failing-high-wide-side-tool',choice:{...choice,toolWidthAlongMm:100,toolOffsetXMm:0,toolTopBelowSoleMm:0}},
    { id: 'failing-closed-roof-installation', choice: { ...choice, installation: 'under-closed-roof' as const, installationLiftMm: 1 } },
    { id:'failing-full-court-eave-nose',choice:{...choice,courtPrimaryTermination:'full-eave' as const}},
    {id:'failing-317.5mm-receiver-core',choice,portalWallCoreMm:317.5},
    { id:'inherited-80mm-placeholder-control',choice:{...choice,primaryNormalDepthMm:sourcePrimary,roofRiseMm:0}},
    {id:'C-inboard-7300',choice:inboard},
    {id:'failing-C-30mm-tool-standoff',choice:{...inboard,toolStandOffYMm:30}},
    {id:'failing-C-unraised-200mm-primary',choice:{...inboard,roofRiseMm:0}},
  ]
  const results = []
  let control: Awaited<ReturnType<typeof compile.steelPrecastCase>> | undefined
  for (const row of cases) {
    const replayDocument={ ...document,stages:{steelPrecast:{...document.stages.steelPrecast,northRoofSeat:row.choice,
      ...(row.portalWallCoreMm?{portalBearing:{...document.stages.steelPrecast.portalBearing,wallCoreMm:row.portalWallCoreMm}}:{})}}}
    const result=row.choice===null?currentBaseline:await compile.steelPrecastCase({...request.comparison,settings:replayDocument.stages.steelPrecast})
    assert.ok(result.northRoofSeat)
    if (control && !row.portalWallCoreMm) {
      assert.deepEqual(result.wholeFloorGravity, control.wholeFloorGravity)
      assert.deepEqual(result.precastFloor, control.precastFloor)
      assert.deepEqual(result.portalBearings, control.portalBearings)
    } else if(!control) control = result
    results.push({ id: row.id, input: row.choice, ...(row.portalWallCoreMm?{portalWallCoreMm:row.portalWallCoreMm}:{}), documentDigest: readEngineeringDocumentIdentity(replayDocument).digest,
      caseDigest: result.source.caseDigest, result: result.northRoofSeat })
  }
  const [baseline, preferred, plausible, deepPrimary, failure, displaced, lost, highTool, closed] = results
  assert.equal(baseline.result.status, 'unsupported-no-located-seat')
  assert.ok(preferred.result.geometryScreen && plausible.result.geometryScreen)
  assert.equal(deepPrimary.result.geometryScreen,false)
  assert.ok(preferred.result.seats.every(s=>!s.sideToolReservationScreen),'Earlier 30mm standoff loses its access comparison against actual 27mm warm finish')
  assert.ok(highTool.result.seats.every(s=>!s.sideToolReservationScreen))
  assert.equal(failure.result.geometryScreen, false)
  assert.equal(displaced.result.geometryScreen, false)
  assert.equal(displaced.result.seats[1].sourceCoreUnallocatedAreaMm2, 0, 'Internal rear-divider stock is real, but is not current portal receiving allocation')
  assert.ok(displaced.result.seats[1].unallocatedAreaMm2 > 0)
  assert.equal(lost.result.geometryScreen, true)
  assert.ok(lost.result.diagnostics.includes('NORTH_ROOF_POSITIVE_RESTRAINT_MISSING'))
  const coreEdit=results.find(r=>r.id==='failing-317.5mm-receiver-core')!.result
  assert.equal(coreEdit.geometryScreen,false)
  assert.ok(Math.abs(coreEdit.seats[1].receiverUnallocatedAreaMm2-350)<1e-7)
  assert.ok(Math.abs(coreEdit.seats[1].unallocatedAreaMm2)<1e-7)
  assert.ok(results.find(r=>r.id==='failing-full-court-eave-nose')!.result.diagnostics.includes('NORTH_ROOF_COURT_HIP_NOSE_CLASH'))
  assert.ok(closed.result.diagnostics.includes('NORTH_ROOF_INSTALLATION_PATH_FAIL'))
  const c=results.find(r=>r.id==='C-inboard-7300')!.result,blockedC=results.find(r=>r.id==='failing-C-30mm-tool-standoff')!.result
  assert.ok(c.geometryScreen&&c.seats.every(s=>s.sideToolReservationScreen))
  assert.ok(c.status==='authored-section-comparison'&&c.courtNose.barePrimaryNoseScreen&&!c.courtNose.directSupportedEaveTrimmerRequired)
  assert.ok(c.status==='authored-section-comparison'&&Math.abs(c.firstPurlinRow.finiteClearanceAfterSettingMm-83.0563695217)<1e-7)
  assert.ok(c.seats.every(s=>s.rigidBedUnitActionSettingComparator.contactAreaMm2===19600))
  assert.ok(blockedC.seats.every(s=>!s.sideToolReservationScreen))
  assert.equal(results.find(r=>r.id==='failing-C-unraised-200mm-primary')!.result.geometryScreen,false)
  assert.ok(results.every(r => !r.result.structuralAdequacy && !r.result.buildabilityAccepted))
  return { schema: 'str-north-roof-seat-replay/1',
    baseSha:comparisonBaseSha,
    receiptPath,inputPath,inboardInputPath,preferredCaseId:'C-inboard-7300',requestedCutCaseId:'A-low-profile', source: control!.source,
    controlFingerprints: { existingFloorGravity: sha256SemanticFingerprint(control!.wholeFloorGravity),
      floorUnits: sha256SemanticFingerprint(control!.precastFloor), portalBearings: sha256SemanticFingerprint(control!.portalBearings) },
    controlScope: 'Unchanged existing calculation controls only. New located masonry, receiver/bed/sole/web mass and signed roof point actions are not joined to this ledger.',
    cases: results }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.argv.includes('--write') && !process.argv.includes('--check')) throw new Error('Use --write or --check')
  const actual = JSON.stringify(await replayNorthRoofSeat(), null, 2) + '\n'
  if (process.argv.includes('--write')) writeFileSync(new URL(receiptPath, root), actual)
  else assert.equal(actual, readFileSync(new URL(receiptPath, root), 'utf8'), 'North roof seat replay drift; rerun the ordinary source-bound comparison')
  console.log('North roof seat: current unsupported, A and plausible fit; deeper/displaced/restraint/closed-installation negatives reproduced. Structural release withheld.')
}
