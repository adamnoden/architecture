import { admitDesignSnapshot, lookupDesignWall, type AssemblyId, type DesignSnapshot, type StoreyId, type StoreyObjectId } from './snapshot.js'
import { inspectNominalGeometry } from './nominal-geometry.js'

type Point = readonly [number, number]
type EntityId = StoreyObjectId | AssemblyId
type RoomBox = DesignSnapshot['storeys'][StoreyId]['rooms'][number]['boxes'][number]
type Field = 'widthMm' | 'centreMm' | 'depthMm' | 'from' | 'to' | 'boxes'
type FieldValue = number | Point | readonly RoomBox[]

export interface EditBase {
  readonly sessionId: string
  readonly revision: number
}

export interface FieldReference {
  readonly objectId: EntityId
  readonly field: Field
}

interface Change extends FieldReference {
  readonly before: FieldValue
  readonly after: FieldValue
}

export interface EditConsumer {
  readonly id: string
  readonly kind: 'view' | 'evidence'
  readonly dependsOn: readonly FieldReference[]
}

interface HistoryEntry {
  readonly before: DesignSnapshot
  readonly after: DesignSnapshot
  readonly changes: readonly Change[]
}

export interface EditorState extends EditBase {
  readonly design: DesignSnapshot
  readonly undo: readonly HistoryEntry[]
  readonly redo: readonly HistoryEntry[]
}

interface HostedOpeningRef {
  readonly level: StoreyId
  readonly openingId: StoreyObjectId
  readonly hostWallId: StoreyObjectId
}

export type EditOperation =
  | (HostedOpeningRef & { readonly kind: 'resize-opening'; readonly widthMm: number })
  | (HostedOpeningRef & { readonly kind: 'move-opening'; readonly centreMm: number })
  | { readonly kind: 'move-wall'; readonly level: StoreyId; readonly wallId: StoreyObjectId; readonly coordinateMm: number }
  | { readonly kind: 'set-assembly-depth'; readonly assemblyId: AssemblyId; readonly depthMm: number }

export interface EditTransaction {
  readonly schema: 'current-design-edit/1'
  readonly units: 'mm'
  readonly base: EditBase
  readonly operations: readonly EditOperation[]
}

type ErrorCode = 'invalid-transaction' | 'unsupported-operation' | 'stale-base' | 'missing-opening' | 'host-mismatch'
  | 'missing-wall' | 'unsupported-topology' | 'missing-assembly' | 'geometry-invalid' | 'history-empty'

class Rejection extends Error {
  constructor(readonly code: ErrorCode, message: string, readonly objectIds: readonly EntityId[] = []) { super(message) }
}

type Effect = { readonly consumerId: string; readonly action: 'recompute' | 'stale'; readonly input: Change }

type EditResult =
  | { readonly status: 'applied'; readonly state: EditorState; readonly effects: readonly Effect[] }
  | { readonly status: 'rejected'; readonly state: EditorState; readonly diagnostic: Readonly<{
    code: ErrorCode; severity: 'error'; message: string; objectIds: readonly EntityId[]; base: EditBase
  }> }

function newSession(design: DesignSnapshot, sessionId: string): EditorState {
  if (!sessionId.trim()) throw new TypeError('A distinct edit session ID is required')
  return { sessionId, revision: 0, design, undo: [], redo: [] }
}

/** Fork an admitted document into a candidate with its own source ID. */
export function beginDesignEdit(input: unknown, sessionId: string, draftId: string) {
  const source = admitDesignSnapshot(input)
  if (source.source.id === draftId) throw new TypeError('Choose a new draft source ID')
  return newSession(admitDesignSnapshot({ ...source, source: { kind: 'contrast-specimen', id: draftId, state: 'candidate' } }), sessionId)
}

/** Persist the candidate document. A loaded document starts a fresh edit session. */
export function saveDesignDraft(state: EditorState) {
  return JSON.stringify({ schema: 'current-design-draft/1', design: state.design })
}

export function loadDesignDraft(json: string, sessionId: string) {
  return newSession(admitSavedDesignDraft(JSON.parse(json)), sessionId)
}

