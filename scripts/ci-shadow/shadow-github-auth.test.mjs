import assert from 'node:assert/strict'
import test from 'node:test'
import {verifyShadowMetadata,validateShadowTiming} from './shadow-metadata-core.mjs'
import {decodeReceiptArchive,githubContext} from './shadow-github-auth.mjs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('metadata fixture rejects wrong jobs, run/attempt, upload and artifact bindings',()=>{
const sourceSha='a'.repeat(40),rep=123,runId=456,attempt=2
const lanes=['core','str','rh-1','rh-2','rh-3','rh-4','monolith','rh-oracle']
const contract={workflowPath:'.github/workflows/shadow-compiler-health.yml',aggregateName:'Shadow compiler / authenticated comparison',jobs:Object.fromEntries(lanes.map(l=>[l,'Shadow compiler / '+l])),executeStep:'Execute isolated comparison',uploadStep:'Upload exact shadow receipt'}
const context={event:'workflow_dispatch',sha:sourceSha,expectedSha:sourceSha,runId:String(runId),attempt:String(attempt),repoId:String(rep),
 repository:'adamnoden/architecture',ref:'refs/heads/main',refName:'main',refType:'branch',
 workflowRef:'adamnoden/architecture/'+contract.workflowPath+'@refs/heads/main',workflowSha:sourceSha}
const workflow={path:contract.workflowPath,id:33},run={id:runId,run_attempt:attempt,repository:{id:rep},head_repository:{id:rep},event:'workflow_dispatch',head_sha:sourceSha,head_branch:'main',path:contract.workflowPath,workflow_id:33,status:'in_progress',run_started_at:'2026-12-25T00:00:00Z'}
const T=n=>'2026-12-25T00:00:'+String(n).padStart(2,'0')+'Z'
const jobs=lanes.map((lane,i)=>({id:1000+i,name:contract.jobs[lane],run_id:runId,head_sha:sourceSha,head_branch:'main',run_attempt:attempt,status:'completed',conclusion:'success',started_at:T(1),completed_at:T(30),steps:[
  {name:contract.executeStep,number:8,status:'completed',conclusion:'success',started_at:T(2),completed_at:T(15)},
  {name:contract.uploadStep,number:9,status:'completed',conclusion:'success',started_at:T(16),completed_at:T(20)},
]}))
jobs.push({id:1999,name:contract.aggregateName,run_id:runId,head_sha:sourceSha,head_branch:'main',run_attempt:attempt,status:'in_progress',conclusion:null,started_at:T(31)})
const artifacts=lanes.map((lane,i)=>({id:2000+i,name:'shadow-health-'+runId+'-'+attempt+'-'+lane,digest:'sha256:'+String(i).repeat(64),expired:false,size_in_bytes:200,created_at:T(17),
  workflow_run:{id:runId,repository_id:rep,head_repository_id:rep,head_sha:sourceSha,head_branch:'main'}}))
