/** Synthetic control fixtures only: fabricated provider and engineering leaf inventory. */
import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {planHealth,verifyColdFanout,SERIAL_NAMES,RH_NAME,RH_COMMAND,ROLES,PRELUDE_BY_ROLE,HISTORICAL_RH_SKIPS} from './ci-health-cold-fanout.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const enc=v=>Buffer.from(JSON.stringify(v))
const sorted=a=>[...a].sort()
const serial=SERIAL_NAMES.map(name=>'npm run '+name).join(' && ')
const packageObject=()=>({scripts:{...Object.fromEntries(SERIAL_NAMES.map(n=>[n,'echo mock '+n])),[RH_NAME]:RH_COMMAND,'docs:build':'vitepress build .',check:'npm test && npm run docs:build',test:serial}})
const packageBytes=()=>enc(packageObject())
function observation(){
 const files=Array.from({length:262},(_,i)=>'compiler/reference-house/mock-'+String(i).padStart(3,'0')+'.test.ts')
 const rows=Array.from({length:1185},(_,i)=>({file:files[i%files.length],name:'synthetic leaf '+i,status:'pass'}))
 for(let i=0;i<5;i++){rows[i].name=HISTORICAL_RH_SKIPS[i];rows[i].status='skip'}
 return {summary:{tests:1185,pass:1180,fail:0,cancelled:0,skipped:5,todo:0},files,rows}
}
function fixtures(){
 const rawPackage=packageBytes(),rawLock=Buffer.from('synthetic lock bytes'),rawWorkflow=Buffer.from('synthetic workflow source')
 const plan=planHealth(rawPackage),rh=observation()
 const source={repository:'adamnoden/architecture',event:'pull_request',pullRequest:123,baseRef:'main',headRef:'work/mock',
  baseSHA:'a'.repeat(40),headSHA:'b'.repeat(40),mergeSHA:'c'.repeat(40),treeSHA:'d'.repeat(40),parents:['a'.repeat(40),'b'.repeat(40)],
  runId:12345678,attempt:1,workflowBlob:blob(rawWorkflow),packageSHA256:sha(rawPackage),lockSHA256:sha(rawLock)}
 const outputPaths={'source-preflight':['preflight.json'],'health-core':['core/output.bin','core/preview.svg'],'health-rh':['rh/output.json']}
 const jobs={},receipts={},acquired={}
 for(const [i,role] of ROLES.entries()){
  const paths=role==='ordinary-oracle'?sorted([...outputPaths['health-core'],...outputPaths['health-rh']]):outputPaths[role]
  const outputs=Object.fromEntries(paths.map(p=>[p,Buffer.from(p==='core/preview.svg'?'':'exact deterministic bytes for '+p)]))
  const rawOutputs=paths.map(path=>({path,bytes:outputs[path].length,sha256:sha(outputs[path])}))
  const transcript=Buffer.from('synthetic independent transcript '+role+' timing differs')
  const commands=plan.roles[role].map(c=>({...c,result:'success',exitCode:0,outcomeSHA256:sha(Buffer.from('normalized synthetic outcome '+c.command))}))
  const runtimeSHA256=(role==='source-preflight'?'e':'f').repeat(64)
  acquired[role]={transcript,outputs};jobs[role]={jobId:i+100,source:structuredClone(source),result:'success',runtimeSHA256,
    prelude:PRELUDE_BY_ROLE[role].map(name=>({name,result:'success'})),transcriptSHA256:sha(transcript),artifactManifestSHA256:sha(enc(rawOutputs)),commandLedgerSHA256:sha(enc(commands))}
  receipts[role]={role,source:structuredClone(source),jobId:jobs[role].jobId,runtimeSHA256,result:'success',
    commands,transcriptSHA256:sha(transcript),rawOutputs,
    rh:role==='health-rh'||role==='ordinary-oracle'?structuredClone(rh):null}
 }
 return {rawPackage,rawLock,rawWorkflow,trusted:{source,jobs,rhFiles:rh.files,outputPaths},receipts,acquired}
}
test('strict source chain preserves every original role in order, final docs and postchecks',()=>{
 const p=planHealth(packageBytes())
 assert.equal(p.roles['ordinary-oracle'].length,54)
 assert.equal(p.roles['health-core'].length,53)
 assert.deepEqual(p.roles['health-rh'],[{command:'npm run '+RH_NAME,script:RH_COMMAND}])
 assert.deepEqual(p.roles['health-core'].map(x=>x.command),p.roles['ordinary-oracle'].map(x=>x.command).filter(v=>v!=='npm run '+RH_NAME))
 assert.equal(p.roles['health-core'].at(-3).command,'npm run docs:build')
 assert.ok(p.roles['health-core'].at(-2).command.includes('validate-project-control'))
 assert.ok(p.roles['health-core'].at(-1).command.includes('validate-public-nomenclature'))
})
for(const [label,mutate] of [
 ['dropped script',p=>p.scripts.test=serial.replace(' && npm run test:mat','')],
 ['duplicated script',p=>p.scripts.test=serial+' && npm run '+RH_NAME],
 ['reordered scripts',p=>p.scripts.test=serial.replace('npm run test:rwt && npm run test:str','npm run test:str && npm run test:rwt')],
 ['unknown shell grammar',p=>p.scripts.test=serial.replace(' && ',' ; ')],
 ['check final docs dropped',p=>p.scripts.check='npm test'],
 ['missing script body',p=>delete p.scripts['test:mat']],
 ['RH changed invocation',p=>p.scripts[RH_NAME]=RH_COMMAND+' --test-name-pattern foo']
])test('selector refuses '+label,()=>{const p=packageObject();mutate(p);assert.throws(()=>planHealth(enc(p)))})
test('all roles & full cold oracle, exact source, 5 historical skips, independent real bytes: diagnostic only',()=>{
 const r=verifyColdFanout(fixtures());assert.equal(r.passed,true);assert.equal(r.disposition,'FULL_COLD');assert.equal(r.promotionAllowed,false)
 assert.deepEqual(r.rh,{tests:1185,pass:1180,fail:0,cancelled:0,skipped:5,todo:0})
})
const negative=[
 ['missing RH role',f=>delete f.receipts['health-rh']],
 ['extra duplicate role',f=>f.receipts.extra=f.receipts['health-rh']],
 ['missing cold ordinary oracle',f=>delete f.acquired['ordinary-oracle']],
 ['duplicate provider job',f=>{f.trusted.jobs['health-rh'].jobId=f.trusted.jobs['health-core'].jobId;f.receipts['health-rh'].jobId=f.trusted.jobs['health-rh'].jobId}],
 ['foreign receipt branch',f=>f.receipts['health-rh'].source.headRef='work/foreign'],
 ['foreign provider run',f=>f.trusted.jobs['health-rh'].source.runId++],
 ['foreign attempt',f=>f.receipts['health-rh'].source.attempt++],
 ['incorrect merge parent order',f=>f.trusted.source.parents.reverse()],
 ['foreign tree',f=>f.receipts['health-core'].source.treeSHA='e'.repeat(40)],
 ['head mismatch',f=>f.receipts['health-rh'].source.headSHA='d'.repeat(40)],
 ['raw package drift',f=>{const p=packageObject();p.scripts['test:mat']='different body';f.rawPackage=enc(p)}],
 ['raw workflow drift',f=>f.rawWorkflow=Buffer.from('changed workflow')],
 ['raw lockfile drift',f=>f.rawLock=Buffer.from('changed lockfile')],
 ['role runtime mismatch',f=>f.receipts['health-rh'].runtimeSHA256='0'.repeat(64)],
 ['trusted/candidate runtime differs from cold oracle',f=>{f.receipts['health-rh'].runtimeSHA256='0'.repeat(64);f.trusted.jobs['health-rh'].runtimeSHA256='0'.repeat(64)}],
 ['skipped role',f=>f.trusted.jobs['health-core'].result='skipped'],
 ['cancelled provider',f=>f.trusted.jobs['source-preflight'].result='cancelled'],
 ['cancelled receipt',f=>f.receipts['health-rh'].result='cancelled'],
 ['failed prelude',f=>f.trusted.jobs['health-core'].prelude[0].result='failure'],
 ['dropped preview prelude',f=>f.trusted.jobs['health-core'].prelude.pop()],
 ['dropped actual command',f=>f.receipts['health-core'].commands.splice(1,1)],
 ['duplicated actual command',f=>f.receipts['health-core'].commands.push(f.receipts['health-core'].commands[0])],
 ['failed command exit code',f=>f.receipts['health-rh'].commands[0].exitCode=1],
 ['wrong command script',f=>f.receipts['health-rh'].commands[0].script='echo skip'],
 ['ordinary vs independently observed core command result drift',f=>{const r=f.receipts['health-core'];r.commands[3].outcomeSHA256='a'.repeat(64);f.trusted.jobs['health-core'].commandLedgerSHA256=sha(enc(r.commands))}],
 ['new RH skip',f=>f.receipts['health-rh'].rh.rows[5].status='skip'],
 ['changed skip identity, count stays five',f=>f.receipts['health-rh'].rh.rows[0].name='synthetic surprise skip'],
 ['cancelled RH leaf',f=>f.receipts['health-rh'].rh.rows[5].status='cancelled'],
 ['dropped RH file',f=>f.receipts['health-rh'].rh.files.pop()],
 ['duplicated RH file/test identity',f=>f.receipts['health-rh'].rh.rows[6]=f.receipts['health-rh'].rh.rows[5]],
 ['same-count RH renamed leaf vs oracle',f=>f.receipts['health-rh'].rh.rows[5].name='changed leaf'],
 ['missing raw evidence',f=>delete f.acquired['health-core'].outputs['core/output.bin']],
 ['raw SHA drift',f=>f.acquired['health-core'].outputs['core/output.bin'][0]^=1],
 ['raw transcript drift',f=>f.acquired['health-core'].transcript[0]^=1],
 ['self-repinned raw transcript',f=>{f.acquired['health-core'].transcript[0]^=1;f.receipts['health-core'].transcriptSHA256=sha(f.acquired['health-core'].transcript)}],
 ['rehashed modified output: independently observed manifest contradicts',f=>{const r=f.receipts['health-core'],b=f.acquired['health-core'].outputs['core/output.bin'];b[0]^=1;r.rawOutputs[0].sha256=sha(b)}],
 ['legitimate independent output drift vs ordinary oracle',f=>{const r=f.receipts['health-core'],b=f.acquired['health-core'].outputs['core/output.bin'];b[0]^=1;r.rawOutputs[0].sha256=sha(b);f.trusted.jobs['health-core'].artifactManifestSHA256=sha(enc(r.rawOutputs))}],
 ['same raw output name from two roles',f=>f.trusted.outputPaths['health-rh']=['core/output.bin']],
 ['unsafe output path',f=>f.trusted.outputPaths['health-rh']=['../secret']],
 ['no deterministic raw RH outputs',f=>f.trusted.outputPaths['health-rh']=[]]
]
for(const [label,mutate] of negative)test('aggregate refuses '+label,()=>{const f=fixtures();mutate(f);assert.throws(()=>verifyColdFanout(f))})
