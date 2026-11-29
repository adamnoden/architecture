import type { webJunctionGeometry } from './east-web-junction-kernel.js'

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const n = (v: number) => v.toFixed(1).replace(/\.0$/, '')

/** Exact source-coordinate inspection views; this is not a classified fabrication drawing. */
export function renderWebJunction(g: ReturnType<typeof webJunctionGeometry>) {
  const p = g.source.primary, s = g.source.secondary, q = g.choice, out: string[] = []
  // Presentation attributes also survive SVG-to-PDF renderers without CSS support.
  const styles: Record<string, string> = {
    steel: 'fill="#c2d5de" stroke="#344f60" stroke-width="1.1"',
    plate: 'fill="#c8a56a" stroke="#70552e"',
    root: 'fill="#e8cfa8" stroke="#9d7846" stroke-width=".7" stroke-dasharray="3 2"',
    ghost: 'fill="none" stroke="#8f9ca5" stroke-dasharray="5 4"',
    weld: 'fill="none" stroke="#9b4435" stroke-width="3"',
    tool: 'fill="#e8e8e8" fill-opacity=".4" stroke="#737373" stroke-dasharray="4 3"',
    bed: 'fill="#e6e4d5" stroke="#77715c"',
    datum: 'fill="none" stroke="#56835d" stroke-dasharray="6 3"',
  }
  const text = (x: number, y: number, v: string, cls = '') => out.push(`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${cls === 'small' ? 10 : cls === 'title' ? 22 : cls === 'head' ? 15 : 13}" fill="#25333d"${['title', 'head'].includes(cls) ? ' font-weight="bold"' : ''}>${escape(v)}</text>`)
  const box = (x: number, y: number, w: number, h: number, cls: string) => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${styles[cls]}/>`)
  const line = (a: number[], b: number[], cls = '') => out.push(`<path d="M${a.join(',')} L${b.join(',')}" ${styles[cls] ?? 'fill="none" stroke="#344f60" stroke-width="1"'}/>`)
  const x = (v: number) => 55 + (v - (g.source.primaryAxisXMm - 160)) * .8
  const z = (v: number) => 340 - (v - 3170) * .8
  const xz = (a: number, b: number, c: number, d: number, cls: string) => box(x(a), z(d), (c - a) * .8, (d - b) * .8, cls)
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="820" viewBox="0 0 1000 820"><rect width="1000" height="820" fill="#fcfaf5"/>')
  text(30, 32, 'Eastern web junction — fabrication investigation', 'title')
  text(30, 54, 'Dimensions in mm. Source-coordinate sections and reservations; no connection, erection or product release.')
  text(35, 82, 'A · XZ at the primary web / secondary centre', 'head')
  text(555, 82, 'B · YZ at endplate (looking along secondary)', 'head')
  const px = g.source.primaryAxisXMm, lo = px - p.widthMm / 2, hi = px + p.widthMm / 2
  xz(lo, g.primaryBottomMm, hi, g.primaryBottomMm + p.flangeThicknessMm, 'steel')
  xz(lo, g.primaryTopMm - p.flangeThicknessMm, hi, g.primaryTopMm, 'steel')
  xz(px - p.webThicknessMm / 2, g.primaryBottomMm + p.flangeThicknessMm,
    px + p.webThicknessMm / 2, g.primaryTopMm - p.flangeThicknessMm, 'steel')
  for (const side of [-1, 1]) {
    const a = px + side * p.webThicknessMm / 2, b = a + side * p.rootRadiusMm
    xz(Math.min(a, b), g.primaryTopMm - p.flangeThicknessMm - p.rootRadiusMm,
      Math.max(a, b), g.primaryTopMm - p.flangeThicknessMm, 'root')
    xz(Math.min(a, b), g.primaryBottomMm + p.flangeThicknessMm,
      Math.max(a, b), g.primaryBottomMm + p.flangeThicknessMm + p.rootRadiusMm, 'root')
  }
  const end = Math.max(g.secondaryFullFlangeStartXMm + 95, hi + 100)
  xz(g.secondaryWebCutXMm, g.secondaryBottomMm, end, g.secondaryBottomMm + s.flangeThicknessMm, 'steel')
  xz(g.secondaryWebCutXMm, g.secondaryBottomMm + s.flangeThicknessMm, g.secondaryFullFlangeStartXMm, g.copedTopMm, 'steel')
  xz(g.secondaryFullFlangeStartXMm, g.secondaryBottomMm + s.flangeThicknessMm, end, g.secondaryTopMm, 'steel')
  line([x(g.secondaryFullFlangeStartXMm), z(g.copedTopMm)], [x(g.secondaryFullFlangeStartXMm), z(g.secondaryTopMm)], 'ghost')
  xz(g.primaryWebEastFaceXMm, g.plateBottomMm, g.secondaryWebCutXMm, g.plateTopMm, 'plate')
  xz(lo, g.primaryTopMm, g.source.serviceCoreEastFaceXMm, g.primaryTopMm + q.primaryLiningMm, 'plate')
  xz(g.source.serviceCoreEastFaceXMm, g.primaryTopMm, hi, g.primaryTopMm + q.primaryBridgePackerMm, 'plate')
  xz(g.source.serviceCoreEastFaceXMm, g.secondaryTopMm, g.secondaryFullFlangeStartXMm,
    g.secondaryTopMm + q.bridgeThicknessMm, 'plate')
  xz(g.secondaryFullFlangeStartXMm, g.secondaryTopMm, end, g.secondaryTopMm + q.secondaryLiningMm, 'plate')
  line([35, z(g.source.bearingTopMm)], [455, z(g.source.bearingTopMm)], 'datum')
  text(40, 101, `Bearing datum ${n(g.source.bearingTopMm)}; primary ${n(q.primarySetdownMm)} down / secondary ${n(q.secondarySetdownMm)} down`, 'small')
  text(40, 370, `Cope ${n(g.copeLengthMm)} long × ${n(q.topCopeDepthMm)} deep; r${n(q.copeRootRadiusMm)} specified, transition unqualified.`, 'small')
  text(40, 389, 'Blue: section envelopes. Ochre dashed: reserved fillet boxes, not square fillets.', 'small')
  const y = (v: number) => 780 + (v - g.source.secondaryAxisYMm) * .95
  const zz = (v: number) => 340 - (v - 3200)
  const yz = (a: number, b: number, c: number, d: number, cls: string) => box(y(a), zz(d), (c - a) * .95, d - b, cls)
  const cy = g.source.secondaryAxisYMm
  yz(cy - q.endplateWidthMm / 2, g.plateBottomMm, cy + q.endplateWidthMm / 2, g.plateTopMm, 'plate')
  yz(cy - s.widthMm / 2, g.secondaryBottomMm, cy + s.widthMm / 2, g.secondaryBottomMm + s.flangeThicknessMm, 'steel')
  yz(cy - s.webThicknessMm / 2, g.secondaryBottomMm + s.flangeThicknessMm, cy + s.webThicknessMm / 2, g.copedTopMm, 'steel')
  for (const side of [-1, 1]) line([y(cy + side * s.webThicknessMm / 2), zz(g.webWeldZMm[0])],
    [y(cy + side * s.webThicknessMm / 2), zz(g.webWeldZMm[1])], 'weld')
  for (const b of g.bolts) {
    out.push(`<ellipse cx="${y(b.absoluteYMm)}" cy="${zz(b.absoluteZMm)}" rx="${q.toolDiameterMm / 2 * .95}" ry="${q.toolDiameterMm / 2}" ${styles.tool}/>`)
    out.push(`<ellipse cx="${y(b.absoluteYMm)}" cy="${zz(b.absoluteZMm)}" rx="${q.boltHoleMm / 2 * .95}" ry="${q.boltHoleMm / 2}" fill="#fcfaf5" stroke="#344f60"/>`)
  }
  for (const v of g.primaryFlatWebZMm) line([550, zz(v)], [970, zz(v)], 'ghost')
  text(555, 370, `Plate ${n(q.endplateWidthMm)} × ${n(q.endplateHeightMm)} × ${n(q.endplateThicknessMm)}; bolts g${n(q.boltGaugeMm)} / p${n(q.boltPitchMm)}.`, 'small')
  text(555, 389, `Flat-web weld ${n(g.actualFlatWebWeldLengthMm)} after end allowances; bottom-flange weld/detail not released.`, 'small')
  text(555, 408, `Dashed Ø${n(q.toolDiameterMm)} is a radial tool reference; actual axial hold/preload access remains open.`, 'small')
  line([30, 434], [970, 434])
  text(35, 462, 'C · Plan of the seat reservation / finite primary beds', 'head')
  const xx = (v: number) => 80 + (v - (px - 150)) * .15
  const yy = (v: number) => 520 + (g.requiredPrimaryNorthCutMm - v) * .15
  const xy = (a: number, b: number, c: number, d: number, cls: string) => box(xx(a), yy(d), (c - a) * .15, (d - b) * .15, cls)
  const coreHalfWidth = g.source.serviceCoreEastFaceXMm - px
  for (const [a, b] of g.primaryBearingIntervalsYMm) xy(px - coreHalfWidth, a, px + coreHalfWidth, b, 'bed')
  xy(lo, g.source.primaryPhysicalCutsYMm[0], hi, g.requiredPrimaryNorthCutMm, 'ghost')
  xy(g.source.serviceCoreEastFaceXMm, cy - g.seatWidthMm / 2, g.source.secondaryEastCutXMm, cy + g.seatWidthMm / 2, 'plate')
  xy(g.source.serviceCoreEastFaceXMm, cy - g.seatWidthMm / 2, hi, cy + g.seatWidthMm / 2, 'root')
  for (const side of [-1, 1]) line([xx(g.source.serviceCoreEastFaceXMm), yy(cy + side * g.nominalJointMm / 2)],
    [xx(g.source.secondaryEastCutXMm), yy(cy + side * g.nominalJointMm / 2)], 'datum')
  text(35, 755, `Primary cut N ${n(g.requiredPrimaryNorthCutMm)}; bearing centres ${g.primaryBearingCentresYMm.map(n).join(' / ')}.`, 'small')
  text(35, 775, 'This panel reserves the new seat; the complete changed floor layout is NOT yet recomputed.', 'small')
  text(555, 491, 'What this inspection establishes', 'head')
  const notes = [
    `One top cope retains the shallower ${s.id} bottom flange.`,
    `Seat width ${n(g.seatWidthMm)}; nominal gap ${n(g.nominalJointMm)}.`,
    `Independent head/body shifts leave ${n(g.minimumBearingEachMm)} bearing and ${n(g.minimumBodyJointMm)} body gap.`,
    `Primary lining cutout: ${n(q.primaryBridgePackerMm)} mm packer + ${n(q.bridgeThicknessMm)} mm bridge, once.`,
    'Bridge bears/slides on primary; welded continuity is not assumed.',
    'No monolithic torsion benefit is credited to edge-welded doublers.',
    'Bolts, welds, notch transition, slip and actual receiver response',
    'remain a coupled design obligation; old actions are references only.',
    'Prepared surfaces, preload, fire enclosure and real tools',
    'are unqualified. No saved-house or fabrication acceptance.',
  ]
  notes.forEach((v, k) => text(555, 518 + k * 21, v, 'small'))
  text(30, 807, 'Source: current shared steel/precast case + east-web-junction-inputs.json. Reproduce with east-web-junction.ts.', 'small')
  out.push('</svg>\n')
  return out.join('\n')
}
