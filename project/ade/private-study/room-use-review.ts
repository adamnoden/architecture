import { compileRoomUseEvidence, type RoomUseEvidenceBasis } from '../../../compiler/reference-house/room-use/evidence.js'
import { compileRoomUseSchedule } from '../../../compiler/reference-house/room-use/intent.js'

export function reviewRoomUse(basis: RoomUseEvidenceBasis, intent: unknown) {
  const schedule = compileRoomUseSchedule(basis, intent)
  return { intent: schedule.intent, schedule, evidence: compileRoomUseEvidence(basis, schedule.intent) }
}

export interface RoomUseRequest {
  readonly requestId: string
  readonly roomUse: { readonly basis: RoomUseEvidenceBasis; readonly intent: unknown }
}

export type RoomUseResponse = { readonly requestId: string } & (
  { readonly review: ReturnType<typeof reviewRoomUse> } | { readonly error: string }
)
