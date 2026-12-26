// STR Q1 private shadow-only contract. Reviewed source, selected execution separately bound.
import {createHash} from 'node:crypto'
const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const need=(x,m)=>{if(!x)throw Error(m)};
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const gi=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const abs=v=>typeof v==='string'&&v.startsWith('/')&&!v.includes('\\')&&!v.split('/').slice(1).some(x=>!x||x==='.'||x==='..'||/[\0\r\n]/.test(x));
const path=v=>typeof v==='string'&&v.startsWith('project/str/studies/')&&!v.includes('\\')&&!v.split('/').some(x=>!x||x==='.'||x==='..');
const order=(a,b)=>a<b?-1:a>b?1:0;
const ids=[...Array(53)].map((_,i)=>i+1);
const SOURCE={commit:'77a457e52ed91498c00b811cfe4cc292676625b9',tree:'bb6bdf1b87c2e5c880b689a655bce30948d01581',packageBlob:'e26920dd2c4f54ee65ecbf5ccaae62c29bc31064',lockBlob:'26468c355e680d8b25d5e8047813014225976ab4'};
const MANIFEST_SHA='27c23a6ed0f5c20a4ba1749fc77a5c751424b461506abbe39e8572a6f945d3b3';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function strictText(bytes){need(bytes instanceof Uint8Array,'Missing raw bytes');const raw=Buffer.from(bytes),text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);need(raw.equals(Buffer.from(text,'utf8')),'Noncanonical raw UTF8');return text}
function strictJson(bytes,pretty=false){const text=strictText(bytes),value=JSON.parse(text);need(text===JSON.stringify(value,null,pretty?2:undefined)+'\n','Noncanonical raw JSON');return value}
const sourceTuple=v=>keys(v,['commit','tree','packageBlob','lockBlob'])&&Object.values(v).every(gi)
const approvedPath=p=>typeof p==='string'&&(p==='.github/workflows/shadow-core-str-rh-q1.yml'||/^scripts\/ci-shadow\/q1-combined\/(core|str|rh|shared)\/[A-Za-z0-9_.-]+$/.test(p))
function validateExecutionBasis(basis,approvedChanges,bytes){
 need(bytes instanceof Uint8Array&&eq(basis,strictJson(bytes)),'Selected execution basis raw bytes differ')
 need(keys(basis,['reviewed','executed','ancestry','changes'])&&eq(basis.reviewed,SOURCE)&&sourceTuple(basis.executed)&&basis.executed.packageBlob===SOURCE.packageBlob&&basis.executed.lockBlob===SOURCE.lockBlob&&basis.executed.commit!==SOURCE.commit&&basis.ancestry===true,'Wrong reviewed/executed source basis')
 need(Array.isArray(approvedChanges)&&approvedChanges.length>0&&eq(basis.changes,approvedChanges)&&approvedChanges.every(x=>keys(x,['path','status','oldBlob','newBlob','mode'])&&approvedPath(x.path)&&x.status==='A'&&x.oldBlob===null&&gi(x.newBlob)&&x.mode==='100644')&&eq(approvedChanges.map(x=>x.path),[...new Set(approvedChanges.map(x=>x.path))].sort(order)),'Unapproved execution-base delta')
 return true
}
const GROUP_IDS=['str-1','str-2','str-3','str-4','str-5'];
const ranges=[[1,2],[3,43],[44,44],[45,49],[50,53]];
function validateManifest(m,packageScript,manifestBytes){
 need(manifestBytes instanceof Uint8Array&&digest(manifestBytes)===MANIFEST_SHA&&eq(m,strictJson(manifestBytes)),'Wrong independent pinned raw manifest')
 need(keys(m,['schema','source','commands','groups','tests','oracle'])&&m.schema==='str-q1-manifest/2'&&eq(m.source,SOURCE)&&m.oracle==='str-oracle','Unexpected manifest source');
 need(Array.isArray(m.commands)&&eq(m.commands.map(x=>x.id),ids)&&m.commands.every(x=>keys(x,['id','argv'])&&Array.isArray(x.argv)&&x.argv.length>0&&x.argv.every(v=>typeof v==='string'&&v.length>0&&!/[\0\r\n]/.test(v))),'Invalid command inventory');
 need(m.commands.map(x=>x.argv.join(' ')).join(' && ')===packageScript,'Package test:str drift');
 need(eq(m.groups,GROUP_IDS.map((id,i)=>({id,ids:ids.slice(ranges[i][0]-1,ranges[i][1])}))), 'Wrong partition order/coverage');
 need(Array.isArray(m.tests)&&m.tests.length===64&&eq(m.tests.map(x=>x.file),[...new Set(m.tests.map(x=>x.file))].sort())&&m.tests.every(x=>keys(x,['file','blob','names','locations'])&&path(x.file)&&x.file.endsWith('.test.mjs')&&gi(x.blob)&&Array.isArray(x.names)&&x.names.length>0&&x.names.every(v=>typeof v==='string'&&v.length>0)&&Array.isArray(x.locations)&&x.locations.length===x.names.length&&x.locations.every(v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isSafeInteger(n)&&n>0))), 'Test inventory drift');
 const n=m.tests.flatMap(x=>x.names);need(n.length===244&&new Set(n).size===244,'Leaf inventory drift');
 need(eq(m.commands[1].argv,['node','--test','project/str/studies/*.test.mjs']),'Node command drift');return true;
}
function expectedIds(m,lane){need(GROUP_IDS.includes(lane)||lane===m.oracle,'Unexpected lane');return lane===m.oracle?ids:m.groups.find(x=>x.id===lane).ids}
function expectedActual(m,c,ctx,lane){
 need(abs(ctx.runnerTemp)&&abs(ctx.nodeExecutable)&&ctx.runnerTemp==='/home/runner/work/_temp'&&ctx.nodeExecutable==='/opt/hostedtoolcache/node/24.24.0/x64/bin/node','Untrusted runtime paths');
 if(c.id!==2)return [...c.argv];
 return [ctx.nodeExecutable,'--test','--test-reporter=spec','--test-reporter=file://'+ctx.runnerTemp+'/str-q1-helpers/str-reporter.mjs','--test-reporter-destination=stdout','--test-reporter-destination='+ctx.runnerTemp+'/str-q1-'+lane+'/events.ndjson',...m.tests.map(x=>x.file)];
}
const countKeys=['tests','pass','fail','cancelled','skipped','todo','suites','topLevel'];
function count(c,n){need(keys(c,countKeys)&&countKeys.every(k=>Number.isSafeInteger(c[k])&&c[k]>=0)&&c.tests===n&&c.pass===n&&c.topLevel===n&&['fail','cancelled','skipped','todo','suites'].every(k=>c[k]===0),'Native count/suite/skip drift');return c}
function normalizeEvents(m,events){
 need(Array.isArray(events)&&events.length>0,'Missing native events');const by=new Map(m.tests.map(x=>[x.file,{expected:x,leaves:[],summary:null}]));let total=null;
 for(const e of events){
  need(total===null&&e&&typeof e==='object','Event after final summary');
  if(e.kind==='leaf'){
   need(keys(e,['kind','entryFile','definitionFile','name','testId','line','column','nesting','outcome'])&&by.has(e.entryFile)&&path(e.definitionFile)&&e.definitionFile===e.entryFile&&e.outcome==='pass'&&typeof e.name==='string'&&[e.testId,e.line,e.column,e.nesting].every(x=>Number.isSafeInteger(x)&&x>=0)&&e.nesting===0,'Unexpected native leaf, failure, skip, suite or source');
   const r=by.get(e.entryFile),at=r.expected.names.indexOf(e.name);need(r.summary===null&&at>=0&&eq([e.line,e.column],r.expected.locations[at])&&!r.leaves.some(x=>x.name===e.name||x.testId===e.testId),'Unknown/duplicate native leaf or wrong source location');r.leaves.push({...e});
  }else if(e.kind==='summary'){
   need(keys(e,['kind','file','success','counts'])&&e.success===true,'Failed or malformed test summary');
   if(e.file===null){total=count(e.counts,244);continue}
   need(by.has(e.file),'Unknown test file summary');const r=by.get(e.file);need(r.summary===null,'Duplicate test file summary');r.summary=count(e.counts,r.expected.names.length);
  }else throw Error('Unexpected reporter event');
 }
 need(total!==null,'Missing cumulative summary');const files=m.tests.map(x=>{const r=by.get(x.file);need(r.summary!==null&&eq(r.leaves.map(v=>v.name).sort(order),[...x.names].sort(order)),'Incomplete exact leaf/file outcomes');return {file:x.file,counts:r.summary,leaves:r.leaves.map(v=>({definitionFile:v.definitionFile,name:v.name,line:v.line,column:v.column,nesting:v.nesting,outcome:v.outcome})).sort((a,b)=>order(a.name,b.name))}});
 return {counts:total,files};
}
function snapOk(s,ctx){return keys(s,['source','executed','trackedDigest','ignoredDigest'])&&eq(s.source,SOURCE)&&eq(s.executed,ctx.executionBasis.executed)&&sha(s.trackedDigest)&&sha(s.ignoredDigest)}
function identity(i,ctx){return keys(i,['source','executed','executionBasisSHA','runId','attempt'])&&eq(i.source,SOURCE)&&eq(i.executed,ctx.executionBasis.executed)&&i.executionBasisSHA===digest(ctx.executionBasisBytes)&&typeof i.runId==='string'&&/^[1-9][0-9]*$/.test(i.runId)&&typeof i.attempt==='string'&&/^[1-9][0-9]*$/.test(i.attempt)}
function verifyReceipts(m,ctx,receipts){
 validateManifest(m,ctx.packageScript,ctx.manifestBytes);
 need(validateExecutionBasis(ctx.executionBasis,ctx.approvedChanges,ctx.executionBasisBytes)&&snapOk(ctx.baseline,ctx),'Missing independent selected execution/source baseline');
 need(identity(ctx.identity,ctx)&&sha(ctx.manifestSHA)&&ctx.manifestSHA===MANIFEST_SHA&&keys(ctx.helperDigests,['contract','runner','reporter','runtime'])&&Object.values(ctx.helperDigests).every(sha)&&ctx.runtime&&ctx.runtime.nodeExecutable===ctx.nodeExecutable&&ctx.runtime.npmScript&&sha(ctx.runtime.npmScript.envSHA)&&sha(ctx.runtime.npmScript.pathSHA)&&ctx.runtime.npmScript.scope==='npm-effective-scoped/1','Trusted identity/runtime/helper boundary missing');
 const lanes=[...GROUP_IDS,m.oracle];need(Array.isArray(receipts)&&receipts.length===lanes.length&&new Set(receipts.map(x=>x.lane)).size===lanes.length&&lanes.every(x=>receipts.some(r=>r.lane===x)),'Missing/duplicate/wrong lane receipt');
 const all=new Map();
 for(const r of receipts){
  need(keys(r,['schema','authority','identity','lane','manifestSHA','helperDigests','runtime','before','after','executions','events','effectAudit'])&&r.schema==='str-q1-receipt/1'&&r.authority==='shadow-only'&&eq(r.identity,ctx.identity)&&r.manifestSHA===ctx.manifestSHA&&eq(r.helperDigests,ctx.helperDigests)&&eq(r.runtime,ctx.runtime)&&snapOk(r.before,ctx)&&snapOk(r.after,ctx)&&eq(r.before,r.after)&&eq(r.before,ctx.baseline)&&r.effectAudit==='persistent-snapshot-only','Receipt source/runtime/snapshot boundary differs');
  const expected=expectedIds(m,r.lane);need(Array.isArray(r.executions)&&eq(r.executions.map(x=>x.id),expected),'Missing or reordered command receipt');
  for(const x of r.executions){const c=m.commands[x.id-1];need(keys(x,['id','planned','actual','exitCode','signal','durationMs','stdoutSHA','stderrSHA'])&&eq(x.planned,c.argv)&&eq(x.actual,expectedActual(m,c,ctx,r.lane))&&x.exitCode===0&&x.signal===null&&Number.isFinite(x.durationMs)&&x.durationMs>0&&sha(x.stdoutSHA)&&sha(x.stderrSHA),'Wrong argv/status/timing/output evidence');}
  const leaves=expected.includes(2)?normalizeEvents(m,r.events):null;
  need(expected.includes(2)||r.events===null,'Unexpected reporter output');all.set(r.lane,{r,leaves});
 }
 const direct=all.get(m.oracle);const candidate=GROUP_IDS.flatMap(x=>all.get(x).r.executions);
 const baseline=direct.r.executions;
 need(eq(candidate.map(x=>x.id),ids),'Incomplete candidate command inventory');
 need([...all.values()].every(x=>eq(x.r.before,direct.r.before)),'Different tracked/ignored starting state');
 for(let i=0;i<53;i++){const c=candidate[i],o=baseline[i];if(c.id===2){need(eq(all.get('str-1').leaves,direct.leaves)&&c.stderrSHA===o.stderrSHA,'Native semantic outcomes or stderr differ')}else need(c.stdoutSHA===o.stdoutSHA&&c.stderrSHA===o.stderrSHA,'Exact command output parity failed at '+c.id)}
 return {semanticParity:true,scope:'same-source instrumented direct STR oracle',tests:244,commands:53,providerAuthentication:'EXTERNAL_REQUIRED',ordinaryFullCheck:'EXTERNAL_REQUIRED',transientEffects:'UNMEASURED_HOLD',protectedAuthority:false};
}
function verifyPayload(r,entries){
 need(entries instanceof Map,'Missing externally decoded artifact members');
 const payload=['receipt.json',...r.executions.flatMap(x=>{const p=String(x.id).padStart(3,'0');return [p+'.stdout',p+'.stderr']}),...(r.events===null?[]:['events.ndjson'])].sort();
 need(eq([...entries.keys()].sort(),payload)&&[...entries.values()].every(x=>x instanceof Uint8Array),'Missing/extra artifact member');
 need(eq(strictJson(entries.get('receipt.json'),true),r),'Noncanonical artifact receipt JSON');
 for(const x of r.executions){const p=String(x.id).padStart(3,'0');need(digest(entries.get(p+'.stdout'))===x.stdoutSHA&&digest(entries.get(p+'.stderr'))===x.stderrSHA,'Raw command-output member differs')}
 if(r.events!==null)need(strictText(entries.get('events.ndjson'))===r.events.map(x=>JSON.stringify(x)+'\n').join(''),'Raw native event member differs');
 return true;
}
function ordinaryStrSegment(m,ctx,o,bytes,stderrBytes,direct,directMembers){
 validateManifest(m,ctx.packageScript,ctx.manifestBytes)
 need(validateExecutionBasis(ctx.executionBasis,ctx.approvedChanges,ctx.executionBasisBytes)&&identity(ctx.identity,ctx),'Ordinary source basis missing')
 need(ctx.ordinaryEnvironment&&eq(ctx.ordinaryEnvironment,ctx.runtime.npmScript),'Unverified ordinary effective npm environment scope')
 need(keys(o,['schema','identity','actual','exitCode','signal','stdoutSHA','stderrSHA','trackedBefore','trackedAfter','strEnvironmentSHA'])&&o.schema==='str-q1-ordinary-projection/1'&&eq(o.identity,ctx.identity)&&eq(o.actual,['npm','run','check'])&&o.exitCode===0&&o.signal===null&&bytes instanceof Uint8Array&&stderrBytes instanceof Uint8Array&&sha(o.stderrSHA)&&o.stderrSHA===digest(stderrBytes)&&sha(o.stdoutSHA)&&o.stdoutSHA===digest(bytes)&&o.strEnvironmentSHA===ctx.ordinaryEnvironment.envSHA&&o.trackedBefore===direct.before.trackedDigest&&o.trackedAfter===o.trackedBefore,'Ordinary oracle source/command/status/raw stream differs');
 need(verifyPayload(direct,directMembers),'Direct artifact incomplete');
 const clean=x=>x.split(/\r?\n/).filter(x=>x.trim().length>0), all=clean(strictText(bytes));
 const marker='> test:str',command='> '+ctx.packageScript,next='> test:oas';
 const loc=all.indexOf(marker),end=all.indexOf(next,loc+1);
 need(loc>=0&&all.lastIndexOf(marker)===loc&&end>loc&&all[loc+1]===command,'Ordinary STR alias boundary absent or changed');
 const segment=all.slice(loc+2,end), first=clean(strictText(directMembers.get('001.stdout')));
 need(eq(segment.slice(0,first.length),first),'Ordinary steel check differs');
 const stop=segment.findIndex((x,i)=>i>=first.length&&/^ℹ duration_ms [0-9.]+$/.test(x));need(stop>=first.length,'Ordinary native test end absent');
 const directNode=clean(strictText(directMembers.get('002.stdout'))), node=segment.slice(first.length,stop+1);
 function parse(lines){
  const leaves=[],counts=new Map(),diagnostics=[];
  for(const l of lines){
   const a=l.match(/^✔ (.+) \(([0-9.]+)ms\)$/);if(a){need(Number.isFinite(+a[2]),'Bad spec leaf time');leaves.push(a[1]);continue}
   const b=l.match(/^ℹ (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) ([0-9.]+)$/);if(b){need(!counts.has(b[1])&&Number.isFinite(+b[2]),'Duplicate/malformed spec summary');counts.set(b[1],+b[2]);continue}
   // Preserve exact diagnostics apart from explicitly nondeterministic unittest elapsed.
   // A foreign test/summary glyph is never treated as benign diagnostics.
   need(!/^[✔✖ℹ⏭]/.test(l),'Unexpected spec outcome');
   diagnostics.push(l.replace(/^(Ran \d+ tests? in )\d+(?:\.\d+)?s$/,'$1<duration>s'));
  }
  need(counts.size===8&&counts.get('tests')===244&&counts.get('pass')===244&&['suites','fail','cancelled','skipped','todo'].every(k=>counts.get(k)===0)&&counts.get('duration_ms')>0&&eq(leaves.sort(order),m.tests.flatMap(x=>x.names).sort(order)),'Ordinary spec native outcomes differ');return diagnostics.sort(order)
 }
 need(eq(parse(node),parse(directNode)),'Ordinary/direct native stdout diagnostics differ');
 const tail=direct.executions.filter(x=>x.id>=3).flatMap(x=>clean(strictText(directMembers.get(String(x.id).padStart(3,'0')+'.stdout'))));
 need(eq(segment.slice(stop+1),tail),'Ordinary/direct Python substantive stdout differs');
 return {ordinaryFullCheckProjection:true,scope:'raw independently authenticated full npm check required; STR stdout parity only',stderrScope:'direct per-command raw stderr matched; ordinary global stderr not attributable to STR',providerAuthentication:'EXTERNAL_REQUIRED',transientEffects:'UNMEASURED_HOLD',protectedAuthority:false};
}
export {ordinaryStrSegment,verifyPayload,SOURCE,MANIFEST_SHA,GROUP_IDS,validateManifest,validateExecutionBasis,strictText,strictJson,expectedIds,expectedActual,normalizeEvents,verifyReceipts};
