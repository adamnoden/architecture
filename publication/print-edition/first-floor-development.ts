import { createHash } from 'node:crypto'
import { prepareCurrentDesignCompile } from '../../compiler/reference-house/current-design/compile.js'
import { entryVoid, layoutRevision } from '../../compiler/reference-house/georgian/layout-revision.js'
import type { DesignSnapshot } from '../../compiler/reference-house/current-design/snapshot.js'
import { translateDrawingPrimitive } from '../../compiler/publication-drawing-v2/composition.js'
import type { DrawingPrimitiveV2, DrawingSceneV2 } from '../../compiler/publication-drawing-v2/model.js'
import { PLT_CANDIDATE_TOKENS } from '../../compiler/publication-drawing-v2/plt-candidate-tokens.js'
import { renderDrawingSceneV2SvgWithTokens } from '../../compiler/publication-drawing-v2/svg.js'
import { createPlanPaperProjection } from '../../compiler/publication-drawing/projection.js'
import { createNorthCorridorCandidate, northCorridorIds } from '../../project/had/studies/north-corridor/source.js'

export const developmentSourcePath = 'project/had/studies/north-corridor/source.ts'
export const developmentPlateName = 'first-floor-development'
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const tokens = {
  ...PLT_CANDIDATE_TOKENS, fontFamily: 'Arial, Helvetica, sans-serif',
  textMm: { label: 3.35, note: 3.1, marker: 3.1 },
}
const scaleDenominator = 100
const expectedRooms = [
  'FIRST/U-BED2', 'FIRST/U-BED3', 'FIRST/U-ENS3', 'FIRST/U-BATH',
  'FIRST/U-ENSP', northCorridorIds.bedroom4, northCorridorIds.principal, northCorridorIds.hall,
].sort()

/** A reader view of the selected arrangement, not an admitted whole-house plan.
 * Native architectural primitives are only translated; annotations are decoration.
 * The candidate withholds stair geometry, installed doors, support and services.
 */
