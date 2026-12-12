import assert from 'node:assert/strict'
import test from 'node:test'
import { compareEmergencyGround, readEmergencyStudy } from './east-ground-emergency.mjs'

const source = readEmergencyStudy()

test('the separate open receiver clears the declared local screening geometry only', () => {
  const result = compareEmergencyGround(source)
  assert.equal(result.status, 'unassessed')
  assert.deepEqual(result.failures, [])
  assert.deepEqual(result.rows.map(row => [row.flowLps, row.archivedBoundaryHeadReserveMm.toFixed(3)]),
    [[3.60375, '10.109'], [4.43895, '6.827']])
  assert.equal(result.margins.highBasinToOrdinaryMm, 415)
  assert.equal(result.observation.optical, 'within-declared-optical-comparison')
  assert.equal(result.observation.approach, 'within-declared-occupied-volume-comparison')
  assert.deepEqual([result.actualSiteDestinationIndependence, result.actualNormalState, result.actualBlockedState,
    result.warningBeforeHarm, result.wholeRouteAdmission],
  ['unassessed', 'unassessed', 'unassessed', 'unassessed', 'withheld'])
})

test('reusing the blocked destination rejects even with unchanged head and optical checks', () => {
  const control = compareEmergencyGround(source)
  const failed = compareEmergencyGround(source, { emergencyTerminalId: source.study.normalTerminalId })
  assert.deepEqual(failed.failures, ['shared-blocked-destination'])
  assert.deepEqual(failed.rows, control.rows)
  assert.deepEqual(failed.observation, control.observation)
  const higher = compareEmergencyGround(source, { farWaterZMm: -1620 })
  assert.equal(higher.rows[1].archivedBoundaryHeadReserveMm.toFixed(3), '-12.911')
  assert.deepEqual(higher.failures, ['higher-tailwater-consumes-high-channel-head'])
})

test('an invisible witness and a hypothetical first opening each reject without assuming actual harm', () => {
  for (const observation of [{ targetXMm: 16000 }, { opaqueGuard: true }]) {
    const failed = compareEmergencyGround(source, { observation })
    assert.equal(failed.observation.optical, 'rejected-occluded')
    assert.deepEqual(failed.failures, ['unsafe-or-occluded-observation'])
  }
  const earlier = compareEmergencyGround(source, { observation: { hypotheticalFirstHarmZMm: -1325 } })
  assert.deepEqual(earlier.failures, ['hypothetical-connected-opening-first'])
  assert.equal(earlier.firstHarm.actualFirstHarmZMm, null)
})

test('absent, wrong-datum and null-sill evidence keep actual first harm unassessed', () => {
  const result = compareEmergencyGround(source)
  const incompatible = compareEmergencyGround(source, { firstHarmEvidence: { datum: 'house-absolute', sillXYZMm: [12000, 6900, 530] } })
  const absentZ = compareEmergencyGround(source, { firstHarmEvidence: { datum: result.datum, sillXYZMm: [12000, 6900, null] } })
  for (const row of [result, incompatible, absentZ]) {
    assert.equal(row.firstHarm.status, 'unassessed')
    assert.equal(row.firstHarm.actualFirstHarmZMm, null)
    assert.equal(row.warningBeforeHarm, 'unassessed')
  }
  assert.equal(result.firstHarm.reason, 'actual-cut-and-flood-connection-absent')
  assert.equal(incompatible.firstHarm.reason, 'occupied-ground-ffl-basis-absent-or-incompatible')
  assert.equal(absentZ.firstHarm.reason, 'sill-or-susceptible-entry-xyz-absent')
})
