import {
  applyJoinedWallDesignEdit, beginDesignEdit, editBase, loadDesignDraft, replayDesignEdit, saveDesignDraft,
  type EditBase, type EditConsumer, type EditorState, type JoinedWallOperation,
} from '../../../compiler/reference-house/current-design/edit.js'
import { admitDesignSnapshot, type DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'

/** PRIVATE PROPOSED successor only. No admission to the ordinary/public editor. */
const draftSchema = 'ade-joined-wall-draft/1'
const checkpointSchema = 'ade-joined-wall-checkpoint/1'
export const JOINED_WALL_STORAGE_KEY = 'ovid-joined-wall-draft/1'
const candidatePattern = /^SPECIMEN-ADE-JOINED-WALL-[A-Za-z0-9_-]+$/
const checkpointIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
// A portable history is replayed in memory; refuse an unbounded imported log.
export const JOINED_WALL_MAX_HISTORY = 256
const sourceRevisionPattern = /^[a-f0-9]{64}$/

// The registered #1868 dependencies, not a second geometry engine or discipline binding.
export const JOINED_WALL_CONSUMERS = [
  { id: 'joined-plan', kind: 'view', dependsOn: [{ objectId: 'GROUND/cloak-south', field: 'from' }, { objectId: 'GROUND/cloak-south', field: 'to' }, { objectId: 'GROUND/cloak-west', field: 'from' }, { objectId: 'GROUND/study-east', field: 'to' }, { objectId: 'GROUND/cloak-east', field: 'from' }, { objectId: 'GROUND/G-STUDY', field: 'boxes' }, { objectId: 'GROUND/G-CLOAK', field: 'boxes' }] },
  { id: 'cloak-opening-host-view', kind: 'view', dependsOn: [{ objectId: 'GROUND/cloak-east', field: 'from' }, { objectId: 'GROUND/cloak-east', field: 'to' }, { objectId: 'GROUND/cloak-door', field: 'centreMm' }, { objectId: 'GROUND/cloak-door', field: 'widthMm' }] },
  { id: 'study-fitted', kind: 'evidence', dependsOn: [{ objectId: 'GROUND/G-STUDY', field: 'boxes' }, { objectId: 'GROUND/study-east', field: 'to' }, { objectId: 'GROUND/cloak-west', field: 'from' }] },
  { id: 'cloak-installation-evidence', kind: 'evidence', dependsOn: [{ objectId: 'GROUND/G-CLOAK', field: 'boxes' }, { objectId: 'GROUND/cloak-west', field: 'from' }, { objectId: 'GROUND/cloak-east', field: 'from' }] },
  { id: 'unrelated-upper', kind: 'view', dependsOn: [{ objectId: 'FIRST/U-BED2', field: 'boxes' }] },
] satisfies readonly EditConsumer[]

export interface JoinedWallBasis {
  readonly sourceRevision: string
  readonly sourceDesignJson: string
  readonly initialY: number
}

export interface JoinedWallDraft {
  readonly basis: JoinedWallBasis
  readonly editor: EditorState
  /** Coordinates are authored requests, not saved/claimed computed geometry. */
  readonly timeline: readonly number[]
  readonly cursor: number
}

type EngineResult = ReturnType<typeof applyJoinedWallDesignEdit>
type Applied = Extract<EngineResult, { status: 'applied' }>
type Rejected = Extract<EngineResult, { status: 'rejected' }>
export type JoinedWallDraftResult =
  | { readonly status: 'applied'; readonly draft: JoinedWallDraft; readonly effects: Applied['effects'] }
  | { readonly status: 'rejected'; readonly draft: JoinedWallDraft; readonly diagnostic: Rejected['diagnostic'] }

function exactRecord(input: unknown, keys: readonly string[]): input is Record<string, unknown> {
  return input !== null && typeof input === 'object' && Object.getPrototypeOf(input) === Object.prototype
    && Object.keys(input).length === keys.length && keys.every(key => Object.hasOwn(input, key))
}

function parseStrict(raw: string, label: string): unknown {
  let parsed: unknown
  let fields = 0
  try {
    parsed = JSON.parse(raw, (_key, value) => {
      if (value && typeof value === 'object' && !Array.isArray(value)) fields += Object.keys(value).length
      return value
    })
  } catch {
    throw new TypeError(`${label} contains invalid JSON.`)
  }
  // Like the existing room-use contract: reject JSON.parse's silently collapsed
  // duplicate field names, including escaped spellings, before reconstruction.
  for (const [, colon] of raw.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?/g)) {
    if (colon) fields--
  }
  if (fields !== 0) throw new TypeError(`${label} contains duplicate fields.`)
  return parsed
}

