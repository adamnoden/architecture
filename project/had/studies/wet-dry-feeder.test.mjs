import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {compareWetDryHost} from './wet-dry-host.mjs'
import {bindG44FeederSources,compareWetDryFeeder,verifyG44FeederReceipts,g44Pin,feederStudyHost} from './wet-dry-feeder.mjs'
const bound=bindG44FeederSources(),r=compareWetDryFeeder(bound)
test('G44 exact tree, receipt, G43 preserved local edit, 41 historical source hashes and 34 current native matches',()=>{
 assert.equal(r.source.commit,g44Pin.commit);assert.equal(r.source.currentNativeDigest,g44Pin.nativeBinding)
 assert.equal(r.source.checks.length,41);assert.equal(r.source.checks.filter(v=>v.scope==='exact current source').length,34)
 assert.deepEqual(r.retained.storage,[3537.5,1212.5,4662.5,1812.5]);assert.equal(r.retained.escape.recordedReserveMm,17.5)
 const at=p=>execFileSync('git',['show',g44Pin.commit+':'+p],{maxBuffer:1e7})
 const a=at('project/ias/studies/room-lighting-independent-feeder.results.json'),b=at('project/ias/studies/room-lighting-niche.results.json')
 assert.throws(()=>verifyG44FeederReceipts(Buffer.concat([a,Buffer.from(' ')]),b),/G44 receipt drift/)
 assert.throws(()=>verifyG44FeederReceipts(a,Buffer.concat([b,Buffer.from(' ')])),/G43 receipt drift/)
})
test('source-preserving low off-axis strip at final west pod; exact clearance controls',()=>{
 assert.deepEqual(r.choice.host,feederStudyHost)
 assert.equal(r.choice.turnY,1911.25);assert.equal(r.route.installedStraightStudyBandOnly,true)
 assert.equal(r.route.sideTrimGapMm,25);assert.equal(r.route.lampGapMm,235);assert.equal(r.route.oldStudyWorkerGapMm,96)
 assert.equal(r.route.alternativeSouthOffAxis.southShelf.grossReserveMm,47.5)
 assert.equal(r.route.alternativeSouthOffAxis.offAxis.separateGrossReceivingFieldFits,true)
 assert.equal(r.route.alternativeSouthOffAxis.unchangedCabinetSideDeficitMm,110)
 assert.deepEqual(r.route.alternativeSouthOffAxis.coatAccess.temporaryReceiverOverlapsMm2,[6900]);assert.equal(r.route.alternativeSouthOffAxis.coatAccess.actualPermanentFeederAndNormalHangingAccessQualified,false)
 assert.equal(r.route.studyStatic.find(v=>v.id==='local-study-access-1').gapMm,96);assert.equal(r.route.alternativeSouthOffAxis.cloakStatic.find(v=>v.id==='local-cloak-entry-0').gapMm,25)
 assert.equal(r.route.cloakedDirectSouthRejected.westernCorridor.deficitMm,127.5)
 assert.equal(r.route.cloakedDirectSouthRejected.easternCorridor.deficitMm,127.5)
 assert.equal(compareWetDryFeeder(bound,{axisX:3211}).route.installedStraightStudyBandOnly,false)
 const resurrect=compareWetDryFeeder(bound,{turnY:2100})
 assert.equal(resurrect.route.alternativeSouthOffAxis.offAxis.separateGrossReceivingFieldFits,false)
 assert.equal(resurrect.route.installedStraightStudyBandOnly,false)
})
test('retained front pier and separate corner/renewal reject the actual coordinated low feeder',()=>{
 assert.deepEqual(r.route.facadePier.retainedRoughPierX,[2600,3400])
 assert.equal(r.route.facadePier.rightJambGapMm,140);assert.equal(r.route.facadePier.belowAdjacentWindowSillMm,100)
 assert.equal(r.route.facadePier.existingOpeningAdmitted,false)
 assert.equal(r.operations.podAisleOverlapMm2,18900)
 assert.equal(r.route.levelSensitivity.ifHostAtThatGradeLocalPortAxisMm,2400);assert.equal(r.route.levelSensitivity.actualHostFloorZ,null)
 assert.equal(r.operations.cornerWorker.westSideExcludedByUnion,true)
 assert.deepEqual(r.operations.studyReceiverConflicts.map(v=>[v.id,v.overlapMm2]),[['local-study-receiver',7525],['local-study-front-transit',5187]])
 assert.equal(r.operations.northStockWithdrawal.rigidReserveMm,-3083);assert.equal(r.operations.southStockWithdrawal.rigidReserveMm,-2356.75)
 assert.equal(r.operations.offAxisShortStockCloakWithdrawal.rigidReserveMm,-98)
 assert.equal(r.operations.capMouthStrictlyOverMm,12);assert.equal(r.operations.actualClearMouthMm,null)
})
test('no actual invented supply, fitting, support or release evidence; no adopted feeder',()=>{
 assert.throws(()=>compareWetDryFeeder(bound,{actual:{...r.actual,incomingWestService:'invented'}}),/No invented/)
 assert.throws(()=>compareWetDryFeeder(bound,{actual:{}}),/All actual evidence fields required/)
 assert.equal(r.completeFeederQualified,false);assert.equal(r.physicalAcceptance,false);assert.equal(r.operationalPermission,false)
 assert(Object.values(r.actual).every(v=>v===null))
})

test('same-state electrical host and feeder use identical final seven plan reservations',()=>{
 const h=compareWetDryHost().selectedSouthTrial,host={outerXYWH:h.outer,roomXYWH:h.room,boardXYWH:h.board,pvXYWH:h.pv,boardWorkingXYWH:h.boardWorking,pvWorkingXYWH:h.pvWorking,dryAisleXYWH:h.dryAisle}
 assert.deepEqual(host,feederStudyHost)
 assert.equal(compareWetDryFeeder(bound,{host}).operations.podAisleOverlapMm2,18900)
 assert.equal(h.sourceExteriorGradeComparatorMm,bound.authoredGradeComparatorMm)
})
