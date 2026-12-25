import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {buildPartition,validateCoverage,validateReceipts,verifyAggregate,buildShadowExecutionPlan} from './partition-planner.mjs'
import {summarizeReporter,receiptCore,validateShadowReceipt,parity,parityReports,shadowExecutionPaths} from './shadow-receipt-core.mjs'

function plannerFixture(){
const api={buildPartition,validateCoverage,validateReceipts,verifyAggregate};
const scripts=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).scripts;
const files=["compiler/reference-house/current-design-east-ground-downstream.test.ts","compiler/reference-house/current-design-inlet-room-edit.test.ts","compiler/reference-house/current-design-stair-route.test.ts","compiler/reference-house/current-design-plant-pavilion.test.ts","compiler/reference-house/current-design-finite-floor-contour.test.ts","compiler/reference-house/current-design-wet-beam-end.test.ts","compiler/reference-house/current-design-lower-masonry.test.ts","compiler/reference-house/current-design-ground-pockets.test.ts","compiler/reference-house/current-design-engineering-document.test.ts"];
const ids={mergeSha:"6fa0f5137c3645fd7a0ad679d640a07b3b7c5a94",headSha:"6fa0f5137c3645fd7a0ad679d640a07b3b7c5a94",packageBlob:"e26920dd2c4f54ee65ecbf5ccaae62c29bc31064",lockBlob:"26468c355e680d8b25d5e8047813014225976ab4",runId:"1",runAttempt:"1"};
let p=api.buildPartition(scripts,files,ids),passed=[];
const check=(name,f)=>{if(!f())throw Error("FAIL "+name);passed.push(name)}
const reject=(name,f)=>{try{f();throw Error("unexpected acceptance")}catch(e){if(e.message==="unexpected acceptance")throw Error("FAIL "+name)}passed.push(name)}
const clone=x=>JSON.parse(JSON.stringify(x));
check("actual package chain preserved",()=>p.canonicalAliases.length===51&&p.lanes[0].commands.length===50);
check("same inventory permutation deterministic",()=>JSON.stringify(api.buildPartition(scripts,[...files].reverse(),ids))===JSON.stringify(p));
check("4 nonempty shards",()=>p.lanes.slice(2).every(x=>x.files.length>0)&&p.lanes.slice(2).flatMap(x=>x.files).length===files.length);
reject("duplicate input file",()=>api.buildPartition(scripts,[...files,files[0]],ids));
reject("empty shard via short inventory",()=>api.buildPartition(scripts,files.slice(0,3),ids));
reject("nested/noncanonical file",()=>api.buildPartition(scripts,[...files,"compiler/reference-house/deep/test.test.ts"],ids));
reject("unsupported check drift",()=>api.buildPartition({...scripts,check:"npm test"},files,ids));
reject("unsupported chain drift",()=>api.buildPartition({...scripts,test:scripts.test+" && echo okay"},files,ids));
reject("duplicate canonical alias",()=>api.buildPartition({...scripts,test:scripts.test+" && npm run test:str"},files,ids));
reject("missing canonical alias",()=>api.buildPartition({...scripts,test:scripts.test.replace("npm run test:str && ","")},files,ids));
reject("name filtering",()=>api.buildPartition({...scripts,"test:rh-c1":"node --import tsx --test --test-name-pattern=foo compiler/reference-house/*.test.ts"},files,ids));
const modify=(f)=>{const x=clone(p);f(x);return x};
reject("duplicated planned shard",()=>api.validateCoverage(modify(x=>{x.lanes[3].files=x.lanes[2].files})));
reject("missing planned file",()=>api.validateCoverage(modify(x=>{x.lanes[3].files.pop()})));
reject("empty planned shard",()=>api.validateCoverage(modify(x=>{x.lanes[3].files=[]})));
reject("reordered core",()=>api.validateCoverage(modify(x=>{x.lanes[0].commands.reverse()})));
reject("name filter in planned argv",()=>api.validateCoverage(modify(x=>{x.lanes[2].commands[0].splice(4,0,"--test-name-pattern=foo")})));
const receipts=p.lanes.map(l=>({schema:"ci-health-partition-receipt/1",identity:ids,lane:l.id,commands:l.commands,files:l.files,exitCode:0,status:"success",summary:l.id.startsWith("rh-")?{tests:2,pass:2,fail:0,cancelled:0,skipped:0,todo:0}:null}));
const results=Object.fromEntries(p.lanes.map(l=>[l.id,"success"]));
check("valid synthetic receipts",()=>api.validateReceipts(p,receipts,results));
reject("missing receipt",()=>api.validateReceipts(p,receipts.slice(1),results));
reject("duplicate receipt",()=>api.validateReceipts(p,[...receipts.slice(0,-1),receipts[0]],results));
reject("missing independent result",()=>api.validateReceipts(p,receipts,Object.fromEntries(Object.entries(results).slice(1))));
reject("cancelled independent result",()=>api.validateReceipts(p,receipts,{...results,"rh-2":"cancelled"}));
const changeReceipt=f=>{let x=clone(receipts);f(x);return x};
reject("wrong merge SHA",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].identity.mergeSha="0".repeat(40)}),results));
reject("wrong head SHA",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].identity.headSha="0".repeat(40)}),results));
reject("wrong package blob",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].identity.packageBlob="0".repeat(40)}),results));
reject("wrong workflow attempt",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].identity.runAttempt="2"}),results));
reject("wrong file list",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].files=[]}),results));
reject("wrong command",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].commands[0].push("--test-name-pattern=foo")}),results));
reject("bad exit",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].exitCode=1}),results));
reject("summary has missing cases",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].summary.tests=3}),results));
reject("summary fail",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].summary.pass=1;x[2].summary.fail=1}),results));
reject("summary all skipped",()=>api.validateReceipts(p,changeReceipt(x=>{x[2].summary.pass=0;x[2].summary.skipped=2}),results));

