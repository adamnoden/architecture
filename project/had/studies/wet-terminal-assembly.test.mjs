import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { segmentBoxGap,boxGap,compareUtilityRemoval } from './wet-terminal-assembly.mjs'
const wide=JSON.parse(readFileSync(new URL('./utility-wide-capture.json',import.meta.url)))
test('full 620×610×700 package includes exact 385 lift and all three translated sweeps',()=>{
  const r=compareUtilityRemoval(wide,[{id:'far',points:[[11000,4500,2500],[10500,4500,2500]],radius:42}])
  assert.deepEqual(r.stages[0].box,[10915,735,550,620,610,1085])
  assert.deepEqual(r.stages.slice(1).map(s=>s.box),wide.stages.map(s=>s.box))
  assert.equal(r.newComponentsDoNotInvadeSweeps,true)
  assert.equal(r.physicalRemovalAccepted,false)
  assert.equal(r.actualInitialLiftSupportAndLoad,null)
})
test('invasion of initial lift only and fitted envelope rather than bare top rejects',()=>{
  const r=compareUtilityRemoval(wide,[],[{id:'obstruct-initial-lift',box:[10915,735,600,5,5,50]}])
  assert(r.stages[0].minimumNewEnvelopeMargin<0)
  assert(r.stages.slice(1).every(s=>s.minimumNewEnvelopeMargin>0))
  assert.equal(r.newComponentsDoNotInvadeSweeps,false)
})
test('segment minimum catches interior diagonal and contact',()=>{
  assert.equal(segmentBoxGap([-10,-10,5],[20,20,5],[0,0,0,10,10,10],2),-2)
  assert.equal(segmentBoxGap([-10,-10,12],[20,20,12],[0,0,0,10,10,10],2),0)
  assert.equal(boxGap([0,0,0,10,10,10],[10,0,0,5,5,5]),0)
})
