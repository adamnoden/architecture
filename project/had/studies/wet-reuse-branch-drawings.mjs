import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {compareReuseBranch} from './wet-reuse-branch.mjs'
// Dimensions and stage extents are drawn from the same compact branch result.
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const t=(x,y,s,c='body',anchor='start')=>`<text x="${x}" y="${y}" class="${c}" text-anchor="${anchor}">${esc(s)}</text>`
const line=(x,y,x2,y2,c='line',mark='')=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="${c}" ${mark?'marker-end="url(#'+mark+')"':''}/>`
const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"/>`
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`
const label=(x,y,s)=>t(x,y,s,'small')
const fmt=n=>(+n.toFixed(3)).toString()
const tags=['H1','H2','H3','H4']
export function drawReuseBranch(b){
 const g=b.geometry,r=b.cases[0],small=b.cases[1],west=b.cases[2],pull=b.cases[3],reach=r.reach,p=g.packet2,room=g.room,lim=g.independentEscapeOuterLimitX
 const W=1600,H=1180
 let v=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>
 text{font-family:Arial,sans-serif;fill:#263743}.title{font-size:35px;font-weight:bold}.sub{font-size:21px;fill:#52646c}.heading{font-size:26px;font-weight:bold}.body{font-size:21px}.small{font-size:17px;paint-order:stroke;stroke:white;stroke-width:3px;stroke-linejoin:round}.num{font-size:20px;font-weight:bold;paint-order:stroke;stroke:white;stroke-width:4px}.reject{font-size:22px;font-weight:bold;fill:#923e35}.footer{font-size:19px;fill:#52646c}
 .panel{fill:#fff;stroke:#aab6b9}.room{fill:#f8f5ef;stroke:#697b80;stroke-width:1.5}.packet{fill:#d2dbe1;stroke:#557182;stroke-width:1.6}.riser{fill:#a8b2b8;stroke:#58656d;stroke-width:1.4}.emitter{fill:#f4d7b0;stroke:#ad824e;stroke-width:1.6}.escape{fill:#d8e8db;fill-opacity:.70;stroke:#62946a;stroke-width:1.6}.limit{stroke:#47794e;stroke-width:2.6;stroke-dasharray:7 5}.line{stroke:#53656d;stroke-width:1.8}.leader{stroke:#52646c;stroke-width:1.5;fill:none}.arrival{stroke:#b08c50;stroke-width:2.2;stroke-dasharray:4 4}.cold{stroke:#477da1;stroke-width:3;fill:none;stroke-linejoin:round}.raw{fill:#f1cf8a;fill-opacity:.60;stroke:#a57535;stroke-width:1.8}.sweep{fill:#f0c6c2;fill-opacity:.28;stroke:#ad5147;stroke-width:1.8;stroke-dasharray:6 4}.fail{stroke:#923e35;stroke-width:2.2;stroke-dasharray:5 4;fill:none}.bodyProxy{fill:#d4d0e5;fill-opacity:.40;stroke:#786991;stroke-width:1.5;stroke-dasharray:6 4}.platform{stroke:#786991;stroke-width:3.0;stroke-dasharray:6 4}.dim{stroke:#52646c;stroke-width:1.5}.tag{fill:white;stroke:#8b5343;stroke-width:1.4}
 </style><defs><marker id="red" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7z" fill="#923e35"/></marker></defs><rect width="${W}" height="${H}" fill="#f5f5f1"/>`
 v+=t(30,49,'Indoor compact branches · G116','title')+t(30,80,'Four pressure joints remain renewable duties. Coordinate-only envelope tests; no adopted hardware or accessible port.','sub')
 v+=rect(25,102,774,785,'panel')+rect(814,102,761,785,'panel')
 v+=t(45,140,'Plan · four staggered packet-face joints','heading')+t(834,140,'Section at H1 · withdrawal and operator','heading')
 const scale=.29,X=x=>80+(x-room[0])*scale,Y=y=>792-(y-room[1])*scale
 const pr=(q,c)=>rect(X(q[0]),Y(q[1]+q[3]),q[2]*scale,q[3]*scale,c)
 const p3=(q,c)=>pr([q[0],q[1],q[3],q[4]],c)
 v+=pr(room,'room')+pr(g.protectedCorridorProxy,'escape')+pr(g.riser,'riser')+pr(g.emitterPull,'emitter')+p3(p,'packet')
 v+=line(X(lim),Y(room[1]),X(lim),Y(room[1]+room[3]),'limit')
 const cold=b.retained.cold.filter(q=>q[1]>=room[1])
 v+=`<polyline points="${cold.map(q=>[X(q[0]),Y(q[1])].join(',')).join(' ')}" class="cold"/>`
 for(const [i,q] of r.stations.entries()){
  const [x,y]=q.face,[ax,ay]=q.sourceArrival,s=q.releaseStages[0].swept
  v+=p3(s,'sweep')+line(X(ax),Y(ay),X(x),Y(y),'arrival')
  v+=circle(X(x),Y(y),r.radiusMm*scale,'raw')+circle(X(x),Y(y),3,'tag')
  v+=line(X(x),Y(y),X(q.releaseStages[0].points[1][0]),Y(y),'fail','red')
  v+=t(X(x)-45,Y(y)+6,tags[i],'num','end')
 }
 v+=label(X(g.riser[0])+12,Y(g.riser[1]+g.riser[3])-(-23),'Retained riser')
 v+=label(X(g.emitterPull[0])+4,Y(g.emitterPull[1]+g.emitterPull[3])-10,'Emitter pull')
 v+=t(X(p[0])+9,Y(p[1]+p[4])-17,'Packet 2','small')+label(X(room[0])+10,Y(room[1]+room[3])-12,'N ↑')
 v+=label(X(lim)+9,Y(room[1]+room[3])+22,'Protected 700 strip')
 v+=label(X(lim)+9,Y(room[1]+room[3])+44,'Conditional reservation')
 v+=label(X(room[0])+8,Y(room[1])-13,'Cold retained; continues south')+line(X(room[0])+215,Y(room[1])-18,X(cold[0][0]),Y(cold[0][1]),'leader')
 const dx=(x1,x2,y,txt)=>line(x1,y,x2,y,'dim')+line(x1,y-8,x1,y+8,'dim')+line(x2,y-8,x2,y+8,'dim')+t((x1+x2)/2,y-11,txt,'num','middle')
 v+=dx(X(p[0]),X(g.nominalFaceX),184,'322')+t(X(g.nominalFaceX)-8,204,'X'+g.nominalFaceX,'small','end')
 v+=line(X(g.nominalFaceX),187,X(g.nominalFaceX),Y(4920)-40,'leader')
 v+=dx(X(lim),X(lim+700),184,'700')
 v+=t(49,822,'H1 DHW hot · H2 return · H3 heat flow · H4 return','body')
 v+=t(49,851,'Y '+g.stations.map(v=>v.point[1]).join(' / ')+' · Red pull · Ochre failed arrival chords','small')
 const sc=.194,Sx=x=>855+(x-10000)*sc,Sz=z=>814-z*sc
 const sr=(q,c)=>rect(Sx(q[0]),Sz(q[2]+q[5]),q[3]*sc,q[5]*sc,c)
 const q=r.stations[0],release=q.releaseStages[0],free=release.points[1],first=q.releaseStages[1].points[1],rest=q.firstRest
 v+=rect(Sx(lim),Sz(2300),700*sc,2300*sc,'escape')
 v+=line(Sx(10000),Sz(3170),Sx(room[0]+room[2]),Sz(3170),'line')
 v+=line(Sx(10000),Sz(0),Sx(room[0]+room[2]),Sz(0),'line')
 v+=line(Sx(room[0]+room[2]),Sz(0),Sx(room[0]+room[2]),Sz(3170),'line')
 v+=sr(p,'packet')
 for(const stage of q.releaseStages)v+=sr(stage.swept,'sweep')
 v+=line(Sx(lim),Sz(0),Sx(lim),Sz(3170),'limit')
 v+=circle(Sx(q.face[0]),Sz(q.face[2]),r.radiusMm*sc,'raw')+circle(Sx(free[0]),Sz(free[2]),4,'tag')+circle(Sx(first[0]),Sz(first[2]),4,'tag')+circle(Sx(rest[0]),Sz(rest[2]),r.radiusMm*sc,'raw')
 v+=line(Sx(q.face[0]),Sz(q.face[2]),Sx(free[0]),Sz(free[2]),'fail','red')+line(Sx(free[0]),Sz(free[2]),Sx(first[0]),Sz(first[2]),'fail','red')+line(Sx(first[0]),Sz(first[2]),Sx(rest[0]),Sz(rest[2]),'fail','red')
 // Operator head is drawn at the minimum deck that meets the reach circle,
 // not the higher source-deck scenario. 15 mm overhead setting remains required.
 const d=reach.allowableMinDeckFromReachMm,bodyX=g.bodyX
 v+=rect(Sx(bodyX-350),Sz(d+2300),700*sc,2300*sc,'bodyProxy')
 v+=line(Sx(bodyX-325),Sz(d),Sx(bodyX+325),Sz(d),'platform')
 v+=line(Sx(bodyX-325),Sz(reach.maximumDeckAtSourceHeadMm),Sx(bodyX+325),Sz(reach.maximumDeckAtSourceHeadMm),'line')
 v+=circle(Sx(bodyX),Sz(d+reach.sourceShoulderAboveDeckMm),4,'tag')
 v+=line(Sx(bodyX),Sz(d+reach.sourceShoulderAboveDeckMm),Sx(q.face[0]),Sz(q.face[2]),'fail')
 v+=label(Sx(10000),Sz(3170)-9,'RC underside +3170')
 v+=label(Sx(10000),Sz(0)-8,'Floor +0')
 v+=label(Sx(g.nominalFaceX)-9,Sz(2945)+46,'H1 +2945')
 v+=label(Sx(first[0])-6,Sz(first[2])+30,'+2695 pause')
 // Use explicit leader points and note column; labels never overlap the cut.
 const nx=1210
 v+=line(Sx(free[0])+24,Sz(2945),nx-10,234,'leader')+t(nx,229,'East pull: 132','body')+t(nx,256,'Outer limit exceeded '+fmt(-r.minimumFreeOfFaceEscapeReserveMm),'reject')
 v+=line(Sx(bodyX),Sz(d+reach.sourceShoulderAboveDeckMm),nx-10,328,'leader')+t(nx,322,'Reach: 600 aligned','body')+t(nx,350,'Min deck '+fmt(d),'body')
 v+=line(Sx(bodyX)+66,Sz(d),nx-10,573,'leader')+t(nx,569,'Max deck '+fmt(reach.maximumDeckAtSourceHeadMm),'body')+t(nx,598,'Short '+fmt(reach.headAllowanceDeficitMm),'reject')+t(nx,626,'Includes head setting 15','small')
 v+=line(Sx(rest[0])+24,Sz(rest[2]),nx-10,749,'leader')+t(nx,744,'Low first rest proxy','body')+t(nx,771,'No rated capture / support','small')
 v+=t(836,851,'Source shoulder above deck '+reach.sourceShoulderAboveDeckMm+' · body head 2300 · no platform adopted.','small')
 v+=rect(25,905,1550,205,'panel')+t(46,943,'Decision · keep escape separate; reserve a real accessible carrier face and receiving/support zone','heading')
 v+=t(49,979,'Radius 117: zero-travel clash '+fmt(-r.minimumZeroTravelEscapeReserveMm)+'; radius limit '+fmt(b.bounds.rawZeroTravelRadiusLimitMm)+'.','body')
 v+=t(49,1014,'Shift west '+fmt(b.bounds.minimumZeroTravelFaceMoveWestMm)+' → inside native packet; east pull still short '+fmt(-west.minimumFreeOfFaceEscapeReserveMm)+'.','body')
 v+=t(49,1049,'Even projected full pull requires radius ≤'+fmt(b.bounds.fullyClearEastPullRadiusLimitMm)+' or face −'+fmt(b.bounds.minimumFaceMoveWestFor117FullyClearEastPullMm)+'.','body')
 v+=t(815,979,'Independent platform + escape short '+fmt(b.independentActorAndEscape.optimisticIndependentSideBySideDeficitMm)+'.','reject')
 v+=t(815,1014,'Straight branch chords clash: siblings '+fmt(r.minimumStraightSiblingReserveMm)+'.','body')
 v+=t(815,1049,'Pressure, isolation, support, matched ports and drainage held.','body')
 v+=line(25,1133,1575,1133,'dim')+t(30,1160,'HAD · G116 · All dimensions mm · uniform scale within plan and section','footer')+t(1570,1160,'COMPARISON — NOT FOR CONSTRUCTION','reject','end')+'</svg>'
 return v
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const g=p=>JSON.parse(readFileSync(new URL(p+'-result.json',import.meta.url)))
 writeFileSync(new URL('wet-reuse-branch.svg',import.meta.url),drawReuseBranch(compareReuseBranch(g('wet-detached'),g('wet-exterior'),g('wet-dry'))))
}
