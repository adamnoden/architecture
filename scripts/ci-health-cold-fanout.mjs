/** Prospective cold fan-out contract. No remote fetch, orchestration, receipt reuse, or gate promotion.
 * An independent owner must authenticate provider/attempt/runtime/artifact data before calling.
 * Ordinary full cold comparison is mandatory and successful parity is diagnostic only. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

export const SERIAL_NAMES=Object.freeze([
  "typecheck",
  "test:project-control",
  "test:repo",
  "test:compiler-discovery",
  "test:readme-contracts",
  "test:publication-pdf",
  "test:publication-adapters",
  "test:brand",
  "test:routes",
  "test:drawings",
  "test:sanitation",
  "test:nomenclature-regressions",
  "test:dataplate",
  "test:core",
  "test:p0",
  "test:crosswalk",
  "test:rwt",
  "test:str",
  "test:oas",
  "test:had",
  "test:mat",
  "test:rh-c1",
  "test:cf01",
  "test:publication-drawing",
  "test:publication-drawing-v2",
  "test:architectural-drawing",
  "test:drw-freeze",
  "test:rh-c2",
  "test:rh-c3",
  "test:rh-c4",
  "test:rh-c5",
  "test:ch00",
  "test:ch01",
  "test:ch02",
  "test:ch03",
  "test:ch04",
  "test:ch05",
  "test:ch06",
  "test:ch07",
  "test:ch08",
  "test:dpl",
  "test:coa00",
  "test:coa01",
  "test:coa02",
  "test:coa03",
  "test:coa04",
  "test:coa05",
  "test:coa06",
  "outputs:check",
  "publication:validate",
  "publication:integrity"
])
export const RH_NAME='test:rh-c1'
export const RH_COMMAND='node --import tsx --test compiler/reference-house/*.test.ts'
const POST=['npx tsx scripts/validate-project-control.ts','npx tsx scripts/validate-public-nomenclature.ts --source']
const PRELIGHT_COMMANDS=[
 'node --test scripts/current-engineering-bindings-preflight.test.mjs',
 'node --import tsx scripts/current-engineering-bindings-preflight.mjs "$GITHUB_SHA"',
 'node --import tsx scripts/control-operations.ts packet-check'
]
export const ROLES=Object.freeze(['source-preflight','health-core','health-rh','ordinary-oracle'])
const HEALTH_PRELUDE=['Checkout','Setup structural numerical runtime','Install pinned structural numerical dependencies','Setup Node','Install locked dependencies','Prepare the pinned finite runtime for this isolated worker','Prepare browser system dependencies for homepage review','Validate packet and lease declaration','Cache verified publication fonts','Render project-control projections for validation','Build and review homepage in browser']
const CORE_PRELUDE=[...HEALTH_PRELUDE,'Retain built website for rendered review','Retain homepage browser evidence']
export const PRELUDE_BY_ROLE=Object.freeze({
 'source-preflight':Object.freeze(['Checkout','Setup Node','Install locked dependencies']),
 'health-core':Object.freeze(CORE_PRELUDE),
 'health-rh':Object.freeze(HEALTH_PRELUDE),
 'ordinary-oracle':Object.freeze(CORE_PRELUDE)
})
export const HISTORICAL_RH_SKIPS=Object.freeze([
 'the actual saved-document CLI computes35 beside its ordinary52-head floor with the same revision',
 'actual saved room geometry feeds pending and computed known ground stock without an archive fallback',
 'explicit actual lower compute re-solves saved native inputs and retains all52 head controls',
 'the complete current saved document compiles the pending candidate beside its actual ordinary floor',
 'actual same-case alternative recomputes real geometry, preserves native inputs and reverses exactly'
].sort())
const sha=b=>createHash('sha256').update(b).digest('hex')
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const isRecord=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype
const keys=(v,k,label)=>{assert.ok(isRecord(v),label+' must be a plain object');assert.deepEqual(Object.keys(v).sort(),[...k].sort(),label+' has wrong key inventory')}
const nonempty=(v,label)=>assert.ok(typeof v==='string'&&v.length>0,label+' is empty')
const hash=(v,n,label)=>assert.ok(typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v),label+' is not a canonical hash')
const int=(v,label,min=0)=>assert.ok(Number.isSafeInteger(v)&&v>=min,label+' is not a bounded integer')
const distinct=(a,label)=>assert.equal(new Set(a).size,a.length,label+' has duplicate entries')
const sorted=a=>[...a].sort()
const list=(v,label)=>assert.ok(Array.isArray(v),label+' must be an array')
const relative=(v,label)=>{nonempty(v,label);assert.ok(!v.startsWith('/')&&!v.includes('\\')&&!v.includes('\0')&&/^[A-Za-z0-9._/-]+$/.test(v)&&v.split('/').every(s=>s&&s!=='.'&&s!=='..'&&s!=='__proto__'),label+' is unsafe')}
const bytes=(v,label)=>assert.ok(Buffer.isBuffer(v),label+' must be actual acquired bytes, not a digest claim')

/** Select exactly the reviewed reference chain; any new/removed/reordered npm
 * entry or different shell grammar requires a new review. Never execute here. */
