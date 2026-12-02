import type { EngineeringReply } from './engineering-api.js'
type NativeSteel = NonNullable<EngineeringReply['steelPrecast']>
type Steel = Pick<NativeSteel, 'walls' | 'planSvg'> & { interaction: Omit<NativeSteel['interaction'], 'schema'> }
type Context = { key: object; steel: Steel }
type Wall = Steel['walls'][number]
const ns = 'http://www.w3.org/2000/svg'

/** A gesture previews geometry only; one shared semantic edit owns its result. */
export function installSteelWallDrag(svg: SVGSVGElement, read: () => Context | undefined,
  select: (id: string) => void, commit: (id: string, fromMm: number[], toMm: number[]) => void, status: HTMLElement) {
  let gesture: { key: object; wall: Wall; pointerId: number; startNormalMm: number; deltaMm: number; ghost: SVGLineElement } | undefined
  const point = (event: PointerEvent, context: Context) => {
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()), t = context.steel.interaction.modelToPaper
    const model = [(p.x - t.xOffset) / t.xScale, (p.y - t.yOffset) / t.yScale]
    return model.every(Number.isFinite) ? model : undefined
  }
  const cancel = () => {
    const old = gesture; gesture = undefined
    if (old) { old.ghost.remove(); if (svg.hasPointerCapture(old.pointerId)) svg.releasePointerCapture(old.pointerId) }
    status.textContent = ''
  }
  const line = (wall: Wall, context: Context, delta = 0) => {
    const t = context.steel.interaction.modelToPaper, normal = wall.a[1] === wall.b[1] ? 1 : 0
    return { x1: t.xOffset + (wall.a[0] + (normal === 0 ? delta : 0)) * t.xScale,
      y1: t.yOffset + (wall.a[1] + (normal === 1 ? delta : 0)) * t.yScale,
      x2: t.xOffset + (wall.b[0] + (normal === 0 ? delta : 0)) * t.xScale,
      y2: t.yOffset + (wall.b[1] + (normal === 1 ? delta : 0)) * t.yScale }
  }
  const setLine = (target: SVGLineElement, values: ReturnType<typeof line>) => {
    for (const [name, value] of Object.entries(values)) target.setAttribute(name, String(value))
  }
  const render = () => {
    cancel(); svg.replaceChildren()
    const context = read(); svg.toggleAttribute('hidden', !context)
    if (!context) return
    const { steel } = context, v = steel.interaction
    svg.setAttribute('viewBox', v.viewBox.join(' '))
    const image = document.createElementNS(ns, 'image')
    image.setAttribute('href', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(steel.planSvg))
    image.setAttribute('width', String(v.paperWidthMm)); image.setAttribute('height', String(v.paperHeightMm))
    svg.append(image)
    for (const wall of steel.walls) {
      const hit = document.createElementNS(ns, 'line'); setLine(hit, line(wall, context))
      hit.dataset.wallId = wall.id
      hit.dataset.modelNormalScale = String(wall.a[1] === wall.b[1] ? v.modelToPaper.yScale : v.modelToPaper.xScale)
      hit.setAttribute('stroke-width', String(Math.max(2, (wall.core[1] - wall.core[0]) * Math.abs(v.modelToPaper.xScale))))
      svg.append(hit)
    }
  }
  svg.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return
    const context = read(), target = event.target instanceof Element ? event.target.closest<SVGLineElement>('[data-wall-id]') : null
    const wall = context?.steel.walls.find(w => w.id === target?.dataset.wallId)
    if (!context || !wall) return
    const start = point(event, context); if (!start) return
    cancel(); select(wall.id)
    const ghost = document.createElementNS(ns, 'line'); ghost.id = 'steel-wall-drag-ghost'; setLine(ghost, line(wall, context))
    ghost.setAttribute('stroke-width', String((wall.core[1] - wall.core[0]) * Math.abs(context.steel.interaction.modelToPaper.xScale)))
    svg.append(ghost)
    gesture = { key: context.key, wall, pointerId: event.pointerId, startNormalMm: start[wall.a[1] === wall.b[1] ? 1 : 0], deltaMm: 0, ghost }
    svg.setPointerCapture(event.pointerId); event.preventDefault()
  })
  svg.addEventListener('pointermove', event => {
    const context = read(), g = gesture
    if (!g || event.pointerId !== g.pointerId) return
    if (!context || context.key !== g.key) { cancel(); return }
    const p = point(event, context); if (!p) { cancel(); return }
    g.deltaMm = Math.round((p[g.wall.a[1] === g.wall.b[1] ? 1 : 0] - g.startNormalMm) / 10) * 10
    setLine(g.ghost, line(g.wall, context, g.deltaMm))
    status.textContent = `${g.wall.id}: ${g.deltaMm >= 0 ? '+' : ''}${g.deltaMm} mm preview. Release to recompute.`
  })
  svg.addEventListener('pointerup', event => {
    const g = gesture, context = read()
    if (!g || event.pointerId !== g.pointerId) return
    const final = context && context.key === g.key ? point(event, context) : undefined
    cancel()
    if (!context || context.key !== g.key || !final) return
    const normal = g.wall.a[1] === g.wall.b[1] ? 1 : 0
    g.deltaMm = Math.round((final[normal] - g.startNormalMm) / 10) * 10
    if (g.deltaMm === 0) return
    commit(g.wall.id, g.wall.a.map((v, i) => v + (i === normal ? g.deltaMm : 0)), g.wall.b.map((v, i) => v + (i === normal ? g.deltaMm : 0)))
  })
  svg.addEventListener('pointercancel', cancel)
  svg.addEventListener('lostpointercapture', cancel)
  document.addEventListener('keydown', event => { if (event.key === 'Escape') cancel() })
  return { render, cancel }
}
