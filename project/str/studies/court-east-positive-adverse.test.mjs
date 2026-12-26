import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tsImport} from 'tsx/esm/api'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.ts'
const {compileNativeAccess}=await tsImport('./court-east-positive-native.ts',import.meta.url)

const readNative=()=>JSON.parse(readFileSync(new URL('court-east-positive-native-source.json',import.meta.url),'utf8'))
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<t,`${a} is not ${b} to ${t}`)
const stock=(s,x0,x1,id)=>({id,box:[x0,8500,s.stock.zMm[0],x1,8520,s.stock.zMm[1]],settingMm:20})
const rebind=s=>{const {identity,...body}=s;return {...body,identity:digest(body)}}

// Independently reconstruct the narrower perpendicular return corridor using
// both precast and native closure stock. A bare aperture is not a developed
// connector, bearing or a licence to drill/cut a unit or joint.
test('actual east return is bounded by the closure as well as planks; edge-touch is not positive reserve',()=>{
  const s=readNative(),west=s.stock.units.find(p=>p.id==='over-loggia/P1'),east=s.stock.closures.find(c=>c.id==='closure-38')
  assert.equal(east.kind,'grouted-unit-joint')
  const free=east.rect[0]-west.rect[2],x=(east.rect[0]+west.rect[2])/2
  assert.equal(free,63.75);assert.equal(x,7590.625)
  const usable=free-40
  const input=[stock(s,x-10,x+10,'bare20'),stock(s,x-usable/2,x+usable/2,'exact-touch'),stock(s,x-12,x+12,'bare24')]
  const r=compileNativeAccess(s,input)
  assert.equal(r.checks[0].allStockClear,true)
  for (const c of r.checks.slice(1)) { assert.equal(c.allStockClear,false);assert.deepEqual(c.planks.map(p=>p.id),['over-loggia/P1']);assert.deepEqual(c.closures.map(p=>p.id),['closure-38']) }
  near(r.checks[1].closures[0].signedPlanMarginMm,0)
  near(r.checks[2].closures[0].signedPlanMarginMm,-0.125)
  near(r.checks[2].planks[0].signedPlanMarginMm,-0.125)
  assert.equal(r.physicalAdmission,false);assert.equal(r.capacityAccepted,false)
})

test('changed exact-stock test fixture withdraws access evidence, preserves unrelated native portal/arch/level evidence, rejects stale bytes',()=>{
  const s=readNative(),west=s.stock.units.find(p=>p.id==='over-loggia/P1'),east=s.stock.closures.find(c=>c.id==='closure-38')
  const x=(east.rect[0]+west.rect[2])/2,request=[stock(s,x-10,x+10,'bare20')]
  const before=compileNativeAccess(s,request),mutated=structuredClone(s)
  mutated.stock.closures.find(c=>c.id===east.id).rect[0]-=2
  assert.throws(()=>compileNativeAccess(mutated,request),/Stale native stock identity/)
  // This is a deliberately changed isolated extracted geometry fixture; the
  // separate native layout-edit test must regenerate native geometry itself.
  const changed=compileNativeAccess(rebind(mutated),request,before.receipts)
  assert.equal(before.checks[0].allStockClear,true)
  assert.equal(changed.checks[0].plankStockClear,true)
  assert.equal(changed.checks[0].closureStockClear,false)
  near(changed.checks[0].closures[0].signedPlanMarginMm,-0.125)
  assert.deepEqual(changed.previousEvidence,[
    {stage:'floorAccess',state:'withdrawn'},
    {stage:'portalSeat',state:'retained'},
    {stage:'archAndRoof',state:'retained'},
    {stage:'ownerLevels',state:'retained'},
  ])
  assert.throws(()=>compileNativeAccess(s,[{...request[0],settingMm:19.999}]),/weakened/)
  assert.throws(()=>compileNativeAccess(s,[request[0],request[0]]),/distinct/)
})

