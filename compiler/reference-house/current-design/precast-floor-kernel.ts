import type { SteelPrecastGeometry, SteelPrecastSettings } from './steel-precast-kernel.js'

export interface PrecastLayoutSettings {
  readonly schema: 'str-precast-layout-settings/1'
  readonly moduleWidthMm: number
  readonly jointMm: number
  readonly minimumHollowcoreWidthMm: number
  readonly minimumHollowcoreLengthMm: number
  readonly nominalMasonryBearingMm: number
  readonly solidConcreteWeightKnM3: number
  readonly steelSideClearanceMm: number
  readonly useWideEntranceBeams: boolean
}
export function admitPrecastLayoutSettings(input: unknown): PrecastLayoutSettings {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected precast layout settings')
  const v = input as Record<string, unknown>
  if (Object.keys(v).sort().join(',') !== 'jointMm,minimumHollowcoreLengthMm,minimumHollowcoreWidthMm,moduleWidthMm,nominalMasonryBearingMm,schema,solidConcreteWeightKnM3,steelSideClearanceMm,useWideEntranceBeams'
    || v.schema !== 'str-precast-layout-settings/1' || typeof v.useWideEntranceBeams !== 'boolean'
    || Object.entries(v).some(([k, x]) => !['schema', 'useWideEntranceBeams'].includes(k) && (typeof x !== 'number' || !Number.isFinite(x) || x <= 0))) {
    throw new TypeError('Unsupported explicit precast layout settings')
  }
  const s = v as unknown as PrecastLayoutSettings
  if (s.jointMm >= s.minimumHollowcoreWidthMm || s.minimumHollowcoreWidthMm > s.moduleWidthMm || s.nominalMasonryBearingMm > 300) throw new TypeError('Unsupported unit or bearing dimensions')
  return structuredClone(s)
}
export type Rect = readonly [number, number, number, number]
export interface FloorSupport {
  readonly id: string; readonly axis: 'x' | 'y'; readonly atMm: number; readonly extentMm: readonly [number, number]
  readonly widthMm: number; readonly material: 'steel' | 'masonry'; readonly opposed: boolean
  readonly source: string; readonly openingsMm: readonly (readonly number[])[]
}
export interface PrecastBay {
  readonly id: string; readonly direction: 'EW' | 'NS'; readonly supports: readonly [string, string]
  readonly crossMm: readonly [number, number]
}
interface CoverageCell { rect: Rect; areaM2: number; kind: string; references: string[] }
/** Merge only identical allocations; retain exact edges and stable receiver references. */
function mergeCells(input: CoverageCell[]) {
  let cells = input
  for (let pass = 0; pass < 2; pass++) for (const axis of [0, 1]) {
    const other = 1 - axis, groups = new Map<string, CoverageCell[]>()
    for (const cell of cells) {
      const key = JSON.stringify([cell.kind, cell.references, cell.rect[other], cell.rect[other + 2]])
      groups.set(key, [...(groups.get(key) ?? []), cell])
    }
    cells = [...groups.values()].flatMap(group => {
      const rows = group.sort((a, b) => a.rect[axis] - b.rect[axis]), out: CoverageCell[] = []
      for (const row of rows) {
        const prior = out.at(-1)
        if (prior && Math.abs(prior.rect[axis + 2] - row.rect[axis]) < 1e-7) {
          const rect = [...prior.rect] as [number, number, number, number]; rect[axis + 2] = row.rect[axis + 2]
          out[out.length - 1] = { ...prior, rect, areaM2: area(rect) }
        } else out.push({ ...row })
      }
      return out
    })
  }
  return cells.sort((a, b) => a.kind.localeCompare(b.kind) || a.rect[0] - b.rect[0] || a.rect[1] - b.rect[1])
}
const area = (r: Rect) => (r[2] - r[0]) * (r[3] - r[1]) / 1e6
const inside = (x: number, y: number, r: Rect) => x > r[0] - 1e-7 && x < r[2] - 1e-7 && y > r[1] - 1e-7 && y < r[3] - 1e-7
const xyxy = (r: readonly number[]): Rect => [r[0], r[1], r[0] + r[2], r[1] + r[3]]
const supportRect = (p: FloorSupport): Rect => p.axis === 'x'
  ? [p.atMm - p.widthMm / 2, p.extentMm[0], p.atMm + p.widthMm / 2, p.extentMm[1]]
  : [p.extentMm[0], p.atMm - p.widthMm / 2, p.extentMm[1], p.atMm + p.widthMm / 2]

