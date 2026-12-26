/** G122 dimensioned A1 comparison sheet; no physical acceptance. */
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {readCollectorSource,compareCollector} from './court-east-collector.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const L=read('court-east-collector-loaded-replay.json'),P=read('court-east-pin-loaded-replay.json'),I=read('court-east-loaded-interface-replay.json'),N=read('court-east-loaded-native-replay.json'),R=read('court-east-rail-renewal-replay.json'),F=read('court-east-positive-pin-first-replay.json').independent
const S=readCollectorSource(),C=compareCollector(S,L.collectorChoice),pin=P.comparisons.find(p=>p.choice.id==='21-inward-cheeks-compact'),old=P.comparisons.find(p=>p.choice.id==='retained-16')
assert(pin&&old&&pin.geometry.transportUnchanged&&!L.physicalAcceptance&&!I.actualPhysicalApproval&&!P.physicalRenewalAccepted&&!N.structuralAcceptance,'Missing held source geometry')
assert.deepEqual(I.choice,L.collectorChoice,'Collector/material choice diverged')
const A=[],ink='#25383d',grey='#617176',steel='#32677d',light='#a8c3cf',stone='#e6e3da',red='#a33c2d',pale='#edd5cc',white='#fff'
const n=x=>Number(x.toFixed(3)),esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;')
const el=(tag,a,t='')=>A.push('<'+tag+' '+Object.entries(a).map(([k,v])=>k+'="'+esc(v)+'"').join(' ')+(t?'>'+esc(t)+'</'+tag+'>':'/>'))
const line=(x,y,X,Y,c=ink,w=.35,d='')=>el('line',{x1:n(x),y1:n(y),x2:n(X),y2:n(Y),stroke:c,'stroke-width':w,'stroke-dasharray':d})
const rect=(x,y,w,h,f='none',c=ink,sw=.35,d='')=>{assert(w>=0&&h>=0);el('rect',{x:n(x),y:n(y),width:n(w),height:n(h),fill:f,stroke:c,'stroke-width':sw,'stroke-dasharray':d})}
const poly=(p,f,c=ink,w=.35,d='')=>el('polygon',{points:p.map(q=>q.map(n).join(',')).join(' '),fill:f,stroke:c,'stroke-width':w,'stroke-dasharray':d})
const path=(p,c=ink,w=.35,d='')=>el('polyline',{points:p.map(q=>q.map(n).join(',')).join(' '),fill:'none',stroke:c,'stroke-width':w,'stroke-dasharray':d})
const circle=(x,y,r,f,c=ink,w=.35,d='')=>el('circle',{cx:n(x),cy:n(y),r:n(r),fill:f,stroke:c,'stroke-width':w,'stroke-dasharray':d})
const txt=(x,y,t,size=3.3,c=ink,b=false,anchor='start')=>el('text',{x:n(x),y:n(y),'font-size':size,fill:c,'font-weight':b?'600':'400','text-anchor':anchor},t)
const notes=(x,y,rows,size=3.2,c=grey,g=4.8)=>rows.forEach((t,i)=>txt(x,y+i*g,t,size,c))
const dh=(x,X,y,t)=>{line(x,y,X,y,grey,.25);for(const v of [x,X])line(v-1.1,y+1.1,v+1.1,y-1.1,grey,.25);txt((x+X)/2,y-1.4,t,2.8,grey,false,'middle')}
const dv=(x,y,Y,t)=>{line(x,y,x,Y,grey,.25);for(const v of [y,Y])line(x-1.1,v+1.1,x+1.1,v-1.1,grey,.25);el('text',{x:n(x+2.7),y:n((y+Y)/2),transform:'rotate(-90 '+n(x+2.7)+' '+n((y+Y)/2)+')','font-size':2.8,fill:grey,'text-anchor':'middle'},t)}
const arrow=(x,y,X,Y,c=steel)=>{line(x,y,X,Y,c,.6);const t=Math.atan2(Y-y,X-x);poly([[X,Y],[X-2.3*Math.cos(t-.45),Y-2.3*Math.sin(t-.45)],[X-2.3*Math.cos(t+.45),Y-2.3*Math.sin(t+.45)]],c,c)}
const head=(x,y,t,sub)=>{txt(x,y,t,4.25,ink,true);txt(x,y+5.5,sub,3.0,grey)}
const plan=(b,X,Y,f,c=ink,d='')=>rect(X(b[0]),Y(b[3]),X(b[2])-X(b[0]),Y(b[1])-Y(b[3]),f,c,.35,d)
const yz=(b,Y,Z,f,c=ink,d='')=>rect(Y(b[1]),Z(b[5]),Y(b[4])-Y(b[1]),Z(b[2])-Z(b[5]),f,c,.35,d)
const xz=(b,X,Z,f,c=ink,d='')=>rect(X(b[0]),Z(b[5]),X(b[3])-X(b[0]),Z(b[2])-Z(b[5]),f,c,.35,d)
const bp=b=>[b[0],b[1],b[3],b[4]]
const ce=C.masts.find(v=>v.id==='portal-court/east'),ge=C.masts.find(v=>v.id==='portal-garden/east'),ld=L.cases.flatMap(v=>v.masts),sway=Math.max(...ld.map(v=>Math.abs(v.screen.free.topYmm))),bow=Math.max(...ld.map(v=>Math.abs(v.screen.pointGuide.maxInterior.yMm)))
rect(0,0,841,594,white,'none')
txt(10,12,'OVID’S HOUSE  /  STRUCTURE',5.2,ink,true);txt(10,22,'COURT–EAST  ·  LOADED POSITIVE BEARING & RENEWAL',7,ink,true)
txt(831,12,'G122  /  GEOMETRIC + ELASTIC COMPARISONS',4.5,red,true,'end');txt(831,21,'A1 landscape · mm / kN / kNm · NOT A CONSTRUCTION ISSUE',3.6,grey,false,'end')
line(10,27,831,27,ink,.65);line(266,31,266,560,grey,.3);line(545,31,545,286,grey,.3);line(270,290,831,290,ink,.5);line(450,294,450,560,grey,.3);line(644,294,644,560,grey,.3)
head(10,37,'A  EAST LOAD PATH  /  LONGITUDINAL SECTION','1:20 · CE/GE mast section; rail-3 at X7184 projected')
{
 const Y=y=>24+(y-7700)/20,Z=z=>532-(z+750)/20,roof=S.roof
 const profile=y=>{const d=Math.min(7184,y,roof.shell-7184,roof.shell-y);return roof.eaves+Math.min(d,roof.courtInset-d)*Math.tan(roof.pitchDeg*Math.PI/180)}
 const ys=[roof.shell-roof.courtInset,8082.5,9875,11667.5,12000]
 poly([...ys.map(y=>[Y(y),Z(profile(y))]),...ys.slice().reverse().map(y=>[Y(y),Z(profile(y)-roof.buildDepth)])],stone)
 for(const id of ['rail-3/raised','rail-3/lower','rail-3/web','rail-3/end-1','rail-3/end-2','portal-court/east/header','portal-garden/east/header']){const v=C.roof.members.find(v=>v.id===id);yz(v.box,Y,Z,v.kind==='longitudinal-web'?light:steel,steel)}
 const wall=read('../../had/studies/open-north-loggia.json').groundWalls.find(w=>w.id==='loggia-east-weather');rect(Y(wall.a[1]),Z(3260),Y(wall.b[1])-Y(wall.a[1]),Z(0)-Z(3260),stone,grey,.25)
 for(const m of [ce,ge]){
   yz(m.base,Y,Z,light,steel);yz(m.mast,Y,Z,steel,steel)
   const l=L.lowerGeometry.find(v=>v.id===m.id), native=N.seats.find(v=>v.id===m.id)
   rect(Y(l.pad[1]),Z(l.padZ[1]),Y(l.pad[3])-Y(l.pad[1]),Z(l.padZ[0])-Z(l.padZ[1]),stone)
   rect(Y(l.steelContact[1]),Z(S.native.geometry.steelZ[1]),Y(l.steelContact[3])-Y(l.steelContact[1]),Z(S.native.geometry.steelZ[0])-Z(S.native.geometry.steelZ[1]),light,steel)
   rect(Y(l.capRect[1]),Z(l.capZ[1]),Y(l.capRect[3])-Y(l.capRect[1]),Z(l.capZ[0])-Z(l.capZ[1]),stone)
   for(const r of l.rows)line(Y(r.Y),Z(l.capZ[1]),Y(r.Y),Z(S.native.geometry.steelZ[0]),red,.6,'2 1.5')
   arrow(Y(m.atXY[1]),Z(3500),Y(m.atXY[1]),Z(3300),steel);txt(Y(m.atXY[1]),Z(3000),n(native.GKn)+' G (native cut)',3,ink,false,'middle')
   txt(Y(m.atXY[1]),Z(-250),l.capId+' cap envelope',2.9,grey,false,'middle')
   for(const row of L.cases){
    const v=row.masts.find(v=>v.id===m.id),h=row.header.find(v=>v.id===m.id).root,E=L.section.steelEMpa,J=L.section.IstrongMm4,l=v.freeLengthMm
    const pts=Array.from({length:49},(_,j)=>{const z=l*j/48,d=h.FyKn*1000*z*z*(3*l-z)/(6*E*J)-h.MxAtMastTopKnm*1e6*z*z/(2*E*J);return [Y(m.atXY[1]+d),Z(m.mast[2]+z)]})
    assert(Math.abs((pts.at(-1)[0]-Y(m.atXY[1]))*20-v.screen.free.topYmm)<1e-5);path(pts,red,.6,'2.3 1')
   }
   const x=Y(m.atXY[1]),g=L.cases[0].masts.find(v=>v.id===m.id).twoIndependentRows;for(const z of g.rowZMm){const gy=Z(z);circle(x,gy,2.4,'none',red,.55,'1.2 1');arrow(x-12,gy,x-3,gy,red);arrow(x+12,gy,x+3,gy,red)}
 }
 for(const [z,t] of [[0,'±0 ground FFL'],[3100,'+3100 finished ceiling'],[3800,'+3800 first FFL'],[6550,'+6550 flat ceiling'],[6620,'+6620 protected top']]){line(Y(7700),Z(z),Y(12000),Z(z),grey,.35,z===6620?'1.5 1':'');if(z>=6500){const lx=Y(9450),ly=z===6620?Z(z)+10:Z(z)+12;path([[lx-2,ly-1],[lx-5,Z(z)],[lx-15,Z(z)]],grey,.25);txt(lx,ly,t,2.5,grey)}else txt(Y(7700)-1.5,Z(z)-1.2,t,2.5,grey)}
 dv(242,Z(6840),Z(3790),'3050 free length');dv(251,Z(3100),Z(0),'3100 ground clear');dh(Y(ce.atXY[1]),Y(ge.atXY[1]),550,'3585 stations')
 txt(139,185,'MISSING INDEPENDENT HEAD RESTRAINT',3.6,red,true,'middle');notes(68,193,['+130 rails / 220 chord pitch','44 × 90 × 6 mast trial','free ±'+n(sway)+' at unit pressure','infinite translation guide, bow '+n(bow),'both exceed 3 mm envelope','Guide levels +6680 / +6840: absent.'],3.3,red,4.8)
 notes(73,365,['Two anchor rows 130 c/c (red dashed).','Not installed: bare rod is NOT a shear spine.','P30 cap geometry only, no reused reaction.','Dry X7880 and P37 stay separate.'],3.15,red,4.7)
 txt(11,559,'Red curves: actual-scale fixed-base/free-head comparison, not measured sway.',3.0,red)
}
head(272,37,'B  TRANSVERSE HEADERS  /  ROOF STEEL PLAN','1:20 overall · 1:7 local cross-section · no independent mast fixity')
{
 const X=x=>278+(x-4300)/20,Y=y=>236-(y-7900)/20
 for(const v of C.roof.members.filter(v=>v.kind==='header'||v.kind==='retained-raised-rail'))plan(bp(v.box),X,Y,light,steel)
 for(const h of L.header)for(const p of h.plates)plan(bp(p),X,Y,steel,steel)
 for(const m of C.masts){plan(bp(m.mast),X,Y,steel,ink);circle(X(m.atXY[0]),Y(m.atXY[1]),1.3,white,ink)}
 line(X(4300),Y(I.material.planeY),X(7700),Y(I.material.planeY),red,.5,'2 1.5');txt(356,Y(I.material.planeY)-1.8,'MAT q550 / Y11450',2.9,red,false,'middle')
 dh(X(4584),X(4816),248,'232');dh(X(7184),X(7416),248,'232');dv(461,Y(11667.5),Y(8082.5),'3585');txt(355,47,'N ↑',3.8,grey,true)
 txt(355,255,'4 rails · 60 × 120 RHS · lower 60 × 40 + web12',3.2,steel,false,'middle')
 const h=L.header.find(v=>v.id==='portal-court/west'),TX=x=>469+(x-4370)/7,TZ=z=>109-(z-6830)/7
 xz(h.box,TX,TZ,light,steel);for(const b of h.plates)xz(b,TX,TZ,steel,steel)
 const m=C.masts.find(v=>v.id==='portal-court/west');xz([m.mast[0],0,6780,m.mast[3],0,m.mast[5]],TX,TZ,steel,steel)
 dh(TX(h.box[0]),TX(h.box[3]),116,n(h.box[3]-h.box[0]));dv(540,TZ(h.box[5]),TZ(h.box[2]),'120');txt(466,78,'CW HEAD  /  1:7',3.3,ink,true)
 const d=Math.max(...L.cases.flatMap(v=>v.header.flatMap(h=>h.points.map(p=>p.headerMaxFaceYmm))))
 notes(467,125,['120 × 120 × 8 fabricated box','four 12 × 104 × 104 diaphragms','7 edge / 22 separation','rail neck = 60','rigid-root face motion ≤'+n(d),'last-wall weld/inspection held'],2.85,grey,4.3)
 txt(467,161,'No invented fixity',3.5,red,true);notes(467,167,['Ideal single guide fails.','Independent guides at +6680 / +6840','160 pitch; 50 kN/mm each trial.','Support stock/path NOT present.'],3.0,red,4.6)
}
head(551,37,'C  RETAINED PIN  /  REMOVABLE SHOE','1:4 · Y–Z at X7950; flanking stock projected dashed')
{
 const Y=y=>557+(y-7000)/4,Z=z=>53+(-450-z)/4,g=pin.geometry.pin,k=pin.compiledCandidate
 const draw=(b,f,c=ink,d='')=>yz(b,Y,Z,f,c,d)
 rect(Y(7000),Z(-450),Y(7500)-Y(7000),Z(R.head.girderZ[0])-Z(-450),stone,grey)
 txt(560,63,'Existing shifted girder',3.3,ink,true);txt(560,68,'local projection (cropped)',3,grey)
 draw(R.head.plateBox,light,steel)
 for(const r of R.head.rods.filter(r=>r.axisXYMm[0]===7925)){
  const [x,y]=r.axisXYMm,rr=r.diameterMm/2
  rect(Y(y-rr),Z(r.rodZMm[1]),r.diameterMm/4,(r.rodZMm[1]-r.rodZMm[0])/4,steel,steel,.25,'1 1')
  draw(r.positiveHeadBox,steel,steel,'1 1')
 }
 draw(pin.geometry.dropBox,steel,steel);draw(pin.geometry.returnBox,steel,steel)
 const l=R.fork.ledgeTopVertices,ledgeZ=y=>(l[0][2]+l[2][2])/2+(y-l[0][1])*(l[1][2]-l[0][2])/(l[1][1]-l[0][1])
 poly([[Y(l[0][1]),Z(ledgeZ(l[0][1]))],[Y(l[1][1]),Z(ledgeZ(l[1][1]))],[Y(l[1][1]),Z(R.fork.ledgeBox[2])],[Y(l[0][1]),Z(R.fork.ledgeBox[2])]],light,steel)
 for(const b of pin.geometry.risers.slice(0,2))draw(b,'none',steel,'2 1')
 const railTop=g.sleeveZ+k.axisBelowRailTopMm,railBot=railTop-g.railTube[1],t=g.railTube[2]
 const rail=[7950,g.railY[0],railBot,7950,g.railY[1],railTop]
 draw(rail,light,steel)
 rect(Y(rail[1]+t),Z(rail[5]-t),(rail[4]-rail[1]-2*t)/4,(rail[5]-rail[2]-2*t)/4,white,steel,.25)
 for(const b of pin.geometry.cheeks){draw(b,light,steel);rect(Y(b[1]),Z(g.slotZ+k.slotHeightMm/2),(b[4]-b[1])/4,k.slotHeightMm/4,white,steel,.20)}
 const sleeve=pin.spacerGeometry,od=2*sleeve.outerRadiusMm,id=2*sleeve.innerRadiusMm
 rect(Y(sleeve.sleeveYmm[0]),Z(g.sleeveZ+od/2),(sleeve.sleeveYmm[1]-sleeve.sleeveYmm[0])/4,od/4,light,steel,.3)
 rect(Y(sleeve.sleeveYmm[0]),Z(g.sleeveZ+id/2),(sleeve.sleeveYmm[1]-sleeve.sleeveYmm[0])/4,id/4,white,steel,.2)
 rect(Y(g.pinAxialY[0]),Z(g.pinZ+k.diameterMm/2),(g.pinAxialY[1]-g.pinAxialY[0])/4,k.diameterMm/4,steel,steel,.25)
 for(const b of g.retainerBoxes)draw(b,steel,steel)
 const sb=R.seat.bodyBox,top=(R.seat.bearingTopZByX[0]+R.seat.bearingTopZByX[1])/2,relief=F.seat.cutPlanMm,cut=(F.seat.cutTopZByX[0]+F.seat.cutTopZByX[1])/2
 const shoe=[[sb[1],ledgeZ(sb[1])],[sb[1],top],[relief[1],top],[relief[1],cut],[sb[4],cut],[sb[4],ledgeZ(sb[4])]]
 poly(shoe.map(([y,z])=>[Y(y),Z(z)]),pale,red,.45)
 const shift=R.seat.slideSouthMm,down=R.seat.slideDownMm
 poly(shoe.map(([y,z])=>[Y(y-shift),Z(z-down)]),'none',red,.5,'2 1')
 const eye=R.seat.pickupXY[1],lock=R.seat.lockGeometry,collar=R.candidate.seat.collarMm
 rect(Y(eye-collar/2),Z(lock.collarEngagedZ[1]),collar/4,(lock.collarEngagedZ[1]-lock.collarEngagedZ[0])/4,red,red,.25)
 arrow(Y(7190),Z(-1095),Y(7060),Z(-1108),red)
 dh(Y(7250),Y(7300),Z(railTop)-5,'50');dv(Y(7355),Z(railTop),Z(railBot),'100')
 dh(Y(g.cheekY[0][0]),Y(g.cheekY[1][1]),Z(railTop)-11,'90 outer span')
 dh(Y(sb[1]-shift),Y(sb[1]),Z(-1168),'130 slide / −13')
 dh(Y(7275),Y(7450),Z(-1151),'175 eccentric')
 txt(559,181,'Pin remains',3.2,steel,true);path([[584,180],[Y(7275),Z(g.pinZ)]],steel,.3)
 txt(559,193,'Shoe only',3.2,red,true);path([[581,192],[Y(7165),Z(cut)]],red,.3)
 txt(620,112,'50 × 50 drop / 4 headed rods',3.1,steel,false,'middle')
 txt(620,118,'positive path remains unqualified',2.9,red,false,'middle')
 txt(551,245,'Retained geometry: 3 mm rail relief; closed lock + fitted tool',3.3,ink,true)
 notes(551,251,['Ø21 round pin, sleeve Ø29 / Ø23 × 56; 15 mm cheeks.','Measured co-jig trial—not independent fit.','Rail fully captured; both cheeks must be positively loaded.','No underside worker; no rail weight on extraction tool.'],3,grey,4.6)
 const TY=y=>711+(y-R.transport.shoeTransportY[0])/4,TZ=z=>158+(-630-z)/4,tx=705,tr=R.transport
 rect(tx,TZ(tr.rawThroatZ[1]),57,TZ(tr.rawThroatZ[0])-TZ(tr.rawThroatZ[1]),stone,grey,.3)
 rect(tx,TZ(tr.adverseThroatZ[1]),57,TZ(tr.adverseThroatZ[0])-TZ(tr.adverseThroatZ[1]),white,grey,.4)
 rect(TY(tr.shoeTransportY[0]),TZ(tr.shoeTransportZ[1]),(tr.shoeTransportY[1]-tr.shoeTransportY[0])/4,(tr.shoeTransportZ[1]-tr.shoeTransportZ[0])/4,pale,red)
 const shaftY=R.seat.pickupXY[1]-R.seat.slideSouthMm
 circle(TY(shaftY),TZ(tr.shaftZ),R.candidate.tool.shaftRadiusMm/4,light,steel)
 line(TY(shaftY),TZ(tr.shaftZ),TY(shaftY),TZ(tr.shoeTransportZ[1]),steel,.5,'2 1')
 dv(765,TZ(tr.adverseThroatZ[1]),TZ(tr.adverseThroatZ[0]),'230 adverse')
 dv(775,TZ(tr.fittedTransportZ[1]),TZ(tr.fittedTransportZ[0]),'196.588 gauge')
 txt(705,152,'FITTED WITHDRAWAL  /  1:4',3.3,ink,true)
 const lim=pin.rows.at(-1).limits
 notes(700,52,['HELD UNDER LOAD','Independent tilt: '+n(pin.fitAxis.independentWorstEdgeReserveMm)+' mm','Measured ≤0.20 trial: +'+n(pin.fitAxis.measuredTrialEdgeReserveMm),'0.750 geometric standby gap','After slope + ideal factored elasticity:','+'+n(lim.remainingAfterIdealKnownComponentsMm)+' mm (not measured)','Full signed reversal: 4 mm free travel','Actual pin-only equilibrium witness absent.'],3.1,red,5)
 const de=P.demands.demandEnvelopes
 notes(700,98,['SOURCE BUDGET / CONDITIONAL SPAN','5 char / 7.5 factored complete point budget','first +'+n(de[0].firstDownWithLocalBareRailKn)+' / +'+n(de[1].firstDownWithLocalBareRailKn)+' kN','next '+n(de[0].secondDownWithLocalBareRailKn)+' / '+n(de[1].secondDownWithLocalBareRailKn)+' kN uplift','Gross pin: D16 '+n(old.rows.at(-1).sectionDemand.maximumSymmetricBendingStressMPa)+' MPa;','D21 '+n(pin.rows.at(-1).sectionDemand.maximumSymmetricBendingStressMPa)+' MPa; no product grade.'],3.1,ink,4.7)
 notes(786,177,['Raw 320','Adverse 230','Gauge 196.588','Upper 20','Lower 13.412','Old whole body','472.647 FAIL'],2.85,grey,4.5)
 notes(702,247,['Fitted route is a Y/Z gauge comparison; actual','latch, quarter-turn and landing preserved.','Rail remains supported only if independently','measured locked-state witness and all','resistances qualify.'],2.95,grey,4.5)
}
head(274,302,'D  CLOSURE 87  /  CO-JIG','1:2 near UC north flange · section and local plan')
{
 const f=I.closure,Y=y=>281+(y-8125)/2,Z=z=>320+(3790-z)/2
 const flange=f.nativeFlangeRectXY,sz=S.native.geometry.steelZ,p=S.portalSection
 const cropped=b=>[b[0],Math.max(b[1],8125),b[2],b[3],Math.min(b[4],8230),b[5]]
 const show=(b,fill,c=ink,d='')=>{const v=cropped(b);if(v[4]>v[1])yz(v,Y,Z,fill,c,d)}
 show([flange[0],flange[1],sz[0],flange[2],flange[3],sz[0]+p.flangeThicknessMm],light,steel)
 show([flange[0],flange[1],sz[1]-p.flangeThicknessMm,flange[2],flange[3],sz[1]],light,steel)
 const cl=f.nativeClosureRectXY,pl=f.nearestPlankRectXY
 show([cl[0],cl[1],f.nativeClosureZMm[0],cl[2],cl[3],f.nativeClosureZMm[1]],stone,grey)
 show([pl[0],pl[1],f.nativeClosureZMm[0],pl[2],pl[3],f.nativeClosureZMm[1]],white,grey)
 show(f.joinedStepBox,light,steel);show(f.joinedMainBox,steel,steel);show(f.joinedStemBox,steel,steel)
 show(f.shutterTrial.box,red,red)
 const gj=f.tighterCoJigTarget.stations[0]
 for(const b of [gj.shoeBox,gj.datumRiserBox,gj.returnArmBox])show(b,'none',red,'1 1')
 show(gj.signedJawCorners[0].contactJawBox,'none',red,'1 1')
 show(f.gaugeTrial.bladeBox,pale,red)
 line(Y(f.nativeSharedDatumY),Z(3790),Y(f.nativeSharedDatumY),Z(3465),red,.3,'1.8 1')
 dh(Y(f.joinedStepBox[4]),Y(f.nativeSharedDatumY),Z(3734),'12.9')
 dh(Y(cl[1]),Y(cl[3]),Z(3460),'25')
 dv(336,Z(f.nativeClosureZMm[1]),Z(f.nativeClosureZMm[0]),'200 closure')
 dv(277,Z(sz[1]),Z(sz[0]),'209.6 UC')
 txt(279,483,'Y–Z north flange (crop)',3.0,grey)
 const X=x=>352+(x-7480)/2,PY=y=>350-(y-8172.5)/2
 for(const [b,c,k] of [[bp(f.joinedStepBox),light,steel],[cl,stone,grey],[bp(f.shutterTrial.box),red,red]]){
  const r=[Math.max(b[0],7480),Math.max(b[1],8155),Math.min(b[2],7660),Math.min(b[3],8210.4)]
  if(r[2]>r[0]&&r[3]>r[1])plan(r,X,PY,c,k)
 }
 for(const g of f.tighterCoJigTarget.stations){plan(bp(g.shoeBox),X,PY,'none',red,'1 1');plan(bp(g.shoeSweepBox),X,PY,'none',red,'2 1')}
 plan(bp(f.gaugeTrial.bladeBox),X,PY,'none',red,'1.5 1')
 dh(X(f.shutterTrial.box[0]),X(f.shutterTrial.box[3]),325,'120 local shutter')
 txt(352,366,'LOCAL X–Y PLAN',3.1,ink,true)
 notes(352,373,['Y8185.4 flange datum','12.9 nominal / −11.1 independent','4 toe reserve deducted','±5 coform → 3.9 clear','4 gauge needs <4.9 relative','±4 trial leaves +0.9 reserve'],3.05,red,5)
 notes(352,407,['1 × 179.2 × 120 local shutter','behind native grout face','4 to stiffener after toe/shop','full 3245 run & pressure held','co-jig: retract / contact flange','advance step jaw 1–9','west shoe sweep: −19 to plank','PRE-PLANK ONLY; cured survey','requires separate measured path'],2.95,grey,4.8)
 notes(274,497,['Datum witness Z3674–3677: +0.6 after measured ±2 Z.','Independent 50 mm camber can obscure it; survey both faces.','Blade Z3695–3705; withdraw 120 west before upper enclosure.','Measure directly before pour and cured top edge afterward.','Signed budget ±4 is a target, not achieved setting.'],3.1,grey,5)
 txt(274,530,'HOLD: retention, calibrated fixture, fill / transfer and seams.',3.2,red,true)
}

