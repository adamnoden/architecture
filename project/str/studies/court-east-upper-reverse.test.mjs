import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import test from 'node:test'
import {readUpperReverseSource,compileUpperReverse,upperFacePressure} from './court-east-upper-reverse.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const source=readUpperReverseSource(),input=read('court-east-upper-reverse-inputs.json')
const base=compileUpperReverse(source,input),c=base.checks.capture,a=base.checks.assembly
const near=(x,y,t=1e-6)=>assert.ok(Math.abs(x-y)<t,`${x} differs from ${y}`)
function edit(fn){const q=structuredClone(input);fn(q);return compileUpperReverse(source,q,base)}
test('source-fed reversible collar: exact opposite faces, finite shop fit and actual clearance stack',()=>{
 assert.equal(c.positiveBothSignsGeometry,true)
 assert.deepEqual(c.gapRangeMm,[.25,.75])
 near(c.collarAssemblyMarginMm,.42979513616161924)
 near(c.collarAndGrooveToBoreRoofWorstMarginMm,1.1)
 near(c.collectorReserveAfter50AndMaximumReverseTravelMm,11.4)
 near(c.maximumKeyYawDeg,4.710290291298227)
 near(c.apertureAfterOpposingSettingMm,4.278810531751333)
 near(c.nominalBottomBearingMm2,1980);near(c.minimumBottomBearingBoundMm2,1725.8494640263216)
 assert.equal(c.keyRemainsThroughArmAfterFullAxialTakeUp,true)
 assert.equal(c.actualWeldEffectiveThroatFusionAndResistanceAccepted,false)
 assert.equal(c.directions.Tpositive.firstFaceZMm,source.arm[5])
 assert.equal(c.directions.Tnegative.firstFaceZMm,source.arm[2])
 assert.equal(c.weldOrBearingResistanceAccepted,false)
})
test('independent adverse arm positioning and wrong erection order are still rejected',()=>{
 assert.equal(a.localVerticalModuleDropConditional,true)
 assert.equal(a.independentArmP1Fit,false)
 near(a.afterIndependentOpposing20Mm,-5)
 near(a.afterPairedSetoutMm,5)
 near(a.bodySlideAcrossAdverseTroughMarginMm,-30.4)
 assert.equal(a.dropP1OverPreinstalledArmRejected,true)
 assert.equal(a.horizontalCleatSlideRejected,true)
 assert.deepEqual(a.p1BearingReservations.map(b=>[b.supportId,b.afterPositionLossMm]),[['loggia-east-weather',75],['service-spine-wall',75]])
 assert.equal(a.fullUCWestEndErectionAndTemporaryWorksAccepted,false)
 assert.equal(edit(q=>q.pairedArmToP1SetoutMaxMm=20).checks.assembly.localVerticalModuleDropConditional,false)
 assert.ok(a.retainedFirstFix.additionalIndependentSettingAndKeyOffsetReserveMm>0)
 assert.equal(a.retainedFirstFix.upperFlangeSeatedByTemporaryToolBeforeCollectorRequired,true)
 assert.ok(a.retainedFirstFix.shaftToolReserveAfterOpposingMm<0)
})
test('no collar, interrupted seam, undersized pilot, excessive clocking or flange clash each defeats reverse geometry',()=>{
 const rejected=[
  edit(q=>q.collar.enabled=false),
  edit(q=>q.collar.closedSeam=false),
  edit(q=>q.collar.holeSquareMm=32),
  edit(q=>q.collar.clockingToleranceDeg=4),
  edit(q=>q.collar.squareMm=72),
  edit(q=>q.collar.depthMm=9),
  edit(q=>q.collar.axialGapMm=.1)]
 for(const r of rejected){assert.equal(r.checks.capture.positiveTensionGeometry,true);assert.equal(r.checks.capture.positiveBothSignsGeometry,false)}
 assert.equal(rejected[0].checks.capture.nominalBottomBearingMm2,0)
 assert.equal(rejected[1].checks.capture.positiveWeldTopology,false)
 assert.ok(rejected[4].checks.capture.apertureAfterOpposingSettingMm<0)
})
test('exact net-face axial pressure compared, gross full face rejected under adverse moment; partial south bed untouched',()=>{
 const {contact}=base.checks
 for(const p of [contact.top,contact.bottom,...contact.cornerPlay.flatMap(p=>[p.top,p.bottom])]){
  assert.equal(p.fullFaceCompressionComparison,true)
  assert.ok(p.minimumMPa>0)
  assert.ok(p.forceAndMomentResidual.every(r=>Math.abs(r)<1e-9))
 }
 near(contact.top.minimumMPa,1000/1980)
 const momentProbe=upperFacePressure(contact.nominal.bottomCells,source.axis,1,[.02,0])
 assert.equal(momentProbe.fullFaceCompressionComparison,false)
 assert.equal(momentProbe.partialContactRequired,true)
 assert.equal(contact.addedCoupleRejectsGrossFullContact.resultantOutsideEnvelope,true)
 assert.deepEqual(contact.joinedSouthPartialRetained,source.stemPartial)
 assert.equal(contact.joinedSouthPartialRetained.actualResistanceAccepted,false)
 assert.equal(base.checks.movement.grossUnrestrainedComparison.compressionResistanceAccepted,false)
})
test('authored gap/stock edits withdraw only affected receipts; source missing throws and lower evidence retained',()=>{
 const moved=edit(q=>q.collar.axialGapMm=.75)
 assert.deepEqual(moved.checks.capture.gapRangeMm,[.5,1])
 assert.ok(moved.checks.capture.collectorReserveAfter50AndMaximumReverseTravelMm<c.collectorReserveAfter50AndMaximumReverseTravelMm)
 const dispositions=Object.fromEntries(moved.previousEvidence.map(x=>[x.stage,x.disposition]))
 assert.deepEqual(dispositions,{capture:'withdrawn-stale',contact:'preserved',assembly:'withdrawn-stale',movement:'withdrawn-stale',unchanged:'preserved'})
 const wider=edit(q=>q.collar.squareMm=58)
 assert.ok(wider.checks.contact.nominal.bottomAreaMm2>base.checks.contact.nominal.bottomAreaMm2)
 assert.equal(wider.previousEvidence.find(x=>x.stage==='contact').disposition,'withdrawn-stale')
 assert.equal(wider.previousEvidence.find(x=>x.stage==='unchanged').disposition,'preserved')
 assert.throws(()=>compileUpperReverse({...source,oldCapture:null},input))
 assert.equal(base.structuralAdequacyAccepted,false)
 assert.equal(base.constructionReadiness,false)
})
test('tracked source replay and dimensioned section regenerate exactly',()=>{
 assert.deepEqual(base,read('court-east-upper-reverse-replay.json'))
 for(const f of ['court-east-upper-reverse.mjs','court-east-upper-reverse-section.mjs']){
  const r=spawnSync(process.execPath,[fileURLToPath(new URL(f,import.meta.url)),'--check'],{encoding:'utf8'})
  assert.equal(r.status,0,r.stderr)
 }
})
