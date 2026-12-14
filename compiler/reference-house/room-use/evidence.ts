import type { prepareRoomUseComparison } from './comparison.js'
import { admitRoomUseIntent } from './intent.js'

export type RoomUseEvidenceBasis = Awaited<ReturnType<typeof prepareRoomUseComparison>>
export type RoomUseEvidence = ReturnType<typeof compileRoomUseEvidence>
type Stage = 'studyRoomKit' | 'studyLighting' | 'studyLightingLining' | 'occupiedServices'

/** Only the trusted native build supplies the basis. Portable drafts supply intent alone. */
export function compileRoomUseEvidence(basis: RoomUseEvidenceBasis, input: unknown) {
  const intent = admitRoomUseIntent(input, basis.sourceRevision)
  const changed = intent.use === 'dry-reading-room'
  const { studyRoomKit: kit, studyLighting: lights, studyLightingLining: lining, occupiedServices: services } = basis
  const row = (id: Stage, label: string, baseline: string, withdrawal: string) => changed
    ? { id, label, state: 'withdrawn' as const, reason: withdrawal }
    : { id, label, state: 'comparison-only' as const, reason: baseline, comparisonDigest: basis[id].digest,
        nativeState: id === 'occupiedServices' ? services.nominalApplicability : basis[id].state }
  const rows = [
    row('studyRoomKit', 'Room kit',
      `The furnished Study comparison has ${kit.movingFaces} moving wall faces. It assumes the desk and chair.`,
      'The desk, chair and access sequence no longer apply. Furniture fit and panel removal need a new layout.'),
    row('studyLighting', 'Lighting',
      `${lights.arrangements.length} layouts assume a desk task. Light levels are unmeasured.`,
      'The desk task and lamp positions no longer apply. Reading positions and light levels need review.'),
    row('studyLightingLining', 'Lighting access',
      `The straight cable entry fails ${lining.failedStraightPhases} of ${lining.totalStraightPhases} checks. The alternative remains unadopted.`,
      'Cable entry and access depend on the previous lighting layout. Check them again once fittings are chosen.'),
    row('occupiedServices', 'Occupied services',
      `The occupied model includes emitter ${services.emitters.join(', ')}. Its stair differs from this plan.`,
      'The Study service schedule cannot establish heat, air or electrical provision for reading. No services were moved.'),
  ]
  return {
    method: basis.method, intent, rows,
    diagnostics: changed ? rows.map(item => ({
      code: 'STUDY_USE_EVIDENCE_WITHDRAWN', severity: 'warning' as const, objectId: intent.roomId,
      field: 'use', affectedOutput: item.id, message: item.reason,
    })) : [],
  }
}

/** Never accept an old or relabelled Study receipt just because the plan geometry matches. */
export function isCurrentRoomUseEvidence(basis: RoomUseEvidenceBasis, input: unknown, review: unknown): boolean {
  try {
    return JSON.stringify(compileRoomUseEvidence(basis, input)) === JSON.stringify(review)
  } catch {
    return false
  }
}
