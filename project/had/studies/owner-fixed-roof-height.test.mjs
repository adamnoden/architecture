import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const dir='project/had/studies/owner-fixed-roof-height'
const run=(script,args,input)=>execFileSync(process.execPath,['--import','tsx',script,...args],{cwd:root,input,encoding:'utf8',timeout:180000,maxBuffer:24*1024*1024})
test('owner height candidate replays without making occupied source authoritative',()=>{
  run(dir+'/proof.ts',['--check'])
  const design=run(dir+'/proof.ts',['--design'])
  const bundle=JSON.parse(run('scripts/compile-current-design.ts',['--bundle','-'],design))
  assert.equal(bundle.plans.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
  assert.equal(bundle.occupiedServices.status,'unavailable')
  assert.equal(bundle.selectedWaterEvent.status,'unavailable')
  assert.equal(bundle.stairCorrespondence,null)
})
