import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {bindWestHostG44,compareWetDryHost,wetDryHostSettings as S} from './wet-dry-host.mjs'
const i=bindWetHouseSources(),r=compareWetDryHost(i)
test('bind exact G44 predecessor with fresh shared source account; preserve local niche, hanging and protected escape',()=>{
 assert.equal(r.sourceAccount.G44.commit,'a74231d8d1eebb1c39da29f957e658e78ed2d40c')
 assert.equal(r.sourceAccount.G44Bindings.length,41);assert(r.sourceAccount.G44Bindings.some(q=>q.scope==='actual working base'))
 assert.equal(r.retainedG44.edit.cloakSouthShiftMm,125);assert.equal(r.retainedG44.edit.storageSouthShiftMm,125);assert.equal(r.retainedG44.escape.recordedReserveMm,17.5)
 assert.deepEqual(r.retainedG44.storage,[3537.5,1212.5,4662.5,1812.5]);assert.deepEqual(r.retainedG44.terminal,[3497,2010,3617,2190])
 assert.throws(()=>bindWestHostG44(undefined,{...r.sourceAccount.G44,commit:'not-G44'}),/Exact G44/)
})
test('occupied Study, Cloak and living territory reject both independent rectangle orientations, including desk/chair-only move',()=>{
 for(const k of ['study','cloak','living','studyAfterDeskChairOnlyMove'])assert(r.interior[k].every(x=>!x.fitCount))
 assert(r.interior.studyEvenEmpty.every(x=>x.fitCount>0))
 assert.equal(r.interior.actualIndependentNewRoomDoor,null);assert.equal(r.interior.stairChanged,false)
})
test('west detached host alternative avoids known static exterior conflicts but direct west entry clashes wet radiator and local operation',()=>{
 assert(r.westTrial.geometricIndependentDryEnvelopeScreen)
 const w=r.westDirectFeederObstacleRows
 for(const id of ['study-chair','study-emitter-full-front-pull','G43-study-operator'])assert(w.find(x=>x.id===id).marginMm<0)
 assert.deepEqual(r.westTrial.windowInterference.windowRows[0].rawBand,[1600,2600])
 assert.equal(r.westTrial.windowInterference.windowRows[0].bodyProjectionOverlapMm,1000)
 assert.equal(r.westTrial.windowInterference.windowRows[1].approachProjectionOverlapMm,1000)
 assert.equal(r.westTrial.actualIndependentIncomingSource,null)
})
test('south-west clear host includes separate approach, real fields, supported proxy lane and independent access, but serial work only',()=>{
 const t=r.selectedSouthTrial
 assert.deepEqual(t.outer,[1000,-3550,3009,2209]);assert.deepEqual(t.room,[1429.5,-3120.5,2150,1350])
 assert.deepEqual(t.board,[1479.5,-2095.5,650,300]);assert.deepEqual(t.pv,[2254.5,-2045.5,500,250])
 assert.deepEqual(t.boardWorking,[1479.5,-3095.5,650,1000]);assert.deepEqual(t.pvWorking,[2204.5,-3045.5,600,1000])
 assert.equal(t.dryAisle[2],700);assert.equal(t.cargoPortal[2],1400);assert.equal(t.personnelPortal[3],700)
 assert(t.cargoLanes.every(q=>q.sideReserveBeyondGaugeSettingsMm===5&&q.opposedAisleOverlapMm2===0&&q.otherStationOverlapMm2===0))
 assert.equal(t.windowInterference.reserveAfterTwoSettingsMm,31);assert.equal(t.windowInterference.windowRows[0].authoredCentre,2100)
 assert.equal(t.windowInterference.windowRows[1].bodyProjectionOverlapMm,609)
 assert.equal(t.bodyObstacleRows.find(q=>q.id==='PV-withdrawal').reserveMm,20)
 assert(t.sequentialTaskAccessComparison);assert(t.taskPaths[0].ifAnotherCargoMoves[0].reserveMm<0)
 assert(t.geometricIndependentDryEnvelopeScreen);assert.equal(t.actualHostFloorZ,null);assert.equal(t.actualHostCeilingOrRoofZ,null);assert.equal(t.physicalAcceptance,false)
})
test('one 7mm eastward displacement loses minimum clearance to retained canopy outer band; old north frontage trial fails',()=>{
 const east=compareWetDryHost(i,{...S,hostOuterOrigin:[1007,-3550]}).selectedSouthTrial
 assert.equal(east.envelopeRows.find(v=>v.id==='independent dry approach').rows.find(v=>v.id==='pedestrian-only-covered-outer-band-0').reserveAfterTwoSettingsMm,14)
 assert.equal(east.geometricIndependentDryEnvelopeScreen,false)
 const north=compareWetDryHost(i,{...S,hostOuterOrigin:[1000,-3500]}).selectedSouthTrial
 assert.equal(north.windowInterference.reserveAfterTwoSettingsMm,-19);assert.equal(north.geometricIndependentDryEnvelopeScreen,false)
})
test('no fabrication of actual closure or source product change; actual old equipment cutover and all operation still held',()=>{
 assert.equal(r.installationScreen.minimumPVStressTopMm,2760);assert.equal(r.installationScreen.actualHostClearHeight,null)
 assert.equal(r.actual.actualRetirementAndCircuitContinuity,null);assert.equal(r.actual.actualIndependentHousePenetrationAndRestoration,null)
 assert.equal(r.completeRouteProved,false);assert.equal(r.siteAcceptance,false)
 assert.throws(()=>compareWetDryHost(i,{...S,actual:{...S.actual,actualFittedCabinetsToolsAndMass:'invented'}}),/Unknown actual/)
 const bad=structuredClone(i);bad.source.occupied.utility.electricalStation[2]++
 assert.throws(()=>compareWetDryHost(bad))
})