/** Retain full nominal modules; share a short remainder between the final two units. */
export function partitionPrecastWidth(widthMm: number, s: PrecastLayoutSettings) {
  if (!Number.isFinite(widthMm) || widthMm <= s.jointMm) throw new TypeError('Precast bay is narrower than its joint')
  const count = Math.ceil(widthMm / s.moduleWidthMm)
  const pitches = Array.from({ length: count }, (_, i) => i < count - 1 ? s.moduleWidthMm : widthMm - (count - 1) * s.moduleWidthMm)
  if (count > 1 && pitches[count - 1] - s.jointMm < s.minimumHollowcoreWidthMm) {
    pitches[count - 2] = pitches[count - 1] = (pitches[count - 2] + pitches[count - 1]) / 2
  }
  let start = s.jointMm / 2
  return pitches.map(pitch => { const part = { fromMm: start, widthMm: pitch - s.jointMm }; start += pitch; return part })
}

/** Located topology from the occupied house. No RC forces or resistance flags enter this method. */
export function precastFloorTopology(g: SteelPrecastGeometry, s: SteelPrecastSettings) {
  const l = s.layout, [west, south, east, north] = g.floorEnvelopeXYXYMm
  const masonrySpine = s.serviceSpineSupport !== 'steel-cap'
  const splitEast = s.serviceSpineSupport === 'masonry-ns-east-split'
  const spineSupportId = masonrySpine ? 'service-spine-wall' : 'service-spine-cap'
  const field = (id: string) => { const f = g.floorFields.find(v => v.id === id); if (!f) throw new Error(`Missing floor field ${id}`); return f.rectangleXYXYMm }
  const wall = (id: string) => { const w = g.floorSupportWalls.find(v => v.id === id); if (!w) throw new Error(`Missing floor support wall ${id}`); return w }
  const beam = (id: string) => { const b = g.beams.find(v => v.id === id); if (!b) throw new Error(`Missing floor beam ${id}`); return b }
  const courtW = field('west-stair-gallery')[2], courtE = field('east-gallery')[0], courtS = field('south-W-gallery')[3], courtN = field('above-loggia')[1]
  const loggiaW = field('above-loggia')[0], loggiaE = field('above-loggia')[2], core = g.eastArchReceiver.coreWidthMm
  const stairX = g.stair.footprintXYWHMm[0] + g.stair.footprintXYWHMm[2] + s.stairBeamOffsetFromVoidMm
  const entryW = beam('entrance-west').a[0], entryE = beam('entrance-east').a[0], spine = beam('bath-north').a[0]
  const headerY = g.stair.bearingAxesYMm[0], rearY = g.rearReceivingWall.axisYMm, rearEastY = wall('rear-east').a[1]
  const supports: FloorSupport[] = []
  const add = (id: string, axis: 'x' | 'y', atMm: number, extentMm: readonly [number, number], widthMm: number,
    material: FloorSupport['material'], opposed: boolean, source: string, openingsMm: readonly (readonly number[])[] = []) => {
    supports.push({ id, axis, atMm, extentMm, widthMm, material, opposed, source, openingsMm }); return id
  }
  add('outer-west', 'x', west, [south - core / 2, north + core / 2], core, 'masonry', false, 'occupied outer core', g.stair.allWestOpeningsYMm)
  add('outer-east', 'x', east, [south - core / 2, north + core / 2], core, 'masonry', false, 'occupied outer core', g.eastArchReceiver.allOpeningsYMm)
  add('outer-south', 'y', south, [west - core / 2, east + core / 2], core, 'masonry', false, 'occupied outer core', g.floorOuterOpenings.south)
  add('outer-north', 'y', north, [west - core / 2, east + core / 2], core, 'masonry', false, 'occupied outer core', g.floorOuterOpenings.north)
  add('court-west', 'x', courtW, [courtS, courtN], core, 'masonry', false, 'occupied court core', g.floorOuterOpenings.courtWest)
  add('court-east', 'x', courtE, [courtS, courtN], core, 'masonry', false, 'occupied court core', g.floorOuterOpenings.courtEast)
  add('court-south', 'y', courtS, [courtW, courtE], core, 'masonry', false, 'occupied court core', g.floorOuterOpenings.courtSouth)
  for (const id of ['study-cloak-north', 'wc-north', 'rear-east']) {
    const w = wall(id)
    add(id, 'y', w.a[1], [w.a[0], w.b[0]], w.core[1] - w.core[0], 'masonry', false, id, w.holes)
  }
  add('study-north-cap', 'y', wall('study-L-north').a[1], [west, stairX], s.sections.floor.widthMm, 'steel', true,
    'ordinary UC over study-L-north; east end joins stair trimmer', wall('study-L-north').holes)
  add(spineSupportId, 'x', spine, [south, rearEastY], masonrySpine ? wall('service-spine').core[1] - wall('service-spine').core[0] : s.sections.floor.widthMm,
    masonrySpine ? 'masonry' : 'steel', !masonrySpine,
    masonrySpine ? 'single-sided source masonry; actual local door lintel remains' : 'ordinary UC on service-spine; bridge its actual opening', wall('service-spine').holes)
  const directPortal = s.portalBearing.support === 'masonry-padstones'
  const loggiaWestSupport = directPortal ? 'loggia-west-weather' : 'loggia-west-cap'
  const loggiaEastSupport = directPortal ? 'loggia-east-weather' : 'loggia-east-cap'
  for (const [id, x, source] of [[loggiaWestSupport, loggiaW, 'loggia-west-weather'], [loggiaEastSupport, loggiaE, 'loggia-east-weather']] as const) {
    const w = wall(source); add(id, 'x', x, [w.a[1], north], directPortal ? w.core[1] - w.core[0] : s.sections.floor.widthMm,
      directPortal ? 'masonry' : 'steel', true, source, w.holes)
  }
  const wet = beam('rear-wet')
  add('rear-wet', 'x', wet.a[0], [wet.a[1], wet.b[1]], s.sections.floor.widthMm, 'steel', true, 'rear-wet steel beam')
  const entrySection = l.useWideEntranceBeams ? s.sections.floor : s.sections.edge
  for (const [id, x] of [['entrance-west', entryW], ['entrance-east', entryE]] as const) add(id, 'x', x, [south, courtS], entrySection.widthMm, 'steel', true, 'entrance steel beam')
  add('stair-edge', 'x', stairX, [wall('study-cloak-north').a[1], rearY], s.sections.edge.widthMm, 'steel', false, 'two steel spans and the straight post')
  const headerWest = west + Math.max(0, s.sections.lintel.widthMm / 2 + s.fireSideMm - core / 2)
  add('stair-header', 'y', headerY, [headerWest, stairX], s.sections.floor.widthMm, 'steel', true, 'stair upper header; opposed precast flight end')
  const bays: PrecastBay[] = []
  const bay = (id: string, direction: PrecastBay['direction'], a: string, b: string, lo: number, hi: number) => bays.push({ id, direction, supports: [a, b], crossMm: [lo, hi] })
  const stairEastUnitStart = stairX - s.sections.edge.widthMm / 2 + s.bearingToleranceEachMm
  bay('south-west', 'NS', 'outer-south', 'study-north-cap', west, wall('study-L-return').a[0])
  bay('south-west-front', 'NS', 'outer-south', 'study-cloak-north', wall('study-L-return').a[0], entryW)
  bay('south-east-front', 'NS', 'outer-south', 'wc-north', entryE, spine)
  bay('west-arrival', 'NS', 'study-north-cap', 'stair-header', headerWest, stairEastUnitStart - l.jointMm / 2)
  bay('south-west-gallery', 'EW', 'stair-edge', 'entrance-west', wall('study-cloak-north').core[1], courtS)
  bay('south-east-gallery', 'EW', 'entrance-east', spineSupportId, wall('wc-north').core[1], courtS)
  bay('south-west-corner', 'EW', 'stair-edge', 'court-west', courtS, headerY)
  const northColdFace = courtN - beam('portal-court').wallCoreMm / 2
  bay('west-gallery', 'EW', 'stair-edge', 'court-west', headerY, northColdFace)
  bay('west-gallery-north', 'EW', 'stair-edge', loggiaWestSupport, northColdFace, rearY)
  bay('east-gallery', 'EW', 'court-east', spineSupportId, courtS, northColdFace)
  bay('east-gallery-north', 'EW', loggiaEastSupport, spineSupportId, northColdFace, rearEastY)
  const bathY = beam('bath-north').a[1], halfBath = s.sections.floor.widthMm / 2
  if (masonrySpine) {
    const eastLimit = east - Math.max(0, s.sections.lintel.widthMm / 2 + s.fireSideMm - core / 2)
    if (splitEast) {
      const crossWall = wall('plant-intermediate-arch')
      add('plant-intermediate-cap', 'y', crossWall.a[1], [spine, eastLimit], s.sections.floor.widthMm, 'steel', true,
        'short UC head on actual transverse wall; local bridge over retained arch', crossWall.holes)
      bay('east-south', 'NS', 'outer-south', 'plant-intermediate-cap', wall('service-spine').core[1], eastLimit)
      bay('east-plant-bath', 'NS', 'plant-intermediate-cap', 'bath-north', wall('service-spine').core[1], eastLimit)
    } else bay('east-south', 'NS', 'outer-south', 'bath-north', wall('service-spine').core[1], eastLimit)
    bay('east-bath-north', 'NS', 'bath-north', 'rear-east', wall('service-spine').core[1], eastLimit)
  } else {
    bay('east-south', 'EW', spineSupportId, 'outer-east', south, bathY - halfBath)
    bay('east-bath-north', 'EW', spineSupportId, 'outer-east', bathY + halfBath, rearEastY)
  }
  bay('north-west-outer', 'EW', 'outer-west', 'rear-wet', rearY, north)
  bay('north-west-inner', 'EW', 'rear-wet', loggiaWestSupport, rearY, north)
  const loggiaStart = courtN + s.sections.portal.widthMm / 2, loggiaEnd = north - s.sections.portal.widthMm / 2
  bay('over-loggia', 'EW', loggiaWestSupport, loggiaEastSupport, loggiaStart + l.steelSideClearanceMm - l.jointMm / 2, loggiaEnd - l.steelSideClearanceMm + l.jointMm / 2)
  bay('north-east', 'NS', 'rear-east', 'outer-north', loggiaE, east)
  bay('entrance-bridge', 'EW', 'entrance-west', 'entrance-east', g.entranceVoidXYWHMm[1] + g.entranceVoidXYWHMm[3], courtS)
  const portalRects: Rect[] = [courtN, north].map(y => [loggiaW, y - s.sections.portal.widthMm / 2, loggiaE, y + s.sections.portal.widthMm / 2])
  const bathEnd = east - Math.max(0, s.sections.lintel.widthMm / 2 + s.fireSideMm - core / 2)
  const bathHead: Rect = masonrySpine ? [spine, bathY, spine, bathY] : [spine, bathY - halfBath, bathEnd, bathY + halfBath]
  add('bath-north', 'y', bathY, [masonrySpine ? wall('service-spine').core[0] : spine, bathEnd], s.sections.floor.widthMm, 'steel', masonrySpine,
    masonrySpine ? 'bath transfer; opposed NS floor pieces' : 'bath-north transfer; direct head-block weight only')
  const courtColdSide: Rect = [courtW + core / 2, courtS + core / 2, courtE - core / 2, courtN - g.beams.find(b => b.id === 'portal-court')!.wallCoreMm / 2]
  const sideGroutRects: Rect[] = [[loggiaW, loggiaStart, loggiaE, loggiaStart + l.steelSideClearanceMm],
    [loggiaW, loggiaEnd - l.steelSideClearanceMm, loggiaE, loggiaEnd]]
  const portalBedRect: Rect = [loggiaW, northColdFace, loggiaE, courtN + beam('portal-court').wallCoreMm / 2]
  const stairArrival: Rect = [g.stair.flightCentreXMm[1] - g.stair.finishedFlightWidthBeforeRailMm / 2, headerY,
    g.stair.flightCentreXMm[1] + g.stair.finishedFlightWidthBeforeRailMm / 2, g.stair.footprintXYWHMm[1]]
  return { supports, bays, portalRects, bathHead, courtColdSide, entrySection, sideGroutRects, portalBedRect, stairArrival }
}

