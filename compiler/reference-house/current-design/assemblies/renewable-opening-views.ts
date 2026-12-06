import type { compileRenewableOpenings } from './renewable-openings.js'

/** A dimensioned diagnostic jamb cut at the native carrier mid-height. */
export function drawStudyJambScreen(window: ReturnType<typeof compileRenewableOpenings>['window']) {
  const { fixedFrameWidthMm, opening, schedule } = window
  const extent = Math.max(opening.widthMm, fixedFrameWidthMm) + 100
  const rect = (width: number, y: number, height: number, fill: string) =>
    `<rect x="${(extent - width) / 2}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`
  const descriptions = schedule.map((seam, index) => {
    const y = 65 + index * 120
    const colour = seam.fit === 'fixed-frame-conflict' ? '#ae492c' : '#755631'
    return [
      `<text x="20" y="${y}" font-size="20">${seam.id} · ${seam.remainingFrameWidth} mm clear width · ${seam.retainedFrameClearanceEachJamb} mm/jamb</text>`,
      rect(opening.widthMm, y + 10, 52, '#c5b89f'),
      rect(seam.remainingFrameWidth, y + 10, 52, '#e3eee8'),
      rect(fixedFrameWidthMm, y + 24, 24, colour),
    ].join('')
  })
  const height = 65 + schedule.length * 120
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.max(extent, 800)} ${height}" role="img" aria-label="Study dry jamb screen"><title>Study window dry jamb screen</title><g font-family="sans-serif" fill="#17201e"><text x="20" y="25" font-size="23">Study dry seam · ${opening.widthMm} mm aperture · fixed ${fixedFrameWidthMm} mm frame</text>${descriptions.join('')}</g></svg>\n`
}

import type { deriveWindowReplacement } from './window-replacement-kernel.js'

