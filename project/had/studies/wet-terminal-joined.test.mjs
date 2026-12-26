import assert from 'node:assert/strict'
import test from 'node:test'
import { bindPredecessor,gitBlob,json } from './wet-terminal-provenance.mjs'
const local='project/had/studies/'
const result=()=>json(local+'wet-terminal-result.json')

test('joined receipt binds exact predecessor, all occupied identities and native aperture withdrawal',()=>{
  const r=result(),{manifest}=bindPredecessor()
  assert.deepEqual(r.predecessor,manifest)
  for(const [path,expected] of Object.entries(r.source.occupied.identities))assert.equal(gitBlob(path),expected)
  for(const o of Object.values(r.source.sources))assert.equal(gitBlob(o.path),o.blob)
  for(const [path,expected] of Object.entries(r.methods))assert.equal(gitBlob(local+path),expected)
  assert.deepEqual(r.aperture.current.sleeveMargins,[370,370])
  assert.deepEqual(r.aperture.edit.sleeveMargins,[270,270])
  assert.deepEqual(r.aperture.adverse.sleeveMargins,[-30,-30])
  assert(r.aperture.staleWithdrawn&&r.aperture.adverseStaleWithdrawn&&r.aperture.substitutedWithdrawn)
  assert.equal(r.downstream.edit.joinedFittedProjection,null)
  assert.equal(r.downstream.adverse.projection,null)
})

test('all four straight leg lengths and order match finite fan tangent positions, with individual support and rest',()=>{
  const r=result(),f=r.fan,n=r.renewal
  const rows=[...f.lower.routes].sort((a,b)=>a.verticesMm[0][2]-b.verticesMm[0][2])
  assert.deepEqual(n.crossing.section.rows.map(x=>[x.id,x.relativePipeCentreZ]),rows.map(x=>[x.id,x.verticesMm[0][2]]))
  assert.deepEqual(n.renewal.perLeg.map(x=>[x.id,x.length]),rows.map(x=>[x.id,x.straightLengthMm]))
  assert(n.renewal.perLeg.every(x=>x.minimumSupported===6&&x.declaredBearing))
  assert(n.renewal.perLeg.every(x=>x.draw>x.length))
  assert(f.routeJoins.every(x=>x.sameTransition&&x.verticalStemLengthMm===null))
  assert.equal(n.completeRouteProved,false)
  assert.equal(n.crossing.actualCrossingQualified,false)
})

test('no local positive fit can conceal actual north-access, old cold conflict or unknown site',()=>{
  const r=result()
  assert(r.fan.exterior.minimumPairReserveMm>0)
  assert(r.fan.interior.minimumColdPresegmentReserveMm<-90)
  assert(r.fan.interior.nativeStartApproaches.every(x=>x.reserveToRetainedRiserMm<0))
  assert.equal(r.fan.allReservationsPositive,false)
  assert.equal(r.renewal.terminal.dryOperator.ordinaryStanceRejected,true)
  assert(r.renewal.terminal.exclusiveDock.bestReachShortfall>0)
  assert.equal(r.renewal.receiving.actualReceivingQualified,false)
  assert.equal(r.constraints.actualSourcePressure,null)
  assert.equal(r.constraints.sourceTopology.dutyLpm.shared,65)
  assert.equal(r.constraints.sourceTopology.dutyLpm.actualHousePavilionSplit,null)
  assert.equal(r.constraints.walkway.utilityCarrier,false)
  assert.equal(r.completeRouteProved,false)
  assert.equal(r.physicalAcceptance,false)
  assert.equal(r.adoptedHouse,false)
})

test('actual 620 whole-head source and initial lift checked against new modeled absolute tubes only',()=>{
  const r=result(),u=r.utilityRemoval
  assert.deepEqual(u.package.slice(3),[620,610,700])
  assert.deepEqual(u.stages[0].box,[10915,735,550,620,610,1085])
  assert.deepEqual(u.stages.slice(1).map(x=>x.box),r.source.wideCapture.stages.map(x=>x.box))
  assert(u.newComponentsDoNotInvadeSweeps)
  assert(r.independentRetainedCheck.allComparedNewEnvelopesClear)
  assert.equal(u.actualInitialLiftSupportAndLoad,null)
  assert.equal(u.physicalRemovalAccepted,false)
})
test('straight cutover remains a separate local target and preserves cold',()=>{
  const r=result(),co=r.cutover
  assert.deepEqual(co.sourceStraight,[[10350,5000,2945],[10350,4000,2945]])
  assert(co.minimumColdReserveMm>0&&co.localReservationPositive)
  assert(co.access.platformLowerBoundMm>1300)
  assert.equal(co.holds.actualRouteFromExteriorFan,null)
  assert.equal(co.physicallyConnected,false)
  assert.equal(co.completeRouteProved,false)
  assert.equal(r.alternativeUtilityRemoval.physicalRemovalAccepted,false)
  assert.equal(r.renewal.crossing.opposedObstacleSettingTrial.clears,false)
  assert.equal(r.renewal.renewal.draw,5412)
  assert.equal(r.renewal.renewal.turnSeparationAfterSetting,2)
  assert.equal(Math.min(...r.renewal.renewal.restToWalkAfterSetting),3)
})
