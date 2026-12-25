import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {validateWorkflowSource} from './validate-workflows.mjs'
const valid='on: push\njobs:\n  report:\n    runs-on: ubuntu-latest\n    steps:\n      - name: Upload\n        if: always()\n        uses: actions/upload-artifact@v6\n'
test('workflow guard catches the observed indentation regression before merge',()=>{
 assert.doesNotThrow(()=>validateWorkflowSource(valid))
 assert.throws(()=>validateWorkflowSource(valid.replace('        uses:','            uses:')))
})
test('workflow guard rejects duplicate keys and missing execution while permitting reusable calls',()=>{
 assert.throws(()=>validateWorkflowSource('on: push\non: pull_request\njobs: {}'))
 assert.throws(()=>validateWorkflowSource('on: push\njobs:\n  empty:\n    runs-on: ubuntu-latest'))
 assert.doesNotThrow(()=>validateWorkflowSource('on:\n  workflow_call:\njobs:\n  report:\n    uses: ./.github/workflows/operations-report.yml'))
})

const pullRequestWorkflow=()=>validateWorkflowSource(readFileSync(new URL('../.github/workflows/validate-pr.yml',import.meta.url),'utf8'))
test('parallel validation and publication gates fail closed for failed, cancelled, skipped or missing prerequisites',()=>{
 const workflow=pullRequestWorkflow()
 for(const [jobId,expected] of [['validate',['source-preflight','health','native','ground','finite']],['publication-preflight',['source-preflight','validate','publication']]]){
  const job=workflow.jobs[jobId]
  assert.equal(job.if,'always()')
  assert.deepEqual(job.needs,expected)
  const guard=job.steps[0]
  assert.ok(guard.run,'The first step must reject unsuccessful dependencies before checkout or preflight')
  const dependencies=[]
  const env=Object.fromEntries(Object.entries(guard.env).map(([key,value])=>{
   const dependency=/^\$\{\{ needs\.([\w-]+)\.result \}\}$/.exec(value)?.[1]
   assert.ok(expected.includes(dependency),`Unexpected gate dependency ${value}`)
   dependencies.push(dependency)
   return[key,'success']
  }))
  assert.deepEqual(dependencies.sort(),[...expected].sort())
  assert.equal(Object.keys(env).length,expected.length)
  const run=changes=>spawnSync('bash',['-e','-c',guard.run],{env:{...process.env,...env,...changes},encoding:'utf8'})
  assert.equal(run({}).status,0)
  for(const key of Object.keys(env))for(const result of ['failure','cancelled','skipped','',undefined])assert.notEqual(run({[key]:result}).status,0,`${jobId} accepted ${key}=${result}`)
 }
 assert.equal(workflow.jobs.publication.name,'Validate publication')
 assert.equal(workflow.jobs['publication-preflight'].name,'Canonical publication preflight')
})

test('isolated validation workers keep one merge revision and reconstruct native and browser prerequisites',()=>{
 const {jobs}=pullRequestWorkflow(),workers=['health','native','ground','finite']
 const early=jobs['source-preflight']
 const packet='node --import tsx scripts/control-operations.ts packet-check'
 assert.equal(early.needs,undefined)
 assert.equal(early.if,undefined)
 assert.notEqual(early['continue-on-error'],true)
 assert.deepEqual(early.steps.filter(step=>step.run).map(step=>step.run),[
  'npm ci --no-audit --no-fund',
  'node --test scripts/current-engineering-bindings-preflight.test.mjs',
  'node --import tsx scripts/current-engineering-bindings-preflight.mjs "$GITHUB_SHA"',
  packet,
 ])
 assert.ok(early.steps.every(step=>step.if===undefined&&step['continue-on-error']===undefined))
 assert.ok(jobs.health.steps.some(step=>step.run===packet),'Retain the existing health lease check')
 for(const id of ['source-preflight',...workers,'publication']){
  const job=jobs[id],checkout=job.steps.find(step=>step.uses?.startsWith('actions/checkout@'))
  assert.equal(checkout.with.ref,'${{ github.sha }}')
  assert.equal(checkout.with['fetch-depth'],0)
  if(id!=='source-preflight'){
   assert.deepEqual(job.needs,['source-preflight'],'All five workers must depend only on the early preflight')
   assert.equal(job.if,undefined)
   assert.equal(job['continue-on-error'],undefined)
  }
  if(workers.includes(id)){
   const setup=job.steps.find(step=>step.run?.includes('STR_FINITE_SOLID_PYTHON=')&&step.run.includes('GITHUB_ENV'))
   assert.ok(setup?.run.includes('--no-deps --require-hashes -r project/str/studies/finite-joint-solid-requirements.txt'),`${id} lost its pinned finite runtime`)
  }
 }
 assert.ok(jobs.health.steps.some(step=>step.run==='npm run check'),'Full canonical health remains unconditional')
 for(const id of ['health','ground','finite'])assert.ok(jobs[id].steps.some(step=>step.run?.includes('playwright install --with-deps --only-shell chromium')),`${id} must install its own browser prerequisites`)
 assert.ok(jobs.finite.steps.some(step=>step.run?.includes('vite.js build --config project/ade/browser-editor/vite.config.ts')), 'Finite browser proof needs its own compiled editor')
 assert.equal(jobs['publication-preflight'].steps.find(step=>step.uses?.startsWith('actions/checkout@')).with.ref,'${{ github.event.pull_request.head.sha }}')
})