const validCoordinate = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && !Object.is(value, -0)
const validCandidate = (id: unknown): id is string => typeof id === 'string' && candidatePattern.test(id) && id !== 'SPECIMEN-ADE-JOINED-WALL-READONLY'
const newSessionId = () => `ade-joined-wall-${crypto.randomUUID()}`
const newCandidateId = () => `SPECIMEN-ADE-JOINED-WALL-${crypto.randomUUID()}`

function wallCoordinate(design: DesignSnapshot): number {
  const target = design.storeys.GROUND.partitions.find(wall => wall.id === 'GROUND/cloak-south')
  if (!target || target.from[1] !== target.to[1]) throw new TypeError('Missing registered GROUND/cloak-south horizontal wall.')
  return target.from[1]
}

function transaction(editor: EditorState, coordinateMm: number) {
  const operation = {
    kind: 'move-joined-wall', level: 'GROUND', wallId: 'GROUND/cloak-south', coordinateMm,
    incidentWallIds: ['GROUND/cloak-west', 'GROUND/study-east', 'GROUND/cloak-east'],
    adjacentRoomIds: ['GROUND/G-STUDY', 'GROUND/G-CLOAK'],
    basisDesignJson: JSON.stringify(editor.design),
  } satisfies JoinedWallOperation
  return { schema: 'current-design-edit/1', units: 'mm', base: editBase(editor), operations: [operation] } as const
}

/** Establish the exact admitted source, and ask the existing compiler to verify
 * the registered topology using a no-op. This is a basis, not public admission. */
export function createJoinedWallBasis(acceptedDesign: DesignSnapshot, sourceRevision: string): JoinedWallBasis {
  if (typeof sourceRevision !== 'string' || !sourceRevisionPattern.test(sourceRevision)) throw new TypeError('Invalid joined-wall source revision.')
  const design = admitDesignSnapshot(acceptedDesign)
  if (design.source.state !== 'accepted-basis') throw new TypeError('Joined-wall basis requires the accepted source.')
  const initialY = wallCoordinate(design)
  const probe = beginDesignEdit(design, 'ade-joined-wall-basis-probe', 'SPECIMEN-ADE-JOINED-WALL-BASIS-PROBE')
  const checked = applyJoinedWallDesignEdit(probe, transaction(probe, initialY), JOINED_WALL_CONSUMERS)
  if (checked.status === 'rejected') throw new TypeError(`Registered joined-wall basis refused: ${checked.diagnostic.code}: ${checked.diagnostic.message}`)
  if (checked.state !== probe) throw new Error('Joined-wall basis check unexpectedly changed the document.')
  return Object.freeze({ sourceRevision, sourceDesignJson: JSON.stringify(design), initialY })
}

export function createJoinedWallDraft(basis: JoinedWallBasis, sessionId = newSessionId(), candidateId = newCandidateId()): JoinedWallDraft {
  if (!validCandidate(candidateId)) throw new TypeError('Invalid private joined-wall candidate ID.')
  const editor = beginDesignEdit(JSON.parse(basis.sourceDesignJson), sessionId, candidateId)
  if (wallCoordinate(editor.design) !== basis.initialY) throw new TypeError('Joined-wall basis coordinate mismatch.')
  return { basis, editor, timeline: [basis.initialY], cursor: 0 }
}

export function joinedWallMoveRequest(draft: JoinedWallDraft, coordinateMm: number) {
  return transaction(draft.editor, coordinateMm)
}

/** Mutable intent never changes the current candidate until the engine admits
 * the exact registered source-bound transaction atomically. */
export function applyJoinedWallDraftTransaction(draft: JoinedWallDraft, input: unknown): JoinedWallDraftResult {
  const result = applyJoinedWallDesignEdit(draft.editor, input, JOINED_WALL_CONSUMERS)
  if (result.status === 'rejected') return { status: 'rejected', draft, diagnostic: result.diagnostic }
  if (result.state === draft.editor) return { status: 'applied', draft, effects: result.effects }
  if (draft.cursor >= JOINED_WALL_MAX_HISTORY) return { status: 'rejected', draft, diagnostic: {
    code: 'invalid-transaction', severity: 'error', message: 'Private joined-wall history limit reached (256 edits).',
    objectIds: [], base: editBase(draft.editor),
  } }
  return {
    status: 'applied', effects: result.effects,
    draft: {
      ...draft, editor: result.state,
      timeline: [...draft.timeline.slice(0, draft.cursor + 1), wallCoordinate(result.state.design)],
      cursor: draft.cursor + 1,
    },
  }
}