export function admitSavedDesignDraft(saved: unknown) {
  if (!isRecord(saved, ['schema', 'design']) || saved.schema !== 'current-design-draft/1') {
    throw new TypeError('Unknown saved draft format')
  }
  const design = admitDesignSnapshot(saved.design)
  if (design.source.state !== 'candidate') throw new TypeError('Saved drafts require candidate scope')
  return design
}

export function editBase({ sessionId, revision }: EditBase): EditBase {
  return { sessionId, revision }
}

export function sameEditBase(a: EditBase, b: EditBase) {
  return a.sessionId === b.sessionId && a.revision === b.revision
}

function assertBase(state: EditorState, base: EditBase) {
  if (!sameEditBase(state, base)) throw new Rejection('stale-base', 'Request belongs to a different edit revision')
}

function rejected(state: EditorState, error: Rejection): EditResult {
  const { code, message, objectIds } = error
  return { status: 'rejected', state, diagnostic: { code, severity: 'error', message, objectIds, base: editBase(state) } }
}

function isRecord(input: unknown, keys: readonly string[]): input is Record<string, unknown> {
  return input !== null && typeof input === 'object' && Object.getPrototypeOf(input) === Object.prototype
    && Object.keys(input).length === keys.length && keys.every(key => Object.hasOwn(input, key))
}

function isBase(input: unknown): input is EditBase {
  return isRecord(input, ['sessionId', 'revision']) && typeof input.sessionId === 'string' && input.sessionId.trim().length > 0
    && typeof input.revision === 'number' && Number.isSafeInteger(input.revision) && input.revision >= 0
}

function isLevel(value: unknown): value is StoreyId {
  return value === 'GROUND' || value === 'FIRST'
}

function isId(value: unknown, scope: string): value is string {
  return typeof value === 'string' && value.startsWith(scope + '/') && /^[A-Za-z0-9_-]+$/.test(value.slice(scope.length + 1))
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && !Object.is(value, -0)
}

function parseOperation(input: unknown): EditOperation {
  const kind = input && typeof input === 'object' && 'kind' in input ? input.kind : undefined
  switch (kind) {
    case 'resize-opening':
    case 'move-opening': {
      const field = kind === 'resize-opening' ? 'widthMm' : 'centreMm'
      if (isRecord(input, ['kind', 'level', 'openingId', 'hostWallId', field]) && isLevel(input.level)
        && isId(input.openingId, input.level) && isId(input.hostWallId, input.level)
        && isFiniteNumber(input[field]) && (kind !== 'resize-opening' || input[field] > 0)) return input as unknown as EditOperation
      break
    }
    case 'move-wall':
      if (isRecord(input, ['kind', 'level', 'wallId', 'coordinateMm']) && isLevel(input.level)
        && isId(input.wallId, input.level) && isFiniteNumber(input.coordinateMm)) return input as unknown as EditOperation
      break
    case 'set-assembly-depth':
      if (isRecord(input, ['kind', 'assemblyId', 'depthMm']) && isId(input.assemblyId, 'assembly')
        && isFiniteNumber(input.depthMm) && input.depthMm > 0) return input as unknown as EditOperation
      break
    default:
      throw new Rejection('unsupported-operation', 'Editor does not support this operation')
  }
  throw new Rejection('invalid-transaction', 'Edit has invalid fields, identifiers or millimetre values')
}

function affected(changes: readonly Change[], consumers: readonly EditConsumer[]): Effect[] {
  return consumers.flatMap(consumer => changes
    .filter(change => consumer.dependsOn.some(input => input.objectId === change.objectId && input.field === change.field))
    .map(input => ({ consumerId: consumer.id, action: consumer.kind === 'view' ? 'recompute' : 'stale', input })))
}

function updateStorey(design: DesignSnapshot, level: StoreyId, value: DesignSnapshot['storeys'][StoreyId]) {
  return { ...design, storeys: { ...design.storeys, [level]: value } }
}

function rect(a: Point, b: Point) {
  return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) }
}

