import assert from 'node:assert/strict'
import {test} from 'node:test'
import {developmentBasis} from './development-basis.js'
import {developRooms} from './development-rooms.js'
const b=developmentBasis(),c={...b.c,data:{...b.c.data,upperWalls:b.upperWalls}}
const d=developRooms(b.model,c)
test('all authored placed source bodies remain room-contained and do not collide',()=>{
 assert.deepEqual(d.furnitureCollisions,[])
 assert.deepEqual(d.selectedEmitterCollisions,[])
 assert.ok(d.furniture.every(f=>f.plan===null||f.roomOutsideMM2===0))
 assert.ok(d.furniture.some(f=>f.plan===null&&f.status==='UNRESOLVED'))
})
test('three raised and three independent emitter comparisons are source-derived, not full route admission',()=>{
 assert.deepEqual(d.emitters.map((e:any)=>[e.id,e.selectedSill,e.selectedWindow]),[['bed2-S',4525,true],['bed3-S',4525,true],['bed4-N',4400,false],['principal-N',4525,true],['rear-W',4300,false],['family-E',4300,false]])
 assert.ok(d.emitters.every((e:any)=>e.oldRenewalGap===-225&&e.selected.rectangleFits&&e.selected.routeAdmission===false))
 assert.deepEqual(d.actorScreens.map((a:any)=>[a.id,Boolean(a.loaded.nearEnd.length),Boolean(a.loaded.farEnd.length)]),[['bed2-S',true,false],['bed3-S',false,true],['bed4-N',true,false],['principal-N',true,true],['rear-W',true,true],['family-E',true,true]])
})
test('moving purge leaf recovers arch only; enlarged room and stair receiver remain held',()=>{
 assert.equal(d.northPurge.archReserve,30.922)
 assert.equal(d.northPurge.areaReserve,-.029)
 assert.equal(d.northPurge.minimumFixedLowerGlassGap,25)
 assert.equal(d.stair.margin,37.5);assert.equal(d.stair.reserveAbove25,12.5)
 assert.equal(d.stair.guard.bottom,1935)
 assert.equal(d.stair.guard.basePlateTrialZ,1837.5)
})
test('mutated 125 nominal partition cannot pass explicit 194 room comparator',()=>{
 const altered={...c,data:{...c.data,upperWalls:c.data.upperWalls.map((w,i)=>i===0?{...w,band:[w.band[0],w.band[0]+125] as const}:w)}}
 assert.throws(()=>developRooms(b.model,altered),/194 RC3675/)
})
