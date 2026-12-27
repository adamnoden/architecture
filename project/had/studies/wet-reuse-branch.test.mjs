import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compareReuseBranch} from './wet-reuse-branch.mjs'
const read=p=>JSON.parse(readFileSync(new URL(p+'-result.json',import.meta.url)))
const g115=read('wet-detached'),g114=read('wet-exterior'),g112=read('wet-dry')
const a=compareReuseBranch(g115,g114,g112)
test('source packet east face, retained cold/riser and all four duties bind',()=>{
 assert.equal(a.geometry.nominalFaceX,10511)
 assert.deepEqual(a.geometry.stations.map(q=>q.point),[[10511,4230,2945],[10511,4460,2945],[10511,4690,2945],[10511,4920,2945]])
 assert.deepEqual(a.retained.cold,g114.sameState.retainedCold)
 assert.deepEqual(a.retained.windows,g115.sameState.houseWindows)
 assert.equal(a.retained.oldColdEntryIndependent,true)
 assert.equal(a.retained.walkwayUtilityCarrier,false)
 assert.equal(a.retirement.perDuty.length,4)
})
test('zero-travel radial screen not sufficient for complete fitted east withdrawal',()=>{
 const [r,small,west,full]=a.cases
 assert.equal(r.minimumZeroTravelEscapeReserveMm,-50.025701)
 assert.equal(a.bounds.rawZeroTravelRadiusLimitMm,66.974299)
 assert.equal(r.minimumFreeOfFaceEscapeReserveMm,-182.025701)
 assert.equal(small.minimumZeroTravelEscapeReserveMm,0)
 assert.equal(small.minimumFreeOfFaceEscapeReserveMm,-81.974299)
 assert.equal(west.minimumZeroTravelEscapeReserveMm,0)
 assert.equal(west.minimumFreeOfFaceEscapeReserveMm,-132)
 assert.equal(west.faceInsideRetainedPacketMm,50.025701)
 assert.equal(a.bounds.fullyClearEastPullRadiusLimitMm,25.987149)
 assert(Math.abs(full.minimumFreeOfFaceEscapeReserveMm)<1e-6)
 assert(a.cases.every(q=>q.qualified===false))
})
test('bounded aligned raised reach still fails overhead allowance and independent platform',()=>{
 for(const q of a.cases){
  assert(q.reach.floorReachMm>q.reach.sourceReachMm)
  assert(q.reach.sourceDeckReachMm<q.reach.sourceReachMm)
  assert(q.reach.allowableMinDeckFromReachMm>q.reach.maximumDeckAtSourceHeadMm)
  assert.equal(q.reach.independentReachQualified,false)
 }
 assert.equal(a.cases[0].reach.headAllowanceDeficitMm,58.569317)
 assert.equal(a.cases[2].reach.headAllowanceDeficitMm,113.289236)
 assert.equal(a.independentActorAndEscape.optimisticIndependentSideBySideDeficitMm,357.474299)
 assert.equal(a.ownerReachComparator.deficitMm,77.277)
})
test('all 3 motion stages include native sleeve/box conflicts and retained pipe siblings',()=>{
 const r=a.cases[0]
 assert(r.minimumStaticStraightNonOwnReserveMm<0)
 assert(r.minimumStraightSiblingReserveMm<0)
 assert(r.minimumAllLoweringNonOwnReserveMm<15)
 assert(r.stations.every(q=>q.releaseStages.length===3))
 for(const op of r.stations) for(const stage of op.releaseStages){
  assert(stage.boxes.some(q=>q.id==='native-packet/2'))
  assert(stage.pipes.some(q=>q.id==='retained-cold/plant'))
 }
 assert(a.retirement.perDuty.every(q=>q.verifiedZeroPressure===null&&q.independentStationaryTailCapture===null))
})
test('adversarial packet and cold source drift rejected; no claimed hardware or pressure',()=>{
 const p=structuredClone(g114);p.wet.retainedBoxes.find(v=>v.id==='native-packet/2').box[3]++
 assert.throws(()=>compareReuseBranch(g115,p,g112))
 const c=structuredClone(g114);c.sameState.retainedCold[0][0]++
 assert.throws(()=>compareReuseBranch(g115,c,g112))
 assert.throws(()=>compareReuseBranch(g115,g114,g112,{...a.actual,actualMatchedFittingAndTool:true}))
 const v=structuredClone(g112);v.trunk.pressureDrainage.sourceFlow.verifiedSupply=true
 assert.throws(()=>compareReuseBranch(g115,g114,v))
 assert.equal(a.pressure.sourceFlow.litresPerMinute,65)
 assert.equal(a.pressure.sourceFlow.verifiedSupply,false)
 assert.equal(a.pressure.allFourIndoorPressureJointsRequireAccessibleIsolation,true)
 assert.equal(a.physicalAcceptance,false)
 assert.equal(a.completeRouteProved,false)
})