function meets(a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) {
  return a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1
}

function moveWall(design: DesignSnapshot, edit: Extract<EditOperation, { kind: 'move-wall' }>, changes: Change[]) {
  const { level, wallId, coordinateMm } = edit
  const storey = design.storeys[level]
  const wall = storey.partitions.find(item => item.id === wallId)
  if (!wall) {
    try { lookupDesignWall(design, level, wallId) } catch { throw new Rejection('missing-wall', 'Wall was not found on this storey', [wallId]) }
    throw new Rejection('unsupported-topology', 'Envelope and court hosts remain fixed in this editor', [wallId])
  }
  const normal = wall.from[0] === wall.to[0] ? 0 : 1
  if (wall.from[normal] === coordinateMm) return design
  const translate = ([x, y]: Point): Point => normal === 0 ? [coordinateMm, y] : [x, coordinateMm]
  const from = translate(wall.from)
  const to = translate(wall.to)
  const sweep = rect(wall.from, to)
  const { widthMm, depthMm, court } = design.envelope
  const courtBox = rect([court.x, court.y], [court.x + court.width, court.y + court.depth])
  if (sweep.x0 <= 0 || sweep.y0 <= 0 || sweep.x1 >= widthMm || sweep.y1 >= depthMm || meets(sweep, courtBox)
    || storey.partitions.some(other => other.id !== wallId && meets(sweep, rect(other.from, other.to)))) {
    throw new Rejection('unsupported-topology', 'Only free-standing translations with a clear swept path are supported', [wallId])
  }
  changes.push({ objectId: wallId, field: 'from', before: wall.from, after: from }, { objectId: wallId, field: 'to', before: wall.to, after: to })
  return updateStorey(design, level, { ...storey, partitions: storey.partitions.map(item => item.id === wallId ? { ...item, from, to } : item) })
}

function applyOperation(design: DesignSnapshot, edit: EditOperation, changes: Change[]): DesignSnapshot {
  if (edit.kind === 'move-wall') return moveWall(design, edit, changes)
  if (edit.kind === 'set-assembly-depth') {
    const { assemblyId, depthMm } = edit
    const assembly = design.assemblies.find(item => item.id === assemblyId)
    if (!assembly) throw new Rejection('missing-assembly', 'Assembly was not found', [assemblyId])
    changes.push({ objectId: assemblyId, field: 'depthMm', before: assembly.depthMm, after: depthMm })
    return { ...design, assemblies: design.assemblies.map(item => item.id === assemblyId ? { ...item, depthMm } : item) }
  }

  const { level, openingId, hostWallId } = edit
  const storey = design.storeys[level]
  const opening = storey.openings.find(item => item.id === openingId)
  if (!opening) throw new Rejection('missing-opening', 'Opening was not found on this storey', [openingId])
  if (opening.hostWallId !== hostWallId) throw new Rejection('host-mismatch', 'Opening has a different host', [openingId, hostWallId])
  const field = edit.kind === 'move-opening' ? 'centreMm' : 'widthMm'
  const after = edit.kind === 'move-opening' ? edit.centreMm : edit.widthMm
  changes.push({ objectId: openingId, field, before: opening[field], after })
  return updateStorey(design, level, { ...storey, openings: storey.openings.map(item => item.id === openingId ? { ...item, [field]: after } : item) })
}

function netChanges(changes: readonly Change[]) {
  const net = new Map<string, Change>()
  for (const change of changes) {
    const key = change.objectId + ':' + change.field
    const earlier = net.get(key)
    net.set(key, earlier ? { ...change, before: earlier.before } : change)
  }
  return [...net.values()].filter(({ before, after }) => JSON.stringify(before) !== JSON.stringify(after))
}