export function planHealth(rawPackage){
 bytes(rawPackage,'package.json')
 const pkg=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(rawPackage))
 assert.ok(isRecord(pkg.scripts),'package scripts absent')
 const s=pkg.scripts
 assert.equal(s.check,'npm test && npm run docs:build','check entry point changed')
 assert.equal(s.test,SERIAL_NAMES.map(n=>'npm run '+n).join(' && '),'serial chain changed; exact order/inventory required')
 assert.equal(s[RH_NAME],RH_COMMAND,'RH test invocation changed')
 assert.equal(SERIAL_NAMES.length,51)
 distinct(SERIAL_NAMES,'serial npm chain')
 for(const n of [...SERIAL_NAMES,'docs:build']){
  assert.ok(Object.hasOwn(s,n),'missing own script '+n)
  nonempty(s[n],'script '+n)
 }
 const command=n=>({command:'npm run '+n,script:s[n]})
 const post=POST.map(command=>({command,script:null}))
 const core=[...SERIAL_NAMES.filter(n=>n!==RH_NAME).map(command),command('docs:build'),...post]
 const rh=[command(RH_NAME)]
 const oracle=[...SERIAL_NAMES.map(command),command('docs:build'),...post]
 assert.deepEqual(sorted([...core,...rh].map(x=>x.command)),sorted(oracle.map(x=>x.command)))
 return {schema:'ovid-health-fanout-plan/1',packageSHA256:sha(rawPackage),
  roles:{'source-preflight':PRELIGHT_COMMANDS.map(command=>({command,script:null})), 'health-core':core,'health-rh':rh,'ordinary-oracle':oracle}}
}

