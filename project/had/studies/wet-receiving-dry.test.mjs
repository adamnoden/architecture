import test from 'node:test'
import assert from 'node:assert/strict'
import {readExactG112DryReceiving,compareWetReceivingDry,evaluateDryReceivingSequence} from './wet-receiving-dry.mjs'
const p=readExactG112DryReceiving(),r=compareWetReceivingDry(p)
test('immutable G112 body and exact independent western receiving trial; source actor veto',()=>{
 assert.equal(r.source.G112.commit,'67edcf23e54a23dc81fd2bcf73b4619ac2b1f002')
 assert.deepEqual(r.retained.hostOuter,[1000,-3550,3009,2209]);assert.deepEqual(r.retained.studyAxis,[3210,1911.25,600]);assert.equal(r.retained.escapeReserveMm,17.5)
 assert.deepEqual(r.sidecar.outer,[-569,-3400,1534,2059]);assert.deepEqual(r.sidecar.room,[-139.5,-2970.5,675,1200])
 assert.deepEqual(r.sidecar.approach,[-1769,-4600,1200,3259]);assert.deepEqual(r.sidecar.door,[-569,-2720.5,429.5,700])
 assert(r.sidecar.extChecks.every(c=>[...c.host,...c.external].every(v=>v.overlapMm2===0)))
 assert.equal(r.sidecar.retainedOuterGapAfterSettingsMm,15)
 assert.equal(r.sidecar.commonActorWidthDeficitMm,25);assert.equal(r.sidecar.centredActorReserveAfterSettingMm,2.5);assert.equal(r.sidecar.fullCargoStressWidthDeficitMm,15)
 assert.equal(r.sidecar.actualSiteAndAccess,null)
 const changed=structuredClone(p);changed.host.selectedSouthTrial.outer[1]-=1
 assert.throws(()=>compareWetReceivingDry(changed),/Exact supplied G112/)
})
test('frontage, host and south routes all fail same-state operation; grade-only raised sensitivity held',()=>{
 const a=r.lateralAlternatives
 assert.deepEqual(a.frontage.remainingFrontWidthsMm,[25,1126]);assert.equal(a.frontage.openingFaceReserveAfterSettingsMm,-94)
 assert.equal(a.frontage.shortfallTo15Mm,109);assert.equal(a.frontage.minimumFrontageForThisBearingMm,1360)
 assert.equal(a.frontage.windows[0].carrierProjectionOverlapMm,1000);assert.equal(a.frontage.windows[0].belowSillMm,100)
 assert.deepEqual(a.directHost.conflicts.map(c=>[c.id,c.overlapMm2]),[['board',65000],['PV',50000],['dry aisle',40550]])
 assert.deepEqual(a.south.conflicts.map(c=>[c.id,c.overlapMm2]),[['board full cargo sweep',69000],['PV full cargo sweep',69000]])
 assert.deepEqual(r.highTrial.localBandZ,[2350,2450]);assert.equal(r.highTrial.reserveAfterG44SettingMm,25);assert.equal(r.highTrial.actualIndependentCarrierSupports,null)
})
test('one-coil packing is not independent receiving/return; narrow geometry requires extensive segmentation',()=>{
 const n=r.renewal
 assert.equal(n.oneCoilAndWorker.anyFit,true);assert.deepEqual(n.oneCoilAndWorker.orientations[1],[25,25])
 assert.equal(n.oneCoilAndWorkerPlanTrial.workerReceiverOverlapMm2,16400)
 assert.equal(n.sameEndOldNewCoils.anyFit,false);assert.equal(n.actualHistoricalPlatformWithSetting.anyFit,false)
 assert.equal(n.separateLinearReceiverAndCoil.oneCoilLengthDeficitMm,214);assert.equal(n.separateLinearReceiverAndCoil.twoCoilsLengthDeficitMm,739)
 assert.equal(n.lateralDeficitMm,100);assert.equal(n.commonActorAndReceiverDeficitMm,175);assert.deepEqual(n.optimisticCombinedLowerBoundsMm,[850,1700])
 assert.equal(n.axialWorkerBeyondReceiver.flatRigidPieceLimitMm,250);assert.equal(n.axialWorkerBeyondReceiver.raisedRigidPieceLimitMm,169.615242)
 assert.equal(n.priorStraight.minAxialWorkerFlatPieces,15);assert.equal(n.priorStraight.minAxialWorkerRaisedPieces,22)
 assert.equal(n.frontageNewSections.totalPlanLengthMm,6980.75);assert.equal(n.frontageNewSections.emptyRoomMinimumPieces,8)
 assert.equal(n.frontageNewSections.narrowRoomFlatOperatorMinimumPieces,31);assert.equal(n.frontageNewSections.narrowRoomRaisedOperatorMinimumPieces,42)
})
test('700 is only a body sensitivity, never a completed station or route',()=>{
 const w=compareWetReceivingDry(p,{clearWidth:700})
 assert.equal(w.sidecar.centredActorReserveAfterSettingMm,15);assert.equal(w.sidecar.commonActorWidthDeficitMm,0)
 assert.equal(w.renewal.commonActorAndReceiverDeficitMm,150);assert.equal(w.completeDryRenewalQualified,false)
 assert.equal(w.lateralAlternatives.frontage.shortfallTo15Mm,109)
})
test('explicit G44 sequence fails missing old capture, live release, unretained release, reordered and invented evidence',()=>{
 const {sourceStages:s,declaredSequence:d}=r.protocol
 assert.equal(evaluateDryReceivingSequence(s,d).declaredSequenceOnly,true)
 const mutate=(id,k,v)=>{const a=structuredClone(d);a.find(x=>x.id===id)[k]=v;return evaluateDryReceivingSequence(s,a)}
 assert.equal(mutate('engage-end-captures','declaredRoles',[]).declaredSequenceOnly,false)
 assert.equal(mutate('release-old','isolated',false).declaredSequenceOnly,false)
 assert.equal(mutate('withdraw-old','releasesUnretained',true).declaredSequenceOnly,false)
 assert.equal(mutate('insert-new','loadedTurn',true).declaredSequenceOnly,false)
 assert.equal(mutate('test','evidence','asserted').declaredSequenceOnly,false)
 assert.equal(evaluateDryReceivingSequence(s,d.slice().reverse()).declaredSequenceOnly,false)
 assert.throws(()=>compareWetReceivingDry(p,{actual:{...r.actual,actualSupplierAndAllCircuitCutover:true}}),/No invented/)
 assert.equal(r.physicalAcceptance,false);assert.equal(r.operationalPermission,false)
})
