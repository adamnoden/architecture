import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=s=>createHash('sha256').update(s).digest('hex'),origin=process.argv[2]
assert.match(origin,/^http:\/\/127\.0\.0\.1:[0-9]+$/)
// Preserved six successful native replies, in order. Exclude only clocks,
// process identifiers (stages) and the per-request ticket.
const expected=[
  "5a14e5bcc8d2420d6e6a15ca3faf13dbcb0a912df7c35fd5816cc42edb32b040",
  "3b6f3496f292273802494fdcc38a8be49d538bfb60d8ded0bbb2098bfec64a06",
  "4075f937586ab20bbbb11c12a6b6cc45d1fa9599a78799f93b09dd75a5d73135",
  "99e15abb04839953517c0ae65f7fe9589ab28ed6bf0abde63a6a2ff17b32bf76",
  "0295aa30bc00612951b8b5b7990c9873e4542798f2c6d65659a5d2fa23563e12",
  "788b9532ea30a40dff4ac4e9fcbc36d4a3aa3fa73781a55140f9408a4b88258b"
]
const ticket='0'.repeat(32)
for(const bad of ['w=0975&c=8610&b=3750','w=975&c=008537&b=3750','w=975&c=8610&b=3.75e3','w=975&c=8610&b=4151','w=1050&c=8637&b=3350']){
 assert.equal((await fetch(origin+'/plan?'+bad+'&v=1&t='+ticket)).status,400)
}
for(const path of ['/study.zip','/pins.json','/index.html','/engine.mjs','/plan','/source/development-rooms.ts']){
 assert.equal((await fetch(origin+path)).status,400)
}
assert.equal((await fetch(origin+'/',{method:'POST'})).status,403)

let n=100,first
for(const [w,c,b,area] of [[975,8610,3750,0],[975,8610,3782,0],[975,8610,3783,97],[975,8537,3951,27160],[1050,8636,4150,27160],[975,8610,3750,0]]){
 const nonce=crypto.randomUUID().replaceAll('-','')
 const res=await fetch(origin+'/plan?w='+w+'&c='+c+'&b='+b+'&v='+(++n)+'&t='+nonce)
 const {body,digest}=await res.json()
 assert.equal(sha(body),digest)
 const t=JSON.parse(body),r=t.report
 assert.equal(r.version,n);assert.equal(sha(t.svg),t.meta.first)
 assert.equal(r.ticket,nonce)
 assert.equal(res.headers.get('cache-control'),'no-store')
 assert.equal(r.status,'HOLD')
 assert.equal(r.barrier.geometry.radius,325)
 assert.equal(r.physicalAcceptance,false)
 const normalized=structuredClone(t)
 delete normalized.compileMs;delete normalized.stages;delete normalized.report.ticket
 assert.equal(sha(JSON.stringify(normalized)),expected[n-101])
 assert.equal(r.checks.flatMap(d=>d.comparisons).length,196)
 assert.equal(r.unlocated.length,5)
 assert.deepEqual(r.supportProjection.map(o=>o.overlapDeltaMM2),[area,0])
 assert.ok(r.supportProjection.every(o=>o.differentZ&&!o.physicalClashProved&&!o.capacityAccepted))
 assert.equal(r.barrier.proof,'STATIONARY_NOMINAL_BARRIER')
 if(b===3951){
 assert.deepEqual(r.arrivals.map(o=>o.gap),[-1,-.5,-1])
 assert.equal(r.mat.mat.fullDutyBoundaries.slice(0,4).filter(c=>c.solid).length,0)
 }
 if(process.argv[3]==='--record')fs.writeFileSync('case-'+n+'.json',body)
 delete r.version;delete r.ticket
 if(n===101)first={r,svg:t.svg,meta:t.meta}
 if(n===106)assert.deepEqual({r,svg:t.svg,meta:t.meta},first)
 console.log(w,c,b,digest,area,r.barrier.cutX)
}
