// Additive Q1 shadow candidate. No protected or V1 authority.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,realpathSync,lstatSync} from 'node:fs'
import {buildShadowExecutionPlan} from './partition-planner.mjs'
import {validateShadowReceipt,parityReports} from './shadow-receipt-core.mjs'
const REVIEW_SHA='65b5e675a64c4bbbf0b9bf19fb08f83a3165fb4b998c676650e57a078d7de1c8'
const REVIEW_GIT='6d7a2db79b81d77704c6abe273a4044a54f6debc'
const REVIEW_PATH='scripts/ci-shadow/q1-combined/rh/weighted-rh-q1-reviewed.json'
const RH=/^compiler\/reference-house\/[A-Za-z0-9_.-]+\.test\.ts$/
const STR=/^project\/str\/studies\/[A-Za-z0-9_.-]+\.test\.mjs$/
const pathScopes=[['compiler/reference-house/','.test.ts',RH],['project/str/studies/','.test.mjs',STR]]
// Discover every direct suffix-match before deciding it is canonical. Unknown,
// hidden, oddly named and nonregular suffix candidates are rejection, not omission.
export function isQ1DirectTestCandidate(path){
  return typeof path==='string'&&pathScopes.some(([prefix,suffix])=>path.startsWith(prefix)&&path.endsWith(suffix)&&!path.slice(prefix.length).includes('/'))
}
export function assertQ1CanonicalTestPath(path){
  need(isQ1DirectTestCandidate(path)&&pathScopes.some(([prefix,suffix,pattern])=>path.startsWith(prefix)&&!path.slice(prefix.length).startsWith('.')&&pattern.test(path)),'Q1 unsupported direct test path '+path)
  return path
}
export function assertQ1RegularMode(stat,path){
  need(stat.isFile()&&!stat.isSymbolicLink()&&Number.isSafeInteger(stat.mode)&&(stat.mode&0o111)===0,'Q1 nonregular or executable 100644 disk source '+path)
}
const pin=/^[a-f0-9]{40}$/
const ids=['core','str','rh-1','rh-2','rh-3','rh-4','monolith','rh-oracle']
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const cmp=(a,b)=>a<b?-1:a>b?1:0
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x))
function parseReview(bytes){
  need(Buffer.isBuffer(bytes)&&sha(bytes)===REVIEW_SHA&&gitBlob(bytes)===REVIEW_GIT,'Unreviewed Q1 manifest bytes')
  const r=JSON.parse(bytes.toString('utf8'))
  need(keys(r,['schema','authority','reviewedBase','reviewedTree','packageBlob','lockBlob','nodeVersionBlob','columns','rows'])&&r.schema==='ci-health-weighted-rh-q1-review/1'&&r.authority==='shadow-only','Q1 wrong schema/authority')
  need(['reviewedBase','reviewedTree','packageBlob','lockBlob','nodeVersionBlob'].every(k=>pin.test(r[k])),'Q1 invalid source pins')
  need(eq(r.columns,['path','blob','mode','size','durationMs-or-null'])&&Array.isArray(r.rows)&&r.rows.length===320,'Q1 wrong row shape')
  const paths=r.rows.map(x=>assertQ1CanonicalTestPath(x[0]))
  need(eq(paths,[...new Set(paths)].sort(cmp)),'Q1 noncanonical inventory order/duplicate')
  need(r.rows.every(x=>Array.isArray(x)&&x.length===5&&pin.test(x[1])&&x[2]==='100644'&&Number.isSafeInteger(x[3])&&x[3]>0&&((RH.test(x[0])&&Number.isSafeInteger(x[4])&&x[4]>=0)||(STR.test(x[0])&&x[4]===null))),'Q1 invalid inventory row')
  need(r.rows.filter(x=>RH.test(x[0])).length===256&&r.rows.filter(x=>STR.test(x[0])).length===64,'Q1 exact inventory changed')
  return r
}
function assertCurrent(review,observed,identity){
  need(keys(observed,['packageBlob','lockBlob','nodeVersionBlob','rows'])&&Array.isArray(observed.rows),'Q1 current observation shape')
  for(const k of ['packageBlob','lockBlob','nodeVersionBlob'])need(observed[k]===review[k],'Q1 changed '+k)
  need(identity.packageBlob===review.packageBlob&&identity.lockBlob===review.lockBlob,'Q1 run dependency identity differs')
  need(eq(observed.rows,review.rows.map(row=>row.slice(0,4))),'Q1 unreviewed current test inventory')
}
const model=rows=>{
  const slots=[0,0,0]
  for(const r of [...rows].sort((a,b)=>cmp(a[0],b[0]))){
    const i=slots.indexOf(Math.min(...slots))
    slots[i]+=r[4]+5000
  }
  return Math.max(...slots)
}
const vector=lanes=>lanes.map(model).sort((a,b)=>b-a)
const better=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i];return false}
function partition(review){
  let lanes=Array.from({length:4},()=>[]),sums=[0,0,0,0]
  const rows=review.rows.filter(r=>RH.test(r[0]))
  for(const r of [...rows].sort((a,b)=>b[4]-a[4]||cmp(a[0],b[0]))){
    const k=sums.indexOf(Math.min(...sums))
    lanes[k].push(r);sums[k]+=r[4]+5000
  }
  // Advisory model only: three lexical Node slots, 5s assumed startup per file.
  // Strictly decreasing descending vector; bounded deterministic first tie.
  for(let iter=0;iter<64;iter++){
    const current=vector(lanes),worst=lanes.map(model).indexOf(current[0])
    let best=current,chosen=null
    for(const r of [...lanes[worst]].sort((a,b)=>cmp(a[0],b[0]))){
      if(lanes[worst].length<2)continue
      for(let to=0;to<4;to++){
        if(to===worst)continue
        const next=lanes.map(x=>x.slice())
        next[worst]=next[worst].filter(x=>x!==r);next[to].push(r)
        const v=vector(next)
        if(better(v,best)){best=v;chosen=next}
      }
    }
    if(!chosen)break
    lanes=chosen
  }
  return lanes.map((rows,i)=>({id:'rh-'+(i+1),files:rows.map(r=>r[0]).sort(cmp),modelMs:model(rows)}))
}
export function buildQ1WeightedPlan(scripts,observed,identity,reviewBytes){
  const review=parseReview(reviewBytes)
  assertCurrent(review,observed,identity)
  const inventory=review.rows.filter(r=>RH.test(r[0])).map(r=>r[0])
  const base=buildShadowExecutionPlan(scripts,inventory,identity)
  const weighted=partition(review)
  const lanes=base.lanes.map(l=>{
    const w=weighted.find(x=>x.id===l.id)
    return w?{id:l.id,files:w.files,commands:[['node','--import','tsx','--test',...w.files]]}:l
  })
  const all=lanes.filter(l=>/^rh-[1-4]$/.test(l.id)).flatMap(l=>l.files)
  need(eq(lanes.map(l=>l.id),ids)&&eq([...all].sort(cmp),inventory)&&new Set(all).size===256,'Q1 partition coverage failure')
  need(lanes.filter(l=>/^rh-[1-4]$/.test(l.id)).every(l=>l.files.length>0),'Q1 empty worker')
  return {...base,schema:'ci-health-weighted-rh-q1-plan/1',reviewSha256:REVIEW_SHA,lanes,
    timingModel:{authority:'advisory-only',slots:3,assumedStartupMs:5000,lanes:weighted.map(w=>({id:w.id,modelMs:w.modelMs}))},promotionAllowed:false}
}
// Only call after independently authenticated existing V1 run/job/artifact bytes;
// metadata must establish exactly these eight lane successes. This pure contract
// never promotes a shadow comparison and cannot itself authenticate a provider.
export function q1ExecutionProof(plan,observed,reviewBytes,helperBytes){
  parseReview(reviewBytes)
  need(Buffer.isBuffer(helperBytes)&&helperBytes.length>0,'Q1 missing actual executable bytes')
  need(plan.schema==='ci-health-weighted-rh-q1-plan/1'&&plan.reviewSha256===REVIEW_SHA&&plan.promotionAllowed===false,'Q1 unexpected execution mode/plan')
  return {schema:'ci-health-weighted-rh-q1-execution-proof/1',authority:'shadow-only',mode:'weighted-rh-q1',
    helperSha256:sha(helperBytes),helperGitBlob:gitBlob(helperBytes),reviewSha256:sha(reviewBytes),reviewGitBlob:gitBlob(reviewBytes),
    planSha256:sha(Buffer.from(JSON.stringify(plan))),observedInventorySha256:sha(Buffer.from(JSON.stringify(observed.rows)))}
}
export function verifyQ1WeightedReceipts(scripts,observed,identity,reviewBytes,proposed,receipts,jobResults,helpers,runtime,runnerTemp,helperBytes){
  const plan=buildQ1WeightedPlan(scripts,observed,identity,reviewBytes)
  need(eq(proposed,plan),'Q1 plan differs from independent exact source replan')
  need(keys(jobResults,ids)&&ids.every(id=>jobResults[id]==='success'),'Q1 missing or failed job')
  need(Array.isArray(receipts)&&eq(receipts.map(r=>r?.lane),ids),'Q1 missing, duplicate, foreign or reordered receipt')
  const expectedProof=q1ExecutionProof(plan,observed,reviewBytes,helperBytes)
  const fields=['schema','authority','identity','lane','commands','files','executions','report','runtime','helpers','instrumentation','events','q1ExecutionProof']
  const stripped=receipts.map(r=>{
    need(keys(r,fields)&&keys(r.q1ExecutionProof,Object.keys(expectedProof))&&eq(r.q1ExecutionProof,expectedProof),'Q1 execution proof differs from independently observed helper/review/plan/inventory')
    const {q1ExecutionProof:verified,...base}=r
    return base
  })
  const by=new Map(stripped.map(r=>[r.lane,r]))
  const projections=Object.fromEntries(ids.map(id=>[id,validateShadowReceipt(plan,id,by.get(id),helpers,runtime,runnerTemp)]))
  need(eq(projections.monolith.commands,[['npm','run','check']])&&projections.monolith.summary===null,'Q1 monolith missing')
  need(parityReports(by.get('rh-oracle').report,['rh-1','rh-2','rh-3','rh-4'].map(id=>by.get(id).report))===true,'Q1 oracle parity failed')
  return {authority:'shadow-only',promotionAllowed:false,projections}
}
const git=(...args)=>execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',...args],{encoding:'utf8',maxBuffer:32*1024*1024})
function diskBlob(path){assertQ1RegularMode(lstatSync(path),String(path));const b=readFileSync(path);return [gitBlob(b),b.length]}
function requireHeadRegular(path){need(git('ls-tree','HEAD','--',path).startsWith('100644 blob '),'Q1 nonregular or executable HEAD source '+path)}
function checkClean(){
  need(!git('status','--porcelain=v1','--untracked-files=all').trim(),'Q1 dirty checkout')
  need(!git('ls-files','-v','-z').split('\0').filter(Boolean).some(x=>/^[a-zS]/.test(x)),'Q1 hidden assume-unchanged/skip-worktree source')
}
// Independently observe actual current commit, source and raw bytes. Repeat
// before/after execution alongside existing V1 sourceInputs/runtime checks.
export function readQ1CurrentSource(identity,reviewBytes){
  const r=parseReview(reviewBytes)
  need(process.env.CI_SHADOW_Q1_WEIGHTED==='1','Q1 explicit shadow opt-in absent')
  need(git('rev-parse','--show-toplevel').trim()===realpathSync(process.cwd())&&git('rev-parse','HEAD').trim()===identity.mergeSha,'Q1 wrong checkout')
  checkClean()
  requireHeadRegular('scripts/ci-shadow/q1-combined/rh/weighted-rh-q1.mjs')
  requireHeadRegular(REVIEW_PATH)
  need(diskBlob(new URL(import.meta.url))[0]===git('rev-parse','HEAD:scripts/ci-shadow/q1-combined/rh/weighted-rh-q1.mjs').trim(),'Q1 executable helper differs from exact committed bytes')
  need(git('rev-parse',r.reviewedBase+'^{tree}').trim()===r.reviewedTree,'Q1 reviewed source tree differs')
  git('merge-base','--is-ancestor',r.reviewedBase,identity.mergeSha)
  need(git('rev-parse','HEAD:'+REVIEW_PATH).trim()===REVIEW_GIT&&diskBlob(REVIEW_PATH)[0]===REVIEW_GIT,'Q1 reviewed manifest not exact committed bytes')
  const rows=git('ls-tree','-r','-t','-l','-z','HEAD').split('\0').filter(Boolean).map(line=>{
    const i=line.indexOf('\t'),p=line.slice(i+1)
    if(!isQ1DirectTestCandidate(p))return null
    assertQ1CanonicalTestPath(p)
    const [mode,type,blob,size]=line.slice(0,i).trim().split(/\s+/)
    need(mode==='100644'&&type==='blob'&&pin.test(blob)&&/^\d+$/.test(size),'Q1 nonregular tree source '+p)
    const [raw,n]=diskBlob(p);need(blob===raw&&n===Number(size),'Q1 source blob/size drift '+p)
    return [p,blob,mode,n]
  }).filter(Boolean).sort((a,b)=>cmp(a[0],b[0]))
  const disk=['compiler/reference-house','project/str/studies'].flatMap(dir=>
    readdirSync(dir,{withFileTypes:true}).map(e=>({e,p:dir+'/'+e.name})).filter(x=>isQ1DirectTestCandidate(x.p)).map(x=>{
      assertQ1CanonicalTestPath(x.p)
      need(x.e.isFile(),'Q1 nonregular glob source '+x.p)
      assertQ1RegularMode(lstatSync(x.p),x.p)
      return x.p
    })).sort(cmp)
  need(eq(disk,rows.map(x=>x[0])),'Q1 disk/tree glob mismatch')
  const observed={rows}
  for(const [path,key] of [['package.json','packageBlob'],['package-lock.json','lockBlob'],['.nvmrc','nodeVersionBlob']]){
    requireHeadRegular(path)
    const [blob]=diskBlob(path);need(git('rev-parse','HEAD:'+path).trim()===blob,'Q1 dependency disk differs '+path);observed[key]=blob
  }
  checkClean()
  need(git('rev-parse','HEAD').trim()===identity.mergeSha,'Q1 checkout changed during observation')
  assertCurrent(r,observed,identity)
  return observed
}
