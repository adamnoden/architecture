import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {ROOT} from './wet-dry-sources.mjs'
import {PINS as G114_PINS,bindExteriorSources} from './wet-exterior-sources.mjs'
const W='project/had/studies/', RESULT=W+'wet-exterior-result.json'
export const PINS=Object.freeze({
 main:G114_PINS.main,mainTree:G114_PINS.mainTree,
 previous:'fe203b0b1ff55080989fa317e953707a4ff63889',
 previousTree:'8f86ad74402846a50b3170253231128563f2c2c6',
 previousResult:'9df81a20be2c6bc766942e0cc8795efb3c5636eb'
})
export const DETACHED=Object.freeze({
 wetCell:Object.freeze([14617,-4715,3094,3412]),
 wetRack:Object.freeze([15081.5,-4250.5,1130,1758]),
 wetReceiving:Object.freeze([680,690]),wetEscape:700,wetTrialWidth:2794,
 dryStation:Object.freeze([1000,-4148,2714.5,2823]),
 dryHost:Object.freeze([1000,-6392,3009,2209]),
 dryFrontage:1235,dryAxis:Object.freeze([3210,1911.25,600])
})
const sha=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export function checkDetachedState(geometry,expected,g114){
 for(const [k,v] of Object.entries(DETACHED))assert.deepEqual(geometry[k],v,'Owner detached comparison drift '+k)
 for(const k of ['retainedCold','retainedWindows','house','retainedWalls','retainedWalkway','retainedRwt','retainedWetBay','retainedStudyNiche','retainedStudyEscape'])assert.deepEqual(geometry[k],expected[k],'Retained source departure '+k)
 assert.deepEqual(geometry.retainedCold,g114.sameState.retainedCold)
 assert.deepEqual(geometry.house,[0,0,12000,12000])
 assert.deepEqual(geometry.dryAxis,g114.sameState.studyAxis)
 assert.equal(geometry.retainedWalkway.utilityCarrier,false);assert.equal(geometry.retainedWalkway.enclosed,false);assert.equal(geometry.retainedWalkway.sharedStructure,false)
}
export function bindDetachedSources(root=ROOT,overrides={}){
 const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:48*1024*1024}),go=(...args)=>git(...args).toString().trim(),p=PINS
 assert.equal(go('rev-parse',p.main+'^{tree}'),p.mainTree);assert.equal(go('rev-parse',p.previous+'^{tree}'),p.previousTree)
 assert.equal(go('rev-parse',p.previous+'^'),p.main);git('merge-base','--is-ancestor',p.main,'HEAD')
 const paths=go('diff','--name-only',p.main,p.previous).split('\n'),preserved={}
 assert(paths.length===100&&paths.every(f=>f.startsWith(W)),'Unexpected exact G114 archive')
 for(const f of paths){const data=overrides.current?.(f)??readFileSync(resolve(root,f)),expected=go('rev-parse',p.previous+':'+f);assert.equal(sha(data),expected,'G114 path drift '+f);preserved[f]=expected}
 const exact=git('show',p.previous+':'+RESULT);assert.equal(sha(exact),p.previousResult);assert.equal(preserved[RESULT],p.previousResult)
 const g114=JSON.parse(exact), previous=bindExteriorSources(root)
 const selected=previous.previous.live.source.selectedHouse.model,live=previous.previous.live.bound.geometry
 const expected={...structuredClone(DETACHED),retainedCold:structuredClone(previous.geometry.retainedCold),retainedWindows:structuredClone(Object.fromEntries(Object.entries(selected.openings).map(([floor,openings])=>[floor,openings.filter(v=>v.kind==='window')]))),house:structuredClone(live.house),retainedWalls:structuredClone(previous.geometry.retainedCurrentWalls),retainedWalkway:structuredClone(live.walkway),retainedRwt:structuredClone(previous.g112.wetFixedRWT),retainedWetBay:structuredClone(previous.g112.trunk.fixed.bay),retainedStudyNiche:structuredClone(g114.sameState.retainedNiche),retainedStudyEscape:structuredClone(previous.previous.dry.source.geometry.escape)}
 const geometry=overrides.geometry??expected;checkDetachedState(geometry,expected,g114)
 assert.deepEqual(g114.sameState.retainedCold,previous.previous.live.source.underSill.branches.find(v=>v.id==='plant').coordinates)
 assert.equal(g114.physicalAcceptance,false);assert.equal(g114.adoptedHouse,false)
 assert.deepEqual(g114.sameState.retainedCurrentInnerArch,[9650,10925])
 return {g114,previous,geometry,account:{...p,preserved,priorSourceAccount:previous.account,houseWindowDigest:digest(expected.retainedWindows),houseWindowCount:Object.fromEntries(Object.entries(expected.retainedWindows).map(([k,a])=>[k,a.length])),retainedColdDigest:digest(expected.retainedCold),selectedSourceChanged:false}}
}
