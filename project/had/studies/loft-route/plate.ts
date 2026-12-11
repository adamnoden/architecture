import type { compileStairRoute, StairRouteGeometry } from '../../../../compiler/reference-house/current-design/stair-route.js'
import { ringRoofHeightAtDistance, type RingRoofSource } from '../../../../compiler/reference-house/georgian/roof-surfaces.js'

type Result = ReturnType<typeof compileStairRoute>
type XY = readonly [number, number]
type Rect = readonly [number, number, number, number]

/** A1 comparison sheet for the aligned stack. The geometry and its checks come from one compile. */
export function renderLoftPlate(v: StairRouteGeometry, result: Result, steepResult?: Result, raisedResult?: Result): string {
  const u = result.loftOption?.continuity, loft = v.loftOption
  if (!u || !loft) throw Error('A connected loft comparison is required')
  const { plan, section } = u, roof = section.roof
  const retainedRoof = v.roof, steep = steepResult?.loftOption?.continuity?.section.roof
  const raised = raisedResult?.loftOption?.continuity
  const guards = plan.obstructions.filter(o => o.role === 'guard' && loft.continuity!.guardIds.includes(o.id))
  const stored = u.carrying.deposit
  const { groundMm: G, firstMm: F, storageDeckMm: D, groundCeilingMm: C, upperCeilingMm: U } = v.levels
  const { sizeMm: n, envelopeMm: e, courtXYWHMm: court } = v.shell
  const { originXYMm: [x, y], flightWidthMm: w, goingMm: going, risers, landingDepthMm: depth } = loft.stair
  const [west, east] = plan.flightXYWHMm
  const [, turn, width] = plan.midlandingXYWHMm, eastEdge = east[0] + east[2]
  const [bx, by, bw, bh] = plan.standing.xywhMm, rail = loft.continuity!.railProjectionMm
  const lineY = y + west[3] / 2
  if (n !== 12000 || v.occupation.stairRailProjectionMm !== rail ||
    ![x,y,w,going,risers,depth,loft.stair.wellGapMm].every((a,i) =>
      a === [...v.stair.originXYMm,v.stair.flightWidthMm,v.stair.goingMm,v.stair.risers,v.stair.landingDepthMm,v.stair.wellGapMm][i]) ||
    JSON.stringify(v.aperture.rectanglesXYWHMm) !== JSON.stringify(plan.aperture.rectanglesXYWHMm)) {
    throw Error('Sheet requires aligned stair flights, cuts and plan rail allowances in the nominal 12 m shell')
  }
  const ink = '#19303b', gray = '#506673', pale = '#dce5e6', floor = '#f6f7f5', blue = '#075888'
  const sea = '#1b7668', wash = '#d1eee4', rust = '#ae3c1e', ochre = '#955413'
  const val = (a: number) => String(+a.toFixed(1))
  const out = ['<svg xmlns="http://www.w3.org/2000/svg" width="841mm" height="594mm" viewBox="0 0 841 594">',
    '<title>Two stacked return stairs and the south loft bay</title>',
    '<defs><marker id="tip" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path fill="'+blue+'" d="M0 0L5 2.5L0 5Z"/></marker></defs>',
    '<rect width="841" height="594" fill="white"/><g font-family="DejaVu Sans, sans-serif" stroke-linejoin="round">']
  function label(a: number, b: number, s: string, size = 3.6, color = ink, weight = 400, anchor = 'start') {
    out.push(`<text x="${a}" y="${b}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${s.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`)
  }
  const point = (p: XY) => p.map(a => +a.toFixed(4)).join(',')
  function path(pts: readonly XY[], color = ink, pen = .42, dash = '', fill = 'none', arrow = false) {
    out.push(`<polyline points="${pts.map(point).join(' ')}" fill="${fill}" stroke="${color}" stroke-width="${pen}"${dash ? ' stroke-dasharray="'+dash+'"' : ''}${arrow ? ' marker-end="url(#tip)"' : ''}/>`)
  }
  function panel(left: number, base: number) {
    const project = ([a, b]: XY): XY => [left + a / 50, base - b / 50]
    const draw = (pts: readonly XY[], color = ink, pen = .42, dash = '', fill = 'none', arrow = false) =>
      path(pts.map(project), color, pen, dash, fill, arrow)
    function box([a, b, l, h]: Rect, fill: string, color = 'none', pen = .35, dash = '') {
      draw([[a,b],[a+l,b],[a+l,b+h],[a,b+h],[a,b]],color,pen,dash,fill)
    }
    const caption = (a: number, b: number, s: string, col = ink) => label(...project([a,b]),s,3.5,col,500,'middle')
    return { draw, box, caption }
  }
  const starts = [21, 300, 579]
  label(21,17,'The west stair and the south loft bay',9,ink,700)
  label(21,27,'NOMINAL REV 02   /   NORTH-200   +   STACKED RETURN      •      DESIGN COMPARISON ONLY',4,gray,700)
  label(322,16,`Roof   ${roof.pitchDeg}°   /   +${val(roof.eaves-retainedRoof.eaves)} eaves   /   +${val(u.screenSummary.roofEnvelope.addedGrossElevationAreaMm2/1e6)} m² wall`,4.8,sea,700)
  label(322,26,`Walking minimum   ${val(section.minimumWalking.clearanceMm)}     •     Carton overhead reserve on route   ${val(u.carrying.minimum.clearanceMm)}`,4.05,gray)
  label(819,16,'A1     1 : 50     /     mm     /     N ↑',5,ink,700,'end')
  label(819,26,'Revision   '+result.revisionDigest.slice(0,24),3.6,gray,400,'end')
  path([[21,32],[819,32]],ink,.55)
  for (const [i, level] of (['GROUND','FIRST','LOFT'] as const).entries()) {
    const left = starts[i], { draw, box, caption } = panel(left,290)
    label(left,43,['01    Ground   /   hall to stair','02    First   /   cross the landing','03    Loft   /   arrive facing south'][i],5.4,ink,700)
    label(left+240,43,'+'+[G,F,D][i],4.6,sea,700,'end')
    box([0,0,n,n],floor,gray)
    box(court,'white',gray)
    if (level !== 'LOFT') {
      for (const s of result.occupation.floorSolidsXYWHMm[level]) {
        // Suppress the off-sheet open garden leaf. The compile retains its full geometry.
        if (s.id.includes('/garden-entry/open/')) continue
        const fill = s.id.includes('void') || s.id.includes('outdoor') ? 'white' :
          s.id.includes('furniture') ? pale : s.id.includes('leaf-') ? ochre : ink
        box(s.rect,fill,fill === 'white' ? gray : 'none')
      }
      for (const o of v.openings.filter(q => q.kind === 'window' && q.level === level)) {
        const host = v.walls.find(h => h.id === o.hostId)!
        const [a,b] = host.a, m = host.thicknessMm, lo = o.centreMm - o.widthMm / 2
        const horizontal = host.a[1] === host.b[1]
        box(horizontal ? [lo,b-m/2,o.widthMm,m] : [a-m/2,lo,m,o.widthMm],'white',gray)
        draw(horizontal ? [[lo,b],[lo+o.widthMm,b]] : [[a,lo],[a,lo+o.widthMm]],gray,.6)
      }
      for (const s of v.serviceReservations.filter(s => s.level === level || s.level === 'BOTH')) box(s.xywhMm,'#f5e2bb',ochre,.4,'2 1')
      for (const p of v.servicePanels.filter(p=>p.level===level)) {
        const [a,b] = p.anchorXYMm
        draw([[a,b-p.widthMm/2],[a,b+p.widthMm/2]],ochre,1.3)
      }
    } else {
      for (const j of [0,roof.ridgeInset,roof.courtInset]) box([j,j,n-2*j,n-2*j],'none',gray,.35,j === roof.ridgeInset ? '4 1' : '')
      for (const a of [0,n]) for (const b of [0,n]) draw([[a,b],[a ? n-court[0]:court[0], b ? n-court[1]:court[1]]],gray,.25)
      for (const r of plan.deck.rectanglesXYWHMm) box(r,wash,sea)
      for (const b of guards) box(b.xywhMm,ochre)
      box(plan.arrivalXYWHMm,'none',sea,.6,'2 1')
      caption(roof.ridgeInset-750,n-roof.ridgeInset+40,'Ridge',gray)
      caption(n*.555,by+240,`Bay   ${bw} × ${bh}`,sea)
      caption(n*.65,n*.095,'No floor assumed beyond green deck',gray)
    }
    caption(n/2,n/2-450,'Open court',gray)
    if (level === 'FIRST') {
      box(plan.launchXYWHMm,wash,sea)
      box(result.section.approaches.topArrival,wash,sea)
      for (const r of v.occupation.routes.filter(r=>r.level==='FIRST')) draw(r.pointsXYMm,sea,.67,'2 1')
      caption(n/2,1300,'Hall void',gray)
      caption(3300,9440,'Bed 4',gray)
      caption(n*.815,n*.77,'Principal',gray)
      caption(n*.14,n*.12,'Bed 2',gray)
      caption(n*.86,n*.12,'Bed 3',gray)
    }
    for (const r of [west,east,plan.midlandingXYWHMm]) box(r,'white',ink)
    for (const {xyzMm:[a,b]} of section.noses) {
      const start = a < east[0] ? west[0] : east[0]
      draw([[start,b],[start+w,b]],gray,.33)
    }
    for (const [a,b,l,h] of plan.aperture.rectanglesXYWHMm) box([a,b,l,h],'none',rust,.7,'3 1')
    draw([[x+rail,y],[x+rail,turn+depth-rail],[eastEdge-rail,turn+depth-rail],[eastEdge-rail,y]],ochre,.63)
    if (level === 'GROUND') {
      caption(n*.16,n*.14,'Study',gray)
      caption(n*.83,n*.13,'Utility',gray)
      caption(n*.35,n*.83,'Family and dining',gray)
      caption(n*.84,n*.83,'Kitchen',gray)
    }
    if (level === 'GROUND') draw(v.occupation.routes.find(r=>r.id==='front-to-stair-bottom')!.pointsXYMm,blue,1.2)
    if (level === 'GROUND') draw(result.occupation.bodyTurn.pointsXYMm,blue,1.2,'','none',true)
    else if (level === 'FIRST') {
      const stair = u.walking.motions.filter(m => m.zone !== 'loft-gallery')
      draw([stair[0].fromXYMm,...stair.map(m=>m.toXYMm)],blue,1.2,'','none',true)
    }
    else {
      draw(plan.galleryPointsXYMm,blue,1.2,'','none',true)
      draw([[x,y],[east[0],y]],rust,1)
      draw([[bx+bw,by+bh/2],[n*.43,by+bh/2],[n*.46,by+350]],sea,.35)
      draw([[eastEdge,y],[n*.34,y],[n*.36,y-400]],rust,.35)
      caption(n*.48,y-430,`Arrival   ${w} × ${loft.upperArrivalDepthMm}`,rust)
      draw([[x,-200],[x,n+200]],rust,.32,'5 1 1 1')
      draw([[eastEdge,-200],[eastEdge,n+200]],rust,.32,'5 1 1 1')
      draw([[-200,lineY],[n+200,lineY]],rust,.32,'5 1 1 1')
      if (stored) {
        // Same-scale second state. Only the authored deck and side reservations are floor context here.
        out.push(`<rect x="${left+72}" y="54" width="164" height="69" fill="white" stroke="${gray}" stroke-width=".35"/>`)
        const inset = panel(left+79-bx/50,117+by/50)
        for (const r of plan.deck.rectanglesXYWHMm) inset.box(r,wash,sea)
        for (const b of guards) inset.box(b.xywhMm,ochre)
        for (const m of stored.returnMotions) inset.box(m.sweptXYWHMm,'#add1eb')
        inset.draw(stored.returnPointsXYMm,blue,.85,'','none',true)
        const footprint = stored.footprintXYWHMm
        inset.box(footprint,'#f2d4be',rust,.55)
        inset.caption(stored.centerXYMm[0],stored.centerXYMm[1]-50,`${footprint[2]} × ${footprint[3]}`,rust)
        const tx=left+150
        label(tx,64,'After set-down   /   1 : 50',4.5,ink,700)
        label(tx,74,`Carton   ${u.carrying.carton.xyzMm.join(' × ')}`,3.65,rust)
        label(tx,81,`Upright lift   ${u.carrying.carton.liftMm}`,3.65,rust)
        label(tx,91,`Blue   ${loft.routeBodyWidthMm} square return`,3.65,blue)
        label(tx,98,stored.pass?'Set-down and return clear':'Set-down or return conflict',3.65,blue)
        label(tx,108,`${guards.length} guard zones · ${loft.continuity!.guardHeightMm} high`,3.65,ochre)
        label(tx,115,'No handler space tested',3.65,gray)
      }
      caption(x+265,n-400,'A',rust); caption(eastEdge+265,n-400,'B',rust); caption(n+400,lineY-65,'C',rust)
    }
    label(left,301,[
      `${result.stair.risers} rises × ${val(result.stair.riseMm)}   /   ochre door leaves except garden   /   services shaded`,
      `Cross Y ${plan.firstHandoffXYMm[1][1]}   /   room approaches dashed   /   arrival depth ${result.arrivalReview.availableDepthMm}`,
      `Cut ${width} × ${turn-y+depth}   /   deck in green   /   red lip needs a guard`][i],3.65,gray)
  }
  path([[21,308],[819,308]],ink,.55)
  const ridge = (r: RingRoofSource) => ringRoofHeightAtDistance(r,r.ridgeInset)
  const tags = [`A    Upflight   /   X ${x}, inside face`,`B    Return   /   X ${eastEdge}, inside edge`,`C    West to east   /   Y ${lineY}`]
  for (let i = 0; i < 3; i++) {
    const left = starts[i], { draw, box, caption } = panel(left,548)
    const ordinate = [x,eastEdge,lineY][i]
    label(left,319,tags[i],5.3,ink,700)
    label(left,327,i === 2 ? 'Section through both pitches and the open court' : 'South at left   /   north at right   /   openings and linings omitted',3.6,gray)
    const segments: [number,number][] = i === 2 ? [[0,court[0]],[court[0]+court[2],n]] : [[0,n]]
    const roofAt = (r: RingRoofSource, a: number) => ringRoofHeightAtDistance(r,Math.min(a,n-a,ordinate,n-ordinate))
    for (const [lo,hi] of segments) {
      const stations = (r: RingRoofSource) => [lo-r.overhang,...[r.ridgeInset,ordinate,n-ordinate,n-r.ridgeInset].filter(a=>a>lo&&a<hi).sort((a,b)=>a-b),hi+r.overhang]
      const profile = (r: RingRoofSource, offset = 0) => stations(r).map(a=>[a,roofAt(r,a)-offset] as XY)
      const top = profile(roof)
      draw([...top,...profile(roof,roof.buildDepth).reverse(),top[0]],ink,.55,'',pale)
      for (const a of [lo,hi-e]) {
        draw([[a,G],[a+e,G],[a+e,roofAt(roof,a+e)-roof.buildDepth],[a,roofAt(roof,a)-roof.buildDepth],[a,G]],ink,.4,'',pale)
      }
      draw(profile(retainedRoof),rust,.55,'2 1')
      if (steep) draw(profile(steep),sea,.5,'4 1 1 1')
      if (raised && i===2) draw(profile(raised.section.roof),ochre,.48,'1 1')
      draw([[lo,G],[hi,G]],ink,.7)
    }
    const cut = i === 2 ? [[e,x],[eastEdge,court[0]-e],[court[0]+court[2]+e,n-e]] : [[e,y],[turn+depth,n-e]]
    for (const [a,b] of cut) if(b>a) {
      box([a,C,b-a,F-C],pale,ink)
      draw([[a,U],[b,U]],ink,.6)
    }
    for (const [z, datum] of [[G,'Ground'],[F,'First'],[D,'Deck']] as const) {
      draw([[-200,z],[n+200,z]],gray,.25,'1 2')
      caption(i===2 ? n/2 : n*.808,z+(i===0 && z===D ? -540 : 160),`${datum} +${z}`,gray)
    }
    if (i === 2) {
      caption(n/2,U-400,'Open court')
      if (raised) {
        caption(n/2,ridge(roof)-1060,`Ochre   ${raised.section.roof.pitchDeg}° / +${raised.section.roof.eaves}`,ochre)
        caption(n/2,ridge(roof)-1320,`Reject   +${val(raised.screenSummary.roofEnvelope.addedGrossElevationAreaMm2/1e6)} m² wall`,ochre)
      }
      caption(n/2,ridge(roof)-100,`Ridge +${val(ridge(roof))}`)
      caption(n/2,ridge(roof)-425,`Eaves +${roof.eaves}   /   ${roof.pitchDeg}°`)
      for (const noses of [result.section.noses,section.noses]) for (const {xyzMm:[a,b,z]} of noses) {
        const loc = a < east[0] ? lineY-b : b-lineY
        const start = a < east[0] ? west[0] : east[0]
        if (loc >= 0 && loc < going) draw([[start,z],[start+w,z]],blue,1)
      }
      caption(n*.81,n*.44,'Envelope only',gray)
    } else {
      for (const sec of [result.section,section]) {
        const noses = sec.noses.filter(q=>i === 0 ? q.xyzMm[0]<east[0] : q.xyzMm[0]>=east[0])
        const rise = noses[1].xyzMm[2]-noses[0].xyzMm[2]
        const z0 = noses[0].xyzMm[2], z1 = noses.at(-1)!.xyzMm[2]
        const mid = i===0 ? z1 : z0-rise
        const stair: XY[] = []
        for (const {xyzMm:[,b,z]} of noses) stair.push([b,z-rise],[b,z])
        draw(stair,ink,.65)
        draw([[turn,mid],[turn+depth,mid]],ink,.7)
        const pitch: XY[] = [[noses[0].xyzMm[1],z0],[noses.at(-1)!.xyzMm[1],z1]]
        draw(pitch,blue,.52,'','none',true)
        if (sec === section) {
          const reserve = loft.continuity!.undersideReserveMm
          draw(pitch.map(([b,z])=>[b,z-reserve]),ochre,.5,'2 1')
          draw([[turn,mid-reserve],[turn+depth,mid-reserve]],ochre,.5,'2 1')
          draw(pitch.map(([b,z])=>[b,z+v.screen.walkingHeightMm]),blue,.4,'2 1')
          draw([[turn,mid+v.screen.walkingHeightMm],[turn+depth,mid+v.screen.walkingHeightMm]],blue,.4,'2 1')
        }
        caption(turn+depth/2,mid+165,'+'+val(mid),gray)
      }
      if (i===1) {
        for (const [a0,b0,l,h] of plan.deck.rectanglesXYWHMm) {
          if (a0 < ordinate && a0+l >= ordinate) box([b0,U,h,D-U],wash,sea)
        }
        for (const ob of guards) {
          const [a0,b0,l,h] = ob.xywhMm
          if (a0 < ordinate && a0+l >= ordinate) box([b0,ob.bottomMm,h,ob.topMm-ob.bottomMm],ochre)
        }
        draw([[by,D+v.screen.walkingHeightMm],[y,D+v.screen.walkingHeightMm]],blue,.4,'2 1')
      }
      const a = i===0 ? turn+depth*.8 : y - loft.upperArrivalDepthMm/2
      const b = i===0 ? (D+F)/2 : D
      const top = roofAt(roof,a)-roof.buildDepth
      draw([[a,b],[a,top]],sea,.5)
      for(const z of [b,top]) draw([[a-90,z],[a+90,z]],sea,.5)
      caption(a+(i===0 ? 460 : -440),(top+b)/2-(i===0 ? 470 : 0),val(top-b),sea)
    }
    label(left,558,[
      `${risers} rises × ${val((D-F)/risers)}   /   ${going} going   /   ${depth} turn   /   ${w} nominal flight`,
      `Blue dash   ${v.screen.walkingHeightMm} walking screen     •     Ochre   ${loft.continuity!.undersideReserveMm} soffit allowance`,
      `Red   ${retainedRoof.pitchDeg}° source`+(steep ? `     •     Green   ${steep.pitchDeg}° trial` : '')+`     •     Grey   ${val(roof.buildDepth)} vertical roof band`][i],3.6,gray)
  }
  path([[21,565],[819,565]],ink,.45)
  label(21,575,`Both floor cuts align. The ${rail} rail allowance is a plan reserve. The main loft plan shows the empty bay. No loft door is assumed.`,4,ink,600)
  label(21,584,'Proposed roof only. Trimmers, structure, guard fixings, finishes, weathering, service heights, fire strategy and occupied-house coordination remain open.',3.8,gray)
  path([[719,577],[819,577]],ink,.65)
  for (let m=0;m<=5;m++) {
    path([[719+m*20,575],[719+m*20,579]],ink,.65)
    label(719+m*20,584,m+' m',3.4,gray,400,'middle')
  }
  return out.join('\n')+'\n</g></svg>\n'
}
