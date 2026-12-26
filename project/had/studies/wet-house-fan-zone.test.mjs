import test from 'node:test'
import assert from 'node:assert/strict'
import {compareWetHouseFanZone,wetHouseFanZoneSettings} from './wet-house-fan-zone.mjs'
const q=compareWetHouseFanZone(),near=(a,b,t=1e-4)=>assert(Math.abs(a-b)<=t,`${a} != ${b}`)

test('reference source identities and old failed G110 fan maintenance retained',()=>{
 assert.equal(q.oldG110.blob,'bf82dfa1b8c337a301ca5b6fab294ed48a02b498');near(q.oldG110.fanWorkerMinimumMm,-62.025701)
 assert.equal(Object.keys(q.sourceBlobs).length,21)
 assert.deepEqual(q.sourceFan.podPlan,[10800,1650,650,500]);assert.deepEqual(q.sourceFan.podZ,[2800,3100]);assert.deepEqual(q.sourceFan.platform,[10710,1765,650,650]);assert.deepEqual(q.sourceFan.body,[11035,2090]);assert.deepEqual(q.sourceFan.bodyZ,[700,2750]);assert.equal(q.sourceFan.mainRadiusWithSupportMm,143.5);assert.equal(q.sourceFan.drainRadiusMm,7.5)
 assert.deepEqual(q.sourceFan.mainPath.at(-1),[12000,2100,2500]);assert.deepEqual(q.sourceFan.drainPath.at(-1),[12000,2320,2500])
})

test('complete pod plus independent platform cannot occupy separated rectangular territory in any existing room',()=>{
 assert.deepEqual(q.roomGeometry.map(r=>r.region),[[9397,429.5,2173.5,2023.5],[9397,2647,2173.5,956],[9397,3797,2173.5,1983.5]])
 assert.equal(q.strictSeparatedTerritoryRawMarginMm,35);assert.equal(q.standaloneDedicatedTerritoryExistsOnRepresentedPlan,false)
 assert.equal(q.result.length,3);assert(q.result.every(r=>r.orientations.length===4&&r.orientations.every(o=>o.full.atRequired===null&&o.platformOnly.atRequired===null&&o.full.atZero===null)))
 assert.deepEqual(q.result[0].orientations.map(o=>o.shape.slice(2)),[[740,765],[765,740],[740,765],[765,740]])
 near(q.result[0].chosen.full.bestRawMarginMm,-303.51285);near(q.result[1].chosen.full.bestRawMarginMm,-249.51285);near(q.result[2].chosen.full.bestRawMarginMm,-307.5)
 assert.equal(q.lobbyIndependentEastStrip.rawWidthMm,725.5);assert.equal(q.lobbyIndependentEastStrip.widthSurplusMm,-84.5)
 assert(q.obstacles.some(o=>o.id.startsWith('retained-620/'))&&q.obstacles.some(o=>o.id.startsWith('native-cylinder-release/'))&&q.obstacles.some(o=>o.id.startsWith('native-buffer-release/'))&&q.obstacles.some(o=>o.id.startsWith('retained-ordinary-operator/'))&&q.obstacles.some(o=>o.id.startsWith('independent-cold/')))
})

test('separate-room exhaust and condensate to actual original exits do not gain duct or worker fit',()=>{
 const [utility,lobby,plant]=q.result.map(r=>r.trial)
 near(utility.minimumPodAgainstWetMm,-62.025701);near(lobby.minimumWorkerAgainstWetMm,-57.025701);near(plant.minimumWorkerAgainstWetMm,520.599078)
 near(lobby.minimumMainAgainstWetMm,-97.837898);near(plant.minimumMainAgainstWetMm,-97.837898);assert(plant.mainDrainReserveMm<0)
 assert.equal(lobby.wallCrossings.length,1);assert.equal(plant.wallCrossings.length,2);near(lobby.wallCrossings[0].minimumMainClearHeaderMm,2683.910742);near(plant.wallCrossings[0].minimumMainClearHeaderMm,2696.262717)
 assert(lobby.wallCrossings.every(c=>c.belowSpringWithFinishReserveMm<0&&c.actualFittedHeaderDoorAndIndependentDuctSupport===null))
 assert(q.result.every(r=>r.trial.main.points.at(-1).join(',')==='12000,2100,2500'&&r.trial.drain.points.at(-1).join(',')==='12000,2320,2500'))
 assert.equal(lobby.extraSuction.requiredIfSeparateFromServedUtility,true);assert.equal(plant.extraSuction.actualUtilityIntakeAndFanSuctionPort,null)
 assert(q.result.every(r=>r.trial.fanPressure.every(p=>p.actualNewKAndSuctionPa===null)&&r.trial.moduleRenewal.actualDriveIndependentSupportAndFirstRest===null))
 assert(plant.workerAgainstNativeCargo.some(c=>c.reserveMm<0));assert(lobby.workerAgainstOperatorPlanMm<0)
})

test('no assumed new exterior outlet, retired Plant, fan installation or acceptance',()=>{
 assert.throws(()=>compareWetHouseFanZone({...wetHouseFanZoneSettings,actual:{...wetHouseFanZoneSettings.actual,retainedServiceCutover:true}}),/cannot be invented/)
 assert.equal(q.newOutsideOutlet.actualNewOpening,null);assert.equal(q.retiringOldPlant.cargoAndSafetyReservationsWithdrawn,false)
 assert(Object.values(q.actual).every(v=>v===null));assert.equal(q.completeRouteProved,false);assert.equal(q.physicalAcceptance,false);assert.equal(q.siteAcceptance,false);assert.equal(q.adoptedHouse,false)
})
