import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint as digest } from '../../core/identity.js'
import { prepareCurrentDesignCompile } from '../current-design/compile.js'
import { readEngineeringDocumentIdentity } from '../current-design/engineering-document.js'
import { readEngineeringEditDocument } from '../current-design/engineering-edit.js'
import { requireGeorgianDesignBasis } from '../current-design/georgian-source.js'
import { roomUseReservations, studyRoomId } from './intent.js'

/**
 * Native build adapter. The nominal plan locates the room. Occupied service and
 * furnished Study studies are separate comparisons, never nominal coordinates.
 * Replay the saved distributed-floor case (not the default room-kit geometry).
 */
export async function prepareRoomUseComparison(design: unknown) {
  const nominal = requireGeorgianDesignBasis(design)
  const compiler = prepareCurrentDesignCompile(nominal)
  const path = new URL('../../../project/ccr/studies/working-house-comparison.json', import.meta.url)
  const saved = readEngineeringEditDocument(JSON.parse(readFileSync(path, 'utf8')))
  const identity = readEngineeringDocumentIdentity(saved)
  const { studyRoomKit, studyLighting, distributedFloor } = saved.stages
  if (identity.planDigest !== compiler.source.planDigest || !studyRoomKit || !studyLighting || !distributedFloor) {
    throw new Error('Room use requires the current Study kit, lighting and floor on the admitted plan')
  }

  // The saved case does not select a lining. Compare the explicit native
  // reference below, never silently substitute it for a later authored choice.
  if (Object.hasOwn(saved.stages, 'studyLightingLining')) {
    throw new Error('Reconcile the new saved lighting lining before using the reference comparison')
  }
  const services = await compiler.occupiedServices()
  const schedule: { proposal: string; heatBodies: { room: string; id: string }[] } = JSON.parse(services.schedule)
  const emitters = schedule.heatBodies.filter(item => item.room === 'study').map(item => item.id)
  const kit = await compiler.studyRoomKit({ schema: 'ias-study-room-kit-case/1', units: 'mm', ...studyRoomKit }, distributedFloor)
  const lightingInput = { schema: 'ias-study-lighting-case/1', units: 'mm', ...studyLighting }
  const { lighting } = await compiler.studyLighting(lightingInput, kit)
  const lining = await compiler.studyLightingLining(await compiler.readStudyLightingLiningCase(), lightingInput, kit)

  if (kit.kit.source.roomId !== studyRoomId || kit.kit.source.occupiedHouse !== schedule.proposal ||
      kit.kit.source.bindingDigest !== services.bindingDigest || !emitters.length ||
      lighting.source.roomKitCaseDigest !== kit.kit.caseDigest || lighting.source.occupiedBindingDigest !== services.bindingDigest ||
      lining.source.planDigest !== identity.planDigest || lining.source.lightingInputDigest !== digest(lightingInput)) {
    throw new Error('Inconsistent Study room, occupied services or lighting sources')
  }
  const basis = {
    method: 'study-use-applicability/1' as const,
    acceptedPlanDigest: identity.planDigest,
    reservations: roomUseReservations(nominal),
    sourceBindingsDigest: identity.sourceBindingsDigest,
    documentDigest: identity.digest,
    studyRoomKit: { digest: kit.kit.caseDigest, state: kit.roomAssembly.state,
      movingFaces: kit.roomAssembly.schedule.movingFaceCount, occupiedIds: kit.kit.occupied.map(([id]) => id) },
    studyLighting: { digest: lighting.caseDigest, state: lighting.status, arrangements: lighting.arrangements.map(item => item.id) },
    studyLightingLining: { digest: digest(lining), state: lining.status, failedStraightPhases: lining.originalStraightControl.failedPhases,
      totalStraightPhases: lining.originalStraightControl.phaseCount },
    occupiedServices: { digest: digest(schedule), bindingDigest: services.bindingDigest, id: schedule.proposal, emitters,
      nominalApplicability: services.applicability.nominalPlanApplicability.state },
  }
  return { ...basis, sourceRevision: digest(basis) }
}
