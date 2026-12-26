import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetDrySources,checkCommonWalls} from './wet-dry-sources.mjs'
const b=bindWetDrySources()
test('both exact source states reconcile with only the joined four-wall west edit',()=>{
 assert.equal(Object.keys(b.account.wetBlobs).length,45)
 assert.equal(Object.keys(b.account.dryHashes).length,48)
 assert.equal(b.account.sharedDrySourcePaths.length,34)
 assert.equal(b.account.isolatedDrySourcePaths.length,14)
 assert.deepEqual(b.common.changed,['study-east','cloak-east','cloak-west','cloak-south'])
 assert.equal(b.common.unchanged,18)
 assert.equal(b.dry.source.geometry.escape.recordedReserveMm,17.5)
 assert.deepEqual(b.wet.renewal.entirePlantWetOnlyTrial.radiatorRelocation.east.firstRepresentedEmptyPlan,[9960,3899.9,1130,1758])
})
test('one mm moved eastern aperture or lost joined west endpoint rejects combined source state',()=>{
 for(const id of ['utility-north','cloak-west']){
  const changed=structuredClone(b.common.sourceGroundWalls),w=changed.find(w=>w.id===id)
  if(id==='utility-north')w.holes[0][0]+=1;else w.a[1]+=1
  assert.throws(()=>checkCommonWalls(b.live.source.selectedHouse.model.groundWalls,changed),/Uncoordinated wall drift/)
 }
})
test('stale actual source and forged immutable receipt fail closed',()=>{
 assert.throws(()=>bindWetDrySources(undefined,{current:p=>p.endsWith('wet-house-result.json')?Buffer.from('{}'):undefined}),/G111 drift/)
 assert.throws(()=>bindWetDrySources(undefined,{frozen:(ref,p)=>p.endsWith('room-lighting-independent-feeder.results.json')?Buffer.from('{}'):undefined}),/Immutable blob mismatch/)
 assert.throws(()=>bindWetDrySources(undefined,{current:p=>p==='project/had/studies/water-replan.json'?Buffer.from('{}'):undefined}),/G44 shared source drift/)
})
