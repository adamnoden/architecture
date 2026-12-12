import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const selectedCase=packet=>packet.cases.find(c=>c.id===(packet.preferredCaseId??'A-low-profile'))
  ??packet.cases.find(c=>c.result.choice&&c.result.seats.length===2)

// Presentation only: every solid/datum is supplied by the bound seat result.
export function drawNorthLoggiaSeatSection(packet) {
  const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const out = ['<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188" role="img">',
    '<title>North loggia roof seat: source section and proposed receivers</title>',
    '<rect width="1680" height="1188" fill="#faf9f5"/>',
    '<style>text{font-family:Arial,sans-serif;fill:#223139} .cut{fill:#d6dedb;stroke:#344b50;stroke-width:2} .steel{fill:#648080;stroke:#204950;stroke-width:2} .bed{fill:#bd9b71;stroke:#735a39} .roof{fill:none;stroke:#213e46;stroke-width:3} .budget{fill:none;stroke:#a56b51;stroke-dasharray:8 6;stroke-width:2} .prop{fill:none;stroke:#588276;stroke-width:2} .dim{stroke:#697f83;stroke-width:1;fill:none}</style>']
  const text=(x,y,s,size=17)=>out.push(`<text x="${x}" y="${y}" font-size="${size}">${esc(s)}</text>`)
  const line=(a,b,cls='dim')=>out.push(`<path d="M${a} L${b}" class="${cls}"/>`)
  const poly=(points,cls)=>out.push(`<polygon points="${points.map(p=>p.join(',')).join(' ')}" class="${cls}"/>`)
  const fmt=n=>Number(n).toFixed(2)
  text(55,55,'NORTH LOGGIA · A REAL SEAT NEEDS A NEW WALLHEAD',30)
  const A=selectedCase(packet)?.result, choice=A?.choice
  if(!A)throw Error('No located comparison case to draw')
  if(!choice || A.seats.length!==2)throw Error('A located two-seat comparison is required; no unlocated baseline may be drawn as a bearing')
  const requestedCase=packet.cases.find(c=>c.id===(packet.requestedCutCaseId??'A-low-profile'))
  const requestedX=requestedCase?.result.seats[0]?.centreXYMm[0]??A.seats[0].centreXYMm[0]
  const offsetToRequested=A.seats[0].centreXYMm[0]-requestedX
  const requestedView=packet.viewDisposition==='requested-control'
  text(55,87,`Cut X${A.seats[0].centreXYMm[0]} · millimetres · ground FFL datum · source ${packet.baseSha.slice(0,12)}`,17)
  text(55,113,'Geometric proposals, not an adopted roof, signed structural design or physical assembly proof.',16)
  text(1320,84,requestedView?'FRAMING HOLD':A.geometryScreen?'JUNCTION FIT ONLY':'ENVELOPE FAIL',16)
  const roof=A.roofSection ? [
    {points:A.roofSection.map(p=>[p.yMm,p.weatherZMm])},
    {points:A.roofSection.map(p=>[p.yMm,p.undersideZMm])},
  ] : packet.roofProfile
  const sx=y=>85+(y-7700)/5, sz=z=>580-(z-6800)/5
  const rect=(box,cls)=>poly([[sx(box[1]),sz(box[2])],[sx(box[4]),sz(box[2])],[sx(box[4]),sz(box[5])],[sx(box[1]),sz(box[5])]],cls)
  for (const p of roof) {
    const coords=p.points.map(([y,z])=>[sx(y),sz(z)])
    out.push(`<polyline points="${coords.map(x=>x.join(',')).join(' ')}" class="roof"${p.dash?' stroke-dasharray="7 5"':''}/>`)
  }
  text(95,175,requestedView?'Original requested plane · framing unresolved':'Preferred inboard primary · actual companion cut',21)
  text(95,202,requestedView?'The preferred inboard bearing is outside this plane; this control retains its own source geometry.':
    `Actual bearing ${fmt(Math.abs(offsetToRequested))} ${offsetToRequested<0?'west':'east'} of requested X${requestedX}; no bearing is projected into that cut.`,14)
  text(95,225,`Primary ${choice.primaryNormalDepthMm} normal; additional roof rise ${fmt(choice.roofRiseMm)}. Full frame and eave projection remain unqualified.`,14)
  for(const s of A.seats){
    const c=s.centreXYMm, r=s.receiverBoxXYZXYZMm, sole=s.soleBoxXYZXYZMm
    rect(r,'cut');rect(sole,'steel')
    const low=s.roofUndersideCornersXYZMm.filter(p=>p[0]===s.roofUndersideCornersXYZMm[0][0]).sort((a,b)=>a[1]-b[1])
    poly([[sx(sole[1]),sz(sole[5])],[sx(sole[4]),sz(sole[5])],...low.slice().reverse().map(p=>[sx(p[1]),sz(p[2])])],'steel')
    rect([r[0],r[1],r[5],r[3],r[4],sole[2]],'bed')
    rect([r[0],r[1],r[2]-choice.lowerBedMm,r[3],r[4],r[2]],'bed')
    line([sx(c[1]),sz(r[2]-180)],[sx(c[1]),sz(roof[0].points.find(p=>p[0]===c[1])?.[1]??7300)],'dim')
    text(sx(c[1])-65,622,s.id.includes('court')?'COURT':'GARDEN',17)
    text(sx(c[1])-65,647,`Y${fmt(c[1])}`,14)
    text(sx(c[1])-65,670,`Head ${fmt(r[5])}`,14)
    const tool=s.sideToolReservationBoxXYZXYZMm
    const access=[sx(tool[1]),sz(tool[2]),sx(tool[4]),sz(tool[5])]
    if(c[0]>=tool[0] && c[0]<=tool[3])out.push(`<rect x="${Math.min(access[0],access[2])}" y="${Math.min(access[1],access[3])}" width="${Math.abs(access[2]-access[0])}" height="${Math.abs(access[3]-access[1])}" fill="none" stroke="#a56b51" stroke-dasharray="3 2"/>`)
  }
  const z=A.datum.stockBudgetTopMm
  line([75,sz(z)],[975,sz(z)],'budget')
  text(100,sz(z)-12,`Z${fmt(z)} stock budget · NOT a wallhead or bearing surface`,15)
  text(100,710,`${choice.receiverDepthMm} receiver + ${choice.lowerBedMm} lower bed on an authored head; ${choice.upperBedMm} upper bed + ${choice.soleThicknessMm} sole.`,17)
  text(100,737,'Tapered web envelope closes to the sloping primary; plate thickness/welds remain open.',16)
  text(100,764,`Minimum web ${fmt(A.seats[0].minWebDepthMm)}; after setting ${fmt(A.seats[0].minWebDepthAfterSettingMm)}.`,17)
  text(100,791,'Survey/cut taper after setting. Contact after movement and joints remain unqualified.',16)
  if(A.firstPurlinRow)text(100,817,`First purlin: finite clearance after setting ${fmt(A.firstPurlinRow.finiteClearanceAfterSettingMm)}; an envelope comparison.`,15)

  text(1080,175,'The offset is a real force interface',21)
  text(1080,203,'Transverse receiver at garden seat · enlarged',16)
  const bs=A.seats[1], br=bs.receiverBoxXYZXYZMm, bsole=bs.soleBoxXYZXYZMm
  const xmid=bs.centreXYMm[0], xMin=Math.min(br[0],bs.lowerPadReactionXYMm[0])-20
  const xMax=Math.max(br[3],bs.lowerPadReactionXYMm[0])+20, insetScale=Math.min(2,490/(xMax-xMin))
  const tx=x=>1080+(x-xMin)*insetScale, tz=z=>570-(z-br[2])*1.2
  text(1080,229,`Foot X${fmt(xmid)} / lower pad X${fmt(bs.lowerPadReactionXYMm[0])}`,15)
  const xrect=(x0,z0,x1,z1,cls)=>poly([[tx(x0),tz(z0)],[tx(x1),tz(z0)],[tx(x1),tz(z1)],[tx(x0),tz(z1)]],cls)
  xrect(br[0],br[2]-100,br[3],br[2]-choice.lowerBedMm,'cut')
  xrect(br[0],br[2]-choice.lowerBedMm,br[3],br[2],'bed')
  xrect(br[0],br[2],br[3],br[5],'cut');xrect(br[0],br[5],br[3],bsole[2],'bed')
  xrect(bsole[0],bsole[2],bsole[3],bsole[5],'steel')
  line([tx(xmid),265],[tx(xmid),700],'dim')
  line([tx(bs.lowerPadReactionXYMm[0]),510],[tx(bs.lowerPadReactionXYMm[0]),700],'budget')
  // Dashed graph edge, deliberately separate from scale solids: required positive restraint.
  const routeX=1610
  out.push(`<path d="M${tx(bsole[3])},${tz(bsole[5])} L${routeX},${tz(bsole[5])} L${routeX},665 L${tx(bs.lowerPadReactionXYMm[0])},665" fill="none" stroke="#a56b51" stroke-width="3" stroke-dasharray="8 5"/>`)
  text(1430,280,'Proposed',14);text(1430,301,'positive tie',14)
  text(1430,322,'to portal',14);text(1430,343,'(schematic)',14)
  text(1080,711,`Source leaf X${fmt(br[0])}–${fmt(br[3])}`,15)
  text(1080,735,`Receiver ${fmt(br[3]-br[0])} × ${fmt(br[4]-br[1])}; bedding shown brown.`,15)
  text(1080,760,'Positive side restraints: proposed steel path',15)
  text(1080,784,`to ${bs.lowerPadId}; no masonry uplift.`,14)
  const tool=bs.sideToolReservationBoxXYZXYZMm
  text(1080,809,`Tool box ${fmt(tool[3]-tool[0])} × ${fmt(tool[4]-tool[1])} × ${fmt(tool[5]-tool[2])} (X/Y/Z)`,14)
  text(1080,833,'tool reservation; not a verified operation.',15)

  line([55,875],[1625,875],'dim')
  text(55,915,'SOURCE / DECISION BOUNDARIES',19)
  const notes=[
    `First FFL ${A.datum.currentFirstFflMm}; roof translation ${A.datum.roofTranslationMm}. Z${A.datum.stockBudgetTopMm} remains only the stock budget.`,
    'The MAT covering/purlin family has a separate raised profile. Its dimensions and historical RC reactions are not transferred here.',
    requestedView?'This requested primary plane needs a new court-eave support arrangement; its framing is not selected.':
      A.courtNose?.barePrimaryNoseScreen&&A.firstPurlinRow?.finiteClearanceAfterSettingMm>=0?
        'The inboard primary clears the tested hip/first-row envelopes. Eave projection, connections and whole-frame actions remain unqualified.':
        'Hip/first-row envelope clearance is failed or unsupported; no complete framing fit is asserted.',
    `The seat is ${fmt(Math.abs(bs.centreXYMm[0]-bs.lowerPadReactionXYMm[0]))} mm from its named lower pad; real receiver distribution and restraint stiffness remain unqualified.`,
    'Erect before covering AND ceiling closure: lower the heel onto its sole; engage side restraints before releasing temporary support.',
    'A passing envelope check establishes geometry only. Uplift, reversal, receiver resistance, rain closures and physical access stay separate.',
  ]
  notes.forEach((n,i)=>text(55,942+32*i,n,16))
  text(55,1154,`Sources and exact inputs: ${packet.receiptPath} · A3 landscape · main section 1:20; inset enlarged`,14)
  out.push('</svg>\n');return out.join('\n')
}

