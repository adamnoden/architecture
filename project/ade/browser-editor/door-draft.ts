import { applyDesignEdit, editBase, loadDesignDraft, replayDesignEdit, saveDesignDraft, type EditorState } from '../../../compiler/reference-house/current-design/edit.js'
import type { DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'

export const doorId = 'FIRST/family-bath-door' as const
export const hostId = 'FIRST/wet-spine' as const
export const doorStorageKey = 'ovid-family-bath-door-session/1'
export interface DoorTimeline { readonly basis: string; readonly centres: readonly number[]; readonly cursor: number }
export function doorCentre(state: EditorState) {
  const opening = state.design.storeys.FIRST.openings.find(value => value.id === doorId)
  if (!opening || opening.hostWallId !== hostId || opening.kind !== 'door') throw new TypeError('Family Bath door is missing from the expected wall')
  return opening.centreMm
}
export function moveDoor(state: EditorState, centreMm: number) {
  return applyDesignEdit(state, { schema: 'current-design-edit/1', units: 'mm', base: editBase(state), operations: [{ kind: 'move-opening', level: 'FIRST', openingId: doorId, hostWallId: hostId, centreMm }] }, [])
}
/** This surface admits exactly the one nominal source and hosted-opening position. */
function comparable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(comparable)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, comparable(item)]))
  return value
}
export function requireDoorDesign(state: EditorState, nominal: DesignSnapshot) {
  doorCentre(state)
  const normalise = (design: DesignSnapshot) => ({ ...design, source: nominal.source, storeys: { ...design.storeys, FIRST: { ...design.storeys.FIRST, openings: design.storeys.FIRST.openings.map(value => value.id === doorId ? { ...value, centreMm: 0 } : value) } } })
  if (JSON.stringify(comparable(normalise(state.design))) !== JSON.stringify(comparable(normalise(nominal)))) throw new TypeError('This editor imports only the nominal Reference House with the Family Bath door position changed')
  return state
}
export function initialTimeline(state: EditorState): DoorTimeline { return { basis: saveDesignDraft(state), centres: [], cursor: 0 } }
export function appendTimeline(timeline: DoorTimeline, centre: number): DoorTimeline {
  if (timeline.cursor >= 2000) throw new TypeError('Browser history is full. Export and import this draft to begin a fresh history before keeping another edit.')
  return { ...timeline, centres: [...timeline.centres.slice(0, timeline.cursor), centre], cursor: timeline.cursor + 1 }
}
export function packTimeline(timeline: DoorTimeline) { return JSON.stringify({ schema: 'ade-door-session/1', ...timeline }) }
/** Replay through the admitted command; never trust an opaque stored EditorState. */
export function restoreTimeline(raw: string, nominal: DesignSnapshot, sessionId: string): { state: EditorState; timeline: DoorTimeline } {
  const value: unknown = JSON.parse(raw)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Invalid browser door session')
  const envelope = value as Record<string, unknown>
  if (Object.keys(envelope).sort().join(',') !== 'basis,centres,cursor,schema' || envelope.schema !== 'ade-door-session/1' || typeof envelope.basis !== 'string' || !Array.isArray(envelope.centres) || envelope.centres.length > 2000 || !envelope.centres.every(n => typeof n === 'number' && Number.isFinite(n)) || typeof envelope.cursor !== 'number' || !Number.isInteger(envelope.cursor) || envelope.cursor < 0 || envelope.cursor > envelope.centres.length) throw new TypeError('Invalid browser door history')
  let state = requireDoorDesign(loadDesignDraft(envelope.basis, sessionId), nominal)
  const timeline: DoorTimeline = { basis: envelope.basis, centres: envelope.centres as number[], cursor: envelope.cursor }
  for (const centre of timeline.centres) {
    const result = moveDoor(state, centre)
    if (result.status === 'rejected' || result.state === state) throw new TypeError('Browser history contains an invalid or empty edit')
    state = result.state
  }
  for (let i = timeline.centres.length; i > timeline.cursor; i--) {
    const result = replayDesignEdit(state, editBase(state), 'undo', [])
    if (result.status === 'rejected') throw new TypeError('Browser history cannot be replayed')
    state = result.state
  }
  return { state, timeline }
}
