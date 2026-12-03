import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import test from 'node:test'
import {sha256SemanticFingerprint,stableJsonStringify} from '../core/identity.js'
import {admitPlantCarrierChoice} from './current-design/inlet-plant-carrier-choice.js'
import {plantCarrierMethodPaths,runPlantCarrierCase} from './current-design/inlet-plant-carrier.js'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {deriveGWallJointGeometry} from './current-design/inlet-plant-G-wall-joint.js'
import {readPlantCarrierDocument,compileEngineeringDocument} from './current-design/engineering-document.js'
import {applyEngineeringEdit,beginEngineeringEdit,editablePlantCarrierId,engineeringBase,engineeringTicket,replayEngineeringEdit} from './current-design/engineering-edit.js'
import {runEditorEngineeringRequest} from '../../project/ade/browser-editor/engineering-api.js'
import {plantCarrierGJointRequest,plantCarrierGSeizureRequest,readPlantCarrierRequest} from '../../project/had/studies/inlet-plant-carriers.js'

const pythonPath='project/had/studies/plant_G_coupled_replay.py'
const baseline=readPlantCarrierRequest(),component=plantCarrierGJointRequest(baseline)
const choice=admitPlantCarrierChoice({...component.choice,schema:'had-plant-carrier-choice/4'})
const withChoice=(q:unknown)=>{
 const {source,...value}=baseline
 const mechanics={...value,choice:admitPlantCarrierChoice(q)}
 return {...mechanics,source:{...source,mechanicsInputDigest:sha256SemanticFingerprint(mechanics)}}
}

test('finite G coupling replays the fresh native temperatures without extending their inference',()=>{
 const result=runPlantCarrierCase(withChoice(choice))
 const rigid=runPlantCarrierCase(plantCarrierGSeizureRequest(baseline))
 const replay=result.coupledGReplays
 assert.deepEqual(result.cases,rigid.cases)
 assert.deepEqual(replay.referenceRequest.source,rigid.source)
 assert.deepEqual(replay.rigidControl.cases.map((r:any)=>r.id),replay.coupled.cases.map((r:any)=>r.id))
 assert.equal(replay.computedSampleCount,12)
 assert.equal(replay.allTwelveSamplesComputed,true)
 assert.equal(replay.rigidControl.addedMassAppliedKg,0)
 assert.ok(Math.abs(replay.coupled.addedMassAppliedKg-2.209954779)<1e-8)
 assert.ok(Object.entries(replay.rigidControl.rigidReferenceMaximumErrors).every(([key,value])=>Number(value)<(key==='rotationRad'?1e-9:1e-7)))
 assert.ok(replay.coupled.cases.every((row:any)=>row.state==='computed-coupled-reference'&&!row.accepted))
 for(const row of replay.coupled.cases){
  for(const key of ['pipeClosureN_Nm','fullPipeCarrierJointClosureN_Nm','jointInterfaceResidualN_Nm','jointStockGravityResidualN_Nm'])assert.ok(Math.max(...row[key].map(Math.abs))<1e-7)
  assert.ok(row.carrierCompatibilityMm<1e-7)
  assert.ok(row.jointRotationCompatibilityRad<1e-9)
 }
 const free=(r:any)=>r.cases.find((v:any)=>v.id==='free/uniform')
 assert.ok(Math.abs(free(replay.coupled).fixedBoreMarginMm-free(replay.rigidControl).fixedBoreMarginMm)>.01)
 assert.equal(replay.independentTemperatureBoxBoundComputed,false)
 assert.equal(replay.linearReferenceBoundsInherited,false)
 assert.ok(Object.values(replay.qualifications).every(v=>v===false))
 assert.doesNotMatch(stableJsonStringify(replay),/independentSignedChordThermal/)
 assert.equal(result.nativeHouseActionsAdopted,false)
 assert.match(result.nativeCarrierReference.scope,/Top-level cases.*reference only/)
 assert.equal(runPlantCarrierCase(component).coupledGReplays,undefined)
})