// Independent continuous annular projection, not a collection of sampled
// opening corners. Vertical profile coordinates remain separate: the old HAD
// opening rise is dimensionally valid independent of historical floor datum.
const leftExtrados=o=>{
  const h=o.width/2,r=o.head-o.spring,R=(h*h+r*r)/(2*r)
  assert.ok(r>0&&R>=h)
  return o.centre-(R+o.radialRingTrial)*h/R
}
test('court-west arch is the actual minimum station bound and a small opening edit withdraws its separate receipt',()=>{
  const s=readNative(),o=s.geometry.arches.find(a=>a.id==='court-north-0'),p=s.geometry.seats.find(q=>q.id==='portal-court/west')
  const supportX=p.steelContact[0],safeStation=leftExtrados(o)-16-20
  near(safeStation-supportX,46.79411764705856)
  assert.ok(safeStation<supportX+70,'full original 140 plate cannot simply move inward')
  const request=[stock(s,7580.625,7600.625,'unrelated-east-aperture')],before=compileNativeAccess(s,request)
  const changed=structuredClone(s);changed.geometry.arches.find(a=>a.id===o.id).width+=10
  const changedArch=changed.geometry.arches.find(a=>a.id===o.id)
  assert.throws(()=>compileNativeAccess(changed,request),/Stale native stock identity/)
  const trialMastX=supportX+44 // geometric comparator, not adopted collector
  near(leftExtrados(o)-(trialMastX+16+20),2.79411764705856)
  near(leftExtrados(changedArch)-(trialMastX+16+20),-1.312404898195382)
  const after=compileNativeAccess(rebind(changed),request,before.receipts)
  assert.deepEqual(after.checks,before.checks)
  assert.deepEqual(after.previousEvidence,[
    {stage:'floorAccess',state:'retained'},
    {stage:'portalSeat',state:'retained'},
    {stage:'archAndRoof',state:'withdrawn'},
    {stage:'ownerLevels',state:'retained'},
  ])
})

import {readRailHostSource,compileRailHost,hostTrial} from './court-east-positive-rail-host.mjs'

test('a cast-in rod must have a positive square head shoulder, and contact strips must be ordered with actual edge reserve',()=>{
  const s=readRailHostSource(),before=compileRailHost(s)
  assert.equal(before.geometricHostComparison,true)
  assert.equal(before.geometry.stripPlanReserveMm,1)
  const bad1=compileRailHost(s,{...hostTrial,headSquare:8},before.receipts)
  assert.equal(bad1.geometricHostComparison,false)
  assert.ok(bad1.geometry.headAnnulusMm2<0)
  const bad2=compileRailHost(s,{...hostTrial,headSquare:hostTrial.rodDiameter},before.receipts)
  assert.equal(bad2.geometricHostComparison,false)
  assert.ok(bad2.geometry.headLigamentReserveMm<0)
  assert.throws(()=>compileRailHost(s,{...hostTrial,contactStripInsetY:[39,32]}),/Malformed\/weakened/)
  assert.throws(()=>compileRailHost(s,{...hostTrial,rodPitchXY:[50,40,1]}),/Malformed\/weakened/)
  for(const b of [bad1,bad2]){
    assert.equal(b.previousEvidence.find(x=>x.stage==='host').state,'withdrawn')
    assert.equal(b.previousEvidence.find(x=>x.stage==='unrelatedG120Collar').state,'retained')
    assert.equal(b.previousEvidence.find(x=>x.stage==='unrelatedNativeGravity').state,'retained')
  }
})

test('signed rail action is partitioned once at actual rail station, retaining shifted-head eccentricity and unqualified site restraint',()=>{
  const s=readRailHostSource(),r=compileRailHost(s),p36=s.grid.heads.find(h=>h.id==='P36').xy,p37=s.restraint.candidate.receiver.headCentreXYMm
  const fraction=(r.railAt[1]-p36[1])/(p37[1]-p36[1])
  assert.equal(r.signed.length,4)
  assert.equal(r.contactChecks.length,2)
  for(const c of r.signed){
    const f=c.railDownKn
    near(c.p36DirectProjectionKn,(1-fraction)*f)
    near(c.p37ProjectionKn,fraction*f)
    near(c.p36DirectProjectionKn+c.p37ProjectionKn,f)
    // Moment about rail X station; P37 has moved in X relative to the rail.
    const projectedMomentY=(p36[0]-r.railAt[0])*c.p36DirectProjectionKn/1000+(p37[0]-r.railAt[0])*c.p37ProjectionKn/1000
    near(c.unresolvedLocalGirderMomentKnm[1],-projectedMomentY)
    for(const z of [c.unresolvedLocalGirderMomentKnm[0],c.unresolvedLocalGirderMomentKnm[2],...c.partitionForceResidualKn,...c.partitionMomentResidualKnm])near(z,0)
    assert.equal(c.p36UpliftUnqualified,f<0)
    assert.equal(c.physicalClosureAccepted,false)
  }
  for(const prefix of ['unit-normal-pressure','unit-normal-suction']){
    const a=r.signed.find(c=>c.caseId.startsWith(prefix)&&c.railDownKn===1),b=r.signed.find(c=>c.caseId.startsWith(prefix)&&c.railDownKn===-1)
    // Only the relocated P37 route enters the separate three-head lower solver;
    // P36 is accounted separately. The total signed difference is 2 units.
    const diff=a.lowerProjection.reduce((n,q)=>n+q.downKn,0)-b.lowerProjection.reduce((n,q)=>n+q.downKn,0)
    near(diff,2*fraction)
    near(diff+a.p36DirectProjectionKn-b.p36DirectProjectionKn,2)
  }
  assert.equal(r.actualAnchorDevelopmentAccepted,false)
  assert.equal(r.foundationResistanceAccepted,false)
  assert.equal(r.structuralAdequacyAccepted,false)
})

