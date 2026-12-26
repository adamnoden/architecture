import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readUpperReverseSource,compileUpperReverse} from './court-east-upper-reverse.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const f=(n,d=1)=>Number(n.toFixed(d))
export function drawUpperReverse(source,candidate){
 const r=compileUpperReverse(source,candidate),c=r.checks.capture,a=r.checks.assembly
 if(!c.positiveBothSignsGeometry||!a.localVerticalModuleDropConditional)throw Error('Section refuses failed upper geometry')
 const q=[],push=s=>q.push(s),text=(x,y,s,opts='')=>push(`<text x="${x}" y="${y}" ${opts}>${esc(s)}</text>`)
 const line=(x,y,X,Y,cl='line',opts='')=>push(`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" class="${cl}" ${opts}/>`)
 const R=(x,y,w,h,cl)=>push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cl}"/>`)
 const leader=(x,y,X,Y,s)=>{line(x,y,X,Y,'leader');text(X+4,Y-4,s,'class="small"')}
 const dimH=(x,X,y,y1,Y1,label)=>{line(x,y1,x,y+5,'extension');line(X,Y1,X,y+5,'extension');line(x,y,X,y,'dimension');text((x+X)/2,y-6,label,'class="dimtext" text-anchor="middle"')}
 const dimV=(x,y,Y,x1,X1,label)=>{line(x1,y,x-5,y,'extension');line(X1,Y,x-5,Y,'extension');line(x,y,x,Y,'dimension');text(x+6,(y+Y)/2,label,'class="dimtext" dominant-baseline="middle"')}
 const frame=(x,y,w,h,title)=>{R(x,y,w,h,'frame');text(x+16,y+26,title,'class="panel"')}
 push(`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188"><defs><pattern id="concrete" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 14L14 0M-3 3L3 -3M11 17L17 11" stroke="#c3c8ca" stroke-width="1"/></pattern><pattern id="wall" width="18" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H18M0 6H18M4 0V6M13 6V12" stroke="#bab2a3" stroke-width="0.7"/></pattern><marker id="tick" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M1 7L7 1" stroke="#333" fill="none"/></marker><marker id="arrow" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#166e60"/></marker></defs><style>
 svg{background:white;font-family:Arial,sans-serif;color:#1f2d33}text{font-size:16px;fill:#18272c}.head{font-size:30px;font-weight:700}.sub{font-size:16px}.panel{font-size:19px;font-weight:700}.small{font-size:14px}.dimtext{font-size:14px;paint-order:stroke;stroke:white;stroke-width:5px;stroke-linejoin:round}.frame{fill:white;stroke:#a5aeb2;stroke-width:1}.concrete{fill:url(#concrete);stroke:#4c565a;stroke-width:1.5}.wall{fill:url(#wall);stroke:#796f5b;stroke-width:1.5}.steel{fill:#a2bcc7;stroke:#254a59;stroke-width:1.5}.receiver{fill:#456b7c;stroke:#1f3c49;stroke-width:1.5}.collector{fill:#dfe5e7;stroke:#334b53;stroke-width:1.5}.weld{fill:#c3864b;stroke:#794a24;stroke-width:1}.cut{fill:white;stroke:#4d6a75;stroke-width:1.2;stroke-dasharray:7 4}.outline{fill:none;stroke:#273e48;stroke-width:1.5}.envelope{fill:none;stroke:#b06b34;stroke-width:1.5;stroke-dasharray:7 4}.axis{stroke:#647079;stroke-width:1;stroke-dasharray:11 5 2 5}.line{stroke:#263d46;stroke-width:1.3}.leader,.extension{stroke:#566166;stroke-width:1}.dimension{stroke:#333;stroke-width:1;marker-start:url(#tick);marker-end:url(#tick)}.contact{stroke:#166e60;stroke-width:4}.action{stroke:#166e60;stroke-width:2.5;marker-end:url(#arrow)}.note{font-size:15px}.warning{font-size:15px;fill:#8a481f;font-weight:700}</style>`)
 R(0,0,1680,1188,'frame')
 text(40,46,'Court east · keyed receiver / reversible upper capture','class="head"')
 text(40,74,'Native /10 FFL datum · selected comparative detail · mm · no weld, steel/tie, precast or foundation resistance accepted','class="sub"')
 line(40,90,1640,90)

 // Main section at tie Y, with P1 through opening and cut; same gravity seats.
 frame(40,110,1010,545,'A  Section X–Z · Y'+source.axis[1]+' · 1:4.4')
 const k=.90,X=x=>78+(x-7400)*k,Z=z=>550-(z-3370)*k
 const sbox=(b,cl)=>R(X(b[0]),Z(b[5]),(b[3]-b[0])*k,(b[5]-b[2])*k,cl)
 const p=source.portal,arm=source.arm,tr=source.trough,op=source.opening,host=source.host.rect
 sbox([p.end.wallCoreXMm[0],0,3370,p.end.wallCoreXMm[1],0,p.steelBottomZMm],'wall')
 sbox([p.end.padXYXYMm[0],0,3370,p.end.padXYXYMm[2],0,p.end.padTopZMm],'concrete')
 sbox([7400,0,p.steelBottomZMm,p.end.steelContactXYXYMm[2],0,p.steelTopZMm],'steel')
 const troughZ=source.plankZ[1]-tr.depthMm
 sbox([host[0],0,source.plankZ[0],op[0],0,troughZ],'concrete')
 sbox([op[2],0,source.plankZ[0],8330,0,source.plankZ[1]],'concrete')
 sbox(source.diaphragm,'steel')
 sbox(arm,'steel');sbox(c.topFlange,'receiver');sbox(c.body,'receiver');sbox(c.undersideCollar,'receiver')
 sbox([source.axis[0]-source.upper.rodDiameter/2,0,3370,source.axis[0]+source.upper.rodDiameter/2,0,c.rodTopZMm],'receiver')
 sbox(source.bridge,'collector')
 source.seatBoxes.filter(s=>['west','east'].includes(s.id)).forEach(s=>sbox(s.box,'collector'))
 line(X(source.axis[0]),Z(3370),X(source.axis[0]),Z(3820),'axis')
 leader(X(7670),Z(3790),470,153,'40 joined collector, underside Z3750')
 leader(X(7460),Z(3560),X(7420),Z(3516),'UC 203×203×60')
 leader(X(7630),Z(3550),X(7500),Z(3475),'20 diaphragm')
 leader(X(7910),Z(3678),X(7950),Z(3708),'20 arm · separate gravity route')
 leader(X(8040),Z(3500),X(8040),Z(3438),'solid P1 200')
 leader(X(7880),Z(3410),X(7945),Z(3386),'Ø20 retained dry rod')
 dimH(X(op[0]),X(op[2]),Z(3415),Z(3468),Z(3468),'110 opening')
 dimH(X(host[0]),X(host[0]+100),Z(3335),Z(3460),Z(3460),'100 seat (75 after loss)')
 dimH(X(source.seatBoxes[0].box[0]),X(source.seatBoxes[0].box[3]),Z(3730),Z(3750),Z(3750),'80')
 dimV(X(8240),Z(source.plankZ[1]),Z(source.plankZ[0]),X(8330),X(8330),'200')
 dimV(X(7710),Z(3670),Z(troughZ),X(7686.25),X(7686.25),'75')
 text(65,626,`P1 wall seats: 100 nominal / 75 after loss each. Arm–trough: +${f(a.afterPairedSetoutMm)} paired; ${f(a.afterIndependentOpposing20Mm)} independent.`,'class="small"')

 // Plan at upper capture: geometry cut; conservative yaw/fit envelope dashed.
 frame(1070,110,570,545,'B  Local plan · 1:1.29')
 const j=3.1,Px=x=>1115+(x-(source.axis[0]-66))*j,Py=y=>183+(source.axis[1]+60-y)*j
 const plan=(v,cl)=>R(Px(v[0]),Py(v[3]),(v[2]-v[0])*j,(v[3]-v[1])*j,cl)
 plan(op,'cut')
 plan([source.axis[0]-66,arm[1],arm[3],arm[4]],'steel')
 plan(c.topFlange.filter((_,i)=>i!==2&&i!==5),'receiver')
 plan(c.cut,'cut')
 plan(c.neck,'receiver')
 plan(c.fullCapturedStockPlan,'envelope')
 line(Px(source.axis[0]),Py(source.axis[1]+60),Px(source.axis[0]),Py(source.axis[1]-60),'axis')
 line(Px(source.axis[0]-66),Py(source.axis[1]),Px(source.axis[0]+66),Py(source.axis[1]),'axis')
 dimH(Px(op[0]),Px(op[2]),170,Py(op[3]),Py(op[3]),'110 formed opening')
 dimH(Px(c.cut[0]),Px(c.cut[2]),Py(op[1])+20,Py(c.cut[1]),Py(c.cut[1]),'34 square key hole')
 dimH(Px(c.topFlange[0]),Px(c.topFlange[3]),Py(op[1])+44,Py(c.topFlange[1]),Py(c.topFlange[1]),'56 upper and lower')
 dimV(1555,Py(arm[4]),Py(arm[1]),Px(arm[3]),Px(arm[3]),'80 arm')
 text(Px(source.axis[0]),Py(source.axis[1])+5,'32','class="small" text-anchor="middle" style="fill:white"')
 text(1090,611,`Rotated worst envelope: ${f(c.yawAndShopClockingCollarHalfSpanMm*2,2)} square bound; after opposing 20: ${f(c.apertureAfterOpposingSettingMm,2)}.`,'class="small"')
 text(1090,635,`Key yaw ≤${f(c.maximumKeyYawDeg,2)}°; collar clocking gauge ±${candidate.collar.clockingToleranceDeg}°.`,'class="small"')
 // Same geometric section in two contact states along Y through the body.
 const detail=(x0,title,move,active)=>{
  frame(x0,675,500,445,title)
  const k=3.25,Y=y=>x0+231+(y-source.axis[1])*k,V=z=>1038-(z-3602)*k,axis=source.axis[1]
  const shape=(y1,z1,y2,z2,cl)=>R(Y(y1),V(z2),(y2-y1)*k,(z2-z1)*k,cl)
  const u=source.upper,ci=candidate.collar,armLow=arm[2],armHigh=arm[5],half=u.holeSquare/2
  shape(axis-40,armLow,axis-half,armHigh,'steel');shape(axis+half,armLow,axis+40,armHigh,'steel')
  shape(axis-u.bodySquare/2,c.mouthZMm+move,axis+u.bodySquare/2,armHigh+move,'receiver')
  shape(axis-u.flangeSquare/2,armHigh+move,axis+u.flangeSquare/2,armHigh+u.flangeDepth+move,'receiver')
  const zz=c.undersideCollar[2]+move,ZZ=c.undersideCollar[5]+move
  shape(axis-ci.squareMm/2,zz,axis-ci.holeSquareMm/2,ZZ,'receiver')
  shape(axis+ci.holeSquareMm/2,zz,axis+ci.squareMm/2,ZZ,'receiver')
  // Actual recessed groove side sections, no invented effective throat.
  for(const side of [-1,1]){
   const face=axis+side*u.bodySquare/2,outer=axis+side*ci.grooveMouthSquareMm/2,root=axis+side*ci.holeSquareMm/2
   push(`<path d="M${Y(face)} ${V(zz)} L${Y(outer)} ${V(zz)} L${Y(root)} ${V(zz+ci.grooveDepthMm)} L${Y(face)} ${V(zz+ci.grooveDepthMm)} Z" class="weld"/>`)
  }
  shape(axis-u.rodDiameter/2,c.mouthZMm+move,axis+u.rodDiameter/2,c.boreRoofZMm+move,'cut')
  shape(axis-u.rodDiameter/2,3602,axis+u.rodDiameter/2,c.rodTopZMm+move,'steel')
  line(Y(axis),V(3602),Y(axis),V(3700),'axis')
  const activeZ=active==='top'?armHigh:armLow,
   outer=active==='top'?u.flangeSquare/2:ci.squareMm/2
  line(Y(axis-outer),V(activeZ),Y(axis-half),V(activeZ),'contact')
  line(Y(axis+half),V(activeZ),Y(axis+outer),V(activeZ),'contact')
  const actionX=Y(axis)+2
  line(actionX,V(3613),actionX,V(active==='top'?3603:3629),'action')
  dimH(Y(axis-u.flangeSquare/2),Y(axis+u.flangeSquare/2),V(3695),V(3687.6+move),V(3687.6+move),'56')
  dimV(Y(axis+49),V(armHigh),V(armLow),Y(axis+40),Y(axis+40),'20')
  dimV(Y(axis-44),V(armHigh+8+move),V(armHigh+move),Y(axis-28),Y(axis-28),'8')
  leader(Y(axis+27),V(ZZ),Y(axis+34),V(ZZ-13),`${ci.depthMm} collar`)
  leader(Y(axis-18),V(zz+2),Y(axis-65),V(zz-14),'groove')
  leader(Y(axis+12),V(c.boreRoofZMm+move),Y(axis+27),V(c.boreRoofZMm+move-16),'bore roof')
  dimV(Y(axis+40),V(c.rodTopZMm+move),V(c.mouthZMm+move),Y(axis+10),Y(axis+10),'30')
  text(x0+16,1080,active==='top'?'Top flange bears; collar open by actual take-up.':'Collar bears; top flange opens by actual take-up.','class="small"')
  text(x0+16,1102,`Take-up ${c.gapRangeMm.join('–')} mm; drawn nominal ${ci.axialGapMm} mm.`,'class="small"')
 }
 detail(40,'C  T > 0 · tension seated · 1:1.23',0,'top')
 detail(550,'D  T < 0 · thrust seated · 1:1.23',candidate.collar.axialGapMm,'bottom')
 frame(1070,675,570,445,'E  Detail limits / sequence')
 const notes=[
  `56 × 56 × ${candidate.collar.depthMm} underside collar; 34 sleeve hole; 32 key.`,
  `42 groove mouth × 4 deep; shop seam, machine bore afterward.`,
  `Bottom groove to bored roof ≥ ${f(c.collarAndGrooveToBoreRoofWorstMarginMm,2)} after stack.`,
  `Both nominal direct faces: ${f(c.nominalBottomBearingMm2)} mm²; yaw lower bound ${f(c.minimumBottomBearingBoundMm2)}.`,
  `Collector clearance: ${f(c.collectorReserveAfter50AndMaximumReverseTravelMm)} after 50 + reverse + tolerance.`,
  'P1 first on its distinct wall bearings; lower complete',
  'UC + arm vertically only after paired set-out gauge.',
  'Hold flange seated from above; insert rod from below',
  'before collector / dry shaft close-out.',
  'No verified opposite-end erection or thread-axis alignment.',
  'Long Ø20 rod compression, weld/stock, restraint and P1',
  'trimmer/reduced bearing all remain unqualified.'
 ]
 notes.forEach((t,i)=>text(1090,730+i*27,t,i>=9?'class="warning"':'class="note"'))
 line(40,1140,1640,1140)
 text(40,1165,`Source: court-east-upper-reverse-inputs + exact native/10, retained P1, joined base and cage. Revision ${r.revision.slice(0,12)}. Comparative geometry only.`,'class="small"')
 push('</svg>')
 return q.join('\n')+'\n'
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const s=drawUpperReverse(readUpperReverseSource(),read('court-east-upper-reverse-inputs.json')),out=new URL('court-east-upper-reverse-section.svg',import.meta.url)
 if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==s)throw Error('Stale upper reversible section')}
 else if(process.argv.includes('--write'))writeFileSync(out,s)
 else process.stdout.write(s)
}
