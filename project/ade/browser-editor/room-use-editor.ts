import source from 'virtual:ade-room-use-document'
import { createPlanPaperProjection } from '../../../compiler/publication-drawing/projection.js'
import { compileRoomUseEvidence, isCurrentRoomUseEvidence } from '../../../compiler/reference-house/room-use/evidence.js'
import { compileRoomUseSchedule, roomUseIntent, type RoomUse, type RoomUseIntent } from '../../../compiler/reference-house/room-use/intent.js'
import { keepRoomUseDraft, readRoomUseDraft, restoreRoomUseDraft, roomUseStorageKey, writeRoomUseDraft } from './room-use-draft.js'
import './room-use-editor.css'

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => element<HTMLButtonElement>(id)
const field = element<HTMLSelectElement>('room-use')
const fileInput = element<HTMLInputElement>('draft-file')
const notice = element('notice')
const error = element('error')
const { basis, planSourceId } = source
const { sourceRevision } = basis
const projection = createPlanPaperProjection(source.projection)
const area = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 })
const useNames: Record<RoomUse, string> = { study: 'Study', 'dry-reading-room': 'Dry reading room' }
const evidenceNames = { 'comparison-only': 'Comparison only', withdrawn: 'Withdrawn' } as const

function compile(intent: RoomUseIntent) {
  return {
    intent,
    schedule: compileRoomUseSchedule(basis, intent),
    evidence: compileRoomUseEvidence(basis, intent),
  }
}

type Review = ReturnType<typeof compile>
type Room = Review['schedule']['study'] | Review['schedule']['cloak']
const original = compile(roomUseIntent(sourceRevision, 'study'))
let kept = original
let proposal: Review | undefined
let savedRaw: string | null = null
let storageIssue = ''
let saving = false
let version = 0
let importingVersion: number | undefined

function svgElement<Tag extends keyof SVGElementTagNameMap>(tag: Tag, attributes: Record<string, string | number>) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value))
  return node
}

function roomLabel(id: string, room: Room) {
  const box = room.boxes.reduce((largest, box) =>
    box.width * box.depth > largest.width * largest.depth ? box : largest)
  const { x, y } = projection.point(box.x + box.width / 2, box.y + box.depth / 2)
  const label = svgElement('text', { id, x, y, class: 'plan-room-name', 'aria-hidden': 'true' })
  label.textContent = room.label
  return label
}

function selectStudy() {
  element('selection-help').hidden = true
  element('room-controls').hidden = false
  const heading = element('room-heading')
  heading.textContent = 'Study'
  heading.focus()
  studyTarget.setAttribute('aria-pressed', 'true')
}

const planContainer = element('plan')
// All SVG bytes originate in the local build from the shared plan renderer.
planContainer.innerHTML = source.planSvg
const plan = planContainer.querySelector('svg')!
plan.setAttribute('role', 'group')
plan.setAttribute('aria-label', 'Nominal ground-floor plan')
plan.removeAttribute('aria-labelledby')
const study = original.schedule.study
const studyTarget = svgElement('g', {
  id: 'study-target', role: 'button', tabindex: 0, 'aria-label': 'Select Study in plan',
  'aria-pressed': 'false', 'data-room-id': study.id,
})
const reservation = study.boxes.map(({ x, y, width, depth }) => {
  const bounds = projection.rect({ x, y, width, height: depth })
  return `M ${bounds.x} ${bounds.y} h ${bounds.width} v ${bounds.height} h ${-bounds.width} z`
}).join(' ')
const studyLabel = roomLabel('study-label', study)
studyTarget.append(svgElement('path', { d: reservation }), studyLabel)
studyTarget.addEventListener('click', selectStudy)
studyTarget.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  selectStudy()
})
const cloakLabel = roomLabel('cloak-label', original.schedule.cloak)
cloakLabel.dataset.roomId = original.schedule.cloak.id
plan.append(studyTarget, cloakLabel)
element('plan-basis').textContent = `Nominal plan · ${planSourceId}`
element('room-reference').textContent = `${study.id} · ${area.format(study.nominalAreaM2)} m² nominal area`
button('find-study').addEventListener('click', selectStudy)

