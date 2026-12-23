import { admitRoomUseIntent } from '../../../compiler/reference-house/room-use/intent.js'
import { persistRoomUseCheckpoint, roomUseStorageKey, type RoomUseDraftAction } from './room-use-draft.js'

type Checkpoint = ReturnType<typeof persistRoomUseCheckpoint>
type ExclusiveRequest = (key: string, run: () => Checkpoint) => Promise<Checkpoint>

export async function persistLockedRoomUseDraft(
  requestExclusive: ExclusiveRequest,
  storage: Parameters<typeof persistRoomUseCheckpoint>[0],
  expectedRaw: string | null,
  action: RoomUseDraftAction,
  sourceRevision: string,
  isReviewCurrent: () => boolean,
): Promise<Checkpoint> {
  // Snapshot the reviewed operation before the first opportunity for a caller to mutate it.
  const kind = action.kind
  let reviewed: RoomUseDraftAction
  switch (kind) {
    case 'keep':
      reviewed = { kind, intent: admitRoomUseIntent(action.intent, sourceRevision) }
      break
    case 'undo':
    case 'redo':
    case 'reset':
      reviewed = { kind }
      break
    default:
      throw new TypeError('Unknown room-use draft action.')
  }

  return requestExclusive(roomUseStorageKey, () => {
    if (!isReviewCurrent()) throw new Error('The room use or checkpoint changed while waiting to save.')
    return persistRoomUseCheckpoint(storage, expectedRaw, reviewed, sourceRevision)
  })
}
