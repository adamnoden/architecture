import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {lightingBasis,readLightingComponents,deriveStudyLighting} from './current-design/assemblies/study-lighting.js'
import {admitFirstLightingLiningChoice} from './current-design/assemblies/first-lighting-lining-choice.js'
import {compileStudyRoomKit} from './current-design/assemblies/study-room-kit.js'
import {readStudyStructuralGeometry} from './current-design/assemblies/study-structural-context.js'
import {applyEngineeringEdit,beginEngineeringEdit,editableStudyLightingId,engineeringBase,readEngineeringEditDocument} from './current-design/engineering-edit.js'
import {resolveCurrentDesign} from './current-design/resolve.js'
import {checkStudyLightingOccupiedBay,admitStudyLightingOccupiedBay,studyLightingOccupiedBayEvidence} from './test-support/study-lighting-occupied-bay.js'
import {drawStudyLightingOccupiedSection,produceStudyLightingOccupiedSection} from '../../project/ias/studies/study-lighting-occupied-section.js'

const read=(path:string)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const document=readEngineeringEditDocument(read('../../project/ccr/studies/working-house-comparison.json'))
const {studyRoomKit,distributedFloor,studyLighting}=document.stages
assert.ok(studyRoomKit&&distributedFloor&&studyLighting)
const resolved=resolveCurrentDesign(document.design)
const room=compileStudyRoomKit(resolved,{schema:'ias-study-room-kit-case/1',units:'mm',...studyRoomKit},readStudyStructuralGeometry(resolved,distributedFloor))
const basis=lightingBasis(resolved,room as Parameters<typeof lightingBasis>[1]),components=readLightingComponents()
const circuit=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...studyLighting},basis,components).circuit
// The pre-existing shaped comparison supplies section correspondence only;
// retained opening bounds below use the straight occupied Ø14 mouth.
const lining=admitFirstLightingLiningChoice(read('../../project/ias/studies/first-lighting-lining-inputs.json'))
assert.ok(lining)
const candidate=admitStudyLightingOccupiedBay(read('../../project/ias/studies/study-lighting-occupied-bay.json'))
const check=(input:unknown=candidate,source=circuit)=>checkStudyLightingOccupiedBay(source,components.circuitDesign,lining,input)

test('occupied bay keeps the fitted socket unknown and every replacement state unproved',()=>{
 const result=check()
 assert.deepEqual(result.section.axisXZMm,[960,2925])
 assert.deepEqual(result.section.socketAxisXZMm,[1000,2965])
 assert.deepEqual(result.section.finishedFacesYMm,[3150.5,3344.5])
 assert.equal(result.bounds.maximumWholeMovingDiameterMm,12)
 assert.equal(result.bounds.releaseStandOffMm,150.5)
 assert.equal(result.missingDimension,'fittedSocketRoomwardProjectionMm')
 assert.equal(result.bounds.fittedSocketLeadingYMm,null)
 assert.equal(result.bounds.axialOrderingOnlyMm,null)
 assert.equal(result.minimumSignedClearanceMm,null)
 assert.equal(result.unsupportedStateCount,null)
 assert.equal(result.completeReplacement,false)
 assert.equal(result.reversePathProved,false)
 assert.equal(result.permanentLiningStays,true)
 assert.deepEqual(result.sequence.map(p=>p.stage),['release','withdraw','receive','replace','reinstate'])
 assert.ok(result.sequence.every(p=>p.supportState==='not-proved'))
 assert.ok(result.diagnostics.includes('SHORT_SEGMENT_CHANGES_CONTINUOUS_FEED_TOPOLOGY'))
 assert.deepEqual(JSON.parse(JSON.stringify(result)),result)
 assert.equal(studyLightingOccupiedBayEvidence(result,result).state,'retained-held-comparison')
})

