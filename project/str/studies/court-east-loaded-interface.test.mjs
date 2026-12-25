import test from 'node:test'
import assert from 'node:assert/strict'
import {compileLoadedInterface,readLoadedInterfaceSource,profileContour} from './court-east-loaded-interface.mjs'
import {mastChoice} from './court-east-positive-mast-strengthening.mjs'
const source=readLoadedInterfaceSource(),base=compileLoadedInterface(source)
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`)
const row=(r,name)=>r.previousEvidence.find(x=>x.stage===name)?.disposition

test('actual native flange, P1 and closure-87 produce coform datum not free block',()=>{
 const r=base.closure
 assert.deepEqual(r.nativeClosureRectXY,[4377.5,8185.4,7622.5,8210.4])
 assert.deepEqual(r.nativeClosureZMm,[3470,3670])
 assert.deepEqual(r.nativeFlangeRectXY,[7458.75,7979.6,7622.5,8185.4])
 assert.deepEqual(r.nearestPlankRectXY,[4441.25,8210.4,7558.75,9400.4])
 near(r.volumeMm3,16_225_000)
 near(r.stepToFaceNominalMm,12.9)
 near(r.independentSetting20AfterToeMm,-11.1)
 near(r.coformMinAfterToeMm,3.9)
 assert.equal(r.conditionalClear,true)
 assert.equal(r.groutFillAndShearAccepted,false)
})
test('finite local shutter fits behind face and actual internal stock, but seams, pressure and remote run held',()=>{
 const r=base.closure.shutterTrial
 assert.deepEqual(r.box,[7500,8184.4,3485.2,7620,8185.4,3664.4])
 near(r.nearestNorthStiffenerAfterToeShopMm,4)
 near(r.existingBoltEnvelopeAfterToeShopMm,68.2)
 near(r.localControlLengthMm,120)
 near(r.fullClosureLengthMm,3245)
 assert.equal(r.restOfRunFormAndEndSeamsUnproved,true)
 assert.equal(r.materialFixingAndFormPressureAccepted,false)
 const changed=compileLoadedInterface(source,{formThicknessMm:5},base)
 near(changed.closure.shutterTrial.nearestNorthStiffenerAfterToeShopMm,0)
 assert.equal(changed.closure.shutterTrial.localFit,false)
 assert.equal(changed.closure.conditionalClear,false)
 assert.equal(row(changed,'coformed-closure'),'withdrawn-stale')
 assert.equal(row(changed,'profiled-material-return'),'preserved')
})
test('5mm coform is not sufficient for strict 4mm gauge; 4.9 touching rejected',()=>{
 const r=base.closure.gaugeTrial
 near(r.relativeErrorUpperLimitForGaugeMm,4.9)
 near(r.minSignedPassageReserveMm,-.1)
 assert.equal(r.gaugeAtBudgetPass,false)
 const limit=compileLoadedInterface(source,{coformSignedErrorMm:4.9},base)
 near(limit.closure.gaugeTrial.minSignedPassageReserveMm,0)
 assert.equal(limit.closure.strictGaugeAtSpecifiedWorstCase,false)
 const revised=compileLoadedInterface(source,{coformSignedErrorMm:4},base)
 near(revised.closure.coformMinAfterToeMm,4.9)
 near(revised.closure.gaugeTrial.minSignedPassageReserveMm,.9)
 assert.equal(revised.closure.strictGaugeAtSpecifiedWorstCase,true)
 assert.equal(revised.closure.allAsBuiltTolerancesAccepted,false)
 assert.equal(row(revised,'coformed-closure'),'withdrawn-stale')
 assert.equal(row(revised,'cold-side-level-trial'),'preserved')
})
test('finite flange datum shoe and projected gauge explicitly require separate near-face and relative Z measurements',()=>{
 const r=base.closure.gaugeTrial
 assert.deepEqual(r.bladeBox,[7520,8176.5,3695,7600,8180.5,3705])
 assert.deepEqual(r.sweepBox,[7400,8176.5,3695,7600,8180.5,3705])
 near(r.minVerticalAvoidanceMm,15.4)
 const shoe=r.physicalFlangeDatumWitness
 assert.deepEqual(shoe.shoeBox,[7520,8185.4,3674,7600,8189.4,3677])
 near(shoe.flangeExposedHeightNominalMm,9.6)
 near(shoe.verticalAfterMeasuredRelativeZMm,.6)
 assert.equal(shoe.independent50mmCamberCanObscureWitness,true)
 assert.equal(shoe.asBuiltMeasured,false)
 assert.equal(r.asBuiltMeasured,false)
})
test('actual four shaped profiles include flange/web corners and continuous land, not rectangular hole claims',()=>{
 const p=base.material.fittedCollars.profiles
 assert.deepEqual(p.map(q=>q.centreX),[4584,4816,7184,7416])
 for(const x of p){
  assert.deepEqual(x.stockContourXZ,profileContour(x.actualStock,0))
  assert.equal(x.openingContourXZ.length,12)
  near(x.openingBoxXZ[2]-x.openingBoxXZ[0],108)
  near(x.openingBoxXZ[3]-x.openingBoxXZ[1],348)
  near(x.openingAreaMm2,33168)
  near(x.rectangularBoundingAreaMm2,37584)
  near(x.openingPerimeterMm,1008)
  near(x.outerMinusOpeningAreaMm2,10480)
  near(x.flangeLandAfterTwoIndependentLocalSettingsMm,8)
  near(x.minimumFlangeToCeilingMm,5)
  near(x.minimumFlangeToRoofUndersideMm,159.00788796072902)
  assert(x.fit)
  assert.equal(x.actualFireAirVapourWaterSealAccepted,false)
 }
 assert.deepEqual(base.material.fittedCollars.gaps.map(g=>g.adjacentOuterFlangesAfterSettingMm),[102,2238,102])
})
test('split ring has real two halves, own positive swept neighbor clearance, sequential placement only',()=>{
 const profiles=base.material.fittedCollars.profiles
 for(const p of profiles){
  assert.equal(p.splitRing.halves.length,2)
  near(p.splitRing.halfTravelMm,74)
  for(const h of p.splitRing.halves){near(h.areaMm2,5240);assert.equal(h.sequentialNeighborGeometry,true)}
 }
 near(Math.min(...profiles.flatMap(p=>p.splitRing.halves.map(h=>h.minReserveToOtherFittedOuterLandAfterLocalMm))),28)
 near(Math.min(...profiles.flatMap(p=>p.splitRing.halves.map(h=>h.minReserveToOtherMovedSteelAfterLocalMm))),40)
 const [a,b]=profiles
 const ae=a.splitRing.halves.find(h=>h.id==='east').sweepXZ,bw=b.splitRing.halves.find(h=>h.id==='west').sweepXZ
 near(Math.min(ae[2],bw[2])-Math.max(ae[0],bw[0]),44)
 assert.equal(base.material.fittedCollars.assemblyAccessAccepted,false)
})
test('actual prescribed movement sensitivity, land too thin / ceiling touch rejected and previous evidence withdrawn',()=>{
 const v=compileLoadedInterface(source,{motionMm:8},base)
 near(v.material.fittedCollars.profiles[0].minimumFlangeToCeilingMm,0)
 assert.equal(v.material.fittedCollars.finiteComparisonGeometry,false)
 assert.equal(row(v,'profiled-material-return'),'withdrawn-stale')
 assert.equal(row(v,'coformed-closure'),'preserved')
 assert.equal(row(v,'inherited-independent-evidence'),'preserved')
 const wide=compileLoadedInterface(source,{flangeMm:15})
 near(wide.material.fittedCollars.profiles[0].minimumFlangeToCeilingMm,0)
 assert.equal(wide.material.fittedCollars.finiteComparisonGeometry,false)
 const thin=compileLoadedInterface(source,{flangeMm:2})
 near(thin.material.fittedCollars.profiles[0].flangeLandAfterTwoIndependentLocalSettingsMm,0)
 assert.equal(thin.material.fittedCollars.finiteComparisonGeometry,false)
 assert.throws(()=>compileLoadedInterface(source,{motionMm:2}),/Weakened independent setting/)
})
test('actual authored collector lower-chord edit recomputes affected finite interface and withdraws stale receipt',()=>{
 const choice=mastChoice(source.positiveSource.baselineChoice)
 const edited={...choice,roof:{...choice.roof,lowerBottomZMm:choice.roof.lowerBottomZMm-5}}
 const fresh=compileLoadedInterface(source,{},base,edited)
 const before=base.material.fittedCollars.profiles[0],after=fresh.material.fittedCollars.profiles[0]
 near(after.openingBoxXZ[1]-before.openingBoxXZ[1],-5)
 near(after.minimumFlangeToCeilingMm,0)
 assert.equal(fresh.material.fittedCollars.finiteComparisonGeometry,false)
 assert.equal(row(fresh,'profiled-material-return'),'withdrawn-stale')
 for(const stage of ['coformed-closure','cold-side-level-trial','unchanged-haunch-and-renewal-holds','inherited-independent-evidence'])assert.equal(row(fresh,stage),'preserved')
})
test('flat owner route ties to current AVCL only, old lower head and downstand cannot remain unchanged',()=>{
 const r=base.material.route
 near(r.actualRoofEndpointZMm,7268.7591915328285)
 near(r.roofUndersideAtPlaneZMm,7154.007887960729)
 assert.deepEqual(r.trialFlatPolylineQZ,[[550,7268.7591915328285],[550,6620],[429.5,6620],[429.5,6300]])
 assert.deepEqual(r.legacyCollectorBoxQZ,[202.5,6540,462.5,6680])
 assert.deepEqual(r.flatReturnIntersectionLegacyMm,[33,1])
 near(r.legacyRouteReceiverDropMm,37)
 near(r.legacyCollectorBelowFlatFinishMm,10)
 assert.equal(r.flatReturnWithLegacyStockPass,false)
 assert.equal(r.flatReturnClearOfTransformedSteel,true)
 assert.equal(r.legacyCollectorDispositionRequired,true)
 assert.equal(r.mechanicallySupportedFlatReceiverAccepted,false)
 assert.equal(base.material.actualHADMATReentryAccepted,false)
})
test('cold paths remain distinct exits to common gutter; lifted comparison only preserves relative capture',()=>{
 const c=base.cold
 assert.deepEqual(c.oldTipToBackMm,c.candidateTipToBackMm)
 near(c.unchangedGutterTipToBackMm[0]-c.oldTipToBackMm[0],350)
 near(c.unchangedGutterTipToBackMm[1]-c.oldTipToBackMm[1],350)
 assert.deepEqual(c.candidateMaintenanceSweepQ,[-770,-170])
 assert.deepEqual(c.candidateMaintenanceSweepZ,[6930,7230])
 assert.equal(c.independentReceiverRedundancy,false)
 assert.equal(c.actualRWTReentryAccepted,false)
 assert.equal(base.actualPhysicalApproval,false)
})
test('stale upstream source and baseline choice fail authentication, no hold bypass',()=>{
 const bad=readLoadedInterfaceSource()
 bad.upstream.MATedge.bytes=Buffer.concat([bad.upstream.MATedge.bytes,Buffer.from(' ')])
 assert.throws(()=>compileLoadedInterface(bad),/Stale historical MAT upstream source/)
 const altered=readLoadedInterfaceSource()
 altered.positiveSource.collectorSource.native.stock.closures[0].rect[0]+=1
 assert.throws(()=>compileLoadedInterface(altered),/Stale collector source/)
})
test('two-level co-jig finite shoe, riser, arm and signed slider share actual flange and step datum',()=>{
 const j=base.closure.tighterCoJigTarget
 near(j.absoluteSumMm,4)
 near(j.minimumGaugeReserveMm,.9)
 assert.equal(j.stations.length,2)
 for(const v of j.stations){
  assert.deepEqual(v.jawContactSignedYRangeMm,[8168.5,8176.5])
  assert.deepEqual(v.jawExtensionRangeMm,[1,9])
  assert.equal(v.shoeBox[1],8185.4)
  near(v.retractedArmAfterCalibrationMm,.5)
  near(v.riserAfterCalibrationYMm,1.5)
  near(v.upperArmToJoinedMainMm,25)
  for(const c of v.signedJawCorners){near(c.contactJawBox[1],c.actualStepFaceY);assert.equal(c.positiveBeforeContact,true)}
  assert(v.conditionalGeometry)
 }
 assert.equal(j.instrumentCalibrationAndShopCapabilityAccepted,false)
 assert.equal(j.actualAchievementWitnessed,false)
})
test('normal-to-plane movement also binds finite collar transition and member-end overlap',()=>{
 const p=base.material.fittedCollars.profiles[0]
 near(p.nearestThroughPlaneMemberEndMm,96.5)
 near(p.throughPlaneMemberEndReserveMm,72.5)
 near(p.transitionDepthAfterSettingMotionMm,16)
 const travelTouch=compileLoadedInterface(source,{throughPlaneMotionMm:19},base)
 near(travelTouch.material.fittedCollars.profiles[0].transitionDepthAfterSettingMotionMm,0)
 assert.equal(travelTouch.material.fittedCollars.finiteComparisonGeometry,false)
 const memberTouch=compileLoadedInterface(source,{throughPlaneMotionMm:75.5})
 near(memberTouch.material.fittedCollars.profiles[0].throughPlaneMemberEndReserveMm,0)
 assert.equal(memberTouch.material.fittedCollars.finiteComparisonGeometry,false)
 assert.equal(row(travelTouch,'profiled-material-return'),'withdrawn-stale')
 assert.equal(row(travelTouch,'coformed-closure'),'preserved')
 assert.throws(()=>compileLoadedInterface(source,{throughPlaneMotionMm:2}),/Weakened independent setting/)
})
test('co-jig western station fails post-plank independent setting and camber, requiring pre-plank or separate survey',()=>{
 const [west,east]=base.closure.tighterCoJigTarget.stations
 near(west.plankPlanSeparationMm,1);near(west.plankPlanAfterIndependentMm,-19);near(west.plankZAfterIndependentMm,-46)
 assert.equal(west.postPlankFittedApproach,false)
 near(east.plankPlanAfterIndependentMm,6.25)
 assert.equal(base.closure.tighterCoJigTarget.allPostPlankStationsFit,false)
 assert.equal(base.closure.tighterCoJigTarget.requiresBeforePlankOrAlternativeSurvey,true)
})
test('east rail-4 half swept against actual rear divider requires bound wall-top and staging',()=>{
 const hit=base.material.fittedCollars.wallPlanSweeps.find(v=>v.profile==='rail-4'&&v.half==='east'&&v.wall==='rear-divider')
 assert.deepEqual(hit.sweepPlan,[7416,11450,7554,11451])
 near(hit.coreMarginMm,-1.5);near(hit.finishedMarginMm,-28.5)
 assert.equal(hit.wallTopAndStagingAccepted,false)
 assert.equal(base.material.fittedCollars.requiresPreWallOrMeasuredHeadClearance,true)
})