check("aggregate independently rebuilt",()=>api.verifyAggregate(scripts,files,ids,p,receipts,results));
reject("self-consistent omitted alias plan",()=>{
  const mutated=clone(p)
  mutated.canonicalAliases=mutated.canonicalAliases.filter(x=>x!=="test:repo")
  mutated.lanes[0].commands=mutated.lanes[0].commands.filter(x=>x[2]!=="test:repo")
  const r=clone(receipts)
  r[0].commands=mutated.lanes[0].commands
  api.verifyAggregate(scripts,files,ids,mutated,r,results)
});
reject("self-consistent wrong SHA plan",()=>{
  const changed={...ids,mergeSha:"0".repeat(40)}
  const wrong=api.buildPartition(scripts,files,changed)
  const r=receipts.map(x=>({...x,identity:changed}))
  api.verifyAggregate(scripts,files,ids,wrong,r,results)
});
reject("self-consistent omitted file plan",()=>{
  const wrong=api.buildPartition(scripts,files.slice(1),ids)
  const r=receipts.map((x,i)=>({...x,files:wrong.lanes[i].files,commands:wrong.lanes[i].commands}))
  api.verifyAggregate(scripts,files,ids,wrong,r,results)
});
return {p,passed};
}
function receiptFixture(){
const a='compiler/reference-house/a.test.ts',b='compiler/reference-house/b.test.ts',c='compiler/reference-house/c.test.ts'
const counts=(p,s=0,t=0)=>({tests:p+s+t,pass:p,fail:0,cancelled:0,skipped:s,todo:t})
const summ=(f,C,success=true,S={suites:0,topLevel:C.tests})=>({kind:'summary',file:f,success,durationMs:10,counts:C,nativeSuiteCounts:S})
const mark=(f,id,name,outcome='skip',reason='native precondition')=>({kind:'marker',entryFile:f,definitionFile:f,testId:id,name,line:4,column:1,nesting:0,outcome,reason})
let ev=[mark(a,1,'native a'),summ(a,counts(2,1)),mark(b,2,'todo b','todo',true),summ(b,counts(1,0,1)),summ(null,counts(3,1,1))]
const checks=[],check=(name,fn)=>{if(!fn())throw Error('FAIL '+name);checks.push(name)},reject=(name,fn)=>{let ok=false;try{fn()}catch{ok=true}if(!ok)throw Error('FAIL '+name);checks.push(name)}
const cp=x=>JSON.parse(JSON.stringify(x)),change=f=>{const r=cp(ev);f(r);return r}
const result=summarizeReporter([a,b],ev)
check('per-file and cumulative counts',()=>result.perFile.length===2&&result.summary.tests===5&&result.perFile[0].skips[0].name==='native a'&&result.perFile[1].todos[0].name==='todo b')
reject('missing file summary',()=>summarizeReporter([a,b],ev.filter(e=>e.file!==b)))
reject('missing cumulative',()=>summarizeReporter([a,b],ev.slice(0,-1)))
reject('duplicate file summary',()=>summarizeReporter([a,b],change(x=>x.splice(2,0,summ(a,counts(2,1))))))
reject('unknown file summary',()=>summarizeReporter([a,b],change(x=>x[1].file=c)))
reject('unknown marker entry',()=>summarizeReporter([a,b],change(x=>x[0].entryFile=c)))
reject('missing skip marker',()=>summarizeReporter([a,b],ev.slice(1)))
reject('duplicate marker ID',()=>summarizeReporter([a,b],change(x=>x.splice(1,0,x[0]))))
reject('missing todo marker',()=>summarizeReporter([a,b],ev.filter(e=>e.outcome!=='todo')))
reject('bad marker reason',()=>summarizeReporter([a,b],change(x=>x[0].reason=false)))
reject('outside marker path',()=>summarizeReporter([a,b],change(x=>x[0].definitionFile='../escape')))
reject('summary count inconsistency',()=>summarizeReporter([a,b],change(x=>x[1].counts.tests=9)))
reject('cumulative disagreement',()=>summarizeReporter([a,b],change(x=>x.at(-1).counts=counts(4,1,1))))
reject('failed file summary',()=>summarizeReporter([a,b],change(x=>x[1].success=false)))
reject('cancelled count',()=>summarizeReporter([a,b],change(x=>{x[1].counts.pass--;x[1].counts.cancelled++})))
reject('interrupted stream',()=>summarizeReporter([a,b],[{kind:'interrupted'}]))
reject('event after final summary',()=>summarizeReporter([a,b],[...ev,mark(a,3,'late')]))
reject('empty file summary',()=>summarizeReporter([a,b],change(x=>x[1].counts=counts(0))))
reject('all skipped shard',()=>summarizeReporter([a], [mark(a,1,'only'),summ(a,counts(0,1)),summ(null,counts(0,1))]))
check('all-skipped individual file can retain explicit proof',()=>summarizeReporter([a,b],[mark(a,1,'only'),summ(a,counts(0,1)),summ(b,counts(1)),summ(null,counts(1,1))]).summary.pass===1)
const planned=['node','--import','tsx','--test',a,b],actual=['node','--import','tsx','--test','--reporter=proof',a,b]
const observation={planned,actual,exitCode:0,signal:null,durationMs:20}
const fakePlan={identity:{mergeSha:'a'.repeat(40)},lanes:[{id:'rh-1',commands:[planned],files:[a,b]}]}
check('successful command and report',()=>receiptCore(fakePlan,'rh-1',[observation],ev,[actual]).authority==='shadow-only')
reject('nonzero exit despite valid summary',()=>receiptCore(fakePlan,'rh-1',[{...observation,exitCode:1}],ev,[actual]))
reject('signal despite valid summary',()=>receiptCore(fakePlan,'rh-1',[{...observation,signal:'SIGTERM'}],ev,[actual]))
reject('missing command record',()=>receiptCore(fakePlan,'rh-1',[],ev,[actual]))
reject('wrong executed argv',()=>receiptCore(fakePlan,'rh-1',[{...observation,actual:[...actual,'--test-name-pattern=x']}],ev,[actual]))
check('parity exact across reordered shards',()=>parity(result.perFile,[[result.perFile[1]],[result.perFile[0]]]))
reject('parity missing file',()=>parity(result.perFile,[[result.perFile[1]]]))
reject('changed skip name despite equal counts',()=>{const shifted=cp(result.perFile);shifted[0].skips[0].name='other';parity(result.perFile,[shifted])})

const runtime={node:'v24.24.0',npm:'11',python:'Python 3.12',finitePython:'Python 3.12',nodeExecutable:'/usr/bin/node',openblasThreads:'1',ompThreads:'1'}
const helpers={reporterDigest:'1'.repeat(64),coreDigest:'2'.repeat(64),runnerDigest:'3'.repeat(64),plannerDigest:'4'.repeat(64)}
const runnerTemp='/home/runner/work/_temp'
 const instrumentation=shadowExecutionPaths(runnerTemp,'rh-1').instrumentation
const actual2=['/usr/bin/node','--import','tsx','--test','--test-reporter=spec','--test-reporter='+instrumentation.reporterUrl,
  '--test-reporter-destination=stdout','--test-reporter-destination='+instrumentation.eventDestination,a,b]
const observation2={...observation,actual:actual2}
const r2={...receiptCore(fakePlan,'rh-1',[observation2],ev,[actual2]),runtime,helpers,instrumentation,events:ev}
check('v2 receipt revalidated before projection',()=>validateShadowReceipt(fakePlan,'rh-1',r2,helpers,runtime,runnerTemp).summary.tests===5)
const editR=f=>{const r=cp(r2);f(r);return r}
reject('wrong receipt SHA',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>r.identity.mergeSha='0'.repeat(40)),helpers,runtime,runnerTemp))
reject('wrong helper hash',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>r.helpers.reporterDigest='0'.repeat(64)),helpers,runtime,runnerTemp))
reject('changed runtime',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>r.runtime.node='v24.25.0'),helpers,runtime,runnerTemp))
reject('forged successful report',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>r.report.summary.pass=9),helpers,runtime,runnerTemp))
reject('missing events with intact report',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>r.events=[]),helpers,runtime,runnerTemp))
reject('filter hidden in actual argv',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>r.executions[0].actual.push('--test-name-pattern=x')),helpers,runtime,runnerTemp))
reject('paired forged reporter URL and matching actual argv',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>{const forged='file:///tmp/forged.mjs';r.instrumentation.reporterUrl=forged;r.executions[0].actual[5]='--test-reporter='+forged}),helpers,runtime,runnerTemp))
reject('paired forged event path and matching actual argv',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>{const forged=runnerTemp+'/shadow-execution-scratch-rh-2/native-events.ndjson';r.instrumentation.eventDestination=forged;r.executions[0].actual[7]='--test-reporter-destination='+forged}),helpers,runtime,runnerTemp))
reject('paired forged actual Node executable',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>{r.runtime.nodeExecutable='/tmp/forged-node';r.executions[0].actual[0]=r.runtime.nodeExecutable}),helpers,runtime,runnerTemp))
reject('different independently supplied runner root',()=>validateShadowReceipt(fakePlan,'rh-1',r2,helpers,runtime,'/different/root'))
reject('malformed independently supplied runner root',()=>shadowExecutionPaths(runnerTemp+'/../_temp','rh-1'))
reject('missing independent runner root',()=>validateShadowReceipt(fakePlan,'rh-1',r2,helpers,runtime,undefined))
reject('missing todo reason event despite intact counts',()=>validateShadowReceipt(fakePlan,'rh-1',editR(r=>r.events=r.events.filter(e=>e.outcome!=='todo')),helpers,runtime,runnerTemp))