import {readCollectorSource,collectorSourceIdentity,rebindCollectorNative,compareCollector} from './court-east-collector.mjs'
const collectorChoice=()=>JSON.parse(readFileSync(new URL('court-east-collector-inputs.json',import.meta.url),'utf8'))
test('collector rejects rehashed outer choice with stale nested native arch; refreshed fixture withdraws geometry and signed actions',()=>{
  const s=readCollectorSource(),c=collectorChoice(),b=compareCollector(s,c)
  const baseMast=b.masts.find(m=>m.id==='portal-court/west')
  assert.equal(b.checks.conditionalPositiveSteelGeometry,true)
  assert.equal(b.checks.geometryPassed,false,'actual CE closure requires explicitly held co-form')
  assert.equal(b.checks.materialReentryAccepted,false)
  const stale=structuredClone(s)
  stale.native.geometry.arches.find(o=>o.id==='court-north-0').width+=12
  assert.throws(()=>compareCollector(stale,{...c,sourceIdentity:collectorSourceIdentity(stale)}),/Stale nested native stock identity/)
  const changed=rebindCollectorNative(s,rebind(stale.native)),a=compareCollector(changed,{...c,sourceIdentity:collectorSourceIdentity(changed)},b.receipts)
  const altMast=a.masts.find(m=>m.id===baseMast.id)
  const opening=changed.native.geometry.arches.find(o=>o.id==='court-north-0')
  near(altMast.seatChecks.minArchMm,leftExtrados(opening)-(altMast.mast[3]+c.settingMm))
  assert.ok(altMast.seatChecks.minArchMm<0)
  assert.ok(altMast.seatChecks.archAfterSeparateMotionMm<altMast.seatChecks.minArchMm)
  assert.equal(a.checks.conditionalPositiveSteelGeometry,false)
  assert.equal(a.actions.held,true)
  assert.equal(a.receipts.inheritedGravity,null)
  assert.deepEqual(a.previousEvidence,[
    {stage:'plateStock',state:'retained'}, {stage:'archAndRoof',state:'withdrawn'},
    {stage:'mastSeat',state:'withdrawn'}, {stage:'materialReentry',state:'retained'},
    {stage:'simultaneous',state:'withdrawn'}, {stage:'inheritedGravity',state:'withdrawn'},
    {stage:'inheritedUnrelated',state:'retained'},
  ])
  assert.equal(a.physicalAcceptance,false)
})

test('host rods require full flush plate engagement and actual continuous shop/post seams',()=>{
  const s=readRailHostSource(),b=compileRailHost(s),f=b.geometry.fabrication
  assert.equal(f.rodEngagementMm,hostTrial.plateBox[5]-hostTrial.plateBox[2])
  assert.equal(f.throughPlateAndSeam,true)
  assert.equal(f.grooveLigamentReserveMm,3)
  assert.equal(f.grooveEdgeReserveMm,6)
  assert.equal(f.actualWeldQualityAndEffectiveThroatAccepted,false)
  for(const m of [{rodBottomZ:hostTrial.plateBox[2]+1},{rodBottomZ:hostTrial.plateBox[2]-1},{continuousShopGroove:false},{continuousPostSeam:false},{grooveDepth:hostTrial.plateBox[5]-hostTrial.plateBox[2]},{grooveMouthDiameter:hostTrial.holeDiameter}]){
    const a=compileRailHost(s,{...hostTrial,...m},b.receipts)
    assert.equal(a.geometricHostComparison,false,JSON.stringify(m))
    assert.equal(a.previousEvidence.find(e=>e.stage==='host').state,'withdrawn')
    assert.equal(a.previousEvidence.find(e=>e.stage==='unrelatedG120Collar').state,'retained')
  }
  assert.throws(()=>compileRailHost(s,{...hostTrial,postSquare:hostTrial.postSquare-1}),/Changed rail datum/)
})

