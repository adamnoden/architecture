import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {compareIndependentFeederGeometry as compare,type FeederGeometryBasis as Basis,type FeederGeometryChoice as Choice,type FeederEndpoint} from './room-lighting-independent-feeder-geometry.js'
import type {NicheBox as Box,NicheGeometry} from './room-lighting-niche-source.js'
const read=(n:string)=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const d=read('room-lighting-niche.results.json').selected,model=read('../../had/studies/water-replan.json').model
const g:NicheGeometry=d.geometry,board=d.fitted.supply.upstream.board,slide=d.access.door.surfaceSlidingReference
const xywh=(a:readonly number[]):Box=>[a[0]!,a[1]!,a[0]!+a[2]!,a[1]!+a[3]!]
const b:Basis={sourceGeometryDigest:g.geometryDigest,boardStationMm:board.stationPlanMm,boardWorkingFieldMm:board.workingFieldPlanMm,voidXYXY:xywh(model.void),groundCeilingMm:3100,firstFloorRCBottomMm:3170,protectedRoofBottomMm:model.protectedRoofClosureDomains.bottom,maintenanceFields:model.serviceMaintenanceFields.map((o:{id:string,platform:readonly number[]})=>({id:o.id,boxMm:xywh(o.platform)})),extraCloakReservations:[{id:'retained-terminal-cabinet',boxMm:d.fitted.supply.terminalBoundary.installedCabinetReservationMm},{id:'retained-closure-rest',boxMm:d.fitted.supply.terminalBoundary.offAxisClosureRestPlanMm}],slide:{closedPanelMm:slide.closedPanelMm,parkedPanelMm:slide.parkedPanelMm,sweepMm:slide.wholeTranslationAndTrackEnvelopeMm,operatorStripMm:slide.operatorStripMm}}
const proxy={crossingHalfWidthMm:50,crossingHalfHeightMm:50,receiverLengthMm:214,receiverWidthMm:100,workerHalfWidthMm:300,clearanceMm:25,shoulderMm:2700,bodyTopMm:2900,reachMm:600,requiredCarryHeadroomMm:model.stairCarryVolume.requiredMinimum}
const hallWest:FeederEndpoint={territory:'hall',mouthMm:[5300,3000,2700],workerCentreMm:[5375,2625],entryPathMm:[[4036,2150],[5375,2150],[5375,2625]]}
const hallEast:FeederEndpoint={territory:'hall',mouthMm:[6900,3000,2700],workerCentreMm:[6700,2625],entryPathMm:[[9700,3150],[6700,3150],[6700,2625]]}
const hall:Choice={...proxy,id:'north-hall-only',west:hallWest,east:hallEast}
const wet:Choice={...proxy,id:'through-wc',west:{territory:'cloak',mouthMm:[4703,2100,2700],workerCentreMm:[4350,2210],entryPathMm:[[5350,2150],[4350,2150],[4350,2210]]},east:{territory:'utility',mouthMm:[9397,2100,2700],workerCentreMm:[9800,1425],entryPathMm:[[10700,3150],[10700,1425],[9800,1425]]}}
const north:Choice={...proxy,id:'study-plant-north',west:{territory:'study',mouthMm:[2720.5,3000,2700],workerCentreMm:[2377.5,2446],entryPathMm:[[2275,2800],[2377.5,2800],[2377.5,2446]]},east:{territory:'plant',mouthMm:[9397,3000,2700],workerCentreMm:[9972,3000],entryPathMm:[[10700,3200],[9972,3200],[9972,3000]]}}
test('north hall local end-only envelope is not an independent dry arrangement',()=>{
 const r=compare(g,b,hall)
 assert.equal(r.crossing.lengthMm,1600);assert.equal(r.crossing.ceilingZones.length,1)
 assert.equal(r.crossing.ceilingZones[0]!.ceilingMm,3100);assert.equal(r.crossing.ceilingZones[0]!.structuralBoundMm,3170)
 assert.equal(r.crossing.escapeHeadroomReserveMm,350);assert.equal(r.crossing.checks.escapeHeightOrPlan,true)
 assert.equal(r.west.checks.workerReceiverGap,true);assert.equal(r.east.checks.workerReceiverGap,true)
 assert.equal(r.west.checks.receiverCornerReach,true);assert.equal(r.east.checks.receiverCornerReach,true)
 assert.equal(r.west.slide!.wholeSweepWorker,36);assert.equal(r.west.slide!.operatorWorker,0)
 assert.equal(r.west.checks.maintainedCloakSlide,false);assert.equal(r.west.slide!.closedEntry,0);assert.ok(r.west.slide!.parkedEntry>=25)
 assert.equal(r.west.workerEscape.reserveMm,25);assert.equal(r.east.workerEscape.reserveMm,100)
 assert.equal(r.west.checks.entryAndReturnEscape,true);assert.equal(r.east.checks.entryAndReturnEscape,true)
 assert.deepEqual(r.east.reversePathMm,[...hallEast.entryPathMm].reverse())
 assert.equal(r.west.checks.dryRoomTerritoryTrial,false);assert.equal(r.east.checks.dryRoomTerritoryTrial,false)
 assert.equal(r.status,'FEEDER_GEOMETRY_REJECTED');assert.equal(r.physicalAcceptance,false);assert.equal(r.actualIndependentFeederQualified,false)
})
test('inaccessible midspan cannot be excused by remote ends',()=>{
 const r=compare(g,b,wet);assert.equal(r.crossing.lengthMm,4694)
 assert.equal(r.crossing.crossesWc,true);assert.equal(r.crossing.checks.avoidsWetMidspan,false)
 assert.deepEqual(r.crossing.wallCrossings.map(w=>w.id),['cloak-east','wc-west','service-spine'])
 assert.deepEqual(r.crossing.ceilingZones.map(c=>[c.planMm[0],c.planMm[2],c.structuralBoundMm,c.groundRCFootprintPresent]),[[4703,4885,3170,true],[4885,7115,6444,false],[7115,9397,3170,true]])
 assert.equal(r.east.checks.wholeReceiverReach,false);assert.equal(r.east.checks.workerFixed,false)
 assert.ok(r.east.workerFixed.some(row=>row.id==='service-utility-PVinverter'&&row.overlap))
 const a=r.utilityAlternative;assert.equal(a.boundApplicable,true);assert.equal(a.allDirectNorthOfRackRejected,true)
 assert.equal(a.utilitySouthWorkerMaximumY,1425);assert.equal(a.utilityEastOfPvMinimumX,9972)
 assert.equal(a.eastOfPvReachLowerMm,Math.hypot(575,412.5));assert.deepEqual(a.boardFieldSameYShiftMm,{south:-625,north:675})
})
test('north detour has east plant territory but no maintained Study door/reach',()=>{
 const r=compare(g,b,north)
 assert.equal(r.crossing.crossesWc,false);assert.deepEqual(r.crossing.wallCrossings.map(w=>w.id),['study-L-return','service-spine'])
 assert.equal(r.crossing.wallCrossings[1]!.kind,'OPENING_HEAD_OR_CLOSURE_UNQUALIFIED')
 assert.equal(r.east.checks.workerFixed,true);assert.equal(r.east.checks.wholeReceiverReach,true)
 assert.equal(r.east.checks.dryRoomTerritoryTrial,false)
 assert.equal(r.west.checks.wholeReceiverReach,false);assert.equal(r.west.checks.maintainedStudyDoor,false)
 assert.ok(r.west.seatReachMm>650);assert.ok(r.west.studyDoor!.operatorSweepClearanceMm<0)
})
test('source/choice adversaries fail closed and recompute bounds',()=>{
 assert.throws(()=>compare({...g,storageBoxMm:[3537.5,1212.5,4662.5,1770]},b,hall),/IAS_NICHE_STALE_GEOMETRY/)
 assert.throws(()=>compare(g,{...b,sourceGeometryDigest:'different'},hall),/IAS_FEEDER_STALE_OR_INVALID_BASIS/)
 assert.throws(()=>compare(g,b,{...hall,east:{...hallEast,mouthMm:[6900,3001,2700]}}),/IAS_FEEDER_REQUIRES_STRAIGHT/)
 const low:Choice={...hall,west:{...hallWest,mouthMm:[5300,3000,2300]},east:{...hallEast,mouthMm:[6900,3000,2300]}}
 const lo=compare(g,b,low);assert.equal(lo.crossing.checks.escapeHeightOrPlan,false);assert.equal(lo.crossing.escapeHeadroomReserveMm,-50)
 const missed:Choice={...hall,east:{...hallEast,workerCentreMm:[6650,2625],entryPathMm:[[9700,3150],[6650,3150],[6650,2625]]}}
 const reach=compare(g,b,missed);assert.equal(reach.east.checks.wholeReceiverReach,true);assert.equal(reach.east.checks.receiverCornerReach,false)
 const clash:Basis={...b,maintenanceFields:[...b.maintenanceFields,{id:'new-fixed-maintenance-field',boxMm:[6350,2350,7050,2850]}]}
 const amended=compare(g,clash,hall);assert.notEqual(amended.source.basisDigest,compare(g,b,hall).source.basisDigest);assert.equal(amended.east.checks.workerFixed,false)
 const shifted:Basis={...b,boardStationMm:[10197,1750,10497,2400],boardWorkingFieldMm:[10497,1750,11497,2400]}
 const changed=compare(g,shifted,wet);assert.equal(changed.utilityAlternative.boundApplicable,false);assert.equal(changed.utilityAlternative.allDirectNorthOfRackRejected,false)
 assert.equal(changed.actualIndependentFeederQualified,false)
})
