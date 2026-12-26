import test from 'node:test'
import assert from 'node:assert/strict'
import {compileWetDedicatedBay,coupledPadScreen} from './wet-dedicated-bay.mjs'
import {compareWetDedicatedBaySupport} from './wet-dedicated-bay-support.mjs'
import {bindWetDedicatedBayProvenance} from './wet-dedicated-bay-provenance.mjs'
const q=compileWetDedicatedBay(),v=q.alternative
const {sourceReceipt:w,geometry:g}=bindWetDedicatedBayProvenance()
test('exact repeated integrated source recomputation; no occupied/source acceptance',()=>{
 assert.deepEqual(q,compileWetDedicatedBay());assert.equal(q.upstream.verifiedUniquePathCount,118);assert.equal(q.upstream.reentry.combinedUniqueConstituentPathCount,136);assert.equal(q.upstream.reentry.checksCount,74)
 assert.equal(q.topology.source.selectedInterbuildingWetLegs,4);assert.equal(q.topology.walkway.utilityCarrier,false)
 assert.equal(q.topology.walkway.sharedStructure,false);assert.equal(q.topology.verifiedSupply,false)
 assert.equal(q.completeRouteProved,false);assert.equal(q.physicalAcceptance,false)
 assert.equal(q.siteAcceptance,false);assert.equal(q.adoptedHouse,false)
})
test('assembled first pose fails although local lanes alone pass',()=>{
 assert.equal(q.access.localAccessReservationPositive,true);assert.equal(q.support.padReservationClear,true)
 assert.equal(q.coupled.allGaugePlanClear,false);assert.equal(q.coupled.allStancePlansClear,false)
 assert.equal(q.coupled.allApproachPlansClear,false);assert.equal(q.coupled.minimumMovingUnitBearingAxisReserveMm,-90)
})
test('recomputed minimum whole-mm local correction, not new route acceptance',()=>{
 assert.equal(v.shiftSouthMm,121);assert.deepEqual(v.support.settings.x,[12335,13330])
 assert.deepEqual(v.support.settings.y,[-4521,-1971]);assert(v.support.padReservationClear)
 assert.equal(Math.min(...v.coupled.gauges.map(row=>row.minReserveMm)),15)
 assert.equal(Math.min(...v.coupled.stanceChecks.map(row=>row.reserveMm)),15)
 assert.equal(Math.min(...v.coupled.approaches.map(row=>row.reserveMm)),15)
 assert.equal(v.coupled.minimumMovingUnitBearingAxisReserveMm,15)
 assert.equal(v.coupled.workZoneStanceReserveMm,0);assert(v.coupled.nominalFullWorkStripReserveMm<0)
 assert.equal(v.route.completeRouteProved,false)
})
test('one-mm adverse north pad and moving bearing withdraw 15 mm target',()=>{
 const a=compareWetDedicatedBaySupport(w,g,{...v.support.settings,y:[-4521,-1972]})
 assert.equal(Math.min(...coupledPadScreen(v.access,a).gauges.map(p=>p.minReserveMm)),14)
 const b=compareWetDedicatedBaySupport(w,g,{...v.support.settings,x:[12335,13329]})
 assert.equal(coupledPadScreen(v.access,b).minimumMovingUnitBearingAxisReserveMm,14)
})
test('unchanged RWT and full source 620 sweeps; global failures survive correction',()=>{
 assert.deepEqual(q.article.protectedPlan,g.protectedPlan)
 assert.equal(q.article.utilitySweeps.length,4)
 assert.equal(v.route.utilityRemoval.stages.length,4);assert(v.route.utilityRemoval.stages.every(s=>s.minimumNewEnvelopeMargin>0))
 assert.equal(v.route.independentBridge.balancedIndependentBridgeProved,false)
 assert.equal(v.route.independentBridge.maximumNecessaryProjectionMm,1465)
 assert(v.route.renewal.southAlignedDraw.some(a=>a.minimumSiblingReserveMm<0))
 assert(v.route.renewal.restFieldPadOverlapMm2.some(x=>x>0));assert.equal(q.support.oldRest.fitsBayEvenOnDiagonal,false)
 assert.equal(q.renewalReservation.minimumIntegerLateralTubeShiftFor15MmMm,198)
 assert(q.renewalReservation.maximumAvailableEastRestOffsetMm<q.renewalReservation.minimumRestCentreOffsetFor15MmMm)
 assert(q.straightReservation.some(r=>r.reserveMm===-530));assert.equal(q.support.catalogues.matching32,null)
})
test('117 mm widening gives independent longitudinal feeder and persistent escape; protection held',()=>{
 const w=q.wideBayComparison,f=q.dryFeeder
 assert.deepEqual(w.access.bay,[12153,-4715,2429,2880])
 assert.equal(f.previousStripMm,315);assert.equal(f.minimumIntegerWidthIncreaseMm,117)
 assert.equal(f.newFeederAxisX,13646);assert.equal(f.newEscapeWestMm,13862)
 assert(f.escapePlanReserveMm>=15&&f.minimumProtectedPadReserveMm>=15)
 assert(f.escapePlanReserveMm-1<15&&f.minimumProtectedPadReserveMm-1<15)
 assert.equal(f.minimumOuterBandReserveMm,15)
 assert.equal(w.access.localAccessReservationPositive,true);assert(w.support.padReservationClear)
 assert.equal(Math.min(...w.coupled.gauges.map(x=>x.minReserveMm)),15)
 assert.equal(Math.min(...w.coupled.approaches.map(x=>x.reserveMm)),15)
 assert.equal(w.coupled.minimumMovingUnitBearingAxisReserveMm,15)
 assert.equal(f.actualDryProtectedCrossingFromEscapeToWork,null)
 assert.equal(w.route.completeRouteProved,false)
})