export function applyDesignEdit(state: EditorState, input: unknown, consumers: readonly EditConsumer[]): EditResult {
  try {
    if (!isRecord(input, ['schema', 'units', 'base', 'operations']) || input.schema !== 'current-design-edit/1'
      || input.units !== 'mm' || !isBase(input.base) || !Array.isArray(input.operations) || !input.operations.length) {
      throw new Rejection('invalid-transaction', 'Expected a versioned, nonempty transaction in mm with a base revision')
    }
    assertBase(state, input.base)
    const operations = input.operations.map(parseOperation)
    const changes: Change[] = []
    let edited = state.design
    for (const operation of operations) edited = applyOperation(edited, operation, changes)
    try { edited = admitDesignSnapshot(edited) } catch (error) {
      throw new Rejection('geometry-invalid', error instanceof Error ? error.message : 'Geometry validation failed', [...new Set(changes.map(change => change.objectId))])
    }
    const net = netChanges(changes)
    if (!net.length) return { status: 'applied', state, effects: [] }
    const record = { before: state.design, after: edited, changes: net }
    return {
      status: 'applied', effects: affected(net, consumers),
      state: { ...state, revision: state.revision + 1, design: edited, undo: [...state.undo, record], redo: [] },
    }
  } catch (error) {
    if (error instanceof Rejection) return rejected(state, error)
    throw error
  }
}

export function replayDesignEdit(state: EditorState, base: EditBase, direction: 'undo' | 'redo', consumers: readonly EditConsumer[]): EditResult {
  if (!sameEditBase(state, base)) return rejected(state, new Rejection('stale-base', 'History request belongs to a different revision'))
  const record = state[direction].at(-1)
  if (!record) return rejected(state, new Rejection('history-empty', 'There is no edit to restore'))
  const undoing = direction === 'undo'
  const changes = undoing ? record.changes.map(change => ({ ...change, before: change.after, after: change.before })) : record.changes
  return {
    status: 'applied', effects: affected(changes, consumers),
    state: {
      ...state, revision: state.revision + 1, design: undoing ? record.before : record.after,
      undo: undoing ? state.undo.slice(0, -1) : [...state.undo, record],
      redo: undoing ? [...state.redo, record] : state.redo.slice(0, -1),
    },
  }
}

/** Cheap nominal geometry check. The editor retains a well-formed candidate with a finding. */
export function inspectDraftGeometry(state: EditorState) {
  const geometry = inspectNominalGeometry(state.design)
  return { ...geometry, diagnostics: geometry.diagnostics.map(finding => ({ ...finding, base: editBase(state) })) } as const
}

export type JoinedWallOperation = { readonly kind: 'move-joined-wall'; readonly level: StoreyId; readonly wallId: StoreyObjectId; readonly coordinateMm: number; readonly incidentWallIds: readonly StoreyObjectId[]; readonly adjacentRoomIds: readonly StoreyObjectId[]; readonly basisDesignJson: string }

function parseJoinedWall(input: unknown): JoinedWallOperation {
  if (isRecord(input, ['kind','level','wallId','coordinateMm','incidentWallIds','adjacentRoomIds','basisDesignJson'])
    && input.kind === 'move-joined-wall' && isLevel(input.level) && isId(input.wallId, input.level) && isFiniteNumber(input.coordinateMm)
    && Array.isArray(input.incidentWallIds) && input.incidentWallIds.every(id => isId(id, input.level as StoreyId))
    && new Set(input.incidentWallIds).size === input.incidentWallIds.length
    && Array.isArray(input.adjacentRoomIds) && input.adjacentRoomIds.every(id => isId(id, input.level as StoreyId))
    && new Set(input.adjacentRoomIds).size === input.adjacentRoomIds.length
    && typeof input.basisDesignJson === 'string') return input as unknown as JoinedWallOperation
  throw new Rejection('unsupported-operation', 'Expected a registered joined wall request')
}

