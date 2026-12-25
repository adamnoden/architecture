import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {verifyShadowMetadata} from './shadow-metadata-core.mjs'
const need=(v,m)=>{if(!v)throw Error(m)}
const lanes=['core','str','rh-1','rh-2','rh-3','rh-4','monolith','rh-oracle']
export const shadowContract={
 workflowPath:'.github/workflows/shadow-compiler-health.yml',
 jobs:Object.fromEntries(lanes.map(lane=>[lane,'Shadow compiler / '+lane])),
 aggregateName:'Shadow compiler / authenticated comparison',
 executeStep:'Execute isolated comparison',uploadStep:'Upload exact shadow receipt',
}
export function githubContext(env=process.env){
 const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8'))
 need(env.GITHUB_ACTIONS==='true'&&env.GITHUB_EVENT_NAME==='workflow_dispatch','Shadow metadata available only for actual manual workflow')
 need(typeof env.GITHUB_REPOSITORY==='string'&&/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPOSITORY),'Invalid GitHub repository context')
 need(env.GITHUB_REF_TYPE==='branch'&&typeof env.GITHUB_REF_NAME==='string'&&env.GITHUB_REF==='refs/heads/'+env.GITHUB_REF_NAME&&
   env.GITHUB_WORKFLOW_SHA===env.GITHUB_SHA&&env.GITHUB_WORKFLOW_REF===env.GITHUB_REPOSITORY+'/'+shadowContract.workflowPath+'@'+env.GITHUB_REF,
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
async function fetchArchive(api,artifactId,headers){
 let response=await fetch(api+'/actions/artifacts/'+artifactId+'/zip',{headers,redirect:'manual',signal:AbortSignal.timeout(30000)})
 need(response.status===302,'Expected GitHub artifact archive redirect')
 // Only GitHub's API response supplies the signed location. Never forward authorization.
 let url=secureRedirect(response)
 for(let i=0;i<4;i++){
  response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(30000)})
  if([301,302,303,307,308].includes(response.status)){url=secureRedirect(response);continue}
  need(response.status===200,'Artifact archive download failed: '+response.status)
  return boundedBody(response,4*1024*1024)
 }
 throw Error('Too many artifact archive redirects')
}
export function decodeReceiptArchive(bytes,expectedDigest,scratch){
 need(bytes.length>0&&bytes.length<=4*1024*1024,'Invalid archive size')
 need(createHash('sha256').update(bytes).digest('hex')===expectedDigest,'Artifact ZIP digest mismatch')
 const path=join(scratch,'receipt.zip')
 writeFileSync(path,bytes,{flag:'wx'})
 const listing=execFileSync('unzip',['-Z1',path],{encoding:'utf8',timeout:10000,maxBuffer:1024*1024})
 need(listing==='receipt.json\n','Unexpected ZIP entry/count/path; never extract arbitrary archive')
 const raw=execFileSync('unzip',['-p',path,'receipt.json'],{encoding:'utf8',timeout:10000,maxBuffer:8*1024*1024})
 const receipt=JSON.parse(raw)
 need(raw===JSON.stringify(receipt,null,2)+'\n','Receipt JSON differs from canonical runner encoding')
 return receipt
}
export async function authenticateAndReadShadowReceipts({needs,context=githubContext(),apiRoot=process.env.GITHUB_API_URL,token=process.env.GH_TOKEN}){
 need(apiRoot==='https://api.github.com','Unexpected GitHub API origin')
 need(typeof token==='string'&&token.length>0,'Missing actions:read token')
 need(typeof context.repository==='string'&&/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(context.repository)&&
   /^[1-9][0-9]*$/.test(context.runId)&&/^[1-9][0-9]*$/.test(context.attempt),'Invalid API context fields')
 const api=apiRoot+'/repos/'+context.repository
 const headers={Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'}
 const workflow=await jsonGet(api+'/actions/workflows/'+encodeURIComponent(shadowContract.workflowPath.split('/').at(-1)),headers)
 const run=await jsonGet(api+'/actions/runs/'+context.runId+'/attempts/'+context.attempt,headers)
 const jobs=await listAll(api+'/actions/runs/'+context.runId+'/attempts/'+context.attempt+'/jobs','jobs',headers)
 const artifacts=await listAll(api+'/actions/runs/'+context.runId+'/artifacts','artifacts',headers)
 const metadata=verifyShadowMetadata({context,contract:shadowContract,workflow,run,jobs,artifacts,needs})
 const receipts=[]
 for(const binding of metadata.artifacts){
  const scratch=mkdtempSync(join(tmpdir(),'shadow-receipt-verify-'))
  try{
   const bytes=await fetchArchive(api,binding.artifactId,headers)
   const receipt=decodeReceiptArchive(bytes,binding.digest,scratch)
   // Content is still untrusted. Only later source-bound receipt validation can accept it.
   receipts.push({lane:binding.lane,receipt})
  }finally{rmSync(scratch,{recursive:true,force:true})}
 }
 return {metadata,receipts}
}
