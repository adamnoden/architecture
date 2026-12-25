import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readPinFirstSource,comparePinFirst,trial,measuredTwo} from './court-east-positive-pin-first.mjs'
const source=readPinFirstSource(),base=comparePinFirst(source)
test('actual sleeve and two cheek contacts have finite setting gap, then settle before the relieved seat',()=>{
 assert.deepEqual(base.pin.sleeveDownGapRangeMm,[.125,.625]);assert.deepEqual(base.pin.eachCheekDownGapRangeMm,[.125,.625]);assert.equal(base.pin.worstTravelToBothCheeksMm,1.25)
 assert.equal(base.pin.replayed.cheekLowerLigamentMm,12.25);assert.equal(base.pin.replayed.cheekUpperLigamentMm,9.75)
 assert.equal(base.pin.priorZeroGapCheck,false);assert.equal(base.pin.actualEqualCheekContactMeasured,false)
 assert.deepEqual(base.seat.cutPlanMm,[7925,7229,7975,7300]);assert.equal(base.seat.stripToLockChamberMm,50)
 assert.equal(base.seat.remainingMinimumShoeThicknessMm,17);assert.equal(base.seat.standbyContactAreaAfterSettingMm2,900)
 assert.equal(base.seat.topChamberWebAfterShopMm,4);assert.equal(base.seat.neckToJawReserveMm,2);assert.equal(base.seat.matchedUndersideResidualMm,0)
 assert.equal(base.seat.lowestStandbySeparationAfterPinTravelMm,.75);assert.equal(base.geometryComparisonPass,true)
 assert.deepEqual(base.seat.retainedFittedTransportZ,source.replay.transport.fittedTransportZ);assert.equal(base.fit.exactHeadRetained,true)
 assert.equal(base.actualIndependentSupportVerified,false);assert.equal(base.physicalRenewalAccepted,false);assert.equal(base.structuralAdequacyAccepted,false)
})
test('2mm independently set relief fails; measured 2mm is conditional; do not machine the entire lock terrace',()=>{
 const two=comparePinFirst(source,{...trial,reliefDepthMm:2},base.receipts),fine=comparePinFirst(source,measuredTwo)
 assert.equal(two.seat.lowestStandbySeparationAfterPinTravelMm,-.25);assert.equal(two.geometryComparisonPass,false)
 assert.equal(fine.seat.lowestStandbySeparationAfterPinTravelMm,.5);assert.equal(fine.geometryComparisonPass,true);assert.equal(fine.actualMeasuredSettingAccepted,false)
 const unmeasured=comparePinFirst(source,{...measuredTwo,requiresMeasuredSeatRelativeSetting:false});assert.equal(unmeasured.fit.seatSettingBound,false)
 const full=comparePinFirst(source,{...measuredTwo,reliefTopology:'full-face'});assert.equal(full.seat.topChamberWebAfterShopMm,2);assert.equal(full.fit.localLockPreserved,false)
 assert.deepEqual(two.previousEvidence,[{stage:'retainedPin',state:'retained'},{stage:'standbyRelief',state:'withdrawn'},{stage:'recomputedRoute',state:'retained'},{stage:'retainedToolEnvelope',state:'retained'},{stage:'retainedHead',state:'retained'},{stage:'unrelatedHaunch',state:'retained'}])
})
test('the old zero-gap setting interferes at adverse setting, even with standby relief; exact source required',()=>{
 const old=comparePinFirst(source,{...trial,sleeveGapMm:0,cheekGapMm:0},base.receipts)
 assert.equal(old.fit.pinAssemblyNoInterference,false);assert.equal(old.geometryComparisonPass,false)
 const touch=comparePinFirst(source,{...trial,sleeveGapMm:.25,cheekGapMm:.25},base.receipts)
 assert.equal(touch.pin.sleeveDownGapRangeMm[0],0);assert.equal(touch.fit.pinAssemblyNoInterference,false);assert.equal(touch.geometryComparisonPass,false)
 assert.equal(old.previousEvidence.find(e=>e.stage==='recomputedRoute').state,'withdrawn')
 const stale=structuredClone(source);stale.replay.pin.slotZ++
 assert.throws(()=>comparePinFirst(stale),/Stale pin-first source identity/)
 assert.throws(()=>comparePinFirst(source,{...trial,reliefSouthReserveMm:0}),/Invalid finite pin-first stock/)
})
test('frozen comparison replay matches exact source and comparator variations',()=>{
 const saved=JSON.parse(readFileSync(new URL('court-east-positive-pin-first-replay.json',import.meta.url),'utf8'))
 assert.deepEqual(saved,JSON.parse(JSON.stringify({independent:base,measuredTwo:comparePinFirst(source,measuredTwo),independentTwo:comparePinFirst(source,{...trial,reliefDepthMm:2}),fullFaceTwo:comparePinFirst(source,{...measuredTwo,reliefTopology:'full-face'}),edgeTouchPin:comparePinFirst(source,{...trial,sleeveGapMm:.25,cheekGapMm:.25})})))
})
