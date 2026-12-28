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
