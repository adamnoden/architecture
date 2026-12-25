import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readCollectorLoadedSource,readCollectorLoadedChoice,compileCollectorLoaded,loadedDigest,mastElastic} from './court-east-collector-loaded.mjs'
import {rebindCollectorNative} from './court-east-collector.mjs'
const source=readCollectorLoadedSource(),choice=readCollectorLoadedChoice(),r=compileCollectorLoaded(source,choice),close=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,`${a} != ${b}`)
const replay=JSON.parse(readFileSync(new URL('court-east-collector-loaded-replay.json',import.meta.url),'utf8'))
test('regenerate loaded receiver and authenticated fresh native/10 gravity provenance',()=>{
 assert.equal(loadedDigest(r),loadedDigest(replay))
 assert.equal(r.nativeTerminal.seatCuts.length,4)
 close(r.nativeTerminal.seatCuts[0].GKn,9.263860755869732)
 close(r.nativeTerminal.seatCuts[1].GKn,10.556431997104264)
 close(r.nativeTerminal.seatCuts[2].GKn,16.177952770837397)
 close(r.nativeTerminal.seatCuts[3].GKn,15.733448)
 assert(r.nativeTerminal.seatCuts.every(x=>x.QKn===0&&!x.completePadDemand&&!x.receiverResistanceAccepted))
 assert.equal(r.nativeTerminal.p1.id,'east-gallery-north/P1')
 assert.equal(r.nativeTerminal.p1.productResistanceAccepted,false)
 assert.equal(r.signedControlsHeld,false)
 assert.equal(r.physicalAcceptance,false)
})
test('finite transverse header diaphragms and added gravity preserved in both signed cases',()=>{
 assert.equal(r.header.length,4)
 assert(r.header.every(h=>h.geometry&&h.plateEdgeMm===7&&h.separationMm===22&&h.plates.length===4&&!h.resistanceAccepted))
 close(r.cases[0].addedDiaphragmKg,16.3018752)
 for(const c of r.cases){
  assert(c.header.every(h=>h.points.every(p=>p.neck.lengthMm===60&&p.headerMaxFaceYmm<.095&&p.neck.grossMaxNormalMpa<29)))
  assert(c.fourNativeSeatNormals.every(s=>s.downKn>0))
  assert(c.header.every(h=>!h.actualJointResistanceAccepted))
 }
})
test('signed free mast and independent translation-only guide both fail actual motion screen',()=>{
 assert.equal(r.section.steelEMpa,210000)
 close(r.cases[0].masts[0].screen.free.topYmm,-122.22587640272795)
 close(r.cases[1].masts[0].screen.free.topYmm,122.31711331911252)
 for(const c of r.cases)for(const m of c.masts){
  assert.equal(m.coreAfterSettingMm,5)
  assert.equal(m.freeHeadFitsAfterActualSetting,false)
  assert.equal(m.screen.free.movementScreenPass,false)
  assert.equal(m.screen.pointGuide.movementScreenPass,false)
  close(m.screen.pointGuide.maxInterior.zMm,2033.333333333333)
  assert(Math.abs(m.screen.pointGuide.maxInterior.yMm)>5)
  assert(m.screen.finiteTranslationalGuide.minIndependentStiffnessKnPerMm>1.24)
  assert(m.screen.idealTranslationGuideMinRotationalStiffnessKnmPerRad>270)
  assert(m.screen.finiteIndependentPair.conservativeBowPlusFreeTwistEdgeMm<3)
  assert.equal(m.screen.finiteIndependentPair.actualSupportsPresent,false)
 }
})
test('two finite rows at actual roof-void heights supply a defined independent reaction duty',()=>{
 const c=r.cases[1].masts[0].twoIndependentRows
 assert.deepEqual(c.rowZMm,[6680,6840]);assert.equal(c.pitchMm,160)
 const by=k=>c.finiteTrials.find(t=>t.independentLateralSpringEachKnPerMm===k)
 assert(by(27).bowPlusConservativeTwistMm>3);assert(by(28).bowPlusConservativeTwistMm<3)
 close(by(50).rowForceKn[0],16.482621654211858)
 close(by(50).rowForceKn[1],-18.99777605123795)
 close(by(50).bowPlusConservativeTwistMm,2.2487267876656256)
 assert.equal(c.independentSupportAndFiniteConnectionStockAccepted,false)
})
test('actual bound rejects hidden stiffening without deliberate architectural reentry',()=>{
 close(r.envelopeReentry.CWStrictTouchXmm,49.794117647058556)
 assert.equal(r.envelopeReentry.CWStrictTouchYmm,94)
 close(r.envelopeReentry.optimisticFullySolidSwayMm,49.95326856102803)
 assert(r.envelopeReentry.minimumAddedCoreDepthMm>146)
 assert(r.envelopeReentry.requiredHeaderYWidthMm>r.envelopeReentry.existingUCFlangeYWidthMm)
 assert(r.brace.sides.every(s=>!s.continuousCurrentWallFit&&s.openYLengthLowerBoundMm===3585))
})
test('actual pad/flange and independent continuous core geometry reject current anchor detail',()=>{
 assert.equal(r.lowerGeometry.length,4)
 for(const g of r.lowerGeometry){
  close(g.wingWithIndependentHeadMarginMm,-32.9)
  close(g.widthMm,5)
  close(g.adverse25MmWidth,0)
  assert(g.rows.every(y=>y.capProjectedMm>0&&y.wallRunMm>0))
  assert.equal(g.siteResistance,null)
  assert.equal(g.toolIndependentAccessAccepted,false)
  assert.equal(g.sameNativeFootprintLocalGeometry,false)
  assert.equal(g.joinedLowerPlate.individualPlateIndependentSettingMarginMm,-14)
  assert(g.joinedLowerPlate.capPlanReserveAfterSettingMm>=130.5)
  assert(g.rows.some(r=>r.permanentNutStock.some(x=>x.marginMm<0)))
 }
 for(const id of ['portal-court/west','portal-garden/west','portal-garden/east']){
  const g=r.lowerGeometry.find(e=>e.id===id)
  assert(g.currentPanelClearMm<0)
  assert.equal(g.permittedWithExistingStiffeners.length,0)
  assert.equal(g.sameNativeFootprintLocalGeometry,false)
 }
})
test('simultaneous signed shear and roll are transmitted algebraically but not by a fictitious pair/receiver',()=>{
 for(const c of r.cases){
  for(const a of c.lower){
   assert(a.flangePair.resultantResidual.every(v=>Math.abs(v)<1e-7))
   assert(a.capPair.resultantResidual.every(v=>Math.abs(v)<1e-7))
   assert(a.flangePair.absoluteForceCoupleKn>76.9&&a.capPair.absoluteForceCoupleKn>123.8)
   assert(a.rodGrossAxialElongationAtCapCoupleMm>6.8)
   assert.equal(a.normalOnlyCanCarryCollectorComparison,false)
   assert.equal(a.actualLowerShearSpineOrAnchorPairDeveloped,false)
   assert.equal(a.retainedX7880SingleTieDoesNotSupplyYSeparatedMoment,true)
   assert(a.lowerPartialContact.every(p=>p.witness.nonnegativeFiniteWitness&&!p.resistanceAccepted))
   assert(a.lowerPartialContact.every(p=>p.witness.peakMpa>190))
  }
 }
 close(r.cases[0].physicalResidualAtLowerGridKnKnm[5],.4355)
 close(r.cases[1].physicalResidualAtLowerGridKnKnm[5],-.4355)
 close(r.cases[0].lower[0].collectorOnlyAtFlange.FyKn,-r.cases[1].lower[0].collectorOnlyAtFlange.FyKn)
 assert(r.cases[0].lower[0].flangePair.signedForcesAtMinusPlusYKn[0][2]<0)
 assert(r.cases[1].lower[0].flangePair.signedForcesAtMinusPlusYKn[0][2]>0)
})
test('permitted adverse hole shift retains only finite local contact; actual independent duct fit fails',()=>{
 for(const g of r.lowerGeometry){
  assert.equal(g.rodDuctSetting.holeRadialPlayMm,1)
  assert.equal(g.rodDuctSetting.strictDuctToHoleRelativeSettingUpperMm,9)
  assert.equal(g.rodDuctSetting.independentWorstRadialReserveMm,-11)
  assert.equal(g.rodDuctSetting.relative10MmReserve,-1)
  assert.equal(g.rodDuctSetting.fullIndependentFit,false)
 }
 for(const c of r.cases)for(const a of c.lower){
  assert.equal(a.adversePair.minimumPitchMm,128)
  assert(a.adversePair.resultantResidual.every(v=>Math.abs(v)<1e-7))
  assert(a.adversePair.localAxialMagnitudeKn>125.7)
  assert(a.adversePair.arbitraryOpposedXShiftUnclosedMomentYAtNominalPitchKnm>.247)
  for(const w of a.adverseLowerContact){
   assert.equal(w.allDirectionGeometricMinimumPatchWidthMm,12)
   assert(w.maximumSamplePressureIndexMpa<=w.allDirectionGeometricPressureIndexUpperMpa)
   assert(w.samples.every(s=>s.residual.every(v=>Math.abs(v)<1e-7)))
   assert.equal(w.strictlyOutsideHoleRejected,true)
   assert.equal(w.resistanceAccepted,false)
  }
 }
})
test('forged same-basis native seat, P1 or provenance fails closed',()=>{
 for(const edit of [v=>v.seats[0].GKn+=1,v=>v.p1.G.totalKn+=1,v=>v.sourceIdentity='forged']){
  const n=structuredClone(source.nativeReceipt);edit(n)
  assert.throws(()=>compileCollectorLoaded({...source,nativeReceipt:n},choice,r.receipts),/Forged same-case native budget/)
 }
})
test('authored anchor spacing mutation changes affected transfer and withdraws old results, preserves unrelated',()=>{
 const x=compileCollectorLoaded(source,{...choice,anchorRowOffsetMm:70},r.receipts)
 close(x.lowerGeometry[0].rowYs[1]-x.lowerGeometry[0].rowYs[0],140)
 assert(x.cases[1].lower[0].capPair.absoluteForceCoupleKn<r.cases[1].lower[0].capPair.absoluteForceCoupleKn)
 const states=Object.fromEntries(x.previousEvidence.map(a=>[a.stage,a.state]))
 assert.equal(states.lowerGeometry,'withdrawn');assert.equal(states.signedElastic,'withdrawn')
 for(const id of ['header','inheritedUnrelated','inheritedGravity','nativeTerminal','materialReentry'])assert.equal(states[id],'retained')
 assert.equal(x.physicalAcceptance,false)
})
test('native stock mutation rechecks source-dependent fits and withdraws stale signed controls and native cut',()=>{
 const changed=structuredClone(source.collector.native)
 const closure=changed.stock.closures.find(c=>c.id==='closure-87')
 closure.rect[1]-=4;closure.rect[3]-=4
 const {identity,...body}=changed;changed.identity=loadedDigest(body)
 const updated={...source,collector:rebindCollectorNative(source.collector,changed)}
 const x=compileCollectorLoaded(updated,choice,r.receipts)
 assert.equal(x.signedControlsHeld,true);assert.equal(x.cases.length,0)
 assert.equal(x.receipts.signedElastic,null);assert.equal(x.nativeTerminal,null)
 const states=Object.fromEntries(x.previousEvidence.map(a=>[a.stage,a.state]))
 assert.equal(states.nativeStock,'withdrawn');assert.equal(states.nativeTerminal,'withdrawn')
 assert.equal(states.header,'retained');assert.equal(states.inheritedUnrelated,'retained')
})
test('new native budget identity alone withdraws old coupled controls without discarding independent fit geometry',()=>{
 // Isolated receipt-shape fixture: the real /10 mutation is run in the
 // native integration test. Do not pretend this is a native load solve.
 const changed=structuredClone(source.nativeReceipt)
 changed.nativeCaseDigest=loadedDigest(['changed-case-fixture',changed.nativeCaseDigest])
 changed.sourceIdentity=loadedDigest(['changed-source-fixture',changed.sourceIdentity])
 changed.exactG121CaseMatches=false
 const x=compileCollectorLoaded({...source,nativeReceipt:changed},choice,r.receipts)
 assert.equal(x.signedControlsHeld,true);assert.match(x.heldReason,/Changed current native budget/)
 assert.deepEqual(x.cases,[]);assert.equal(x.nativeTerminal,null)
 assert.equal(x.receipts.signedElastic,null);assert.equal(x.receipts.inheritedGravity,null)
 const states=Object.fromEntries(x.previousEvidence.map(a=>[a.stage,a.state]))
 for(const id of ['signedElastic','nativeTerminal','inheritedGravity'])assert.equal(states[id],'withdrawn')
 for(const id of ['nativeStock','mastSeat','materialReentry','header','lowerGeometry','brace','inheritedUnrelated'])assert.equal(states[id],'retained')
 assert.equal(x.physicalAcceptance,false)
})
test('weakened setting, malformed hole, and impossible diaphragm trial reject',()=>{
 for(const bad of [{anchorDuctSettingMm:19},{anchorHoleDiameterMm:20},{headerDiaphragmThicknessMm:51}])assert.throws(()=>compileCollectorLoaded(source,{...choice,...bad}))
 assert.throws(()=>mastElastic(1,2,3,0,{IstrongMm4:10,illustrativeTorsionConstantMm4:1},210000,81000,3))
})
