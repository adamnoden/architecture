import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { validateWorkflowSource } from '../validate-workflows.mjs'
import { PRELUDE_BY_ROLE, ROLES, planHealth } from '../ci-health-cold-fanout.mjs'

const raw = name => readFileSync('.github/workflows/'+name+'.yml','utf8')
const ordinary = validateWorkflowSource(raw('validate-pr'))
const shadow = validateWorkflowSource(raw('shadow-cold-health'))

function guard(w) {
  assert.deepEqual(Object.keys(w.jobs), [...ROLES, 'compare'])
  assert.deepEqual(w.env, ordinary.env)
  assert.deepEqual(w.permissions, {contents:'read'})
  const pre = w.jobs['source-preflight']
  assert.deepEqual(pre.steps.slice(0,-1),ordinary.jobs['source-preflight'].steps)
  for (const role of ROLES.slice(1)) {
    const worker = w.jobs[role]
    assert.deepEqual(worker.needs,['source-preflight'])
    assert.equal(worker['runs-on'],ordinary.jobs.health['runs-on'])
    for (const key of ['env','if','continue-on-error','strategy','container','services','defaults'])
      assert.equal(Object.hasOwn(worker,key),false)
    const steps = structuredClone(ordinary.jobs.health.steps.slice(0,PRELUDE_BY_ROLE[role].length))
    for (const step of steps) if (step.uses?.startsWith('actions/upload-artifact'))
      step.with.name = role+'-'+step.with.name
    assert.deepEqual(worker.steps.slice(0,-2), steps)
    assert.deepEqual(steps.map(s => s.name), PRELUDE_BY_ROLE[role])
    assert.deepEqual(worker.steps.at(-2), {name:'Measure', id:'measure',
      run:'python3 -B scripts/cold-health/cold.py '+role})
    assert.equal(worker.steps.at(-1).with['if-no-files-found'],'error')
  }
  assert.equal(w.jobs.compare.if,'always()')
  assert.deepEqual(w.jobs.compare.needs,ROLES)
}

test('shadow duplicates the protected preparation, never its authority',()=>{
  guard(shadow)
  assert.equal(createHash('sha256').update(raw('shadow-cold-health')).digest('hex'),
    'e8d3f06e577bdd6208b238980f44683e29c1054728a27a68938a989d503141bc')
  const serial=planHealth(readFileSync('package.json')).roles['ordinary-oracle']
  assert.deepEqual(ordinary.jobs.health.steps.slice(-3).map(s=>s.run),
    ['npm run check', ...serial.slice(-2).map(c=>c.command)])
})
for(const role of ROLES.slice(1)){
  for(const [what, mutate] of Object.entries({
    skip:w=>w.if='false', environment:w=>w.env={}, runner:w=>w['runs-on']='self-hosted',
    allowFailure:w=>w['continue-on-error']=true, missingDependency:w=>w.needs=[],
    wrongRole:w=>w.steps.at(-2).run+=' extra', absentArtifact:w=>w.steps.at(-1).with['if-no-files-found']='warn',
    ...Object.fromEntries(PRELUDE_BY_ROLE[role].map((s,i)=>[s,w=>w.steps.splice(i,1)]))
  })) test(role+' rejects '+what,()=>{
    const w=structuredClone(shadow)
    mutate(w.jobs[role])
    assert.throws(()=>guard(w))
  })
}
