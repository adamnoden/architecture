import {sha256SemanticFingerprint} from '../../core/identity.js'
import {deriveLiningProfile,type FirstLightingLiningChoice} from '../current-design/assemblies/first-lighting-lining.js'
import type {deriveStudyLightingCircuit,StudyCircuitDesign} from '../current-design/assemblies/study-lighting-circuit.js'

type Circuit=Pick<ReturnType<typeof deriveStudyLightingCircuit>,'feeders'|'sourceBinding'|'sourceBox'>
type Components=Pick<StudyCircuitDesign,'bendRadiusMm'|'gland'|'installation'|'lighting'|'socket'>

const invalidSource = () => new TypeError('IAS_STUDY_SEGMENT_CURRENT_SECTION_REQUIRED')
const isPoint = (point:readonly number[]):point is readonly [number, number, number] =>
 point.length === 3 && point.every(Number.isFinite)

function crossingTangencies(
 vertices:readonly (readonly number[])[],
 axisX:number, axisZ:number, studyFace:number, northFace:number, bendRadiusMm:number,
) {
 const [traversal, duplicate] = vertices.flatMap((north, index) => {
  const room = vertices[index + 1]
  const before = vertices[index - 1]
  const after = vertices[index + 2]
  if (!room || !before || !after || !isPoint(north) || !isPoint(room) || !isPoint(before) || !isPoint(after)) return []
  const [northX, northY, northZ] = north
  const [roomX, roomY, roomZ] = room
  if (northX !== axisX || roomX !== axisX || northZ !== axisZ || roomZ !== axisZ ||
   northY < northFace || roomY > studyFace) return []
  // The adjoining turns must be in plan and have room for their tangencies on the modelled line.
  if (before[1] !== northY || before[2] !== axisZ || after[1] !== roomY || after[2] !== axisZ ||
   Math.abs(before[0] - axisX) < bendRadiusMm || Math.abs(after[0] - axisX) < bendRadiusMm ||
   northY - roomY <= 2 * bendRadiusMm) return []
  return [{northTangentYMm:northY - bendRadiusMm, studyTangentYMm:roomY + bendRadiusMm}]
 })
 if (!traversal || duplicate) throw invalidSource()
 return traversal
}

/** Necessary bounds at the Study north lining, from the live lighting model.
 * The axis intervals describe installed cable, never an accessible void.
 */
