import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readRenewalCapDetailInputs,renderRenewalCapDetail,capDetailChoice} from './court-east-two-head-renewal-cap-detail.mjs'
const s=readRenewalCapDetailInputs(),svg=renderRenewalCapDetail(s)
test('exact generated A2 mm-scale cap plan/section is retained',()=>{
 assert.equal(svg,readFileSync(new URL('court-east-two-head-renewal-cap-detail.svg',import.meta.url),'utf8'))
 for(const v of ['width="594mm" height="420mm"','1:3 · P28 shown','1:3 · X–Z','1:2 · Y–Z through X4395','GRID 1:20','NOT RELEASED FOR CONSTRUCTION','600 cap','570 cap depth','Ø400 shaft','320 plate','350 plate','100 ports','210 port pitch','100 feet','1825 centres','25 flush plate','80 key','210 rod centres','X4327.5','X4427.5','Plate X4245–4565','Ports X4395/4495','Y ±105','60 × 10 compression land; key 40 × 40'])assert.ok(svg.includes(v),'Missing '+v)
 assert.ok(svg.includes(s.coupling.receipts.capModes.slice(0,12)))
})
test('X4245 conditionally extends X4250 but independent and post-frame fit fail',()=>{
 const g=s.cases[0].anchorage.heads[0].geometry,old=s.rejected.heads[0].geometry
 assert.equal(g.platePlan[0],4245);assert.equal(old.platePlan[0],4250)
 assert.ok(g.reserves.minimumFootToeInPlateAfterTwoSettingsMm>0&&old.reserves.minimumFootToeInPlateAfterTwoSettingsMm<0)
 assert.equal(g.postFrameToolComparison,false);assert.equal(g.rodHole.independentFitAccepted,false)
 for(const v of ['-1.855 / 3.145 mm','5.000 / 1.300 / -3.055 mm','5.000 / -15.000 mm','6.000 / -14.000 mm','-39.000 / -55.569 mm','-25.06 / -51.59 / -65.75 mm','before frame welding only','no key seating under uplift','site resistance admitted'])assert.ok(svg.includes(v),'Missing '+v)
})
test('both signs and both heads use source local foot/rod/strip/key/MY values',()=>{
 for(const c of s.cases)for(const h of c.anchorage.heads){
  const p=c.frame.heads.find(x=>x.id===h.id),a=h.centralContactTrial
  const feet=p.feet.map(x=>x.reactionKn[2].toFixed(2)).join(' / ')
  const vert=a.verticalContact.totalRodTensionKn.toFixed(2)+' / '+a.verticalContact.totalStripCompressionKn.toFixed(2)
  const key=a.keyReactions.filter(v=>v.id.endsWith('-Y')).map(v=>v.forceKn[1].toFixed(3)).join(' / ')+' · '+p.momentAtCapTopKnm[1].toFixed(3)
  for(const v of [feet,vert,key])assert.ok(svg.includes(v),'Missing '+v)
  assert.equal(h.physicalAcceptance,false)
 }
})
test('stale cap geometry, conditional wrench, coupled row and acceptance rejected',()=>{
 const tests=[
  [x=>{x.cases[0].anchorage.heads[0].geometry.platePlan[0]+=1},/Stale cap geometry/],
  [x=>{x.cases[0].anchorage.heads[0].centralContactTrial.verticalContact.totalRodTensionKn+=1},/Stale cap wrench/],
  [x=>{x.coupling.models[0].rows[0].conditionalFloorReserveMm+=2},/Stale coupling trial data/],
  [x=>{x.cases[0].anchorage.structuralAcceptance=true},/Comparison only/]
 ]
 for(const [mut,err] of tests){const x=structuredClone(s);mut(x);assert.throws(()=>renderRenewalCapDetail(x),err)}
})
test('source-fed plate mutation recomputes drawing and preserves unchanged action source',()=>{
 const changed=readRenewalCapDetailInputs({...capDetailChoice,plateX:[4245,4555]})
 const result=renderRenewalCapDetail(changed)
 assert.notEqual(result,svg)
 assert.ok(result.includes('310 plate'))
 assert.equal(changed.coupling.receipts.capModes,s.coupling.receipts.capModes)
 assert.ok(changed.cases[0].anchorage.heads[0].geometry.reserves.minimumToolInPlateAfterTwoSettingsMm<0)
 assert.equal(changed.cases[0].anchorage.structuralAcceptance,false)
})
