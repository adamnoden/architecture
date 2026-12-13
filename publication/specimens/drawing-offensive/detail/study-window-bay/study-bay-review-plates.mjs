// Presentation adapter. The room-kit compiler owns geometry and diagnostics.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolveCurrentDesign } from '../../../../../compiler/reference-house/current-design/resolve.js'
import { compileStudyRoomKit } from '../../../../../compiler/reference-house/current-design/assemblies/study-room-kit.js'
import { readStudyStructuralGeometry } from '../../../../../compiler/reference-house/current-design/assemblies/study-structural-context.js'
import { readEngineeringEditDocument } from '../../../../../compiler/reference-house/current-design/engineering-edit.js'
import { readEngineeringDocumentIdentity } from '../../../../../compiler/reference-house/current-design/engineering-document.js'
import { stableJsonStringify } from '../../../../../compiler/core/identity.js'
import { compileStudyBayTrial } from '../../../../../compiler/reference-house/current-design/assemblies/study-bay-trial.js'
import { compileStudyBayRemoval, studyBayDPullComparison } from '../../../../../compiler/reference-house/study-bay-removal.js'

const mode = process.argv[2]
if (!['--write', '--check'].includes(mode)) throw Error('Use --write or --check')
const root = new URL('../../../../../', import.meta.url)
const requestFile = new URL('project/ias/studies/removable-study-bay/request.json', root)
const methodFile = new URL('compiler/reference-house/study-bay-removal.ts', root)
const method = readFileSync(methodFile)
const methodGitBlob = createHash('sha1').update(`blob ${method.length}\0`).update(method).digest('hex')
const saved = readEngineeringEditDocument(JSON.parse(readFileSync(requestFile, 'utf8')))
const document = readEngineeringDocumentIdentity(saved)
const stage = saved.stages.studyRoomKit
assert.ok(stage?.wallBayTrial)
const source = stage.wallBayTrial
// Omit the separate floor-handling experiment. Keep the versioned
// distributed floor to preserve occupied SW200 geometry.
const request = { schema: 'ias-study-room-kit-case/1', units: 'mm', ...stage, ordinaryHandling: undefined }
// These are the same owning stages used by studyRoomKit(). The structural
// corner geometry is common to the three south-opening cases.
const resolved = resolveCurrentDesign(saved.design)
const structural = readStudyStructuralGeometry(resolved, saved.stages.distributedFloor)
const compileRoom = choices => compileStudyRoomKit(resolved, choices, structural)

