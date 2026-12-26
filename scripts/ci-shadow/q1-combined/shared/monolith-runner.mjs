// Private Q1 monolith candidate. CLI launches exactly ordinary npm run check.
// Successful raw evidence is partial; actual effective STR descendant env remains HOLD.
import {spawn,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {lstatSync,fstatSync,readdirSync,realpathSync,readFileSync,readlinkSync,openSync,readSync,writeSync,closeSync,constants,mkdirSync,writeFileSync,linkSync,unlinkSync,existsSync} from 'node:fs'
import {join,relative,dirname,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const need=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const sha256=b=>createHash('sha256').update(b).digest('hex')
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const source={commit:'77a457e52ed91498c00b811cfe4cc292676625b9',tree:'bb6bdf1b87c2e5c880b689a655bce30948d01581',packageBlob:'e26920dd2c4f54ee65ecbf5ccaae62c29bc31064',lockBlob:'26468c355e680d8b25d5e8047813014225976ab4'}
const argv=['npm','run','check']
const id=x=>typeof x==='string'&&/^[1-9][0-9]*$/.test(x)
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const safe=p=>typeof p==='string'&&p.length>0&&!p.startsWith('/')&&!p.includes('\\')&&!p.split('/').some(x=>!x||x==='.'||x==='..')&&!/[\0\r\n\t]/.test(p)
const root=realpathSync(process.cwd())
const inside=(base,p)=>{const r=relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+sep)&&!r.startsWith('/')}
const strictText=b=>{const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);need(Buffer.from(s).equals(Buffer.from(b)),'Noncanonical UTF8');return s}
const jsonRaw=b=>JSON.parse(strictText(b))
const canon=v=>Buffer.from(JSON.stringify(v)+'\n')
const gitRaw=(...args)=>execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false','-c','core.filemode=true',...args],{cwd:root,maxBuffer:64*1024*1024})
const git=(...args)=>strictText(gitRaw(...args))
const z=(...args)=>git(...args).split('\0').filter(Boolean)
const fileExact=p=>{need(realpathSync(p)===p&&lstatSync(p).isFile()&&!lstatSync(p).isSymbolicLink(),'Nonregular/canonical file required: '+p);return readFileSync(p)}
function bindExecution(){
 const env=process.env,rt=env.RUNNER_TEMP,helpers=dirname(fileURLToPath(import.meta.url))
 need(env.CI_COMBINED_Q1_MONOLITH_EXECUTE==='1'&&env.GITHUB_ACTIONS==='true'&&env.GITHUB_EVENT_NAME==='workflow_dispatch'&&env.GITHUB_JOB==='monolith'&&env.GITHUB_REPOSITORY==='adamnoden/architecture'&&id(env.GITHUB_RUN_ID)&&id(env.GITHUB_RUN_ATTEMPT),'Explicit actual monolith role/run required')
 need(rt==='/home/runner/work/_temp'&&realpathSync(rt)===rt&&helpers===rt+'/combined-q1-helpers'&&realpathSync(helpers)===helpers&&!inside(root,helpers)&&root==='/home/runner/work/architecture/architecture','Canonical isolated helper/checkout paths required')
 const event=jsonRaw(readFileSync(env.GITHUB_EVENT_PATH))
 need(String(event.repository?.id)===env.GITHUB_REPOSITORY_ID&&env.GITHUB_REF_TYPE==='branch'&&env.GITHUB_REF==='refs/heads/'+env.GITHUB_REF_NAME&&env.GITHUB_WORKFLOW_SHA===env.GITHUB_SHA&&env.GITHUB_WORKFLOW_REF===env.GITHUB_REPOSITORY+'/.github/workflows/shadow-core-str-rh-q1.yml@'+env.GITHUB_REF,'Actual selected workflow/repository/ref differs')
 const basisBytes=fileExact(join(rt,'str-q1-execution-basis.json')),approvalBytes=fileExact(join(rt,'combined-q1-approved-helpers.json'))
 const basisSHA=sha256(basisBytes),approvalSHA=sha256(approvalBytes),basis=jsonRaw(basisBytes)
 need(hex(env.STR_Q1_EXECUTION_BASIS_SHA256)&&basisSHA===env.STR_Q1_EXECUTION_BASIS_SHA256&&basisSHA===event.inputs?.execution_basis_sha256&&hex(env.COMBINED_Q1_HELPER_APPROVAL_SHA256)&&approvalSHA===env.COMBINED_Q1_HELPER_APPROVAL_SHA256&&approvalSHA===event.inputs?.helper_approval_sha256,'External selected basis/helper approval pin differs')
 need(eq(basis.reviewed,source)&&basis.executed.commit===env.GITHUB_SHA&&basis.executed.commit===env.EXPECTED_SHA&&basis.executed.commit===event.inputs?.expected_sha,'Reviewed/executed/head identity differs')
 const executed=basis.executed
 need(git('rev-parse','--show-toplevel').trim()===root&&git('rev-parse','HEAD').trim()===executed.commit&&git('rev-parse','HEAD^{tree}').trim()===executed.tree&&git('rev-parse',source.commit+'^{tree}').trim()===source.tree,'Actual reviewed/executed HEAD/tree differs')
 git('merge-base','--is-ancestor',source.commit,executed.commit)
 const diff=z('diff','--name-status','--no-renames','-z',source.commit,executed.commit);need(diff.length%2===0,'Malformed Git source delta')
 const changes=[],addedBytes=new Map()
 for(let i=0;i<diff.length;i+=2){
  const [status,path]=diff.slice(i,i+2);need(status==='A'&&safe(path),'Unexpected actual source delta')
  const row=git('ls-tree','HEAD','--',path).trim().match(/^(100644) blob ([a-f0-9]{40})\t(.+)$/)
  need(row&&row[3]===path,'Unexpected actual added mode/type')
  const disk=fileExact(join(root,path)),committed=gitRaw('show','HEAD:'+path)
  need(disk.equals(committed)&&gitBlob(committed)===row[2]&&(lstatSync(join(root,path)).mode&0o7777)===0o644,'Actual added disk/HEAD bytes or mode differ')
  changes.push({path,status:'A',oldBlob:null,newBlob:row[2],mode:row[1]});addedBytes.set(path,committed)
 }
 changes.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
 need(eq(changes,basis.changes),'Actual Git delta differs from approved external basis')
 // Authenticate copied executable bytes against independent external raw pin
 // and observed committed bytes before import. Full manifest checked again
 // by combined buildCombinedPlan after import; no helper self-approval.
 const approved=jsonRaw(approvalBytes)
 const copies={runner:['shared','monolith-runner.mjs'],contract:['shared','combined-role-contract.mjs'],strRuntime:['str','str-runtime.mjs'],strContract:['str','str-contract.mjs']}
 const helperPaths={},helperDigests={}
 for(const [id,[dir,name]] of Object.entries(copies)){
  const sourcePath='scripts/ci-shadow/q1-combined/'+dir+'/'+name,p=join(helpers,name),actual=fileExact(p),committed=addedBytes.get(sourcePath),pin=approved.additions?.find(x=>x.path===sourcePath)
  need(pin&&committed&&hex(pin.rawSHA256)&&sha256(actual)===pin.rawSHA256&&gitBlob(actual)===pin.newBlob&&actual.equals(committed),'Copied helper not externally approved actual W bytes: '+name)
  helperPaths[id]=p;helperDigests[id]=sha256(actual)
 }
 const raw={package:fileExact(join(root,'package.json')),lock:fileExact(join(root,'package-lock.json')),rhReview:addedBytes.get('scripts/ci-shadow/q1-combined/rh/weighted-rh-q1-reviewed.json'),strManifest:addedBytes.get('scripts/ci-shadow/q1-combined/str/str-manifest.json')}
 const run={repository:env.GITHUB_REPOSITORY,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,workflowSha:executed.commit}
 return {basis,basisBytes,basisSHA,approvalBytes,approvalSHA,addedBytes,run,raw,helperPaths,helperDigests}
}
function cleanIdentity(executed){
 need(git('rev-parse','HEAD').trim()===executed.commit&&git('rev-parse','HEAD^{tree}').trim()===executed.tree&&git('rev-parse','--show-toplevel').trim()===root,'Source HEAD/tree changed')
 need(!git('status','--porcelain=v1','--untracked-files=all').trim()&&z('ls-files','-v','-z').every(x=>x.startsWith('H ')),'Dirty/untracked/hidden checkout state')
 need(git('rev-parse','HEAD:package.json').trim()===source.packageBlob&&git('rev-parse','HEAD:package-lock.json').trim()===source.lockBlob&&gitBlob(fileExact(join(root,'package.json')))===source.packageBlob&&gitBlob(fileExact(join(root,'package-lock.json')))===source.lockBlob,'Package/lock drift')
}
const statSame=(a,b)=>['dev','ino','mode','nlink','size','mtimeNs','ctimeNs'].every(k=>a[k]===b[k])
function rawFileHashes(path,initial){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),raw=createHash('sha256'),gitHash=createHash('sha1').update('blob '+initial.size+'\0'),buf=Buffer.alloc(1024*1024);let total=0n
 try{
  need(statSame(fstatSync(fd,{bigint:true}),initial),'File changed before snapshot read')
  for(;;){const n=readSync(fd,buf,0,buf.length,null);if(!n)break;raw.update(buf.subarray(0,n));gitHash.update(buf.subarray(0,n));total+=BigInt(n)}
  need(total===initial.size&&statSame(fstatSync(fd,{bigint:true}),initial)&&statSame(lstatSync(path,{bigint:true}),initial)&&realpathSync(path)===path,'File changed during snapshot')
 }finally{closeSync(fd)}
 return {raw:raw.digest('hex'),blob:gitHash.digest('hex')}
}
function checkoutSnapshot(executed){
 cleanIdentity(executed)
 const tracked=new Map(z('ls-files','--stage','-z').map(x=>{const m=x.match(/^(100644|100755|120000) ([a-f0-9]{40}) 0\t(.+)$/);need(m&&safe(m[3]),'Invalid tracked index mode/path');return [m[3],{mode:m[1],blob:m[2]}]}))
 const head=new Map(z('ls-tree','-r','-z','HEAD').map(x=>{const m=x.match(/^(100644|100755|120000) blob ([a-f0-9]{40})\t(.+)$/);need(m&&safe(m[3]),'Invalid tracked HEAD mode/path');return [m[3],{mode:m[1],blob:m[2]}]}))
 need(eq([...tracked.entries()].sort(),[...head.entries()].sort()),'Index differs from HEAD')
 const expectedIgnored=new Set(z('ls-files','--others','--ignored','--exclude-standard','-z'));need([...expectedIgnored].every(safe),'Unsafe ignored path')
 const seenTracked=new Set(),seenIgnored=new Set(),trackedRows=[],ignoredRows=[],trackedFull=[],ignoredFull=[]
 const order=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0
 function names(dir){const list=readdirSync(dir,{encoding:'buffer'}).map(raw=>{const n=raw.toString('utf8');need(Buffer.from(n).equals(raw)&&n!=='.'&&n!=='..'&&safe(n)&&!n.includes('/'),'Unrepresentable snapshot entry');return n});need(new Set(list).size===list.length,'Duplicate snapshot name');return list.sort()}
 function walk(dir,prefix=''){
  const before=lstatSync(dir,{bigint:true});need(before.isDirectory()&&!before.isSymbolicLink()&&realpathSync(dir)===dir,'Snapshot directory not physical')
  const list=names(dir)
  for(const name of list){
   const rel=prefix+name;if(rel==='.git')continue;need(safe(rel),'Unsafe snapshot path')
   const path=join(dir,name),s=lstatSync(path,{bigint:true}),known=tracked.get(rel),mode=Number(s.mode&0o7777n)
   if(s.isDirectory()){
    need(!known,'Tracked path is directory');ignoredRows.push([rel,'dir',mode&0o777]);ignoredFull.push([rel,'dir',mode]);walk(path,rel+'/');continue
   }
   let raw,legacy,kind,size
   if(s.isSymbolicLink()){
    const target=readlinkSync(path,{encoding:'buffer'}),resolved=realpathSync(path);need(inside(root,resolved)&&statSame(lstatSync(path,{bigint:true}),s),'Snapshot symlink escapes/changed')
    strictText(target);kind='120000';raw=sha256(target);legacy=known?gitBlob(target):raw;size=target.length
   }else{
    need(s.isFile()&&realpathSync(path)===path,'Unreviewed special/aliased snapshot file')
    const h=rawFileHashes(path,s);kind=mode&0o111?'100755':'100644';raw=h.raw;legacy=known?h.blob:h.raw;size=Number(s.size);need(Number.isSafeInteger(size),'Unsafe file size')
   }
   if(known){
    need(kind===known.mode&&legacy===known.blob&&!seenTracked.has(rel),'Tracked bytes/mode differ');seenTracked.add(rel)
    trackedRows.push([rel,kind,legacy]);trackedFull.push([rel,kind,mode,size,raw,legacy,Number(s.nlink)])
   }else{
    need(expectedIgnored.has(rel)&&!seenIgnored.has(rel),'Unexpected untracked file');seenIgnored.add(rel)
    ignoredRows.push([rel,kind,mode&0o777,legacy]);ignoredFull.push([rel,kind,mode,size,raw,Number(s.nlink)])
   }
  }
  need(eq(names(dir),list)&&statSame(lstatSync(dir,{bigint:true}),before),'Snapshot directory changed during capture')
 }
 walk(root);need(seenTracked.size===tracked.size&&seenIgnored.size===expectedIgnored.size,'Incomplete tracked/ignored inventory')
 cleanIdentity(executed)
 for(const rows of [trackedRows,ignoredRows,trackedFull,ignoredFull])rows.sort(order)
 return {schema:'q1-monolith-checkout-snapshot/1',source,executed,trackedDigest:sha256(JSON.stringify(trackedRows)),ignoredDigest:sha256(JSON.stringify(ignoredRows)),trackedRows,ignoredRows,trackedFull,ignoredFull}
}
// Q1 raw output proof v2. Do not normalise path, mode or content. Each fixed
// ancestor is physically confined; reject symlinks, cross-device descendants
// and aliases. The trusted checkout must be idle while capturing output.
function siteTree(root){
  const rootStat=lstatSync(root,{bigint:true})
  need(rootStat.isDirectory()&&!rootStat.isSymbolicLink()&&realpathSync(root)===root,'Q1 checkout root not physical directory')
  const identity=st=>[st.dev,st.ino,st.mode,st.nlink,st.size,st.mtimeNs,st.ctimeNs]
  const sameStat=(a,b)=>identity(a).every((v,i)=>v===identity(b)[i])
  const inspect=(absolute)=>{
    const st=lstatSync(absolute,{bigint:true})
    need(!st.isSymbolicLink()&&realpathSync(absolute)===absolute&&st.dev===rootStat.dev,'Q1 output not physically confined: '+absolute)
    need(st.isDirectory()||st.isFile(),'Q1 nonregular output: '+absolute)
    return st
  }
  const fixed=(parts)=>{
    let absolute=root
    return parts.map(part=>{
      absolute=join(absolute,part)
      const st=inspect(absolute)
      need(st.isDirectory(),'Q1 fixed ancestor not directory: '+absolute)
      return [absolute,st]
    })
  }
  const siteAncestors=fixed(['.vitepress','dist']), galleryAncestors=fixed(['public','drawing-gallery'])
  const seen=new Set()
  function names(absolute){
    const list=readdirSync(absolute,{encoding:'buffer'}).map(raw=>{
      const name=raw.toString('utf8')
      need(Buffer.from(name,'utf8').equals(raw)&&name.length>0&&name!=='.'&&name!=='..'&&!/[\/\\\0\r\n]/.test(name),'Q1 unrepresentable/unsafe output name')
      return name
    })
    need(new Set(list).size===list.length,'Q1 duplicate output name')
    return list.sort()
  }
  function readTree(absolute){
    const rows=[]
    function visit(path,relative){
      const initial=inspect(path),key=initial.dev+':'+initial.ino
      need(!seen.has(key),'Q1 output inode alias: '+relative)
      seen.add(key)
      const mode=Number(initial.mode & 0o7777n)
      if(initial.isDirectory()){
        rows.push([relative,'d',mode])
        const list=names(path)
        for(const name of list)visit(join(path,name),relative?relative+'/'+name:name)
        need(eq(names(path),list)&&sameStat(inspect(path),initial),'Q1 directory changed during output capture: '+relative)
        return
      }
      need(initial.nlink===1n,'Q1 output file hardlink refused: '+relative)
      const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW)
      try{
        need(sameStat(fstatSync(fd,{bigint:true}),initial),'Q1 file replaced before reading: '+relative)
        const bytes=readFileSync(fd)
        need(BigInt(bytes.length)===initial.size&&sameStat(fstatSync(fd,{bigint:true}),initial)&&sameStat(inspect(path),initial),'Q1 file changed during output capture: '+relative)
        rows.push([relative,'f',mode,bytes.length,sha256(bytes)])
      }finally{closeSync(fd)}
    }
    visit(absolute,'')
    return rows
  }
  const siteRows=readTree(siteAncestors.at(-1)[0]),publicRows=readTree(galleryAncestors.at(-1)[0])
  for(const [path,initial] of [...siteAncestors,...galleryAncestors])
    need(sameStat(inspect(path),initial),'Q1 fixed ancestor changed during output capture: '+path)
  need(sameStat(inspect(root),rootStat),'Q1 checkout root changed during output capture')
  need(siteRows.some(r=>r[0]==='index.html'&&r[1]==='f'),'Q1 missing initial/final index.html')
  const copiedRows=siteRows.filter(r=>r[0]==='drawing-gallery'||r[0].startsWith('drawing-gallery/'))
    .map(r=>[r[0]==='drawing-gallery'?'':r[0].slice('drawing-gallery/'.length),...r.slice(1)])
  function galleryContent(rows){
    need(rows.length>1&&eq(rows[0].slice(0,2),['','d']),'Q1 missing/empty drawing gallery')
    const files=rows.slice(1)
    need(files.every(r=>r[1]==='f'&&/^[0-9a-f]{64}\.svg$/.test(r[0])&&r[0]===r[4]+'.svg'),'Q1 unexpected or non-content-addressed gallery file')
    return files.map(r=>[r[0],r[1],r[3],r[4]])
  }
  const content=galleryContent(publicRows),copiedContent=galleryContent(copiedRows)
  need(eq(content,copiedContent),'Q1 raw generated gallery and copied site gallery differ')
  const summary=rows=>({entries:rows.length,sha256:sha256(JSON.stringify(rows))})
  const ancestors=[...siteAncestors,...galleryAncestors].map(([path,st])=>[path.slice(root.length+1),Number(st.mode & 0o7777n)])
  return {proof:{schema:'q1-raw-build-tree/2',fixedAncestors:ancestors,site:summary(siteRows),publicGallery:summary(publicRows),copiedGallery:summary(copiedRows),
    content:{files:content.length,sha256:sha256(JSON.stringify(content))}},siteRows,publicRows,copiedRows,contentRows:content}
}

