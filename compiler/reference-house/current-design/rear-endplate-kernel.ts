import type { SteelPrecastGeometry, SteelPrecastSettings } from './steel-precast-kernel.js'

/** Authored fabrication comparison. Dimensions are proposals, not bolt/weld capacities. */
export interface RearEndPlateSettings {
  readonly schema: 'str-rear-endplate-settings/1'
  readonly plateThicknessMm: number
  readonly plateWidthMm: number
  readonly parentPlateWidthMm: number
  readonly parentSeatLengthMm: number
  readonly requiredRemainingSeatMm: number
  readonly plateHeightMm: number
  readonly steelDensityKgM3: number
  readonly holeDiameterMm: number
  readonly boltColumnOffsetsMm: readonly number[]
  readonly boltRowsBelowTopMm: readonly number[]
  readonly requiredHoleEdgeMm: number
  readonly requiredHoleClearSpacingMm: number
  readonly requiredToolRadiusMm: number
}
export function admitRearEndPlateSettings(input: unknown): RearEndPlateSettings | null {
  if (input === null) return null
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Expected rear endplate settings or null')
  const p = input as RearEndPlateSettings
  const numbers = ['plateThicknessMm', 'plateWidthMm', 'parentPlateWidthMm', 'parentSeatLengthMm', 'requiredRemainingSeatMm', 'plateHeightMm', 'steelDensityKgM3', 'holeDiameterMm',
    'requiredHoleEdgeMm', 'requiredHoleClearSpacingMm', 'requiredToolRadiusMm'] as const
  if (Object.keys(p).sort().join(',') !== ['schema', ...numbers, 'boltRowsBelowTopMm', 'boltColumnOffsetsMm'].sort().join(',')
    || p.schema !== 'str-rear-endplate-settings/1' || numbers.some(k => !Number.isFinite(p[k]) || p[k] <= 0)
    || !Array.isArray(p.boltColumnOffsetsMm) || p.boltColumnOffsetsMm.length !== 2
    || p.boltColumnOffsetsMm.some(v => !Number.isFinite(v)) || p.boltColumnOffsetsMm[0] >= p.boltColumnOffsetsMm[1]
    || !Array.isArray(p.boltRowsBelowTopMm) || p.boltRowsBelowTopMm.length < 2
    || p.boltRowsBelowTopMm.some(v => !Number.isFinite(v) || v <= 0)
    || new Set(p.boltRowsBelowTopMm).size !== p.boltRowsBelowTopMm.length) throw new TypeError('Invalid authored rear endplate comparison')
  return structuredClone(p)
}