/** Undo/Redo act on actual compiler history, not a manufactured reversal. */
export function replayJoinedWallDraft(draft: JoinedWallDraft, base: EditBase, direction: 'undo' | 'redo'): JoinedWallDraftResult {
  if (!exactRecord(base, ['sessionId', 'revision']) || typeof base.sessionId !== 'string'
    || typeof base.revision !== 'number' || !Number.isSafeInteger(base.revision) || base.revision < 0
    || (direction !== 'undo' && direction !== 'redo')) {
    return { status: 'rejected', draft, diagnostic: {
      code: 'invalid-transaction', severity: 'error', message: 'Invalid joined-wall history request.',
      objectIds: [], base: editBase(draft.editor),
    } }
  }
  const result = replayDesignEdit(draft.editor, base, direction, JOINED_WALL_CONSUMERS)
  if (result.status === 'rejected') return { status: 'rejected', draft, diagnostic: result.diagnostic }
  return {
    status: 'applied', effects: result.effects,
    draft: { ...draft, editor: result.state, cursor: draft.cursor + (direction === 'undo' ? -1 : 1) },
  }
}

/** Portable envelope retains the real compiler-authored draft bytes and the
 * complete bounded-operation timeline, including the redo suffix. No results. */
export function serializeJoinedWallDraft(draft: JoinedWallDraft): string {
  return JSON.stringify({
    schema: draftSchema,
    sourceRevision: draft.basis.sourceRevision,
    sourceDesignJson: draft.basis.sourceDesignJson,
    candidateId: draft.editor.design.source.id,
    timeline: draft.timeline,
    cursor: draft.cursor,
    document: saveDesignDraft(draft.editor),
  })
}

/** Cold reconstruction on the admitted source, replaying even the redo suffix.
 * Never trust saved undo/redo records, current coordinates, or arbitrary valid
 * candidate geometry. Restore starts a distinct edit session; history survives. */
export function restoreJoinedWallDraft(raw: string, basis: JoinedWallBasis, sessionId = newSessionId()): JoinedWallDraft {
  const parsed = parseStrict(raw, 'Joined-wall draft')
  if (!exactRecord(parsed, ['schema', 'sourceRevision', 'sourceDesignJson', 'candidateId', 'timeline', 'cursor', 'document'])
    || parsed.schema !== draftSchema
    || !validCandidate(parsed.candidateId) || typeof parsed.document !== 'string'
    || !Array.isArray(parsed.timeline) || !parsed.timeline.length || parsed.timeline.length > JOINED_WALL_MAX_HISTORY + 1 || !parsed.timeline.every(validCoordinate)
    || parsed.timeline[0] !== basis.initialY
    || typeof parsed.cursor !== 'number' || !Number.isSafeInteger(parsed.cursor)
    || parsed.cursor < 0 || Object.is(parsed.cursor, -0) || parsed.cursor >= parsed.timeline.length) {
    throw new TypeError('Invalid private joined-wall draft envelope.')
  }
  if (parsed.sourceRevision !== basis.sourceRevision || parsed.sourceDesignJson !== basis.sourceDesignJson) {
    throw new TypeError('Joined-wall draft belongs to a stale or different accepted source.')
  }

  let draft = createJoinedWallDraft(basis, sessionId, parsed.candidateId)
  for (const coordinate of parsed.timeline.slice(1)) {
    const moved = applyJoinedWallDraftTransaction(draft, joinedWallMoveRequest(draft, coordinate))
    if (moved.status === 'rejected') throw new TypeError(`Joined-wall history refused: ${moved.diagnostic.code}: ${moved.diagnostic.message}`)
    if (moved.draft === draft) throw new TypeError('Joined-wall history contains an empty change.')
    draft = moved.draft
  }
  while (draft.cursor > parsed.cursor) {
    const undone = replayJoinedWallDraft(draft, editBase(draft.editor), 'undo')
    if (undone.status === 'rejected') throw new Error('Joined-wall history could not be reconstructed.')
    draft = undone.draft
  }
  // The compiler's own document format is checked separately. Exact equality
  // then binds these bytes to the only permitted operation history and cursor.
  parseStrict(parsed.document, 'Compiler joined-wall document')
  const loaded = loadDesignDraft(parsed.document, sessionId)
  if (saveDesignDraft(loaded) !== parsed.document || saveDesignDraft(draft.editor) !== parsed.document) {
    throw new TypeError('Joined-wall authored document does not match the reconstructed history and cursor.')
  }
  return draft
}

