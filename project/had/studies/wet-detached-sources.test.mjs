import test from 'node:test'
import assert from 'node:assert/strict'
import {bindDetachedSources,checkDetachedState,PINS} from './wet-detached-sources.mjs'
const b=bindDetachedSources(),g=b.geometry
test('exact G114 archive reconciled with fresh native selected house, windows, cold and walkway',()=>{
 assert.equal(Object.keys(b.account.preserved).length,100)
 assert.equal(b.account.preserved['project/had/studies/wet-exterior-result.json'],PINS.previousResult)
 assert.deepEqual(g.house,[0,0,12000,12000])
 assert.deepEqual(g.dryAxis,b.g114.sameState.studyAxis)
 assert(g.retainedWindows.GROUND.some(w=>w.id==='south-window-0'))
 assert(g.retainedWindows.FIRST.length>0)
 assert(g.retainedWalkway.independentSupport&&!g.retainedWalkway.utilityCarrier)
})
test('owner geometry, retained windows, cold crossing, and protected walkway cannot be mixed',()=>{
 for(const mutate of [x=>x.wetCell[0]++,x=>x.wetRack[1]++,x=>x.dryStation[2]++,x=>x.dryHost[1]++,x=>x.retainedCold[0][0]++,x=>x.retainedWindows.GROUND[0].centre++,x=>x.retainedWalkway.utilityCarrier=true,x=>x.retainedRwt[0][0]++]) {
  const x=structuredClone(g);mutate(x);assert.throws(()=>checkDetachedState(x,g,b.g114))
 }
})
test('mutated archive bytes reject before computing a changed candidate',()=>{
 assert.throws(()=>bindDetachedSources(undefined,{current:p=>p.endsWith('wet-exterior-result.json')?Buffer.from('{}'):undefined}),/G114 path drift/)
})
