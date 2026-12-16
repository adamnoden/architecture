import { persistRoomUseCheckpoint, roomUseStorageKey, type RoomUseDraftAction } from './room-use-draft.js'

type Checkpoint = ReturnType<typeof persistRoomUseCheckpoint>
type ExclusiveRequest = (key: string, run: () => Checkpoint) => Promise<Checkpoint>

export function persistLockedRoomUseDraft(
  requestExclusive: ExclusiveRequest,
  storage: Parameters<typeof persistRoomUseCheckpoint>[0],
  expectedRaw: string | null,
  action: RoomUseDraftAction,
  sourceRevision: string,
  isReviewCurrent: () => boolean,
): Promise<Checkpoint> {
  return requestExclusive(roomUseStorageKey, () => {
    if (!isReviewCurrent()) throw new Error('The room use or checkpoint changed while waiting to save.')
    return persistRoomUseCheckpoint(storage, expectedRaw, action, sourceRevision)
  })
}
