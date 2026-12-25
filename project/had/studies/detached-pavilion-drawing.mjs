export function drawDetachedPavilion(r) {
  const {basis:b,case:c,wetSettings:u,accessSettings:a,aperture:t}=r
  const s=.043,X=x=>60+x*s,Y=y=>665-y*s
  const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;')
  const txt=(x,y,t,cl='small')=>`<text class="${cl}" x="${x}" y="${y}">${esc(t)}</text>`
  const rect=([x,y,w,h],cl)=>`<rect class="${cl}" x="${X(x)}" y="${Y(y+h)}" width="${w*s}" height="${h*s}"/>`
  const line=(pts,cl)=>`<polyline class="${cl}" points="${pts.map(([x,y])=>`${X(x)},${Y(y)}`).join(' ')}"/>`
  const mark=([x,y],t,dx=5,dy=-6)=>txt(X(x)+dx,Y(y)+dy,t)
  const [px,py,,pd]=c.pavilion.body,wp=a.walkway.outerWidth*s,ports=t.current.projection
  let out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1560 1040" width="1560" height="1040"><style>text{font:12px Arial;fill:#26332e}.title{font:32px Georgia}.head{font:bold 17px Arial}.sub{font:14px Arial;fill:#53605a}.house{fill:#f7f5ef;stroke:#464b48;stroke-width:1.7}.obstacle{fill:#e7e0d3;stroke:#918878;stroke-dasharray:4 3}.pavilion{fill:#d5e0d5;stroke:#31493b;stroke-width:2}.cargo{fill:#f5e9c5;stroke:#a58b54}.walk{fill:none;stroke:#587c66;stroke-linejoin:round;opacity:.34;stroke-width:${wp}}.axis{fill:none;stroke:#45624c;stroke-dasharray:6 3}.wet{fill:none;stroke:#186d9a;stroke-width:4;stroke-dasharray:9 4}.dry{fill:none;stroke:#ae692c;stroke-width:3;stroke-dasharray:9 5}.held{fill:none;stroke:#9b4d41;stroke-width:3;stroke-dasharray:5 4}.dimline{stroke:#666;fill:none}</style><rect width="1560" height="1040" fill="white"/>
  ${txt(45,45,'Detached wet-service pavilion','title')}${txt(45,75,'Reference comparison · millimetres · actual grade and plot not known','sub')}${txt(45,103,'01   Plan at reference axes','head')}`
  out+=rect(b.housing,'house')+mark([1200,11000],'Reference House 12 × 12 m')
  const ob={dock:'Existing dock',heatPump:'Heat pump reserve',eastReceiver:'East receiver',eastSpill:'Spill territory',utilityStage:'Utility stage'}
  for(const v of Object.values(b.protectedPlan))out+=rect(v,'obstacle')
  for(const [k,v] of Object.entries(b.protectedPlan))out+=k==='heatPump'?mark([15000,4300],ob[k],4,14):mark([v[0],v[1]+v[3]],ob[k],4,14)
  out+=rect(u.cargo,'cargo')+rect(c.pavilion.body,'pavilion')+mark([px,py+pd],`Pavilion ${c.pavilion.body[2]} × ${pd}`,-3,-9)+mark([px,py-c.pavilion.workDepth],`Work strip ${c.pavilion.workDepth}`,4,16)
  const divider=px+c.pavilion.wallReservation+c.pavilion.storeBayWidth
  out+=line([[divider,py],[divider,py+pd]],'dimline')+mark([px+220,1200],'Store')+mark([divider+250,1200],'Buffer')
  out+=line(a.walkway.centres,'walk')+line(a.walkway.centres,'axis')+line(u.wet.path,'wet')+line(u.dry.path,'dry')+line(u.wet.fanPath,'held')
  out+=rect(u.wet.turn,'obstacle')+rect(u.wet.northMast,'obstacle')+rect(r.utilities.wet.southPull.firstRest,'cargo')
  for(const e of Object.values(r.access.cargo.equipment))out+=rect(e.bodyRest,'pavilion')+rect(e.actorRest,'obstacle')
  out+=line(r.access.controlledApproach.centres,'axis')
  out+=mark([12500,-3500],'Wet spool first-rest reservation',-167,0)
  out+=mark(a.walkway.centres.at(-1),'Held pedestrian arrival',-130,-8)+mark([6000,0],'Front door',5,-10)
  for(const [x,y] of b.coldAxes)out+=`<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="#186d9a"/>`
  for(const q of ports)out+=`<circle cx="${X(12000)}" cy="${Y(q.y)}" r="2.5" fill="#186d9a"/>`
  out+=mark([12000,4600],'Four transom axes',-115,-8)
  out+=txt(360,Y(a.walkway.centres[1][1])+17,`Covered route ${r.access.walkway.pathLength} axis · ${a.walkway.clearWidth} clear / ${a.walkway.outerWidth} outer`)
  out+=txt(400,963,`Wet straight spool ${r.utilities.wet.southPull.length} · withdrawal ${r.utilities.wet.southPull.necessaryDraw} · held supports`)
  out+=txt(45,1007,'Green: independent canopy   Blue: wet trial   Ochre: dry trial   Red: held terminal fan','sub')
  out+=`<path d="M1000 95 V1000" class="dimline"/>`
  out+=txt(1020,103,'02   House entry section','head')+txt(1020,130,'Local house datum · raw widths','sub')
  const sx=1045,sy=520,ss=.135,lo=t.current.rawY[0],hi=t.current.rawY[1],ex=y=>sx+(y-lo)*ss,ey=z=>sy-z*ss
  out+=`<rect class="house" x="${sx}" y="${ey(b.door.spring)}" width="${(hi-lo)*ss}" height="${b.door.spring*ss}"/><rect x="${ex(lo)}" y="${ey(2300)}" width="${(hi-lo)*ss}" height="${2300*ss}" fill="white" stroke="#aaa"/>`
  for(const q of ports)out+=`<circle cx="${ex(q.y)}" cy="${ey(c.transomCentreZ)}" r="${q.sleeveDiameter*ss/2}" stroke="#186d9a" fill="#dbeaf0"/>`
  out+=txt(1240,ey(c.transomCentreZ)+3,`Z${c.transomCentreZ} · four Ø110`)+txt(1240,ey(2300)+6,'Z2300 cargo reference')+txt(1240,ey(b.door.spring)-3,'Z2550 spring')
  out+=txt(sx,542,`${hi-lo} raw · edge margins ${t.current.sleeveMargins.join(' / ')} mm`)
  out+=txt(1020,580,'03   Source topology (schematic)','head')
  const rows=[['Unknown provider / independent owner control','65 L/min design allocation'],['Utility cut → direct house Utility','20 L/min'],['Plant-family split → house cold cut','45 L/min family total'],['Plant-family split → pavilion cut','part of same 45, not additional'],['Pavilion → four inter-building wet legs','hot/return · secondary flow/return'],['Independent dry route','power/control connection held']]
  rows.forEach(([a,b],i)=>{out+=txt(1020,606+i*49,a)+txt(1032,622+i*49,b,'sub')})
  out+=txt(1020,932,'Crossing sections, receiving, supports, products, pressure')+txt(1020,948,'and site levels remain held. No physical acceptance.','sub')
  return out+'</svg>\n'
}