test('collector rejects impossible closed stock or an oversized web before assigning positive added mass',()=>{
  const s=readCollectorSource(),c=collectorChoice()
  for(const p of [{lowerWallMm:100},{headerWallMm:100},{lowerWidthMm:5}])
    assert.throws(()=>compareCollector(s,{...c,roof:{...c.roof,...p}}),/Invalid closed roof chord or header section/)
  assert.throws(()=>compareCollector(s,{...c,roof:{...c.roof,webThicknessMm:200}}),/Web does not fit both positive chord faces/)
  const b=compareCollector(s,c)
  assert.ok(b.roof.members.every(m=>m.areaMm2>0&&m.addedKg>=0))
  assert.ok(b.actions.cases.every(x=>x.addedSteelKn>0))
})

import {readRailRenewalSources,compileRailRenewal,trial as renewalTrial} from './court-east-rail-renewal.mjs'
import {captured} from './court-east-haunch-reentry.mjs'

test('renewal rejects omitted preconditions, impossible rail sleeve and slot fit, spacer intrusion and oversize captive lock pin',()=>{
  const s=readRailRenewalSources(),b=compileRailRenewal(s)
  assert.equal(b.comparisonGeometryPass,true)
  const c=renewalTrial
  for(const m of [
    {preconditions:{}},
    {pin:{...c.pin,sideSpacerMm:20}},
    {pin:{...c.pin,slotHeightMm:12}},
    {pin:{...c.pin,sleeveOuterMm:14}},
    {seat:{...c.seat,lockPinMm:30}},
  ]){
    const a=compileRailRenewal(s,{...c,...m},b)
    assert.equal(a.comparisonGeometryPass,false,JSON.stringify(m))
    assert.equal(a.previousEvidence.find(r=>r.stage==='unrelated-haunch-source').disposition,'preserved')
  }
  assert.equal(b.pin.downGapMm,0)
  assert.equal(b.pin.cheekDownGapMm,0)
  assert.ok(b.pin.retainerShoulderReserveMm>0)
  assert.equal(b.ops.measuredPinContact,false,'comparison does not turn nominal zero gaps into verified rail support')
  assert.equal(b.physicalRenewalAccepted,false)
})

test('renewal refuses changed authenticated water stock; fitted tool edit withdraws access without changing retained bearing or unrelated haunch',()=>{
  const s=readRailRenewalSources(),b=compileRailRenewal(s),w=JSON.parse(s.water.bytes)
  const opening=w.renewal.courtIntakeOperatorPlatform,rad=w.renewal.joint.bodyRadius
  const yMin=opening[1]+rad,yMax=opening[1]+opening[3]-rad,x=opening[0]+rad
  for(const worker of b.transport.workers){
    assert.equal(worker.centre[0],x)
    assert.ok(worker.centre[1]>=yMin&&worker.centre[1]<=yMax)
    assert.ok(worker.centre[0]+rad<b.head.girderPlan[0])
    assert.ok(worker.handUpperMm<=w.renewal.joint.handReach)
  }
  const c=renewalTrial,a=compileRailRenewal(s,{...c,tool:{...c.tool,headRadiusMm:c.tool.headRadiusMm+21}},b)
  near(a.transport.upperReserveMm,-1)
  assert.equal(a.geometryChecks.access,false)
  assert.equal(a.geometryChecks.independentPin,true)
  assert.deepEqual(a.previousEvidence,[
    {stage:'retained-head',disposition:'preserved'},
    {stage:'retained-pin',disposition:'preserved'},
    {stage:'withdrawable-seat',disposition:'preserved'},
    {stage:'fitted-renewal',disposition:'withdrawn-stale'},
    {stage:'release-sequence',disposition:'withdrawn-stale'},
    {stage:'unrelated-haunch-source',disposition:'preserved'},
  ])
  w.renewal.courtIntakeWellFloorZ+=1
  assert.throws(()=>compileRailRenewal({...s,water:{...s.water,bytes:Buffer.from(JSON.stringify(w))}}),/Tampered source water/)
  assert.throws(()=>compileRailRenewal({...s,water:captured(JSON.stringify(w))}),/Stale source binding water/)
})