function saveHold() {
  return storageIssue || (!navigator.locks ? 'This browser cannot lock the draft for a safe save.' : '')
}

function renderControls() {
  const hold = saveHold()
  button('commit').disabled = !proposal || saving || importingVersion === version || Boolean(hold)
  button('download-proposal').disabled = !proposal
  button('undo').disabled = !proposal && field.value === kept.intent.use
  button('export').disabled = savedRaw === null
  const saveAvailability = element('save-availability')
  saveAvailability.hidden = !hold
  saveAvailability.textContent = hold
}

function renderPlan() {
  const visible = proposal ?? kept
  const mode = proposal ? 'Proposed' : savedRaw === null ? 'Accepted' : 'Kept'
  studyLabel.textContent = visible.schedule.study.label
  const status = element('plan-status')
  status.dataset.mode = mode.toLowerCase()
  status.dataset.use = visible.intent.use
  status.textContent = `${mode} room use · ${useNames[visible.intent.use]}`
}

function renderKept() {
  const status = element('draft-status')
  status.dataset.use = kept.intent.use
  status.dataset.kept = String(savedRaw !== null)
  status.textContent = savedRaw === null ? 'No kept draft' : `Kept room use · ${useNames[kept.intent.use]}`
  element('kept-evidence').hidden = savedRaw === null
  element('kept-evidence-rows').replaceChildren(...kept.evidence.rows.map(row => {
    const item = document.createElement('li')
    item.textContent = `${row.label} · ${evidenceNames[row.state]}. ${row.reason}`
    return item
  }))
  renderPlan()
  renderControls()
}

function clearProposal() {
  version += 1
  proposal = undefined
  element('review-panel').hidden = true
  element('receipt').textContent = ''
  element('schedule-rows').replaceChildren()
  element('evidence-rows').replaceChildren()
  error.textContent = ''
  renderPlan()
  renderControls()
}

function tableRow(label: string, values: readonly string[]) {
  const row = document.createElement('tr')
  const heading = document.createElement('th')
  heading.scope = 'row'
  heading.textContent = label
  row.append(heading)
  for (const value of values) row.insertCell().textContent = value
  return row
}

function scheduleRow(before: Room, after: Room) {
  const nominalArea = `${area.format(after.nominalAreaM2)} m²`
  const row = tableRow(before.id === study.id ? study.label : before.label, [before.label, after.label, nominalArea])
  row.dataset.roomId = after.id
  return row
}

function renderProposal(next: Review) {
  proposal = next
  const before = kept
  element('proposal-status').textContent = before.intent.use === next.intent.use
    ? `Imported room use · ${useNames[next.intent.use]}`
    : `${useNames[before.intent.use]} → ${useNames[next.intent.use]} · proposed`
  const rooms = [scheduleRow(before.schedule.study, next.schedule.study), scheduleRow(before.schedule.cloak, next.schedule.cloak)]
  element('schedule-rows').replaceChildren(...rooms)
  element('geometry-status').textContent = 'The nominal plan keeps the same room footprints, walls and openings.'
  element('evidence-rows').replaceChildren(...next.evidence.rows.map(row => {
    const beforeRow = before.evidence.rows.find(item => item.id === row.id)
    const tr = tableRow(row.label, [beforeRow ? evidenceNames[beforeRow.state] : 'Unavailable', evidenceNames[row.state]])
    tr.dataset.evidenceId = row.id
    tr.cells[2].dataset.state = row.state
    const why = document.createElement('small')
    why.textContent = row.reason
    tr.cells[0].append(why)
    return tr
  }))
  const { acceptedPlanDigest, sourceBindingsDigest, documentDigest } = basis
  element('receipt').textContent = JSON.stringify({
    source: { plan: planSourceId, acceptedPlanDigest, sourceBindingsDigest, documentDigest },
    before,
    proposed: next,
  }, null, 2)
  element('review-panel').hidden = false
  renderPlan()
  renderControls()
  notice.textContent = 'Review the schedule and evidence before keeping this draft.'
  element('review-heading').focus()
}

