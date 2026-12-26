// Private combined Q1 RH scope. Pure contract; caller must authenticate actual
// Git/source, provider ZIP bytes and ordinary execution independently.
import {createHash} from 'node:crypto'
import {buildCombinedPlan} from '../shared/combined-role-contract.mjs'
import {buildQ1WeightedPlan,q1ExecutionProof} from './weighted-rh-q1.mjs'
import {validateShadowReceipt,parityReports} from './shadow-receipt-core.mjs'
const ids=['rh-1','rh-2','rh-3','rh-4','rh-oracle']
const base='scripts/ci-shadow/q1-combined/rh/'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const need=(x,m)=>{if(!x)throw Error(m)}
const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))
const sha=b=>createHash('sha256').update(b).digest('hex')
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const v1Pins={
 'partition-planner.mjs':['898cd42efe32f6f9c1932c9a22519fe43c44bec76012d1bc11538a79e6844e1a','9eecb7ace71aed857100d22700e8da88fddf5e36'],
 'shadow-receipt-core.mjs':['4fcf7563b7a60e228ba901c578575339a1ee2ef85b789fdf00f80791f6c4a1b7','9bab18756e0ece92f307c3192e31983455102956'],
 'shadow-test-reporter.mjs':['c0ed7fac13da1d4f5c217a245e304fb13cf3beca4806826cbdf7b50a852f8545','6d646d99426da14b40899323ebee37cdcc873b22']
}
const archiveLimit=4*1024*1024,memberLimit=8*1024*1024
const jsonSHA=o=>sha(Buffer.from(JSON.stringify(o)))
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const id=s=>typeof s==='string'&&/^[1-9][0-9]*$/.test(s)
const fixedSummary={tests:1179,pass:1174,fail:0,cancelled:0,skipped:5,todo:0}
function rawJson(b){
 need(Buffer.isBuffer(b)&&b.length>0&&b.length<=memberLimit,'Missing or oversized raw RH receipt')
 const s=new TextDecoder('utf-8',{fatal:true}).decode(b)
 need(Buffer.from(s).equals(b),'Noncanonical RH UTF8')
 const o=JSON.parse(s)
 need(JSON.stringify(o,null,2)+'\n'===s,'Noncanonical raw RH receipt')
 return o
}
// args are exact source/approval inputs to the shared independent planner.
// No caller-supplied partition, helper digest, revision or run label is trusted.
export function prepareCombinedRh(args,presented,observed){
 const combined=buildCombinedPlan(...args)
 need(eq(presented,combined),'Combined RH plan not independently reproduced')
 const [, , , , , addedBytes, run, raw]=args
 for(const [name,[rawPin,gitPin]] of Object.entries(v1Pins)){const bytes=addedBytes.get(base+name);need(Buffer.isBuffer(bytes)&&sha(bytes)===rawPin&&gitBlob(bytes)===gitPin,'Combined RH original V1 copy differs: '+name)}
 const {subject}=combined,e=subject.executed
 const identity={mergeSha:e.commit,headSha:e.commit,packageBlob:e.packageBlob,lockBlob:e.lockBlob,runId:run.runId,runAttempt:run.attempt}
 const scripts=JSON.parse(raw.package.toString('utf8')).scripts
 const reviewBytes=raw.rhReview,helperBytes=addedBytes.get(base+'weighted-rh-q1.mjs')
 const weighted=buildQ1WeightedPlan(scripts,observed,identity,reviewBytes)
 const lanes=weighted.lanes.filter(l=>ids.includes(l.id))
 const roles=combined.roles.filter(r=>ids.includes(r.id))
 need(eq(lanes.map(l=>l.id),ids)&&eq(roles.map(r=>r.id),ids)&&lanes.every((l,i)=>eq(l.files,roles[i].files)&&eq(l.commands,roles[i].commands)),'Combined RH role/weighted partition mismatch')
 const plan={...weighted,lanes}
 const proof=q1ExecutionProof(plan,observed,reviewBytes,helperBytes)
 const names={reporterDigest:'shadow-test-reporter.mjs',coreDigest:'shadow-receipt-core.mjs',runnerDigest:'shadow-runner.mjs',plannerDigest:'partition-planner.mjs'}
 const helpers=Object.fromEntries(Object.entries(names).map(([k,n])=>{const b=addedBytes.get(base+n);need(Buffer.isBuffer(b)&&b.length,'Missing externally approved RH helper');return[k,sha(b)]}))
 return {combined,plan,roles,proof,helpers,planSHA:jsonSHA(combined)}
}
export function wrapCombinedRhReceipt(prepared,lane,receipt){
 const role=prepared.roles.find(r=>r.id===lane)
 need(role&&receipt.lane===lane&&eq(receipt.identity,prepared.plan.identity)&&eq(receipt.q1ExecutionProof,prepared.proof),'Wrong RH native receipt role/identity')
 return {schema:'combined-q1-rh-receipt/1',authority:'shadow-only',subject:prepared.combined.subject,run:prepared.combined.run,role:role.id,format:role.format,planSHA:prepared.planSHA,receipt}
}
// Archive decoder passes only independent provider-matched extraction rows
// from actual ZIP bytes; this module does NOT authenticate that transport.
// The ordinary admission is separate and may not be synthesized from RH.
// This function deliberately returns RH semantic parity, never full authority.
export function verifyCombinedRh(args,presented,observed,archiveRows,transportBindings,decodeVerifiedRhArchive,runtime,runnerTemp,reobserve){
 const before=JSON.stringify({observed,runtime,runnerTemp})
 const p=prepareCombinedRh(args,presented,observed)
 need(Array.isArray(archiveRows)&&eq(archiveRows.map(r=>r.lane),ids)&&new Set(archiveRows.map(r=>r.artifactId)).size===5,'Missing/duplicate/foreign RH archives')
 need(typeof decodeVerifiedRhArchive==='function','Missing approved raw archive decoder')
 need(typeof reobserve==='function','Missing independent post-archive source/runtime observation')
 need(Array.isArray(transportBindings)&&eq(transportBindings.map(r=>r.lane),p.combined.roles.map(r=>r.id))&&new Set(transportBindings.map(r=>r.artifactId)).size===16&&transportBindings.every((r,i)=>keys(r,['lane','role','artifactId','sha256'])&&r.role===p.combined.roles[i].role&&id(r.artifactId)&&digest(r.sha256)),'Missing/foreign/invalid full provider role bindings')
 const by=new Map()
 for(const a of archiveRows){
  const binding=transportBindings.find(b=>b.lane===a.lane),role=p.roles.find(r=>r.id===a.lane)
  need(binding?.role===role?.role&&binding.artifactId===a.artifactId&&binding.sha256===a.archiveSHA256,'RH archive differs from independent provider binding')
  need(keys(a,['lane','artifactId','archiveSHA256','bytes'])&&id(a.artifactId)&&digest(a.archiveSHA256)&&Buffer.isBuffer(a.bytes)&&a.bytes.length>0&&a.bytes.length<=archiveLimit&&sha(a.bytes)===a.archiveSHA256,'Missing or mismatched exact raw RH archive')
  const member=decodeVerifiedRhArchive({bytes:Buffer.from(a.bytes),expectedDigest:binding.sha256,lane:a.lane,format:'rh-q1-receipt-json'})
  const o=rawJson(member),r=o.receipt
  need(r&&eq(o,wrapCombinedRhReceipt(p,a.lane,r)),'RH wrapper role/source/attempt/basis/approval/plan differs')
  need(keys(r.q1ExecutionProof,Object.keys(p.proof))&&eq(r.q1ExecutionProof,p.proof),'RH execution proof mismatch')
  const {q1ExecutionProof:discard,...native}=r
  validateShadowReceipt(p.plan,a.lane,native,p.helpers,runtime,runnerTemp)
  by.set(a.lane,native.report)
 }
 const oracle=by.get('rh-oracle')
 need(eq(oracle.summary,fixedSummary)&&oracle.nativeSuiteCounts.suites===20,'Unexpected actual reviewed RH oracle count; re-review source/results')
 need(parityReports(oracle,ids.slice(0,4).map(id=>by.get(id)))===true,'Combined RH independent oracle parity failed')
 const after=reobserve()
 need(keys(after,['observed','runtime','runnerTemp'])&&JSON.stringify(after)===before,'Combined RH independent source/runtime changed during aggregate')
 need(eq(prepareCombinedRh(args,presented,after.observed),p),'Combined RH source/helper/plan changed during aggregate')
 return {authority:'shadow-only',promotionAllowed:false,scope:'Exact RH source inventory, native per-file counts and skip/todo/suite marker identity parity; not all passing leaf names',qualification:'RH_NATIVE_SEMANTIC_PARITY_ONLY_PROVIDER_AND_ORDINARY_REQUIRED',subject:p.combined.subject,run:p.combined.run,planSHA:p.planSHA,summary:oracle.summary,nativeSuiteCounts:oracle.nativeSuiteCounts,archiveIds:archiveRows.map(r=>r.artifactId)}
}
