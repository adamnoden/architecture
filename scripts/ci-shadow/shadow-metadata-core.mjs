const own=(o,k)=>Object.hasOwn(o,k)
const object=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const requireOk=(x,m)=>{if(!x)throw Error(m)}
const id=v=>{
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
export function verifyShadowMetadata({context,contract,workflow,run,jobs,artifacts,needs}){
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
  requireOk(lanes.length===8&&new Set(Object.values(contract.jobs)).size===lanes.length&&
    ['core','str','rh-1','rh-2','rh-3','rh-4','monolith','rh-oracle'].every(x=>lanes.includes(x)),'Invalid reviewed lane names')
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
  const prefix='shadow-health-'+runId+'-'+attempt+'-'
  const current=artifacts.filter(x=>typeof x.name==='string'&&x.name.startsWith(prefix))
  requireOk(current.length===lanes.length&&new Set(current.map(x=>x.name)).size===lanes.length,'Unexpected/missing/duplicate current-attempt artifact name')
  const bound=[]
  const artifactIds=new Set()
  for(const lane of lanes){
    const need=needs[lane]
    requireOk(need?.result==='success'&&sameKeys(need.outputs,['artifact_id','artifact_digest']),'Unsuccessful or unavailable job result '+lane)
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
    requireOk(Number.isSafeInteger(artifact.size_in_bytes)&&artifact.size_in_bytes>0&&artifact.size_in_bytes<=4*1024*1024,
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
    bound.push({lane,jobId:id(job.id),artifactId:claimedId,artifactName:prefix+lane,digest:claimedDigest,
      jobStartedAt:job.started_at,jobCompletedAt:job.completed_at,executeStartedAt:exec.started_at,executeCompletedAt:exec.completed_at,uploadStartedAt:upload.started_at,uploadCompletedAt:upload.completed_at})
  }
  return {authority:'shadow-only',runId,attempt,headSha:context.sha,repoId,artifacts:bound}
}

/** Bound native command-duration claims by the independently authenticated job
 * and step intervals. GitHub API timestamps have second-level granularity;
 * allow at most 2s rounding error, not an unbounded receipt clock. */
export function validateShadowTiming(rows){
  const ids=['core','str','rh-1','rh-2','rh-3','rh-4','monolith','rh-oracle']
  requireOk(Array.isArray(rows)&&rows.length===ids.length&&
    new Set(rows.map(r=>r?.lane)).size===ids.length&&rows.every(r=>object(r)&&ids.includes(r.lane)),
    'Missing, duplicate or unexpected authenticated timing lane')
  const jobs=rows.map(row=>{
    const start=ts(row.jobStartedAt),end=ts(row.jobCompletedAt)
    const executeStart=ts(row.executeStartedAt),executeEnd=ts(row.executeCompletedAt)
    const uploadStart=ts(row.uploadStartedAt),uploadEnd=ts(row.uploadCompletedAt)
    requireOk(start<=executeStart&&executeStart<=executeEnd&&executeEnd<=uploadStart&&
      uploadStart<=uploadEnd&&uploadEnd<=end,'Malformed authenticated timing sequence')
    const jobWallMs=end-start,executionStepWallMs=executeEnd-executeStart
    requireOk(Number.isFinite(row.bodyMs)&&row.bodyMs>=0&&row.bodyMs<=executionStepWallMs+2000&&
      executionStepWallMs<=jobWallMs+2000,'Receipt timing exceeds authenticated job/step interval')
    return {...row,jobWallMs,executionStepWallMs}
  })
  const shards=jobs.filter(row=>row.lane!=='monolith'&&row.lane!=='rh-oracle')
  // Observed span measures earliest shard job start to last shard job finish,
  // including setup/upload and staggered starts; queue before first start is
  // not measured and this is not the idealised longest parallel body.
  const observedShardWallSpanMs=Math.max(...shards.map(r=>ts(r.jobCompletedAt)))-
    Math.min(...shards.map(r=>ts(r.jobStartedAt)))
  return {jobs,observedShardWallSpanMs}
}
