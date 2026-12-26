import test from 'node:test'
import assert from 'node:assert/strict'
import {compareWetDry} from './wet-dry.mjs'
import {drawWetDry} from './wet-dry-drawings.mjs'
const {result:r,source}=compareWetDry()
test('one exact coordinated state retains local niche, separate cold, wet bay and all rejected operations',()=>{
 assert.deepEqual(r.sameState.dryHost,r.feeder.choice.host)
 assert.equal(r.sameState.escapeReserveMm,17.5);assert.equal(r.sameState.independentColdRetained,true)
 assert.deepEqual(r.sameState.wetRack,[9960,3905.9,1130,1758]);assert.deepEqual(r.sameState.wetAisle,[9960,3905.9,1130,700])
 assert.equal(r.feeder.operations.podAisleOverlapMm2,18900)
 assert(r.trunk.staticMinima.nativePacket>=15);assert(r.trunk.access.internalApproach.westShortfallMm>0)
 assert(r.electrical.comparisons.find(v=>v.id==='PV-generation').clearances.some(v=>v.axisGapToWetEnvelopeMm<0))
 assert(r.electrical.directOuterSouthCrossing.canopyRows.some(v=>v.axisGapMm<=0))
 for(const k of ['completeRouteProved','physicalAcceptance','siteAcceptance','operationalPermission','adoptedHouse'])assert.equal(r[k],false)
 assert(Object.values(r.actual).every(v=>v===null))
})
test('drawings derive from same explicit layout and held route, not a parallel selected compiler',()=>{
 const d=drawWetDry(r,source)
 assert(Object.values(d).every(v=>v.includes('NOT FOR CONSTRUCTION')&&!v.includes('NaN')&&!v.includes('undefined')))
 assert(d['wet-dry-plan.svg'].includes('700 aisle'));assert(d['wet-dry-section.svg'].includes('3706.75'))
})