/** Inspection views only: every dimension and swept field is consumed from the same compiled result. */
export function drawWindowReplacement(r: ReturnType<typeof deriveWindowReplacement>) {
  const o = r.opening, f = r.frame, i = r.interface, d = r.dimensions
  const n = (value: number) => Number(value.toFixed(2))
  const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  const text = (x: number, y: number, value: string, size = 20) => `<text x="${x}" y="${y}" font-size="${size}">${escape(value)}</text>`
  const line = (x1: number, y1: number, x2: number, y2: number, stroke = '#17201e') => `<path d="M${x1},${y1} L${x2},${y2}" fill="none" stroke="${stroke}" stroke-width="2"/>`
  const rect = (x: number, y: number, width: number, height: number, fill: string) => `<rect x="${x}" y="${y}" width="${Math.max(0, width)}" height="${Math.max(0, height)}" fill="${fill}" stroke="#17201e" stroke-width="1"/>`
  const wrap = (title: string, body: string, height: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="${height}" viewBox="0 0 1800 ${height}" role="img"><title>${escape(title)}</title><g font-family="sans-serif" fill="#17201e">${text(30, 32, title, 25)}${text(30, 62, `${o.id} · ${r.revision} · source ${r.source.bindingDigest.slice(0, 12)} · mm; inspection view, no print scale`)}${body}</g></svg>\n`
  const head = [
    text(40, 115, 'HEAD · normal q / vertical z'),
    rect(50, 145, r.source.wallDepthMm, 160, '#d3ccbc'),
    rect(50 + f.exteriorFaceQMm, 145 + (o.crownZMm - f.crownZMm), f.depthMm, 100, '#b18c59'),
    line(50 + i.weatherJointQMm, 250, 50 + i.weatherJointQMm, 295, '#357367'),
    line(50 + d.frameBackQMm, 250, 50 + d.frameBackQMm, 295, '#ad5238'),
    text(40, 320, 'Green: weather cut; red: renewed air seal; trim first', 14),
    line(50, 145, 50 + r.source.wallDepthMm, 145),
    text(40, 350, `Raw crown z${o.crownZMm}; frame z${f.crownZMm}; return ${i.returnInsetMm}`, 17),
    text(40, 378, `Normal arch reserve ${d.headReserveMm === null ? 'unsupported' : n(d.headReserveMm)}; radii ${n(d.openingRadiusMm)} / ${n(d.frameRadiusMm)}`, 17),
    text(40, 406, `q0 weather / q${r.source.wallDepthMm} room; head drainage duty: geometry unqualified`, 16),
  ].join('')
  const jamb = [
    text(650, 115, 'JAMB · wall normal q / aperture width'),
    rect(660, 145, r.source.wallDepthMm, 160, '#d3ccbc'),
    rect(660 + f.exteriorFaceQMm, 145 + (o.widthMm - f.widthMm) / 2, f.depthMm, 70, '#b18c59'),
    line(660 + i.fixingQMm, 165, 660 + r.source.wallDepthMm + i.driverReachMm, 165, '#ad5238'),
    text(650, 340, `Raw ${o.widthMm}; frame ${f.widthMm}; return ${i.returnInsetMm}`, 17),
    text(650, 370, `Jamb reserve ${n(d.jambReserveMm)}; frame q${f.exteriorFaceQMm}..${d.frameBackQMm}`, 17),
    text(650, 400, `Fixing q${i.fixingQMm}; driver reserve ${n(d.fixingReachReserveMm)} after trim/glazing release`, 16),
  ].join('')
  const sill = [
    text(40, 438, 'SILL · normal q / vertical z'),
    rect(50, 620, r.source.wallDepthMm, 50, '#d3ccbc'),
    rect(50 + f.exteriorFaceQMm, 620 - (f.bottomZMm - o.sillZMm) - 120, f.depthMm, 120, '#b18c59'),
    line(50 + i.sillUpstandQMm, 620, 50 + i.sillUpstandQMm, 620 - (i.sillUpstandTopZMm - o.sillZMm), '#357367'),
    line(50 + f.exteriorFaceQMm, 535, 50 + f.exteriorFaceQMm - Math.min(r.access.exteriorAvailableDrawMm, 240), 535, '#ad5238'),
    text(40, 455, 'Bare frame cropped above sill; supported outward proposal draws left', 14),
    line(50 + i.fixingQMm, 620 - (f.bottomZMm - o.sillZMm), 50 + i.fixingQMm, 620 - i.returnInsetMm),
    line(50 + d.frameBackQMm, 620 - i.returnInsetMm, 50 + r.source.wallDepthMm + 110, 620 - i.returnInsetMm, '#ad5238'),
    text(505, 560, 'Packer/support capacity unqualified', 15),
    text(505, 590, 'Window board: remove independently', 15),
    text(505, 620, `Tray upstand q${i.sillUpstandQMm}: retained only outside sweep`, 15),
    text(40, 715, `Raw sill z${o.sillZMm}; frame bottom z${f.bottomZMm}; reserve after return ${n(d.sillReserveMm)}`),
    text(40, 745, `Retained tray upstand q${i.sillUpstandQMm}, top z${i.sillUpstandTopZMm}; swept q${d.sweptQMm.map(n).join('..')}`),
    text(40, 775, `Seal cut ${i.sealCutDepthMm}; sacrificial backing ${i.sacrificialBackingMm}; remaining ${d.backingReserveMm}`),
  ].join('')
  const elevationScale = .22, baseX = 1350, baseY = 740
  const arc = (width: number, bottom: number, spring: number, crown: number, radius: number, colour: string) => {
    const x = baseX - width / 2 * elevationScale, y = baseY - (spring - o.sillZMm) * elevationScale, w = width * elevationScale
    return `<path d="M${x},${baseY - (bottom - o.sillZMm) * elevationScale} L${x},${y} A${radius * elevationScale},${radius * elevationScale} 0 0 1 ${x + w},${y} L${x + w},${baseY - (bottom - o.sillZMm) * elevationScale} Z" fill="none" stroke="${colour}" stroke-width="3"/>`
  }
  const elevation = text(1200, 240, 'BOUND ARCHED OUTLINE', 19) + arc(o.widthMm, o.sillZMm, o.springZMm, o.crownZMm, d.openingRadiusMm, '#17201e') + arc(f.widthMm, f.bottomZMm, f.springZMm, f.crownZMm, d.frameRadiusMm, '#ad5238') + text(1200, 772, `Raw: crown z${o.crownZMm}, width ${o.widthMm}`, 17) + text(1200, 797, `Frame: crown z${f.crownZMm}, width ${f.widthMm}`, 17)
  const footer = [text(40, 805, `Geometry ${r.geometry} · acceptance ${r.acceptance}`), text(40, 835, `Required straight draw ${d.requiredDrawMm}; reserve ${d.drawReserveMm}; sill/crown above authored grade ${d.sillAboveAuthoredGradeMm}/${d.crownAboveAuthoredGradeMm}`), text(40, 865, 'Candidate frame/profile, fixings, seals and platform; no installed performance or safe handling approval.')].join('')
  const sectionSvg = wrap('Window renewal · dimensioned head / jamb / sill', head + jamb + sill + elevation + footer, 900)
  const field = r.plan.toolFieldXYWHMm, stage = r.plan.exteriorStageXYWHMm, scale = .45
  const x = (v: number) => 900 + (v - o.centreMm) * scale, y = (v: number) => 650 - (v - r.source.wallExteriorYMm) * scale
  const proposedOutwardDrawMm = Math.max(0, f.exteriorFaceQMm - d.sweptQMm[0])
  const planBody = [
    rect(120, y(r.source.wallExteriorYMm), 1560, r.source.wallDepthMm * scale, '#d3ccbc'),
    rect(x(o.centreMm - o.widthMm / 2), y(r.source.wallExteriorYMm), o.widthMm * scale, r.source.wallDepthMm * scale, '#f1f5ee'),
    rect(x(field[0]), y(field[1] + field[3]), field[2] * scale, field[3] * scale, '#d6e6e5'),
    rect(x(stage[0]), y(stage[1] + stage[3]), stage[2] * scale, stage[3] * scale, '#e7dbc6'),
    text(x(stage[0]) + 25, y(stage[1] + stage[3]) + 45, 'EXTERIOR · candidate support / staging', 23),
    text(x(stage[0]) + 25, y(stage[1] + stage[3]) + 80, `${stage[2]} × ${stage[3]} mm; route ${r.access.routeWidthMm} × ${r.access.routeHeightMm}`, 20),
    text(x(stage[0]) + 25, y(stage[1] + stage[3]) + 112, 'Platform, ground and safe handling remain unqualified', 17),
    rect(x(o.centreMm - f.widthMm / 2), y(r.source.wallExteriorYMm - f.exteriorFaceQMm), f.widthMm * scale, f.depthMm * scale, '#b18c59'),
    text(120, y(r.source.wallExteriorYMm) - 18, 'WEATHER FACE · q0', 20),
    text(120, y(r.plan.roomFaceYMm) + 35, `ROOM FACE · q${r.source.wallDepthMm}`, 20),
    text(1200, y(r.source.wallExteriorYMm - f.exteriorFaceQMm) + 28, `Bare frame q${f.exteriorFaceQMm}..${d.frameBackQMm}`, 18),
    text(x(field[0]) + 25, y(field[1] + field[3]) + 80, 'ROOM · trim / board / fixing field', 22),
    text(x(field[0]) + 25, y(field[1] + field[3]) + 115, `${field[2]} × ${field[3]} mm; source footprint screen`, 18),
    line(x(o.centreMm), y(r.source.wallExteriorYMm - f.exteriorFaceQMm), x(o.centreMm), y(r.source.wallExteriorYMm - f.exteriorFaceQMm) - proposedOutwardDrawMm * scale, '#ad5238'),
    line(x(o.centreMm), y(r.source.wallExteriorYMm - f.exteriorFaceQMm) - proposedOutwardDrawMm * scale, x(o.centreMm) - 10, y(r.source.wallExteriorYMm - f.exteriorFaceQMm) - proposedOutwardDrawMm * scale + 18, '#ad5238'),
    line(x(o.centreMm), y(r.source.wallExteriorYMm - f.exteriorFaceQMm) - proposedOutwardDrawMm * scale, x(o.centreMm) + 10, y(r.source.wallExteriorYMm - f.exteriorFaceQMm) - proposedOutwardDrawMm * scale + 18, '#ad5238'),
    text(x(o.centreMm) + 20, 530, `Outward draw ${proposedOutwardDrawMm} mm`, 18),

    text(40, 1155, 'SUPPORT → TRIM / BOARD / GLAZING RELEASE → FIXINGS / SEALS → DRAW → RACK → REINSTALL', 21),
    text(40, 1190, `Tool field XYWH ${field.map(n).join(', ')}; blockers ${r.plan.blockers.join(', ') || 'none within declared footprint screen'}`),
    text(40, 1220, `Stage XYWH ${stage.map(n).join(', ')}; route clear ${r.access.routeWidthMm} × ${r.access.routeHeightMm}`),
    text(40, 1250, `Handling envelope ${d.handling.widthMm} × ${d.handling.heightMm} × ${d.handling.depthMm}; route reserves ${d.routeWidthReserveMm}/${d.routeHeightReserveMm}`),
    text(40, 1280, 'Candidate exterior platform and delivery corridor only; no surveyed route, platform support or safe lift proved.'),
  ].join('')
  return { headJambSillSvg: sectionSvg, planSvg: wrap('Window renewal · work field / exterior stage', planBody, 1320) }
}
