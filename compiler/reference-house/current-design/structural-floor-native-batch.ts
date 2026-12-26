/** Fresh bounded native subprocess coordination only. No engineering result cache. */
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=new URL('../../../',import.meta.url)
export const floorNativeBatchPaths=[
 'compiler/reference-house/current-design/structural-floor-native-batch.ts',
 'compiler/reference-house/current-design/structural-floor-native-batch.py',
] as const
export type FloorNativeCommand={file:string;args:string[];input:string;cwd?:string;timeout?:number;maxBuffer:number}
export type FloorNativeRunner=(command:FloorNativeCommand)=>string
type Operation='ordinary'|'finite'|'manifest'
type Jobs=Record<Operation,FloorNativeCommand>
const names=['ordinary','finite','manifest'] as const
const env=()=>({...process.env,OPENBLAS_NUM_THREADS:'1',OMP_NUM_THREADS:'1'})
const sha=(bytes:Buffer|string)=>createHash('sha256').update(bytes).digest('hex')
const blob=(path:string)=>{
 const bytes=readFileSync(new URL(path,root))
 return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
}
const exactCommand=(command:FloorNativeCommand)=>({
 file:command.file,args:[...command.args],input:command.input,cwd:command.cwd??process.cwd(),
 timeout:command.timeout??null,maxBuffer:command.maxBuffer,
})

/** Legacy path retained byte-for-byte at each native command boundary. */
export const executeFloorNative:FloorNativeRunner=command=>execFileSync(command.file,command.args,{
 cwd:command.cwd,input:command.input,encoding:'utf8',timeout:command.timeout,maxBuffer:command.maxBuffer,env:env(),
})

/** Explicit experimental opt-in. A source-bound serial path remains the default. */
export function floorNativeBatchWorkers():1|2|undefined {
 const value=process.env.STR_FLOOR_NATIVE_WORKERS
 if(value===undefined)return undefined
 if(value==='1'||value==='2')return Number(value) as 1|2
 throw new Error('STR_FLOOR_NATIVE_WORKERS must be exactly 1 or 2')
}

/** A successfully started batch owns exactly three fresh calls. No failure may
 * rerun a completed native call or consume an unbound historical receipt. */
export function startFloorNativeBatch(jobs:Jobs,sourceBlobs:Readonly<Record<string,string>>,workers:1|2) {
 const commands=Object.fromEntries(names.map(name=>[name,exactCommand(jobs[name])])) as Record<Operation,ReturnType<typeof exactCommand>>
 const sourcePins={...sourceBlobs}
 const environment=JSON.stringify(env())
 const verifySources=()=>{
  for(const [path,expected] of Object.entries(sourcePins))if(blob(path)!==expected)throw new Error(`Native batch source changed: ${path}`)
  if(JSON.stringify(env())!==environment)throw new Error('Native batch environment changed before consumption')
 }
 verifySources()
 const directory=mkdtempSync(join(tmpdir(),'str-floor-native-'))
 let retained=false
 try {
  const report=JSON.parse(execFileSync('python3',['-B',fileURLToPath(new URL(floorNativeBatchPaths[1],root)),directory],{
    input:JSON.stringify({workers,parentPid:process.pid,jobs:names.map(name=>({name,...commands[name]}))}),encoding:'utf8',
    env:env(),maxBuffer:1024*1024,
  }))
  // Only experimental invocations emit operational metrics, never in compiled output.
  process.stderr.write(`STR_FLOOR_NATIVE_BATCH ${JSON.stringify(report)}\n`)
  verifySources()
  if(report.status==='not-started'&&report.actualMaxActive===0&&Array.isArray(report.children)&&!report.children.length)return undefined
  // A completed batch must attest that the Linux subreaper exhausted its
  // owned child boundary. A prelaunch deferral is the only serial fallback.
  if(report.status!=='completed'||report.cleanup?.boundary!=='linux-subreaper'||report.cleanup?.reapedECHILD!==true||
    Object.keys(report.cleanup).length!==2||report.workers!==workers||!Number.isInteger(report.actualMaxActive)||
    report.actualMaxActive<1||report.actualMaxActive>workers||!Array.isArray(report.children)||report.children.length!==3||
    !names.every(name=>report.children.filter((row:any)=>row?.name===name).length===1))throw new Error('Invalid fresh native batch report')
  const consumed=new Set<Operation>()
  let closed=false,rejected=false
  const run=(name:Operation):FloorNativeRunner=>command=>{
   if(closed||rejected||consumed.has(name)){rejected=true;throw new Error('Native batch operation absent, rejected or already consumed')}
   try{
   verifySources()
   const expected=commands[name]
   if(JSON.stringify(exactCommand(command))!==JSON.stringify(expected))throw new Error(`Native batch live command differs from launched ${name} request`)
   const row=report.children.find((r:any)=>r.name===name)
   const input=readFileSync(join(directory,name+'.stdin')),stdoutPath=join(directory,name+'.stdout'),stderrPath=join(directory,name+'.stderr')
   const stdoutBytes=statSync(stdoutPath).size,stderrBytes=statSync(stderrPath).size
   if(!input.equals(Buffer.from(expected.input))||row.inputSHA256!==sha(input)||stdoutBytes!==row.stdoutBytes||stderrBytes!==row.stderrBytes)
    throw new Error(`Native batch fresh result identity changed: ${name}`)
   if(stdoutBytes>expected.maxBuffer||stderrBytes>expected.maxBuffer){
    // A stopped or delayed supervisor may see both a missed monotonic
    // deadline and excess bytes. Preserve its timeout refusal, without
    // reading an oversized buffer or treating it as a fresh success.
    if(row.failure!=='maxBuffer'&&row.failure!=='timeout')throw new Error(`Native batch invalid oversized result status: ${name}`)
    consumed.add(name)
    throw new Error(`spawnSync ${expected.file} ${row.failure==='timeout'?'ETIMEDOUT':'ENOBUFS'}`)
   }
   const stdout=readFileSync(stdoutPath),stderr=readFileSync(stderrPath)
   if(sha(stdout)!==row.stdoutSHA256||sha(stderr)!==row.stderrSHA256)throw new Error(`Native batch output bytes changed: ${name}`)
   consumed.add(name)
   if(stderr.length)process.stderr.write(stderr)
   // Finite failures are converted by the original finite adapter to its
   // explicit unsupported result. Other operation failures are always fatal.
   if(row.failure==='spawn')throw new Error(`spawnSync ${expected.file} failed: ${row.message}`)
   if(row.failure==='timeout')throw new Error(`spawnSync ${expected.file} ETIMEDOUT`)
   if(row.failure==='maxBuffer')throw new Error(`spawnSync ${expected.file} ENOBUFS`)
   if(row.failure!==null||row.returncode!==0)throw new Error(`Command failed: ${expected.file} ${expected.args.join(' ')}${stderr.length?'\n'+stderr.toString('utf8'):''}`)
   return stdout.toString('utf8')
   }catch(error){if(!consumed.has(name))rejected=true;throw error}
  }
  const complete=()=>{
   if(closed||rejected||names.some(name=>!consumed.has(name)))throw new Error('Incomplete native batch reconciliation')
   verifySources()
  }
  const close=()=>{if(!closed){closed=true;rmSync(directory,{recursive:true,force:true})}}
  retained=true
  return {run,complete,close}
 }finally{
  if(!retained)rmSync(directory,{recursive:true,force:true})
 }
}
