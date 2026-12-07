import { sha256SemanticFingerprint, stableJsonStringify } from '../../../core/identity.js'

type Rectangle = readonly [number, number, number, number]
type Opening = { id: string; hostId: string; centreMm: number; widthMm: number; sillZMm: number; springZMm: number; crownZMm: number }
export interface WindowReplacementCase {
  schema: 'oas-window-replacement-case/1'
  revision: string
  units: 'mm'
  source: { bindingDigest: string; opening: Opening; wallDepthMm: number; hostLengthMm: number; exteriorGradeZMm: number; wallExteriorYMm: number; datum: string }
  opening: Opening
  frame: { widthMm: number; bottomZMm: number; springZMm: number; crownZMm: number; exteriorFaceQMm: number; depthMm: number }
  interface: { returnInsetMm: number; trimDrawMm: number; trimAvailableDrawMm: number; frameRebateToolWidthMm: number; driverDiameterMm: number; driverReachMm: number; fixingQMm: number; sealCutDepthMm: number; sacrificialBackingMm: number; weatherJointQMm: number; weatherToolReachMm: number; sillUpstandQMm: number; sillUpstandTopZMm: number }
  operation: { direction: 'outward' | 'inward'; sashOrGlazingReleased: boolean; trimRemoved: boolean; boardRemoved: boolean; supportBeforeFixings: boolean; sealsSeparated: boolean; drawMm: number; handlingMarginMm: number }
  access: { roomWorkDepthMm: number; exteriorAvailableDrawMm: number; platformWidthMm: number; platformDepthMm: number; routeWidthMm: number; routeHeightMm: number; weatherAccess: 'candidate-platform' | 'unresolved' }
}
export interface WindowReplacementBasis {
  furniture: readonly { id: string; xywhMm: Rectangle }[]
  neighboringOpenings?: readonly { id: string; centreMm: number; widthMm: number }[]
}
function object(value: unknown): value is Record<string, unknown> { return !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype }
function keys(value: unknown, expected: readonly string[], name: string): asserts value is Record<string, unknown> {
  if (!object(value) || Object.keys(value).length !== expected.length || expected.some(key => !Object.hasOwn(value, key))) throw new TypeError(`WINDOW_REPLACEMENT_INVALID_${name}`)
}
function numbers(value: Record<string, unknown>, names: readonly string[], name: string, positive = true) {
  if (names.some(key => typeof value[key] !== 'number' || !Number.isFinite(value[key]) || (positive && (value[key] as number) < 0))) throw new TypeError(`WINDOW_REPLACEMENT_INVALID_${name}`)
}
const openingFields = ['id', 'hostId', 'centreMm', 'widthMm', 'sillZMm', 'springZMm', 'crownZMm']
export function admitWindowReplacementCase(input: unknown): WindowReplacementCase {
  keys(input, ['schema', 'revision', 'units', 'source', 'opening', 'frame', 'interface', 'operation', 'access'], 'CASE')
  if (input.schema !== 'oas-window-replacement-case/1' || input.units !== 'mm' || typeof input.revision !== 'string' || !input.revision.trim()) throw new TypeError('WINDOW_REPLACEMENT_INVALID_SCHEMA')
  keys(input.source, ['bindingDigest', 'opening', 'wallDepthMm', 'hostLengthMm', 'exteriorGradeZMm', 'wallExteriorYMm', 'datum'], 'SOURCE')
  numbers(input.source, ['wallDepthMm', 'hostLengthMm', 'exteriorGradeZMm', 'wallExteriorYMm'], 'SOURCE', false)
  if (typeof input.source.bindingDigest !== 'string' || !/^[a-f0-9]{64}$/.test(input.source.bindingDigest) || typeof input.source.datum !== 'string') throw new TypeError('WINDOW_REPLACEMENT_INVALID_SOURCE')
  for (const opening of [input.opening, input.source.opening]) {
    keys(opening, openingFields, 'OPENING')
    numbers(opening, ['centreMm', 'widthMm', 'sillZMm', 'springZMm', 'crownZMm'], 'OPENING', false)
    if (typeof opening.id !== 'string' || typeof opening.hostId !== 'string' || !(opening.widthMm as number > 0) || !(opening.springZMm as number > (opening.sillZMm as number)) || !(opening.crownZMm as number > (opening.springZMm as number)) || (opening.crownZMm as number) - (opening.springZMm as number) > (opening.widthMm as number) / 2) throw new TypeError('WINDOW_REPLACEMENT_UNSUPPORTED_ARCH')
  }
  keys(input.frame, ['widthMm', 'bottomZMm', 'springZMm', 'crownZMm', 'exteriorFaceQMm', 'depthMm'], 'FRAME')
  numbers(input.frame, Object.keys(input.frame), 'FRAME')
  if (!(input.frame.widthMm as number > 0) || !(input.frame.depthMm as number > 0) || !(input.frame.springZMm as number > (input.frame.bottomZMm as number)) || !(input.frame.crownZMm as number > (input.frame.springZMm as number)) || (input.frame.crownZMm as number) - (input.frame.springZMm as number) > (input.frame.widthMm as number) / 2) throw new TypeError('WINDOW_REPLACEMENT_UNSUPPORTED_FRAME')
  const interfaceFields = ['returnInsetMm', 'trimDrawMm', 'trimAvailableDrawMm', 'frameRebateToolWidthMm', 'driverDiameterMm', 'driverReachMm', 'fixingQMm', 'sealCutDepthMm', 'sacrificialBackingMm', 'weatherJointQMm', 'weatherToolReachMm', 'sillUpstandQMm', 'sillUpstandTopZMm']
  keys(input.interface, interfaceFields, 'INTERFACE'); numbers(input.interface, interfaceFields, 'INTERFACE')
  keys(input.operation, ['direction', 'sashOrGlazingReleased', 'trimRemoved', 'boardRemoved', 'supportBeforeFixings', 'sealsSeparated', 'drawMm', 'handlingMarginMm'], 'OPERATION')
  const operation = input.operation
  if (!['outward', 'inward'].includes(String(operation.direction)) || ['sashOrGlazingReleased', 'trimRemoved', 'boardRemoved', 'supportBeforeFixings', 'sealsSeparated'].some(key => typeof operation[key] !== 'boolean')) throw new TypeError('WINDOW_REPLACEMENT_INVALID_OPERATION')
  numbers(input.operation, ['drawMm', 'handlingMarginMm'], 'OPERATION')
  const accessFields = ['roomWorkDepthMm', 'exteriorAvailableDrawMm', 'platformWidthMm', 'platformDepthMm', 'routeWidthMm', 'routeHeightMm', 'weatherAccess']
  keys(input.access, accessFields, 'ACCESS'); numbers(input.access, accessFields.filter(key => key !== 'weatherAccess'), 'ACCESS')
  if (accessFields.filter(key => key !== 'weatherAccess').some(key => !(input.access as Record<string, unknown>)[key] || ((input.access as Record<string, unknown>)[key] as number) <= 0)) throw new TypeError('WINDOW_REPLACEMENT_INVALID_ACCESS')
  if (!['candidate-platform', 'unresolved'].includes(String(input.access.weatherAccess))) throw new TypeError('WINDOW_REPLACEMENT_INVALID_WEATHER_ACCESS')
  if (!(input.source.wallDepthMm as number > 0) || !(input.source.hostLengthMm as number > 0)) throw new TypeError('WINDOW_REPLACEMENT_INVALID_HOST')
  const typed = input as unknown as WindowReplacementCase
  if (typed.opening.id !== typed.source.opening.id || typed.opening.hostId !== typed.source.opening.hostId) throw new TypeError('WINDOW_REPLACEMENT_MISSING_OPENING_REFERENCE')
  return JSON.parse(stableJsonStringify(typed)) as WindowReplacementCase
}
function arcRadius(width: number, rise: number) { return (width * width / 4 + rise * rise) / (2 * rise) }
function overlap(a: Rectangle, b: Rectangle) { return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1] }

