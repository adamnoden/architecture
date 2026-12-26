import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {bindWetHouseSources} from './wet-house-sources.mjs'
export const ROOT=fileURLToPath(new URL('../../../',import.meta.url))
export const PINS={main:'77a457e52ed91498c00b811cfe4cc292676625b9',wet:'0f4e129c2e847b3a977dc3fa32b5048e2c1aa2e1',wetTree:'16c5d318c21793f83dfdef0f57c57149f3c72ccb',dry:'a74231d8d1eebb1c39da29f957e658e78ed2d40c',dryTree:'71b4d68549326911b66ef663093f39abb5a5d9b9',dryParent:'e74d5127d61316c55b101305056405b9cebf79bc',dryParentTree:'3e29c44c08f6a00899b62249f8d577c4bd4e4dec',dryIdentity:'f7a0e0b309cecab27b3b403de0746b8047805b13e6f05d6817ededb2a55853fd',nicheIdentity:'abe65cb438bec4fbaed0dccb9fe77ed6864fcfa4d70e685cdc4c4fb65ac7fe7e'}
const W='project/had/studies/',D='project/ias/studies/'
const sha=b=>createHash('sha256').update(b).digest('hex')
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
export function checkCommonWalls(base,edited){
 const normalize=w=>({...w,holes:w.holes??[]}),edits=['study-east','cloak-east','cloak-west','cloak-south']
 assert.deepEqual(base.map(w=>w.id),edited.map(w=>w.id))
 const observed=[]
 for(const w of base){
  const v=edited.find(v=>v.id===w.id),x=structuredClone(normalize(w))
  if(w.id==='study-east')x.b[1]-=125
  if(['cloak-east','cloak-west','cloak-south'].includes(w.id))x.a[1]-=125
  if(w.id==='cloak-south'){x.b[1]-=125;x.finishedFaces=x.finishedFaces.map(n=>n-125);x.structuralCore=x.structuralCore.map(n=>n-125)}
  assert.deepEqual(normalize(v),x,'Uncoordinated wall drift: '+w.id)
  if(edits.includes(w.id))observed.push(w.id)
 }
 return {changed:observed,unchanged:base.length-observed.length,sourceGroundWalls:edited,selectedSharedLayoutChanged:false}
}
export function bindWetDrySources(root=ROOT,overrides={}){
 const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:16*1024*1024})
 const go=(...args)=>git(...args).toString().trim()
 const from=(ref,p)=>overrides.frozen?.(ref,p)??git('show',ref+':'+p)
 const current=p=>overrides.current?.(p)??readFileSync(resolve(root,p))
 const p=PINS
 for(const [ref,t] of [[p.wet,p.wetTree],[p.dry,p.dryTree],[p.dryParent,p.dryParentTree]])assert.equal(go('rev-parse',ref+'^{tree}'),t)
 assert.equal(go('rev-parse',p.wet+'^'),p.main);assert.equal(go('rev-parse',p.dry+'^'),p.dryParent);assert.equal(go('rev-parse',p.dryParent+'^'),p.main)
 const wetFiles=go('diff','--name-only',p.main,p.wet).split('\n'),wetBlobs={}
 assert.equal(wetFiles.length,45);assert(wetFiles.every(f=>f.startsWith(W)))
 for(const f of wetFiles){const h=go('rev-parse',p.wet+':'+f);assert.equal(blob(current(f)),h,'G111 drift '+f);wetBlobs[f]=h}
 const readExact=(ref,f)=>{const b=from(ref,f);assert.equal(blob(b),go('rev-parse',ref+':'+f),'Immutable blob mismatch '+f);return JSON.parse(b)}
 const wet=readExact(p.wet,W+'wet-house-result.json'),dry=readExact(p.dry,D+'room-lighting-independent-feeder.results.json'),niche=readExact(p.dry,D+'room-lighting-niche.results.json')
 for(const [r,i] of [[dry,p.dryIdentity],[niche,p.nicheIdentity]]){const {identity,...rest}=r;assert.equal(identity,i);assert.equal(sha(JSON.stringify(rest)),identity);assert.equal(r.physicalAcceptance,false)}
 assert.equal(wet.physicalAcceptance,false);assert.equal(wet.completeRouteProved,false)
 const dryHashes={...dry.source.sourceHashes,...dry.implementationHashes},shared=[],isolated=[]
 assert.equal(Object.keys(dry.source.sourceHashes).length,41);assert.equal(Object.keys(dry.implementationHashes).length,7)
 for(const [f,h] of Object.entries(dryHashes)){
  assert.equal(sha(from(p.dry,f)),h,'G44 frozen source drift '+f)
  if(existsSync(resolve(root,f))){assert.equal(sha(current(f)),h,'G44 shared source drift '+f);shared.push(f)}
  else {assert(f.startsWith(D),'Missing shared source '+f);isolated.push(f)}
 }
 for(const [f,h] of Object.entries(dry.source.nativeIdentities)){assert.equal(blob(current(f)),h,'G44 native binding mismatch '+f)}
 const live=bindWetHouseSources(root),m=live.source.selectedHouse.model,common=checkCommonWalls(m.groundWalls,dry.source.geometry.walls),g=dry.source.geometry
 assert.deepEqual(g.cloakBoundsMm,[3497,1172,4703,2553]);assert.deepEqual(g.storageBoxMm,[3537.5,1212.5,4662.5,1812.5]);assert.equal(g.escape.recordedReserveMm,17.5)
 assert.deepEqual(dry.source.local.terminal,[3497,2010,3617,2190]);assert.equal(dry.source.local.retainedStairAndProtectedRoute,true)
 assert.deepEqual(wet.renewal.entirePlantWetOnlyTrial.radiatorRelocation.east.firstRepresentedEmptyPlan,[9960,3899.9,1130,1758]);assert.equal(wet.renewal.independentDryAisleWidthMm,700)
 const oldDuties=m.servicesInterface.otherServiceDuties.filter(v=>['power-incoming','power-distribution','cooking-power','PV-generation'].includes(v.id))
 assert.deepEqual(oldDuties.find(d=>d.id==='power-incoming').path,dry.source.local.board.incoming.path)
 assert.deepEqual(oldDuties.find(d=>d.id==='power-distribution').path,dry.source.local.board.dryDistribution.path)
 return {live,wet,dry,niche,common,oldDuties,account:{...p,wetBlobs,dryHashes,sharedDrySourcePaths:shared,isolatedDrySourcePaths:isolated,nativeIdentities:dry.source.nativeIdentities,nicheEdit:dry.source.local.sourceEdit,geometryDigest:dry.source.local.geometryDigest,commonWallCount:common.unchanged,changedWallIds:common.changed}}
}
