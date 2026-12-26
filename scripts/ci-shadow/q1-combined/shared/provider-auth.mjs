// Private V2 prototype: same V1 GitHub context/metadata/transport behavior, new exact 16-role binding.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const need=(v,m)=>{if(!v)throw Error(m)}
const ALL=['core-a','core-b','core-c','core-oracle','str-1','str-2','str-3','str-4','str-5','str-oracle','rh-1','rh-2','rh-3','rh-4','rh-oracle','monolith']
const MiB=1024*1024
// Bounds are transport safety limits, not demonstrated working-set capacity.
function archiveLimit(lane){
  need(ALL.includes(lane),'Unknown lane')
  return lane==='monolith'?1024*MiB:lane.startsWith('str-')?256*MiB:4*MiB
}
export const combinedProviderContract={
 workflowPath:'.github/workflows/shadow-core-str-rh-q1.yml',
 jobs:Object.fromEntries(ALL.map(lane=>[lane,'Combined Q1 / '+lane])),
 aggregateName:'Combined Q1 / authenticated comparison',
 executeStep:'Execute isolated comparison',uploadStep:'Upload exact shadow receipt',
}
const own=(o,k)=>Object.hasOwn(o,k)
const object=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const requireOk=(x,m)=>{if(!x)throw Error(m)}
const id=v=>{
  requireOk(typeof v==='string'||typeof v==='number','API ID must be a string or safe positive integer')
  if(typeof v==='number')requireOk(Number.isSafeInteger(v)&&v>0,'Unsafe API numeric ID')
  const s=String(v);requireOk(/^[1-9][0-9]*$/.test(s),'Invalid ID');return s
}
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v)
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const ts=v=>{requireOk(typeof v==='string'&&Number.isFinite(Date.parse(v)),'Missing API timestamp');return Date.parse(v)}
const sameKeys=(o,k)=>object(o)&&Object.keys(o).length===k.length&&k.every(x=>own(o,x))
const once=(xs,p,msg)=>{const found=xs.filter(p);requireOk(found.length===1,msg);return found[0]}
const goodStep=(job,name)=>{
  const s=once(job.steps??[],x=>x.name===name,'Missing or duplicate required step: '+name)
  requireOk(s.status==='completed'&&s.conclusion==='success'&&Number.isSafeInteger(s.number),'Unsuccessful required step: '+name)
  return s
}
function verifyCombinedMetadataV1Derived({context,contract,workflow,run,jobs,artifacts,needs}){
  // Context from GitHub environment/event, not from a worker receipt.
  const runId=id(context.runId),attempt=id(context.attempt),repoId=id(context.repoId)
  requireOk(context.event==='workflow_dispatch'&&sha(context.sha)&&context.sha===context.expectedSha,'Unsupported or stale dispatch source')
  requireOk(object(contract.jobs)&&typeof contract.workflowPath==='string','Unreviewed job contract')
  // Manual shadow is branch-only. All ref fields come from trusted workflow
  // environment, never the downloaded receipt. GitHub run.path may carry ref.
  const refName=context.refName
  requireOk(typeof context.repository==='string'&&/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(context.repository)&&
    context.refType==='branch'&&typeof refName==='string'&&/^[A-Za-z0-9_./-]+$/.test(refName)&&
    !refName.includes('..')&&refName.split('/').every(p=>p&&p!=='.'&&!p.endsWith('.lock'))&&
    context.ref==='refs/heads/'+refName&&context.workflowSha===context.sha&&
    context.workflowRef===context.repository+'/'+contract.workflowPath+'@'+context.ref,
    'Wrong or unsupported trusted workflow branch ref')
  const allowedRunPaths=[contract.workflowPath,contract.workflowPath+'@'+refName,contract.workflowPath+'@'+context.ref]
  const lanes=Object.keys(contract.jobs)
  requireOk(lanes.length===16&&new Set(Object.values(contract.jobs)).size===lanes.length&&
    eq(lanes,ALL),'Invalid reviewed lane names')
  requireOk(workflow.path===contract.workflowPath&&id(workflow.id)===id(run.workflow_id),'Wrong workflow')
  requireOk(id(run.id)===runId&&id(run.run_attempt)===attempt&&id(run.repository?.id)===repoId&&id(run.head_repository?.id)===repoId&&
    run.event==='workflow_dispatch'&&run.head_sha===context.sha&&run.head_branch===refName&&allowedRunPaths.includes(run.path),'Wrong API run/attempt/repository/head')
  requireOk(run.status==='in_progress'||(run.status==='completed'&&run.conclusion==='success'),'Unexpected workflow attempt state')
  const runStart=ts(run.run_started_at)
  requireOk(Array.isArray(jobs)&&new Set(jobs.map(j=>id(j.id))).size===jobs.length,'Duplicate API job ID')
  const knownNames=[...Object.values(contract.jobs),contract.aggregateName]
  requireOk(typeof contract.aggregateName==='string'&&new Set(knownNames).size===knownNames.length&&
    jobs.length===knownNames.length&&jobs.every(j=>knownNames.includes(j.name)),'Missing or unexpected API attempt job')
  const aggregate=once(jobs,j=>j.name===contract.aggregateName,'Missing/duplicate aggregate job')
  requireOk(id(aggregate.run_id)===runId&&aggregate.head_sha===context.sha&&(aggregate.head_branch===undefined||aggregate.head_branch===refName)&&
    (aggregate.run_attempt===undefined||id(aggregate.run_attempt)===attempt)&&
    (aggregate.status==='in_progress'||(aggregate.status==='completed'&&aggregate.conclusion==='success')),'Invalid aggregate job attempt')
  const aggregateStart=ts(aggregate.started_at)
  requireOk(runStart<=aggregateStart,'Aggregate predates workflow attempt')
  requireOk(Array.isArray(artifacts)&&new Set(artifacts.map(a=>id(a.id))).size===artifacts.length,'Duplicate API artifact ID')
  requireOk(sameKeys(needs,lanes),'Missing or unexpected needs identity')
  const prefix='combined-q1-'+runId+'-'+attempt+'-'
  const current=artifacts.filter(x=>typeof x.name==='string'&&x.name.startsWith(prefix))
  requireOk(current.length===lanes.length&&new Set(current.map(x=>x.name)).size===lanes.length,'Unexpected/missing/duplicate current-attempt artifact name')
  const bound=[]
  const artifactIds=new Set()
  for(const lane of lanes){
    const need=needs[lane]
    requireOk(need?.result==='success'&&sameKeys(need.outputs,['artifact_id','artifact_digest']),'Unsuccessful or unavailable job result '+lane)
    requireOk(typeof need.outputs.artifact_id==='string','Upload action artifact ID must be a decimal string '+lane)
    const claimedId=id(need.outputs.artifact_id),claimedDigest=need.outputs.artifact_digest
    requireOk(digest(claimedDigest)&&!artifactIds.has(claimedId),'Missing/duplicate upload action output '+lane)
    artifactIds.add(claimedId)
    const job=once(jobs,j=>j.name===contract.jobs[lane],'Missing or duplicate API job '+lane)
    requireOk(id(job.run_id)===runId&&job.head_sha===context.sha&&(job.head_branch===undefined||job.head_branch===refName)&&(job.run_attempt===undefined||id(job.run_attempt)===attempt)&&
      job.status==='completed'&&job.conclusion==='success','API job did not succeed in exact attempt '+lane)
    const exec=goodStep(job,contract.executeStep),upload=goodStep(job,contract.uploadStep)
    requireOk(exec.number<upload.number&&runStart<=ts(job.started_at)&&ts(job.started_at)<=ts(exec.started_at)&&ts(exec.started_at)<=ts(exec.completed_at)&&
      ts(exec.completed_at)<=ts(upload.started_at)&&ts(upload.started_at)<=ts(upload.completed_at)&&ts(upload.completed_at)<=ts(job.completed_at)&&ts(job.completed_at)<=aggregateStart,'Invalid API execution/upload step chronology '+lane)
    const artifact=once(current,a=>a.name===prefix+lane,'Missing artifact '+lane)
    requireOk(id(artifact.id)===claimedId&&artifact.digest==='sha256:'+claimedDigest&&artifact.expired===false&&
      id(artifact.workflow_run?.id)===runId&&id(artifact.workflow_run?.repository_id)===repoId&&
      id(artifact.workflow_run?.head_repository_id)===repoId&&artifact.workflow_run?.head_sha===context.sha&&artifact.workflow_run?.head_branch===refName,
      'Wrong API artifact binding '+lane)
    requireOk(Number.isSafeInteger(artifact.size_in_bytes)&&artifact.size_in_bytes>0&&artifact.size_in_bytes<=archiveLimit(lane),
      'Artifact exceeds receipt archive bound '+lane)
    const created=ts(artifact.created_at),uploadStart=ts(upload.started_at),uploadEnd=ts(upload.completed_at)
    // Observed artifact timestamps are whole seconds. Round only the upload
    // comparison outwards to that precision; preserve strict run/job/step
    // chronology, and if artifact precision is finer, require exact bounds.
    const wholeSecond=created%1000===0
    const first=wholeSecond?Math.floor(uploadStart/1000)*1000:uploadStart
    const last=wholeSecond?Math.ceil(uploadEnd/1000)*1000:uploadEnd
    requireOk(created>=runStart&&created>=first&&created<=last,
      'Artifact creation outside claimed job upload step or attempt '+lane)
    bound.push({lane,jobId:id(job.id),artifactId:claimedId,artifactName:prefix+lane,digest:claimedDigest,size:artifact.size_in_bytes,artifactCreatedAt:artifact.created_at,
      jobStartedAt:job.started_at,jobCompletedAt:job.completed_at,executeStartedAt:exec.started_at,executeCompletedAt:exec.completed_at,uploadStartedAt:upload.started_at,uploadCompletedAt:upload.completed_at})
  }
  return {authority:'shadow-only',runId,attempt,headSha:context.sha,repoId,workflowId:id(workflow.id),runStartedAt:run.run_started_at,
    aggregateJobId:id(aggregate.id),aggregateStartedAt:aggregate.started_at,artifacts:bound}
}

