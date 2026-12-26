/** Diagnostic preload for the unchanged HAD source-auth test.
 *
 * Set STR_HAD_TRACE_LOG to an absolute JSONL path and inherit this module
 * through NODE_OPTIONS=--import=<absolute file URL>. Do not use as a gate,
 * change the test/checker timeout, or treat a traced result as ordinary CI.
 * This logs only the two named spawnSync calls and returns their unmodified
 * results; all arguments, errors, assertions and subprocess limits remain.
 */
import childProcess from 'node:child_process'
import {syncBuiltinESMExports} from 'node:module'
import {appendFileSync} from 'node:fs'
import {isAbsolute} from 'node:path'
import {performance} from 'node:perf_hooks'

const logPath=process.env.STR_HAD_TRACE_LOG
if(!logPath||!isAbsolute(logPath))throw Error('STR_HAD_TRACE_LOG must be an absolute writable JSONL file path')
const original=childProcess.spawnSync
const relevant=args=>Array.isArray(args)&&args.some(a=>typeof a==='string'&&/check-services-source-auth\.mjs|open-north-loggia\.mjs/.test(a))
const log=data=>appendFileSync(logPath,JSON.stringify({at:new Date().toISOString(),pid:process.pid,...data})+'\n','utf8')
const bytes=value=>typeof value==='string'?Buffer.byteLength(value,'utf8'):value?.length??0

childProcess.spawnSync=function(cmd,args,options){
 if(!relevant(args))return original.apply(this,arguments)
 const started=performance.now()
 log({phase:'start',args,timeout:options?.timeout})
 let run
 try{run=original.apply(this,arguments)}
 catch(error){log({phase:'throw',args,elapsedMs:performance.now()-started,error:String(error)});throw error}
 log({phase:'finish',args,elapsedMs:performance.now()-started,status:run.status,signal:run.signal,errorCode:run.error?.code??null,stdoutBytes:bytes(run.stdout),stderrBytes:bytes(run.stderr)})
 return run
}
syncBuiltinESMExports()
