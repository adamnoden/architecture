// Q1 aggregate source-basis: actual selected-W observation only. Not provider auth.
// Authenticate this copied module in the trusted workflow bootstrap before import.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,realpathSync,lstatSync,fstatSync,openSync,closeSync,constants,readdirSync} from 'node:fs'
import {join,relative,sep,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const need=(v,m)=>{if(!v)throw Error(m)}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const sha=b=>createHash('sha256').update(b).digest('hex')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const gitHex=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v)
const shaHex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const id=v=>typeof v==='string'&&/^[1-9][0-9]*$/.test(v)
const exact=(v,ks)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k))
const reviewed={commit:'77a457e52ed91498c00b811cfe4cc292676625b9',tree:'bb6bdf1b87c2e5c880b689a655bce30948d01581',packageBlob:'e26920dd2c4f54ee65ecbf5ccaae62c29bc31064',lockBlob:'26468c355e680d8b25d5e8047813014225976ab4'}
const WORKFLOW='.github/workflows/shadow-core-str-rh-q1.yml'
const PREFIX='scripts/ci-shadow/q1-combined/'
const COPY_DIRS={core:'core',rh:'rh',str:'str',shared:'shared'}
const required={
 core:['partition-planner.mjs','shadow-receipt-core.mjs','shadow-runner.mjs','shadow-test-reporter.mjs','shadow-aggregate.mjs'],
 rh:['weighted-rh-q1.mjs','weighted-rh-q1-reviewed.json','partition-planner.mjs','shadow-receipt-core.mjs','shadow-runner.mjs','shadow-test-reporter.mjs','shadow-aggregate.mjs','combined-rh-adapter.mjs'],
 str:['str-manifest.json','str-contract.mjs','str-reporter.mjs','str-runtime.mjs','str-runner.mjs','str-combined-aggregate.mjs'],
 shared:['combined-role-contract.mjs','source-basis.mjs','provider-auth.mjs','archive-decoder.mjs','monolith-runner.mjs','combined-aggregate.mjs']
}
const PINS={
 package:['f13919dc3fdd8a6e2a5dc230b573f0d053e12258ad0f8af42dfdddd8de2e99ca',reviewed.packageBlob],
 lock:['f84c7e43144cc1e3d2a5537f9b25143188e9c37dae0b660befc9342dbdb02fa8',reviewed.lockBlob],
 rhReview:['65b5e675a64c4bbbf0b9bf19fb08f83a3165fb4b998c676650e57a078d7de1c8','6d7a2db79b81d77704c6abe273a4044a54f6debc'],
 strManifest:['27c23a6ed0f5c20a4ba1749fc77a5c751424b461506abbe39e8572a6f945d3b3','8ca1fb8ebf598ca01c69a8faa054628ab944bbac']
}
const cmp=(a,b)=>a<b?-1:a>b?1:0
const safe=p=>typeof p==='string'&&p.length>0&&!p.startsWith('/')&&!p.includes('\\')&&!p.split('/').some(x=>!x||x==='.'||x==='..')&&!/[\0\r\n\t]/.test(p)
const inside=(base,p)=>{const r=relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+sep)&&!r.startsWith('/')}
const strictText=b=>{need(Buffer.isBuffer(b),'Raw Buffer required');const t=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);need(Buffer.from(t).equals(b),'Noncanonical UTF8');return t}
const strictJson=b=>{const text=strictText(b),v=JSON.parse(text);need(text===JSON.stringify(v)+'\n','Noncanonical source authorization JSON');return v}
const nul=b=>{const t=strictText(b);need(t===''||t.endsWith('\0'),'Malformed NUL Git output');return t===''?[]:t.slice(0,-1).split('\0')}
const bytesPin=(b,pin,label)=>{need(Buffer.isBuffer(b)&&b.length>0&&sha(b)===pin[0]&&blob(b)===pin[1],'Raw pinned source differs: '+label);return b}
function scopedPath(path){
 if(path===WORKFLOW)return null
 need(safe(path)&&path.startsWith(PREFIX),'Unapproved source path '+path)
 const rest=path.slice(PREFIX.length).split('/')
 need(rest.length===2&&Object.hasOwn(COPY_DIRS,rest[0])&&/^[A-Za-z0-9_.-]+$/.test(rest[1])&&!rest[1].startsWith('.'),'Invalid source helper name '+path)
 return rest
}
export function parseRawDiff(data){
 const rows=nul(data);need(rows.length>0&&rows.length%2===0,'Missing/malformed actual Git delta')
 const result=[]
 for(let i=0;i<rows.length;i+=2){
  const m=rows[i].match(/^:000000 100644 (0{40}) ([a-f0-9]{40}) A$/),path=rows[i+1]
  need(m&&safe(path)&&m[2]!=='0'.repeat(40),'Unexpected actual Git delta/mode');scopedPath(path)
  result.push({path,status:'A',oldBlob:null,newBlob:m[2],mode:'100644'})
 }
 result.sort((a,b)=>cmp(a.path,b.path))
 need(new Set(result.map(x=>x.path)).size===result.length,'Duplicate actual source delta path')
 return result
}
export function validateIndexState(index,head,tags){
 const parse=(raw,pattern)=>{const rows=nul(raw).map(line=>{const m=line.match(pattern);need(m&&safe(m[3]),'Invalid tracked Git entry');return [m[3],m[1],m[2]]}).sort((a,b)=>cmp(a[0],b[0]));need(rows.length>0&&new Set(rows.map(x=>x[0])).size===rows.length,'Empty/duplicate tracked Git inventory');return rows}
 const i=parse(index,/^(100644|100755|120000) ([a-f0-9]{40}) 0\t(.+)$/)
 const h=parse(head,/^(100644|100755|120000) blob ([a-f0-9]{40})\t(.+)$/)
 need(eq(i,h),'Actual Git index differs from HEAD')
 const seen=nul(tags).map(t=>{need(t.startsWith('H ')&&safe(t.slice(2)),'Hidden/skip/assume/unmerged tracked source');return t.slice(2)}).sort(cmp)
 need(eq(seen,h.map(r=>r[0])),'Incomplete/duplicate tracked index tags')
 return h
}
export function validateSourceAuthorization({basisBytes,basisSHA,approvalBytes,approvalSHA,selected,observed,addedBytes,raw}){
 need(shaHex(basisSHA)&&shaHex(approvalSHA)&&Buffer.isBuffer(basisBytes)&&Buffer.isBuffer(approvalBytes)&&sha(basisBytes)===basisSHA&&sha(approvalBytes)===approvalSHA,'External source authorization digest differs')
 const basis=strictJson(basisBytes),approval=strictJson(approvalBytes)
 need(exact(basis,['reviewed','executed','ancestry','changes'])&&eq(basis.reviewed,reviewed)&&exact(selected,Object.keys(reviewed))&&Object.values(selected).every(gitHex)&&selected.commit!==reviewed.commit&&selected.tree!==reviewed.tree&&selected.packageBlob===reviewed.packageBlob&&selected.lockBlob===reviewed.lockBlob&&eq(basis.executed,selected)&&basis.ancestry===true,'Reviewed S / actual selected W differ')
 need(exact(approval,['schema','reviewed','executed','additions'])&&approval.schema==='combined-q1-execution-basis/2'&&eq(approval.reviewed,reviewed)&&eq(approval.executed,selected)&&Array.isArray(approval.additions),'Wrong external helper approval scope')
 const changes=approval.additions.map(x=>{
  need(exact(x,['path','status','oldBlob','newBlob','mode','rawSHA256'])&&x.status==='A'&&x.oldBlob===null&&x.mode==='100644'&&gitHex(x.newBlob)&&shaHex(x.rawSHA256),'Invalid external approved source entry')
  scopedPath(x.path);return {path:x.path,status:x.status,oldBlob:x.oldBlob,newBlob:x.newBlob,mode:x.mode}
 })
 const paths=changes.map(x=>x.path)
 need(eq(paths,[...new Set(paths)].sort(cmp))&&paths.includes(WORKFLOW)&&Object.entries(required).every(([scope,names])=>names.every(n=>paths.includes(PREFIX+scope+'/'+n))),'Missing/duplicate/unordered exact required helper paths')
 need(eq(changes,observed)&&eq(basis.changes,observed),'Actual Git delta differs from independently authorized source')
 need(addedBytes instanceof Map&&eq([...addedBytes.keys()].sort(cmp),paths),'Actual committed helper bytes inventory differs')
 for(const x of approval.additions)bytesPin(addedBytes.get(x.path),[x.rawSHA256,x.newBlob],x.path)
 need(exact(raw,Object.keys(PINS)),'Wrong raw source input inventory')
 for(const [k,p] of Object.entries(PINS))bytesPin(raw[k],p,k)
 need(addedBytes.get(PREFIX+'rh/weighted-rh-q1-reviewed.json').equals(raw.rhReview)&&addedBytes.get(PREFIX+'str/str-manifest.json').equals(raw.strManifest),'Selected W manifest differs from separately pinned review')
 return {basis,approval}
}
export function validateCopiedBytes(addedBytes,copies){
 need(addedBytes instanceof Map&&copies instanceof Map,'Raw actual copy maps required')
 const expected=[...addedBytes.keys()].filter(p=>p!==WORKFLOW).sort(cmp)
 need(eq([...copies.keys()].sort(cmp),expected),'Missing/foreign copied helper')
 for(const p of expected)need(Buffer.isBuffer(copies.get(p))&&copies.get(p).equals(addedBytes.get(p)),'Copied helper raw bytes differ: '+p)
 return true
}
export function validateAggregateContext(env,event,selected,basisSHA,approvalSHA){
 need(env.GITHUB_ACTIONS==='true'&&env.GITHUB_EVENT_NAME==='workflow_dispatch'&&env.GITHUB_JOB==='authenticated-comparison'&&env.CI_COMBINED_Q1_AGGREGATE_EXECUTE==='1'&&env.CI_SHADOW_EXECUTE==='1'&&env.CI_SHADOW_Q1_WEIGHTED==='1'&&env.GITHUB_REPOSITORY==='adamnoden/architecture'&&id(env.GITHUB_REPOSITORY_ID)&&id(env.GITHUB_RUN_ID)&&id(env.GITHUB_RUN_ATTEMPT),'Exact combined aggregate manual context required')
 need(String(event.repository?.id)===env.GITHUB_REPOSITORY_ID&&event.repository?.full_name===env.GITHUB_REPOSITORY&&env.GITHUB_REF_TYPE==='branch'&&env.GITHUB_REF==='refs/heads/'+env.GITHUB_REF_NAME&&env.GITHUB_WORKFLOW_REF===env.GITHUB_REPOSITORY+'/'+WORKFLOW+'@'+env.GITHUB_REF&&env.GITHUB_WORKFLOW_SHA===selected.commit,'Selected workflow/ref/repository differs')
 need(env.GITHUB_SHA===selected.commit&&env.EXPECTED_SHA===selected.commit&&event.inputs?.expected_sha===selected.commit&&env.STR_Q1_EXECUTION_BASIS_SHA256===basisSHA&&event.inputs?.execution_basis_sha256===basisSHA&&env.COMBINED_Q1_HELPER_APPROVAL_SHA256===approvalSHA&&event.inputs?.helper_approval_sha256===approvalSHA,'External actual run/source approval differs')
 return {repository:env.GITHUB_REPOSITORY,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,workflowSha:selected.commit}
}
const statSame=(a,b)=>['dev','ino','mode','size','nlink','mtimeNs','ctimeNs'].every(k=>a[k]===b[k])
function regularBytes(p,mode=null){
 const s=lstatSync(p,{bigint:true})
 need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1n&&realpathSync(p)===p&&(mode===null||Number(s.mode&0o7777n)===mode),'Noncanonical regular source file: '+p)
 const fd=openSync(p,constants.O_RDONLY|constants.O_NOFOLLOW)
 try{need(statSame(fstatSync(fd,{bigint:true}),s),'Source replaced before read');const b=readFileSync(fd);need(BigInt(b.length)===s.size&&statSame(fstatSync(fd,{bigint:true}),s)&&statSame(lstatSync(p,{bigint:true}),s),'Source changed during read');return b}finally{closeSync(fd)}
}
function actualGit(root,...args){
 need(!Object.keys(process.env).some(k=>k.startsWith('GIT_')&&!['GIT_TERMINAL_PROMPT','GIT_OPTIONAL_LOCKS'].includes(k)),'Ambient Git override')
 return execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false','-c','core.ignorestat=false','-c','core.filemode=true',...args],{cwd:root,env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_NO_REPLACE_OBJECTS:'1'},maxBuffer:64*1024*1024})
}
function actualDirectory(p){need(lstatSync(p).isDirectory()&&!lstatSync(p).isSymbolicLink()&&realpathSync(p)===p,'Noncanonical copy directory '+p);return p}
export function observeSourceBasis(){
 const root=realpathSync(process.cwd()),rt=process.env.RUNNER_TEMP
 need(process.platform==='linux'&&root==='/home/runner/work/architecture/architecture'&&rt==='/home/runner/work/_temp'&&actualDirectory(rt)===rt&&!inside(root,rt)&&fileURLToPath(import.meta.url)===join(rt,'shared/source-basis.mjs'),'Canonical aggregate source/helper paths required')
 const G=(...a)=>actualGit(root,...a),T=(...a)=>strictText(G(...a)).trim()
 const clean=()=>{need(!T('replace','-l')&&T('rev-parse','--show-toplevel')===root&&!T('status','--porcelain=v1','--untracked-files=all','--ignore-submodules=none')&&!T('diff','--cached','--name-only','--no-ext-diff','HEAD','--'),'Dirty/staged or replaced checkout');return validateIndexState(G('ls-files','--stage','-z'),G('ls-tree','-r','-z','HEAD'),G('ls-files','-v','-z'))}
 const before=clean()
 const selected={commit:T('rev-parse','HEAD'),tree:T('rev-parse','HEAD^{tree}'),packageBlob:T('rev-parse','HEAD:package.json'),lockBlob:T('rev-parse','HEAD:package-lock.json')}
 need(T('rev-parse',reviewed.commit+'^{tree}')===reviewed.tree,'Actual reviewed source tree differs')
 G('merge-base','--is-ancestor',reviewed.commit,selected.commit)
 const observed=parseRawDiff(G('diff','--raw','-z','--abbrev=40','--no-renames','--no-ext-diff',reviewed.commit,selected.commit))
 const eventPath=process.env.GITHUB_EVENT_PATH
 need(typeof eventPath==='string'&&inside(rt,eventPath),'External actual event path required')
 const eventBytes=regularBytes(eventPath),event=JSON.parse(strictText(eventBytes))
 const basisBytes=regularBytes(join(rt,'str-q1-execution-basis.json')),approvalBytes=regularBytes(join(rt,'combined-q1-approved-helpers.json'))
 const basisSHA=sha(basisBytes),approvalSHA=sha(approvalBytes),run=validateAggregateContext(process.env,event,selected,basisSHA,approvalSHA)
 const addedBytes=new Map(),copies=new Map(),copyPaths={}
 const index=new Map(before.map(([p,m,b])=>[p,[m,b]]))
 for(const x of observed){
  need(eq(index.get(x.path),[x.mode,x.newBlob]),'Actual added HEAD/index identity differs')
  const committed=G('show','HEAD:'+x.path),disk=regularBytes(join(root,x.path),0o644)
  need(disk.equals(committed)&&blob(committed)===x.newBlob,'Actual selected W disk/HEAD differs')
  addedBytes.set(x.path,committed)
 }
 const raw={package:regularBytes(join(root,'package.json')),lock:regularBytes(join(root,'package-lock.json')),rhReview:addedBytes.get(PREFIX+'rh/weighted-rh-q1-reviewed.json'),strManifest:addedBytes.get(PREFIX+'str/str-manifest.json')}
 const {basis,approval}=validateSourceAuthorization({basisBytes,basisSHA,approvalBytes,approvalSHA,selected,observed,addedBytes,raw})
 for(const [scope,dir] of Object.entries(COPY_DIRS)){
  const folder=actualDirectory(join(rt,dir))
  const expected=observed.filter(x=>x.path.startsWith(PREFIX+scope+'/')).map(x=>scopedPath(x.path)[1]).sort(cmp)
  const names=readdirSync(folder,{encoding:'buffer'}).map(strictText).sort(cmp)
  need(eq(names,expected),'Foreign/missing actual copied helper path in '+scope)
  for(const n of names){const p=PREFIX+scope+'/'+n,local=join(folder,n);copies.set(p,regularBytes(local,0o644));copyPaths[p]=local}
 }
 validateCopiedBytes(addedBytes,copies)
 // The complete tracked inventory must still match after reading raw source.
 need(eq(before,clean())&&T('rev-parse','HEAD')===selected.commit&&T('rev-parse','HEAD^{tree}')===selected.tree&&regularBytes(eventPath).equals(eventBytes)&&regularBytes(join(rt,'str-q1-execution-basis.json')).equals(basisBytes)&&regularBytes(join(rt,'combined-q1-approved-helpers.json')).equals(approvalBytes),'Actual source/basis changed during observation')
 const basisArgs=[basis,basisBytes,basisSHA,approvalBytes,approvalSHA,addedBytes,run,raw]
 // Detached scalar fingerprint; never use Map JSON.stringify (would erase keys).
 const fingerprint=sha(JSON.stringify({basisSHA,approvalSHA,eventSHA:sha(eventBytes),run,selected,trackedIndexSHA:sha(JSON.stringify(before)),copies:[...copies].map(([p,b])=>[p,sha(b)]),raw:Object.entries(raw).map(([k,b])=>[k,sha(b)])}))
 return {root,runnerTemp:rt,basisArgs,copyPaths,fingerprint}
}
// Only call after the trusted workflow compared this source-basis module itself
// against external approved raw bytes and committed W. All subsequent imports
// are authenticated by observeSourceBasis before they execute.
export async function createAggregateObserver(){
 const initial=observeSourceBasis(),p=initial.copyPaths,load=key=>import(pathToFileURL(p[PREFIX+key]).href)
 const [contract,coreRunner,rhRunner,strRuntime,monolith]=await Promise.all([load('shared/combined-role-contract.mjs'),load('core/shadow-runner.mjs'),load('rh/shadow-runner.mjs'),load('str/str-runtime.mjs'),load('shared/monolith-runner.mjs')])
 let first=null
 function observe(){
  const source=observeSourceBasis();need(source.fingerprint===initial.fingerprint,'Independent aggregate source/copies changed since import')
  const args=source.basisArgs,plan=contract.buildCombinedPlan(...args)
  const run=args[6],selected=args[0].executed
  const identity={mergeSha:selected.commit,headSha:selected.commit,packageBlob:selected.packageBlob,lockBlob:selected.lockBlob,runId:run.runId,runAttempt:run.attempt}
  const c=coreRunner.sourceInputs(identity),rh=rhRunner.observeCombinedRhCheckout(args,plan)
  need(eq(c.inventory,rh.observed.rows.filter(r=>r[0].startsWith('compiler/reference-house/')).map(r=>r[0]))&&eq(c.scripts,JSON.parse(strictText(args[7].package)).scripts),'Independent core/RH current source differs')
  const cr=coreRunner.runtime(),sr=strRuntime.runtime(),npm=strRuntime.prepareNpmEnvironment(source.root,JSON.parse(strictText(args[7].package)),sr)
  // Existing monolith snapshot independently observes the same legacy STR
  // tracked/ignored rows plus stronger full raw rows. No synthetic STR main
  // state or native tests. Compare actual direct baseline projection only.
  const snapshot=monolith.checkoutSnapshot(selected)
  const baseline={source:snapshot.source,executed:snapshot.executed,trackedDigest:snapshot.trackedDigest,ignoredDigest:snapshot.ignoredDigest}
  const result={basisArgs:args,core:{scripts:c.scripts,inventory:c.inventory,runtime:cr,runnerTemp:source.runnerTemp},rh:{observed:rh.observed,runtime:rh.runtime,runnerTemp:rh.runnerTemp},strDirect:{runtime:{...sr,npmScript:npm.proof},baseline,runnerTemp:source.runnerTemp,nodeExecutable:sr.nodeExecutable},monolith:{runtime:sr}}
  const terminal=observeSourceBasis();need(terminal.fingerprint===initial.fingerprint,'Actual aggregate source changed during observation')
  const fingerprint=sha(JSON.stringify({source:source.fingerprint,plan,core:result.core,rh:result.rh,strDirect:result.strDirect,monolith:result.monolith,persistentSnapshot:snapshot}))
  if(first===null)first=fingerprint;else need(first===fingerprint,'Actual aggregate source/runtime/persistent ignored state changed')
  return result
 }
 return {observe}
}
