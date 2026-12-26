import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {compileSplit,readSplitInputs,splitBoxChoice,splitSingleEdgeChoice} from './court-east-two-head-split.mjs'

const near=(actual,expected,tol=1e-6)=>assert.ok(Math.abs(actual-expected)<tol,actual+' differs from '+expected)
const s=readSplitInputs(),r=compileSplit(s,splitBoxChoice),[p,n]=r.coupledCases

test('spatial two-head receiver carries both correlated guide actions without reusing fixed-guide reactions',()=>{
 assert.deepEqual(r.headIds,['P28','P29'])
 near(r.receiverComplianceMmPerKn[0][1],r.receiverComplianceMmPerKn[1][0])
 assert(r.receiverComplianceMmPerKn[0][0]*r.receiverComplianceMmPerKn[1][1]>r.receiverComplianceMmPerKn[0][1]**2)
 near(p.paired.forceOnReceiverKn[0],23.32571940234);near(p.paired.forceOnReceiverKn[1],-25.259888436)
 near(n.paired.forceOnReceiverKn[0],-23.35098048308);near(n.paired.forceOnReceiverKn[1],25.28295694349)
 assert.notDeepEqual(p.paired.forceOnReceiverKn,s.guide.rows[0].forceOnReceiverKn)
 near(p.paired.wholeMastBowPlusTwistMm,2.059210834);near(n.paired.wholeMastBowPlusTwistMm,2.157059483)
 for(const c of [p,n]){
  assert(c.frame.forceResidualKn.every(v=>Math.abs(v)<1e-7))
  assert(c.frame.momentResidualKnm.every(v=>Math.abs(v)<1e-7))
  assert(c.frame.rigidFootAndRigidShoePlateComparisonOnly)
  assert(c.frame.maxEulerRatio<1)
  assert.equal(c.frame.foundationResistanceAccepted,false)
  assert(c.frame.through.every(t=>!t.actualShoeRotationAndShearAccepted))
 }
 near(p.frame.heads[0].reactionKn[2],17.468570070);near(p.frame.heads[1].reactionKn[2],-6.081808380)
 near(n.frame.heads[0].reactionKn[2],-1.495053683);near(n.frame.heads[1].reactionKn[2],12.881815373)
 assert.equal(r.siteResistance,null);assert.equal(r.simultaneousHouseState,false);assert.equal(r.physicalAcceptance,false)
})

test('separate short crossings reject existing north floor and original P29 wardrobe; source-bound floor boundary change is explicit',()=>{
 assert.equal(r.geometry.pieces,129)
 const [south,north]=r.geometry.crossings
 assert.equal(south.nearestFloor[0].id,'closure-23');near(south.nearestFloor[0].marginMm,63)
 near(south.padGapMm,20.5);near(south.portalSteelGapMm,67.6)
 assert.equal(north.nearestFloor[0].id,'over-loggia/P1')
 near(north.nearestFloor[0].marginMm,-32);near(north.directP29.wardrobeGapMm,-202)
 assert(r.geometry.stems.every(v=>v.verticalFloorReserveMm===3&&v.nearestFloor===null))
 const z=r.northSlot
 assert.deepEqual(z.actual,[4313.75,4441.25]);assert.deepEqual(z.proposedFaces,[4313.75,4540])
 near(z.requiredStrictWidthMm,154.891447869)
 near(z.proposedSideReservesMm[0],5.0542760655);near(z.proposedSideReservesMm[1],66.3042760655)
 assert.deepEqual(z.reAuthoredEastUnits.southUnit,[4441.25,8210.4,7558.75,8857.5])
 assert.deepEqual(z.reAuthoredEastUnits.northUnit,[4540,8867.5,7558.75,9400.4])
 assert.equal(z.reAuthoredEastUnits.jointMm,10)
 near(z.proposedLedges[1].bearingIfExistingSeat,-23.75)
 near(z.ribSweep.strictWestFaceMm,4527.4260937763)
 near(z.ribSweep.marginMm,12.5739062237)
 assert(z.ledgePlanWithinGirder.every(v=>v.projectedGirderReserveMm>0&&v.nominalPadPlanSeparationMm>0))
 assert.equal(z.actualNewLedgeGeometryAndLoadPathAccepted,false)
 assert.equal(z.nativeStockCutAllowed,false)
 near(z.existingFloorDuties[1].ultimateKn,18.58622325)
 assert(z.existingFloorDuties.every(v=>v.existingOnly&&v.newGeometryRequiresFreshNativeLedger))
})