/** V1 admits one registered joined partition topology; derive all geometry from the live admitted candidate. */
function moveJoinedWall(design: DesignSnapshot, edit: JoinedWallOperation, changes: Change[]) {
  const { level, wallId, coordinateMm: nextY } = edit
  const fail = (msg: string): never => { throw new Rejection('unsupported-topology', msg, [wallId]) }
  if (design.source.state !== 'candidate' || edit.basisDesignJson !== JSON.stringify(design))
    throw new Rejection('stale-base', 'Joined wall request belongs to a different candidate document', [wallId])
  if (level !== 'GROUND' || wallId !== 'GROUND/cloak-south') fail('No registered joined-wall topology for this wall')
  const s = design.storeys[level]
  const getWall = (id: StoreyObjectId) => s.partitions.find(w => w.id === id) ?? fail('Missing registered wall '+id)
  const target = getWall(wallId), west = getWall('GROUND/cloak-west'), east = getWall('GROUND/cloak-east'), south = getWall('GROUND/study-east')
  const [x0,y] = target.from, [x1,y1] = target.to
  if (y !== y1 || x0 >= x1) fail('Registered selected wall must be west-to-east horizontal')
  const samePoint = (a: Point,b: Point) => a[0] === b[0] && a[1] === b[1]
  const sameIds = (a: readonly string[],b: readonly string[]) => a.length===b.length && [...a].sort().join('|') === [...b].sort().join('|')
  const remote = (wall: typeof target, end: Point): Point => {
    if (samePoint(wall.from,end)) return wall.to
    if (samePoint(wall.to,end)) return wall.from
    return fail('Incident wall has no matching endpoint')
  }
  const contacts = s.partitions.filter(w => w.id !== target.id && meets(rect(target.from,target.to),rect(w.from,w.to)))
  const ids = [west.id,east.id,south.id]
  if (!sameIds(contacts.map(w=>w.id),ids) || !sameIds(edit.incidentWallIds,ids))
    fail('Incomplete or unsupported endpoint/interior incidence')
  const wEnd = remote(west,target.from), eEnd = remote(east,target.to), sEnd = remote(south,target.to)
  const top=wEnd[1], bottom=sEnd[1]
  if (wEnd[0]!==x0 || eEnd[0]!==x1 || sEnd[0]!==x1 || eEnd[1]!==top || !(bottom<y && y<top))
    fail('Registered incident direction/continuation changed')
  if (!(bottom<nextY && nextY<top)) fail('Joined translation collapses an incident wall or room')
  const sweep=rect([x0, Math.min(y,nextY)],[x1,Math.max(y,nextY)])
  const {widthMm,depthMm,court}=design.envelope
  if(sweep.x0<=0||sweep.y0<=0||sweep.x1>=widthMm||sweep.y1>=depthMm||meets(sweep,rect([court.x,court.y],[court.x+court.width,court.y+court.depth])))
    fail('Joined sweep enters envelope or court')
  if(s.partitions.some(w=>w.id!==target.id&&!ids.includes(w.id)&&meets(sweep,rect(w.from,w.to))))
    fail('Joined sweep meets an unregistered wall')
  if(s.openings.some(o=>o.hostWallId===target.id)) fail('Selected moving wall cannot host apertures in this registered operation')
  const roomIds=['GROUND/G-STUDY','GROUND/G-CLOAK'] as const
  if(!sameIds(edit.adjacentRoomIds,roomIds)) fail('Incomplete or wrong room incidence')
  const getRoom=(id:StoreyObjectId)=>s.rooms.find(r=>r.id===id)??fail('Missing registered room '+id)
  const study=getRoom(roomIds[0]), cloak=getRoom(roomIds[1])
  if(study.boxes.length!==2||cloak.boxes.length!==1) fail('Registered room decomposition changed')
  // Infer lower and upper Study rectangles using their exact shared boundary, not caller-derived endpoints.
  const lower=study.boxes.find(b=>b.y===bottom&&b.y+b.depth===y&&b.x+b.width===x1)
  const upper=study.boxes.find(b=>b.y===y&&b.y+b.depth===top&&b.x+b.width===x0)
  const c=cloak.boxes[0]
  if(!lower||!upper||lower===upper||lower.x!==upper.x||lower.x>=x0||
      c.x!==x0||c.y!==y||c.x+c.width!==x1||c.y+c.depth!==top)
    return fail('Room boundary decomposition no longer matches the registered wall topology')
  // Union is a single unchanged rectangle; all four edges are derived from admitted boxes and incident walls.
  const intersectsInterior=(a:RoomBox,b:RoomBox)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.depth&&b.y<a.y+a.depth
  const reservation={x:lower.x,y:bottom,width:x1-lower.x,depth:top-bottom}
  if(s.rooms.some(r=>!roomIds.some(id=>id===r.id)&&r.boxes.some(b=>intersectsInterior(b,reservation))))
    fail('Other room enters registered combined reservation')
  const studyBoxes=study.boxes.map(b=>b===lower?{...b,depth:nextY-bottom}:{...b,y:nextY,depth:top-nextY})
  const cloakBoxes=[{...c,y:nextY,depth:top-nextY}]
  // Exact pre/post rectangle union and strict positive dimensions follow from equal outer bounds and shared break.
  const area=(boxes:readonly RoomBox[])=>boxes.reduce((sum,b)=>sum+b.width*b.depth,0)
  const before=[...study.boxes,...cloak.boxes], after=[...studyBoxes,...cloakBoxes]
  const valid=(boxes:readonly RoomBox[])=>boxes.every((a,i)=>a.width>0&&a.depth>0&&boxes.every((b,j)=>i===j||!intersectsInterior(a,b)))
  if(!valid(before)||!valid(after)||area(before)!==area(after)||area(after)!==reservation.width*reservation.depth)
    fail('Room reservation union is not conserved exactly')
  const moved=(p:Point):Point=>[p[0],nextY]
  const partitions=s.partitions.map(w=>{
    const from=w.id===wallId||ids.includes(w.id)&& (samePoint(w.from,target.from)||samePoint(w.from,target.to))?moved(w.from):w.from
    const to=w.id===wallId||ids.includes(w.id)&& (samePoint(w.to,target.from)||samePoint(w.to,target.to))?moved(w.to):w.to
    if(w.from!==from) changes.push({objectId:w.id,field:'from',before:w.from,after:from})
    if(w.to!==to) changes.push({objectId:w.id,field:'to',before:w.to,after:to})
    return {...w,from,to}
  })
  changes.push({objectId:study.id,field:'boxes',before:study.boxes,after:studyBoxes},{objectId:cloak.id,field:'boxes',before:cloak.boxes,after:cloakBoxes})
  // Whole-document admission after return checks every affected host's strict aperture bounds, positive walls, IDs and envelope.
  return updateStorey(design,level,{...s,partitions,rooms:s.rooms.map(r=>r.id===study.id?{...r,boxes:studyBoxes}:r.id===cloak.id?{...r,boxes:cloakBoxes}:r)})
}

