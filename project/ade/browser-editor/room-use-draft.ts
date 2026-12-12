import { admitRoomUseIntent, type RoomUseIntent } from '../../../compiler/reference-house/room-use/intent.js'

// Keep one lock/storage key across versions so an upgrade cannot fork a legacy draft.
export const roomUseStorageKey = 'ovid-room-use-draft/1'
const checkpointSchema = 'ade-room-use-checkpoint/2'
const checkpointIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export type RoomUseDraftAction =
  | { readonly kind: 'keep'; readonly intent: RoomUseIntent }
  | { readonly kind: 'undo' | 'redo' | 'reset' }

export interface RoomUseDraftView {
  readonly intent: RoomUseIntent | null
  readonly canUndo: boolean
  readonly canRedo: boolean
  readonly canReset: boolean
}

interface History {
  readonly timeline: readonly (RoomUseIntent | null)[]
  readonly cursor: number
}

function parseDraft(raw: string): unknown {
  let parsed: unknown
  let fields = 0
  try {
    parsed = JSON.parse(raw, (_key, value) => {
      if (value && typeof value === 'object' && !Array.isArray(value)) fields += Object.keys(value).length
      return value
    })
  } catch {
    throw new TypeError('The room-use draft contains invalid JSON.')
  }
  // After syntax validation, count every object key in the original string.
  // JSON.parse collapses duplicate keys, including differently escaped spellings.
  for (const [, colon] of raw.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?/g)) {
    if (colon) fields--
  }
  if (fields !== 0) throw new TypeError('The room-use draft contains duplicate fields.')
  return parsed
}

// Files contain only the reviewed use. Local history never travels with a file.
export function readRoomUseDraft(raw: string, sourceRevision: string): RoomUseIntent {
  return admitRoomUseIntent(parseDraft(raw), sourceRevision)
}

export function writeRoomUseDraft(intent: RoomUseIntent, sourceRevision: string): string {
  return JSON.stringify(admitRoomUseIntent(intent, sourceRevision))
}

function readHistory(raw: string | null, sourceRevision: string): History {
  // Empty checkpoints have no intent through which to validate the supplied revision.
  if (typeof sourceRevision !== 'string' || !/^[a-f0-9]{64}$/.test(sourceRevision)) {
    throw new TypeError('Room-use source revision is stale or invalid.')
  }
  if (raw === null) return { timeline: [null], cursor: 0 }

  const parsed = parseDraft(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new TypeError('Invalid kept room-use checkpoint.')
  const checkpoint = parsed as Record<string, unknown>
  if (typeof checkpoint.checkpointId !== 'string' || !checkpointIdPattern.test(checkpoint.checkpointId)) {
    throw new TypeError('Invalid kept room-use checkpoint.')
  }
  if (checkpoint.schema === 'ade-room-use-checkpoint/1' && Object.keys(checkpoint).length === 3) {
    // The legacy draft records no earlier state. Migrate only on the next successful write.
    return { timeline: [admitRoomUseIntent(checkpoint.intent, sourceRevision)], cursor: 0 }
  }
  const { timeline, cursor } = checkpoint
  if (checkpoint.schema !== checkpointSchema || Object.keys(checkpoint).length !== 5
    || checkpoint.sourceRevision !== sourceRevision || !Array.isArray(timeline)
    || typeof cursor !== 'number' || !Number.isInteger(cursor) || cursor < 0 || cursor >= timeline.length) {
    throw new TypeError('Invalid or stale room-use history.')
  }
  // Validate both sides of the cursor before exposing any intent, including on a branch.
  const intents = timeline.map((item, i) => i === 0 && item === null ? null : admitRoomUseIntent(item, sourceRevision))
  if (intents.some((intent, i) => i > 0 && intent?.use === intents[i - 1]?.use)) {
    throw new TypeError('Room-use history contains an empty change.')
  }
  return { timeline: intents, cursor }
}

function view({ timeline, cursor }: History): RoomUseDraftView {
  const intent = timeline[cursor]
  const canRedo = cursor + 1 < timeline.length
  return { intent, canUndo: cursor > 0, canRedo, canReset: intent !== null || canRedo }
}

export function readRoomUseCheckpoint(raw: string | null, sourceRevision: string): RoomUseDraftView {
  return view(readHistory(raw, sourceRevision))
}

function advance(raw: string | null, action: RoomUseDraftAction, sourceRevision: string): History {
  // Only an explicit Reset can discard unreadable or old-source storage.
  if (action.kind === 'reset') return readHistory(null, sourceRevision)
  const { timeline, cursor } = readHistory(raw, sourceRevision)
  switch (action.kind) {
    case 'keep': {
      const intent = admitRoomUseIntent(action.intent, sourceRevision)
      if (intent.use === timeline[cursor]?.use) throw new TypeError('That room use is already kept.')
      return { timeline: [...timeline.slice(0, cursor + 1), intent], cursor: cursor + 1 }
    }
    case 'undo':
      if (cursor > 0) return { timeline, cursor: cursor - 1 }
      break
    case 'redo':
      if (cursor + 1 < timeline.length) return { timeline, cursor: cursor + 1 }
      break
  }
  throw new TypeError('That room-use history action is unavailable.')
}

/** Call inside the room-use Web Lock after checking the active review or explicit Reset. */
export function persistRoomUseCheckpoint(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  expectedRaw: string | null,
  action: RoomUseDraftAction,
  sourceRevision: string,
): { raw: string; view: RoomUseDraftView } {
  const current = storage.getItem(roomUseStorageKey)
  if (current !== expectedRaw) throw new Error('The kept room-use draft changed. Restore it before saving.')
  const history = advance(current, action, sourceRevision)
  // Keep a unique marker even when Reset or Undo returns to the accepted Study.
  const raw = JSON.stringify({ schema: checkpointSchema, checkpointId: crypto.randomUUID(), sourceRevision, ...history })
  storage.setItem(roomUseStorageKey, raw)
  return { raw, view: view(history) }
}
