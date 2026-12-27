import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {bindReuseSources} from './wet-reuse-sources.mjs'
import {compareReuseWetCell} from './wet-reuse-cell.mjs'
import {compareReuseBranch} from './wet-reuse-branch.mjs'
import {compareReuseDry} from './wet-reuse-dry.mjs'
import {drawReuseOverview} from './wet-reuse-overview.mjs'
import {drawReuseWetCell} from './wet-reuse-cell-drawings.mjs'
import {drawReuseBranch} from './wet-reuse-branch-drawings.mjs'
import {dryReuseDrawings} from './wet-reuse-dry-drawings.mjs'
export function recomputeReuse(){
 const b=bindReuseSources(),wet=compareReuseWetCell(b),branch=compareReuseBranch(b.g115,b.g114,b.g112),dry=compareReuseDry(b.g115,b.g44,b.model)
 const wetSensitivity=compareReuseWetCell(b,{upperAxisRaise:10})
 for(const lane of [wet,branch,dry,wetSensitivity])assert.equal(lane.physicalAcceptance,false)
 assert.deepEqual(wet.actor.foot,dry.escape.sourceFoot)
 assert.deepEqual(dry.escape.sourceBypass,b.model.gardenFailureBypass.bypass)
 assert.deepEqual(wet.main,[12153,-4715,2340,2880]);assert.deepEqual(wet.nib,[12153,-1835,2312,122]);assert.deepEqual(dry.station.outer,[-2058,-5184.5,2823,2714.5]);assert.deepEqual(dry.host.outer,[-1444,-9463.5,2209,3009])
 return {schema:'had-g116-reuse-existing-bay/1',sourceAccount:b.account,producers:Object.fromEntries(['wet-reuse.mjs','wet-reuse-sources.mjs','wet-reuse-cell.mjs','wet-reuse-branch.mjs','wet-reuse-dry.mjs','wet-reuse-overview.mjs','wet-reuse-cell-drawings.mjs','wet-reuse-branch-drawings.mjs','wet-reuse-dry-drawings.mjs'].map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')])),sourcePlan:{house:[0,0,12000,12000],pavilion:b.g115.wet.site.protectedPlans,walkway:b.g115.sameState.retainedWalkway??b.g115.coordination.canopy,folded:b.model.gardenFailureBypass},wet,wetSensitivity,branch,dry,decision:'REJECT complete co-ordinated operation. Retain footprint and house as comparison only. Owner must reserve independently reachable service release and full receiving strips, without borrowing protected escape; the indoor pressure and Study terminal interfaces need explicit local reauthoring. No further footprint displacement.',physicalAcceptance:false,siteAcceptance:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false}
}
export function admitReuse(r){assert.deepEqual(r,recomputeReuse(),'Receipt differs from independent source-fed computation')}
export function drawReuse(r){return {...drawReuseOverview(r),...drawReuseWetCell(r.wet,r.wetSensitivity),'wet-reuse-branch.svg':drawReuseBranch(r.branch),...Object.fromEntries(Object.entries(dryReuseDrawings(r.dry,{gardenFailureBypass:r.sourcePlan.folded})).map(([k,v])=>[k+'.svg',v]))}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const r=recomputeReuse(),files={'wet-reuse-result.json':JSON.stringify(r)+'\n',...drawReuse(r)}
 for(const [n,v] of Object.entries(files)){const path=new URL(n,import.meta.url);if(process.argv.includes('--write'))writeFileSync(path,v);else assert.equal(readFileSync(path,'utf8'),v,'Stale '+n)}
 console.log('G116 exact same-source comparison; complete operations rejected')
}