test('shared author edit recomputes a changed G foundation through save, API, CLI and undo',async()=>{
 if(!('wallJoint' in choice))throw Error('Expected joint choice')
 const design=readGeorgianDesignSnapshot(),document=await readPlantCarrierDocument(design),old=(await compileEngineeringDocument(document)).engineering.plantCarrier!
 assert.equal(old.coupledGReplays,undefined)
 const changed=admitPlantCarrierChoice({...choice,wallJoint:{...choice.wallJoint,normalFoundationNmm3:0}})
 const state=beginEngineeringEdit(document,'G-coupled'),applied=applyEngineeringEdit(state,{
  schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),
  operation:{kind:'replace-plant-carrier-choice',assemblyId:editablePlantCarrierId,choice:changed},
 })
 assert.equal(applied.status,'applied')
 if(applied.status!=='applied')throw Error('Expected supported G-coupled edit')
 const fresh=await compileEngineeringDocument(JSON.parse(JSON.stringify(applied.state.document))),edited=fresh.engineering.plantCarrier!
 const nominal=runPlantCarrierCase(withChoice(choice))
 assert.equal(edited.coupledGReplays.allTwelveSamplesComputed,true)
 assert.deepEqual(edited.coupledGReplays.rigidControl.cases,nominal.coupledGReplays.rigidControl.cases)
 assert.ok(edited.coupledGReplays.coupled.cases.every((v:any)=>v.joint.normalContactSamples.length===0))
 assert.notDeepEqual(edited.coupledGReplays.coupled.cases.map((v:any)=>v.jointFrontMotionMmRad),nominal.coupledGReplays.coupled.cases.map((v:any)=>v.jointFrontMotionMmRad))
 assert.equal(edited.coupledGReplays.qualifications.normalFoundationQualified,false)
 assert.equal(edited.evidence.installedAcceptance,false)
 const reply=await runEditorEngineeringRequest({ticket:engineeringTicket(applied.state,'coupled')})
 assert.deepEqual(reply.plantCarrier,edited)
 const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],
  {input:JSON.stringify(applied.state.document),encoding:'utf8',maxBuffer:32*1024*1024}))
 assert.deepEqual(cli.engineering.plantCarrier,edited)
 const reverted=replayEngineeringEdit(applied.state,engineeringBase(applied.state),'undo')
 assert.equal(reverted.status,'applied')
 if(reverted.status==='applied')assert.deepEqual(reverted.state.document,document)
})

test('no saved result, derived physical substitution or incomplete method inventory is admissible',()=>{
 assert.throws(()=>admitPlantCarrierChoice({...choice,geometry:{}}),/Complete/)
 assert.throws(()=>admitPlantCarrierChoice({...choice,referenceResult:{}}),/Complete/)
 const nominal=withChoice(choice)
 for(const paths of [[],plantCarrierMethodPaths.slice(0,-1),[...plantCarrierMethodPaths,'README.md']]){
  const q=structuredClone(nominal)
  q.source.methodFingerprints=Object.fromEntries(paths.map(k=>[k,q.source.methodFingerprints[k]??'0'.repeat(64)]))
  assert.throws(()=>runPlantCarrierCase(q),/Missing finite carrier method binding/)
 }
 const bad=structuredClone(nominal)
 bad.source.methodFingerprints[pythonPath]='0'.repeat(64)
 assert.throws(()=>runPlantCarrierCase(bad),/Stale finite carrier method/)
 if(!('wallJoint' in choice))throw Error('Expected coupled joint')
 assert.throws(()=>runPlantCarrierCase(withChoice({...choice,wallJoint:{...choice.wallJoint,localJacketOpeningLengthMm:90}})),/G coupled replay geometry rejected.*collar-fit-target/)
 const referenceRequest=plantCarrierGSeizureRequest(baseline)
 const referenceResult=JSON.parse(execFileSync('python',['-B','project/had/studies/plant_carrier_comparison.py'],{input:JSON.stringify(referenceRequest),encoding:'utf8',maxBuffer:8*1024*1024}))
 const {geometry,materials}=deriveGWallJointGeometry(nominal,referenceResult)
 const payload={schema:'had-G-coupled-replay-request/2',referenceRequest,referenceResult,geometry,materials,wallJoint:choice.wallJoint,
  source:{referenceInputDigest:referenceRequest.source.mechanicsInputDigest,referenceResultDigest:sha256SemanticFingerprint(referenceResult),couplingMethodSHA256:referenceRequest.source.methodFingerprints[pythonPath]}}
 const wire=stableJsonStringify(payload),manifest=sha256SemanticFingerprint(referenceRequest.source.methodFingerprints)
 const call=(raw:string,wireDigest:string=sha256SemanticFingerprint(payload),methodDigest=manifest)=>spawnSync('python',['-B',pythonPath,wireDigest,methodDigest],
  {input:raw,encoding:'utf8',maxBuffer:8*1024*1024})
 const request=structuredClone(payload) as any
 request.geometry.collar.stockKg*=2
 request.materials.elasticModulusMpa*=.9
 request.wallJoint.normalFoundationNmm3=0
 const substituted=call(stableJsonStringify(request))
 assert.notEqual(substituted.status,0)
 assert.match(substituted.stderr,/handoff bytes/)
 const stale=structuredClone(payload) as any
 stale.referenceResult.cases.free.retainedMotionsMmRad.valve[0]+=1
 assert.match(call(stableJsonStringify(stale)).stderr,/handoff bytes/)
 for(const next of [{},Object.fromEntries(Object.entries(referenceRequest.source.methodFingerprints).slice(0,-1)),{...referenceRequest.source.methodFingerprints,'../README.md':'0'.repeat(64)}]){
  const edited=structuredClone(payload)
  edited.referenceRequest.source.methodFingerprints=next
  edited.referenceResult.source.methodFingerprints=next
  assert.match(call(stableJsonStringify(edited),sha256SemanticFingerprint(edited)).stderr,/exact coupled reference method inventory/)
 }
 assert.match(spawnSync('python',['-B',pythonPath],{input:wire,encoding:'utf8'}).stderr,/bound compiler handoff/)
})
