/** Recover existing plate cuts from two authenticated, unchanged RC200 controls. */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { recoverFloorSectionCuts } from '../../../compiler/reference-house/current-design/structural-floor-cuts.ts'
import { recoverFloorTransverseCuts, recoverFloorTransverseShear } from '../../../compiler/reference-house/current-design/structural-floor-transverse.ts'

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