export function calculateRearEndPlateGeometry(g: SteelPrecastGeometry, s: SteelPrecastSettings) {
  const p = admitRearEndPlateSettings(s.rearEndPlate ?? null)
  if (!p) return null
  const wall = g.floorSupportWalls.find(w => w.id === 'rear-west')
  const wet = g.beams.find(b => b.id === 'rear-wet')
  if (!wall || !wet || wall.a[1] !== wall.b[1] || wet.a[0] !== wet.b[0]
    || wall.core.length !== 2 || wall.core[0] >= wall.core[1]
    || wall.core.some((v, i) => v !== g.rearReceivingWall.coreYMm[i])) throw new TypeError('Missing or inconsistent actual rear joint source wall/member')
  const stairX = g.stair.footprintXYWHMm[0] + g.stair.footprintXYWHMm[2] + s.stairBeamOffsetFromVoidMm
  const parentStartY = wall.core[1] - p.parentSeatLengthMm
  const childEndY = parentStartY - 2 * p.plateThicknessMm
  const topZ = s.firstFflMm - s.finishDepthMm - s.camberReserveMm - s.settingReserveMm - s.plankDepthMm - s.bearingBedMm
  const plates = [0, 1].map(i => {
    const y = childEndY + i * p.plateThicknessMm
    const width = i ? p.parentPlateWidthMm : p.plateWidthMm
    const eastX = stairX + p.plateWidthMm / 2
    const xyzxyzMm = [eastX - width, y, topZ - p.plateHeightMm, eastX, y + p.plateThicknessMm, topZ]
    // Gross plate stock includes the holes: a deliberate conservative quantity,
    // not a manufactured net-volume or bolt selfweight account.
    const volumeM3 = width * p.plateThicknessMm * p.plateHeightMm / 1e9
    return { id: i ? 'rear-wet-endplate' : 'stair-north-endplate', xyzxyzMm, volumeM3,
      grossMassKg: volumeM3 * p.steelDensityKgM3, permanentKn: volumeM3 * p.steelDensityKgM3 * 9.81 / 1000,
      atXYMm: [eastX - width / 2, y + p.plateThicknessMm / 2] as const }
  })
  const holes = p.boltColumnOffsetsMm.flatMap(offset => p.boltRowsBelowTopMm.map(drop => {
    const x = stairX + offset, z = topZ - drop
    const radius = Math.max(p.requiredToolRadiusMm, p.holeDiameterMm / 2)
    const webReserveMm = Math.min(Math.abs(x - stairX) - s.sections.edge.webThicknessMm / 2 - s.sections.edge.rootRadiusMm,
      Math.abs(x - wet.a[0]) - s.sections.floor.webThicknessMm / 2 - s.sections.floor.rootRadiusMm) - radius
    const flangeReserveMm = Math.min(drop - Math.max(s.sections.edge.flangeThicknessMm + s.sections.edge.rootRadiusMm,
      s.sections.floor.flangeThicknessMm + s.sections.floor.rootRadiusMm),
      Math.min(s.sections.edge.depthMm - s.sections.edge.flangeThicknessMm - s.sections.edge.rootRadiusMm,
        s.sections.floor.depthMm - s.sections.floor.flangeThicknessMm - s.sections.floor.rootRadiusMm) - drop) - radius
    const edgeReserveMm = Math.min(...plates.flatMap(plate => [x - plate.xyzxyzMm[0], plate.xyzxyzMm[3] - x]), drop, p.plateHeightMm - drop) - p.holeDiameterMm / 2 - p.requiredHoleEdgeMm
    return { xMm: x, zMm: z, holeDiameterMm: p.holeDiameterMm, webToolReserveMm: webReserveMm,
      flangeToolReserveMm: flangeReserveMm, holeEdgeReserveMm: edgeReserveMm,
      geometryScreen: Math.min(webReserveMm, flangeReserveMm, edgeReserveMm) >= 0 }
  }))
  const minimumHoleClearSpacingMm = Math.min(...holes.flatMap((a, i) => holes.slice(i + 1).map(b => Math.hypot(a.xMm - b.xMm, a.zMm - b.zMm) - p.holeDiameterMm)))
  const plateCoverageScreen = plates.every((plate, i) => {
    const axis = i ? wet.a[0] : stairX, width = i ? s.sections.floor.widthMm : s.sections.edge.widthMm
    return plate.xyzxyzMm[0] <= axis - width / 2 && plate.xyzxyzMm[3] >= axis + width / 2
  })
  const doorGapMm = Math.min(...wall.holes.flatMap(h => [h[0] >= stairX ? h[0] - plates[0].xyzxyzMm[3] : Infinity,
    h[1] <= stairX ? plates[0].xyzxyzMm[0] - h[1] : Infinity]))
  const plateClearsSourceOpenings = !wall.holes.some(h => plates[0].xyzxyzMm[0] < h[1] && plates[0].xyzxyzMm[3] > h[0])
  const parentFullSeatScreen = parentStartY >= wall.core[0] && parentStartY + p.parentSeatLengthMm <= wall.core[1]
    && p.parentSeatLengthMm - s.bearingToleranceEachMm >= p.requiredRemainingSeatMm
    && wet.a[0] - s.sections.floor.widthMm / 2 >= wall.a[0] && wet.a[0] + s.sections.floor.widthMm / 2 <= wall.b[0]
    && !wall.holes.some(h => wet.a[0] - s.sections.floor.widthMm / 2 < h[1] && wet.a[0] + s.sections.floor.widthMm / 2 > h[0])
  const topEdgeContactXYXYMm = [Math.max(...plates.map(plate => plate.xyzxyzMm[0])), childEndY,
    Math.min(...plates.map(plate => plate.xyzxyzMm[3])), parentStartY]
  return { settings: p, childId: 'stair-east-north', parentId: 'rear-wet', childEndYMm: childEndY,
    parentStartYMm: parentStartY, transferAtXYMm: [stairX, parentStartY] as const,
    plateInterfaceYMm: childEndY + p.plateThicknessMm, plates, holes, topEdgeContactXYXYMm,
    parentFullSeatScreen, plateClearsSourceOpenings, plateCoverageScreen, minimumHoleClearSpacingMm, nearestDoorPlanGapMm: Number.isFinite(doorGapMm) ? doorGapMm : null,
    geometryScreen: parentFullSeatScreen && plateClearsSourceOpenings && plateCoverageScreen
      && minimumHoleClearSpacingMm >= p.requiredHoleClearSpacingMm && childEndY >= g.stair.footprintXYWHMm[1] + g.stair.footprintXYWHMm[3]
      && childEndY > g.stair.bearingAxesYMm[1]
      && holes.every(h => h.geometryScreen) && p.plateHeightMm >= s.sections.edge.depthMm,
    remainingHolds: ['bolt and weld group resistance and deformation', 'plate bending/prying and supporting web/flange local resistance',
      'the plate-top strip bearing, local floor contact and erection sequence', 'rotation, torsion, fire envelope, tool insertion and connection access',
      'lower rear wall/arch path and pad resistance'],
    fabricatedJointAccepted: false as const }
}
