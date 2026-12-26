// Source-fed G124 A1 comparison. No physical or structural acceptance.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readSplitInputs} from './court-east-two-head-split.mjs'
const n=x=>+x.toFixed(3),f=x=>Number.isFinite(x)?x.toFixed(2):'held'
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const ink='#26383c',grey='#65767a',steel='#235c76',light='#a5c1ce',stone='#dfddd4',red='#aa382b',pale='#f2d9d2',green='#47736c',water='#c4dce5'
export function renderSection({split,court,courtLoad,floor,access,decision}){
  assert(split&&!split.physicalAcceptance&&court&&!court.physicalAcceptance&&!floor.physicalAcceptance&&!access.physicalRenewalAccepted,'Comparison inputs required')
  assert.deepEqual(split.northSlot.proposedFaces,[floor.geometry.westFloorRect[2],floor.geometry.newStrip[0]],'Floor/receiver geometry stale')
  assert.deepEqual(split.northSlot.ribSweep.stripY,[floor.geometry.newStrip[1],floor.geometry.newStrip[3]],'Rib y limits stale')
  assert.deepEqual(access.candidate,split.candidate,'Access choice stale')
  const a=[],el=(tag,attrs,t)=>a.push('<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+esc(v)+'"').join(' ')+(t===undefined?'/>':'>'+esc(t)+'</'+tag+'>'))
  const line=(x,y,X,Y,c=ink,w=.35,d='')=>el('line',{x1:n(x),y1:n(y),x2:n(X),y2:n(Y),stroke:c,'stroke-width':w,'stroke-dasharray':d})
  const rect=(x,y,w,h,fill='none',c=ink,sw=.35,d='')=>{if(w<=0||h<=0)return;el('rect',{x:n(x),y:n(y),width:n(w),height:n(h),fill,stroke:c,'stroke-width':sw,'stroke-dasharray':d})}
  const poly=(p,fill,c=ink,w=.35)=>el('polygon',{points:p.map(q=>q.map(n).join(',')).join(' '),fill,stroke:c,'stroke-width':w})
  const path=(p,c=ink,w=.35,d='')=>el('polyline',{points:p.map(q=>q.map(n).join(',')).join(' '),fill:'none',stroke:c,'stroke-width':w,'stroke-dasharray':d})
  const circle=(x,y,r,fill,c=ink,d='')=>el('circle',{cx:n(x),cy:n(y),r:n(r),fill,stroke:c,'stroke-width':.3,'stroke-dasharray':d})
  const txt=(x,y,t,size=3.2,c=ink,b=false,anchor='start')=>el('text',{x:n(x),y:n(y),'font-size':size,fill:c,'font-weight':b?'600':'400','text-anchor':anchor},t)
  const notes=(x,y,rows,size=3.1,c=grey,g=4.8)=>rows.forEach((t,i)=>txt(x,y+i*g,t,size,c))
  const dimH=(x,X,y,t)=>{line(x,y,X,y,grey,.23);for(const v of [x,X])line(v-1,y+1,v+1,y-1,grey,.23);txt((x+X)/2,y-1.25,t,2.8,grey,false,'middle')}
  const dimV=(x,y,Y,t)=>{line(x,y,x,Y,grey,.23);for(const v of [y,Y])line(x-1,v+1,x+1,v-1,grey,.23);el('text',{x:n(x-1.7),y:n((y+Y)/2),transform:'rotate(-90 '+n(x-1.7)+' '+n((y+Y)/2)+')','font-size':2.8,fill:grey,'text-anchor':'middle'},t)}
  const head=(x,y,t,sub)=>{txt(x,y,t,4.2,ink,true);txt(x,y+5.2,sub,3,grey)}
  const plan=(b,X,Y,fill,c=ink,d='')=>rect(X(b[0]),Y(b[3]),X(b[2])-X(b[0]),Y(b[1])-Y(b[3]),fill,c,.33,d)
  const yz=(b,Y,Z,fill,c=ink,d='')=>rect(Y(b[1]),Z(b[5]),Y(b[4])-Y(b[1]),Z(b[2])-Z(b[5]),fill,c,.33,d)
  const clip=(b,l)=>[Math.max(b[0],l[0]),Math.max(b[1],l[1]),Math.min(b[2],l[2]),Math.min(b[3],l[3])]
  const bp=b=>[b[0],b[1],b[3],b[4]]
  const s=readSplitInputs(),stock=[...s.native.stock.units,...s.native.stock.closures],q=split.candidate,grid=s.grid,had=s.had
  rect(0,0,841,594,'white','none');txt(10,12,'OVID’S HOUSE  /  STRUCTURE',5,ink,true)
  txt(10,22,'COURT PORTAL  ·  INDEPENDENT TWO-HEAD SUPPORT',6.5,ink,true)
  txt(831,12,'G124  /  FINITE ALTERNATIVES',4.6,red,true,'end')
  txt(831,22,'A1 · mm / kN · NOT RELEASED FOR CONSTRUCTION',3.4,grey,false,'end')
  line(10,28,831,28,ink,.6);line(260,32,260,559,grey,.3);line(520,32,520,559,grey,.3);line(265,300,831,300,grey,.3)
  head(10,38,'A  SPLIT RECEIVER / Y–Z SECTION','1:20 · projected spatial bars; actual P28 / P29 retained')
  {
    const Y=y=>36+(y-7550)/20,Z=z=>465-(z+750)/20,ry=[7550,10190]
    rect(Y(ry[0]),Z(s.native.stock.zMm[1]),Y(ry[1])-Y(ry[0]),(s.native.stock.zMm[1]-s.native.stock.zMm[0])/20,stone,grey,.25)
    for(const [z,label] of [[0,'GROUND FFL'],[3100,'GROUND CEILING'],[s.native.geometry.firstFfl,'FIRST FFL'],[6620,'UPPER CEILING TOP']]){
      line(Y(ry[0]),Z(z),Y(ry[1]),Z(z),grey,.25,'2 1');txt(Y(ry[1])+1,Z(z)+.8,label,2.7,grey)
    }
    for(const id of split.headIds){const h=grid.heads.find(v=>v.id===id);assert(h);const y=h.xy[1],w=h.capXY[1]
      yz([h.xy[0]-h.capXY[0]/2,y-w/2,h.capZ[0],h.xy[0]+h.capXY[0]/2,y+w/2,h.capZ[1]],Y,Z,stone)
      rect(Y(y-h.shaftDiameter/2),Z(h.capZ[0]),h.shaftDiameter/20,10,stone,grey,.33,'2 1')
      txt(Y(y),Z(h.capZ[0])+15,id,3.5,ink,true,'middle');line(Y(y),Z(-980),Y(y),Z(6900),grey,.22,'2 2')
    }
    for(const b of split.bars)line(Y(b.aPoint[1]),Z(b.aPoint[2]),Y(b.bPoint[1]),Z(b.bPoint[2]),steel,Math.max(.24,q.memberSide/20*.42))
    for(const box of split.rigidBoxes??[])yz(box.box,Y,Z,light,steel)
    for(const neck of split.necks){yz(neck.box,Y,Z,pale,red);txt(Y((neck.box[1]+neck.box[4])/2)+2,Z((neck.box[2]+neck.box[5])/2),neck.width+'×'+neck.depth,3,red,true)}
    for(const v of split.geometry.crossings)for(const b of v.shoes)yz(b,Y,Z,light,steel)
    for(const [i,z] of s.guide.rows[0].rowZMm.entries()){const y=split.loadPointXyMm[1];line(Y(y)+2,Z(z),Y(9700),Z(z),steel,.25);txt(Y(9700)+1,Z(z)+.8,'guide '+(i+1)+' @'+z,3,steel)}
    const hs=split.headIds.map(id=>grid.heads.find(v=>v.id===id).xy[1]);dimH(Y(hs[0]),Y(hs[1]),489,(hs[1]-hs[0])+' head centres')
    dimV(29,Z(q.bottomCouplerZ),Z(q.topCouplerZ),(q.topCouplerZ-q.bottomCouplerZ)+' through-carrier')
    const g=split.geometry.crossings
    // One actual retained lower box and separate non-load inspection cap.
    const k=access.access.find(v=>v.id==='neck-0-low-closed-transition')
    txt(171,286,'A2  EXTERNAL INSPECTION · 1:10',3.2,ink,true)
    const Ax=x=>171+(x-3600)/10,Az=z=>345-(z-2600)/10
    const xz=(b,fill,c,d='')=>rect(Ax(b[0]),Az(b[5]),Ax(b[3])-Ax(b[0]),Az(b[2])-Az(b[5]),fill,c,.35,d)
    xz(k.permanentClosedBox,light,steel);xz(k.originalSocket,'none',red,'1 1')
    xz(k.fullToolPocket,'none',green,'2 1');xz(k.inspectionOutsideRecess,'none',green,'1 1')
    xz(k.inspectionCap,green,green)
    line(Ax(3600),Az(3100),Ax(4440),Az(3100),grey,.3,'2 1')
    dimH(Ax(k.inspectionFace[0]),Ax(k.permanentClosedBox[0]),Az(2720),'100')
    dimV(170,Az(k.fullToolPocket[2]),Az(k.fullToolPocket[5]),'201.4')
    notes(171,351,['Red: rejected original socket.','Green: non-load inspection only.','Lower Z2890 +109.3 headroom.','Permanent box never unbolted.','East seat: separate loaded witness held.'],2.9,grey)
    notes(12,504,[`Bare frame ${f(split.massKg)} kg; guide link ${f(split.link.lengthMm)} mm.`,
      `Existing south reserve ${f(g[0].nearestFloor[0].marginMm)}; north old ${f(g[1].nearestFloor[0].marginMm)} mm.`,
      'Closed boxes shown blue; neither row may be released.',
      `New north floor reserve ${f(floor.geometry.reserve.neckFloorMm)} mm (4 movement).`,
      'Load and rotation go to both heads; no floor support credit.',
      'Connection, shaft, whole-house and release holds retained.'],3.1,grey,5.2)
  }
  head(270,38,'B  FLOOR / SPLIT TOOL APPROACH','1:10 · native stock, wall core and access plan')
  {
    const lim=[3800,7660,4780,10150],X=x=>284+(x-lim[0])/10,Y=y=>294-(y-lim[1])/10
    for(const p of stock.filter(p=>p.id!=='over-loggia/P1')){const b=clip(p.rect,lim);if(b[0]<b[2]&&b[1]<b[3])plan(b,X,Y,p.kind?light:stone,grey)}
    const wall=had.upperWalls.find(w=>w.id==='rear-west-return'),core=[wall.structuralCore[0],wall.a[1],wall.structuralCore[1],wall.b[1]]
    plan(clip(core,lim),X,Y,'none',ink,'2 1')
    for(const id of split.headIds){const h=grid.heads.find(v=>v.id===id),[x,y]=h.xy;plan(clip([x-h.capXY[0]/2,y-h.capXY[1]/2,x+h.capXY[0]/2,y+h.capXY[1]/2],lim),X,Y,'none',green,'2 2');circle(X(x),Y(y),h.shaftDiameter/20,'none',green,'2 2')}
    for(const box of split.rigidBoxes??[])plan(clip(bp(box.box),lim),X,Y,'none',steel,'2 1')
    for(const v of split.geometry.crossings){plan(bp(v.box),X,Y,pale,red);for(const shoe of v.shoes)plan(bp(shoe),X,Y,'none',steel,'2 1');for(const tool of v.socket)plan(clip(bp(tool),lim),X,Y,'none',red,'1 1')}
    const west=floor.geometry.westFloorRect,east=floor.geometry.oldFloorRect
    for(const panel of floor.geometry.panels)plan(clip(panel.rect,lim),X,Y,stone,green)
    plan(clip(floor.geometry.closure,lim),X,Y,light,steel)
    plan(clip(floor.geometry.newStrip,lim),X,Y,'none',green,'2 1')
    line(X(east[0]),Y(8867.5),X(east[0]),Y(9400.4),red,.32,'1 1')
    dimH(X(west[2]),X(floor.geometry.newStrip[0]),Y(9300),f(floor.geometry.newGapMm)+' throat')
    dimV(281,Y(9400.4),Y(8867.5),'532.9 new north panel')
    notes(390,80,['X4540 north bearing face','100 new strip to grid','X4441.25 old face dotted','10 transverse field joint'],3.2,green)
    notes(390,56,['Grey  native floor','Blue  formed closures','Dashed  tool / head','Red  finite carriers'],3.2)
    notes(390,100,['Old north crossing −32.00 mm'],2.9,red)
    txt(390,108,'B2  NORTH NECK / X–Z · 1:5',3.4,ink,true)
    const A=x=>392+(x-4240)/5,B=z=>231-(z-3200)/5
    const cut=(x0,x1,z0,z1,fill,c=ink,d='')=>rect(A(x0),B(z1),A(x1)-A(x0),B(z0)-B(z1),fill,c,.3,d)
    const [lo,hi]=floor.geometry.floorZ,[w,e]=split.northSlot.proposedFaces
    cut(4240,w,lo,hi,stone,grey);cut(e,4780,lo,hi,stone,grey)
    cut(e,e+100,3200,lo,'none',green,'2 1')
    const b=floor.geometry.neck;cut(b[0],b[2],q.neckLowZ,q.neckHighZ,pale,red)
    line(A(floor.geometry.oldFloorRect[0]),B(hi+30),A(floor.geometry.oldFloorRect[0]),B(lo-30),red,.3,'1 1')
    dimH(A(w),A(e),B(3780)+3,'throat '+f(e-w))
    dimH(A(e),A(e+100),B(3310),'100 ledge')
    dimH(A(w),A(b[0]),B(3420),'52.5')
    notes(390,241,['West edge retained. X4540 new rib.','4.5 mm after 2 settings, 4 motion and toe.','Lower rib and wall replacement unqualified.'],2.9,grey)
    notes(390,267,['Ø57.4 socket sweep projected.','Blue dashed = closed box footprint.'],3)
  }
  head(530,38,'C  COURTYARD RELOCATION / PLAN','1:20 · rejected receiving territory')
  {
    const g=court.geometry,X=x=>555+(x-4250)/20,Y=y=>254-(y-4250)/20
    plan(g.court,X,Y,'none',ink)
    plan(g.water.inlet,X,Y,water,steel)
    plan(g.stage,X,Y,'none',green,'2 1')
    plan(g.water.coverStage,X,Y,'none',red,'1 1')
    for(const h of g.heads){
      plan(h.head.cap,X,Y,stone,grey)
      circle(X(h.head.xy[0]),Y(h.head.xy[1]),h.head.shaftDiameterMm/40,'none',grey)
      plan(h.leg.rect,X,Y,pale,red)
      plan(h.pocket.rect,X,Y,'none',red,'1 1')
      for(const d of h.ducts){plan(d.box,X,Y,'none',steel);plan(d.tool,X,Y,'none',red,'1 1')}
      txt(X(h.head.xy[0])+2,Y(h.head.xy[1])+2,h.id,3,ink,true)
    }
    dimV(545,Y(g.heads[0].head.xy[1]),Y(g.heads[1].head.xy[1]),(g.heads[1].head.xy[1]-g.heads[0].head.xy[1])+' head centres')
    notes(741,85,['RWT inlet / deck','Dashed green: dry stage','Dashed red: cover renewal','Red posts and access','No adopted obstruction'],3.1)
    notes(530,267,['Lowered caps clear inlet vertically only; new pedestals penetrate occupied deck.','North leg / cover sweep and roof link still fail.'],3.1,red)
  }
  head(270,310,'D  COURTYARD TRANSFER / Y–Z SECTION','1:5 · two signed guide rows; transferred roof plane')
  {
    const l=court.geometry.links,Y=y=>287+(y-7420)/5,Z=z=>493-(z-6500)/5
    const rows=l.roofStepped[1].checks
    path(rows.map(p=>[Y(p.at[1]),Z(p.undersideMm)]),grey,1)
    for(const r of l.straight)path(r.map(p=>[Y(p[1]),Z(p[2])]),red,1,'2 1')
    for(const r of l.stepped)path(r.map(p=>[Y(p[1]),Z(p[2])]),steel,8)
    line(Y(7420),Z(6620),Y(8130),Z(6620),grey,.35,'2 1')
    line(Y(7750),Z(6480),Y(7750),Z(7060),grey,.3,'2 1')
    dimH(Y(7510),Y(8082.5),509,'572.5 guide offset')
    dimV(438,Z(6680),Z(6840),'160 mast rows')
    dimV(280,Z(6570),Z(6710),'140 receiver rows')
    notes(270,521,['Straight upper link: −102.72 mm adverse.','Stepped 40 stock: −8.06 mm north roof reserve.','Larger resisting stock worsens roof / ceiling.','No opening or roof geometry silently moved.'],3.1,red)
  }
  head(530,310,'E  NORTH COURT CAP / X–Z SECTION','1:10 · lower receiving and renewal duty')
  {
    const g=court.geometry,h=g.heads[1],X=x=>545+(x-4250)/10,Z=z=>482-(z+1145)/10
    const section=(r,z,fill,c=ink,d='')=>rect(X(r[0]),Z(z[1]),X(r[2])-X(r[0]),Z(z[0])-Z(z[1]),fill,c,.35,d)
    section(h.head.cap,h.head.capZ,stone)
    section([h.head.xy[0]-200,0,h.head.xy[0]+200,0],[-1335,-1145],stone,grey,'2 1')
    section(h.pedestal.rect,h.pedestal.z,stone)
    section(h.plate.rect,h.plate.z,steel)
    section(h.leg.rect,[-180,500],light,steel)
    for(const d of h.ducts){const x=d.axis[0];line(X(x),Z(-160),X(x),Z(-575),red,.75);line(X(x),Z(-575),X(x),Z(-650),red,.5,'1 1');section(d.tool,d.toolZoneZ,'none',red,'1 1');section(d.toe,[-180,-160],red)}
    section(h.head.cap,[-522.5,-206.25],'none',steel,'2 1')
    dimV(537,Z(-575),Z(-180),'395 new pedestal')
    dimH(X(h.head.cap[0]),X(h.head.cap[2]),Z(-1180),'600 cap')
    notes(620,343,['400 shaft: no resistance assigned.','Two signed anchor rows / surviving toe.','Dashed inlet / deck vertical extent.','Recess and deck penetration still held.'],3.2,grey)
    notes(620,394,['Permanent cap lower than inlet.','No independent support inferred','from the withdrawn anchorage.','Anchor development below cap datum not designed.'],3.2,red)
  }
  notes(530,510,['F  DECISION / NO RELEASE',...decision],3.3,red,5.2)
  line(10,560,831,560,ink,.5)
  txt(10,570,'Source: actual /10 native floor budget + authored current grid, HAD, MAT, RWT and roof geometry.',3.2,grey)
  txt(10,577,'Alternatives are pre-site comparisons; no product, cap, cage, foundation, worker or construction qualification.',3.2,grey)
  txt(831,570,'A1  /  841 × 594 mm  /  PRINT AT 100%',3.2,grey,false,'end')
  line(781,578,831,578,ink,.5);for(let x=781;x<=831;x+=10)line(x,576,x,580,ink,.35)
  txt(831,585,'50 mm paper check',2.8,grey,false,'end')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="841mm" height="594mm" viewBox="0 0 841 594" font-family="Arial,Helvetica,sans-serif">'+a.join('\n')+'</svg>\n'
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {compileSplit,splitBoxChoice}=await import('./court-east-two-head-split.mjs')
 const {compileTwoHeadAccess}=await import('./court-east-two-head-access.mjs')
 const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
 const split=compileSplit(readSplitInputs(),splitBoxChoice)
 const court=read('court-east-two-head-court-replay.json'),courtLoad=read('court-east-two-head-court-load-replay.json'),floor=read('court-east-two-head-floor-replay.json'),access=read('court-east-two-head-access-replay.json')
 assert.deepEqual(access,compileTwoHeadAccess(),'Stale access replay')
 const decision=['Independent head frame is an elastic comparison only.','X4540 formed rib and two new plank units are necessary.','Permanent boxes; external non-load inspection only.','No release until independent anchor/rotation, wall and dry-access proof.','Relocated courtyard route rejected by occupied interfaces.']
 const out=renderSection({split,court,courtLoad,floor,access,decision}),target=new URL('court-east-two-head-section.svg',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(target,out)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(target,'utf8'),out,'Stale two-head section')
 else console.log(out)
}