test('renewal rejects impossible finite tool, mechanical head, pin, and seat stock',()=>{
  const s=readRailRenewalSources(),b=compileRailRenewal(s),c=renewalTrial
  const patches=[
    ['tool',{tubeWallMm:-2}],['tool',{assumedSteelDensityKgM3:-1}],['tool',{toolShopRelativeMm:-1}],
    ['tool',{horizontalOverlapMm:-100}],['tool',{verticalOverlapMm:-100}],['tool',{jawRetainingPinMm:0}],
    ['tool',{liftLineDiameterMm:0}],['tool',{pulleyOuterDiameterMm:0}],
    ['head',{anchorDiameterMm:0}],['head',{anchorPositiveHeadXYDepthMm:[0,30,10]}],['head',{flushWeldMouthMm:0}],
    ['pin',{cheekThicknessMm:0}],['pin',{retainerDepthMm:0}],['pin',{sideSpacerMm:-1}],
    ['seat',{guideSideThicknessMm:0}],['seat',{lockPinMm:0}],['seat',{engagementMm:0}],['seat',{guideLipHeightMm:0}],
  ]
  for(const [part,patch] of patches){
    assert.throws(()=>compileRailRenewal(s,{...c,[part]:{...c[part],...patch}},b),/invalid|malformed|weakened|finite|positive/i,`${part}: ${JSON.stringify(patch)}`)
  }
  assert.ok(b.toolStock.representedStockMassKg>0)
  assert.equal(b.toolStock.fullActualToolMassAndHandEffortBound,false)
})

import {sameRenewalHead} from './court-east-positive-rail-host.mjs'
test('host signed mechanism and independent renewal use identical finite plate, four headed rods, and permanent drop interface',()=>{
  const s=readRailHostSource(),h=compileRailHost(s),rs=readRailRenewalSources(),r=compileRailRenewal(rs)
  assert.deepEqual(h.geometry.plateBox,r.head.plateBox)
  assert.deepEqual(h.geometry.girderBox,[...r.head.girderPlan.slice(0,2),r.head.girderZ[0],...r.head.girderPlan.slice(2),r.head.girderZ[1]])
  assert.equal(h.geometry.rods.length,4);assert.equal(r.head.rods.length,4)
  for(const a of h.geometry.rods){
    const b=r.head.rods.find(b=>b.axisXYMm.every((v,i)=>v===a.axis[i]))
    assert.ok(b,`missing renewal rod ${a.axis}`)
    assert.equal(b.diameterMm,h.candidate.rodDiameter)
    assert.deepEqual(b.rodZMm,[a.rod[2],a.rod[5]])
    assert.deepEqual(b.positiveHeadBox,a.head)
  }
  assert.equal(h.candidate.holeDiameter,r.candidate.head.anchorHoleDiameterMm)
  assert.equal(h.geometry.fabrication.grooveMouthDiameterMm,r.head.flushGrooveWeldMouthMm)
  assert.equal(h.geometry.fabrication.grooveDepthMm,r.head.flushGrooveWeldDepthMm)
  const [X,Y]=h.candidate.centre,k=h.candidate.postSquare/2
  assert.deepEqual(r.head.retainedDropPlan,[X-k,Y-k,X+k,Y+k])
  assert.deepEqual(r.fork.retainedDropBox.slice(0,2),[X-k,Y-k])
  assert.deepEqual(r.fork.retainedDropBox.slice(3,5),[X+k,Y+k])
  assert.equal(r.fork.retainedDropBox[5],h.geometry.plateBox[2])
  assert.equal(h.renewalHeadMatches,true)
  assert.equal(h.geometricHostComparison,true)
  assert.equal(r.comparisonGeometryPass,true)
  assert.equal(sameRenewalHead(h.candidate,h.geometry.rods,r.head,r.candidate.head),true)
  // A finite, independently plausible rod edit is still a different head.
  const changed=compileRailRenewal(rs,{...renewalTrial,head:{...renewalTrial.head,anchorLengthMm:136}},r)
  assert.equal(changed.geometryChecks.head,true)
  assert.equal(sameRenewalHead(h.candidate,h.geometry.rods,changed.head,changed.candidate.head),false)
  const changedHost=compileRailHost(s,{...hostTrial,rodTopZ:-494},h.receipts)
  assert.equal(changedHost.renewalHeadMatches,false)
  assert.equal(changedHost.geometricHostComparison,false)
  assert.equal(changedHost.previousEvidence.find(e=>e.stage==='host').state,'withdrawn')
  assert.equal(changedHost.previousEvidence.find(e=>e.stage==='unrelatedG120Collar').state,'retained')
  assert.equal(r.ops.measuredPinContact,false)
  assert.equal(h.actualAnchorDevelopmentAccepted,false)
  assert.equal(r.structuralAdequacyAccepted,false)
})