export function checkStudyLightingSegment(circuit:Circuit, components:Components, bellmouth:FirstLightingLiningChoice) {
 const {installation, bendRadiusMm, gland, lighting, socket} = components
 const [feed, duplicateFeed] = circuit.feeders.filter(feeder => feeder.way === lighting.way)
 const [socketFeed, duplicateSocket] = circuit.feeders.filter(feeder => feeder.way === socket.way)
 const [wall, duplicateWall] = circuit.sourceBinding.wallPlan.filter(candidate => candidate.id === bellmouth.wallId)
 if (!feed || duplicateFeed || !socketFeed || duplicateSocket || socketFeed === feed || !wall || duplicateWall) throw invalidSource()

 const [crossing, duplicateCrossing] = feed.wallCrossings.filter(candidate => candidate.wallId === wall.id)
 const [socketCrossing, duplicateSocketCrossing] = socketFeed.wallCrossings.filter(candidate => candidate.wallId === wall.id)
 if (!crossing || duplicateCrossing || !socketCrossing || duplicateSocketCrossing || !feed.verticesMm.every(isPoint) ||
  !isPoint(crossing.centreMm) || !isPoint(socketCrossing.centreMm) ||
  crossing.centreMm[1] !== wall.a[1] || socketCrossing.centreMm[1] !== wall.a[1]) throw invalidSource()

 const positiveInputs = [
  bendRadiusMm, feed.cable.diameterMm, gland.potDiameterMm,
  installation.capOuterMm, installation.capLengthMm, installation.mouthClearMm,
 ]
 const radialAllowances = [installation.guideEccentricityMm, installation.guideRadialClearanceMm] as const
 if (!positiveInputs.every(value => Number.isFinite(value) && value > 0) ||
  !radialAllowances.every(value => Number.isFinite(value) && value >= 0)) {
  throw new TypeError('IAS_STUDY_SEGMENT_COMPONENT_DOMAIN')
 }

 const profile = deriveLiningProfile(feed, wall, installation, bellmouth)
 const {finishedFaces} = wall as typeof wall & {finishedFaces?:readonly number[]}
 if (finishedFaces?.some((face, index) => face !== profile.fullWallYMm[index]) ||
  socketCrossing.coreNormalRangeMm.length !== 2 ||
  socketCrossing.coreNormalRangeMm.some((face, index) => face !== profile.coreYMm[index])) throw invalidSource()
 const [axisX, axisZ] = profile.axisXZMm
 const [studyFace, northFace] = profile.fullWallYMm
 const [socketAxisX,,socketAxisZ] = socketCrossing.centreMm
 const {northTangentYMm, studyTangentYMm} = crossingTangencies(feed.verticesMm, axisX, axisZ, studyFace, northFace, bendRadiusMm)
 const socketTangencies = crossingTangencies(socketFeed.verticesMm, socketAxisX, socketAxisZ, studyFace, northFace, bendRadiusMm)
 const northStraightAxisMm = northTangentYMm - northFace
 const studyStraightAxisMm = studyFace - studyTangentYMm
 const allowanceMm = radialAllowances[0] + radialAllowances[1]
 const sleeveClearMm = installation.sleeveOuterMm - 2 * installation.sleeveWallMm
 const straightClearMm = Math.min(installation.mouthClearMm, sleeveClearMm)
 const bellmouthClearMm = 2 * Math.min(...profile.pieces.flatMap(piece => piece.clearRadiusMm))
 const passage = (diameterMm:number, clearMm:number) => {
  const nominalReserveMm = (clearMm - diameterMm) / 2
  return {diameterMm, clearMm, nominalReserveMm, reserveWithAllowancesMm:nominalReserveMm - allowanceMm}
 }
 const bare = passage(feed.cable.diameterMm, straightClearMm)
 const cappedDiameterMm = Math.max(feed.cable.diameterMm, installation.capOuterMm)
 const capped = passage(cappedDiameterMm, straightClearMm)
 const shapedCapped = passage(cappedDiameterMm, bellmouthClearMm)
 const currentPot = passage(gland.potDiameterMm, straightClearMm)
 const permanentPot = passage(gland.potDiameterMm, bellmouthClearMm)
 const nominalPotFitsRoomMouth = gland.potDiameterMm <= bellmouth.roomMouthClearDiameterMm

 const tubeBendDepthMm = Math.max(0, -studyStraightAxisMm)
 const tubeInsideRadiusMm = bendRadiusMm - feed.cable.diameterMm / 2
 if (tubeBendDepthMm >= tubeInsideRadiusMm) throw invalidSource()
 const tubeEdgeAtStudyFaceMm = bendRadiusMm - Math.sqrt(tubeInsideRadiusMm ** 2 - tubeBendDepthMm ** 2)
 const straightMouthBendReserveMm = straightClearMm / 2 - tubeEdgeAtStudyFaceMm - allowanceMm
 const fullCappedAxialComparisonMm = northFace - studyFace + installation.capLengthMm

 const section = {
  way:feed.way, wallId:wall.id, axisXZMm:profile.axisXZMm,
  finishedFacesYMm:profile.fullWallYMm, coreFacesYMm:profile.coreYMm, coreBoreDiameterMm:profile.coreBoreDiameterMm,
  sourceInterfaceMm:feed.sourceInterfaceMm, studySideEntryMm:feed.entryMm, studySourceBoxMm:circuit.sourceBox.boxMm,
  socketAxisXZMm:[socketAxisX, socketAxisZ], socketTangencies,
  northTangentYMm, studyTangentYMm, northStraightAxisMm, studyStraightAxisMm,
  sleeveClearMm, straightMouthClearMm:installation.mouthClearMm, shapedRoomMouthClearMm:bellmouth.roomMouthClearDiameterMm,
  shapedFarMouthClearMm:bellmouth.farMouthClearDiameterMm, shapedThroatClearMm:bellmouthClearMm,
 }
 const existingFeed = {
  bare, currentPot, permanentPot, nominalPotFitsRoomMouth, tubeBendDepthMm, tubeEdgeAtStudyFaceMm, straightMouthBendReserveMm,
  intactPassageRejected:currentPot.reserveWithAllowancesMm < 0,
  shapedIntactPassageRejected:permanentPot.reserveWithAllowancesMm < 0,
  reverseWithdrawalProved:false,
 }
 const northHandoff = {
  fullCappedAxialComparisonMm,
  comparisonEndYMm:northFace + fullCappedAxialComparisonMm,
  reserveBeforeWorkingSpaceMm:northStraightAxisMm - fullCappedAxialComparisonMm,
  fitsOnExistingAxis:northStraightAxisMm >= fullCappedAxialComparisonMm,
  twoEndedInterface:null, releaseAccess:null, receivingSupport:null, completeGeometricSequence:false,
 }
 const independentSegment = {
  direction:'toward-study' as const,
  cappedAxialPassage:capped,
  shapedCappedAxialPassage:shapedCapped,
  passesNecessaryMouthScreen:capped.reserveWithAllowancesMm >= 0,
  // Marker for the same full capped comparison projected into the room, with no reserve for working space.
  comparisonEndYMm:studyFace - fullCappedAxialComparisonMm,
  studyStraightAxisMm,
  twoEndedInterface:null, releaseAccess:null, receivingSupport:null, completeGeometricSequence:false,
 }
 return {
  schema:'ias-study-lighting-segment/1' as const,
  designDigest:sha256SemanticFingerprint({
   section, bendRadiusMm, allowanceMm, bare, capped, shapedCapped, currentPot, permanentPot, fullCappedAxialComparisonMm,
  }),
  section, existingFeed, northHandoff, independentSegment,
  qualifications:{completeReplacement:false, physicalHandling:false, fireAndSeals:false, electrical:false, wholeRoute:false, installation:false},
 }
}
