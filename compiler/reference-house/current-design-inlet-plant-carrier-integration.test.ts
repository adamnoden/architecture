import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {prepareCurrentDesignCompile} from './current-design/compile.js'
import {readPlantCarrierDocument,compileEngineeringDocument} from './current-design/engineering-document.js'
import {admitPlantCarrierChoice} from './current-design/inlet-plant-carrier-choice.js'
import {beginEngineeringEdit,engineeringTicket,applyEngineeringEdit,engineeringBase,replayEngineeringEdit,currentEngineeringReply,editablePlantCarrierId} from './current-design/engineering-edit.js'
import {runEditorEngineeringRequest} from '../../project/ade/browser-editor/engineering-api.js'
const design=readGeorgianDesignSnapshot(),compile=prepareCurrentDesignCompile(design)

test('finite carrier public compiler, saved document and browser API use the same current branch and native result',async()=>{
 const request=await compile.readPlantCarrierCase(),direct=await compile.plantCarrierCase(request),document=await readPlantCarrierDocument(design),saved=await compileEngineeringDocument(JSON.parse(JSON.stringify(document)))
 assert.deepEqual(saved.engineering.plantCarrier,direct)
 assert.equal(direct.integration.savedHouseStage,true)
 assert.equal(direct.integration.publicCompilerCase,true)
 assert.equal(direct.evidence.steelPrecastReceiverAdmitted,false)
 assert.equal(direct.evidence.installedAcceptance,false)
 assert.equal(direct.currentSource.coordinateDatum,'occupied-local-FFL')
 assert.ok(direct.currentSource.receiverReference.includes('explicitly unadopted'))
 assert.equal(direct.geometryCheck.summary.unexpectedConflicts,0)
 assert.ok(saved.manifest.find(v=>v.stage==='plantCarrier')?.dependsOn.includes('inletSourceEnvelope'))
 assert.ok(saved.coordinationDiagnostics.some(v=>v.code==='PLANT_CARRIER_RECEIVER_NOT_ADOPTED'))
 const ticket=engineeringTicket(beginEngineeringEdit(document,'plant-carrier-test'),'nominal'),reply=await runEditorEngineeringRequest({ticket})
 assert.deepEqual(reply.plantCarrier,direct)
 assert.deepEqual(reply.ticket,ticket)
 const cliDoc=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--read-plant-carrier','-'],{input:JSON.stringify(design),encoding:'utf8',maxBuffer:8e6}))
 assert.deepEqual(cliDoc,document)
})

test('saved carrier section edit recomputes actual mass and flexibility while branch, source duty and plans remain controls',async()=>{
 const document=await readPlantCarrierDocument(design),before=await compileEngineeringDocument(document),edit=structuredClone(document) as any
 edit.stages.plantCarrier.choice.sectionsMm.post=[40,3.5]
 const state=beginEngineeringEdit(document,'carrier-edit'),ticket=engineeringTicket(state,'before-edit'),transaction={schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation:{kind:'replace-plant-carrier-choice',assemblyId:editablePlantCarrierId,choice:edit.stages.plantCarrier.choice}},applied=applyEngineeringEdit(state,transaction)
 assert.equal(applied.status,'applied');if(applied.status!=='applied')throw Error('Atomic carrier edit required')
 assert.deepEqual(applied.state.document,edit)
 assert.equal(currentEngineeringReply(applied.state,engineeringTicket(applied.state,'after-edit'),{ticket}),undefined)
 const undo=replayEngineeringEdit(applied.state,engineeringBase(applied.state),'undo');assert.equal(undo.status,'applied');if(undo.status==='applied')assert.deepEqual(undo.state.document,document)
 assert.equal(applyEngineeringEdit(applied.state,transaction).status,'rejected')
 const after=await compileEngineeringDocument(applied.state.document),a=before.engineering.plantCarrier!,b=after.engineering.plantCarrier!
 assert.notEqual(a.knownRhsAndPlateMassKg,b.knownRhsAndPlateMassKg)
 assert.notEqual(a.cases.free.continuousTranslationUpperBoundMm,b.cases.free.continuousTranslationUpperBoundMm)
 assert.notEqual(a.source.mechanicsInputDigest,b.source.mechanicsInputDigest)
 assert.notDeepEqual(a.cases.free.independentSignedChordThermal.anchorCoreReferenceWrenchComponentBoundsN_Nm,
  b.cases.free.independentSignedChordThermal.anchorCoreReferenceWrenchComponentBoundsN_Nm)
 assert.notEqual(before.documentIdentity.digest,after.documentIdentity.digest)
 assert.notEqual(before.manifest.find(v=>v.stage==='plantCarrier')?.resultDigest,after.manifest.find(v=>v.stage==='plantCarrier')?.resultDigest)
 assert.deepEqual(a.currentSource.inletCaseDigest,b.currentSource.inletCaseDigest)
 assert.deepEqual(before.engineering.inletSourceEnvelope,after.engineering.inletSourceEnvelope)
 assert.deepEqual(before.plans,after.plans)
 assert.deepEqual(before.selectedWaterEvent,after.selectedWaterEvent)
 assert.equal(b.nativeHouseActionsAdopted,false)
 assert.equal(b.evidence.installedAcceptance,false)
})

test('carrier missing, stale, unbraced and low-release cases cannot inherit current acceptance',async()=>{
 const document=await readPlantCarrierDocument(design),bad=structuredClone(document) as any
 delete bad.stages.inletSourceEnvelope
 await assert.rejects(compileEngineeringDocument(bad),/same saved inletSourceEnvelope/)
 const request=await compile.readPlantCarrierCase()
 await assert.rejects(compile.plantCarrierCase({...request,bindingDigest:'0'.repeat(64)}),/Stale/)
 assert.throws(()=>admitPlantCarrierChoice({...request.choice,capacityAccepted:true}),/Complete/)
 assert.throws(()=>admitPlantCarrierChoice({...request.choice,hangerLaw:'unbraced-axial-rods'}),/unsupported/)
 assert.throws(()=>admitPlantCarrierChoice({...request.choice,clearanceTargetMm:1}),/domain/)
 const wide=structuredClone(request.choice) as any;wide.sectionsMm.post=[45,3];wide.dimensionsMm.collarAxialWidth=45
 await assert.rejects(compile.plantCarrierCase({...request,choice:wide}),/No declared wall rail fits/)
 const low=await compile.plantCarrierCase({...request,choice:{...request.choice,lowerPostReleaseZMm:1600}})
 assert.ok(low.geometryCheck.unexpectedToolConflicts.some((v:any)=>v.obstacle==='actual-cylinder'))
 assert.equal(low.evidence.installedAcceptance,false)
 const sparse=structuredClone(request.choice) as any;delete sparse.dimensionsMm.backingToolSize
 assert.throws(()=>admitPlantCarrierChoice(sparse),/Complete/)
})
