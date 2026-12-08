/** Recover existing plate cuts from two authenticated, unchanged RC200 controls. */
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { recoverFloorSectionCuts } from '../../../compiler/reference-house/current-design/structural-floor-cuts.ts'
import { recoverFloorTransverseCuts, recoverFloorTransverseShear } from '../../../compiler/reference-house/current-design/structural-floor-transverse.ts'

import { renderPantryHeadSection } from './pantry-head-section.mjs'
import { evaluatePantryHeadTrial, pantryHeadTrial } from './pantry-head-transfer.mjs'
const capture = new URL('./captures/current-positive-floor-full-captures-20261126', import.meta.url)
const manifest = JSON.parse(readFileSync(fileURLToPath(capture) + '.manifest.json', 'utf8'))
const occupied = readFileSync(new URL('../../had/studies/water-replan.json', import.meta.url))
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
if (sha256(occupied) !== manifest.sourceSHA256['project/had/studies/water-replan.json']) {
  throw new Error('Capture and occupied geometry differ')
}
const house = JSON.parse(occupied).model
const wall = house.groundWalls.find(row => row.id === 'rear-east')
const upper = house.upperWalls.find(row => row.id === 'rear-east-principal')
const aligned = wall.holes.filter(([a, b]) => upper.holes.some(([c, d]) => a < d && c < b))
if (aligned.length !== 1) throw new Error('A unique overlapping upper and lower opening is required')
const [west, east] = aligned[0]
const [south, north] = wall.structuralCore
// Place each cut 1 mm off the face to choose which side of the element boundary is read.
const cuts = [
  { id: 'south', normal: 'y', positionMm: south - 1, intervalMm: [west, east] },
  { id: 'north', normal: 'y', positionMm: north + 1, intervalMm: [west, east] },
  { id: 'west', normal: 'x', positionMm: west - 1, intervalMm: [south, north] },
  { id: 'east', normal: 'x', positionMm: east + 1, intervalMm: [south, north] }
]
for (const name of ['current200', 'matched200-G135-Q2-rho27']) {
  const matches = Object.keys(manifest.files).filter(path =>
    path.split('/')[1]?.startsWith(name + '-') && path.endsWith('/result.full.json'))
  if (matches.length !== 1) throw new Error('Missing or ambiguous capture: ' + name)
  const path = matches[0], file = manifest.files[path]
  const bytes = execFileSync('tar', ['-xOzf', fileURLToPath(capture) + '.tar.gz', path],
    { maxBuffer: file.bytes + 1 })
  if (sha256(bytes) !== file.sha256) throw new Error('Changed captured solution: ' + name)
  const result = JSON.parse(bytes)
  if (['--heads','--check-heads','--write-section','--check-section'].includes(process.argv[2])) {
    if (name === 'matched200-G135-Q2-rho27') {
      const service = JSON.parse(readFileSync(new URL('../../mat/studies/whole-house-service-baseline.json', import.meta.url)))
      const { door } = JSON.parse(readFileSync(new URL('../../mat/studies/interiors-b-wetroom-assembly.json', import.meta.url)))
      const fields = JSON.parse(readFileSync(new URL('./open-loggia-support.json', import.meta.url))).floor_fields
      if (['--write-section','--check-section'].includes(process.argv[2])) {
        const data = evaluatePantryHeadTrial(house, service, fields, result, pantryHeadTrial, door)
        const graphic = renderPantryHeadSection(data)
        const target = new URL('./pantry-head-section.svg', import.meta.url)
        if (process.argv[2] === '--write-section') writeFileSync(target,graphic)
        else assert.equal(graphic,readFileSync(target,'utf8'))
        continue
      }
      if (process.argv.includes('--check-heads')) {
        const run = settings => evaluatePantryHeadTrial(house, service, fields, result, settings, door)
        const lead = run(pantryHeadTrial)
        const thicker = run({ ...pantryHeadTrial, upperPlateThicknessMm: pantryHeadTrial.upperPlateThicknessMm + 5 })
        assert(thicker.upperReactions[1].g > lead.upperReactions[1].g)
        assert(thicker.lowerEnd[1].g > lead.lowerEnd[1].g)
        assert.deepEqual(thicker.roofAtEast, lead.roofAtEast)
        assert.throws(() => run({ ...pantryHeadTrial, headClearanceMm: 500 }), /finite wall height/)
        assert.throws(() => evaluatePantryHeadTrial(house, { ...service, pipeCrossovers: [] }, fields, result, pantryHeadTrial, door), /Missing or ambiguous source/)
        assert.equal(run({ ...pantryHeadTrial, lowerHead: 'tube' }).nominalSeatPressureTrials[0].floorAtCoreFace.converged, false)
        assert.equal(lead.nominalSeatPressureTrials[0].floorAtCoreFace.converged, true)
        assert.equal(lead.nominalSeatPressureTrials[0].allFloorTorqueOneEnd.converged, false)
        console.log('Pantry head thickness propagates to both levels; roof control is unchanged; missing/unsupported inputs and adverse bearing cases reproduce.')
        continue
      }
      for (const [lowerHead,eastSeat] of [['tube',300], ['tube',pantryHeadTrial.lowerEastSeatMm], ['plate',pantryHeadTrial.lowerEastSeatMm]]) {
        const settings = { ...pantryHeadTrial, lowerHead, lowerEastSeatMm: eastSeat }
        console.log(JSON.stringify({ eastSeatMm: eastSeat, ...evaluatePantryHeadTrial(house, service, fields, result, settings, door) }))
      }
    }
    continue
  }
  const field = recoverFloorTransverseShear(result.nativeVertical)
  const shear = recoverFloorTransverseCuts(field, cuts).cuts
  const bending = recoverFloorSectionCuts(result.plateBending, cuts).cuts
  const inventory = result.upperMasonry.inventory
  console.log(JSON.stringify({
    control: name, captureSha256: file.sha256,
    plateEnergyRelativeResidual: field.energy.relativeResidual,
    archSpandrelSillAndFinishIncluded: inventory.archSpandrelSillAndFinishIncluded,
    upperWallBoxesMm: inventory.bodyBoxes.filter(row => row.ownerId.includes('/' + upper.id + '/')).map(row => row.boxXYZMm),
    cuts: cuts.map((cut, i) => ({ ...cut, shearKN: shear[i].signedNormalShearKN,
      normalMomentKNm: bending[i].signedNormalMomentKNm, twistingMomentKNm: bending[i].signedTwistingMomentKNm }))
  }))
}