head(455,302,'E  LOWER RECEIVER  /  TWO ROWS','1:3 flange/pad plan and clipped cap section · rejected')
{
 const l=L.lowerGeometry.find(v=>v.id==='portal-court/east'),j=l.joinedLowerPlate,rad=L.choice.anchorRodDiameterMm/2
 const X=x=>458+(x-7445)/3,Y=y=>421-(y-7920)/3
 const clip=b=>[Math.max(b[0],7445),Math.max(b[1],7920),Math.min(b[2],7675),Math.min(b[3],8250)]
 const show=(b,f,c=ink,d='')=>{const r=clip(b);if(r[2]>r[0]&&r[3]>r[1])plan(r,X,Y,f,c,d)}
 show(l.pad,stone,grey);show([l.core[0],7920,l.core[1],8250],'none',grey,'1.5 1')
 show(l.steelContact,light,steel);show(bp(ce.mast),steel,steel);show(I.closure.nativeClosureRectXY,stone,red)
 for(const b of S.mechanical.cheekBoxes)show(bp(b),'none',steel,'1.2 1')
 for(const row of l.rows){
  show(row.duct,'none',red,'2 1')
  circle(X(l.chosenX),Y(row.Y),rad/3,red,red,.3)
  circle(X(l.chosenX),Y(row.Y),L.choice.anchorNutCircumMm/6,'none',red,.3)
  circle(X(l.chosenX),Y(row.Y),L.choice.anchorToolRadiusMm/3,'none',red,.4,'1.3 1')
 }
 show(j.rect,'none',red,'3 1')
 dh(X(l.pad[0]),X(l.pad[2]),429,'200 pad');dv(540,Y(l.rowYs[1]),Y(l.rowYs[0]),'130 row pitch')
 txt(457,435,'FLANGE / PAD / CAP-PLATE PROJECTION',2.8,grey)
 const SY=y=>550+(y-7950)/3,SZ=z=>320+(-180-z)/3
 rect(SY(7950),SZ(l.capZ[1]),SY(8210)-SY(7950),SZ(l.capZ[0])-SZ(l.capZ[1]),stone,grey)
 rect(SY(j.rect[1]),SZ(j.z[1]),SY(j.rect[3])-SY(j.rect[1]),(j.z[1]-j.z[0])/3,pale,red,.45)
 for(const r of j.rows){
  const y=r.axis[1],nr=r.nutCircumDiameter/2
  rect(SY(y-nr),SZ(r.nutZ[1]),r.nutCircumDiameter/3,(r.nutZ[1]-r.nutZ[0])/3,pale,red,.4)
  rect(SY(y-r.rodDiameter/2),SZ(l.capZ[1]),r.rodDiameter/3,(l.capZ[1]-r.nutZ[0])/3,'none',red,.45,'2 1')
  arrow(SY(y),SZ(-220),SY(y),SZ(-183),red)
 }
 for(const r of j.rows)rect(SY(r.plate[1]),SZ(j.z[1])-1.4,SY(r.plate[3])-SY(r.plate[1]),(j.z[1]-j.z[0])/3+2.8,'none',red,.3,'1.4 1')
 dh(SY(j.rect[1]),SY(j.rect[3]),SZ(j.z[0])+10,'234 joined');dv(641,SZ(l.capZ[1]),SZ(l.capZ[0]),'570 cap depth')
 txt(550,316,'CAP CROP  /  Z−180 TO −750',2.9,ink,true)
 txt(550,515,'Paired cap plate trial: 90 × 234 × 20',2.8,red,true)
 txt(550,520,'No net cage, shear spine or ground proof.',2.8,red)
 notes(455,447,['X7592.5–7597.5 open anchor band','5 nominal; setting25 touches.','Ø20 rod / Ø22 hole / Ø40 duct.','North closure87: tool −10.8;','permanent nut −2.1 after setting.','Separate cap plates: 26 −40 = −14.','Joined plate is co-form trial ONLY.'],2.95,red,4.6)
 notes(455,483,['Independent rod/duct setting: −11','10 relative: −1; strict <9 required','Adverse pitch128 → ±125.799 kN','228.934 MPa local pressure index','not cap, plate or anchor resistance.'],2.95,red,4.6)
 notes(455,530,['Pressure/suction unit comparisons retain physical signed grid residual.','Not pad friction or dry X7880: genuine lower shear spine needed.','Cap geometry shown; no P30 foundation resistance credited.'],3,grey,5)
}
head(650,302,'F  FOUR MAT COLLARS  /  FLAT RETURN','1:4 I-profile X–Z and q–Z outer-north section')
{
 const m=I.material,pr=m.fittedCollars.profiles[0],CX=x=>673+(x-pr.centreX)/4,CZ=z=>410-(z-6620)/4
 const polyP=(p,f,c,w=.3,d='')=>poly(p.map(([x,z])=>[CX(x),CZ(z)]),f,c,w,d)
 for(const h of pr.splitRing.halves)polyP(h.polygonXZ,light,steel,.35)
 polyP(pr.openingContourXZ,white,steel,.35,'1.2 1');polyP(pr.stockContourXZ,steel,steel,.35)
 line(CX(pr.centreX),CZ(pr.outerFlangeBoundsXZ[3]),CX(pr.centreX),CZ(pr.openingBoxXZ[3]),red,.4)
 line(CX(pr.centreX),CZ(pr.outerFlangeBoundsXZ[1]),CX(pr.centreX),CZ(pr.openingBoxXZ[1]),red,.4)
 dh(CX(pr.openingBoxXZ[0]),CX(pr.openingBoxXZ[2]),CZ(pr.openingBoxXZ[3])-4,'108')
 dv(696,CZ(pr.openingBoxXZ[3]),CZ(pr.openingBoxXZ[1]),'348')
 line(650,CZ(m.route.flatCeilingTopMm),704,CZ(m.route.flatCeilingTopMm),grey,.4)
 txt(650,415,'+6620 ceiling top',2.9,grey);txt(650,421,'5 mm after local setting',2.9,red)
 txt(650,429,'4 shaped sections, each:',3.2,ink,true)
 notes(650,435,['20 setting +3 motion +1 fit','10 flange land / 8 after setting','1,008 perimeter; 33,168 mm²','two halves; X travel 74 each','28 min sequential neighbor','rail axes X4584, 4816,','7184, 7416; not 12 holes','rail4 east sweep to rear divider','−1.5 core / −28.5 finish plan','pre-wall or surveyed head needed','q550→590: 40,16 after reserves','19 motion touches; reject','no seal / fixing qualified'],2.9,grey,4.8)
 const Q=q=>734+(q-202.5)/4,Z=z=>556-(z-6300)/4,r=m.route,legacy=r.legacyCollectorBoxQZ
 for(const b of r.transformedMastStock.filter(v=>v.id==='portal-garden/east'))rect(Q(b.qRangeMm[0]),Z(b.zRangeMm[1]),(b.qRangeMm[1]-b.qRangeMm[0])/4,(b.zRangeMm[1]-6300)/4,light,steel,.25,'1.5 1')
 for(const b of r.transformedHeadStock.filter(v=>v.id==='portal-garden/east/header'))rect(Q(b.qRangeMm[0]),Z(b.zRangeMm[1]),(b.qRangeMm[1]-b.qRangeMm[0])/4,(b.zRangeMm[1]-b.zRangeMm[0])/4,light,steel,.3,'1.5 1')
 rect(Q(legacy[0]),Z(legacy[3]),(legacy[2]-legacy[0])/4,(legacy[3]-legacy[1])/4,pale,red,.45,'1.8 1')
 const theta=S.roof.pitchDeg*Math.PI/180,qz=q=>S.roof.eaves+q*Math.tan(theta)-S.roof.buildDepth,av=q=>S.roof.eaves+q*Math.tan(theta)-r.normalAboveAVCLMm/Math.cos(theta)
 path([[Q(202.5),Z(qz(202.5))],[Q(590),Z(qz(590))]],grey,.5)
 path([[Q(202.5),Z(av(202.5))],[Q(590),Z(av(590))]],steel,.5)
 path(r.oldPolylineQZ.map(([q,z])=>[Q(q),Z(z)]),red,.5,'2 1')
 path(r.trialFlatPolylineQZ.map(([q,z])=>[Q(q),Z(z)]),steel,.75)
 for(const [z,t] of [[r.flatCeilingTopMm,'6620'],[r.flatCeilingFinishMm,'6550']]){
  line(Q(202.5),Z(z),Q(590),Z(z),grey,.25,'1 1');txt(Q(590)-1,Z(z)-1,t,2.5,grey,false,'end')
 }
 rect(Q(m.planeQ),Z(pr.outerFlangeBoundsXZ[3]),(m.fittedCollars.transitionQ[1]-m.fittedCollars.transitionQ[0])/4,(pr.outerFlangeBoundsXZ[3]-pr.outerFlangeBoundsXZ[1])/4,'none',steel,.35,'1.4 1')
 txt(733,313,'q–Z / current roof tie',3.0,ink,true);txt(733,318,'+7268.759 AVCL at q550',2.9,steel)
 txt(734,341,'Roof underside +7154.008 at q550',2.8,grey)
 txt(735,458,'OLD RC260',3.1,red,true);txt(735,463,'37 mm drop fails',2.8,red);txt(735,468,'33 × 1 return clash',2.8,red)
 txt(736,479,'Flat return crosses legacy RC.',2.75,red);txt(736,484,'No legacy removal authorized.',2.75,red)
 txt(734,510,'Steel head projected;',2.8,grey);txt(734,515,'no air receiver.',2.8,grey)
 txt(734,544,'Gutter +350 trial;',2.8,grey);txt(734,549,'RWT held.',2.8,grey)
 txt(650,554,'HAD / MAT / RWT: NOT ADMITTED.',3.1,red,true)
}
line(10,566,831,566,ink,.6)
txt(10,575,'G122 · POSITIVE GEOMETRY DOES NOT ESTABLISH CAPACITY, RENEWAL AUTHORITY OR FOUNDATION RESISTANCE.',4.0,red,true)
txt(10,582,'Sources: native baseline; loaded collector / pin / interface replays; retained G121 renewal. Red dashed = unadmitted / adverse; steel blue = comparative stock; grey = retained or projected.',3.25,grey)
txt(831,582,'STR-FLOOR-PORTAL  |  A1  |  01',3.25,ink,true,'end')
const svg='<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="841mm" height="594mm" viewBox="0 0 841 594" font-family="DejaVu Sans,Arial,sans-serif">\n<title>Court-east loaded positive bearing and renewal, G122 comparative A1 sheet</title>\n<desc>Dimensioned actual-scale structural comparison; no physical or professional construction acceptance.</desc>\n'+A.join('\n')+'\n</svg>\n'
const out=new URL('court-east-loaded-section.svg',import.meta.url)
if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),svg,'Stale dimensioned section')
else if(process.argv.includes('--write'))writeFileSync(out,svg)
else process.stdout.write(svg)
