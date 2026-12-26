/** Orthographic comparison views. Explicit input geometry is supplied by the lighting adapter, never authored here. */
export type XY=readonly [number,number]
export type XYZ=readonly [number,number,number]
export type Box=readonly [number,number,number,number]
export type RoomDrawing={name:string; bands:readonly Box[]; furniture:readonly {id:string;box:Box}[];
  openings:readonly {id:string;kind:string;a:XY;b:XY;widthMm:number}[];
  lamps:readonly {id:string;kind:string;at:XYZ}[]; tasks:readonly {id:string;at:XYZ}[];
  stations:readonly {id:string;at:XYZ}[]; leads:readonly (readonly XYZ[])[]; accessBoxes?:readonly Box[]; notes:readonly string[]}
const esc=(s:string|number)=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[m]!))
const n=(v:number)=>Number(v.toFixed(2))
const f=(v:number)=>String(Number(v.toFixed(1)))
const text=(x:number,y:number,s:string,cls='note',anchor='start')=>`<text x="${n(x)}" y="${n(y)}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`
const line=(a:XY,b:XY,cls='edge')=>`<path class="${cls}" d="M${n(a[0])} ${n(a[1])} L${n(b[0])} ${n(b[1])}"/>`
const poly=(p:readonly XY[],cls:string)=>`<polyline class="${cls}" points="${p.map(q=>q.map(n).join(',')).join(' ')}"/>`
const circle=(x:number,y:number,r:number,cls:string)=>`<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`
const rect=(x:number,y:number,w:number,h:number,cls:string)=>`<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"/>`
const css=`text{font-family:DejaVu Sans,Arial,sans-serif;fill:#2c2c28}.title{font:40px Georgia,serif}.head{font:26px Georgia,serif}.sub{font-size:16px;fill:#62665e}.note{font-size:14px}.small{font-size:11px;fill:#686a62}.label{font-size:12px;font-weight:600}.warn{font-size:14px;font-weight:600;fill:#9a4a32}.edge{stroke:#454942;stroke-width:2;fill:none}.wall{stroke:#454942;stroke-width:7;fill:none}.floor{fill:#fffdf7;stroke:none}.furniture{fill:#e6dfcf;stroke:#9a8f78;stroke-width:1.2}.window{stroke:#829eae;stroke-width:7;fill:none}.windowDetail{stroke:#f5f5ef;stroke-width:2;fill:none}.door{stroke:#fffdf7;stroke-width:9;fill:none}.doorEdge{stroke:#77796c;stroke-width:1.4;fill:none;stroke-dasharray:4 3}.dimension{stroke:#77796c;stroke-width:.9;fill:none}.lamp{fill:#e8b965;stroke:#795621;stroke-width:1.8}.task{fill:none;stroke:#a87b32;stroke-width:1.4;stroke-dasharray:3 2}.outlet{fill:#477969;stroke:white;stroke-width:1}.cord{fill:none;stroke:#477969;stroke-width:2;stroke-dasharray:6 4;stroke-linejoin:round}.rule{stroke:#c8c7bc;stroke-width:1;fill:none}.access{fill:#d1e2db;stroke:#477969;stroke-width:1.4;stroke-dasharray:6 4}.held{fill:none;stroke:#ad563b;stroke-width:2;stroke-dasharray:6 5}.surface{fill:#dad5c7;stroke:#898476;stroke-width:1}.stock{fill:#b4c7be;stroke:#477969;stroke-width:1.2}`
const svg=(title:string,w:number,h:number,body:string)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${esc(title)}</title><style>${css}</style><rect fill="#f7f5ee" width="${w}" height="${h}"/>${body}</svg>\n`
const bounds=(bs:readonly Box[]):Box=>[Math.min(...bs.map(b=>b[0])),Math.min(...bs.map(b=>b[1])),Math.max(...bs.map(b=>b[2])),Math.max(...bs.map(b=>b[3]))]
function boundary(bs:readonly Box[]){
  const xs=[...new Set(bs.flatMap(b=>[b[0],b[2]]))].sort((a,b)=>a-b),ys=[...new Set(bs.flatMap(b=>[b[1],b[3]]))].sort((a,b)=>a-b)
  const inside=(x:number,y:number)=>bs.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])
  const result:{a:XY;b:XY}[]=[]
  for(const x of xs)for(let i=1;i<ys.length;i++){const a=ys[i-1],b=ys[i],m=(a+b)/2;if(inside(x-.001,m)!==inside(x+.001,m))result.push({a:[x,a],b:[x,b]})}
  for(const y of ys)for(let i=1;i<xs.length;i++){const a=xs[i-1],b=xs[i],m=(a+b)/2;if(inside(m,y-.001)!==inside(m,y+.001))result.push({a:[a,y],b:[b,y]})}
  return result
}
function dim(a:XY,b:XY,s:string,vert=false){
 const m:XY=[(a[0]+b[0])/2,(a[1]+b[1])/2],tick=(p:XY)=>line([p[0]-4,p[1]+4],[p[0]+4,p[1]-4],'dimension')
 return line(a,b,'dimension')+tick(a)+tick(b)+(vert?`<text class="small" text-anchor="middle" transform="translate(${n(m[0]-7)} ${n(m[1])}) rotate(-90)">${esc(s)}</text>`:text(m[0],m[1]-7,s,'small','middle'))
}
function drawRoom(r:RoomDrawing,origin:XY,scale:number){
 const [x0,y0,x1,y1]=bounds(r.bands),w=(x1-x0)*scale,h=(y1-y0)*scale
 const p=(q:readonly number[]):XY=>[origin[0]+(q[0]-x0)*scale,origin[1]+(y1-q[1])*scale]
 const box=(b:Box,c:string)=>{const a=p([b[0],b[3]]);return rect(a[0],a[1],(b[2]-b[0])*scale,(b[3]-b[1])*scale,c)}
 const out:string[]=[]
 for(const b of r.bands)out.push(box(b,'floor'))
 for(const e of boundary(r.bands))out.push(line(p(e.a),p(e.b),'wall'))
 for(const o of r.openings){const a=p(o.a),b=p(o.b),m:XY=[(a[0]+b[0])/2,(a[1]+b[1])/2],v=Math.abs(a[1]-b[1])>Math.abs(a[0]-b[0])
  out.push(line(a,b,o.kind==='window'?'window':'door'),line(a,b,o.kind==='window'?'windowDetail':'doorEdge'))
  out.push(text(m[0]+(v?12:0),m[1]+(v?2:-10),o.id.replace(/^.*\//,'')+' · '+f(o.widthMm),'small',v?'start':'middle'))
 }
 for(const j of r.furniture){out.push(box(j.box,'furniture'));const a=p([(j.box[0]+j.box[2])/2,(j.box[1]+j.box[3])/2]);if((j.box[2]-j.box[0])*scale>65&&(j.box[3]-j.box[1])*scale>20)out.push(text(a[0],a[1]+4,j.id.replace(/^.*\//,''),'small','middle'))}
 for(const b of r.accessBoxes??[])out.push(box(b,'access'))
 for(const route of r.leads)out.push(poly(route.map(p),'cord'))
 for(const task of r.tasks){const q=p(task.at);out.push(circle(q[0],q[1],13,'task'),line([q[0]-4,q[1]],[q[0]+4,q[1]],'dimension'))}
 for(const [i,l] of r.lamps.entries()){const q=p(l.at);out.push(circle(q[0],q[1],l.kind.includes('fixed')?10:8,'lamp'),text(q[0]+12,q[1]-10,String(i+1),'label'))}
 for(const s of r.stations){const q=p(s.at);out.push(rect(q[0]-4,q[1]-4,8,8,'outlet'))}
 out.push(dim([origin[0],origin[1]+h+27],[origin[0]+w,origin[1]+h+27],f(x1-x0)+' mm'),dim([origin[0]-28,origin[1]],[origin[0]-28,origin[1]+h],f(y1-y0)+' mm',true))
 return out.join('\n')
}
export function drawRoomLightingPlans(rooms:readonly RoomDrawing[],identity:string){
 if(rooms.length!==2||rooms.some(r=>!r.bands.length))throw Error('Two supported room comparisons required')
 const scale=.135,out=[text(48,63,'Rooms lit for living','title'),text(48,95,'Two furnished room comparisons · occupied geometry · dimensions in millimetres','sub'),text(1432,62,'REFERENCE HOUSE / IAS','small','end'),line([48,120],[1432,120],'rule')]
 for(const [i,r] of rooms.entries()){
  const x=i===0?92:814,[x0,y0,x1,y1]=bounds(r.bands)
  out.push(text(x-44,162,(i+1).toString().padStart(2,'0')+'   '+r.name,'head'),text(x-44,188,`${f(x1-x0)} × ${f(y1-y0)} mm extents`,'sub'),drawRoom(r,[x,222],scale))
  out.push(text(x-44,723,'Lighting positions','label'))
  r.lamps.forEach((l,j)=>out.push(text(x-44,746+j*22,`${j+1}    ${l.id.replace(/^.*\//,'').replaceAll('-',' ')}   ·   Z ${f(l.at[2])}`)))
  r.notes.slice(0,3).forEach((s,j)=>out.push(text(x-44,850+j*22,s,'small')))
 }
 out.push(line([48,924],[1432,924],'rule'),circle(57,951,8,'lamp'),text(73,956,'Luminaire','note'),circle(270,951,10,'task'),text(286,956,'Task witness','note'),rect(484,946,10,10,'outlet'),text(502,956,'Outlet / connection','note'),line([742,951],[779,951],'cord'),text(790,956,'Portable lead (plan)','note'),line([1040,951],[1075,951],'window'),text(1088,956,'Window aperture','note'),text(48,1005,'Comparison only. No light-level, glare, product, installed supply or physical performance acceptance.','warn'),text(1432,1005,'Source '+identity.slice(0,16),'small','end'))
 return svg('Reference House — Study and kitchen room lighting plans',1480,1035,out.join('\n'))
}
export type ServiceDrawing={name:string;outlet:XYZ;plugHeightMm:number;plugDepthMm:number;installedDepthMm:number;withdrawalMm:number;operatingDepthMm:number;
 faceDepthMm:number;highLighting:XYZ;highSocket:XYZ;status:string;reachReserveMm:number;
 low:{crossingXZMm:readonly number[];finishFacesYMm:readonly number[];coreFacesYMm:readonly number[];axialRequirementMm:number;mouthMm:number;capRadialReserveMm:number;rawRadialReserveMm:number};
 stages:readonly {title:string;note:string}[]}
