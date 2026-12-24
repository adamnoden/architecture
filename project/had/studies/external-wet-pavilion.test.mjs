import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readBasis, readCase,comparePavilion,drawPavilion} from './external-wet-pavilion.mjs'

test('owner-selected external development compares current held operation with explicit geometry and retains all physical holds',async()=>{
  await import('tsx/esm')
  const b=await readBasis(),c=readCase(), r=comparePavilion(b,c)
  assert.deepEqual(r,JSON.parse(readFileSync(new URL('./external-wet-pavilion-result.json',import.meta.url),'utf8')))
  assert.equal(drawPavilion(r,c),readFileSync(new URL('./external-wet-pavilion-result.svg',import.meta.url),'utf8'))
  assert.deepEqual(b.exclusions.dock,[12130,3400,2100,1950]);assert.deepEqual(r.old.gauge,[830,1830]); assert.equal(r.old.turnFirstLeg,667)
  assert.equal(r.geometryScreen,true);assert.equal(r.pavilion.grossM2,7.245);assert.equal(r.pavilion.workingM2,5.175)
  assert.equal(r.equipment.store.doorWidthReserve,0);assert.equal(r.equipment.store.sideReserve,50)
  assert.equal(r.transom.lowerReserve,60);assert.equal(r.transom.upperReserve,60)
  assert.equal(r.transom.siblingReserve,30)
  assert.deepEqual(r.transom.ports.map(v=>v.radialBudgetIfSettingEccentric),[8,8,11.5,3,3])
  assert.equal(r.transom.exteriorPrimary50RadialOD,134);assert.equal(r.transom.exteriorPrimaryRawBoreFit,false)
  assert.ok(Math.abs(r.alternateHigh.southHPReserve-13.72583)<0.001);assert.equal(r.alternateHigh.stageTopReserve,70);assert.equal(r.alternateHigh.containmentTrial.stoppedApproachMm,2745);assert.equal(r.alternateHigh.containmentTrial.stoppedTotalMm,4495);assert.equal(r.alternateHigh.containmentTrial.stoppedFallAt1in100,27.45);assert.equal(r.alternateHigh.containmentTrial.stoppedFallAt1in40,68.625);assert.equal(r.alternateHigh.containmentTrial.doorApproachIncludingUnprovedFanMm,3075)
  assert.ok(Math.abs(r.alternateHigh.nearWallReserve-3.72583)<0.001);assert.equal(r.alternateHigh.nominalFanOutMinSpan,770);assert.equal(r.alternateHigh.existingStageMaintenanceFits,false);assert.equal(r.alternateHigh.verticalReachFromExistingStage,760)
  const badWall=structuredClone(c);badWall.alternateHigh.pathXY[3][0]=12000;assert.equal(comparePavilion(b,badWall).alternateHigh.boundedProfileFits,false)
  const expanded=structuredClone(c);expanded.alternateHigh.bandWidth=340;assert.equal(comparePavilion(b,expanded).alternateHigh.boundedProfileFits,false)
  assert.ok(Math.abs(r.indoorStation.frameReserve-22.054)<0.01)
  assert.ok(Math.abs(r.indoorStation.maxReach-Math.hypot(370,150,350))<1e-9)
  assert.equal(r.productComparisons[1].manufacturerSideReserve,-200)
  assert.deepEqual(r.pavilion.protectedPlan.dock,[12130,3400,2100,1950]);assert.deepEqual(r.pavilion.protectedPlan.utilityStage,[12250,1200,700,2020]);assert.deepEqual(r.pavilion.protectedPlan.heatPump,[13000,2500,5500,4200]);assert.equal(r.chase.sharedStageY,230);assert.equal(r.chase.maximumOutwardBeforeStageContact,250);assert.equal(r.chase.wholeChaseCompatible,null);assert.equal(r.completeGeometryScreen,false);assert.equal(r.operationalPermission,false);assert.equal(r.actualDrainableLitres,null);assert.equal(r.actualReactions,null)
  for(const [mutate,code] of [
    [x=>x.store.doorWidth=999,'store-envelope'],
    [x=>x.pavilion.storeBayWidth=1599,'store-envelope'],
    [x=>{x.transom.centreLocalZ=2486;x.outsideChase.localZ[1]=2486},'transom-clearance'],
    [x=>x.transom.centresY[1]-=31,'transom-clearance'],
    [x=>x.pavilion.rect[1]=450,'protected-plan-overlap'],
    [x=>x.indoorStation.rect[0]-=100,'indoor-cut-geometry'],
    [x=>x.outsideChase.atEastWallY[1]=3401,'outside-chase-exclusion'],
    [x=>x.outsideChase.completeWallProjection=250,'utility-stage-chase-contact']
  ]){
    const trial=structuredClone(c);mutate(trial);const bad=comparePavilion(b,trial)
    assert.ok(bad.diagnostics.includes(code),code);assert.equal(bad.geometryScreen,false)
    assert.deepEqual(bad.old,r.old);assert.equal(bad.completeRouteProved,false)
  }
  const wider=structuredClone(c);wider.pavilion.rect[2]+=200;wider.pavilion.storeBayWidth+=200;const wide=comparePavilion(b,wider);assert.equal(wide.productComparisons[1].manufacturerSideReserve,0);assert.equal(wide.equipment.buffer.clearBay[2],1300);assert.equal(wide.completeGeometryScreen,false)
  const mismatched=structuredClone(c);mismatched.siteEvidence.grade=0;assert.throws(()=>comparePavilion(b,mismatched),/not admitted/)
  const missing=structuredClone(c);missing.transom.services.pop();assert.throws(()=>comparePavilion(b,missing))
})