const MAX_STREAM=256*1024*1024
function killGroup(pid,sig){try{process.kill(-pid,sig);return true}catch(e){if(e.code==='ESRCH')return false;throw e}}
// Used by tiny fixtures with harmless argv. Production CLI hardcodes argv.
// Raw streams remain separate; no line parsing or normalization.
async function runRaw(command,{cwd,env,stdoutSink,stderrSink,timeoutMs=330*60*1000}){
 need(Array.isArray(command)&&command.length>0&&Number.isFinite(timeoutMs)&&timeoutMs>0,'Invalid raw command options')
 const started=process.hrtime.bigint(),child=spawn(command[0],command.slice(1),{cwd,env,shell:false,detached:true,stdio:['inherit','pipe','pipe']})
 let timedOut=false,interrupted=null,done=false,spawnError=null
 const terminate=(s)=>{if(child.pid){killGroup(child.pid,s);const timer=setTimeout(()=>{if(!done){killGroup(child.pid,'SIGKILL');child.stdout?.destroy();child.stderr?.destroy()}},2000);timer.unref()}}
 const onInt=()=>{interrupted='SIGINT';terminate('SIGINT')},onTerm=()=>{interrupted='SIGTERM';terminate('SIGTERM')}
 process.on('SIGINT',onInt);process.on('SIGTERM',onTerm)
 const timer=setTimeout(()=>{timedOut=true;terminate('SIGTERM')},timeoutMs);timer.unref()
 const closed=new Promise(resolve=>{child.once('error',e=>{spawnError=e});child.once('close',(exitCode,signal)=>{done=true;resolve({exitCode,signal})})})
 async function drain(stream,sink){
  const hash=createHash('sha256');let bytes=0
  try{for await(const block of stream){const chunk=Buffer.from(block);bytes+=chunk.length;need(bytes<=MAX_STREAM,'Raw stream exceeds bound');hash.update(chunk);await sink(chunk)}return {bytes,sha256:hash.digest('hex')}}
  catch(e){terminate('SIGTERM');throw e}
 }
 try{
  const results=await Promise.allSettled([drain(child.stdout,stdoutSink),drain(child.stderr,stderrSink),closed])
  const residual=child.pid?killGroup(child.pid,'SIGKILL'):false
  need(results.every(x=>x.status==='fulfilled'),'Raw command transport failed')
  const [stdout,stderr,exit]=results.map(x=>x.value)
  need(!spawnError&&!residual,'Spawn/owned subgroup lifecycle failed')
  return {actual:[...command],...exit,timedOut,interrupted,durationMs:Number(process.hrtime.bigint()-started)/1e6,stdout,stderr}
 }finally{clearTimeout(timer);if(!done&&child.pid)killGroup(child.pid,'SIGKILL');process.removeListener('SIGINT',onInt);process.removeListener('SIGTERM',onTerm)}
}
function requireSuccess(r){need(eq(r.actual,argv)&&r.exitCode===0&&r.signal===null&&r.timedOut===false&&r.interrupted===null&&Number.isFinite(r.durationMs)&&r.durationMs>0,'Ordinary command not successful')}
function writeAll(fd,b){let i=0;while(i<b.length){const n=writeSync(fd,b,i,b.length-i);need(n>0,'Short raw stream write');i+=n}}
function relay(s,b){return new Promise((resolve,reject)=>s.write(b,e=>e?reject(e):resolve()))}
function writeManifest(scratch,name,value){const b=canon(value);need(b.length<=128*1024*1024,'Raw snapshot manifest exceeds bound');writeFileSync(join(scratch,name),b,{flag:'wx'});return {bytes:b.length,sha256:sha256(b)}}
async function main(){
 need(process.argv.length===2&&process.platform==='linux'&&!process.stdout.isTTY&&!process.stderr.isTTY,'No alternate command or TTY allowed')
 const binding=bindExecution(),contract=await import(pathToFileURL(binding.helperPaths.contract).href)
 const runtimeModule=await import(pathToFileURL(binding.helperPaths.strRuntime).href)
 const plan=contract.buildCombinedPlan(binding.basis,binding.basisBytes,binding.basisSHA,binding.approvalBytes,binding.approvalSHA,binding.addedBytes,binding.run,binding.raw)
 const role=plan.roles.find(r=>r.id==='monolith')
 need(role&&role.role==='ordinary-full-oracle'&&role.format==='ordinary-full-raw-zip'&&eq(role.commands,[argv])&&eq(role.files,[]),'Wrong genuine ordinary role')
 const planSHA=sha256(JSON.stringify(plan)),baseRuntime=runtimeModule.runtime()
 const scratch=join(process.env.RUNNER_TEMP,'combined-q1-monolith')
 need(!inside(root,scratch)&&!existsSync(scratch),'Ordinary scratch must be fresh outside checkout')
 mkdirSync(scratch,{mode:0o700})
 const before=checkoutSnapshot(binding.basis.executed),beforeSite=siteTree(root)
 const members={'before.snapshot.json':writeManifest(scratch,'before.snapshot.json',before),'before.site.json':writeManifest(scratch,'before.site.json',beforeSite)}
 const out=openSync(join(scratch,'stdout.raw'),'wx'),err=openSync(join(scratch,'stderr.raw'),'wx')
 let observed
 try{observed=await runRaw(argv,{cwd:root,env:process.env,stdoutSink:async b=>{writeAll(out,b);await relay(process.stdout,b)},stderrSink:async b=>{writeAll(err,b);await relay(process.stderr,b)}})}finally{closeSync(out);closeSync(err)}
 requireSuccess(observed)
 const current=bindExecution()
 need(eq(current.basis,binding.basis)&&current.approvalSHA===binding.approvalSHA&&current.basisSHA===binding.basisSHA&&eq(current.helperDigests,binding.helperDigests)&&eq(runtimeModule.runtime(),baseRuntime),'Source/approved helper/runtime changed during ordinary execution')
 const after=checkoutSnapshot(binding.basis.executed),afterSite=siteTree(root)
 need(eq(before.trackedRows,after.trackedRows)&&eq(before.trackedFull,after.trackedFull),'Ordinary check changed tracked raw persistent source')
 members['after.snapshot.json']=writeManifest(scratch,'after.snapshot.json',after)
 members['after.site.json']=writeManifest(scratch,'after.site.json',afterSite)
 members['stdout.raw']=observed.stdout;members['stderr.raw']=observed.stderr
 // The archive is evidence only. Do not pass ordinaryStrSegment: its required
 // independently observed effective STR descendant environment is absent.
 const receipt={schema:'combined-q1-monolith-receipt/1',authority:'shadow-only',lane:'monolith',role,identity:{source,executed:binding.basis.executed,executionBasisSHA:binding.basisSHA,runId:binding.run.runId,attempt:binding.run.attempt},approvalSHA:binding.approvalSHA,planSHA,helpers:binding.helperDigests,runtime:baseRuntime,execution:observed,members,
   trackedBefore:before.trackedDigest,trackedAfter:after.trackedDigest,ignoredBefore:before.ignoredDigest,ignoredAfter:after.ignoredDigest,siteBefore:beforeSite.proof,siteAfter:afterSite.proof,
   ordinaryStrEnvironment:null,ordinaryStrEnvironmentStatus:'UNOBSERVED_HOLD',transientEffects:'UNMEASURED_HOLD',providerAuthentication:'EXTERNAL_REQUIRED',promotionAllowed:false}
 const staged=join(scratch,'.receipt.tmp');writeFileSync(staged,canon(receipt),{flag:'wx'});linkSync(staged,join(scratch,'receipt.json'));unlinkSync(staged)
 console.log('SHADOW ONLY: genuine ordinary raw evidence captured; effective STR descendant environment/transient effects/provider authentication held.')
}
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const exact=(x,k)=>record(x)&&Object.keys(x).length===k.length&&k.every(p=>Object.hasOwn(x,p))
const summary=rows=>({entries:rows.length,sha256:sha256(JSON.stringify(rows))})
const mode=x=>Number.isSafeInteger(x)&&x>=0&&x<=0o7777
const nonneg=x=>Number.isSafeInteger(x)&&x>=0
const gitHex=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)
function sortedRows(rows){
 need(Array.isArray(rows)&&rows.every(x=>Array.isArray(x)&&safe(x[0]))&&eq(rows.map(x=>x[0]),[...new Set(rows.map(x=>x[0]))].sort()),'Noncanonical checkout manifest ordering')
}
function validateSnapshot(s,expected){
 need(exact(s,['schema','source','executed','trackedDigest','ignoredDigest','trackedRows','ignoredRows','trackedFull','ignoredFull'])&&s.schema==='q1-monolith-checkout-snapshot/1'&&eq(s.source,expected.identity.source)&&eq(s.executed,expected.identity.executed),'Wrong snapshot source/schema')
 for(const k of ['trackedRows','ignoredRows','trackedFull','ignoredFull'])sortedRows(s[k])
 need(s.trackedFull.length===s.trackedRows.length&&s.ignoredFull.length===s.ignoredRows.length,'Incomplete raw manifest rows')
 for(const [i,r] of s.trackedFull.entries()){
  need(r.length===7&&['100644','100755','120000'].includes(r[1])&&mode(r[2])&&nonneg(r[3])&&hex(r[4])&&gitHex(r[5])&&Number.isSafeInteger(r[6])&&r[6]>0&&eq([r[0],r[1],r[5]],s.trackedRows[i]),'Tracked full/legacy rows disagree')
 }
 for(const [i,r] of s.ignoredFull.entries()){
  if(r[1]==='dir'){need(r.length===3&&mode(r[2])&&eq([r[0],'dir',r[2]&0o777],s.ignoredRows[i]),'Ignored directory rows disagree');continue}
  need(r.length===6&&['100644','100755','120000'].includes(r[1])&&mode(r[2])&&nonneg(r[3])&&hex(r[4])&&Number.isSafeInteger(r[5])&&r[5]>0&&eq([r[0],r[1],r[2]&0o777,r[4]],s.ignoredRows[i]),'Ignored full/legacy rows disagree')
 }
 need(s.trackedDigest===summary(s.trackedRows).sha256&&s.ignoredDigest===summary(s.ignoredRows).sha256,'Checkout manifest digest mismatch')
}
function validateSiteRows(rows){
 need(Array.isArray(rows)&&rows.length>1&&eq(rows[0].slice(0,2),['','d'])&&new Set(rows.map(r=>r[0])).size===rows.length,'Incomplete/duplicate site tree rows')
 const by=new Map(),children=new Map()
 for(const r of rows){
  need(Array.isArray(r)&&(r[0]===''||safe(r[0]))&&mode(r[2])&&(r[1]==='d'?r.length===3:r[1]==='f'&&r.length===5&&nonneg(r[3])&&hex(r[4])),'Invalid raw site tree row')
  by.set(r[0],r)
  if(r[0]!==''){const p=r[0].includes('/')?r[0].slice(0,r[0].lastIndexOf('/')):'';need(by.get(p)?.[1]==='d','Site manifest parent missing/non-directory');if(!children.has(p))children.set(p,[]);children.get(p).push(r[0])}
 }
 const ordered=[]
 function visit(p){ordered.push(by.get(p));for(const c of (children.get(p)||[]).sort())visit(c)}
 visit('');need(eq(ordered,rows),'Noncanonical site manifest traversal order')
}
function validateSiteManifest(m){
 need(exact(m,['proof','siteRows','publicRows','copiedRows','contentRows']),'Wrong site/gallery manifest fields')
 for(const k of ['siteRows','publicRows','copiedRows'])validateSiteRows(m[k])
 const copied=m.siteRows.filter(r=>r[0]==='drawing-gallery'||r[0].startsWith('drawing-gallery/')).map(r=>[r[0]==='drawing-gallery'?'':r[0].slice('drawing-gallery/'.length),...r.slice(1)])
 need(eq(copied,m.copiedRows)&&m.siteRows.some(r=>r[0]==='index.html'&&r[1]==='f'),'Copied gallery/index source rows absent')
 const content=rows=>{const f=rows.slice(1);need(f.every(r=>r[1]==='f'&&r[0]===r[4]+'.svg'),'Wrong raw content-addressed gallery row');return f.map(r=>[r[0],r[1],r[3],r[4]])}
 need(eq(content(m.publicRows),content(m.copiedRows))&&eq(content(m.publicRows),m.contentRows),'Public/copied raw gallery differs')
 const p=m.proof,anc=['.vitepress','.vitepress/dist','public','public/drawing-gallery']
 need(exact(p,['schema','fixedAncestors','site','publicGallery','copiedGallery','content'])&&p.schema==='q1-raw-build-tree/2'&&Array.isArray(p.fixedAncestors)&&eq(p.fixedAncestors.map(r=>r[0]),anc)&&p.fixedAncestors.every(r=>Array.isArray(r)&&r.length===2&&mode(r[1])),'Wrong site proof ancestors')
 need(p.fixedAncestors[1][1]===m.siteRows[0][2]&&p.fixedAncestors[3][1]===m.publicRows[0][2]&&eq(p.site,summary(m.siteRows))&&eq(p.publicGallery,summary(m.publicRows))&&eq(p.copiedGallery,summary(m.copiedRows))&&eq(p.content,{files:m.contentRows.length,sha256:sha256(JSON.stringify(m.contentRows))}),'Raw site/gallery summary differs')
}
// Caller must authenticate provider archive raw bytes, role and selected source
// separately before this pure manifest/receipt projection can be used.
function verifyMonolithBundle(expected,entries){
 const memberNames=['before.snapshot.json','after.snapshot.json','before.site.json','after.site.json','stdout.raw','stderr.raw']
 need(entries instanceof Map&&eq([...entries.keys()].sort(),[...memberNames,'receipt.json'].sort())&&[...entries.values()].every(b=>Buffer.isBuffer(b)),'Wrong ordinary archive member set')
 const parse=name=>{const b=entries.get(name),v=jsonRaw(b);need(canon(v).equals(b),'Noncanonical ordinary JSON member: '+name);return v}
 const r=parse('receipt.json')
 need(exact(r,['schema','authority','lane','role','identity','approvalSHA','planSHA','helpers','runtime','execution','members','trackedBefore','trackedAfter','ignoredBefore','ignoredAfter','siteBefore','siteAfter','ordinaryStrEnvironment','ordinaryStrEnvironmentStatus','transientEffects','providerAuthentication','promotionAllowed'])&&r.schema==='combined-q1-monolith-receipt/1'&&r.authority==='shadow-only'&&r.lane==='monolith'&&r.role.role==='ordinary-full-oracle'&&r.role.format==='ordinary-full-raw-zip'&&eq(r.role.commands,[argv])&&eq(r.role,expected.role)&&eq(r.identity,expected.identity)&&r.approvalSHA===expected.approvalSHA&&r.planSHA===expected.planSHA&&eq(r.helpers,expected.helpers)&&eq(r.runtime,expected.runtime),'Ordinary receipt role/source/helper/runtime differs')
 need(r.promotionAllowed===false&&r.ordinaryStrEnvironment===null&&r.ordinaryStrEnvironmentStatus==='UNOBSERVED_HOLD'&&r.transientEffects==='UNMEASURED_HOLD'&&r.providerAuthentication==='EXTERNAL_REQUIRED','Ordinary unsupported authority/environment claim')
 need(exact(r.execution,['actual','exitCode','signal','timedOut','interrupted','durationMs','stdout','stderr']),'Wrong ordinary execution shape')
 requireSuccess(r.execution)
 need(exact(r.members,memberNames),'Wrong ordinary receipt member inventory')
 for(const name of memberNames){const b=entries.get(name),p=r.members[name];need(exact(p,['bytes','sha256'])&&nonneg(p.bytes)&&p.bytes===b.length&&hex(p.sha256)&&p.sha256===sha256(b)&&p.bytes<=(name.endsWith('.raw')?MAX_STREAM:128*1024*1024),'Ordinary raw member mismatch/bound: '+name)}
 need(eq(r.execution.stdout,r.members['stdout.raw'])&&eq(r.execution.stderr,r.members['stderr.raw']),'Ordinary command/raw stream receipt differs')
 const a=parse('before.snapshot.json'),b=parse('after.snapshot.json'),u=parse('before.site.json'),v=parse('after.site.json')
 validateSnapshot(a,expected);validateSnapshot(b,expected);validateSiteManifest(u);validateSiteManifest(v)
 need(eq(a.trackedRows,b.trackedRows)&&eq(a.trackedFull,b.trackedFull)&&r.trackedBefore===a.trackedDigest&&r.trackedAfter===b.trackedDigest&&r.ignoredBefore===a.ignoredDigest&&r.ignoredAfter===b.ignoredDigest&&eq(r.siteBefore,u.proof)&&eq(r.siteAfter,v.proof),'Ordinary raw manifest projections differ')
 return {schema:'combined-q1-monolith-validated-projection/1',identity:r.identity,role:r.role,execution:r.execution,trackedBefore:r.trackedBefore,trackedAfter:r.trackedAfter,siteBefore:r.siteBefore,siteAfter:r.siteAfter,
   authority:'shadow-only',providerAuthentication:'EXTERNAL_REQUIRED',ordinaryStrProjectionEligible:false,ordinaryStrEnvironmentStatus:'UNOBSERVED_HOLD',transientEffects:'UNMEASURED_HOLD',promotionAllowed:false}
}
export {runRaw,requireSuccess,siteTree,checkoutSnapshot,verifyMonolithBundle}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{console.error(e.message);process.exitCode=1})
