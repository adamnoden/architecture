import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compareDetached,reconcileDetached,drawDetached} from './wet-detached.mjs'
const {result:r,source:b}=compareDetached()
test('full one-source detached maintenance comparison exact byte replay, all physical/operational states held',async()=>{
 assert(readFileSync(new URL('./wet-detached-result.json',import.meta.url),'utf8')===JSON.stringify(r)+'\n','Stale generated result')
 const drawings=await drawDetached(r,b);assert.equal(Object.keys(drawings).length,8)
 for(const [filename,svg] of Object.entries(drawings)){
  assert.equal(readFileSync(new URL(filename,import.meta.url),'utf8'),svg)
  assert(!svg.includes('clipPath'),'Full panels, no hidden clipping')
 }
 assert.equal(Object.keys(r.sourceAccount.preserved).length,100)
 assert.equal(r.sameState.selectedSourceChanged,false)
 assert(r.sameState.retainedHouseColdIndependent&&r.sameState.walkwayPedestrianOnly)
 for(const k of ['physicalAcceptance','siteAcceptance','completeRouteProved','operationalPermission','adoptedHouse'])assert.equal(r[k],false)
})
test('one-mm mixed wet or dry lane source, gauge receiver, protected approach and false adoption fail',()=>{
 const exercise=mutate=>{
  const [wet,dry,interfaces,coord]=structuredClone([r.wet,r.dry,r.interfaces,r.coordination]);mutate(wet,dry,interfaces,coord)
  assert.throws(()=>reconcileDetached(b,wet,dry,interfaces,coord))
 }
 for(const mutate of [(w)=>w.cell[0]++,(w)=>w.gaugeFieldOutside[1]++,(w)=>w.actor.actorFullPath[2][1]++,(w,d)=>d.host.outer[1]++,(w,d)=>d.route.points.at(-3)[0]++,(w,d)=>d.routeToFoot.protectedFrontRoute.at(-1)[2]++,(w,d,i)=>i.source.retainedCold[0][0]++,(w,d,i)=>i.escape.sourceFoldedApproach.routeClearOfDryBuildings=true,(w,d,i,c)=>c.dry.host[0]++,(w,d)=>d.physicalAcceptance=true,(w,d,i)=>i.actual.actualSite='invented',(w)=>w.operations[0].stages[0].settingSweep[0]++,(w)=>w.portals.bodyAdverseHeadReserveMm=100,(w,d)=>d.coils.receiver[0]++,(w,d)=>d.route.segments[3].from[0]++,(w,d,i,c)=>c.dry.impacts[2].stationOverlapMm2=0,(w,d,i)=>delete i.actual[Object.keys(i.actual)[0]],(w,d,i)=>i.wetConnection.routeFamilies[1].routes[0].vertices.at(-1)[0]++])exercise(mutate)
})
test('direct operation cannot claim actual exit when both new dry buildings intercept retained folded route',()=>{
 assert.deepEqual(r.sameState.actualFoldedFoot,[1500,-600,-1800])
 assert.equal(r.sameState.protectedRampObstructedByBothDryBuildings,true)
 assert.equal(r.interfaces.escape.sourceFoldedApproach.completeProtectedEscape,false)
 assert.equal(r.coordination.wet.workingOverlapMm2,1537718)
 assert.equal(r.coordination.dry.stationFlightOverlapMm2,6492900)
 assert.equal(r.coordination.dry.hostFlightOverlapMm2,5321481)
 assert.equal(r.actual.siteAndGrade,null)
})
