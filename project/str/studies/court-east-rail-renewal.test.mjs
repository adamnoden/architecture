import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileRailRenewal,readRailRenewalSources,trial} from './court-east-rail-renewal.mjs'
import {captured} from './court-east-haunch-reentry.mjs'
const src=readRailRenewalSources(),r=compileRailRenewal(src),same=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
const changed=(path,v)=>{const c=structuredClone(trial);c[path[0]][path[1]]=v;return compileRailRenewal(src,c,r)}
test('source-positive retained head and real fork around rail; not rated',()=>{
 assert.deepEqual(r.head.plateBox,[7905,7410,-642,7995,7490,-630])
 same(r.head.plateToMovingAfter45Mm,5)
 assert.equal(r.head.rods.length,4)
 assert.equal(r.fork.risers.length,4)
 assert.deepEqual(r.pin.pinAxialY,[7218,7332])
 same(r.pin.downGapMm,0);same(r.pin.cheekDownGapMm,0);same(r.pin.upGapMm,2);same(r.pin.cheekUpGapMm,2)
 same(r.fork.matchedUndersideResidualMm,0);same(r.fork.shoeLiftClearOfAllRisersAfter45Mm,3);same(r.fork.localDRequiredMm,1639.6470588235293)
 assert.equal(r.geometryChecks.fork,true);assert.equal(r.geometryChecks.independentPin,true)
 assert.equal(r.ops.measuredPinContact,false);assert.equal(r.physicalRenewalAccepted,false)
})
test('original body and straight seat rejected; complete fitted new shoe/tool can pass throat and return to platform',()=>{
 same(r.transport.rawThroatMm,320);same(r.transport.adverseThroatMm,230)
 same(r.transport.originalWholeGaugeMm,472.647059);assert.ok(r.transport.originalWholeGaugeMm>r.transport.adverseThroatMm)
 assert.ok(r.transport.originalStraightSeatToWellFloorMm<0)
 same(r.seat.slideSouthMm,130);same(r.seat.slideDownMm,13);same(r.seat.bearingOverlapAfterSettingMm2,900)
 same(r.transport.fittedGaugeMm,196.58823529411757);same(r.transport.lowerReserveMm,13.411764705882433);same(r.transport.upperReserveMm,20)
 same(r.transport.workers[0].handUpperMm,569.281009);assert.ok(r.transport.cradleBodyReserveMm>25)
 assert.equal(r.comparisonGeometryPass,true);assert.equal(r.transport.workerNoUnderbeam,true)
 assert.equal(r.constructionReadiness,false)
})
test('pin must bear at two contacts; weak capture and absent contact sequence rejected',()=>{
 for(const [k,v] of [['verticalOffsetMm',0],['cheekSlotCentreAbovePinMm',0],['closed',false],['sideSpacerMm',20],['sleeveOuterMm',14],['slotHeightMm',12],['retainerDiameterMm',18]])assert.equal(changed(['pin',k],v).geometryChecks.independentPin,false,k)
 assert.equal(changed(['preconditions','railContactBeforeSeatReleaseRequired'],false).geometryChecks.preconditions,false)
 const c={...trial,preconditions:{}};assert.equal(compileRailRenewal(src,c).geometryChecks.preconditions,false)
})
test('short slide, open latch, low route, old plate and case clash fail; geometry edit withdraws exact dependent evidence',()=>{
 const short=changed(['seat','slideMm'],80)
 assert.equal(short.comparisonGeometryPass,false);assert.equal(short.geometryChecks.fork,false)
 const prev=Object.fromEntries(short.previousEvidence.map(x=>[x.stage,x.disposition]))
 assert.equal(prev['withdrawable-seat'],'withdrawn-stale');assert.equal(prev['fitted-renewal'],'withdrawn-stale');assert.equal(prev['retained-head'],'preserved');assert.equal(prev['retained-pin'],'preserved');assert.equal(prev['unrelated-haunch-source'],'preserved')
 assert.equal(changed(['seat','lockPinMm'],30).geometryChecks.seat,false)
 assert.equal(changed(['tool','captureClosed'],false).geometryChecks.access,false)
 assert.equal(changed(['tool','shaftZmm'],-800).geometryChecks.access,false)
 assert.equal(changed(['tool','bodyStartYmm'],7000).geometryChecks.access,false)
 assert.equal(changed(['head','plateXYDepthMm'],[90,90,12]).geometryChecks.head,false)
})
test('stale upstream source and weakened setting rejected; saved replay deterministic',()=>{
 const edited=JSON.parse(src.water.bytes);edited.renewal.courtIntakeOperatorPlatform[2]-=25
 assert.throws(()=>compileRailRenewal({...src,water:captured(JSON.stringify(edited))}),/Stale source binding/)
 assert.throws(()=>compileRailRenewal(src,{...trial,settingEachMm:9}),/Weakened/)
 assert.deepEqual(JSON.parse(readFileSync(new URL('court-east-rail-renewal-replay.json',import.meta.url),'utf8')),JSON.parse(JSON.stringify(r)))
})
test('nested positive pullout shoulders and opening split jaws, not unbounded gauge',()=>{
 const z=r.toolStock
 assert.equal(z.horizontalTubes.length,3);assert.equal(z.verticalGuideTubes.length,4)
 assert.ok([...z.horizontalTubes,...z.verticalGuideTubes].every(v=>v.nestReserveMm>0&&v.stopPassMm>0&&v.positivePulloutShoulderMm>0))
 same(z.jaw.grossOpenWidthMm,56);same(z.jaw.openHeadReserveMm,1);same(z.jaw.closedHeadShoulderMm,3)
 same(z.representedStockMassKg,5.824262186525694);same(z.farEndWeightMomentComparatorNm,37.70976795287926)
 assert.equal(z.fullActualToolMassAndHandEffortBound,false)
 assert.equal(changed(['tool','jawStrokeEachMm'],2).geometryChecks.toolStock,false)
 assert.equal(changed(['tool','retainingFlangeIncrementMm'],0.5).geometryChecks.toolStock,false)
 assert.equal(changed(['tool','liftLineDiameterMm'],14).geometryChecks.toolStock,false)
})
test('axial collar chamber and jaw neck; malformed finite stock fails closed',()=>{
 assert.equal(r.seat.lockGeometry.collarTravelMm,15);same(r.seat.lockGeometry.upperShoulderContactResidualMm,0);same(r.seat.lockGeometry.neckToJawReserveMm,2)
 assert.equal(changed(['seat','collarDepthMm'],6).geometryChecks.seat,false)
 assert.equal(changed(['tool','jawDepthMm'],15).geometryChecks.seat,false)
 for(const [k,v] of [['tubeWallMm',-2],['assumedSteelDensityKgM3',-1],['toolShopRelativeMm',-1],['horizontalOverlapMm',-100],['verticalOverlapMm',-100],['jawRetainingPinMm',0],['liftLineDiameterMm',0],['pulleyOuterDiameterMm',0]])assert.throws(()=>changed(['tool',k],v),/Nonpositive/)
 for(const [p,k,v] of [['head','anchorDiameterMm',0],['head','anchorPositiveHeadXYDepthMm',[0,30,10]],['head','flushWeldMouthMm',0],['pin','cheekThicknessMm',0],['pin','retainerDepthMm',0],['pin','sideSpacerMm',-1],['seat','guideSideThicknessMm',0],['seat','lockPinMm',0],['seat','engagementMm',0],['seat','guideLipHeightMm',0]])assert.throws(()=>changed([p,k],v),/Nonpositive/)
})
