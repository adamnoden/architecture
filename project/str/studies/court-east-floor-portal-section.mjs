import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const mm = n => Number(n.toFixed(3))
const enc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const pt = p => p.map(mm).join(',')
const boxPlan = b => [b[0], b[1], b[3], b[4]]
const boxSection = b => [b[0], b[2], b[3], b[5]]
const width = r => r[2] - r[0]
const depth = r => r[3] - r[1]
const trim = (r, limit) => [Math.max(r[0], limit[0]), Math.max(r[1], limit[1]), Math.min(r[2], limit[2]), Math.min(r[3], limit[3])]

/** Four independently scaled views distinguish actual stock, proposed
 * envelopes and projected/removed stock. The native receipt owns dimensions. */
export function drawCourtEastFloorPortal(receipt) {
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188" role="img" aria-labelledby="title desc">',
    '<title id="title">Court-east portal hold-down · floor edge and lower receiver</title>',
    '<desc id="desc">A source-bound floor-edge module study, with separate floor plan, floor joint cut, lower grid plan and positive tie reservation. Persistent structural and occupied-finish holds are marked.</desc>',
    '<defs>',
    '<pattern id="masonry" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#e4e8e1"/><path d="M0 0V10" stroke="#a1ada6" stroke-width="1"/></pattern>',
    '<pattern id="concrete" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="#eee8dc"/><path d="M2 2l2 1 M8 7l-1 2" stroke="#aa9c83" stroke-width="1"/></pattern>',
    '<pattern id="newConcrete" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#dcebe7"/><path d="M0 0V9" stroke="#74aba2" stroke-width="1.25"/></pattern>',
    '<marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#28716c"/></marker>',
    '</defs>',
    '<style>text{font-family:Arial,sans-serif;fill:#23332e}.heading{font-size:34px;font-weight:600;letter-spacing:-.5px}.sub{font-size:17px;fill:#516b63}.section{font-size:22px;font-weight:600}.label{font-size:15px}.small{font-size:13px}.key{font-size:15px;font-weight:bold}.dimText{font-size:13px;fill:#386967}.hold{font-size:14px;fill:#9b4034;font-weight:bold}.note{font-size:13px;fill:#4b5a54}.rule,.line,.leader,.dimension,.axis,.existing,.steel,.concrete,.masonry,.proposed,.newConcrete,.projection,.reject,.void,.reserve,.arrow{stroke-linejoin:round;stroke-linecap:round}.rule{stroke:#c8d1c9;stroke-width:1;fill:none}.line{stroke:#425d54;stroke-width:1.5;fill:none}.leader{stroke:#63796f;stroke-width:1.15;fill:none}.dimension{stroke:#386967;stroke-width:1;fill:none}.axis{stroke:#3b8079;stroke-width:1.3;stroke-dasharray:7 4;fill:none}.existing{fill:#efebe2;stroke:#766e5e;stroke-width:1.5}.steel{fill:#6c8b8a;stroke:#31575a;stroke-width:1.6}.concrete{fill:url(#concrete);stroke:#817764;stroke-width:1.6}.masonry{fill:url(#masonry);stroke:#6d8177;stroke-width:1.4}.proposed{fill:#b8d7cd;stroke:#28716c;stroke-width:1.8}.newConcrete{fill:url(#newConcrete);stroke:#28716c;stroke-width:1.8}.projection{fill:none;stroke:#71827d;stroke-width:1.5;stroke-dasharray:6 4}.reject{fill:none;stroke:#a34b3f;stroke-width:1.7;stroke-dasharray:7 4}.void{fill:#faf9f5;stroke:#28716c;stroke-width:1.4}.reserve{fill:none;stroke:#28716c;stroke-width:1.3;stroke-dasharray:4 3}.arrow{fill:none;stroke:#28716c;stroke-width:2.2;marker-end:url(#arrow)}</style>',
    '<rect width="1680" height="1188" fill="#faf9f5"/>',
  ]
  const text = (x, y, value, cls = 'label', anchor = 'start') => out.push(`<text x="${mm(x)}" y="${mm(y)}" text-anchor="${anchor}" class="${cls}">${enc(value)}</text>`)
  const line = (points, cls = 'line') => out.push(`<polyline class="${cls}" points="${points.map(pt).join(' ')}"/>`)
  const poly = (points, cls) => out.push(`<polygon class="${cls}" points="${points.map(pt).join(' ')}"/>`)
  const rect = ([x0,y0,x1,y1], cls) => {
    if (x1 <= x0 || y1 <= y0) return
    out.push(`<rect x="${mm(x0)}" y="${mm(y0)}" width="${mm(x1-x0)}" height="${mm(y1-y0)}" class="${cls}"/>`)
  }
  const shape = (r, map, cls) => poly([[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]].map(map),cls)
  const circ = (p, r, cls) => out.push(`<circle cx="${mm(p[0])}" cy="${mm(p[1])}" r="${mm(r)}" class="${cls}"/>`)
  const hDim = (a, b, y, val) => {
    line([[a,y-5],[a,y+5]],'dimension'); line([[b,y-5],[b,y+5]],'dimension')
    line([[a,y],[b,y]],'dimension'); text((a+b)/2,y-7,val,'dimText','middle')
  }
  const vDim = (x, a, b, val, anchor='start') => {
    line([[x-5,a],[x+5,a]],'dimension'); line([[x-5,b],[x+5,b]],'dimension')
    line([[x,a],[x,b]],'dimension'); text(x+(anchor==='end'?-9:9),(a+b)/2-4,val,'dimText',anchor)
  }
  const pMap = (x0, y0, xpx, ypx, n) => ([x,y]) => [xpx+(x-x0)*4/n,ypx-(y-y0)*4/n]
  const scale = (x,y,n,length=500) => {
    line([[x,y],[x+4*length/n,y]],'dimension'); line([[x,y-4],[x,y+4]],'dimension'); line([[x+4*length/n,y-4],[x+4*length/n,y+4]],'dimension')
    text(x,y-7,'0','small'); text(x+4*length/n,y-7,`${length} mm`,'small','middle')
  }

  // Geometry comes from the common replay below; values are never reconstructed
  // from the prior PR illustration or from nominal drawing line lengths.
  const g = drawingGeometry(receipt)
  const { end, beamZ, panel, plankZ, upperCore, finishDepth, hole, trough, recessDepth, cleat, endPlate, coupling, connectorSettingRect, gravityBridge, gravitySeats, rod, reserve, oldHead, newHead, p30, p31, oldCross, newCross, oldGirder, newGirder, loggiaGirder, gf, ffl, ceiling, tieZ, gridZ } = g
  const [tx,ty] = rod
  const wallX = end.wallCoreXMm
  const finishX = wallX[1] + finishDepth
  const b0 = panel.rect[0], bearing = panel.bearings[0].nominalMm
  const boreRadius = g.grossTieDiameter / 2
  const clearance = hole[0] - finishX
  const oldCap = capRect(oldHead), newCap = capRect(newHead)
  const stock = end.steelContactXYXYMm
  const portalEnd = stock[2]
  const pad = end.padXYXYMm
  text(54,55,'Court-east portal · floor edge and lower restraint','heading')
  text(55,87,'Pre-site development comparison · millimetres · source stock and proposed envelopes kept distinct','sub')
  text(1622,55,'STR  /  COURT-EAST','key','end')
  text(1622,86,`Ground ${mm(ceiling-gf)} clear · owner target FIRST ${mm(receipt.evidence.ownerUpperFlatCeilingZMm-ffl)} · ${receipt.evidence.ownerNoLoft?'no loft':'loft basis changed'}`,'sub','end')
  line([[54,103],[1626,103]],'rule')
  for (const [x,label,cls] of [[57,'Existing stock','concrete'],[270,'Portal steel','steel'],[465,'Proposed envelope','proposed'],[723,'Projected / unseen','projection'],[965,'Rejected / superseded','reject']]) {
    rect([x,119,x+26,135],cls);text(x+36,132,label,'small')
  }
  text(1619,132,'No member, anchor, fire or site acceptance.','hold','end')
  line([[54,148],[1626,148]],'rule')
  line([[830,158],[830,1097]],'rule')
  line([[54,615],[1626,615]],'rule')

  // A · local plan: P1 continues out of the drawing to its true far seat.
  text(55,183,'A   Floor-edge metalwork / plan','section')
  text(55,206,'1:6 at A3 · north ↑ · upper enclosure and gravity bridge overlaid','note')
  const p = pMap(7380, 8340, 70, 245, 6)
  const local = [7380,7880,8110,8340]
  const drawLocal = (r,c) => { const t=trim(r,local); if(width(t)>0 && depth(t)>0) shape(t,p,c) }
  drawLocal([wallX[0],local[1],wallX[1],local[3]],'masonry')
  drawLocal(panel.rect,'concrete')
  drawLocal([b0,panel.rect[1],b0+bearing,panel.rect[3]],'existing')
  drawLocal(pad,'concrete')
  drawLocal([local[0],stock[1],stock[2],stock[3]],'steel')
  line([p([stock[0],stock[1]]),p([stock[0],stock[3]])],'projection')
  drawLocal(trough,'reserve')
  drawLocal(hole,'void')
  drawLocal(boxPlan(cleat),'proposed')
  drawLocal(boxPlan(endPlate),'proposed')
  if (coupling) drawLocal(boxPlan(coupling),'proposed')
  circ(p(rod),boreRadius*4/6,'steel')
  drawLocal(connectorSettingRect,'reserve')
  line([p([finishX,local[1]]),p([finishX,local[3]])],'projection')
  drawLocal(upperCore,'projection')
  drawLocal(boxPlan(gravityBridge),'projection')
  for(const b of gravitySeats) drawLocal(boxPlan(b),'projection')
  drawLocal(g.rearDivider,'reject')
  line([p([local[0],ty]),p([local[2],ty])],'axis')
  line([p([tx,local[1]]),p([tx,local[3]])],'axis')
  text(74,p([0,ty])[1]-6,'B','key')
  text(p([local[2],ty])[0]+6,p([0,ty])[1]-6,'B','key')
  line([p([local[2],panel.rect[1]]),p([local[2],panel.rect[3]])],'projection')
  hDim(p([portalEnd,0])[0],p([tx,0])[0],229,`${mm(tx-portalEnd)} offset`)
  hDim(p([b0,0])[0],p([b0+bearing,0])[0],582,`${mm(bearing)} seat`)
  hDim(p([hole[0],0])[0],p([hole[2],0])[0],566,`${mm(width(hole))} aperture`)
  text(590,239,'P1 · solid precast','key')
  text(590,259,`${mm(width(panel.rect))} × ${mm(depth(panel.rect))} × ${mm(plankZ[1]-plankZ[0])}`,'small')
  line([[583,253],p([hole[2]+42,panel.rect[3]-15])],'leader')
  text(590,292,'Retained masonry seat','key')
  text(590,312,`X${mm(b0)}–${mm(b0+bearing)}`,'small')
  line([[583,304],p([b0+bearing-12,panel.rect[1]+15])],'leader')
  text(590,345,'Trial gross opening','key')
  text(590,365,`${mm(width(hole))} × ${mm(depth(hole))} · full depth`,'small')
  line([[583,357],p([hole[2],hole[1]+12])],'leader')
  text(590,398,'Dry face to opening','key')
  text(590,418,`${mm(clearance)} nominal; ${mm(clearance-g.settingEach)} after setting`,'small')
  line([[583,410],p([finishX,ty])],'leader')
  text(590,451,'Tie axis','key')
  text(590,471,`X${mm(tx)} / Y${mm(ty)} · setting ±${mm(g.settingEach)}`,'small')
  line([[583,465],p(rod)],'leader')
  text(590,504,'Upper court wall / bypass','key')
  text(590,524,'dashed outlines', 'small')
  line([[583,518],p([gravityBridge[3]-8,gravityBridge[1]])],'leader')
  text(590,549,'Rear-divider projection','hold')
  text(590,568,`bypass overlap ${mm(g.rearDividerOverlap)} mm`,'small')
  line([[583,541],p([g.rearDivider[0],g.rearDivider[1]])],'leader')
  scale(71,588,6,100)

  // B · real cut through the tie and beam axes. The gravity bypass and positive
  // restraint are separate physical reservations; neither receives capacity.
  text(855,183,'B   Portal end / section along tie axis','section')
  text(855,206,`1:10 at A3 · section Y${mm(ty)} · lower ceiling and FIRST levels retained`,'note')
  const s = pMap(7380,3860,866,235,10)
  const xEnd=8110, secLim=[7380,3100,xEnd,3860]
  const sec = (r,c) => { const t=trim(r,secLim); if(width(t)>0 && depth(t)>0) shape(t,s,c) }
  sec([wallX[0],ceiling,wallX[1],end.padBottomZMm],'masonry')
  sec([pad[0],end.padBottomZMm,pad[2],end.padTopZMm],'concrete')
  sec([stock[0],end.padTopZMm,stock[2],beamZ[0]],'existing')
  sec([secLim[0],beamZ[0],stock[2],beamZ[1]],stock[1] <=ty &&ty<=stock[3]?'steel':'projection')
  sec([b0,plankZ[0],xEnd,plankZ[1]],'concrete')
  sec([Math.max(b0,trough[0]),plankZ[1]-recessDepth,Math.min(xEnd,trough[2]),plankZ[1]],'void')
  sec([hole[0],plankZ[0],hole[2],plankZ[1]],'void')
  sec(boxSection(endPlate),'proposed')
  sec(boxSection(cleat),'proposed')
  if (coupling) sec(boxSection(coupling),'proposed')
  sec([tx-boreRadius,ceiling,tx+boreRadius,beamZ[1]],'proposed')
  line([s([finishX,ceiling]),s([finishX,plankZ[0]])],'projection')
  for(const seat of gravitySeats) sec(boxSection(seat),'newConcrete')
  sec(boxSection(gravityBridge),'proposed')
  if (upperCore[1]<=ty && ty<=upperCore[3]) {
    const ui = Math.min(upperCore[2],xEnd)
    sec([Math.max(upperCore[0],secLim[0]),ffl,ui,secLim[3]],'masonry')
    line([s([Math.max(upperCore[0],secLim[0]),ffl]),s([ui,ffl])],'projection')
  }
  for(const [z,l] of [[ffl,'FIRST FFL'],[ceiling,'Ground ceiling']]){
    line([s([secLim[0],z]),s([secLim[2],z])],'axis')
    text(s([secLim[0],z])[0],s([0,z])[1]-7,`${l} Z${mm(z)}`,'small')
  }
  hDim(s([portalEnd,0])[0],s([tx,0])[0],231,`${mm(tx-portalEnd)}`)
  const px = 1200
  text(px,249,'Seated gravity bypass trial','key')
  text(px,270,`Z${mm(gravityBridge[2])}–${mm(gravityBridge[5])} · ${mm(gravityBridge[3]-gravityBridge[0])} span envelope`,'small')
  text(px,290,`Gap ${mm(gravityBridge[2]-cleat[5])} nominal; ${mm(ffl-gravityBridge[5])} to FIRST FFL`,'small')
  line([[px-7,264],s([(gravityBridge[0]+gravityBridge[3])/2,(gravityBridge[2]+gravityBridge[5])/2])],'leader')
  text(px,324,'Existing portal / pad','key')
  text(px,345,`Steel Z${mm(beamZ[0])}–${mm(beamZ[1])}`,'small')
  text(px,365,`Compression pad Z${mm(end.padBottomZMm)}–${mm(end.padTopZMm)}`,'small')
  line([[px-7,342],s([stock[2]-40,beamZ[0]+70])],'leader')
  text(px,400,'Floor module / proposed cleat','key')
  text(px,421,`Plank Z${mm(plankZ[0])}–${mm(plankZ[1])}; recess ${mm(recessDepth)} deep`,'small')
  text(px,441,`Cleat Z${mm(cleat[2])}–${mm(cleat[5])} · ${mm(cleat[5]-cleat[2])} thick`,'small')
  text(px,459,`Connector ${mm(coupling[3]-coupling[0])} × ${mm(coupling[5]-coupling[2])}; ${mm(plankZ[1]-plankZ[0]-recessDepth)} residual plank`,'small')
  line([[px-7,413],s([(cleat[0]+cleat[3])/2,(cleat[2]+cleat[5])/2])],'leader')
  text(px,476,'Dry tie territory','key')
  text(px,497,`Ø${mm(g.grossTieDiameter)} comparison · no hardware selected`,'small')
  text(px,517,'Roof operational movement not established.','note')
  line([[px-7,485],s([tx,ceiling+80])],'leader')
  text(855,561,'Inspection from below. No upper hatch or bearing through the cleat is credited.','hold')
  text(855,581,'Intact P1 receipt withdrawn. Adjacent T-wall base and bypass resistance remain held.','note')
  scale(867,603,10,250)

  // C · grid at common scale; rotate plan to accommodate both retained heads.
  text(55,647,'C   Lower receiver / grid plan','section')
  text(55,670,'1:20 at A3 · north → · comparison frame, no soil or pile resistance','note')
  const q = ([x,y]) => [74+(y-7300)*.2,1000-(x-7050)*.2]
  const gridRect = (r,c) => {const t=trim(r,[7050,7300,8450,10200]); if(width(t)>0&&depth(t)>0)shape(t,q,c)}
  gridRect(girderRect(loggiaGirder),'existing')
  gridRect(girderRect(oldGirder),'existing')
  gridRect(crossRect(oldCross),'existing')
  for(const h of [p30,p31,oldHead]) gridRect(capRect(h),'concrete')
  gridRect(girderRect(newGirder),'projection')
  gridRect(crossRect(newCross),'newConcrete')
  gridRect(newCap,'newConcrete')
  gridRect(capRect(p30),'projection')
  gridRect(oldCap,'reject')
  gridRect(reserve,'reserve')
  circ(q(rod),boreRadius*.2,'steel')
  for(const h of [p30,p31,newHead]) {
    circ(q(h.xy),h.shaftDiameter*.1,'projection')
    line([[q(h.xy)[0]-5,q(h.xy)[1]],[q(h.xy)[0]+5,q(h.xy)[1]]],'axis')
    line([[q(h.xy)[0],q(h.xy)[1]-5],[q(h.xy)[0],q(h.xy)[1]+5]],'axis')
    text(q(h.xy)[0]+9,q(h.xy)[1]-9,h.id,'small')
  }
  circ(q(oldHead.xy),oldHead.shaftDiameter*.1,'reject')
  gridRect(reserve,'reserve')
  circ(q(rod),boreRadius*.2,'steel')
  line([q(oldHead.xy),q(newHead.xy)],'reject')
  text(q(oldHead.xy)[0]-9,q(oldHead.xy)[1]-10,'old P37','small','end')
  text(674,734,'P37 moved','key')
  text(674,754,`ΔX${mm(newHead.xy[0]-oldHead.xy[0])} / ΔY${mm(newHead.xy[1]-oldHead.xy[1])}`,'small')
  text(674,774,`X${mm(newHead.xy[0])} / Y${mm(newHead.xy[1])}`,'small')
  text(674,815,'Trial anchor reserve','key')
  text(674,835,`${mm(width(reserve))} × ${mm(depth(reserve))}`,'small')
  line([[668,829],[520,818],q([reserve[2],reserve[3]])],'leader')
  text(674,878,'Crossbeam reaches','key')
  text(674,898,`X${mm(newCross.b[0])}`,'small')
  text(674,918,`cap union overlap ${mm(Math.min(capRect(p30)[2],newCap[2])-Math.max(capRect(p30)[0],newCap[0]))}`,'small')
  text(55,1031,'New P30/P37 cap overlap is one monolithic union, not two independent touching capacities.','hold')
  text(55,1052,'Old P37 outline retained as a red dashed negative; the revised terminal needs its own detailed joint and cage.','note')
  scale(70,1080,20,500)

  // D · an overall route locator and enlarged cut of the lower form.
  text(855,647,'D   Dry tie and positive receiver / section','section')
  text(855,670,'Overall 1:45 at A3 · local receiver 1:12 · section along tie axis','note')
  const v = pMap(7360,3900,865,685,45)
  shape([wallX[0],gf,wallX[1],end.padBottomZMm],v,'masonry')
  shape([pad[0],end.padBottomZMm,pad[2],end.padTopZMm],v,'concrete')
  shape([stock[0],beamZ[0],stock[2],beamZ[1]],v,'steel')
  shape([b0,plankZ[0],b0+400,plankZ[1]],v,'concrete')
  shape([tx-boreRadius,tieZ[0],tx+boreRadius,tieZ[1]],v,'proposed')
  shape([reserve[0],gridZ[0],reserve[2],gridZ[1]],v,'reserve')
  line([v([7360,gf]),v([8080,gf])],'axis')
  line([v([7360,ceiling]),v([8080,ceiling])],'axis')
  line([v([7360,ffl]),v([8080,ffl])],'axis')
  text(943,v([0,ffl])[1]+5,`+${mm(ffl)} FIRST`,'small')
  text(943,v([0,ceiling])[1]+5,`+${mm(ceiling)} ceiling`,'small')
  text(943,v([0,gf])[1]+5,`${mm(gf)} GROUND`,'small')
  line([v([tx,tieZ[1]-100]),v([tx,tieZ[0]+80])],'axis')
  text(943,865,'Dry route','key')
  text(943,886,`Axis X${mm(tx)}`,'small')
  text(943,906,`Z${mm(tieZ[0])}–${mm(tieZ[1])}`,'small')
  line([[938,878],v([tx,1700])],'leader')
  const ls = pMap(7200,100,1120,715,12)
  shape([capRect(p30)[0],p30.capZ[0],capRect(p30)[2],p30.capZ[1]],ls,'concrete')
  shape([newCross.a[0],gridZ[0],newCross.b[0],gridZ[1]],ls,'newConcrete')
  shape([newCap[0],newHead.capZ[0],newCap[2],newHead.capZ[1]],ls,'newConcrete')
  shape([capRect(p30)[0],p30.capZ[0],capRect(p30)[2],p30.capZ[1]],ls,'projection')
  shape([oldCap[0],oldHead.capZ[0],oldCap[2],oldHead.capZ[1]],ls,'reject')
  for(const h of [p30,newHead]){
    const radius=h.shaftDiameter/2,dy=ty-h.xy[1]
    if(Math.abs(dy)>=radius) continue
    const cutHalf=Math.sqrt(radius**2-dy**2),z=h.capZ[0],stub=z-65
    // Cut width is sourced from the circular shaft. The short dashed stub is
    // a locator only, not a claimed installed length or a bearing connection.
    line([ls([h.xy[0]-cutHalf,z]),ls([h.xy[0]-cutHalf,stub])],'projection')
    line([ls([h.xy[0]+cutHalf,z]),ls([h.xy[0]+cutHalf,stub])],'projection')
    text(ls([h.xy[0],stub])[0],ls([h.xy[0],stub])[1]+13,h.id,'small','middle')
  }
  shape([tx-boreRadius,Math.max(tieZ[0],gridZ[0]),tx+boreRadius,gf],ls,'proposed')
  shape([reserve[0],gridZ[0],reserve[2],gridZ[1]],ls,'reserve')
  line([ls([7200,gf]),ls([8370,gf])],'axis')
  text(1120,704,'Local receiving form and cap projection','key')
  text(1120,725,`Grid Z${mm(gridZ[0])}–${mm(gridZ[1])} · anchor design not authored`,'note')
  line([ls([tx,gridZ[1]+40]),ls([tx,gridZ[1]-105])],'arrow')
  text(1120,1053,'The arrow names a proposed positive load path only.','hold')
  text(1120,1074,'Positive head connections & shaft depth unbound.','note')
  scale(1490,1085,12,250)

  line([[54,1101],[1626,1101]],'rule')
  text(54,1129,'Source / scope','key')
  text(54,1152,`STR source case ${g.caseDigest.slice(0,16)} · one revised court-east interface · other pads remain independently held`,'note')
  text(1625,1129,'Geometry does not qualify construction.','hold','end')
  text(1625,1152,'Sheet STR-CE · dimensioned comparison · units mm','note','end')
  out.push('</svg>\n')
  return out.join('\n')
}
function capRect(h) { return [h.xy[0]-h.capXY[0]/2,h.xy[1]-h.capXY[1]/2,h.xy[0]+h.capXY[0]/2,h.xy[1]+h.capXY[1]/2] }
function crossRect(b) { return [b.a[0],b.a[1]-b.width/2,b.b[0],b.b[1]+b.width/2] }
function girderRect(b) {
  return b.axis==='y' ? [b.datum-b.width/2,b.extent[0],b.datum+b.width/2,b.extent[1]]
    : [b.extent[0],b.datum-b.width/2,b.extent[1],b.datum+b.width/2]
}

