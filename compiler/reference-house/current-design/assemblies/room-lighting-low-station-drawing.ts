/** Dimensional source witness; no geometry is authored here for unknown terminals or tools. */
type XY=readonly[number,number]
type XYZ=readonly[number,number,number]
type Box=readonly[number,number,number,number]
const esc=(v:string|number)=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const f=(v:number|null|undefined,d=1)=>v==null?'held':Number(v.toFixed(d)).toString()
const n=(v:number)=>Number(v.toFixed(2))
const t=(x:number,y:number,v:string|number,c='body',a='start')=>`<text x="${n(x)}" y="${n(y)}" class="${c}" text-anchor="${a}">${esc(v)}</text>`
const l=(a:XY,b:XY,c='fine')=>`<path class="${c}" d="M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}"/>`
const r=(x:number,y:number,w:number,h:number,c:string)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" class="${c}"/>`
const o=(x:number,y:number,rad:number,c:string)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(rad)}" class="${c}"/>`
const poly=(p:readonly XY[],c:string,attr='')=>`<polyline points="${p.map(v=>v.map(n).join(',')).join(' ')}" class="${c}" ${attr}/>`
const dim=(a:XY,b:XY,s:string,vertical=false)=>{
 const m:XY=[(a[0]+b[0])/2,(a[1]+b[1])/2],tick=(p:XY)=>l([p[0]-4,p[1]+4],[p[0]+4,p[1]-4])
 return l(a,b)+tick(a)+tick(b)+(vertical?`<text class="small" text-anchor="middle" transform="translate(${n(m[0]-9)} ${n(m[1])}) rotate(-90)">${esc(s)}</text>`:t(m[0],m[1]-7,s,'small','middle'))
}
const css=`text{font-family:DejaVu Sans,Arial,sans-serif;fill:#30352f}.title{font:40px Georgia,serif}.head{font:25px Georgia,serif}.sub{font-size:16px;fill:#656c61}.body{font-size:15px}.small{font-size:12px;fill:#686e65}.bold{font-size:14px;font-weight:600}.alert{font-size:14px;font-weight:600;fill:#9c4833}.fine{fill:none;stroke:#777d73;stroke-width:1}.rule{fill:none;stroke:#c4c6bb;stroke-width:1}.wall{fill:#e0d7c5;stroke:#8c8170;stroke-width:1}.core{fill:url(#core);stroke:#8c8170;stroke-width:1}.bodybox{fill:#bdc8c6;stroke:#485f5c;stroke-width:1.5}.held{fill:none;stroke:#ad563b;stroke-width:2;stroke-dasharray:7 4}.axis{fill:none;stroke:#447a67;stroke-width:1.4;stroke-dasharray:7 5}.route{fill:none;stroke:#b9cbd9;stroke-opacity:.72;stroke-linejoin:round;stroke-linecap:round}.routeaxis{fill:none;stroke:#426585;stroke-width:2;stroke-dasharray:5 5}.altSweep{fill:none;stroke:#8db795;stroke-opacity:.35;stroke-linejoin:round;stroke-linecap:round}.alternate{fill:none;stroke:#6d8b6f;stroke-width:2;stroke-dasharray:6 4}.floor{fill:#fffdf6;stroke:#797f75;stroke-width:1.2}.obstacle{fill:#dad3c2;stroke:#8b8272;stroke-width:1}.presenter{fill:#e8c8bb;fill-opacity:.65;stroke:#a74c35;stroke-width:2;stroke-dasharray:6 4}.reserve{fill:#d8e1d9;fill-opacity:.36;stroke:#447a67;stroke-dasharray:6 4}.step{fill:#eac784;stroke:#8b692f;stroke-width:1.1}.turn{fill:none;stroke:#a66b27;stroke-width:2.3;stroke-dasharray:3 3}.gridBorder{fill:none;stroke:#7b8075;stroke-width:1.3}.gridText{font-size:13px;font-weight:600;fill:#30352f}.gridDark{font-size:13px;font-weight:600;fill:#fffdf5}`
const svg=(title:string,w:number,h:number,body:string)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${esc(title)}</title><defs><pattern id="core" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#d8c9ae"/><path d="M-1 1L1-1M0 9L9 0M8 10L10 8" stroke="#a89b83" stroke-width=".65"/></pattern></defs><style>${css}</style><rect width="${w}" height="${h}" fill="#f7f5ee"/>${body}</svg>\n`
export type StationSectionDrawing={
 identity:string;crossingXZ:XY;retainedHighAxes:readonly XY[];finishY:XY;coreY:XY;mouthMm:number;axialMm:number;reservedOutlet:XYZ;productOutlet:XYZ;
 productReference:string;bodyDimsMm:XYZ;boxDepthMm:number|null;knockoutMm:number|null;carrierGrossMm:number;stockSummary:string;
 studyReceiverMm:readonly number[];hallReceiverMm:readonly number[];stages:readonly{title:string;note:string}[];
 stationHold:string;isolationHold:string;board:{station:Box;field:Box;conflictCount:number};supportPoints:readonly XYZ[]
}
export type HallAccessDrawing={studyFaceY:number;viewBounds:Box;floorBands:readonly Box[];obstacles:readonly{id:string;box:Box}[];
 preservedPath:readonly XY[];radiusMm:number;presenter:Box;escapeReserveMm:number;candidatePath?:readonly XY[];worker?:Box;turn?:Box;notes:readonly string[]}
