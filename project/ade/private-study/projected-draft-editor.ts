import source from 'virtual:ade-projected-draft-source'
import { candidatePlanMethod, createCandidatePlanScene } from '../../../compiler/reference-house/current-design/candidate-plan.js'
import { editBase, saveDesignDraft } from '../../../compiler/reference-house/current-design/edit.js'
import { inspectNominalGeometry } from '../../../compiler/reference-house/current-design/nominal-geometry.js'
import { analysisTicket, currentAnalysisOutput, runRevisionAnalysis, type AnalysisTicket } from '../../../compiler/reference-house/current-design/revision-analysis.js'
import { lookupDesignWall, type DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import { regionUnionArea } from '../../../compiler/plan-slice/region-area.js'
import { toSquareMetres } from '../../../compiler/units.js'
import {
  applyMixedOperation, createMixedBasis, createMixedDraft, mixedPlantDoor, mixedEditBase,
  MIXED_STORAGE_KEY, persistLockedMixedDraft, readMixedCheckpoint,
  replayMixedDraft, restoreMixedDraft, serializeMixedDraft, type MixedDraft, type MixedDraftResult,
} from './mixed-draft-contract.js'
import { projectedPlantRequest, type ProjectedPlantRequest, type ProjectedPlantReply } from './plant-projection-contract.js'
import { requestProjectedPlant } from './projected-plant-client.js'
import './persistent-joined-wall.css'

const PROJECTED_STORAGE_KEY = 'ovid-projected-mixed-nominal-draft/1'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => el<HTMLButtonElement>(id)
const field = el<HTMLInputElement>('coordinate')
const plantField = el<HTMLInputElement>('plant-width')
const file = el<HTMLInputElement>('file')
const error = el('error'), notice = el('notice'), checkpointStatus = el('checkpoint')
const discard = document.createElement('button')
discard.type = 'button'
discard.id = 'discard-unreadable'
discard.textContent = 'Discard unreadable draft and save current candidate'
discard.hidden = true
checkpointStatus.before(discard)
const basis = createMixedBasis(source.design, source.sourceRevision)
let draft = createMixedDraft(basis)
type Applied = Extract<MixedDraftResult, { status: 'applied' }>
type Effect = Applied['effects'][number]
type Change = Effect['input']
let effects: readonly Effect[] = [], changes: readonly Change[] = []
let active: AnalysisTicket | null = null, abort: AbortController | undefined
let reviewedDraft: MixedDraft | undefined
// Edits, import/restore and checkpoint conflicts invalidate pending Save/import.
// Analysis is separately bound to the actual immutable document revision.
let actionEpoch = 0, saving = false
let observedRaw: string | null = null, savedPortable: string | null = null
let unreadableRaw: string | undefined
let storageIssue: { kind: 'conflict' | 'unreadable' | 'restore-required' | 'unavailable'; message: string } | undefined
let activePlant: ProjectedPlantRequest | undefined
let plantAbort: AbortController | undefined
const plantStatus = el('plant-status'), plantResult = el('plant-result'), plantReceipt = el('plant-receipt')
const plantReview = button('review-plant')
function withdrawPlant(message = 'Separate projected Plant comparison withheld. Calculate a fresh native result.') {
  plantAbort?.abort()
  plantAbort = undefined
  activePlant = undefined
  plantResult.replaceChildren()
  plantReceipt.replaceChildren()
  plantStatus.dataset.state = 'idle'
  delete plantStatus.dataset.resultStatus
  plantStatus.textContent = message
}
function renderPlant(reply: ProjectedPlantReply) {
  const result = reply.result
  const title = document.createElement('h3')
  title.textContent = 'Independent Plant-only candidate · '+result.status
  const details = document.createElement('p')
  details.textContent = reply.projection.candidateId+' · current mixed draft does not receive these results.'
  const rows = document.createElement('ul')
  const lines = [
    'Raw width: '+reply.projection.widthMm+' mm; nominal aperture Y '+result.rawY.join('–')+' mm',
    'Centre margins after setting: '+result.centreMargins.join(' / ')+' mm',
    'Sleeve edge margins: '+result.sleeveMargins.join(' / ')+' mm',
    'Cargo before finishes: '+result.cargoWidth+' mm required; signed surplus '+result.cargoSurplus+' mm',
    'Minimum sibling edge margin after settings: '+result.siblingMargin+' mm',
    result.projection===null?'Projection withdrawn: the native width screen does not fit.': 'Four raw projected axes Y '+result.projection.map(port=>port.y).join(', ')+' mm; geometry only.',
    'Fitted clearance: withheld (null). Physical acceptance: false. Site acceptance: false.',
  ]
  for(const value of lines) { const li=document.createElement('li'); li.textContent=value; rows.append(li) }
  plantResult.replaceChildren(title,details,rows)
  plantReceipt.textContent=JSON.stringify(reply,null,2)
  plantStatus.dataset.state='complete'
  plantStatus.dataset.resultStatus=result.status
  plantStatus.textContent='Fresh signed native Plant-only result. Mixed technical receipt remains withheld.'
}
async function reviewPlant() {
  if(reviewedDraft!==draft || saving) return
  withdrawPlant()
  const captured=draft, aborter=new AbortController()
  plantAbort=aborter
  plantStatus.dataset.state='pending'
  plantStatus.textContent='Calculating and independently checking the separate Plant-only native case… Previous projected result withdrawn.'
  let request:ProjectedPlantRequest
  try { request=projectedPlantRequest(captured,crypto.randomUUID()); activePlant=request }
  catch(reason) {
    plantStatus.dataset.state='failed'; plantStatus.textContent='Projected review refused: '+errorText(reason); return
  }
  const current=()=>activePlant===request && draft===captured && reviewedDraft===captured
    && !aborter.signal.aborted && serializeMixedDraft(draft)===request.portable
    && JSON.stringify(mixedEditBase(draft))===JSON.stringify(request.base)
    && saveDesignDraft(draft.editor)===request.document
  try {
    const result=await requestProjectedPlant(request,basis,aborter.signal)
    if(current()) renderPlant(result)
  } catch(reason) {
    if(!current()) return
    plantResult.replaceChildren();plantReceipt.replaceChildren()
    plantStatus.dataset.state='failed'; delete plantStatus.dataset.resultStatus
    plantStatus.textContent='Projected review withheld: '+errorText(reason)
  }
}
plantReview.addEventListener('click',()=>{void reviewPlant()})
for (const input of [field,plantField]) input.addEventListener('input',()=>withdrawPlant())
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const hash = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), byte => byte.toString(16).padStart(2, '0')).join('')
const jsonHash = (value: unknown) => hash(JSON.stringify(value))
const errorText = (reason: unknown) => reason instanceof Error ? reason.message : String(reason)
const areaFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 })

