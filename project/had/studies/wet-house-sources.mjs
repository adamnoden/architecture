// G111 source account, preserving every G110 comparison byte exactly.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {bindWetSouthSources} from './wet-south-sources.mjs'
import {readWetSouthEntrySources} from './wet-south-entry.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const manifestPath='project/had/studies/wet-house-g110-source.json'
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
export const frozenG110={commit:'f06144a90c242d9a750fdc77e29f429190977378',tree:'e9cf84565a1327e8ffdd58893843b25befad3e02',parent:'77a457e52ed91498c00b811cfe4cc292676625b9',result:'bf82dfa1b8c337a301ca5b6fab294ed48a02b498'}
export function bindWetHouseSources(workdir=root){
 const read=p=>readFileSync(resolve(workdir,p)),bytes=read(manifestPath),account=JSON.parse(bytes)
 for(const k of ['commit','tree','parent'])assert.equal(account[k],frozenG110[k])
 assert.equal(Object.keys(account.artifacts).length,23)
 assert.equal(blob(bytes),'dc3a163471b8f34458cc57b501331190b9bbaf45','G110 manifest drift')
 const run=args=>spawnSync('git',['-C',resolve(workdir),...args],{maxBuffer:3*1024*1024})
 if(run(['cat-file','-e',account.commit+'^{commit}']).status===0){
  const get=args=>{const r=run(args);assert.equal(r.status,0,'G110 object read failed');return r.stdout.toString().trim()}
  assert.equal(get(['rev-parse',account.commit+'^{tree}']),account.tree)
  assert.equal(get(['rev-parse',account.commit+'^']),account.parent)
  for(const [path,expected] of Object.entries(account.artifacts))assert.equal(get(['rev-parse',account.commit+':'+path]),expected)
 }
 for(const [p,sha] of Object.entries(account.artifacts))assert.equal(blob(read(p)),sha,'G110 artifact drift: '+p)
 const prior=JSON.parse(read('project/had/studies/wet-south-result.json'))
 assert.equal(account.artifacts['project/had/studies/wet-south-result.json'],frozenG110.result)
 const bound=bindWetSouthSources(workdir),source=readWetSouthEntrySources(workdir)
 assert.deepEqual(prior.exactFixedBay,bound.baySettings)
 assert.deepEqual(prior.exactFixedBay.access.bay,[12153,-4715,2429,2880])
 assert.deepEqual(prior.exactFixedBay.access.escapeAisleX,[13862,14547])
 assert.deepEqual(prior.entry.staggered.facetedPanel.verticesXZ,[[9435,2100],[10125,2100],[10125,2550],[10045,2630],[9530,2630],[9435,2550]])
 assert.equal(prior.access.gaugeRenewal.minimumMovingSiblingReserve,-77.053541)
 assert.equal(prior.access.gaugeRenewal.minimumRestSiblingReserve,-42.053541)
 assert.equal(prior.access.gaugeRenewal.minimumSameLegStationaryReserve,-142.053541)
 assert.equal(prior.inside.operations.fanWorker.minimumMm,-62.025701)
 for(const f of ['completeRouteProved','adoptedHouse','physicalAcceptance','siteAcceptance','operationalPermission'])assert.equal(prior[f],false)
 return {source,bound,prior,account:{...account,manifest:blob(bytes),nativeSourceAccount:bound.upstream,scope:'Exact G110 artifacts and fresh native source binding; rejected operational assembly preserved.'}}
}
