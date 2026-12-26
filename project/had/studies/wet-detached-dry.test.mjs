import test from 'node:test'
import assert from 'node:assert/strict'
import {bindDetachedSources} from './wet-detached-sources.mjs'
import {compareDetachedDry,dryCoilSensitivity,reachAtDryStation} from './wet-detached-dry.mjs'
const b=bindDetachedSources(),r=compareDetachedDry(b)
test('exact directed detached rooms retain native host and source windows, no adoption',()=>{
 assert.deepEqual(r.station.outer,[1000,-4148,2714.5,2823])
 assert.deepEqual(r.station.room,[1429.5,-3718.5,1855.5,1964]);assert.deepEqual(r.station.mouth,[3210,-1754.5,600])
 assert.equal(r.station.frontageRawMm,1235);assert.equal(r.station.rawFrontageReserveMm,0)
 assert.deepEqual(r.host.outer,[1000,-6392,3009,2209]);assert.equal(r.exterior.hostSouthExtentMm,-8142)
 assert.deepEqual(r.station.windows.map(q=>[q.id,q.rawBand,q.sill,q.head]),b.g114.dry.preserved.windows.map(q=>[q.id,q.rawBand,q.sill,q.head]))
 for(const k of ['physicalAcceptance','siteAcceptance','completeDryRenewalQualified','completeRouteProved','operationalPermission','adoptedHouse'])assert.equal(r[k],false)
 assert(Object.values(r.actual).every(x=>x===null))
})
test('separate straight portals, independently parked coils, reversible proxy and adverse same tangent',()=>{
 const c=r.coils
 assert.deepEqual(c.actorPortal,[1000,-2454.5,429.5,700]);assert.equal(c.coilPortalWidthMm,1125);assert.equal(c.separatePortalPierMm,114);assert.equal(c.actorPortalNorthReturnMm,0)
 assert.deepEqual(c.restClearanceToRoomMm,[25,300,45]);assert.equal(c.actorClearanceToReceiverMm,50)
 for(const stage of c.localStages){if(stage.overlaps){assert.equal(stage.overlaps.length,0);assert.equal(stage.outsideDisjointReservationMm2,0)}if(stage.conflicts)assert.equal(stage.conflicts.length,0)}
 assert.equal(c.directOldSiblingStress.grossClashMm2,44000);assert.equal(c.directOldSiblingStress.rawCoilFootprintClashMm2,27500)
 const q=dryCoilSensitivity({room:r.station.room,axisX:3210,z:600,stock:{coilFootprintMm:500,coilRadiusMm:245},t:25,actor:c.actor,receiver:c.receiver,doorY:-2104.5,westX:1000,newParkedX:c.newActiveCentre[0]})
 assert(q.activeOldIndependentConflicts.length>0)
 assert.equal(c.actualCoilTravelAndWinding,null);assert.equal(c.actualIndependentOpeningAndClearHead,null)
})
test('grade-sensitive reach exact and historical platform fail even before additional fittings',()=>{
 const q=r.reach
 assert.equal(q.baseline.gradeReachMm,644.204936);assert.equal(q.baseline.minimumVerticalAdjustmentMm,112.917131)
 assert.equal(q.actorEast25.gradeReachMm,626.99681);assert.equal(q.actorEast25.minimumVerticalAdjustmentMm,61.5152)
 assert(q.actorPortalNorth25Return.gradeReachMm>q.baseline.gradeReachMm)
 assert.equal(q.historicalPlatform.actorPortalDeficitMm,55);assert(q.historicalPlatform.requiredFootprints.every(p=>p.minimumPlanDeficitMm>0))
 const revised=reachAtDryStation(q.baseline.actorCentre,q.baseline.mouth,{shoulderMm:2587,reachMm:600},-1800)
 assert.equal(revised.pass,true);assert.equal(revised.actualSupportedPlatform,null)
})
test('actual folded protected front reservation—not merely front projection—disproves complete layout',()=>{
 const station=r.exterior.territoryChecks.find(q=>q.id==='dry detached station'),host=r.exterior.territoryChecks.find(q=>q.id==='board/PV host')
 assert.equal(station.frontClearConflicts.reduce((n,q)=>n+q.overlapMm2,0),6492900);assert.equal(host.frontClearConflicts.reduce((n,q)=>n+q.overlapMm2,0),5321481)
 assert.deepEqual(r.routeToFoot.endpoint,[1500,-600,-1800]);assert.deepEqual(r.routeToFoot.protectedFrontRoute.at(-1),r.routeToFoot.endpoint)
 assert.equal(r.routeToFoot.overlaps.length,0);assert(r.routeToFoot.protectedEscape.overlaps.some(q=>q.overlapMm2===320900));assert(r.hostEscape.overlaps.length>0)
 assert.equal(r.exterior.pureSouthTranslation.requiredMinimumShiftMm,10175);assert.equal(r.exterior.pureSouthTranslation.hostApproachMinimumY,-18317);assert.equal(r.exterior.pureSouthTranslation.stationStillNeedsSourceFrontCarrierCrossing,true)
 assert(r.route.carrierHeightRows.every(q=>q.headroomMm===1450&&q.reserveAfterSettingMm===-875))
})
test('direct raw winding capacity is not fitted renewal; unchanged house-cut deficits remain exact',()=>{
 const {route}=r
 assert.equal(route.fullDirectPlanLengthMm,3952.75);assert.equal(route.fullStraightToHouseInnerMm,2184);assert.equal(route.rigidLowerBoundMm,2209);assert.equal(route.emptyRoomRigidDeficitMm,270)
 assert(route.helix.rawCapacityReserveMm>0);assert.equal(route.helix.actualEndsAndReforming,null);assert(route.movingEndStress.every(q=>q.positiveConflicts.length||q.negativeConflicts.length))
 assert.deepEqual([route.finalCuts.D6.deficitMm,route.finalCuts.D8.deficitMm,route.finalCuts.cabinet.deficitMm],[883,5,110])
 assert.equal(route.finalCuts.D8.rawCapLengthReserveMm,0);assert.equal(route.finalCuts.D8.midwallActualAccess,false)
 assert.deepEqual(route.fittedPassage,{rawCableMouthLowerBoundMm:8.6,capMouthStrictlyOverMm:12,actualClearMouthAndFittedBody:null})
})
test('board supply and same axis return cannot appropriate dry aisle, active winding lane or unverified circuit',()=>{
 const q=r.route.supply
 assert.equal(q.hostOuterGapMm,35);assert.equal(q.spanMm,894);assert.equal(q.boardRearOverlapMm2,18900);assert.equal(q.directHostAisleOverlapMm2,18900)
 assert.equal(q.supplyReturnWindingOverlapMm2,166400);assert(q.stationSouthReceiverOldRestOverlapMm2>0)
 assert.deepEqual(q.sourceOriginalEastIncoming.path,[[12000,2200,1500],[9697,2200,1500]])
 assert.equal(q.actualWestIncomingAndPV,null);assert.equal(r.protocol.verification.operationalPermission,false)
 assert.throws(()=>compareDetachedDry(b,{actual:{...r.actual,actualSupplierWestIncomingAndEveryWay:'assumed'}}),/Unknown actual/)
})
