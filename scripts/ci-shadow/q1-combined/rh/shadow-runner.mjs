// Shadow-only. Keep all three helper modules outside the disposable checkout.
import {execFileSync,spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,realpathSync,existsSync,mkdirSync,lstatSync,writeFileSync,linkSync,rmSync} from 'node:fs'
import {dirname,resolve,relative,sep,join,isAbsolute} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {readQ1CurrentSource} from './weighted-rh-q1.mjs'
import {prepareCombinedRh,wrapCombinedRhReceipt} from './combined-rh-adapter.mjs'
import {receiptCore,shadowExecutionPaths} from './shadow-receipt-core.mjs'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const need=(v,m)=>{if(!v)throw Error(m)}
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
const root=realpathSync(process.cwd())
const outside=p=>{
  const real=realpathSync(dirname(resolve(p)))
  const r=relative(root,join(real,resolve(p).split(sep).at(-1)))
  return r==='..'||r.startsWith('..'+sep)||isAbsolute(r)
}
function sourceInputs(identity){
  need(git('rev-parse','--show-toplevel')===root,'Run from exact checkout root')
  need(git('rev-parse','HEAD')===identity.mergeSha,'Wrong merge checkout')
  need(!git('status','--porcelain=v1','--untracked-files=all'),'Dirty tracked or untracked source; stop shadow')
  const pkg=readFileSync('package.json'),lock=readFileSync('package-lock.json')
  need(gitBlob(pkg)===identity.packageBlob&&gitBlob(lock)===identity.lockBlob&&
    git('rev-parse','HEAD:package.json')===identity.packageBlob&&git('rev-parse','HEAD:package-lock.json')===identity.lockBlob,'Package/lock source differs')
  if(process.env.GITHUB_ACTIONS==='true'){
    const ev=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'))
    // This workflow is deliberately manual only; there is no PR synthetic merge
    // identity to borrow. Its selected immutable commit is both head and merge.
    need(process.env.GITHUB_EVENT_NAME==='workflow_dispatch'&&
      ev.inputs?.expected_sha===identity.mergeSha&&process.env.GITHUB_SHA===identity.mergeSha&&
      identity.headSha===identity.mergeSha&&process.env.EXPECTED_SHA===identity.mergeSha&&
      process.env.GITHUB_RUN_ID===identity.runId&&process.env.GITHUB_RUN_ATTEMPT===identity.runAttempt,'GitHub manual event identity differs')
  }
  const dir='compiler/reference-house',prefix=dir+'/'
  const entries=readdirSync(dir,{withFileTypes:true}).filter(e=>e.name.endsWith('.test.ts'))
  need(entries.every(e=>e.isFile()),'Non-regular RH test')
  const inventory=entries.map(e=>prefix+e.name).sort()
  const tracked=execFileSync('git',['ls-files','-z','--',dir],{encoding:'utf8'}).split('\0')
    .filter(x=>x.startsWith(prefix)&&!x.slice(prefix.length).includes('/')&&x.endsWith('.test.ts')).sort()
  need(eq(inventory,tracked),'Untracked/missing RH file')
  return {scripts:JSON.parse(pkg.toString('utf8')).scripts,inventory}
}

