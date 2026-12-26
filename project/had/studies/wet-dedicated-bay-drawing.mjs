// Orthographic source-fed scale drawing. Lower route datum remains relative.
export function drawDedicatedBay(d){
 const {article:a,access:q,support:s,wideBayComparison:v}=d, r=v.route,av=v.access,sv=v.support
 const colors=['#b63f3a','#ca873b','#465c9a','#1f8388'],out=[],add=x=>out.push(x),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;')
 const txt=(x,y,t,size=13,cls='')=>add(`<text x="${x}" y="${y}" font-size="${size}" class="${cls}">${esc(t)}</text>`)
 const line=(x,y,X,Y,c='#567',w=1,d='')=>add(`<path d="M${x},${y} L${X},${Y}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/>`)
 const frame=(x,y,w,h)=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#cbd1d3"/>`)
 const coord=(cx,cy,scale,x0,y0)=>({x:x=>cx+(x-x0)*scale,y:y=>cy-(y-y0)*scale,s:scale})
 const rect=(m,b,fill,stroke='#536671',opacity=1,dash='')=>add(`<rect x="${m.x(b[0])}" y="${m.y(b[1]+b[3])}" width="${b[2]*m.s}" height="${b[3]*m.s}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="1" stroke-dasharray="${dash}"/>`)
 const point=(m,p,rad,fill)=>add(`<circle cx="${m.x(p[0])}" cy="${m.y(p[1])}" r="${rad*m.s}" fill="${fill}" stroke="#34424a" stroke-width=".8"/>`)
 const path=(m,pts,c,w=1.6,dash='')=>add(`<polyline points="${pts.map(p=>m.x(p[0])+','+m.y(p[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-dasharray="${dash}"/>`)
 const dim=(m,p1,p2,label,offset)=>{
  const x=m.x(p1[0]),y=m.y(p1[1]),X=m.x(p2[0]),Y=m.y(p2[1])
  if(p1[1]===p2[1]){line(x,y,x,y+offset);line(X,Y,X,Y+offset);line(x,y+offset,X,Y+offset);line(x-4,y+offset+4,x+4,y+offset-4);line(X-4,Y+offset+4,X+4,Y+offset-4);txt((x+X)/2-20,y+offset-5,label,11)}
  else{line(x,y,x+offset,y);line(X,Y,X+offset,Y);line(x+offset,y,X+offset,Y);line(x+offset-4,y+4,x+offset+4,y-4);line(X+offset-4,Y+4,X+offset+4,Y-4);txt(x+offset+6,(y+Y)/2,label,11)}
 }
 add('<svg xmlns="http://www.w3.org/2000/svg" width="1680" height="1120" viewBox="0 0 1680 1120"><style>text{font-family:Arial,sans-serif;fill:#23363c}.head{font-weight:700}.hold{fill:#a22f2f;font-weight:700}.muted{fill:#52676c}</style><rect width="1680" height="1120" fill="#f8f7f3"/>')
 txt(42,47,'HAD / DEDICATED SOUTH TERMINAL BAY',28,'head')
 txt(42,71,'Pre-site comparison • house and detached pavilion unchanged • rejected complete route',15,'hold')
 frame(40,91,780,940);frame(838,91,802,615);frame(838,720,802,311)
 txt(60,120,'01   Site reservation / true plan',17,'head')
 const m=coord(65,934,.0365,0,-6800)
 rect(m,a.house,'#ece9e1');rect(m,a.pavilion,'#dedbd0');rect(m,a.cargo,'#f0e3c8','#a98a50')
 for(const b of a.walkway)rect(m,b,'#e2e7e8','#8a9496')
 for(const b of a.walkwayPosts)rect(m,b,'#8e9698')
 for(const b of a.dry)rect(m,b,'#d0e9f3','#538ca0')
 for(const [id,b] of Object.entries(a.protectedPlan))rect(m,b,id==='eastReceiver'||id==='eastSpill'?'#b7dfdf':'#f2e2cf',id.startsWith('east')?'#398180':'#9f7954')
 rect(m,a.cartridge,'#95c8c7','#398180');rect(m,a.foul,'#8ec0b8','#398180')
 for(const u of a.utilitySweeps){const b=u.box;rect(m,[b[0],b[1],b[3],b[4]],'#b6d5ac','#46744b',.28)}
 rect(m,a.oldRest,'none','#aa6455',1,'4 4')
 for(const [i,b] of r.lower.routes.entries())path(m,b.pointsMm,colors[i],1.8,'3 3')
 for(const [i,b] of r.upper.routes.entries())path(m,b.pointsMm,colors[i],2)
 rect(m,av.bay,'#d4e4d4','#46744b',.72)
 txt(m.x(1200),m.y(11000),'12 × 12 m HOUSE',15,'head')
 txt(m.x(14500),m.y(1500),'PAVILION',13,'head');txt(m.x(14600),m.y(-1300),'Cargo',12)
 txt(m.x(12600),m.y(6900),'RWT retained',12,'head');txt(m.x(13200),m.y(5200),'Dock / HP retained',11)
 txt(m.x(12500),m.y(2600),'Stage',10);txt(m.x(12100),m.y(-1100),'New bay',12,'head')
 line(m.x(12800),m.y(-1500),m.x(12900),m.y(-1840),'#46744b')
 txt(m.x(5500),m.y(-5850),'Covered pedestrian way only',13,'head')
 txt(m.x(7600),m.y(-400),'Separate cold entry',11)
 for(const p of a.existingHouseColdAxes)point(m,p,55,'#2e7596')
 txt(m.x(8600),m.y(1200),'620 withdrawal',11)
 dim(m,[0,0],[12000,0],'12 000',22)
 line(72,970,72+2000*m.s,970,'#223',3);txt(74,990,'2 m',12);line(770,945,770,908,'#223',2);txt(762,901,'N',12,'head')
 txt(60,1011,'Dashed wet lines: lower relative datum; solid: upper trial. Neither is adopted.',12,'muted')
 txt(858,120,'02   Enlarged bay / corrected local reservation',17,'head')
 const n=coord(910,644,.155,12050,-4810)
 rect(n,av.bay,'#f9fcf7','#3d754a');rect(n,av.inner,'none','#95ae94',1,'4 3')
 rect(n,av.workAisle,'none','#a8996f',1,'3 3');rect(n,v.coupled.effectiveWorkZone,'#e8e6d9','#a8996f',.65);rect(n,av.escapeAisle,'#dceef1','#5c9db0',.85)
 const fr=d.dryFeeder;rect(n,[fr.newFeederAxisX-fr.protectedRadiusWithSagittaMm,sv.settings.stationY.at(-1),2*fr.protectedRadiusWithSagittaMm,av.bay[1]+av.bay[3]-sv.settings.stationY.at(-1)],'#efd5c0','#b58f70',.45,'3 3');
 for(const b of sv.pads)rect(n,b,'#586e74','#34424a')
 for(const x of sv.settings.x)line(n.x(x),n.y(sv.settings.y[0]),n.x(x),n.y(sv.settings.y[1]),'#5c7078',2,'4 3')
 for(const [i,p] of sv.stationLoadPoints.entries()){
  const [x,y]=p.point;line(n.x(sv.settings.x[0]),n.y(y),n.x(sv.settings.x[1]),n.y(y),'#809091',1.5,'4 3');point(n,p.point,77,colors[i])
  const station=av.stations.find(k=>k.id===p.id);rect(n,station.restField,'none',colors[i],1,'4 2')
  const g=av.gaugeRenewal.rows.find(k=>k.id===p.id)
  if(i===0){rect(n,g.sweep,'#e3b6ad','#a54b43',.34,'5 3');rect(n,g.restField,'none','#a54b43',1,'4 2');path(n,[[x,y],[x+665,y]],'#a54b43',2)}
 }
 const old=q.gaugeRenewal.rows.find(g=>g.id==='dhw-hot')
 rect(n,old.sweep,'none','#a52329',1,'3 3');rect(n,s.pads[3],'none','#a52329',1,'3 3')
 for(const [i,b] of v.route.lower.routes.entries())path(n,b.pointsMm.filter(p=>p[1]>=av.bay[1]&&p[1]<=av.bay[1]+av.bay[3]),colors[i],1.3,'3 3')
 const ex=av.approach.escapePath;path(n,[[ex[0][0],av.bay[1]],ex[1]],'#25798d',3)
 dim(n,[av.bay[0],av.bay[1]],[av.bay[0]+av.bay[2],av.bay[1]],'2 429',24);dim(n,[av.bay[0],av.bay[1]],[av.bay[0],av.bay[1]+av.bay[3]],'2 880',-21)
 txt(1322,158,'Four risers / 550 pitch',14,'head')
 for(const [i,p] of sv.stationLoadPoints.entries()){line(1327,185+i*24,1347,185+i*24,colors[i],3);txt(1356,190+i*24,p.id,13)}
 txt(1322,302,'200 × 200 pad budgets',13,'head');txt(1322,320,'Opposed beam axes',12)
 txt(1322,350,'900 × 2 300 working zone',13,'head');txt(1322,368,'full-length strip interrupted',12,'hold')
 txt(1322,398,'685 separate escape',13,'head');txt(1322,416,'380 protected feeder; grade held',12)
 txt(1322,446,'620 × 610 × 700 source gauge',13,'head');txt(1322,464,'640 × 630 × 720 with setting',12)
 txt(1322,494,'Red outline: first pose conflict',12,'hold');txt(1322,520,'121 S / 105 E bearing / +117 width',12,'head')
 txt(1322,548,'Gauges / paths / unit load ≥15 mm',12,'head');txt(1322,562,'No actual fitting or capture rating.',11,'hold');txt(1322,575,'1 m',12);line(1322,582,1322+1000*n.s,582,'#223',3)
 txt(858,748,'03   Independent route / section along Y (house FFL datum)',17,'head')
 const z=coord(876,988,.047,-4800,-200),stage=a.protectedPlan.utilityStage,dock=a.protectedPlan.dock
 rect(z,[stage[1],0,stage[3],r.independentBridge.sourceStageCompleteTopMm],'#e5dfd2','#ad9571');rect(z,[dock[1],0,dock[3],2300],'#ecd5c2','#ad9571')
 for(const [i,b] of r.upper.routes.entries())path(z,b.pointsMm.map(p=>[p[1],p[2]]),colors[i],1.8)
 txt(z.x(stage[1])+5,z.y(1000),'STAGE',11);txt(z.x(dock[1])+5,z.y(790),'DOCK',11)
 for(const yy of sv.settings.y)line(z.x(yy),z.y(0),z.x(yy),z.y(2300),'#4d656d',3,'5 3')
 txt(877,773,'Opposed bay frame only; lower absolute datum/vertical joint not known.',12,'muted');txt(1385,803,'Upper pair +5.893 mm',12,'hold');txt(1385,822,'Below 15 mm target',12,'hold')
 line(1490,968,1490+1000*z.s,968,'#223',3);txt(1490,985,'1 m',11);txt(877,1008,'No northern independent bearing: maximum necessary projection 1 465 mm. No cantilever.',12,'hold')
 txt(42,1061,'DECISION   Keep the dedicated territory as a study. Reject the assembled route until independent northern support, supported segmented draw and actual fitted closures are supplied.',15,'head')
 txt(42,1085,'Bay X12153–14582 / Y−4715–−1835. No site acceptance / no construction release / no alteration to RWT, cold entry or walkway. Dimensions in mm. The drawing is source-fed, not an installation detail.',13,'muted')
 add('</svg>');return out.join('\n')+'\n'
}
