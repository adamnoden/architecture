import test from 'node:test'
import assert from 'node:assert/strict'
import {bindDetachedSources} from './wet-detached-sources.mjs'
import {compareDetachedCell} from './wet-detached-cell.mjs'
import {compareDetachedInterfaces} from './wet-detached-interfaces.mjs'

const b=bindDetachedSources(),cell=compareDetachedCell(b),r=compareDetachedInterfaces(b,cell)
const find=(v,id)=>v.find(q=>q.id===id)
const falseFields=['physicalAcceptance','siteAcceptance','completeRouteProved','operationalPermission','adoptedHouse']
test('detached cell overlaps actual pavilion working and actors, and north receiving cannot occupy retained court',()=>{
 const e=r.escape,l=e.lowerBound
 assert.deepEqual(l.rawPocket,[14582,-4750,3443,2950])
 assert.deepEqual(l.separatedPocket,[14617,-4715,3373,2880])
 assert.equal(l.rawDepthDeficitMm,462);assert.equal(l.separatedDepthDeficitMm,532)
 assert.equal(l.separatedCombinedCellReceiverDepthDeficitMm,1222)
 assert.equal(l.minimumSouthShiftIfNorthReceiverAndPavilionPreservedMm,1222)
 assert.equal(find(e.cellSiteOverlaps,'pavilion-working').overlapMm2,1537718)
 assert.equal(find(e.cellSiteOverlaps,'pavilion-actor/store').overlapMm2,306800)
 assert.equal(find(e.cellSiteOverlaps,'pavilion-actor/buffer').overlapMm2,193050)
 assert.equal(find(e.cellSiteOverlaps,'pavilion-waiting').overlapMm2,111392)
 assert.equal(find(e.receiverOverlaps,'pavilion-working').overlapMm2,469200)
 assert.equal(find(e.receiverOverlaps,'pavilion-cargo/store').overlapMm2,80355)
 assert.equal(e.westLink.independentActorDeficitMm,665)
 assert.equal(e.northEscape.minimumMm,-350)
})
test('east portal has conditional plan path, but full source ramp foot is blocked jointly by detached dry station and shifted host',()=>{
 const a=r.escape.eastEscape,e=r.escape.sourceFoldedApproach
 assert.deepEqual(a.endpoint,[6000,-1500])
 assert.deepEqual(a.completePathToCanopyEndpoint.at(-1),a.endpoint)
 assert.equal(a.minimumPostMarginMm,37.5)
 assert.equal(a.geometricPlanToExistingCanopyEndpointOnly,true)
 assert.equal(a.completeProtectedEscape,false)
 assert.equal(e.approachGap.fromSourceRampZ,-15)
 assert.equal(e.cornerAlternativeJoin.requiredGradeZ,-215)
 assert.deepEqual(e.route[0],[6000,0,0]);assert.deepEqual(e.route.at(-1),[1500,-600,-1800])
 assert.equal(e.route.length,17)
 assert.equal(e.rampDryOverlaps.find(v=>v.ramp==='flight-3'&&v.id==='direct-axis-dry-station').overlapMm2,3387600)
 assert.equal(e.rampDryOverlaps.find(v=>v.ramp==='flight-4'&&v.id==='direct-axis-dry-station').overlapMm2,3105300)
 assert.equal(e.rampDryOverlaps.find(v=>v.ramp==='flight-2'&&v.id==='shifted-board-PV-host').overlapMm2,240781)
 assert.equal(e.postGuard.length,4);assert(e.postGuard.every(v=>v.clearOverlapMm2===0&&v.guardTerritoryOverlapMm2===10937.5))
 assert.equal(e.routeClearOfDryBuildings,false);assert.equal(e.actualContinuousProtectedRoute,null)
})
test('compact house-side stress still fails final straight, installed fittings and actual native terminal territory',()=>{
 const h=r.compactHouse
 assert.deepEqual(h.retainedCold,b.g114.sameState.retainedCold)
 assert.deepEqual(h.sourceColdCrossing,[10245,3370,2260])
 assert.equal(h.rows.length,4);assert(h.rows.every(q=>q.availablePlantStraightMm===253&&q.necessaryFreeSpanDeficitMm===167))
 assert.equal(h.minInstalledSiblingReserveMm,-49.025701)
 assert.equal(h.minSweptSiblingReserveMm,-49.025701)
 assert.equal(h.maximumNecessaryCompactRadiusMm,52.974299)
 assert.equal(h.nativeTakeoff.faceInsideRetainedRiser,true)
 assert.equal(h.nativeTakeoff.eastRiserToNextNativePacketRawMm,239)
 assert.equal(h.nativeTakeoff.necessaryDeficitMm,181)
 assert(h.rows.every(q=>q.branchTargets.every(v=>v.riserReserveMm<0&&v.actualNativePort===null)))
 assert.equal(h.actualFourFittedTakeoffsAndCompactRenewal,null)
})
test('four-duty lower and upper exact endpoints and gauge/capture/actor stress both fail complete route',()=>{
 const w=r.wetConnection,[direct,high]=w.routeFamilies
 assert.equal(w.jointMap.length,4);assert.equal(direct.routes.length,8);assert.equal(high.routes.length,8)
 for(const q of w.jointMap){
  for(const family of [direct,high]){
   const west=family.routes.find(v=>v.id===q.id+'/west'),east=family.routes.find(v=>v.id===q.id+'/east')
   assert.deepEqual(west.vertices[0],q.pavilionLowerCut);assert.deepEqual(west.vertices.at(-1),q.west)
   assert.deepEqual(east.vertices[0],q.houseUpperCut);assert.deepEqual(east.vertices.at(-1),q.east)
   assert(family.installedRows.every(v=>v.all.filter(o=>o.id.includes('/stage-')).length===20))
  }
 }
 assert.equal(direct.minimumOldEscapeMm,-77.053541);assert.equal(direct.minimumGaugeSweepMm,-77.053541)
 assert.equal(high.minimumOldEscapeMm,292.420758)
 assert.equal(high.minimumNewActorMm,-45.579242)
 assert(high.minimumPairMm<0&&high.minimumOtherSourceMm<0&&high.qualified===false)
 assert.equal(w.critical.minimumWestLinkDeficitMm,97.053541)
 assert.equal(w.critical.sourcePadComparison.deficitMm,235)
 assert(w.critical.tailHeadroom.every(q=>q.deficitMm===117.053541))
 assert(w.critical.westWallDownstandPenetratesMass)
 assert.equal(w.pressure.guaranteedAdditionalCatchmentUpstandMm,0)
 assert.deepEqual(w.pressure.sourceFlow,{litresPerMinute:65,components:[20,45],verifiedSupply:false})
 assert.equal(w.frost.actualMaterialInsulationAndDrainSlope,null)
 for(const k of falseFields)assert.equal(r[k],false)
})
test('new high-lane input recomputes actual geometry and does not invent a selected support',()=>{
 const next=compareDetachedInterfaces(b,cell,{highLaneZs:[2790,3000,2800,3010]})
 assert.notDeepEqual(next.wetConnection.routeFamilies[1].routes[4].points,r.wetConnection.routeFamilies[1].routes[4].points)
 assert.notDeepEqual(next.wetConnection.routeFamilies[1].pairRows,r.wetConnection.routeFamilies[1].pairRows);assert.notEqual(next.wetConnection.routeFamilies[1].installedRows[4].lengthMm,r.wetConnection.routeFamilies[1].installedRows[4].lengthMm)
 assert.equal(next.wetConnection.routeFamilies[1].qualified,false)
})
test('mixed geometry, tail, sweep, false acceptance and fabricated evidence fail closed',()=>{
 const shifted=structuredClone(b);shifted.geometry.wetCell[0]++
 assert.throws(()=>compareDetachedInterfaces(shifted,cell))
 const tail=structuredClone(cell);tail.tailClearance[0].points[0][0]++
 assert.throws(()=>compareDetachedInterfaces(b,tail))
 const sweep=structuredClone(cell);sweep.operations[0].stages[0].settingSweep[0]++
 assert.throws(()=>compareDetachedInterfaces(b,sweep),/mixed gauge setting sweep/)
 const accepted=structuredClone(cell);accepted.physicalAcceptance=true
 assert.throws(()=>compareDetachedInterfaces(b,accepted))
 assert.throws(()=>compareDetachedInterfaces(b,cell,{actual:{siteBoundaryAndLevel:[0,0]}}),/fabricated/)
})
