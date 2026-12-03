import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {sha256SemanticFingerprint} from '../core/identity.js'
import {readPlantCarrierRequest,plantCarrierGJointRequest,runPlantCarrierCase} from '../../project/had/studies/inlet-plant-carriers.js'
import {deriveGWallJointGeometry} from './current-design/inlet-plant-G-wall-joint.js'
import {admitPlantCarrierChoice} from './current-design/inlet-plant-carrier-choice.js'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {readPlantCarrierDocument,compileEngineeringDocument} from './current-design/engineering-document.js'
import {beginEngineeringEdit,engineeringTicket,applyEngineeringEdit,engineeringBase,replayEngineeringEdit,currentEngineeringReply,editablePlantCarrierId} from './current-design/engineering-edit.js'
import {runEditorEngineeringRequest} from '../../project/ade/browser-editor/engineering-api.js'

const control=readPlantCarrierRequest(),request=plantCarrierGJointRequest(control),result=runPlantCarrierCase(request),joint=result.wallJointDevelopment

test('conditional G component retains the native seized reference and12 actual simultaneous loaded wrenches',()=>{
 assert.equal(control.choice.schema,'had-plant-carrier-choice/1')
 assert.equal(request.choice.schema,'had-plant-carrier-choice/3')
 assert.deepEqual(result.nativeCarrierReference.choice,{...control.choice,schema:'had-plant-carrier-choice/2',referenceGuideLaw:'G-Z-seized'})
 assert.deepEqual(result.cases,JSON.parse(readFileSync('project/had/studies/inlet-plant-G-seizure.results.json','utf8')).cases)
 assert.deepEqual(JSON.parse(readFileSync('project/had/studies/inlet-plant-G-wall-joint.results.json','utf8')),result)
 assert.equal(joint.cases.length,12)
 for(const c of joint.cases){
  const [law,id]=c.id.split('/'),v=result.cases[law],s=id==='uniform'?v:id==='collar-force'?v.independentSignedChordThermal.gravityPressurePlusAttainingWitness:v.independentSignedChordThermal.anchorCoreAttainingWitnesses.find((w:any)=>'anchor-'+w.kind===id).gravityPressurePlusAttainingWitness
  assert.deepEqual(c.sourceWrench.receiverOnCarrierWrenchN_Nm,s.anchorCoreReferenceWrenchesN_Nm['high-wall-rail'].wallG.wrenchN_Nm)
  assert.deepEqual(c.sourceWrench.referencePointMm,s.anchorCoreReferenceWrenchesN_Nm['high-wall-rail'].wallG.referencePointMm)
  assert.equal(c.state,'computed-conditional-component')
  assert.ok(Math.max(...c.closureN_Nm.map(Math.abs))<1e-7)
  assert.equal(c.accepted,false)
  assert.ok(c.rods.every((r:any)=>r.materialProofReferenceIsNotDesignResistance&&Number.isFinite(r.hybridElasticStressReferenceMpa)))
 }
 assert.equal(joint.decision,'CONDITIONAL_COMPONENT_COMPARISON')
 assert.deepEqual(joint.geometry.failures,[])
 assert.equal(joint.stockAllocation.collarGravityAndJointStiffnessFedBackToCarrier,false)
 assert.ok(Object.values(joint.qualifications).every(v=>v===false))
 assert.ok(Math.max(...joint.cases.map((c:any)=>Math.hypot(...c.frontMotionMmRad.slice(0,3))))>1)
 assert.equal(result.nativeHouseActionsAdopted,false)
 const altered=structuredClone(request) as any;altered.choice.wallJoint.normalFoundationNmm3=10
 const {source,...mechanics}=altered;altered.source={...source,mechanicsInputDigest:sha256SemanticFingerprint(mechanics)}
 const other=runPlantCarrierCase(altered)
 assert.deepEqual(other.cases,result.cases)
 assert.notDeepEqual(other.wallJointDevelopment.cases.map((c:any)=>c.frontMotionMmRad),joint.cases.map((c:any)=>c.frontMotionMmRad))
 assert.equal(other.wallJointDevelopment.qualifications.normalFoundationQualified,false)
})

