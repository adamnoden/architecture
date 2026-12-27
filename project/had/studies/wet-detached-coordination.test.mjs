import assert from 'node:assert/strict'
import test from 'node:test'
import {bindDetachedSources} from './wet-detached-sources.mjs'
import {compareDetachedCoordination} from './wet-detached-coordination.mjs'
const b=bindDetachedSources(), r=compareDetachedCoordination(b)
test('cell cannot clear current working and canopy territories simply by sliding south',()=>{
 assert.equal(r.wet.workingOverlapMm2,1537718)
 assert.deepEqual([r.wet.westGapMm,r.wet.southGapMm,r.wet.eastGapMm],[35,35,314])
 assert.equal(r.wet.minimumSouthShiftForWorkingClearMm,497);assert.equal(r.wet.southCanopyOverlapAtWorkingClearMm,462)
 assert.equal(r.wet.minimumSouthShiftForNorthReceivingBelowWorkingMm,1187)
 assert.equal(r.wet.southCanopyOverlapAtNorthReceivingClearMm,1152)
 assert.equal(r.wet.rawDeficitFor700AlongsideMm,351)
})
test('actual folded ramp not superseded by earlier incomplete front projection; both detached dry structures block it',()=>{
 assert.equal(r.dry.stationFlightOverlapMm2,6492900)
 assert.equal(r.dry.hostFlightOverlapMm2,5321481)
 assert.deepEqual(r.dry.foot,[1500,-600,-1800])
 assert.equal(r.dry.stationYAxisIntersectsFlight.length,1)
 assert.equal(r.canopy.dryHostBlocksProtectedRamp,true)
 assert.equal(r.canopy.dryStationBlocksProtectedRamp,true)
 assert.deepEqual(r.canopy.canopyHouseEndpoint,[6000,-1500])
 assert.equal(r.canopy.canopyStopsBeforeThresholdMm,1500)
 assert.equal(r.canopy.actualContinuousProtectedJoint,null)
})
test('owner coordinate perturbation changes the calculated obstruction, not the historical source',()=>{
 const b2={...b,geometry:structuredClone(b.geometry)}
 b2.geometry.wetCell[1]-=50
 const changed=compareDetachedCoordination(b2);assert.equal(changed.wet.workingOverlapMm2,1537718-50*3094);assert.equal(changed.wet.minimumSouthShiftForWorkingClearMm,447)
 assert.equal(r.wet.workingOverlapMm2,1537718)
 assert.equal(changed.dry.stationFlightOverlapMm2,r.dry.stationFlightOverlapMm2)
})