function readIdentity(){
  need(process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_EVENT_NAME==='workflow_dispatch','Read exact manual GitHub identity only')
  const mergeSha=git('rev-parse','HEAD')
  const identity={mergeSha,headSha:mergeSha,packageBlob:gitBlob(readFileSync('package.json')),
    lockBlob:gitBlob(readFileSync('package-lock.json')),runId:process.env.GITHUB_RUN_ID,runAttempt:process.env.GITHUB_RUN_ATTEMPT}
  sourceInputs(identity)
  return identity
}
function runtime(){
  const [major,minor]=process.versions.node.split('.').map(Number)
  need(major===24&&minor>=20,'Reporter reviewed only for Node24.20+; re-review changed runtime')
  const version=cmd=>execFileSync(cmd,['--version'],{encoding:'utf8'}).trim()
  need(version('node')===process.version,'PATH Node differs from runner')
  for(const name of ['NODE_OPTIONS','NODE_TEST_CONTEXT','NODE_V8_COVERAGE','npm_config_script_shell','NPM_CONFIG_SCRIPT_SHELL']){
    need(!process.env[name],'Unexpected execution override '+name)
  }
  need(process.env.OPENBLAS_NUM_THREADS==='1'&&process.env.OMP_NUM_THREADS==='1','Numerical thread contract differs')
  need(process.env.PYTHONDONTWRITEBYTECODE==='1','Python bytecode suppression required')
  const finite=process.env.STR_FINITE_SOLID_PYTHON
  need(typeof finite==='string'&&isAbsolute(finite)&&existsSync(finite),'Missing existing finite runtime prelude')
  for(const cmd of ['python','python3',finite]){
    need(execFileSync(cmd,['-c','import sys; print(int(sys.dont_write_bytecode))'],{encoding:'utf8'}).trim()==='1',
      'Python bytecode suppression ineffective for '+cmd)
  }
  return {node:process.version,npm:version('npm'),python:version('python'),finitePython:version(finite),nodeExecutable:process.execPath,
    openblasThreads:'1',ompThreads:'1'}
}
function reportArgv(planned,reporterUrl,eventDestination){
  need(planned[0]==='node'&&eq(planned.slice(1,4),['--import','tsx','--test']),'Unexpected planned RH argv')
  // Only reporting changes. Test flags and explicit source-file argv remain identical.
  return [process.execPath,...planned.slice(1,4),
    '--test-reporter=spec','--test-reporter='+reporterUrl,
    '--test-reporter-destination=stdout','--test-reporter-destination='+eventDestination,
    ...planned.slice(4)]
}
let interrupted=null,child=null
const interrupt=signal=>{interrupted=signal;if(child?.pid){try{process.kill(-child.pid,signal)}catch(error){if(error.code!=='ESRCH')throw error}}}
const int=()=>interrupt('SIGINT'),term=()=>interrupt('SIGTERM')
function execute(planned,actual){
  need(interrupted===null,'Shadow interrupted')
  const start=process.hrtime.bigint()
  return new Promise((resolve,reject)=>{
    child=spawn(actual[0],actual.slice(1),{cwd:root,stdio:'inherit',shell:false,detached:true,env:process.env})
    child.once('error',error=>{child=null;reject(error)})
    child.once('close',(exitCode,signal)=>{
      child=null
      resolve({planned,actual,exitCode,signal,durationMs:Number(process.hrtime.bigint()-start)/1e6})
    })
  })
}