/** Axis-normal straight removal of a fixed segmental-arch frame; no lift, tilt, capacity or site approval. */
export function deriveWindowReplacement(input: unknown, basis: WindowReplacementBasis) {
  const c = admitWindowReplacementCase(input), o = c.opening, f = c.frame, i = c.interface, a = c.access, task = c.operation
  if (basis.furniture.some(piece => !piece.id || piece.xywhMm.length !== 4 || !piece.xywhMm.every(Number.isFinite) || piece.xywhMm[2] <= 0 || piece.xywhMm[3] <= 0)) throw new TypeError('WINDOW_REPLACEMENT_INVALID_FURNITURE_BASIS')
  const diagnostics: { code: string; severity: 'error' | 'hold'; objectId: string; field: string; message: string }[] = []
  const report = (code: string, field: string, message: string, severity: 'error' | 'hold' = 'error') => diagnostics.push({ code, severity, objectId: o.id, field, message })
  if (o.centreMm - o.widthMm / 2 < 0 || o.centreMm + o.widthMm / 2 > c.source.hostLengthMm) report('WINDOW_REPLACEMENT_HOST_EDGE_CONFLICT', 'opening', 'Opening falls outside the declared host length')
  const neighbors = (basis.neighboringOpenings ?? []).filter(peer => peer.id !== o.id && Math.abs(peer.centreMm - o.centreMm) < (peer.widthMm + o.widthMm) / 2)
  if (neighbors.length) report('WINDOW_REPLACEMENT_OPENING_OVERLAP', 'opening', `Opening overlaps source apertures: ${neighbors.map(peer => peer.id).join(', ')}`)
  const frameBack = f.exteriorFaceQMm + f.depthMm
  const roomFaceY = c.source.wallExteriorYMm - c.source.wallDepthMm
  const toolField: Rectangle = [o.centreMm - o.widthMm / 2 - i.driverDiameterMm, roomFaceY - a.roomWorkDepthMm, o.widthMm + 2 * i.driverDiameterMm, a.roomWorkDepthMm]
  const blockers = basis.furniture.filter(piece => overlap(toolField, piece.xywhMm)).map(piece => piece.id)
  const jambReserve = (o.widthMm - 2 * i.returnInsetMm - f.widthMm) / 2
  const sillReserve = f.bottomZMm - o.sillZMm - i.returnInsetMm
  const openingRadius = arcRadius(o.widthMm, o.crownZMm - o.springZMm)
  const frameRadius = arcRadius(f.widthMm, f.crownZMm - f.springZMm)
  // Permanent arch finish is a NORMAL radius offset, not a vertical subtraction.
  // Distance of a frame cap point to the opening-circle centre has extrema at
  // crown or shoulder: d² = Rf² + delta² + 2*delta*sqrt(Rf²-x²).
  const openingCentreZ = o.crownZMm - openingRadius
  const innerArchRadius = openingRadius - i.returnInsetMm
  const supportedArchDomain = f.springZMm >= openingCentreZ && innerArchRadius > 0
  if (!supportedArchDomain) report('WINDOW_REPLACEMENT_UNSUPPORTED_ARCH_DOMAIN', 'frame.springZMm', 'This bounded cap check requires frame shoulders at or above the raw arch circle centre; lower shoulders need a piecewise jamb/cap method')
  const crownDistance = Math.abs(f.crownZMm - openingCentreZ)
  const shoulderDistance = Math.hypot(f.widthMm / 2, f.springZMm - openingCentreZ)
  const headReserve = innerArchRadius - Math.max(crownDistance, shoulderDistance)
  const innerArchAtShoulder = innerArchRadius >= f.widthMm / 2
    ? openingCentreZ + Math.sqrt(innerArchRadius ** 2 - (f.widthMm / 2) ** 2) : -Infinity
  const headVerticalReserve = Math.min(o.crownZMm - i.returnInsetMm - f.crownZMm, innerArchAtShoulder - f.springZMm)
  if (jambReserve < 0 || sillReserve < 0 || (supportedArchDomain && (headReserve < 0 || headVerticalReserve < 0))) report('WINDOW_REPLACEMENT_FRAME_FIT_CONFLICT', 'opening', `Frame clearance jamb=${jambReserve}, sill=${sillReserve}, arch=${headReserve} mm after retained returns`)
  if (f.exteriorFaceQMm < 0 || frameBack > c.source.wallDepthMm || i.fixingQMm < f.exteriorFaceQMm || i.fixingQMm > frameBack) report('WINDOW_REPLACEMENT_FRAME_DEPTH_CONFLICT', 'frame', 'Frame/fixing falls outside the declared wall/frame depth')
  const fixingReachReserve = i.driverReachMm - (c.source.wallDepthMm - i.fixingQMm)
  const fixingWidthReserve = i.frameRebateToolWidthMm - i.driverDiameterMm
  if (!task.trimRemoved || !task.sashOrGlazingReleased || fixingReachReserve < 0 || fixingWidthReserve < 0) report('WINDOW_REPLACEMENT_FIXING_ACCESS_BLOCKED', 'interface', `Trim and sash/glazing release required; driver reach reserve=${fixingReachReserve}, rebate width reserve=${fixingWidthReserve} mm`)
  if (i.trimAvailableDrawMm < i.trimDrawMm || !task.boardRemoved) report('WINDOW_REPLACEMENT_FIRST_RELEASE_BLOCKED', 'operation', 'Independent trim draw and window-board removal required before frame fixings')
  if (blockers.length) report('WINDOW_REPLACEMENT_ROOM_ACCESS_BLOCKED', 'access.roomWorkDepthMm', `Tool/worker field intersects conservative floor-to-ceiling footprints: ${blockers.join(', ')}`)
  if (!task.supportBeforeFixings || !task.sealsSeparated) report('WINDOW_REPLACEMENT_SEQUENCE_INCOMPLETE', 'operation', 'Independent support must precede fixing release; both air/weather transitions must be separated before draw')
  const backingReserve = i.sacrificialBackingMm - i.sealCutDepthMm
  if (backingReserve < 0) report('WINDOW_REPLACEMENT_PROTECTED_LAYER_CUT', 'interface.sealCutDepthMm', `Cut exceeds declared sacrificial backing by ${-backingReserve} mm`)
  const weatherReachReserve = i.weatherToolReachMm - i.weatherJointQMm
  if (weatherReachReserve < 0) report('WINDOW_REPLACEMENT_WEATHER_JOINT_UNREACHABLE', 'interface.weatherToolReachMm', `Weather joint lies ${-weatherReachReserve} mm beyond cutter reach`)
  if (a.weatherAccess === 'unresolved') report('WINDOW_REPLACEMENT_WEATHER_ACCESS_UNRESOLVED', 'access.weatherAccess', 'No exterior working-platform proposal is declared', 'hold')
  if (task.direction !== 'outward') report('WINDOW_REPLACEMENT_UNSUPPORTED_DIRECTION', 'operation.direction', 'Only outward extraction and exterior staging are supported; an inward collision probe cannot establish an interior replacement operation')
  const requiredDraw = task.direction === 'outward' ? frameBack + task.handlingMarginMm : c.source.wallDepthMm - f.exteriorFaceQMm + task.handlingMarginMm
  const drawReserve = Math.min(task.drawMm, task.direction === 'outward' ? a.exteriorAvailableDrawMm : a.roomWorkDepthMm) - requiredDraw
  if (drawReserve < 0) report('WINDOW_REPLACEMENT_WITHDRAWAL_BLOCKED', 'operation.drawMm', `Straight ${task.direction} withdrawal is short by ${-drawReserve} mm`)
  const sweptQ: readonly [number, number] = task.direction === 'outward' ? [f.exteriorFaceQMm - task.drawMm, frameBack] : [f.exteriorFaceQMm, frameBack + task.drawMm]
  if (i.sillUpstandQMm > sweptQ[0] && i.sillUpstandQMm < sweptQ[1] && i.sillUpstandTopZMm > f.bottomZMm) report('WINDOW_REPLACEMENT_RETAINED_LAYER_CONFLICT', 'interface.sillUpstandQMm', 'Frame swept volume intersects retained sill upstand; no lift/tilt or cutting of the tray is credited')
  const handling = { widthMm: f.widthMm + 2 * task.handlingMarginMm, heightMm: f.crownZMm - f.bottomZMm + 2 * task.handlingMarginMm, depthMm: f.depthMm + 2 * task.handlingMarginMm }
  const stageWidthReserve = a.platformWidthMm - handling.widthMm, stageDepthReserve = a.platformDepthMm - handling.depthMm
  const routeWidthReserve = a.routeWidthMm - handling.widthMm, routeHeightReserve = a.routeHeightMm - handling.heightMm
  if (Math.min(stageWidthReserve, stageDepthReserve, routeWidthReserve, routeHeightReserve) < 0) report('WINDOW_REPLACEMENT_HANDLING_ENVELOPE_CONFLICT', 'access', 'Declared exterior stage/route cannot contain the frame handling envelope; no turn or alternative route credited')
  const changed = stableJsonStringify(c.opening) !== stableJsonStringify(c.source.opening)
  report('WINDOW_REPLACEMENT_PRODUCT_EVIDENCE_UNQUALIFIED', 'frame', 'Actual fixed frame profile, glazing-release/tool access, anchors, packers, loads and installed air/water/thermal performance require their own evidence', 'hold')
  report('WINDOW_REPLACEMENT_PHYSICAL_HANDLING_UNQUALIFIED', 'access', 'Frame mass/centre of gravity, support attachments, people/equipment, platform/ground capacity and safe delivery route are unqualified', 'hold')
  return {
    schema: 'oas-window-replacement-result/1' as const, method: 'oas-straight-arched-frame-renewal/1', units: 'mm', datum: c.source.datum,
    revision: c.revision, caseDigest: sha256SemanticFingerprint(c), source: c.source, opening: o, frame: f, interface: i, access: a,
    geometry: diagnostics.some(d => d.severity === 'error') ? 'REVISE' as const : 'KEEP_CANDIDATE_GEOMETRY' as const,
    acceptance: 'HOLD_ON_NAMED_EVIDENCE' as const, diagnostics,
    dimensions: { openingRadiusMm: openingRadius, frameRadiusMm: frameRadius, jambReserveMm: jambReserve, archDomain: supportedArchDomain ? 'supported-cap' : 'unsupported-piecewise-jamb-cap', headReserveMm: supportedArchDomain ? headReserve : null, headVerticalReserveMm: Number.isFinite(headVerticalReserve) ? headVerticalReserve : null, innerArchRadiusMm: innerArchRadius, sillReserveMm: sillReserve, frameBackQMm: frameBack, fixingReachReserveMm: fixingReachReserve, fixingWidthReserveMm: fixingWidthReserve, backingReserveMm: backingReserve, weatherReachReserveMm: weatherReachReserve, requiredDrawMm: requiredDraw, drawReserveMm: drawReserve, sweptQMm: sweptQ, handling, stageWidthReserveMm: stageWidthReserve, stageDepthReserveMm: stageDepthReserve, routeWidthReserveMm: routeWidthReserve, routeHeightReserveMm: routeHeightReserve, sillAboveAuthoredGradeMm: o.sillZMm - c.source.exteriorGradeZMm, crownAboveAuthoredGradeMm: o.crownZMm - c.source.exteriorGradeZMm },
    plan: { roomFaceYMm: roomFaceY, toolFieldXYWHMm: toolField, blockers, exteriorStageXYWHMm: [o.centreMm - a.platformWidthMm / 2, c.source.wallExteriorYMm, a.platformWidthMm, a.platformDepthMm] },
    evidence: { sourceOpening: changed ? 'WITHDRAWN_FOR_OPENING_EDIT' : 'EXACT_BOUND_OCCURRENCE', fixingCapacity: 'NOT_QUALIFIED', weatherPerformance: 'NOT_QUALIFIED', safeHandling: 'NOT_QUALIFIED', unchangedControl: sha256SemanticFingerprint({ wallDepthMm: c.source.wallDepthMm, frame: c.frame, interface: c.interface }), withdrawn: changed ? ['native opening/arch correspondence', 'native furniture-to-opening access receipt', 'any native frame-sizing applicability'] : [], scope: 'Geometric candidate only; changes recompute geometry and never renew physical/product evidence' },
    operation: [
      'Provide declared interior/exterior work fields, weather protection, independently designed support and staging/delivery route before opening the weather boundary.',
      'Support, release and separately stage sash or glazing as the selected product requires to expose through-frame fixings; remove protruding hardware so the moving bare-frame body fits its declared outline. No whole-glazed-unit handling assumption.',
      'Remove independent screwed trim and window board; expose air seal and fixing heads without cutting the permanent return.',
      'Support frame before releasing fixings/packers; separate sacrificial air and weather transitions within declared backing depth.',
      `Release complete frame; translate ${task.direction} ${task.drawMm} mm without lifting/tilting; retained tray upstand remains outside swept volume only when the check passes.`,
      'Stage and lower/transport the unit through the declared exterior envelope; the geometry check gives no safe lifting or mass acceptance.',
      'Inspect permanent opening, tray/drips and anchor substrate; repair failed retained fabric explicitly, then install independently supported replacement frame/packers/fixings.',
      'Reinstall independently supported sash/glazing and renewed disturbed beads/gaskets as the product requires; renew air/weather seals and backing, restore drainage continuity, reinstate board/trim; verify fixing, operation, air/water duties before removing temporary protection.',
    ],
    retained: ['masonry and arch support', 'sound permanent mineral return', 'sound independently supported sill/tray and head drainage only where untouched and inspected'],
    renewed: ['frame and its sash/glazing/hardware as replacement scope requires', 'disturbed air and weather transitions/backing', 'disturbed packers and fixings subject to inspected substrate', 'local board/trim fixing holes or damaged finish as found'],
  }
}
