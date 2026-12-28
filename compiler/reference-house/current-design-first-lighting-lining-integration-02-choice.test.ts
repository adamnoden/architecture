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
test('whole-choice edits recompute profile, retain raw cut/crew, save/reverse and reject stale replies',async()=>{
 const doc=await readStudyLightingLiningDocument(design),before=await compileEngineeringDocument(doc),choice={...doc.stages.studyLightingLining.choice!,roomMouthClearDiameterMm:24},state=beginEngineeringEdit(doc,'lining-edit'),ticket=engineeringTicket(state,'before')
 const transaction={schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),operation:{kind:'replace-study-lighting-lining-choice',assemblyId:editableStudyLightingLiningId,choice}},edit=applyEngineeringEdit(state,transaction)
 assert.equal(edit.status,'applied');if(edit.status!=='applied')throw Error('Expected applied lining choice')
 const after=await compileEngineeringDocument(edit.state.document),a=before.engineering.studyLightingLining!,z=after.engineering.studyLightingLining!
 assert.equal(z.choice!.roomMouthClearDiameterMm,24)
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
