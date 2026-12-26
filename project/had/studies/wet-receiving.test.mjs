import assert from 'node:assert/strict'
import {test} from 'node:test'
import {compareReceiving,reconcileReceiving} from './wet-receiving.mjs'
import {drawReceiving} from './wet-receiving-drawings.mjs'
import {readFileSync} from 'node:fs'
const {result:r,source:b}=compareReceiving()
test('same-state exact source, old evidence and dry/wet territory identities jointly hold',()=>{
 assert.equal(r.sourceAccount.main,'bfe813dc99b142afd92544d42843f2d7bf951edd')
 assert.deepEqual(r.sameState.jamb,[9650,11050]);assert.deepEqual(r.sameState.sidecar,[-139.5,-2970.5,675,1200])
 assert.deepEqual(r.sameState.retainedStudyAxis,[3210,1911.25,600])
 assert.equal(r.wet.topology.disconnectedByMm,179.002856);assert.equal(r.dry.sidecar.commonActorWidthDeficitMm,25)
 assert.equal(r.structure.containment.zeroBasinHeightAtExistingTarget,0)
 assert.equal(r.completeRouteProved,false);assert.equal(r.operationalPermission,false)
})
test('cross-lane mixed geometry cannot qualify, even when each result separately held',()=>{
 let wet=structuredClone(r.wet),dry=structuredClone(r.dry),str=structuredClone(r.structure)
 dry.sidecar.room[0]+=1
 assert.throws(()=>reconcileReceiving(b,wet,dry,str))
 dry=structuredClone(r.dry);wet.receiving.unchangedRack[1]+=1
 assert.throws(()=>reconcileReceiving(b,wet,dry,str))
 wet=structuredClone(r.wet);str.arch.trialRing.raw[1]-=1
 assert.throws(()=>reconcileReceiving(b,wet,dry,str))
 str=structuredClone(r.structure);dry.operationalPermission=true
 assert.throws(()=>reconcileReceiving(b,wet,dry,str))
})
test('exact source result and uncropped full-sheet SVG renderer replay',()=>{
 assert.equal(readFileSync(new URL('wet-receiving-result.json',import.meta.url),'utf8'),JSON.stringify(r)+'\n')
 for(const [file,s] of Object.entries(drawReceiving(r,b))){
  assert.equal(readFileSync(new URL(file,import.meta.url),'utf8'),s)
  assert(!s.includes('clipPath'));assert(s.includes('NOT FOR CONSTRUCTION'))
 }
})
