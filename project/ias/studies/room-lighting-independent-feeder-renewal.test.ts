import assert from 'node:assert/strict'
import {test} from 'node:test'
import {compareIndependentFeederRenewal,screenFeederProtocol,type FeederRenewalInput,type FeederProtocolState} from './room-lighting-independent-feeder-renewal.js'

const sourceTrial:FeederRenewalInput={
 spanMm:2170,stock:{diameterMm:6.6,capDiameterMm:10,capLengthMm:20,radialAllowanceMm:1,coilRadiusMm:245,coilPitchMm:10,coilTurns:10,coilFootprintMm:500,coilStackMm:120},
 conventionalStock:{outerWHMm:[11.2,6],radiusMultiple:6},minimumAccessGapMm:25,bodySquareMm:600,platformSquareMm:600,platformInventoryXYMm:[1075,705],tailReserveMm:0,throughClearMm:null,
 ends:{west:{stationXYMm:[760,410],axialClearMm:760,passageClearMm:14},east:{stationXYMm:[760,1200],axialClearMm:760,passageClearMm:14}}
}
test('span, straight-stock and raw-coil capacity are distinct; no physical claim',()=>{
 const c=compareIndependentFeederRenewal(sourceTrial)
 assert.equal(c.carrier.minRigidCarrierExtractionMm,2195)
 assert.equal(c.straightStock.fullStraightStockMm,2190)
 assert.equal(c.carrier.wholeRigidCarrierPossibleLengthLowerBound,false)
 assert.equal(c.straightStock.possibleAnyEnd,false)
 assert.ok(c.coil.requiredTurns>1.422&&c.coil.requiredTurns<1.424)
 assert.equal(c.coil.status,'RAW_HELIX_CAPACITY_SCREEN_ONLY')
 assert.deepEqual(c.stationRequirements.bodyAndCoilMm,[1175,650])
 assert.deepEqual(c.stationRequirements.sameEndTwoCoilLinearReferenceMm,[1700,650])
 assert.equal(c.ends.east.sameEndTwoCoilLinearReference.status,'STATION_RECTANGLE_REJECTED')
 assert.equal(c.protocol.actualOldToParkingAndNewToPresenterTransfer,null)
 assert.deepEqual(c.stationRequirements.platformAndCoilMm,[1175,650])
 assert.equal(c.ends.west.bodyAndCoil.status,'STATION_RECTANGLE_REJECTED')
 assert.equal(c.ends.east.bodyAndCoil.status,'ORTHOGONAL_RECTANGLE_SCREEN_ONLY')
 assert.equal(c.ends.west.historicalPlatformInventoryAndCoil?.every(x=>x.status==='STATION_RECTANGLE_REJECTED'),true)
 assert.equal(c.ends.east.historicalPlatformInventoryAndCoil?.every(x=>x.status==='STATION_RECTANGLE_REJECTED'),true)
 assert.equal(c.electrical.actualBoardWayAndContinuousSourceRoute,null)
 assert.equal(c.completeRenewalQualified,false)
})
test('unknown and undersize passages reject; reference cap never qualifies installed end or whole carrier',()=>{
 const c=compareIndependentFeederRenewal(sourceTrial)
 assert.equal(c.rawStockRequirement.throughPassage.status,'ACTUAL_CLEAR_PASSAGE_REQUIRED')
 assert.equal(c.ends.west.passage.rawRadialReserveMm,2.7)
 assert.equal(c.ends.west.passage.capRadialReserveMm,1)
 for(const n of [11,12]){
  const d=compareIndependentFeederRenewal({...sourceTrial,throughClearMm:n})
  assert.equal(d.rawStockRequirement.throughPassage.status,'RAW_OR_CAP_PASSAGE_REJECTED')
 }
 const d=compareIndependentFeederRenewal({...sourceTrial,throughClearMm:14})
 assert.equal(d.comparison.rawAndCapPassagesScreen,true)
 assert.equal(d.carrier.actualCarrierDimensions,null)
 assert.equal(d.physicalAcceptance,false)
 assert.equal(d.conventional?.actualPullHead,null)
 assert.ok(d.conventional!.comparisonPlanLoopEnvelopeMm>215.17&&d.conventional!.comparisonPlanLoopEnvelopeMm<215.19)
})
test('tail length consumes raw coil capacity; invalid compact/shallow packaging rejects',()=>{
 const c=compareIndependentFeederRenewal({...sourceTrial,tailReserveMm:16000})
 assert.equal(c.coil.status,'RAW_HELIX_CAPACITY_REJECTED')
 for(const stock of [{...sourceTrial.stock,coilFootprintMm:496},{...sourceTrial.stock,coilStackMm:95},{...sourceTrial.stock,coilPitchMm:5}]){
  const r=compareIndependentFeederRenewal({...sourceTrial,stock})
  assert.equal(r.coil.status,'RAW_HELIX_CAPACITY_REJECTED')
 }
 assert.throws(()=>compareIndependentFeederRenewal({...sourceTrial,spanMm:NaN}),/FEEDER_RENEWAL_INVALID/)
 assert.throws(()=>compareIndependentFeederRenewal({...sourceTrial,tailReserveMm:-1}),/FEEDER_RENEWAL_INVALID/)
})
test('optimistic generous stations do not qualify a complete operation',()=>{
 const generous={stationXYMm:[2000,2000] as const,axialClearMm:2600,passageClearMm:20}
 const c=compareIndependentFeederRenewal({...sourceTrial,throughClearMm:20,ends:{west:generous,east:generous}})
 assert.equal(c.carrier.wholeRigidCarrierPossibleLengthLowerBound,true)
 assert.equal(c.comparison.bothPlanarBodyAndCoilScreen,true)
 assert.equal(c.protocol.declaredSequence.status,'DECLARED_SEQUENCE_ONLY_NOT_PHYSICAL_PROOF')
 assert.equal(c.continuousStockSupportQualified,false)
 assert.equal(c.independentSourceIsolationQualified,false)
 assert.equal(c.protocol.actualEndAccessAndReverseEvidence,null)
})
test('declared protocol refuses loss of overlap, wrong order, midspan work, loaded turns or unisolated release',()=>{
 const c=compareIndependentFeederRenewal(sourceTrial)
 const states:FeederProtocolState[]=c.protocol.stages.map(s=>({id:s.id,declaredRoles:s.required,isolated:s.isolationRequired,midspanWorker:false,loadedTurn:false,releasesUnretained:false,evidence:null}))
 assert.equal(screenFeederProtocol(states).status,'DECLARED_SEQUENCE_ONLY_NOT_PHYSICAL_PROOF')
 const idx=states.findIndex(s=>s.id==='withdraw-old');assert.ok(idx>=0)
 for(const patch of [{declaredRoles:states[idx]!.declaredRoles.filter(r=>r!=='end-west')},{isolated:false},{midspanWorker:true},{loadedTurn:true},{releasesUnretained:true},{evidence:{positive:'invented'}}]){
  const next=states.map((s,i)=>i===idx?({...s,...patch} as FeederProtocolState):s)
  assert.equal(screenFeederProtocol(next).status,'DECLARED_HANDOVER_REJECTED')
 }
 assert.equal(screenFeederProtocol(states.slice().reverse()).status,'DECLARED_HANDOVER_REJECTED')
 assert.equal(screenFeederProtocol(states.slice(0,-1)).status,'DECLARED_HANDOVER_REJECTED')
})
