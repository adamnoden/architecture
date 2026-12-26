// G124 A2 retained rail detail: true model-to-page mm scales, held comparison.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {compileRenewalAxis,readRenewalAxisInputs} from './court-east-two-head-renewal-axis.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const f=(x,p=3)=>Number.isFinite(x)?x.toFixed(p):'held',n=x=>+x.toFixed(4),e=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ink='#23373c',grey='#5c6c70',steel='#245b74',light='#c4d9df',red='#a73b2d',pale='#f0d9d1',green='#27675e',cream='#e9e5d7',white='#fff'
export function readRenewalDetailInputs(){const s=readRenewalAxisInputs();return {axis:compileRenewalAxis(s),coupling:read('court-east-two-head-renewal-coupling-replay.json'),renewal:s.source.renewal,priorPinReceipt:s.stored.receipts.pinElastic}}
export function renderRenewalDetail({axis,coupling,renewal,priorPinReceipt}){
 assert(axis.exactSelectedPinGeometryCurrent&&!axis.releaseAuthority&&!axis.actualIndependentSupportVerified,'Held retained axis geometry required')
 assert(!coupling.physicalAcceptance&&!coupling.actualRenewalAccepted&&coupling.actualCoupledGridFlexibility===null,'Held coupled model required')
 assert.equal(coupling.receipts.pin,priorPinReceipt,'Unbound coupled pin receipt')
 assert(coupling.models.every(x=>x.rows.every(r=>!r.sourceStateCapMotionSpecified)),'Drawing expects default no-imposed-motion trial replay')
 const modes=createHash('sha256').update(JSON.stringify([coupling.models.map(x=>x.trial),{},coupling.models])).digest('hex')
 assert.equal(coupling.receipts.capModes,modes,'Stale coupled trial modes')
 const q=axis.detail,m=axis.measuredCojigSensitivity,i=axis.independentSetting,I=axis.installation,g=m.gap,S=renewal.candidate.seat,seat=renewal.seat,lock=seat.lockGeometry
 assert.equal(coupling.gapFactoredConditionalMm,g.priorConditionalFactoredRemainingAfterKnownElasticMm,'Stale factored gap')
 assert.equal(q.fittedThroatMm,renewal.transport.adverseThroatMm,'Stale throat')
 assert.equal(q.fittedTransportGaugeMm,renewal.transport.fittedGaugeMm,'Stale fitted gauge')
 assert.equal(m.slot.straightHalfLengthMm,(q.slotWidthXmm-q.slotHeightZmm)/2,'Stale slot geometry')
 assert.deepEqual(q.oldSeatBodyBox,seat.bodyBox,'Stale seat')
 const o=[],el=(tag,a,t)=>o.push('<'+tag+' '+Object.entries(a).map(([k,v])=>k+'="'+e(v)+'"').join(' ')+(t===undefined?'/>':'>'+e(t)+'</'+tag+'>'))
 const l=(x,y,X,Y,c=ink,w=.3,d='')=>el('line',{x1:n(x),y1:n(y),x2:n(X),y2:n(Y),stroke:c,'stroke-width':w,'stroke-dasharray':d})
 const r=(x,y,w,h,fill='none',c=ink,sw=.3,d='')=>{assert(w>=0&&h>=0);el('rect',{x:n(x),y:n(y),width:n(w),height:n(h),fill,stroke:c,'stroke-width':sw,'stroke-dasharray':d})}
 const p=(v,fill,c=ink,w=.3,d='')=>el('polygon',{points:v.map(a=>a.map(n).join(',')).join(' '),fill,stroke:c,'stroke-width':w,'stroke-dasharray':d})
 const path=(v,c=ink,w=.3)=>el('polyline',{points:v.map(a=>a.map(n).join(',')).join(' '),fill:'none',stroke:c,'stroke-width':w})
 const circ=(x,y,R,fill,c=ink)=>el('circle',{cx:n(x),cy:n(y),r:n(R),fill,stroke:c,'stroke-width':.3})
 const t=(x,y,v,size=3,c=ink,b=false,anchor='start')=>el('text',{x:n(x),y:n(y),'font-size':size,fill:c,'font-weight':b?'600':'400','text-anchor':anchor},v)
 const notes=(x,y,v,size=3,c=grey,step=4.7)=>v.forEach((a,j)=>t(x,y+j*step,a,size,c))
 const dh=(x,X,y,v)=>{l(x,y,X,y,grey,.22);for(const a of [x,X])l(a-1,y+1,a+1,y-1,grey,.24);t((x+X)/2,y-1.4,v,2.8,grey,false,'middle')}
 const dv=(x,y,Y,v)=>{l(x,y,x,Y,grey,.22);for(const a of [y,Y])l(x-1,a+1,x+1,a-1,grey,.24);el('text',{x:n(x-1.5),y:n((y+Y)/2),transform:'rotate(-90 '+n(x-1.5)+' '+n((y+Y)/2)+')','font-size':2.8,fill:grey,'text-anchor':'middle'},v)}
 const arr=(x,y,X,Y,c=red)=>{l(x,y,X,Y,c,.45);const a=Math.atan2(Y-y,X-x);p([[X,Y],[X-2.3*Math.cos(a-.5),Y-2.3*Math.sin(a-.5)],[X-2.3*Math.cos(a+.5),Y-2.3*Math.sin(a+.5)]],c,c,.15)}
 const head=(x,y,a,b)=>{t(x,y,a,4.1,ink,true);t(x,y+5,b,3,grey)}
 const yz=(b,Y,Z,fill,c=ink,d='')=>r(Y(b[1]),Z(b[5]),Y(b[4])-Y(b[1]),Z(b[2])-Z(b[5]),fill,c,.3,d)
 const mid=(a,b)=>(a+b)/2,C=q.pinCentreMm,top=mid(...seat.bearingTopZByX),cut=mid(q.shoeReliefCornersMm[0][2],q.shoeReliefCornersMm[2][2])
 const H=renewal.pin.railTube[1],wall=renewal.pin.railTube[2],railTop=top+H,ledge=renewal.fork.ledgeTopVertices
 const lz=y=>mid(ledge[0][2],ledge[2][2])+(y-ledge[0][1])*(ledge[1][2]-ledge[0][2])/(ledge[1][1]-ledge[0][1])
 const shoe=[[seat.bodyBox[1],lz(seat.bodyBox[1])],[seat.bodyBox[1],top],[q.shoeReliefPlanMm[1],top],[q.shoeReliefPlanMm[1],cut],[seat.bodyBox[4],cut],[seat.bodyBox[4],lz(seat.bodyBox[4])]]
 function pin(Y,Z,cropTop=railTop){
  yz([C[0],q.railYmm[0],top,C[0],q.railYmm[1],cropTop],Y,Z,light,steel)
  const it=Math.min(railTop-wall,cropTop)
  r(Y(q.railYmm[0]+wall),Z(it),Y(q.railYmm[1]-wall)-Y(q.railYmm[0]+wall),Z(top+wall)-Z(it),white,steel,.25)
  for(const b of q.cheekBoxes){yz(b,Y,Z,light,steel);const z=q.slotCentreMm[2],h=q.slotHeightZmm;r(Y(b[1]),Z(z+h/2),Y(b[4])-Y(b[1]),Z(z-h/2)-Z(z+h/2),white,steel,.25)}
  const sr=q.sleeveOuterMm/2,br=q.sleeveBoreMm/2,z=q.sleeveCentreMm[2]
  r(Y(q.sleeveYmm[0]),Z(z+sr),Y(q.sleeveYmm[1])-Y(q.sleeveYmm[0]),Z(z-sr)-Z(z+sr),light,steel,.35)
  r(Y(q.sleeveYmm[0]),Z(z+br),Y(q.sleeveYmm[1])-Y(q.sleeveYmm[0]),Z(z-br)-Z(z+br),white,steel,.25)
  const pr=q.pinDiameterMm/2;r(Y(q.pinYmm[0]),Z(C[2]+pr),Y(q.pinYmm[1])-Y(q.pinYmm[0]),Z(C[2]-pr)-Z(C[2]+pr),steel,steel,.25)
  q.retainerBoxes.forEach(b=>yz(b,Y,Z,steel,steel));l(Y(q.pinYmm[0]-4),Z(C[2]),Y(q.pinYmm[1]+4),Z(C[2]),grey,.18,'1.5 1')
 }
 r(0,0,594,420,white,'none');t(10,11,'OVID’S HOUSE  /  STRUCTURE',5,ink,true);t(10,21,'COURT PORTAL  ·  RETAINED EAST RAIL / RENEWAL LIMITS',6.2,ink,true)
 t(584,11,'G124  /  SOURCE-BOUND COMPARISON',4.2,red,true,'end');t(584,20,'A2 · mm / kN · NOT RELEASED FOR CONSTRUCTION',3.2,grey,false,'end')
 l(10,28,584,28,ink,.6);l(302,33,302,390,grey,.3);l(10,220,584,220,grey,.3)
 head(10,38,'A  PERMANENT CAPTURE & WITHDRAWABLE SHOE','1:2 · Y–Z through X'+C[0]+' · locked shoe and withdrawal outline')
 {
  const Y=y=>26+(y-q.returnBox[1])/2,Z=z=>70-(z-railTop)/2
  yz(q.returnBox,Y,Z,light,steel);const drop=[...q.permanentDropBox];drop[5]=railTop+15;yz(drop,Y,Z,light,steel)
  l(Y(drop[1]),Z(drop[5])+2,Y(drop[4]),Z(drop[5])+2,white,.8)
  p([[Y(ledge[0][1]),Z(lz(ledge[0][1]))],[Y(ledge[1][1]),Z(lz(ledge[1][1]))],[Y(ledge[1][1]),Z(renewal.fork.ledgeBox[2])],[Y(ledge[0][1]),Z(renewal.fork.ledgeBox[2])]],light,steel)
  pin(Y,Z);p(shoe.map(([y,z])=>[Y(y),Z(z)]),pale,red,.4)
  p(shoe.map(([y,z])=>[Y(y-seat.slideSouthMm),Z(z-seat.slideDownMm)]),'none',red,.42,'2 1')
  const eye=seat.pickupXY[1];r(Y(eye-S.collarMm/2),Z(lock.collarEngagedZ[1]),Y(eye+S.collarMm/2)-Y(eye-S.collarMm/2),Z(lock.collarEngagedZ[0])-Z(lock.collarEngagedZ[1]),red,red,.25)
  arr(Y(eye+10),Z(lz(eye)-9),Y(eye+10-seat.slideSouthMm),Z(lz(eye)-9-seat.slideDownMm))
  dh(Y(q.railYmm[0]),Y(q.railYmm[1]),Z(railTop)-5,f(q.railYmm[1]-q.railYmm[0],0)+' rail')
  dv(Y(q.railYmm[1])+11,Z(railTop),Z(top),f(H,0)+' rail')
  dh(Y(seat.bodyBox[1]-seat.slideSouthMm),Y(seat.bodyBox[1]),Z(q.returnBox[2])+13,f(seat.slideSouthMm,0)+' slide / −'+f(seat.slideDownMm,0))
  dh(Y(C[1]),Y(mid(q.permanentDropBox[1],q.permanentDropBox[4])),Z(q.returnBox[2])+13,f(mid(q.permanentDropBox[1],q.permanentDropBox[4])-C[1],0)+' eccentric')
  path([[Y(q.pinYmm[1]),Z(C[2])],[229,103],[232,103]],steel,.25);t(234,104,'Retained pin',3,steel)
  t(14,128,'Locked shoe',3,red,true);path([[35,126],[59,126],[Y(seat.bodyBox[1]+10),Z(top)]],red,.25)
  t(Y(drop[1]),Z(drop[5])-3,'Drop to Z'+f(q.permanentDropBox[5],0),2.7,steel)
  path([[Y(seat.bodyBox[4]),Z(cut)],[205,128],[208,128]],red,.25);t(210,129,f(top-cut,0)+' relief',2.9,red)
  t(14,179,'CAPTURED SHOE ONLY',3.5,red,true)
  notes(14,185,[f(q.fittedTransportGaugeMm,3)+' fitted gauge / '+f(q.fittedThroatMm,0)+' adverse throat; '+f(q.fittedThroatMm-q.fittedTransportGaugeMm,3)+' arithmetic gap.',
   'Permanent drop, pin, cheeks, return and west receiver remain in place.',
   'Independent same-state rail support and both contact faces must be proved first.',
   'No underbeam worker, temporary shore or rail load on extraction tool.'],3.05,grey,5.1)
 }
 head(312,38,'B  FULL FINITE PIN AXIS','2:1 · Y–Z through X'+C[0]+' · assembly pose before positive contact')
 {
  const Y=y=>322+2*(y-q.pinYmm[0]),crop=q.cheekZmm[1]+5,Z=z=>87+2*(crop-z)
  pin(Y,Z,crop);l(Y(q.railYmm[0]),Z(crop),Y(q.railYmm[1]),Z(crop),grey,.35,'2 1')
  dh(Y(q.pinYmm[0]),Y(q.pinYmm[1]),55,f(q.pinYmm[1]-q.pinYmm[0],0)+' retained pin')
  dh(Y(q.cheekYmm[0][0]),Y(q.cheekYmm[1][1]),62,f(q.cheekYmm[1][1]-q.cheekYmm[0][0],0)+' outer cheek span')
  dh(Y(q.cheekYmm[0][1]),Y(q.cheekYmm[1][0]),69,f(q.cheekYmm[1][0]-q.cheekYmm[0][1],0)+' clear span')
  dh(Y(q.sleeveYmm[0]),Y(q.sleeveYmm[1]),76,f(q.sleeveYmm[1]-q.sleeveYmm[0],0)+' integral sleeve')
  dv(Y(q.pinYmm[1])+12,Z(C[2]+q.pinDiameterMm/2),Z(C[2]-q.pinDiameterMm/2),'Ø'+q.pinDiameterMm)
  dh(Y(q.cheekYmm[0][0]),Y(q.cheekYmm[0][1]),Z(q.cheekZmm[0])+8,f(q.cheekYmm[0][1]-q.cheekYmm[0][0],0)+' cheek')
  dh(Y(q.cheekYmm[1][0]),Y(q.cheekYmm[1][1]),Z(q.cheekZmm[0])+8,f(q.cheekYmm[1][1]-q.cheekYmm[1][0],0)+' cheek')
  path([[Y(q.sleeveYmm[1]),Z(q.sleeveCentreMm[2]+q.sleeveOuterMm/2)],[523,103],[556,103]],steel,.25);t(547,100,'Ø'+q.sleeveOuterMm+'/'+q.sleeveBoreMm,3,steel)
  t(312,202,'END CAPTURE',3.4,steel,true)
  t(312,207,'Ø'+f(q.retainerBoxes[1][3]-q.retainerBoxes[1][0],0)+' leading retainer / Ø'+q.sleeveBoreMm+' bore: '+f(I.preassembledLeadingRetainerThroughSleeveRadialReserveMm,0)+' radial. Bare pin first; capture both ends.',2.9,grey)
  t(312,212,'End to drop '+f(I.northRetainerEndToDropNominalAxialMm,0)+' / '+f(I.northRetainerEndToDropAfterOpposingClearanceMm,0)+' adverse; actual fitting tool unspecified. Side gap '+f(m.axialY.minimumIntegralSleeveSideGapAfterShopMm,0)+'.',2.9,grey)
 }
 head(10,232,'C  LOCKED SHOE & STRAIGHT-FACE CONTACT','2:1 · Y–Z at lock / X–Z at cheek; no loaded release credited')
 {
  const yy=seat.pickupXY[1],y0=yy-30,y1=yy+30,Y=y=>24+2*(y-y0),Z=z=>252+2*(top-z),ys=Math.max(y0,seat.bodyBox[1])
  p([[Y(ys),Z(top)],[Y(y1),Z(top)],[Y(y1),Z(lz(y1))],[Y(ys),Z(lz(ys))]],pale,red,.4)
  const localCrop=Math.max(renewal.fork.ledgeBox[2],Math.min(lz(ys),lz(y1),lz(yy)-S.engagementMm)-3)
  p([[Y(ys),Z(lz(ys))],[Y(y1),Z(lz(y1))],[Y(y1),Z(localCrop)],[Y(ys),Z(localCrop)]],light,steel,.35)
  l(Y(ys),Z(localCrop),Y(y1),Z(localCrop),white,.7,'2 1')
  const bore=S.lockBoreMm/2
  r(Y(yy-bore),Z(top),4*bore,Z(lock.chamberZ[1])-Z(top),white,red,.25)
  r(Y(yy-lock.chamberDiameterMm/2),Z(lock.chamberZ[1]),2*lock.chamberDiameterMm,Z(lock.chamberZ[0])-Z(lock.chamberZ[1]),white,red,.35)
  r(Y(yy-bore),Z(lock.chamberZ[0]),4*bore,Z(lz(yy))-Z(lock.chamberZ[0]),white,red,.25)
  r(Y(yy-S.collarMm/2),Z(lock.collarEngagedZ[1]),2*S.collarMm,Z(lock.collarEngagedZ[0])-Z(lock.collarEngagedZ[1]),red,red,.3)
  l(Y(yy),Z(top)-6,Y(yy),Z(lz(yy)-S.engagementMm),grey,.3,'1.2 1')
  dh(Y(yy-lock.chamberDiameterMm/2),Y(yy+lock.chamberDiameterMm/2),Z(lock.chamberZ[1])-3,'Ø'+lock.chamberDiameterMm+' chamber')
  dv(Y(y1)+9,Z(lock.collarEngagedZ[1]),Z(lock.collarRaisedZ[1]),f(lock.collarTravelMm,0)+' stroke')
  dv(Y(yy)-6,Z(lz(yy)),Z(lz(yy)-S.engagementMm),f(S.engagementMm,0)+' engagement')
  t(17,351,'Ø'+S.lockPinMm+' axis; Ø'+S.lockBoreMm+' bore; Ø'+S.collarMm+' collar engaged.',3,ink)
  notes(17,357,['Captive lock not opened until independent support proved.',
   'Relief '+f(top-cut,0)+' mm; slide on matched '+f(1/S.slope,0)+':1 descending ledge.',
   'Actual lock mechanism resistance held.'],2.9,grey,5)
  const X=x=>220+2*(x-C[0]),ZZ=z=>296-2*(z-q.slotCentreMm[2]),sw=q.slotWidthXmm,sh=q.slotHeightZmm,z0=q.slotCentreMm[2],x0=C[0],A=m.slot.straightHalfLengthMm
  const L=Math.max(q.cheekBoxes[0][0],x0-31),R=Math.min(q.cheekBoxes[0][3],x0+31)
  r(X(L),ZZ(q.cheekZmm[1]),X(R)-X(L),ZZ(q.cheekZmm[0])-ZZ(q.cheekZmm[1]),light,steel)
  el('rect',{x:n(X(x0-sw/2)),y:n(ZZ(z0+sh/2)),width:n(sw*2),height:n(sh*2),rx:n(sh),fill:white,stroke:steel,'stroke-width':.35})
  circ(X(x0),ZZ(C[2]),q.pinDiameterMm,steel,steel)
  l(X(x0-A),ZZ(z0-sh/2),X(x0+A),ZZ(z0-sh/2),green,.9);l(X(x0-A),ZZ(z0+sh/2),X(x0+A),ZZ(z0+sh/2),green,.9)
  dh(X(x0-sw/2),X(x0+sw/2),ZZ(q.cheekZmm[1])-6,f(sw,0)+' slot')
  dh(X(x0-A),X(x0+A),ZZ(q.cheekZmm[0])+6,f(2*A,0)+' straight')
  dv(X(R)+9,ZZ(z0+sh/2),ZZ(z0-sh/2),f(sh,0)+' slot')
  arr(X(x0),ZZ(C[2])-28,X(x0),ZZ(C[2])-20);arr(X(x0),ZZ(C[2])+28,X(x0),ZZ(C[2])+20)
  t(220,355,'Down: lower cheek / upper sleeve.',3,green,true,'middle');t(220,360,'Up: opposite faces after free travel.',2.9,grey,false,'middle')
  t(220,366,f(m.slot.flatFaceContactReserveMm,1)+' flat-face reserve; '+f(m.slot.grossLengthReserveMm,1)+' gross slot.',3,red,true,'middle');t(220,371,'Rounded ends are not vertical bearing.',2.9,grey,false,'middle')
 }
 head(312,232,'D  TWO INDEPENDENT LIMITS','Both signed unit rows · minimum across pressure / suction')
 {
  const ids=['fixed-reference','k100-r1000','k150-r10000','k500-r100000'],col=[312,376,421,468,584],y=246
  r(col[0],y,col[4]-col[0],10,cream,'none')
  for(const [k,a,b] of [[0,'CAP SPRINGS','kN/mm · kNm/rad'],[1,'FLOOR','section sweep mm'],[2,'MAST','reserve mm'],[3,'EAST Δ-C MAX','mm/kN · zero other closure']]){t(col[k]+2,y+4,a,2.9,ink,true);t(col[k]+2,y+8,b,2.55,grey)}
  ids.forEach((id,j)=>{const x=coupling.models.find(v=>v.trial.id===id);assert(x,'Missing coupled trial '+id);const t0=x.trial,yy=y+10+j*8
   const floors=x.rows.map(a=>a.conditionalFloorReserveMm),floor=floors.every(Number.isFinite)?Math.min(...floors):null,mast=Math.min(...x.rows.map(a=>a.conditionalMovementReserveMm)),b=x.rows.map(a=>a.crossGridBudget?.strictRobustMaximumEastDifferentialFlexibilityMmPerKn).filter(Number.isFinite)
   l(col[0],yy,col[4],yy,grey,.2);t(col[0]+2,yy+5.7,t0.translationKnPerMm===null?'Fixed reference':f(t0.translationKnPerMm[0],0)+' / '+f(t0.rotationKnmPerRad[0],0),3.1,ink)
   t(col[1]+2,yy+5.7,f(floor),3.1,floor>0?green:red,true);t(col[2]+2,yy+5.7,f(mast),3.1,mast>0?green:red,true);t(col[3]+2,yy+5.7,b.length?'< '+f(Math.min(...b),6):'Not bounded by fixed model',3,grey)
  });l(312,288,584,288,grey,.25)
  const nominalFloor=Math.min(...coupling.models.find(x=>x.trial.id==='fixed-reference').rows.map(v=>v.centrelineOnlyFloorReserveMm??v.conditionalFloorReserveMm))
  notes(312,294,['Floor and mast limits are separate from east renewal. Fixed '+f(nominalFloor,1)+' mm nominal setting is not fitted renewal.',
   'Actual stiffness, cross-grid flexibility, thermal field and signed loads held.'],2.85,grey,4.5)
  t(312,309,'AXIS / STANDBY GAP · SEPARATE NECESSARY BOUNDS',3.6,ink,true)
  const rows=[['Independent finite-axis reserve',f(i.axis.reserveMm,6)+' mm',red],
   ['Measured '+f(m.axis.vectorDifferentialMm[1],2)+' differential sensitivity',f(m.axis.reserveMm,6)+' mm',green],
   ['Additional aligned / orthogonal differential',f(m.axis.maxAdditionalCollinearDifferentialMm,6)+' / '+f(m.axis.maxAdditionalOrthogonalDifferentialMm,6)+' mm',ink],
   ['Same relative rotation limit',f(axis.combinedMaximumSameRelativeRotationRad,9)+' rad',red],
   ['Relief − seat setting − take-up − grade',f(g.geometricAfterTakeupSlopeMm,6)+' mm',ink],
   ['Factored conditional residual before unknowns',f(g.factoredRemainingMm,6)+' mm',red],
   ['Free signed reversal / actual witness',f(g.fullSignedReversalFreeTravelMm,0)+' mm / ABSENT',red],
   ['Conditional moving-profile reentry',f(axis.conditionalFactoredMovingProfileReentryReserveMm,6)+' mm',grey]]
  rows.forEach(([k,v,c],j)=>{const yy=315+j*6.2;l(312,yy+1.6,584,yy+1.6,grey,.17);t(314,yy,k,3.1,ink);t(582,yy,v,3.1,c,true,'end')})
  t(312,371,'HOLD: no change of sign, unseating or loss of positive gap allowed.',3.25,red,true)
  notes(312,377,['Exact measured same-state reactions, full-axis pose, tool capture, local resistance and',
   'shared-grid/thermal displacement are prerequisites. No release authority.'],2.9,grey,4.5)
 }
 l(10,390,584,390,ink,.5);t(10,398,'SOURCE: retained pin/relief + G124 same-state coupling. No pin variant, foundation capacity or construction acceptance.',3.25,ink,true)
 t(10,405,'Axis '+axis.sourceIdentity.slice(0,12)+' / coupling '+coupling.sourceIdentity.slice(0,12)+' / modes '+coupling.receipts.capModes.slice(0,12)+' / pin '+priorPinReceipt.slice(0,12),2.9,grey)
 t(584,405,'STR-FLOOR-PORTAL  ·  RENEWAL DETAIL  ·  A2 / 01',3.2,ink,true,'end')
 return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="594mm" height="420mm" viewBox="0 0 594 420" font-family="Arial, Helvetica, sans-serif">\n<title>G124 — retained rail axle and separate renewal limits</title>\n'+o.join('\n')+'\n</svg>\n'
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const b=renderRenewalDetail(readRenewalDetailInputs()),u=new URL('court-east-two-head-renewal-detail.svg',import.meta.url);if(process.argv.includes('--write'))writeFileSync(u,b);else if(process.argv.includes('--check'))assert.equal(readFileSync(u,'utf8'),b,'Stale renewal detail drawing');else process.stdout.write(b)}
