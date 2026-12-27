import {
  applyDesignEdit, beginDesignEdit, editBase, saveDesignDraft, type EditorState,
} from '../../../compiler/reference-house/current-design/edit.js'
import type { PlantPavilionCase, compilePlantPavilion } from '../../../compiler/reference-house/current-design/plant-pavilion.js'
import {
  MIXED_CONSUMERS, mixedEditBase, mixedPlantDoor, restoreMixedDraft, serializeMixedDraft,
  type MixedBasis, type MixedDraft, type MixedEditBase,
} from './mixed-draft-contract.js'

/** Private proposed correlation only: a fresh Plant-only candidate, never mixed physical applicability. */
export const projectedPlantRequestSchema = 'ade-mixed-plant-projection-request/1'
export const projectedPlantReplySchema = 'ade-mixed-plant-projection-reply/1'
const method = 'ccr-plant-pavilion-aperture/1'
const openingId = 'GROUND/plant-replacement'
const hostWallId = 'GROUND/outer-east'
const maxPortableBytes = 1_048_576
export interface ProjectedPlantRequest {
  readonly schema: typeof projectedPlantRequestSchema
  readonly requestId: string
  readonly sourceRevision: string
  readonly base: MixedEditBase
  readonly portable: string
  readonly document: string
}
export interface ProjectedPlantDocument {
  readonly candidateId: string
  readonly document: string
  readonly widthMm: number
}
export interface ProjectedPlantReplyBody {
  readonly schema: typeof projectedPlantReplySchema
  readonly request: ProjectedPlantRequest
  readonly projection: ProjectedPlantDocument
  readonly case: PlantPavilionCase
  readonly result: ReturnType<typeof compilePlantPavilion>
}
export interface ProjectedPlantReply extends ProjectedPlantReplyBody {
  readonly replyHash: string
}
function record(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && !Object.is(value, -0)
const sha256 = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const gitBlob = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value)
const validBase = (value: unknown): value is MixedEditBase => record(value, ['sessionId', 'revision', 'designJson'])
  && text(value.sessionId) && finite(value.revision) && Number.isSafeInteger(value.revision) && value.revision >= 0
  && text(value.designJson)
const validRequest = (value: unknown): value is ProjectedPlantRequest => record(value,
  ['schema', 'requestId', 'sourceRevision', 'base', 'portable', 'document'])
  && value.schema === projectedPlantRequestSchema && typeof value.requestId === 'string'
  && /^[A-Za-z0-9_-]{1,128}$/.test(value.requestId) && sha256(value.sourceRevision)
  && validBase(value.base) && text(value.portable) && text(value.document)
  && new TextEncoder().encode(value.portable).length <= maxPortableBytes
  && new TextEncoder().encode(value.document).length <= maxPortableBytes
  && new TextEncoder().encode(value.base.designJson).length <= maxPortableBytes

/** Reconstruct *all* retained commands including hidden redo; accept the valid
 * live revision only when it can follow that canonical replay. Never strip a
 * joined edit from the mixed document to make it look Plant-only. */