const { fixingCentresMm: pullCentresMm, parameters: deepPull } = studyBayDPullComparison
const reference = compileRoom({
  ...request, wallBayTrial: { ...source, parameters: { ...source.parameters, fingerThicknessMm: 40 } },
})
const { id, hostId, occupiedCentreMm } = reference.kit.opening
const shiftedOpening = shift => ({ id, hostId, occupiedCentreMm: occupiedCentreMm + shift })
const windowReceipt = reference.kit.opening.evidence.receipt
const oas = readFileSync(new URL(windowReceipt.path, root))
assert.equal(createHash('sha256').update(oas).digest('hex'), windowReceipt.sha256)
const { occurrence: arch, e0: frame } = JSON.parse(oas)
assert.equal('GROUND/' + arch.id, id)
assert.equal(arch.width, reference.kit.opening.box[2] - reference.kit.opening.box[0])
// #1778's unverified receiving rig only belongs to its original bay.
const supportedSlideStudy = {
  assemblyInputDigest: '0eed316ff77c576c6d4a3c3d32ae3fcc93f5c027205d31f43990961caab7f83d',
  kitBindingDigest: '8a0cf41e059ebec1c7869ee94cdd7436c6163bb4a732a808153f9e026ef0481b',
  allocation: [2650, 150, 3000, 900],
  bedXYMm: [2650, 434.5, 3400, 559.5],
  westKeeperXMm: 3010,
  lateralTravelMm: 370,
}
function project(room, centres) {
  const trial = room.bayTrial
  const south = room.roomAssembly.walls.find(wall => wall.id === 'south')
  const native = room.kit.opening.relation === 'native'
  return {
    trial: {
      selected: trial.selected,
      geometry: { lands: trial.geometry.lands, pulls: trial.geometry.pulls, retainers: trial.geometry.retainers,
        padFrontYMm: trial.geometry.padFrontYMm },
      source: trial.source, checks: trial.checks, request: trial.request,
    },
    removal: compileStudyBayRemoval(room, methodGitBlob),
    wall: {
      pieces: south.pieces.map(({ id, faceBox }) => ({ id, faceBox })),
      reserves: south.reserves.map(({ id, role, box }) => ({ id, role, box })),
      trims: south.trims.map(({ intervalMm, heightMm, projectionMm }) => ({ intervalMm, heightMm, projectionMm })),
    },
    windowXZMm: room.kit.opening.box,
    windowProfile: { springZMm: arch.spring, radiusMm: arch.radius, centreZMm: arch.centreZ },
    frame: native ? { widthMm: frame.frameWidth, shoulderZMm: frame.shoulderZ,
      normalInsetMm: frame.normalInset } : null,
    fixedWindowDetails: room.kit.opening.evidence.state,
    receivingConcept: centres !== null && native &&
        trial.source.assemblyInputDigest === supportedSlideStudy.assemblyInputDigest &&
        trial.source.kitBindingDigest === supportedSlideStudy.kitBindingDigest &&
        stableJsonStringify(trial.selected?.allocationXZMm) === stableJsonStringify(supportedSlideStudy.allocation)
      ? supportedSlideStudy : null,
    windows: room.kit.wall.boundRoomOpenings.filter(window => window.wall === 'outer-south')
      .map(window => ({ selected: 'GROUND/' + window.id === id, box: 'GROUND/' + window.id === id
        ? room.kit.opening.box
        : [window.centre - window.width / 2, window.sill, window.centre + window.width / 2, window.head] })),
    occupied: room.kit.occupied,
    pullCentresMm: centres,
  }
}
const result = { schema: 'ias-study-bay-plate-views/1', document, current: project(reference, null) }
const prior = result.current.trial.source.digest
const deepTrial = { ...source, previousEvidenceDigest: prior, parameters: { ...source.parameters, ...deepPull } }
// Same room and wall, new pull parameters. Rerun only the owning bay method.
const bayTrial = compileStudyBayTrial(reference.kit, reference.roomAssembly,
  deepTrial, reference.bayTrial.source.methodGitBlob)
result.comparison = project({ ...reference, bayTrial }, pullCentresMm)
for (const [name, shift] of [['alternate', 20], ['failure', 235]]) {
  const moved = compileRoom({ ...request, opening: shiftedOpening(shift), wallBayTrial: deepTrial })
  result[name] = project(moved, pullCentresMm)
}
assert.notDeepEqual(result.comparison.trial.selected.trialFaceXZMm, result.alternate.trial.selected.trialFaceXZMm)
assert.deepEqual(result.comparison.occupied, result.alternate.occupied)
assert.equal(result.alternate.removal.priorTrialEvidenceInvalidated, true)
assert.equal(result.alternate.removal.approach.state, 'geometry-screen-only')
assert.equal(result.failure.removal.approach.state, 'geometry-rejected')
for (const record of [result.current, result.comparison, result.alternate, result.failure]) {
  assert.equal(record.removal.decision, 'retain-fixed-with-independent-g1')
  assert.equal(record.removal.claims.loadedHandling, false)
}

const bytes = JSON.stringify(result, null, 2) + '\n'
const output = new URL('study-bay-plate-views.json', import.meta.url)
if (mode === '--write') writeFileSync(output, bytes)
else assert.equal(readFileSync(output, 'utf8'), bytes, 'Stale Study plate geometry')
