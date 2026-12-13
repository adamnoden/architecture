import assert from 'node:assert/strict'
import test from 'node:test'
import { compileEngineeringDocument } from './current-design/engineering-document.js'
import { compileStairRoute, type StairRouteGeometry } from './current-design/stair-route.js'
import { readLoftRouteComparisons } from '../../project/had/studies/loft-route/source.js'

const documents = readLoftRouteComparisons()
const proof = (result: ReturnType<typeof compileStairRoute>) => result.loftOption!.continuity!.finishedWalking

test('ordinary engineering compile separates the roof comparison, the finite trial and its two failures', async () => {
  const cases = await documents
  const compiled = async (document: typeof cases.finishedEastTrim) =>
    (await compileEngineeringDocument(document)).engineering.stairRoute!
  const baseline = await compiled(cases.finishedSectionMissing)
  const corrected = await compiled(cases.finishedEastTrim)
  const originalTrim = await compiled(cases.finishedEastTrimAdverse)
  const deepLowRoof = await compiled(cases.finishedDeepRoofAdverse)
  assert.equal(baseline.loft.fullRoute, 'unsupported-no-finite-finished-section')
  assert.equal(proof(baseline).minimum, null)
  assert.equal(proof(corrected).state, 'trial-clear')
  assert.equal(corrected.loft.fullRoute, 'held-no-bound-installed-section')
  assert.equal(corrected.loftOption!.continuity!.carrying.state, 'finished-section-carrying-unverified')
  assert.ok(Math.abs(proof(corrected).minimum!.clearanceMm - 2024.2959) < 0.01)
  assert.equal(proof(originalTrim).state, 'trial-conflict')
  assert.match(proof(originalTrim).minimum!.objectId, /trim|bearing/)
  assert.equal(proof(deepLowRoof).state, 'trial-conflict')
  assert.ok(proof(deepLowRoof).minimum!.clearanceMm < 2000)
  assert.deepEqual(corrected.headroom, baseline.headroom)
  assert.deepEqual(corrected.plan.aperture, baseline.plan.aperture)
  assert.notEqual(corrected.revisionDigest, originalTrim.revisionDigest)
  assert.equal(corrected.evidence.architecturalAdoption, false)
})

test('a missing section component or finite roof gap withholds the number and a moved header blocks the top going', async () => {
  const { finishedEastTrim } = await documents
  const input = finishedEastTrim.stages.stairRoute.case
  const loftOption = input.loftOption!
  const continuity = loftOption.continuity!
  const finishedSection = continuity.finishedSection!
  const solve = (changes: Partial<typeof finishedSection>) => proof(compileStairRoute({ ...input,
    loftOption: { ...loftOption, continuity: { ...continuity, finishedSection: { ...finishedSection, ...changes } } },
  }))
  const header = finishedSection.solids.find(solid => /header/.test(solid.id))!
  assert.ok(header)
  const missing = solve({ solids: finishedSection.solids.filter(solid => solid !== header) })
  assert.equal(missing.state, 'unavailable')
  assert.equal(missing.minimum, null)
  const gap = solve({ roof: { ...finishedSection.roof, coverageXYWHMm: [[400, 4200, 3000, 4400]] } })
  assert.equal(gap.state, 'unavailable')
  assert.equal(gap.minimum, null)
  const shifted = { ...header, xywhMm: [header.xywhMm[0], 4022.5, header.xywhMm[2], header.xywhMm[3]],
    topMm: 6680 } as const
  const conflict = solve({ solids: finishedSection.solids.map(solid => solid === header ? shifted : solid) })
  assert.equal(conflict.state, 'trial-conflict')
  assert.equal(conflict.minimum!.objectId, header.id)
  const unrelated: StairRouteGeometry = { ...input, id: `${input.id}/different-label` }
  assert.deepEqual(proof(compileStairRoute(unrelated)), proof(compileStairRoute(input)))
})