/** Private nominal transaction. The ordinary public edit vocabulary stays closed. */
export function applyJoinedWallDesignEdit(state: EditorState, input: unknown, consumers: readonly EditConsumer[]): EditResult {
  try {
    if (!isRecord(input, ['schema', 'units', 'base', 'operations']) || input.schema !== 'current-design-edit/1'
      || input.units !== 'mm' || !isBase(input.base) || !Array.isArray(input.operations) || input.operations.length !== 1) {
      throw new Rejection('invalid-transaction', 'Expected exactly one joined wall operation in mm with a base revision')
    }
    assertBase(state, input.base)
    const operation = parseJoinedWall(input.operations[0])
    const changes: Change[] = []
    const candidate = moveJoinedWall(state.design, operation, changes)
    let edited: DesignSnapshot
    try { edited = admitDesignSnapshot(candidate) } catch (error) {
      throw new Rejection('geometry-invalid', error instanceof Error ? error.message : 'Geometry validation failed', [...new Set(changes.map(change => change.objectId))])
    }
    const net = netChanges(changes)
    if (!net.length) return { status: 'applied', state, effects: [] }
    const record = { before: state.design, after: edited, changes: net }
    return {
      status: 'applied', effects: affected(net, consumers),
      state: { ...state, revision: state.revision + 1, design: edited, undo: [...state.undo, record], redo: [] },
    }
  } catch (error) {
    if (error instanceof Rejection) return rejected(state, error)
    throw error
  }
}
