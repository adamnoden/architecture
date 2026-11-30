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
 for(const [jobId,expected] of [['validate',['health','native','ground','finite']],['publication-preflight',['validate','publication']]]){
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
  for(const key of Object.keys(env))for(const result of ['failure','cancelled','skipped',''])assert.notEqual(run({[key]:result}).status,0,`${jobId} accepted ${key}=${result}`)
 }
 assert.equal(workflow.jobs.publication.name,'Validate publication')
 assert.equal(workflow.jobs['publication-preflight'].name,'Canonical publication preflight')
})

test('isolated validation workers keep one merge revision and reconstruct native and browser prerequisites',()=>{
 const {jobs}=pullRequestWorkflow(),workers=['health','native','ground','finite']
 for(const id of [...workers,'publication']){
  const job=jobs[id],checkout=job.steps.find(step=>step.uses?.startsWith('actions/checkout@'))
  assert.equal(checkout.with.ref,'${{ github.sha }}')
  assert.equal(checkout.with['fetch-depth'],0)
  if(workers.includes(id)){
   assert.equal(job.needs,undefined,'Independent workers must begin together')
   assert.notEqual(job['continue-on-error'],true)
   const setup=job.steps.find(step=>step.run?.includes('STR_FINITE_SOLID_PYTHON=')&&step.run.includes('GITHUB_ENV'))
   assert.ok(setup?.run.includes('--no-deps --require-hashes -r project/str/studies/finite-joint-solid-requirements.txt'),`${id} lost its pinned finite runtime`)
  }
 }
 assert.ok(jobs.health.steps.some(step=>step.run==='npm run check'),'Full canonical health remains unconditional')
 for(const id of ['health','ground','finite'])assert.ok(jobs[id].steps.some(step=>step.run?.includes('playwright install --with-deps --only-shell chromium')),`${id} must install its own browser prerequisites`)
 assert.ok(jobs.finite.steps.some(step=>step.run?.includes('vite.js build --config project/ade/browser-editor/vite.config.ts')), 'Finite browser proof needs its own compiled editor')
 assert.equal(jobs['publication-preflight'].steps.find(step=>step.uses?.startsWith('actions/checkout@')).with.ref,'${{ github.event.pull_request.head.sha }}')
})