const sa=summ(a,counts(1),true,{suites:1,topLevel:2}),sb=summ(b,counts(1),true,{suites:1,topLevel:2})
const suite=mark(a,9,'skipped suite','suite-skip','suite reason'),suiteTodo=mark(b,9,'todo suite','suite-todo','suite todo reason')
const suiteEvents=[suite,sa,suiteTodo,sb,summ(null,counts(2),true,{suites:2,topLevel:4})]
const suiteFull=summarizeReporter([a,b],suiteEvents)
const shardA=summarizeReporter([a],[suite,sa,summ(null,counts(1),true,{suites:1,topLevel:2})])
const shardB=summarizeReporter([b],[suiteTodo,sb,summ(null,counts(1),true,{suites:1,topLevel:2})])
check('suite skip/todo separate from per-test arithmetic',()=>suiteFull.summary.tests===2&&suiteFull.summary.skipped===0&&suiteFull.summary.todo===0&&suiteFull.perFile[0].suiteSkips[0].reason==='suite reason'&&suiteFull.perFile[1].suiteTodos[0].reason==='suite todo reason')
check('per-file suite/topLevel preserved',()=>suiteFull.perFile[0].nativeSuiteCounts.suites===1&&suiteFull.perFile[0].nativeSuiteCounts.topLevel===2)
check('suite marker and native count parity',()=>parityReports(suiteFull,[shardA,shardB]))
reject('omitted per-file suite counts',()=>{const r=cp(suiteEvents);delete r[1].nativeSuiteCounts;summarizeReporter([a,b],r)})
reject('omitted cumulative topLevel',()=>{const r=cp(suiteEvents);delete r.at(-1).nativeSuiteCounts.topLevel;summarizeReporter([a,b],r)})
reject('bad negative native suite count',()=>{const r=cp(suiteEvents);r[1].nativeSuiteCounts.suites=-1;summarizeReporter([a,b],r)})
reject('suite marker beyond native suite count',()=>{const r=cp(suiteEvents);r[1].nativeSuiteCounts.suites=0;summarizeReporter([a,b],r)})
reject('suite marker cannot count as test skip',()=>{const r=cp(suiteEvents);r[0].outcome='skip';summarizeReporter([a,b],r)})
reject('removed suite skip fails same-head parity',()=>{const r=summarizeReporter([a],[sa,summ(null,counts(1),true,{suites:1,topLevel:2})]);parityReports(suiteFull,[r,shardB])})
reject('changed suite skip reason fails parity',()=>{const r=summarizeReporter([a],[{...suite,reason:'different'},sa,summ(null,counts(1),true,{suites:1,topLevel:2})]);parityReports(suiteFull,[r,shardB])})
reject('removed suite todo fails parity',()=>{const r=summarizeReporter([b],[sb,summ(null,counts(1),true,{suites:1,topLevel:2})]);parityReports(suiteFull,[shardA,r])})
reject('changed per-file topLevel fails parity',()=>{const r=cp(shardA);r.perFile[0].nativeSuiteCounts.topLevel++;parityReports(suiteFull,[r,shardB])})
reject('changed cumulative topLevel fails parity',()=>{const r=cp(shardA);r.nativeSuiteCounts.topLevel++;parityReports(suiteFull,[r,shardB])})
reject('native cumulative suite count mismatch',()=>{const r=cp(suiteEvents);r.at(-1).nativeSuiteCounts.suites++;summarizeReporter([a,b],r)})
reject('native cumulative topLevel mismatch',()=>{const r=cp(suiteEvents);r.at(-1).nativeSuiteCounts.topLevel++;summarizeReporter([a,b],r)})
return checks;
}
test('source-bound six-lane planner and unchanged serial/full RH comparator commands',()=>{
 const r=plannerFixture()
 assert.equal(r.passed.length,35)
 const scripts=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).scripts
 const extended=buildShadowExecutionPlan(scripts,r.p.inventory,r.p.identity)
 assert.deepEqual(extended.lanes.slice(0,6),r.p.lanes)
 assert.deepEqual(extended.lanes[6],{id:'monolith',commands:[['npm','run','check']],files:[]})
 assert.deepEqual(extended.lanes[7],{id:'rh-oracle',commands:[['node','--import','tsx','--test',...r.p.inventory]],files:r.p.inventory})
})
test('corrected native receipt and parity adversity fixture',()=>{
 assert.equal(receiptFixture().length,57)
})