function setError(message = '', code?: string) {
  error.textContent = message
  if (code) error.dataset.code = code
  else delete error.dataset.code
}

function partition(design: DesignSnapshot, id: string) {
  const result = design.storeys.GROUND.partitions.find(wall => wall.id === id)
  if (!result) throw new TypeError(`Missing registered partition ${id}`)
  return result
}
function coordinate(current = draft) { return partition(current.editor.design, 'GROUND/cloak-south').from[1] }
function rooms(design: DesignSnapshot) {
  return ['GROUND/G-STUDY', 'GROUND/G-CLOAK'].map(id => {
    const room = design.storeys.GROUND.rooms.find(item => item.id === id)
    if (!room) throw new TypeError(`Missing registered Study–Cloak reservation ${id}`)
    const nominalAreaM2 = toSquareMetres(regionUnionArea(room.boxes.map(({ x, y, width, depth }) => ({ kind: 'box2d', x, y, width, height: depth }))))
    return { id: room.id, label: room.label, boxes: room.boxes, nominalAreaM2 }
  })
}
function opening(design: DesignSnapshot) {
  const record = design.storeys.GROUND.openings.find(item => item.id === 'GROUND/cloak-door')
  if (!record || record.hostWallId !== 'GROUND/cloak-east') throw new TypeError('Missing registered Cloak aperture')
  const host = partition(design, record.hostWallId)
  // Authored centre and width are absolute along this registered vertical host.
  return { record, host, axisIntervalMm: [record.centreMm - record.widthMm / 2, record.centreMm + record.widthMm / 2], widthMm: record.widthMm }
}

