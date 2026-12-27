// G115 standalone decision drawings. Geometric panels use one linear scale.
// All local transfer/section geometry is the comparison result, not a layout edit.
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const t=(x,y,s,c='body',a='')=>`<text x="${x}" y="${y}" class="${c}" ${a}>${esc(s)}</text>`
const ln=(a,b,c='dim',extra='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${c}" ${extra}/>`
const m=(px,py,x0,y0,k)=>({k,p:([x,y])=>[px+(x-x0)*k,py-(y-y0)*k]})
const rect=(M,[x,y,w,d],c)=>{const [a,b]=M.p([x,y+d]);return `<rect x="${a}" y="${b}" width="${w*M.k}" height="${d*M.k}" class="${c}"/>`}
const path=(M,pts,c='fail',arrow=false)=>`<polyline points="${pts.map(M.p).map(p=>p.join(',')).join(' ')}" class="${c}" ${arrow?'marker-end="url(#'+(c==='walk'?'arrG':c==='feeder'?'arrP':'arrR')+')"':''}/>`
const text=(M,q,s,c='label',a='')=>t(...M.p(q),s,c,a)
const mark=(M,q,s,c='tag')=>{const [x,y]=M.p(q);return `<circle cx="${x}" cy="${y}" r="14" class="${c}"/>`+t(x,y+6,s,'tagText','text-anchor="middle"')}
const center=([x,y,w,d])=>[x+w/2,y+d/2],x2=r=>r[0]+r[2],y2=r=>r[1]+r[3],xywh=([a,b,c,d])=>[a,b,c-a,d-b]
const intersection=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(x2(a),x2(b))-Math.max(a[0],b[0]),Math.min(y2(a),y2(b))-Math.max(a[1],b[1])]
const clash=(M,a,b)=>{const q=intersection(a,b);return q[2]>0&&q[3]>0?rect(M,q,'clash'):''}
const dim=(M,a,b,s,o=[0,-9])=>{const q=M.p(a),r=M.p(b),d=[r[0]-q[0],r[1]-q[1]],h=Math.hypot(...d),n=[-d[1]/h*5,d[0]/h*5];return ln(q,r)+ln([q[0]-n[0],q[1]-n[1]],[q[0]+n[0],q[1]+n[1]])+ln([r[0]-n[0],r[1]-n[1]],[r[0]+n[0],r[1]+n[1]])+t((q[0]+r[0])/2+o[0],(q[1]+r[1])/2+o[1],s,'dimension','text-anchor="middle"')}
const panel=(x,y,w,h,s)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#aab6b9"/>`+t(x+20,y+36,s,'head')
const notes=(x,y,rows,step=31)=>rows.map((s,i)=>t(x,y+i*step,s,i===0?'reject':'body')).join('')
const style=`text{font-family:Arial,sans-serif;fill:#27363d}.title{font-size:34px;font-weight:bold}.subtitle{font-size:20px;fill:#52646c}.head{font-size:26px;font-weight:bold}.reject{font-size:23px;fill:#923e35;font-weight:bold}.body{font-size:22px}.label{font-size:18px;paint-order:stroke;stroke:white;stroke-width:4px;stroke-linejoin:round}.dimension{font-size:19px;font-weight:bold;paint-order:stroke;stroke:white;stroke-width:4px}.tagText{font-size:18px;font-weight:bold}.tag{fill:#fff;stroke:#394a54;stroke-width:2}.footer{font-size:18px;fill:#586870}.house{fill:#f6f1e8;stroke:#697b80}.wall{fill:#52646c;stroke:#394a54}.window{fill:#86b6d5;stroke:#377ca4}.dry{fill:#d9cfeb;stroke:#7b6591;stroke-width:1.8}.actor{fill:#cfe6d4;stroke:#4e885f;stroke-width:1.7;stroke-dasharray:5 3}.gauge{fill:#efd5a5;stroke:#a57535;stroke-width:2}.ghost{fill:none;stroke:#77578e;stroke-width:2;stroke-dasharray:7 4}.escape{fill:#d3e5d4;stroke:#62946a;stroke-width:1.5}.fold{fill:#d3e5d4;stroke:#62946a;stroke-width:1.4}.guard{fill:#d3e5d4;fill-opacity:.45;stroke:#62946a;stroke-dasharray:5 3}.obstacle{fill:#d8b3a9;stroke:#a96152;stroke-width:1.5}.clash{fill:#cd5348;fill-opacity:.7;stroke:#923e35;stroke-width:1.5}.fail{fill:none;stroke:#923e35;stroke-width:3;stroke-linejoin:round;stroke-dasharray:8 4}.cargo{fill:none;stroke:#a66d36;stroke-width:3;stroke-linejoin:round}.walk{fill:none;stroke:#47794e;stroke-width:3;stroke-linejoin:round;stroke-dasharray:7 3}.feeder{stroke:#77578e;fill:none;stroke-width:3;stroke-linejoin:round}.dim{stroke:#52646c;stroke-width:1.5}.cut{stroke:#66757b;stroke-width:2;stroke-dasharray:6 4;fill:none}`
function shell(w,h,title,subtitle,s){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>${style}</style><defs>${[['arrG','#47794e'],['arrP','#77578e'],['arrR','#923e35']].map(([id,color])=>`<marker id="${id}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="${color}"/></marker>`).join('')}</defs><rect width="${w}" height="${h}" fill="#f4f4f0"/>${t(30,48,title,'title')}${t(30,79,subtitle,'subtitle')}${s}${ln([30,h-45],[w-30,h-45])}${t(30,h-19,'HAD · G115 · Dimensions mm · uniform scale within geometric panels','footer')}${t(w-30,h-19,'COMPARISON — NOT FOR CONSTRUCTION','reject','text-anchor="end"')}</svg>\n`}

function local(r){
 const d=r.dry,c=d.coils,s=d.station,h=d.reach
 let v=panel(24,100,892,850,'05  Separate west doors and staged coil tracks')+panel(930,100,646,850,'06  Grade-sensitive end reach')
 const M=m(54,875,-300,-4260,.203)
 v+=rect(M,c.westApproach,'escape')+rect(M,s.outer,'wall')+rect(M,s.room,'house')+rect(M,c.actorPortal,'escape')+rect(M,c.coilPortal,'house')
 v+=rect(M,c.actor,'actor')+rect(M,c.receiver,'dry')+rect(M,c.oldRest,'gauge')+rect(M,c.newParkedRest,'dry')+rect(M,c.newActiveRest,'ghost')
 v+=rect(M,c.outsideRestOld,'gauge')+rect(M,c.outsideRestNew,'ghost')
 v+=rect(M,c.oldAxis,'dry')+clash(M,c.oldAxis,c.newActiveRest)
 v+=path(M,c.actorIngress.points,'walk',true)+path(M,c.localStages.find(q=>q.id==='old straight cargo removal with new parked').points,'cargo',true)
 v+=path(M,c.localStages.find(q=>q.id==='present parked new independently').points,'feeder',true)+path(M,c.localStages.find(q=>q.id==='translate parked new transversely to tangent').points,'feeder',true)
 v+=path(M,[s.mouth,[s.mouth[0],c.oldCentre[1]]],'feeder',true)
 v+=mark(M,center(c.actor),'A')+mark(M,center(c.oldRest),'O')+mark(M,center(c.newParkedRest),'N')+mark(M,center(c.newActiveRest),'P')
 v+=text(M,[1500,-1850],'Direct north mouth')+text(M,[1450,-2600],'N → P only after O leaves')+text(M,[-120,-1730],'West approach')+text(M,[3450,-1480],'N ↑')
 v+=dim(M,[s.outer[0],-1195],[x2(s.outer),-1195],'2714.5',[0,-10])
 v+=dim(M,[s.room[0],-3850],[x2(s.room),-3850],'1855.5')
 v+=dim(M,[900,c.actorPortal[1]],[900,y2(c.actorPortal)],'700',[-35,0])+dim(M,[900,c.coilPortal[1]],[900,y2(c.coilPortal)],'1125',[-41,0])

 v+=dim(M,[c.actorPortal[0],c.coilPortal[1]+c.coilPortal[3]],[c.actorPortal[0],c.actorPortal[1]],'114',[-31,10])
 v+=t(62,185,'Room 1855.5 × 1964 · wall mass 429.5','body')
 v+=t(62,216,'Separate clear reservations only — no admitted door or support.','reject')
 v+=t(64,905,'A actor · O old rest · N parked new · P active presenter','body')
 v+=t(64,933,'Red stripe = old winding clashes if new is already at P.','body')
 // Oblique vertical cut along the actual horizontal actor-to-mouth distance.
 const q=h.baseline,U=m(987,760,-125,-1800,.19),a=[0,q.sourceShoulderLocalMm+q.sourceGradeComparatorMm],mouth=[q.planReachMm,q.mouth[2]],deckZ=q.sourceGradeComparatorMm+h.baselineDeckSensitivity.sourceDeckMm
 v+=ln(U.p([-125,-1800]),U.p([820,-1800]),'dim')+text(U,[-115,-1870],'D−1800 source comparator')
 v+=ln(U.p([-100,deckZ]),U.p([125,deckZ]),'dim')+text(U,[1150,deckZ],'Source deck +1100 local')
 v+=rect(U,[-100,q.sourceGradeComparatorMm+h.baselineDeckSensitivity.allowedDeckWindowIfSameShoulderAboveDeckMm[0],200,h.baselineDeckSensitivity.allowedDeckWindowIfSameShoulderAboveDeckMm[1]-h.baselineDeckSensitivity.allowedDeckWindowIfSameShoulderAboveDeckMm[0]],'dry')
 v+=ln(U.p([0,deckZ]),U.p(a),'dim')+path(U,[a,mouth],'fail',true)
 v+=mark(U,a,'A')+mark(U,mouth,'M')
 v+=dim(U,[0,1100],[q.planReachMm,1100],'570.088')
 v+=dim(U,[800,-1800],[800,q.mouth[2]],'2400',[38,0])
 v+=dim(U,[760,q.mouth[2]],[760,a[1]],'300',[32,-3])
 v+=text(U,[200,965],'644.205 > 600','reject')+text(U,[1150,deckZ-220],'Allowable deck window','label')+text(U,[1150,deckZ-345],'612.917–987.083 local','label')
 v+=t(1240,201,'Oblique end cut','body')+t(1240,231,'A = shoulder','body')+t(1240,261,'M = Z600 mouth','body')
 v+=notes(956,803,['112.917 lower relative shoulder needed','Move actor +25 east: 626.997 vs 600.','Actual deck/step/grade and reach held.'],33)
 v+=panel(24,968,1552,222,'Decision — local staged proxy is not supported renewal')
 v+=notes(50,1040,['Conditional local gains','700 person / 1125 coil opening; 114 pier.','Actor north return zero; frame/head unproved.','Two 550 tracks; parked new offset.'],31)
 v+=notes(820,1040,['Reject whole operation','Opposed tangent: 44,000 mm² gross clash.','Historical platform cannot reach even empty room.','755 minimum fitted platform side > 700 door.'],31)
 return shell(1600,1250,'Detached dry receiving — staged trial · G115','Two separate straight west tracks; raw coil geometry does not qualify load transfer, winding or construction.',v)
}

function sourceRoute(r,b){
 const d=r.dry,st=d.station,ho=d.host,fr=d.routeToFoot,route=d.route,f=route.finalCuts
 let v=panel(24,100,750,1290,'07  Actual retained folded front route')
 const M=m(46,1340,-2650,-11700,.074)
 v+=rect(M,[0,0,6700,2553],'house')
 for(const w of st.windows)if(w.rawBand[0]<6700)v+=rect(M,[w.rawBand[0],0,w.rawBand[1]-w.rawBand[0],429.5],'window')
 for(const q of fr.protectedFrontGuards)v+=rect(M,q.plan,'guard')
 for(const q of [...fr.protectedFrontRamps,...fr.protectedFrontLandings])v+=rect(M,q.plan,'fold')
 for(const q of b.geometry.retainedWalkway.outerBands){const a=intersection(q,[-2650,-11700,9350,14253]);if(a[2]>0&&a[3]>0)v+=rect(M,a,'escape')}
 v+=rect(M,d.coils.westApproach,'escape')+rect(M,st.outer,'dry')+rect(M,ho.outer,'dry')+rect(M,ho.dryExternalApproach,'dry')+rect(M,ho.room,'house')
 for(const q of ho.cargoLanes)v+=rect(M,q.sweep,'ghost')+rect(M,q.rest,'gauge')
 for(const q of [ho.boardWorking,ho.pvWorking,ho.dryAisle])v+=rect(M,q,'actor')
 for(const q of [ho.board,ho.pv])v+=rect(M,q,'wall')
 for(const a of [st.outer,ho.outer,ho.dryExternalApproach])for(const q of fr.protectedFrontRamps)v+=clash(M,a,q.plan)
 for(const q of fr.protectedEscape.swept)for(const o of q.overlaps)v+=clash(M,q.plan,o.plan)
 v+=path(M,fr.protectedFrontRoute,'walk',true)+path(M,fr.points,'fail',true)+path(M,d.hostEscape.points,'fail',true)+path(M,route.points,'feeder',true)+path(M,route.supply.directAxis,'feeder',true)
 // The source foot is joined to the source west bypass; draw the southern leg
 // and label continuation rather than inventing a destination in blank plot.
 v+=path(M,[fr.endpoint,fr.westBypass.at(-2),[-2000,2300]],'walk',true)
 v+=mark(M,fr.endpoint,'F')+mark(M,fr.protectedFrontRoute[0],'H')
 v+=text(M,[-2550,2400],'N ↑ to garden','label')+text(M,[800,2320],'HOUSE / Study')+text(M,[1000,-1830],'STATION')+text(M,[1000,-4850],'BOARD/PV HOST')
 v+=text(M,[65,-8060],'Y−8142 extent','label')
 v+=text(M,[4380,-8950],'Folded source flights','label')+text(M,[4360,-9420],'blocked by dry trial','label')
 v+=dim(M,[1000,-1325],[1000,-90],'1235',[-39,-4])
 v+=dim(M,[-200,-11600],[1800,-11600],'2000',[0,20])
 v+=t(50,179,'F  Source ramp foot [1500,−600,−1800]','body')+t(50,210,'H  Source front threshold [6000,0,0]','body')
 v+=panel(788,100,788,600,'08  X3210 feeder / source ramp section')
 // Section through the direct line, horizontal coordinate Y. Rectangles at
 // comparator grade indicate only plan footprint, not constructed floor.
 const S=m(813,422,-6500,-1800,.079)
 v+=ln(S.p([-6500,-1800]),S.p([2650,-1800]),'cut')+text(S,[1020,-1630],'D−1800 comparator')
 for(const [q,lab] of [[ho.outer,'Host'],[st.outer,'Station']]){
  v+=rect(S,[q[1],-1790,q[3],100],'dry')+text(S,[q[1]+90,-1500],lab+' footprint')
 }
 v+=rect(S,[0,-100,429.5,1500],'wall')+text(S,[580,950],'House shell')
 v+=rect(S,[supplyNorth(route),550,route.supply.spanMm,100],'dry')+rect(S,[st.mouth[1],550,d.route.points[4][1]-st.mouth[1],100],'dry')
 v+=path(S,[[st.mouth[1],600],[d.route.points[4][1],600]],'feeder',true)
 v+=path(S,[[route.supply.directAxis[0][1],600],[route.supply.directAxis.at(-1)[1],600]],'feeder',true)
 const flight=fr.protectedFrontRamps.find(q=>q.id==='retained folded front flight 3'),landing=fr.protectedFrontLandings.find(q=>q.id==='retained folded front landing 3')
 const surfaceAtY=y=>flight.from[2]+(flight.to[2]-flight.from[2])*(y-flight.from[1])/(flight.to[1]-flight.from[1])
 v+=path(S,[[-6500,surfaceAtY(-6500)],flight.from.slice(1)],'walk')+path(S,[[landing.plan[1],landing.z],[y2(landing.plan),landing.z]],'walk')+text(S,[-6400,-1000],'Flight continues south → full plan','label')
 v+=rect(S,[landing.plan[1],landing.z,Math.min(1200,landing.plan[3]),1450],'clash')+text(S,[-1400,-250],'1450 headroom','label')
 v+=dim(S,[st.mouth[1],1210],[429.5,1210],'2184',[-4,-8])
 v+=dim(S,[429.5,1210],[route.points[4][1],1210],'1481.75',[18,-8])
 v+=text(S,[-5900,780],'Supply Z600')+text(S,[-2800,780],'X3210 direct carrier')
 v+=notes(814,460,['Actual landing top Z−900; low carrier underside Z550.','1450 vs 2300 required; −875 with setting.','Station mouth→house inner 2184; rigid need 2209.','Empty axial max 1939: 270 short, before supports.','Board rear / aisle each clash 18,900 mm².','Host–station gap 35; actual supply and supports held.'],32)
 v+=panel(788,714,788,676,'09  Retained Study–Cloak end cuts')
 const B=m(812,1220,2850,1700,.41)
 v+=rect(B,[3303,1700,194,860],'wall')+rect(B,xywh(b.previous.previous.dry.source.local.terminal),'dry')
 // Above source terminal is an exact G44 XYXY cabinet reservation, not a
 // new feeder end. No attempt to borrow the protected Study operation.
 v+=rect(B,f.D6.receiver,'ghost')+rect(B,[f.D6.from[0]-50,1700,100,f.D6.to[1]-1700],'dry')
 for(const o of f.D6.conflicts)v+=rect(B,xywh(o.boxMm),'obstacle')+clash(B,f.D6.receiver,xywh(o.boxMm))
 v+=path(B,[[f.D6.to[0],1700],f.D6.to,f.D8.from,f.D8.to],'feeder',true)
 v+=mark(B,f.D6.to,'6')+mark(B,f.D8.to,'8')
 v+=text(B,[2870,2480],'Study')+text(B,[3510,2480],'Cloak')+text(B,[3510,2250],'Cabinet')
 v+=dim(B,[f.D8.from[0],1840],[f.D8.to[0],1840],'194',[0,21])
 v+=notes(1236,810,['D6 north end','1506.75 required.','623.75 available.','−883 mm.'],30)
 v+=notes(1236,960,['D8 wall end','219 required.','214 available.','−5 mm.'],30)
 v+=notes(1236,1110,['Cabinet side','150 vs 40.','−110 mm.'],30)
 v+=t(815,1272,'Red: retained receiver/transit overlaps 7525 / 5187 mm².','body')
 v+=t(815,1304,'No release inside permanent wall, or concealed head carrier.','body')
 v+=t(815,1336,'No actual new terminal, fitted body or reinstatement.','body')
 return shell(1600,1450,'Detached dry host — route rejection · G115','Actual retained front approach and X3210 axis; conditional local station fit cannot override access or fixed end cuts.',v)
}
function supplyNorth(route){return route.supply.directAxis[0][1]}
export function drawDetachedDry(r,b){return {'wet-detached-dry-stages.svg':local(r),'wet-detached-dry-route.svg':sourceRoute(r,b)}}
