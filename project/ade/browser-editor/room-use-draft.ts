import { admitRoomUseIntent, type RoomUseIntent } from '../../../compiler/reference-house/room-use/intent.js'

export const roomUseStorageKey = 'ovid-room-use-draft/1'
const checkpointSchema = 'ade-room-use-checkpoint/1'
const checkpointIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

function parseDraft(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    throw new TypeError('The room-use draft contains invalid JSON.')
  }
}

export function readRoomUseDraft(raw: string, sourceRevision: string): RoomUseIntent {
  return admitRoomUseIntent(parseDraft(raw), sourceRevision)
}

export function writeRoomUseDraft(intent: RoomUseIntent, sourceRevision: string): string {
  return JSON.stringify(admitRoomUseIntent(intent, sourceRevision))
}

export function restoreRoomUseDraft(raw: string, sourceRevision: string): RoomUseIntent {
  const draft = parseDraft(raw)
  if (draft === null || typeof draft !== 'object' || Array.isArray(draft)) {
    throw new TypeError('Invalid kept room-use checkpoint.')
  }
  const checkpoint = draft as Record<string, unknown>
  if (Object.keys(checkpoint).length !== 3 || checkpoint.schema !== checkpointSchema
    || typeof checkpoint.checkpointId !== 'string' || !checkpointIdPattern.test(checkpoint.checkpointId)
    || !Object.hasOwn(checkpoint, 'intent')) {
    throw new TypeError('Invalid kept room-use checkpoint.')
  }
  return admitRoomUseIntent(checkpoint.intent, sourceRevision)
}

/** Call inside the room-use Web Lock after verifying the active review. */
export function keepRoomUseDraft(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  expectedRaw: string | null,
  intent: RoomUseIntent,
  sourceRevision: string,
): string {
  const currentRaw = storage.getItem(roomUseStorageKey)
  if (currentRaw !== expectedRaw) throw new Error('The kept room-use draft changed. Reload it before saving.')
  if (currentRaw !== null) restoreRoomUseDraft(currentRaw, sourceRevision)

  // Give every write its own checkpoint even when the intent returns to a prior value.
  const raw = JSON.stringify({
    schema: checkpointSchema,
    checkpointId: crypto.randomUUID(),
    intent: admitRoomUseIntent(intent, sourceRevision),
  })
  storage.setItem(roomUseStorageKey, raw)
  return raw
}