export function reconstructProjectedPlant(input: unknown, basis: MixedBasis): {
  request: ProjectedPlantRequest; mixed: MixedDraft; projected: EditorState; projection: ProjectedPlantDocument
} {
  if (!validRequest(input)) throw new TypeError('Invalid private Plant projection request.')
  const request = input
  if (request.sourceRevision !== basis.sourceRevision) throw new TypeError('Plant projection belongs to a stale or different source.')
  const restored = restoreMixedDraft(request.portable, basis, request.base.sessionId)
  if (serializeMixedDraft(restored) !== request.portable
    || saveDesignDraft(restored.editor) !== request.document
    || JSON.stringify(restored.editor.design) !== request.base.designJson) {
    throw new TypeError('Plant projection request document does not match the exact mixed history and cursor.')
  }
  const revision = request.base.revision
  if ((restored.timeline.length === 0 && revision !== 0) || revision < restored.editor.revision
    || (revision - restored.editor.revision) % 2 !== 0) {
    throw new TypeError('Plant projection revision does not match the mixed history and cursor.')
  }
  const mixed = { ...restored, editor: { ...restored.editor, revision } }
  const widthMm = mixedPlantDoor(mixed.editor.design).widthMm
  const candidateId = 'SPECIMEN-ADE-PLANT-PROJECTION-' + mixed.editor.design.source.id.slice('SPECIMEN-ADE-MIXED-'.length)
  const initial = beginDesignEdit(JSON.parse(basis.sourceDesignJson), 'ade-plant-projection-' + request.requestId, candidateId)
  const applied = applyDesignEdit(initial, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(initial),
    operations: [{ kind: 'resize-opening', level: 'GROUND', openingId, hostWallId, widthMm }],
  }, MIXED_CONSUMERS)
  if (applied.status === 'rejected') throw new TypeError('Plant-only projection refused: ' + applied.diagnostic.message)
  const projected = applied.state
  return { request, mixed, projected, projection: { candidateId, document: saveDesignDraft(projected), widthMm } }
}

/** A request is a snapshot of the exact live base, authored bytes and portable
 * history. A matching projected width or projected document alone is not current. */
export function projectedPlantRequest(draft: MixedDraft, requestId: string): ProjectedPlantRequest {
  const request: ProjectedPlantRequest = {
    schema: projectedPlantRequestSchema, requestId, sourceRevision: draft.basis.sourceRevision,
    base: mixedEditBase(draft), portable: serializeMixedDraft(draft), document: saveDesignDraft(draft.editor),
  }
  const { mixed } = reconstructProjectedPlant(request, draft.basis)
  if (!same(mixed.editor.undo, draft.editor.undo) || !same(mixed.editor.redo, draft.editor.redo))
    throw new TypeError('Live mixed compiler history does not match the projection request.')
  return request
}

export async function projectionByteHash(bytes: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bytes))
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')
}

/** Browser equivalent for *finite JSON data* of the compiler identity module's
 * canonical UTF-16 key-order contract. No numerical failure identity is admitted.
 * This is an identity check, not a second engineering compiler. */
function finiteCanonicalJson(value: unknown): string {
  const visit = (item: unknown): unknown => {
    if (item === null || typeof item === 'boolean' || typeof item === 'string' || finite(item)) return item
    if (Array.isArray(item)) return Array.from(item, visit)
    if (item === null || typeof item !== 'object' || Object.getPrototypeOf(item) !== Object.prototype)
      throw new TypeError('Expected finite plain projection data.')
    return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([key, child]) => [key, visit(child)]))
  }
  return JSON.stringify(visit(value))
}

export function projectionSemanticHash(value: unknown): Promise<string> {
  return projectionByteHash(finiteCanonicalJson(value))
}

export function projectedPlantReplyHash(body: ProjectedPlantReplyBody): Promise<string> {
  const { schema, request, projection, case: authoredCase, result } = body
  return projectionByteHash(JSON.stringify({ schema, request, projection, case: authoredCase, result }))
}

function validCase(input: unknown): input is PlantPavilionCase {
  if (!record(input, ['schema', 'method', 'sources', 'aperture', 'draft'])
    || input.schema !== 'ccr-plant-pavilion-case/1' || input.method !== method
    || !record(input.sources, ['plan', 'occupied', 'proposal', 'implementation', 'compiler', 'cli'])
    || !sha256(input.sources.plan) || !sha256(input.sources.occupied)
    || ![input.sources.proposal, input.sources.implementation, input.sources.compiler, input.sources.cli].every(gitBlob)
    || !record(input.aperture, ['schema', 'units', 'house', 'openingId', 'hostWallId', 'centresY', 'sleeveDiameter', 'settingEach'])) return false
  const p = input.aperture
  const ys = p.centresY
  return p.schema === 'ccr-detached-pavilion-aperture/1' && p.units === 'mm' && p.house === 'HAD-SERVICES-02'
    && p.openingId === openingId && p.hostWallId === hostWallId
    && Array.isArray(ys) && ys.length === 4 && ys.every((y, i) => finite(y) && (!i || y > ys[i - 1]))
    && finite(p.sleeveDiameter) && p.sleeveDiameter > 0 && finite(p.settingEach) && p.settingEach > 0
    && record(input.draft, ['schema', 'design']) && input.draft.schema === 'current-design-draft/1'
}

