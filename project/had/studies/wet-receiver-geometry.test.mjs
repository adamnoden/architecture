import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetReceiverProvenance} from './wet-receiver-provenance.mjs'
import {compareWetReceiverGeometry,optimisticBearingHull,settings} from './wet-receiver-geometry.mjs'
const source=bindWetReceiverProvenance(), result=compareWetReceiverGeometry(source)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)
test('pinned mast clears the finite fan but intersects actual RWT cartridge and loses phase separation',()=>{
 close(Math.min(...Object.values(result.pinned.routeRadialSettingMargins)),15.43548255);close(Math.min(...Object.values(result.pinned.routeMargins)),14.94645875);assert.equal(result.pinned.cartridgeOverlapArea,6350)
 assert.equal(result.pinned.planMargins.cartridge,-83.5);assert(result.pinned.reentry.find(c=>c.id==='E-fixed-service-platform-1').margin<0)
 assert.equal(result.pinned.screenMeetsReserve,false);assert.equal(result.singleFootHull.allInside,false)
})
test('shortening against actual cartridge and proxy tool does not restore a dry independently supported footprint',()=>{
 assert.deepEqual(result.shortened.bodyOnly.mast,[12153,5983,200,550]);assert.deepEqual(result.shortened.candidate.mast,[12153,5983,200,482])
 assert.equal(result.platform.limitY,5965);assert.equal(result.platform.westMaxLength,-18);assert.equal(result.platform.movePlatformNorthForWestCandidate,500)
 for(const id of ['E-fixed-service-platform-1','E-track-post-12250-6350','RWT-east-wet-lane-bypass'])assert(result.shortened.candidate.reentry.find(c=>c.id===id).margin<0)
 assert.equal(result.shortened.candidate.screenMeetsReserve,false)
})
test('opposed east support needs explicit heat-pump reservation shift; all 620 sweeps and retained paths clear',()=>{
 assert.deepEqual(result.east.B,[12978,5385,200,650]);assert.equal(result.east.shift,213);assert.equal(result.east.shiftedB.planMargins.heatPump,15);assert.equal(result.east.oneMmLess.planMargins.heatPump,14)
 assert.equal(result.platform.eastMaxLength,580);assert.equal(result.east.shiftedB.screenMeetsReserve,false)
 for(const q of [result.pinned,result.shortened.candidate,result.east.shiftedB]){assert.equal(Object.keys(q.sweepMargins).length,4);assert(Math.min(...Object.values(q.sweepMargins),...Object.values(q.retainedPathMargins))>0)}
})
test('optimistic combined support footprint only, setting plus inset defeats heating-return, not a rated support',()=>{
 close(result.east.hull10.minimum,8.09766879);close(result.east.hull20.minimum,-5.86789016);assert(result.east.hull10.allInside);assert(!result.east.hull20.allInside)
 assert.throws(()=>optimisticBearingHull([[0,0,2,2]],[[1,1]],1),/inset consumes/);assert.equal(result.completeReceiverProved,false)
})
test('dry stance and a nominal side lane cannot reach all isolated tails',()=>{
 close(result.dry.shiftedPocketUpperBound,-99.02697973);assert.equal(result.dry.westStripWidth,410);assert.equal(result.dry.eastStandingShift,848)
 assert.deepEqual(result.dry.reach,[1111,796,571,796]);assert.equal(result.dry.completeDryRenewal,false)
})
test('reserve changes recompute, while missing actual reentry withdraws the comparison and actuals remain null',()=>{
 const edited=compareWetReceiverGeometry(source,{...settings,reserve:14});assert(edited.east.shift<result.east.shift);assert.equal(edited.completeReceiverProved,false)
 assert.throws(()=>compareWetReceiverGeometry({...source,geometry:{...source.geometry,reentryChecks:source.geometry.reentryChecks.slice(1)}}))
 assert(Object.values(result.actual).every(v=>v===null));assert.equal(result.physicalAcceptance,false)
})
