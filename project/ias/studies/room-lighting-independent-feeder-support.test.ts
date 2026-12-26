import assert from 'node:assert/strict'
import test from 'node:test'
import {bindFeederSupportSource,evaluateFeederSupport,type FeederSupportSourceData,type FeederSpan} from './room-lighting-independent-feeder-support.js'

const actualGeometry:FeederSupportSourceData={nativeSourceIdentity:'test-source-projection',entranceVoidMm:[4885,417.5,7115,2735],firstFloorBridgeMm:[4885,2735,7115,3832.5],firstFloorRcZMm:[3170,3370],ordinaryCeilingZMm:3100,bridgeSideSupportPatchesXMm:[[4685,4885],[7115,7315]],bridgeSupportAxesYMm:[2650,3917.5],groundFloorRcZMm:[-380,-180],groundSupportZMm:[-630,-180],protectedRoofZMm:[6444,6620],protectedRouteScope:'Stair + hall, entrance void and upper gallery',boundaries:[{id:'cloak-east',aMm:[4800,1075],bMm:[4800,2650],coreIntervalMm:[4730,4870],openingsMm:[[1700,2500]],role:'Protected hall boundary, actual slider unclassified'},{id:'wc-west',aMm:[7200,0],bMm:[7200,2650],coreIntervalMm:[7130,7270],openingsMm:[],role:'Wet room / protected hall boundary'},{id:'service-spine',aMm:[9300,0],bMm:[9300,8290],coreIntervalMm:[9230,9370],openingsMm:[[2750,3650]],role:'Protected route / plant boundary'}]}
const span=(y:number,supportMode:FeederSpan['supportMode']='bridge-soffit-support',x0=4885,x1=7115,z=2600):FeederSpan=>({id:'crossing',startMm:[x0,y,z],endMm:[x1,y,z],supportMode})
const compare=(y:number,mode?:FeederSpan['supportMode'],x0?:number,x1?:number,z?:number)=>{const s=bindFeederSupportSource(actualGeometry);return evaluateFeederSupport(s,span(y,mode,x0,x1,z),s.identity)}
const near=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<1e-9,`${actual} != ${expected}`)

test('source double-height void rejects borrowed ceiling/soffit support; independent end-supported crossing stays held',()=>{
 const v=compare(2100)
 assert.equal(v.status,'SUPPORT_TOPOLOGY_REJECTED');assert.equal(v.geometry.voidInteriorOverlapMm,2230);assert.equal(v.geometry.bridgeOverlapMm,0);assert.equal(v.geometry.nominalFirstFloorRcToCeilingMm,null);assert.equal(v.geometry.centreToProtectedRoofBottomMm,3844)
 const e=compare(2100,'independent-end-support')
 assert.equal(e.status,'SUPPORT_RESERVATION_HELD');assert.equal(e.hold.qualifiedSupport,false);assert.equal(e.hold.physicalAcceptance,false)
 near(e.unitDemand.uniformPerKnPerM.reactionEachKn,1.115);near(e.unitDemand.uniformPerKnPerM.maximumMomentKnM,.6216125);near(e.unitDemand.centralPointPerKn.maximumMomentKnM,.5575)
})
test('source finite bridge can reserve visible support topology but no bearing/anchor/load adoption',()=>{
 const n=compare(3000)
 assert.equal(n.status,'SUPPORT_RESERVATION_HELD');assert.equal(n.geometry.voidInteriorOverlapMm,0);assert.equal(n.geometry.bridgeOverlapMm,2230);assert.equal(n.geometry.nominalFirstFloorRcToCeilingMm,70);assert.equal(n.geometry.centreToFirstFloorRcSoffitMm,570)
 assert.deepEqual(n.geometry.sideSupportEndpointReservations.map(x=>x.inEachPatch),[[true,false],[false,true]])
 assert.equal(n.hold.qualifiedBridgeAnchors,false);assert.equal(n.hold.qualifiedGroundFixing,false);assert.equal(n.hold.physicalAcceptance,false)
 for(const y of [2735,3832.5,3833,2734])assert.equal(compare(y).status,'SUPPORT_TOPOLOGY_REJECTED')
 assert.equal(compare(3000,'bridge-soffit-support',4884,7115).status,'SUPPORT_TOPOLOGY_REJECTED')
 assert.equal(compare(3000,'bridge-soffit-support',4885,7115,3100).status,'SUPPORT_TOPOLOGY_REJECTED')
})
test('wall-core intersections, openings and complete restoration are independently reported without inferring a door head or rating',()=>{
 const l=compare(2100,'independent-end-support',4703,7300)
 assert.deepEqual(l.boundaryCrossings.map(w=>[w.id,w.coreOverlapMm,w.atOpeningProjection]),[['cloak-east',140,true],['wc-west',140,false]])
 assert.ok(l.boundaryCrossings.every(w=>!w.openingHeightAndClosureQualified&&!w.acousticAndFireRestorationQualified))
 const n=compare(3000,'independent-end-support',4885,9397)
 assert.deepEqual(n.boundaryCrossings.map(w=>[w.id,w.coreOverlapMm,w.atOpeningProjection]),[['service-spine',140,true]])
 assert.equal(n.hold.qualifiedFireAcousticClosure,false);assert.equal(n.hold.concealedDoorHeadRouteAdmitted,false);assert.ok(n.issues.includes('opening-plan-intersection-does-not-authorise-a-door-head-route'))
})
test('structural edits withdraw saved identity and move actual bridge intersection and demand',()=>{
 const old=bindFeederSupportSource(actualGeometry)
 const edit=bindFeederSupportSource({...actualGeometry,entranceVoidMm:[4885,417.5,7115,3050],firstFloorBridgeMm:[4885,3050,7115,3832.5]})
 assert.throws(()=>evaluateFeederSupport(edit,span(3000),old.identity),/STALE_SOURCE/)
 assert.throws(()=>evaluateFeederSupport({...old,ordinaryCeilingZMm:3090},span(3000),old.identity),/STALE_SOURCE/)
 assert.equal(evaluateFeederSupport(edit,span(3000),edit.identity).status,'SUPPORT_TOPOLOGY_REJECTED')
 assert.notEqual(compare(3000).applicabilityDigest,compare(3000,'bridge-soffit-support',4900,7115).applicabilityDigest)
 assert.throws(()=>bindFeederSupportSource({...actualGeometry,firstFloorBridgeMm:[4885,2700,7115,3832.5]}),/SOURCE_JOIN_INVALID/)
})
