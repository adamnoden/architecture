import type { DrawingSceneV2, DrawingPrimitiveV2 } from '../../publication-drawing-v2/model.js'
import type { calculateSteelPrecast } from './steel-precast-kernel.js'

const planTransform = { xScale: 1 / 75, yScale: -1 / 75, xOffset: 16, yOffset: 184 }
const planPoint = (x: number, y: number) => ({ x: planTransform.xOffset + x * planTransform.xScale, y: planTransform.yOffset + y * planTransform.yScale })

/** Interaction coordinates come from the same owner as the printed plan. */
export function steelPlanInteraction(g: ReturnType<typeof calculateSteelPrecast>['geometry']) {
  const xs = [...g.upperWalls.flatMap(w => [w.a[0], w.b[0]]), g.floorEnvelopeXYXYMm[0], g.floorEnvelopeXYXYMm[2]]
  const ys = [...g.upperWalls.flatMap(w => [w.a[1], w.b[1]]), g.floorEnvelopeXYXYMm[1], g.floorEnvelopeXYXYMm[3]]
  const topLeft = planPoint(Math.min(...xs) - 300, Math.max(...ys) + 300)
  const bottomRight = planPoint(Math.max(...xs) + 300, Math.min(...ys) - 300)
  return { schema: 'str-steel-plan-interaction/1' as const, units: 'mm' as const,
    paperWidthMm: 210, paperHeightMm: 297, modelToPaper: { ...planTransform },
    viewBox: [topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y] }
}

