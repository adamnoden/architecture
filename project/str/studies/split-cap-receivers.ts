import type { calculateSteelPrecast } from '../../../compiler/reference-house/current-design/steel-precast-kernel.js'
import { signedSimpleBeamStatics } from '../../../compiler/reference-house/current-design/beam-statics-kernel.js'
import { transverseCapErection } from '../../../compiler/reference-house/current-design/transverse-cap-kernel.js'
import { auditWholeFloorGravity, type GravityOrigin, type GravityCut, type GravityCouple } from '../../../compiler/reference-house/current-design/whole-floor-gravity-kernel.js'

// Single unselected detail, dimensions in mm. See split-cap-receivers.md.
export const splitHeadTrial = { plateMm: 20, steelKgM3: 7850, seatWidthMm: 110, settingEachMm: 4, excludeDoorProjection: true }
type XY = readonly [number, number]
type Load = Pick<GravityCut, 'originId' | 'atXYMm' | 'permanentKn' | 'variableKn'>
const lintel = 'service-spine-bridge', cap = 'plant-intermediate-bridge'
const overlap = 'unjoined-cap-lintel-overlap/'
const oldSteel = new Set(['steel/' + lintel, 'steel/' + cap, 'steel/plant-intermediate-cap-west-tail', 'steel/plant-intermediate-cap-east-tail'])
const oldSeats = new Set(['pad/service-spine-bridge/seat-0/beam-seat', lintel + '/ideal-end-1-seat-held-at-cap-clash',
  cap + '/ideal-west-seat-held', cap + '/ideal-east-pier-plan-cut'])
const xy = (along: number, station: number, normal: number): XY => along === 0 ? [station, normal] : [normal, station]

/** Replace both intersecting heads in a copy of the split gravity ledger.
 * Resultants preserve force and both first moments only, never member envelopes. */
