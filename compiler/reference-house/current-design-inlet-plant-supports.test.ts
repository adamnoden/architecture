import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readPlantSupportStudyInputs} from '../../project/had/studies/inlet-plant-supports.js'
import {makePlantSupportRequest} from '../../project/had/studies/inlet-plant-support-input.js'
const {branch,wall,choice}=readPlantSupportStudyInputs(),request=makePlantSupportRequest(branch,wall,choice)
test('Plant support exploration binds actual ports, formed stock and independent masonry receiver',()=>{
 assert.deepEqual(request.valve.portPointsMm,branch.connections.filter(c=>['valve-in','valve-out'].includes(c.id)).map(c=>c.pointMm))
 assert.deepEqual(request.terminals.store,branch.choice.storePortTrialMm)
 assert.deepEqual(request.entryWallCut.pointMm,branch.choice.insideEntryMm)
 assert.equal(request.entryWallCut.radialPositionReserveMm,branch.geometry.ingressBoreAfterTwoIndependentSettingsMm)
 assert.equal(request.source.referenceVirtualStraightStockAndValveKg,branch.referenceStraightStockKg+branch.knownValveKg)
 const mass=request.valve.knownKg+request.paths.reduce((n,p)=>n+p.chordMassKg.reduce((n,m)=>n+m,0),0)
 assert.ok(mass<request.source.referenceVirtualStraightStockAndValveKg)
 assert.ok(Math.abs(mass-39.717499477402214)<1e-9)
 assert.equal(request.paths.reduce((n,p)=>n+p.chordMassKg.length,0),194)
 assert.ok(request.supports.every(s=>s.receiverPointMm[1]===wall.a[1]&&s.pointMm[1]-s.receiverPointMm[1]===275))
 assert.ok(request.pressureEndForceN>490&&request.pressureEndForceN<491)
})
test('support stations follow current route while absent, ambiguous and masonry-hole receivers reject',()=>{
 const q=structuredClone(choice) as any
 q.supports[0].stationMm+=50
 const moved=makePlantSupportRequest(branch,wall,q)
 assert.equal(moved.supports[0].pointMm[2],request.supports[0].pointMm[2]+50)
 assert.deepEqual(moved.paths,request.paths)
 q.supports[0].stationMm=1e6
 assert.throws(()=>makePlantSupportRequest(branch,wall,q),/exactly one/)
 q.supports[0].pathId='absent-source-path'
 assert.throws(()=>makePlantSupportRequest(branch,wall,q),/absent/)
 const ambiguity=structuredClone(choice) as any;ambiguity.supports[0].stationAxis=0;ambiguity.supports[0].stationMm=request.supports[0].pointMm[0]
 assert.throws(()=>makePlantSupportRequest(branch,wall,ambiguity),/ambiguous/)
 const hole=structuredClone(wall);hole.holes=[...hole.holes,[11000,11500]]
 assert.throws(()=>makePlantSupportRequest(branch,hole,choice),/solid source wall pier/)
 const malformed=structuredClone(choice) as any;malformed.elasticModulusMpa=Infinity
 assert.throws(()=>makePlantSupportRequest(branch,wall,malformed),/Explicit/)
})
test('adverse stiffness changes the declared tube law without changing source paths, stock or loads',()=>{
 const q=structuredClone(choice) as any;q.elasticModulusMpa=130000
 const stiff=makePlantSupportRequest(branch,wall,q)
 assert.deepEqual(stiff.paths,request.paths);assert.deepEqual(stiff.supports,request.supports)
 assert.equal(stiff.pressureEndForceN,request.pressureEndForceN)
 assert.equal(stiff.pipe.areaMm2,request.pipe.areaMm2)
 assert.equal(stiff.pipe.elasticModulusMpa,130000)
 assert.notEqual(stiff.source.choiceDigest,request.source.choiceDigest)
 assert.notEqual(stiff.source.mechanicsInputDigest,request.source.mechanicsInputDigest)
 const changedPressure=structuredClone(branch);changedPressure.resolvedInput.operating.maximumGaugeBar+=1
 const higherPressure=makePlantSupportRequest(changedPressure,wall,choice)
 assert.notEqual(higherPressure.pressureEndForceN,request.pressureEndForceN)
 assert.notEqual(higherPressure.source.mechanicsInputDigest,request.source.mechanicsInputDigest)
})
test('native route condensation and current support graph survive independent analytical and adverse controls',()=>{
 const root=new URL('../../project/had/studies/',import.meta.url)
 execFileSync('python',['-B',fileURLToPath(new URL('tube_route_condensation_test.py',root))],{encoding:'utf8'})
 execFileSync('python',['-B',fileURLToPath(new URL('tube_route_motion_test.py',root))],{encoding:'utf8'})
 execFileSync('python',['-B',fileURLToPath(new URL('inlet_plant_supports_test.py',root))],{input:JSON.stringify(request),encoding:'utf8'})
})