export function compileFirstFloorDevelopmentPlate(design: DesignSnapshot = createNorthCorridorCandidate()) {
  const plans = prepareCurrentDesignCompile(design).plans({ scaleDenominator })
  if (plans.status !== 'CANDIDATE_NOMINAL_PLAN_ONLY' || plans.source.id !== 'SPECIMEN-NORTH-CORRIDOR') {
    throw new Error('The development plate requires the north-corridor candidate, not the admitted nominal family')
  }
  if (plans.source.planDigest !== prepareCurrentDesignCompile(createNorthCorridorCandidate()).source.planDigest) {
    throw new Error('Review changed owner-selected corridor geometry before publication')
  }
  if (design.storeys.FIRST.rooms.map(r => r.id).sort().join('|') !== expectedRooms.join('|')) {
    throw new Error('Review the changed first-floor room programme')
  }
  const native = plans.plans.FIRST
  if (native.primitives.some(p => p.kind === 'text')) throw new Error('Review changed native candidate annotations')
  const { widthMm, depthMm, court } = design.envelope
  if (widthMm !== 12000 || depthMm !== 12000) throw new Error('Review the changed house envelope and comparative page frame')
  // Match the old plan's shell position and reduction; no geometry rescaling.
  const paperOrigin = { x: 27, y: 28 }
  const nativeMargin = (native.widthMm - widthMm / scaleDenominator) / 2
  const nativeMarginY = (native.heightMm - depthMm / scaleDenominator) / 2
  const p = createPlanPaperProjection({
    scaleDenominator, modelBounds: { x: 0, y: 0, width: widthMm, height: depthMm }, paperOrigin,
  })
  const geometry = native.primitives.map(q => translateDrawingPrimitive(q, paperOrigin.x - nativeMargin, paperOrigin.y - nativeMarginY))
  const labels: DrawingPrimitiveV2[] = []
  const text = (id: string, x: number, y: number, value: string, role: 'label' | 'note' | 'marker' = 'label', rotateDeg?: number) =>
    labels.push({ kind: 'text', id, x, y, value, role, anchor: 'middle', ...(rotateDeg === undefined ? {} : { rotateDeg }) })
  const label = (id: string, x: number, y: number, value: string, role: 'label' | 'note' = 'label') => {
    const q = p.point(x, y)
    text(id, q.x, q.y + 1.1, value, role)
  }
  const line = (id: string, x1: number, y1: number, x2: number, y2: number) =>
    labels.push({ kind: 'line', id, a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, role: 'secondary' })

  for (const room of design.storeys.FIRST.rooms) {
    const b = [...room.boxes].sort((a, b) => b.width * b.depth - a.width * a.depth)[0]
    if (!b) throw new Error('Missing source room bounds: ' + room.id)
    const value = room.id === northCorridorIds.hall ? 'Garden-side corridor' : room.label
    const role = room.id === northCorridorIds.hall ? 'note' : 'label'
    if (room.id === 'FIRST/U-ENS3') {
      label('reader-' + room.id + '-1', b.x + b.width * .21, b.y + b.depth * .675, 'En', 'note')
      label('reader-' + room.id + '-2', b.x + b.width * .21, b.y + b.depth * .342, 'suite', 'note')
    } else {
      label('reader-' + room.id, b.x + b.width / 2 - (room.id === 'FIRST/U-BATH' ? 140 : 0), b.y + b.depth / 2, value, role)
    }
  }
  label('reader-court', court.x + court.width / 2, court.y + court.depth / 2, 'Courtyard')
  label('reader-court-size', court.x + court.width / 2, court.y + court.depth / 2 - 500, `${court.width} × ${court.depth}`, 'note')

  // The original technical study explicitly shows this inherited nominal void
  // reservation. It is a dashed comparison, not a certified slab edge or guard.
  labels.push({ kind: 'rect', id: 'reader-entrance-void-reservation',
    ...p.rect({ ...entryVoid, height: entryVoid.depth }), stroke: 'secondary', dash: 'overhead', fill: 'none',
    metadata: { scope: 'inherited nominal reservation; guard not selected' },
  })
  label('reader-void-1', entryVoid.x + entryVoid.width / 2, entryVoid.y + entryVoid.depth / 2 + 200, 'Entrance void', 'note')
  label('reader-void-2', entryVoid.x + entryVoid.width / 2, entryVoid.y + entryVoid.depth / 2 - 250, 'reservation', 'note')

  // Do not draw an old stair or invented opening. The label's position only
  // refers to the inherited stair territory, whose correspondence is withheld.
  const s = layoutRevision.stair
  label('reader-stair-1', s.x + s.width / 2, s.y + s.length / 2 + 200, 'Stair opening', 'note')
  label('reader-stair-2', s.x + s.width / 2, s.y + s.length / 2 - 250, 'unresolved', 'note')

  const left = paperOrigin.x, top = paperOrigin.y
  const right = left + p.length(widthMm), bottom = top + p.length(depthMm)
  line('reader-width', left, 10, right, 10)
  for (const x of [left, right]) line('reader-width-tick-' + x, x, 8.5, x, top)
  text('reader-width-label', (left + right) / 2, 7.8, `${widthMm} mm`, 'note')
  line('reader-depth', 10, top, 10, bottom)
  for (const y of [top, bottom]) line('reader-depth-tick-' + y, 8.5, y, left, y)
  text('reader-depth-label', 6.8, (top + bottom) / 2, `${depthMm} mm`, 'note', -90)
  text('reader-garden-side', (left + right) / 2, 22, 'Garden', 'marker')
  text('reader-entrance-side', (left + right) / 2, bottom + 7, 'Entrance', 'marker')
  const scaleBarLength = p.length(3000)
  for (let i = 0; i <= 3; i++) line('reader-bar-tick-' + i, right - scaleBarLength + p.length(i * 1000), 165.5, right - scaleBarLength + p.length(i * 1000), 168.5)
  line('reader-scale-bar', right - scaleBarLength, 167, right, 167)
  text('reader-scale-label', right - scaleBarLength / 2, 171.5, '3 m', 'note')

  const scene: DrawingSceneV2 = {
    ...native, widthMm: 168, heightMm: 176, viewId: 'PRINT-FIRST-FLOOR-DEVELOPMENT',
    title: 'First floor — later corridor development',
    description: 'Owner-selected garden-side corridor arrangement; nominal wall and opening reservations. The stair opening and building-wide geometry are unresolved. Not part of the earlier coordinated architectural drawing family.',
    primitives: [...geometry, ...labels],
  }
  const parent = renderDrawingSceneV2SvgWithTokens(native, tokens) + '\n'
  const svg = renderDrawingSceneV2SvgWithTokens(scene, tokens) + '\n'
  return { source: plans.source, parent, svg, parentSha256: digest(parent), printSha256: digest(svg), native, scene }
}
