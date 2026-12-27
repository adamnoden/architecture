import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {compareExterior,portalSeparator,reconcileExterior} from './wet-exterior.mjs'
import {drawExterior} from './wet-exterior-drawings.mjs'

const {result:r,source:b}=compareExterior()
test('source-integrated receipt and dimensioned drawing bytes replay exactly, both lanes remain held',()=>{
  assert.equal(readFileSync(new URL('./wet-exterior-result.json',import.meta.url),'utf8'),JSON.stringify(r)+'\n')
  for(const [filename,svg] of Object.entries(drawExterior(r,b))){
    assert.equal(readFileSync(new URL(filename,import.meta.url),'utf8'),svg)
    assert(!svg.includes('clipPath'))
    assert(svg.includes('COMPARISON — NOT FOR CONSTRUCTION'))
  }
  for(const k of ['physicalAcceptance','siteAcceptance','completeRouteProved','operationalPermission','adoptedHouse'])assert.equal(r[k],false)
  assert.equal(r.sameState.selectedSourceChanged,false)
  assert.equal(Object.keys(r.sourceAccount.preserved).length,79)
  assert.equal(r.sameState.walkwayPedestrianOnly,true)
  assert.equal(r.sameState.retainedHouseColdIndependent,true)
})
test('one-mm mixed wet/dry geometry, cold departure, receiving change and adoption are rejected',()=>{
  const validate=(mutate)=>{
    const [wet,dry,str,bounds]=structuredClone([r.wet,r.dry,r.structure,r.bounds])
    mutate(wet,dry,str,bounds)
    assert.throws(()=>reconcileExterior(b,wet,dry,str,bounds))
  }
  validate(w=>w.fit.rack[0]++)
  validate(w=>w.source.retainedCold[0][0]++)
  validate(w=>w.exteriorRest.rest[0]++)
  validate((w,d)=>d.host.outer[1]++)
  validate((w,d)=>d.sidecar.room[2]++)
  validate((w,d,s)=>s.exterior.receiver.targetRest[1]++)
  validate((w,d)=>d.operationalPermission=true)
})
test('a fitted loaded portal separates all actor centres despite local open-air width',()=>{
  const e=portalSeparator(r.wet)
  assert.deepEqual(e.remainingClearBandsMm,[20,420])
  assert.equal(e.shortfallMm,280)
  assert.equal(e.disconnectedAcrossPortal,true)
  assert.equal(e.actualIndependentEscape,null)
  assert.equal(r.bounds.rawIncompatibilityMm,209.5)
  assert.equal(r.wet.fit.rackRiserOverlapMm2,147000)
  assert.equal(r.dry.frontage.reserveAfterSettingsMm,31)
  const mutated=structuredClone(r.wet)
  mutated.operations[0].stages.find(q=>q.id.startsWith('06-')).settingSweep[1]++
  assert.throws(()=>portalSeparator(mutated))
})
