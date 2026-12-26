/** Deterministic private comparison sheet. All plan/section geometry is projected
 * from the supplied occupied candidate and evaluated routes; no new fabrication
 * detail, hole or attachment is implied by drawing a reservation. */
import type {IndependentFeederSource} from './room-lighting-independent-feeder-source.js'
import type {compareIndependentFeederGeometry} from './room-lighting-independent-feeder-geometry.js'
import type {FeederSupportResult} from './room-lighting-independent-feeder-support.js'
import type {compareIndependentFeederRenewal} from './room-lighting-independent-feeder-renewal.js'
type Box=readonly number[]
type XY=readonly number[]
type Geo=ReturnType<typeof compareIndependentFeederGeometry>
type Case={geometry:Geo;support:FeederSupportResult;renewal:ReturnType<typeof compareIndependentFeederRenewal>}
export interface IndependentFeederDrawingResult {identity:string;source:IndependentFeederSource;cases:{direct:Case;north:Case;hall:Case}}
const num=(n:number)=>Number.isInteger(n)?String(n):n.toFixed(2).replace(/0+$/,'').replace(/\.$/,'')
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const txt=(x:number,y:number,s:string,klass='small',extra='')=>`<text x="${num(x)}" y="${num(y)}" class="${klass}" ${extra}>${esc(s)}</text>`
const line=(x1:number,y1:number,x2:number,y2:number,cls:string,extra='')=>`<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}" class="${cls}" ${extra}/>`
const rect=(x:number,y:number,w:number,h:number,cls:string,extra='')=>`<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" class="${cls}" ${extra}/>`
const circle=(x:number,y:number,r:number,cls:string)=>`<circle cx="${num(x)}" cy="${num(y)}" r="${r}" class="${cls}"/>`
const dim=(x1:number,x2:number,y:number,label:string)=>line(x1,y,x2,y,'dim')+line(x1,y-5,x1,y+5,'dim')+line(x2,y-5,x2,y+5,'dim')+txt((x1+x2)/2,y-6,label,'dimension','text-anchor="middle"')
const vdim=(x:number,y1:number,y2:number,label:string)=>line(x,y1,x,y2,'dim')+line(x-5,y1,x+5,y1,'dim')+line(x-5,y2,x+5,y2,'dim')+txt(x+9,(y1+y2)/2+5,label,'dimension')
const legend=(x:number,y:number,cls:string,s:string)=>rect(x,y-11,28,13,cls)+txt(x+38,y,s)
const lines=(x:number,y:number,rows:readonly string[],dy=23,klass='small')=>rows.map((s,i)=>txt(x,y+i*dy,s,klass)).join('')
const routePoints=(p:readonly XY[],X:(x:number)=>number,Y:(y:number)=>number)=>p.map(a=>`${num(X(a[0]!))},${num(Y(a[1]!))}`).join(' ')
const route=(p:readonly XY[],X:(x:number)=>number,Y:(y:number)=>number,cls:string,extra='')=>`<polyline points="${routePoints(p,X,Y)}" class="${cls}" ${extra}/>`
const svgCSS=`
 svg{background:#fbfaf7;font-family:Inter,Arial,sans-serif;color:#253848}
 text{fill:#253848;font-size:18px;font-weight:450;paint-order:stroke;stroke:none}
 .huge{font-size:37px;font-weight:720;letter-spacing:-.4px}.sectionTitle{font-size:23px;font-weight:700}
 .subtitle{font-size:19px;fill:#475968}.small{font-size:17px}.tiny{font-size:14px;fill:#536775}
 .room{font-size:18px;font-weight:700;fill:#455866;letter-spacing:.35px;paint-order:stroke;stroke:#fbfaf7;stroke-width:4px;stroke-linejoin:round}
 .dimension{font-size:15px;font-weight:590;fill:#263948;paint-order:stroke;stroke:#fbfaf7;stroke-width:4px;stroke-linejoin:round}
 .key{font-size:18px;font-weight:650}.redText{font-size:16px;font-weight:650;fill:#a43f39}.blueText{font-size:16px;font-weight:650;fill:#2d666b}
 .panel{fill:#fffefa;stroke:#c9d1d0;stroke-width:1}.panelRule{stroke:#c5cecd;stroke-width:1}
 .wall{fill:#aeb6b8;stroke:#809295;stroke-width:.65}.trim{fill:#d9dddb;stroke:#9aaaab;stroke-width:.4}
 .furn{fill:#e9e6df;stroke:#9ba3a2;stroke-width:.8}.equipment{fill:#d4d9d4;stroke:#78898a;stroke-width:1}
 .rack{fill:url(#rack);stroke:#657e77;stroke-width:1.3}.oldCabinet{fill:#6f908c;stroke:#365d5e;stroke-width:1.2}
 .oldRest{fill:#d6e8dd;stroke:#6d8580;stroke-width:1;stroke-dasharray:4 3}
 .board{fill:#6c8d90;stroke:#29545a;stroke-width:1.5}.boardField{fill:#bdd6d6;fill-opacity:.52;stroke:#567c80;stroke-width:1.4;stroke-dasharray:5 3}
 .maint{fill:#a6afaa;fill-opacity:.11;stroke:#9ca39c;stroke-width:1.1;stroke-dasharray:4 4}
 .void{fill:url(#void);stroke:#a0aeb2;stroke-width:1.1}.bridge{fill:#dcebea;fill-opacity:.55;stroke:#5d9594;stroke-width:1.1;stroke-dasharray:6 3}
 .escape{fill:none;stroke:#a9c3d7;stroke-opacity:.55;stroke-width:60;stroke-linejoin:round;stroke-linecap:round}
 .escapeCL{fill:none;stroke:#577fa1;stroke-width:1.6;stroke-dasharray:6 5;stroke-linejoin:round}
 .escapeSection{fill:#e0edf5;fill-opacity:.65;stroke:#8eacc1;stroke-width:1;stroke-dasharray:5 4}
 .slideSweep{fill:#ecd2a8;fill-opacity:.58;stroke:#cc9751;stroke-width:1;stroke-dasharray:4 3}
 .slideOperator{fill:#f5dfac;fill-opacity:.55;stroke:#b78133;stroke-width:1.3;stroke-dasharray:5 2}
 .slideClosed{fill:#dfa657;stroke:#8f632d;stroke-width:1.2}.slidePark{fill:none;stroke:#8f632d;stroke-width:1}
 .direct{fill:#e69a91;fill-opacity:.55;stroke:#b64742;stroke-width:1.8;stroke-dasharray:7 3}
 .north{fill:#d9acaa;fill-opacity:.35;stroke:#ad5e5b;stroke-width:1.3;stroke-dasharray:5 4}
 .hall{fill:#76b6ba;fill-opacity:.68;stroke:#24696f;stroke-width:2;stroke-dasharray:7 3}
 .worker{fill:#d4e8e3;fill-opacity:.6;stroke:#286c6e;stroke-width:1.8}
 .receiver{fill:#f7eed0;stroke:#856b36;stroke-width:1.7}.workerOther{fill:#ecc1bd;fill-opacity:.35;stroke:#a65f57;stroke-width:1.3;stroke-dasharray:4 3}
 .workerProjection{fill:none;stroke:#387d80;stroke-width:1.6;stroke-dasharray:4 3}.receiverProjection{fill:#f1e6c0;fill-opacity:.7;stroke:#876a35;stroke-width:1.3}
 .entry{fill:none;stroke:#377b7f;stroke-width:2;stroke-dasharray:4 5;stroke-linejoin:round}
 .sectionRC{fill:url(#concrete);stroke:#87949a;stroke-width:1.3}.sectionRoof{fill:url(#concrete);stroke:#87949a;stroke-width:1}
 .sidePatch{fill:#aac5c5;stroke:#72908e;stroke-width:1.1;stroke-dasharray:3 2}
 .sectionWall{fill:#d8dedd;stroke:#87949a;stroke-width:1}.boundaryUnknown{fill:url(#unknown);stroke:#b56a62;stroke-width:1.4;stroke-dasharray:5 3}
 .sectionCeiling{stroke:#9ba8a8;stroke-width:1.3;stroke-dasharray:5 4}.floor{stroke:#56646b;stroke-width:1.7}
 .mouth{fill:#fbfaf7;stroke:#a34845;stroke-width:1.7}.mouthHall{fill:#fffdf6;stroke:#2c6c73;stroke-width:2}
 .unitBar{fill:#485c63;stroke:none}.dim{stroke:#68777b;stroke-width:1;fill:none}
 .holdBand{fill:#f4e3df;stroke:#d2a8a1;stroke-width:1}.holdLabel{font-size:17px;font-weight:720;fill:#8a3934}
 .rule{stroke:#cbd3d0;stroke-width:1}.tag{font-size:15px;font-weight:700;fill:#61737b}
`
export function drawIndependentFeeder(r:IndependentFeederDrawingResult):string {
 const s=r.source,g=s.geometry,b=s.basis,H=r.cases.hall.geometry,D=r.cases.direct.geometry,N=r.cases.north.geometry
 const width=1800,height=1425,planScale=.097,px=68,py=596,X=(x:number)=>px+x*planScale,Y=(y:number)=>py-y*planScale
 const planBox=(a:Box,cl:string)=>rect(X(a[0]!),Y(a[3]!), (a[2]!-a[0]!)*planScale,(a[3]!-a[1]!)*planScale,cl)
 const planLine=(x1:number,y1:number,x2:number,y2:number,cl:string)=>line(X(x1),Y(y1),X(x2),Y(y2),cl)
 const planLabel=(x:number,y:number,v:string,cl='room',extra='text-anchor="middle"')=>txt(X(x),Y(y),v,cl,extra)
 const wallBoxes=g.walls.flatMap(w=>{
  const horizontal=w.a[1]===w.b[1],axis=horizontal?0:1
  const start=Math.min(w.a[axis]!,w.b[axis]!),end=Math.max(w.a[axis]!,w.b[axis]!)
  const points=[...new Set([start,end,...w.holes.flat()])].sort((a,b)=>a-b)
  return points.slice(1).flatMap((p,i)=>{const a=points[i]!;if(w.holes.some(h=>h[0]<=a&&p<=h[1]))return [];return [horizontal?[a,w.finishedFaces[0],p,w.finishedFaces[1]]:[w.finishedFaces[0],a,w.finishedFaces[1],p]]})
 })
 const plan=[planBox(b.voidXYXY,'void'),planBox(s.support.firstFloorBridgeMm,'bridge'),...g.obstacles.filter(o=>o.id.endsWith('+18trim')).map(o=>planBox(o.boxMm,'trim')),...wallBoxes.map(v=>planBox(v,'wall')),
  route(g.escape.points,X,Y,'escape',`style="stroke-width:${num(g.escape.bodyRadiusMm*2*planScale)}px"`),route(g.escape.points,X,Y,'escapeCL'),
  ...g.obstacles.filter(o=>!o.id.endsWith('+18trim')&&!['cloak-hanging','stair-plan-void','court-outdoor-not-indoor-shortcut'].includes(o.id)).map(o=>planBox(o.boxMm,/service-|supplement-|plant-/.test(o.id)?'equipment':'furn')),
  planBox(g.storageBoxMm,'rack'),planBox(s.local.terminal,'oldCabinet'),planBox(s.local.closureRest,'oldRest'),
  ...b.maintenanceFields.map(o=>planBox(o.boxMm,'maint')),planBox(b.boardWorkingFieldMm,'boardField'),planBox(b.boardStationMm,'board'),
  ...(b.slide?[planBox(b.slide.sweepMm,'slideSweep'),...(b.slide.operatorStripMm?[planBox(b.slide.operatorStripMm,'slideOperator')]:[]),planBox(b.slide.closedPanelMm,'slideClosed'),planBox(b.slide.parkedPanelMm,'slidePark')]:[]),
  planBox(D.crossing.planMm,'direct'),planBox(N.crossing.planMm,'north'),planBox(H.crossing.planMm,'hall'),
  ...([D,N] as const).flatMap(c=>[planBox(c.west.workerPlanMm,'workerOther'),planBox(c.east.workerPlanMm,'workerOther')]),
  route(H.west.entryPathMm,X,Y,'entry'),route(H.east.entryPathMm,X,Y,'entry'),
  planBox(H.west.workerPlanMm,'worker'),planBox(H.east.workerPlanMm,'worker'),planBox(H.west.receiverPlanMm,'receiver'),planBox(H.east.receiverPlanMm,'receiver'),
  ...[D,N,H].flatMap((c,i)=>[circle(X(c.west.mouthMm[0]),Y(c.west.mouthMm[1]),4,i===2?'mouthHall':'mouth'),circle(X(c.east.mouthMm[0]),Y(c.east.mouthMm[1]),4,i===2?'mouthHall':'mouth')])
 ].join('')
 const [dx0,dy, dz]=D.west.mouthMm,[dx1]=D.east.mouthMm,[hx0,hy,hz]=H.west.mouthMm,[hx1]=H.east.mouthMm
 const planAnnotations=[
  planLabel(1550,2875,'STUDY'),
  planLabel(4040,1530,'CLOAK +125'),
  planLabel(8100,1800,'GUEST WC'),planLabel(11050,2270,'UTILITY'),planLabel(10800,3100,'PLANT PASSAGE'),
  planLabel(6000,1110,'ENTRANCE VOID'),planLabel(6000,3650,'PROTECTED ROUTE','blueText'),
  planLabel(6200,2800,'NORTH BRIDGE','tiny'),
  txt(X(9630),Y(1730)+18,'BOARD / FIELD','tiny'),
  txt(X(dx0),Y(dy)+30,`A  Y${num(dy)} · direct through wet WC`,'redText'),
  txt(X(N.west.mouthMm[0]),Y(N.west.mouthMm[1])-9,`B  Y${num(N.west.mouthMm[1])} · north comparison`,'redText'),
  dim(X(hx0),X(hx1),Y(hy)-38,`${num(H.crossing.lengthMm)} hall-only`),
  dim(X(dx0),X(dx1),Y(dy)+60,`${num(D.crossing.lengthMm)} full transverse route`),
  vdim(X(11600),Y(b.voidXYXY[3]),Y(0),`Y${num(b.voidXYXY[3])}`),
  dim(X(0),X(2000),Y(0)+27,'2000 mm'),
  line(X(0),Y(0)+35,X(2000),Y(0)+35,'floor'),
  txt(X(0),Y(0)+54,'X0','tiny'),
  txt(X(12000),Y(0)+54,'X12000','tiny','text-anchor="end"'),
  line(X(11780),Y(3980),X(11780),Y(4300),'floor'),txt(X(11780),Y(4300)-7,'N','key','text-anchor="middle"')
 ].join('')
 const directBound=D.utilityAlternative, req=r.cases.hall.renewal.stationRequirements
 const right=1285
 const detail=[
  txt(right,175,'01 / PLAN — SOUTH GROUND FLOOR','sectionTitle'),txt(right,203,'Coordinates in mm; source projection, not approved detail','tiny'),
  legend(right,243,'direct','A — rejected direct span through WC'),
  legend(right,269,'north','B — rejected Study / Plant route'),
  legend(right,295,'hall','C — exposed hall-only candidate length'),
  legend(right,321,'worker',`Elevated ${num(H.choice.workerHalfWidthMm*2)} square proxy`),
  legend(right,347,'receiver',`${num(s.receiverLengthMm)} × ${num(s.receiverWidthMm)} axial receiver`),
  legend(right,373,'slideOperator','Retained cloak slide operation'),
  legend(right,399,'boardField','Independent board field reservation'),
  legend(right,425,'void','No first-floor slab over void'),
  legend(right,451,'bridge','Conservative bridge overlap (STR trial)'),
  line(right,473,1741,473,'rule'),
  txt(right,501,'Retained protected route','key'),
  lines(right,527,[`Source body-sweep reserve ${num(s.local.escapeReserveMm)} mm; no change.`,`Low transverse worker route: ${num(s.local.lowTrial.dryWorkerCrossing?.northDeficitMm??0)} mm deficit.`,`New hall mouths remain in the protected hall.`],23),
  txt(right,615,'The visible line is a reservation, not a fitting.','key')
 ].join('')
 // Two aligned X–Z sections at independent Y axes. Both share the exact
 // same plan/elevation scale; all equipment outlines are labelled projections.
 const sectionScale=.058,sectionLeft=72,sectionRight=969,sectionFloor=1147
 const section=(left:number,c:Geo,sectionId:'A'|'B')=>{
  const SX=(x:number)=>left+x*sectionScale,Z=(z:number)=>sectionFloor-z*sectionScale
  const sbox=(x:number,x2:number,z:number,z2:number,cl:string)=>rect(SX(x),Z(z2),(x2-x)*sectionScale,(z2-z)*sectionScale,cl)
  const [a,y,z]=c.west.mouthMm,[e]=c.east.mouthMm
  const voidHere=b.voidXYXY[1]<y&&y<b.voidXYXY[3],v0=b.voidXYXY[0],v1=b.voidXYXY[2],rc=s.support.firstFloorRcZMm,roof=s.support.protectedRoofZMm
  const floor=s.support.groundFloorRcZMm
  const civil=sbox(0,12000,floor[0],floor[1],'sectionRC')+line(SX(0),Z(0),SX(12000),Z(0),'floor')
  const ceilings=voidHere?sbox(0,v0,rc[0],rc[1],'sectionRC')+sbox(v1,12000,rc[0],rc[1],'sectionRC')+sbox(v0,v1,roof[0],roof[1],'sectionRoof')+
    line(SX(0),Z(b.groundCeilingMm),SX(v0),Z(b.groundCeilingMm),'sectionCeiling')+line(SX(v1),Z(b.groundCeilingMm),SX(12000),Z(b.groundCeilingMm),'sectionCeiling'):
    sbox(0,12000,rc[0],rc[1],'sectionRC')+line(SX(0),Z(b.groundCeilingMm),SX(12000),Z(b.groundCeilingMm),'sectionCeiling')+
    s.support.bridgeSideSupportPatchesXMm.map(p=>sbox(p[0],p[1],rc[0],rc[1],'sidePatch')).join('')
  const walls=g.walls.filter(w=>w.a[0]===w.b[0]&&Math.min(w.a[1],w.b[1])<y&&Math.max(w.a[1],w.b[1])>y)
  // If the plan axis meets a rough opening, its actual fitted head/closure
  // is unknown: hatched witness, not a filled full-height wall or a drawn duct.
  const verticalWalls=walls.map(w=>sbox(w.finishedFaces[0],w.finishedFaces[1],0,b.groundCeilingMm,w.holes.some(h=>h[0]<y&&y<h[1])?'boundaryUnknown':'sectionWall')).join('')
  const routeCuts=g.escape.points.slice(1).flatMap((p,i)=>{const a=g.escape.points[i]!;return a[0]===p[0]&&Math.min(a[1],p[1])<=y&&y<=Math.max(a[1],p[1])?[a[0]]:[]})
  const routeProjection=routeCuts.map(X=>sbox(X-g.escape.bodyRadiusMm,X+g.escape.bodyRadiusMm,0,c.choice.requiredCarryHeadroomMm,'escapeSection')).join('')
  const visible=sbox(a,e,c.crossing.zMm[0],c.crossing.zMm[1],sectionId==='A'?'direct':'north')+
    circle(SX(a),Z(z),4,'mouth')+circle(SX(e),Z(z),4,'mouth')
  const hallLine=sectionId==='B'?sbox(hx0,hx1,H.crossing.zMm[0],H.crossing.zMm[1],'hall')+
    circle(SX(hx0),Z(hz),4,'mouthHall')+circle(SX(hx1),Z(hz),4,'mouthHall'):''
  const workerProjected=sectionId==='B'?[H.west,H.east].map(k=>sbox(k.workerPlanMm[0],k.workerPlanMm[2],0,H.choice.bodyTopMm,'workerProjection')+
    line(SX(k.workerPlanMm[0]),Z(s.platform.deckMm),SX(k.workerPlanMm[2]),Z(s.platform.deckMm),'workerProjection')+
    sbox(k.receiverPlanMm[0],k.receiverPlanMm[2],H.crossing.zMm[0],H.crossing.zMm[1],'receiverProjection')).join(''):''
  const baseLabels=txt(SX(0),Z(0)+21,'X0 · FFL Z0','tiny')+txt(SX(12000),Z(0)+21,'X12000','tiny','text-anchor="end"')+
    txt(SX(11860),Z(rc[0])-9,`RC Z${num(rc[0])}–${num(rc[1])}`,'dimension','text-anchor="end"')+
    txt(SX(11860),Z(b.groundCeilingMm)+15,`Ceiling Z${num(b.groundCeilingMm)}`,'tiny','text-anchor="end"')+
    dim(SX(a),SX(e),Z(1560),`${num(c.crossing.lengthMm)} axis span`)+
    (routeCuts.length?txt(SX(routeCuts[0]!),Z(c.choice.requiredCarryHeadroomMm)+16,`${num(c.choice.requiredCarryHeadroomMm)} carry screen`,'tiny','text-anchor="middle"'):'')+
    vdim(SX(70),Z(0),Z(z),`Z${num(z)}`)
  const upper=voidHere?txt(SX((v0+v1)/2),Z(roof[0])-9,`Protected roof Z${num(roof[0])}`,'dimension','text-anchor="middle"')+
    dim(SX(v0),SX(v1),Z(roof[0]-410),`${num(v1-v0)} void — no slab overhead`)+
    txt(SX((v0+v1)/2),Z(4900),'End support / longitudinal pull / roof fixing','small','text-anchor="middle"')+
    txt(SX((v0+v1)/2),Z(4590),'NOT QUALIFIED','redText','text-anchor="middle"')+
    txt(SX(3500),Z(2950),'CLOAK','room','text-anchor="middle"')+txt(SX(8150),Z(2950),'WET WC','room','text-anchor="middle"'):
    txt(SX((v0+v1)/2),Z(5350),`Bridge overlap Y${num(s.support.firstFloorBridgeMm[1])}–${num(s.support.firstFloorBridgeMm[3])}`,'small','text-anchor="middle"')+
    txt(SX((v0+v1)/2),Z(5000),'Historical patch ≠ approved anchors','blueText','text-anchor="middle"')+
    txt(SX((v0+v1)/2),Z(4640),`North west: reach ${num(N.west.seatReachMm)} mm; Study door blocked`,'redText','text-anchor="middle"')+
    dim(SX(hx0),SX(hx1),Z(4150),`${num(H.crossing.lengthMm)} exposed hall comparison`)+
    txt(SX((hx0+hx1)/2),Z(3820),`Z${num(hz)} to soffit ${num(rc[0]-hz)} mm`,'dimension','text-anchor="middle"')+
    txt(SX(6000),Z(1020),'Workers shown projected','tiny','text-anchor="middle"')+
    txt(SX(6000),Z(750),`not cut at Y${num(y)}`,'tiny','text-anchor="middle"')
  return civil+ceilings+verticalWalls+routeProjection+workerProjected+visible+hallLine+baseLabels+upper
 }
 const sA=section(sectionLeft,D,'A'),sB=section(sectionRight,N,'B')
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">Independent Study lighting feeder — held plan and sections</title><desc id="desc">G43 conditional niche retained. Three rejected geometry comparisons; a visible north hall-only segment is tested, not adopted. Dimensioned plan and two scaled transverse sections.</desc>
<defs><style>${svgCSS}</style>
<pattern id="void" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10L10 0" stroke="#b9c6c6" stroke-width="1"/></pattern>
<pattern id="rack" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#d8e4d9"/><path d="M0 0L8 8" stroke="#9bb2a0" stroke-width=".8"/></pattern>
<pattern id="concrete" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#d4d9d8"/><circle cx="2" cy="2" r=".7" fill="#a9b3b4"/></pattern>
<pattern id="unknown" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="#c99185" stroke-width="1.1"/></pattern>
<clipPath id="planClip"><rect x="${px-1}" y="${Y(4400)}" width="${12000*planScale+2}" height="${4400*planScale+2}"/></clipPath>
</defs>
${rect(0,0,width,height,'','fill="#fbfaf7"')}${txt(45,56,'IAS · INDEPENDENT STUDY FEEDER','huge')}
${txt(46,87,'G43 niche retained · separate visible end-only crossing comparison · dimensions mm','subtitle')}
${rect(45,105,1710,35,'holdBand')}${txt(59,128,'HELD — NO INSTALLATION, PHYSICAL, STRUCTURAL OR FIRE / ACOUSTIC ACCEPTANCE','holdLabel')}
${rect(45,150,1205,501,'panel')}${rect(1268,150,487,501,'panel')}
<g clip-path="url(#planClip)">${plan}</g>${planAnnotations}${detail}
${rect(45,672,820,566,'panel')}${rect(915,672,840,566,'panel')}
${txt(63,705,`02 / SECTION A · Y${num(dy)} · THROUGH WC`,'sectionTitle')}
${txt(63,730,'Rejected — remote ends do not provide independent dry access','redText')}
${txt(933,705,`03 / SECTION B · Y${num(N.west.mouthMm[1])} · NORTH OF VOID`,'sectionTitle')}
${txt(933,730,'Held exposed segment below slab; full north route remains rejected','redText')}
${sA}${sB}
${txt(64,1199,`Board/PV optimistic reach lower bound ${num(directBound.eastOfPvReachLowerMm)} > ${num(D.choice.reachMm)} mm.`,'key')}
${txt(64,1222,`Crosses ${D.crossing.wallCrossings.length} unqualified boundaries; no qualified middle or dry east station.`,'small')}
${txt(933,1199,`Hall-only: west/east corner reach ${num(H.west.receiverCornerReachMm)} / ${num(H.east.receiverCornerReachMm)} mm.`,'key')}
${txt(933,1222,`West slide-operation gap ${num(H.west.slide?.operatorWorker??0)} mm; both stations remain in hall.`,'small')}
${rect(45,1257,1710,112,'panel')}
${txt(63,1284,'Separate actual end-only renewal and isolation holds','sectionTitle')}
${lines(63,1312,[`Declared one-coil + body reservation ${req.bodyAndCoilMm.map(num).join(' × ')}; optimistic deck + coil ${req.platformAndCoilMm.map(num).join(' × ')} mm. Actual coil reforming, support, tools and continuous capture not qualified.`,
 'Isolate / verify dead → independently park closures → capture both ends → release & withdraw old → present & insert new → restrain & terminate → restore boundaries → test before re-energising.',
 'Board/source link, independent isolation, actual carrier/anchors, terminal protection, dry segregated stations and classified closure remain required. No hidden door-head duct or midspan worker.'],23,'small')}
${txt(45,1400,`Private comparison | Source ${s.identity.slice(0,12)} | Result ${r.identity.slice(0,12)} | Geometry ${g.geometryDigest.slice(0,12)} | No adopted change to stair, cloak or retained lamp-first scheme.`,'tiny')}
</svg>\n`
}
