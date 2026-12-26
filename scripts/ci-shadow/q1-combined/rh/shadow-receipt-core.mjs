import {pathToFileURL} from 'node:url'
const summaryKeys=['tests','pass','fail','cancelled','skipped','todo']
const own=(v,k)=>Object.hasOwn(v,k)
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const keys=(v,k)=>record(v)&&Object.keys(v).length===k.length&&k.every(x=>own(v,x))
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const text=v=>typeof v==='string'&&v.length>0
const pathOk=f=>typeof f==='string'&&f.length>0&&!f.startsWith('/')&&!f.includes('\\')&&!f.split('/').some(p=>!p||p==='.'||p==='..')
const testId=v=>Number.isSafeInteger(v)&&v>=0
const ms=v=>Number.isFinite(v)&&v>=0
function counters(value){
  need(keys(value,summaryKeys)&&summaryKeys.every(k=>Number.isSafeInteger(value[k])&&value[k]>=0),'Bad native test counts')
  const o=Object.fromEntries(summaryKeys.map(k=>[k,value[k]]))
  need(o.tests===o.pass+o.fail+o.cancelled+o.skipped+o.todo,'Incomplete native test counts')
  return o
}
function suiteCounters(value){
  need(keys(value,['suites','topLevel'])&&['suites','topLevel'].every(k=>Number.isSafeInteger(value[k])&&value[k]>=0),'Bad native suite/topLevel counts')
  return {suites:value.suites,topLevel:value.topLevel}
}
function sumSuiteCounts(items){
  return suiteCounters({suites:items.reduce((n,x)=>n+x.suites,0),topLevel:items.reduce((n,x)=>n+x.topLevel,0)})
}
function sumCounts(items){
  const value=Object.fromEntries(summaryKeys.map(k=>[k,items.reduce((n,x)=>n+x[k],0)]))
  return counters(value)
}
function summarizeReporter(expectedFiles,events){
  need(Array.isArray(expectedFiles)&&expectedFiles.length>0&&expectedFiles.every(pathOk)&&eq(expectedFiles,[...new Set(expectedFiles)].sort()),'Invalid expected file list')
  need(Array.isArray(events)&&events.length>0,'Reporter output missing')
  const expected=new Set(expectedFiles),files=new Map(),markers=new Map(expectedFiles.map(f=>[f,[]]))
  let cumulative=null
  for(const e of events){
    need(record(e)&&cumulative===null,'Event after final summary')
    if(e.kind==='interrupted')throw Error('Native test run interrupted')
    if(e.kind==='marker'){
      need(keys(e,['kind','entryFile','definitionFile','testId','name','line','column','nesting','outcome','reason'])&&
        expected.has(e.entryFile)&&pathOk(e.definitionFile)&&testId(e.testId)&&text(e.name)&&
        [e.line,e.column,e.nesting].every(testId)&&['skip','todo','suite-skip','suite-todo'].includes(e.outcome)&&
        (e.reason===true||text(e.reason)),'Invalid skip/todo event')
      const list=markers.get(e.entryFile)
      need(!list.some(x=>x.testId===e.testId),'Duplicate skip/todo test event')
      list.push({...e});continue
    }
    need(e.kind==='summary'&&keys(e,['kind','file','success','durationMs','counts','nativeSuiteCounts'])&&e.success===true&&ms(e.durationMs),'Missing or failed native test summary')
    const c=counters(e.counts),nativeSuiteCounts=suiteCounters(e.nativeSuiteCounts)
    need(c.fail===0&&c.cancelled===0,'Failed or cancelled native tests')
    if(e.file===null){cumulative={counts:c,nativeSuiteCounts,durationMs:e.durationMs};continue}
    need(expected.has(e.file)&&!files.has(e.file)&&c.tests>0,'Missing, duplicate or empty native file summary')
    files.set(e.file,{file:e.file,counts:c,nativeSuiteCounts,durationMs:e.durationMs})
  }
  need(cumulative!==null&&files.size===expectedFiles.length,'Missing native file or cumulative summary')
  const perFile=expectedFiles.map(file=>{
    const row=files.get(file), all=markers.get(file)
    const sk=all.filter(x=>x.outcome==='skip'),td=all.filter(x=>x.outcome==='todo')
    const suiteSk=all.filter(x=>x.outcome==='suite-skip'),suiteTd=all.filter(x=>x.outcome==='suite-todo')
    need(sk.length===row.counts.skipped&&td.length===row.counts.todo,'Native skip/todo reasons incomplete for '+file)
    need(suiteSk.length+suiteTd.length<=row.nativeSuiteCounts.suites,'More suite markers than native suite count for '+file)
    const semantic=x=>({definitionFile:x.definitionFile,name:x.name,line:x.line,column:x.column,nesting:x.nesting,reason:x.reason})
    const sort=a=>a.map(semantic).sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y),'en'))
    return {...row,skips:sort(sk),todos:sort(td),suiteSkips:sort(suiteSk),suiteTodos:sort(suiteTd)}
  })
  const total=sumCounts(perFile.map(x=>x.counts))
  need(eq(total,cumulative.counts)&&total.pass>0,'Native cumulative summary differs or all skipped')
  need(eq(sumSuiteCounts(perFile.map(x=>x.nativeSuiteCounts)),cumulative.nativeSuiteCounts),'Native cumulative suite/topLevel counts differ')
  return {perFile,summary:total,nativeSuiteCounts:cumulative.nativeSuiteCounts,durationMs:cumulative.durationMs}
}
function evaluateCommand(planned,observed,expectedActual){
  need(keys(observed,['planned','actual','exitCode','signal','durationMs'])&&eq(observed.planned,planned)&&eq(observed.actual,expectedActual),'Executed command identity differs')
  need(observed.exitCode===0&&observed.signal===null&&ms(observed.durationMs),'Command failed, cancelled or lacks exit proof')
  return true
}
function receiptCore(plan,laneId,executions,events,expectedActual){
  const lane=plan.lanes.find(x=>x.id===laneId)
  need(!!lane&&Array.isArray(executions)&&executions.length===lane.commands.length&&Array.isArray(expectedActual)&&expectedActual.length===lane.commands.length,'Missing command receipt')
  executions.forEach((x,i)=>evaluateCommand(lane.commands[i],x,expectedActual[i]))
  const rh=lane.id.startsWith('rh-')
  need(rh?Array.isArray(events):events===null,'Unexpected or missing reporter events')
  const report=rh?summarizeReporter(lane.files,events):null
  return {schema:'ci-health-shadow-receipt/2',authority:'shadow-only',identity:plan.identity,lane:lane.id,commands:lane.commands,files:lane.files,executions,report}
}
function parity(unsharded,shards){
  const sortRows=xs=>xs.map(x=>({file:x.file,counts:x.counts,nativeSuiteCounts:x.nativeSuiteCounts,skips:x.skips,todos:x.todos,suiteSkips:x.suiteSkips,suiteTodos:x.suiteTodos})).sort((a,b)=>a.file.localeCompare(b.file,'en'))
  const a=sortRows(unsharded),b=sortRows(shards.flat())
  need(new Set(a.map(x=>x.file)).size===a.length&&new Set(b.map(x=>x.file)).size===b.length&&eq(a,b),'Unsharded/sharded per-file and skip-name parity failed')
  return true
}

