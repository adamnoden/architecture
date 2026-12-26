// Execute only in an explicitly approved, new isolated manual GitHub shadow checkout.
import {spawn,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {lstatSync,readFileSync,readlinkSync,realpathSync,readdirSync,openSync,readSync,closeSync,mkdirSync,writeFileSync,linkSync,existsSync} from 'node:fs'
import {join,resolve,relative,sep,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {SOURCE,MANIFEST_SHA,validateManifest,validateExecutionBasis,strictText,strictJson,expectedIds,expectedActual,normalizeEvents} from './str-contract.mjs'
import {runtime,prepareNpmEnvironment} from './str-runtime.mjs'
const need=(x,m)=>{if(!x)throw Error(m)}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const hash=b=>createHash('sha256').update(b).digest('hex')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const root=realpathSync(process.cwd())
const git=(...args)=>strictText(execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false','-c','core.filemode=true',...args],{cwd:root,maxBuffer:64*1024*1024}))
const z=(...args)=>git(...args).split('\0').filter(Boolean)
const safe=p=>typeof p==='string'&&p.length>0&&!p.startsWith('/')&&!p.includes('\\')&&!p.split('/').some(x=>!x||x==='.'||x==='..')&&!/[\0\r\n\t]/.test(p)
const inside=p=>{const r=relative(root,p);return r!==''&&!r.startsWith('..'+sep)&&r!=='..'&&!r.startsWith('/')}
let selectedBasis=null,selectedBasisSHA=null
function readSelectedBasis(){
 const event=JSON.parse(strictText(readFileSync(process.env.GITHUB_EVENT_PATH))),runnerTemp=process.env.RUNNER_TEMP
 const file=join(runnerTemp,'str-q1-execution-basis.json')
 need(realpathSync(file)===file&&lstatSync(file).isFile()&&!inside(file),'Selected basis must be separately supplied exact external file')
 const bytes=readFileSync(file),digest=hash(bytes),basis=strictJson(bytes)
 need(/^[a-f0-9]{64}$/.test(process.env.STR_Q1_EXECUTION_BASIS_SHA256||'')&&digest===process.env.STR_Q1_EXECUTION_BASIS_SHA256&&digest===event.inputs?.execution_basis_sha256,'Selected basis not bound by trusted dispatch pin')
 // The external approved list is not derived from the checkout. Reconstruct its
 // actual counterpart independently and require exact equality.
 validateExecutionBasis(basis,basis.changes,bytes)
 need(git('rev-parse','HEAD').trim()===basis.executed.commit&&git('rev-parse','HEAD^{tree}').trim()===basis.executed.tree&&git('rev-parse',SOURCE.commit+'^{tree}').trim()===SOURCE.tree,'Selected/reviewed tree differs')
 git('merge-base','--is-ancestor',SOURCE.commit,basis.executed.commit)
 const diff=z('diff','--name-status','--no-renames','-z',SOURCE.commit,basis.executed.commit)
 need(diff.length%2===0,'Malformed actual source delta')
 const changes=[]
 for(let i=0;i<diff.length;i+=2){const [status,path]=diff.slice(i,i+2);need(status==='A'&&safe(path),'Unapproved actual source mutation');const row=git('ls-tree','HEAD','--',path).trim().match(/^(100644) blob ([a-f0-9]{40})\t(.+)$/);need(row&&row[3]===path,'Unapproved actual added source mode');changes.push({path,status:'A',oldBlob:null,newBlob:row[2],mode:row[1]})}
 changes.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
 need(eq(changes,basis.changes),'Actual execution delta differs from external approval')
 return {basis,digest}
}
function cleanIdentity(){
 need(selectedBasis&&git('rev-parse','--show-toplevel').trim()===root&&git('rev-parse','HEAD').trim()===selectedBasis.executed.commit&&git('rev-parse','HEAD^{tree}').trim()===selectedBasis.executed.tree,'Wrong immutable checkout/tree');
 need(!git('status','--porcelain=v1','--untracked-files=all').trim()&&z('ls-files','-v','-z').every(x=>x.startsWith('H ')),'Dirty/untracked/hidden checkout state')
 need(git('rev-parse','HEAD:package.json').trim()===SOURCE.packageBlob&&git('rev-parse','HEAD:package-lock.json').trim()===SOURCE.lockBlob&&blob(readFileSync(join(root,'package.json')))===SOURCE.packageBlob&&blob(readFileSync(join(root,'package-lock.json')))===SOURCE.lockBlob,'Package/lock drift')
}
function hashFile(p,s,kind){
 const d=createHash(kind==='blob'?'sha1':'sha256');if(kind==='blob')d.update('blob '+s.size+'\0');
 const fd=openSync(p,'r'),buf=Buffer.alloc(1024*1024);let total=0;
 try{for(;;){const n=readSync(fd,buf,0,buf.length,null);if(!n)break;d.update(buf.subarray(0,n));total+=n;}}finally{closeSync(fd)}
 const t=lstatSync(p);need(total===s.size&&t.size===s.size&&t.ino===s.ino&&t.mtimeMs===s.mtimeMs&&t.mode===s.mode,'File changed during snapshot: '+p)
 return d.digest('hex');
}
function snapshot(){
 cleanIdentity();
 const tracked=new Map(z('ls-files','--stage','-z').map(x=>{
  const m=x.match(/^(100644|100755|120000) ([a-f0-9]{40}) 0\t(.+)$/);need(m&&safe(m[3]),'Unreviewed tracked index mode');return [m[3],{mode:m[1],blob:m[2]}]
 }));
 const head=new Map(z('ls-tree','-r','-z','HEAD').map(x=>{const m=x.match(/^(100644|100755|120000) blob ([a-f0-9]{40})\t(.+)$/);need(m&&safe(m[3]),'Unreviewed HEAD tree mode');return [m[3],{mode:m[1],blob:m[2]}]}));need(eq([...tracked.entries()].sort(),[...head.entries()].sort()),'Index does not exactly match HEAD tree');
 const expectedIgnored=new Set(z('ls-files','--others','--ignored','--exclude-standard','-z'));need([...expectedIgnored].every(safe),'Unsafe ignored path');
 const own=new Map(),seenIgnored=new Set(),ignored=[];
 function walk(dir,prefix=''){
  for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
   const rel=prefix+e.name;if(rel==='.git')continue;need(safe(rel),'Unexpected file name');const p=join(dir,e.name),s=lstatSync(p);
   if(s.isDirectory()){if(tracked.has(rel))throw Error('Tracked path is directory');ignored.push([rel,'dir',s.mode&0o777]);walk(p,rel+'/');continue}
   const known=tracked.get(rel);let val,mode;
   if(s.isSymbolicLink()){const target=readlinkSync(p);need(inside(realpathSync(p)),'Symlink escapes isolated checkout');mode='120000';val=known?blob(Buffer.from(target)):hash(Buffer.from(target))}
   else{need(s.isFile(),'Unexpected special file');mode=s.mode&0o111?'100755':'100644';val=hashFile(p,s,known?'blob':'raw')}
   if(known){need(mode===known.mode&&val===known.blob&&!own.has(rel),'Wrong tracked raw source '+rel);own.set(rel,[rel,mode,val]);}
   else{need(expectedIgnored.has(rel)&&!seenIgnored.has(rel),'Untracked file appeared '+rel);seenIgnored.add(rel);ignored.push([rel,mode,s.mode&0o777,val]);}
  }
 }
 walk(root);need(own.size===tracked.size&&seenIgnored.size===expectedIgnored.size,'Missing tracked/ignored raw inventory');
 cleanIdentity();return {source:SOURCE,executed:selectedBasis.executed,trackedDigest:hash(JSON.stringify([...own.values()].sort((a,b)=>a[0]<b[0]?-1:1))),ignoredDigest:hash(JSON.stringify(ignored.sort((a,b)=>a[0]<b[0]?-1:1)))};
}
let interrupted=null,active=null;
function killGroup(pid,signal){try{process.kill(-pid,signal);return true}catch(e){if(e.code==='ESRCH')return false;throw e}}
const onSignal=s=>{interrupted=s;if(active?.pid){killGroup(active.pid,s);const child=active;setTimeout(()=>{if(active===child)killGroup(child.pid,'SIGKILL')},2000).unref()}}
const onInt=()=>onSignal('SIGINT'),onTerm=()=>onSignal('SIGTERM');
function execute(c,actual,scratch,commandEnv){
 need(interrupted===null,'Interrupted before command');
 const p=String(c.id).padStart(3,'0'),stdout=join(scratch,p+'.stdout'),stderr=join(scratch,p+'.stderr');const out=openSync(stdout,'wx');let err;try{err=openSync(stderr,'wx')}catch(e){closeSync(out);throw e}
 const t=process.hrtime.bigint();
 return new Promise((resolve,reject)=>{
  let child;try{child=spawn(actual[0],actual.slice(1),{cwd:root,env:commandEnv,shell:false,detached:true,stdio:['ignore',out,err]})}catch(e){closeSync(out);closeSync(err);reject(e);return}
  closeSync(out);closeSync(err);active=child;let timed=false,done=false;
  const timer=setTimeout(()=>{timed=true;if(child.pid){killGroup(child.pid,'SIGTERM');setTimeout(()=>{if(!done)killGroup(child.pid,'SIGKILL')},2000).unref()}},1800000);
  child.once('error',e=>{done=true;clearTimeout(timer);active=null;reject(e)});
  child.once('close',(exitCode,signal)=>{
   done=true;clearTimeout(timer);active=null;
   try{
    const survivor=child.pid&&killGroup(child.pid,'SIGKILL');need(!survivor,'Residual owned subprocess group after command');
    need(!timed&&interrupted===null&&exitCode===0&&signal===null,'Command failed, cancelled or timed out '+c.id);
    const durationMs=Number(process.hrtime.bigint()-t)/1e6;need(Number.isFinite(durationMs)&&durationMs>0,'Invalid command timing');
    resolve({id:c.id,planned:c.argv,actual,exitCode,signal,durationMs,stdoutSHA:hashFile(stdout,lstatSync(stdout),'raw'),stderrSHA:hashFile(stderr,lstatSync(stderr),'raw')});
   }catch(e){reject(e)}
  })
 });
}
function identity(){
 need(process.env.CI_STR_Q1_EXECUTE==='1'&&process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_EVENT_NAME==='workflow_dispatch','Explicit actual manual shadow authorization needed')
 const ev=JSON.parse(strictText(readFileSync(process.env.GITHUB_EVENT_PATH)))
 need(selectedBasis&&ev.inputs?.expected_sha===selectedBasis.executed.commit&&process.env.EXPECTED_SHA===selectedBasis.executed.commit&&process.env.GITHUB_SHA===selectedBasis.executed.commit&&/^[1-9][0-9]*$/.test(process.env.GITHUB_RUN_ID||'')&&/^[1-9][0-9]*$/.test(process.env.GITHUB_RUN_ATTEMPT||''),'Wrong manual run/source identity')
 return {source:SOURCE,executed:selectedBasis.executed,executionBasisSHA:selectedBasisSHA,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT}
}
async function main(){
 const [lane,...extra]=process.argv.slice(2);need(lane&&!extra.length,'Usage: str-runner.mjs lane');
 const runnerTemp=process.env.RUNNER_TEMP,helpers=dirname(fileURLToPath(import.meta.url));need(runnerTemp==='/home/runner/work/_temp'&&realpathSync(runnerTemp)===runnerTemp&&helpers===runnerTemp+'/str-q1-helpers'&&realpathSync(helpers)===helpers&&!inside(helpers),'Canonical isolated helper paths required')
 const selected=readSelectedBasis();selectedBasis=selected.basis;selectedBasisSHA=selected.digest
 const helperPaths={contract:join(helpers,'str-contract.mjs'),runner:join(helpers,'str-runner.mjs'),reporter:join(helpers,'str-reporter.mjs'),runtime:join(helpers,'str-runtime.mjs')};
 const committed=(p)=>{
  const name=p.split('/').at(-1),path='scripts/ci-shadow/q1-combined/str/'+name,row=selectedBasis.changes.find(x=>x.path===path),st=lstatSync(p),bytes=readFileSync(p)
  need(row&&realpathSync(p)===p&&st.isFile()&&!st.isSymbolicLink()&&(st.mode&0o111)===0&&blob(bytes)===row.newBlob&&bytes.equals(execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','show','HEAD:'+path])),'Copied helper differs from independently approved committed bytes')
  return bytes
 }
 const helperDigests=()=>Object.fromEntries(Object.entries(helperPaths).map(([k,p])=>[k,hash(committed(p))]));
 const baselineHelpers=helperDigests(),manifestPath=join(helpers,'str-manifest.json');need(realpathSync(manifestPath)===manifestPath,'Manifest symlink')
 const raw=committed(manifestPath);need(hash(raw)===MANIFEST_SHA,'Wrong pinned manifest bytes');const m=strictJson(raw);
 const pkg=JSON.parse(strictText(readFileSync(join(root,'package.json')))),packageScript=pkg.scripts['test:str'];
 validateManifest(m,packageScript,raw);const id=identity(),baseRuntime=runtime(),npm=prepareNpmEnvironment(root,pkg,baseRuntime),runtimeBefore={...baseRuntime,npmScript:npm.proof};
 const ctx={runnerTemp,nodeExecutable:runtimeBefore.nodeExecutable};
 const selectedCommands=expectedIds(m,lane),scratch=join(runnerTemp,'str-q1-'+lane);need(!inside(scratch)&&!existsSync(scratch),'Scratch must be fresh outside checkout');mkdirSync(scratch,{mode:0o700})
 const inventory=()=>{const prefix='project/str/studies/';const xs=readdirSync(join(root,prefix),{withFileTypes:true}).filter(x=>x.name.endsWith('.test.mjs'));need(xs.every(x=>x.isFile())&&eq(xs.map(x=>prefix+x.name).sort(),m.tests.map(x=>x.file)),'Unexpected native test inventory');for(const x of m.tests){const p=join(root,x.file),st=lstatSync(p);need(st.isFile()&&!st.isSymbolicLink()&&(st.mode&0o111)===0&&blob(readFileSync(p))===x.blob,'Native test blob/mode drift '+x.file)}}
 function bind(){cleanIdentity();inventory();const fresh=readSelectedBasis();need(eq(fresh.basis,selectedBasis)&&fresh.digest===selectedBasisSHA&&eq(identity(),id)&&eq(helperDigests(),baselineHelpers)&&hash(committed(manifestPath))===MANIFEST_SHA&&eq(runtime(),baseRuntime),'Source/runtime/helper changed')}
 process.on('SIGINT',onInt);process.on('SIGTERM',onTerm);
 try{
  bind();const before=snapshot(),executions=[];let events=null;
  for(const k of selectedCommands){bind();const c=m.commands[k-1];executions.push(await execute(c,expectedActual(m,c,ctx,lane),scratch,npm.env));bind();if(k===2){const eventPath=join(scratch,'events.ndjson');need(realpathSync(eventPath)===eventPath,'Wrong event file');const body=strictText(readFileSync(eventPath));events=body.trimEnd().split('\n').map(JSON.parse);need(body===events.map(x=>JSON.stringify(x)+'\n').join(''),'Noncanonical native event file');normalizeEvents(m,events)}}
  const after=snapshot();bind();need(eq(prepareNpmEnvironment(root,pkg,baseRuntime).proof,npm.proof)&&eq(before,after)&&interrupted===null,'Persistent tracked/ignored effects, npm effective scope drift or interrupted');
  const receipt={schema:'str-q1-receipt/1',authority:'shadow-only',identity:id,lane,manifestSHA:MANIFEST_SHA,helperDigests:baselineHelpers,runtime:runtimeBefore,before,after,executions,events,effectAudit:'persistent-snapshot-only'};
  const staged=join(scratch,'.receipt.tmp'),target=join(scratch,'receipt.json');writeFileSync(staged,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});need(interrupted===null,'Interrupted before publication');linkSync(staged,target); // upload exact visible members only, exclude dot staging file.
  console.log('SHADOW ONLY: persistent-snapshot and direct same-source comparison candidate; transient effect and provider authentication separate.');
 }finally{process.removeListener('SIGINT',onInt);process.removeListener('SIGTERM',onTerm)}
}
export {snapshot,execute};
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{console.error(e.message);process.exitCode=1})
