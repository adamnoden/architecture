import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync}from 'node:child_process'
import {readFileSync}from 'node:fs'
import {readGeorgianDesignSnapshot}from './current-design/georgian-source.js'
import {prepareCurrentDesignCompile}from './current-design/compile.js'
import {readStudyLightingLiningDocument,compileEngineeringDocument}from './current-design/engineering-document.js'
import {beginEngineeringEdit,engineeringTicket,engineeringBase,applyEngineeringEdit,replayEngineeringEdit,currentEngineeringReply,saveEngineeringEdit,readEngineeringEditDocument,editableStudyLightingLiningId}from './current-design/engineering-edit.js'
import {runEditorEngineeringRequest}from '../../project/ade/browser-editor/engineering-api.js'
const design=readGeorgianDesignSnapshot()
test('optional saved lining stage, shared compiler, public CLI and revision-bound browser API agree',async()=>{
 const doc=await readStudyLightingLiningDocument(design),bundle=await compileEngineeringDocument(JSON.parse(JSON.stringify(doc))),a=bundle.engineering.studyLightingLining!
 assert.equal(a.status,'computed-unadopted-comparison');assert.equal(a.necessaryGeometry,true)
 assert.equal(a.enabled,true);assert.equal(a.installedAcceptance,false);assert.equal(a.candidateAdopted,false)
 assert.ok(a.comparison!.minimumCableReserveMm>1)
 const row=bundle.manifest.find(r=>r.stage==='studyLightingLining')!
 assert.ok(row.dependsOn.includes('studyLighting')&&row.dependsOn.includes('studyRoomKit'))
 const compile=prepareCurrentDesignCompile(doc.design),kit=await compile.studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...doc.stages.studyRoomKit})
 const direct=await compile.studyLightingLining({schema:'ias-first-lighting-lining-case/1',units:'mm',...doc.stages.studyLightingLining},{schema:'ias-study-lighting-case/1',units:'mm',...doc.stages.studyLighting},kit)
 assert.deepEqual(direct,a)
 const state=beginEngineeringEdit(doc,'lining-parity'),ticket=engineeringTicket(state,'first'),reply=await runEditorEngineeringRequest({ticket})
 assert.deepEqual(reply.studyLightingLining,a);assert.deepEqual(reply.ticket,ticket)
 const cliDoc=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--read-study-lighting-lining','-'],{input:JSON.stringify(design),encoding:'utf8',maxBuffer:8e6}))
 assert.deepEqual(cliDoc,doc)
 const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(doc),encoding:'utf8',maxBuffer:32e6}))
 assert.deepEqual(cli.engineering.studyLightingLining,a)
 assert.deepEqual(JSON.parse(JSON.stringify(a)),a)
})
test('whole-choice edits recompute profile, retain raw cut/crew, save/reverse and reject stale replies',async()=>{
 const doc=await readStudyLightingLiningDocument(design),before=await compileEngineeringDocument(doc),choice={...doc.stages.studyLightingLining.choice!,roomMouthClearDiameterMm:24},state=beginEngineeringEdit(doc,'lining-edit'),ticket=engineeringTicket(state,'before')
 const transaction={schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation:{kind:'replace-study-lighting-lining-choice',assemblyId:editableStudyLightingLiningId,choice}},edit=applyEngineeringEdit(state,transaction)
 assert.equal(edit.status,'applied');if(edit.status!=='applied')throw Error('Expected applied lining choice')
 const after=await compileEngineeringDocument(edit.state.document),a=before.engineering.studyLightingLining!,z=after.engineering.studyLightingLining!
 assert.ok(z.choice&&z.choice.schema!=='ias-study-lighting-feed/1')
 assert.equal(z.choice.roomMouthClearDiameterMm,24)
 assert.equal(z.comparison!.profile.liningOpenings[0]!.requiredOpeningDiameterMm[0],28)
 assert.notEqual(a.comparison!.designDigest,z.comparison!.designDigest)
 assert.notEqual(before.documentIdentity.digest,after.documentIdentity.digest)
 assert.notEqual(before.manifest.find(r=>r.stage==='studyLightingLining')!.resultDigest,after.manifest.find(r=>r.stage==='studyLightingLining')!.resultDigest)
 assert.deepEqual(a.unchanged,z.unchanged);assert.deepEqual(before.engineering.studyLighting,after.engineering.studyLighting);assert.deepEqual(before.plans,after.plans)
 assert.deepEqual(readEngineeringEditDocument(JSON.parse(saveEngineeringEdit(edit.state))),edit.state.document)
 assert.equal(currentEngineeringReply(edit.state,engineeringTicket(edit.state,'after'),{ticket}),undefined)
 assert.equal(applyEngineeringEdit(edit.state,transaction).status,'rejected')
 const undo=replayEngineeringEdit(edit.state,engineeringBase(edit.state),'undo');assert.equal(undo.status,'applied');if(undo.status==='applied')assert.deepEqual(undo.state.document,state.document)
 const bad=applyEngineeringEdit(edit.state,{...transaction,base:engineeringBase(edit.state),operation:{...transaction.operation,choice:{roomMouthClearDiameterMm:26}}})
 assert.equal(bad.status,'rejected');assert.deepEqual(bad.state.document,edit.state.document)
})
test('null/absent retain original straight control; adverse geometry and missing/stale sources cannot inherit a pass',async()=>{
 const doc=await readStudyLightingLiningDocument(design),nullDoc=structuredClone(doc);nullDoc.stages.studyLightingLining.choice=null
 const disabled=await compileEngineeringDocument(nullDoc),control=disabled.engineering.studyLightingLining!
 assert.equal(control.status,'original-straight-control');assert.equal(control.enabled,false);assert.equal(control.comparison,null)
 assert.equal(control.originalStraightControl.failedPhases,11);assert.equal(control.necessaryGeometry,false)
 const absent=structuredClone(doc) as any;delete absent.stages.studyLightingLining
 const without=await compileEngineeringDocument(absent)
 assert.equal(without.engineering.studyLightingLining,undefined);assert.deepEqual(without.engineering.studyLighting,disabled.engineering.studyLighting)
 const narrow=structuredClone(doc);narrow.stages.studyLightingLining.choice={...narrow.stages.studyLightingLining.choice!,roomMouthClearDiameterMm:14}
 const rejected=await compileEngineeringDocument(narrow)
 assert.equal(rejected.engineering.studyLightingLining!.status,'geometry-rejected');assert.ok(rejected.engineering.studyLightingLining!.comparison!.minimumCableReserveMm<0)
 assert.deepEqual(rejected.engineering.studyLightingLining!.unchanged,control.unchanged)
 const missing=structuredClone(doc)as any;delete missing.stages.studyLighting
 await assert.rejects(compileEngineeringDocument(missing),/same explicit saved/)
 const wrong=structuredClone(doc);wrong.stages.studyLightingLining.choice={...wrong.stages.studyLightingLining.choice!,wallId:'missing-wall'}
 await assert.rejects(compileEngineeringDocument(wrong),/CURRENT_SOURCE|GUIDE_SOURCE/)
 const stale=structuredClone(doc)as any;stale.bindings.implementations['compiler/reference-house/current-design/assemblies/first-lighting-lining-case.ts']='0'.repeat(40)
 await assert.rejects(compileEngineeringDocument(stale),/Stale engineering source/)
 const unknown=structuredClone(doc)as any;unknown.stages.studyLightingLining.choice.installedAcceptance=true
 await assert.rejects(compileEngineeringDocument(unknown),/PROFILE_DOMAIN/)
})
test('normal thickness and explicit installation reserve use the same saved edit, CLI and browser contract',async()=>{
 const doc=await readStudyLightingLiningDocument(design),state=beginEngineeringEdit(doc,'normal-shell'),oldTicket=engineeringTicket(state,'radial')
 const choice=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-normal-inputs.json','utf8'))
 const operation={kind:'replace-study-lighting-lining-choice',assemblyId:editableStudyLightingLiningId,choice}
 const edited=applyEngineeringEdit(state,{schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation})
 assert.equal(edited.status,'applied');if(edited.status!=='applied')throw Error('Expected normal choice edit')
 const compiled=await compileEngineeringDocument(edited.state.document),a=compiled.engineering.studyLightingLining!,budget=a.comparison!.profile.installationBudget!
 assert.equal(a.status,'geometry-rejected');assert.equal(a.choice!.schema,'ias-study-lining-bellmouth/2')
 assert.equal(a.comparison!.profile.coreBoreDiameterMm,20);assert.ok(budget.requiredCoreBoreDiameterMm>20.034)
 assert.equal(budget.suppliedDimensionalTolerances,null);assert.ok(a.comparison!.minimumCableReserveMm>1)
 assert.equal(a.originalStraightControl.failedPhases,11);assert.equal(a.installedAcceptance,false)
 assert.deepEqual(readEngineeringEditDocument(JSON.parse(saveEngineeringEdit(edited.state))),edited.state.document)
 const ticket=engineeringTicket(edited.state,'normal'),reply=await runEditorEngineeringRequest({ticket})
 assert.deepEqual(reply.studyLightingLining,a)
 const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(edited.state.document),encoding:'utf8',maxBuffer:32e6}))
 assert.deepEqual(cli.engineering.studyLightingLining,a)
 const reserve=applyEngineeringEdit(edited.state,{schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(edited.state),operation:{...operation,choice:{...choice,minimumAdditionalInstallationRadialReserveMm:1}}})
 assert.equal(reserve.status,'applied');if(reserve.status!=='applied')throw Error('Expected reserve edit')
 const z=(await compileEngineeringDocument(reserve.state.document)).engineering.studyLightingLining!
 assert.ok(Math.abs(z.comparison!.profile.installationBudget!.requiredCoreBoreDiameterMm-budget.requiredCoreBoreDiameterMm-2)<1e-9)
 assert.deepEqual(z.comparison!.phases,a.comparison!.phases);assert.deepEqual(z.unchanged,a.unchanged)
 assert.equal(currentEngineeringReply(reserve.state,engineeringTicket(reserve.state,'latest'),{ticket:oldTicket}),undefined)
 const undo=replayEngineeringEdit(edited.state,engineeringBase(edited.state),'undo');assert.equal(undo.status,'applied');if(undo.status==='applied')assert.deepEqual(undo.state.document,doc)
 const invalid=applyEngineeringEdit(edited.state,{schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(edited.state),operation:{...operation,choice:{...choice,minimumAdditionalInstallationRadialReserveMm:-1}}})
 assert.equal(invalid.status,'rejected');assert.deepEqual(invalid.state.document,edited.state.document)
})