export function drawRoomLightingService(s:ServiceDrawing,identity:string){
 const scale=2.35,face=565,y=335,q=(d:number)=>face-d*scale,ph=s.plugHeightMm*scale
 const out=[text(48,60,'An ordinary accessible light boundary','title'),text(48,93,'Study · sectional low accessory comparison · dimensions in millimetres','sub'),line([48,120],[1432,120],'rule'),
  text(48,157,'01   Release toward the room','head'),text(780,157,'02   Renewal operation','head'),
  rect(face,182,s.faceDepthMm*scale,352,'surface'),line([face,182],[face,534],'edge'),
  rect(q(s.installedDepthMm),y-ph/2,s.installedDepthMm*scale,ph,'stock'),
  rect(q(s.withdrawalMm+s.plugDepthMm),y-ph/2,s.plugDepthMm*scale,ph,'access'),
  line([q(s.plugDepthMm)-10,y],[q(s.withdrawalMm+s.plugDepthMm)-10,y],'cord'),
  text(48,199,'Roomward ←','label'),text(48,226,`X ${f(s.outlet[0])} / Y ${f(s.outlet[1])} / Z ${f(s.outlet[2])}`),
  text(48,250,'Independent enclosure and support.','small'),text(face+7,193,'Local face step','small'),
  dim([q(s.plugDepthMm),449],[face,449],f(s.plugDepthMm)+' plug depth witness'),
  dim([q(s.withdrawalMm),472],[face,472],f(s.withdrawalMm)+' normal draw'),
  dim([q(s.operatingDepthMm),512],[face,512],f(s.operatingDepthMm)+' operating depth'),
  text(48,572,`Access screen: ${s.status.replaceAll('_',' ').toLowerCase()} · reach reserve ${f(s.reachReserveMm)} mm`,'note'),
  line([48,611],[1432,611],'rule'),text(48,648,'03   Retained high level boundary','head'),
  text(48,684,`Held lighting axis: X ${f(s.highLighting[0])} / Z ${f(s.highLighting[2])}`),text(48,710,`Stationary adjacent socket: X ${f(s.highSocket[0])} / Z ${f(s.highSocket[2])}`),
  text(48,753,'No attempt to draw the high feed, sleeve pot or hidden connector through the finish.','warn')]
 s.stages.slice(0,5).forEach((v,i)=>{const y=193+i*77;out.push(circle(798,y+4,15,'lamp'),text(798,y+9,String(i+1),'label','middle'),text(828,y,v.title,'label'),text(828,y+24,v.note,'small'))})
 const lo=s.low,k=1.26,cy=925,yy=(v:number)=>744+(v-lo.finishFacesYMm[0])*k
 const left=lo.finishFacesYMm[0]-lo.axialRequirementMm,right=lo.finishFacesYMm[1]+lo.axialRequirementMm
 out.push(line([48,787],[1432,787],'rule'),text(48,823,'04   Independent low straight boundary · comparison only','head'),
   text(48,852,`Proposed X ${f(lo.crossingXZMm[0])} / Z ${f(lo.crossingXZMm[1])}; retain both high crossings.`),
   rect(yy(lo.finishFacesYMm[0]),cy-55,(lo.finishFacesYMm[1]-lo.finishFacesYMm[0])*k,110,'surface'),
   rect(yy(lo.coreFacesYMm[0]),cy-55,(lo.coreFacesYMm[1]-lo.coreFacesYMm[0])*k,110,'furniture'),
   rect(yy(lo.finishFacesYMm[0]),cy-lo.mouthMm*k/2,(lo.finishFacesYMm[1]-lo.finishFacesYMm[0])*k,lo.mouthMm*k,'floor'),
   rect(yy(left),cy-24,lo.axialRequirementMm*k,48,'access'),
   rect(yy(lo.finishFacesYMm[1]),cy-24,lo.axialRequirementMm*k,48,'access'),
   line([yy(left),cy],[yy(right),cy],'cord'),
   dim([yy(left),cy+72],[yy(lo.finishFacesYMm[0]),cy+72],f(lo.axialRequirementMm)+' receiver requirement'),
   dim([yy(lo.finishFacesYMm[0]),cy+72],[yy(lo.finishFacesYMm[1]),cy+72],f(lo.finishFacesYMm[1]-lo.finishFacesYMm[0])+' wall'),
   dim([yy(lo.finishFacesYMm[1]),cy+72],[yy(right),cy+72],f(lo.axialRequirementMm)+' presenter requirement'),
   text(48,885,`Mouth Ø${f(lo.mouthMm)} · raw radial reserve ${f(lo.rawRadialReserveMm)} · cap ${f(lo.capRadialReserveMm)} mm`,'small'),
   text(48,1018,'Clear tangents are requirements, not proved receiver/tool envelopes or permission to cut.','warn'),
   line([48,1040],[1432,1040],'rule'),text(48,1075,'Fixed supply renewal, full fitted handling and material/electrical qualification remain held.','warn'),text(1432,1075,'Source '+identity.slice(0,16),'small','end'))
 return svg(s.name,1480,1110,out.join('\n'))
}
export type TaskSection={name:string;lamp:XYZ;task:XYZ;connection:XYZ;clearHeightMm:number|null;supportBox:Box;note:string}
export function drawTaskSections(sections:readonly TaskSection[],identity:string){
 const out=[text(48,63,'Light where it is needed','title'),text(48,94,'Actual source and task elevations · geometric witnesses, not simulated illumination','sub'),line([48,120],[1432,120],'rule')]
 for(const [i,s] of sections.entries()){
  const x0=i*730+58,top=212,scale=.133,xMin=Math.min(s.supportBox[0],s.lamp[0],s.task[0])-350
  const h=s.clearHeightMm??Math.max(s.lamp[2],s.connection[2],s.task[2]),floor=top+h*scale,px=(x:number)=>x0+85+(x-xMin)*scale,py=(z:number)=>floor-z*scale
  const L:XY=[px(s.lamp[0]),py(s.lamp[2])],T:XY=[px(s.task[0]),py(s.task[2])],C:XY=[px(s.connection[0]),py(s.connection[2])]
  out.push(text(x0,164,s.name,'head'),text(x0,190,`Emitter Y ${f(s.lamp[1])} / task Y ${f(s.task[1])} · XZ projection`,'sub'),
   line([x0+60,floor],[x0+610,floor],'edge'),line([x0+60,top],[x0+610,top],s.clearHeightMm===null?'held':'edge'),
   text(x0+64,top-7,s.clearHeightMm===null?'Clear height held':'Clear height '+f(h)+' mm','small'),
   line([px(s.supportBox[0]),T[1]],[px(s.supportBox[2]),T[1]],'edge'),line(C,L,'edge'),circle(L[0],L[1],11,'lamp'),circle(T[0],T[1],10,'task'),line(L,T,'cord'),
   text(L[0]+15,L[1]-10,'Emitter Z '+f(s.lamp[2]),'label'),text(T[0]+15,T[1]+24,'Task Z '+f(s.task[2]),'label'),
   dim([x0+40,top],[x0+40,floor],f(h)+(s.clearHeightMm===null?' mm reference':' mm'),true),
   dim([px(s.supportBox[0]),floor+30],[px(s.supportBox[2]),floor+30],f(s.supportBox[2]-s.supportBox[0])+' mm support width'),
   text(x0,700,`True XYZ source–task separation: ${f(Math.hypot(...s.lamp.map((v,j)=>v-s.task[j])))} mm`,'note'),text(x0,728,s.note,'small'))
 }
 out.push(line([48,765],[1432,765],'rule'),text(48,800,'The sightline is a distance witness only. Verify actual optic, glare, shadows, supports and maintenance access.','warn'),text(1432,800,'Source '+identity.slice(0,16),'small','end'))
 return svg('Study desk and kitchen table task elevations',1480,838,out.join('\n'))
}