export function combinedGithubContext(env=process.env){
 const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8'))
 need(env.GITHUB_ACTIONS==='true'&&env.GITHUB_EVENT_NAME==='workflow_dispatch','Shadow metadata available only for actual manual workflow')
 need(typeof env.GITHUB_REPOSITORY==='string'&&/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPOSITORY),'Invalid GitHub repository context')
 need(env.GITHUB_REF_TYPE==='branch'&&typeof env.GITHUB_REF_NAME==='string'&&env.GITHUB_REF==='refs/heads/'+env.GITHUB_REF_NAME&&
   env.GITHUB_WORKFLOW_SHA===env.GITHUB_SHA&&env.GITHUB_WORKFLOW_REF===env.GITHUB_REPOSITORY+'/'+combinedProviderContract.workflowPath+'@'+env.GITHUB_REF,
   'Wrong actual workflow checkout/ref')
 need(String(event.repository?.id)===env.GITHUB_REPOSITORY_ID,'Dispatch repository differs')
 return {repository:env.GITHUB_REPOSITORY,repoId:env.GITHUB_REPOSITORY_ID,runId:env.GITHUB_RUN_ID,
   attempt:env.GITHUB_RUN_ATTEMPT,event:env.GITHUB_EVENT_NAME,sha:env.GITHUB_SHA,expectedSha:event.inputs?.expected_sha,
   ref:env.GITHUB_REF,refName:env.GITHUB_REF_NAME,refType:env.GITHUB_REF_TYPE,workflowRef:env.GITHUB_WORKFLOW_REF,workflowSha:env.GITHUB_WORKFLOW_SHA}
}
async function boundedBody(response,max){
 need(response.ok&&response.body,'Artifact download did not succeed')
 const chunks=[];let size=0
 for await(const chunk of response.body){
  size+=chunk.byteLength
  need(size<=max,'API result exceeded bound')
  chunks.push(chunk)
 }
 return Buffer.concat(chunks)
}
async function jsonGet(url,headers){
 const r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(30000)})
 need(r.status===200,'GitHub metadata request failed: '+r.status)
 return JSON.parse((await boundedBody(r,8*1024*1024)).toString('utf8'))
}
async function listAll(url,field,headers){
 const rows=[];let total
 for(let page=1;page<=20;page++){
  const response=await jsonGet(url+'?per_page=100&page='+page,headers)
  need(Number.isSafeInteger(response.total_count)&&response.total_count>=0&&Array.isArray(response[field]),'Malformed GitHub metadata page')
  if(total===undefined)total=response.total_count
  need(response.total_count===total,'GitHub metadata collection changed during read')
  rows.push(...response[field])
  need(rows.length<=total,'GitHub metadata collection overflow')
  if(rows.length===total)return rows
  need(response[field].length===100,'Incomplete GitHub metadata page')
 }
 throw Error('GitHub metadata pagination exceeded bounded scope')
}
function secureRedirect(response){
 const value=response.headers.get('location')
 need(typeof value==='string','GitHub archive redirect missing')
 const url=new URL(value)
 need(url.protocol==='https:'&&!url.username&&!url.password,'Unsafe archive redirect')
 return url
}
async function fetchArchive(api,artifactId,headers,max){
 let response=await fetch(api+'/actions/artifacts/'+artifactId+'/zip',{headers,redirect:'manual',signal:AbortSignal.timeout(30000)})
 need(response.status===302,'Expected GitHub artifact archive redirect')
 // Only GitHub's API response supplies the signed location. Never forward authorization.
 let url=secureRedirect(response)
 for(let i=0;i<4;i++){
  response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(30000)})
  if([301,302,303,307,308].includes(response.status)){url=secureRedirect(response);continue}
  need(response.status===200,'Artifact archive download failed: '+response.status)
  return boundedBody(response,max)
 }
 throw Error('Too many artifact archive redirects')
}
function planScope(plan,context){
  need(plan&&plan.schema==='combined-q1-role-plan/2'&&plan.authority==='shadow-only'&&plan.promotionAllowed===false&&
    plan.qualification==='HELD_PENDING_REAL_PROVIDER_SOURCE_NATIVE_EFFECTS_AND_ORACLE'&&eq(plan.roles?.map(x=>x.id),ALL),'Wrong combined role matrix')
  need(plan.run?.repository===context.repository&&plan.run?.runId===String(context.runId)&&plan.run?.attempt===String(context.attempt)&&
    plan.run?.workflowSha===context.sha&&plan.subject?.executed?.commit===context.sha&&context.repository==='adamnoden/architecture','Plan differs from actual run')
  for(const [i,r] of plan.roles.entries()){
    const kind=i<4?(i===3?'core-direct-oracle':'core-candidate'):i<10?(i===9?'str-direct-oracle':'str-candidate'):i<15?(i===14?'rh-direct-oracle':'rh-candidate'):'ordinary-full-oracle'
    const format=i<4?'core-receipt-json':i<10?'str-raw-command-zip':i<15?'rh-q1-receipt-json':'ordinary-full-raw-zip'
    need(r.role===kind&&r.format===format&&r.jobName===combinedProviderContract.jobs[r.id]&&r.artifactName==='combined-q1-'+context.runId+'-'+context.attempt+'-'+r.id,'Role identity differs: '+r.id)
  }
  need(eq(plan.roles.at(-1).commands,[['npm','run','check']]),'Ordinary oracle relabelled')
}
export function verifyCombinedMetadata({plan,context,workflow,run,jobs,artifacts,needs}){
  planScope(plan,context)
  // Source/approval independently checked by actual combined role verifier.
  return verifyCombinedMetadataV1Derived({context,contract:combinedProviderContract,workflow,run,jobs,artifacts,needs})
}
function sha256(b){return createHash('sha256').update(b).digest('hex')}
export function bindCombinedArchiveBytes({plan,metadata,archives}){
  need(metadata&&metadata.authority==='shadow-only'&&metadata.headSha===plan.subject.executed.commit&&metadata.runId===plan.run.runId&&metadata.attempt===plan.run.attempt&&
    eq(metadata.artifacts?.map(x=>x.lane),ALL)&&archives instanceof Map&&eq([...archives.keys()],ALL),'Missing exact combined archive set')
  const {runId,attempt,headSha}=metadata
  const jobs=[],artifacts=[],needs={},payloads=[],timings=[]
  let total=0
  for(const [i,b] of metadata.artifacts.entries()){
    const role=plan.roles[i],raw=archives.get(b.lane)
    need(b.artifactName===role.artifactName&&b.lane===role.id&&Buffer.isBuffer(raw)&&raw.length===b.size&&raw.length>0&&raw.length<=archiveLimit(b.lane)&&sha256(raw)===b.digest,'Raw archive bytes differ: '+b.lane)
    total+=raw.length
    need(total<=1024*MiB,'Total archive retention exceeds reviewed memory bound')
    jobs.push({name:role.jobName,jobId:b.jobId,runId,attempt,headSha,conclusion:'success',executeSuccess:true,uploadSuccess:true})
    artifacts.push({name:role.artifactName,artifactId:b.artifactId,jobId:b.jobId,runId,attempt,headSha,expired:false,sha256:b.digest})
    needs[role.id]={result:'success',artifactId:b.artifactId,sha256:b.digest}
    // This is a receipt *envelope*, not a claim decoded payload has passed.
    // Exact bytes were independently obtained/hash-bound above; downstream
    // role adapters must verify each internal native/source manifest identity.
    payloads.push({lane:role.id,format:role.format,artifactId:b.artifactId,sha256:b.digest,runId,attempt,headSha,
      reviewedCommit:plan.subject.reviewed.commit,executedTree:plan.subject.executed.tree,
      executionBasisSHA:plan.subject.executionBasisSHA,approvalSHA:plan.subject.approvalSHA})
    const {jobStartedAt,jobCompletedAt,executeStartedAt,executeCompletedAt,uploadStartedAt,uploadCompletedAt}=b
    timings.push({lane:b.lane,jobId:b.jobId,runId,attempt,headSha,artifactId:b.artifactId,sha256:b.digest,jobStartedAt,jobCompletedAt,executeStartedAt,executeCompletedAt,uploadStartedAt,uploadCompletedAt})
  }
  const provider={run:{repository:plan.run.repository,runId,attempt,headSha,workflowPath:combinedProviderContract.workflowPath},jobs,artifacts,needs,payloads}
  return {provider,timings,qualification:'ARCHIVE_TRANSPORT_BINDING_ONLY_SOURCE_AND_NATIVE_PAYLOADS_SEPARATELY_REQUIRED'}
}
// Re-observation compares immutable provider identities, not changing state
// such as in_progress -> completed success. Shared by live and fixture paths.
function requireRepeatedMetadata(before,after){
  need(eq(before,after),'Provider metadata changed during raw archive collection')
  return true
}
export async function authenticateCombinedProvider({plan,needs}){
 const context=combinedGithubContext(),apiRoot=process.env.GITHUB_API_URL,token=process.env.GH_TOKEN
 need(apiRoot==='https://api.github.com','Unexpected GitHub API origin')
 need(typeof token==='string'&&token.length>0,'Missing actions:read token')
 planScope(plan,context)
 need(typeof context.repository==='string'&&/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(context.repository)&&
   /^[1-9][0-9]*$/.test(context.runId)&&/^[1-9][0-9]*$/.test(context.attempt),'Invalid API context fields')
 const api=apiRoot+'/repos/'+context.repository
 const headers={Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'}
 const workflow=await jsonGet(api+'/actions/workflows/'+encodeURIComponent(combinedProviderContract.workflowPath.split('/').at(-1)),headers)
 const run=await jsonGet(api+'/actions/runs/'+context.runId+'/attempts/'+context.attempt,headers)
 const jobs=await listAll(api+'/actions/runs/'+context.runId+'/attempts/'+context.attempt+'/jobs','jobs',headers)
 const artifacts=await listAll(api+'/actions/runs/'+context.runId+'/artifacts','artifacts',headers)
 const metadata=verifyCombinedMetadata({plan,context,workflow,run,jobs,artifacts,needs})
 need(metadata.artifacts.reduce((n,b)=>n+b.size,0)<=1024*MiB,'Total archive retention exceeds reviewed memory bound')
 const archives=new Map()
 for(const b of metadata.artifacts){
   const raw=await fetchArchive(api,b.artifactId,headers,b.size)
   need(raw.length===b.size&&sha256(raw)===b.digest,'Downloaded raw archive identity differs: '+b.lane)
   archives.set(b.lane,raw)
 }
 // Re-observe provider metadata after download; no stale jobs/needs/retry or
 // artifact substitution accepted, including a changed upload/size/digest.
 const again=verifyCombinedMetadata({plan,context,workflow:await jsonGet(api+'/actions/workflows/'+encodeURIComponent(combinedProviderContract.workflowPath.split('/').at(-1)),headers),
   run:await jsonGet(api+'/actions/runs/'+context.runId+'/attempts/'+context.attempt,headers),
   jobs:await listAll(api+'/actions/runs/'+context.runId+'/attempts/'+context.attempt+'/jobs','jobs',headers),
   artifacts:await listAll(api+'/actions/runs/'+context.runId+'/artifacts','artifacts',headers),needs})
 requireRepeatedMetadata(metadata,again)
 return {...bindCombinedArchiveBytes({plan,metadata,archives}),archives,qualification:'ACTUAL_PROVIDER_TRANSPORT_AUTHENTICATED_NATIVE_PAYLOAD_SOURCE_AND_EFFECTS_SEPARATELY_REQUIRED'}
}
