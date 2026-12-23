import source from 'virtual:ade-room-use-document'
import { createPlanPaperProjection } from '../../../compiler/publication-drawing/projection.js'
import { isCurrentRoomUseEvidence } from '../../../compiler/reference-house/room-use/evidence.js'
import { compileRoomUseSchedule, roomUseIntent, type RoomUse, type RoomUseIntent } from '../../../compiler/reference-house/room-use/intent.js'
import { readRoomUseCheckpoint, readRoomUseDraft, roomUseStorageKey, writeRoomUseDraft, type RoomUseDraftAction, type RoomUseDraftView } from '../browser-editor/room-use-draft.js'
import { reviewRoomUse, type RoomUseRequest, type RoomUseResponse } from './room-use-review.js'
import RoomUseWorker from './room-use-worker.ts?worker&inline'
import './room-use-editor.css'

import { persistLockedRoomUseDraft } from '../browser-editor/room-use-draft-lock.js'
import { begin, check, current } from './entry-check.js'

const { sourceRevision } = source.basis
const startup = begin()
void check(startup, sourceRevision).then(ok => {
  if (!ok || !current(startup)) return
  initialize()
  const main = document.querySelector('main')!
  main.hidden = main.inert = false
  document.getElementById('entry-status')!.hidden = true
})

