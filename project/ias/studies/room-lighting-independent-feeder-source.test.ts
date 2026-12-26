import assert from 'node:assert/strict'
import {test} from 'node:test'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {readLightingNicheSource,compareLightingNicheSource} from './room-lighting-niche-source.js'
import {readIndependentFeederSource,verifyIndependentFeederSource} from './room-lighting-independent-feeder-source.js'
import {compareIndependentFeeder} from './room-lighting-independent-feeder-comparison.js'
import {compareIndependentFeederGeometry} from './room-lighting-independent-feeder-geometry.js'
const s=readIndependentFeederSource(),r=compareIndependentFeeder(s,s.identity)
test('live source replays exact G43 conditional result and distinct direct/north/hall holds',()=>{
 assert.equal(s.local.receipt,'abe65cb438bec4fbaed0dccb9fe77ed6864fcfa4d70e685cdc4c4fb65ac7fe7e')
 assert.equal(s.local.sourceEdit.cloakSouthShiftMm,125)
 assert.equal(s.local.sourceEdit.storageSouthShiftMm,125)
 assert.equal(s.local.lowTrial.dryWorkerCrossing?.northDeficitMm,185)
 assert.equal(s.local.retainedStairAndProtectedRoute,true)
 assert.deepEqual(s.support.entranceVoidMm,[4885,417.5,7115,2735])
 assert.deepEqual(s.support.firstFloorBridgeMm,[4885,2735,7115,3820.5])
 assert.deepEqual(s.historicalBridgeMm,[4885,2735,7115,3832.5]);assert.equal(s.historicalBridgeNorthEdgeExcessMm,12)
 assert.equal(r.cases.direct.geometry.crossing.crossesWc,true)
 assert.equal(r.cases.direct.support.geometry.voidInteriorOverlapMm,2230)
 assert.equal(r.cases.north.support.status,'SUPPORT_TOPOLOGY_REJECTED')
 assert.equal(r.cases.north.geometry.west.checks.maintainedStudyDoor,false)
 assert.equal(r.cases.hall.support.geometry.spanWithinBridge,true)
 assert.equal(r.cases.hall.geometry.crossing.escapeHeadroomReserveMm,350)
 assert.equal(r.cases.hall.geometry.west.slide!.operatorWorker,0)
 assert.equal(r.cases.hall.geometry.west.checks.receiverCornerReach,true)
 assert.equal(r.cases.hall.geometry.east.checks.receiverCornerReach,true)
 assert.ok(Math.abs(r.cases.direct.geometry.utilityAlternative.eastOfPvReachLowerMm-707.6589927712366)<.01)
 for(const c of Object.values(r.cases)){assert.equal(c.completeFeederQualified,false);assert.equal(c.geometry.physicalAcceptance,false);assert.equal(c.renewal.physicalAcceptance,false);assert.equal(c.support.hold.qualifiedSupport,false)}
 const d=r.cases.direct, h=r.cases.hall
 assert.equal(d.renewal.straightStock.fullStraightStockMm,4714)
 assert.equal(d.renewal.carrier.minRigidCarrierExtractionMm,4719)
 assert.equal(d.stationTerritory.west.axialClearMm,1188)
 assert.deepEqual(d.stationTerritory.west.stationXYMm,[1170,722.5])
 assert.equal(d.renewal.ends.west.bodyAndCoil.minimumOptimisticLinearDeficitMm,5)
 assert.equal(h.renewal.straightStock.fullStraightStockMm,1620)
 assert.equal(h.renewal.carrier.minRigidCarrierExtractionMm,1625)
 assert.deepEqual(h.stationTerritory.west.stationXYMm,[760,410])
 assert.equal(h.stationTerritory.west.axialClearMm,2367.5)
 assert.equal(h.stationTerritory.east.axialClearMm,2285)
 assert.equal(h.renewal.carrier.wholeRigidCarrierPossibleLengthLowerBound,true)
 assert.equal(h.renewal.rawStockRequirement.throughPassage.clearMm,null)
 assert.equal(h.renewal.electrical.actualIndependentIsolation,null)
 assert.equal(h.renewal.protocol.actualIndependentSupportEvidence,null)
 assert.equal(h.renewal.conventional!.diagonalMm,Math.hypot(11.2,6))
 assert.equal(h.geometry.west.actualIndependentlyAccessibleDryStationQualified,false)
 assert.equal(r.actualIndependentFeederQualified,false)
})
test('actual alternatives recompute board move, closure and receiving territory',()=>{
 const a=r.alternatives
 assert.equal(a.northSolidWallGap.untrimmedMm,3);assert.equal(a.northSolidWallGap.afterTrimMm,-15)
 assert.equal(a.northSolidWallGap.deficitMm,165)
 assert.ok(a.northSolidWallGap.shiftedOpeningNorthEndMm>a.northSolidWallGap.retainedPlantArchSouthFaceMm)
 assert.equal(a.easternBoardShift.minimumEastShiftMm,668)
 assert.equal(a.easternBoardShift.utilityMaintenanceCollisionMm2,514500)
 assert.deepEqual(a.westNicheBoard.requiredXYMm,[1350,700])
 assert.equal(a.westNicheBoard.rotatedGrossDepthDeficitMm,5);assert.equal(a.westNicheBoard.rotatedRackDepthDeficitMm,627.5)
 assert.equal(a.westNicheBoard.coilGrossWidthDeficitMm,5);assert.equal(a.westNicheBoard.coilTerminalWidthDeficitMm,107)
 assert.equal(a.externalWestSupply.outsideWestPlanLowerBoundMm,16300)
 assert.ok(a.externalWestSupply.westEntryChair&&a.externalWestSupply.westEntryRadiator)
 assert.equal(a.externalWestSupply.qualified,false)
})
test('stale board, source-bound support, product, and prior digest rejected',()=>{
 assert.throws(()=>verifyIndependentFeederSource({...s,basis:{...s.basis,boardStationMm:[10065,1750,10365,2400]}},s.identity),/IAS_INDEPENDENT_FEEDER_STALE_SOURCE/)
 assert.throws(()=>verifyIndependentFeederSource({...s,stock:{...s.stock,capDiameterMm:9}},s.identity),/IAS_INDEPENDENT_FEEDER_STALE_SOURCE/)
 assert.throws(()=>verifyIndependentFeederSource({...s,support:{...s.support,ordinaryCeilingZMm:3110}},s.identity),/IAS_INDEPENDENT_FEEDER_STALE_SOURCE/)
 assert.throws(()=>compareIndependentFeeder(s,'wrong'),/IAS_INDEPENDENT_FEEDER_STALE_SOURCE/)
})
test('actual authored joined-wall edit invalidates prior feeder source, not a hash-only edit',()=>{
 const source=readLightingNicheSource(),next=compareLightingNicheSource(source,{...s.local.sourceEdit,cloakSouthShiftMm:112,storageSouthShiftMm:112})
 assert.notEqual(next.candidate.geometryDigest,s.geometry.geometryDigest)
 assert.equal(next.occupied.retainedOpeningAndProtectedRouteUnchanged,true)
 assert.throws(()=>compareIndependentFeederGeometry(next.candidate,s.basis,r.cases.hall.geometry.choice),/IAS_FEEDER_STALE_OR_INVALID_BASIS/)
 const {identity:oldIdentity,...body}=s
 const changed={...body,geometry:next.candidate}
 assert.throws(()=>verifyIndependentFeederSource({...changed,identity:digest(changed)},oldIdentity),/IAS_INDEPENDENT_FEEDER_STALE_SOURCE/)
})
