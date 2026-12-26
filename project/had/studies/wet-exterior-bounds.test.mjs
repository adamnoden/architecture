import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bindExteriorSources} from './wet-exterior-sources.mjs'
import {exteriorReservationBounds} from './wet-exterior-bounds.mjs'
const b=bindExteriorSources(),r=exteriorReservationBounds(b)
test('unbroken rack and 700 east strip cannot coexist with riser; no rigid rectangle credited',()=>{
 assert.equal(r.rackRiserOverlapMm2,147000);assert.equal(r.rawIncompatibilityMm,209.5)
 assert.equal(r.indoor.remainingIfGaugeOccupiesMm,20.5);assert.equal(r.indoor.separateActorAndGaugeDeficitMm,679.5)
})
test('dock deletion does not cure leaf, south stage, north receiver and external concurrent escape',()=>{
 assert.equal(r.exterior.oldDockOverlapMm2,2583000);assert.equal(r.exterior.oldLeafHeatPumpOverlapMm2,10296)
 assert.equal(r.exterior.southStageWestRaw,160);assert.equal(r.exterior.southStageEastRaw,50);assert.equal(r.exterior.northReceiverWestRaw,410)
 assert.equal(r.exterior.eastActorAndGaugeShortMm,470)
})