function plantOpening(design: DesignSnapshot) {
  const record = mixedPlantDoor(design)
  const host = lookupDesignWall(design, 'GROUND', record.hostWallId)
  if (!host) throw new TypeError('Missing registered outer-east host.')
  return { record, host, axisIntervalMm: [record.centreMm-record.widthMm/2, record.centreMm+record.widthMm/2], widthMm:record.widthMm }
}
function plantComparison(initial: DesignSnapshot, current: DesignSnapshot) {
  // Eligibility description only, not the Node-only Plant comparison. The
  // compiler's existing whole-document rule is independently replayed natively.
  const restored = { ...current, storeys: { ...current.storeys, GROUND: { ...current.storeys.GROUND,
    openings: current.storeys.GROUND.openings.map(o => o.id==='GROUND/plant-replacement'
      ? {...o,widthMm:mixedPlantDoor(initial).widthMm} : o) } } }
  const otherGeometry = !equal(initial,restored)
  return { state:'withheld', computed:false, projection:null,
    reason: otherGeometry
      ? 'Existing Plant comparison refuses co-edits: Only the Plant door width may change. No Plant pavilion calculation admitted for this candidate.'
      : 'Separate Plant-only native comparison must be calculated afresh; occupied binding and pavilion calculation not run in this browser.',
  }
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
function listItem(value: string) { const node = document.createElement('li'); node.textContent = value; return node }
function reservationText(room: ReturnType<typeof rooms>[number]) {
  return `${areaFormat.format(room.nominalAreaM2)} m² · ${room.boxes.map(box => `${box.x}, ${box.y} · ${box.width} × ${box.depth} mm`).join(' / ')}`
}
function formatChange(value: Change['before']) {
  if (typeof value === 'number') return `${value} mm`
  if (Array.isArray(value) && value.every(item => typeof item === 'number')) return value.join(', ') + ' mm'
  return JSON.stringify(value)
}
function changeList(next: readonly Effect[]) {
  // Every changed field in the registered transaction is a declared joined-plan
  // dependency; preserve its real change, not a UI-manufactured inverse.
  const records = new Map<string, Change>()
  for (const { input } of next) records.set(input.objectId + ':' + input.field, input)
  return [...records.values()]
}

function renderCheckpoint() {
  let state: string, text: string
  if (storageIssue) { state = storageIssue.kind; text = storageIssue.message }
  else if (!navigator.locks) { state = 'unavailable'; text = 'Save unavailable: this browser does not provide an exclusive draft lock.' }
  else if (saving) { state = 'saving'; text = 'Waiting for exclusive checkpoint access…' }
  else if (savedPortable === null) { state = 'unsaved'; text = 'No saved checkpoint. Current candidate is local only.' }
  else if (serializeMixedDraft(draft) === savedPortable) { state = 'saved'; text = 'Exact current draft saved in this browser.' }
  else { state = 'dirty'; text = 'Current candidate differs from the saved checkpoint. Save explicitly to replace it.' }
  checkpointStatus.dataset.state = state
  checkpointStatus.textContent = text
}
function renderControls() {
  button('undo').disabled = draft.editor.undo.length === 0
  button('redo').disabled = draft.editor.redo.length === 0
  button('save').disabled = saving || Boolean(storageIssue) || !navigator.locks || reviewedDraft !== draft
  button('export').disabled = reviewedDraft !== draft
  plantReview.disabled = reviewedDraft !== draft || saving
  discard.hidden = storageIssue?.kind !== 'unreadable' || typeof unreadableRaw !== 'string'
  discard.disabled = discard.hidden || saving || !navigator.locks || reviewedDraft !== draft
  renderCheckpoint()
}
function renderHistory() {
  const { editor, cursor, timeline } = draft
  const history = el('history')
  history.dataset.cursor = String(cursor)
  history.dataset.length = String(timeline.length)
  history.dataset.sessionId = editor.sessionId
  history.dataset.revision = String(editor.revision)
  history.dataset.undo = String(editor.undo.length)
  history.dataset.redo = String(editor.redo.length)
  history.textContent = `${editor.design.source.id} · revision ${editor.revision} · step ${cursor} of ${timeline.length} · Undo ${editor.undo.length} · Redo ${editor.redo.length}`
  field.value = String(coordinate())
  plantField.value = String(mixedPlantDoor(draft.editor.design).widthMm)
  el('native-document').textContent = saveDesignDraft(editor)
}

function clearAnalysis() {
  withdrawPlant()
  abort?.abort()
  active = null
  reviewedDraft = undefined
  for (const id of ['before-plan', 'current-plan', 'dimensions', 'changes', 'holds', 'diagnostics', 'receipt', 'plant-evidence']) el(id).replaceChildren()
  const status = el('analysis-status')
  status.dataset.state = 'pending'
  delete status.dataset.revision
  delete status.dataset.sessionId
  status.textContent = 'Computing the current nominal plan… Previous result withdrawn.'
  el('plant-evidence').textContent = 'Plant pavilion comparison withheld. Current nominal review pending.'
  renderControls()
}

async function planSide(design: DesignSnapshot, signal: AbortSignal) {
  signal.throwIfAborted()
  const ground = createCandidatePlanScene(design, 'GROUND'), first = createCandidatePlanScene(design, 'FIRST')
  const groundSvg = renderDrawingSceneV2Svg(ground), firstSvg = renderDrawingSceneV2Svg(first)
  const [groundHash, firstHash, groundSvgHash, firstSvgHash] = await Promise.all([jsonHash(ground), jsonHash(first), hash(groundSvg), hash(firstSvg)])
  signal.throwIfAborted()
  return {
    groundSvg, firstSvg,
    receipt: { groundHash, firstHash, groundSvgHash, firstSvgHash, rooms: rooms(design), opening: opening(design), plantOpening: plantOpening(design) },
  }
}

async function calculate(current: MixedDraft, design: DesignSnapshot, signal: AbortSignal) {
  const initial = createMixedDraft(basis, 'ade-mixed-initial-comparison', design.source.id).editor.design
  const [before, after, documentHash] = await Promise.all([planSide(initial, signal), planSide(design, signal), hash(saveDesignDraft(current.editor))])
  signal.throwIfAborted()
  const nominalGeometry = inspectNominalGeometry(design)
  const plantEvidence = plantComparison(initial, design)
  const holds = [
    ...Object.entries(design.coverage).map(([domain, item]) => ({ domain, state: item.state, reason: item.reason })),
    ...['occupied-services', 'selected-water-event', 'stair-correspondence', 'study-fitted', 'cloak-installation-evidence'].map(domain => ({
      domain, state: 'withheld', reason: 'Private nominal candidate: no applicable accepted discipline binding or fitted-room evidence. No technical result carried forward.',
    })),
  ]
  return {
    before, after, documentHash, nominalGeometry, holds, plantEvidence,
    controls: {
      groundChanged: before.receipt.groundHash !== after.receipt.groundHash,
      firstUnchanged: before.receipt.firstHash === after.receipt.firstHash,
      openingRecordUnchanged: equal(before.receipt.opening.record, after.receipt.opening.record),
      openingIntervalUnchanged: equal(before.receipt.opening.axisIntervalMm, after.receipt.opening.axisIntervalMm),
      plantOpeningRecordChanged: !equal(before.receipt.plantOpening.record, after.receipt.plantOpening.record),
      plantHostUnchanged: equal(before.receipt.plantOpening.host, after.receipt.plantOpening.host),
      plantIntervalChanged: !equal(before.receipt.plantOpening.axisIntervalMm, after.receipt.plantOpening.axisIntervalMm),
    },
  }
}

function renderAnalysis(current: MixedDraft, output: Awaited<ReturnType<typeof calculate>>, reviewedChanges: readonly Change[], reviewedEffects: readonly Effect[]) {
  const before = output.before.receipt, after = output.after.receipt
  // Only trusted SVG bytes from the current, guarded shared compiler reach DOM.
  el('before-plan').innerHTML = output.before.groundSvg
  el('current-plan').innerHTML = output.after.groundSvg
  const dimensionRows = before.rooms.map((room, i) => tableRow(room.id, [reservationText(room), reservationText(after.rooms[i])]))
  dimensionRows.push(
    tableRow('GROUND/cloak-east host', [`${before.opening.host.from.join(', ')} → ${before.opening.host.to.join(', ')} mm`, `${after.opening.host.from.join(', ')} → ${after.opening.host.to.join(', ')} mm`]),
    tableRow('GROUND/cloak-door aperture', [`${before.opening.axisIntervalMm.join('–')} mm · ${before.opening.widthMm} mm wide`, `${after.opening.axisIntervalMm.join('–')} mm · ${after.opening.widthMm} mm wide`]),
    tableRow('GROUND/plant-replacement aperture', [`${before.plantOpening.axisIntervalMm.join('–')} mm · ${before.plantOpening.widthMm} mm wide`, `${after.plantOpening.axisIntervalMm.join('–')} mm · ${after.plantOpening.widthMm} mm wide`]),
    tableRow('GROUND/outer-east host', [JSON.stringify(before.plantOpening.host), output.controls.plantHostUnchanged ? 'Byte-identical host' : JSON.stringify(after.plantOpening.host)]),
    tableRow('GROUND plan scene', [before.groundHash, output.controls.groundChanged ? `${after.groundHash} · changed` : `${after.groundHash} · byte-identical`]),
    tableRow('FIRST plan scene', [before.firstHash, output.controls.firstUnchanged ? `${after.firstHash} · byte-identical` : `${after.firstHash} · changed`]),
    tableRow('Cloak opening record', ['Nominal authored aperture', output.controls.openingRecordUnchanged && output.controls.openingIntervalUnchanged ? 'Byte-identical record and interval' : 'Changed']),
  )
  el('dimensions').replaceChildren(...dimensionRows)
  el('changes').replaceChildren(...reviewedChanges.map(change => {
    const row = tableRow(`${change.objectId} / ${change.field}`, [formatChange(change.before), formatChange(change.after)])
    row.dataset.objectId = change.objectId
    row.dataset.field = change.field
    return row
  }))
  el('plant-evidence').textContent = 'Plant pavilion withheld: ' + output.plantEvidence.reason
  el('holds').replaceChildren(...output.holds.map(hold => listItem(`${hold.domain}: ${hold.state} — ${hold.reason}`)))
  el('diagnostics').replaceChildren(
    listItem(`Nominal ground-storey clear height: ${output.nominalGeometry.nominalClearHeightMm} mm reservation (not a finished section).`),
    ...output.nominalGeometry.diagnostics.map(item => listItem(`${item.code}: ${item.message}`)),
    ...(output.nominalGeometry.diagnostics.length ? [] : [listItem('No nominal reservation diagnostic in this method. Technical acceptance remains withheld.')]),
  )
  const receipt = {
    schema: 'ade-proposed-mixed-review/1', sourceRevision: basis.sourceRevision, sourcePins: source.sourcePins,
    sourcePinScope: 'Selected authored-source input files, not whole-engine provenance.',
    candidateId: current.editor.design.source.id, base: editBase(current.editor), timeline: current.timeline, cursor: current.cursor,
    documentHash: output.documentHash, initial: before, current: after, controls: output.controls,
    changes: reviewedChanges, effects: reviewedEffects, nominalGeometry: output.nominalGeometry, holds: output.holds, plantEvidence: output.plantEvidence,
  }
  el('receipt').textContent = JSON.stringify(receipt, null, 2)
  const status = el('analysis-status')
  status.dataset.state = 'complete'
  status.dataset.revision = String(current.editor.revision)
  status.dataset.sessionId = current.editor.sessionId
  status.textContent = 'Current nominal compiler result · technical evidence withheld.'
  reviewedDraft = current
  renderControls()
}

async function analyze() {
  clearAnalysis()
  const current = draft, reviewedChanges = changes, reviewedEffects = effects
  const ticket = analysisTicket(current.editor, crypto.randomUUID(), candidatePlanMethod.id)
  active = ticket
  abort = new AbortController()
  const signal = abort.signal
  const result = await runRevisionAnalysis(current.editor, ticket, signal, (design, runSignal) => calculate(current, design, runSignal))
  if (draft !== current || active?.requestId !== ticket.requestId || signal.aborted) return
  const output = currentAnalysisOutput(draft.editor, active, result)
  if (output) {
    renderAnalysis(current, output, reviewedChanges, reviewedEffects)
  } else {
    const status = el('analysis-status')
    status.dataset.state = 'failed'
    status.textContent = `Analysis withheld: ${result.status === 'failed' ? result.message : 'The request did not produce a current result.'}`
    renderControls()
  }
}

function replaceDraft(next: MixedDraft, nextEffects: readonly Effect[], message: string) {
  draft = next
  effects = nextEffects
  changes = changeList(nextEffects)
  setError()
  notice.textContent = message
  renderHistory()
  void analyze()
}

function handleEdit(result: MixedDraftResult, verb: string) {
  if (result.status === 'rejected') {
    // A refused operation is not an edit. Retain the real current document,
    // valid result/history and checkpoint; show its separate exact diagnostic.
    setError(`${result.diagnostic.code}: ${result.diagnostic.message}`, result.diagnostic.code)
    notice.textContent = 'Transaction refused; the current draft is unchanged.'
    renderControls()
    return
  }
  if (result.draft === draft) {
    setError()
    notice.textContent = 'No change: the registered dimension is unchanged.'
    field.value = String(coordinate())
    plantField.value = String(mixedPlantDoor(draft.editor.design).widthMm)
    renderControls()
    return
  }
  replaceDraft(result.draft, result.effects, `${verb}. Current draft is local until explicitly saved.`)
}

el<HTMLFormElement>('move-form').addEventListener('submit', event => {
  event.preventDefault()
  withdrawPlant()
  actionEpoch += 1
  const raw = field.value.trim()
  // Only decimal text is interpreted as mm. All validity of the actual
  // coordinate, including adverse topology, is owned by the compiler.
  const value = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw) ? Number(raw) : Number.NaN
  handleEdit(applyMixedOperation(draft, mixedEditBase(draft), {kind:'move-joined-wall',coordinateMm:value}), 'Applied joined-wall transaction')
})
el<HTMLFormElement>('plant-form').addEventListener('submit', event => {
  event.preventDefault()
  withdrawPlant()
  actionEpoch += 1
  const raw = plantField.value.trim()
  const value = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw) ? Number(raw) : Number.NaN
  handleEdit(applyMixedOperation(draft, mixedEditBase(draft), {kind:'resize-plant-opening',widthMm:value}), 'Applied Plant width transaction')
})
for (const direction of ['undo', 'redo'] as const) button(direction).addEventListener('click', () => {
  withdrawPlant()
  actionEpoch += 1
  handleEdit(replayMixedDraft(draft, mixedEditBase(draft), direction), direction === 'undo' ? 'Undid compiler transaction' : 'Redid compiler transaction')
})

