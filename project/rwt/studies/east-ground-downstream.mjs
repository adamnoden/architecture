function canonicalReceivingTopology(topology) {
  if (topology == null) return null
  if (!Array.isArray(topology.identities)) throw new TypeError('Expected downstream topology identity records')
  const key = value => {
    if (typeof value !== 'string' || !value.trim()) throw new TypeError('Expected a nonempty downstream topology identity')
    return value.trim().toLowerCase()
  }
  const references = new Map()
  const identities = new Set()
  for (const identity of topology.identities) {
    const id = key(identity?.id)
    if (identities.has(id) || !Array.isArray(identity.aliases)) throw new TypeError('Expected distinct downstream canonical identities and alias arrays')
    identities.add(id)
    for (const reference of [id, ...identity.aliases.map(key)]) {
      if (references.has(reference) && references.get(reference) !== id) throw new TypeError('Ambiguous downstream topology alias')
      references.set(reference, id)
    }
  }
  const resolve = reference => reference === null ? null : references.get(key(reference)) ?? null
  const route = value => {
    if (!value || !['path', 'terminal', 'backwaterDomain'].every(field => Object.hasOwn(value, field)) ||
        (value.path !== null && !Array.isArray(value.path))) {
      throw new TypeError('Expected downstream route path, terminal and backwater domain, with explicit nulls for unknowns')
    }
    return { path: value.path?.map(resolve) ?? null, terminal: resolve(value.terminal), backwaterDomain: resolve(value.backwaterDomain) }
  }
  const high = route(topology.high)
  const low = route(topology.low)
  const allObjects = value => new Set([...(value.path ?? []), value.terminal, value.backwaterDomain].filter(id => id !== null))
  const lowObjects = allObjects(low)
  const sharedObjectIds = [...allObjects(high)].filter(id => lowObjects.has(id))
  const sharedTerminalId = high.terminal === low.terminal ? high.terminal : null
  const sharedBackwaterDomainId = high.backwaterDomain === low.backwaterDomain ? high.backwaterDomain : null
  return { high, low, sharedObjectIds, sharedTerminalId, sharedBackwaterDomainId }
}

/** Bounded rejection screen, mm in the occupied-house datum.
 * This method deliberately has no positive whole-route admission. Finite geometry
 * can falsify independence; authored rectangles and a list of different IDs cannot
 * establish safe disposal or a warning before harm.
 */
