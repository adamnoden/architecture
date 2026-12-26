import test from 'node:test';import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetHouseWetZone} from './wet-house-wet-zone.mjs'
import {compareWetHouseCombinedAccess} from './wet-house-combined-access.mjs'
const s=bindWetHouseSources(),wet=compareWetHouseWetZone(s),r=compareWetHouseCombinedAccess(s,wet)
test('same-state west route needs west widening at BOTH arches, preceding access comparison insufficient',()=>{
 assert.equal(r.maximumRawWestJambMm,9610.974299)
 assert.deepEqual(r.archRows.map(x=>x.minimumRequiredWestExpansionMm),[639.025701,39.025701])
 assert.equal(r.oldWidenedUtilityTrial9620.rawWidthDeficitMm,9.025701)
 assert(r.archRows.every(x=>x.trialWestIntervalMm>=700&&x.rawWestPierMm===310&&x.physicalStructuralAndFittedFrame===null))
})
test('even integer 9610 alternative collides with independent cold and incumbent washer removal',()=>{
 assert.equal(r.checks[0].minimumPipeReserveMm,-51.067133);assert.equal(r.checks[0].minimumFixtureReserveMm,-335);assert.equal(r.checks[0].fixtureRows.find(v=>v.id==='washerFirstRest').reserveMm,-246);assert.equal(r.checks[0].fixtureRows.find(v=>v.id==='electricalWorkingField').reserveMm,-335);assert.equal(r.checks[1].fixtureRows.find(v=>v.id==='cylinder').reserveMm,-335)
 assert.equal(r.checks[1].minimumPipeReserveMm,-146.5)
 assert(r.checks[1].pipeRows.some(v=>v.id==='retained-cold/plant'&&v.reserveMm<0))
 assert.equal(r.completeRouteProved,false);assert.equal(r.physicalAcceptance,false)
})
test('one mm further east loses raw passage',()=>{const n=compareWetHouseCombinedAccess(s,wet,9611);assert(n.archRows.every(x=>x.trialWestIntervalMm<700));assert.equal(n.operationalPermission,false)})