function conflict(message: string) {
  withdrawPlant()
  unreadableRaw = undefined
  storageIssue = { kind: 'conflict', message }
  actionEpoch += 1
  setError(message)
  renderControls()
}
function currentStorage() {
  try { return localStorage.getItem(PROJECTED_STORAGE_KEY) }
  catch (reason) {
    storageIssue = { kind: 'unavailable', message: `Checkpoint storage unavailable: ${errorText(reason)}` }
    throw reason
  }
}

// A page never silently adopts a saved candidate. Inspect the observed bytes
// for restore eligibility; the explicit Restore action loads its real history.
function inspectStorage() {
  try {
    observedRaw = currentStorage()
    if (observedRaw !== null) {
      const saved = readMixedCheckpoint(observedRaw, basis)
      savedPortable = serializeMixedDraft(saved.draft)
      storageIssue = { kind: 'restore-required', message: 'Saved checkpoint available. Restore it explicitly before saving this page’s draft.' }
    }
  } catch (reason) {
    if (storageIssue?.kind !== 'unavailable') {
      unreadableRaw = observedRaw ?? undefined
      storageIssue = { kind: 'unreadable', message: `Saved checkpoint could not be verified: ${errorText(reason)}. Its bytes are retained.` }
    }
    setError(storageIssue.message)
  }
}