const needs=Object.fromEntries(lanes.map((lane,i)=>[lane,{result:'success',outputs:{artifact_id:String(2000+i),artifact_digest:String(i).repeat(64)}}]))
const original={context,contract,workflow,run,jobs,artifacts,needs}
const cp=x=>JSON.parse(JSON.stringify(x)),checks=[]
const ok=(name,f)=>{if(!f())throw Error('FAIL '+name);checks.push(name)}
const bad=(name,mutate)=>{const x=cp(original);mutate(x);let error=false;try{verifyShadowMetadata(x)}catch{error=true}if(!error)throw Error('FAIL '+name);checks.push(name)}
ok('eight exact lane IDs and digests',()=>verifyShadowMetadata(original).artifacts.length===8)
ok('previous-attempt artifact ignored',()=>{let x=cp(original);x.artifacts.push({...x.artifacts[0],id:9999,name:'shadow-health-456-1-core'});return verifyShadowMetadata(x).artifacts.length===8})
bad('wrong dispatch SHA',x=>x.context.expectedSha='0'.repeat(40))
bad('wrong run attempt',x=>x.run.run_attempt=1)
bad('wrong run head',x=>x.run.head_sha='0'.repeat(40))
bad('wrong workflow path',x=>x.run.path='other.yml')
bad('wrong repository',x=>x.run.head_repository.id=99)
bad('missing needs result',x=>delete x.needs['rh-1'])
bad('cancelled needs result',x=>x.needs['rh-1'].result='cancelled')
bad('duplicate artifact output',x=>x.needs['rh-1'].outputs.artifact_id=x.needs.core.outputs.artifact_id)
bad('malformed digest',x=>x.needs['rh-1'].outputs.artifact_digest='bad')
bad('duplicate API job name',x=>x.jobs.push({...x.jobs[0],id:9999}))
bad('missing API job',x=>x.jobs.pop())
bad('cancelled API job',x=>x.jobs[0].conclusion='cancelled')
bad('wrong API job head',x=>x.jobs[0].head_sha='0'.repeat(40))
bad('wrong API job run',x=>x.jobs[0].run_id=99)
bad('wrong API job attempt',x=>x.jobs[0].run_attempt=1)
bad('execute step failed despite green job',x=>x.jobs[0].steps[0].conclusion='failure')
bad('upload step skipped',x=>x.jobs[0].steps[1].conclusion='skipped')
bad('wrong step chronology',x=>x.jobs[0].steps[1].number=1)
bad('inverted execute interval',x=>x.jobs[0].steps[0].started_at=T(18))
bad('inverted upload interval',x=>x.jobs[0].steps[1].completed_at=T(15))
bad('missing artifact',x=>x.artifacts.pop())
bad('extra current attempt artifact',x=>x.artifacts.push({...x.artifacts[0],id:9999,name:'shadow-health-456-2-other'}))
bad('duplicate artifact name',x=>x.artifacts[7].name=x.artifacts[0].name)
bad('wrong artifact ID',x=>x.artifacts[0].id=9999)
bad('expired artifact',x=>x.artifacts[0].expired=true)
bad('wrong artifact API run',x=>x.artifacts[0].workflow_run.id=44)
bad('wrong artifact API repo',x=>x.artifacts[0].workflow_run.repository_id=99)
bad('wrong artifact API head',x=>x.artifacts[0].workflow_run.head_sha='0'.repeat(40))
bad('wrong artifact digest',x=>x.artifacts[0].digest='sha256:'+'a'.repeat(64))
bad('created outside upload step',x=>x.artifacts[0].created_at=T(15))
bad('oversize archive',x=>x.artifacts[0].size_in_bytes=5*1024*1024)
bad('unexpected extra API attempt job',x=>x.jobs.push({...x.jobs[0],id:9999,name:'Other job'}))
bad('cancelled aggregate job',x=>{x.jobs.at(-1).status='completed';x.jobs.at(-1).conclusion='cancelled'})
bad('extra worker output',x=>x.needs.core.outputs.extra='unexpected')
ok('authenticated wall and execution timestamps preserved',()=>{const row=verifyShadowMetadata(original).artifacts[0];return row.jobStartedAt===T(1)&&row.jobCompletedAt===T(30)&&row.executeStartedAt===T(2)&&row.executeCompletedAt===T(15)})
const observedUpload=x=>{
  // Real #1868 family-bath-pages upload log start/finalization used as
  // hypothetical step timestamps, not raw GitHub job-step API values.
  x.jobs[0].steps[1].started_at='2026-12-25T07:42:28.282Z'
  x.jobs[0].steps[1].completed_at='2026-12-25T07:42:29.146Z'
  x.jobs[0].completed_at='2026-12-25T07:42:30Z'
  x.jobs.at(-1).started_at='2026-12-25T07:42:31Z'
  x.artifacts[0].created_at='2026-12-25T07:42:28Z'
}
ok('observed whole-second artifact creation within rounded upload window',()=>{const x=cp(original);observedUpload(x);return verifyShadowMetadata(x).artifacts.length===8})
ok('ceil upload end accepted at whole-second artifact precision',()=>{const x=cp(original);observedUpload(x);x.artifacts[0].created_at='2026-12-25T07:42:30Z';return verifyShadowMetadata(x).artifacts.length===8})
bad('artifact before observed upload by more than one second',x=>{observedUpload(x);x.artifacts[0].created_at='2026-12-25T07:42:27Z'})
bad('artifact after observed upload by more than one second',x=>{observedUpload(x);x.artifacts[0].created_at='2026-12-25T07:42:31Z'})
bad('precise artifact does not get whole-second grace',x=>{observedUpload(x);x.artifacts[0].created_at='2026-12-25T07:42:28.281Z'})
bad('missing workflow attempt start',x=>delete x.run.run_started_at)
bad('worker begins before workflow attempt',x=>x.run.run_started_at=T(2))
bad('aggregate begins before predecessor completes',x=>x.jobs.at(-1).started_at=T(29))
bad('rounded artifact window cannot predate workflow attempt',x=>{
  x.run.run_started_at='2026-12-25T00:00:00.100Z'
  x.jobs[0].started_at='2026-12-25T00:00:00.200Z'
  x.jobs[0].steps[0].started_at='2026-12-25T00:00:00.210Z'
  x.jobs[0].steps[0].completed_at='2026-12-25T00:00:00.250Z'
  x.jobs[0].steps[1].started_at='2026-12-25T00:00:00.282Z'
  x.jobs[0].steps[1].completed_at='2026-12-25T00:00:00.500Z'
  x.artifacts[0].created_at=T(0)
})
ok('documented short-ref qualified API run.path',()=>{const x=cp(original);x.run.path=contract.workflowPath+'@main';return verifyShadowMetadata(x).artifacts.length===8})
ok('exact full-ref qualified API run.path',()=>{const x=cp(original);x.run.path=contract.workflowPath+'@refs/heads/main';return verifyShadowMetadata(x).artifacts.length===8})
ok('exact selected slash branch',()=>{const x=cp(original);x.context.refName='work/shadow-pilot';x.context.ref='refs/heads/work/shadow-pilot';x.context.workflowRef=x.context.repository+'/'+contract.workflowPath+'@'+x.context.ref;
 x.run.head_branch=x.context.refName;x.run.path=contract.workflowPath+'@'+x.context.refName;for(const j of x.jobs)j.head_branch=x.context.refName;for(const a of x.artifacts)a.workflow_run.head_branch=x.context.refName;return verifyShadowMetadata(x).artifacts.length===8})
