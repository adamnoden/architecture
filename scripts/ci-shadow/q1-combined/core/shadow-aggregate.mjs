// Private glue for combined Q1 core role only; no GitHub or Git authentication.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {buildShadowExecutionPlan,validateQ1CoreProjections} from './partition-planner.mjs'
import {validateShadowReceipt} from './shadow-receipt-core.mjs'
import {verifyRoleBindings} from '../shared/combined-role-contract.mjs'
const CORE=['core-a','core-b','core-c','core-oracle']
const ALL=[...CORE,'str-1','str-2','str-3','str-4','str-5','str-oracle','rh-1','rh-2','rh-3','rh-4','rh-oracle','monolith']
const prefix='scripts/ci-shadow/q1-combined/core/'
const pinnedHelpers={
  reporterDigest:['shadow-test-reporter.mjs','c0ed7fac13da1d4f5c217a245e304fb13cf3beca4806826cbdf7b50a852f8545'],
  coreDigest:['shadow-receipt-core.mjs','681b0778c7b5e57c0ca63fb8d7ca30bd2926ee9fdd9fcff05cfd2326161b4d2a'],
  runnerDigest:['shadow-runner.mjs','411a93056b99e0aa4176247c213b3df5fbe5d1e560d7cff92d4b5f2df0a40866'],
  plannerDigest:['partition-planner.mjs','e74de059fd3182406bb1e8610050739818adf21fa5676dc2a4268c69226d7293']
}
const sha=b=>createHash('sha256').update(b).digest('hex')
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const exact=(o,k)=>record(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))
const digest=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const integerId=x=>typeof x==='string'&&/^[1-9][0-9]*$/.test(x)
function expectedCoreHelpers(addedBytes){
  need(addedBytes instanceof Map,'Missing independently observed W helper bytes')
  return Object.fromEntries(Object.entries(pinnedHelpers).map(([key,[name,pin]])=>{
    const raw=addedBytes.get(prefix+name)
    need(Buffer.isBuffer(raw)&&sha(raw)===pin,'Unexpected actual W core method: '+name)
    return [key,pin]
  }))
}
// Literal v2-final raw site receipt contract; the runner itself owns physical
// lstat/realpath/no-alias and content-addressed mirror validation.
function validateSite(v){
  const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
  const exact=(x,keys)=>{assert.ok(record(x));assert.deepEqual(Object.keys(x),keys)}
  const sum=x=>{
    exact(x,['entries','sha256'])
    assert.ok(Number.isSafeInteger(x.entries)&&x.entries>1&&typeof x.sha256==='string'&&/^[a-f0-9]{64}$/.test(x.sha256))
  }
  exact(v,['schema','fixedAncestors','site','publicGallery','copiedGallery','content'])
  assert.equal(v.schema,'q1-raw-build-tree/2')
  const ancestors=['.vitepress','.vitepress/dist','public','public/drawing-gallery']
  assert.ok(Array.isArray(v.fixedAncestors)&&v.fixedAncestors.length===ancestors.length)
  v.fixedAncestors.forEach((r,i)=>{
    assert.ok(Array.isArray(r)&&r.length===2&&r[0]===ancestors[i]&&Number.isSafeInteger(r[1])&&r[1]>=0&&r[1]<=0o7777)
  })
  sum(v.site);sum(v.publicGallery);sum(v.copiedGallery)
  exact(v.content,['files','sha256'])
  assert.ok(Number.isSafeInteger(v.content.files)&&v.content.files>0&&typeof v.content.sha256==='string'&&/^[a-f0-9]{64}$/.test(v.content.sha256))
  assert.equal(v.publicGallery.entries,v.content.files+1)
  assert.equal(v.copiedGallery.entries,v.publicGallery.entries)
  assert.ok(v.site.entries>v.copiedGallery.entries)
}
function readCanonicalCoreReceipt(raw){
  need(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=8*1024*1024,'Missing/oversized decoded receipt bytes')
  const text=raw.toString('utf8'),v=JSON.parse(text)
  need(Buffer.from(text,'utf8').equals(raw)&&text===JSON.stringify(v,null,2)+'\n','Noncanonical receipt JSON/member bytes')
  return v
}
// Retain original Q1 API-time bound; independently authenticated execute/upload
// timestamps are required from shared provider adapter, never inferred from JSON.
function coreTimings(rows,byLane,provider,plan){
  const times=['jobStartedAt','jobCompletedAt','executeStartedAt','executeCompletedAt','uploadStartedAt','uploadCompletedAt']
  need(Array.isArray(rows)&&rows.length===4&&eq(rows.map(r=>r.lane),CORE),'Missing exact independent core timings')
  const ts=x=>{need(typeof x==='string'&&Number.isFinite(Date.parse(x)),'Missing API timestamp');return Date.parse(x)}
  const result=rows.map(r=>{
    need(exact(r,['lane','jobId','runId','attempt','headSha','artifactId','sha256',...times]),'Malformed authenticated timing fields')
    const role=plan.roles.find(x=>x.id===r.lane),job=provider.jobs.find(x=>x.name===role.jobName)
    const artifact=provider.artifacts.find(x=>x.name===role.artifactName)
    need(integerId(r.jobId)&&r.jobId===job.jobId&&r.runId===plan.run.runId&&r.attempt===plan.run.attempt&&r.headSha===plan.subject.executed.commit&&r.artifactId===artifact.artifactId&&r.sha256===artifact.sha256,'Wrong timing job/run/attempt/archive identity')
    const [start,end,execStart,execEnd,uploadStart,uploadEnd]=times.map(k=>ts(r[k]))
    need(start<=execStart&&execStart<=execEnd&&execEnd<=uploadStart&&uploadStart<=uploadEnd&&uploadEnd<=end,'Malformed authenticated job/step order')
    const bodyMs=byLane.get(r.lane).executions.reduce((n,v)=>n+v.durationMs,0)
    const executionStepWallMs=execEnd-execStart,jobWallMs=end-start
    need(Number.isFinite(bodyMs)&&bodyMs>=0&&bodyMs<=executionStepWallMs+2000&&executionStepWallMs<=jobWallMs+2000,'Receipt timing exceeds authenticated interval')
    return {...r,bodyMs,executionStepWallMs,jobWallMs}
  })
  return {jobs:result,observedCohortJobSpanMs:Math.max(...result.slice(0,3).map(r=>ts(r.jobCompletedAt)))-Math.min(...result.slice(0,3).map(r=>ts(r.jobStartedAt)))}
}
// Pure inner projection. Should only be called from the wrapper below, after
// exact complete role plan/transport shape validation and EXTERNAL provider
// authentication. Calling this with synthetic data proves only the comparator.
function compareBoundCore({plan,roleBinding,provider,raw,addedBytes,observed,archives,decodeVerifiedCoreArchive,timings}){
  need(eq(plan.roles.map(r=>r.id),ALL)&&plan.roles.length===16&&plan.authority==='shadow-only'&&plan.promotionAllowed===false,'Incomplete combined role plan')
  need(roleBinding.authority==='shadow-only'&&roleBinding.promotionAllowed===false&&roleBinding.qualification==='TRANSPORT_SHAPE_ONLY_NOT_ACTUAL_PROVIDER_AUTHENTICATION'&&eq(roleBinding.bindings.map(x=>x.lane),ALL),'Missing complete role bindings')
  need(new Set(roleBinding.bindings.map(x=>x.artifactId)).size===16&&roleBinding.bindings.every((b,i)=>integerId(b.artifactId)&&digest(b.sha256)&&b.role===plan.roles[i].role),'Invalid role binding identity')
  const monolith=plan.roles.at(-1),monolithBinding=roleBinding.bindings.at(-1)
  need(monolith.id==='monolith'&&monolith.role==='ordinary-full-oracle'&&monolith.format==='ordinary-full-raw-zip'&&eq(monolith.commands,[['npm','run','check']])&&eq(monolith.files,[]),'Genuine full ordinary oracle missing')
  const executed=plan.subject.executed,run=plan.run
  need(exact(observed,['scripts','inventory','runtime','runnerTemp'])&&typeof observed.runnerTemp==='string'&&observed.runnerTemp.startsWith('/'),'Missing independently observed core inputs/runtime')
  // Observe actual W inventory from clean Git checkout; compare against same
  // independently pinned review that combined plan already authenticated.
  const scripts=JSON.parse(raw.package.toString('utf8')).scripts
  const review=JSON.parse(raw.rhReview.toString('utf8'))
  const inventory=review.rows.filter(r=>/^compiler\/reference-house\/[A-Za-z0-9_.-]+\.test\.ts$/.test(r[0])).map(r=>r[0])
  need(eq(observed.scripts,scripts)&&eq(observed.inventory,inventory)&&inventory.length===256,'Current W package/inventory changed')
  const identity={mergeSha:executed.commit,headSha:executed.commit,packageBlob:executed.packageBlob,lockBlob:executed.lockBlob,runId:run.runId,runAttempt:run.attempt}
  const corePlan=buildShadowExecutionPlan(observed.scripts,observed.inventory,identity)
  need(eq(corePlan.lanes.map(r=>r.id),CORE),'Wrong inner core plan')
  for(const [i,lane] of corePlan.lanes.entries()){
    const role=plan.roles[i]
    need(role.id===lane.id&&role.format==='core-receipt-json'&&role.role===(i===3?'core-direct-oracle':'core-candidate')&&eq(role.commands,lane.commands)&&eq(role.files,[]),'Core role/command differs from actual Q1 plan')
  }
  need(archives instanceof Map&&eq([...archives.keys()],CORE)&&typeof decodeVerifiedCoreArchive==='function','Need exact four bound raw core ZIPs and trusted raw decoder')
  const helpers=expectedCoreHelpers(addedBytes)
  const byLane=new Map()
  for(const lane of CORE){
    const binding=roleBinding.bindings.find(b=>b.lane===lane)
    const role=plan.roles.find(r=>r.id===lane)
    const bytes=archives.get(lane)
    need(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=4*1024*1024&&sha(bytes)===binding.sha256,'Wrong raw ZIP bytes/role: '+lane)
    // TRUSTED decoder boundary: must verify archive digest, exactly one regular
    // receipt.json member, no path/duplicate/type ambiguity; return its raw
    // unmodified Buffer. This function independently checks ZIP SHA but cannot
    // authenticate an arbitrary decoder implementation or provider DTO.
    const rawReceipt=decodeVerifiedCoreArchive({bytes:Buffer.from(bytes),expectedDigest:binding.sha256,lane,format:role.format})
    const receipt=readCanonicalCoreReceipt(rawReceipt)
    byLane.set(lane,receipt)
  }
  const projections=Object.fromEntries(CORE.map(id=>{
    const {siteProof,...body}=byLane.get(id)
    assert.deepEqual(Object.keys(siteProof),['initial','final']);validateSite(siteProof.initial);validateSite(siteProof.final)
    return [id,validateShadowReceipt(corePlan,id,body,helpers,observed.runtime,observed.runnerTemp)]
  }))
  assert.equal(validateQ1CoreProjections(corePlan,projections),true)
  const oracle=byLane.get('core-oracle').siteProof
  for(const id of CORE)assert.deepEqual(byLane.get(id).siteProof.initial,oracle.initial,'Unequal raw prelude site/gallery output: '+id)
  for(const id of ['core-a','core-b'])assert.deepEqual(byLane.get(id).siteProof.final,oracle.initial,'Unanticipated site/gallery write: '+id)
  assert.deepEqual(byLane.get('core-c').siteProof.final,oracle.final,'Final docs raw site/gallery output differs')
  const times=coreTimings(timings,byLane,provider,plan)
  const bodyMs=id=>byLane.get(id).executions.reduce((n,v)=>n+v.durationMs,0)
  return {authority:'shadow-only',promotionAllowed:false,qualification:'CORE_COMPARATOR_ONLY_ACTUAL_PROVIDER_DECODER_NATIVE_AND_IGNORED_EFFECTS_HELD',
    source:{reviewed:plan.subject.reviewed,executed,executionBasisSHA:plan.subject.executionBasisSHA,approvalSHA:plan.subject.approvalSHA},
    run,commandCount:50,cohortCounts:[1,4,45],directCoreOracle:'core-oracle',ordinaryFullOracle:{id:'monolith',binding:monolithBinding,validatedByCore:false},
    rawSiteProof:oracle,oracleBodyMs:bodyMs('core-oracle'),cohortBodyMaxMs:Math.max(...CORE.slice(0,3).map(bodyMs)),observedCohortJobSpanMs:times.observedCohortJobSpanMs,jobs:times.jobs}
}
// No provider authentication is created by this call. Caller must obtain actual
// Git observations, external independent approvals, provider metadata and raw
// ZIPs from the reviewed authenticated combined boundary. All are held here.
function compareCombinedCore({basisArgs,presentedPlan,provider,observedBefore,observedAfter,archives,decodeVerifiedCoreArchive,timings}){
  need(Array.isArray(basisArgs)&&basisArgs.length===8,'Require exact combined source admission arguments')
  // Caller independently re-observes clean W, runtime and committed helper
  // bytes after provider/archive collection; no cached proof is accepted.
  need(record(observedBefore)&&eq(observedBefore,observedAfter),'Core observed source/runtime drift around transport')
  const roleBinding=verifyRoleBindings(...basisArgs,presentedPlan,provider)
  return compareBoundCore({plan:presentedPlan,roleBinding,provider,raw:basisArgs[7],addedBytes:basisArgs[5],observed:observedAfter,archives,decodeVerifiedCoreArchive,timings})
}
export {compareCombinedCore,compareBoundCore}
