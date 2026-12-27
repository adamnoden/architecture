import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetSouthSources} from './wet-south-sources.mjs'
import {compareWetSouthEntry} from './wet-south-entry.mjs'
import {compareWetSouthRoute} from './wet-south-route.mjs'
import {compareWetSouthAccess,wetSouthAccessSettings as S} from './wet-south-access.mjs'
const b=bindWetSouthSources(),route=compareWetSouthRoute(b,compareWetSouthEntry()),a=compareWetSouthAccess(b,route)
test('exact widened bay, source phases and lower feeder crossing remain accounted',()=>{
 assert.deepEqual(a.bay,[12153,-4715,2429,2880])
 assert.equal(a.bayAccess.localAccessReservationPositive,true)
 assert.equal(a.baySupport.padReservationClear,true)
 assert.equal(a.dryApproach.escapeWidth,685)
 assert.equal(a.dryApproach.normalWorkWidth,900)
 assert.equal(Math.min(...a.dryApproach.fixedBayPadMargins.flatMap(v=>v.checks.map(p=>p.afterSupportSetting))),15)
 assert.equal(a.sourceSweeps.all74.length,74)
 assert.equal(a.sourceSweeps.all74.filter(r=>r.axes[0]===null).length,2)
 assert.equal(a.sourceSweeps.stages.length,4)
 assert.deepEqual(a.sourceSweeps.package.slice(3),[620,610,700])
 assert(a.sourceSweeps.routePhasePlanChecks.every(r=>r.minimumReserve>0))
 assert(a.sourceSweeps.routeFullSweeps.every(r=>r.minRawPlanGap>0))
 assert(a.bayCrossings.longitudinalStanceConflict)
 assert(a.bayCrossings.gaugeFirstRestConflict)
 assert(a.bayCrossings.requiresGradeSeparatedSealedDryDeck)
 assert.equal(a.bayCrossings.lowerCrossings[0].workStances[3].longitudinalProjectionOverlapX,69.053541)
 assert.equal(a.bayCrossings.lowerCrossings[0].gaugeSweeps[3].longitudinalRestProjectionOverlapX,189.053541)
 assert.equal(a.bayCrossings.lowerSection.minimumLowerDatumDepthBelowDeckFormula,'D >= T + 589 mm')
 assert.equal(a.bayCrossings.lowerSection.installedLowerDatumDepth,null)
})
test('route exact finite profiles, independent bearings and failed east approach',()=>{
 assert.equal(a.routeCrossings.routeCoordinatesIndependentlyCompared,true)
 assert.equal(a.routeCrossings.crossingSection.maximumDeckRelativeToHouseFFL,62.946459)
 assert.equal(a.routeCrossings.supportPads.length,12)
 assert(a.routeCrossings.padChecks.every(p=>p.retained.every(r=>r.reserve>0)))
 assert(a.dryApproach.westPathFiniteClear)
 assert(!a.dryApproach.eastPathFiniteClear)
 assert(a.diagnostics.includes('north-apron-east-stance-approach-blocked'))
 assert.equal(a.dryApproach.approaches[1].margins.filter(v=>v.reserve<=0).length,2)
 assert.equal(a.dryApproach.tightPadCorridor.firstMinimumWidening,80)
 assert.equal(a.dryApproach.tightPadCorridor.secondMinimumWidening,377)
 assert.equal(a.dryApproach.eastDhwReturnHorizontalOnly.intervalWidth,2)
 assert.equal(a.dryApproach.eastDhwReturnHorizontalOnly.verticalToleranceAtMinimumX,50.950957)
})
test('full source gauge comparison is separate from actual unknown exterior fitting',()=>{
 assert.deepEqual(a.removal.fittedHandlingGauge,[640,630,720])
 assert.equal(a.removal.simultaneousGap,-80)
 assert.equal(a.removal.minimumPitch15,645)
 assert.equal(a.removal.highLift.disjointInstalledGaugeReserve,10)
 assert.equal(a.removal.highLift.packedNorthApproachGaugeReserve,-247.053541)
 assert.equal(a.removal.highLift.equalPitchAndRaised210GaugeStressReserve,-197.053541)
 assert.equal(Math.min(...a.removal.localFirstRest.flatMap(q=>q.retainedPads.map(p=>p.afterSupportSetting))),15)
 assert.equal(a.removal.highLift.actualFirstRestShelfAndStops,null)
 assert(a.diagnostics.includes('full-shared-gauge-high-packed-approach-conflict'))
})
test('failure controls withdraw the affected local comparison, source geometry unchanged',()=>{
 for(const patch of [{primaryBlocked:true},{reliefBlocked:true},{primaryBlocked:true,reliefBlocked:true},{primaryBlocked:true,reliefBlocked:true,spillBlocked:true},{spillBlocked:true},{commonReceiver:true},{receiverSubmerged:true},{spillEntersDry:true},{warningVisible:false},{containmentClosureAvailable:false}]){
  const q=compareWetSouthAccess(b,route,{...S,...patch});assert(!q.receiving.retainedRolesUnobstructed);assert(q.diagnostics.includes('single-or-common-mode-receiving-failure'))
 }
 for(const patch of [{tailCaptureBothEnds:false},{zeroEnergy:false},{workerBelowMovingLoad:true},{movingCaptureAndDrive:false},{positiveFirstRestStop:false},{independentRestSupport:false}]){
  const q=compareWetSouthAccess(b,route,{...S,...patch});assert(!q.retention.sequenceSatisfied);assert(q.diagnostics.includes('unsafe-release-or-stationary-tail-control'))
 }
 for(const patch of [{canopyCarrier:true},{sharedBuildingStructure:true},{retiredRestOccupied:true},{protectedDryFloorIndependent:false},{simultaneousGaugeMoves:true},{radialLift:720}]){
  assert(compareWetSouthAccess(b,route,{...S,...patch}).diagnostics.length>a.diagnostics.length)
 }
 assert.throws(()=>compareWetSouthAccess(b,route,{...S,actual:{...S.actual,siteGrade:0}}),/Actual evidence remains unprovided/)
 const bad=structuredClone(route);bad.selected.routes[0].verticesMm[2][0]++
 assert.throws(()=>compareWetSouthAccess(b,bad),/coordinate drift/)
 assert.equal(a.receiving.physicalReceivingProved,false)
 assert.equal(a.receiving.actualMinimumCatchmentVolume,null)
 assert(a.completeRouteProved===false&&a.physicalAcceptance===false&&a.siteAcceptance===false&&a.operationalPermission===false)
})
