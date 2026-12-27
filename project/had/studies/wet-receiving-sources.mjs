import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {ROOT,bindWetDrySources} from './wet-dry-sources.mjs'
export const PINS=Object.freeze({
 main:'bfe813dc99b142afd92544d42843f2d7bf951edd',mainTree:'b90320d54c8d81ebdca1c61c311568be233ef35e',
 g112:'67edcf23e54a23dc81fd2bcf73b4619ac2b1f002',g112Tree:'e6ad9cafbb41aa862c9ee35f68a59f50e8bc8cb0',
 g112Parent:'0f4e129c2e847b3a977dc3fa32b5048e2c1aa2e1',g112Base:'77a457e52ed91498c00b811cfe4cc292676625b9',
 resultBlob:'f8fb443c3c24e3ad1508d495600f65c7904c8771'
})
const W='project/had/studies/',RESULT=W+'wet-dry-result.json'
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
export function changeEastJamb(walls,delta=125) {
 const copy=structuredClone(walls),w=copy.find(w=>w.id==='plant-intermediate-arch')
 assert(w,'missing Plant arch');assert.deepEqual(w.holes,[[9650,10925]])
 w.holes[0][1]+=delta
 return copy
}
export function checkReceivingWalls(base,edited){
 assert.deepEqual(edited,changeEastJamb(base),'Receiving comparison must change only Plant east raw jamb +125')
 const before=base.find(w=>w.id==='plant-intermediate-arch'),after=edited.find(w=>w.id===before.id)
 return {changedWallId:before.id,rawBefore:before.holes[0],rawAfter:after.holes[0],unchangedWallCount:base.length-1,canonicalLayoutChanged:false,walls:edited}
}
export function bindReceivingSources(root=ROOT,overrides={}){
 const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:32*1024*1024})
 const go=(...args)=>git(...args).toString().trim(),p=PINS
 for(const [ref,tree] of [[p.main,p.mainTree],[p.g112,p.g112Tree]])assert.equal(go('rev-parse',ref+'^{tree}'),tree)
 assert.equal(go('rev-parse',p.g112+'^'),p.g112Parent)
 assert.equal(go('rev-parse',p.g112Parent+'^'),p.g112Base)
 git('merge-base','--is-ancestor',p.main,'HEAD')
 const mainDrift=go('diff','--name-only',p.g112Base,p.main).split('\n')
 assert(mainDrift.length===26&&mainDrift.every(f=>f==='.github/workflows/shadow-core-str-rh-q1.yml'||f.startsWith('scripts/ci-shadow/')),'Unexpected base drift')
 const paths=go('diff','--name-only',p.g112Base,p.g112).split('\n')
 assert(paths.length===62&&paths.every(f=>f.startsWith(W)),'Unexpected predecessor changed paths')
 const preserved={}
 for(const f of paths){
  const b=overrides.current?.(f)??readFileSync(resolve(root,f)),h=go('rev-parse',p.g112+':'+f)
  assert.equal(blob(b),h,'Predecessor source drift '+f);preserved[f]=h
 }
 const exact=git('show',p.g112+':'+RESULT);assert.equal(blob(exact),p.resultBlob);assert.equal(preserved[RESULT],p.resultBlob)
 const g112=JSON.parse(exact),b=bindWetDrySources(root)
 assert.deepEqual(g112.commonWalls,b.common)
 const changed=overrides.editedWalls??changeEastJamb(b.common.sourceGroundWalls)
 const edit=checkReceivingWalls(b.common.sourceGroundWalls,changed)
 assert.deepEqual(g112.sameState.wetRack,[9960,3905.9,1130,1758])
 assert.deepEqual(g112.sameState.wetAisle,[9960,3905.9,1130,700])
 assert.deepEqual(g112.trunk.emitter.relocatedPull,[9397,3900,350,550])
 assert.deepEqual(g112.trunk.access.internalApproach.sourceColdCrossing,[10245,3370,2260])
 assert.deepEqual(g112.trunk.pressureDrainage.sourceFlow,{litresPerMinute:65,components:[20,45],verifiedSupply:false})
 return {g112,previous:b,edit,account:{...p,preserved,mainDrift,predecessorAccount:b.account,selectedSourceChanged:false}}
}
