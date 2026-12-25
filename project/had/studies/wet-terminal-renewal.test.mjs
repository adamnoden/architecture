import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {wetTerminalRenewalSettings as defaults,compareWetTerminalRenewal as compare} from './wet-terminal-renewal.mjs'

const drains=JSON.parse(readFileSync(new URL('./inlet-framed-bay.json',import.meta.url))).drainage
const prior=JSON.parse(readFileSync(new URL('./detached-pavilion-result.json',import.meta.url)))
const walkwayRects=prior.access.walkway.outerBands
const dryRects=prior.utilities.dry.runs.map(r=>r.envelope)
const run=(extra={})=>compare({drains,walkwayRects,dryRects,cargo:prior.wetSettings.cargo,...extra})
const fails=(r,reason)=>assert.ok(r.diagnostics.includes(reason),r.diagnostics.join('; '))

test('bounded 380 mm axis avoids retained foot and foul stack, no grade credit',()=>{
 const r=run(),c=r.crossing
 assert.deepEqual(c.galleryPlan,[12460,700,380,5080])
 assert.equal(Math.min(...c.stageFootMargins),10)
 assert.equal(c.foulStackPlanGap,10)
 assert.equal(c.nominalPlanClear,true)
 assert.equal(c.opposedObstacleSettingTrial.clears,false)
 assert.equal(c.opposedObstacleSettingTrial.foulStackGapAfterSetting,0)
 assert.equal(Math.min(...c.opposedObstacleSettingTrial.stageFootMarginsAfterSetting),0)
 assert.equal(c.oldWideGalleryFoulGap,-90)
 assert.equal(c.shellAdverseFoulGap,0)
 assert.equal(Math.min(...c.shellAdverseFootMargins),0)
 assert.equal(c.section.movingEffectiveWidth,210)
 assert.equal(c.section.channelDriftReserve,10)
 assert.equal(c.section.gallerySideReserve,35)
 assert.equal(c.section.galleryFloorRelativeZ,-586)
 assert.deepEqual(c.section.rows.map(x=>[x.id,x.relativePipeCentreZ]),
 [['heating-flow',-330],['dhw-hot',-110],['dhw-return',110],['heating-return',330]])
 assert.equal(c.roofPenetrations.galleryEffectiveRoofLocalTop,554)
 assert.deepEqual(c.roofPenetrations.riserPlans.filter(r=>r.piercesOrOverlapsRoof).map(r=>r.id),['dhw-return','heating-return'])
 assert.equal(c.roofPenetrations.closedContainmentQualified,false)
 assert.equal(c.actualCrossingQualified,false)
 assert.equal(c.actualVerticalClearance,null)
 assert.equal(r.declaredCaptureProved,true)
 assert.equal(r.completeRouteProved,false)
 assert.equal(r.operationalPermission,false)
})

test('positive capture with bounded engagement, play, separate rails and adverse loss',()=>{
 const r=run()
 assert.equal(r.capture.lowerEngagement,10)
 assert.equal(r.capture.upperEngagement,10)
 assert.equal(r.capture.minimumVerticalPlay,6)
 assert.equal(r.renewal.minimumSupported,6)
 assert.equal(r.renewal.overlapToRest,50)
 assert.equal(r.renewal.overlapToFixed,25)
 assert.equal(r.renewal.declaredContinuousBearing,true)
 assert.equal(r.renewal.turnSeparation,22)
 assert.equal(r.renewal.turnSeparationAfterSetting,2)
 assert.equal(Math.min(...r.renewal.restToWalkAfterSetting),3)
 assert.equal(r.renewal.restBody,10)
 assert.equal(r.renewal.actualCapAndAxialToolEnvelope,null)
 assert.equal(r.capture.actualLoadAndCaptureRating,null)
 const noBridge=run({support:{segments:defaults.support.segments.filter(s=>s.kind!=='removable-bridge')}})
 fails(noBridge,'interrupted-rail-bearing')
 assert.ok(noBridge.renewal.minimumSupported<6)
 assert.equal(noBridge.declaredCaptureProved,false)
 for(const support of [{installedAxialStop:false},{restAxialStop:false},{stationaryTailCapture:false},{stationaryOtherLegSupports:false},{continuousPositiveAxialDrive:false},{bridgeInstalledAfterElbowRemoval:false}]){
  const x=run({support});fails(x,'missing-positive-retention');assert.equal(x.declaredCaptureProved,false)
 }
 fails(run({carrier:{lipInner:95}}),'capture-section-contact')
 fails(run({carrier:{width:620}}),'gallery-section-fit')
})

test('all individual spools have own joints, six bearing shoes and first-rest strokes',()=>{
 const r=run(),p=r.renewal.perLeg
 assert.deepEqual(p.map(x=>[x.id,x.northY,x.length,x.draw,x.shoeOffsets.at(-1)]),[
 ['heating-flow',5780,5080,5412,4830],['dhw-hot',5780,5080,5412,4830],
 ['dhw-return',5730,5030,5362,4780],['heating-return',5550,4850,5182,4600]])
 assert.ok(p.every(x=>x.declaredBearing&&x.minimumSupported===6&&x.shoePitch===1000&&x.endOverhang===250))
 assert.ok(p.every(x=>x.restField[1]+x.restField[3]===368))
 const bad=run({support:{jointsY:[700,4000,5550,5730,5780]}})
 fails(bad,'inaccessible-joint');assert.equal(bad.declaredCaptureProved,false)
 const missing=run({support:{jointsY:[700,5730,5780]}})
 fails(missing,'interrupted-individual-leg-bearing')
 const contact=run({firstRest:[12350,-4680,600,5080]})
 fails(contact,'south-first-rest-contact')
 fails(run({walkwayRects:[[4250,-6000,10450,1500]]}),'south-rest-dry-contact')
})

