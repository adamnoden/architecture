import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compareWetExteriorApproach} from './wet-exterior-approach.mjs'
const g113=JSON.parse(readFileSync(new URL('./wet-receiving-result.json',import.meta.url)))
const a=compareWetExteriorApproach(g113),by=id=>a.operations.find(q=>q.id===id)
test('G114 binds exact G113/G112, unchanged independent cold and authored inner arch only',()=>{
 assert.deepEqual(a.source.retainedCold,g113.sameState.retainedCold)
 assert.deepEqual(a.source.innerArchAuthored,[9650,10925])
 assert.deepEqual(a.source.g113TrialJambRetired,[9650,11050])
 assert.throws(()=>compareWetExteriorApproach({...g113,completeRouteProved:true}),/Exact G113/)
 assert.throws(()=>compareWetExteriorApproach(g113,{actual:{matchedFittingsAndTool:'not available'}}),/No invented/)
 assert.equal(a.exteriorRest.oldDockEliminatedFromComparison,true)
 assert.equal(a.source.sourceOldDock.deckHeatPumpOverlapMm2,2583000)
})
test('nominal east strip fits common body but rack, west stationary tails and emitter are not independent',()=>{
 assert.deepEqual(a.fit.rack,[9740,3905.9,1130,1758])
 assert.equal(a.fit.eastStripRawWidthMm,700.5);assert.equal(a.fit.operatorPlanExcessMm,.5)
 assert.equal(a.fit.wetRackRiserOverlapMm2,147000);assert.equal(a.fit.southAisleEmitterPullOverlapMm2,3808.7)
 assert.deepEqual(a.fit.stationaryTailX,[9755,10855])
 const west=a.tailClearance.filter(q=>q.id.endsWith('/west-tail'))
 assert.equal(west.length,4);assert(west.every(q=>q.riserReserveMm===-52.025701))
 assert(west.every(q=>q.points[0][0]===9755&&q.points[1][0]===9990&&q.actualTailLoadAndSupport===null))
 assert(a.connections.every(q=>q.actualFittedConnectionAndSupport===null))
 assert.equal(Math.min(...a.connections.flatMap(q=>q.againstOtherConnections.map(v=>v.reserveMm))),-77.616512)
})
test('north first packet and direct second row in finite setting envelope; upper alignment precedes lowering',()=>{
 for(const o of a.operations){
  assert.deepEqual(o.firstCapturedRest.slice(3),[630,640,720])
  assert.deepEqual(o.outsideRest,[12115,4080,15,630,640,720])
  assert.equal(o.stages[0].bare.minimumMm,15.974299)
  assert.equal(o.stages[0].adverse.minimumMm,5.974299)
  assert(o.stages[0].samePieceJoinedTailContactAtDisengagement.minimumMm<0)
  assert.equal(o.allStagesAfterRetirementScreen,false)
  assert(o.stages.find(q=>q.id==='03-east-to-independent-strip').adverse.minimumMm>=25.25)
  assert.equal(o.stages.at(-1).adverse.minimumMm,20)
  if(o.twoRowIndex===0){
   assert.equal(o.insideNorthRest[1],4780.9)
   const n=o.stages[1];assert.equal(n.id,'02-north-within-rack');assert.equal(n.adverse.minimumMm,30)
  }else{
   assert.equal(o.insideNorthRest[1],5008.9);assert(!o.stages.some(q=>q.id==='02-north-within-rack'))
   assert.equal(o.withinRackNorthMarginAfterSettingMm,5)
  }
  if(o.verticalSign>0){
   assert.equal(o.directLowerBeforeAlignment.minimumSettingAndFloorCeilingMm,-11.775701)
   assert.equal(o.eastmostLowerBeforeAlignment.minimumSettingAndFloorCeilingMm,-1.525701)
   assert.equal(o.stages.find(q=>q.id==='05-lower-at-portal-plane').minimumSettingAndFloorCeilingMm,15)
   assert.equal(o.portalAlignedAtReleaseHeight[2],1933)
  }
 }
 assert.equal(a.tailLowering.minimumNecessaryExtraEastStripMm,16.525701)
})
test('Y4400 fits local horizontal portal only; tails and moving cargo independently cut operator route',()=>{
 assert.deepEqual(a.portalBounds.effectiveY,[4050,5150])
 assert.equal(a.portalBounds.bodySouthReserveMm,15);assert.equal(a.portalBounds.bodyHeadReserveMm,0)
 assert.equal(a.portalBounds.requiredUpperLoweringBeforeExitMm,368)
 assert.equal(a.operator.operatorNoGauge.minimumBoxMm,15)
 assert(a.operator.tailsBlock.every(q=>q.shortfallMm===36.525701&&q.blocksIndependentStrip))
 for(const q of a.operator.actorEscape)assert(q.stages.slice(-3).every(s=>s.minimumBoxMm===-335&&!s.actorCanPass))
 assert.equal(a.completeRouteProved,false);assert.equal(a.physicalAcceptance,false);assert.equal(a.operationalPermission,false)
})
test('millimetre adverse and excessive north move fail an actual bound, not only prior identity',()=>{
 const dx=compareWetExteriorApproach(g113,{rackShiftX:-219})
 assert.equal(dx.fit.operatorPlanExcessMm,-.5)
 const y=compareWetExteriorApproach(g113,{portalCentreY:4399})
 assert.equal(y.portalBounds.bodySouthReserveMm,14);assert.equal(y.operator.operatorNoGauge.minimumBoxMm,14)
 const north=compareWetExteriorApproach(g113,{firstRowNorthShift:600})
 assert.equal(north.operations[0].stages[1].roomBoundsAfterPlanSetting.north,-90.4)
 assert.equal(north.operations[0].stages[1].minimumSettingAndFloorCeilingMm,-90.4)
})
