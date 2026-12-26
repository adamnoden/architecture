import test from 'node:test';import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetDryTrunk,wetDryTrunkSettings as S,packetBoxes} from './wet-dry-trunk.mjs'
const b=bindWetHouseSources(),r=compareWetDryTrunk(b)
test('retained native packet, cold and four original entry duties exact; uncorrected route fails packet',()=>{
 assert.deepEqual(r.fixed.bay,[12153,-4715,2429,2880]);assert.deepEqual(r.fixed.escape,[13862,14547]);assert.deepEqual(r.nativeTrunk.sourceBand,[320,260])
 assert.deepEqual(r.routes.map(v=>v.id),['dhw-hot','dhw-return','heating-flow','heating-return'])
 assert.equal(r.nativeTrunk.oldRouteMinimumMm,-52.025701)
 assert.equal(r.nativeTrunk.loweredUpperTier.minimumPacketReserveMm,16.974299)
 assert.equal(r.nativeTrunk.loweredUpperTier.minimumRetainedReserveMm,-59.028556)
})
test('raised lobby doglegs pass full represented packet, finite apertures, pair, cold, 620, fan and cargo checks conditional on electrical transfer',()=>{
 assert.deepEqual(r.routes.map(t=>t.vertices.at(-1)),[[10740,4050,2410],[10740,4050,2540],[10620,4050,2410],[10620,4050,2540]])
 assert.equal(r.staticMinima.nativePacket,56.974299);assert.equal(r.staticMinima.pair,18.178448);assert.equal(r.staticMinima.retainedPaths,20.974299)
 assert.equal(r.staticMinima.arch,69.503852);assert(r.archRows.every(a=>a.rows.every(q=>q.straightAcrossFiniteThickness)))
 assert(r.conditionalStaticRoute.allRepresentedMarginsMeet15);assert.equal(r.conditionalStaticRoute.physicalConnectionProved,false)
 assert(r.stillLiveElectrical.some(x=>x.projectedLeakReserveMm<0))
})
test('same-state rack renewal rejects north aisle orientation and only conditional south aisle mirror with 6 mm shift clears full-gauge and body',()=>{
 assert.deepEqual(r.rack.rack,[9960,3899.9,1130,1758]);assert.deepEqual(r.rack.southAisle.rack,[9960,3905.9,1130,1758])
 assert.equal(r.rack.originalRack.minimumNativePacketSweepMm,-153);assert.equal(r.rack.minimumRequiredNorthShiftNarrowTransitionMm,108.5)
 assert.equal(r.rack.southAisleAtG111.minimumAisleBodyReserveMm,9.997144)
 assert.equal(r.rack.southAisle.minimumAisleBodyReserveMm,15.997144);assert.equal(r.rack.southAisle.minimumSweepReserveMm,15);assert.equal(r.rack.southAisle.minimumNativePacketSweepMm,161)
 assert.equal(r.rack.minimumAvailableCatchmentDepthAboveTargetMm,27.974299);assert(r.rack.southAisle.aisleChecks.some(x=>x.leakPathPlanReserveMm<0&&x.actualCatchment===null))
 assert(r.rack.southAisle.supportZones.every(v=>v.actualAnchorLoadAndDeflection===null));assert(r.rack.endpointRows.every(v=>v.actualUnionAndTee===null))
})
test('no exterior or interior independent entry; relocating vessels and emitter is mandatory not assumed',()=>{
 assert.equal(r.access.deckHeatPumpOverlapMm2,2583000);assert.equal(r.access.southStageBottleneckRawMm,160);assert.equal(r.access.northReceiverBottleneckRawMm,410)
 assert(r.access.internalApproach.westShortfallMm>179);assert(r.access.internalApproach.eastShortfallMm>94);assert(r.access.internalApproach.relocatedEmitterPullConflictMm<0)
 assert.equal(r.emitter.trialBranchRows[0].westWallDropReserveMm,15.974299);assert.equal(r.emitter.trialBranchRows[1].westWallDropReserveMm,-21.025701)
 assert(r.retirement.cargo.every(c=>c.overlapsNewRackAisleMm2>0&&c.actualRetirement===null))
 assert.equal(r.retirement.actualComplete,false);assert.equal(r.emitter.pressurePairAndHeatingCommissioned,false)
})
test('pressure, release, supports and receiving cannot be credited by geometric pass; exact adverse exterior gauge retained',()=>{
 assert.deepEqual(r.pressureDrainage.sourceFlow,{litresPerMinute:65,components:[20,45],verifiedSupply:false})
 assert.deepEqual(r.pressureDrainage.adverseExternalGauge,{moving:-77.053541,rest:-42.053541,stationaryTail:-142.053541})
 assert(r.pressureDrainage.noCreditedSharedReceiver);assert.equal(r.pressureDrainage.actualIndependentDrainInvertAndReceiver,null)
 assert.equal(r.operationalPermission,false);assert.equal(r.physicalAcceptance,false)
 assert.throws(()=>compareWetDryTrunk(b,{...S,actual:{...S.actual,stationaryTailCapture:'assumed'}}),/Actual evidence/)
 const trunk=structuredClone(b.source.wet.source.geometry.retainedTrunk);trunk.selected3DProfile[1][1]+=1
 assert.throws(()=>packetBoxes(trunk,1),/no longer orthogonal/)
})
test('deliberate lower approach and absent rack shift lose the independent aisle targets',()=>{
 const a=compareWetDryTrunk(b,{...S,plantZs:[2380,2515,2380,2515],southAisleShiftMm:0})
 assert(a.rack.southAisle.minimumAisleBodyReserveMm<15)
 assert(a.rack.southAisle.aisleChecks.find(x=>x.id==='heating-flow').reserveMm<15)
 assert.equal(a.physicalAcceptance,false)
})