function initialize() {
  const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const button = (id: string) => element<HTMLButtonElement>(id)
  const field = element<HTMLSelectElement>('room-use')
  const fileInput = element<HTMLInputElement>('draft-file')
  const notice = element('notice')
  const error = element('error')
  const { basis, planSourceId } = source

  const projection = createPlanPaperProjection(source.projection)
  const area = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 })
  const useNames: Record<RoomUse, string> = { study: 'Study', 'dry-reading-room': 'Dry reading room' }
  const evidenceNames = { 'comparison-only': 'Comparison only', withdrawn: 'Withdrawn' } as const

  type Review = ReturnType<typeof reviewRoomUse>
  type ReviewTask = { resolve: (review: Review) => void; reject: (error: Error) => void }
  const pending = new Map<string, ReviewTask>()
  let reviewWorker: Worker | undefined

  function getReviewWorker() {
    if (reviewWorker) return reviewWorker
    const worker = new RoomUseWorker()
    reviewWorker = worker
    worker.addEventListener('message', (event: MessageEvent<RoomUseResponse>) => {
      const response = event.data
      const task = pending.get(response.requestId)
      if (!task) return
      pending.delete(response.requestId)
      if ('review' in response) task.resolve(response.review)
      else task.reject(new Error(response.error))
    })
    function failed(message: string) {
      if (reviewWorker !== worker) return
      worker.terminate()
      reviewWorker = undefined
      for (const task of pending.values()) task.reject(new Error(message))
      pending.clear()
    }
    worker.addEventListener('error', event => failed(event.message || 'Room-use review unavailable'))
    worker.addEventListener('messageerror', () => failed('Room-use review could not be read'))
    return worker
  }

  function requestRoomUse(intent: RoomUseIntent) {
    const requestId = crypto.randomUUID()
    return new Promise<Review>((resolve, reject) => {
      try {
        const worker = getReviewWorker()
        pending.set(requestId, { resolve, reject })
        worker.postMessage({ requestId, roomUse: { basis, intent } } satisfies RoomUseRequest)
      } catch (reason) {
        pending.delete(requestId)
        reject(reason)
      }
    })
  }

  type Room = Review['schedule']['study'] | Review['schedule']['cloak']
  type StorageIssue =
    | { kind: 'changed'; message: string }
    | { kind: 'unreadable'; message: string; observedRaw: string | null | undefined }
  const original = reviewRoomUse(basis, roomUseIntent(sourceRevision, 'study'))
  let kept = original
  let checkpoint = readRoomUseCheckpoint(null, sourceRevision)
  let proposal: Review | undefined
  let savedRaw: string | null = null
  let storageIssue: StorageIssue | undefined
  let saving = false
  let pendingDraftFocus = false
  let version = 0
  let importingVersion: number | undefined
  let reviewingVersion: number | undefined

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
    return storageIssue?.message || (!navigator.locks ? 'This browser cannot lock the draft for a safe save.' : '')
  }

  function reviewBase() {
    return storageIssue ? original : kept
  }

  function canChangeDraft(kind: RoomUseDraftAction['kind']) {
    if (saving || importingVersion === version || reviewingVersion === version || !navigator.locks) return false
    if (kind === 'reset' && storageIssue?.kind === 'unreadable') return typeof storageIssue.observedRaw === 'string'
    if (storageIssue) return false
    switch (kind) {
      case 'keep': return Boolean(proposal)
      case 'undo': return !proposal && checkpoint.canUndo
      case 'redo': return !proposal && checkpoint.canRedo
      case 'reset': return checkpoint.canReset
    }
  }

  function renderControls() {
    const hold = saveHold()
    const restoreRequired = storageIssue?.kind === 'changed'
    field.disabled = restoreRequired
    button('review').disabled = restoreRequired || reviewingVersion === version
    button('import').disabled = Boolean(storageIssue)
    button('commit').disabled = !canChangeDraft('keep')
    button('download-proposal').disabled = !proposal || Boolean(storageIssue)
    button('undo').disabled = restoreRequired || (!proposal && reviewingVersion !== version && field.value === reviewBase().intent.use)
    button('export').disabled = Boolean(storageIssue) || checkpoint.intent === null
    button('draft-undo').disabled = !canChangeDraft('undo')
    button('draft-redo').disabled = !canChangeDraft('redo')
    button('draft-reset').disabled = !canChangeDraft('reset')
    element('draft-reset-help').textContent = storageIssue?.kind === 'unreadable' && typeof storageIssue.observedRaw === 'string'
      ? 'Reset discards the unreadable draft and its history in this browser.'
      : 'Reset discards the kept draft and its history in this browser.'
    const saveAvailability = element('save-availability')
    saveAvailability.hidden = !hold
    saveAvailability.textContent = hold
  }

  function renderPlan() {
    const visible = proposal ?? reviewBase()
    const mode = proposal ? 'Proposed' : checkpoint.intent === null || storageIssue ? 'Accepted' : 'Kept'
    studyLabel.textContent = visible.schedule.study.label
    const status = element('plan-status')
    status.dataset.mode = mode.toLowerCase()
    status.dataset.use = visible.intent.use
    status.textContent = `${mode} room use · ${useNames[visible.intent.use]}`
  }

  function renderKept() {
    const status = element('draft-status')
    const hasKept = checkpoint.intent !== null && !storageIssue
    if (storageIssue) delete status.dataset.use
    else status.dataset.use = kept.intent.use
    status.dataset.kept = String(hasKept)
    status.textContent = storageIssue?.message ?? (hasKept ? `Kept room use · ${useNames[kept.intent.use]}` : 'No kept draft')
    element('kept-evidence').hidden = !hasKept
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

  function renderProposal(next: Review, focusReview: boolean) {
    proposal = next
    const before = reviewBase()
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
    const heading = element('review-heading')
    const warningDescription = next.evidence.rows.some(row => row.state === 'withdrawn') ? ' review-warning' : ''
    heading.setAttribute('aria-describedby', `proposal-status geometry-status${warningDescription}`)
    if (focusReview) heading.focus()
  }

  async function propose(intent: RoomUseIntent, imported = false) {
    const ticket = begin()
    const prior = version
    if (!await check(ticket, sourceRevision) || !current(ticket) || version !== prior || !canUseReviewBasis()) return
    const alreadyCurrent = intent.use === reviewBase().intent.use
    clearProposal()
    field.value = intent.use
    if (alreadyCurrent && (!imported || checkpoint.intent !== null)) {
      notice.textContent = 'This is already the current room use.'
      renderControls()
      return
    }

    const expectedVersion = version
    reviewingVersion = expectedVersion
    let focusReview = true
    const focusWatch = new AbortController()
    document.addEventListener('focusin', event => {
      if (event.target !== document.body) focusReview = false
    }, { signal: focusWatch.signal })
    document.addEventListener('pointerdown', () => { focusReview = false }, { signal: focusWatch.signal })
    notice.textContent = 'Reviewing room use…'
    renderControls()
    try {
      const next = await requestRoomUse(intent)
      if (!await check(ticket, sourceRevision) || !current(ticket)) return
      if (version !== expectedVersion || field.value !== intent.use || !canUseReviewBasis()) return
      if (next.intent.sourceRevision !== sourceRevision || next.intent.roomId !== intent.roomId || next.intent.use !== intent.use
        || JSON.stringify(next.schedule) !== JSON.stringify(compileRoomUseSchedule(basis, intent))
        || !isCurrentRoomUseEvidence(basis, intent, next.evidence)) {
        throw new Error('The review does not match the selected room use and source revision.')
      }
      renderProposal(next, focusReview)
    } catch (reason) {
      if (version === expectedVersion && canUseReviewBasis()) {
        notice.textContent = ''
        error.textContent = `Room use could not be reviewed. ${errorText(reason)}`
      }
    } finally {
      focusWatch.abort()
      if (reviewingVersion === expectedVersion) reviewingVersion = undefined
      renderControls()
    }
  }

  element('room-form').addEventListener('submit', event => {
    event.preventDefault()
    if (!canUseReviewBasis()) return
    try {
      void propose(roomUseIntent(sourceRevision, field.value as RoomUse))
    } catch (reason) {
      error.textContent = `Room use could not be reviewed. ${errorText(reason)}`
    }
  })
  field.addEventListener('change', () => {
    begin()
    if (!canUseReviewBasis()) return
    clearProposal()
    notice.textContent = 'Room use changed. Review before keeping it.'
  })
  button('undo').addEventListener('click', async () => {
    const ticket = begin()
    if (!await check(ticket, sourceRevision) || !current(ticket)) return
    if (!canUseReviewBasis()) return
    field.value = reviewBase().intent.use
    clearProposal()
    notice.textContent = 'Proposal discarded. The current room use is restored.'
    field.focus()
  })

  function errorText(reason: unknown) {
    return reason instanceof Error ? reason.message : String(reason)
  }

  function canUseReviewBasis() {
    if (storageIssue?.kind === 'changed') return false
    const expectedRaw = storageIssue?.kind === 'unreadable' ? storageIssue.observedRaw : savedRaw
    let raw: string | null | undefined
    try { raw = localStorage.getItem(roomUseStorageKey) } catch { raw = undefined }
    if (raw === expectedRaw) return true

    const active = document.activeElement
    const restoreFocus = (pendingDraftFocus && active === document.body) ||
      active?.closest('#room-controls, #review-panel, #kept-evidence, #export, #import, #draft-undo, #draft-redo, #draft-reset')
    const message = raw === undefined
      ? 'The kept draft could not be checked. Restore it to continue.'
      : 'Another tab changed this checkpoint. Restore the kept draft to continue.'
    storageIssue = { kind: 'changed', message }
    field.value = original.intent.use
    clearProposal()
    renderKept()
    notice.textContent = message
    if (restoreFocus) button('restore').focus()
    return false
  }

  function showCheckpoint(raw: string | null, view: RoomUseDraftView) {
    kept = view.intent ? reviewRoomUse(basis, view.intent) : original
    checkpoint = view
    savedRaw = raw
    storageIssue = undefined
    field.value = kept.intent.use
    clearProposal()
    renderKept()
  }

  function restore() {
    version += 1
    let raw: string | null | undefined
    try {
      raw = localStorage.getItem(roomUseStorageKey)
      const view = readRoomUseCheckpoint(raw, sourceRevision)
      showCheckpoint(raw, view)
      notice.textContent = view.intent === null ? 'Study is the current room use.' : 'Kept draft restored and evidence refreshed.'
    } catch (reason) {
      storageIssue = { kind: 'unreadable', message: 'The saved checkpoint could not be verified.', observedRaw: raw }
      // An accepted-source comparison is still inspectable. A kept draft that
      // could not be verified can no longer serve as the before state.
      if (checkpoint.intent !== null) {
        field.value = original.intent.use
        clearProposal()
      }
      notice.textContent = ''
      renderKept()
      error.textContent = `Restore failed. ${errorText(reason)}`
    }
  }

  function currentReview(review: Review) {
    return proposal === review && field.value === review.intent.use
      && isCurrentRoomUseEvidence(basis, review.intent, review.evidence)
  }

  const draftMessages = {
    keep: 'Room use kept in this browser draft.',
    undo: 'Undid the last kept change.',
    redo: 'Redid the kept change.',
    reset: 'Reset to Study. The kept draft and its history were cleared.',
  }

  async function changeDraft(action: RoomUseDraftAction) {
    const locks = navigator.locks
    if (!locks || !canChangeDraft(action.kind) || !canUseReviewBasis()) return
    const review = proposal
    const expectedVersion = version
    const observedRaw = storageIssue?.kind === 'unreadable' ? storageIssue.observedRaw : undefined
    const expectedRaw = action.kind === 'reset' && typeof observedRaw === 'string' ? observedRaw : savedRaw
    const control = button(action.kind === 'keep' ? 'commit' : `draft-${action.kind}`)
    pendingDraftFocus = document.activeElement === control
    const focusWatch = pendingDraftFocus ? new AbortController() : undefined
    if (focusWatch) {
      // Disabling the active control can move focus to the body. A deliberate
      // pointer or focus move takes precedence over restoring that lost focus.
      document.addEventListener('focusin', event => {
        if (event.target !== document.body) pendingDraftFocus = false
      }, { signal: focusWatch.signal })
      document.addEventListener('pointerdown', () => { pendingDraftFocus = false }, { signal: focusWatch.signal })
    }
    saving = true
    renderControls()
    try {
      const ticket = begin()
      await persistLockedRoomUseDraft(async (key, run) => locks.request(key, async () => {
        if (!await check(ticket, sourceRevision) || !current(ticket)) throw new Error('Entry check failed.')
        const result = run()
        const focusCompletion = pendingDraftFocus && (document.activeElement === control || document.activeElement === document.body)
        showCheckpoint(result.raw, result.view)
        notice.textContent = draftMessages[action.kind]
        if (focusCompletion) element('draft-status').focus()
        return result
      }), localStorage, expectedRaw, action, sourceRevision, () =>
        current(ticket) && version === expectedVersion &&
        (action.kind !== 'keep' || Boolean(review && currentReview(review))) && canUseReviewBasis())
    } catch (reason) {
      if (version === expectedVersion && canUseReviewBasis()) error.textContent = `Draft could not be updated. ${errorText(reason)}`
    } finally {
      const restoreControl = pendingDraftFocus && document.activeElement === document.body
      focusWatch?.abort()
      pendingDraftFocus = false
      saving = false
      renderControls()
      if (restoreControl && !control.disabled) control.focus()
    }
  }

  button('commit').addEventListener('click', () => {
    if (proposal) void changeDraft({ kind: 'keep', intent: proposal.intent })
  })
  for (const kind of ['undo', 'redo', 'reset'] as const) {
    button(`draft-${kind}`).addEventListener('click', () => { void changeDraft({ kind }) })
  }

  function download(intent: RoomUseIntent) {
    const json = writeRoomUseDraft(intent, sourceRevision)
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'ovid-study-room-use.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  button('download-proposal').addEventListener('click', async () => {
    const ticket = begin()
    if (!await check(ticket, sourceRevision) || !current(ticket)) return
    if (!storageIssue && canUseReviewBasis() && proposal && currentReview(proposal)) download(proposal.intent)
  })
  button('export').addEventListener('click', async () => {
    const ticket = begin()
    if (!await check(ticket, sourceRevision) || !current(ticket)) return
    if (!storageIssue && checkpoint.intent && canUseReviewBasis()) download(checkpoint.intent)
  })
  button('restore').addEventListener('click', async () => {
    const ticket = begin()
    if (await check(ticket, sourceRevision) && current(ticket)) restore()
  })
  button('import').addEventListener('click', async () => {
    const ticket = begin()
    if (!await check(ticket, sourceRevision) || !current(ticket)) return
    if (!storageIssue && canUseReviewBasis()) fileInput.click()
  })
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file || storageIssue || !canUseReviewBasis()) return
    const ticket = begin()
    const expectedVersion = ++version
    importingVersion = expectedVersion
    renderControls()
    try {
      if (!await check(ticket, sourceRevision) || !current(ticket)) return
      if (version !== expectedVersion || !canUseReviewBasis()) return
      const raw = await file.text()
      if (!await check(ticket, sourceRevision) || !current(ticket)) return
      if (version !== expectedVersion || !canUseReviewBasis()) return
      const intent = readRoomUseDraft(raw, sourceRevision)
      selectStudy()
      await propose(intent, true)
    } catch (reason) {
      if (current(ticket) && version === expectedVersion) error.textContent = `Import rejected. ${errorText(reason)}`
    } finally {
      if (importingVersion === expectedVersion) importingVersion = undefined
      renderControls()
    }
  })
  window.addEventListener('storage', event => {
    if (event.storageArea === localStorage && (event.key === roomUseStorageKey || event.key === null)) {
      begin()
      canUseReviewBasis()
    }
  })
  renderKept()
  restore()
}