// Actual source/runner observation for both role and aggregate. Caller
// authenticates all copied modules and external W basis before importing.
export function observeCombinedRhCheckout(args,presented){
 need(process.platform==='linux'&&process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_EVENT_NAME==='workflow_dispatch'&&process.env.CI_SHADOW_EXECUTE==='1'&&process.env.CI_SHADOW_Q1_WEIGHTED==='1','Explicit hosted combined RH observation required')
 const base='scripts/ci-shadow/q1-combined/rh/',added=args[5],reviewBytes=args[7].rhReview
 const identity=readIdentity()
 {
  for(const name of ['weighted-rh-q1.mjs','combined-rh-adapter.mjs','shadow-receipt-core.mjs','partition-planner.mjs','shadow-runner.mjs','shadow-test-reporter.mjs']){
   const path=base+name,approved=added.get(path),local=new URL(name,import.meta.url),stat=lstatSync(local)
   need(Buffer.isBuffer(approved)&&stat.isFile()&&!stat.isSymbolicLink()&&(stat.mode&0o111)===0&&readFileSync(local).equals(approved)&&
     execFileSync('git',['show','HEAD:'+path]).equals(approved),'Combined RH helper differs from independently approved W: '+name)
  }
  const path='scripts/ci-shadow/q1-combined/shared/combined-role-contract.mjs',approved=added.get(path),local=new URL('../shared/combined-role-contract.mjs',import.meta.url),stat=lstatSync(local)
  need(Buffer.isBuffer(approved)&&stat.isFile()&&!stat.isSymbolicLink()&&(stat.mode&0o111)===0&&readFileSync(local).equals(approved)&&execFileSync('git',['show','HEAD:'+path]).equals(approved),'Shared combined planner differs from independently approved W')
 }
  const s=sourceInputs(identity),observed=readQ1CurrentSource(identity,reviewBytes)
  need(eq(s.inventory,observed.rows.filter(r=>r[0].startsWith('compiler/reference-house/')).map(r=>r[0])),'Independent RH glob differs')
  const p=prepareCombinedRh(args,presented,observed)
  need(eq(p.plan.identity,identity),'Actual run/checkout differs from independently approved combined identity')
  const runnerTemp=process.env.RUNNER_TEMP
  need(typeof runnerTemp==='string'&&realpathSync(runnerTemp)===runnerTemp,'Noncanonical aggregate runner temp')
  return {prepared:p,observed,runtime:runtime(),runnerTemp}
}
// Caller must authenticate exact selected W and external basis before importing
// or invoking this private combined-only runner. No standalone CLI or fallback.
export async function runCombinedRhRole(args,presented,laneId,outputPath){
 need(process.platform==='linux'&&process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_EVENT_NAME==='workflow_dispatch'&&process.env.CI_SHADOW_EXECUTE==='1'&&process.env.CI_SHADOW_Q1_WEIGHTED==='1','Explicit hosted combined RH execution required')
 need(['rh-1','rh-2','rh-3','rh-4','rh-oracle'].includes(laneId),'Not a combined RH execution role')
 need(typeof outputPath==='string'&&outside(outputPath)&&!existsSync(outputPath),'Use new receipt output outside checkout')
 const bind=()=>observeCombinedRhCheckout(args,presented)
 const initial=bind(),plan=initial.prepared.plan,lane=plan.lanes.find(l=>l.id===laneId)
 need(lane&&lane.commands.length===1,'Expected exactly one RH native command')
 const runtimeBefore=initial.runtime,runnerTemp=initial.runnerTemp,paths=shadowExecutionPaths(runnerTemp,laneId)
 const reporterFile=fileURLToPath(new URL('./shadow-test-reporter.mjs',import.meta.url))
 need(realpathSync(runnerTemp)===runnerTemp&&reporterFile===paths.reporterFile&&realpathSync(reporterFile)===reporterFile&&outside(paths.scratch),'Wrong canonical RH reporter/scratch')
 mkdirSync(paths.scratch,{mode:0o700})
 process.on('SIGINT',int);process.on('SIGTERM',term)
 try{
  const inst=paths.instrumentation,actual=reportArgv(lane.commands[0],inst.reporterUrl,inst.eventDestination)
  need(eq(bind(),initial),'Combined RH source/plan changed before native execution')
  const execution=await execute(lane.commands[0],actual)
  need(interrupted===null&&execution.exitCode===0&&execution.signal===null,'RH native command failed/cancelled')
  need(eq(bind(),initial)&&eq(runtime(),runtimeBefore),'Combined RH source/helper/runtime changed')
  const stat=lstatSync(inst.eventDestination)
  need(stat.isFile()&&!stat.isSymbolicLink()&&stat.size>0&&stat.size<=8*1024*1024,'Nonregular or oversized RH event member')
  const raw=readFileSync(inst.eventDestination)
  need(raw.length===stat.size&&raw.length>0&&raw.length<=8*1024*1024,'Missing or oversized RH event member')
  const text=new TextDecoder('utf-8',{fatal:true}).decode(raw)
  need(Buffer.from(text).equals(raw)&&text.length>0&&text.endsWith('\n'),'Malformed/truncated native reporter stream')
  const events=text.slice(0,-1).split('\n').map(line=>JSON.parse(line))
  const native={...receiptCore(plan,laneId,[execution],events,[actual]),runtime:runtimeBefore,helpers:initial.prepared.helpers,instrumentation:inst,events,q1ExecutionProof:initial.prepared.proof}
  const receipt=wrapCombinedRhReceipt(initial.prepared,laneId,native)
  need(eq(bind(),initial)&&interrupted===null,'Combined RH source changed/interrupted before receipt')
  const staged=join(paths.scratch,'receipt.json')
  const bytes=Buffer.from(JSON.stringify(receipt,null,2)+'\n')
  need(bytes.length>0&&bytes.length<=8*1024*1024,'Oversized RH receipt member')
  writeFileSync(staged,bytes,{flag:'wx'})
  linkSync(staged,resolve(outputPath))
 }finally{
  process.removeListener('SIGINT',int);process.removeListener('SIGTERM',term)
  rmSync(paths.scratch,{recursive:true,force:true})
 }
}
