import nominal from 'virtual:ade-door-document'
import { beginDesignEdit, editBase, loadDesignDraft, replayDesignEdit, saveDesignDraft, type EditorState } from '../../../compiler/reference-house/current-design/edit.js'
import { analysisTicket, currentAnalysisOutput, runRevisionAnalysis, type AnalysisTicket } from '../../../compiler/reference-house/current-design/revision-analysis.js'
import { candidatePlanMethod } from '../../../compiler/reference-house/current-design/candidate-plan.js'
import type { DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'
import type { Plans, PlanRequest, PlanResponse } from './plan-worker.js'
import { appendTimeline, doorCentre, doorId, doorStorageKey, hostId, initialTimeline, moveDoor, packTimeline, requireDoorDesign, restoreTimeline, type DoorTimeline } from './door-draft.js'
import './door-editor.css'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const btn = (id: string) => el<HTMLButtonElement>(id)
const field = el<HTMLInputElement>('door-centre')
const uid = () => crypto.randomUUID()
const worker = new Worker(new URL('./plan-worker.ts', import.meta.url), { type: 'module' })
const pending = new Map<string, { resolve: (plans: Plans) => void; reject: (error: Error) => void }>()
worker.addEventListener('message', (event: MessageEvent<PlanResponse>) => {
  const response = event.data; const task = pending.get(response.requestId)
  if (!task) return
  pending.delete(response.requestId)
  if ('plans' in response) task.resolve(response.plans)
  else task.reject(new Error(response.error))
})
worker.addEventListener('error', event => { for (const task of pending.values()) task.reject(new Error(event.message || 'Plan worker failed')); pending.clear() })
function requestPlans(design: DesignSnapshot, requestId: string) { return new Promise<Plans>((resolve, reject) => { pending.set(requestId, { resolve, reject }); worker.postMessage({ design, requestId } satisfies PlanRequest) }) }
let state = beginDesignEdit(nominal, uid(), `SPECIMEN-DOOR-${uid()}`)
let timeline: DoorTimeline = initialTimeline(state)
let savedPlans: Plans | undefined
let displayEpoch = 0
let intent = 0
let editing = false
let importIntent = 0
let importPending: number | undefined
let storedRaw: string | null = null
let storageReadable = true
let saving = false
let abort: AbortController | undefined
let active: AnalysisTicket | null = null
let planTargetResize: ResizeObserver | undefined
let reviewed: { state: EditorState; plans: Plans; ticket: AnalysisTicket; intent: number; base: EditorState; centre: number } | undefined
function message(text: string) { el('notice').textContent = text }
function error(text: string) { el('error').textContent = text }
function saveHold() {
  if (!storageReadable) return 'The kept checkpoint cannot be verified.'
  if (!navigator.locks) return 'This browser has no cross-tab lock support.'
  return ''
}
function renderReviewActions() {
  const busy = !reviewed || saving || importPending !== undefined
  const held = saveHold()
  btn('commit').disabled = busy || Boolean(held)
  btn('commit').classList.toggle('primary', !held)
  btn('export-proposal').disabled = busy
  btn('export-proposal').classList.toggle('primary', Boolean(held))
  const note = el('save-availability')
  note.hidden = !held
  note.textContent = held ? `Saving is unavailable. ${held} You can download this proposal as a separate file.` : ''
}
function selectDoor() { el('door-heading').focus(); message('Family Bath door selected in plan. Section unavailable.'); }
function drawPlan(target: string, svg: string | undefined, selectable = false) {
  const container = el(target)
  if (target === 'plan') {
    planTargetResize?.disconnect()
    planTargetResize = undefined
  }
  if (!svg) { container.replaceChildren(); return }
  container.innerHTML = svg.replaceAll('id="title"', `id="${target}-title"`).replaceAll('id="desc"', `id="${target}-desc"`).replace('aria-labelledby="title desc"', `aria-labelledby="${target}-title ${target}-desc"`)
  const root = container.querySelector('svg')!
  root.setAttribute('aria-label', `${target === 'plan' ? 'Displayed' : 'Saved'} nominal first floor plan, Family Bath door highlighted`)
  if (!selectable) return
  root.setAttribute('role', 'group')
  const shapes = [...root.querySelectorAll<SVGGraphicsElement>('[data-entity^="family-bath-door-"]')]
  if (!shapes.length) return
  const boxes = shapes.map(shape => shape.getBBox())
  const x = Math.min(...boxes.map(box => box.x)); const y = Math.min(...boxes.map(box => box.y))
  const maxX = Math.max(...boxes.map(box => box.x + box.width)); const maxY = Math.max(...boxes.map(box => box.y + box.height))
  const targetRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  function sizeTarget() {
    const transform = root.getScreenCTM()
    const scale = transform && Math.hypot(transform.a, transform.b)
    const unitsPerPixel = scale ? 1 / scale : root.viewBox.baseVal.width / Math.max(1, root.getBoundingClientRect().width)
    const hitWidth = Math.max(maxX - x + 4, 44 * unitsPerPixel)
    const hitHeight = Math.max(maxY - y + 4, 44 * unitsPerPixel)
    targetRect.setAttribute('x', String((x + maxX - hitWidth) / 2))
    targetRect.setAttribute('y', String((y + maxY - hitHeight) / 2))
    targetRect.setAttribute('width', String(hitWidth))
    targetRect.setAttribute('height', String(hitHeight))
  }
  targetRect.setAttribute('rx', '1')
  targetRect.setAttribute('class', 'door-target'); targetRect.setAttribute('tabindex', '0'); targetRect.setAttribute('role', 'button'); targetRect.setAttribute('aria-label', 'Select Family Bath door in plan')
  targetRect.addEventListener('click', selectDoor)
  targetRect.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectDoor() } })
  root.append(targetRect)
  sizeTarget()
  planTargetResize = new ResizeObserver(sizeTarget)
  planTargetResize.observe(container)
}
function renderFacts() {
  const door = state.design.storeys.FIRST.openings.find(value => value.id === doorId)!
  el('saved-position').textContent = `Kept position: ${door.centreMm} mm from south datum`
  el('door-facts').replaceChildren(...[['Width', `${door.widthMm} mm`], ['Host wall', 'Wet spine'], ['Swing', door.kind === 'door' ? `${door.operation.swing}, ${door.operation.hinge} hinge` : 'Unavailable']].flatMap(([label, value]) => { const dt = document.createElement('dt'); dt.textContent = label; const dd = document.createElement('dd'); dd.textContent = value; return [dt, dd] }))
  btn('undo').disabled = timeline.cursor === 0
  btn('redo').disabled = timeline.cursor === timeline.centres.length
  el('draft-status').textContent = `Browser draft · ${timeline.cursor} kept edit${timeline.cursor === 1 ? '' : 's'} · revision ${state.revision}`
}
async function refreshSaved(compiled?: Plans) {
  const epoch = ++displayEpoch; const current = state
  savedPlans = undefined; drawPlan('plan', undefined); drawPlan('saved-plan', undefined)
  el('plan-caption').textContent = 'Rebuilding kept plan…'
  try {
    const plans = compiled ?? await requestPlans(current.design, uid())
    if (epoch !== displayEpoch || current !== state) return
    savedPlans = plans
    if (!reviewed) { drawPlan('plan', plans.FIRST, true); el('plan-caption').textContent = `Kept browser draft · revision ${state.revision}` }
    drawPlan('saved-plan', plans.FIRST)
  } catch (reason) { if (epoch === displayEpoch) error(`Kept plan unavailable: ${String(reason)}`) }
}
function invalidate() {
  intent++; abort?.abort(); active = null; reviewed = undefined
  el('review-panel').hidden = true; btn('commit').disabled = true; btn('export-proposal').disabled = true
  el('receipt').textContent = ''
  btn('export-proposal').textContent = 'Download reviewed proposal'
  if (savedPlans) drawPlan('plan', savedPlans.FIRST, true)
  el('plan-caption').textContent = `Kept browser draft · revision ${state.revision}`
  error('')
}
function closeProposal(focusTarget = 'edit-position') { invalidate(); editing = false; el('position-form').hidden = true; btn('edit-position').hidden = false; el(focusTarget).focus() }
btn('find-door').addEventListener('click', selectDoor)
btn('edit-position').addEventListener('click', () => { editing = true; invalidate(); el('position-form').hidden = false; btn('edit-position').hidden = true; field.value = String(doorCentre(state)); field.focus(); field.select(); message('Type a centre position, then Review. Nothing is saved yet.') })
field.addEventListener('input', () => { invalidate(); message('Position changed. Review again before keeping it.') })
for (const [id, centre] of [['try-plausible', 5700], ['try-failure', 3000]] as const) btn(id).addEventListener('click', () => { field.value = String(centre); invalidate(); field.focus(); message('Example entered. Review to see the compiler result.') })
btn('cancel').addEventListener('click', () => { closeProposal(); message('Proposal cancelled. Kept draft and history unchanged.') })
el('position-form').addEventListener('submit', async event => {
  event.preventDefault(); invalidate()
  if (!editing) return
  const centre = field.valueAsNumber
  const proposed = moveDoor(state, centre)
  if (proposed.status === 'rejected') { error(`${proposed.diagnostic.code}: ${proposed.diagnostic.message}`); message('Rejected. Kept draft and history unchanged.'); return }
  if (proposed.state === state) { message('This is already the kept position. No change to review.'); return }
  const captured = intent; const base = state; const proposedState = proposed.state
  const ticket = analysisTicket(proposedState, uid(), candidatePlanMethod.id)
  active = ticket; abort = new AbortController(); message('Rebuilding the proposed plan…')
  const run = await runRevisionAnalysis(proposedState, ticket, abort.signal, design => requestPlans(design, ticket.requestId))
  if (captured !== intent || base !== state || !editing) return
  const plans = currentAnalysisOutput(proposedState, active, run)
  if (!plans) { if (run.status === 'failed') error(run.message); return }
  reviewed = { state: proposedState, plans, ticket, intent: captured, base, centre }
  drawPlan('plan', plans.FIRST, true)
  el('plan-caption').textContent = `Proposed ${centre} mm · not saved · candidate revision ${proposedState.revision}`
  el('proposed-position').textContent = `${doorCentre(base)} → ${centre} mm from the south datum (${centre - doorCentre(base) > 0 ? '+' : ''}${centre - doorCentre(base)} mm).`
  const door = proposedState.design.storeys.FIRST.openings.find(value => value.id === doorId)!
  const wall = proposedState.design.storeys.FIRST.partitions.find(value => value.id === hostId)!
  const ends = [wall.from[1], wall.to[1]].sort((a, b) => a - b)
  el('host-context').textContent = `Opening edges: ${centre - door.widthMm / 2}–${centre + door.widthMm / 2} mm. Remaining wall lengths: ${centre - door.widthMm / 2 - ends[0]} / ${ends[1] - centre - door.widthMm / 2} mm. Geometric context only; these are not checked structural piers.`
  const rows = [
    ['Recomputed', 'First-floor aperture and schematic plan, using the admitted hosted-opening command.'],
    ['Retained', 'Ground geometry; 900 mm width, existing wet-spine host, swing and hinge.'],
    ['Held', 'Candidate section: no opening vertical dimensions in this source.'],
    ['Not run', 'Bath fit, swing collisions, stairs, structure, services and installed assemblies.'],
  ]
  el('witnesses').replaceChildren(...rows.map(([status, detail]) => { const tr = document.createElement('tr'); const a = document.createElement('td'); const strong = document.createElement('strong'); strong.textContent = status; a.append(strong); const b = document.createElement('td'); b.textContent = detail; tr.append(a, b); return tr }))
  el('receipt').textContent = JSON.stringify({ sourceBasis: nominal.source.id, candidateSource: proposedState.design.source.id, transaction: { schema: 'current-design-edit/1', units: 'mm', base: editBase(base), operations: [{ kind: 'move-opening', level: 'FIRST', openingId: doorId, hostWallId: hostId, centreMm: centre }] }, analysisTarget: ticket, checks: { admission: 'completed', candidatePlan: 'completed', candidateSection: 'held', technicalChecks: 'not-run' } }, null, 2)
  el('review-panel').hidden = false
  btn('export-proposal').textContent = `Download reviewed proposal (${centre} mm)`
  renderReviewActions()
  message(saveHold()
    ? 'Proposal ready. Saving is unavailable; download the reviewed proposal to keep a separate copy.'
    : 'Proposal ready. Compare the plan and review the held checks before keeping it.')
  el('review-heading').focus()
})
type CheckedDraft = { readonly state: EditorState; readonly plans: Plans }