test('actual pier, rear withdrawal and split-half sweeps reject changed obstacles and insufficient cuts',()=>{
 assert.ok(joint.geometry.holes.every((v:any)=>v.wallPierReserveMm>=355&&v.plateEdgeLigamentMm===13))
 assert.ok(joint.geometry.tools.every((v:any)=>v.withdrawalLengthReserveMm===13&&v.backingPanelApertureReserveMm===5))
 assert.ok(joint.geometry.collarRemoval.every((v:any)=>v.minimumKnownBodyReserveMm===5.5&&v.governingKnownBody.id==='high-wall-rail/clamp-toeG'))
 assert.equal(joint.geometry.collar.jacketOpeningReserveMm,1)
 const short=structuredClone(request) as any;short.choice.wallJoint.localJacketOpeningLengthMm=90
 assert.ok(deriveGWallJointGeometry(short,result).geometry.failures.includes('collar-fit-target'))
 const board=structuredClone(request) as any;board.reference.obstacles.find((o:any)=>o.id==='actual-dry-mainboard').boxMm=[11190.5,2897,900,380,800,1300]
 assert.ok(deriveGWallJointGeometry(board,result).geometry.failures.some((v:string)=>v.startsWith('tool/')))
 const voided=structuredClone(request) as any;voided.reference.wall.holes=[[9650,11420]]
 assert.ok(deriveGWallJointGeometry(voided,result).geometry.failures.some((v:string)=>v.startsWith('hole/')))
 const large=structuredClone(request) as any;large.choice.wallJoint.collarOuterRadiusMm=30
 assert.ok(deriveGWallJointGeometry(large,result).geometry.failures.some((v:string)=>v.startsWith('collar-removal/')))
 const missing=structuredClone(request) as any;missing.reference.wall.id='assumed-wall'
 assert.throws(()=>deriveGWallJointGeometry(missing,result),/actual-wall-guide/)
})

test('complete saved joint edits share actual API/CLI recomputation and reject stale, missing and capacity inputs',async()=>{
 const document=await readPlantCarrierDocument(readGeorgianDesignSnapshot()),state=beginEngineeringEdit(document,'G-joint'),old=engineeringTicket(state,'before')
 const applied=applyEngineeringEdit(state,{schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation:{kind:'replace-plant-carrier-choice',assemblyId:editablePlantCarrierId,choice:request.choice}})
 assert.equal(applied.status,'applied');if(applied.status!=='applied')throw Error('Expected complete joint edit')
 const fresh=await compileEngineeringDocument(JSON.parse(JSON.stringify(applied.state.document))),r=fresh.engineering.plantCarrier!
 assert.deepEqual(r.wallJointDevelopment.cases,joint.cases)
 assert.deepEqual(r.wallJointDevelopment.geometry,joint.geometry)
 const ticket=engineeringTicket(applied.state,'joint'),reply=await runEditorEngineeringRequest({ticket})
 assert.deepEqual(reply.plantCarrier,r)
 assert.equal(currentEngineeringReply(applied.state,ticket,{ticket:old}),undefined)
 const reverted=replayEngineeringEdit(applied.state,engineeringBase(applied.state),'undo')
 assert.equal(reverted.status,'applied');if(reverted.status==='applied')assert.deepEqual(reverted.state.document,document)
 const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(applied.state.document),encoding:'utf8',maxBuffer:32*1024*1024}))
 assert.deepEqual(cli.engineering.plantCarrier,r)
 const bad=structuredClone(request.choice) as any;bad.wallJoint.actualCapacityAccepted=true
 assert.throws(()=>admitPlantCarrierChoice(bad),/Complete/)
 const incomplete=structuredClone(request.choice) as any;delete incomplete.wallJoint.wallBoreMm
 assert.throws(()=>admitPlantCarrierChoice(incomplete),/Complete/)
 for(const value of [-1,Number.NaN,Number.POSITIVE_INFINITY,101]){const bad=structuredClone(request.choice) as any;bad.wallJoint.normalFoundationNmm3=value;assert.throws(()=>admitPlantCarrierChoice(bad),/finite|domain/)}
 const stale=structuredClone(request) as any;stale.choice.wallJoint.wallBoreMm=22
 assert.throws(()=>runPlantCarrierCase(stale),/Stale finite carrier mechanics/)
 const missingSource=structuredClone(request) as any;missingSource.pipeRequest.supports.find((v:any)=>v.id==='G').axes=[0,1,2]
 const {source,...mechanics}=missingSource;missingSource.source={...source,mechanicsInputDigest:sha256SemanticFingerprint(mechanics)}
 assert.throws(()=>runPlantCarrierCase(missingSource),/source G guide to slide in Z/)
 const noInlet=structuredClone(applied.state.document) as any;delete noInlet.stages.inletSourceEnvelope
 await assert.rejects(compileEngineeringDocument(noInlet),/same saved inletSourceEnvelope/)
})

test('independent native rod, gravity, contact-sign and no-foundation controls pass',()=>{
 assert.equal(execFileSync('python',['-B','project/had/studies/plant_G_wall_joint_test.py'],{encoding:'utf8'}),'')
})