/** A finite unit/bearing take-off and gravity ledger; it does not design prestress, reinforcement, ties or openings. */
export function calculatePrecastFloor(g: SteelPrecastGeometry, s: SteelPrecastSettings) {
  const l = admitPrecastLayoutSettings(s.layout), t = precastFloorTopology(g, s)
  const diagnostics: { code: string; objectId: string; detail: string }[] = []
  const get = (id: string) => { const v = t.supports.find(p => p.id === id); if (!v) throw new Error(`Missing support ${id}`); return v }
  const makeEnd = (support: FloorSupport, left: boolean) => {
    const sign = left ? 1 : -1
    if (support.material === 'masonry') return support.atMm + sign * (support.widthMm / 2 - l.nominalMasonryBearingMm)
    return support.atMm + sign * (support.opposed ? s.opposedJointMm / 2 : -support.widthMm / 2 + s.bearingToleranceEachMm)
  }
  const unitFields: { id: string; rect: Rect }[] = []
  const units = t.bays.flatMap(bay => {
    const [a, b] = bay.supports.map(get), expected = bay.direction === 'EW' ? 'x' : 'y'
    if (a.axis !== expected || b.axis !== expected || a.atMm >= b.atMm || bay.crossMm[0] >= bay.crossMm[1]) throw new TypeError(`Unsupported floor bay ${bay.id}`)
    const start = makeEnd(a, true), end = makeEnd(b, false), lengthMm = end - start
    const rect = (lo: number, hi: number): Rect => bay.direction === 'EW' ? [start, lo, end, hi] : [lo, start, hi, end]
    unitFields.push({ id: bay.id, rect: rect(...bay.crossMm) })
    return partitionPrecastWidth(bay.crossMm[1] - bay.crossMm[0], l).map((part, index) => {
      const crossStart = bay.crossMm[0] + part.fromMm, crossEnd = crossStart + part.widthMm
      const id = `${bay.id}/P${index + 1}`, footprint = rect(crossStart, crossEnd)
      const type = part.widthMm >= l.minimumHollowcoreWidthMm && lengthMm >= l.minimumHollowcoreLengthMm ? 'hollowcore' as const : 'solid-precast' as const
      const bearings = [a, b].map((p, i) => {
        const lo = Math.max(start, p.atMm - p.widthMm / 2), hi = Math.min(end, p.atMm + p.widthMm / 2)
        const nominalMm = Math.max(0, hi - lo), afterPositionLossMm = nominalMm - s.bearingToleranceEachMm
        const finiteExtent = crossStart >= p.extentMm[0] - 1e-7 && crossEnd <= p.extentMm[1] + 1e-7
        const fit = nominalMm >= (p.material === 'steel' ? s.nominalSteelBearingMm + s.bearingToleranceEachMm : l.nominalMasonryBearingMm) - 1e-7 && finiteExtent
        if (!fit) diagnostics.push({ code: 'PRECAST_BEARING_GEOMETRY_FAIL', objectId: id, detail: `${p.id}: ${nominalMm.toFixed(2)} mm seat; finite support ${finiteExtent}` })
        return { supportId: p.id, side: i, nominalMm, afterPositionLossMm, centreMm: (lo + hi) / 2,
          finiteExtent, geometryScreen: fit, resistanceAccepted: false as const }
      })
      const areaM2 = area(footprint), selfWeightKnM2 = type === 'hollowcore' ? s.plankSelfWeightKnM2 : s.plankDepthMm / 1000 * l.solidConcreteWeightKnM3
      const permanentKn = areaM2 * (selfWeightKnM2 + s.finishLoadKnM2), variableKn = areaM2 * s.imposedLoadKnM2
      const spanMm = bearings[1].centreMm - bearings[0].centreMm, centroid = (start + end) / 2
      if (spanMm <= 0) throw new TypeError(`Nonpositive unit bearing span ${id}`)
      const rightFraction = (centroid - bearings[0].centreMm) / spanMm
      const reactions = bearings.map((p, i) => ({ supportId: p.supportId, bearingCentreMm: p.centreMm, crossMm: [crossStart, crossEnd] as const,
        permanentKn: permanentKn * (i ? rightFraction : 1 - rightFraction), variableKn: variableKn * (i ? rightFraction : 1 - rightFraction) }))
      const ultimateKn = s.permanentFactor * permanentKn + s.variableFactor * variableKn, q = ultimateKn / lengthMm
      const x = start + (1 - rightFraction) * lengthMm
      const momentKnm = (ultimateKn * (1 - rightFraction) * (x - bearings[0].centreMm) - q * (x - start) ** 2 / 2) / 1000
      return { id, bayId: bay.id, direction: bay.direction, type, rect: footprint, widthMm: part.widthMm, lengthMm, bearingSpanMm: spanMm,
        areaM2, selfWeightKnM2, permanentKn, variableKn, floorOnlyUltimateMomentKnm: momentKnm, bearings, reactions,
        productResistanceAndLiftingAccepted: false as const }
    })
  })
  const referenceDomain = g.floorEnvelopeXYXYMm as Rect
  const domain: Rect = [Math.min(referenceDomain[0], ...unitFields.map(f => f.rect[0])), Math.min(referenceDomain[1], ...unitFields.map(f => f.rect[1])),
    Math.max(referenceDomain[2], ...unitFields.map(f => f.rect[2])), Math.max(referenceDomain[3], ...unitFields.map(f => f.rect[3]))]
  const holes = [xyxy(g.courtXYWHMm), xyxy(g.entranceVoidXYWHMm), xyxy(g.stair.footprintXYWHMm)]
  const wallRects: Rect[] = g.floorSupportWalls.map(w => w.a[0] === w.b[0] ? [w.core[0], w.a[1], w.core[1], w.b[1]] : [w.a[0], w.core[0], w.b[0], w.core[1]])
  const supportRects = t.supports.map(supportRect)
  const liningRects: Rect[] = [...wallRects, ...supportRects.filter((_, i) => t.supports[i].material === 'masonry')].map(r => [r[0] - g.floorLiningDepthMm, r[1] - g.floorLiningDepthMm, r[2] + g.floorLiningDepthMm, r[3] + g.floorLiningDepthMm])
  const all = [referenceDomain, ...units.map(u => u.rect), ...unitFields.map(f => f.rect), ...supportRects, ...wallRects, ...liningRects, ...t.portalRects, ...t.sideGroutRects, t.portalBedRect, t.bathHead, t.courtColdSide, t.stairArrival, ...holes]
  const xs = [...new Set([domain[0], domain[2], ...all.flatMap(r => [r[0], r[2]]).filter(v => v > domain[0] && v < domain[2])])].sort((a, b) => a - b)
  const ys = [...new Set([domain[1], domain[3], ...all.flatMap(r => [r[1], r[3]]).filter(v => v > domain[1] && v < domain[3])])].sort((a, b) => a - b)
  const rawCells: CoverageCell[] = []
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    const r: Rect = [xs[i], ys[j], xs[i + 1], ys[j + 1]], x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2
    if (holes.some(h => inside(x, y, h))) continue
    const hit = units.filter(u => inside(x, y, u.rect))
    let kind: string, references: string[] = hit.map(u => u.id)
    if (hit.length > 1) kind = 'unit-overlap'
    else if (hit.length && inside(x, y, t.courtColdSide)) kind = 'cold-side-unit-clash'
    else if (hit.length && t.portalRects.some(p => inside(x, y, p))) kind = 'portal-unit-clash'
    else if (hit.length) kind = hit[0].type
    else if (inside(x, y, t.courtColdSide)) kind = 'court-weather-zone-no-floor'
    else if (t.portalRects.some(p => inside(x, y, p))) kind = 'portal-steel-at-floor-depth'
    else if (inside(x, y, t.stairArrival)) kind = 'precast-stair-arrival-counted-in-stair'
    else if (inside(x, y, t.bathHead)) kind = 'precast-head-block-on-bath-beam'
    else if (t.sideGroutRects.some(p => inside(x, y, p))) kind = 'steel-side-grouted-closure'
    else if (unitFields.some(f => inside(x, y, f.rect))) { kind = 'grouted-unit-joint'; references = [unitFields.find(f => inside(x, y, f.rect))!.id] }
    else if (supportRects.some((p, i) => t.supports[i].material === 'steel' && inside(x, y, p))) kind = 'steel-head-closure'
    else if (supportRects.some(p => inside(x, y, p)) || wallRects.some(p => inside(x, y, p))) kind = 'continuing-wall-core'
    else if (inside(x, y, t.portalBedRect)) kind = 'portal-wall-bed-margin'
    else if (liningRects.some(p => inside(x, y, p))) kind = 'lining-edge-no-deck'
    else kind = 'unallocated'
    if (kind === 'steel-head-closure') references = t.supports.filter(p => p.material === 'steel' && inside(x, y, supportRect(p))).map(p => p.id)
    rawCells.push({ rect: r, areaM2: area(r), kind, references })
  }
  const referenceAreaM2 = rawCells.filter(c => inside((c.rect[0] + c.rect[2]) / 2, (c.rect[1] + c.rect[3]) / 2, referenceDomain)).reduce((n, c) => n + c.areaM2, 0)
  if (Math.abs(referenceAreaM2 - g.grossSourceFloorAreaM2) > 1e-7) diagnostics.push({ code: 'PRECAST_REFERENCE_AREA_MISMATCH', objectId: 'floor', detail: 'Selected occupied voids and the declared source floor area disagree' })
  const cells = mergeCells(rawCells)
  const areasM2 = Object.fromEntries([...new Set(cells.map(c => c.kind))].sort().map(k => [k, cells.filter(c => c.kind === k).reduce((n, c) => n + c.areaM2, 0)]))
  for (const kind of ['unit-overlap', 'cold-side-unit-clash', 'portal-unit-clash', 'unallocated']) if ((areasM2[kind] ?? 0) > 1e-8) diagnostics.push({ code: 'PRECAST_LAYOUT_' + kind.toUpperCase().replaceAll('-', '_'), objectId: 'floor', detail: `${areasM2[kind].toFixed(6)} m2` })
  for (const u of units) for (let h = 0; h < holes.length; h++) {
    const r = holes[h], overlap = Math.max(0, Math.min(u.rect[2], r[2]) - Math.max(u.rect[0], r[0])) * Math.max(0, Math.min(u.rect[3], r[3]) - Math.max(u.rect[1], r[1]))
    if (overlap > 1e-6) diagnostics.push({ code: 'PRECAST_UNIT_OVER_VOID', objectId: u.id, detail: `opening ${h}; ${overlap / 1e6} m2` })
  }
  const closures = cells.filter(c => ['grouted-unit-joint', 'steel-side-grouted-closure', 'precast-head-block-on-bath-beam', 'steel-head-closure'].includes(c.kind)).map((c, i) => {
    const id = `closure-${i + 1}`, permanentKn = c.areaM2 * (s.plankDepthMm / 1000 * l.solidConcreteWeightKnM3 + s.finishLoadKnM2), variableKn = c.areaM2 * s.imposedLoadKnM2
    const bayId = c.kind === 'steel-side-grouted-closure' ? 'over-loggia' : c.kind === 'grouted-unit-joint' ? c.references[0] : null
    const bay = bayId ? t.bays.find(b => b.id === bayId)! : null
    const receiverIds = bay?.supports ?? [c.kind === 'precast-head-block-on-bath-beam' ? 'bath-north' : c.references[0]]
    const axis = get(receiverIds[0]).axis, parallel = axis === 'x' ? 0 : 1, transverse = 1 - parallel
    const centroid = (c.rect[parallel] + c.rect[parallel + 2]) / 2
    const centres = bay ? units.find(u => u.bayId === bay.id)!.bearings.map(b => b.centreMm) : [centroid]
    const fraction = bay ? (centroid - centres[0]) / (centres[1] - centres[0]) : 0
    const reactions = receiverIds.map((supportId, n) => ({ supportId, bearingCentreMm: centres[n], crossMm: [c.rect[transverse], c.rect[transverse + 2]] as const,
      permanentKn: permanentKn * (bay ? n ? fraction : 1 - fraction : 1), variableKn: variableKn * (bay ? n ? fraction : 1 - fraction : 1) }))
    if (bay && (fraction < -1e-7 || fraction > 1 + 1e-7)) diagnostics.push({ code: 'PRECAST_CLOSURE_RECEIVER_OUTSIDE', objectId: id, detail: 'Joint cell centroid lies beyond its end supports' })
    return { id, ...c, concreteVolumeM3: c.areaM2 * s.plankDepthMm / 1000, permanentKn, variableKn, reactions,
      quantityBasis: c.kind === 'precast-head-block-on-bath-beam' ? 'candidate solid factory-made head block' : 'full-depth grout / concrete closure envelope',
      primaryReceiverRule: bay ? 'two bearing centres of this bay' : 'direct head bearing; first declared steel support owns any support crossing',
      scope: 'Full-depth concrete quantity envelope, including joint keys. Actual key profile reduces wet volume; no structural topping is included.' }
  })
  const receiverLoads = t.supports.map(p => {
    const loads = [...units, ...closures].flatMap(u => u.reactions.filter(r => r.supportId === p.id).map(r => ({ partId: u.id, ...r,
      eccentricityMm: r.bearingCentreMm - p.atMm,
      permanentEccentricMomentKnm: r.permanentKn * (r.bearingCentreMm - p.atMm) / 1000,
      variableEccentricMomentKnm: r.variableKn * (r.bearingCentreMm - p.atMm) / 1000 })))
    return { ...p, loads, permanentKn: loads.reduce((n, r) => n + r.permanentKn, 0), variableKn: loads.reduce((n, r) => n + r.variableKn, 0),
      openings: p.openingsMm.map((o, i) => ({ id: `${p.id}/opening-${i + 1}`, extentMm: o,
        floorOnlyPermanentKn: loads.reduce((n, r) => n + r.permanentKn * Math.max(0, Math.min(o[1], r.crossMm[1]) - Math.max(o[0], r.crossMm[0])) / (r.crossMm[1] - r.crossMm[0]), 0),
        floorOnlyVariableKn: loads.reduce((n, r) => n + r.variableKn * Math.max(0, Math.min(o[1], r.crossMm[1]) - Math.max(o[0], r.crossMm[0])) / (r.crossMm[1] - r.crossMm[0]), 0),
        archOrLintelResistanceAccepted: false as const })) }
  })
  const sum = (key: 'permanentKn' | 'variableKn') => [...units, ...closures].reduce((n, u) => n + u[key], 0)
  const receivers = (key: 'permanentKn' | 'variableKn') => receiverLoads.reduce((n, u) => n + u[key], 0)
  const firstMomentResidual = (key: 'permanentKn' | 'variableKn', axis: 0 | 1) => {
    const applied = [...units, ...closures].reduce((n, u) => n + u[key] * (u.rect[axis] + u.rect[axis + 2]) / 2000, 0)
    const reacted = receiverLoads.reduce((n, p) => n + p.loads.reduce((v, r) => v + r[key] *
      ((axis === 0 ? p.axis === 'x' : p.axis === 'y') ? r.bearingCentreMm : (r.crossMm[0] + r.crossMm[1]) / 2) / 1000, 0), 0)
    return applied - reacted
  }
  return { schema: 'str-precast-floor-layout/1' as const, settings: l, topology: t, units, closures, receiverLoads, coverage: { referenceDomainRect: referenceDomain, auditDomainRect: domain,
    referenceDomainAreaM2: referenceAreaM2, sourceAreaResidualM2: referenceAreaM2 - g.grossSourceFloorAreaM2,
    areasM2, cells, unitMaterialAreaM2: units.reduce((n, u) => n + u.areaM2, 0), geometricAllocationComplete: diagnostics.length === 0 },
    quantities: { hollowcoreUnits: units.filter(u => u.type === 'hollowcore').length, solidSpanningUnits: units.filter(u => u.type === 'solid-precast').length,
      headBlockPieces: closures.filter(c => c.kind === 'precast-head-block-on-bath-beam').length,
      headBlockVolumeM3: closures.filter(c => c.kind === 'precast-head-block-on-bath-beam').reduce((n, c) => n + c.concreteVolumeM3, 0),
      siteClosureVolumeEnvelopeM3: closures.filter(c => c.kind !== 'precast-head-block-on-bath-beam').reduce((n, c) => n + c.concreteVolumeM3, 0),
      excludesBearingBedsTiesCoreFillsAndAnyTopping: true as const },
    gravity: { floorLayerPermanentKn: sum('permanentKn'), floorLayerVariableKn: sum('variableKn'),
      permanentBalanceResidualKn: sum('permanentKn') - receivers('permanentKn'), variableBalanceResidualKn: sum('variableKn') - receivers('variableKn'),
      permanentFirstMomentResidualKnm: [firstMomentResidual('permanentKn', 0), firstMomentResidual('permanentKn', 1)],
      variableFirstMomentResidualKnm: [firstMomentResidual('variableKn', 0), firstMomentResidual('variableKn', 1)],
      receiverEccentricityResistanceAccepted: false as const,
      scope: 'All precast bodies and full-depth joint/head-closure quantity envelopes, stated finishes and imposed load. Continuing masonry, steel, the separately calculated stair, upper walls and roof belong to their own ledgers. Receiver forces are floor-layer actions, not the complete structure.' },
    entrance: { beamSection: t.entrySection.id, beamWidthMm: t.entrySection.widthMm,
      clearWidthBetweenFireEnvelopesMm: g.entranceVoidXYWHMm[2] - 2 * Math.max(0, t.entrySection.widthMm / 2 + s.fireSideMm - (g.entranceVoidXYWHMm[0] - g.beams.find(b => b.id === 'entrance-west')!.a[0])) },
    diagnostics, evidence: { manufacturedUnitDesignAccepted: false, structuralAcceptance: false, diaphragmAndTiesAccepted: false,
      exactServiceHolesJoined: false, floorLayerMassAllocated: diagnostics.length === 0, wholeStructureGravityJoined: false } }
}
