import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {compareHallLightingAccess,hallSegmentRectangleDistance,readHallAccessGeometry,type HallAccessChoice,type HallAccessEdit} from './current-design/assemblies/room-lighting-hall-access.js'
const path='project/had/studies/water-replan.json',bytes=readFileSync(path),blob=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
// Pure exact historical HAD fixture projection; production derives the native composed occupied house and validates its resolved binding.
const native={binding:{digest:'test-only-HAD-projection',inputReceiptIdentities:{[path]:blob}},house:{model:JSON.parse(bytes.toString('utf8')).model}}
const g=readHallAccessGeometry(native,native.binding.digest)
const choice:HallAccessChoice={crossingXZMm:[800,600],hallStraightPresenterYMm:[3344.5,3558.5],receiverWidthMm:100,minimumAccessGapMm:25,workerRadiusMm:300,workerReachLimitMm:600,workerShoulderMm:600}
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
const landing=(additionalDepthMm:number):HallAccessEdit=>({schema:'ias-hall-lighting-access-edit/1',sourceGeometryDigest:g.source.geometryDigest,edits:[{kind:'extend-landing-north',additionalDepthMm}]})
test('actual HAD fixed route and exact presenter fail; continuous segment clearance has no sampling gaps',()=>{
 assert.deepEqual(g.floorBayMm,[447.5,3362.5,2817.5,4432.5]);assert.deepEqual(g.lowerBetweenRailsXMm,[519.5,1523.5]);assert.equal(g.source.waterReplanBlob,blob)
 const r=compareHallLightingAccess(g,choice);assert.equal(r.existing.fixed.minimumReserveMm,g.existing.recordedReserveMm);assert.equal(r.existing.fixed.minimumReserveMm,17.5);assert.equal(r.existing.fixed.controlling?.id,'court-south+18trim');assert.equal(r.existing.fixed.passes,true)
 near(r.existing.presentation.reserveMm,-47.052871137069445);near(r.existing.maxPresenterProjectionAtSettingMm,134.98391131822723);near(r.existing.maxPresenterProjectionAtZeroReserveMm,161.96784607586025);assert.equal(r.existing.status,'GEOMETRY_REJECTED');assert.equal(r.hallPresenterContained,true);assert.equal(r.supportFloorContained,true)
 assert.equal(r.necessaryWorkerVsExistingStart.impossible,true);near(r.necessaryWorkerVsExistingStart.anyWorkerDistanceUpperBoundMm!,554.8792427702292)
 assert.equal(hallSegmentRectangleDistance([0,2],[10,2],[4,1,6,3]),0);near(hallSegmentRectangleDistance([0,5],[10,5],[4,1,6,3]),2)
 assert.equal(r.alternate.status,'GEOMETRY_REJECTED');assert.ok(r.alternate.presentation.reserveMm>300);assert.equal(r.worker.presenterReserveMm,-171);assert.equal(r.physicalAcceptance,false)
})
test('crossing shift alone fails, +35 landing fails, +38/+40 explicit geometry only passes every stated simultaneous reserve',()=>{
 const r=compareHallLightingAccess(g,choice);near(r.eastShiftScreen.westSolidLandCandidateCrossingXMm![0],1120.8018605372752);near(r.eastShiftScreen.additionalNorthwardStartTerritoryMm,37.32810978552368)
 const c={...choice,crossingXZMm:[1150,600]},shift=compareHallLightingAccess(g,c);assert.ok(shift.worker.presenterReserveMm>25);assert.ok(shift.worker.reachReserveMm>0);assert.equal(shift.alternate.status,'GEOMETRY_REJECTED');near(shift.alternate.workerEscapeReserveMm,-1.7726184802304488)
 const fail=compareHallLightingAccess(g,c,landing(35));assert.equal(fail.alternate.status,'GEOMETRY_REJECTED');near(fail.alternate.workerEscapeReserveMm,23.29848387429911)
 const min=compareHallLightingAccess(g,c,landing(38));assert.equal(min.alternate.status,'CONDITIONAL_SIMULTANEOUS_PLAN_RESERVATION');near(min.alternate.workerEscapeReserveMm,25.491806501092356)
 const pass=compareHallLightingAccess(g,c,landing(40));assert.equal(pass.alternate.status,'CONDITIONAL_SIMULTANEOUS_PLAN_RESERVATION');assert.equal(pass.existing.status,'GEOMETRY_REJECTED');near(pass.alternate.workerEscapeReserveMm,26.95773382262371);near(pass.alternate.presentation.reserveMm,289);near(pass.worker.presenterReserveMm,51.99041180123072);assert.equal(pass.worker.floorReserveMm,25);assert.equal(pass.alternate.startRailReserveMm,25);assert.equal(pass.completeFittedSupportQualified,false);assert.equal(pass.protectedRouteAcceptance,false);assert.equal(pass.actualWorkerAndToolQualified,false);assert.equal(pass.source.priorGeometryFindings,'WITHDRAWN_FOR_EDIT');assert.notEqual(pass.source.currentGeometryDigest,g.source.geometryDigest);assert.notEqual(pass.applicabilityDigest,shift.applicabilityDigest)
 assert.deepEqual(g.floorBayMm,[447.5,3362.5,2817.5,4432.5]);assert.equal(compareHallLightingAccess(g,c).alternate.status,'GEOMETRY_REJECTED')
})
test('fixed object edit invalidates conditional route, shortened presenter does not claim worker fit, stale/partial routes rejected',()=>{
 const c={...choice,crossingXZMm:[1150,600]},edited:HallAccessEdit={...landing(40),edits:[...landing(40).edits,{kind:'move-obstacle',id:'service-emitter-protected-G',boxMm:[1100,3750,1500,4200]}]}
 const r=compareHallLightingAccess(g,c,edited);assert.equal(r.alternate.status,'GEOMETRY_REJECTED');assert.ok(r.alternate.fixed.conflicts.some(o=>o.id==='service-emitter-protected-G'))
 const shortened=compareHallLightingAccess(g,{...choice,hallStraightPresenterYMm:[3344.5,3479.4]});assert.ok(shortened.existing.presentation.reserveMm>=25);assert.equal(shortened.existing.status,'GEOMETRY_REJECTED')
 assert.throws(()=>compareHallLightingAccess(g,c,{...landing(40),sourceGeometryDigest:'stale'}),/STALE/)
 assert.throws(()=>compareHallLightingAccess({...g,floorBayMm:[450,3362.5,2817.5,4432.5]},choice),/STALE_GEOMETRY/)
 assert.throws(()=>readHallAccessGeometry(native,'another-binding'),/BINDING_MISMATCH/)
 assert.throws(()=>compareHallLightingAccess(g,{...choice,alternateRoutePointsMm:[[1198.5,4107.5],[1200,4100]]}),/ALTERNATE_ROUTE_INVALID/)
 assert.throws(()=>compareHallLightingAccess(g,choice,{schema:'ias-hall-lighting-access-edit/1',sourceGeometryDigest:g.source.geometryDigest,edits:[{kind:'replace-escape-witness',points:[[967.5,4100],[1100,4100]]}]}),/INVALID_ESCAPE_EDIT/)
})
