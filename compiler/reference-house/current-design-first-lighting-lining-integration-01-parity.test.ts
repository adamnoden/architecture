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