/** Inspection drawings: the result owns every dimension; manufacturing and erection remain unqualified. */
export function drawSteelPrecastComparison(result: ReturnType<typeof calculateSteelPrecast>) {
  const g = result.geometry, s = result.settings
  const p = planPoint
  const rect = (id: string, r: readonly number[], fill: 'none' | 'paper' | 'faint' = 'none'): DrawingPrimitiveV2 => ({ kind: 'rect', id,
    ...p(r[0], r[3]), width: (r[2] - r[0]) / 75, height: (r[3] - r[1]) / 75, stroke: 'secondary', fill })
  const xyxy = (r: readonly number[]) => [r[0], r[1], r[0] + r[2], r[1] + r[3]]
  const text = (id: string, x: number, y: number, value: string, role: 'label' | 'note' | 'marker' = 'note'): DrawingPrimitiveV2 => ({ kind: 'text', id, x, y, value, role })
  const plan: DrawingSceneV2 = { widthMm: 210, heightMm: 297, viewId: 'STR-STEEL-PRECAST-PLAN', title: 'Ordinary steel and precast: critical members',
    description: 'Selected-source geometry, floor and half-landing members. Secondary fields are inherited RC span references, not a precast layout.',
    scaleDenominator: 75, sourceId: result.caseId, primitives: [
      text('title', 16, 12, 'Steel + precast · critical-member comparison', 'label'),
      text('scope', 16, 19, 'Source-ground datum · north up · not a complete framing plan'),
      rect('floor-envelope', g.floorEnvelopeXYXYMm, 'paper'),
      ...g.floorFields.map(f => rect('field-' + f.id, f.rectangleXYXYMm)),
      rect('court', xyxy(g.courtXYWHMm), 'paper'), rect('stair-void', xyxy(g.stair.footprintXYWHMm), 'paper'),
      rect('entrance-void', xyxy(g.entranceVoidXYWHMm), 'paper'),
      ...result.portalBearings.walls.map(w => {
        const wall = g.floorSupportWalls.find(v => v.id === w.id)!
        return rect('portal-wall-' + w.id, [wall.core[0], wall.a[1], wall.core[1], wall.b[1]], 'faint')
      }),
      ...g.upperWalls.flatMap((w): DrawingPrimitiveV2[] => {
        const horizontal = w.a[1] === w.b[1]
        const r = horizontal ? [Math.min(w.a[0], w.b[0]), w.core[0], Math.max(w.a[0], w.b[0]), w.core[1]]
          : [w.core[0], Math.min(w.a[1], w.b[1]), w.core[1], Math.max(w.a[1], w.b[1])]
        return [rect('upper-wall-core-FIRST/' + w.id, r, 'faint'), { kind: 'line', id: 'upper-wall-FIRST/' + w.id,
          role: 'secondary', a: p(...w.a), b: p(...w.b), metadata: { objectId: 'FIRST/' + w.id, scope: 'Authored upper-wall core; coordination and footprint load spread unqualified' } }]
      }),
      text('court-label', p(5100, 6000).x, p(5100, 6000).y, 'COURT'),
      text('stair-label', p(700, 6600).x, p(700, 6600).y, 'STAIR'),
      rect('straight-stair-post', xyxy(result.stair.post.fireEnvelopeXYWHMm)),
      ...result.beams.flatMap((b, i): DrawingPrimitiveV2[] => {
        const a = p(...b.a), z = p(...b.b), vertical = b.a[0] === b.b[0]
        return [{ kind: 'line', id: b.id, role: 'cut', a, b: z, metadata: { memberId: b.id, spanMm: b.spanMm, section: b.section.id } },
          ...b.supportPositionsMm.map((distance, n): DrawingPrimitiveV2 => {
            const v = p(b.a[0] + (b.b[0] - b.a[0]) * distance / b.spanMm, b.a[1] + (b.b[1] - b.a[1]) * distance / b.spanMm)
            return { kind: 'rect', id: `${b.id}-support-${n}`, x: v.x - 1.2, y: v.y - 1.2, width: 2.4, height: 2.4, fill: 'ink' }
          }),
          text(b.id + '-label', (a.x + z.x) / 2 + (vertical ? 2 : -2), (a.y + z.y) / 2 - (vertical ? 0 : 2)
            + (['stair-east-north', 'stair-west-sill'].includes(b.id) ? 3 : 0), 'B' + (i + 1), 'marker')]
      }),
      ...(result.wholeFloorGravity.status === 'computed-boundary-ledger' ? result.wholeFloorGravity.locatedPadInterfaces.map(pad => ({
        ...rect('finite-seat-' + pad.padId, pad.beamContactXYXYMm),
        metadata: { memberId: pad.memberId, interfaceId: pad.padId, planContactContained: pad.planContactContained,
          fullFlangeWidthMm: pad.fullFlangeWidthMm, contactWidthMm: pad.contactWidthMm, resistanceAccepted: false },
      })) : []),
      ...(result.rearEndPlate ? result.rearEndPlate.plates.map(plate => rect('joint-plate-' + plate.id, [plate.xyzxyzMm[0], plate.xyzxyzMm[1], plate.xyzxyzMm[3], plate.xyzxyzMm[4]], 'faint')) : []),
      text('legend', 16, 196, 'Grey: upper-wall cores. Black: beam comparisons; seats unqualified.', 'note'),
      ...result.beams.map((b, i) => text('schedule-' + i, 16, 204 + i * 4.2,
        `B${i + 1}  ${b.id} · ${(b.supportSpanMm / 1000).toFixed(3)} m seats · ${b.section.id}`)),
      text('half-level', 16, 276, `${result.beams.flatMap((b, i) => ['stair-midlanding', 'stair-west-sill'].includes(b.id) ? ['B' + (i + 1)] : []).join(', ')}: half-landing level. Stair post continues to ground support.`),
      text('coverage', 16, 289, 'See the located unit plan. Connections, ties and receiving resistance remain open.'),
    ] }
  const z = (v: number) => 159 - (v - 2700) / 10
  const box = (id: string, x: number, width: number, bottom: number, top: number, fill: 'context' | 'faint' | 'none' = 'context'): DrawingPrimitiveV2 => ({
    kind: 'rect', id, x, y: z(top), width, height: (top - bottom) / 10, stroke: 'secondary', fill })
  const line = (id: string, x: number, end: number, level: number): DrawingPrimitiveV2 => ({ kind: 'line', id, a: { x, y: z(level) }, b: { x: end, y: z(level) }, role: 'secondary', dash: 'datum' })
  const v = result.section
  const section: DrawingSceneV2 = { widthMm: 297, heightMm: 210, viewId: 'STR-STEEL-PRECAST-SECTION', title: 'Floor depth and independent portal beam',
    description: 'Section envelopes at 1:10. Fire, bedding, camber and setting are authored allowances; no product or thermal acceptance is implied.',
    scaleDenominator: 10, sourceId: result.caseId, primitives: [
      text('title', 16, 12, 'Ordinary floor / insulated loggia beam', 'label'),
      text('sub', 16, 19, 'Comparison envelopes · 1:10 · all levels from the source ground floor'),
      text('left-title', 16, 28, 'A · top-bearing floor beam', 'label'),
      text('right-title', 157, 28, 'B · wall beam beside planks', 'label'),
      box('ordinary-finish', 16, 102, v.plankEndTopMm, s.firstFflMm, 'faint'),
      box('ordinary-plank', 16, 102, v.plankEndBottomMm, v.plankEndTopMm),
      box('ordinary-beam', 54, s.sections.edge.widthMm / 10, v.deepestSteelBottomMm, v.topBearingSteelTopMm),
      line('ceiling', 16, 118, s.groundCeilingMm),
      text('ceiling-label', 17, z(s.groundCeilingMm) + 5, `Ceiling ${s.groundCeilingMm} · spare ${v.ordinaryMarginMm.toFixed(1)} mm`),
      box('portal-finish', 157, 118, v.plankEndTopMm, s.firstFflMm, 'faint'),
      box('portal-beam', 205, s.sections.portal.widthMm / 10, v.portalSteelBottomMm, v.portalSteelTopMm),
      box('portal-plank-left', 157, 48 - s.layout.steelSideClearanceMm / 10, v.plankEndBottomMm, v.plankEndTopMm),
      box('portal-plank-right', 205 + (s.sections.portal.widthMm + s.layout.steelSideClearanceMm) / 10,
        70 - (s.sections.portal.widthMm + s.layout.steelSideClearanceMm) / 10, v.plankEndBottomMm, v.plankEndTopMm),
      box('portal-side-grout-left', 205 - s.layout.steelSideClearanceMm / 10, s.layout.steelSideClearanceMm / 10, v.plankEndBottomMm, v.plankEndTopMm, 'faint'),
      box('portal-side-grout-right', 205 + s.sections.portal.widthMm / 10, s.layout.steelSideClearanceMm / 10, v.plankEndBottomMm, v.plankEndTopMm, 'faint'),
      box('insulation-plank-left', 157, 48, v.plankEndBottomMm - g.loggiaSoffitLayersMm, v.plankEndBottomMm, 'faint'),
      box('insulation-plank-right', 205 + s.sections.portal.widthMm / 10, 70 - s.sections.portal.widthMm / 10,
        v.plankEndBottomMm - g.loggiaSoffitLayersMm, v.plankEndBottomMm, 'faint'),
      box('insulated-portal', 205, s.sections.portal.widthMm / 10, v.portalInsulatedSoffitMm, v.portalSteelBottomMm, 'faint'),
      line('arch-crown', 157, 275, g.archOuterCrownMm),
      text('arch-crown-label', 158, z(g.archOuterCrownMm) + 5, `Arch outer crown ${g.archOuterCrownMm}`),
      text('ffl', 16, 35, `First FFL ${s.firstFflMm} · change +${result.vertical.deltaMm} mm`),
      text('clearance', 157, 35, `Insulated beam / arch gap ${v.archClearanceMm.toFixed(1)} mm`),
      text('left-key-1', 16, 155, `Plank ${s.plankDepthMm}; finish ${s.finishDepthMm}; camber reserve ${s.camberReserveMm} mm.`),
      text('left-key-2', 16, 162, `Setting ${s.settingReserveMm}; bed ${s.bearingBedMm}; soffit allowance ${s.soffitReserveMm} mm.`),
      text('left-key-3', 16, 169, `Deepest beam ${s.sections.edge.depthMm}; total required ${v.requiredOrdinaryFloorZoneMm.toFixed(1)} mm.`),
      text('right-key-1', 157, 155, `Portal ${s.sections.portal.id}; ${s.portalPlacement}.`),
      text('right-key-2', 157, 162, `Retained insulation/lining envelope ${g.loggiaSoffitLayersMm} mm.`),
      text('right-key-3', 157, 169, 'Independent arch, ties, beam seats and junctions still require design.'),
      text('stair', 16, 185, `Stair: ${g.stair.risers} rises of ${result.stair.riseMm.toFixed(1)} mm; going ${g.stair.goingMm}; pitch ${result.stair.pitchDegrees.toFixed(1)}°.`),
      text('limitations', 16, 194, 'This is a selected-source comparison, not an adopted whole-house section, fire detail or precast shop drawing.'),
    ] }
  const floor = result.precastFloor
  const up = (x: number, y: number) => ({ x: 14 + x / 50, y: 265 - y / 50 })
  const ur = (id: string, r: readonly number[], fill: 'paper' | 'faint' | 'context', outline = false): DrawingPrimitiveV2[] => {
    const a = up(r[0], r[3]), width = (r[2] - r[0]) / 50, height = (r[3] - r[1]) / 50
    return [{ kind: 'rect', id, ...a, width, height, fill },
      ...(outline ? [{ kind: 'rect' as const, id: id + '-edge', ...a, width, height, stroke: 'secondary' as const }] : [])]
  }
  const unitNumber = (id: string) => 'U' + String(floor.units.findIndex(u => u.id === id) + 1).padStart(2, '0')
  const units: DrawingSceneV2 = { widthMm: 420, heightMm: 297, viewId: 'STR-PRECAST-UNIT-PLAN',
    title: 'Located precast units and floor-layer support routes', scaleDenominator: 50, sourceId: result.caseId,
    description: `${floor.units.length} candidate spanning units, located joints and closures, actual source openings and receiving lines. Numbers identify computed units, not approved manufacturing marks.`,
    primitives: [text('unit-title', 14, 12, 'Precast floor · located unit layout', 'label'),
      text('unit-subtitle', 14, 19, 'North up · 1:50 on A3 · candidate dimensions in mm · no site cutting authorised'),
      ...floor.coverage.cells.filter(c => !['hollowcore', 'solid-precast'].includes(c.kind)).flatMap((c, i) =>
        ur('allocation-' + i, c.rect, ['continuing-wall-core', 'portal-steel-at-floor-depth'].includes(c.kind) ? 'context' : 'faint')),
      ...floor.topology.supports.filter(v => v.material === 'steel').flatMap(v => ur('support-' + v.id,
        v.axis === 'x' ? [v.atMm - v.widthMm / 2, v.extentMm[0], v.atMm + v.widthMm / 2, v.extentMm[1]]
          : [v.extentMm[0], v.atMm - v.widthMm / 2, v.extentMm[1], v.atMm + v.widthMm / 2], 'context', true)),
      ...floor.units.flatMap((u): DrawingPrimitiveV2[] => {
        const centre = up((u.rect[0] + u.rect[2]) / 2, (u.rect[1] + u.rect[3]) / 2)
        const a = u.direction === 'EW' ? { x: centre.x - 4, y: centre.y + 1.7 } : { x: centre.x, y: centre.y + 2 }
        const b = u.direction === 'EW' ? { x: centre.x + 4, y: centre.y + 1.7 } : { x: centre.x, y: centre.y + 9 }
        return [...ur(u.id, u.rect, u.type === 'hollowcore' ? 'paper' : 'context', true),
          { kind: 'text', id: u.id + '-mark', x: centre.x, y: centre.y + (u.bayId === 'east-plant-bath' ? -8 : u.direction === 'EW' && u.widthMm < 350 ? 0.7 : -0.8), value: unitNumber(u.id), role: 'note', anchor: 'middle' },
          { kind: 'line', id: u.id + '-span', a, b, role: 'secondary' },
          { kind: 'line', id: u.id + '-arrow-1', a: b, b: { x: b.x - 1.4, y: b.y - 1.4 }, role: 'secondary' },
          { kind: 'line', id: u.id + '-arrow-2', a: b, b: { x: b.x + (u.direction === 'EW' ? -1.4 : 1.4), y: b.y + (u.direction === 'EW' ? 1.4 : -1.4) }, role: 'secondary' }]
      }),
      ...(s.serviceSpineSupport !== 'steel-cap' ? result.servicePenetrations.flatMap((v, i): DrawingPrimitiveV2[] => {
        const r = v.rectXYXYMm, a = up(r[0], r[3])
        return [{ kind: 'rect', id: 'service-requirement-' + v.id, ...a,
          width: (r[2] - r[0]) / 50, height: (r[3] - r[1]) / 50, stroke: 'primary', dash: 'provisional', fill: 'none' },
          text('service-requirement-label-' + i, a.x, a.y - 1.4, String.fromCharCode(65 + i), 'marker')]
      }) : []),
      ...(s.serviceSpineSupport !== 'steel-cap' ? [text('unit-service-requirements', 14, 270,
        'Dashed A/B/C: source aperture requirements only; no cuts, strand layout, opening support or product acceptance.')] : []),
      ...(result.wholeFloorGravity.status === 'computed-boundary-ledger' ? [
        ...result.wholeFloorGravity.locatedPadInterfaces.map((pad): DrawingPrimitiveV2 => ({ kind: 'rect', id: 'finite-seat-' + pad.padId,
          ...up(pad.beamContactXYXYMm[0], pad.beamContactXYXYMm[3]),
          width: (pad.beamContactXYXYMm[2] - pad.beamContactXYXYMm[0]) / 50,
          height: (pad.beamContactXYXYMm[3] - pad.beamContactXYXYMm[1]) / 50, stroke: 'primary', fill: 'none',
          metadata: { memberId: pad.memberId, planContactContained: pad.planContactContained, resistanceAccepted: false } })),
        ...result.wholeFloorGravity.terminalCuts.filter(c => c.status === 'unlocated-cut').flatMap((cut, i): DrawingPrimitiveV2[] => {
          const at = up(...cut.atXYMm)
          return [[-1, 1], [1, -1]].map(([a, b], n) => ({ kind: 'line', id: `unlocated-gravity-${i}-${n}`, role: 'cut',
            a: { x: at.x - 1.5, y: at.y + a * 1.5 }, b: { x: at.x + 1.5, y: at.y + b * 1.5 },
            metadata: { objectId: cut.originId, interfaceId: cut.receiverId, permanentKn: cut.permanentKn, resistanceAccepted: false } }))
        }),
        text('unit-gravity-boundary', 274, 269, `${result.wholeFloorGravity.locatedPadInterfaces.filter(p => p.planContactContained).length} finite plan seats; crosses: unsupported cuts.`),
        ...(result.rearCommonBearing.steelStockClash ? [
          text('unit-rear-stock-clash', 274, 276, 'Rear joint: steel stock clashes; assembly unresolved.'),
        ] : []),
      ] : []),
      ...(result.rearEndPlate ? result.rearEndPlate.plates.map((plate): DrawingPrimitiveV2 => ({ kind: 'rect', id: 'joint-plate-' + plate.id,
        ...up(plate.xyzxyzMm[0], plate.xyzxyzMm[4]), width: (plate.xyzxyzMm[3] - plate.xyzxyzMm[0]) / 50, height: (plate.xyzxyzMm[4] - plate.xyzxyzMm[1]) / 50,
        stroke: 'primary', fill: 'faint', metadata: { objectId: plate.id, connectionResistanceAccepted: false } })) : []),
      text('unit-court', up(4900, 6200).x, up(4900, 6200).y, 'OPEN COURT', 'label'),
      text('unit-stair', up(700, 6500).x, up(700, 6500).y, 'STAIR VOID', 'label'),
      text('unit-entry', up(5100, 1650).x, up(5100, 1650).y, `ENTRY ${result.entrance.revisedWidthMm.toFixed(0)}`),
      text('unit-schedule-title', 274, 30, `${floor.units.length} spanning units / ${floor.topology.bays.length} bays`, 'label'),
      text('unit-schedule-marks', 274, 37, 'Marks'), text('unit-schedule-bay', 298, 37, 'Bay / body widths'),
      { kind: 'text', id: 'unit-schedule-length', x: 408, y: 37, value: 'Length', role: 'note', anchor: 'end' },
      ...floor.topology.bays.flatMap((bay, i) => {
        const row = floor.units.filter(u => u.bayId === bay.id), y = 44 + i * 8
        return [text('bay-mark-' + i, 274, y, unitNumber(row[0].id) + (row.length > 1 ? '–' + unitNumber(row.at(-1)!.id).slice(1) : '')),
          text('bay-name-' + i, 298, y, bay.id),
          { kind: 'text' as const, id: 'bay-length-' + i, x: 408, y, value: row[0].lengthMm.toFixed(1), role: 'note' as const, anchor: 'end' as const },
          text('bay-width-' + i, 298, y + 3.5, row.map(u => u.widthMm.toFixed(1)).join(' / ') + ' wide')]
      }),
      text('unit-key-1', 274, 194, 'White: hollowcore. Grey units: solid precast.'),
      text('unit-key-2', 274, 201, 'Arrows: span. Grey support zones: masonry / steel.'),
      text('unit-key-3', 274, 208, 'Pale gaps: grout / closures / no-deck wall lining.'),
      text('unit-seat-1', 274, 221, `Opposed UC flange: ${s.sections.floor.widthMm.toFixed(1)} mm.`),
      text('unit-seat-2', 274, 228, `Two ${(s.sections.floor.widthMm / 2 - s.opposedJointMm / 2).toFixed(1)} mm seats + ${s.opposedJointMm} mm joint.`),
      text('unit-seat-3', 274, 235, `After ${s.bearingToleranceEachMm} mm position loss: ${(s.sections.floor.widthMm / 2 - s.opposedJointMm / 2 - s.bearingToleranceEachMm).toFixed(1)} mm each.`),
      text('unit-seat-4', 274, 242, `Masonry seat ${s.layout.nominalMasonryBearingMm}; loggia core ${result.portalBearings.walls[0].widthMm} mm.`),
      text('unit-mass-1', 274, 255, `Floor-layer G / Q: ${floor.gravity.floorLayerPermanentKn.toFixed(2)} / ${floor.gravity.floorLayerVariableKn.toFixed(2)} kN.`),
      text('unit-mass-2', 274, 262, 'Includes joint/head-closure quantity envelopes.'),
      text('unit-note', 14, 278, floor.coverage.geometricAllocationComplete
        ? 'The reference floor domain is fully allocated; wall cores, court weather layers and the stair arrival are separately identified.'
        : 'Layout checks fail for this case. Inspect the unit, bearing and coverage diagnostics before using these quantities.'),
      text('unit-open', 14, 285, 'Product reinforcement, lifting, holes, ties, erection restraint, connections and masonry/arch receivers remain to be designed.'),
    ] }
  const pad = result.portalBearings.pads[0]
  const portalBearing: DrawingSceneV2 = { widthMm: 297, heightMm: 210, viewId: 'STR-PORTAL-PADSTONE',
    title: 'Direct portal bearing on a precast padstone', description: 'Located west court seat: plan and longitudinal section, mirrored at the other three ends. Geometry and conditional compression-only demand, not a manufacture or construction detail.',
    scaleDenominator: 5, sourceId: result.caseId, primitives: [
      text('bearing-title', 16, 12, 'Portal end · direct precast padstone', 'label'),
      text('bearing-subtitle', 16, 20, 'West court end shown · 1:5 · four mirrored seats · candidate dimensions in mm'),
    ] }
  if (pad) {
    const wall = g.floorSupportWalls.find(w => w.id === pad.wallId)!, axis = wall.a[0], y = (pad.rect[1] + pad.rect[3]) / 2
    const pp = (x: number, yy: number) => ({ x: 66 + (x - axis) / 5, y: 88 - (yy - y) / 5 })
    const pr = (id: string, r: readonly number[], fill: 'paper' | 'faint' | 'context'): DrawingPrimitiveV2 => ({ kind: 'path', id,
      rings: [[pp(r[0], r[1]), pp(r[2], r[1]), pp(r[2], r[3]), pp(r[0], r[3])]], fill, stroke: 'secondary' })
    const planWindow = [axis - 250, y - 260, axis + 350, y + 260]
    portalBearing.primitives.push(text('bearing-plan-label', 16, 29, 'A · plan at the bearing', 'label'),
      pr('bearing-wall-plan', [wall.core[0], planWindow[1], wall.core[1], planWindow[3]], 'faint'),
      pr('bearing-pad-plan', pad.rect, 'context'))
    for (const unit of floor.units) {
      const r = [Math.max(unit.rect[0], planWindow[0]), Math.max(unit.rect[1], planWindow[1]), Math.min(unit.rect[2], planWindow[2]), Math.min(unit.rect[3], planWindow[3])]
      if (r[2] > r[0] && r[3] > r[1]) portalBearing.primitives.push(pr('bearing-unit-' + unit.id, r, 'paper'))
    }
    portalBearing.primitives.push(pr('bearing-steel-plan', [axis, y - s.sections.portal.widthMm / 2, planWindow[2], y + s.sections.portal.widthMm / 2], 'faint'),
      text('bearing-beam-label', 108, 86, 'PORTAL'),
      text('bearing-plank-label', 20, 80, 'PLANK'),
      text('bearing-pad-label', 16, 147, `Pad ${s.portalBearing.padstoneWidthMm} × ${s.portalBearing.padstoneLengthMm}; wall ${s.portalBearing.wallCoreMm}.`),
      text('bearing-seat-label', 16, 154, `Plank ${s.layout.nominalMasonryBearingMm} · gap ${pad.plankBeamGapMm} · beam ${pad.nominalBearingMm}.`),
      text('bearing-loss-label', 16, 161, `Beam seat after end-position loss: ${pad.afterPositionLossMm} mm.`))
    const sx = (x: number) => 209 + (x - axis) / 5, sz = (z: number) => 30 + (3825 - z) / 5
    const sr = (id: string, lo: number, hi: number, bottom: number, top: number, fill: 'paper' | 'faint' | 'context'): DrawingPrimitiveV2 => ({
      kind: 'path', id, rings: [[{ x: sx(lo), y: sz(top) }, { x: sx(hi), y: sz(top) }, { x: sx(hi), y: sz(bottom) }, { x: sx(lo), y: sz(bottom) }]], fill, stroke: 'secondary' })
    const pressures = pad.transversePlacementChallenges.map(c => c.action.compressionOnly.peakPressureMpa)
    const pressureLabel = pressures.every(v => v !== null) ? Math.max(...pressures as number[]).toFixed(2) + ' MPa with shifts.' : 'unavailable for this case.'
    portalBearing.primitives.push(text('bearing-section-label', 159, 29, 'B · section along beam', 'label'),
      sr('bearing-masonry-section', wall.core[0], wall.core[1], 3150, pad.topMm, 'faint'),
      sr('bearing-pad-section', pad.rect[0], pad.rect[2], pad.bottomMm, pad.topMm, 'context'),
      sr('bearing-finish-section', planWindow[0], planWindow[2], v.plankEndTopMm, s.firstFflMm, 'faint'),
      sr('bearing-plank-section', planWindow[0], axis - s.portalBearing.wallCoreMm / 2 + s.layout.nominalMasonryBearingMm, v.plankEndBottomMm, v.plankEndTopMm, 'paper'),
      sr('bearing-bed-section', pad.beamFootprint[0], pad.beamFootprint[2], pad.topMm, v.portalSteelBottomMm, 'faint'),
      sr('bearing-beam-section', axis, planWindow[2], v.portalSteelBottomMm, v.portalSteelTopMm, 'context'),
      text('bearing-section-finish-label', 163, 47, 'FINISH / ALLOWANCES'),
      text('bearing-section-plank-label', 162, 78, 'PLANK'),
      text('bearing-section-beam-label', 250, 78, 'BEAM'),
      text('bearing-section-pad-label', 213, 126, 'PAD'),
      text('bearing-section-wall-label', 184, 155, 'MASONRY'),
      text('bearing-pad-level', 159, 173, `Pad top ${pad.topMm}; depth ${s.portalBearing.padstoneDepthMm}; bed ${s.bearingBedMm}.`),
      text('bearing-flat-bottom', 159, 180, `Beam and plank underside: ${v.portalSteelBottomMm} mm.`),
      text('bearing-top-margin', 159, 187, `Finish + setting spare above steel: ${v.portalFinishAndSettingMarginMm.toFixed(1)} mm.`),
      text('bearing-demand', 16, 173, `Factored local pad action: ${pad.ultimate.forceKn.toFixed(2)} kN.`),
      text('bearing-pressure', 16, 180, `Peak contact demand: ${pressureLabel}`),
      text('bearing-pressure-scope', 16, 187, 'Compression-only bed; pad/masonry resistance remains open.'),
      text('bearing-open', 16, 200, 'Beam restraint, ties, thermal wall returns and installed tolerances remain to be designed. Source house unchanged.'))
  } else portalBearing.primitives.push(text('bearing-cap-control', 16, 40, 'Steel-cap control: no direct masonry padstones selected.'))
  const governingStability = result.stability.members.reduce((a, b) => (b.bearingOnly.momentRatio ?? -1) > (a.bearingOnly.momentRatio ?? -1) ? b : a)
  const stability: DrawingSceneV2 = { widthMm: 297, heightMm: 210, viewId: 'STR-STEEL-PRECAST-STABILITY',
    title: 'Conditional steel buckling and prefab placement actions', scaleDenominator: 'NTS', sourceId: result.caseId,
    description: 'Source-bound comparison tables. No intermediate floor restraint is credited. Placement torques are static floor-body actions, not prop loads or complete erection design.',
    primitives: [text('stability-title', 14, 13, 'Steel stability / prefab placement actions', 'label'),
      text('stability-subtitle', 14, 21, 'Candidate comparison · NTS · first-generation UK SCI method · installed restraint remains open'),
      text('stability-member-title', 14, 32, 'A · unrestrained member comparison', 'label'),
      text('stability-member-heading', 14, 41, 'Member'), text('stability-moment-heading', 93, 41, 'MEd'),
      text('stability-capacity-heading', 111, 41, 'Mb'), text('stability-ratio-heading', 132, 41, 'Use'),
      ...result.stability.members.flatMap((b, i): DrawingPrimitiveV2[] => {
        const y = 49 + i * 6, r = b.bearingOnly
        return [...(r.momentRatio !== null && r.momentRatio > .95 ? [{ kind: 'rect' as const, id: 'governing-' + b.id, x: 12, y: y - 4,
          width: 137, height: 6, fill: 'faint' as const }] : []),
          text('stability-member-' + b.id, 14, y, `B${i + 1} ${b.id}`),
          text('stability-moment-' + b.id, 93, y, r.ultimateMomentKnm.toFixed(1)),
          text('stability-capacity-' + b.id, 111, y, r.bucklingResistanceKnm?.toFixed(1) ?? '—'),
          text('stability-ratio-' + b.id, 132, y, r.momentRatio === null ? '—' : (100 * r.momentRatio).toFixed(1) + '%')]
      }),
      text('stability-method-1', 14, 147, 'MEd and Mb in kNm. Bearing-only ends; kL = 1.4L + 2h.'),
      text('stability-method-2', 14, 154, 'Top-flange load; C1 = 1; no floor or grout restraint credited.'),
      text('stability-method-3', 14, 161, 'Finite-bearing overhangs and all connection notches remain open.'),
      text('stability-erection-title', 161, 32, 'B · one-sided placement envelope', 'label'),
      text('stability-erection-heading', 161, 41, 'Support line'), text('stability-nominal-heading', 241, 41, 'Nominal'),
      text('stability-shift-heading', 270, 41, 'Shifted'),
      ...result.stability.supportLines.flatMap((r, i): DrawingPrimitiveV2[] => {
        const y = 49 + i * 7
        return [text('erection-line-' + r.id, 161, y, r.id),
          text('erection-nominal-' + r.id, 241, y, r.nominal.maximumAbsoluteTorqueKnm.toFixed(3)),
          text('erection-shift-' + r.id, 270, y, r.placementChallenge.maximumAbsoluteTorqueKnm.toFixed(3))]
      }),
      text('erection-method-1', 161, 127, 'Maximum applied torque in kNm, static prefab selfweight only.'),
      text('erection-method-2', 161, 134, `Sampled spanwise positions: 0 and ±${s.bearingToleranceEachMm} mm.`),
      text('erection-method-3', 161, 141, 'Both finite contact centres and reactions are recomputed.'),
      text('erection-method-4', 161, 148, 'Opposite sides may be placed separately; no cancellation credit.'),
      text('erection-method-5', 161, 155, 'These are applied actions, not support torque or prop reactions.'),
      text('stability-weight', 14, 177, `${result.stability.bodies.length} factory floor bodies · own weight ${result.stability.nominalFloorPrecastBalance.appliedKn.toFixed(3)} kN · no finishes, site grout or construction live load.`),
      text('stability-open-1', 14, 187, 'Still open: stair erection, temporary works, end restraint, combined torsion, ties, local bearing, fire and actual materials.'),
      text('stability-open-2', 14, 197, `Governing conditional member: ${governingStability.id}. Current section sizes remain authored inputs; complete acceptance is withheld.`),
    ] }
  const stairPad = result.stairWestBearing
  const stairBearing: DrawingSceneV2 = { widthMm: 297, heightMm: 210, viewId: 'STR-STEEL-PRECAST-STAIR-BEARING',
    title: 'Direct precast bearing below the stair window', scaleDenominator: 10, sourceId: result.caseId,
    description: 'Local plan and section of the candidate midlanding bearing. Window and guard locations are projected references above the beam; no guard fixings or installed connection are accepted.',
    primitives: [text('stair-bearing-title', 14, 13, 'Stair landing · direct precast wall bearing', 'label'),
      text('stair-bearing-scope', 14, 21, 'Candidate detail · dimensions in mm · 1:10 at A4 · new masonry receiver, no inherited RC capacity')] }
  if (stairPad.pad) {
    const d = stairPad, pad = d.pad!, midY = g.stair.bearingAxesYMm[1], flange = s.sections.floor.widthMm
    const pp = (x: number, y: number) => ({ x: 22 + (x - 200) / 10, y: 166 - (y - 6800) / 10 })
    const sp = (x: number, level: number) => ({ x: 158 + (x - 200) / 10, y: 166 - (level - 1000) / 10 })
    const detailRect = (id: string, a: { x: number; y: number }, b: { x: number; y: number }, fill: 'paper' | 'faint' | 'context' = 'faint'): DrawingPrimitiveV2 => ({
      kind: 'path', id, rings: [[a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }]], stroke: 'secondary', fill })
    const detailLine = (id: string, a: { x: number; y: number }, b: { x: number; y: number }, dashed = false): DrawingPrimitiveV2 => ({
      kind: 'line', id, a, b, role: 'secondary', ...(dashed ? { dash: 'datum' as const } : {}) })
    const [cold, south, warm, north] = d.padXYXYMm
    stairBearing.primitives.push(
      text('stair-plan-title', 14, 33, 'A · plan at the beam bearing', 'label'),
      text('stair-section-title', 150, 33, 'B · west bearing section', 'label'),
      detailRect('stair-plan-wall', pp(cold, 8000), pp(warm, 6800)),
      detailRect('stair-plan-pad', pp(cold, north), pp(warm, south), 'context'),
      detailRect('stair-plan-beam', pp(d.beamCutXMm, midY + flange / 2), pp(1200, midY - flange / 2), 'paper'),
      detailLine('stair-plan-axis', pp(220, midY), pp(1300, midY), true),
      text('stair-plan-beam-note', 68, 118, 'UC continues to post'),
      text('stair-plan-pad-note', 48, 94, `Pad ${d.padWidthMm} × ${d.padLengthMm}`),
      detailLine('stair-plan-pad-leader', { x: 61, y: 96 }, pp(warm, north)),
      text('stair-plan-seat-note', 48, 145, `Seat ${d.nominalBearingMm}; ${d.remainingBearingMm} after contact loss`),
      text('stair-plan-wall-note', 14, 171, '140 mm wall core retained; no room or stair shift.'),
      ...g.stair.westWindowYMm.flatMap((y, i) => [detailLine('stair-window-jamb-' + i, pp(230, y), pp(450, y), true),
        text('stair-jamb-label-' + i, 50, pp(450, y).y + (i ? -2 : 2), `Window jamb Y${y} above`)]),
      ...g.stair.guardLegsYMm.flatMap((y, i) => {
        const v = pp((g.stair.referenceGuardBasePlateXMm[0] + g.stair.referenceGuardBasePlateXMm[1]) / 2, y)
        return [detailLine('stair-guard-cross-x-' + i, { x: v.x - 2, y: v.y }, { x: v.x + 2, y: v.y }),
          detailLine('stair-guard-cross-y-' + i, { x: v.x, y: v.y - 2 }, { x: v.x, y: v.y + 2 }),
          text('stair-guard-note-' + i, 50, v.y + (i ? 2 : 3), `Guard leg Y${y} above; fixing open`)]
      }),
      detailRect('stair-section-wall', sp(cold, d.windowSillMm), sp(warm, 1000)),
      detailRect('stair-section-pocket', sp(cold, d.pocketZMm[1]), sp(warm, d.pocketZMm[0]), 'paper'),
      detailRect('stair-section-pad', sp(cold, d.padTopMm), sp(warm, d.padBottomMm), 'context'),
      detailRect('stair-section-bed', sp(d.beamCutXMm, d.steelBottomMm), sp(warm, d.padTopMm), 'faint'),
      detailRect('stair-section-steel', sp(d.beamCutXMm, d.steelTopMm), sp(1200, d.steelBottomMm), 'paper'),
      detailLine('stair-section-top-flange', sp(d.beamCutXMm, d.steelTopMm - s.sections.floor.flangeThicknessMm), sp(1200, d.steelTopMm - s.sections.floor.flangeThicknessMm)),
      detailLine('stair-section-bottom-flange', sp(d.beamCutXMm, d.steelBottomMm + s.sections.floor.flangeThicknessMm), sp(1200, d.steelBottomMm + s.sections.floor.flangeThicknessMm)),
      detailRect('stair-section-landing', sp(warm, result.stair.landing.firstFflMm - s.stairConstruction.finishDepthMm),
        sp(1200, d.steelTopMm + s.bearingBedMm)),
      detailLine('stair-section-ffl', sp(warm, result.stair.landing.firstFflMm), sp(1200, result.stair.landing.firstFflMm), true),
      text('stair-section-ffl-note', 263, sp(1200, result.stair.landing.firstFflMm).y + 3, `${result.stair.landing.firstFflMm} FFL`),
      text('stair-section-steel-note', 263, sp(1200, d.steelTopMm).y + 2, `${d.steelTopMm} steel`),
      text('stair-section-pad-top-note', 222, 133, `${d.padTopMm.toFixed(1)} pad top / ${d.bedMm} bed`),
      text('stair-section-pad-bottom-note', 222, 148, `${d.padBottomMm.toFixed(1)} pad bottom`),
      detailLine('stair-section-pad-top-leader', { x: 219, y: 131 }, sp(warm, d.padTopMm)),
      detailLine('stair-section-pad-bottom-leader', { x: 219, y: 146 }, sp(warm, d.padBottomMm)),
      text('stair-section-window-note', 150, 66, `Window sill ${d.windowSillMm}; head ${d.windowHeadMm} retained`),
      text('stair-section-guard-note', 150, 52, `Guard base ${d.guard.baseMm}: ${d.guard.baseAbovePadTopMm.toFixed(1)} above pad`),
      text('stair-section-wall-note', 150, 171, 'New masonry spandrel; pocket closure and capacity open.'),
      text('stair-result-1', 14, 177, `One ${d.padWidthMm} × ${d.padLengthMm} × ${d.padDepthMm} factory pad removes the 2.1 m sill beam and one crossed steel joint.`),
      text('stair-result-2', 14, 185, `Pad ULS ${pad.ultimateKn.toFixed(2)} kN; nominal / worst challenged bed peaks ${pad.nominal.compressionOnly.peakPressureMpa!.toFixed(3)} / ${Math.max(...pad.cases.map(c => c.compressionOnly.peakPressureMpa ?? 0)).toFixed(3)} MPa.`),
      text('stair-result-3', 14, 193, 'Pocket includes steel, fire-side allowance and transverse position reserve. Bedding / lining / closure mass remains open.'),
      text('stair-result-4', 14, 201, 'Still open: both guard fixings, masonry/pad resistance, beam restraint, half-height post joint and thermal/fire assembly.'),
    )
  } else stairBearing.primitives.push(text('stair-sill-control', 14, 43, 'Steel-sill control retained. No direct stair padstone selected.'))
  if (!result.stability.sourceBudgetComparisonApplicable) stability.primitives = [
    text('stability-withdrawn-title', 16, 16, 'Member and erection comparisons withdrawn for the joint edit', 'label'),
    text('stability-withdrawn-reason', 16, 28, 'The former component load paths do not include the replacement endplates and transferred stair reaction.'),
    text('stability-withdrawn-known', 16, 40, 'Use the source-bound known-gravity ledger for its explicitly force-only bending and unresolved offset duties.'),
    text('stability-withdrawn-limits', 16, 52, 'Joint moment/stiffness, restraint, torsion, member stability, temporary erection and local bearing remain unqualified.'),
  ]
  for (const scene of [plan, section, units, portalBearing, stability, stairBearing]) scene.primitives.unshift({ kind: 'rect', id: 'paper-background', x: 0, y: 0,
    width: scene.widthMm, height: scene.heightMm, fill: 'paper' })
  return { plan, section, units, portalBearing, stability, stairBearing }
}