button('restore').addEventListener('click', () => {
  withdrawPlant()
  actionEpoch += 1
  let raw: string | null | undefined
  try {
    raw = currentStorage()
    const saved = readMixedCheckpoint(raw, basis)
    observedRaw = raw
    savedPortable = raw === null ? null : serializeMixedDraft(saved.draft)
    storageIssue = undefined
    unreadableRaw = undefined
    replaceDraft(saved.draft, [], raw === null ? 'No saved checkpoint. Restored a fresh private candidate.' : 'Restored exact saved draft and compiler history in a new edit session.')
  } catch (reason) {
    if (storageIssue?.kind !== 'unavailable') {
      if (raw !== undefined) observedRaw = raw
      unreadableRaw = typeof raw === 'string' ? raw : undefined
      storageIssue = { kind: 'unreadable', message: `Restore refused: ${errorText(reason)}. Stored bytes and current draft are unchanged.` }
    }
    setError(storageIssue.message)
    renderControls()
  }
})

async function saveReviewed(replaceUnreadable = false) {
  const recoveryCurrent = () => storageIssue?.kind === 'unreadable' && typeof unreadableRaw === 'string' && unreadableRaw === observedRaw
  if (saving || reviewedDraft !== draft || !navigator.locks || (replaceUnreadable ? !recoveryCurrent() : Boolean(storageIssue))) return
  withdrawPlant()
  const captured = draft, expectedRaw = observedRaw, epoch = ++actionEpoch
  saving = true
  setError()
  renderControls()
  try {
    const result = await persistLockedMixedDraft(
      (_key, run) => navigator.locks.request(PROJECTED_STORAGE_KEY, { mode: 'exclusive' }, run),
      { getItem: key => { if(key!==MIXED_STORAGE_KEY) throw new Error('Wrong draft key.'); return localStorage.getItem(PROJECTED_STORAGE_KEY) },
        setItem: (key,value) => { if(key!==MIXED_STORAGE_KEY) throw new Error('Wrong draft key.'); localStorage.setItem(PROJECTED_STORAGE_KEY,value) } }, expectedRaw, captured,
      () => actionEpoch === epoch && draft === captured && reviewedDraft === captured && (replaceUnreadable ? recoveryCurrent() : !storageIssue),
    )
    // The lock validated and wrote captured's exact bytes. A subsequent local
    // edit may already be dirty; never present the saved old revision as current.
    if (currentStorage() !== result.raw) {
      conflict('The kept mixed checkpoint changed after saving. Restore before saving again.')
      return
    }
    observedRaw = result.raw
    savedPortable = serializeMixedDraft(result.draft)
    storageIssue = undefined
    unreadableRaw = undefined
    if (actionEpoch === epoch && draft === captured) notice.textContent = replaceUnreadable
      ? 'Explicitly replaced the unreadable checkpoint with the exact current draft.'
      : 'Saved exact current draft and complete compiler history in this browser.'
  } catch (reason) {
    try {
      if (currentStorage() !== expectedRaw && observedRaw === expectedRaw) {
        conflict('The kept mixed draft changed. Restore it before saving.')
        return
      }
    } catch { /* The storage-unavailable state remains explicit. */ }
    if (actionEpoch === epoch && draft === captured) setError(`Save refused: ${errorText(reason)}`)
  } finally {
    saving = false
    renderControls()
  }
}
button('save').addEventListener('click', () => { void saveReviewed() })
discard.addEventListener('click', () => {
  if (discard.disabled || discard.hidden) return
  if (window.confirm('Discard the exact unreadable saved checkpoint and replace it with this reviewed private candidate? This cannot recover the old history.')) {
    void saveReviewed(true)
  }
})

