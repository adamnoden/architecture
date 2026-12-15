import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { evaluateWestLoftMidlandingBearing } from './west-loft-midlanding-bearing.mjs'

test('direct gallery route fails before a member depth is applied', () => {
  const r = evaluateWestLoftMidlandingBearing()
  assert.deepEqual(r.controls.directGalleryCrossing, {
    galleryRequiredTopMm: 5450, galleryMaximumClearanceMm: 1631,
    deficitBeforeMemberDepthMm: 369, verdict: 'REJECT_HEADROOM',
  })
})

test('reject the archived post and withhold all unbound alternatives', () => {
  const r = evaluateWestLoftMidlandingBearing()
  assert.deepEqual(r.controls.archivedPostThroughLowerLanding, {
    intersectsLowerLanding: true, verdict: 'REJECT_LANDING_ENVELOPE_AND_UNBOUND_BASE',
  })
  assert.deepEqual(r.controls.rearDryPartition, {
    distanceToAxisMm: 62.5, verdict: 'NO_STRUCTURAL_RECEIVER',
  })
  assert.deepEqual(r.grossBoundsNotFit, { toWalkingBandMm: 182.5, toPayloadProjectionMm: 132.5 })
  assert.equal(r.evidenceBasis, 'PINNED_NOMINAL_COMPARISON_CONSTANTS')
  assert.equal(r.liveDesignRead, false)
  assert.equal(r.admittedBearing, null)
  assert.equal(r.verdict, 'HOLD_NO_SOURCE_BOUND_INBOARD_BEARING')
})

test('standalone comparison CLI emits the same complete receipt', () => {
  const path = fileURLToPath(new URL('./west-loft-midlanding-bearing.mjs', import.meta.url))
  const proc = spawnSync(process.execPath, [path], { encoding: 'utf8' })
  assert.equal(proc.status, 0, proc.stderr)
  assert.deepEqual(JSON.parse(proc.stdout), evaluateWestLoftMidlandingBearing())
})