export function drawFittedLowStation(s:StationSectionDrawing,h:HallAccessDrawing){
 const out=[t(48,63,'Open the station, not the wall','title'),t(48,94,'Study · retained wall and dimensional product witnesses · millimetres','sub'),t(1432,62,'REFERENCE HOUSE / IAS','small','end'),l([48,120],[1432,120],'rule'),
 t(48,164,'01   Section through the low crossing','head'),t(48,190,`X ${f(s.crossingXZ[0])} / Z ${f(s.crossingXZ[1])}  ·  Study ←   Hall →`,'sub')]
 const face=s.finishY[0],k=1.55,y=(v:number)=>570+(v-face)*k,z=(v:number)=>372-(v-s.crossingXZ[1])*k,lo=s.crossingXZ[1]-82,hi=s.crossingXZ[1]+82
 const cut=(a:number,b:number,low:number,high:number,c:string)=>r(y(a),z(high),(b-a)*k,(high-low)*k,c)
 out.push(cut(s.finishY[0],s.finishY[1],lo,hi,'wall'),cut(s.coreY[0],s.coreY[1],lo,hi,'core'),
 cut(s.finishY[0],s.finishY[1],s.crossingXZ[1]-s.mouthMm/2,s.crossingXZ[1]+s.mouthMm/2,'floor'),
 l([y(s.studyReceiverMm[0]),z(s.crossingXZ[1])],[y(s.hallReceiverMm[1]),z(s.crossingXZ[1])],'axis'),
 cut(s.productOutlet[1],face,s.crossingXZ[1]-s.bodyDimsMm[1]/2,s.crossingXZ[1]+s.bodyDimsMm[1]/2,'bodybox'),
 l([y(s.reservedOutlet[1]),z(hi)],[y(s.reservedOutlet[1]),z(lo)],'held'),l([y(s.productOutlet[1]),z(hi)],[y(s.productOutlet[1]),z(lo)]),
 t(48,233,'Product envelope only','bold'),t(48,256,s.productReference,'body'),t(48,277,`${s.bodyDimsMm.map(v=>f(v)).join(' × ')} mm (W × H × D)`,'small'),
 t(48,298,`Box depth ${f(s.boxDepthMm)} · knockouts Ø${f(s.knockoutMm)}`,'small'),t(48,320,'Nominal central port; actual fit/terminals held.','alert'),
 t(1020,233,'No fitted port inferred','bold'),t(1020,255,`Wall mouth Ø${f(s.mouthMm)} comparison`,'small'),
 t(1020,277,s.stockSummary,'small'),t(1020,299,'Bore and boundary seal not selected.','alert'),
 dim([y(s.productOutlet[1]),z(hi)-15],[y(face),z(hi)-15],f(s.bodyDimsMm[2])+' body'),
 dim([y(s.reservedOutlet[1]),z(hi)-40],[y(s.productOutlet[1]),z(hi)-40],f(s.carrierGrossMm)+' gross'),
 dim([y(s.finishY[0]),z(lo)+24],[y(s.finishY[1]),z(lo)+24],f(s.finishY[1]-face)+' wall'),
 dim([y(s.studyReceiverMm[0]),z(lo)+54],[y(face),z(lo)+54],f(s.axialMm)+' raw receiver'),
 dim([y(s.finishY[1]),z(lo)+54],[y(s.hallReceiverMm[1]),z(lo)+54],f(s.axialMm)+' raw presenter'),
 t(48,576,'Retained high axes: '+s.retainedHighAxes.map(v=>`X${f(v[0])} / Z${f(v[1])}`).join('  ·  '),'small'),
 t(48,602,s.stationHold,'alert'),l([48,630],[1432,630],'rule'),t(48,670,'02   Hall access conflict','head'),t(812,670,'03   Fixed-feed renewal sequence','head'))
 // Exact support work points are requirements, not drawn clamps.
 for(const point of s.supportPoints)out.push(o(y(point[1]),z(point[2]),4,'step'))
 out.push(t(1020,329,'Dots: required positive capture points.','small'))
 const [x0,y0,x1,y1]=h.viewBounds,scale=Math.min(690/(x1-x0),430/(y1-y0)),p=(v:XY):XY=>[72+(v[0]-x0)*scale,742+(y1-v[1])*scale]
 const box=(v:Box,c:string)=>{const a=p([v[0],v[3]]);return r(a[0],a[1],(v[2]-v[0])*scale,(v[3]-v[1])*scale,c)}
 out.push(t(48,700,`Existing escape radius ${f(h.radiusMm)} mm · presenter reserve ${f(h.escapeReserveMm,2)} mm`,'sub'),'<defs><clipPath id="hallClip"><rect x="48" y="722" width="730" height="465"/></clipPath></defs><g clip-path="url(#hallClip)">')
 for(const v of h.floorBands)out.push(box(v,'floor'))
 for(const v of h.obstacles)out.push(box(v.box,'obstacle'))
 if(h.preservedPath.length>1)out.push(poly(h.preservedPath.map(p),'route',`stroke-width="${n(2*h.radiusMm*scale)}"`),poly(h.preservedPath.map(p),'routeaxis'))
 if(h.candidatePath?.length)out.push(poly(h.candidatePath.map(p),'altSweep',`stroke-width="${n(2*h.radiusMm*scale)}"`),poly(h.candidatePath.map(p),'alternate'))
 if(h.worker){out.push(box(h.worker,'reserve'));const w=p([(h.worker[0]+h.worker[2])/2,(h.worker[1]+h.worker[3])/2]);out.push(o(w[0],w[1],(h.worker[2]-h.worker[0])*scale/2,'held'))}
 out.push(box(h.presenter,'presenter'))
 const site=p([s.crossingXZ[0],h.studyFaceY]);out.push(o(site[0],site[1],5,'step'),t(site[0]+13,site[1]+17,`X${f(s.crossingXZ[0])} low axis`,'small'),'</g>',
 t(48,1204,'Blue: existing escape sweep · red rectangle: presenter · dashed circle: worker','small'))
 h.notes.slice(0,3).forEach((v,i)=>out.push(t(48,1227+20*i,v,'small')))
 s.stages.slice(0,8).forEach((v,i)=>{const yy=709+i*68;out.push(o(824,yy+6,13,'step'),t(824,yy+11,i+1,'bold','middle'),t(850,yy,v.title,'bold'),t(850,yy+23,v.note,'small'))})
 // Existing upstream utility-board geometry is an independent plan witness.
 const bs=s.board.station,bf=s.board.field,sk=.215,xb=846,yb=1084
 const bp=(v:Box,c:string)=>r(xb+(v[0]-bs[0])*sk,yb+(v[1]-bs[1])*sk,(v[2]-v[0])*sk,(v[3]-v[1])*sk,c)
 out.push(t(812,1050,'04   Upstream isolation territory','head'),bp(bs,'bodybox'),bp(bf,'reserve'),
  t(xb+32,yb+60,'Board','small','middle'),t(xb+172,yb+60,'Working field','small','middle'),
  dim([xb,yb+155],[xb+(bs[2]-bs[0])*sk,yb+155],f(bs[2]-bs[0])),
  dim([xb+(bf[0]-bs[0])*sk,yb+155],[xb+(bf[2]-bs[0])*sk,yb+155],f(bf[2]-bf[0])),
  dim([xb-16,yb],[xb-16,yb+(bs[3]-bs[1])*sk],f(bs[3]-bs[1]),true),
  t(1170,1098,`X${f(bs[0])} / Y${f(bs[1])}`,'small'),t(1170,1120,`${s.board.conflictCount} declared static conflicts`,'small'),
  t(1170,1142,'Actual device, spare way,','small'),t(1170,1162,'standing and tool fit held.','alert'))
 out.push(l([48,1300],[1432,1300],'rule'),t(48,1330,s.isolationHold,'alert'),t(1432,1358,'Source '+s.identity.slice(0,16),'small','end'))
 return svg('Low Study lighting station – fitted envelope and escape comparison',1480,1380,out.join('\n'))
}
export type PhotoPoint={x:number;y:number;lux:number}
export type PhotoGrid={name:string;bounds:Box;points:readonly PhotoPoint[];source:readonly XYZ[];pointZ:number;averageTarget:number;minimumTarget:number;minimum:number;average:number;maximum:number;uniformity:number;assumption:string;qualification:string}
export function drawRoomLightPhotometry(grids:readonly PhotoGrid[],identity:string){
 if(!grids.length||grids.length>5)throw Error('IAS_PHOTOMETRY_DRAWING_GRID_COUNT')
 const out=[t(48,63,'Light on the working plane','title'),t(48,94,'Occupied furniture and authored emitters · direct illuminance comparison (lux), not installed performance','sub'),l([48,120],[1432,120],'rule')]
 for(const [i,g] of grids.entries()){
  const col=i%2,row=Math.floor(i/2),x=48+col*730,y=150+row*452,[a,b,c,d]=g.bounds
  const scale=Math.min(500/(c-a),244/(d-b)),p=(v:XY):XY=>[x+90+(v[0]-a)*scale,y+85+(d-v[1])*scale]
  const top=p([a,d]),w=(c-a)*scale,h=(d-b)*scale
  out.push(t(x,y+20,g.name,'head'),t(x,y+48,`Plane Z ${f(g.pointZ)} mm · mean / sample min target ${f(g.averageTarget)} / ${f(g.minimumTarget)} lx`,'sub'),r(top[0],top[1],w,h,'floor'))
  const xs=[...new Set(g.points.map(q=>q.x))].sort((a,b)=>a-b),ys=[...new Set(g.points.map(q=>q.y))].sort((a,b)=>a-b)
  const xc=[a,...xs.slice(1).map((v,j)=>(v+xs[j])/2),c],yc=[b,...ys.slice(1).map((v,j)=>(v+ys[j])/2),d]
  for(const q of g.points){
   const ix=xs.indexOf(q.x),iy=ys.indexOf(q.y),box:Box=[xc[ix],yc[iy],xc[ix+1],yc[iy+1]]
   if(box[2]<=box[0]||box[3]<=box[1])continue
   const tl=p([box[0],box[3]]),ct=p([(box[0]+box[2])/2,(box[1]+box[3])/2]),ratio=q.lux/g.averageTarget
   const fill=q.lux<g.minimumTarget?'#e9d7cb':ratio<1?'#e8d7a0':ratio<2?'#b6c7aa':'#819f85'
   out.push(`<rect x="${n(tl[0])}" y="${n(tl[1])}" width="${n((box[2]-box[0])*scale)}" height="${n((box[3]-box[1])*scale)}" fill="${fill}" stroke="#f7f5ee" stroke-width="1"/>`)
   out.push(t(ct[0],ct[1]+4,f(q.lux,0),ratio>=2?'gridDark':'gridText','middle'))
  }
  out.push(r(top[0],top[1],w,h,'gridBorder'),dim([top[0],top[1]+h+19],[top[0]+w,top[1]+h+19],f(c-a)+' mm'),dim([top[0]-20,top[1]],[top[0]-20,top[1]+h],f(d-b)+' mm',true))
  out.push(t(x,y+370,`Min ${f(g.minimum)}   ·   mean ${f(g.average)}   ·   max ${f(g.maximum)} lx   ·   U₀ ${f(g.uniformity,2)}`,'bold'),
   t(x,y+392,g.assumption,'small'),t(x,y+414,g.qualification,g.minimum>=g.minimumTarget&&g.average>=g.averageTarget?'small':'alert'),t(x,y+434,'Emitter: '+g.source.map(v=>v.map(n).join(' / ')).join('; ')+' mm (X / Y / Z)','small'))
 }
 const end=170+Math.ceil(grids.length/2)*452
 out.push(l([48,end],[1432,end],'rule'),t(48,end+28,'Each cell shows one sample (not continuous illumination). Daylight, interreflection, actual optics, screen glare, maintenance and installation remain held.','alert'),t(1432,end+51,'Source '+identity.slice(0,16),'small','end'))
 return svg('Study desk and kitchen worktop illuminance comparisons',1480,end+70,out.join('\n'))
}
export type HallComparisonPanel={name:string;drawing:HallAccessDrawing;noseY:number;crossingX:number;outletX:number;outletY:number;workerEscapeMm:number;workerPresenterMm:number;workerReachMm:number;note:string;detail?:string}
export function drawHallAlternativeComparison(panels:readonly HallComparisonPanel[],identity:string){
 if(panels.length!==2)throw Error('IAS_HALL_COMPARISON_REQUIRES_TWO')
 const out=[t(48,63,'No hall work at the expense of escape','title'),t(48,94,'Two local plan comparisons · unchanged outlet, two crossing positions · dimensions in millimetres','sub'),l([48,120],[1432,120],'rule')]
 for(const [i,v]of panels.entries()){
  const h=v.drawing,x=48+i*730,[x0,y0,x1,y1]=h.viewBounds,scale=Math.min(650/(x1-x0),440/(y1-y0)),p=(q:XY):XY=>[x+34+(q[0]-x0)*scale,228+(y1-q[1])*scale]
  const b=(q:Box,c:string)=>{const a=p([q[0],q[3]]);return r(a[0],a[1],(q[2]-q[0])*scale,(q[3]-q[1])*scale,c)}
  out.push(t(x,165,v.name,'head'),t(x,194,`Crossing X${f(v.crossingX)} · outlet X${f(v.outletX)} · nose Y${f(v.noseY)}`,'sub'),
   `<defs><clipPath id="altClip${i}"><rect x="${x}" y="210" width="685" height="475"/></clipPath></defs><g clip-path="url(#altClip${i})">`)
  for(const q of h.floorBands)out.push(b(q,'floor'))
  for(const q of h.obstacles)out.push(b(q.box,'obstacle'))
  out.push(poly(h.preservedPath.map(p),'route',`stroke-width="${n(2*h.radiusMm*scale)}"`),poly(h.preservedPath.map(p),'routeaxis'))
  if(h.candidatePath?.length)out.push(poly(h.candidatePath.map(p),'altSweep',`stroke-width="${n(2*h.radiusMm*scale)}"`),poly(h.candidatePath.map(p),'alternate'))
  if(h.worker){out.push(b(h.worker,'reserve'));const w=p([(h.worker[0]+h.worker[2])/2,(h.worker[1]+h.worker[3])/2]);out.push(o(w[0],w[1],(h.worker[2]-h.worker[0])*scale/2,'held'))}
  out.push(b(h.presenter,'presenter'));if(h.turn)out.push(b(h.turn,'turn'))
  const cross=p([v.crossingX,h.studyFaceY]),outlet=p([v.outletX,v.outletY])
  out.push(o(cross[0],cross[1],5,'step'),o(outlet[0],outlet[1],5,'step'))
  if(v.crossingX!==v.outletX)out.push(l(outlet,p([v.crossingX,v.outletY]),'held'),l(p([v.crossingX,v.outletY]),cross,'held'),
   dim([outlet[0],outlet[1]+32],[cross[0],outlet[1]+32],f(Math.abs(v.crossingX-v.outletX))+' lateral'))
  out.push('</g>',t(x,708,`Presenter / escape ${f(h.escapeReserveMm,2)} · worker / escape ${f(v.workerEscapeMm,2)} mm`,'bold'),
   t(x,733,`Worker / presenter ${f(v.workerPresenterMm,2)} · reach reserve ${f(v.workerReachMm,2)} mm`,'small'),
   t(x,758,v.note,'alert'));if(v.detail)out.push(t(x,779,v.detail,'small'))
 }
 out.push(l([48,790],[1432,790],'rule'),t(48,821,'Blue: original sweep · green: trial sweep · red rectangle: presenter · orange outline: turn reservation · dashed circle: worker','small'),
 t(48,850,'+40 mm is a geometric landing/rail sensitivity, not a permitted stair change, adopted route or proof of an actual cradle.','alert'),t(1432,878,'Source '+identity.slice(0,16),'small','end'))
 return svg('Study hall access: rejection and unselected landing-depth sensitivity',1480,900,out.join('\n'))
}