button('export').addEventListener('click', () => {
  if (reviewedDraft !== draft) return
  withdrawPlant()
  setError()
  const bytes = serializeMixedDraft(draft)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'ovid-private-projected-mixed-draft.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  notice.textContent = 'Exported portable current draft. Browser checkpoint unchanged.'
})
button('import').addEventListener('click', () => { withdrawPlant(); actionEpoch += 1; file.click() })
file.addEventListener('change', async () => {
  const selected = file.files?.[0]
  file.value = ''
  if (!selected) return
  withdrawPlant()
  const epoch = ++actionEpoch
  setError()
  try {
    if (selected.size > 1024 * 1024) throw new TypeError('Portable private draft exceeds the 1 MiB import limit.')
    const raw = await selected.text()
    if (epoch !== actionEpoch) return
    const imported = restoreMixedDraft(raw, basis)
    if (epoch !== actionEpoch) return
    replaceDraft(imported, [], 'Imported exact private draft and compiler history. Save explicitly to replace the browser checkpoint.')
  } catch (reason) {
    if (epoch !== actionEpoch) return
    setError(`Import refused: ${errorText(reason)}`)
    notice.textContent = 'Import refused; current draft and saved checkpoint are unchanged.'
    renderControls()
  }
})
window.addEventListener('storage', event => {
  if (event.storageArea !== localStorage || (event.key !== PROJECTED_STORAGE_KEY && event.key !== null)) return
  try {
    if (currentStorage() !== observedRaw) conflict('Another tab changed the mixed checkpoint. Restore it before saving.')
  } catch (reason) {
    setError(`Checkpoint storage unavailable: ${errorText(reason)}`)
    renderControls()
  }
})
window.addEventListener('pagehide', () => { withdrawPlant(); actionEpoch += 1; abort?.abort(); active = null })
window.addEventListener('pageshow', event => {
  if (!event.persisted) return
  try {
    if (currentStorage() !== observedRaw) conflict('The mixed checkpoint changed while this page was suspended. Restore it before saving.')
  } catch (reason) { setError(`Checkpoint storage unavailable: ${errorText(reason)}`) }
  renderHistory()
  void analyze()
})

inspectStorage()
renderHistory()
void analyze()
