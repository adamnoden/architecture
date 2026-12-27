import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {recomputeReuse,admitReuse,drawReuse} from './wet-reuse.mjs'
const exact=()=>JSON.parse(readFileSync(new URL('wet-reuse-result.json',import.meta.url)))
test('fresh bound rerun reproduces complete comparison and every final SVG',()=>{
 const r=recomputeReuse()
 assert.deepEqual(r,exact())
 for(const [name,svg] of Object.entries(drawReuse(r)))assert.equal(readFileSync(new URL(name,import.meta.url),'utf8'),svg)
 assert.equal(Object.keys(r.sourceAccount.preserved).length,133)
 assert.equal(r.sourceAccount.strFamilyDrift.phaseRows,74)
 assert.equal(r.wet.retainedObstacleCount,43)
 assert.deepEqual(r.wet.actor.foot,r.dry.escape.sourceFoot)
 assert.equal(r.wet.area.changeMm2,25744)
 assert.equal(r.dry.escape.extentShortfallMm,728)
 assert.equal(r.completeRouteProved,false)
})
test('caller-mutated lane and source evidence cannot be admitted',()=>{
 for(const mutate of [
 r=>r.wet.operations.at(-1).minimumMm=15,
 r=>r.branch.cases[0].minimumFreeOfFaceEscapeReserveMm=0,
 r=>r.dry.escape.extentShortfallMm=0,
 r=>r.sourceAccount.strFamilyDrift.phaseRows=73,
 r=>r.operationalPermission=true,
 ]){
  const r=exact();mutate(r);assert.throws(()=>admitReuse(r),/independent source-fed/)
 }
})
