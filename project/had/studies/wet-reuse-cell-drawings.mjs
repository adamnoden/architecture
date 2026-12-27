import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {compareReuseWetCell} from './wet-reuse-cell.mjs'
const C={ink:'#233549',sub:'#526577',blue:'#185e8b',wet:'#007e83',orange:'#aa5d17',red:'#a92d36',light:'#ecf5f5',wall:'#bac4cb',guide:'#a9b6c2',white:'#fff'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const t=(x,y,s,sz=22,fill=C.ink,weight=400,anchor='start')=>`<text x="${x}" y="${y}" fill="${fill}" font-family="DejaVu Sans,sans-serif" font-size="${sz}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`
const l=(x1,y1,x2,y2,c=C.ink,w=2,d='',marker='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${d?`stroke-dasharray="${d}"`:''} ${marker?`marker-end="url(#${marker})"`:''}/>`
const rect=(x,y,w,h,fill='none',stroke=C.ink,sw=2,d='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${d?`stroke-dasharray="${d}"`:''}/>`
const circ=(x,y,r,fill,stroke=C.ink,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const path=(p,c,w=4,d='',mark='')=>`<polyline points="${p.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${d?`stroke-dasharray="${d}"`:''} ${mark?`marker-end="url(#${mark})"`:''}/>`
const dim=(x1,y1,x2,y2,label,offset=0)=>{const horizontal=y1===y2;return l(x1,y1,x2,y2,C.sub,1.7)+l(x1-5,y1+5,x1+5,y1-5,C.sub,1.7)+l(x2-5,y2+5,x2+5,y2-5,C.sub,1.7)+(horizontal?t((x1+x2)/2,y1-8,label,20,C.sub,500,'middle'):`<g transform="translate(${x1-9},${(y1+y2)/2}) rotate(-90)">${t(0,0,label,20,C.sub,500,'middle')}</g>`)}
const block=(x,y,lines,size=19,fill=C.sub,spacing=size*1.35)=>lines.map((s,i)=>t(x,y+i*spacing,s,size,fill)).join('')
const heading=(title,sub)=>t(48,55,title,38,C.ink,700)+t(48,90,sub,21,C.sub,400)+l(48,112,1452,112,C.guide,1)
const marker=(id,color)=>`<marker id="${id}" markerWidth="18" markerHeight="14" refX="16" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L17,7 L0,14 Z" fill="${color}"/></marker>`
const wrap=(body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1100" viewBox="0 0 1500 1100"><defs>${marker('wet',C.wet)}${marker('blue',C.blue)}${marker('red',C.red)}${marker('orange',C.orange)}</defs><rect width="1500" height="1100" fill="white"/>${body}</svg>\n`
const n=(x,d=1)=>x.toFixed(d)
function planSheet(r){
 const scale=.205,X=x=>92+(x-12153)*scale,Y=y=>962-(y+4715)*scale
 const pbox=(p,fill,stroke,w=2,d='')=>rect(X(p[0]),Y(p[1]+p[3]),p[2]*scale,p[3]*scale,fill,stroke,w,d)
 const p=(q)=>[X(q[0]),Y(q[1])]
 let b=heading('WET · stepped bay reuse','Conditional geometric reservation • same old southern bay, +0.025744 m² • renewal not admitted')
 b+=t(48,150,'N ↑',24,C.ink,700)+t(798,150,'PORTALS AND ACTUAL LIMITS',25,C.ink,700)
 b+=pbox(r.main,'#f3f5f5',C.ink,3)+pbox(r.nib,'#f3f5f5',C.ink,3)
 b+=pbox(r.room,C.white,'none')+pbox(r.eastStrip,'#e5f2f4','none')+pbox([r.rack[0],r.rack[1],r.rack[2],700],'#e5f2f4','none')
 b+=r.walls.filter(w=>!w.id.includes('header')).map(w=>pbox([w.box[0],w.box[1],w.box[3],w.box[4]],C.wall,C.ink,1.25)).join('')
 b+=pbox(r.active,'#d7e8e8',C.wet,2)+pbox(r.rack,'none',C.wet,3)
 b+=r.tails.slice(0,4).map(q=>{const [a,z]=q.points;return l(...p(a),...p(z),C.wet,q.radius*2*scale)+circ(...p(a),q.radius*scale,C.wet,'none')+circ(...p(z),q.radius*scale,C.wet,'none')}).join('')
 b+=t(X(12380),Y(-2700)-12,'stationary tails',18,C.wet,600)
 b+=r.rows.slice(0,2).map(q=>pbox([q.initial[0],q.initial[1],q.initial[3],q.initial[4]],'none',C.wet,2,'6 5')).join('')
 b+=pbox(r.receiver,'#d8f0ee',C.wet,3)+t(X(r.receiver[0]+r.receiver[2]/2),Y(r.receiver[1]+r.receiver[3]/2)-5,'RECEIVE',18,C.wet,700,'middle')+t(X(r.receiver[0]+r.receiver[2]/2),Y(r.receiver[1]+r.receiver[3]/2)+20,'680 × 690',18,C.wet,500,'middle')
 const north=r.operations[2],cent=o=>[o[0]+o[3]/2,o[1]+o[4]/2]
 const gauge=[cent(north.initial),cent(north.northRest),cent(north.aligned),[cent(north.outside)[0],north.outside[1]+80]].map(p)
 b+=path(gauge,C.orange,5,'10 6','orange')
 const actor=r.actor.path.slice(0,4).map(p);actor.push([X(15210),Y(r.settings.actorY)])
 b+=path(actor,C.blue,6,'','blue')+circ(...p([r.settings.actorX,r.settings.actorY]),350*scale,'none',C.blue,2)
 b+=t(616,Y(r.settings.actorY)-13,'exit east',21,C.blue,700)+t(616,Y(r.settings.actorY)+20,'to canopy →',18,C.blue)
 b+=t(X(12480),Y(-4020)-4,'south actor aisle',18,C.blue,600)
 b+=dim(X(r.main[0]),989,X(r.main[0]+r.main[2]),989,'2340 outer')
 b+=dim(61,Y(r.main[1]),61,Y(r.main[1]+r.main[3]),'2880 main')
 b+=dim(X(r.rack[0]),Y(r.rack[1])-4,X(r.rack[0]+r.rack[2]),Y(r.rack[1])-4,'1130')
 b+=dim(X(r.rack[0])-11,Y(r.rack[1]),X(r.rack[0])-11,Y(r.rack[1]+r.rack[3]),'1787.026')
 b+=l(X(14465),Y(-1774),610,Y(-1774),C.sub,1.5)+t(618,Y(-1774)-7,'122 nib',18,C.sub,600)+t(618,Y(-1774)+15,'28 step',18,C.sub)
 b+=l(X(13420),Y(-1813),600,Y(-2100),C.wet,1.5)+t(608,Y(-2100)-5,'680 clear',18,C.wet,600)+t(608,Y(-2100)+18,'gauge portal',18,C.wet)
 b+=t(618,Y(-3070),'700 clear',19,C.blue,700)
 b+=l(773,166,773,1018,C.guide,1)
 b+=rect(798,177,652,274,'#f8fafb','#cad3db',1)
 b+=t(824,212,'North gauge opening',24,C.wet,700)+block(824,246,['980 raw · 680 clear · independent receiving rest','Projected arch return west 45.513 mm','East return 503.513 mm; geometry only'],20)
 b+=t(824,349,'East actor opening',24,C.blue,700)+block(824,383,['1000 raw · 700 clear · 2325 head','Tail clearance after setting 15.949 mm','No matched portal kit, thrust or foundation'],20)
 b+=t(798,488,'Section / opening head (comparison)',24,C.ink,700)
 const Z=z=>900-z*.118, sx=x=>920+x*.36,centre=1200
 // Actual actor arch cross section: transformed finite radial projection; vertical exaggerated only relative to horizontal.
 const a=r.portal.eastActor, ext=(a.ring[1]-a.raw[1]),R=a.radiusMm,cr=a.springMm-(R-a.riseMm)
 const xx=x=>centre+x*.36
 const arc=(radius)=>Array.from({length:45},(_,i)=>{const angle=Math.asin(500/R)*(1-2*i/44);return [xx(radius*Math.sin(angle)),Z(cr+radius*Math.cos(angle))]})
 b+=path(arc(R),C.ink,2)+path(arc(R+a.radialMm),C.ink,2)+l(...arc(R)[0],...arc(R+a.radialMm)[0],C.ink,2)+l(...arc(R).at(-1),...arc(R+a.radialMm).at(-1),C.ink,2)
 b+=rect(xx(-350),Z(r.portal.head),700*.36,r.portal.head*.118,'#e5f2f4',C.blue,2)
 b+=rect(xx(-500),Z(a.springMm),150*.36,a.springMm*.118,C.wall,C.ink,1)+rect(xx(350),Z(a.springMm),150*.36,a.springMm*.118,C.wall,C.ink,1)
 b+=rect(xx(-500),Z(r.portal.head+100),1000*.36,100*.118,C.wall,C.ink,1)
 b+=l(990,Z(r.portal.roof),1410,Z(r.portal.roof),C.ink,4)+l(990,Z(0),1410,Z(0),C.ink,3)
 b+=dim(955,Z(0),955,Z(r.portal.head),'2325 head')
 b+=dim(xx(-350),925,xx(350),925,'700 clear')
 b+=t(808,513,'3170 roof datum comparator',18,C.sub)
 b+=t(808,955,'Head reserve after setting + target = 0 mm',19,C.red,700)+t(808,985,'Ring crown 3065; roof gap 105; header to spring 125',18,C.sub)+t(808,1015,'Section axes unequal for legibility; dimensions govern.',17,C.sub)
 b+=l(48,1040,1452,1040,C.guide,1)+t(48,1070,'Geometric only. Existing pressure, isolation, frost, structural support, actual grade and drainage held.',21,C.red,700)
 return wrap(b)
}
function stageSheet(r,alt){
 let b=heading('WET · four-duty renewal and end access','Same stepped bay • lower / no-lift comparison • stationary tails remain unless independently retired')
 const headingRow=(x,y,s)=>t(x,y,s,22,C.ink,700)
 b+=headingRow(48,154,'RELEASE ORDER AND GOVERNING SECTION')
 const xx=x=>100+(x-12153)*.28,zz=z=>606-z*.145
 const q=r.operations[0],v=r.operations[2],south=r.rows[0],north=r.rows[1]
 // Cross section through a row at fixed X, actual Y–Z motion drawn to one scale in each axis.
 const yy=y=>90+(y+4500)*.28,zz2=z=>608-z*.145
 const secRect=(v,fill,stroke,d='')=>rect(yy(v[1]),zz2(v[2]+v[5]),v[4]*.28,v[5]*.145,fill,stroke,2,d)
 b+=l(75,zz2(0),758,zz2(0),C.ink,3)+l(75,zz2(2325),758,zz2(2325),C.ink,2,'7 5')+t(80,zz2(2325)-8,'2325 opening head',17,C.sub)
 b+=l(yy(-1913),zz2(0),yy(-1913),zz2(2325),C.guide,2,'8 7')+t(yy(-1913)-10,642,'north gauge',18,C.wet,600,'end')
 // Source tail rows (stationary fixed points in Y/Z); circles are projected radius in the scaled Y/Z axes.
 for(const duty of r.rows){const [x,y,z]=duty.axis;b+=`<ellipse cx="${yy(y)}" cy="${zz2(z)}" rx="${52.0257*.28}" ry="${52.0257*.145}" fill="${C.wet}" stroke="${C.ink}" stroke-width="1.4"/>`}
 b+=secRect(q.initial,'#e3f3f2',C.wet)+secRect(q.firstCapture,'#cae9e7',C.wet,'5 4')
 const yc=yy(q.initial[1]+q.initial[4]/2);b+=l(yc,zz2(q.initial[2]+360),yc,zz2(q.firstCapture[2]+360),C.wet,4,'','wet')
 b+=secRect(v.initial,'#f7e5c8',C.orange)+secRect(v.northRest,'#f7e5c8',C.orange,'5 4')
 const yyv=yy(v.initial[1]+v.initial[4]/2), yyn=yy(v.northRest[1]+v.northRest[4]/2), zv=zz2(v.initial[2]+360)
 b+=l(yyv,zv,yyn,zv,C.orange,4,'8 5','orange')
 b+=secRect(v.lowered,'#f7e5c8',C.orange,'5 4')+l(yyn,zv,yyn,zz2(v.lowered[2]+360),C.orange,4,'8 5','orange')
 b+=t(95,663,'1 + 2  DHW drop first',20,C.wet,700)+t(95,690,'3 + 4  Heating moves north, then lowers',20,C.orange,700)
 b+=t(95,725,'Rest base Z25 → 15 mm adverse floor reserve',18,C.sub)+t(95,751,'Upper earlier-tail conflict −52.026 mm (last duty)',18,C.red,700)
 b+=t(95,780,'No-lift path is a gauge comparison, not a fitted joint.',18,C.sub)
 b+=l(835,137,835,1030,C.guide,1)
 b+=headingRow(865,154,'MINIMUM RESERVE / ALL STAGES')
 b+=t(865,188,'Duty',18,C.sub,700)+t(1185,188,'Retain tails',18,C.sub,700,'middle')+t(1420,188,'+10 / retire*',18,C.sub,700,'end')
 r.operations.forEach((o,i)=>{const y=227+i*47;b+=l(864,y+15,1440,y+15,C.guide,1)+t(865,y,o.id,21,C.ink)+t(1185,y,n(o.minimumMm,3),20,C.red,700,'middle')+t(1420,y,n(alt.removedTailsSensitivity[i].minimumMm,3),20,C.wet,700,'end')})
 b+=block(865,431,['* +10 mm upper axis and assumed removal of earlier','tails are geometry sensitivity only; require real work.'],18,C.sub)
 b+=headingRow(865,515,'ACTUAL END-RELEASE REACH')
 b+=t(865,549,'Source shoulder 1450 · reach limit 600 mm',18,C.sub)
 b+=t(865,583,'Duty',18,C.sub,700)+t(1238,583,'West joint',18,C.sub,700,'end')+t(1420,583,'East joint',18,C.sub,700,'end')
 r.rows.forEach((o,i)=>{const y=622+i*45,rr=r.reachRows.filter(q=>q.id.startsWith(o.id+'/'));b+=l(864,y+13,1440,y+13,C.guide,1)+t(865,y,o.id,20)+t(1238,y,n(rr[0].reserveMm),20,C.red,700,'end')+t(1420,y,n(rr[1].reserveMm),20,C.red,700,'end')})
 b+=t(865,830,'820 mm lift rejected, even to nearest box face:',19,C.ink,700)+t(865,860,`south ${n(r.upperLift.reach[0].bestReachReserveMm)} / north ${n(r.upperLift.reach[1].bestReachReserveMm)} mm reach reserve`,20,C.red,700)
 b+=block(865,902,['Actual grip, tooling, independent drive, tail retention,','pressure isolation and continued heat duty unproved.'],18,C.sub)
 b+=rect(48,814,760,201,'#f8fafb','#cad3db',1)+t(72,850,'REQUIRED SUPPORT HANDOFF',22,C.ink,700)+block(72,886,['Isolate / drain → restrain both stationary tails → capture moving body.','Receive on a separate rated rest before releasing transport support.','Only then prove earlier tails separately removed and reinstated.','No released body, assumed support, or pressure joint exemption.'],18,C.sub,29)
 b+=l(48,1040,1452,1040,C.guide,1)+t(48,1070,'All four duties retained in source; physical operation remains held. Section axes unequal; dimensions govern.',20,C.red,700)
 return wrap(b)
}
export function drawReuseWetCell(r,alt=compareReuseWetCell({},{upperAxisRaise:10})){return {'wet-reuse-cell.svg':planSheet(r),'wet-reuse-cell-stages.svg':stageSheet(r,alt)}}
if(process.argv[1]===fileURLToPath(import.meta.url)){for(const [name,svg] of Object.entries(drawReuseWetCell(compareReuseWetCell())))writeFileSync(new URL(name,import.meta.url),svg)}