test('short-panel triangulation clears nonincident stock, but closed transition boxes deny their own release tool',()=>{
 assert.deepEqual(r.interference.interiorCrossings,[])
 assert.deepEqual(r.interference.nonIncidentConservativeEnvelopeHits,[])
 assert.equal(r.interference.weldedEndGeometryVerified,false)
 for(const k of ['nonNeckFloor','steelHits','roofHits','archHits','furnitureHits'])assert.deepEqual(r.geometry[k],[])
 assert.equal(r.rigidBoxes.length,4)
 for(const b of r.geometry.rigidBoxChecks){
  assert.deepEqual(b.nonincidentMemberEnvelopeHits,[])
  assert(b.ownToolSweepMarginMm<0);assert.equal(b.actualOpenToolPocketAndBoxStiffnessAccepted,false)
 }
 near(r.geometry.rigidBoxChecks[0].ownToolSweepMarginMm,-67.481125223)
 near(r.geometry.rigidBoxChecks[1].ownToolSweepMarginMm,-85.7)
 assert(r.geometry.wallSubstitutions.every(w=>w.minimumWestFaceChangeMm>0&&!w.actualWallSubstitutionAndProtectedRouteAccepted))
 assert.equal(r.geometry.completeFittedRenewalAccepted,false)
 assert.equal(r.geometry.wallFireThermalWaterClosureAccepted,false)
 assert.equal(r.renewalAcceptance,false)
 assert.equal(r.receiverAcceptance,false)
})

test('rejected fan and undersized new direct rib do not inherit the selected comparison',()=>{
 const b=compileSplit(s,splitSingleEdgeChoice)
 assert(b.interference.nonIncidentConservativeEnvelopeHits.length>0)
 assert(b.northSlot.ribSweep.marginMm<0)
 assert.notEqual(b.receipts.geometry,r.receipts.geometry)
 assert.notEqual(b.receipts.structural,r.receipts.structural)
 assert.equal(b.receipts.unrelated,r.receipts.unrelated)
 assert.throws(()=>compileSplit(s,{...splitBoxChoice,settingEachMm:19.9}))
 assert.throws(()=>compileSplit(s,{...splitBoxChoice,toolDiameterMm:55}))
})

test('changed extracted native geometry fixture withdraws correlated forces and retains unrelated source receipt',()=>{
 const native=structuredClone(s.native)
 native.stock.units.find(u=>u.id==='over-loggia/P1').rect[0]+=1
 assert.throws(()=>compileSplit(s,splitBoxChoice,native),/Stale nested native stock identity/)
 // Isolated extracted fixture only. Full authored floor edit is regenerated separately by the native /10 floor case.
 const {identity,...body}=native
 const canonical=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))
 const authenticated={...body,identity:createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex')}
 const c=compileSplit(s,splitBoxChoice,authenticated)
 assert(c.nativeCurrent===false);assert.equal(c.coupledCases,null);assert.equal(c.directCases,null)
 assert.equal(c.receipts.structural,null)
 assert.notEqual(c.receipts.geometry,r.receipts.geometry)
 assert.equal(c.receipts.unrelated,r.receipts.unrelated)
 assert.equal(c.northSlot.peakElasticXmm,null)
 near(c.northSlot.actual[1],4442.25)
})
