import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readCollectorSource,collectorSourceIdentity,rebindCollectorNative,compareCollector} from './court-east-collector.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8')),input=read('court-east-collector-inputs.json'),source=readCollectorSource(),record=read('court-east-collector-replay.json')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,[a,b])
const m=(r,id)=>r.masts.find(a=>a.id===id),run=c=>compareCollector(source,{...input,...c})
test('exact collector reproducible; independent closure failure retained',()=>{
 const j=run({})
 assert.deepEqual(j,record)
 assert.equal(j.checks.geometryPassed,false);assert.equal(j.checks.conditionalPositiveSteelGeometry,true)
 assert.equal(j.checks.materialReentryAccepted,false);assert.equal(j.physicalAcceptance,false)
 near(m(j,'portal-court/east').seatChecks.floor.minMarginMm,-11.1);near(m(j,'portal-court/east').seatChecks.coForm.minMarginMm,3.9)
 assert.deepEqual(m(j,'portal-court/east').seatChecks.floor.clashes.map(q=>q.id),['closure-87'])
 near(m(j,'portal-garden/east').seatChecks.floor.minMarginMm,2);near(m(j,'portal-court/west').seatChecks.archAfterSeparateMotionMm,1.29411764705856)
 near(m(j,'portal-court/east').stiffener.existingCheekReserveMm,5)
})
test('rejected centred/end-plate stock and copied garden-west detail',()=>{
 const original=run({plateOutboardInsetMm:0})
 assert.equal(original.checks.conditionalPositiveSteelGeometry,false)
 assert.ok(m(original,'portal-court/west').seatChecks.flangeAndWeldShopMarginMm<0)
 const ge=run({gardenEastPlateInsetMm:20,gardenEastMastInsetMm:44})
 assert.equal(ge.checks.conditionalPositiveSteelGeometry,false)
 near(m(ge,'portal-garden/east').seatChecks.floor.minMarginMm,-4)
})
test('actual arch roof and ceiling with additional movement sensitivity',()=>{
 const j=run({}),h=j.roof.members.find(q=>q.id==='portal-court/west/header')
 near(h.motionChecks.archChecks[0].marginMm,1.971526749926852);near(h.motionChecks.roofMarginMm,30.882436685152243)
 near(j.roof.members.find(q=>q.kind==='lower-chord').motionChecks.ceilingMarginMm,17)
 assert.equal(run({roof:{...input.roof,raiseRailMm:125}}).checks.motionClear,false)
 assert.equal(run({roof:{...input.roof,raiseRailMm:0}}).checks.roofClear,false)
 assert.equal(run({roof:{...input.roof,lowerBottomZMm:6642}}).checks.motionClear,false)
 assert.equal(j.checks.matCrossings.length,12)
 assert.deepEqual(j.checks.headPockets.map(q=>q.wall),['rear-west-return','rear-divider'])
})
test('reject weakened settings and impossible section stock',()=>{
 assert.throws(()=>run({settingMm:19}),/Weakened/);assert.throws(()=>run({movementScreenMm:2}),/Weakened/)
 for(const roof of [{lowerWallMm:100},{headerWallMm:100},{lowerWidthMm:5}])assert.throws(()=>run({roof:{...input.roof,...roof}}),/Invalid closed roof/)
 assert.throws(()=>run({roof:{...input.roof,webThicknessMm:200}}),/Web does not fit/)
 assert.throws(()=>run({mastWallMm:20}),/Invalid finite closed mast/)
 assert.throws(()=>run({seatTopZMm:3789}),/discontinuous supported/)
 assert.equal(run({settingMm:25}).checks.conditionalPositiveSteelGeometry,false)
})
test('actual paired chord stations exchange signed roll and shear once, no assumed mast or site resistance',()=>{
 const a=record.actions.cases;assert.equal(a.length,2)
 for(const c of a){
  assert.deepEqual(Object.values(c.residuals),[0,0,0]);near(c.chordPitchMm,220)
  assert.ok(c.postAddedWeight.allFourNativeSeatMargins.every(q=>q.geometricFiniteContactPossible&&!q.resistanceAccepted))
  assert.ok(c.postAddedWeight.lowerStockContained)
  assert.ok(c.postAddedWeight.actualUnresolvedWrenchKnKnm.some(v=>Math.abs(v)>1e-3))
  assert.ok(c.individualHeaderDuties.every(q=>!q.actualNetMastWrenchAvailable))
  assert.equal(c.memberResistanceAccepted,false);assert.ok(c.addedSteelKn>5)
 }
 near(a[0].freeRollAtRaisedRailKnm,8.541633966244375);near(a[1].freeRollAtRaisedRailKnm,-8.553229940674234)
 assert.equal(record.actions.physicalClosureAccepted,false)
})
test('changed native arch withdraws affected evidence without stale gravity reuse',()=>{
 const n=structuredClone(source.native);n.geometry.arches.find(q=>q.id==='court-north-0').centre-=5
 const canonical=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))
 const stale={...source,native:n};assert.throws(()=>compareCollector(stale,{...input,sourceIdentity:collectorSourceIdentity(stale)}),/Stale nested/)
 const {identity,...body}=n;n.identity=createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex')
 const s=rebindCollectorNative(source,n);assert.throws(()=>compareCollector(s,input),/Stale collector/)
 const j=compareCollector(s,{...input,sourceIdentity:collectorSourceIdentity(s)},record.receipts)
 assert.equal(j.checks.conditionalPositiveSteelGeometry,false);assert.ok(m(j,'portal-court/west').seatChecks.minArchMm<0);assert.equal(j.actions.held,true)
 const receipts=Object.fromEntries(j.previousEvidence.map(q=>[q.stage,q.state]))
 for(const k of ['archAndRoof','mastSeat','simultaneous','inheritedGravity'])assert.equal(receipts[k],'withdrawn')
 for(const k of ['plateStock','inheritedUnrelated'])assert.equal(receipts[k],'retained')
})
test('rehashed owner-level or ceiling change requires explicit discipline reentry rather than stale clearances',()=>{
 const n=structuredClone(source.native);n.geometry.firstFfl+=5
 const canonical=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))
 const {identity,...body}=n;n.identity=createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex')
 assert.throws(()=>rebindCollectorNative(source,n),/Owner levels changed/)
 const bad={...source,ceiling:{...source.ceiling,finishZ:source.ceiling.finishZ-5}}
 assert.throws(()=>compareCollector(bad,{...input,sourceIdentity:collectorSourceIdentity(bad)}),/Owner levels or ceiling changed/)
})