test('synthetic socket projection changes ordering only and cannot supply a supported operation',()=>{
 const before=check(),measured=check({...candidate,fittedSocketRoomwardProjectionMm:40})
 const larger=check({...candidate,fittedSocketRoomwardProjectionMm:45})
 assert.equal(measured.bounds.fittedSocketLeadingYMm,3110.5)
 assert.equal(measured.bounds.axialOrderingOnlyMm,110.5)
 assert.equal(larger.bounds.fittedSocketLeadingYMm,3105.5)
 assert.equal(larger.bounds.axialOrderingOnlyMm,105.5)
 for(const result of [measured,larger]){
  assert.equal(result.completeReplacement,false)
  assert.equal(result.minimumSignedClearanceMm,null)
  assert.equal(result.unsupportedStateCount,null)
  assert.ok(result.sequence.every(p=>p.supportState==='not-proved'))
  assert.ok(result.diagnostics.includes('FITTED_SOCKET_COMPLETE_ENVELOPE_REQUIRED'))
  assert.ok(result.diagnostics.includes('RELEASE_TOOL_SWEEP_REQUIRED'))
  assert.ok(result.diagnostics.includes('CONTINUOUS_CAPTURE_AND_FIRST_REST_REQUIRED'))
 }
 assert.deepEqual(measured.unchanged,before.unchanged)
 assert.equal(studyLightingOccupiedBayEvidence(before,measured).state,'withdrawn-for-input-change')
 assert.equal(studyLightingOccupiedBayEvidence(measured,larger).state,'withdrawn-for-input-change')
})

test('lining and release edits regenerate actual bounds while stale evidence is withdrawn',()=>{
 const before=check()
 const moved=check({...candidate,proposedReleaseYMm:2990})
 assert.equal(moved.bounds.releaseStandOffMm,160.5)
 assert.deepEqual(moved.section,before.section)
 assert.deepEqual(moved.unchanged,before.unchanged)
 assert.equal(studyLightingOccupiedBayEvidence(before,moved).state,'withdrawn-for-input-change')
 const deeper={...circuit,sourceBinding:{...circuit.sourceBinding,wallPlan:circuit.sourceBinding.wallPlan.map(wall=>wall.id!==lining.wallId?wall:{
  ...wall,t:wall.t+20,finishedFaces:[before.section.finishedFacesYMm[0]-10,before.section.finishedFacesYMm[1]+10],
 })}}
 const lined=check(candidate,deeper)
 assert.deepEqual(lined.section.finishedFacesYMm,[3140.5,3354.5])
 assert.deepEqual(lined.section.coreFacesYMm,before.section.coreFacesYMm)
 assert.equal(lined.bounds.releaseStandOffMm,140.5)
 assert.equal(lined.bounds.maximumWholeMovingDiameterMm,12)
 assert.equal(studyLightingOccupiedBayEvidence(before,lined).state,'withdrawn-for-input-change')
 assert.equal(lined.completeReplacement,false)
 const northOfFinish=check({...candidate,proposedReleaseYMm:3200})
 assert.ok(northOfFinish.bounds.releaseStandOffMm<0)
 assert.ok(northOfFinish.diagnostics.includes('PROPOSED_RELEASE_NOT_ROOMWARD_OF_FINISH'))
 assert.equal(northOfFinish.completeReplacement,false)
})

test('no fitted scalar, source substitution or claimed acceptance can fill missing envelopes',()=>{
 for(const input of [null,{...candidate,fittedSocketRoomwardProjectionMm:NaN},{...candidate,fittedSocketRoomwardProjectionMm:-1},{...candidate,completeReplacement:true}])
  assert.throws(()=>check(input),/OCCUPIED_BAY_INPUT_REQUIRED/)
 const missing={...circuit,feeders:circuit.feeders.map(f=>({...f,wallCrossings:[]}))}
 assert.throws(()=>check(candidate,missing),/CURRENT_SECTION_REQUIRED/)
 const result=check({...candidate,fittedSocketRoomwardProjectionMm:300})
 assert.ok(result.bounds.axialOrderingOnlyMm!<0)
 assert.equal(result.completeReplacement,false)
 assert.equal(result.minimumSignedClearanceMm,null,'Negative axial ordering is not a proved spatial clash either')
})