test('straight lining lands replay through saved edit, public CLI and browser with the same complete current cut',async()=>{
 const doc=await readStudyLightingLiningDocument(design),state=beginEngineeringEdit(doc,'straight-land')
 const choice=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-land-inputs.json','utf8'))
 const operation={kind:'replace-study-lighting-lining-choice',assemblyId:editableStudyLightingLiningId,choice}
 const edit=applyEngineeringEdit(state,{schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation})
 assert.equal(edit.status,'applied');if(edit.status!=='applied')throw Error('Expected straight land edit')
 const saved=readEngineeringEditDocument(JSON.parse(saveEngineeringEdit(edit.state)))
 const actual=(await compileEngineeringDocument(saved)).engineering.studyLightingLining!
 const original=(await compileEngineeringDocument(doc)).engineering.studyLightingLining!
 assert.equal(actual.status,'computed-unadopted-comparison')
 assert.equal(actual.comparison!.profile.installationBudget!.requiredCoreBoreDiameterMm,20)
 assert.equal(actual.comparison!.profile.installationBudget!.reserveAfterRequirementMm,0)
 assert.equal(actual.candidateAdopted,false)
 assert.equal(actual.installedAcceptance,false)
 assert.equal(actual.originalStraightControl.failedPhases,11)
 assert.deepEqual(actual.unchanged,original.unchanged)
 assert.deepEqual(actual.originalStraightControl,original.originalStraightControl)
 const ticket=engineeringTicket(edit.state,'land'),reply=await runEditorEngineeringRequest({ticket})
 assert.deepEqual(reply.studyLightingLining,actual)
 const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(saved),encoding:'utf8',maxBuffer:32e6}))
 assert.deepEqual(cli.engineering.studyLightingLining,actual)
 const undo=replayEngineeringEdit(edit.state,engineeringBase(edit.state),'undo')
 assert.equal(undo.status,'applied');if(undo.status==='applied')assert.deepEqual(undo.state.document,doc)
})

