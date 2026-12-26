import assert from 'node:assert/strict'
const f=x=>+x.toFixed(6),x2=r=>r[0]+r[2],y2=r=>r[1]+r[3]
const overlap=(a,b)=>Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1]))
export function exteriorReservationBounds(b){
 const p=b.previous.live.source.occupied.plant,room=b.g112.trunk.rack.room,rack=b.geometry.rack,required=700,riser=p.riserGross,ob=b.previous.live.bound.geometry.protectedPlan,weather=b.previous.live.bound.geometry.weatherFaceX
 assert.deepEqual(room,[9397,3797,2173.5,1983.5]);assert.deepEqual(riser,[9400,4700,550,700])
 const eastFace=room[0]+room[2],maxRackX=eastFace-rack[2]-required,minRackX=x2(riser),rawConflict=f(minRackX-maxRackX)
 assert.equal(rawConflict,209.5)
 const width=eastFace-x2(rack),opposedGauge=680
 const dock=b.g112.trunk.access.sourceDeck,leaf=b.previous.live.source.wet.source.fittedDoor.parkedLeafBoxMm
 const southBypass=ob.utilityStage[0]-weather,southOther=ob.heatPump[0]-x2(ob.utilityStage),northBypass=ob.eastReceiver[0]-weather
 return {rack,room,riser,rackRiserOverlapMm2:f(overlap(rack,riser)),minimumWholeRackXToAvoidRiserRaw:minRackX,maximumRackXToPreserve700East:maxRackX,rawIncompatibilityMm:rawConflict,
  rackMinIfOpposed10SettingsAnd15Target:x2(riser)+35,rawIncompatibilityWithOpposedSettingsMm:f(x2(riser)+35-maxRackX),
  scope:'Necessary for an unbroken rectangular full rack reserve. A shaped rack/tail recess is not admitted; individual stationary tails and supports must be checked separately.',
  exterior:{weather,protected:ob,leafPlan:[leaf[0],leaf[1],leaf[3],leaf[4]],oldDock:dock,oldDockOverlapMm2:f(overlap(dock,ob.heatPump)),oldLeafHeatPumpOverlapMm2:f(overlap([leaf[0],leaf[1],leaf[3],leaf[4]],ob.heatPump)),
   clearedDockDoesNotClearOtherObstacles:true,southStageWestRaw:southBypass,southStageEastRaw:southOther,southNeedAdditionalWestWidthMm:required-southBypass,northReceiverWestRaw:northBypass,northNeedAdditionalWestWidthMm:required-northBypass,
   eastPocketWidthMm:ob.heatPump[0]-weather,eastActorAndGaugeWidthMm:required+opposedGauge,eastActorAndGaugeShortMm:required+opposedGauge-(ob.heatPump[0]-weather),
   actualIndependentRestAndSite:null},
  indoor:{eastStripWidthMm:width,remainingIfGaugeOccupiesMm:width-opposedGauge,separateActorAndGaugeWidthMm:required+opposedGauge,separateActorAndGaugeDeficitMm:required+opposedGauge-width},
  actualRetiredDock:null,actualRatedTailAndMovingSupport:null,actualSiteReceiving:null,physicalAcceptance:false}
}
