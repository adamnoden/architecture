import {
  applyDesignEdit, applyJoinedWallDesignEdit, beginDesignEdit, editBase, loadDesignDraft, replayDesignEdit, saveDesignDraft,
  type EditBase, type EditConsumer, type EditorState, type JoinedWallOperation,
} from '../../../compiler/reference-house/current-design/edit.js'
import { JOINED_WALL_CONSUMERS } from './persistent-joined-wall-contract.js'
import { admitDesignSnapshot, type DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'

/** PRIVATE PROPOSED successor only. No admission to the ordinary/public editor. */
const draftSchema = 'ade-mixed-nominal-draft/1'
const checkpointSchema = 'ade-mixed-nominal-checkpoint/1'
export const MIXED_STORAGE_KEY = 'ovid-mixed-nominal-draft/1'
const candidatePattern = /^SPECIMEN-ADE-MIXED-[A-Za-z0-9_-]+$/
const checkpointIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
// A portable history is replayed in memory; refuse an unbounded imported log.
export const MIXED_MAX_HISTORY = 256
const sourceRevisionPattern = /^[a-f0-9]{64}$/

// The registered #1868 dependencies, not a second geometry engine or discipline binding.
const plantWidth = [{ objectId: 'GROUND/plant-replacement', field: 'widthMm' }] as const
export const MIXED_CONSUMERS = [
  ...JOINED_WALL_CONSUMERS,
  { id: 'plant-opening-view', kind: 'view', dependsOn: plantWidth },
  // The Plant-only method is invalidated by both operation families.
  { id: 'plant-pavilion-evidence', kind: 'evidence', dependsOn: [...plantWidth, ...JOINED_WALL_CONSUMERS[0].dependsOn] },
] satisfies readonly EditConsumer[]

export type MixedOperation =
  | { readonly kind: 'move-joined-wall'; readonly coordinateMm: number }
  | { readonly kind: 'resize-plant-opening'; readonly widthMm: number }
export interface MixedBasis {
  readonly sourceRevision: string
  readonly sourceDesignJson: string
  readonly initialY: number
}

export interface MixedEditBase extends EditBase { readonly designJson: string }
export interface MixedDraft {
  readonly basis: MixedBasis
  readonly editor: EditorState
  /** Ordered authored commands; cursor is the applied command count. */
  readonly timeline: readonly MixedOperation[]
  readonly cursor: number
}

type EngineResult = ReturnType<typeof applyJoinedWallDesignEdit>
type Applied = Extract<EngineResult, { status: 'applied' }>
type Rejected = Extract<EngineResult, { status: 'rejected' }>
export type MixedDraftResult =
  | { readonly status: 'applied'; readonly draft: MixedDraft; readonly effects: Applied['effects'] }
  | { readonly status: 'rejected'; readonly draft: MixedDraft; readonly diagnostic: Rejected['diagnostic'] }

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
const validCandidate = (id: unknown): id is string => typeof id === 'string' && candidatePattern.test(id) && id !== 'SPECIMEN-ADE-MIXED-BASIS-PROBE'
const newSessionId = () => `ade-mixed-${crypto.randomUUID()}`
const newCandidateId = () => `SPECIMEN-ADE-MIXED-${crypto.randomUUID()}`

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
export function createMixedBasis(acceptedDesign: DesignSnapshot, sourceRevision: string): MixedBasis {
  if (typeof sourceRevision !== 'string' || !sourceRevisionPattern.test(sourceRevision)) throw new TypeError('Invalid mixed source revision.')
  const design = admitDesignSnapshot(acceptedDesign)
  if (design.source.state !== 'accepted-basis' || design.source.kind !== 'georgian-layout-revision') throw new TypeError('Mixed basis requires the accepted source.')
  const initialY = wallCoordinate(design)
  const probe = beginDesignEdit(design, 'ade-mixed-basis-probe', 'SPECIMEN-ADE-MIXED-BASIS-PROBE')
  const checked = applyJoinedWallDesignEdit(probe, transaction(probe, initialY), MIXED_CONSUMERS)
  if (checked.status === 'rejected') throw new TypeError(`Registered mixed basis refused: ${checked.diagnostic.code}: ${checked.diagnostic.message}`)
  if (checked.state !== probe) throw new Error('Mixed basis check unexpectedly changed the document.')
  const plant = applyDesignEdit(probe,plantRequest(mixedPlantDoor(probe.design).widthMm,editBase(probe)),MIXED_CONSUMERS)
  if (plant.status !== 'applied' || plant.state !== probe) throw new TypeError('Registered Plant opening basis refused.')
  return Object.freeze({ sourceRevision, sourceDesignJson: JSON.stringify(design), initialY })
}

export function createMixedDraft(basis: MixedBasis, sessionId = newSessionId(), candidateId = newCandidateId()): MixedDraft {
  if (!validCandidate(candidateId)) throw new TypeError('Invalid private mixed candidate ID.')
  const editor = beginDesignEdit(JSON.parse(basis.sourceDesignJson), sessionId, candidateId)
  if (wallCoordinate(editor.design) !== basis.initialY) throw new TypeError('Mixed basis coordinate mismatch.')
  return { basis, editor, timeline: [], cursor: 0 }
}

export function mixedPlantDoor(design: DesignSnapshot) {
  const door = design.storeys.GROUND.openings.find(o => o.id === 'GROUND/plant-replacement')
  if (!door || door.kind !== 'door' || door.hostWallId !== 'GROUND/outer-east') throw new TypeError('Missing registered Plant door/host.')
  return door
}
function parseOperation(input: unknown): MixedOperation | undefined {
  if (exactRecord(input,['kind','coordinateMm']) && input.kind === 'move-joined-wall' && validCoordinate(input.coordinateMm))
    return { kind: input.kind, coordinateMm: input.coordinateMm }
  if (exactRecord(input,['kind','widthMm']) && input.kind === 'resize-plant-opening' && validCoordinate(input.widthMm))
    return { kind: input.kind, widthMm: input.widthMm }
  return undefined
}
const validBase = (base: unknown): base is EditBase => exactRecord(base,['sessionId','revision'])
  && typeof base.sessionId === 'string' && base.sessionId.trim().length > 0
  && typeof base.revision === 'number' && Number.isSafeInteger(base.revision) && base.revision >= 0 && !Object.is(base.revision,-0)
/** Mixed authored commands must bind both transport base and exact origin document. */
export function mixedEditBase(draft: MixedDraft): MixedEditBase {
  return { ...editBase(draft.editor), designJson: JSON.stringify(draft.editor.design) }
}
function validMixedBase(base: unknown): base is MixedEditBase {
  return exactRecord(base,['sessionId','revision','designJson']) && typeof base.designJson === 'string'
    && validBase({ sessionId:base.sessionId, revision:base.revision })
}
function staleMixed(draft: MixedDraft, base: MixedEditBase): MixedDraftResult | undefined {
  const current = mixedEditBase(draft)
  if (base.sessionId !== current.sessionId || base.revision !== current.revision || base.designJson !== current.designJson)
    return { status:'rejected',draft,diagnostic:{ code:'stale-base',severity:'error',
      message:'Request belongs to a different mixed edit revision or authored document.',objectIds:[],base:editBase(draft.editor) } }
  return undefined
}
function plantRequest(widthMm: number, base: EditBase) {
  return { schema:'current-design-edit/1', units:'mm', base, operations:[{kind:'resize-opening',level:'GROUND',
    openingId:'GROUND/plant-replacement',hostWallId:'GROUND/outer-east',widthMm}] }
}
/** Both whitelisted commands act on the very same current compiler editor state. */
export function applyMixedOperation(draft: MixedDraft, base: MixedEditBase, input: unknown): MixedDraftResult {
  const operation = parseOperation(input)
  if (!operation || !validMixedBase(base)) return { status:'rejected',draft,diagnostic:{
    code:'invalid-transaction',severity:'error',message:'Expected a current base and one finite registered wall/Plant width command.',objectIds:[],base:editBase(draft.editor),
  } }
  const stale = staleMixed(draft,base)
  if (stale) return stale
  const compilerBase = editBase(base)
  const result = operation.kind === 'move-joined-wall'
    ? applyJoinedWallDesignEdit(draft.editor,{...transaction(draft.editor,operation.coordinateMm),base:compilerBase},MIXED_CONSUMERS)
    : applyDesignEdit(draft.editor,plantRequest(operation.widthMm,compilerBase),MIXED_CONSUMERS)
  if (result.status === 'rejected') return { status: 'rejected', draft, diagnostic: result.diagnostic }
  if (result.state === draft.editor) return { status: 'applied', draft, effects: result.effects }
  if (draft.cursor >= MIXED_MAX_HISTORY) return { status: 'rejected', draft, diagnostic: {
    code: 'invalid-transaction', severity: 'error', message: 'Private mixed history limit reached (256 edits).',
    objectIds: [], base: editBase(draft.editor),
  } }
  return { status:'applied',effects:result.effects,draft:{
    ...draft,editor:result.state,timeline:[...draft.timeline.slice(0,draft.cursor),operation],cursor:draft.cursor+1,
  } }
}

/** Undo/Redo act on actual compiler history, not a manufactured reversal. */
export function replayMixedDraft(draft: MixedDraft, base: MixedEditBase, direction: 'undo' | 'redo'): MixedDraftResult {
  if (!validMixedBase(base) || (direction !== 'undo' && direction !== 'redo')) {
    return { status: 'rejected', draft, diagnostic: {
      code: 'invalid-transaction', severity: 'error', message: 'Invalid mixed history request.',
      objectIds: [], base: editBase(draft.editor),
    } }
  }
  const stale = staleMixed(draft,base)
  if (stale) return stale
  const result = replayDesignEdit(draft.editor, editBase(base), direction, MIXED_CONSUMERS)
  if (result.status === 'rejected') return { status: 'rejected', draft, diagnostic: result.diagnostic }
  return {
    status: 'applied', effects: result.effects,
    draft: { ...draft, editor: result.state, cursor: draft.cursor + (direction === 'undo' ? -1 : 1) },
  }
}

/** Portable envelope retains the real compiler-authored draft bytes and the
 * complete bounded-operation timeline, including the redo suffix. No results. */
export function serializeMixedDraft(draft: MixedDraft): string {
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
export function restoreMixedDraft(raw: string, basis: MixedBasis, sessionId = newSessionId()): MixedDraft {
  const parsed = parseStrict(raw, 'Mixed draft')
  if (!exactRecord(parsed, ['schema', 'sourceRevision', 'sourceDesignJson', 'candidateId', 'timeline', 'cursor', 'document'])
    || parsed.schema !== draftSchema
    || !validCandidate(parsed.candidateId) || typeof parsed.document !== 'string'
    || !Array.isArray(parsed.timeline) || parsed.timeline.length > MIXED_MAX_HISTORY || !parsed.timeline.every(op=>parseOperation(op))
    || typeof parsed.cursor !== 'number' || !Number.isSafeInteger(parsed.cursor)
    || parsed.cursor < 0 || Object.is(parsed.cursor, -0) || parsed.cursor > parsed.timeline.length) {
    throw new TypeError('Invalid private mixed draft envelope.')
  }
  if (parsed.sourceRevision !== basis.sourceRevision || parsed.sourceDesignJson !== basis.sourceDesignJson) {
    throw new TypeError('Mixed draft belongs to a stale or different accepted source.')
  }

  let draft = createMixedDraft(basis, sessionId, parsed.candidateId)
  for (const operation of parsed.timeline) {
    const moved = applyMixedOperation(draft, mixedEditBase(draft), operation)
    if (moved.status === 'rejected') throw new TypeError(`Mixed history refused: ${moved.diagnostic.code}: ${moved.diagnostic.message}`)
    if (moved.draft === draft) throw new TypeError('Mixed history contains an empty change.')
    draft = moved.draft
  }
  while (draft.cursor > parsed.cursor) {
    const undone = replayMixedDraft(draft, mixedEditBase(draft), 'undo')
    if (undone.status === 'rejected') throw new Error('Mixed history could not be reconstructed.')
    draft = undone.draft
  }
  // The compiler's own document format is checked separately. Exact equality
  // then binds these bytes to the only permitted operation history and cursor.
  parseStrict(parsed.document, 'Compiler mixed document')
  const loaded = loadDesignDraft(parsed.document, sessionId)
  if (saveDesignDraft(loaded) !== parsed.document || saveDesignDraft(draft.editor) !== parsed.document) {
    throw new TypeError('Mixed authored document does not match the reconstructed history and cursor.')
  }
  return draft
}

export interface MixedCheckpoint {
  readonly raw: string | null
  readonly draft: MixedDraft
}

export function readMixedCheckpoint(raw: string | null, basis: MixedBasis, sessionId = newSessionId()): MixedCheckpoint {
  if (raw === null) return { raw, draft: createMixedDraft(basis, sessionId) }
  const parsed = parseStrict(raw, 'Mixed checkpoint')
  if (!exactRecord(parsed, ['schema', 'checkpointId', 'draft']) || parsed.schema !== checkpointSchema
    || typeof parsed.checkpointId !== 'string' || !checkpointIdPattern.test(parsed.checkpointId) || typeof parsed.draft !== 'string') {
    throw new TypeError('Invalid private mixed checkpoint.')
  }
  return { raw, draft: restoreMixedDraft(parsed.draft, basis, sessionId) }
}

type StoredCheckpoint = { readonly raw: string; readonly draft: MixedDraft }
type ExclusiveRequest = (key: string, run: () => StoredCheckpoint) => Promise<StoredCheckpoint>

/** Snapshot before awaiting the lock, then commit only if both the revision
 * review and exact stored bytes are current. A unique checkpoint prevents ABA. */
export async function persistLockedMixedDraft(
  requestExclusive: ExclusiveRequest,
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  expectedRaw: string | null,
  draft: MixedDraft,
  isCurrent: () => boolean,
): Promise<StoredCheckpoint> {
  const snapshot = structuredClone(draft)
  const portable = serializeMixedDraft(snapshot)
  // The portable bytes omit the live edit base and the compiler's internal
  // history stacks. Validate these separately against cold reconstruction.
  const { sessionId, revision, undo, redo } = snapshot.editor
  if (typeof sessionId !== 'string' || !sessionId.trim() || !Number.isSafeInteger(revision)
    || revision < 0 || Object.is(revision, -0)) throw new TypeError('Invalid live mixed edit base.')
  const verified = restoreMixedDraft(portable, snapshot.basis, sessionId)
  // Reconstruction has the minimal revision for the retained timeline/cursor;
  // prior undo/redo roundtrips and discarded branches add pairs of revisions.
  // An untouched timeline cannot have any edit revision: Undo retains its redo suffix.
  if ((verified.timeline.length === 0 && revision !== 0) || revision < verified.editor.revision
    || (revision - verified.editor.revision) % 2 !== 0) {
    throw new TypeError('Live mixed revision does not match the reconstructed history and cursor.')
  }
  if (JSON.stringify(undo) !== JSON.stringify(verified.editor.undo) || JSON.stringify(redo) !== JSON.stringify(verified.editor.redo)) {
    throw new TypeError('Live mixed history does not match the reconstructed compiler history.')
  }
  // Never return the unchecked clone. Keep the valid live edit base without
  // importing a new session or rolling revision numbers back on Save.
  const validatedDraft = { ...verified, editor: { ...verified.editor, revision } }
  return requestExclusive(MIXED_STORAGE_KEY, () => {
    if (!isCurrent()) throw new Error('The mixed edit or checkpoint changed while waiting to save.')
    if (storage.getItem(MIXED_STORAGE_KEY) !== expectedRaw) {
      throw new Error('The kept mixed draft changed. Restore it before saving.')
    }
    const raw = JSON.stringify({ schema: checkpointSchema, checkpointId: crypto.randomUUID(), draft: portable })
    storage.setItem(MIXED_STORAGE_KEY, raw)
    if (storage.getItem(MIXED_STORAGE_KEY) !== raw) throw new Error('The kept mixed checkpoint failed exact write readback.')
    return { raw, draft: validatedDraft }
  })
}
