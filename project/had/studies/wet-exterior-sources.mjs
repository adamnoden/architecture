import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {ROOT} from './wet-dry-sources.mjs'
import {bindReceivingSources} from './wet-receiving-sources.mjs'
export const PINS=Object.freeze({
 main:'aff385f712aec0576b5fab0fab454a1b28b1c3d3',
 mainTree:'a64399bae6174353b8ef9452b5443510c1065f5b',
 previous:'07dcff2b125c1174fb4e59a9f3f2ff4902e51544',
 previousTree:'345d4fffd2d055b42bbb22d4cbee9b856e11350f',
 previousBase:'bfe813dc99b142afd92544d42843f2d7bf951edd',
 previousResult:'4781b4245b491ed7cc525938d058090a5174b763'
})
const W='project/had/studies/',RESULT=W+'wet-receiving-result.json'
const sha=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
export const EXTERIOR=Object.freeze({rack:[9740,3905.9,1130,1758],eastStrip:[10870,3797,700.5,1983.5],portalCentreY:4400,firstNorthMm:160,hostSouthMm:125,sidecarClear:[850,1939]})
export function bindExteriorSources(root=ROOT,overrides={}){
 const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:32*1024*1024}),go=(...args)=>git(...args).toString().trim(),p=PINS
 for(const [ref,tree] of [[p.main,p.mainTree],[p.previous,p.previousTree]])assert.equal(go('rev-parse',ref+'^{tree}'),tree)
 assert.equal(go('rev-parse',p.previous+'^'),p.previousBase);git('merge-base','--is-ancestor',p.main,'HEAD')
 const mainDrift=go('diff','--name-only',p.previousBase,p.main).split('\n')
 assert(mainDrift.length===12&&mainDrift.every(f=>f==='STATUS.md'||f==='publication/print-edition.test.ts'||f.startsWith('publication/print-edition/')),'Unexpected current base drift')
 const paths=go('diff','--name-only',p.previousBase,p.previous).split('\n'),preserved={}
 assert(paths.length===79&&paths.every(f=>f.startsWith(W)),'Unexpected G113 paths')
 for(const f of paths){
  const b=overrides.current?.(f)??readFileSync(resolve(root,f)),sha1=go('rev-parse',p.previous+':'+f)
  assert.equal(sha(b),sha1,'G113 path drift '+f);preserved[f]=sha1
 }
 const exact=git('show',p.previous+':'+RESULT);assert.equal(sha(exact),p.previousResult);assert.equal(preserved[RESULT],p.previousResult)
 const g113=JSON.parse(exact),b=bindReceivingSources(root)
 assert.deepEqual(g113.sameState.retainedCold,b.previous.live.source.underSill.branches.find(v=>v.id==='plant').coordinates)
 assert.deepEqual(g113.sameState.retainedCold,g113.wet.retainedCold.vertices)
 assert.deepEqual(g113.sameState.wetRack,[9960,3905.9,1130,1758])
 assert.deepEqual(g113.sameState.retainedStudyAxis,[3210,1911.25,600])
 assert.deepEqual(g113.sameState.retainedEmitter,b.g112.trunk.emitter.relocatedPull)
 assert.deepEqual(g113.sameState.jamb,[9650,11050])
 const currentWalls=b.previous.common.sourceGroundWalls
 assert.deepEqual(currentWalls.find(w=>w.id==='plant-intermediate-arch').holes,[[9650,10925]])
 const geometry={rack:[...EXTERIOR.rack],eastStrip:[...EXTERIOR.eastStrip],portalCentreY:4400,firstNorthMm:160,hostSouthMm:125,sidecarClear:[850,1939],retainedCold:structuredClone(g113.sameState.retainedCold),retainedCurrentWalls:structuredClone(currentWalls),historicalG113Jamb:[9650,11050]}
 checkExteriorSourceState(g113,currentWalls,overrides.geometry??geometry)
 return {g113,g112:b.g112,previous:b.previous,geometry:overrides.geometry??geometry,account:{...p,mainDrift,preserved,previousSourceAccount:b.account,selectedSourceChanged:false}}
}
export function checkExteriorSourceState(g113,walls,g){
 for(const [k,v] of Object.entries(EXTERIOR))assert.deepEqual(g[k],v,'Owner comparison drift '+k)
 assert.deepEqual(g.retainedCold,g113.sameState.retainedCold,'Retained cold departure')
 assert.deepEqual(g.retainedCurrentWalls,walls,'Canonical wall drift')
 assert.deepEqual(g.historicalG113Jamb,g113.sameState.jamb)
 assert.deepEqual(g.retainedCurrentWalls.find(w=>w.id==='plant-intermediate-arch').holes,[[9650,10925]],'G113 widened arch not adopted')
}
