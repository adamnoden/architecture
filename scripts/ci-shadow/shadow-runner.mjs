// Shadow-only. Keep all three helper modules outside the disposable checkout.
import {execFileSync,spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,realpathSync,existsSync,mkdirSync,writeFileSync,linkSync,rmSync} from 'node:fs'
import {dirname,resolve,relative,sep,join,isAbsolute} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {buildShadowExecutionPlan} from './partition-planner.mjs'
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

async function main(){
  const [mode,laneId,identityPath,planPath,outputPath,...extra]=process.argv.slice(2)
  need(process.platform==='linux','Shadow launcher only reviewed for Linux process groups')
  need(process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_EVENT_NAME==='workflow_dispatch','Actual manual GitHub workflow execution required')
  if(mode==='--prepare-shadow-only'){
    const [identityOutput,planOutput]=[laneId,identityPath]
    need(process.env.CI_SHADOW_EXECUTE==='1'&&identityOutput&&planOutput&&!planPath&&!outputPath&&!extra.length,
      'Explicit shadow preparation required')
    need(identityOutput!==planOutput&&outside(identityOutput)&&outside(planOutput)&&
      !existsSync(identityOutput)&&!existsSync(planOutput),'Use fresh identity and plan output paths outside checkout')
    const identity=readIdentity(),{scripts,inventory}=sourceInputs(identity)
    const plan=buildShadowExecutionPlan(scripts,inventory,identity)
    writeFileSync(identityOutput,JSON.stringify(identity,null,2)+'\n',{flag:'wx'})
    writeFileSync(planOutput,JSON.stringify(plan,null,2)+'\n',{flag:'wx'})
    console.log('SHADOW ONLY: exact source plan '+plan.inventory.length+' RH files; no protected acceptance')
    return
  }
  need(mode==='--shadow-only'&&process.env.CI_SHADOW_EXECUTE==='1'&&laneId&&identityPath&&planPath&&outputPath&&!extra.length,'Explicit shadow execution required')
  need(outside(outputPath)&&!existsSync(outputPath),'Use a fresh output path outside checkout')
  const identity=JSON.parse(readFileSync(identityPath,'utf8'))
  const saved=JSON.parse(readFileSync(planPath,'utf8'))
  const bind=()=>{const {scripts,inventory}=sourceInputs(identity);const plan=buildShadowExecutionPlan(scripts,inventory,identity);need(eq(plan,saved),'Saved plan differs from exact source replan');return plan}
  const plan=bind(),lane=plan.lanes.find(x=>x.id===laneId)
  need(!!lane,'Unknown shadow lane')
  const runtimeBefore=runtime()
  const reporterFile=fileURLToPath(new URL('./shadow-test-reporter.mjs',import.meta.url))
  const reporterDigest=sha256(readFileSync(reporterFile))
  const coreDigest=sha256(readFileSync(new URL('./shadow-receipt-core.mjs',import.meta.url)))
  const runnerDigest=sha256(readFileSync(new URL(import.meta.url)))
  const plannerDigest=sha256(readFileSync(new URL('./partition-planner.mjs',import.meta.url)))
  const currentDigests=()=>({reporterDigest:sha256(readFileSync(reporterFile)),
    coreDigest:sha256(readFileSync(new URL('./shadow-receipt-core.mjs',import.meta.url))),
    runnerDigest:sha256(readFileSync(new URL(import.meta.url))),
    plannerDigest:sha256(readFileSync(new URL('./partition-planner.mjs',import.meta.url)))})
  const digests={reporterDigest,coreDigest,runnerDigest,plannerDigest}
  const runnerTemp=process.env.RUNNER_TEMP
  const paths=shadowExecutionPaths(runnerTemp,laneId)
  need(realpathSync(runnerTemp)===runnerTemp&&reporterFile===paths.reporterFile&&realpathSync(reporterFile)===reporterFile,'Wrong canonical hosted reporter path')
  const scratch=paths.scratch
  need(outside(scratch),'Shadow scratch must be outside checkout')
  mkdirSync(scratch,{mode:0o700}) // exclusive fresh directory per actual isolated job
  process.on('SIGINT',int);process.on('SIGTERM',term)
  try{
    const {eventDestination:eventsPath,reporterUrl}=paths.instrumentation
    const rh=laneId.startsWith('rh-')
    const actual=lane.commands.map(cmd=>rh?reportArgv(cmd,reporterUrl,eventsPath):cmd)
    const executions=[]
    for(const [i,cmd] of lane.commands.entries()){
      bind()
      need(eq(currentDigests(),digests),'Shadow helpers changed')
      const observed=await execute(cmd,actual[i])
      need(interrupted===null&&observed.exitCode===0&&observed.signal===null,'Command failed/cancelled; no valid receipt')
      executions.push(observed)
      bind()
    }
    need(eq(currentDigests(),digests)&&eq(runtime(),runtimeBefore),'Helper/runtime changed')
    let events=null
    if(rh){
      const text=readFileSync(eventsPath,'utf8')
      need(text.length>0&&text.endsWith('\n'),'Missing/truncated native reporter stream')
      events=text.slice(0,-1).split('\n').map(line=>JSON.parse(line))
    }
    const receipt={...receiptCore(plan,laneId,executions,events,actual),runtime:runtimeBefore,helpers:digests,
      instrumentation:rh?{reporterUrl,eventDestination:eventsPath}:null,events}
    need(interrupted===null,'Shadow interrupted before receipt')
    const staged=join(scratch,'receipt.json')
    writeFileSync(staged,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
    // Hard-link publication: no overwrite or partially written successful receipt.
    // Output parent must share filesystem with scratch; otherwise fail, no receipt.
    linkSync(staged,resolve(outputPath))
    console.log('SHADOW ONLY: executed '+laneId+' with native receipts; no protected acceptance')
  }finally{
    process.removeListener('SIGINT',int);process.removeListener('SIGTERM',term)
    rmSync(scratch,{recursive:true,force:true})
  }
}
export {readIdentity,sourceInputs,runtime}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  main().catch(error=>{console.error(error.message);process.exitCode=1})