test('saved 16 mm sleeve comparison applies, replays, rejects the old 18 mm body under the same demand, and undoes',async()=>{
 const doc=await readStudyLightingLiningDocument(design),base=beginEngineeringEdit(doc,'nominated-sleeve-allowance')
 const choice=JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-reserve-inputs.json','utf8'))
 const replace=(state:typeof base,input:unknown)=>applyEngineeringEdit(state,{schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation:{kind:'replace-study-lighting-lining-choice',assemblyId:editableStudyLightingLiningId,choice:input}})
 const edit=replace(base,choice)
 assert.equal(edit.status,'applied');if(edit.status!=='applied')throw Error('Expected explicit choice edit')
 const saved=readEngineeringEditDocument(JSON.parse(saveEngineeringEdit(edit.state))),before=await compileEngineeringDocument(doc),bundled=await compileEngineeringDocument(saved)
 const initial=before.engineering.studyLightingLining!,a=bundled.engineering.studyLightingLining!,budget=a.comparison!.profile.installationBudget!
 assert.equal(a.choice!.schema,'ias-study-lining-bellmouth/4');assert.equal(a.status,'computed-unadopted-comparison')
 assert.equal(a.comparison!.profile.coreBoreDiameterMm,20)
 assert.equal(budget.reserveAfterConstructionBeforeAdditionalDemandMm,1)
 assert.equal(budget.remainingUnallocatedRadialReserveMm,0);assert.equal(budget.reserveAfterRequirementMm,0)
 assert.equal(budget.suppliedDimensionalTolerances,null);assert.equal(a.installedAcceptance,false);assert.equal(a.candidateAdopted,false)
 assert.deepEqual(a.unchanged,initial.unchanged);assert.deepEqual(a.originalStraightControl,initial.originalStraightControl)
 assert.deepEqual(bundled.engineering.studyLighting,before.engineering.studyLighting);assert.deepEqual(bundled.plans,before.plans)
 const ticket=engineeringTicket(edit.state,'allowance'),reply=await runEditorEngineeringRequest({ticket})
 assert.deepEqual(reply.studyLightingLining,a)
 const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(saved),encoding:'utf8',maxBuffer:32e6}))
 assert.deepEqual(cli.engineering.studyLightingLining,a)
 for(const diameter of [1,2]){
  const impossible=replace(edit.state,{...choice,coreSleeveOuterDiameterMm:diameter})
  assert.equal(impossible.status,'rejected')
  assert.deepEqual(impossible.state,edit.state,'An impossible throat cannot advance revision or alter the saved document')
 }
 const adverse=replace(edit.state,{...choice,coreSleeveOuterDiameterMm:18})
 assert.equal(adverse.status,'applied');if(adverse.status!=='applied')throw Error('Expected adverse comparison to be representable')
 const z=(await compileEngineeringDocument(adverse.state.document)).engineering.studyLightingLining!
 assert.equal(z.status,'geometry-rejected')
 const adverseBudget=z.comparison!.profile.installationBudget!
 assert.equal(adverseBudget.reserveAfterConstructionBeforeAdditionalDemandMm,0)
 assert.equal(adverseBudget.remainingUnallocatedRadialReserveMm,0);assert.equal(adverseBudget.reserveAfterRequirementMm,-1)
 assert.deepEqual(z.unchanged,a.unchanged)
 assert.equal(currentEngineeringReply(adverse.state,engineeringTicket(adverse.state,'latest'),{ticket}),undefined)
 const undo=replayEngineeringEdit(edit.state,engineeringBase(edit.state),'undo')
 assert.equal(undo.status,'applied');if(undo.status==='applied')assert.deepEqual(undo.state.document,doc)
})
