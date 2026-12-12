import assert from 'node:assert/strict'
import test from 'node:test'
import { rmSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compareCatchEnd, readCatchEndStudy } from './east-catch-end.mjs'

const { study, sources } = readCatchEndStudy()

test('retains the rejected direct pipe and clears the proposed independent end locally', () => {
  const result = compareCatchEnd(study, sources)
  assert.deepEqual(result.existing.wallContactsX.map(x => x.toFixed(3)),
    ['12582.720', '12587.140', '12696.167', '12700.587'])
  assert.equal(result.existing.sharedPoolExceedsReceivingLimitMm, 50)
  assert.equal(result.status, 'local-geometry-clears-downstream-operation-withheld')
  assert.equal(result.proposal.socketInvert.toFixed(3), '-1153.385')
  assert.equal(result.proposal.straightRunRemovedMm, 1405)
  assert.equal(result.proposal.margins.fittingToChutePlanMm, 25)
  assert.equal(result.proposal.margins.chamberToMainBasinPlanMm, 290)
  assert.equal(result.proposal.remainingAirGapMm, 125)
  assert.equal(result.proposal.clearIndependentContinuationProved, false)
  assert.equal(result.proposal.blockedLocalChamberOperationAllowed, false)
  assert.equal(result.proposal.qualifiedFirstHarmZMm, null)
})

test('a separate chamber loses its local case when both routes reach the blocked main basin', () => {
  const trial = structuredClone(study)
  const control = compareCatchEnd(study, sources)
  trial.chamber.destination = control.existing.mainReceiverId
  const result = compareCatchEnd(trial, sources)
  assert.deepEqual(result.proposal.margins, control.proposal.margins)
  assert.equal(result.status, 'rejected-declared-comparison')
  assert.deepEqual(result.adverse, ['shared-east-main-basin-destination'])
  assert.equal(result.proposal.ifSharedPoolExceedsProposedLimitMm, 85)
  trial.chamber.destination = control.existing.mainReceiverId + ' '
  assert.throws(() => compareCatchEnd(trial, sources), /destination ID or null/)
  trial.chamber.destination = control.existing.mainReceiverId + '\n'
  assert.throws(() => compareCatchEnd(trial, sources), /destination ID or null/)
  trial.chamber.destination = control.existing.mainReceiverId.toLowerCase()
  assert.throws(() => compareCatchEnd(trial, sources), /destination ID or null/)
  trial.chamber.destination = 'UNVERIFIED-DIFFERENT-SITE-OUTFALL'
  assert.equal(compareCatchEnd(trial, sources).proposal.clearIndependentContinuationProved, false)
  assert.equal(compareCatchEnd(trial, sources).proposal.physicalOperationProved, false)
})

test('raises local water and moves the entire end assembly until separate geometry margins fail', () => {
  const highWater = structuredClone(study)
  highWater.chamber.maximumLocalWaterZMm += 10
  const raised = compareCatchEnd(highWater, sources)
  assert.equal(raised.proposal.remainingAirGapMm, 115)
  assert.deepEqual(raised.adverse, ['reduced-air-gap'])

  const moved = structuredClone(study)
  moved.transition.socketX += 30
  moved.transition.outletXYZ[0] += 30
  moved.transition.envelopeXYZUVW[0] += 30
  moved.chamber.outerXYWH[0] += 30
  const shifted = compareCatchEnd(moved, sources)
  assert.equal(shifted.proposal.margins.fittingToChutePlanMm, -5)
  assert.equal(shifted.proposal.margins.chamberToChutePlanMm, -15)
  assert.deepEqual(shifted.adverse, ['fittingToChutePlanMm', 'chamberToChutePlanMm'])
  assert.deepEqual(shifted.existing, raised.existing)
})

test('missing or stale bytes and an unsupported source alignment refuse the comparison', () => {
  const directory = mkdtempSync(join(tmpdir(), 'east-catch-end-'))
  try {
    const file = join(directory, 'stage.json')
    const stale = structuredClone(study)
    const [path] = Object.keys(stale.sourceBlobs)
    stale.sourceBlobs[path] = '0'.repeat(40)
    writeFileSync(file, JSON.stringify(stale))
    assert.throws(() => readCatchEndStudy(file), /Missing or stale east catch source binding/)
    delete stale.sourceBlobs[path]
    writeFileSync(file, JSON.stringify(stale))
    assert.throws(() => readCatchEndStudy(file), /Missing or stale east catch source binding/)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
  const moved = structuredClone(sources)
  moved.rwt.east.terminal.farLip[1] += 100
  assert.throws(() => compareCatchEnd(study, moved), /coincident, straight falling HAD\/MAT catch/)
})