async function persist(next: EditorState, nextTimeline: DoorTimeline, checked?: CheckedDraft, stillCurrent: () => boolean = () => true) {
  if (saving) throw new Error('A draft save is already pending')
  const held = saveHold(); const locks = navigator.locks
  if (held || !locks) throw new Error(`${held || 'Browser saving is unavailable.'} Nothing was saved. You can download a file instead.`)
  const base = state; const captured = intent
  saving = true; renderReviewActions(); btn('undo').disabled = true; btn('redo').disabled = true; btn('import').disabled = true
  try {
    // A draft that passes snapshot admission can still cross a plan junction.
    const plans = checked?.state === next ? checked.plans : await requestPlans(next.design, uid())
    await locks.request(doorStorageKey, () => {
      if (base !== state || captured !== intent || !stillCurrent()) throw new Error('The draft, proposed position or imported file changed while waiting to save. Review again.')
      if (localStorage.getItem(doorStorageKey) !== storedRaw) throw new Error('Another tab changed this draft. Reload to use its latest checkpoint; this proposal has not been saved.')
      const raw = packTimeline(nextTimeline)
      localStorage.setItem(doorStorageKey, raw)
      storedRaw = raw; state = next; timeline = nextTimeline; renderFacts(); void refreshSaved(plans)
    })
  } finally {
    saving = false; btn('import').disabled = false; renderFacts(); renderReviewActions()
  }
}
window.addEventListener('storage', event => {
  try { if (event.storageArea !== localStorage) return } catch { return }
  if ((event.key === doorStorageKey || event.key === null) && event.newValue !== storedRaw) {
    withdrawReview('Another tab changed your saved draft. Reload and review again.')
  }
})
function withdrawReview(reason: string) {
  const restoreFocus = el('review-panel').contains(document.activeElement)
  invalidate()
  if (restoreFocus) (editing ? btn('review') : btn('edit-position')).focus()
  message(reason)
}
function currentReview() {
  const review = reviewed
  if (saving || importPending !== undefined || !editing || !review || active !== review.ticket || review.base !== state || review.intent !== intent || review.centre !== field.valueAsNumber) return
  const result = moveDoor(state, review.centre)
  if (result.status === 'rejected' || JSON.stringify(result.state.design) !== JSON.stringify(review.state.design)) {
    invalidate(); error('Proposal no longer matches the current draft. Review again.'); return
  }
  return review
}
btn('commit').addEventListener('click', async () => {
  const current = currentReview()
  if (!current) return
  try { await persist(current.state, appendTimeline(timeline, current.centre), current); closeProposal('draft-status'); message('Kept in this browser draft. The actual house is unchanged.') }
  catch (reason) { error(`Could not save. Proposal remains uncommitted: ${String(reason)}`) }
})
for (const direction of ['undo', 'redo'] as const) btn(direction).addEventListener('click', async () => {
  const result = replayDesignEdit(state, editBase(state), direction, [])
  if (result.status === 'rejected') { error(result.diagnostic.message); return }
  try { await persist(result.state, { ...timeline, cursor: timeline.cursor + (direction === 'undo' ? -1 : 1) }); closeProposal('draft-status'); message(`${direction === 'undo' ? 'Undo' : 'Redo'} kept exactly and saved in this browser.`) }
  catch (reason) { error(`Could not save ${direction}: ${String(reason)}`) }
})
function exportDraft(draft: EditorState, filename: string) {
  const url = URL.createObjectURL(new Blob([saveDesignDraft(draft)], { type: 'application/json' }))
  const link = document.createElement('a'); link.href = url; link.download = filename
  link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
btn('export').addEventListener('click', () => exportDraft(state, 'ovid-family-bath-door-draft.json'))
btn('export-proposal').addEventListener('click', () => {
  const current = currentReview()
  if (!current) return
  // This file is the still-displayed review, not the latest checkpoint. No
  // storage read, lock or write is needed for a detached proposal download.
  exportDraft(current.state, 'ovid-family-bath-door-proposal.json')
  message(`Download requested. This tab’s kept draft is unchanged (${doorCentre(state)} mm).`)
})
const fileInput = el<HTMLInputElement>('draft-file')
btn('import').addEventListener('click', () => fileInput.click())
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0]; fileInput.value = ''; if (!file) return
  const selectedImport = ++importIntent
  importPending = selectedImport
  withdrawReview('Reading the selected draft. Nothing has changed yet.')
  const base = state; const captured = intent
  const stillCurrent = () => state === base && intent === captured && selectedImport === importIntent
  try {
    const text = await file.text()
    if (!stillCurrent()) throw new Error('The draft or proposal changed while reading the selected file. Import again.')
    const imported = requireDoorDesign(loadDesignDraft(text, uid()), nominal)
    const plans = await requestPlans(imported.design, uid())
    if (!stillCurrent()) throw new Error('The draft or proposal changed while checking the imported plan. Import again.')
    await persist(imported, initialTimeline(imported), { state: imported, plans }, stillCurrent)
    closeProposal('draft-status')
    message('Imported into this browser draft. Imported design starts with empty history.')
  } catch (reason) {
    if (importPending === selectedImport) error(`Import rejected; kept draft unchanged. ${String(reason)}`)
  }
  finally {
    if (importPending === selectedImport) {
      importPending = undefined
      renderReviewActions()
    }
  }
})
try {
  const raw = localStorage.getItem(doorStorageKey)
  storedRaw = raw
  if (raw) { const restored = restoreTimeline(raw, nominal, uid()); state = restored.state; timeline = restored.timeline; message('Restored your kept browser draft and Undo history.') }
} catch (reason) { storageReadable = false; error(`Saved draft could not be restored. It has not been overwritten. ${String(reason)}`) }
renderFacts(); void refreshSaved()
