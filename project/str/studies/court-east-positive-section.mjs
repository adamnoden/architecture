import {readFileSync,writeFileSync} from 'node:fs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const c=read('court-east-collector-replay.json'),r=read('court-east-rail-renewal-replay.json'),h=read('court-east-positive-rail-host-replay.json'),pf=read('court-east-positive-pin-first-replay.json').independent,n=read('court-east-positive-native-source.json'),roof=read('court-east-roof-normal-actions-source.json').roof,w=read('../../had/studies/water-replan.json').renewal
const ink='#243439',blue='#245e74',dim='#53646a',red='#a34532',f=x=>+x.toFixed(2),fmt=x=>+x.toFixed(3),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;'),A=[]
function line(a,b,d,e,col=ink,sw=.25,dash=''){A.push('<line x1="'+f(a)+'" y1="'+f(b)+'" x2="'+f(d)+'" y2="'+f(e)+'" stroke="'+col+'" stroke-width="'+sw+'" stroke-dasharray="'+dash+'"/>')}
function rect(x,y,l,k,fill='none',col=ink,sw=.25,dash=''){A.push('<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(l)+'" height="'+f(k)+'" fill="'+fill+'" stroke="'+col+'" stroke-width="'+sw+'" stroke-dasharray="'+dash+'"/>')}
function poly(ps,fill,col=ink){A.push('<polygon points="'+ps.map(p=>p.map(f).join(',')).join(' ')+'" fill="'+fill+'" stroke="'+col+'" stroke-width=".25"/>')}
function text(x,y,s,sz=2.5,col=ink,bold=false,anchor='start'){A.push('<text x="'+f(x)+'" y="'+f(y)+'" font-size="'+sz+'" fill="'+col+'" font-weight="'+(bold?600:400)+'" text-anchor="'+anchor+'">'+esc(s)+'</text>')}
function notes(x,y,ss,sz=2.4,col=dim,g=3.5){ss.forEach((s,i)=>text(x,y+i*g,s,sz,col))}
function tick(x,y){line(x-1,y+1,x+1,y-1,dim,.2)}
function dh(x1,x2,y,s){line(x1,y,x2,y,dim,.2);tick(x1,y);tick(x2,y);text((x1+x2)/2,y-1.7,s,2.2,dim,false,'middle')}
function dv(x,y1,y2,s){line(x,y1,x,y2,dim,.2);tick(x,y1);tick(x,y2);A.push('<text x="'+f(x+2.4)+'" y="'+f((y1+y2)/2)+'" transform="rotate(-90 '+f(x+2.4)+' '+f((y1+y2)/2)+')" font-size="2.2" fill="'+dim+'" text-anchor="middle">'+esc(s)+'</text>')}
function arrow(x,y,X,Y,col=blue){line(x,y,X,Y,col,.45);const a=Math.atan2(Y-y,X-x);poly([[X,Y],[X-2*Math.cos(a-.45),Y-2*Math.sin(a-.45)],[X-2*Math.cos(a+.45),Y-2*Math.sin(a+.45)]],col,col)}
const plan=(b,X,Y,fill,col=ink,dash='')=>rect(X(b[0]),Y(b[3]),X(b[2])-X(b[0]),Y(b[1])-Y(b[3]),fill,col,.25,dash)
const yz=(b,Y,Z,fill,col=ink,dash='')=>rect(Y(b[1]),Z(b[5]),Y(b[4])-Y(b[1]),Z(b[2])-Z(b[5]),fill,col,.25,dash)
const xz=(b,X,Z,fill,col=ink,dash='')=>rect(X(b[0]),Z(b[5]),X(b[3])-X(b[0]),Z(b[2])-Z(b[5]),fill,col,.25,dash)
const mast=id=>c.masts.find(x=>x.id===id),member=id=>c.roof.members.find(x=>x.id===id)
rect(0,0,420,297,'white','none')
text(9,9,'OVID’S HOUSE  /  STR',4.1,ink,true)
text(9,16,'G121   |   NORTH COLLECTOR + RETAINED RAIL SUPPORT',5,ink,true)
text(411,10,'REFERENCE DESIGN — COMPARISON ONLY',3,red,true,'end')
text(411,16,'A3 landscape · dimensions in mm · not construction issue',2.5,dim,false,'end')
line(9,20,411,20,ink,.45);line(216,23,216,132,dim,.2);line(9,133,411,133,ink,.35);line(185,136,185,275,dim,.2)
// A — actual roof longitudinal section along rail 3.
text(9,27,'A  ROOF COLLECTOR  /  SECTION ON X7184',3,ink,true)
text(9,31,'1:20   ·  actual /10 roof plane, owner flat ceiling retained',2.3,dim)
{
 const Y=y=>16+(y-7950)/20,Z=z=>128-(z-6550)/20
 const profile=y=>{const d=Math.min(7184,y,roof.shell-7184,roof.shell-y);return roof.eaves+Math.min(d,roof.courtInset-d)*Math.tan(roof.pitchDeg*Math.PI/180)}
 const ys=[7950,8082.5,9875,11667.5,11800],weather=ys.map(y=>[Y(y),Z(profile(y))]),under=ys.map(y=>[Y(y),Z(profile(y)-roof.buildDepth)])
 poly([...weather,...under.slice().reverse()],'#e4e9e9')
 line(Y(7950),Z(6550),Y(11800),Z(6550),ink,.45)
 line(Y(7950),Z(6620),Y(11800),Z(6620),dim,.25,'1 1')
 text(Y(9875),Z(profile(9875))-1.6,'+8440.904 ridge',2.3,dim,false,'middle')
 text(21,56,'actual roof build 552.461',2.3,dim);line(49,57,49,72,dim,.2)
 line(Y(8082.5),Z(6770),Y(11667.5),Z(6770),red,.3,'1.8 1.2')
 for(const id of ['rail-3/raised','rail-3/lower','rail-3/web','rail-3/end-1','rail-3/end-2','portal-court/east/header','portal-garden/east/header']){
   const b=member(id).box;yz(b,Y,Z,id.includes('/web')||id.includes('/end')?'#aac0c9':'#6794a5',blue)
 }
 for(const id of ['portal-court/east','portal-garden/east']){
   const b=mast(id).mast;yz([b[0],b[1],6550,b[3],b[4],b[5]],Y,Z,'none',blue,'1 1')
 }
 text(23,104.5,'raised 60 × 120 closed RHS rails',2.5,blue,true)
 text(97,103,'new 60 × 40 lower chord + 12 web',2.35,blue); line(133,104.5,133,Z(6690),blue,.25)
 dv(Y(10200),Z(6900),Z(6680),'220 c/c')
 dv(Y(11200),Z(6900),Z(6770),'+130')
 line(Y(11450),Z(6640),Y(11450),Z(6918.759),red,.45,'1 1')
 text(Y(11450)-1,87,'q550 return',2.3,red,false,'end')
 line(Y(11450),88,Y(11450),Z(6918.759),red)
 text(94,45,'HEAD POCKETS',2.5,blue,true)
 notes(94,49,['CE mast (projection), shop header end','CW worst independent + movement:','arch +1.972 · roof soffit +30.882','lower chord above protected ceiling +17'],2.2)
 text(110,84,'12 MAT profile intersections',2.4,red,true)
 notes(110,88,['four local saddle reentries, not 12 holes','unchanged material and water path not qualified','existing arch inner crown +6650 vs flat +6550'],2.2)
 dh(Y(8082.5),Y(11667.5),131,'3585 c/c')
 text(18,125.6,'+6620',2.15,dim);text(188,127.3,'+6550',2.15,dim);text(84,127,'flat ceiling / protected top',2.05,dim)
 text(20,119.5,'Y8082.5',2.2,dim);text(207,119.5,'Y11667.5',2.2,dim,false,'end');text(54,96,'rejected +6770 datum (red dashed)',2.2,red)
}
// B — physical seat plans from native contact & adjacent stock; local crops.
text(222,27,'B  UC END SEATS  /  PLAN AT +3679.6',3,ink,true)
text(222,31,'1:5   ·  native UC + pad, trial seat and mast projection',2.3,dim)
for(const [k,id,cx] of [[0,'portal-court/west',252],[1,'portal-court/east',315],[2,'portal-garden/east',378]]){
 const m=mast(id),s=n.geometry.seats.find(q=>q.id===id),x=m.atXY[0],y=m.atXY[1],X=v=>cx+(v-x)/5,Y=v=>76-(v-y)/5
 const crop=[x-145,y-165,x+145,y+165]
 const clip=b=>[Math.max(crop[0],b[0]),Math.max(crop[1],b[1]),Math.min(crop[2],b[2]),Math.min(crop[3],b[3])]
 for(const u of n.stock.units){const b=clip(u.rect);if(b[2]>b[0]&&b[3]>b[1])plan(b,X,Y,'#dedfdb','#9a9f9d')}
 for(const u of n.stock.closures){const b=clip(u.rect);if(b[2]>b[0]&&b[3]>b[1])plan(b,X,Y,'#ead6cd',red)}
 plan(clip(s.padRect),X,Y,'none',dim,'1.5 1')
 plan(clip(s.steelContact),X,Y,'#dee8ec',blue)
 const b=m.base
 plan([b[0],b[1],b[3],b[4]],X,Y,'#91b3c1',blue)
 if(k===1){
   for(const p of [7480,7505])line(X(p),Y(y-102.9),X(p),Y(y+102.9),blue,.3,'1 1')
 }
 const mb=m.mast;plan([mb[0],mb[1],mb[3],mb[4]],X,Y,'#245e74')
 dh(X(b[0]),X(b[3]),Y(y-145),String(b[3]-b[0]))
 dv(X(b[3])+3,Y(b[4]),Y(b[1]),String(b[4]-b[1]))
 text(cx,39,['CW  X4420','CE  X7578.5','GE  X7570'][k],2.7,ink,true,'middle')
 if(k===0){
  line(X(4460.294),Y(y-160),X(4460.294),Y(y+160),red,.35,'1 1')
  text(cx-28,112,'arch limit X4460.294',2.15,red)
  notes(cx-28,116,['full pad reserve 3.75','arch / separate motion +1.294','mast shop toe +1.5','GW same seat, station Y11667.5'],2.15)
 }else if(k===1){
  text(cx-28,112,'closure-87: −11.1',2.3,red,true)
  notes(cx-28,116,['5 co-form → +3.9 reserve','retain joined T / cage','mast shop toe only +0.5','UC stiffener load spread held'],2.15)
 }else{
  text(cx-28,112,'closure-38 +2 reserve',2.25,blue,true)
  notes(cx-28,116,['114 × 120 solid seat stock','mast 32 × 90 × 6; all ends','10 stiffeners / 17.7 root cope','anchor / tension path held'],2.15)
 }
}
text(409,35,'N ↑',2.5,dim,true,'end')
// C — retained head / pin / sliding shoe at X7950. Adjacent-X rods and risers projected.
text(9,141,'C  PERMANENT HANGER + PIN-FIRST STANDBY',3,ink,true)
text(9,145,'1:6   ·  section X7950; flanking rods/risers projected',2.3,dim)
{
 const Y=y=>19+(y-6980)/6,Z=z=>270-(z+1150)/6
 const P=r.head,F=r.fork,S=r.seat,q=pf.pin.replayed
 rect(Y(6980),Z(-450),Y(7525)-Y(6980),Z(-630)-Z(-450),'#e7e8e0',dim)
 text(20,157,'RC GIRDER 600 × 450; top −180 (cropped)',2.5,dim)
 text(20,161,'actual cage / anchor development held',2.3,red)
 yz(P.plateBox,Y,Z,'#547f8f',blue)
 for(const rod of P.rods.slice(0,2)){
   const [a,y]=rod.axisXYMm;rect(Y(y-8),Z(rod.rodZMm[1]),16/6,Z(rod.rodZMm[0])-Z(rod.rodZMm[1]),'#7896a0',blue)
   yz(rod.positiveHeadBox,Y,Z,'#547f8f',blue)
 }
 yz(F.retainedDropBox,Y,Z,'#547f8f',blue)
 yz(F.returnBox,Y,Z,'#547f8f',blue)
 for(const b of F.risers.slice(0,2))yz(b,Y,Z,'#d8e4e8',blue,'1 1')
 for(const b of F.cheeks)yz(b,Y,Z,'#547f8f',blue)
 const strip=F.ledgeTopVertices,z0=(strip[0][2]+strip[2][2])/2,z1=(strip[1][2]+strip[3][2])/2
 const top=y=>z0+(z1-z0)*(y-S.guideY[0])/(S.guideY[1]-S.guideY[0])
 poly([[Y(S.guideY[0]),Z(z0)],[Y(S.guideY[1]),Z(z1)],[Y(S.guideY[1]),Z(S.guideMinZ)],[Y(S.guideY[0]),Z(S.guideMinZ)]],'#9ab8c1',blue)
 const shoe=(b,ghost)=>{
   const upper=(S.bearingTopZByX[0]+S.bearingTopZByX[1])/2-(ghost?S.slideDownMm:0)
   const cut=pf.seat.cutPlanMm[1]-(ghost?S.slideSouthMm:0),cutZ=upper-pf.candidate.reliefDepthMm
   const pts=[[Y(b[1]),Z(upper)],[Y(cut),Z(upper)],[Y(cut),Z(cutZ)],[Y(b[4]),Z(cutZ)],[Y(b[4]),Z(top(b[4]))],[Y(b[1]),Z(top(b[1]))]]
   if(ghost){for(let j=0;j<pts.length;j++)line(...pts[j],...pts[(j+1)%pts.length],red,.4,'1.7 1')}
   else poly(pts,'#e7b98f','#8e4c33')
 }
 shoe(S.withdrawnBox,true);shoe(S.bodyBox,false)
 const railZ=(S.bearingTopZByX[0]+S.bearingTopZByX[1])/2
 rect(Y(q.railY[0]),Z(railZ+100),50/6,100/6,'#e1e5e4',ink)
 rect(Y(q.railY[0]+5),Z(railZ+95),40/6,90/6,'white',dim,.15)
 rect(Y(q.pinAxialY[0]),Z(q.pinZ+8),(q.pinAxialY[1]-q.pinAxialY[0])/6,16/6,'#245e74',blue)
 for(const b of q.retainerBoxes)yz(b,Y,Z,'#245e74',blue)
 arrow(Y(7080),Z(-1045),Y(7200),Z(q.pinZ),blue)
 text(20,236,'closed pin first; actual contact held',2.3,blue,true)
 arrow(Y(7220),Z(-1050),Y(7090),Z(-1063),red)
 dh(Y(7035),Y(7165),250.5,'130');text(21,254,'13 down',2.2,red)
 text(19,269,'SOUTH ←',2.2,dim);text(109,269,'→ NORTH',2.2,dim,false,'end')
 dh(Y(7425),Y(7475),192,'50')
 dv(Y(7500),Z(-642),Z(F.returnBox[2]),'487.647 retained')
 // Exact enlarged relief on the rail strip; old zero-gap face withdrawn.
 {
  const p=pf.seat,k=pf.pin,rc=pf.candidate,RY=y=>21+(y-7200)/2,RZ=z=>209-(z+1052.3529411764706)/2
  const oldZ=(S.bearingTopZByX[0]+S.bearingTopZByX[1])/2,cutZ=(p.cutTopZByX[0]+p.cutTopZByX[1])/2,travel=k.worstTravelToBothCheeksMm
  text(19,186.6,'PIN-FIRST RELIEF  /  1:2 CROPPED YZ',2.3,blue,true)
  const a=7200,b=p.cutPlanMm[1],d=p.cutPlanMm[3],rb=q.railY[0],rt=q.railY[1],bottom=oldZ-12
  poly([[RY(a),RZ(oldZ)],[RY(b),RZ(oldZ)],[RY(b),RZ(cutZ)],[RY(d),RZ(cutZ)],[RY(d),RZ(bottom)],[RY(a),RZ(bottom)]],'#e7b98f','#8e4c33')
  line(RY(b),RZ(oldZ),RY(d),RZ(oldZ),red,.25,'1 1')
  rect(RY(rb),RZ(oldZ+12-travel),(rt-rb)/2,6,'#e0e6e7',ink)
  // Actual comparable travel is ≤1.25 before elastic deflection; dashed line is prior face.
  line(RY(rb),RZ(oldZ),RY(rt),RZ(oldZ),red,.25,'1 1')
  dh(RY(b),RY(d),218,String(d-b)+' relief')
  dv(RY(d)+3,RZ(oldZ),RZ(cutZ),'3')
  text(21,190,'X'+p.cutPlanMm[0]+'..'+p.cutPlanMm[2]+' / Y'+p.cutPlanMm[1]+'..'+p.cutPlanMm[3],2.2,dim)
  text(21,194,'co-jig '+fmt(q.pinZ-q.sleeveZ)+' / '+fmt(q.slotZ-q.pinZ)+' · each gap '+fmt(rc.sleeveGapMm)+' ±'+fmt(q.measuredPairSettingMm),2.15,ink);text(21,197.3,'gap range ['+k.sleeveDownGapRangeMm.map(fmt).join(', ')+']; 1 mm relative shoe setting',2.1,ink)
  text(21,200.6,'old zero-gap face rejected (red dashed)',2.15,red)
  text(21,222,'worst takeup ≤'+fmt(travel)+'; +'+fmt(p.lowestStandbySeparationAfterPinTravelMm)+' before elasticity',2.15,ink)
  text(21,226,'ledge/latch unchanged; independent contact held',2.15,dim)
 }
 text(112,151,'POSITIVE HEAD / ANCHORAGE',2.4,blue,true)
 notes(112,155,['90 × 80 × 12 plate','4 × Ø16 headed rods','30 × 30 × 10 heads','girder underside −630','6 deep flush weld; not qualified'],2.25)
 text(112,177,'UNIT SIGNED CONTACT',2.4,blue,true)
 const [d,u]=h.contactChecks
 notes(112,181,[
   '±1 kN · no tensile concrete',
   'down: '+fmt(d.rodRowTensionKn)+' rod row',
   fmt(d.stripCompressionKn)+' compression strip',
   'up: '+fmt(u.rodRowTensionKn)+' rod row',
   fmt(u.stripCompressionKn)+' compression strip',
   'moment arm 175; actual loads held'
 ],2.25)
 text(112,207,'INDEPENDENT RAIL PATH',2.4,blue,true)
 notes(112,211,['50 × 100 × 5 rail; closed Ø16 pin','double cheek with positive retainers','pin-first gaps: see relief inset','actual contact and deflection held','prequalify pin before shoe release'],2.25)
 text(112,233,'RENEWABLE SHOE',2.4,red,true)
 notes(112,237,['50 × 160 × 36 max; 900 mm² catch','1:10 descending guide, 10 end reserve','13 lowering before vertical pick','35 moving clearance after slide','lock lifted only after captured grip','N rail qualified, E/shields removed,','no worker beneath girder'],2.25)
}
// D — fitted removal gauge / actual open well route; no person beyond girder edge.
text(190,141,'D  INDEPENDENT RENEWAL ROUTE',3,ink,true)
text(190,145,'1:10 throat section · 1:16 plan · fitted tool and shoe only',2.3,dim)
{
 const t=r.transport,X=x=>194+(x-6700)/10,Z=z=>205-(z+1150)/10
 rect(X(7650),Z(-485),X(8250)-X(7650),Z(-630)-Z(-485),'#e7e8e0',dim)
 text(X(7900),Z(-565),'RC GIRDER',2.6,dim,true,'middle')
 line(X(6700),Z(-950),X(7650),Z(-950),ink,.55)
 line(X(6725),Z(-800),X(7325),Z(-800),blue,.55)
 line(X(7650),Z(-950),X(7650),Z(-630),dim,.2,'1 1')
 for(const z of t.adverseThroatZ)line(X(7560),Z(z),X(7715),Z(z),red,.2,'1 1')
 rect(X(7650)-3,Z(t.fittedTransportZ[1]),6,t.fittedGaugeMm/10,'none',blue,.4,'1.5 1')
 dv(X(7650)-8,Z(t.adverseThroatZ[1]),Z(t.adverseThroatZ[0]),'230 adverse')
 dv(X(7650)+8,Z(t.fittedTransportZ[1]),Z(t.fittedTransportZ[0]),'196.588 fitted')
 rect(X(7925),Z(t.shoeTransportZ[1]),5,(t.shoeTransportZ[1]-t.shoeTransportZ[0])/10,'#e7b98f','#8e4c33')
 line(X(7320),Z(t.shaftZ),X(7950),Z(t.shaftZ),blue,1)
 line(X(7950),Z(t.shaftZ),X(7950),Z(t.shoeTransportZ[1]),blue,.7)
 arrow(X(7870),Z(t.shoeTransportZ[0])+2,X(7460),Z(t.shoeTransportZ[0])+2,red)
 dh(X(7320),X(7950),201,'630 required horizontal travel')
 notes(353,151,['FITTED GAUGE','raw 320','45 each side loss','upper +20','lower +13.412','old body 472.647','cannot pass 230'],2.3,dim,3.6)
 notes(196,157,['well edge X7650','only closed tool','passes beneath girder'],2.3)
 text(X(6820),Z(-800)-1.5,'working deck −800',2.2,blue)
 text(X(6820),Z(-950)+3,'well floor −950',2.2,dim)
}
{
 const t=r.transport,X=x=>271+(x-6125)/16,Y=y=>273-(y-6300)/16
 rect(X(6125),Y(7400),1525/16,1100/16,'#f2f5f3',ink)
 rect(X(7650),Y(7400),(8025-7650)/16,1100/16,'#e7e8e0',dim)
 plan(t.platform,X,Y,'#dbe8ec',blue)
 plan(t.quarterTurnSweep,X,Y,'none',red,'1.5 1')
 plan(t.cradlePlan,X,Y,'#a3c1ca',blue)
 plan(t.parkPlan,X,Y,'#e7b98f','#8e4c33')
 plan([7925,...t.shoeTransportY.slice(0,1),7975,t.shoeTransportY[1]],X,Y,'#e7b98f','#8e4c33')
 const [px,py]=t.quarterTurnPivot
 A.push('<circle cx="'+f(X(px))+'" cy="'+f(Y(py))+'" r="1.3" fill="'+red+'"/>')
 line(X(7320),Y(7035),X(7950),Y(7035),blue,.65)
 arrow(X(7950),Y(7095),X(7520),Y(7095),red)
 for(const q of t.workers.slice(0,2)){
  const [x,y]=q.centre
  A.push('<circle cx="'+f(X(x))+'" cy="'+f(Y(y))+'" r="'+f(w.joint.bodyRadius/16)+'" fill="none" stroke="'+blue+'" stroke-dasharray="1 1" stroke-width=".2"/>')
 }
 text(X(6125)+1,Y(7400)+3.5,'WELL 1525 × 1100',2.2,dim)
 text(X(6725)+1,Y(6450)-1,'600 × 900 deck',2.2,blue);text(X(6125)+2,Y(6660),'Ø'+String(2*w.joint.bodyRadius)+' body envelope',2.2,blue);line(X(6600),Y(6630),X(6725),Y(6750),blue,.2)
 text(X(7650)+1,Y(7400)+4,'GIRDER',2.2,dim)
 text(X(7650)+1,Y(7400)+7,'edge X7650',2.1,dim)
 text(X(7235),Y(7035)+4,'pivot',2.25,red)
 text(190,209,'OPEN-WELL WORKING SEQUENCE',2.4,blue,true)
 notes(190,213,[
  '1  prove pin down contact / capacity',
  '2  positively grip and raise shoe lock',
  '3  slide 130 south on retained ledge',
  '4  lift unloaded shoe into fitted gauge',
  '5  retract tool, turn within open well',
  '6  lower to independent landing cradle',
  'minimum hand reach +30.719',
  'turn-to-well +40.268',
  'shoe-body +72.444; tool-body +10.018',
  'no undergirder operator; actual task held',
  'local D depth trial 1800; min 1639.647',
  'RWT/HAD/MAT route not adopted'
 ],2.3,dim,4.2)
}
line(9,277,411,277,ink,.45)
text(9,282,'Source: native /10 stock + G120 retained T-base / cage · G121 collector, pin-first and rail host replay · actual HAD roof/well and archived MAT return.',2.4,dim)
text(9,287,'HELD: roof/MAT/weather reentry · 5 mm CE co-form · mast strength and serviceability · lower reversible transfer, pin/anchor and ground capacities · live task.',2.55,red,true)
text(9,292,'Dimensioned comparison — positive geometry is not structural adequacy, product qualification, physical acceptance or construction readiness.',2.4,ink)
text(411,292,'STR · G121 · 25 DEC 2026',2.5,ink,true,'end')
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="DejaVu Sans,Arial,sans-serif">'+A.join('\n')+'</svg>\n'
const outfile=new URL('court-east-positive-section.svg',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(outfile,svg)
else if(process.argv.includes('--check')){if(readFileSync(outfile,'utf8')!==svg)throw new Error('stale section: regenerate --write')}
else process.stdout.write(svg)