function validResult(result: unknown, authoredCase: PlantPavilionCase, projection: ProjectedPlantDocument, projected: EditorState):
  result is ReturnType<typeof compilePlantPavilion> {
  if (!record(result, ['method', 'units', 'sources', 'caseDigest', 'draftDigest', 'openingId', 'hostWallId', 'rawY',
    'centreMargins', 'sleeveMargins', 'siblingMargin', 'cargoWidth', 'cargoSurplus', 'status', 'projection',
    'fittedClearance', 'physicalAcceptance', 'siteAcceptance'])
    || result.method !== method || result.units !== 'mm' || result.openingId !== openingId || result.hostWallId !== hostWallId
    || !same(result.sources, authoredCase.sources) || !sha256(result.caseDigest) || !sha256(result.draftDigest)
    || result.fittedClearance !== null || result.physicalAcceptance !== false || result.siteAcceptance !== false
    || !finite(result.cargoWidth) || result.cargoWidth <= 0) return false

  // Correlate the authored jambs to the projected document, verify finite
  // result fields and the published status/projection boundary. Do not run
  // engineering formulas in the browser; the native guard independently
  // recomputes every calculated field against the complete live case.
  const door = mixedPlantDoor(projected.design)
  const low = door.centreMm - projection.widthMm / 2, high = door.centreMm + projection.widthMm / 2
  const { centresY, sleeveDiameter } = authoredCase.aperture
  const pair = (value: unknown) => Array.isArray(value) && value.length === 2 && value.every(finite)
  return same(result.rawY, [low, high]) && pair(result.centreMargins) && pair(result.sleeveMargins)
    && finite(result.siblingMargin) && finite(result.cargoSurplus)
    && (result.status === 'RAW_GEOMETRY_ONLY'
      ? same(result.projection, centresY.map(y => ({ y, sleeveDiameter })))
      : result.status === 'WITHHELD' && result.projection === null)
}

/** Independent browser correlation/identity checks for an actual trusted local
 * native response. A content hash is not authentication of a hostile producer;
 * browser code must never treat a self-asserted case/source as a fresh solve.
 * The native guard is the authoritative full source-and-result recheck. */
export async function verifyProjectedPlantReply(
  active: ProjectedPlantRequest, reply: unknown, basis: MixedBasis,
): Promise<ProjectedPlantReply | undefined> {
  try {
    const { projection, projected } = reconstructProjectedPlant(active, basis)
    if (!record(reply, ['schema', 'request', 'projection', 'case', 'result', 'replyHash'])
      || reply.schema !== projectedPlantReplySchema || !same(reply.request, active) || !same(reply.projection, projection)
      || !sha256(reply.replyHash) || !validCase(reply.case)
      || JSON.stringify(reply.case.draft) !== projection.document
      || !validResult(reply.result, reply.case, projection, projected)
      || reply.case.sources.plan !== await projectionSemanticHash(JSON.parse(basis.sourceDesignJson))
      || reply.result.caseDigest !== await projectionSemanticHash(reply.case)
      || reply.result.draftDigest !== await projectionSemanticHash(projected.design)) return undefined
    const candidate: ProjectedPlantReply = {
      schema: projectedPlantReplySchema, request: active, projection, case: reply.case,
      result: reply.result, replyHash: reply.replyHash,
    }
    return reply.replyHash === await projectedPlantReplyHash(candidate) ? candidate : undefined
  } catch {
    return undefined
  }
}
