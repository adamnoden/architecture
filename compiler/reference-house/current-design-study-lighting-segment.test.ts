import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {lightingBasis,readLightingComponents,deriveStudyLighting} from './current-design/assemblies/study-lighting.js'
import {admitFirstLightingLiningChoice} from './current-design/assemblies/first-lighting-lining-choice.js'
import {checkStudyLightingSegment} from './test-support/study-lighting-segment.js'
import {compileStudyRoomKit} from './current-design/assemblies/study-room-kit.js'
import {readStudyStructuralGeometry} from './current-design/assemblies/study-structural-context.js'
import {readEngineeringEditDocument} from './current-design/engineering-edit.js'
import {resolveCurrentDesign} from './current-design/resolve.js'

const read=(path:string)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const document=readEngineeringEditDocument(read('../../project/ccr/studies/working-house-comparison.json'))
const {studyRoomKit,distributedFloor,studyLighting}=document.stages
assert.ok(studyRoomKit&&distributedFloor&&studyLighting)
const resolved = resolveCurrentDesign(document.design)
const room = compileStudyRoomKit(
  resolved,
  {schema:'ias-study-room-kit-case/1',units:'mm',...studyRoomKit},
  readStudyStructuralGeometry(resolved, distributedFloor),
)
// Lighting consumes the semantic room kit, not the projection's rendered views.
const basis = lightingBasis(resolved, room as Parameters<typeof lightingBasis>[1])
const components=readLightingComponents()
const input={schema:'ias-study-lighting-case/1',units:'mm',...studyLighting} as const
const circuit=deriveStudyLighting(input,basis,components).circuit
const bellmouth=admitFirstLightingLiningChoice(read('../../project/ias/studies/first-lighting-lining-inputs.json'))
assert.ok(bellmouth)

test('saved Study section keeps the sealpot, shaped mouth and present bend negatives distinct',()=>{
 const r=checkStudyLightingSegment(circuit,components.circuitDesign,bellmouth)
 assert.deepEqual(r.section.axisXZMm,[960,2925])
 assert.deepEqual(r.section.finishedFacesYMm,[3150.5,3344.5])
 assert.deepEqual(r.section.coreFacesYMm,[3177.5,3317.5])
 assert.deepEqual(r.section.socketAxisXZMm,[1000,2965])
 assert.equal(r.section.sleeveClearMm,16)
 assert.equal(r.section.shapedRoomMouthClearMm,26)
 assert.equal(r.section.shapedFarMouthClearMm,14)
 assert.equal(r.existingFeed.bare.reserveWithAllowancesMm,2.7)
 assert.equal(r.existingFeed.nominalPotFitsRoomMouth,true)
 assert.ok(Math.abs(r.existingFeed.permanentPot.nominalReserveMm+0.4)<1e-9)
 assert.deepEqual(r.existingFeed.currentPot,r.existingFeed.permanentPot)
 assert.equal(r.existingFeed.intactPassageRejected,true)
 assert.equal(r.existingFeed.shapedIntactPassageRejected,true)
 assert.equal(r.existingFeed.tubeBendDepthMm,18)
 assert.ok(Math.abs(r.existingFeed.straightMouthBendReserveMm+0.90835348)<1e-8)
 assert.equal(r.existingFeed.reverseWithdrawalProved,false)
})

test('north handoff fails its axis comparison while shorter receive passes only the capped mouth screen',()=>{
 const r=checkStudyLightingSegment(circuit,components.circuitDesign,bellmouth)
 assert.equal(r.section.northStraightAxisMm,120.5)
 assert.equal(r.northHandoff.fullCappedAxialComparisonMm,214)
 assert.equal(r.northHandoff.reserveBeforeWorkingSpaceMm,-93.5)
 assert.equal(r.northHandoff.comparisonEndYMm,3558.5)
 assert.equal(r.northHandoff.fitsOnExistingAxis,false)
 assert.equal(r.independentSegment.cappedAxialPassage.reserveWithAllowancesMm,1)
 assert.deepEqual(r.independentSegment.shapedCappedAxialPassage,r.independentSegment.cappedAxialPassage)
 assert.equal(r.independentSegment.passesNecessaryMouthScreen,true)
 assert.equal(r.independentSegment.studyStraightAxisMm,-18)
 assert.equal(r.independentSegment.comparisonEndYMm,2936.5)
 for(const candidate of [r.northHandoff,r.independentSegment]){
  assert.equal(candidate.twoEndedInterface,null)
  assert.equal(candidate.releaseAccess,null)
  assert.equal(candidate.receivingSupport,null)
  assert.equal(candidate.completeGeometricSequence,false)
 }
 assert.ok(Object.values(r.qualifications).every(accepted=>!accepted))
})