/** Larger datum span; no unseen lower wall or anchor is invented. */
export function drawNorthLoggiaSeatLoadPath(packet) {
  const A=selectedCase(packet)?.result
  if(!A)throw Error('No located comparison case to draw')
  const context=A.portalSection??packet.structuralContext
  if(!context)throw Error('Full-height section requires the ordinary compiler portal section and member geometry')
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const out=['<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188" role="img">',
    '<title>North loggia: proposed roof seat to current portal datum</title><rect width="1680" height="1188" fill="#faf9f5"/>',
    '<style>text{font-family:Arial,sans-serif;fill:#223139}.line{fill:none;stroke:#2b4f55;stroke-width:2}.masonry{fill:#e1e5df;stroke:#405b60;stroke-width:1.5}.steel{fill:#668181;stroke:#284c53;stroke-width:1.5}.bed{fill:#be9b70;stroke:#745e40}.dash{fill:none;stroke:#a56b51;stroke-width:2;stroke-dasharray:7 5}</style>']
  const text=(x,y,s,n=17)=>out.push(`<text x="${x}" y="${y}" font-size="${n}">${esc(s)}</text>`)
  const sy=y=>100+(y-7700)*.08, sz=z=>1000-z*.08
  const rect=(y0,z0,y1,z1,cls)=>out.push(`<rect x="${sy(y0)}" y="${sz(z1)}" width="${(y1-y0)*.08}" height="${(z1-z0)*.08}" class="${cls}"/>`)
  const line=(points,cls='line')=>out.push(`<polyline points="${points.map(([y,z])=>[sy(y),sz(z)].join(',')).join(' ')}" class="${cls}"/>`)
  text(55,55,'NORTH LOGGIA · ROOF TO PORTAL / THE DATUM CHAIN',29)
  text(55,88,`Candidate primary at X${A.seats[0].centreXYMm[0]} · main section 1:50 · ground FFL datum · ${packet.baseSha.slice(0,12)}`,17)
  text(55,116,'The masonry and roof receiver are explicit proposals. Portal geometry is the current /10 compiler result.',17)
  const profile=A.roofSection
  line(profile.map(p=>[p.yMm,p.weatherZMm]));line(profile.map(p=>[p.yMm,p.undersideZMm]))
  const s0=A.seats[0],s1=A.seats[1],c=A.choice
  for(const s of A.seats){
    const y=s.centreXYMm[1],r=s.receiverBoxXYZXYZMm,b=s.soleBoxXYZXYZMm
    rect(r[1],s.proposedMasonryBaseZMm,r[4],s.masonryHeadZMm,'masonry')
    rect(r[1],s.masonryHeadZMm,r[4],r[2],'bed');rect(r[1],r[2],r[4],r[5],'masonry')
    rect(r[1],r[5],r[4],b[2],'bed');rect(b[1],b[2],b[4],b[5],'steel')
    rect(y-context.beamWidthMm/2,context.steelBottomMm,y+context.beamWidthMm/2,context.steelTopMm,'steel')
    rect(r[1],context.steelTopMm,r[4],s.proposedMasonryBaseZMm,'bed')
    const zTop=Math.min(...s.roofUndersideCornersXYZMm.map(p=>p[2]))
    line([[y,b[5]],[y,zTop]])
    // Required positive load path only: no fabricated tie section or claimed capacity.
    line([[y+220,b[5]],[y+220,context.steelTopMm],[y,context.steelTopMm]],'dash')
    text(sy(y)-30,1037,s.id.includes('court')?'COURT':'GARDEN',16)
    text(sy(y)-30,1062,`Y${y}`,14)
  }
  const level=(z,label,labelY)=>{
    out.push(`<path d="M${sy(s1.centreXYMm[1])},${sz(z)} L505,${sz(z)} L520,${labelY-5}" class="dash"/>`)
    text(525,labelY,`${label} +${z.toFixed(2)}`,15)
  }
  level(A.datum.currentFirstFflMm,'First FFL',615)
  level(context.steelTopMm,'Portal steel top',680)
  level(s0.proposedMasonryBaseZMm,'Proposed masonry base',648)
  level(s0.masonryHeadZMm,'Proposed masonry head',480)
  level(A.receiverTopZMm,'Receiver top',440)
  text(900,225,'GRAVITY',22)
  const notes=[
    'Roof primary → tapered heel → sole → upper bedding.',
    `Receiver ${c.receiverWidthXMm} × ${c.receiverLengthYMm} × ${c.receiverDepthMm}; lower bed ${c.lowerBedMm}.`,
    'New masonry → current named portal receiver.',
    'Full pressure distribution and material resistance remain unqualified.',
    '',
    'UPLIFT / REVERSAL',
    'Dashed route requires a positive steel tie into the portal.',
    'Masonry tension, friction and old RC reactions receive no credit.',
    'Its local connectors, floor-pad tension and lower path remain open.',
    '',
    'WHAT CHANGES',
    'Locate actual masonry base/head; replace the old stock budget.',
    'Regenerate primary/secondary layout and inventory at this new plane.',
    'Recompute actions, receiver stiffness and dependent roof closures.',
    '',
    'WHAT THIS DRAWING DOES NOT ADD',
    'No invisible ground anchor, lower wallhead or foundation is drawn.',
    'A source-bound digital section is not structural or physical approval.',
  ]
  notes.forEach((n,i)=>text(900,262+i*34,n,i===5||i===10||i===15?20:16))
  text(55,1130,`Sources, choices and replays: ${packet.receiptPath}`,15)
  text(55,1160,'A3 landscape · 1:50 section · dashed paths are required mechanical interfaces, not fabricated solids.',14)
  out.push('</svg>\n');return out.join('\n')
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [input,output,mode]=process.argv.slice(2)
  if(!input||!output)throw Error('Usage: node north-loggia-seat-section.mjs <bound-result.json> <output.svg>')
  const source=JSON.parse(readFileSync(input,'utf8'))
  const packet=mode==='requested-cut'?{...source,preferredCaseId:source.requestedCutCaseId??'A-low-profile',viewDisposition:'requested-control'}:source
  writeFileSync(output,mode==='load-path'?drawNorthLoggiaSeatLoadPath(packet):drawNorthLoggiaSeatSection(packet))
}
