import test from 'node:test'
import assert from 'node:assert/strict'
import {compareWetHouseDryPair,wetHouseDryPairSettings} from './wet-house-dry-pair.mjs'
const q=compareWetHouseDryPair(),near=(a,b,tolerance=1e-5)=>assert(Math.abs(a-b)<=tolerance,`${a} != ${b}`)

test('exact G110, source electrical and PV shapes rotate into conditional independent room',()=>{
 assert.equal(q.sourceAccount.commit,'f06144a90c242d9a750fdc77e29f429190977378');assert.equal(q.sourceAccount.artifacts['project/had/studies/wet-south-result.json'],'bf82dfa1b8c337a301ca5b6fab294ed48a02b498')
 assert.deepEqual(q.room,[10814,3797,756.5,1983.5]);assert.deepEqual(q.sourceElectrical,[9397,1750,300,650]);assert.deepEqual(q.sourceElectricalWorking,[9697,1750,1000,650]);assert.deepEqual(q.sourcePV,[9397,700,250,500]);assert.deepEqual(q.sourcePVWorking,[9647,700,1000,600])
 const a=q.literal;assert.deepEqual(a.electrical,[10867.25,3822,650,300]);assert.deepEqual(a.pv,[10942.25,5505.5,500,250]);assert.deepEqual(a.workElectrical,[10867.25,4122,650,1000]);assert.deepEqual(a.workPV,[10892.25,4505.5,600,1000])
 assert.deepEqual(a.workingRoomReservesMm,[33.25,58.25]);assert.deepEqual(a.workingFieldBodyFullWidthSurplusMm,[-50,-100]);assert.deepEqual(a.eachWorkToOtherEquipmentOverlapMm2,[0,0]);assert.equal(a.individualFieldsFitGeometrically,true);assert.equal(a.workingFieldsMutualOverlapMm2,369900);assert.equal(a.simultaneousDryTasksQualified,false);assert.equal(a.exclusiveDryTaskSequenceAndEgress,null)
})

test('return screen, existing retained wet emitter and pressure pair defeat nominal or locally offset dry layout',()=>{
 const a=q.literal;assert.deepEqual(q.divider.originalRawArchX,[9650,10925]);assert.deepEqual(q.divider.reversibleReturnScreen,[10620,3797,305,194]);assert.deepEqual([q.divider.ringMm,q.divider.rawSpringMm,q.divider.rawHeadMm],[215,2550,2850]);assert.equal(q.divider.noMasonryInfillOrRingCut,true)
 assert.equal(a.exactReturnScreenOverlapMm2,9759.75);assert.equal(a.retainedWetEmitterOverlapMm2,94018.75);assert.deepEqual(q.retainedWetEmitter.physicalPlan,[10980,3797,550,200]);assert.deepEqual(q.retainedWetEmitter.requiredPullPlan,[10980,3797,550,350]);assert(a.pairLeak.find(r=>r.id==='electrical-cabinet').axisIntersectsPlan);assert.equal(a.pairLeak.find(r=>r.id==='electrical-cabinet').conservativeProjectedWetPairGapMm,-84)
 const b=q.screenAndEmitterOffset;assert.equal(b.exactReturnScreenOverlapMm2,0);assert.equal(b.retainedWetEmitterOverlapMm2,0);assert.equal(b.retainedEmitterPullOverlapMm2,67156.25);assert.equal(b.workingFieldsMutualOverlapMm2,489900)
 assert(q.retainedWetEmitter.wetPressurePairAxis.some(r=>r[0]>q.room[0]));assert.equal(q.retainedWetEmitter.roomGenuinelyDry,false);assert.equal(q.retainedWetEmitter.actualWetBranchRetirementAndIndependentBlank,null)
})

test('preserve emitter pull with cabinet offset: body cannot enter through exact conditional east door',()=>{
 const a=q.preserveEmitterPull;assert.equal(a.electrical[1],4172);assert.equal(a.retainedEmitterPullOverlapMm2,0);assert.equal(a.workingFieldsMutualOverlapMm2,579900)
 assert.deepEqual(q.access.bodyEntryBand,[4400,4800]);assert.deepEqual(q.access.bodyCentreXBand,[11164,11220.5]);assert.deepEqual(q.access.doorEffectiveY,[4050,5150]);assert.equal(q.access.doorConditionalClearHeightMm,2300)
 assert(q.literal.access.every(r=>r.rows.every(o=>o.reserveMm>=15)));assert.equal(q.screenAndEmitterOffset.shiftedDoorEntryY,4672);assert(q.screenAndEmitterOffset.shiftedAccess.every(r=>r.rows.every(o=>o.reserveMm>=15)))
 near(a.southCabinetDoorPlane.bestNorthCabinetClearanceMm,332.294391);near(a.southCabinetDoorPlane.northEntryStationDeficitMm,-17.92548);assert.equal(a.southCabinetDoorPlane.rawNorthDoorPlaneAtTargetPossible,false);assert(a.shiftedAccess.some(r=>r.rows.some(o=>o.reserveMm<0)))
})

test('external protected exclusions and cargo retirement not withdrawn; persistent dry aisle cannot fit native 620 gauge',()=>{
 assert.equal(q.access.deckHeatPumpOverlapMm2,2583000);assert.equal(q.access.dockHeatPumpOverlapMm2,2398500);assert.deepEqual([q.access.southernWestGapMm,q.access.southernEastGapMm,q.access.northernGapMm],[250,50,550]);assert.equal(q.access.requiredActorWidthMm,700);assert.equal(q.access.operationallyIndependent,false)
 assert(q.cargoRetirement.rows.every(r=>Math.max(...r.partitionOverlapsMm2)>0&&Math.max(...r.compartmentOverlapsMm2)>0));assert.deepEqual(q.cargoRetirement.rows.map(r=>r.oldInternalDoorReserveMm),[-87.5,-7.5]);assert.equal(q.cargoRetirement.oldControlsOverlapPVmm2,125000);assert.equal(q.cargoRetirement.priorVesselAndControlsRetirementProved,false)
 assert.deepEqual(q.renewal.exactSourceProxyGaugeMm,[640,630,720]);assert.equal(q.renewal.persistentDryAisleMm,700);assert.equal(q.renewal.requiredCombinedWidthMm,1345);assert.equal(q.renewal.combinedWidthSurplusMm,-588.5);assert.equal(q.renewal.qualified,false)
})

test('explicit actual evidence, new support, cable, retirement and room adoption cannot be fabricated',()=>{
 assert.throws(()=>compareWetHouseDryPair({...wetHouseDryPairSettings,actual:{...wetHouseDryPairSettings.actual,plantWetEmitterAndBranchRetirement:true}}),/cannot be invented/)
 assert(Object.values(q.actual).every(v=>v===null));assert(q.cableAndWetSeparation.priorFeederCrossingStillUnproved);assert.equal(q.cableAndWetSeparation.actualIndependentDryFeederAndNewPenetration,null)
 for(const k of ['completeRouteProved','physicalAcceptance','siteAcceptance','adoptedHouse','operationalPermission'])assert.equal(q[k],false)
})