test('south elbow part, captured side shift and disjoint vertical lift trial',()=>{
 const r=run(),e=r.crossing.southTurn
 assert.deepEqual(e.feeder,[[14500,600],[12850,600]])
 assert.deepEqual(e.arcPlan[0],[12750,600])
 assert.deepEqual(e.arcPlan.at(-1),[12650,700])
 assert.deepEqual(e.installedPlan,[12545,495,305,205])
 assert.deepEqual(e.liftPlan,[12215,420,305,205])
 assert.equal(e.elbowChamberReserve,15)
 assert.equal(e.liftSiblingGap,25)
 assert.equal(e.horizontalRowGap,10)
 assert.equal(e.collarChamberReserve,10)
 assert.equal(e.capToDraw,45)
 assert.equal(e.actualLoadedOperationProved,false)
 assert.equal(e.tieShiftY,-100)
 assert.equal(e.actualPavilionWallFitting,null)
 assert.equal(e.interference.feeder.cargoMargin,410)
 assert.equal(e.interference.rest.cargoMargin,1550)
 assert.equal(e.feederWalkDryCargoClear,true)
 fails(run({cargo:[14000,500,1000,500]}),'south-elbow-walk-dry-cargo-contact')
 for(const override of [{southTurn:{removedBeforeDraw:false}},{southTurn:{sideTravel:0.1}},{southTurn:{eastTailCapProjection:100}},{southTurn:{feederY:700}},{turn:[12350,400,600,600]}]){
  const x=run(override);fails(x,'south-elbow-retention-or-removal');assert.equal(x.declaredCaptureProved,false)
 }
})

test('known plan contacts and widened shell cannot pass by omission',()=>{
 const old=run({wetPath:[[12600,700],[12600,5780]],gallery:{clearWidth:400}})
 fails(old,'gallery-foul-stack-contact');assert.equal(old.crossing.foulStackPlanGap,-90)
 const shell=run({gallery:{shellEach:40}})
 fails(shell,'gallery-stage-foot-contact');fails(shell,'gallery-foul-stack-contact')
 assert.equal(shell.declaredCaptureProved,false)
})

test('framed ordinary, relief and spill each have separate conservative section bounds',()=>{
 const r=run(),d=r.crossing.drains
 assert.deepEqual(d.map(x=>x.id),['ordinary','blocked-primary relief','independent-spill'])
 assert.ok(Math.abs(d[0].requiredGalleryTopAtMost-26.59756277073714)<1e-9)
 assert.ok(Math.abs(d[1].requiredGalleryTopAtMost-88.04730648027538)<1e-9)
 assert.deepEqual(d[2].retainedZ,[270.11,414.61])
 assert.equal(d[2].requiredGalleryTopAtMost,235.11)
 assert.equal(d[2].requiredGalleryBottomAtLeast,449.61)
 assert.ok(d.every(x=>x.actualSeparation===null&&x.freeGap===25&&x.retainedSetting===10))
})

test('riser bodies are clear; neither ordinary north stance nor controlled dock alone proves access',()=>{
 const r=run(),t=r.terminal
 assert.equal(t.terminalBodiesClear,true)
 assert.equal(t.siblingGap,26)
 assert.ok(t.oldMastFoulGap<0)
 assert.ok(t.dryOperator.foulDistanceUpperBound<300)
 assert.equal(t.exclusiveDock.stanceReserve,10)
 assert.equal(t.exclusiveDock.bestReachShortfall,138)
 assert.equal(t.exclusiveDock.extensionWouldMeetFoulY,true)
 assert.equal(t.exclusiveDock.simultaneousCargo,false)
 fails(r,'north-pocket-no-ordinary-dry-operator')
 fails(r,'exclusive-dock-reach-incomplete')
 assert.equal(t.terminalFittedAndRenewable,false)
})

test('independent receiving role controls do not create real destination or performance evidence',()=>{
 const blocked=run({receiving:{primaryBlocked:true}})
 assert.equal(blocked.receiving.primaryAvailable,false)
 assert.equal(blocked.receiving.blockedPrimaryReliefStillAvailable,true)
 assert.equal(blocked.receiving.actualReceivingQualified,false)
 assert.equal(blocked.receiving.physicalSeparationProved,false)
 for(const [receiving,reason] of [
 [{primaryDownstream:defaults.receiving.reliefDownstream},'receiving-common-destination'],
 [{dryReceiver:defaults.receiving.spillDownstream},'receiving-common-destination'],
 [{primaryBlocked:true,reliefBlocked:true},'receiving-blocked-or-submerged'],
 [{primaryBlocked:true,reliefBlocked:true,spillBlocked:true},'receiving-blocked-or-submerged'],
 [{primarySubmerged:true,reliefSubmerged:true},'receiving-blocked-or-submerged'],
 [{commonBlockage:true},'receiving-blocked-or-submerged'],
 [{spillSubmerged:true},'receiving-emergency-spill-unavailable'],
 [{clearAccessOutsideWet:false},'receiving-warning-or-dry-access-fails'],
 [{spillEntersDry:true},'receiving-warning-or-dry-access-fails']]){
  const x=run({receiving});fails(x,reason);assert.equal(x.receiving.conditionalReceivingTopology,false)
 }
 assert.throws(()=>run({sourceActual:{grade:0}}),/Actual site evidence cannot be invented/)
})
