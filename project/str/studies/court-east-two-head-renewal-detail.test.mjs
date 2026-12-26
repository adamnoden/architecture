import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readRenewalDetailInputs,renderRenewalDetail} from './court-east-two-head-renewal-detail.mjs'
import {readRenewalAxisInputs,compileRenewalAxis} from './court-east-two-head-renewal-axis.mjs'
const s=readRenewalDetailInputs(),svg=renderRenewalDetail(s)
test('A2 detail is deterministic, mm-scaled, and exactly bound to generated drawing',()=>{
 assert.equal(svg,readFileSync(new URL('court-east-two-head-renewal-detail.svg',import.meta.url),'utf8'))
 assert.match(svg,/width="594mm" height="420mm" viewBox="0 0 594 420"/)
 assert.match(svg,/1:2 · Y–Z through X7950/)
 assert.match(svg,/2:1 · Y–Z through X7950/)
 assert.match(svg,/2:1 · Y–Z at lock \/ X–Z at cheek/)
 assert.match(svg,/NOT RELEASED FOR CONSTRUCTION/)
 assert.ok(svg.includes(s.coupling.receipts.capModes.slice(0,12)))
})
test('drawing labels exact retained pin stock, slot face, lock, end capture and withdrawal',()=>{
 for(const v of ['114 retained pin','90 outer cheek span','60 clear span','56 integral sleeve','Ø29/23','Ø21','15 cheek','40 slot','23 slot','17 straight','Ø26 chamber','15 stroke','10 engagement','Ø22 collar engaged','130 slide / −13','175 eccentric','3 relief','196.588 fitted gauge / 230 adverse throat','End to drop 93 / 48 adverse','1.5 flat-face reserve; 2.5 gross slot'])assert.ok(svg.includes(v),'missing '+v)
 assert.match(svg,/Both signed unit rows/)
 assert.match(svg,/section sweep mm/)
})
test('finite section, mast and east grid values come from same source trial rows',()=>{
 for(const id of ['fixed-reference','k100-r1000','k150-r10000','k500-r100000']){
  const v=s.coupling.models.find(x=>x.trial.id===id),rows=v.rows
  const floor=Math.min(...rows.map(x=>x.conditionalFloorReserveMm)),mast=Math.min(...rows.map(x=>x.conditionalMovementReserveMm))
  for(const a of [floor,mast])assert.ok(svg.includes(a.toFixed(3)))
  const grid=rows.map(x=>x.crossGridBudget?.strictRobustMaximumEastDifferentialFlexibilityMmPerKn).filter(Number.isFinite)
  if(grid.length)assert.ok(svg.includes('&lt; '+Math.min(...grid).toFixed(6)))
 }
 for(const v of ['-0.108698 mm','0.031608 mm','0.525547 mm','4 mm / ABSENT','No release authority'])assert.ok(svg.includes(v),'missing '+v)
})
test('stale coupled replay, prior pin receipt, bound gap and release authority rejected',()=>{
 const cases=[
  [x=>{x.coupling.models[1].rows[0].conditionalFloorReserveMm+=2},/Stale coupled trial modes/],
  [x=>{x.priorPinReceipt='bogus'},/Unbound coupled pin receipt/],
  [x=>{x.coupling.gapFactoredConditionalMm+=.01},/Stale factored gap/],
  [x=>{x.axis.releaseAuthority=true},/Held retained axis geometry required/]
 ]
 for(const [change,err] of cases){const x=structuredClone(s);change(x);assert.throws(()=>renderRenewalDetail(x),err)}
})
test('authored slot mutation reruns native geometry but cannot be drawn as unchanged retained proof',()=>{
 const a=readRenewalAxisInputs(),changed={...a.authoredRenewal,pin:{...a.authoredRenewal.pin,slotLengthMm:37}}
 const axis=compileRenewalAxis(a,{authoredRenewal:changed})
 assert.equal(axis.detail.slotWidthXmm,37)
 assert.equal(axis.measuredCojigSensitivity.slot.flatFaceContactReserveMm,0)
 assert.throws(()=>renderRenewalDetail({...s,axis}),/Held retained axis geometry required/)
})
