import {sha256SemanticFingerprint} from '../../core/identity.js'
import {checkStudyLightingSegment} from './study-lighting-segment.js'

/** An explicitly proposed release datum, not an installed part or a hardware selection. */
export interface StudyLightingOccupiedBay {
 readonly schema:'ias-study-lighting-occupied-bay/1'
 readonly units:'mm'
 readonly id:string
 readonly proposedReleaseYMm:number
 /** Complete fitted socket/backshell projection from the retained Study finish. */
 readonly fittedSocketRoomwardProjectionMm:number|null
}
export function admitStudyLightingOccupiedBay(input:unknown):StudyLightingOccupiedBay {
 const x=input as Record<string,unknown>|null
 const keys=['schema','units','id','proposedReleaseYMm','fittedSocketRoomwardProjectionMm']
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||!keys.every(k=>Object.hasOwn(x,k))||
  x.schema!=='ias-study-lighting-occupied-bay/1'||x.units!=='mm'||typeof x.id!=='string'||!x.id.trim()||
  typeof x.proposedReleaseYMm!=='number'||!Number.isFinite(x.proposedReleaseYMm)||
  !(x.fittedSocketRoomwardProjectionMm===null||(typeof x.fittedSocketRoomwardProjectionMm==='number'&&Number.isFinite(x.fittedSocketRoomwardProjectionMm)&&x.fittedSocketRoomwardProjectionMm>=0)))
  throw TypeError('IAS_STUDY_OCCUPIED_BAY_INPUT_REQUIRED')
 return {...x} as unknown as StudyLightingOccupiedBay
}

const method='ias-study-lighting-occupied-bay/1' as const
/** Held physical investigation. Missing geometry cannot become a zero envelope.
 * This function deliberately has no affirmative replacement path: a projection
 * measurement alone cannot supply the absent tools, interfaces or support motion.
 */
export function checkStudyLightingOccupiedBay(
 circuit:Parameters<typeof checkStudyLightingSegment>[0],
 components:Parameters<typeof checkStudyLightingSegment>[1],
 bellmouth:Parameters<typeof checkStudyLightingSegment>[2],
 input:unknown,
) {
 const candidate=admitStudyLightingOccupiedBay(input)
 const comparison=checkStudyLightingSegment(circuit,components,bellmouth)
 const section=comparison.section
 const studyFace=section.finishedFacesYMm[0]
 const projection=candidate.fittedSocketRoomwardProjectionMm
 const fittedSocketLeadingYMm=projection===null?null:studyFace-projection
 const releaseStandOffMm=studyFace-candidate.proposedReleaseYMm
 const maximumWholeMovingDiameterMm=Math.min(section.straightMouthClearMm,section.sleeveClearMm)-2*(components.installation.guideEccentricityMm+components.installation.guideRadialClearanceMm)
 const bounds={
  maximumWholeMovingDiameterMm,releaseStandOffMm,
  fittedSocketRoomwardProjectionMm:projection,fittedSocketLeadingYMm,
  axialOrderingOnlyMm:fittedSocketLeadingYMm===null?null:fittedSocketLeadingYMm-candidate.proposedReleaseYMm,
  scope:'Axial ordering only. Neither sign establishes three-dimensional tool or moving-body clearance at the adjacent socket axis.',
 }
 const diagnostics=[
  ...(projection===null?['FITTED_SOCKET_ROOMWARD_PROJECTION_REQUIRED']:[]),
  'FITTED_SOCKET_COMPLETE_ENVELOPE_REQUIRED',
  'RELEASE_TOOL_SWEEP_REQUIRED',
  'WHOLE_PROTECTED_MOVING_ASSEMBLY_REQUIRED',
  'TWO_ACCESSIBLE_END_INTERFACES_REQUIRED',
  'CONTINUOUS_CAPTURE_AND_FIRST_REST_REQUIRED',
  'REVERSE_PATH_AND_CLOSURE_TOOL_SWEEP_REQUIRED',
  'SHORT_SEGMENT_CHANGES_CONTINUOUS_FEED_TOPOLOGY',
  ...(releaseStandOffMm<=0?['PROPOSED_RELEASE_NOT_ROOMWARD_OF_FINISH']:[]),
 ]
 const sequence=[
  {stage:'release',supportState:'not-proved',requirement:'Capture the moving segment and independently support both retained tails before disconnect or release.'},
  {stage:'withdraw',supportState:'not-proved',requirement:'Overlap installed restraint and receiver capture throughout the complete protected-body withdrawal.'},
  {stage:'receive',supportState:'not-proved',requirement:'Retain the last installed restraint until the complete body is positively captured at the first useful rest.'},
  {stage:'replace',supportState:'not-proved',requirement:'Reverse the same supported path with the replacement complete body and both retained tails accounted for.'},
  {stage:'reinstate',supportState:'not-proved',requirement:'Seat and secure both ends before removing temporary support; retain tool access with the receiver present.'},
 ] as const
 return {
  schema:method,method,candidate,section,bounds,
  designDigest:sha256SemanticFingerprint({method,circuit,components,bellmouth,candidate}),
  status:'held-missing-occupied-assembly' as const,
  missingDimension:projection===null?'fittedSocketRoomwardProjectionMm':null,
  diagnostics,sequence,
  // These are unknown, not an observed zero or a count of physical incidents.
  minimumSignedClearanceMm:null,unsupportedStateCount:null,
  permanentLiningStays:true,completeReplacement:false,
  reversePathProved:false,
  unchanged:{existingFeed:comparison.existingFeed,northHandoff:comparison.northHandoff},
  scope:'Source-bound physical comparison. The diameter bound is a screen, not selected hardware. No supported operation or installed short segment is admitted.',
 }
}

/** Evidence belongs to its controlling geometry; even a held result cannot be
 * presented as current after a relevant edit. Unchanged premises retain the hold.
 */
export function studyLightingOccupiedBayEvidence(
 prior:Pick<ReturnType<typeof checkStudyLightingOccupiedBay>,'schema'|'method'|'designDigest'>,
 current:ReturnType<typeof checkStudyLightingOccupiedBay>,
) {
 return prior.schema===current.schema&&prior.method===current.method&&prior.designDigest===current.designDigest
  ? {state:'retained-held-comparison' as const,completeReplacement:false}
  : {state:'withdrawn-for-input-change' as const,completeReplacement:false}
}
