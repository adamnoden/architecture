import {test} from 'node:test'
import assert from 'node:assert/strict'
import {coordinatedDevelopment,verifyDevelopment} from './development-source.js'
import {developmentFamily} from './development-drawing.js'
import {sha256SemanticFingerprint} from '../../../../compiler/core/identity.js'
const c=coordinatedDevelopment(),d=c.data.coordinationDevelopment
test('joined development snapshot, fixed facade axes, positive plan margins and explicit holds',()=>{
 assert.deepEqual(d.dimensions.sideJambs.map(x=>x.actualGap),[53,53])
 assert.equal(d.dimensions.frontClear,2223.5);assert.equal(d.dimensions.ensuiteClear,1006)
 assert.equal(d.dimensions.doorCapGap,25.5)
 assert.equal(c.compiled.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
 for(const a of c.data.apertures){
  const old=d.originalApertures.find(x=>x.id===a.id)!
  assert.deepEqual([a.u,a.width,a.head,a.spring],[old.u,old.width,old.head,old.spring])
 }
 for(const e of d.rooms.emitters)assert.equal(c.data.apertures.find(a=>a.id===e.aperture)!.sill,e.selectedSill)
 assert.equal(d.rc.complete,0);assert.equal(d.rc.receivers.length,28)
 assert.equal(d.matRoof.mat.fullDutyBoundaries.length,5);assert.equal(c.physicalAcceptance,false)
})
test('all 12 sheets bind one source, and actual arrival/emitters/receivers',()=>{
 const f=developmentFamily(c)
 assert.equal(f.length,12);assert.equal(new Set(f.map(s=>s.scene.viewId)).size,12)
 for(const s of f){assert.equal(s.scene.sourceId,c.digest);assert.ok(!s.svg().includes('NaN'))}
 assert.ok(f[0].scene.primitives.some(p=>p.id==='upper-arrival'))
 assert.equal(f[1].scene.primitives.filter(p=>/^emitter\d+$/.test(p.id)).length,6)
 assert.equal(f[7].scene.primitives.filter(p=>/^receiver-\d+$/.test(p.id)).length,28)
 assert.ok(Object.keys(c.producers.sources).some(p=>p.endsWith('/development-rc-native.py')))
})
test('caller-rehashed emitter mutation refused',()=>{
 const mutated=structuredClone(c)
 mutated.data.coordinationDevelopment.rooms.emitters[0].plan[0]+=100
 const {digest:_,...basis}=mutated
 assert.throws(()=>verifyDevelopment({...basis,digest:sha256SemanticFingerprint(basis)}),/Stale or substituted/)
})
