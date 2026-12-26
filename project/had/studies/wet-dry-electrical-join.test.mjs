import test from 'node:test';import assert from 'node:assert/strict'
import {bindWetDrySources} from './wet-dry-sources.mjs'
import {compareElectricalJoin} from './wet-dry-electrical-join.mjs'
const b=bindWetDrySources(),h={outer:[1000,-3550,3009,2209],room:[1429.5,-3120.5,2150,1350],board:[1454.5,-2070.5,650,300]}
const r=compareElectricalJoin(b,h,b.wet.wetZone.routes)
test('actual source still enters east and powers all named branches; no cabinet-only retirement',()=>{
 assert.deepEqual(r.oldSupplyOrigin,[12000,2200,1500]);assert.deepEqual(r.oldPVSource,[10000,6000,7200]);assert.equal(r.comparisons.length,4);assert(r.comparisons.every(c=>c.retirementAllowed===false));assert.equal(r.declaredWestSupplyOrigin,null)
})
test('external direct transverse axis intersects independent canopy and low hall crossover remains rejected',()=>{
 assert(r.directOuterSouthCrossing.planIntersectionWithPedestrianBand);assert.equal(r.directOuterSouthCrossing.overlapAlongAxisMm,1500);assert.equal(r.directCrossHouseLowRoute.northDeficitMm,185)
})
test('fictional independent new supply or completed PV cutover rejects',()=>{
 assert.throws(()=>compareElectricalJoin(b,h,b.wet.wetZone.routes,{actual:{newProviderSupply:'assumed'}}),/Cannot invent/)
 assert.throws(()=>compareElectricalJoin(b,h,b.wet.wetZone.routes,{actual:{verifiedCutoverBeforeWetService:true}}),/Cannot invent/)
})
