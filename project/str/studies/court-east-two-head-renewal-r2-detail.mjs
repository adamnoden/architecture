// R2 dimensional drawing. Model geometry comes from the independent signed rail-to-cap study.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {compileRenewalR2,readRenewalR2Source,renewalR2Trial} from './court-east-two-head-renewal-r2.mjs'
const f=(v,p=3)=>Number.isFinite(v)?v.toFixed(p):'held',n=x=>+x.toFixed(4),e=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const hash=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const ink='#23383d',grey='#647479',steel='#245b74',light='#c4d9df',red='#a73c2d',pale='#efd9d1',cream='#e8e4d9',white='#fff',move='#738a92'
// Recompile; do not depend on an earlier generated result or redraw on stale input.
export function readRenewalR2DetailInputs(source=readRenewalR2Source(),choice=renewalR2Trial,movementMm=null){
 const result=compileRenewalR2({source,choice,movementMm})
 return {source,choice,movementMm,result,receipt:hash(result)}
}
export function renderRenewalR2Detail({source,choice,movementMm,result,receipt}){
 assert.equal(hash(result),receipt,'Stale R2 drawing data')
 assert.deepEqual(result,compileRenewalR2({source,choice,movementMm}),'Stale R2 source or falsely accepted result')
 assert(result.sourceCurrent&&result.receipts.source&&!result.physicalAcceptance&&!result.actualReleaseAuthority&&result.carrierLockEngaged,'Stale R2 source or erroneously admitted release')
 const g=result.geometry,A=result.actions,o=[]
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
 const plan=(b,X,Y,fill,c=ink,d='')=>r(X(b[0]),Y(b[3]),X(b[2])-X(b[0]),Y(b[1])-Y(b[3]),fill,c,.35,d)
 const sx=g.stationXmm,cy=g.railAxisYmm,py=g.postAxisYmm,[cx,sy,shaftZ]=g.shaftCentreXYZMm,cap=g.capPlan,[capB,capT]=g.capZ,
  railB=g.railBottomAtCentreMm,railT=g.railTopAtCentreMm,arm=g.armPlan,keeper=g.sideKeeperPlan,post=g.postPlan,rail=g.railPlanAtSupport,
  armB=g.armBottomZAtCentreMm,armT=g.armTopZAtCentreMm,kB=g.sideKeeperBottomZAtCentreMm,kT=g.sideKeeperTopZAtCentreMm
 // Source section fields supplied below are deliberately not alternative authored fittings.
 const profileY=g.fullMovingProfileY,[profileBottom,profileTop]=g.movingProfileZAtCentreMm,carriageY=g.carriageY,couplingMinX=g.fullCouplingMinimumSourceXmm
 const north=profileY[1],profileW=north-profileY[0],carriageNorth=carriageY[1]
 r(0,0,594,420,white,'none');t(10,11,'OVID’S HOUSE  /  STRUCTURE',5,ink,true);t(10,21,'COURT PORTAL  ·  R2 OPEN CAPTURE / P44',6.2,ink,true)
 t(584,11,'G124  /  OPEN LOWER CONTINUITY',4.2,red,true,'end');t(584,20,'A2 · mm / kN / kNm · NOT RELEASED FOR CONSTRUCTION',3.2,grey,false,'end')
 l(10,28,584,28,ink,.6);l(302,33,302,391,grey,.3);l(10,273,584,273,grey,.3)
 head(10,38,'A  LOCAL PLAN / EXISTING P44 DATUM','1:5 · North +Y up. Only north edge of moving profile shown; X along rail.')
 {
  const X=x=>135+(x-cx)/5,Y=y=>65+(cap[3]-y)/5
  // Local plan window clipped intentionally along Y. Rail and swept body continue east/west.
  const clipY=cy-70,window=[cap[0],clipY,cap[2],north]
  plan(window,X,Y,'none',move,'3 1');plan([cap[0],clipY,cap[2],carriageNorth],X,Y,'#eef2f2',move,'1 1');t(41,Y(north)+7,'FULL ENVELOPE (CONSERVATIVE)',3,move,true)
  plan(cap,X,Y,cream,grey);circ(X(cx),Y(sy),g.shaftDiameterMm/10,'none',red,'2 1')
  l(X(cx),Y(cap[3]),X(cx),Y(clipY),grey,.22,'2 1');l(X(cap[0]),Y(sy),X(cap[2]),Y(sy),grey,.22,'2 1')
  plan([cap[0],rail[1],cap[2],rail[3]],X,Y,light,steel);plan(post,X,Y,steel,steel)
  plan(arm,X,Y,'none',red,'2 1');plan(keeper,X,Y,'none',red,'1 1')
  l(X(cap[0]),Y(north),X(cap[2]),Y(north),move,.5,'3 1');l(X(cap[0]),Y(carriageNorth),X(cap[2]),Y(carriageNorth),move,.7,'1 1');l(X(cap[0])+12,Y(clipY)-2,X(cap[2])-12,Y(clipY)-2,move,.3,'2 1')
  dh(X(cap[0]),X(cap[2]),Y(cap[3])-7,f(cap[2]-cap[0],0)+' cap');dv(X(cap[0])-7,Y(cap[3]),Y(cap[1]),f(cap[3]-cap[1],0)+' cap')
  dv(X(cap[2])+6,Y(sy),Y(py),f(sy-py,0)+' shaft to post');dv(X(cap[2])+6,Y(py),Y(cy),f(py-cy,0)+' post to rail')
  dv(X(cap[2])+14,Y(sy),Y(cy),f(sy-cy,0)+' shaft to rail')
  dh(X(cx-g.shaftDiameterMm/2),X(cx+g.shaftDiameterMm/2),Y(sy)-8,'Ø'+g.shaftDiameterMm+' shaft')
  dh(X(post[0]),X(post[2]),Y(py)-10,f(post[2]-post[0],0)+' post')
  t(48,57,'X'+cap[0],2.8,grey);t(224,57,'X'+cap[2],2.8,grey,false,'end')
  t(245,Y(sy)+1,'Y'+sy,2.8,grey);t(245,Y(py)+1,'Y'+py,2.8,steel);t(245,Y(cy)+1,'Y'+cy,2.8,steel)
  t(39,Y(cap[1])-1.5,'P44 cap',3,ink,true);t(40,Y(cy)+1.1,'North rail',3,steel,true)
  path([[X(post[2]),Y(py)],[188,Y(py)-8],[207,Y(py)-8]],steel,.3);t(207,Y(py)-10,g.postSectionMm.join(' × ')+' RHS',2.8,steel)
  path([[X(keeper[2]),Y((keeper[1]+keeper[3])/2)],[173,Y((keeper[1]+keeper[3])/2)+15],[205,Y((keeper[1]+keeper[3])/2)+15]],red,.25);t(173,Y((keeper[1]+keeper[3])/2)+13,'Open keeper zone',2.8,red)
  notes(39,237,['Full '+profileW+' profile Y'+profileY[0]+'–'+north+'; local carriage '+f(carriageY[1]-carriageY[0],0)+' width, north Y'+f(carriageNorth,1)+'.','East-only full-width stock starts X'+couplingMinX+'; R2 crop Y'+clipY+'.',
   'Red dashed rectangles = unselected arm / side-capture envelope, NOT fittings.','Shaft projection dashed Ø'+g.shaftDiameterMm+'; no direct post-to-shaft contact.'],3,grey,5)
  t(39,263,'Cap and drop are source layout, not qualified as-built supports.',3.2,red,true)
 }
 head(312,38,'B  CAP / DROP / REVERSIBLE RAIL SECTION','1:5 · Y–Z at X'+sx+'; rail '+g.railSectionMm.join(' × ')+' RHS, grade '+f(g.grade*100,3)+'%.')
 {
  const X=y=>405+(y-py)/5,Z=z=>62+(capT-z)/5
  const clipY=cy-130
  r(X(clipY),Z(profileTop),X(north)-X(clipY),Z(profileBottom)-Z(profileTop),'none',move,.3,'2 1');r(X(clipY),Z(profileTop),X(carriageNorth)-X(clipY),Z(profileBottom)-Z(profileTop),'#eef2f2',move,.3,'1 1')
  t(X(clipY)+4,Z(profileTop)+8,'MOVING',2.8,move,true);t(X(clipY)+4,Z(profileTop)+13,'ENVELOPE',2.8,move,true)
  r(X(cap[1]),Z(capT),X(cap[3])-X(cap[1]),Z(capB)-Z(capT),cream,grey,.35)
  const D=g.shaftDiameterMm/2;r(X(sy-D),Z(shaftZ),2*D/5,8,cream,grey,.3,'2 1')
  // Source drop post plan, projected between cap underside and arm territory. Its attachment is open.
  r(X(post[1]),Z(g.postTopZMm),X(post[3])-X(post[1]),Z(g.postBottomZAtCentreMm)-Z(g.postTopZMm),'none',steel,.45,'2 1')
  r(X(rail[1]),Z(railT),X(rail[3])-X(rail[1]),Z(railB)-Z(railT),light,steel,.45)
  {const w=g.railSectionMm[2];r(X(rail[1]+w),Z(railT-w),X(rail[3]-w)-X(rail[1]+w),Z(railB+w)-Z(railT-w),white,steel,.25)}
  r(X(arm[1]),Z(armT),X(arm[3])-X(arm[1]),Z(armB)-Z(armT),'none',red,.45,'2 1')
  r(X(keeper[1]),Z(kT),X(keeper[3])-X(keeper[1]),Z(kB)-Z(kT),'none',red,.45,'1 1')
  l(X(north),Z(profileTop),X(north),Z(profileBottom),move,.5,'2 1');l(X(carriageNorth),Z(profileTop),X(carriageNorth),Z(profileBottom),move,.55,'1 1')
  l(X(sy),Z(capT)-4,X(sy),Z(shaftZ)+10,grey,.22,'2 1')
  l(X(py),Z(capB)-10,X(py),Z(armB)+3,grey,.22,'2 1')
  // Explicit OPEN attachment marker (not a bolt or plate).
  l(X(post[1])-4,Z(capB),X(post[3])+4,Z(capB),red,.7,'1 1')
  path([[X(post[3])+4,Z(capB)],[451,Z(capB)+5],[480,Z(capB)+5]],red,.25);t(481,Z(capB)+6,'OPEN attachment',3,red,true)
  dv(X(cap[3])+7,Z(capT),Z(capB),f(capT-capB,0)+' cap depth')
  dv(X(cap[3])+7,Z(capB),Z(railB),f(capB-railB)+' drop to rail bottom')
  dh(X(cy),X(py),Z(armB)+7,f(py-cy,0)+' transverse arm')
  dh(X(py),X(sy),Z(capB)-6,f(sy-py,0)+' local cap eccentricity')
  dh(X(sy-D),X(sy+D),Z(shaftZ)+12,'Ø'+g.shaftDiameterMm+' shaft')
  t(581,Z(capT)+1,'Z'+capT,2.8,grey,false,'end');t(581,Z(shaftZ)+1,'Z'+shaftZ,2.8,grey,false,'end')
  t(581,Z(railT)+1,'Z'+f(railT),2.8,steel,false,'end');t(581,Z(railB)+1,'Z'+f(railB),2.8,steel,false,'end')
  path([[X(cy),Z(railB)+2],[X(cy)-12,Z(railB)+15],[315,Z(railB)+15]],red,.3);t(315,Z(railB)+21,'Signed action at rail',3,red,true)
  notes(316,87,['Rail-side positive shear','and uplift capture unselected.','No embedded attachment,','cap spread or site resistance.',
   'Central anchor would meet','NS reservation at Z'+g.reinforcement.nominalCentreAnchorWouldIntersectNSReservationIfReachingZmm+'.'],3,grey,5)
 }
 head(10,285,'C  SIGNED R2 WRENCH / P44','Matched first-span point-budget only; R2 force sign = on receiver, +Z upwards.')
 {
  const y=296,col=[10,97,141,188,239,290];r(10,y,280,8,cream,'none')
  for(const [i,v] of ['STATE','R2 Fz / kN','R1 DOWN / kN','POST Mx / kNm','SHAFT Mx / kNm'].entries())t(col[i]+1,y+5.3,v,3,ink,true)
  for(const [i,a] of A.entries()){
   const yy=y+8+6.3*i;l(10,yy,290,yy,grey,.2)
   t(11,yy+5.5,shortAction(a.id),3,ink)
   t(col[1]+1,yy+5.5,f(railForce(a)),3.1,railForce(a)>0?red:ink,true)
   t(col[2]+1,yy+5.5,f(a.simultaneousR1DownKn),3.1,ink)
   t(col[3]+1,yy+5.5,f(a.postWrench.momentKnm[0]),3.1,ink)
   t(col[4]+1,yy+5.5,f(a.shaftWrench.momentKnm[0]),3.1,ink)
  }
  notes(11,339,['Rail → drop needs both signed directions. Eccentric moments cannot be','replaced by a vertical action on the P44 shaft centre; finite connection missing.',
   'Broad Y bound is rejected; exact east-only carriage phase '+(g.phaseClear?'clear in comparison.':'fails.')],3,grey,5)
  const cl=clearanceRows(g)
  for(const [i,[a,b]] of cl.entries()){const yy=360+i*4.6;t(11,yy,a,2.8,ink);t(289,yy,b,2.8,red,true,'end')}
 }
 head(312,285,'D  BELOW-TOP RAIL-SIDE CAPTURE ZONE','1:2 · Y–Z. Dashed regions only; actual shear fitting and upper capture absent.')
 {
  const X=y=>360+(y-cy)/2,Z=z=>302+(railT-z)/2
  const clipY=rail[1]-25
  r(X(clipY),Z(railT+15),X(north)-X(clipY),Z(profileBottom)-Z(railT+15),'#eef2f2',move,.3,'2 1')
  r(X(rail[1]),Z(railT),X(rail[3])-X(rail[1]),Z(railB)-Z(railT),light,steel,.45)
  {const w=g.railSectionMm[2];r(X(rail[1]+w),Z(railT-w),X(rail[3]-w)-X(rail[1]+w),Z(railB+w)-Z(railT-w),white,steel,.25)}
  r(X(arm[1]),Z(armT),X(arm[3])-X(arm[1]),Z(armB)-Z(armT),'none',red,.45,'2 1')
  r(X(keeper[1]),Z(kT),X(keeper[3])-X(keeper[1]),Z(kB)-Z(kT),'none',red,.45,'1 1')
  r(X(post[1]),Z(railT),X(post[3])-X(post[1]),Z(g.postBottomZAtCentreMm)-Z(railT),'none',steel,.4,'2 1')
  l(X(clipY),Z(railT),X(north),Z(railT),move,.5,'3 1');l(X(north),Z(railT-20),X(north),Z(railT+15),move,.3,'2 1');l(X(carriageNorth),Z(profileBottom),X(carriageNorth),Z(profileBottom+15),move,.55,'1 1')
  dh(X(rail[1]),X(rail[3]),Z(railT)-4,f(rail[3]-rail[1],0)+' rail');dv(X(rail[1])-6,Z(railT),Z(railB),f(railT-railB,0)+' rail')
  dv(X(keeper[3])+7,Z(kT),Z(kB),f(kT-kB,0)+' side zone');dv(X(arm[3])+6,Z(armT),Z(armB),f(armT-armB,0)+' arm zone')
  dh(X(north),X(post[1]),Z(railT)-7,f(post[1]-north,0)+' gross')
  t(493,305,'NOT METAL DETAILS',3.2,red,true)
  notes(493,313,['Moving lower boundary','at Z'+f(profileBottom)+'.','Keep all capture below top.','No weld / fastener or','sliding interface proven.','Actual combined motion unknown.'],2.9,grey,5)
  t(493,351,'Both directions held.',3.2,red,true)
  t(312,384,'Dashed drop = plan-defined source territory; no removable head credited.',3,red,true)
 }
 l(10,391,584,391,ink,.5);t(10,399,'SOURCE: R2 before release, P44 existing datum; reversible capture and all local/ground resistance remain open.',3.25,ink,true)
 t(10,406,'R2 drawing '+receipt.slice(0,12)+' / source '+sourceReceipt(result).slice(0,12)+' / geometry '+result.geometryIdentity.slice(0,12),2.8,grey)
 t(584,406,'STR-FLOOR-PORTAL  ·  R2  /  A2 / 03',3.2,ink,true,'end')
 return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="594mm" height="420mm" viewBox="0 0 594 420" font-family="Arial, Helvetica, sans-serif">\n<title>G124 — open R2/P44 reversible capture boundary</title>\n'+o.join('\n')+'\n</svg>\n'
}
// Exact R2 API binding functions follow; no dimensional constants are used here.
const railForce=a=>a.railTransferKn
const sourceReceipt=r=>r.receipts.source
function shortAction(id){if(id==='bare')return 'Bare rail';return (id.startsWith('factored')?'ULS':'CHAR')+(id.endsWith('west-overhang')?' · western point':' · point at R2')}
function clearanceRows(g){const c=g.clearances,s=g.sourceTool;return [
 ['P44 broad 920 Y bound / actual carriage Y',f(c.capToFullCouplingYAfterRouteReserveMm)+' / '+f(c.capToCarriageYAfterRouteReserveMm)+' mm'],
 ['East-only full stock X gap / post broad Y gap',f(c.capToFullCouplingXAfterRouteReserveMm)+' / '+f(c.postToFullMovingProfileAfterRouteReserveMm)+' mm'],
 ['Arm / side zone clearance incl. grade',f(c.armToMovingLowerFaceAfterRouteReserveMm)+' / '+f(c.sideKeeperToMovingLowerFaceAfterRouteReserveMm)+' mm'],
 ['Cap edge / shaft separation nominal & adverse',f(c.capEdgeAfterSettingMm)+' / '+f(c.shaftProjectionNominalGapMm)+' & '+f(c.minimumPostShaftGapUnderRelativeSettingMm)+' mm'],
 ['Arm/rail nominal / adverse plan overlap',f(c.armRailNominalContactMm2,0)+' / '+f(c.armRailMinimumContactAreaAfterSettingMm2,0)+' mm²'],
 ['Retained west-tool horizontal reach deficit',f(s.oldReachDeficitMm,0)+' mm'],
 ['HOLD: actual fitted capture / access / support', 'UNPROVED']
]}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const b=renderRenewalR2Detail(readRenewalR2DetailInputs()),u=new URL('court-east-two-head-renewal-r2-detail.svg',import.meta.url);if(process.argv.includes('--write'))writeFileSync(u,b);else if(process.argv.includes('--check'))assert.equal(readFileSync(u,'utf8'),b,'Stale R2 detail drawing');else process.stdout.write(b)}
