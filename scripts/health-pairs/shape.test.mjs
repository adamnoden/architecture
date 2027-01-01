import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { validateWorkflowSource } from '../validate-workflows.mjs'

const workflow = name => validateWorkflowSource(readFileSync('.github/workflows/'+name+'.yml','utf8'))
const integrated = workflow('shadow-integrated-health')
const old = workflow('shadow-rh-four')
const ordinary = workflow('validate-pr')
const roles = ['oracle','core','rh-1','rh-2','rh-3','rh-4']
const previous = {oracle:'core','rh-3':'rh-1','rh-4':'rh-2'}
function guard(w) {
  assert.deepEqual(w.permissions,{contents:'read'})
  assert.deepEqual(w.env,ordinary.env)
  assert.deepEqual(Object.keys(w.jobs).sort(), ['source-preflight',...roles,'compare'].sort())
  assert.deepEqual(w.jobs['source-preflight'].steps.slice(0,-1),ordinary.jobs['source-preflight'].steps)
  assert.ok(w.jobs["source-preflight"].steps.at(-1).run.includes("python3 -B scripts/health-pairs/rh_controls.py"))
  assert.deepEqual(w.on.pull_request.paths,['.github/workflows/shadow-integrated-health.yml','scripts/health-pairs/**'])
  for (const role of roles) {
    const worker = structuredClone(old.jobs.oracle)
    worker.name = 'Native '+role
    if (previous[role]) worker.needs.push(previous[role])
    worker.steps.at(-2).run='python3 -B scripts/health-pairs/paired_health.py measure'
    assert.deepEqual(worker,w.jobs[role])
    assert.deepEqual(worker.steps.slice(0,-2),ordinary.jobs.health.steps.slice(0,worker.steps.length-2))
  }
  const job = w.jobs.compare
  assert.equal(job.if,'always()')
  assert.deepEqual(job.needs,['source-preflight',...roles])
  assert.match(job.steps[0].run,/!= \["success"\]\*7/)
  assert.deepEqual(job.steps.slice(3,-1).map(s=>s.with['artifact-ids']),roles.map(k=>'$'+'{{ needs.'+k+'.outputs.artifact }}'))
  assert.equal(job.steps.at(-1).run,'python3 -B scripts/health-pairs/paired_health.py compare')
}
test('strict prelude and three independent two-job chains',()=>guard(integrated))
test('refuse drift, parallel overflow, missing jobs and silent failures',()=>{
  for(const mutate of [
    w=>w.jobs.oracle.needs.pop(),w=>w.jobs['rh-3'].needs.pop(),w=>w.jobs.core.steps.splice(4,1),
    w=>w.jobs['rh-4']['continue-on-error']=true,w=>w.jobs['rh-1'].env={},
    w=>w.jobs.compare.needs.pop(),w=>w.jobs.compare.steps[0].run='true',
    w=>w.jobs.compare.steps.splice(4,1),w=>w.jobs.compare.if='success()'
  ]) {
    const w=structuredClone(integrated)
    mutate(w)
    assert.throws(()=>guard(w))
  }
})