bad('different short-ref run.path',x=>x.run.path=contract.workflowPath+'@not-main')
bad('lookalike run.path suffix',x=>x.run.path=contract.workflowPath+'@main-suffix')
bad('different full-ref run.path',x=>x.run.path=contract.workflowPath+'@refs/heads/other')
bad('trusted ref name differs',x=>x.context.refName='other')
bad('trusted ref type tag not approved',x=>{x.context.refType='tag';x.context.ref='refs/tags/main'})
bad('workflow ref prefix cannot stand in for exact ref',x=>x.context.workflowRef+='-suffix')
bad('workflow SHA differs from requested selected commit',x=>x.context.workflowSha='0'.repeat(40))
bad('wrong API run branch despite correct SHA',x=>x.run.head_branch='other')
bad('wrong API artifact branch despite correct SHA',x=>x.artifacts[0].workflow_run.head_branch='other')
bad('wrong API worker branch despite correct SHA',x=>x.jobs[0].head_branch='other')
bad('wrong API aggregate branch despite correct SHA',x=>x.jobs.at(-1).head_branch='other')
assert.equal(checks.length,60)})
test('native local ZIP digest and one-file canonical receipt parser fail closed',()=>{
 const temp=mkdtempSync(join(tmpdir(),'shadow-metadata-smoke-'))
 const source=join(temp,'source');mkdirSync(source)
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
 const lane={schema:'ci-health-shadow-receipt/2',authority:'shadow-only',test:'synthetic smoke only'}
 const create=(name,raw,extra=false)=>{
  writeFileSync(join(source,'receipt.json'),raw)
  if(extra)writeFileSync(join(source,'other.txt'),'untrusted entry')
  const archive=join(temp,name+'.zip')
  execFileSync('zip',['-q',archive,'receipt.json',...(extra?['other.txt']:[])],{cwd:source})
  return readFileSync(archive)
 }
 const dest=name=>{const d=join(temp,name);mkdirSync(d);return d}
 try{
  const valid=create('valid',JSON.stringify(lane,null,2)+'\n')
  assert.deepEqual(decodeReceiptArchive(valid,hash(valid),dest('valid-dest')),lane)
  assert.throws(()=>decodeReceiptArchive(valid,'0'.repeat(64),dest('wrong-digest')),/ZIP digest mismatch/)
  const altered=Buffer.from(valid);altered[0]^=1
  assert.throws(()=>decodeReceiptArchive(altered,hash(valid),dest('altered')),/ZIP digest mismatch/)
  const extra=create('extra',JSON.stringify(lane,null,2)+'\n',true)
  assert.throws(()=>decodeReceiptArchive(extra,hash(extra),dest('extra-dest')),/Unexpected ZIP entry/)
  const duplicate=create('duplicate','{"schema":"a","schema":"b"}\n')
  assert.throws(()=>decodeReceiptArchive(duplicate,hash(duplicate),dest('duplicate-dest')),/canonical runner encoding/)
  const noncanonical=create('noncanonical',JSON.stringify(lane))
  assert.throws(()=>decodeReceiptArchive(noncanonical,hash(noncanonical),dest('noncanonical-dest')),/canonical runner encoding/)
 }finally{rmSync(temp,{recursive:true,force:true})}
})