test('private Study diagnostics fail closed and publish only fixed stages',()=>{
 const workflow=validateWorkflowSource(readFileSync(new URL('../.github/workflows/ade-private-study-evidence.yml',import.meta.url),'utf8'))
 assert.deepEqual(workflow.permissions,{contents:'read'})
 assert.deepEqual(Object.keys(workflow.on),['workflow_dispatch'])
 const {steps}=workflow.jobs.withdrawal
 assert.equal(steps.at(-1).if,'always()')
 const shell=steps.find(step=>step.run?.includes("<<'PRIVATE'")).run
 const inner=shell.split("<<'PRIVATE'\n")[1].split('\nPRIVATE\n')[0]
 for(const script of [shell,inner])assert.equal(spawnSync('bash',['-n'],{input:script}).status,0)
 // Exercise the actual shell boundary without checkout, installs, browser or real inputs.
 const trap=inner.split('\n')[1]
 const fail=(body,label,draft='no')=>{
  const script=shell.replace(inner,()=>`echo synthetic-private; echo synthetic-error >&2\n${body}`)
  const result=spawnSync('bash',['-c',script],{encoding:'utf8',env:{
   PATH:process.env.PATH,DRAFT_ONLY:draft,RUNNER_TEMP:'/tmp',GITHUB_RUN_ID:'test-'+process.pid,GITHUB_RUN_ATTEMPT:'1',TARGET_SHA:'0'.repeat(40)
  }})
  assert.equal(result.status,1)
  assert.equal(result.stderr,'')
  assert.equal(result.stdout,`Private Study evidence: FAIL ${label}\n`)
 }
 const stages=[...inner.matchAll(/^ *stage=(\d+) # ([a-z-]+)$/gm)]
 assert.ok(stages.length>=28)
 for(const [,code,label] of stages)fail(`stage=${code}\n${trap}\nvalue=$(false)`,label)
 fail('exit 127','unknown')
 fail('echo synthetic-private >"$HOME/identity"','identity')
 const core=inner.slice(inner.lastIndexOf('if [[ "$DRAFT"',inner.indexOf('stage=67 ')),inner.indexOf('stage=46 '))
 for(const [command,label] of [['return 7','draft-core-exit'],['echo private >&2; return 7','draft-core-exit'],
  ['echo private >&2','draft-core-stderr'],['return 0','unknown']]){
  // A silent success alone reaches the sentinel exit. Never emit command output.
  fail(`${trap}\nchrome=test core=test\nnode(){ echo private; ${command}; }\n${core}\nexit 127`,label,'yes')
 }
 const replay=inner.slice(inner.indexOf('stage=46 '),inner.indexOf('stage=47 '))
 for(const [marker,label] of [['','replay-start'],['Chrome/','lifecycle'],['Review, Keep, Undo, Redo and Reset passed','held-lock'],
  ['Delayed Keep invalidated','warm-cache'],['Warm tab used','resident'],['Resident Keep denied','history'],
  ['History return held','fresh-bath'],['restore held after withdrawal','invalid-responses'],['offline denied','browser-close'],['Fresh 404 and Family Bath','chooser-before'],
  ['withdraw-before-read passed ','chooser-during'],['withdraw-during-read passed ','chooser-selection'],
  ['change-selection passed ','resident-effects']]){
  fail(replay.replace(/^if ! PUPPETEER_EXECUTABLE_PATH=.*$/m,
   `echo "${marker}synthetic-private" >"$HOME/results"\nif ! false; then`),label)
 }
 for(const [marker,label] of [['','draft-portable'],['draft portable','draft-imports'],
  ['draft imports','draft-conflict'],['draft conflict','draft-recovery']]){
  fail(replay.replace(/^if ! PUPPETEER_EXECUTABLE_PATH=.*$/m,
   `echo "${marker}" >"$HOME/results"\nif ! false; then`),label,'yes')
 }
 const results=inner.slice(inner.indexOf('if [[ "$DRAFT"',inner.indexOf('stage=49 ')),inner.indexOf('stage=52 '))
 const markers=['portable','imports','conflict','recovery'].map(x=>'draft '+x)
 for(const missing of markers){
  fail(`${trap}\ncat >"$HOME/results" <<'END'\n${markers.filter(x=>x!==missing).join('\n')}\nEND\n${results}`,'draft-results','yes')
 }
 const version=inner.slice(inner.indexOf('reported='),inner.indexOf('stage=40 '))
 for(const [product,pass] of [['Google Chrome for Testing 1.2.3.4 ',true],['Google Chrome for Testing 1.2.3.4',true],
  ['HeadlessChrome 1.2.3.4',false],['Google Chrome for Testing 1.2.3.40',false],['Google Chrome for Testing 1.2.3.4 extra',false]]){
  const result=spawnSync('bash',['-ec','version=1.2.3.4\n'+version.replace(/^reported=.*$/m,`reported='${product}'`)])
  assert.equal(result.status===0,pass)
 }
})