export function assessEastGroundDownstream({ source, mouths, expectedDatum, failure = 'none' }) {
  if (typeof expectedDatum !== 'string' || source?.datum !== expectedDatum) throw new TypeError('Downstream geometry datum differs from the occupied warning source')
  if (source?.schema !== 'rwt-east-ground-downstream-rejection/1' ||
      !['none', 'high-blocked', 'low-blocked', 'shared-obstruction'].includes(failure)) {
    throw new TypeError('Expected the source-owned east downstream rejection contract and a known failure case')
  }
  const keys = ['highRouteBeyondMouth', 'lowRouteBeyondMouth', 'sharedDownstreamObjects',
    'separator', 'firstConnectedVulnerableOpening', 'dryEgress', 'drySideInspectionAndClearing']
  if (keys.some(key => !Object.hasOwn(source, key))) throw new TypeError('Missing explicit downstream geometry field; use null for unknown')
  const trial = source.rejectedSensitivity
  if (!trial || ![trial.dividerThicknessMm, trial.dividerCrestZMm, trial.sharedStageZMm].every(Number.isFinite)
      || trial.dividerThicknessMm <= 0) throw new TypeError('Invalid labelled divider sensitivity')
  const pair = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) && value[0] < value[1]
  if (mouths !== null && (!mouths || ['high', 'low'].some(id => {
    const mouth = mouths[id]
    return !mouth || !Number.isFinite(mouth.xMm) || !pair(mouth.yRangeMm) ||
      (mouth.freeDischargeStageUpperExclusiveZMm !== null && !Number.isFinite(mouth.freeDischargeStageUpperExclusiveZMm))
  }))) throw new TypeError('Expected finite receiving mouths with ordered bands and explicit nullable free-discharge bounds')
  const high = mouths?.high ?? null, low = mouths?.low ?? null
  const commonPlane = high && low && high.xMm === low.xMm
  const failures = [], holds = []
  if (failure === 'high-blocked') failures.push('EMERGENCY_RECEIVING_ROUTE_BLOCKED')
  if (failure === 'shared-obstruction') failures.push('SHARED_DOWNSTREAM_OBSTRUCTION')
  // A shared chamber, trench, drain or outfall is a common obstruction boundary.
  if (source.sharedDownstreamObjects === null) holds.push('DOWNSTREAM_RECONNECTION_UNBOUND')
  else if (!Array.isArray(source.sharedDownstreamObjects)) throw new TypeError('Expected downstream shared object IDs or null')
  else if (source.sharedDownstreamObjects.length) failures.push('SHARED_DOWNSTREAM_OBJECT')
  const receiverTopology = canonicalReceivingTopology(source.receiverTopology)
  if (receiverTopology) {
    const { high, low, sharedObjectIds, sharedTerminalId, sharedBackwaterDomainId } = receiverTopology
    if (sharedObjectIds.some(id => id !== sharedTerminalId && id !== sharedBackwaterDomainId)) failures.push('SHARED_DOWNSTREAM_ROUTE_COMPONENT')
    if (sharedTerminalId !== null) failures.push('SHARED_DOWNSTREAM_TERMINAL')
    if (sharedBackwaterDomainId !== null) failures.push('SHARED_DOWNSTREAM_BACKWATER_DOMAIN')
    const incomplete = route => route.path === null || route.path.includes(null) ||
      route.terminal === null || route.backwaterDomain === null
    if (incomplete(high)) holds.push('HIGH_RECEIVER_TOPOLOGY_UNBOUND')
    if (incomplete(low)) holds.push('LOW_RECEIVER_TOPOLOGY_UNBOUND')
  }
  for (const [field, code] of [
    ['highRouteBeyondMouth', 'HIGH_RECEIVING_ROUTE_UNBOUND'],
    ['lowRouteBeyondMouth', 'LOW_RECEIVING_ROUTE_UNBOUND'],
    ['firstConnectedVulnerableOpening', 'FIRST_VULNERABLE_OPENING_UNBOUND'],
    ['dryEgress', 'DRY_EGRESS_UNBOUND'],
    ['drySideInspectionAndClearing', 'DRY_INSPECTION_AND_CLEARING_UNBOUND'],
  ]) {
    if (source[field] === null) holds.push(code)
    // This is a rejection-only contract. Adding geometry requires an explicit
    // review of its supported representation, not an accidental pass by truthiness.
    else holds.push(code.replace('_UNBOUND', '_REQUIRES_REVIEW'))
  }
  let separator = null
  if (source.separator === null) holds.push('CONTINUOUS_SEPARATOR_UNBOUND')
  else {
    const s = source.separator
    if (!pair(s.extentXMm) || !pair(s.extentYMm) || ![s.bottomZMm, s.crestZMm].every(Number.isFinite)
        || s.bottomZMm >= s.crestZMm) throw new TypeError('Expected a finite separator solid')
    const joins = ['upstreamJoinXMm', 'downstreamJoinXMm', 'sealedBedZMm']
    if (joins.some(key => !Object.hasOwn(s, key) || (s[key] !== null && !Number.isFinite(s[key])))) throw new TypeError('Separator joins require finite coordinates or explicit null')
    if (joins.some(key => s[key] === null)) holds.push('SEPARATOR_ENDS_OR_BOTTOM_UNBOUND')
    const upstreamGapMm = s.upstreamJoinXMm === null ? null : s.extentXMm[0] - s.upstreamJoinXMm
    const downstreamGapMm = s.downstreamJoinXMm === null ? null : s.downstreamJoinXMm - s.extentXMm[1]
    const underflowGapMm = s.sealedBedZMm === null ? null : s.bottomZMm - s.sealedBedZMm
    const crestReserveAtSensitivityMm = s.crestZMm - trial.sharedStageZMm
    if (commonPlane && (s.extentYMm[0] < high.yRangeMm[1] || s.extentYMm[1] > low.yRangeMm[0])) failures.push('SEPARATOR_OUTSIDE_INTER_ROUTE_GAP')
    if (upstreamGapMm > 0) failures.push('SEPARATOR_UPSTREAM_END_BYPASS')
    if (downstreamGapMm > 0) failures.push('SEPARATOR_DOWNSTREAM_END_BYPASS')
    if (underflowGapMm > 0) failures.push('SEPARATOR_UNDERFLOW_BYPASS')
    if (crestReserveAtSensitivityMm <= 0) failures.push('SEPARATOR_CREST_REACHED')
    separator = { upstreamGapMm, downstreamGapMm, underflowGapMm, crestReserveAtSensitivityMm }
    holds.push('SEPARATOR_JOIN_CONTINUITY_REQUIRES_REVIEW')
  }
  const gapMm = commonPlane ? low.yRangeMm[0] - high.yRangeMm[1] : null
  if (gapMm !== null && gapMm <= 0) failures.push('RECEIVING_MOUTHS_OVERLAP')
  if (!high || !low) holds.push('COMPARISON_MOUTHS_NOT_PRESENT')
  else if (high.xMm !== low.xMm) holds.push('RECEIVING_MOUTHS_AT_DIFFERENT_BOUNDARIES')
  const trialFreeDischargeReserveMm = high?.freeDischargeStageUpperExclusiveZMm == null ? null
    : high.freeDischargeStageUpperExclusiveZMm - trial.sharedStageZMm
  return {
    schema: 'rwt-east-ground-downstream-rejection-result/1',
    status: failures.length ? 'rejected' : 'withheld', failure,
    mouths, planGapMm: gapMm, separator, ...(receiverTopology ? { receiverTopology } : {}),
    emergencyAvailability: failure === 'high-blocked' || failure === 'shared-obstruction' ? 'rejected' : 'withheld',
    rejectedSensitivity: {
      ...trial,
      dividerReserveMm: trial.dividerCrestZMm - trial.sharedStageZMm,
      highFreeDischargeReserveMm: trialFreeDischargeReserveMm,
      status: trial.dividerCrestZMm <= trial.sharedStageZMm ||
        (trialFreeDischargeReserveMm !== null && trialFreeDischargeReserveMm <= 0) ? 'rejected' : 'withheld',
    },
    failures, holds, independence: failures.some(code => code !== 'EMERGENCY_RECEIVING_ROUTE_BLOCKED') ? 'rejected' : 'withheld',
    firstHarmMarginMm: null, dryExitMarginMm: null, warningBeforeHarm: 'withheld', dryEscape: 'withheld',
    scope: 'Finite receiving boundary rejection only; a plan gap, trial divider or separately named terminals cannot establish independence.',
  }
}