test('adverse mouth tolerance and a moved north turn recompute without borrowing working space',()=>{
 const r=checkStudyLightingSegment(circuit,components.circuitDesign,bellmouth)
 const reduced=checkStudyLightingSegment(circuit,components.circuitDesign,{...bellmouth,farMouthClearDiameterMm:11.5})
 assert.equal(reduced.independentSegment.shapedCappedAxialPassage.reserveWithAllowancesMm,-0.25)
 assert.deepEqual(reduced.independentSegment.cappedAxialPassage,r.independentSegment.cappedAxialPassage)
 assert.deepEqual(reduced.northHandoff,r.northHandoff)
 assert.deepEqual(reduced.existingFeed.bare,r.existingFeed.bare)
 assert.notEqual(reduced.designDigest,r.designDigest)
 const narrow={...components.circuitDesign,installation:{...components.circuitDesign.installation,mouthClearMm:11.5}}
 const straight=checkStudyLightingSegment(circuit,narrow,bellmouth)
 assert.equal(straight.independentSegment.cappedAxialPassage.reserveWithAllowancesMm,-0.25)
 assert.equal(straight.independentSegment.passesNecessaryMouthScreen,false)
 assert.ok(Math.abs(straight.existingFeed.bare.reserveWithAllowancesMm-1.45)<1e-9)
 assert.deepEqual(straight.independentSegment.shapedCappedAxialPassage,r.independentSegment.shapedCappedAxialPassage)

 const widerMouth = {...components.circuitDesign, installation:{...components.circuitDesign.installation, mouthClearMm:16}}
 const wider = checkStudyLightingSegment(circuit, widerMouth, {...bellmouth, farMouthClearDiameterMm:16})
 assert.ok(wider.existingFeed.currentPot.nominalReserveMm > 0)
 assert.ok(Math.abs(wider.existingFeed.currentPot.reserveWithAllowancesMm + 0.4) < 1e-9)
 assert.equal(wider.existingFeed.intactPassageRejected, true)
 assert.equal(wider.existingFeed.shapedIntactPassageRejected, true)

 const movedTurn={...circuit,feeders:circuit.feeders.map(feed=>feed.way!==components.circuitDesign.lighting.way?feed:{
  ...feed,verticesMm:feed.verticesMm.map((point,index)=>
   index===4||index===5?[point[0]!,point[1]!+5,point[2]!]:point),
 })}
 const shorter=checkStudyLightingSegment(movedTurn,components.circuitDesign,bellmouth)
 assert.equal(shorter.existingFeed.tubeBendDepthMm,18)
 assert.equal(shorter.section.northStraightAxisMm,125.5)
 assert.equal(shorter.northHandoff.reserveBeforeWorkingSpaceMm,-88.5)
 assert.deepEqual(shorter.section.finishedFacesYMm,r.section.finishedFacesYMm)
 assert.deepEqual(shorter.section.socketAxisXZMm,r.section.socketAxisXZMm)
 assert.deepEqual(shorter.section.socketTangencies,r.section.socketTangencies)
 assert.notEqual(shorter.designDigest,r.designDigest)
 assert.equal(shorter.qualifications.completeReplacement,false)
})

test('incomplete or ambiguous crossing and nonfinite tolerances fail explicitly',()=>{
 const withoutCrossing={...circuit,feeders:circuit.feeders.map(feed=>({
  ...feed,wallCrossings:feed.wallCrossings.filter(crossing=>crossing.wallId!==bellmouth.wallId),
 }))}
 assert.throws(()=>checkStudyLightingSegment(withoutCrossing,components.circuitDesign,bellmouth),/CURRENT_SECTION_REQUIRED/)
 const duplicate={...circuit,feeders:[...circuit.feeders,circuit.feeders.find(feed=>feed.way===components.circuitDesign.lighting.way)!]}
 assert.throws(()=>checkStudyLightingSegment(duplicate,components.circuitDesign,bellmouth),/CURRENT_SECTION_REQUIRED/)
 const staleSocket={...circuit,feeders:circuit.feeders.map(feed=>feed.way!==components.circuitDesign.socket.way?feed:{
  ...feed,wallCrossings:feed.wallCrossings.map(crossing=>crossing.wallId!==bellmouth.wallId?crossing:{
   ...crossing,centreMm:[crossing.centreMm[0]!+1,...crossing.centreMm.slice(1)],
  }),
 })}
 assert.throws(()=>checkStudyLightingSegment(staleSocket,components.circuitDesign,bellmouth),/CURRENT_SECTION_REQUIRED/)
 const invalid={...components.circuitDesign,installation:{...components.circuitDesign.installation,guideEccentricityMm:NaN}}
 assert.throws(()=>checkStudyLightingSegment(circuit,invalid,bellmouth),/COMPONENT_DOMAIN/)
})