test('committed occupied section uses the same live result and cannot retain pre-edit geometry',()=>{
 const original=check(),svg=drawStudyLightingOccupiedSection(original,basis,circuit)
 const committed=readFileSync(new URL('../../project/ias/studies/study-lighting-occupied-section.svg',import.meta.url),'utf8')
 assert.equal(committed,svg,'Committed section must regenerate from the shared current model and source fixture')
 assert.equal(produceStudyLightingOccupiedSection(),svg,'Thin driver must agree with direct shared-model inputs')
 const moved=check({...candidate,proposedReleaseYMm:2990})
 const movedSvg=drawStudyLightingOccupiedSection(moved,basis,circuit)
 assert.match(svg,/Y3000 = proposed release plane/)
 assert.match(movedSvg,/Y2990 = proposed release plane/)
 // A changed label or identity alone cannot satisfy propagation: the section
 // positions themselves must change on the same datums.
 const geometry=(image:string)=>image.match(/<(?:rect|line|polyline)\b[^>]*>/g)
 assert.notDeepEqual(geometry(movedSvg),geometry(svg))
 const deeper={...circuit,sourceBinding:{...circuit.sourceBinding,wallPlan:circuit.sourceBinding.wallPlan.map(wall=>wall.id!==lining.wallId?wall:{
  ...wall,t:wall.t+20,finishedFaces:[original.section.finishedFacesYMm[0]-10,original.section.finishedFacesYMm[1]+10],
 })}}
 const lined=check(candidate,deeper)
 const deeperBasis={...basis,room:{...basis.room,walls:basis.room.walls.map(wall=>wall.id==='north-door'?{
  ...wall,fixedMm:lined.section.finishedFacesYMm[0],
 }:wall)}}
 const linedSvg=drawStudyLightingOccupiedSection(lined,deeperBasis,deeper)
 assert.match(linedSvg,/>3140\.5<\/text>/)
 assert.match(linedSvg,/>3354\.5<\/text>/)
 assert.match(linedSvg,/Y3140\.5<\/text>/)
 assert.notDeepEqual(geometry(linedSvg),geometry(svg))
 for(const changed of [moved,lined])assert.equal(studyLightingOccupiedBayEvidence(original,changed).state,'withdrawn-for-input-change')
})

test('real lighting depth edit withdraws occupied evidence without moving either sleeve',()=>{
 const original=check()
 const state=beginEngineeringEdit(document,'occupied-depth-proof')
 const edit=(totalDepthMm:number)=>applyEngineeringEdit(state,{
  schema:'current-engineering-edit/1',units:'mm',base:engineeringBase(state),
  operation:{kind:'set-lighting-service-depth',assemblyId:editableStudyLightingId,totalDepthMm},
 })
 const noop=edit(75)
 assert.equal(noop.status,'applied')
 if(noop.status!=='applied')throw Error('Expected the baseline depth transaction to apply')
 assert.equal(noop.state,state)
 assert.equal(studyLightingOccupiedBayEvidence(original,check()).state,'retained-held-comparison')

 const edited=edit(76)
 assert.equal(edited.status,'applied')
 if(edited.status!=='applied')throw Error('Expected the changed depth transaction to apply')
 const lighting=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...edited.state.document.stages.studyLighting!},basis,components)
 assert.equal(lighting.status,'DEVELOPMENT_COMPARISON')
 assert.equal(lighting.construction.localHomeRunComparison.status,'DECLARED_EXTERNAL_CONTAINMENT_CONTINUOUS')
 assert.equal(lighting.circuit.status,'SPECIFIED_DEVELOPMENT')
 assert.deepEqual(lighting.circuit.issues,[])
 assert.equal(lighting.construction.localHomeRunComparison.frontYMm,3081.5)
 assert.deepEqual(lighting.corner.switchCentreMm,[1145,3101.5,1100])
 assert.deepEqual(lighting.circuit.applianceLead.verticesMm.at(-1),[1144,3056.5,1500])
 const changed=check(candidate,lighting.circuit)
 assert.deepEqual(changed.section.axisXZMm,original.section.axisXZMm)
 assert.deepEqual(changed.section.socketAxisXZMm,original.section.socketAxisXZMm)
 assert.notEqual(changed.designDigest,original.designDigest)
 assert.deepEqual(studyLightingOccupiedBayEvidence(original,changed),{state:'withdrawn-for-input-change',completeReplacement:false})
})