/** Drawing-only projection: derive no structural dimensions not present in the replay. */
function drawingGeometry(r) {
  if (r.schema !== 'str-court-east-restraint-replay/1') throw new TypeError('Expected court-east restraint replay/1')
  const { source:s, candidate:c, checks } = r
  const rod = c.tie.axisXYMm
  const half = c.tie.connectorWidthMm/2
  const oldHead = s.lower.heads.find(h=>h.id==='P37')
  const p30 = s.lower.heads.find(h=>h.id==='P30')
  const p31 = s.lower.heads.find(h=>h.id==='P31')
  const rearDivider=s.upperWallStock.find(w=>w.id==='FIRST/rear-divider')
  if (!rearDivider) throw new Error('Expected source rear-divider projection')
  if(!oldHead||!p30||!p31)throw new Error('Missing lower grid receiver identities')
  const newHead = {...oldHead,xy:c.receiver.headCentreXYMm}
  return {
    end:s.portal.end,
    beamZ:[s.portal.steelBottomZMm,s.portal.steelTopZMm],
    panel:s.floor.host,
    plankZ:s.floor.plankZMm,
    upperCore:s.upperCoreRect,
    rearDivider:rearDivider.rect,
    rearDividerOverlap:Math.max(0,Math.min(rearDivider.rect[3],c.gravityBridge.boxXYZXYZMm[4])-Math.max(rearDivider.rect[1],c.gravityBridge.boxXYZXYZMm[1])),
    finishDepth:s.finishDepthMm,
    hole:c.opening.rectXYXYMm,
    trough:c.trough.rectXYXYMm,
    recessDepth:c.trough.depthMm,
    cleat:c.cleat.boxXYZXYZMm,
    endPlate:c.cleat.diaphragmBoxXYZXYZMm,
    coupling:[rod[0]-half,rod[1]-half,c.tie.topZMm-c.tie.connectorDepthMm,rod[0]+half,rod[1]+half,c.tie.topZMm],
    connectorSettingRect:checks.opening.connectorRect,
    settingEach:c.tie.settingEachMm,
    gravityBridge:c.gravityBridge.boxXYZXYZMm,
    gravitySeats:[c.gravityBridge.westSeatBoxXYZXYZMm,c.gravityBridge.eastSeatBoxXYZXYZMm],
    rod,
    grossTieDiameter:c.tie.grossDiameterMm,
    reserve:checks.receiver.anchorReserveRect,
    oldHead,newHead,p30,p31,
    oldCross:s.lower.crossBeam,
    newCross:checks.receiver.shiftedCrossBeam,
    oldGirder:s.lower.courtGirder,
    newGirder:checks.receiver.shiftedCourtGirder,
    loggiaGirder:s.lower.loggiaGirder,
    // Source system explicitly uses native /10 ground FFL datum.
    gf:0,ffl:s.floor.firstFflMm,ceiling:s.floor.groundCeilingMm,
    tieZ:[c.tie.bottomZMm,c.tie.topZMm],
    gridZ:s.lower.crossBeam.z,
    caseDigest:s.basis.caseDigest,
  }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [input,output]=process.argv.slice(2)
  if(!input||!output)throw new Error('Usage: node court-east-floor-portal-section.mjs <native replay JSON> <output SVG>')
  writeFileSync(output,drawCourtEastFloorPortal(JSON.parse(readFileSync(input,'utf8'))))
}
