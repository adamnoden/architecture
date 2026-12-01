import type { calculateSteelPrecast } from './steel-precast-kernel.js'
import type { DrawingSceneV2, DrawingPrimitiveV2 } from '../../publication-drawing-v2/model.js'

/** Dimensions come from the same finite joint as the saved compile. */
export function drawRearEndPlate(result: ReturnType<typeof calculateSteelPrecast>): DrawingSceneV2 | null {
  const j = result.rearEndPlate
  if (!j) return null
  const child = result.beams.find(b => b.id === j.childId)!, parent = result.beams.find(b => b.id === j.parentId)!
  const top = result.section.topBearingSteelTopMm, x0 = child.a[0], y0 = j.childEndYMm
  const primitives: DrawingPrimitiveV2[] = []
  const text = (id: string, x: number, y: number, value: string): DrawingPrimitiveV2 => ({ kind: 'text', id, x, y, value, role: 'note' })
  const box = (id: string, rect: readonly number[], map: (a: number, b: number) => {x: number; y: number}, fill: 'faint' | 'context' | 'paper') => {
    const a = map(rect[0], rect[3]), b = map(rect[2], rect[1])
    primitives.push({ kind: 'path', id, rings: [[a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }]], stroke: 'secondary', fill })
  }
  const plan = (x: number, y: number) => ({ x: 61 + (x - x0) / 5, y: 102 - (y - y0) / 5 })
  const elevation = (x: number, z: number) => ({ x: 164 + (x - x0) / 5, y: 53 + (top - z) / 5 })
  const section = (y: number, z: number) => ({ x: 246 + (y - y0) / 5, y: 53 + (top - z) / 5 })
  const wall = result.geometry.floorSupportWalls.find(w => w.id === 'rear-west')!
  box('wall-plan', [x0 - 210, wall.core[0], x0 + 210, wall.core[1]], plan, 'faint')
  box('child-plan', [x0 - child.section.widthMm / 2, y0 - 140, x0 + child.section.widthMm / 2, y0], plan, 'paper')
  box('parent-plan', [parent.a[0] - parent.section.widthMm / 2, j.parentStartYMm, parent.a[0] + parent.section.widthMm / 2, y0 + 230], plan, 'paper')
  for (const [i, p] of [...j.plates.entries()].reverse()) {
    const r = p.xyzxyzMm
    box(`plate-plan-${i}`, [r[0], r[1], r[3], r[4]], plan, 'context')
    box(`plate-elevation-${i}`, [r[0], r[2], r[3], r[5]], elevation, i ? 'faint' : 'paper')
    box(`plate-section-${i}`, [r[1], r[2], r[4], r[5]], section, 'context')
  }
  box('child-section', [y0 - 100, top - child.section.depthMm, y0, top], section, 'paper')
  box('parent-section', [j.parentStartYMm, top - parent.section.depthMm, y0 + 140, top], section, 'paper')
  for (const [i, h] of j.holes.entries()) {
    const a = elevation(h.xMm, h.zMm)
    primitives.push({ kind: 'path', id: `hole-${i}`, rings: [Array.from({ length: 32 }, (_, n) => ({
      x: a.x + h.holeDiameterMm / 10 * Math.cos(2 * Math.PI * n / 32),
      y: a.y + h.holeDiameterMm / 10 * Math.sin(2 * Math.PI * n / 32) }))], stroke: 'primary', fill: 'none' })
  }
  primitives.push(text('title', 14, 12, 'Rear beam joint · paired endplate comparison'),
    text('status', 14, 20, '1:5 · finite geometry and known gravity · connection resistance unqualified'),
    text('plan-label', 15, 31, 'Plan · north up'), text('elevation-label', 124, 31, 'End elevation · bolt holes'), text('section-label', 220, 31, 'Longitudinal cut'),
    text('stock', 14, 140, `UB end ${j.childEndYMm}; plate interface ${j.plateInterfaceYMm}; UC start ${j.parentStartYMm}.`),
    text('bearing', 14, 148, `UC seat ${j.settings.parentSeatLengthMm}; remaining after position loss ${j.settings.parentSeatLengthMm - result.settings.bearingToleranceEachMm} mm.`),
    text('plates', 14, 156, `Plates ${j.settings.plateWidthMm} / ${j.settings.parentPlateWidthMm} wide × ${j.settings.plateHeightMm} high × ${j.settings.plateThicknessMm} thick.`),
    text('holes', 14, 164, `Hole diameter ${j.settings.holeDiameterMm}; minimum authored tool reserve ${Math.min(...j.holes.map(h => Math.min(h.webToolReserveMm, h.flangeToolReserveMm))).toFixed(1)} mm.`),
    text('demand', 14, 172, j.demand ? `Known UB end G / Q ${j.demand.childStockEndForceKn.permanent.toFixed(3)} / ${j.demand.childStockEndForceKn.variable.toFixed(3)} kN; stock-offset duty ${j.demand.stockEndToParentUltimateMomentKnm.toFixed(3)} kNm.` : 'Known-gravity demand outside supported domain.'),
    text('holds', 14, 184, 'Open: bolts, welds, plate/local steel, rotation, torsion, fire, erection, plate-edge floor contact and lower receiver.'),
    text('cut-note', 14, 192, 'Section is an envelope view: webs/flanges, welds, bolts, bedding and reinforcement are not fabrication details.'),
    text('scope', 14, 200, 'No changed floor or wall is adopted. The original stock clash remains the unchanged control.'))
  return { widthMm: 297, heightMm: 210, viewId: 'STR-REAR-ENDPLATE', title: 'Rear paired endplate candidate',
    description: 'Finite stock, authored holes and force-transfer duties at the existing rear masonry core. No connection, installed or whole-house acceptance.',
    scaleDenominator: 5, sourceId: result.caseId,
    primitives: [{ kind: 'rect', id: 'paper-background', x: 0, y: 0, width: 297, height: 210, fill: 'paper' }, ...primitives] }
}
