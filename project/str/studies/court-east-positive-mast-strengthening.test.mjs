import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileMastStrengthening,grossSection} from './court-east-positive-mast-strengthening.mjs'
import {readPositiveInterfaceSource} from './court-east-positive-interface.mjs'
const src=readPositiveInterfaceSource(),r=compileMastStrengthening(src),B=r.baseline,P=r.preferred
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
test('native fixed plate, allowable shift, alternative finite seat and stronger gross section',()=>{
 near(r.bounds.currentPlateWidthUpperTouchMm,34.794117647058556);near(r.bounds.alternatePlateWidthUpperTouchMm,49.794117647058556)
 assert.deepEqual(r.bounds.CWCurrent32CentreShiftOpenMm,[-1.5,1.294117647058556]);assert.equal(r.bounds.CWCoreDepthUpperTouchMm,94)
 assert.deepEqual(B.section.dimensionsMm,[32,90,6]);assert.deepEqual(P.section.dimensionsMm,[44,90,6])
 near(B.section.idealPinnedEulerKn,41.114421902823416);near(P.section.idealPinnedEulerKn,90.37024626006222)
 near(P.section.representedMassKg,35.05182);near(P.section.illustrativeStrongAxisStressMPa,302.8039678955337);near(P.section.illustrativeThinWallTorsionalShearMPa,12.458293492145991)
 const cw=P.masts.find(x=>x.id==='portal-court/west');assert.equal(cw.atXY[0],4414.3);near(cw.seatChecks.archAfterSeparateMotionMm,.9941176470583741);near(cw.seatChecks.flangeAndWeldShopMarginMm,3);near(cw.seatChecks.mastToeToSeatAfterShopMm,1.8)
 assert.equal(P.geometry.conditionalPositiveSteelGeometry,true);assert.equal(P.geometry.geometryPassed,false);assert.equal(P.actualPhysicalAcceptance,false)
})
test('same-case signed control recalculated with actual added stock and unchanged four MAT profiles',()=>{
 for(const c of P.signedCases){near(c.addedSteelKn,5.337980698168803);assert.deepEqual(Object.values(c.residuals),[0,0,0]);assert.ok(c.postAddedWeight.allFourNativeSeatMargins.every(v=>v.geometricFiniteContactPossible&&!v.resistanceAccepted));assert.equal(c.postAddedWeight.lowerStockContained,true);assert.ok(c.postAddedWeight.actualUnresolvedWrenchKnKnm.some(v=>Math.abs(v)>1e-3))}
 assert.deepEqual(P.material.profiles.map(v=>v.comparisonReservationXZ),B.material.profiles.map(v=>v.comparisonReservationXZ));near(P.material.headPockets[0].overlapPlanAreaMm2,14718.6);near(P.material.headPockets[1].overlapPlanAreaMm2,12948)
 assert.equal(P.material.MATadmitted,false);assert.equal(P.material.HADadmitted,false);assert.equal(P.material.RWTadmitted,false)
 const states=Object.fromEntries(P.collectorPreviousEvidence.map(x=>[x.stage,x.state]))
 for(const k of ['plateStock','archAndRoof','mastSeat','materialReentry','simultaneous'])assert.equal(states[k],'withdrawn')
 for(const k of ['inheritedGravity','inheritedUnrelated'])assert.equal(states[k],'retained')
})
test('wider and solid sensitivities are not silently adopted; exact replay rejects stale source',()=>{
 const wide=r.nextIntrusive,touch=r.nearTouch,solid=r.sameEnvelopeSolid
 near(wide.section.idealPinnedEulerKn,111.65060930604878);
 near(solid.idealPinnedEulerKn,52.14843273553821);near(solid.addedFourMastWeightKn,1.4656257719999997)
 assert.equal(solid.sameCaseReanalysisAccepted,false)
 const CW=touch.masts.find(m=>m.id==='portal-court/west');near(CW.seatChecks.archAfterSeparateMotionMm,.004117647058592411)
 assert.match(touch.role,/rejected/);assert.equal(touch.actualPhysicalAcceptance,false)
 assert.equal(r.structuralAdequacyAccepted,false);assert.equal(r.constructionReadiness,false)
 const stale=structuredClone(src);stale.baselineChoice.mastWidthXMm=44
 assert.throws(()=>compileMastStrengthening(stale),/./)
 assert.equal(readFileSync(new URL('./court-east-positive-mast-strengthening-replay.json',import.meta.url),'utf8'),JSON.stringify(r,null,2)+'\n')
})
