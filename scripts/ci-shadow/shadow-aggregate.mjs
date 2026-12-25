// Shadow only. Hosted auth authenticates the run, job, step and artifact bytes;
// independently rebuilt source plan/runtime/receipt/event parity earn comparison,
// never protected validation, required context or merge authority.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,realpathSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {buildPartition,buildShadowExecutionPlan,verifyAggregate} from './partition-planner.mjs'
import {validateShadowReceipt,parityReports} from './shadow-receipt-core.mjs'
import {readIdentity,sourceInputs,runtime} from './shadow-runner.mjs'
import {authenticateAndReadShadowReceipts} from './shadow-github-auth.mjs'
import {validateShadowTiming} from './shadow-metadata-core.mjs'

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
function helperDigests(){
  const paths={reporterDigest:'shadow-test-reporter.mjs',coreDigest:'shadow-receipt-core.mjs',
    runnerDigest:'shadow-runner.mjs',plannerDigest:'partition-planner.mjs'}
  return Object.fromEntries(Object.entries(paths).map(([key,name])=>{
    const bytes=readFileSync(new URL(name,import.meta.url))
    const headBytes=execFileSync('git',['show','HEAD:scripts/ci-shadow/'+name],{maxBuffer:4*1024*1024})
    assert.deepEqual(bytes,headBytes,'Reviewed helper is not exact checkout source: '+name)
    return [key,sha256(bytes)]
  }))
}
const needs=JSON.parse(process.env.NEEDS_JSON)
const identity=readIdentity()
const {scripts,inventory}=sourceInputs(identity)
const base=buildPartition(scripts,inventory,identity)
const plan=buildShadowExecutionPlan(scripts,inventory,identity)
const helpers=helperDigests(),expectedRuntime=runtime()
const expectedRunnerTemp=process.env.RUNNER_TEMP
assert.equal(realpathSync(expectedRunnerTemp),expectedRunnerTemp,'Aggregate runner temp root is not canonical')
const {metadata,receipts}=await authenticateAndReadShadowReceipts({needs})
assert.equal(metadata.authority,'shadow-only')
assert.equal(metadata.headSha,identity.mergeSha)
assert.equal(metadata.runId,identity.runId)
assert.equal(metadata.attempt,identity.runAttempt)
const ids=plan.lanes.map(lane=>lane.id)
assert.deepEqual(receipts.map(r=>r.lane),ids)
assert.deepEqual(metadata.artifacts.map(a=>a.lane),ids)
const byLane=new Map(receipts.map(r=>[r.lane,r.receipt]))
assert.equal(byLane.size,ids.length)
const projections=Object.fromEntries(ids.map(id=>[id,validateShadowReceipt(plan,id,byLane.get(id),helpers,expectedRuntime,expectedRunnerTemp)]))
const originalIds=base.lanes.map(lane=>lane.id)
assert.equal(verifyAggregate(scripts,inventory,identity,base,originalIds.map(id=>projections[id]),
  Object.fromEntries(originalIds.map(id=>[id,needs[id].result]))),true)
assert.deepEqual(projections.monolith.commands,[['npm','run','check']])
assert.equal(projections.monolith.summary,null)
assert.equal(parityReports(byLane.get('rh-oracle').report,['rh-1','rh-2','rh-3','rh-4'].map(id=>byLane.get(id).report)),true)
assert.deepEqual(sourceInputs(identity),{scripts,inventory},'Current source changed during comparison')
assert.deepEqual(helperDigests(),helpers)
assert.deepEqual(runtime(),expectedRuntime)

const bodyMs=id=>byLane.get(id).executions.reduce((n,v)=>n+v.durationMs,0)
const timing=validateShadowTiming(metadata.artifacts.map(a=>({...a,bodyMs:bodyMs(a.lane)})))
const jobs=timing.jobs.map(a=>({lane:a.lane,jobId:a.jobId,artifactId:a.artifactId,receiptDigest:a.digest,
  bodyMs:Math.round(a.bodyMs),jobWallMs:a.jobWallMs,executionStepWallMs:a.executionStepWallMs,
  jobStartedAt:a.jobStartedAt,jobCompletedAt:a.jobCompletedAt}))
const serial=jobs.find(j=>j.lane==='monolith'),shards=jobs.filter(j=>originalIds.includes(j.lane))
const oracle=jobs.find(j=>j.lane==='rh-oracle')
const result={authority:'shadow-only',head:identity.mergeSha,runId:identity.runId,attempt:identity.runAttempt,
 canonicalAliases:base.canonicalAliases.length,rhFileCount:inventory.length,rhShardSizes:base.lanes.slice(2).map(l=>l.files.length),
 rhSummary:byLane.get('rh-oracle').report.summary,rhNativeSuiteCounts:byLane.get('rh-oracle').report.nativeSuiteCounts,
 serialBodyMs:serial.bodyMs,parallelBodyMaximumMs:Math.max(...shards.map(j=>j.bodyMs)),
 observedShardWallSpanMs:timing.observedShardWallSpanMs,
 totalShardJobMs:shards.reduce((n,j)=>n+j.jobWallMs,0),serialJobMs:serial.jobWallMs,
 independentOracleBodyMs:oracle.bodyMs,experimentalAllWorkerJobMs:jobs.reduce((n,j)=>n+j.jobWallMs,0),jobs}
const summary='Shadow-only authenticated comparison; original protected validation unchanged.\n'
  +JSON.stringify(result,null,2)+'\n'
  +'Body maximum assumes parallel start. Observed shard wall span is earliest shard job start to latest shard job finish, including each worker prelude/upload and staggered starts. Queue before earliest start is excluded; job times are not billed-minute estimates. No deployment, lease or merge authority.\n'
process.stdout.write(summary)
if(process.env.GITHUB_STEP_SUMMARY)writeFileSync(process.env.GITHUB_STEP_SUMMARY,summary,{flag:'a'})
