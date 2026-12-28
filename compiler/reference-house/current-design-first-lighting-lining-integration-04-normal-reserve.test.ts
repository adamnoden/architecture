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

