import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetDedicatedBayProvenance} from './wet-dedicated-bay-provenance.mjs'
import {compareWetDedicatedBaySupport,supportSettings as S} from './wet-dedicated-bay-support.mjs'
const {sourceReceipt:r,geometry:g}=bindWetDedicatedBayProvenance()
const run=(s=S)=>compareWetDedicatedBaySupport(r,g,s)
test('opposed support load points and pad reservation',()=>{
 const q=run();assert.equal(q.noCantileverVerticalUnitComparison,true);assert.equal(q.padReservationClear,true)
 assert.equal(q.transverseSpanMm,890);assert.equal(q.longitudinalSpanMm,2450)
 assert(q.stationLoadPoints.every(p=>p.unitDownwardReactions.every(v=>v>0)))
 assert.equal(q.independentStationaryAndMovingCaptureProved,false)
})
test('moving north pad 40 mm south defeats protected feeder',()=>{
 const q=run({...S,y:[-4430,-2020]});assert.equal(q.padReservationClear,false)
 assert(q.padChecks.some(p=>p.feederMarginMm<=0))
})
test('inside axes cannot be replaced by single-sided loading',()=>{
 const q=run({...S,x:[12335,12500]});assert.equal(q.noCantileverVerticalUnitComparison,false)
 assert(q.stationLoadPoints.some(p=>!p.noNegativeUnitVerticalReaction))
})
test('old full-length rest cannot fit; actual missing items stay null',()=>{
 const q=run();assert.equal(q.oldRest.fitsBayEvenOnDiagonal,false)
 assert.equal(q.catalogues.matching32,null);assert.equal(q.catalogues.actualWrenchCounterholdPressAndPilotSweeps,null)
 assert(Object.values(q.actual).every(v=>v===null));assert.equal(q.completeRetentionProved,false)
})