export interface JoinedWallCheckpoint {
  readonly raw: string | null
  readonly draft: JoinedWallDraft
}

export function readJoinedWallCheckpoint(raw: string | null, basis: JoinedWallBasis, sessionId = newSessionId()): JoinedWallCheckpoint {
  if (raw === null) return { raw, draft: createJoinedWallDraft(basis, sessionId) }
  const parsed = parseStrict(raw, 'Joined-wall checkpoint')
  if (!exactRecord(parsed, ['schema', 'checkpointId', 'draft']) || parsed.schema !== checkpointSchema
    || typeof parsed.checkpointId !== 'string' || !checkpointIdPattern.test(parsed.checkpointId) || typeof parsed.draft !== 'string') {
    throw new TypeError('Invalid private joined-wall checkpoint.')
  }
  return { raw, draft: restoreJoinedWallDraft(parsed.draft, basis, sessionId) }
}

type StoredCheckpoint = { readonly raw: string; readonly draft: JoinedWallDraft }
type ExclusiveRequest = (key: string, run: () => StoredCheckpoint) => Promise<StoredCheckpoint>

/** Snapshot before awaiting the lock, then commit only if both the revision
 * review and exact stored bytes are current. A unique checkpoint prevents ABA. */
export async function persistLockedJoinedWallDraft(
  requestExclusive: ExclusiveRequest,
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  expectedRaw: string | null,
  draft: JoinedWallDraft,
  isCurrent: () => boolean,
): Promise<StoredCheckpoint> {
  const snapshot = structuredClone(draft)
  const portable = serializeJoinedWallDraft(snapshot)
  // The portable bytes omit the live edit base and the compiler's internal
  // history stacks. Validate these separately against cold reconstruction.
  const { sessionId, revision, undo, redo } = snapshot.editor
  if (typeof sessionId !== 'string' || !sessionId.trim() || !Number.isSafeInteger(revision)
    || revision < 0 || Object.is(revision, -0)) throw new TypeError('Invalid live joined-wall edit base.')
  const verified = restoreJoinedWallDraft(portable, snapshot.basis, sessionId)
  // Reconstruction has the minimal revision for the retained timeline/cursor;
  // prior undo/redo roundtrips and discarded branches add pairs of revisions.
  // An untouched timeline cannot have any edit revision: Undo retains its redo suffix.
  if ((verified.timeline.length === 1 && revision !== 0) || revision < verified.editor.revision
    || (revision - verified.editor.revision) % 2 !== 0) {
    throw new TypeError('Live joined-wall revision does not match the reconstructed history and cursor.')
  }
  if (JSON.stringify(undo) !== JSON.stringify(verified.editor.undo) || JSON.stringify(redo) !== JSON.stringify(verified.editor.redo)) {
    throw new TypeError('Live joined-wall history does not match the reconstructed compiler history.')
  }
  // Never return the unchecked clone. Keep the valid live edit base without
  // importing a new session or rolling revision numbers back on Save.
  const validatedDraft = { ...verified, editor: { ...verified.editor, revision } }
  return requestExclusive(JOINED_WALL_STORAGE_KEY, () => {
    if (!isCurrent()) throw new Error('The joined-wall edit or checkpoint changed while waiting to save.')
    if (storage.getItem(JOINED_WALL_STORAGE_KEY) !== expectedRaw) {
      throw new Error('The kept joined-wall draft changed. Restore it before saving.')
    }
    const raw = JSON.stringify({ schema: checkpointSchema, checkpointId: crypto.randomUUID(), draft: portable })
    storage.setItem(JOINED_WALL_STORAGE_KEY, raw)
    if (storage.getItem(JOINED_WALL_STORAGE_KEY) !== raw) throw new Error('The kept joined-wall checkpoint failed exact write readback.')
    return { raw, draft: validatedDraft }
  })
}