export function compareSplitHeads(r: ReturnType<typeof calculateSteelPrecast>, v: typeof splitHeadTrial) {
  const g = r.wholeFloorGravity, t = r.transverseCapBoundary, spine = r.masonryServiceSpine
  if (!t || !spine || g.status !== 'computed-boundary-ledger' || !g.splitCapComparison?.junction.coplanarServiceLintelEnvelopeOverlap
    || r.settings.upperWallEdits.walls.length || r.settings.upperEnvelopeCore || r.rearEndPlate) throw Error('Expected unedited split NS comparison with intersecting stock')
  if (![v.plateMm, v.steelKgM3, v.seatWidthMm, v.settingEachMm].every(x => Number.isFinite(x) && x > 0)) throw Error('Positive trial inputs required')
  const service = r.beams.find(b => b.id === lintel), arch = r.beams.find(b => b.id === cap)
  if (!service || !arch) throw Error('Missing door or arch head')
  const s = r.settings, ub = s.sections.lintel, uc = arch.section
  const [west, east] = spine.geometry.sourceWallCoreXMm
  const [south, north] = [service.a[1], service.b[1]], [doorS, doorN] = spine.geometry.doorYMm
  const [start, end] = t.geometry.capExtentXMm, [cut] = t.geometry.bridgePhysicalCutsXMm
  const [archW, archE] = t.geometry.archXMm, y = t.geometry.axisYMm
  const axis = west + v.seatWidthMm / 2, gap = cut - axis - ub.widthMm / 2
  const seat = s.padstoneLengthMm, a = south + seat / 2, b = north - seat / 2
  const [nominalC, d] = t.geometry.bridgeReactionCentresXMm
  const [coreS, coreN] = t.geometry.sourceCoreYMm
  // Ground-wall holes are plan exclusions. Do not infer spandrel action or
  // a physical void at the seat elevation from their XY intersection.
  const projectedDepth = Math.max(0, Math.min(coreN, doorN) - Math.max(coreS, doorS))
  const nominalWest = nominalC - seat / 2, nominalEast = nominalC + seat / 2
  const projectedWidth = Math.max(0, Math.min(nominalEast, east) - Math.max(nominalWest, west))
  const projectionMm2 = projectedDepth * projectedWidth
  const bearingStart = v.excludeDoorProjection && projectionMm2 > 0 ? east : nominalWest
  const c = (bearingStart + nominalEast) / 2
  const westBed = {
    nominalProjectionMm2: projectionMm2, boundsXYXYMm: [bearingStart, coreS, nominalEast, coreN],
    lengthMm: nominalEast - bearingStart, stockShortfallMm: bearingStart - nominalWest,
    overhangMm: bearingStart - cut, openingTransferRequired: bearingStart < east && projectionMm2 > 0,
  }
  const plateS = y - uc.widthMm / 2, plateN = y + uc.widthMm / 2
  if (!t.geometry.finitePierGeometryScreen || a + seat / 2 > doorS || b - seat / 2 < doorN
    || nominalWest !== cut || bearingStart >= nominalEast || nominalEast > archW || d - seat / 2 < archE || plateS < south || plateN > north
    || axis >= start || start >= cut || cut >= east || east >= archW) throw Error('Unsupported pier or opening geometry')
  const cuts = g.terminalCuts.filter(o => !oldSeats.has(o.receiverId) && !oldSteel.has(o.originId)
    && !o.receiverId.startsWith(overlap) && !o.receiverId.startsWith('plant-intermediate-cap-tail/'))
  const roots = g.origins.filter(o => !oldSteel.has(o.id))
  const couples: GravityCouple[] = [...g.unresolvedCoupleObligations]
  const doorRows: Load[] = [], archRows: Load[] = []
  // Previously projected entries retain their existing upstream couples.
  for (const id of [lintel, cap]) {
    const transfer = g.beamTransfers.find(m => m.id === id)
    if (!transfer) throw Error('Missing whole-floor head actions')
    const rows = id === lintel ? doorRows : archRows
    for (const l of transfer.loads) if (!oldSteel.has(l.originId)) {
      rows.push({ ...l, atXYMm: [(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2] })
    }
  }
  // Recover held actions once. The old west tail now crosses the gap on
  // the plate, from the UB axis to the UC contact line at the wall face.
  const seam: Load[] = []
  for (const l of g.terminalCuts) {
    if (oldSteel.has(l.originId)) continue
    if (l.receiverId === overlap + lintel) doorRows.push(l)
    else if (l.receiverId === overlap + cap || l.receiverId.startsWith('plant-intermediate-cap-tail/')) archRows.push(l)
    else if (l.receiverId === overlap + 'plant-intermediate-cap-tail') {
      const [x, yy] = l.atXYMm
      if (x < start || x > cut || yy < plateS || yy > plateN) throw Error('West entry outside T plate')
      seam.push(l)
      const share = (x - axis) / (east - axis)
      doorRows.push({ ...l, atXYMm: [axis, yy], permanentKn: l.permanentKn * (1 - share), variableKn: l.variableKn * (1 - share) })
      archRows.push({ ...l, atXYMm: [east, yy], permanentKn: l.permanentKn * share, variableKn: l.variableKn * share })
    }
  }
  if (!seam.length || g.origins.filter(o => oldSteel.has(o.id)).length !== oldSteel.size) throw Error('Missing split head stock or west entries')
  // The T blank is two disjoint rectangles. The door leg carries its own
  // width to the UB. The full east overhang now belongs to the arch beam.
  const stock: GravityOrigin[] = []
  function add(rows: Load[], name: string, kg: number, atXYMm: XY) {
    const id = 'trial/' + name, permanentKn = kg * .00981
    stock.push({ id, permanentKn, variableKn: 0, atXYMm, kind: 'steel-selfweight', basis: 'Trial head stock' })
    rows.push({ originId: id, atXYMm, permanentKn, variableKn: 0 })
    return permanentKn
  }
  const kgMm2 = v.steelKgM3 * v.plateMm / 1e9
  add(doorRows, 'UB', ub.massKgM * (north - south) / 1000, [axis, (south + north) / 2])
  add(doorRows, 'door-plate', kgMm2 * (north - south) * (east - west), [(west + east) / 2, (south + north) / 2])
  const capG = add(archRows, 'UC', uc.massKgM * (end - cut) / 1000, [(cut + end) / 2, y])
  const plateG = add(archRows, 'arch-plate', kgMm2 * (end - east) * uc.widthMm, [(east + end) / 2, y])
  function distribute(id: string, rows: Load[], along: number, normal: number, lo: number, hi: number, seats: XY) {
    const reaction = (l: Load, kn: number) => signedSimpleBeamStatics(hi - lo, [],
      [{ atMm: l.atXYMm[along] - lo, kn }], [seats[0] - lo, seats[1] - lo]).summary.reactionsKn
    const ends = seats.map(station => ({ atXYMm: xy(along, station, normal), permanentKn: 0, variableKn: 0 }))
    const prior = couples.filter(q => q.interfaceId === id + '/transverse-load-entry')
    const free = {
      permanentKnm: prior.reduce((n, q) => n + q.permanentFirstMomentsKnm[1 - along], 0),
      variableKnm: prior.reduce((n, q) => n + q.variableFirstMomentsKnm[1 - along], 0),
    }
    for (const l of rows) {
      const gg = reaction(l, l.permanentKn), qq = reaction(l, l.variableKn)
      const arm = (l.atXYMm[1 - along] - normal) / 1000
      const mg = arm * l.permanentKn, mq = arm * l.variableKn
      free.permanentKnm += mg
      free.variableKnm += mq
      couples.push({ originId: l.originId, interfaceId: 'trial/' + id, permanentFirstMomentsKnm: xy(along, 0, mg), variableFirstMomentsKnm: xy(along, 0, mq) })
      ends.forEach((e, i) => {
        e.permanentKn += gg[i]
        e.variableKn += qq[i]
        cuts.push({ originId: l.originId, receiverId: 'trial/' + id + '/' + i, atXYMm: e.atXYMm,
          permanentKn: gg[i], variableKn: qq[i], status: 'unlocated-cut', openingTransferRequired: id === cap && i === 0 && westBed.openingTransferRequired })
      })
    }
    return { ends, free }
  }
  const door = distribute(lintel, doorRows, 1, axis, south, north, [a, b])
  const transverse = distribute(cap, archRows, 0, y, cut, end, [c, d])
  const audit = auditWholeFloorGravity([...roots, ...stock], cuts, couples)
  if (audit.maximumAbsoluteResidualKnOrKnm > 1e-8) throw Error('Incomplete head substitution')
  const core = t.geometry.sourceCoreYMm[1] - t.geometry.sourceCoreYMm[0]
  const erection = transverseCapErection(t.erection.sourceEnvelope, core, capG + plateG)
  const bareErection = transverseCapErection(t.erection.sourceEnvelope, core, capG)
  // The bed may be offset from the complete head in either transverse direction.
  // At zero reserve the compression resultant lies on the edge, not on a finite bed.
  const edgeReserve = (stage: typeof erection) => Math.min(...stage.cases.map(sample =>
    core / 2 - v.settingEachMm - Math.abs(sample.eccentricityMm)))
  const gallery = r.stability.bodies.find(b => b.id === 'south-east-gallery/P1')
  if (!gallery || gallery.normalAxis !== 0 || !gallery.cases.length) throw Error('Missing gallery placement cases')
  const lengths = gallery.cases.map(position => {
    const left = Math.max(west, gallery.rect[0] + position.shiftMm)
    const right = Math.min(east, gallery.rect[2] + position.shiftMm)
    return Math.max(0, right - left)
  })
  return { axis, gap, westBed, clearanceReserveMm: gap - s.layout.steelSideClearanceMm,
    seatGapMm: bearingStart - west - v.seatWidthMm,
    flangeAndBedSpacingOnly: ub.widthMm + 2 * v.settingEachMm <= v.seatWidthMm
      && Math.min(cut, bearingStart) - west - v.seatWidthMm > 2 * v.settingEachMm && gap > 2 * v.settingEachMm,
    galleryBearingAfterLossMm: Math.min(...lengths),
    trimOnlyRemainingMm: archW - (service.a[0] + service.section.widthMm / 2 + s.layout.steelSideClearanceMm),
    soffitMarginMm: r.section.topBearingSteelTopMm - v.plateMm - Math.max(ub.depthMm, uc.depthMm) - s.soffitReserveMm - s.groundCeilingMm,
    door, transverse, seam, stock, audit, erection,
    bareErection, bareEdgeReserveMm: edgeReserve(bareErection), platedEdgeReserveMm: edgeReserve(erection),
    capacityAccepted: false, assembledJointAccepted: false }
}
