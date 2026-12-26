import test from 'node:test'
import assert from 'node:assert/strict'
import {readWetSouthEntrySources,compareWetSouthEntry} from './wet-south-entry.mjs'
import {compareWetSouthInterior,wetSouthInteriorSettings as s} from './wet-south-interior.mjs'
const a=readWetSouthEntrySources(),e=compareWetSouthEntry(a),v=compareWetSouthInterior(e,a)
test('four distinct connected candidate axes traverse the two retained rough apertures and all source sweeps',()=>{
 assert.equal(v.allRepresentedInstalledMarginsMeet15,true)
 assert.equal(v.routes.length,4);assert.equal(v.partitions.length,2)
 assert.deepEqual(v.routes.map(r=>r.vertices[0]),e.staggered.routePorts.map(p=>[p.xMm,e.staggered.transitionY,p.zMm]))
 assert(v.partitions.every(p=>p.crossing.every(c=>c.crossingEntirelyStraight&&c.finishedBelowSpringReserveMm>=15)))
 assert(v.bounds.sourceUtilitySweepMinimumMm>412);assert(v.bounds.retainedMinimumMm>20)
 assert.equal(v.allRepresentedRetainedOperationMarginsMeet15,false);assert.equal(v.allRepresentedMarginsMeet15,false)
 assert.equal(v.completeRouteProved,false);assert(v.targetComparison.every(t=>t.actualTakeoff===null))
})
test('prior turn order hits real fan pod; do not revive it',()=>{
 const old=compareWetSouthInterior(e,a,{...s,eastTurnYs:[1190,1420,1550,1680],passXs:[10980,10775,10980,10775],passZs:[2100,2100,2405,2405],westTurnYs:[3090,2820,3090,2820],secondPassXs:[10645,10440,10645,10440]})
 assert.equal(old.allRepresentedInstalledMarginsMeet15,false)
 assert(old.againstBoxes.some(b=>b.retained==='actual-utility-fan-pod'&&b.reserveMm<0))
})
test('lower high tier loses retained backbone clearance',()=>{
 const bad=compareWetSouthInterior(e,a,{...s,highZ:3005})
 assert.equal(bad.allRepresentedInstalledMarginsMeet15,false)
 assert(bad.bounds.retainedMinimumMm<0)
})
test('fitted evidence cannot be manufactured',()=>assert.throws(()=>compareWetSouthInterior(e,a,{...s,actual:{...s.actual,actualTrunkTakeoff:'assumed'}})))

const near=(a,b,tolerance=1e-5)=>assert(Math.abs(a-b)<=tolerance,`${a} != ${b}`)
test('static diversion fails exact native fan maintenance worker, despite actual source cargo reservations clearing',()=>{
 const o=v.operations,fan=o.fanWorker
 assert.deepEqual([fan.bodyPlan,fan.bodyHeightMm,fan.sourceRadiusMm,fan.platformPlan],[[11035,2090],[700,2750],300,[10710,1765,650,650]])
 assert.deepEqual(fan.rows.map(r=>r.reserveMm),[-57.025701,-53.525701,-62.025701,-62.025701]);near(fan.minimumMm,-62.025701)
 assert.equal(fan.qualified,false);assert.equal(fan.actualWorkerAndEquipment,null)
 assert.deepEqual(o.cargoChecks.map(c=>[c.id,c.nativeProfile.completeRadiusMm,c.nativeProfile.maximumCompleteHeightMm]),[['cylinder',415,1830],['buffer',375,2265]])
 near(o.cargoChecks[0].minimumMm,217.974299);near(o.cargoChecks[1].minimumMm,87.974299)
 assert.equal(Object.keys(v.operationSourceBlobs).length,4);assert(o.cargoChecks.every(c=>c.qualified===false&&c.actualLoadedProfile===null))
 assert.equal(o.maintenanceScheduling.qualified,false);assert.equal(o.maintenanceScheduling.actualIsolatedDrainAndCapturedTemporaryRemoval,null)
 assert.equal(v.allRepresentedInstalledMarginsMeet15,true);assert.equal(v.allRepresentedMarginsMeet15,false)
})
test('fixed-axis north-of-worker descent cannot recover the four lower legs before the actual arch',()=>{
 const n=v.operations.northOfWorkerDescent
 assert.deepEqual(n.rows.map(r=>r.latestCentreYMm),[2378,2378,2378,2378]);near(n.minimumStationWindowMm,-79.93766)
 near(n.rows[0].earliestNorthDescentYMm,2457.93766);near(n.rows[1].availableStationWindowMm,-76.398397)
 near(n.rows[2].availableStationWindowMm,14.96451);near(n.sameAxes[1].minimumRequiredStationSeparationMm,119.051401);near(n.sameAxes[1].necessarySeparationSurplusMm,-104.086891)
 assert(n.rows.every(r=>r.rawJambReserveMm>=15&&r.conservativeBelowSpringAndFinishReserveMm>=15));assert.equal(n.qualified,false)
})
test('changed caller source, port order, transition, radius and settings cannot borrow exact interior credit',()=>{
 assert.throws(()=>compareWetSouthInterior({...e,source:{}},a),/source account/)
 const sourceMutation={...a,opening:{...a.opening,new:10200}}
 assert.throws(()=>compareWetSouthInterior(e,sourceMutation),/source is not the exact/)
 assert.throws(()=>compareWetSouthInterior({...e,staggered:{...e.staggered,transitionY:-180}},a))
 assert.throws(()=>compareWetSouthInterior({...e,staggered:{...e.staggered,routePorts:e.staggered.routePorts.toReversed()}},a))
 const radiusMutation={...e,staggered:{...e.staggered,earlyRise:{...e.staggered.earlyRise,routes:e.staggered.earlyRise.routes.map((r,i)=>i? r:{...r,radius:1})}}}
 assert.throws(()=>compareWetSouthInterior(radiusMutation,a))
 assert.throws(()=>compareWetSouthInterior({...e,settings:{...e.settings,settingEach:0}},a,{...s,settingEach:0}))
})
