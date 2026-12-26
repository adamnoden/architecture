import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readRenewalR2DetailInputs,renderRenewalR2Detail} from './court-east-two-head-renewal-r2-detail.mjs'
const s=readRenewalR2DetailInputs(),svg=renderRenewalR2Detail(s),g=s.result.geometry
const f=(v,n=3)=>v.toFixed(n)
test('R2 exact current A2 section/plan detail retains true scales, source geometry and open attachment',()=>{
 assert.equal(svg,readFileSync(new URL('court-east-two-head-renewal-r2-detail.svg',import.meta.url),'utf8'))
 for(const v of ['width="594mm" height="420mm"','1:5 · North','1:5 · Y–Z at X9300','1:2 · Y–Z','900 cap','650 cap','570 cap depth','Ø400 shaft','318.235 drop to rail bottom','50 × 100 × 5 RHS','50 × 50 × 5 RHS','Z-968.235','Z-1068.235','50 side zone','50 arm zone','175 transverse arm','250 local cap eccentricity','NOT METAL DETAILS','OPEN attachment','not qualified as-built supports',s.result.receipts.source.slice(0,12),s.result.geometryIdentity.slice(0,12)])assert(svg.includes(v),'Missing '+v)
 assert.equal(s.result.carrierLockEngaged,true);assert.equal(s.result.actualReleaseAuthority,false)
})
test('all matched signed R1/R2 point-budget actions preserve source force and both eccentric moments',()=>{
 assert.equal(s.result.actions.length,5)
 for(const a of s.result.actions){for(const v of [a.railTransferKn,a.simultaneousR1DownKn,a.postWrench.momentKnm[0],a.shaftWrench.momentKnm[0]])assert(svg.includes(f(v)),`Missing signed value ${f(v)}`)}
 assert(svg.includes('R1 DOWN / kN'))
 assert(svg.includes('2.133'));assert(svg.includes('-7.590'));assert(svg.includes('-0.906'));assert(svg.includes('3.226'))
 assert.equal(s.result.actualR2IndependentSupportVerified,false)
})
test('conservative 920 width fails, exact east-only source partition shown without cap retreat',()=>{
 const c=g.clearances
 assert.equal(g.fullCouplingMinimumSourceXmm,9925);assert.equal(g.phaseClear,true)
 assert.equal(c.capToFullCouplingYAfterRouteReserveMm,-30);assert.equal(c.capToFullCouplingXAfterRouteReserveMm,130);assert.equal(c.capToCarriageYAfterRouteReserveMm,48.5)
 for(const v of ['Full 920 profile Y6440–7360; local carriage 763 width','East-only full-width stock starts X9925','-30.000 / 48.500 mm','130.000 / 20.000 mm','54.471 / 4.471 mm','-1280 mm','NS reservation at Z-650','UNPROVED','exact east-only carriage phase clear in comparison'])assert(svg.includes(v),'Missing '+v)
 assert.equal(s.result.actualR2PositiveCapture,null);assert.equal(s.result.actualFoundationResistance,null)
})
test('changed capture height recomputes dimension, withdraws envelope only, preserves signed force and source',()=>{
 const x=readRenewalR2DetailInputs(s.source,{...s.choice,sideKeeperHeightMm:55}),newSvg=renderRenewalR2Detail(x)
 assert.notEqual(newSvg,svg);assert(newSvg.includes('55 side zone'));assert(newSvg.includes('-0.529 mm'))
 assert.equal(x.result.receipts.localSignedActions,s.result.receipts.localSignedActions);assert.equal(x.result.receipts.source,s.result.receipts.source)
 assert.equal(x.result.receipts.conditionalEnvelope,null);assert.equal(x.result.physicalAcceptance,false)
})
test('stale geometry and source-fed edits reject stale drawing data and preserve no acceptance',()=>{
 const x=structuredClone(s);x.result.geometry.sideKeeperTopZAtCentreMm+=1
 assert.throws(()=>renderRenewalR2Detail(x),/Stale R2 drawing data/)
 const source=structuredClone(s.source);source.water.renewal.carriageWidthBudget+=1
 const changed=readRenewalR2DetailInputs(source)
 assert.equal(changed.result.receipts.source,null);assert.equal(changed.result.receipts.localGeometryComparison,null)
 assert.throws(()=>renderRenewalR2Detail(changed),/Stale R2 source/)
 assert.equal(changed.result.actualReleaseAuthority,false)
})
