import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const escapeXml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const mm = value => Number(value.toFixed(3))
const point = ([x, y]) => `${mm(x)},${mm(y)}`

/** Render the section of the same live-source replay that locates the failure. */
export function drawNorthLoggiaSeatDecision({ source, section, separateHistoricalControl, successorPassages, replays }) {
  const { xMm, nominalEaveZMm, raisedEaveZMm, firstFflZMm, roofProfile, heels } = section
  const rise = raisedEaveZMm - nominalEaveZMm
  const adverse = replays.upliftWithoutLowerRestraint
  const failure = adverse.diagnostics.find(item => item.code === 'NORTH_LOGGIA_LOWER_RESTRAINT_MISSING')
  if (!failure) throw new Error('Expected the single-end lower restraint failure from the closure replay')
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188" role="img" aria-labelledby="title description">',
    '<title id="title">North loggia roof seat and portal bearings</title>',
    '<desc id="description">Dimensioned cut at X7300 of the raised roof comparison, with distinct west and east bearing views for both actual portals. The tension transfer stops at unrestrained bearings.</desc>',
    '<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 10 5 0 10z" fill="#305b64"/></marker><pattern id="masonry" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="11" height="11" fill="#e4e8e4"/><line x2="0" y2="11" stroke="#c0ccc7" stroke-width="2"/></pattern></defs>',
    '<style>text{font-family:Arial,sans-serif;fill:#202c28}.title{font-size:42px;font-weight:bold}.subtitle{font-size:19px;fill:#406058}.section{font-size:22px;font-weight:bold}.label{font-size:15px}.small{font-size:13px}.key{font-weight:bold}.line,.leader,.dim,.nominal,.gravity,.uplift,.stop{fill:none}.line{stroke:#52706a;stroke-width:1.35}.leader{stroke:#664f3d;stroke-width:1;stroke-dasharray:3 3}.dim{stroke:#52706a;stroke-width:1;marker-start:none}.nominal{stroke:#657773;stroke-width:2;stroke-dasharray:10 6}.roof,.proposed{fill:#f5e5ca;stroke:#94602e;stroke-width:1.6}.proposed{stroke-dasharray:4 3}.bed{fill:#bfa784;stroke:#80674d;stroke-width:1}.steel{fill:#6d9393;stroke:#214a52;stroke-width:1.35}.pad{fill:url(#masonry);stroke:#526d65;stroke-width:1.3}.gravity{stroke:#305b64;stroke-width:2.4;marker-end:url(#arrow)}.uplift{stroke:#a1372c;stroke-width:2.05;stroke-dasharray:7 5}.stop{stroke:#a1372c;stroke-width:2.1}.critical{fill:#92372d}.muted{fill:#527069}.rule{stroke:#c0cdc4;stroke-width:1.2}.strip{fill:#eef0e8}</style>',
    '<rect width="1680" height="1188" fill="#faf9f4"/>',
  ]
  const text = (x, y, value, cls = 'label') => out.push(`<text x="${mm(x)}" y="${mm(y)}" class="${cls}">${escapeXml(value)}</text>`)
  const line = (points, cls = 'line') => out.push(`<polyline class="${cls}" points="${points.map(point).join(' ')}"/>`)
  const polygon = (points, cls) => out.push(`<polygon class="${cls}" points="${points.map(point).join(' ')}"/>`)
  const box = (sx, sz, x0, z0, x1, z1, cls) => polygon([[sx(x0), sz(z0)], [sx(x1), sz(z0)], [sx(x1), sz(z1)], [sx(x0), sz(z1)]], cls)
  const stop = ([x, y]) => {
    line([[x - 5, y - 5], [x + 5, y + 5]], 'stop')
    line([[x - 5, y + 5], [x + 5, y - 5]], 'stop')
  }
  const span = (x0, x1, y, label) => {
    line([[x0, y - 5], [x0, y + 5]], 'dim')
    line([[x1, y - 5], [x1, y + 5]], 'dim')
    line([[x0, y], [x1, y]], 'dim')
    text((x0 + x1) / 2 - label.length * 3.15, y - 7, label, 'small')
  }

  text(56, 70, 'North loggia roof seat', 'title')
  text(57, 104, `Section X${mm(xMm)} · millimetres from ground FFL · pre-site comparison`, 'subtitle')
  text(57, 133, 'The raised heel fits its proposed head. Uplift needs a positive connection to the portal and below both pads.', 'label key')
  text(1035, 104, `Rejected control X${mm(separateHistoricalControl.xMm)} · ${mm(separateHistoricalControl.offsetEastMm)} east of this cut`, 'small muted')
  line([[56, 153], [1624, 153]], 'rule')

  text(56, 187, 'A · Court to garden through both heels', 'section')
  const yStart = roofProfile[0].yMm
  const sy = y => 76 + (y - yStart) * 2 / 15
  const bottomDatum = Math.min(...heels.flatMap(({ portal }) => portal.ends.map(end => end.padBottomZMm)))
  const sz = z => 910 - (z - bottomDatum) * 2 / 15
  const weatherLine = roofProfile.map(p => [sy(p.yMm), sz(p.weatherZMm)])
  const soffitLine = roofProfile.map(p => [sy(p.yMm), sz(p.undersideZMm)])
  polygon([...weatherLine, ...soffitLine.toReversed()], 'roof')
  line(roofProfile.map(p => [sy(p.yMm), sz(p.weatherZMm - rise)]), 'nominal')
  line([[72, sz(firstFflZMm)], [721, sz(firstFflZMm)]], 'nominal')
  text(280, sz(firstFflZMm) - 8, `First FFL Z${mm(firstFflZMm)}`, 'small muted')

  const eaves = roofProfile.filter(p => Math.abs(p.weatherZMm - raisedEaveZMm) < 0.001)
  text(76, 232, `Raised eave Z${mm(raisedEaveZMm)}`, 'small')
  text(76, 252, `Nominal eave Z${mm(nominalEaveZMm)}`, 'small muted')
  for (const [i, heel] of heels.entries()) {
    const { centreXYMm: [, y], receiverBoxXYZXYZMm: [, y0, z0, , y1, z1], soleBoxXYZXYZMm: [, s0, sb, , s1, st], masonryBaseZMm, masonryHeadZMm, portal } = heel
    const cut = heel.undersideAtSoleEdgesZMm
    const [wallY0, wallY1] = portal.wallFacesYMm
    const westContact = portal.ends[0].steelContactXYXYMm
    box(sy, sz, wallY0, masonryBaseZMm, wallY1, masonryHeadZMm, 'proposed')
    box(sy, sz, y0, masonryHeadZMm, y1, z0, 'bed')
    box(sy, sz, y0, z0, y1, z1, 'proposed')
    box(sy, sz, y0, z1, y1, sb, 'bed')
    box(sy, sz, s0, sb, s1, st, 'proposed')
    polygon([[sy(s0), sz(st)], [sy(s1), sz(st)], [sy(s1), sz(cut[1])], [sy(s0), sz(cut[0])]], 'proposed')
    box(sy, sz, wallY0, portal.steelTopZMm, wallY1, masonryBaseZMm, 'bed')
    box(sy, sz, westContact[1], portal.steelBottomZMm, westContact[3], portal.steelTopZMm, 'steel')
    const lead = i === 0 ? 1 : -1
    const tieX = sy(y + lead * 113)
    line([[sy(y + lead * 40), sz(st)], [tieX, sz(st)], [tieX, sz(portal.steelTopZMm)]], 'uplift')
    stop([tieX, sz(portal.steelTopZMm)])
    line([[sy(y), sz(masonryHeadZMm - 280)], [sy(y), sz(portal.steelTopZMm + 85)]], 'gravity')
    const eave = eaves[i], edge = sy(eave.yMm), eaveHeight = sz(eave.weatherZMm)
    line([[edge - 5, eaveHeight], [edge + 5, eaveHeight]], 'line')
    if (i === 0) line([[edge, eaveHeight], [edge, 264]], 'leader')
    text(sy(y) - 30, 919, portal.id, 'label key')
    text(sy(y) - 30, 939, `Y${mm(y)}`, 'small')
    const labelX = i === 0 ? sy(y) + 30 : sy(y) - 190
    text(labelX, sz(masonryHeadZMm) + 46, `Proposed head Z${mm(masonryHeadZMm)}`, 'small')
    text(labelX, sz(masonryHeadZMm) + 64, `Core Y${mm(wallY0)}–${mm(wallY1)}`, 'small')
    text(labelX, sz(portal.steelTopZMm) + 47, `Steel Z${mm(portal.steelBottomZMm)}–${mm(portal.steelTopZMm)}`, 'small')
  }
  span(sy(heels[0].centreXYMm[1]), sy(heels[1].centreXYMm[1]), 962, `${mm(heels[1].centreXYMm[1] - heels[0].centreXYMm[1])} between heels`)
  text(76, 988, 'A3 at 100% · section 1:30', 'small muted')

  line([[758, 170], [758, 1004]], 'rule')
  text(785, 187, 'B · Both portal cuts, looking north', 'section')
  text(785, 212, 'West and east steel contacts are finite. The pad axes and reaction axes differ.', 'small muted')
  const xStart = heels[0].portal.ends[0].padXYXYMm[0]
  const sx = x => 817 + (x - xStart) / 5

  for (const [i, heel] of heels.entries()) {
    const { portal } = heel
    const [west, east] = portal.ends
    const bearingZ = portal.steelBottomZMm
    const zref = i === 0 ? 361 : 684
    const bz = z => zref - (z - bearingZ) / 5
    const beamX0 = west.steelContactXYXYMm[0]
    const beamX1 = east.steelContactXYXYMm[2]
    text(785, zref - 107, `${portal.id} · Y${mm(portal.seatYMm)}`, 'label key')
    const westAxis = west.reactionXYMm[0], eastAxis = east.reactionXYMm[0]
    span(sx(westAxis), sx(eastAxis), zref - 74, `${mm(eastAxis - westAxis)} between reaction axes`)
    box(sx, bz, beamX0, bearingZ, beamX1, portal.steelTopZMm, 'steel')
    text(1089, bz(portal.steelTopZMm) + 26, 'Portal steel', 'small')
    line([[sx(xMm), zref - 61], [sx(xMm), bz(portal.steelTopZMm)]], 'gravity')
    text(sx(xMm) - 24, zref - 84, `X${mm(xMm)}`, 'small key')
    for (const [j, end] of portal.ends.entries()) {
      const [px0, , px1] = end.padXYXYMm
      const [cx0, , cx1] = end.steelContactXYXYMm
      const [wx0, wx1] = end.wallCoreXMm
      const rx = end.reactionXYMm[0]
      box(sx, bz, wx0, end.padBottomZMm - 65, wx1, end.padBottomZMm, 'pad')
      box(sx, bz, px0, end.padBottomZMm, px1, end.padTopZMm, 'pad')
      box(sx, bz, cx0, end.padTopZMm, cx1, bearingZ, 'bed')
      line([[sx(rx), bz(portal.steelTopZMm) + 10], [sx(rx), bz(end.padBottomZMm) - 5]], 'gravity')
      const tieX = sx(rx) + (j === 0 ? 12 : -12)
      line([[tieX, zref - 26], [tieX, zref + 24]], 'uplift')
      stop([tieX, zref + 3])
      const labelX = j === 0 ? 786 : 1283
      text(labelX, zref + 68, `${end.id} · reaction X${mm(rx)}`, 'label key')
      text(labelX, zref + 88, `Contact X${mm(cx0)}–${mm(cx1)} · ${mm(cx1 - cx0)} × ${mm(end.steelContactXYXYMm[3] - end.steelContactXYXYMm[1])}`, 'small')
      text(labelX, zref + 107, `Pad ${mm(px1 - px0)} × ${mm(end.padXYXYMm[3] - end.padXYXYMm[1])} × ${mm(end.padTopZMm - end.padBottomZMm)} · Z${mm(end.padBottomZMm)}–${mm(end.padTopZMm)}`, 'small')
      text(labelX, zref + 126, `Lower masonry · ${end.wallId} · core X${mm(wx0)}–${mm(wx1)}`, 'small')
      text(labelX, zref + 145, 'Positive lower restraint absent in source', 'small critical')
    }
  }
  text(785, 874, 'C · Raised heel stack at both seats', 'section')
  const heel = heels[0]
  const [rx0, ry0, rz0, rx1, ry1, rz1] = heel.receiverBoxXYZXYZMm
  const [sx0, sy0, sz0, sx1, sy1, sz1] = heel.soleBoxXYZXYZMm
  const localY = y => 788 + (y - ry0) * 0.4
  const localZ = z => 988 - (z - heel.masonryHeadZMm) * 0.4
  const [heelLowZ, heelHighZ] = heel.undersideAtSoleEdgesZMm
  box(localY, localZ, ry0, heel.masonryHeadZMm, ry1, rz0, 'bed')
  box(localY, localZ, ry0, rz0, ry1, rz1, 'proposed')
  box(localY, localZ, ry0, rz1, ry1, sz0, 'bed')
  box(localY, localZ, sy0, sz0, sy1, sz1, 'proposed')
  polygon([[localY(sy0), localZ(sz1)], [localY(sy1), localZ(sz1)], [localY(sy1), localZ(heelHighZ)], [localY(sy0), localZ(heelLowZ)]], 'proposed')
  text(871, 899, `Receiver ${mm(rx1 - rx0)} × ${mm(ry1 - ry0)} × ${mm(rz1 - rz0)} · X${mm(rx0)}–${mm(rx1)} · Z${mm(rz0)}–${mm(rz1)}`, 'label')
  text(871, 922, `Sole ${mm(sx1 - sx0)} × ${mm(sy1 - sy0)} × ${mm(sz1 - sz0)} · Z${mm(sz0)}–${mm(sz1)} · bedding ${mm(rz0 - heel.masonryHeadZMm)} below / ${mm(sz0 - rz1)} above`, 'label')
  text(871, 945, `Minimum taper after setting ${mm(heel.heelStockAfterSettingMm)} mm. Capture and welds remain undefined.`, 'small critical')
  const closestArch = heel.archComparisons.toSorted((a, b) => a.headClearanceMm - b.headClearanceMm)[0]
  if (closestArch) text(871, 966, `Court arch after setting · ${mm(closestArch.headClearanceMm)} to trial extrados · ${mm(closestArch.jambClearanceMm)} to jamb`, 'small')
  text(871, 988, 'Court heel · 1:10 at A3', 'small muted')
  text(1090, 988, 'Portal cuts · 1:20 at A3 · lower masonry shown to the pad seat', 'small muted')

  line([[56, 1004], [1624, 1004]], 'rule')
  text(57, 1035, 'Conventional successor', 'label key')
  text(57, 1058, 'Centred flat bearing, separate dry-side keeper and end cleats to positive lower anchors.', 'label')
  const clashingPassages = successorPassages.filter(p => p.unitTerritoryClashes.length)
  const passageAxes = [...new Set(successorPassages.map(p => p.centreXYMm[0]))].map(x => `X${mm(x)}`)
  const grossPassage = successorPassages[0].grossPassageXYXYMm
  text(57, 1080, `${mm(grossPassage[2] - grossPassage[0])} mm trial passages at ${passageAxes.join(' / ')} hit floor units at ${clashingPassages.length} of ${successorPassages.length} ends.`, 'small critical')
  text(57, 1098, 'First missing STR input is the joined floor edge and outboard anchorage.', 'small')
  text(786, 1035, `Uplift replay · ${mm(adverse.upliftKn)} kN diagnostic`, 'label key')
  text(786, 1058, `Single removed restraint fails at ${failure.interfaceId}.`, 'label')
  text(786, 1080, 'Red crosses show unresolved positive restraint at the current pads.', 'small critical')
  line([[56, 1104], [1624, 1104]], 'rule')
  text(57, 1133, `STR /10 case ${source.caseDigest.slice(0, 16)} · comparison ${source.comparisonHead.slice(0, 8)} · matched elevation +${mm(rise)} mm`, 'small muted')
  text(57, 1157, 'Brown dashed fill marks proposed geometry. The gray dashed roof line is the nominal weather datum.', 'small muted')
  text(786, 1157, 'Below-pad footing connections are unauthored for this STR /10 comparison.', 'small muted')
  out.push('</svg>\n')
  return out.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2)
  if (!input || !output) throw new Error('Usage: node north-loggia-seat-decision-section.mjs <closure replay JSON> <output SVG>')
  const replay = JSON.parse(readFileSync(input, 'utf8'))
  writeFileSync(output, drawNorthLoggiaSeatDecision(replay))
}
