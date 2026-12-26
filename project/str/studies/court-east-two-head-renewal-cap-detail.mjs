// G124 cap plan/section. True model/page mm scales; conditional comparison.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readSplitInputs,compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'
import {compileRenewalAnchorage,renewalAnchorageChoice} from './court-east-two-head-renewal-anchorage.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8')),hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const f=(x,p=3)=>Number.isFinite(x)?x.toFixed(p):'held',n=x=>+x.toFixed(4),e=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ink='#23383d',grey='#647479',steel='#245b74',light='#c4d9df',red='#a73c2d',pale='#efd9d1',green='#28695f',cream='#e8e4d9',white='#fff'
export const capDetailChoice={...renewalAnchorageChoice,plateX:[4245,4565]}
export function readRenewalCapDetailInputs(choice=capDetailChoice){
 const coupling=read('court-east-two-head-renewal-coupling-replay.json'),source=readSplitInputs(),split=compileSplit(source,splitBoxChoice)
 assert.equal(coupling.receipts.sourceFrame,split.receipts.structural,'Stale coupled frame')
 const trial=coupling.models.find(v=>v.trial.id==='k150-r10000');assert(trial)
 const cases=trial.rows.map(row=>({id:row.id,frame:row.frame,anchorage:compileRenewalAnchorage(row.frame,choice,source,split)}))
 return {coupling,trial:trial.trial,cases,rejected:compileRenewalAnchorage(trial.rows[0].frame,renewalAnchorageChoice,source,split),memberSide:split.candidate.memberSide}
}
export function renderRenewalCapDetail({coupling,trial,cases,rejected,memberSide}){
 assert(!coupling.physicalAcceptance&&!coupling.actualRenewalAccepted&&coupling.actualCapStiffness===null,'Held finite coupling required')
 assert(coupling.models.every(x=>x.rows.every(r=>!r.sourceStateCapMotionSpecified)),'Expected default motion comparison')
 assert.equal(hash([coupling.models.map(x=>x.trial),{},coupling.models]),coupling.receipts.capModes,'Stale coupling trial data')
 assert.equal(trial.id,'k150-r10000','Specified finite trial required')
 const bound=coupling.models.find(v=>v.trial.id===trial.id);assert.deepEqual(trial,bound.trial)
 assert.deepEqual(cases.map(c=>c.id),bound.rows.map(r=>r.id))
 for(const [j,c] of cases.entries()){
  assert.deepEqual(c.frame,bound.rows[j].frame,'Stale local actions')
  assert(!c.anchorage.structuralAcceptance&&!c.anchorage.actualPhysicalFit&&c.anchorage.receipts.physicalAnchorage===null,'Comparison only')
  assert.equal(c.anchorage.headSourceFrameReceipt,coupling.receipts.sourceFrame,'Stale head receipt')
  assert.equal(c.anchorage.sourceNativeIdentity,coupling.sourceIdentity,'Stale cap datum')
  assert.equal(c.anchorage.receipts.geometry,hash([c.anchorage.sourceNativeIdentity,c.anchorage.choice,c.anchorage.heads.map(h=>h.geometry)]),'Stale cap geometry')
  assert.equal(c.anchorage.receipts.conditionalWrench,hash([c.anchorage.headSourceFrameReceipt,c.anchorage.choice,c.anchorage.heads.map(h=>[h.centralContactTrial,h.keyDepthEndSensitivity])]),'Stale cap wrench')
 }
 const A=cases[0].anchorage,q=A.choice,h=A.heads[0].geometry,h2=A.heads[1].geometry,R=h.reserves,old=rejected.heads[0].geometry
 assert.equal(rejected.receipts.geometry,hash([rejected.sourceNativeIdentity,rejected.choice,rejected.heads.map(h=>h.geometry)]),'Stale rejected plate')
 for(const c of cases)assert.deepEqual(c.anchorage.heads.map(a=>a.geometry),A.heads.map(a=>a.geometry),'Signed geometry differs')
 const [cx,cy]=h.shaftCentreMm,cap=h.capPlan,P=h.platePlan,z=h.capZ[1],zb=h.plateZ[0],sz=h.capZ[0],o=[]
 const el=(tag,a,v)=>o.push('<'+tag+' '+Object.entries(a).map(([k,x])=>k+'="'+e(x)+'"').join(' ')+(v===undefined?'/>':'>'+e(v)+'</'+tag+'>'))
 const l=(x,y,X,Y,c=ink,w=.3,d='')=>el('line',{x1:n(x),y1:n(y),x2:n(X),y2:n(Y),stroke:c,'stroke-width':w,'stroke-dasharray':d})
 const r=(x,y,w,k,fill='none',c=ink,sw=.3,d='')=>{assert(w>=0&&k>=0);el('rect',{x:n(x),y:n(y),width:n(w),height:n(k),fill,stroke:c,'stroke-width':sw,'stroke-dasharray':d})}
 const circ=(x,y,R,fill,c=ink,d='')=>el('circle',{cx:n(x),cy:n(y),r:n(R),fill,stroke:c,'stroke-width':.35,'stroke-dasharray':d})
 const path=(v,c=ink,w=.3,d='')=>el('polyline',{points:v.map(a=>a.map(n).join(',')).join(' '),fill:'none',stroke:c,'stroke-width':w,'stroke-dasharray':d})
 const t=(x,y,v,size=3,c=ink,b=false,anchor='start')=>el('text',{x:n(x),y:n(y),'font-size':size,fill:c,'font-weight':b?'600':'400','text-anchor':anchor},v)
 const notes=(x,y,a,size=3,c=grey,step=4.6)=>a.forEach((v,i)=>t(x,y+i*step,v,size,c))
 const dh=(x,X,y,v)=>{l(x,y,X,y,grey,.22);for(const a of [x,X])l(a-1,y+1,a+1,y-1,grey,.24);t((x+X)/2,y-1.5,v,2.8,grey,false,'middle')}
 const dv=(x,y,Y,v)=>{l(x,y,x,Y,grey,.22);for(const a of [y,Y])l(x-1,a+1,x+1,a-1,grey,.24);el('text',{x:n(x-1.4),y:n((y+Y)/2),transform:'rotate(-90 '+n(x-1.4)+' '+n((y+Y)/2)+')','font-size':2.8,fill:grey,'text-anchor':'middle'},v)}
 const head=(x,y,a,b)=>{t(x,y,a,4.1,ink,true);t(x,y+5,b,3,grey)}
 const plan=(b,X,Y,fill,c=ink,d='')=>r(X(b[0]),Y(b[3]),X(b[2])-X(b[0]),Y(b[1])-Y(b[3]),fill,c,.3,d)
 r(0,0,594,420,white,'none');t(10,11,'OVID’S HOUSE  /  STRUCTURE',5,ink,true);t(10,21,'COURT PORTAL  ·  P28 / P29 POSITIVE CAP CONNECTION',6.2,ink,true)
 t(584,11,'G124  /  CONDITIONAL CAP WRENCH',4.2,red,true,'end');t(584,20,'A2 · mm / kN / kNm · NOT RELEASED FOR CONSTRUCTION',3.2,grey,false,'end')
 l(10,28,584,28,ink,.6);l(302,33,302,391,grey,.3);l(10,266,584,266,grey,.3)
 head(10,38,'A  CAP PLAN / COMMON FLUSH PLATE','1:3 · P28 shown; P29 same local geometry. Red circle = shaft projection.')
 {
  const X=x=>128+(x-cx)/3,Y=y=>156-(y-cy)/3
  plan(cap,X,Y,cream,grey);plan(P,X,Y,light,steel);circ(X(cx),Y(cy),h.shaftDiameterMm/6,'none',red,'2 1')
  l(X(cap[0]),Y(h.girderPlan[1]),X(cap[2]),Y(h.girderPlan[1]),grey,.25,'2 1')
  t(185,Y(h.girderPlan[1])-2,'Girder begins Y'+h.girderPlan[1],2.65,grey)
  l(X(old.platePlan[0]),Y(P[3]),X(old.platePlan[0]),Y(P[1]),red,.45,'1.5 1')
  for(const x of h.feet){const [a,b]=x.axis;plan([a-memberSide/2,b-memberSide/2,a+memberSide/2,b+memberSide/2],X,Y,steel,steel);circ(X(a),Y(b),x.circumscribedRadiusMm/3,'none',red,'1 1')}
  for(const v of h.ports){for(const k of v.strips)plan(k.rect,X,Y,green,green);const [x,y]=v.axisMm
   circ(X(x),Y(y),q.ductDiameterMm/6,white,steel);circ(X(x),Y(y),q.holeDiameterMm/6,white,ink);circ(X(x),Y(y),q.rodDiameterMm/6,steel);circ(X(x),Y(y),q.toolDiameterMm/6,'none',red,'1.4 1')}
  for(const k of h.keys)plan(k.plan,X,Y,pale,red)
  const worst=h.ports.reduce((a,b)=>a.ductShaftAdverseProjectionMm<b.ductShaftAdverseProjectionMm?a:b);plan(worst.ductSweptPlan,X,Y,'none',red,'2 1')
  dh(X(cap[0]),X(cap[2]),Y(cap[3])-4,f(cap[2]-cap[0],0)+' cap');dh(X(P[0]),X(P[2]),Y(P[3])-4,f(P[2]-P[0],0)+' plate')
  dv(X(cap[0])-7,Y(cap[3]),Y(cap[1]),f(cap[3]-cap[1],0)+' cap');dv(X(P[0])-4,Y(P[3]),Y(P[1]),f(P[3]-P[1],0)+' plate')
  dh(X(q.portX[0]),X(q.portX[1]),Y(cy+q.portOffsetYMm)-9,f(q.portX[1]-q.portX[0],0)+' ports')
  dv(X(P[2])+7,Y(cy+q.portOffsetYMm),Y(cy-q.portOffsetYMm),f(2*q.portOffsetYMm,0)+' port pitch')
  dh(X(h.feet[0].axis[0]),X(h.feet[1].axis[0]),Y(cy)+17,f(h.feet[1].axis[0]-h.feet[0].axis[0],0)+' feet')
  path([[X(h.feet[0].axis[0]),Y(cy)],[50,137],[36,137]],steel,.25);t(33,134,f(memberSide,0)+' RHS',2.8,steel)
  t(34,213,'Ø'+q.rodDiameterMm+'/'+q.holeDiameterMm+'/'+q.ductDiameterMm,2.8,steel);path([[44,209],[61,205],[X(q.portX[0]),Y(cy-q.portOffsetYMm)]],steel,.25)
  t(190,94,'Ø'+q.toolDiameterMm+' tool',2.8,red);path([[190,96],[182,99],[X(q.portX[1]),Y(cy+q.portOffsetYMm)]],red,.25)
  t(229,61,'GRID 1:20',3.2,ink,true)
  const Xg=x=>255+(x-cx)/20,Yg=y=>190-(y-cy)/20
  for(const F of [h,h2]){plan(F.capPlan,Xg,Yg,cream,grey);plan(F.platePlan,Xg,Yg,light,steel);circ(Xg(F.shaftCentreMm[0]),Yg(F.shaftCentreMm[1]),F.shaftDiameterMm/40,'none',red,'1 1');t(274,Yg(F.shaftCentreMm[1])+1,F.id,2.9,ink,true)}
  dv(233,Yg(h2.shaftCentreMm[1]),Yg(cy),f(h2.shaftCentreMm[1]-cy,0)+' centres')
  notes(229,211,[h.id+' Y'+cy,h2.id+' Y'+h2.shaftCentreMm[1],'Shaft X'+cx+' / Ø'+h.shaftDiameterMm,'Plate X'+q.plateX[0]+'–'+q.plateX[1],'Y ±'+q.plateHalfYMm,'Ports X'+q.portX[0]+'/'+q.portX[1],'Y ±'+q.portOffsetYMm],2.65,grey,4.8)
  t(10,260,'X'+old.platePlan[0]+' red dashed edge rejected; X'+P[0]+' comparative extension only. No cage/development credit.',3,red,true)
 }
 head(312,38,'B  HEAD / CAP / SHAFT SECTION','1:3 · X–Z at head centre; adjacent rod rows projected, not developed.')
 {
  const X=x=>442+(x-cx)/3,Z=v=>58+(z-v)/3,D=h.shaftDiameterMm/2
  r(X(cap[0]),Z(z),X(cap[2])-X(cap[0]),Z(sz)-Z(z),cream,grey,.35);r(X(cx-D),Z(sz),2*D/3,9,cream,grey,.3,'2 1')
  r(X(P[0]),Z(z),X(P[2])-X(P[0]),Z(zb)-Z(z),light,steel,.35)
  l(X(old.platePlan[0]),Z(z),X(old.platePlan[0]),Z(zb),red,.45,'1 1')
  for(const v of h.keys)r(X(v.plan[0]),Z(v.topZMm),X(v.plan[2])-X(v.plan[0]),Z(v.bottomZMm)-Z(v.topZMm),pale,red,.4)
  for(const F of h.feet){const x=F.axis[0];l(X(x),Z(z)-7,X(x),Z(z),steel,2);t(X(x),Z(z)-9,'X'+f(x,1),2.8,steel,false,'middle')}
  for(const x of q.portX){r(X(x-q.holeDiameterMm/2),Z(z),q.holeDiameterMm/3,Z(zb)-Z(z),white,grey,.25,'1 1');l(X(x),Z(z)+1,X(x),Z(zb)+9,grey,.35,'1 1')}
  l(X(cx),Z(z)-5,X(cx),Z(sz)+10,grey,.22,'2 1')
  dv(X(cap[0])-8,Z(z),Z(sz),f(z-sz,0)+' cap depth');dh(X(cap[0]),X(cap[2]),Z(sz)-3,f(cap[2]-cap[0],0)+' cap')
  dh(X(cx-D),X(cx+D),Z(sz)+12,'Ø'+h.shaftDiameterMm+' shaft')
  dv(X(P[2])+7,Z(z),Z(zb),f(q.plateThicknessMm,0)+' flush plate');dv(X(h.keys[1].plan[2])+8,Z(h.keys[1].topZMm),Z(h.keys[1].bottomZMm),f(q.keyDepthMm,0)+' key')
  // Do not draw a shaft pile length. Cap underside is actual shaft head datum.
  notes(353,186,['Cap top Z'+z+' / shaft datum Z'+sz+'.',
   f(R.minimumKeyConcreteDepthBelowMm,0)+' mm remaining concrete below key, not development.',
   'P28 plate projects past girder by '+f(-R.plateInGirderNominalMm,0)+' mm (cap distinct).',
   'Shaft projection adverse. No cap spread, tension, shear',
   'or reinforcement resistance inferred.'],3,grey,5)
  t(584,58,'Z'+z,2.8,grey,false,'end');t(584,Z(sz)+1,'Z'+sz,2.8,grey,false,'end')
 }
 head(10,278,'C  PORTS / COMPRESSION LANDS / KEY','1:2 · Y–Z through X'+q.portX[0]+' · only plate and key depth authored')
 {
  const X=y=>135+(y-cy)/2,Z=v=>301+(z-v)/2,k=h.keys.find(v=>v.axisMm[0]===q.portX[0]),ports=h.ports.filter(v=>v.axisMm[0]===q.portX[0])
  r(X(P[1]),Z(z),X(P[3])-X(P[1]),Z(k.bottomZMm-10)-Z(z),cream,grey,.25,'1 1');r(X(P[1]),Z(z),X(P[3])-X(P[1]),Z(zb)-Z(z),light,steel,.35)
  r(X(k.plan[1]),Z(k.topZMm),X(k.plan[3])-X(k.plan[1]),Z(k.bottomZMm)-Z(k.topZMm),pale,red,.4)
  for(const v of ports){const y=v.axisMm[1]
   r(X(y-q.holeDiameterMm/2),Z(z),q.holeDiameterMm/2,Z(zb)-Z(z),white,steel,.3);r(X(y-q.rodDiameterMm/2),Z(z),q.rodDiameterMm/2,Z(zb)-Z(z),steel,steel,.2)
   l(X(y-q.ductDiameterMm/2),Z(zb),X(y+q.ductDiameterMm/2),Z(zb),grey,.5,'1 1');dh(X(y-q.toolDiameterMm/2),X(y+q.toolDiameterMm/2),Z(z)-4,'Ø'+q.toolDiameterMm)
   l(X(y),Z(zb),X(y),Z(zb)+12,grey,.4,'1 1')
   for(const g of v.strips)l(X(g.rect[1]),Z(zb)+.5,X(g.rect[3]),Z(zb)+.5,green,.9)
  }
  dv(X(P[3])+8,Z(z),Z(zb),f(q.plateThicknessMm,0)+' plate');dv(X(k.plan[3])+8,Z(k.topZMm),Z(k.bottomZMm),f(q.keyDepthMm,0)+' key')
  dh(X(ports[0].axisMm[1]),X(ports[1].axisMm[1]),Z(z)+57,f(Math.abs(ports[1].axisMm[1]-ports[0].axisMm[1]),0)+' rod centres')
  t(135,365,'Green = '+q.stripXY[0]+' × '+q.stripXY[1]+' compression land; key '+q.keyXY[0]+' × '+q.keyXY[1]+'.',3,green,true,'middle')
  notes(12,373,['Rod Ø'+q.rodDiameterMm+' / hole Ø'+q.holeDiameterMm+' / duct Ø'+q.ductDiameterMm+'; socket Ø'+q.toolDiameterMm+' before frame welding only.',
   'Dashed continuation: actual rod/duct depth, reinforcement and tension development undefined.'],2.9,grey,4.7)
 }
 head(312,278,'D  SIGNED CAP ACTIONS / FIT HOLDS','Trial '+trial.translationKnPerMm[0]+' kN/mm · '+trial.rotationKnmPerRad[0]+' kNm/rad; not actual cap stiffness')
 {
  const col=[312,357,408,442,491,584],y=289;r(col[0],y,col[5]-col[0],10,cream,'none')
  for(const [j,a,b] of [[0,'STATE / HEAD','pressure / suction'],[1,'FOOT W / E','kN +comp / −T'],[2,'NET Fz','kN'],[3,'ROD T / LAND C','kN totals'],[4,'KEY Y PAIR / My TOP','kN / kNm on frame']]){t(col[j]+1,y+4,a,2.8,ink,true);t(col[j]+1,y+8,b,2.5,grey)}
  let nrow=0
  for(const c of cases)for(const H of c.anchorage.heads){const a=H.centralContactTrial,F=c.frame.heads.find(v=>v.id===H.id),yy=y+10+7*nrow++
   const W=F.feet.map(v=>v.reactionKn[2]),K=a.keyReactions.filter(v=>v.id.endsWith('-Y')).map(v=>v.forceKn[1])
   l(col[0],yy,col[5],yy,grey,.2);t(col[0]+1,yy+4.7,(c.id.endsWith('pressure')?'P':'S')+' / '+H.id,3,ink)
   t(col[1]+1,yy+4.7,W.map(v=>f(v,2)).join(' / '),2.9,W.some(v=>v<0)?red:ink,true)
   t(col[2]+1,yy+4.7,f(F.reactionOnFrameKn[2],2),2.9,F.reactionOnFrameKn[2]<0?red:ink)
   t(col[3]+1,yy+4.7,f(a.verticalContact.totalRodTensionKn,2)+' / '+f(a.verticalContact.totalStripCompressionKn,2),2.9,ink)
   t(col[4]+1,yy+4.7,K.map(v=>f(v,3)).join(' / ')+' · '+f(F.momentAtCapTopKnm[1],3),2.9,ink)
  }
  l(312,327,584,327,grey,.25)
  const rows=[
   ['X'+old.platePlan[0]+' rejected / X'+P[0]+' foot + toe reserve',f(old.reserves.minimumFootToeInPlateAfterTwoSettingsMm)+' / '+f(R.minimumFootToeInPlateAfterTwoSettingsMm)+' mm',red],
   ['Plate/cap / bare socket edge / post-frame tool',f(R.plateInCapAfterTwoSettingsMm)+' / '+f(R.minimumToolInPlateAfterTwoSettingsMm)+' / '+f(R.minimumPostFrameToolToFootToeMm)+' mm',red],
   ['Strip/duct coform / independently set',f(R.minStripCoformDuctReserveMm)+' / '+f(R.minStripIndependentDuctReserveMm)+' mm',red],
   ['Strip/key + toe coform / independently set',f(R.minimumStripKeyCoformWithToeMm)+' / '+f(R.minimumStripKeyIndependentWithToeMm)+' mm',red],
   ['Rod/hole radial / independent corner',f(h.rodHole.radialIndependentSettingReserveMm)+' / '+f(h.rodHole.axisIndependentCornerReserveMm)+' mm',red],
   ['Shaft projection: duct / foot / strip adverse',[R.minimumDuctShaftAdverseMm,R.minimumFootShaftAdverseMm,R.minimumStripShaftAdverseMm].map(x=>f(x,2)).join(' / ')+' mm',red]
  ]
  rows.forEach(([a,b,c],j)=>{const yy=333+j*6;l(312,yy+1.5,584,yy+1.5,grey,.15);t(313,yy,a,2.85,ink);t(583,yy,b,2.85,c,true,'end')})
  t(312,372,'HOLD: no independent fit; no post-frame socket access.',3.1,red,true)
  notes(312,378,['Co-jig relative radial offset < '+f(h.rodHole.strictMeasuredCoJigOffsetBelowMm,0)+' mm not measured; no key seating under uplift.',
   'No local plate, rod, land, key, cap, shaft, reinforcement or site resistance admitted.'],2.85,grey,4.5)
 }
 l(10,391,584,391,ink,.5);t(10,399,'SOURCE: exact signed k150/r10000 rows; finite unilateral centroid comparisons, no preload or contact law.',3.25,ink,true)
 t(10,406,'Native '+coupling.sourceIdentity.slice(0,12)+' / geometry '+A.receipts.geometry.slice(0,12)+' / modes '+coupling.receipts.capModes.slice(0,12),2.8,grey)
 t(584,406,'STR-FLOOR-PORTAL  ·  CAP CONNECTION  ·  A2 / 02',3.2,ink,true,'end')
 return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="594mm" height="420mm" viewBox="0 0 594 420" font-family="Arial, Helvetica, sans-serif">\n<title>G124 — positive cap connection comparison</title>\n'+o.join('\n')+'\n</svg>\n'
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const b=renderRenewalCapDetail(readRenewalCapDetailInputs()),u=new URL('court-east-two-head-renewal-cap-detail.svg',import.meta.url);if(process.argv.includes('--write'))writeFileSync(u,b);else if(process.argv.includes('--check'))assert.equal(readFileSync(u,'utf8'),b,'Stale cap detail drawing');else process.stdout.write(b)}