const absoluteUnix=v=>typeof v==='string'&&v.startsWith('/')&&!v.includes('\0')&&!v.split('/').includes('..')
function parityReports(monolith,shards){
  parity(monolith.perFile,shards.map(x=>x.perFile))
  need(eq(monolith.summary,sumCounts(shards.map(x=>x.summary))),'Cumulative test count parity failed')
  need(eq(suiteCounters(monolith.nativeSuiteCounts),sumSuiteCounts(shards.map(x=>suiteCounters(x.nativeSuiteCounts)))),'Cumulative native suite/topLevel parity failed')
  return true
}
// Independently supplied runner root, not a receipt field. All jobs are reviewed
// homogeneous Linux hosted runners; differing roots fail closed.
function shadowExecutionPaths(runnerTemp,laneId){
  need(typeof runnerTemp==='string'&&runnerTemp.startsWith('/')&&runnerTemp.split('/').slice(1).every(p=>p&&p!=='.'&&p!=='..'&&!p.includes('\\')&&!/[\0\r\n]/.test(p)),'Invalid canonical runner temp root')
  need(['core','str','rh-1','rh-2','rh-3','rh-4','monolith','rh-oracle'].includes(laneId),'Invalid shadow lane path')
  const reporterFile=runnerTemp+'/shadow-helpers/shadow-test-reporter.mjs'
  const scratch=runnerTemp+'/shadow-execution-scratch-'+laneId
  return {reporterFile,scratch,instrumentation:{reporterUrl:pathToFileURL(reporterFile).href,eventDestination:scratch+'/native-events.ndjson'}}
}
function validateShadowReceipt(plan,laneId,receipt,expectedHelpers,expectedRuntime,expectedRunnerTemp){
  const lane=plan.lanes.find(x=>x.id===laneId)
  need(!!lane&&keys(receipt,['schema','authority','identity','lane','commands','files','executions','report','runtime','helpers','instrumentation','events']),'Missing shadow receipt fields')
  need(receipt.schema==='ci-health-shadow-receipt/2'&&receipt.authority==='shadow-only'&&receipt.lane===laneId&&eq(receipt.identity,plan.identity),'Wrong shadow receipt binding')
  const hkeys=['reporterDigest','coreDigest','runnerDigest','plannerDigest']
  need(keys(receipt.helpers,hkeys)&&hkeys.every(k=>/^[a-f0-9]{64}$/.test(receipt.helpers[k]))&&eq(receipt.helpers,expectedHelpers),'Unexpected shadow helper identity')
  const rk=['node','npm','python','finitePython','openblasThreads','ompThreads']
  need(keys(receipt.runtime,[...rk,'nodeExecutable'])&&rk.every(k=>text(receipt.runtime[k])&&receipt.runtime[k]===expectedRuntime[k])&&absoluteUnix(receipt.runtime.nodeExecutable)&&receipt.runtime.nodeExecutable===expectedRuntime.nodeExecutable,'Unexpected runtime identity')
  const rh=lane.id.startsWith('rh-')
  let actual=lane.commands
  if(rh){
    const inst=receipt.instrumentation
    need(eq(inst,shadowExecutionPaths(expectedRunnerTemp,laneId).instrumentation),'Reporter instrumentation differs from independently bound runner paths')
    actual=lane.commands.map(cmd=>{
      need(eq(cmd.slice(0,4),['node','--import','tsx','--test']),'Wrong planned native argv')
      return [expectedRuntime.nodeExecutable,...cmd.slice(1,4),'--test-reporter=spec','--test-reporter='+inst.reporterUrl,
        '--test-reporter-destination=stdout','--test-reporter-destination='+inst.eventDestination,...cmd.slice(4)]
    })
  }else need(receipt.instrumentation===null,'Unexpected non-RH instrumentation')
  const rebuilt=receiptCore(plan,laneId,receipt.executions,receipt.events,actual)
  need(Object.entries(rebuilt).every(([k,v])=>eq(receipt[k],v)),'Shadow receipt not reproduced from native event fields')
  return {schema:'ci-health-partition-receipt/1',identity:plan.identity,lane:laneId,commands:lane.commands,files:lane.files,
    exitCode:0,status:'success',summary:rebuilt.report?.summary??null}
}

export {summarizeReporter,receiptCore,validateShadowReceipt,parity,parityReports,shadowExecutionPaths}
