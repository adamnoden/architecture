import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'

const compile = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const { comparison } = await compile.readSteelPrecastCase()
const steel = await compile.steelPrecastCase({ ...comparison, settings: { ...comparison.settings,
  caseId: 'rear-endplate-long-ns-candidate', schema: 'str-steel-precast-settings/9',
  serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25,
  rearEndPlate: JSON.parse(readFileSync(new URL('rear-endplate-inputs.json', import.meta.url), 'utf8')) } })
const ledger = steel.wholeFloorGravity
assert.ok(ledger.status === 'computed-boundary-ledger')
const pads = ledger.locatedPadInterfaces.filter(p => p.padId === 'stair-south-seat')
assert.equal(pads.length, 1)
const pad = pads[0]
assert.equal(pad.memberId, 'stair-east-south')
assert.equal(pad.belowPadLoadPathAccepted, false)
const receiver = 'pad/' + pad.padId + '/beam-seat'
const cuts = ledger.terminalCuts.filter(t => t.receiverId === receiver)
assert.ok(cuts.length > 0)
for (const t of cuts) assert.deepEqual(t.atXYMm, pad.reactionXYMm)

const bytes = readFileSync(new URL('current-house-grid.json', import.meta.url))
const gridBlob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
assert.equal(gridBlob, steel.source.files['project/str/studies/current-house-grid.json'])
const previous = JSON.parse(readFileSync(new URL('stair-south-transfer.json', import.meta.url), 'utf8'))
const basis = { gridBlob, caseDigest: steel.source.caseDigest, bindingDigest: steel.source.bindingDigest,
  receiver, terminalCount: cuts.length }
assert.deepEqual(basis, previous.source)
assert.deepEqual(pad.reactionXYMm, previous.axis)
assert.deepEqual(pad.rectXYXYMm, previous.pad)
const beam = steel.beams.find(b => b.id === pad.memberId)
assert.ok(beam && beam.section.widthMm === pad.fullFlangeWidthMm)
const { levels } = await compile.readStairRouteCase()
assert.equal(levels.storageDeckMm, null)
assert.equal(levels.firstMm, steel.geometry.referenceFirstFflMm)
const source = { basis, pad, walls: steel.geometry.floorSupportWalls, levels,
  steelFfl: steel.vertical.firstFflMm, steelTop: steel.section.topBearingSteelTopMm, depth: beam.section.depthMm }
const mode = process.argv[2]
assert.ok(mode === '--check' || mode === '--write')
execFileSync('python3', ['-B', fileURLToPath(new URL('stair_south_base.py', import.meta.url)), mode],
  { input: JSON.stringify(source), stdio: ['pipe', 'inherit', 'inherit'] })
