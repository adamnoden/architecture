import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {inletSplitPlantBranch,createPlantBranchRequestScope,type SplitPlantBranchInputs} from './current-design/inlet-split-plant-branch.js'
// Labelled unchanged component control; this fixture is never an active compiler input.
const fixture=JSON.parse(readFileSync(new URL('../../project/had/studies/inlet-source-envelope.results.json',import.meta.url),'utf8'))
const result=fixture.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison as {resolvedInput:SplitPlantBranchInputs}

test('request-local reuse preserves exact inputs, independent results and original rejection',()=>{
 const scope=createPlantBranchRequestScope(),input=structuredClone(result.resolvedInput)
 const first=inletSplitPlantBranch(input,scope),second=inletSplitPlantBranch(structuredClone(input),scope)
 assert.deepEqual(second,first);assert.equal(scope.computations,1);assert.equal(scope.reuses,1)
 ;(first.paths[0].points as unknown as number[][])[0]=[0,0,0];second.diagnostics.push('mutated-consumer')
 assert.deepEqual(inletSplitPlantBranch(input,scope),inletSplitPlantBranch(input))
 assert.equal(scope.reuses,2)
 for(const field of ['choice','envelope','operating','comparison'] as const){
  const invalid=structuredClone(input);Object.assign(invalid[field],{extra:undefined})
  assert.throws(()=>inletSplitPlantBranch(invalid,scope),/Unsupported/)
 }
 const sparse=structuredClone(input) as any;delete sparse.choice.upstreamPathMm[0];sparse.choice.upstreamPathMm.foo=undefined
 assert.throws(()=>inletSplitPlantBranch(sparse,scope))
 assert.equal(scope.computations,1);assert.equal(scope.reuses,2)
 const failed=createPlantBranchRequestScope(),invalid=structuredClone(input);invalid.operating.maximumGaugeBar=100
 for(let k=0;k<2;k++)assert.throws(()=>inletSplitPlantBranch(invalid,failed),/Unsupported/)
 assert.equal(failed.computations,0);assert.equal(failed.reuses,0)
 const isolated=createPlantBranchRequestScope();inletSplitPlantBranch(input,isolated)
 assert.equal(isolated.computations,1);assert.equal(isolated.reuses,0)
 assert.throws(()=>inletSplitPlantBranch(input,{computations:0,reuses:0}),/scope/)
})
test('changed dependency snapshots never reuse an earlier Plant result',()=>{
 const scope=createPlantBranchRequestScope(),input=structuredClone(result.resolvedInput)
 inletSplitPlantBranch(input,scope)
 for(const change of [(i:typeof input)=>i.sourceBindingDigest+='-changed',
  (i:typeof input)=>i.operating.maximumGaugeBar+=.1,
  (i:typeof input)=>i.obstacles[0].boxMm=[...i.obstacles[0].boxMm.slice(0,2),1,...i.obstacles[0].boxMm.slice(3)] as any,
  (i:typeof input)=>i.goods[0].maximumCompleteHeightMm+=10,
  (i:typeof input)=>i.comparison.jacketDensityKgM3+=100]){
  const changed=structuredClone(input);change(changed)
  assert.deepEqual(inletSplitPlantBranch(changed,scope),inletSplitPlantBranch(changed))
 }
 assert.equal(scope.computations,6);assert.equal(scope.reuses,0)
 const datum=structuredClone(input);datum.groundFflMm++
 assert.throws(()=>inletSplitPlantBranch(datum,scope),/ground join/)
 const frame=structuredClone(input);frame.fittedFrame.sourceAxisYMm++
 assert.throws(()=>inletSplitPlantBranch(frame,scope),/Unsupported/)
})

test('drain provenance reuses the admitted branch but still rejects forged output',async()=>{
 const {inletStoreDrain}=await import('./current-design/inlet-store-drain.js')
 const local=JSON.parse(readFileSync(new URL('../../project/had/studies/inlet-local-pocket.results.json',import.meta.url),'utf8'))
 const choice=JSON.parse(readFileSync(new URL('../../project/had/studies/inlet-store-drain-candidate.json',import.meta.url),'utf8'))
 const services=JSON.parse(readFileSync(new URL('../../project/had/studies/current-house-services.json',import.meta.url),'utf8'))
 const plant=local.splitPlantRoom.comparison,scope=createPlantBranchRequestScope()
 inletSplitPlantBranch(plant.resolvedInput.branch.resolvedInput,scope)
 const input={choice,plant,cylinderWorkingFieldLocalMm:services.plant.cylinder.workingEast}
 assert.deepEqual(inletStoreDrain(input,scope),inletStoreDrain(input))
 assert.equal(scope.computations,1);assert.equal(scope.reuses,1)
 const forged=structuredClone(input);forged.plant.resolvedInput.branch.referenceStraightStockKg++
 assert.throws(()=>inletStoreDrain(forged,scope),/mixed or modified/)
 assert.equal(scope.computations,1);assert.equal(scope.reuses,2)
})
