import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bindExteriorSources,checkExteriorSourceState} from './wet-exterior-sources.mjs'
const b=bindExteriorSources()
test('exact G113 and native source history retained on actual fresh main',()=>{
 assert.equal(Object.keys(b.account.preserved).length,79)
 assert.equal(b.account.mainDrift.length,12)
 assert.deepEqual(b.geometry.rack,[9740,3905.9,1130,1758]);assert.equal(b.account.selectedSourceChanged,false)
 assert.deepEqual(b.geometry.retainedCurrentWalls.find(w=>w.id==='plant-intermediate-arch').holes,[[9650,10925]])
})
test('one mm cold/rack/host/wall/station drift caught; G113 jamb not promoted',()=>{
 for(const edit of [g=>g.rack[0]++,g=>g.portalCentreY++,g=>g.hostSouthMm--,g=>g.sidecarClear[1]++,g=>g.retainedCold[0][0]++,g=>g.retainedCurrentWalls.find(w=>w.id==='plant-intermediate-arch').holes[0][1]+=125]){
  const g=structuredClone(b.geometry);edit(g)
  assert.throws(()=>checkExteriorSourceState(b.g113,b.geometry.retainedCurrentWalls,g))
 }
})
test('stale exact G113 receipt fails closed',()=>{
 assert.throws(()=>bindExteriorSources(undefined,{current:p=>p.endsWith('wet-receiving-result.json')?Buffer.from('{}'):undefined}),/G113 path drift/)
})
