import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetReceiverProvenance} from './wet-receiver-provenance.mjs'
import {compareWetReceiverRetention,wetReceiverRetentionSettings as defaults} from './wet-receiver-retention.mjs'
const {sourceReceipt,geometry}=bindWetReceiverProvenance()
const r=compareWetReceiverRetention(sourceReceipt,defaults,geometry)
test('650 mast fails exact RWT cartridge and conditional STR reentry; shorter cases held',()=>{
 assert.equal(r.firstMast.cartridgeOverlapMm2,6350)
 assert.equal(r.firstMast.rawObstacleMarginsMm.cartridge,-63.5)
 assert.equal(r.firstMast.afterIndependentSettingsMm.conditionalSTRBeam,-12.5)
 assert(!r.firstMast.mastPlanOnlyClear)
 assert.deepEqual(r.shortenedMastComparisons.map(x=>x.plan),[[12138,5982,200,566],[12153,5982,200,551]])
 assert.deepEqual(r.shortenedMastComparisons.map(x=>x.afterIndependentSettingsMm.cartridge),[.5,15.5])
 assert.deepEqual(r.shortenedMastComparisons.map(x=>x.afterIndependentSettingsMm.conditionalSTRBeam),[.5,15.5])
 assert(r.shortenedMastComparisons.every(x=>x.mastPlanOnlyClear&&!x.actualQualified&&x.minimumFanPlanReserveMm<15))
})
test('same-pocket 200x650 opposed footing fails all possible Y poses including independent gallery',()=>{
 assert.deepEqual(r.opposing.samePocketYStartLimitsMm,[5350,5450])
 assert.deepEqual(r.opposing.bare.map(x=>x.rawWidthMm),[123,71,48])
 assert.deepEqual(r.opposing.withGallery.map(x=>x.rawWidthMm),[10,48])
 assert.deepEqual(r.opposing.withNarrowGallery.map(x=>x.rawWidthMm),[20,48])
 assert.equal(r.opposing.bareMinimumWidthDeficitMm,97)
 assert.equal(r.opposing.withGalleryMinimumWidthDeficitMm,172)
 assert.deepEqual(r.opposing.fullAxisIndependentSetting.minimumDeficitsMm,[107,182,182])
 assert(!r.opposing.secondSamePocketBaseFits)
})
test('independent tails need cantilever actions, capture, closure, fitting and actual tools',()=>{
 assert.deepEqual(r.tailRetention.map(x=>x.reaction.outsideNearestEdgeMm),[[10,102],[325,152],[550,102],[325,332]])
 assert.deepEqual(r.tailRetention.map(x=>x.reaction.necessaryUpliftPerUnitDownwardLoad),[.156923,1.625,2.75,1.625])
 assert(r.firstMast.allLoadsOutsideBearingPolygon&&r.firstMast.singleMastWouldNeedCantileverAndUplift)
 assert.deepEqual(r.tailRetention.map(x=>x.stationaryTail.relativeStraightLengthMm),[610,390,830,170])
 assert.deepEqual(r.tailRetention.map(x=>x.stationaryTail.availableRelativeAxialLengthMm),[610,46,830,46])
 assert.equal(r.tailRetention[0].stationaryTail.union.radialBodyOnlyReserveMm,7.328639)
 assert.equal(r.tailRetention[1].stationaryTail.union.axialBodyOnlyReserveMm,-32.5)
 assert.equal(r.tailRetention[1].stationaryTail.union.rejectedOneStockSupportDepthComparison.exposureDeficitMm,117.5)
 assert(r.tailRetention.slice(2).every(x=>x.stationaryTail.matching32JointAbsent&&x.stationaryTail.union===null))
 assert(r.catalogues.supports.every(x=>x.adopted===false))
 assert(!r.completeRetentionProved&&!r.physicalAcceptance&&!r.independentStationaryAndMovingCaptureProved)
 assert(Object.values(r.actual).every(x=>x===null))
})
test('actual metadata cannot be fabricated and missing exact interface refused',()=>{
 assert.throws(()=>compareWetReceiverRetention(sourceReceipt,{...defaults,actual:{...defaults.actual,anchorLeverAndRating:true}},geometry),/cannot be invented/)
 assert.throws(()=>compareWetReceiverRetention(sourceReceipt,defaults,{}),/Bound receiver cartridge/)
})
