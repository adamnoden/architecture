import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {readMechanicalSource,compileMechanical} from './court-east-mechanical.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const source=readMechanicalSource(),input=read('court-east-mechanical-inputs.json'),saved=read('court-east-mechanical-replay.json')
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`)
const replay=(edit,sourceEdit)=>{const c=structuredClone(input),s=structuredClone(source);edit?.(c);sourceEdit?.(s);return compileMechanical(s,c,saved)}
const status=(r,stage)=>r.previousEvidence.find(p=>p.stage===stage)?.disposition

test('exact mechanical receipt; finite, conditional geometry, never capacity or operation',()=>{
 assert.deepEqual(compileMechanical(source,input),saved)
 const k=saved.checks
 for(const key of ['upperWeb','upperCapture','lowerCapture','groundCut','groundAccess'])assert.equal(k[key].geometry,true)
 near(k.upperWeb.holeEdge,13.5);near(k.upperWeb.rootClearance,7.7);near(k.upperWeb.toolDiaphClearanceMm,5);near(k.upperWeb.toolToAdjacentHeadMm,7.5)
 near(k.upperCapture.shopBodyInsertionClearanceMm,1);near(k.upperCapture.flangeLedgeMm,11);near(k.upperCapture.afterSettingGap,12.4)
 assert.equal(k.upperWeb.weldOrFastenerResistanceAccepted,false);assert.equal(k.upperCapture.threadOrPlateResistanceAccepted,false)
 assert.equal(saved.structuralAdequacyAccepted,false);assert.equal(saved.constructionReadiness,false)
 assert.equal(k.movement.operativeMovementAccepted,false);assert.equal(k.groundAccess.finishedRenewalProved,false)
})
test('independent signed 3D wrench at actual group centre; non-coaxial vector fails',()=>{
 const {boltForces,boltGroupCentre:o,tieAxisXY:a}=saved.checks.unitWrench
 const cross=(r,f)=>[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
 const loads=[...boltForces,{at:[...a,saved.checks.upperCapture.upperRodTopZ],force:[0,0,-1]}]
 for(const sign of [1,-1]){
  const f=[0,0,0],m=[0,0,0]
  for(const l of loads){const v=l.force.map(x=>sign*x),r=l.at.map((x,i)=>(x-o[i])/1000);const q=cross(r,v);for(let i=0;i<3;i++){f[i]+=v[i];m[i]+=q[i]}}
  f.forEach(v=>near(v,0));m.forEach(v=>near(v,0))
 }
 near(saved.checks.unitWrench.appliedMomentKnm,.3)
 assert.ok(boltForces.every(b=>Math.abs(b.force[0])===1.875))
 const offset=replay(null,s=>{s.prior.candidate.tie.axisXYMm[1]+=10})
 assert.equal(offset.checks.unitWrench.finiteComparisonBalanced,false);near(offset.checks.unitWrench.momentResidualXYZKnm[0],-.01)
})
test('translated eight-bar challenge rejects square plate and duct, resolves selected stock but not independent fit or capacity',()=>{
 const k=saved.checks,c=k.cageStock
 near(c.barRing[3].at[0],8070-141*Math.cos(Math.PI/8));near(c.barRing[3].at[1],8050+141*Math.sin(Math.PI/8))
 assert.ok(c.rejectedPlateBarClearances[3].nominalClearanceMm<0);near(c.rejectedPlateBarClearances[4].nominalClearanceMm,10.4583639634776)
 near(c.rejectedLowerDuctMinOpposingMm,-1.267014084091);near(c.minSelectedBarOpposingMm,3.732985915909);near(c.ductMinOpposingMm,3.732985915909);near(c.independentSettingDeficitMm,1.267014084091)
 near(k.lowerCapture.plateBearingAreaMm2,90*130-Math.PI*11**2);near(k.lowerCapture.eccentricityXYMm[0],20.671620437559)
 near(k.lowerCapture.capEdgeAfterSettingMm,35);near(k.lowerCapture.nutToPlateEdgeMm,5);near(k.lowerCapture.nutEdgeAfterIdealRadialPlayMm,4)
 near(k.lowerCapture.concreteAbovePlateToDuctMm,75);near(k.lowerCapture.stubProjectionBelowNutMm,5)
 near(k.lowerCapture.lowerDuctProjectedRimAfterSettingMm,-10);assert.equal(k.anchorPressure.fullFaceCompression,false);near(k.anchorPressure.minMPa,-.030220770690459)
 assert.equal(k.lowerCapture.siteResistanceAccepted,false);assert.equal(k.lowerCapture.cageAndConcreteResistanceAccepted,false)
 assert.equal(k.chordSpace.translatedStarterClash,true);near(k.chordSpace.translatedStarterOpposingClearanceMm[1],-2.267014084091);near(k.chordSpace.singleSharedStackReserveMm,3);near(k.chordSpace.independentTwoSettingStackReserveMm,-17);assert.equal(k.chordSpace.actualCoverAndDevelopmentAccepted,false)
 near(k.groundCut.rodDuctClearanceAfterRelativeSettingMm,5);near(k.groundCut.rodDuctClearanceAfterOpposingSettingMm,-5);assert.equal(k.groundCut.independentSettingGeometry,false)
 assert.equal(k.groundCut.minimumIntersectedBarLayers,2);near(k.groundCut.capDuctRemovedM3,(80*110*200+55*60*20)/1e9)
 near(k.groundCut.capUnionAfterDuctOnlyM3,.415414);near(k.groundCut.crossBeamResidualDepthBelowDuctMm,230)
})
test('whole first-fix swept stock and finite sleeve engagement; no installed release claim',()=>{
 const k=saved.checks
 assert.deepEqual(k.groundCut.roomDuctClashes,[]);assert.deepEqual(k.groundAccess.sweepClashes,[])
 near(k.groundAccess.firstFixEastSweepMm,3124.6*Math.sin(5*Math.PI/180)+40/Math.sqrt(2)+10+10*Math.sin(5*Math.PI/180))
 near(k.groundAccess.pivotStubGapAfterSettingMm,5);near(k.groundAccess.tipDiskClearanceMm,5-10*Math.sin(5*Math.PI/180))
 near(k.groundAccess.sleeveTravelMm,80);near(k.groundAccess.engagementEachMm,30)
 assert.equal(k.groundAccess.threadPhaseAdjustmentAndHandlingHeld,true)
 near(k.groundAccess.nominalClearGalleryAfterShaftMm,1268);near(k.groundAccess.shaftClearToDryFaceAfterSettingMm,1.75);assert.deepEqual(k.groundAccess.shaftClashes,[]);assert.ok(k.groundAccess.shaftOpposingClashes.includes('loggia-east-weather'));assert.equal(k.groundAccess.finishedRenewalProved,false)
})
test('semantic edits withdraw affected evidence and preserve unrelated native control',()=>{
 let r=replay(c=>{c.upper.flangeDepth=21})
 assert.equal(r.checks.upperCapture.geometry,false);near(r.checks.upperCapture.afterSettingGap,-.6)
 assert.equal(status(r,'upperCapture'),'withdrawn-stale');assert.equal(status(r,'lowerCapture'),'preserved');assert.equal(status(r,'unchanged'),'preserved')
 r=replay(c=>{c.lower.plateRectXYXYMm=[7815,8017.5,7945,8147.5]})
 assert.equal(r.checks.lowerCapture.geometry,false);assert.equal(r.checks.lowerCapture.localPositiveContactTopology,false)
 assert.equal(status(r,'lowerCapture'),'withdrawn-stale');assert.equal(status(r,'cageStock'),'withdrawn-stale');assert.equal(status(r,'groundCut'),'preserved');assert.equal(status(r,'upperWeb'),'preserved')
 r=replay(null,s=>{s.joinedInput.main.box[2]-=13})
 assert.equal(r.checks.upperCapture.geometry,false);assert.equal(status(r,'upperCapture'),'withdrawn-stale');assert.equal(status(r,'groundCut'),'preserved')
 r=replay(null,s=>{s.roomStock.push({id:'edited-ground-partition',rect:[8000,8050,8100,8120]})})
 assert.equal(r.checks.groundAccess.geometry,false);assert.deepEqual(r.checks.groundAccess.sweepClashes,['edited-ground-partition']);assert.equal(status(r,'groundAccess'),'withdrawn-stale');assert.equal(status(r,'unchanged'),'preserved')
})
test('reject trapped insert, overlapping fasteners/tool, oversized duct, short or inaccessible assembly',()=>{
 assert.equal(replay(c=>{c.upper.bodySquare=40}).checks.upperCapture.geometry,false)
 assert.equal(replay(c=>{c.cheeks.boltX=[7600,7600]}).checks.upperWeb.geometry,false)
 assert.equal(replay(c=>{c.cheeks.boltX=[7560,7610]}).checks.upperWeb.geometry,false)
 assert.equal(replay(c=>{c.lower.ductLowerRectXYXYMm=[7480,7682,8280,8482]}).checks.groundCut.geometry,false)
 assert.equal(replay(c=>{c.lower.ductRectXYXYMm=[7825,8027.5,7935,8137.5]}).checks.groundCut.geometry,false)
 assert.equal(replay(c=>{c.lower.plateRectXYXYMm[2]=7900.5}).checks.lowerCapture.localPositiveContactTopology,false)
 assert.equal(replay(c=>{c.lower.stubBottomZ=-510}).checks.lowerCapture.geometry,false)
 assert.equal(replay(c=>{c.lower.stubTopZ=3564.6;c.union.rodBottomZ=3614.6;c.union.openPanelZ=[3400,3800]}).checks.groundAccess.geometry,false)
 assert.equal(replay(c=>{c.installation.tipPivotBelowMouthMm=.5}).checks.groundAccess.geometry,false)
 assert.equal(replay(c=>{c.union.shaftSquare=120}).checks.groundAccess.geometry,false)
 assert.equal(replay(c=>{c.installation.eastOpenWidth=300}).checks.groundAccess.geometry,false)
 assert.equal(replay(c=>{c.installation.relativeSetting=20}).checks.groundCut.geometry,false)
 assert.throws(()=>replay(c=>{c.upper.rodDiameter=NaN}),/nonfinite/)
})
