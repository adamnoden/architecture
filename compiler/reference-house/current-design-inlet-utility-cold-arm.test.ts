import test from 'node:test'
import assert from 'node:assert/strict'
import {readCurrentDesignResolution} from './current-design/resolve.js'
import {readInletSourceEnvelopeCase,readLocalUtilityPocketSettings} from './current-design/inlet-source-envelope.js'
import {readGroundSectionCase} from './current-design/structural-ground.js'
import {compareUtilityColdArm,compareUtilityColdArmTrials} from '../../project/had/studies/inlet-utility-cold-arm.js'

const resolved=readCurrentDesignResolution(),ground=readGroundSectionCase(resolved).ground
const base=readInletSourceEnvelopeCase(resolved).sourceEnvelope,request={...base,settings:readLocalUtilityPocketSettings()}
const compare=(trial?:unknown)=>compareUtilityColdArm(resolved,request,ground,trial)
const trial={scope:'conditional-boundary-trial-not-installation',coldTie:'assume-retired-at-bound-cold-takeoff',sink:{kind:'assume-independent-pillar-bodies',
  floodRimUpperLocalMm:850,coldMouthLowerLocalMm:900,hotMouthLowerLocalMm:900,minimumFreeGapComparisonMm:25}}

test('authenticated Utility fixture and tie identities do not make the default an installed single-source case',()=>{
 const r=compare()
 assert.deepEqual(r.boundaries.coldTie.takeoffMm,[10350,3200,2945])
 assert.deepEqual(r.boundaries.coldTie.oldTrunkTailMm,[11200,1800,2945])
 assert.deepEqual(r.boundaries.coldTie.oldColdFixtureStartXYMm,{sink:[11200,1800],washer:[11200,1800]})
 assert.deepEqual(r.incident.fixtureReservationMm,[10076,800,598,600])
 assert.deepEqual(r.boundaries.sink.fixtureReservationMm,[10935,740,600,600])
 assert.equal(r.boundaries.coldTie.physicalFinalConnectorsQualified,false)
 assert.equal(r.boundaries.coldTie.actualCapVerified,false)
 assert.equal(r.boundaries.sink.actualOutletsAndInstalledAirGapQualified,false)
 assert.deepEqual(r.sourceDutiesLmin,{utility:20,plant:45})
 assert.deepEqual(r.possibleNominalFeeds,['utility-lodge-cold','plant-cold-header','plant-hot-at-utility-sink'])
 assert.equal(r.receiverComparison,null);assert.equal(r.actualSingleSourceQualified,false)
})
test('restoring either crossfeed, submerging either outlet or reducing air clearance withdraws credit',()=>{
 const mouths=[['coldMouthLowerLocalMm',849],['hotMouthLowerLocalMm',849],['coldMouthLowerLocalMm',874],['hotMouthLowerLocalMm',874]] as const
 const [oldTie,shared,...adverseMouths]=compareUtilityColdArmTrials(resolved,request,ground,[
  {...trial,coldTie:'retained-or-unverified'},
  {...trial,sink:{kind:'shared-or-unverified'}},
  ...mouths.map(([mouth,mm])=>({...trial,sink:{...trial.sink,[mouth]:mm}}))
 ])
 assert.equal(adverseMouths.length,mouths.length)
 assert.notStrictEqual(oldTie.incident.fixtureReservationMm,shared.incident.fixtureReservationMm)
 assert.deepEqual(oldTie.possibleNominalFeeds,['utility-lodge-cold','plant-cold-header'])
 assert.equal(oldTie.receiverComparison,null)
 assert.deepEqual(shared.possibleNominalFeeds,['utility-lodge-cold','plant-hot-at-utility-sink'])
 assert.equal(shared.receiverComparison,null)
 for(const r of adverseMouths){
  assert.deepEqual(r.possibleNominalFeeds,shared.possibleNominalFeeds);assert.equal(r.receiverComparison,null)
 }
})
test('explicit separate boundaries reuse just the two native free-route Utility profiles at their own branch rate',()=>{
 const r=compare(trial),a=r.receiverComparison!
 assert.deepEqual(r.possibleNominalFeeds,['utility-lodge-cold'])
 assert.equal(r.utilityOnlyUnderDeclaredConditions,true)
 assert.equal(a.maximumSourceComparisonLmin,92.722918)
 assert.equal(a.survivingRoutes.length,2)
 assert.ok(a.survivingRoutes.every(p=>Math.abs(p.reservoirStageMm!-408.0799663)<1e-7&&Math.abs(p.indoorCoverAirReserveMm!-81.9200337)<1e-7))
 assert.equal(a.notActualReleaseOrReceiverRating,true)
 assert.equal(r.hotStoreOrUpperInventoryMaximumLitres,null);assert.equal(r.actualIncidentDischargeLmin,null)
 assert.equal(r.actualSingleSourceQualified,false);assert.equal(r.wholeRoomOrPlantQualified,false)
})
test('same conditional topology cannot replace missing or incompatible hydraulic inputs',()=>{
 const noGround=compareUtilityColdArm(resolved,request,undefined,trial)
 assert.equal(noGround.utilityOnlyUnderDeclaredConditions,true);assert.equal(noGround.receiverComparison,null)
 const changed=compareUtilityColdArm(resolved,{...request,settings:{...request.settings,utilityApertureNominalMm:6.4}},ground,trial)
 assert.notEqual(changed.source.inletRequestDigest,compare(trial).source.inletRequestDigest)
 assert.ok(changed.receiverComparison!.maximumSourceComparisonLmin<92.722918)
 assert.throws(()=>compareUtilityColdArm(resolved,{...request,bindingDigest:'0'.repeat(64)},ground,trial))
 for(const forged of [{...trial,installed:true},{...trial,scope:'actual-measured'},{...trial,sink:{...trial.sink,minimumFreeGapComparisonMm:0}}])assert.throws(()=>compare(forged),/Unsupported/)
})