export function validateSource(s){
 keys(s,['repository','event','pullRequest','baseRef','headRef','baseSHA','headSHA','mergeSHA','treeSHA','parents','runId','attempt','workflowBlob','packageSHA256','lockSHA256'],'source identity')
 assert.equal(s.repository,'adamnoden/architecture');assert.equal(s.event,'pull_request');assert.equal(s.baseRef,'main')
 nonempty(s.headRef,'head branch');assert.notEqual(s.headRef,s.baseRef)
 int(s.pullRequest,'PR',1);int(s.runId,'run id',1);int(s.attempt,'attempt',1)
 for(const n of ['baseSHA','headSHA','mergeSHA','treeSHA','workflowBlob'])hash(s[n],40,n)
 for(const n of ['packageSHA256','lockSHA256'])hash(s[n],64,n)
 assert.notEqual(s.baseSHA,s.headSHA);assert.notEqual(s.mergeSHA,s.baseSHA);assert.notEqual(s.mergeSHA,s.headSHA)
 assert.deepEqual(s.parents,[s.baseSHA,s.headSHA],'not the exact ordered synthetic merge parents')
}
const compare=(a,b)=>a<b?-1:a>b?1:0
const sortByPath=a=>[...a].sort((x,y)=>compare(x.path,y.path))
const tupleKey=r=>JSON.stringify([r.file,r.name])
const sortRows=a=>[...a].sort((x,y)=>compare(tupleKey(x),tupleKey(y)))
function verifyRH(observation,expectedFiles){
 keys(observation,['summary','files','rows'],'RH observation')
 keys(observation.summary,['tests','pass','fail','cancelled','skipped','todo'],'RH summary')
 assert.deepEqual(observation.summary,{tests:1185,pass:1180,fail:0,cancelled:0,skipped:5,todo:0},'reviewed RH outcome changed')
 assert.deepEqual(observation.files,expectedFiles,'RH file inventory changed')
 list(observation.rows,'RH leaves')
 assert.equal(observation.rows.length,1185,'RH leaf inventory changed')
 const seen=new Set(),skips=[],files=new Set()
 for(const row of observation.rows){
  keys(row,['file','name','status'],'RH leaf')
  assert.ok(expectedFiles.includes(row.file),'unreviewed RH source file')
  nonempty(row.name,'RH test name');assert.ok(!seen.has(tupleKey(row)),'duplicate RH file/test identity')
  seen.add(tupleKey(row));files.add(row.file)
  assert.ok(['pass','skip'].includes(row.status),'unapproved RH test disposition')
  if(row.status==='skip')skips.push(row.name)
 }
 assert.deepEqual(sorted(files),expectedFiles,'RH source files not all observed')
 assert.deepEqual(sorted(skips),HISTORICAL_RH_SKIPS,'historical RH skip names changed')
 return sortRows(observation.rows)
}
function verifyOutputs(manifest,acquired,expectedPaths,label){
 list(manifest,label+' output manifest')
 keys(acquired,['transcript','outputs'],label+' acquired files')
 bytes(acquired.transcript,label+' transcript')
 assert.ok(acquired.transcript.length,label+' empty transcript')
 keys(acquired.outputs,expectedPaths,label+' actual output paths')
 assert.deepEqual(sorted(manifest.map(m=>m.path)),expectedPaths,label+' output inventory changed')
 distinct(manifest.map(m=>m.path),label+' manifest')
 for(const m of manifest){
  keys(m,['path','bytes','sha256'],label+' output record')
  relative(m.path,label+' output path');int(m.bytes,label+' output length');hash(m.sha256,64,label+' output SHA')
  const observed=acquired.outputs[m.path];bytes(observed,label+' '+m.path)
  assert.equal(observed.length,m.bytes,label+' output size mismatch')
  assert.equal(sha(observed),m.sha256,label+' raw output hash drift')
 }
 return sortByPath(manifest)
}
function verifyCommands(rows,expected,label){
 list(rows,label+' command rows')
 assert.equal(rows.length,expected.length,label+' command coverage changed')
 for(let i=0;i<rows.length;i++){
  const row=rows[i],e=expected[i]
  keys(row,['command','script','result','exitCode','outcomeSHA256'],label+' command')
  assert.equal(row.command,e.command,label+' command order changed')
  assert.equal(row.script,e.script,label+' script identity changed')
  assert.equal(row.result,'success',label+' unsuccessful command')
  assert.equal(row.exitCode,0,label+' nonzero command')
  hash(row.outcomeSHA256,64,label+' canonical observed command result SHA')
 }
}
/** Pure strict local diagnostic. trusted must come from an independent
 * authenticated current-attempt provider/checkout/runtime acquisition and raw
 * outputs from actual authenticated artifacts, not from the submitted receipts.
 * No output may itself be a protected merge admission. */
