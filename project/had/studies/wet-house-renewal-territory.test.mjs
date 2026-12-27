import test from 'node:test';import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetHouseRenewalTerritory,renewalTerritorySettings as S} from './wet-house-renewal-territory.mjs'
const s=bindWetHouseSources(),r=compareWetHouseRenewalTerritory(s)
test('exact inherited deficits from current fan head, electrical field and arch crest',()=>{assert.equal(r.inheritedCorridor.midHeightDeficitMm,106.051401);assert.equal(r.inheritedCorridor.overheadDeficitMm,71.051401);assert(r.inheritedCorridor.lowerDescentRejected);assert.equal(r.currentOverhead.deficitToTargetMm,260)})
test('independent ideal rack stress passes only with opposed travel and new reservation',()=>{assert.deepEqual(r.totalPlan,[1758,1130]);assert.equal(r.pitchX,388);assert.equal(r.pitchZ,428);assert.equal(r.reserves.movingSibling,15.974299);assert(r.representedIdealRackGeometricStressPass);assert.equal(r.physicalAcceptance,false);assert.equal(r.operationalPermission,false)})
test('all actual source room rectangles reject separate full gauge territory even separately moving the fan or electrical and retiring old cargo',()=>{for(const p of r.placement.slice(0,4))for(const t of p.roomTests){assert.equal(t.northGoing.firstRepresentedEmptyPlan,null);assert.equal(t.eastGoing.firstRepresentedEmptyPlan,null)}assert.equal(r.placement[0].roomTests.find(t=>t.name==='lobby').northGoing.roomRawDepthDifferenceMm,-174);assert(r.placement[4].roomTests[0].northGoing.firstRepresentedEmptyPlan);assert(r.placement[4].roomTests[2].eastGoing.firstRepresentedEmptyPlan)})
test('one mm smaller pitch and common upward lift deliberately fail; no invented actual support',()=>{const p=compareWetHouseRenewalTerritory(s,{...S,pitchX:387}),u=compareWetHouseRenewalTerritory(s,{...S,commonUpward:true});assert(p.reserves.movingSibling<15);assert.equal(p.representedIdealRackGeometricStressPass,false);assert(u.reserves.movingSibling<0);assert.equal(u.representedIdealRackGeometricStressPass,false);assert.throws(()=>compareWetHouseRenewalTerritory(s,{...S,actual:{...S.actual,firstRestDriveAndSupport:'assumed'}}))})

test('the rotated ideal bay fits an empty west split but not the retained riser and cold',()=>{const p=r.splitComparison;assert.equal(p.emptyRotatedRackFits,true);assert.equal(p.wetRoomWidthMm,1223);for(const v of Object.values(p.tests))assert.equal(v.firstRepresentedEmptyPlan,null);assert.equal(p.adjacentWidthDeficitMm,477);assert.equal(p.beforeAfterDepthDeficitMm,494.5);assert.equal(p.actualRetirementAndRiserRedistribution,null)})

test('whole former Plant only produces a conditional planar seat after full emitter front-pull relocation',()=>{
 const t=r.entirePlantWetOnlyTrial
 assert.equal(t.afterExplicitVesselControlsAndTaskRetirementNorth.firstRepresentedEmptyPlan,null)
 assert.equal(t.afterExplicitVesselControlsAndTaskRetirementEast.firstRepresentedEmptyPlan,null)
 assert.deepEqual(t.radiatorRelocation.sourcePull,[10980,3797,550,350])
 assert.deepEqual(t.radiatorRelocation.rotatedTrialPull,[9397,3900,350,550])
 assert.deepEqual(t.radiatorRelocation.east.firstRepresentedEmptyPlan,[9960,3899.9,1130,1758])
 assert.equal(t.radiatorRelocation.actualReplacementPressurePairAndRetainedTrunk,null)
 assert.equal(t.actualDryServicesNewHost,null);assert.equal(t.physicalAcceptance,false)
})
