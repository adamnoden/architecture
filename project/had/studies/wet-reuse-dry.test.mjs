import test from 'node:test'
import assert from 'node:assert/strict'
import {readReuseDrySources,compareReuseDry,REUSE_DRY} from './wet-reuse-dry.mjs'
const {g115,g44,live}=readReuseDrySources(),calc=(a=g115,b=g44,c=live)=>compareReuseDry(a,b,c),r=calc()
test('rotate full independent operation, not merely both bodies',()=>{
 assert.deepEqual(r.station.outer,REUSE_DRY.station);assert.deepEqual(r.host.outer,REUSE_DRY.host)
 assert.equal(r.guardChecks.length,8);assert(r.guardChecks.every(q=>q.foldedClashes.length===0))
 assert.equal(r.station.sameTangentClashMm2,44000)
 assert.equal(r.station.stages.length,g115.dry.coils.localStages.length)
 assert.equal(r.escape.hostStationOuterGapMm,1270)
 assert.equal(r.escape.extentShortfallMm,728)
 assert.equal(r.escape.eastStationGuardGapMm,35);assert.equal(r.carriers.eastMouth.shortfallMm,115)
 assert.deepEqual(r.escape.sourceFoot,[1500,-600,-1800])
 assert.deepEqual(r.escape.sourceBypass.at(0),[1000,13500,-1800])
 assert.equal(r.escape.stationSweeps[0].clashes[0].overlapMm2,74800)
})
test('manual reach and under-window height conditional, not rated remote qualification',()=>{
 assert.equal(r.height.lowReachMm,644.204936);assert.equal(r.height.ownerIndependentLowWestReserveMm,-45.174)
 assert.equal(r.height.minimumMouthRaiseMm,112.917131)
 assert.equal(r.height.highTrialWindowReserveMm,-25)
 assert(r.carriers.height750.reachMm<600)
 assert.equal(r.isolatedRemote.actualSafeRenewal,false)
 assert.equal(r.isolatedRemote.manualReachWaived,false)
 assert.equal(r.completeDryRenewalQualified,false)
})
test('native clipped south floor and desk rule out optimistic low line',()=>{
 assert.equal(r.localStudy.south.deficitMm,14.5);assert.equal(r.localStudy.south.twoSettingsDeficitMm,39.5)
 assert.equal(r.localStudy.south.actor650DeficitMm,539.5)
 assert(r.localStudy.lowRoutes.slice(0,2).every(q=>q.conflicts.some(o=>o.id==='service-emitter-study-W')))
 assert.equal(r.localStudy.lowRoutes[2].sourceFloorExcluded,true)
 assert.deepEqual([r.localStudy.existingD6DeficitMm,r.localStudy.existingD8DeficitMm,r.localStudy.existingCabinetDeficitMm],[883,5,110])
})
test('reject promoted actual mechanism and altered full folded route',()=>{
 assert.throws(()=>compareReuseDry(g115,g44,live,{...r.actual,ratedRemoteEndCapture:true}),/No physical evidence/)
 let m=structuredClone(live);m.gardenFailureBypass.frontApproach.route[3][1]+=1
 assert.throws(()=>calc(g115,g44,m),/retained full folded route drift/)
 let n=structuredClone(g115);n.sameState.dryAxis[0]+=1
 assert.throws(()=>calc(n),/Expected values/)
})