function propose(intent: RoomUseIntent, imported = false) {
  const alreadyCurrent = intent.use === kept.intent.use
  const next = alreadyCurrent && (!imported || savedRaw !== null) ? undefined : compile(intent)
  clearProposal()
  field.value = intent.use
  if (next) {
    renderProposal(next)
  } else {
    notice.textContent = 'This is already the current room use.'
    renderControls()
  }
}

element('room-form').addEventListener('submit', event => {
  event.preventDefault()
  try {
    propose(roomUseIntent(sourceRevision, field.value as RoomUse))
  } catch (reason) {
    error.textContent = `Room use could not be reviewed. ${errorText(reason)}`
  }
})
field.addEventListener('change', () => {
  clearProposal()
  notice.textContent = 'Room use changed. Review before keeping it.'
})
button('undo').addEventListener('click', () => {
  field.value = kept.intent.use
  clearProposal()
  notice.textContent = 'Change undone. The current room use is restored.'
  field.focus()
})

function errorText(reason: unknown) {
  return reason instanceof Error ? reason.message : String(reason)
}

function restore() {
  version += 1
  try {
    const raw = localStorage.getItem(roomUseStorageKey)
    const next = raw === null ? original : compile(restoreRoomUseDraft(raw, sourceRevision))
    kept = next
    savedRaw = raw
    storageIssue = ''
    field.value = kept.intent.use
    clearProposal()
    renderKept()
    notice.textContent = raw === null ? 'Study is the current room use.' : 'Kept draft restored and evidence refreshed.'
  } catch (reason) {
    storageIssue = 'The saved checkpoint could not be verified.'
    renderControls()
    error.textContent = `Restore failed. ${errorText(reason)}`
  }
}

function currentReview(review: Review) {
  return proposal === review && field.value === review.intent.use
    && isCurrentRoomUseEvidence(basis, review.intent, review.evidence)
}

button('commit').addEventListener('click', async () => {
  const selected = proposal
  const expectedVersion = version
  if (!selected || saving || importingVersion === version || saveHold()) return
  saving = true
  renderControls()
  try {
    await navigator.locks.request(roomUseStorageKey, () => {
      if (version !== expectedVersion || !currentReview(selected)) {
        throw new Error('This review is out of date. Review the current room use again.')
      }
      savedRaw = keepRoomUseDraft(localStorage, savedRaw, selected.intent, sourceRevision)
      kept = selected
      field.value = kept.intent.use
      clearProposal()
      renderKept()
      notice.textContent = 'Room use kept in this browser draft.'
      element('draft-status').focus()
    })
  } catch (reason) {
    if (version === expectedVersion) error.textContent = `Keep failed. ${errorText(reason)}`
  } finally {
    saving = false
    renderControls()
  }
})

function download(intent: RoomUseIntent) {
  const json = writeRoomUseDraft(intent, sourceRevision)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'ovid-study-room-use.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

button('download-proposal').addEventListener('click', () => {
  if (proposal && currentReview(proposal)) download(proposal.intent)
})
button('export').addEventListener('click', () => {
  if (savedRaw !== null) download(kept.intent)
})
button('restore').addEventListener('click', restore)
button('import').addEventListener('click', () => fileInput.click())
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0]
  fileInput.value = ''
  if (!file) return
  const expectedVersion = ++version
  importingVersion = expectedVersion
  renderControls()
  try {
    const raw = await file.text()
    if (version !== expectedVersion) return
    const intent = readRoomUseDraft(raw, sourceRevision)
    selectStudy()
    propose(intent, true)
  } catch (reason) {
    if (version === expectedVersion) error.textContent = `Import rejected. ${errorText(reason)}`
  } finally {
    if (importingVersion === expectedVersion) importingVersion = undefined
    renderControls()
  }
})
window.addEventListener('storage', event => {
  if (event.storageArea === localStorage && (event.key === roomUseStorageKey || event.key === null) && event.newValue !== savedRaw) {
    storageIssue = 'Another tab changed this checkpoint. Restore the kept draft before keeping a new one.'
    clearProposal()
    notice.textContent = storageIssue
  }
})
renderKept()
restore()
