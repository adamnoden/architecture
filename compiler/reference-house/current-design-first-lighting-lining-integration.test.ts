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
