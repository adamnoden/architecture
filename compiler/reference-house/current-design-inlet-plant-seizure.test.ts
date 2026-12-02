import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {sha256SemanticFingerprint} from '../core/identity.js'
import {readPlantCarrierRequest,plantCarrierGSeizureRequest,runPlantCarrierCase} from '../../project/had/studies/inlet-plant-carriers.js'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {readPlantCarrierDocument,compileEngineeringDocument} from './current-design/engineering-document.js'
import {admitPlantCarrierChoice} from './current-design/inlet-plant-carrier-choice.js'
import {beginEngineeringEdit,engineeringTicket,applyEngineeringEdit,engineeringBase,replayEngineeringEdit,currentEngineeringReply,editablePlantCarrierId} from './current-design/engineering-edit.js'
import {runEditorEngineeringRequest} from '../../project/ade/browser-editor/engineering-api.js'

const source=readPlantCarrierRequest(),request=plantCarrierGSeizureRequest(source)
const control=runPlantCarrierCase(source),seized=runPlantCarrierCase(request)
const close=(a:number,b:number,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`)

test('explicit G-Z seizure retains stock, geometry and source duties while finite reactions and actual cut motions recompute',()=>{
 assert.deepEqual(request.pipeRequest,source.pipeRequest)
 assert.deepEqual(request.reference,source.reference)
 assert.deepEqual(request.steelLaw,source.steelLaw)
 assert.deepEqual(source.choice,JSON.parse(readFileSync('project/had/studies/inlet-plant-carrier-choice.json','utf8')))
 assert.equal(source.choice.schema,'had-plant-carrier-choice/1')
 assert.ok(!('referenceGuideLaw' in source.choice))
 assert.ok(!('supportLawComparison' in control))
 assert.equal(control.guideDOFs.length,17)
 assert.equal(seized.guideDOFs.length,18)
 assert.deepEqual(control.supports.find((v:any)=>v.id==='G').axes,[0,1])
 assert.deepEqual(seized.supports.find((v:any)=>v.id==='G').axes,[0,1,2])
 const physical=(frames:any[])=>frames.map(({contacts:_,...stock}:any)=>stock)
 assert.deepEqual(physical(seized.geometry),physical(control.geometry))
 assert.deepEqual(seized.geometryCheck,control.geometryCheck)
 assert.equal(seized.knownRhsAndPlateMassKg,control.knownRhsAndPlateMassKg)
 assert.equal(seized.supportLawComparison.guideFixedToSpace,false)
 assert.equal(seized.supportLawComparison.actualHardwareLawQualified,false)
 assert.deepEqual(JSON.parse(readFileSync('project/had/studies/inlet-plant-G-seizure.results.json','utf8')),seized)
 const uniformControls={free:[2.1576996602697913,2.1667020832061787],fixedXYZ:[2.6230734720502484,2.1555046139363427],fixed6:[2.787386151400757,2.201816037328947]}
 for(const [law,expected]of Object.entries(uniformControls)){
  const a=control.cases[law],b=seized.cases[law],e=b.independentSignedChordThermal
  close(a.continuousTranslationUpperBoundMm,expected[0]!,1e-9);close(a.fixedBoreMarginMm,expected[1]!,1e-9)
  assert.ok(e.governingBoundN>5*a.independentSignedChordThermal.governingBoundN)
  assert.notDeepEqual(a.families.gravity.anchorWrenchesKN_KNmm,b.families.gravity.anchorWrenchesKN_KNmm)
  assert.notDeepEqual(a.families.pressure.anchorWrenchesKN_KNmm,b.families.pressure.anchorWrenchesKN_KNmm)
  assert.notEqual(a.entryCutMotion.motionMmRad[1],b.entryCutMotion.motionMmRad[1])
  for(const state of [b,...e.anchorCoreAttainingWitnesses.flatMap((w:any)=>[w.attainingThermalWitness,w.gravityPressurePlusAttainingWitness]),e.gravityPressurePlusAttainingWitness]){
   assert.ok(Math.max(...state.fullPipeCarrierClosureN_Nm.map(Math.abs))<1e-7)
   assert.ok(state.carrierCompatibilityMm<1e-7)
   close(state.fixedBoreMarginMm,request.pipeRequest.entryWallCut.radialPositionReserveMm-Math.hypot(...state.entryCutMotion.motionMmRad.slice(1,3)))
  }
  assert.equal(e.operatingEnvelopeAccepted,false)
 }
 assert.equal(seized.nativeHouseActionsAdopted,false)
 assert.equal(seized.installedClearanceAccepted,false)
})

test('saved complete adverse support law survives atomic edit, CLI/API recomputation and undo without changing the inlet or house',async()=>{
 const document=await readPlantCarrierDocument(readGeorgianDesignSnapshot()),before=await compileEngineeringDocument(document)
 const state=beginEngineeringEdit(document,'G-Z-seizure'),oldTicket=engineeringTicket(state,'sliding')
 const transaction={schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation:{kind:'replace-plant-carrier-choice',assemblyId:editablePlantCarrierId,choice:request.choice}}
 const applied=applyEngineeringEdit(state,transaction)
 assert.equal(applied.status,'applied');if(applied.status!=='applied')throw Error('Expected complete adverse edit')
 const after=await compileEngineeringDocument(JSON.parse(JSON.stringify(applied.state.document))),r=after.engineering.plantCarrier!
 assert.deepEqual(r.choice,request.choice)
 assert.deepEqual(r.supports.find((v:any)=>v.id==='G').axes,[0,1,2])
 assert.deepEqual(before.engineering.inletSourceEnvelope,after.engineering.inletSourceEnvelope)
 assert.deepEqual(before.plans,after.plans)
 assert.deepEqual(before.selectedWaterEvent,after.selectedWaterEvent)
 assert.notEqual(before.manifest.find(v=>v.stage==='plantCarrier')?.resultDigest,after.manifest.find(v=>v.stage==='plantCarrier')?.resultDigest)
 const ticket=engineeringTicket(applied.state,'seized'),reply=await runEditorEngineeringRequest({ticket})
 assert.deepEqual(reply.plantCarrier,r)
 assert.equal(currentEngineeringReply(applied.state,ticket,{ticket:oldTicket}),undefined)
 const reverted=replayEngineeringEdit(applied.state,engineeringBase(applied.state),'undo')
 assert.equal(reverted.status,'applied');if(reverted.status==='applied')assert.deepEqual(reverted.state.document,document)
 const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(applied.state.document),encoding:'utf8',maxBuffer:32*1024*1024}))
 assert.deepEqual(cli.engineering.plantCarrier,r)
 assert.equal(r.evidence.installedAcceptance,false)
 assert.equal(r.evidence.steelPrecastReceiverAdmitted,false)
})

test('unknown, missing, silently upgraded and stale guide laws reject before an apparent adverse result',async()=>{
 const missing:any=structuredClone(request.choice);delete missing.referenceGuideLaw
 for(const choice of [missing,{...source.choice,referenceGuideLaw:'G-Z-seized'},{...request.choice,referenceGuideLaw:'all-sliders-seized'},{...request.choice,capacityAccepted:true}])assert.throws(()=>admitPlantCarrierChoice(choice),/Complete/)
 assert.deepEqual(admitPlantCarrierChoice(source.choice),source.choice)
 const stale=structuredClone(request);stale.choice={...request.choice,lowerPostReleaseZMm:1900}
 assert.throws(()=>runPlantCarrierCase(stale),/Stale finite carrier mechanics/)
 const badSource=structuredClone(request);badSource.pipeRequest.supports.find((v:any)=>v.id==='G')!.axes=[0,1,2]
 const {source:binding,...mechanics}=badSource;badSource.source={...binding,mechanicsInputDigest:sha256SemanticFingerprint(mechanics)}
 assert.throws(()=>runPlantCarrierCase(badSource),/source G guide to slide in Z/)
 const document=await readPlantCarrierDocument(readGeorgianDesignSnapshot()) as any
 document.stages.plantCarrier.choice=request.choice
 delete document.stages.inletSourceEnvelope
 await assert.rejects(compileEngineeringDocument(document),/same saved inletSourceEnvelope/)
})
