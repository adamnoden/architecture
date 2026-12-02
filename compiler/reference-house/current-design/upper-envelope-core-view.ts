import type { DrawingPrimitiveV2, DrawingSceneV2 } from '../../publication-drawing-v2/model.js'
import type { calculateSteelPrecast } from './steel-precast-kernel.js'

/** Source/result inspection only. The footprint is not a selected vertical section. */
export function drawUpperEnvelopeCore(result: ReturnType<typeof calculateSteelPrecast>): DrawingSceneV2 | null {
  const boundary = result.wholeFloorGravity
  if (boundary.status !== 'computed-boundary-ledger' || !boundary.upperEnvelopeCoreStock) return null
  const stock = boundary.upperEnvelopeCoreStock, scale = 50
  const point = (x: number, y: number) => ({ x: 16 + x / scale, y: 270 - y / scale })
  const rectangle = (id: string, r: readonly number[], fill: 'none' | 'faint'): DrawingPrimitiveV2 => ({ kind: 'rect', id,
    ...point(r[0], r[3]), width: (r[2] - r[0]) / scale, height: (r[3] - r[1]) / scale, stroke: 'secondary', fill })
  const text = (id: string, x: number, y: number, value: string, role: 'label' | 'note' = 'note'): DrawingPrimitiveV2 => ({ kind: 'text', id, x, y, value, role })
  const partial = boundary.envelopeReceiverPaths!.filter(r => !r.fullOriginalCoreWidthContained).reduce((s, r) => s + r.permanentKn, 0)
  const routes = boundary.envelopeReceiverPaths!, byKind = (k: string) => routes.filter(r => r.kind === k).reduce((s, r) => s + r.permanentKn, 0)
  return { widthMm: 420, heightMm: 297, viewId: 'STR-UPPER-ENVELOPE-CORE-STOCK', sourceId: result.caseId,
    title: 'Upper enclosure core stock and finite receivers', scaleDenominator: scale,
    description: 'Projected source core footprints, clear-profile markers and finite steel. Unlocated height budget; plan cells do not establish load spread, bedding, lower paths or resistance.',
    primitives: [
      { kind: 'rect', id: 'paper-background', x: 0, y: 0, width: 420, height: 297, fill: 'paper' },
      text('title', 16, 12, 'Upper enclosure cores · stock and finite receiving paths', 'label'),
      text('basis', 16, 21, `${stock.heightBudgetMm} mm authored height budget; exact core ownership and clear profiles; north up · 1:50`),
      ...stock.walls.map(w => ({ ...rectangle(`envelope-${w.id}`, w.rectXYXYMm, 'faint'), metadata: { objectId: `FIRST/ENVELOPE/${w.id}` } })),
      ...result.geometry.upperWalls.map(w => {
        const along = w.a[0] !== w.b[0] ? 0 : 1, lo = Math.min(w.a[along], w.b[along]), hi = Math.max(w.a[along], w.b[along])
        return rectangle(`internal-${w.id}`, along === 0 ? [lo, w.core[0], hi, w.core[1]] : [w.core[0], lo, w.core[1], hi], 'none')
      }),
      ...result.geometry.upperEnvelopeCoreSource!.firstArches.map(a => {
        const w = stock.walls.find(w => w.id === a.wall)!, n = 1 - w.alongAxis, normal = (w.rectXYXYMm[n] + w.rectXYXYMm[n + 2]) / 2
        const aa: [number, number] = [0, 0], bb: [number, number] = [0, 0]
        aa[w.alongAxis] = a.centre - a.width / 2; bb[w.alongAxis] = a.centre + a.width / 2; aa[n] = bb[n] = normal
        return { kind: 'line', id: `clear-profile-${a.id}`, a: point(...aa), b: point(...bb), role: 'secondary', dash: 'datum' } as DrawingPrimitiveV2
      }),
      ...result.beams.filter(b => routes.some(r => r.kind === 'finite-steel-plan-contact' && r.receiverId === b.id)).map(b => {
        const along = b.a[0] !== b.b[0] ? 0 : 1, n = 1 - along
        const box = [0, 0, 0, 0]; box[along] = b.a[along]; box[along + 2] = b.b[along]
        box[n] = b.a[n] - b.section.widthMm / 2; box[n + 2] = b.a[n] + b.section.widthMm / 2
        return { ...rectangle(`finite-${b.id}`, box, 'none'), metadata: { memberId: b.id, finiteStockOnly: true } }
      }),
      text('quantities', 278, 37, 'Added core budget · kN', 'label'),
      ...stock.walls.flatMap((w, i) => [text(`row-label-${w.id}`, 278, 49 + i * 8, w.id),
        text(`row-value-${w.id}`, 360, 49 + i * 8, w.permanentKn.toFixed(3))]),
      text('gross', 278, 123, `Gross rings: ${stock.inventory.grossPermanentKn.toFixed(3)}`),
      text('clear', 278, 131, `After clear profiles: ${stock.inventory.afterClearProfilesKn.toFixed(3)}`),
      text('overlap', 278, 139, `Internal-core ownership: −${stock.inventory.internalOverlapKn.toFixed(3)}`),
      text('net', 278, 150, `Added once: ${stock.inventory.addedPermanentKn.toFixed(3)} kN`, 'label'),
      text('steel', 278, 166, `Finite steel plan cells: ${byKind('finite-steel-plan-contact').toFixed(3)} kN`),
      text('floor', 278, 174, `Floor/joint cells: ${(byKind('factory-unit') + byKind('joint-closure')).toFixed(3)} kN`),
      text('partial', 278, 186, `Partial-width stock: ${partial.toFixed(3)} kN`),
      text('distribution', 278, 194, 'Cell location does not qualify full-core distribution.'),
      text('scope-1', 278, 212, 'Height is a stock budget, not a located wall.'),
      text('scope-2', 278, 220, 'Receiver beds, camber and roof wallhead remain open.'),
      text('scope-3', 278, 228, 'Ground openings still need arch/lintel transfer.'),
      text('scope-4', 278, 236, 'Finishes, hardware and roof actions are excluded.'),
      text('scope-5', 278, 244, 'No physical contact or resistance acceptance.'),
      text('legend', 16, 285, 'Grey: disjoint upper core footprints. Dashed: FIRST clear profiles projected. Outlines: finite receiving steel, not load-spread proof.'),
    ] }
}
