// Independent native replay of exact browser-captured data; no browser code imported.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beginDesignEdit, applyJoinedWallDesignEdit, replayDesignEdit, editBase, loadDesignDraft, saveDesignDraft, type EditorState } from '../../../compiler/reference-house/current-design/edit.js'
import { compileCurrentDesignBundle } from '../../../compiler/reference-house/current-design/compile.js'
import { inspectNominalGeometry } from '../../../compiler/reference-house/current-design/nominal-geometry.js'
import { inspectHostedOpening } from '../../../compiler/reference-house/construction-bay/opening-inspection.js'
import type { DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import { regionUnionArea } from '../../../compiler/plan-slice/region-area.js'
import { toSquareMetres } from '../../../compiler/units.js'
import { createJoinedWallBasis, restoreJoinedWallDraft, JOINED_WALL_CONSUMERS, serializeJoinedWallDraft } from './persistent-joined-wall-contract.js'
import { readPersistentJoinedWallSource } from './persistent-joined-wall-source.js'

const captureDir = resolve(process.argv[2] ?? '/tmp/ade-persistent-browser-independent')
const evidenceDir = resolve(process.argv[3] ?? '/tmp/ade-persistent-native-cold')
mkdirSync(evidenceDir, { recursive: true })
const phases = ['initial', 'moved', 'reloaded', 'undo', 'redo', 'imported'] as const
const source = readPersistentJoinedWallSource()
const basis = createJoinedWallBasis(source.design, source.sourceRevision)
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const jsonHash = (value: unknown) => hash(JSON.stringify(value))
const bytes = (value: unknown) => JSON.stringify(value)
const read = (file: string) => readFileSync(resolve(captureDir, file), 'utf8')
const write = (file: string, data: string) => writeFileSync(resolve(evidenceDir, file), data)
const eqBytes = (a: unknown, b: unknown, message: string) => assert.equal(bytes(a), bytes(b), message)
const openingRef = { bayId: 'JOINED-CLOAK', level: 'GROUND', hostWallId: 'GROUND/cloak-east', openingId: 'GROUND/cloak-door' } as const

function directMove(state: EditorState, coordinateMm: number) {
  const result = applyJoinedWallDesignEdit(state, {
    schema: 'current-design-edit/1', units: 'mm', base: editBase(state), operations: [{
      kind: 'move-joined-wall', level: 'GROUND', wallId: 'GROUND/cloak-south', coordinateMm,
      incidentWallIds: ['GROUND/cloak-west', 'GROUND/study-east', 'GROUND/cloak-east'],
      adjacentRoomIds: ['GROUND/G-STUDY', 'GROUND/G-CLOAK'], basisDesignJson: JSON.stringify(state.design),
    }],
  }, JOINED_WALL_CONSUMERS)
  assert.equal(result.status, 'applied', result.status === 'rejected' ? result.diagnostic.message : undefined)
  assert.notEqual(result.state, state, 'History contains a no-op')
  return result
}
function directHistory(state: EditorState, direction: 'undo'|'redo') {
  const result = replayDesignEdit(state, editBase(state), direction, JOINED_WALL_CONSUMERS)
  assert.equal(result.status, 'applied', result.status === 'rejected' ? result.diagnostic.message : undefined)
  return result
}
function authoredInterfaces(design: DesignSnapshot) {
  const ground = design.storeys.GROUND
  const rooms = ['GROUND/G-STUDY', 'GROUND/G-CLOAK'].map(id => {
    const room = ground.rooms.find(item => item.id === id)
    assert.ok(room)
    const nominalAreaM2 = toSquareMetres(regionUnionArea(room.boxes.map(({ x, y, width, depth }) => ({ kind:'box2d', x, y, width, height:depth }))))
    return { id: room.id, label: room.label, boxes: room.boxes, nominalAreaM2 }
  })
  const record = ground.openings.find(item => item.id === 'GROUND/cloak-door')
  assert.ok(record)
  assert.equal(record.hostWallId, 'GROUND/cloak-east')
  const host = ground.partitions.find(item => item.id === record.hostWallId)
  assert.ok(host)
  const nativeOpening = inspectHostedOpening(design, openingRef)
  assert.equal(nativeOpening.row.widthMm, record.widthMm)
  assert.deepEqual(nativeOpening.model.plan.nodes.map(node=>node.point), [host.from,host.to].map(([x,y])=>({x,y})))
  return { rooms, opening: { record, host, axisIntervalMm: nativeOpening.row.axisIntervalMm, widthMm: nativeOpening.row.widthMm }, nativeOpening }
}
async function calculateNative(design: DesignSnapshot) {
  const bundle = await compileCurrentDesignBundle(design)
  assert.equal(bundle.plans.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
  assert.deepEqual(bundle.plans.disciplineBindings, [])
  assert.equal(bundle.occupiedServices.status, 'unavailable')
  assert.equal(bundle.selectedWaterEvent.status, 'unavailable')
  for (const held of [bundle.occupiedServices, bundle.selectedWaterEvent]) {
    assert.ok(held.diagnostics.some(item => item.code === 'DOMAIN_REQUIRES_ACCEPTED_SOURCE'))
  }
  assert.equal(bundle.stairCorrespondence, null)
  const ground = bundle.plans.plans.GROUND, first = bundle.plans.plans.FIRST
  const groundSvg = renderDrawingSceneV2Svg(ground), firstSvg = renderDrawingSceneV2Svg(first)
  const authored = authoredInterfaces(design)
  const nominalGeometry = inspectNominalGeometry(design)
  const { diagnostics: _, ...nominalDimensions } = nominalGeometry
  eqBytes(bundle.plans.nominalGeometry, nominalDimensions, 'Native bundle nominal geometry')
  return {
    bundle, groundSvg, firstSvg, nominalGeometry, nativeOpening: authored.nativeOpening,
    receipt: {
      groundHash: jsonHash(ground), firstHash: jsonHash(first),
      groundSvgHash: hash(groundSvg), firstSvgHash: hash(firstSvg),
      rooms: authored.rooms, opening: authored.opening,
    },
  }
}
type Side = Awaited<ReturnType<typeof calculateNative>>['receipt']
type NativeMove = ReturnType<typeof directMove>
type BrowserReceipt = {
  schema: string, sourceRevision: string, sourcePins: Record<string,string>,
  candidateId: string, base: { sessionId:string, revision:number }, timeline:number[], cursor:number,
  documentHash:string, initial:Side, current:Side,
  controls:{ groundChanged:boolean, firstUnchanged:boolean, openingRecordUnchanged:boolean, openingIntervalUnchanged:boolean },
  changes: NativeMove['state']['undo'][number]['changes'], effects: NativeMove['effects'],
  nominalGeometry: ReturnType<typeof inspectNominalGeometry>,
  holds: { domain:string,state:string,reason:string }[],
}
function directReplay(receipt: BrowserReceipt, initial: EditorState, phase: typeof phases[number]) {
  assert.ok(Array.isArray(receipt.timeline) && receipt.timeline.length > 0 && receipt.timeline.length <= 257)
  assert.equal(receipt.timeline[0], basis.initialY)
  assert.ok(Number.isSafeInteger(receipt.cursor) && receipt.cursor >= 0 && receipt.cursor < receipt.timeline.length)
  let state = initial, last: NativeMove | undefined
  for (const y of receipt.timeline.slice(1)) {
    last = directMove(state,y)
    state = last.state
  }
  const target = phase === 'redo' ? receipt.cursor - 1 : receipt.cursor
  assert.ok(target >= 0)
  while (state.undo.length > target) {
    last = directHistory(state,'undo')
    state = last.state
  }
  if (phase === 'redo') {
    last = directHistory(state,'redo')
    state = last.state
  }
  assert.equal(state.undo.length,receipt.cursor)
  assert.equal(state.redo.length,receipt.timeline.length-receipt.cursor-1)
  if (receipt.changes.length || receipt.effects.length) {
    assert.ok(last, 'Browser reported effects without an actual transaction')
    eqBytes(receipt.effects,last.effects,'Browser last transaction effects')
    const distinct = new Map(last.effects.map(effect=>[effect.input.objectId+':'+effect.input.field,effect.input]))
    eqBytes(receipt.changes,[...distinct.values()],'Browser last transaction changes')
  }
  return state
}
const observed: Partial<Record<typeof phases[number], {receipt:BrowserReceipt; raw:string}>> = {}
const results: unknown[] = []
for (const phase of phases) {
  const raw = read(phase+'.document.json'), rawReceipt = read(phase+'.receipt.json')
  const receipt = JSON.parse(rawReceipt) as BrowserReceipt
  observed[phase] = {receipt,raw}
  assert.equal(receipt.schema,'ade-proposed-joined-review/1')
  assert.equal(receipt.sourceRevision,source.sourceRevision)
  eqBytes(receipt.sourcePins,source.sourcePins,phase+' source pins')
  assert.equal(receipt.documentHash,hash(raw))
  assert.ok(receipt.base.sessionId && Number.isSafeInteger(receipt.base.revision) && receipt.base.revision >= 0)
  const loaded = loadDesignDraft(raw,'cold-loaded-'+phase)
  assert.equal(saveDesignDraft(loaded),raw,phase+' actual native document round trip')
  assert.equal(loaded.design.source.id,receipt.candidateId)
  assert.equal(loaded.design.source.state,'candidate')
  const initial = beginDesignEdit(source.design,'cold-replay-'+phase,receipt.candidateId)
  const replayed = directReplay(receipt,initial,phase)
  assert.equal(saveDesignDraft(replayed),raw,phase+' independent operation history vs loaded bytes')
  if (['moved','undo','redo'].includes(phase)) {
    assert.equal(receipt.changes.length,7,phase+' atomic changes')
    assert.ok(receipt.effects.some(effect=>effect.consumerId==='study-fitted' && effect.action==='stale'))
    assert.ok(receipt.effects.some(effect=>effect.consumerId==='cloak-installation-evidence' && effect.action==='stale'))
    assert.ok(!receipt.effects.some(effect=>effect.consumerId==='unrelated-upper'))
  }
  const [before, after] = await Promise.all([calculateNative(initial.design), calculateNative(loaded.design)])
  eqBytes(before.receipt,receipt.initial,phase+' browser initial scene/SVG hashes and authored dimensions')
  eqBytes(after.receipt,receipt.current,phase+' browser current scene/SVG hashes and authored dimensions')
  eqBytes(after.nominalGeometry,receipt.nominalGeometry,phase+' exact native nominal diagnostics')
  eqBytes(before.bundle.plans.plans.FIRST,after.bundle.plans.plans.FIRST,phase+' FIRST scene byte identity')
  eqBytes(initial.design.storeys.FIRST,loaded.design.storeys.FIRST,phase+' FIRST authored identity')
  eqBytes(initial.design.storeys.GROUND.openings,loaded.design.storeys.GROUND.openings,phase+' GROUND opening records')
  eqBytes(initial.design.assemblies,loaded.design.assemblies,phase+' assembly reservation identity')
  eqBytes(initial.design.coverage,loaded.design.coverage,phase+' coverage holds')
  eqBytes(before.nativeOpening.row,after.nativeOpening.row,phase+' native opening row unchanged')
  eqBytes(before.nativeOpening.model.cutout.rect,after.nativeOpening.model.cutout.rect,phase+' native cutout unchanged')
  assert.deepEqual(after.nativeOpening.row.axisIntervalMm,[1700,2500])
  assert.equal(after.nativeOpening.row.widthMm,800)
  assert.deepEqual(after.nativeOpening.sourceBindings,[])
  const y = receipt.timeline[receipt.cursor]
  assert.deepEqual(after.nativeOpening.model.plan.nodes[0].point,{x:4800,y})
  eqBytes(before.nativeOpening.model.plan.nodes[1],after.nativeOpening.model.plan.nodes[1],phase+' remote host end unchanged')
  for (const level of ['GROUND','FIRST'] as const) for (const family of ['rooms','partitions','openings'] as const) {
    eqBytes(initial.design.storeys[level][family].map(item=>item.id),loaded.design.storeys[level][family].map(item=>item.id),phase+' linked identities')
  }
  const delta = (y-basis.initialY)*1400/1_000_000
  assert.ok(Math.abs(after.receipt.rooms[0].nominalAreaM2-before.receipt.rooms[0].nominalAreaM2-delta)<1e-9)
  assert.ok(Math.abs(after.receipt.rooms[1].nominalAreaM2-before.receipt.rooms[1].nominalAreaM2+delta)<1e-9)
  eqBytes(receipt.controls,{
    groundChanged:before.receipt.groundHash!==after.receipt.groundHash,
    firstUnchanged:true, openingRecordUnchanged:true, openingIntervalUnchanged:true,
  },phase+' browser controls')
  assert.equal(receipt.controls.groundChanged,y!==basis.initialY)
  for (const [domain,coverage] of Object.entries(loaded.design.coverage)) {
    assert.deepEqual(receipt.holds.find(item=>item.domain===domain),{domain,state:coverage.state,reason:coverage.reason})
  }
  for (const domain of ['occupied-services','selected-water-event','stair-correspondence','study-fitted','cloak-installation-evidence']) {
    assert.ok(receipt.holds.some(item=>item.domain===domain&&item.state==='withheld'&&item.reason.length>0),phase+' missing withheld '+domain)
  }
  for (const [side,native] of [['initial',before],['current',after]] as const) {
    write(phase+'.'+side+'.GROUND.svg',native.groundSvg)
    write(phase+'.'+side+'.FIRST.svg',native.firstSvg)
  }
  results.push({
    phase, candidateId:receipt.candidateId, browserBase:receipt.base, timeline:receipt.timeline,cursor:receipt.cursor,y,
    browserDocumentHash:hash(raw), browserReceiptHash:hash(rawReceipt), nativeBundleHash:jsonHash(after.bundle),
    initial:before.receipt,current:after.receipt, controls:receipt.controls, nominalGeometry:after.nominalGeometry,
    nativeOpening:{row:after.nativeOpening.row,cutout:after.nativeOpening.model.cutout.rect,hostNodes:after.nativeOpening.model.plan.nodes},
    nativeHolds:{planStatus:after.bundle.plans.status,planDiagnostics:after.bundle.plans.diagnostics,disciplineBindings:after.bundle.plans.disciplineBindings,
      occupiedServices:after.bundle.occupiedServices,selectedWaterEvent:after.bundle.selectedWaterEvent,stairCorrespondence:after.bundle.stairCorrespondence},
    effects:receipt.effects,
  })
  console.log('COLD EXACT',phase,y,after.receipt.groundHash,after.receipt.firstHash)
}
const initial = observed.initial!, moved = observed.moved!, reloaded = observed.reloaded!, undone = observed.undo!, redone = observed.redo!, imported = observed.imported!
assert.equal(initial.raw,undone.raw,'Undo returns the exact original native document')
for (const item of [reloaded,redone,imported]) assert.equal(item.raw,moved.raw,'Reload/Redo/import returns exact moved document')
assert.equal(initial.receipt.base.sessionId,moved.receipt.base.sessionId)
assert.notEqual(moved.receipt.base.sessionId,reloaded.receipt.base.sessionId)
assert.equal(reloaded.receipt.base.sessionId,undone.receipt.base.sessionId)
assert.notEqual(redone.receipt.base.sessionId,imported.receipt.base.sessionId)
assert.equal(new Set(phases.map(phase=>observed[phase]!.receipt.candidateId)).size,1,'All captures retain same linked candidate ID')
const rawPortable = read('portable.json'), portable = JSON.parse(rawPortable) as {document:string,sourceRevision:string,timeline:number[],cursor:number}
const restored = restoreJoinedWallDraft(rawPortable,basis,'cold-portable')
const nativePortable = loadDesignDraft(portable.document,'cold-portable-native')
assert.equal(saveDesignDraft(nativePortable),portable.document)
assert.equal(saveDesignDraft(restored.editor),portable.document)
assert.equal(portable.document,imported.raw)
assert.equal(serializeJoinedWallDraft(restored),rawPortable)
assert.equal(portable.sourceRevision,source.sourceRevision)
assert.deepEqual(restored.timeline,portable.timeline)
assert.equal(restored.cursor,portable.cursor)
const manifest = { schema:'ade-proposed-joined-cold/1', sourceRevision:source.sourceRevision,sourcePins:source.sourcePins,
  phases:results, portable:{hash:hash(rawPortable),nativeDocumentHash:hash(portable.document),timeline:portable.timeline,cursor:portable.cursor},
  exactRollback:true, exactReloadRedoImport:true,
}
write('cold-manifest.json',JSON.stringify(manifest,null,2)+'\n')
console.log('PASS six exact browser documents: cold-manifest.json',hash(JSON.stringify(manifest,null,2)+'\n'))