test('native receipt body timing must fit authenticated execution and job intervals',()=>{
 const ids=['core','str','rh-1','rh-2','rh-3','rh-4','monolith','rh-oracle']
 const mark=n=>new Date(Date.UTC(2026,11,25,0,0,0)+n).toISOString()
 const rows=ids.map((lane,i)=>({lane,bodyMs:1000,jobStartedAt:mark(i*1000),jobCompletedAt:mark(i*1000+5000),
  executeStartedAt:mark(i*1000+1000),executeCompletedAt:mark(i*1000+2000),
  uploadStartedAt:mark(i*1000+3000),uploadCompletedAt:mark(i*1000+4000)}))
 const cp=()=>structuredClone(rows)
 const ok=validateShadowTiming(rows)
 assert.equal(ok.jobs[0].executionStepWallMs,1000)
 assert.equal(ok.jobs[0].jobWallMs,5000)
 // Six shards start at staggered offsets 0..5000; last ends at 10000.
 // Both comparison oracles are excluded, unlike maximum individual job time.
 assert.equal(ok.observedShardWallSpanMs,10000)
 const boundary=cp()
 boundary[0].bodyMs=3000
 assert.equal(validateShadowTiming(boundary).jobs[0].bodyMs,3000)
 const excessive=cp()
 excessive[0].bodyMs=3000.001
 assert.throws(()=>validateShadowTiming(excessive),/Receipt timing exceeds authenticated/)
 const invalidNumber=cp()
 invalidNumber[0].bodyMs=NaN
 assert.throws(()=>validateShadowTiming(invalidNumber),/Receipt timing exceeds authenticated/)
 const reversed=cp()
 reversed[0].executeStartedAt=mark(2500)
 assert.throws(()=>validateShadowTiming(reversed),/Malformed authenticated timing sequence/)
 const outside=cp()
 outside[0].jobCompletedAt=mark(3500)
 assert.throws(()=>validateShadowTiming(outside),/Malformed authenticated timing sequence/)
 const incomplete=cp()
 incomplete.pop()
 assert.throws(()=>validateShadowTiming(incomplete),/Missing, duplicate or unexpected/)
 const duplicate=cp()
 duplicate[7].lane='core'
 assert.throws(()=>validateShadowTiming(duplicate),/Missing, duplicate or unexpected/)
})

test('native GitHub context selects one exact workflow branch ref, never a receipt hint',()=>{
 const dir=mkdtempSync(join(tmpdir(),'shadow-ref-context-'))
 try{
  const eventPath=join(dir,'event.json'),sourceSha='a'.repeat(40)
  writeFileSync(eventPath,JSON.stringify({repository:{id:123},inputs:{expected_sha:sourceSha}}))
  const base={GITHUB_EVENT_PATH:eventPath,GITHUB_ACTIONS:'true',GITHUB_EVENT_NAME:'workflow_dispatch',
    GITHUB_REPOSITORY:'adamnoden/architecture',GITHUB_REPOSITORY_ID:'123',GITHUB_RUN_ID:'456',GITHUB_RUN_ATTEMPT:'2',
    GITHUB_SHA:sourceSha,GITHUB_WORKFLOW_SHA:sourceSha,GITHUB_REF_TYPE:'branch',
    GITHUB_REF_NAME:'main',GITHUB_REF:'refs/heads/main',
    GITHUB_WORKFLOW_REF:'adamnoden/architecture/.github/workflows/shadow-compiler-health.yml@refs/heads/main'}
  const exact=githubContext(base)
  assert.equal(exact.ref,'refs/heads/main')
  assert.equal(exact.workflowSha,sourceSha)
  assert.equal(exact.expectedSha,sourceSha)
  assert.throws(()=>githubContext({...base,GITHUB_REF_TYPE:'tag',GITHUB_REF:'refs/tags/main'}),/checkout\/ref/)
  assert.throws(()=>githubContext({...base,GITHUB_WORKFLOW_REF:base.GITHUB_WORKFLOW_REF+'-suffix'}),/checkout\/ref/)
  assert.throws(()=>githubContext({...base,GITHUB_REF_NAME:'other'}),/checkout\/ref/)
  assert.throws(()=>githubContext({...base,GITHUB_WORKFLOW_SHA:'0'.repeat(40)}),/checkout\/ref/)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
