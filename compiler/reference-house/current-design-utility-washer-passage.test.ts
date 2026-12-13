import assert from 'node:assert/strict'
import test from 'node:test'
import { runUtilityWasherPassage } from './current-design/assemblies/utility-washer-passage.js'

const result = runUtilityWasherPassage()

// This historical obstacle is a negative control on the selected occupied plan.
test('fixed W9 excludes every upright floor-level yaw at the utility north face', () => {
  const { fixedW9, vestibule } = result
  assert.deepEqual(fixedW9.cut.feasibleCentreX, [10576, 10824])
  assert.equal(fixedW9.cut.blocked, true)
  assert.ok(fixedW9.cut.w9ExclusionX[1] - fixedW9.cut.feasibleCentreX[1] > 156)
  assert.ok(fixedW9.fixedLegs[1]!.contacts.includes('fixed-W9'))
  assert.deepEqual(vestibule.strips, [880, 447.5])
  assert.equal(vestibule.depth, 956)
  assert.deepEqual(vestibule.stripsRejectBody, [true, true])
  assert.deepEqual(vestibule.westTrial.pierOverlapMm, [200, 194])
  assert.deepEqual(vestibule.westTrial.parkedLeafOverlapMm, [682, 44])
})

test('moving W9 north frees its old footprint but rejects the service host', () => {
  const { northW9 } = result
  assert.deepEqual(northW9.northBodyOverlap.buffer, [375, 503])
  assert.deepEqual(northW9.northBodyOverlap.controls, [510.5, 263.5])
  assert.deepEqual(northW9.northFrontOverlap.cylinderWork, [745, 178])
  assert.equal(northW9.hostBlocked, true)
  assert.ok(northW9.northBound.continuousUpperBoundMm < 451)
  assert.ok(northW9.northBound.stationaryOnlyUpperBoundMm > 503)
  assert.equal(northW9.centreInset, 1.5)
  assert.equal(northW9.requiredDisk, 503)
})

test('bare east rest is useful in plan; temporary Plant access and handled geometry are withheld', () => {
  const { bare, geometry } = result
  assert.deepEqual(geometry.path, [[10375, 1800], [10700, 1800], [10700, 3125], [11220.25, 3125]])
  assert.deepEqual(geometry.restTwo, [10921.25, 2825, 598, 600])
  assert.deepEqual(bare.legs.map(leg => leg.closest.distanceMm), [100, 100, 51.25])
  assert.equal(bare.planPass, true)
  assert.equal(bare.jambReserveEachMm, 124)
  assert.equal(bare.operatorRestClearanceMm, 51.25)
  assert.equal(geometry.overheadElbow.reserveAboveBareBodyMm, 1967)
  assert.equal(bare.temporaryConcurrentOperatorBlocked, true)
  assert.equal(bare.alignedOperatorCut.allAlignedCrossingsBlockOperator, true)
  assert.equal(bare.handledEnvelope, null)
  assert.equal(bare.independentSupport, null)
  assert.equal(bare.loadedHandlingPass, false)
})

test('importing the historical buffer move blocks the corridor and east rest', () => {
  assert.deepEqual(result.adverse.movedBuffer, [10920.5, 2772, 650, 650])
  assert.ok(result.adverse.hostileLegs[1]!.contacts.includes('historical-moved-buffer'))
  assert.ok(result.adverse.hostileLegs[2]!.contacts.includes('historical-moved-buffer'))
})
