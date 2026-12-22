import assert from 'node:assert/strict'
import { transportFloorInterfaceWrench } from '../../../compiler/reference-house/current-design/structural-floor-interfaces.js'

type Range = readonly number[]
const finite = (v: number) => Number.isFinite(v) && v >= 0
function span(a: Range) {
  assert.ok(a.length === 2 && a.every(Number.isFinite) && a[1] > a[0])
  return a[1] - a[0]
}
export function centre(a: Range) { return a[0] + span(a) / 2 }
export function around(x: number, size: number) {
  assert.ok(Number.isFinite(x) && finite(size) && size > 0)
  return [x - size / 2, x + size / 2]
}
export function inside(child: Range, parent: Range, relative = 0) {
  span(child)
  span(parent)
  assert.ok(finite(relative))
  return [child[0] - parent[0] - relative, parent[1] - child[1] - relative]
}
export function seat(flange: Range, original: Range, error = 1) {
  assert.ok(finite(error) && flange.length === 4 && original.length === 4)
  const relative = error * 2
  function axis(i: number) {
    const contact = [flange[i], flange[i + 2]], current = [original[i], original[i + 2]]
    const minimumPad = span(contact) + 2 * relative
    const minimumHost = minimumPad + 2 * relative
    const width = Math.max(span(current), minimumPad)
    // West end fixed at J. Keep Y centred on A and retain the source pad length in X.
    const pad = around(centre(current) + (i === 0 ? relative : 0), width)
    const host = around(centre(pad), width + 2 * relative)
    const flangeToPad = inside(contact, pad, relative), padToHost = inside(pad, host, relative)
    assert.ok(Math.min(...flangeToPad, ...padToHost) >= -1e-9)
    return { contact, minimumPad, minimumHost, pad, host, flangeToPad, padToHost }
  }
  return { error, relative, x: axis(0), y: axis(1) }
}

export function lining(space: number, scratch: number, float: number, skim: number, reserves: Range, extra = 0) {
  assert.ok([space, ...reserves, extra].every(finite) && reserves.length === 2)
  assert.ok(scratch >= 10 && scratch <= 12 && float >= 8 && float <= 10 && float <= scratch)
  assert.ok(skim >= 2 && skim <= 3)
  return space - scratch - float - skim - reserves[0] - reserves[1] - extra
}

export function header(core: Range, original: Range, drain: Range, westShift: number) {
  const moved = original.map(v => v - westShift)
  const margins = inside(core, moved)
  return { westShift, moved, margins, uncovered: span(core) - overlap(core, moved),
    glassLeft: Math.max(0, moved[0] - drain[1]), drainLost: overlap(drain, moved) }
}
function overlap(a: Range, b: Range) {
  span(a)
  span(b)
  return Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]))
}
export function transfer(strip: Range, clear: Range, core: Range, head: Range, setting: number) {
  assert.ok(finite(setting) && head.length === 2)
  const y = centre(strip)
  const wrench = (x: number) => transportFloorInterfaceWrench([0, 0, -1, 0, 0, 0], [x, y, 0], [...head, 0])
  const ends = [-setting, setting].map(d => overlap(strip.map(v => v + d), clear))
  return { strip, y, overlap: overlap(strip, clear), ends, worst: Math.min(...ends),
    aboutHead: wrench(centre(core)), edgeMy: core.map(x => wrench(x)[4]) }
}