export function verifyColdFanout({rawPackage,rawLock,rawWorkflow,trusted,receipts,acquired}){
 const plan=planHealth(rawPackage)
 keys(trusted,['source','jobs','rhFiles','outputPaths'],'trusted observation')
 validateSource(trusted.source)
 assert.equal(plan.packageSHA256,trusted.source.packageSHA256,'package bytes not bound to trusted source')
 bytes(rawLock,'lockfile');bytes(rawWorkflow,'workflow source')
 assert.equal(sha(rawLock),trusted.source.lockSHA256,'lockfile bytes not bound to trusted source')
 assert.equal(gitBlob(rawWorkflow),trusted.source.workflowBlob,'workflow bytes not bound to trusted source')
 keys(trusted.jobs,ROLES,'trusted provider jobs')
 keys(receipts,ROLES,'receipt roles')
 keys(acquired,ROLES,'acquired artifact roles')
 keys(trusted.outputPaths,['source-preflight','health-core','health-rh'],'reviewed output path inventory')
 const sourcePaths=trusted.outputPaths['source-preflight'],corePaths=trusted.outputPaths['health-core'],rhPaths=trusted.outputPaths['health-rh']
 for(const [r,paths] of Object.entries(trusted.outputPaths)){
  list(paths,r+' output paths');assert.ok(paths.length,r+' raw output evidence empty');distinct(paths,r+' raw output paths')
  assert.deepEqual(paths,sorted(paths),r+' paths not sorted')
  for(const p of paths)relative(p,r+' path')
 }
 const oraclePaths=sorted([...corePaths,...rhPaths])
 distinct(oraclePaths,'cross-role deterministic raw outputs')
 const files=trusted.rhFiles
 list(files,'trusted RH files');assert.equal(files.length,262,'RH file inventory needs separate review');distinct(files,'trusted RH files');assert.deepEqual(files,sorted(files))
 for(const f of files)assert.ok(/^compiler\/reference-house\/[^/]+\.test\.ts$/.test(f),'invalid RH source path')
 const ids=[],manifests={},leafInventories={}
 for(const role of ROLES){
  const provider=trusted.jobs[role],r=receipts[role],raw=acquired[role]
  keys(provider,['jobId','source','result','runtimeSHA256','prelude','transcriptSHA256','artifactManifestSHA256','commandLedgerSHA256'],'provider '+role)
  assert.deepEqual(provider.source,trusted.source,'foreign provider source/attempt')
  int(provider.jobId,'provider job id',1);ids.push(provider.jobId)
  assert.equal(provider.result,'success','provider role not successful')
  hash(provider.runtimeSHA256,64,'trusted runtime SHA')
  list(provider.prelude,'provider prelude')
  assert.deepEqual(provider.prelude,PRELUDE_BY_ROLE[role].map(name=>({name,result:'success'})),'missing or unsuccessful prelude')
  keys(r,['role','source','jobId','runtimeSHA256','result','commands','transcriptSHA256','rawOutputs','rh'],'receipt '+role)
  assert.equal(r.role,role,'role mismatch')
  assert.deepEqual(r.source,trusted.source,'receipt run/attempt/branch/source mismatch')
  assert.equal(r.jobId,provider.jobId,'receipt job identity mismatch')
  assert.equal(r.runtimeSHA256,provider.runtimeSHA256,'receipt runtime mismatch')
  if(role!=='source-preflight')assert.equal(provider.runtimeSHA256,trusted.jobs['ordinary-oracle'].runtimeSHA256,'ordinary vs fan-out runtime mismatch')
  assert.equal(r.result,'success','receipt not successful')
  verifyCommands(r.commands,plan.roles[role],role)
  hash(provider.commandLedgerSHA256,64,'trusted command ledger SHA')
  assert.equal(sha(Buffer.from(JSON.stringify(r.commands))),provider.commandLedgerSHA256,'receipt not bound to trusted command ledger')
  const desired=role==='ordinary-oracle'?oraclePaths:trusted.outputPaths[role]
  manifests[role]=verifyOutputs(r.rawOutputs,raw,desired,role)
  hash(r.transcriptSHA256,64,'transcript integrity SHA')
  hash(provider.transcriptSHA256,64,'trusted transcript SHA')
  hash(provider.artifactManifestSHA256,64,'trusted artifact-manifest SHA')
  assert.equal(r.transcriptSHA256,provider.transcriptSHA256,'receipt not bound to trusted transcript')
  assert.equal(sha(Buffer.from(JSON.stringify(manifests[role]))),provider.artifactManifestSHA256,'receipt not bound to trusted output manifest')
  assert.equal(sha(raw.transcript),r.transcriptSHA256,'raw transcript integrity drift')
  if(role==='health-rh'||role==='ordinary-oracle')leafInventories[role]=verifyRH(r.rh,files)
  else assert.equal(r.rh,null,'unexpected RH result on wrong role')
 }
 distinct(ids,'provider job ids')
 const oracleCommands=new Map(receipts['ordinary-oracle'].commands.map(c=>[c.command,c]))
 for(const role of ['health-core','health-rh'])for(const row of receipts[role].commands)assert.deepEqual(row,oracleCommands.get(row.command),'ordinary vs fan-out observed command outcome drift')
 assert.deepEqual(leafInventories['health-rh'],leafInventories['ordinary-oracle'],'cold RH test result inventory drift')
 assert.deepEqual(sortByPath([...manifests['health-core'],...manifests['health-rh']]),manifests['ordinary-oracle'],'ordinary vs fan-out deterministic raw output drift')
 // Compare supplied actual bytes directly after SHA validation, not just a claim.
 for(const role of ['health-core','health-rh'])for(const p of trusted.outputPaths[role]){
  assert.ok(acquired[role].outputs[p].equals(acquired['ordinary-oracle'].outputs[p]),'ordinary vs fan-out raw bytes differ')
 }
 return {schema:'ovid-health-cold-fanout-diagnostic/1',passed:true,disposition:'FULL_COLD',promotionAllowed:false,source:trusted.source,roles:[...ROLES],rh:receipts['health-rh'].rh.summary}
}
