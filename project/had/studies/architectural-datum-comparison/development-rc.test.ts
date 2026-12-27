import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readBoundOccupiedServices} from '../../../../compiler/reference-house/current-design/occupied-services.js'
import {readCurrentDesignResolution} from '../../../../compiler/reference-house/current-design/resolve.js'
import {developRc} from './development-rc.js'
const model=readBoundOccupiedServices(readCurrentDesignResolution()).house.model
const L={first:3675,groundCeiling:3100}
test('native 28 rebind and true contacts are geometric only',()=>{
 const d=developRc(model,L)
 assert.equal(d.complete,0)
 assert.equal(d.unresolved,28)
 assert.deepEqual(d.receivers.filter(p=>p.shift!==0).map(p=>p.xy[0]).sort((a,b)=>a-b),[2975,3000,9000,9025])
 assert.equal(d.receivers.filter(p=>p.archProjectionConflict).length,4)
 assert.ok(d.receivers.filter(p=>p.archProjectionConflict).every(p=>p.frameId!==null&&p.groundCoreTrial===null))
 assert.ok(d.receivers.filter(p=>p.groundCoreTrial).every(p=>p.groundCoreTrial!.gridCover.missingArea===0&&!p.complete))
 assert.equal(d.transverse.span,3245)
 assert.deepEqual(d.transverse.sideContacts.map(c=>c.area),[27160,27160])
 assert.equal(d.transverse.bareDownstand,295)
 assert.equal(d.transverse.wrappedUnderside,2820)
 assert.equal(d.p32.missingAreaBefore,102.5**2)
 assert.equal(d.p32.missingAreaAfter,0)
 assert.ok(d.frames.every((f:any)=>f.newTop===3395&&f.capContact===61625))
 assert.ok(Math.abs(d.anchor.minimumCoverDeficit-89.71014492753625)<1e-9)
 assert.ok(d.anchor.footLoopH16SurfaceGap<0)
 assert.match(d.nativeRefusal,/geometry reauthoring/)
})
test('one-millimetre cap loss falsifies complete original contact',()=>{
 assert.throws(()=>developRc(model,L,9205,194,184),/102.5 mm² uncovered/)
})
test('changed actual corridor band cannot inherit exact contacts',()=>{
 assert.throws(()=>developRc(model,L,9205,193),/Changed transverse comparison/)
})
