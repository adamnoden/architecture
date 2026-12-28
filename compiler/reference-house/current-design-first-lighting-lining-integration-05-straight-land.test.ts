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

