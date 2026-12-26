import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bindReceivingSources,changeEastJamb,checkReceivingWalls} from './wet-receiving-sources.mjs'
const b=bindReceivingSources()
test('fresh-main successor retains 62 exact G112 paths and G44 shared evidence',()=>{
 assert.equal(Object.keys(b.account.preserved).length,62);assert.equal(b.account.mainDrift.length,26)
 assert.deepEqual(b.edit.rawAfter,[9650,11050]);assert.equal(b.edit.canonicalLayoutChanged,false)
})
test('one-mm wrong jamb, moved west jamb and stair/niche corruption fail closed',()=>{
 const base=b.previous.common.sourceGroundWalls
 assert.throws(()=>checkReceivingWalls(base,changeEastJamb(base,124)),/only Plant east/)
 const changed=changeEastJamb(base);changed.find(w=>w.id==='plant-intermediate-arch').holes[0][0]++
 assert.throws(()=>checkReceivingWalls(base,changed),/only Plant east/)
 const other=changeEastJamb(base);other.find(w=>w.id==='cloak-south').a[1]++
 assert.throws(()=>checkReceivingWalls(base,other),/only Plant east/)
})
test('stale predecessor byte mutation fails closed',()=>{
 assert.throws(()=>bindReceivingSources(undefined,{current:f=>f.endsWith('wet-dry-result.json')?Buffer.from('{}'):undefined}),/Predecessor source drift/)
})
