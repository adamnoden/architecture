// Thin evidence adapter. All geometry and diagnostics belong to the ordinary compiler.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { readEngineeringEditDocument } from '../../../compiler/reference-house/current-design/engineering-edit.js'
import { readEngineeringDocument } from '../../../compiler/reference-house/current-design/engineering-document.js'
import { stableJsonStringify } from '../../../compiler/core/identity.js'

const mode = process.argv[2]
if (!['--write', '--check'].includes(mode)) throw Error('Use --write or --check')
const directory = new URL('./removable-study-bay/', import.meta.url)
const document = readEngineeringEditDocument(JSON.parse(readFileSync(new URL('request.json', directory), 'utf8')))
assert.equal(stableJsonStringify(document.bindings), stableJsonStringify((await readEngineeringDocument(document.design)).bindings), 'Stale saved trial source bindings; explicitly review the changed sources')
const compiler = prepareCurrentDesignCompile(document.design)
const settings = document.stages.studyRoomKit
if (!settings?.wallBayTrial) throw Error('Missing explicit saved stages.studyRoomKit.wallBayTrial')
const request = { schema: 'ias-study-room-kit-case/1', units: 'mm', ...settings }
const run = changes => compiler.studyRoomKit({ ...request, ...changes }, document.stages.distributedFloor)
const control = await run({ wallBayTrial: undefined })
const current = await run({})
const previousEvidenceDigest = current.bayTrial.source.digest
const alteredOpening = { id: settings.wallBayTrial.openingId, hostId: current.kit.opening.hostId, occupiedCentreMm: current.kit.opening.occupiedCentreMm + 20 }
// Opening centre is itself read from the current result; 20 mm is an authored perturbation.
const alternative = await run({ opening: alteredOpening, wallBayTrial: { ...settings.wallBayTrial, previousEvidenceDigest } })
const failed = await run({ wallBayTrial: { ...settings.wallBayTrial, previousEvidenceDigest,
  parameters: { ...settings.wallBayTrial.parameters, fingerThicknessMm: 40 } } })
const missing = await run({ wallBayTrial: { ...settings.wallBayTrial, openingId: 'MISSING' } })
assert.equal(current.bayTrial.state, 'trial-geometry-only')
assert.equal(alternative.bayTrial.state, 'trial-geometry-only')
assert.equal(failed.bayTrial.state, 'geometry-rejected')
assert.equal(missing.bayTrial.state, 'source-withheld')
assert.deepEqual(current.kit.floor, control.kit.floor)
assert.deepEqual(alternative.kit.floor, current.kit.floor)
assert.deepEqual(alternative.roomAssembly.walls.find(w => w.id === 'west'), current.roomAssembly.walls.find(w => w.id === 'west'))
assert.equal(alternative.bayTrial.checks.physicalEvidenceInvalidated, true)
const outputs = {
  'results.json': JSON.stringify({ schema: 'ias-study-bay-replays/1', current: current.bayTrial, alternative: alternative.bayTrial,
    failed: failed.bayTrial, missing: missing.bayTrial,
    planContext: { bandsXYMm: current.kit.bands, occupied: current.kit.occupied,
      selectedOpeningXZMm: current.kit.opening.box },
    controls: { trialDoesNotChangeSourceStock: true, trialDoesNotChangeFloor: true, openingMovePreservesFloorAndWestWall: true },
    supportedDomain: 'East-adjacent lower dry oak face of a named south opening. Plan stance/tool envelopes only; complete carry route, grip exchange and physical trial remain unsupported.' }, null, 2) + '\n',
  'current.svg': current.bayTrialSvg,
  'alternative.svg': alternative.bayTrialSvg,
  'failed.svg': failed.bayTrialSvg,
}
for (const [name, data] of Object.entries(outputs)) {
  assert.equal(typeof data, 'string')
  if (mode === '--write') writeFileSync(new URL(name, directory), data)
  else assert.equal(readFileSync(new URL(name, directory), 'utf8'), data, 'Stale ' + name)
}
console.log(`${mode === '--check' ? 'Verified' : 'Wrote'} current, +20 mm opening and failed-grip replays; physical evidence remains false`)