test('stitched eight-lane command/runtime receipts preserve ordinary oracle and full RH parity',()=>{
 const {p:base}=plannerFixture()
 const scripts=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).scripts
 const plan=buildShadowExecutionPlan(scripts,base.inventory,base.identity)
 const helpers={reporterDigest:'1'.repeat(64),coreDigest:'2'.repeat(64),runnerDigest:'3'.repeat(64),plannerDigest:'4'.repeat(64)}
 const runnerTemp='/home/runner/work/_temp'
 const runtime={node:'v24.24.0',npm:'10.0.0',python:'Python 3.12.0',finitePython:'Python 3.12.0',openblasThreads:'1',ompThreads:'1',nodeExecutable:'/usr/bin/node'}
 const counts=n=>({tests:n,pass:n,fail:0,cancelled:0,skipped:0,todo:0})
 const summ=(file,n)=>({kind:'summary',file,success:true,durationMs:1,counts:counts(n),nativeSuiteCounts:{suites:0,topLevel:n}})
 const make=lane=>{
  const rh=lane.id.startsWith('rh-')
  const instrumentation=rh?shadowExecutionPaths(runnerTemp,lane.id).instrumentation:null
  const actual=lane.commands.map(cmd=>rh?[runtime.nodeExecutable,...cmd.slice(1,4),'--test-reporter=spec','--test-reporter='+instrumentation.reporterUrl,
    '--test-reporter-destination=stdout','--test-reporter-destination='+instrumentation.eventDestination,...cmd.slice(4)]:cmd)
  const executions=lane.commands.map((planned,i)=>({planned,actual:actual[i],exitCode:0,signal:null,durationMs:1}))
  const events=rh?[...lane.files.map(file=>summ(file,1)),summ(null,lane.files.length)]:null
  return {...receiptCore(plan,lane.id,executions,events,actual),runtime,helpers,instrumentation,events}
 }
 const receipts=Object.fromEntries(plan.lanes.map(l=>[l.id,make(l)]))
 const projected=Object.fromEntries(plan.lanes.map(l=>[l.id,validateShadowReceipt(plan,l.id,receipts[l.id],helpers,runtime,runnerTemp)]))
 assert.equal(verifyAggregate(scripts,base.inventory,base.identity,base,base.lanes.map(l=>projected[l.id]),
   Object.fromEntries(base.lanes.map(l=>[l.id,'success']))),true)
 assert.deepEqual(projected.monolith.commands,[['npm','run','check']])
 assert.equal(projected.monolith.summary,null)
 assert.equal(parityReports(receipts['rh-oracle'].report,['rh-1','rh-2','rh-3','rh-4'].map(id=>receipts[id].report)),true)
 const forged=structuredClone(receipts.monolith)
 forged.executions[0].actual.push('--ignore-scripts')
 assert.throws(()=>validateShadowReceipt(plan,'monolith',forged,helpers,runtime,runnerTemp))
 const missing=structuredClone(receipts['rh-oracle'])
 missing.events.shift()
 assert.throws(()=>validateShadowReceipt(plan,'rh-oracle',missing,helpers,runtime,runnerTemp))
})

test('reject lifecycle hooks omitted by expanded check/test or direct RH invocation',()=>{
 const {p}=plannerFixture()
 const scripts=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).scripts
 for(const hook of ['precheck','postcheck','pretest','posttest','pretest:rh-c1','posttest:rh-c1']){
  assert.throws(()=>buildShadowExecutionPlan({...scripts,[hook]:'echo omitted lifecycle'},p.inventory,p.identity),/Unsupported omitted npm lifecycle hook/)
  assert.throws(()=>buildShadowExecutionPlan({...scripts,[hook]:''},p.inventory,p.identity),/Unsupported omitted npm lifecycle hook/)
 }
 // Other leaf scripts still execute through npm run, so their ordinary hooks
 // remain present rather than spuriously blocking the shadow split.
 assert.deepEqual(buildShadowExecutionPlan({...scripts,'pretest:str':'echo retained leaf hook'},p.inventory,p.identity).lanes[1].commands,[['npm','run','test:str']])
})
