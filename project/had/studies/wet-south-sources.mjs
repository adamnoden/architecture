// Exact G109 local reservation; rejected upper route deliberately excluded.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {bindWetDedicatedBayProvenance} from './wet-dedicated-bay-provenance.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const local='project/had/studies/'
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const pinned={
 actualMain:'77a457e52ed91498c00b811cfe4cc292676625b9',
 predecessor:'ac09f7b50ef2a4e299d8a918e680f13e602ee9f3',
 predecessorTree:'2dcdeaf8515ae4780dd68c0a1a32af4cfb52e35a',
 fixture:'414125d396875453df4683e392d0c17bca242b2d',
 historicalResult:'0a5f204d7c103d1c6f76d9a364599b8d2cfb88ec',
 additional:{'south-inlet-under-sill.json':'42d8c81826b036a68e8a03aa6e3e1e7f33a1deb9','south-inlet-wet-box.json':'0fd78b5fd807351913fdb1333f6ecb4d667025e2','south-utility-inlet.json':'4577b705131feaf2e895bb981238a85e835e2a5d'},
 methods:{'wet-dedicated-bay-provenance.mjs':'70496ce66df53aedc38054179b6b4e641b3113e1','wet-dedicated-bay-access.mjs':'d81cd6acbecee8c49902bb8422b9a4d265f9b0ca','wet-dedicated-bay-support.mjs':'597d908045565cb5a0870f70abda9bcde9149549'}
}
function checkHistorical(workdir,excerpt){
 const run=args=>spawnSync('git',['-C',resolve(workdir),...args],{maxBuffer:5*1024*1024})
 if(run(['cat-file','-e',pinned.predecessor+'^{commit}']).status!==0)return false
 const read=args=>{const r=run(args);assert.equal(r.status,0,'G109 readback failed: '+args.join(' '));return r.stdout}
 assert.equal(read(['rev-parse',pinned.predecessor+'^{tree}']).toString().trim(),pinned.predecessorTree)
 const bytes=read(['show',pinned.predecessor+':'+excerpt.historical.path]);assert.equal(blob(bytes),pinned.historicalResult)
 const old=JSON.parse(bytes),v=old.wideBayComparison,ex=excerpt.wideBayComparison
 for(const flag of ['completeRouteProved','physicalAcceptance','siteAcceptance','adoptedHouse'])assert.equal(old[flag],false)
 assert.deepEqual(ex.access.settings,v.access.settings);assert.deepEqual(ex.support.settings,v.support.settings)
 assert.deepEqual(ex.route.lower,v.route.lower);assert.deepEqual(excerpt.dryFeeder,old.dryFeeder)
 for(const [name,sha] of Object.entries(pinned.methods))assert.equal(blob(read(['show',pinned.predecessor+':'+local+name])),sha)
 return true
}
export function bindWetSouthSources(workdir=root){
 const bytes=readFileSync(resolve(workdir,local+'wet-south-g109-fixed.json'));assert.equal(blob(bytes),pinned.fixture,'G109 fixed-bay extraction changed')
 const g109=JSON.parse(bytes);assert.equal(g109.historical.commit,pinned.predecessor);assert.equal(g109.historical.tree,pinned.predecessorTree);assert.equal(g109.historical.blob,pinned.historicalResult)
 for(const val of Object.values(g109.prior))assert.equal(val,false)
 for(const [name,sha] of Object.entries(pinned.methods))assert.equal(blob(readFileSync(resolve(workdir,local+name))),sha,'G109 reusable method drift: '+name)
 checkHistorical(workdir,g109)
 const previous=bindWetDedicatedBayProvenance(workdir)
 const p=previous.sourceReceipt.source.sources.predecessor
 const db=readFileSync(resolve(workdir,p.path));assert.equal(blob(db),p.blob)
 const detached=JSON.parse(db)
 const added=Object.fromEntries(Object.entries(pinned.additional).map(([name,sha])=>{const b=readFileSync(resolve(workdir,local+name));assert.equal(blob(b),sha,'South inlet source drift: '+name);return [name,JSON.parse(b)]}))
 const {access,support,route}=g109.wideBayComparison
 assert.deepEqual(access.settings.bay,[12153,-4715,2429,2880]);assert.deepEqual(support.settings.bay,access.settings.bay)
 assert.deepEqual(access.settings.escapeAisleX,[13862,14547])
 assert.equal(route.settings.feederAxisX,13646);assert(!('upper' in route),'Do not resurrect rejected G109 upper route')
 return {...previous,geometry:{...previous.geometry,reentry:previous.geometry.reentryChecks},detached,g109,southInlet:added['south-inlet-under-sill.json'],southWetBox:added['south-inlet-wet-box.json'],southUtilityInlet:added['south-utility-inlet.json'],baySettings:{access:access.settings,support:support.settings},
  upstream:{...previous.upstream,g110:{...pinned,scope:'Current native source account and immutable G109 fixed reservation excerpt; no inherited upper route or physical acceptance.'}}}
}
