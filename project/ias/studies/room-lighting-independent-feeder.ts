/** Deterministic private bounded study, not a shared engineering binding. */
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {readIndependentFeederSource,hash,repoHash} from './room-lighting-independent-feeder-source.js'
import {compareIndependentFeeder} from './room-lighting-independent-feeder-comparison.js'
import {drawIndependentFeeder} from './room-lighting-independent-feeder-drawing.js'
const src=readIndependentFeederSource(),r=compareIndependentFeeder(src,src.identity)
assert.equal(r.actualIndependentFeederQualified,false)
assert.equal(r.cases.hall.geometry.west.checks.receiverCornerReach,true)
assert.equal(r.cases.hall.geometry.east.checks.receiverCornerReach,true)
assert.equal(r.cases.hall.geometry.west.checks.maintainedCloakSlide,false)
assert.equal(r.cases.direct.geometry.utilityAlternative.allDirectNorthOfRackRejected,true)
const paths=['source','comparison','drawing','geometry','support','renewal'].map(n=>'room-lighting-independent-feeder-'+n+'.ts').concat('room-lighting-independent-feeder.ts').map(n=>'project/ias/studies/'+n)
const implementationHashes=Object.fromEntries(paths.sort().map(p=>[p,repoHash(p)]))
const body={scope:'Bounded G44 sequel to exact G43; three rejected straight visible hypotheses, historically bounded support geometry, complete renewal holds and alternative service territory comparisons. No adopted geometry, stair change, public admission or shared-document rewrite.',source:src,...r,implementationHashes}
const identity=hash(JSON.stringify(body)),receipt={...body,identity}
const outputs={'room-lighting-independent-feeder.results.json':JSON.stringify(receipt,null,2)+'\n','room-lighting-independent-feeder-plan-section.svg':drawIndependentFeeder(receipt)}
for(const [name,contents] of Object.entries(outputs)){
 const p=new URL(name,import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(p,contents)
 else assert.equal(hash(readFileSync(p)),hash(contents),'Independent feeder source replay differs: '+name)
}
console.log(JSON.stringify({identity,source:src.identity,comparison:r.applicabilityDigest,decision:r.decision,outputs:Object.fromEntries(Object.entries(outputs).map(([k,v])=>[k,hash(v)]))},null,2))
