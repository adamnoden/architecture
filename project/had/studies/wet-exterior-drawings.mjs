const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
const text=(x,y,s,cl='label',extra='')=>`<text x="${x}" y="${y}" class="${cl}" ${extra}>${esc(s)}</text>`
const line=(a,b,attr='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${attr}/>`
const M=(x,y,x0,y0,k)=>({k,p:([a,b])=>[x+(a-x0)*k,y-(b-y0)*k]})
const rect=(m,[x,y,w,h],c)=>{const p=m.p([x,y+h]);return `<rect x="${p[0]}" y="${p[1]}" width="${w*m.k}" height="${h*m.k}" class="${c}"/>`}
const path=(m,pts,c='route',arrow=false)=>`<polyline points="${pts.map(m.p).map(v=>v.join(',')).join(' ')}" class="${c}" ${arrow?'marker-end="url(#arrow)"':''}/>`
const circle=(m,q,r,c)=>{const p=m.p(q);return `<circle cx="${p[0]}" cy="${p[1]}" r="${r*m.k}" class="${c}"/>`}
const L=(m,p,s,c='small',a='')=>text(...m.p(p),s,c,a)
const dim=(m,a,b,s,o=[0,-9])=>{const q=m.p(a),r=m.p(b),d=[r[0]-q[0],r[1]-q[1]],len=Math.hypot(...d),n=[-d[1]/len*5,d[0]/len*5];return line(q,r,'class="dimline"')+[q,r].map(p=>line([p[0]-n[0],p[1]-n[1]],[p[0]+n[0],p[1]+n[1]],'class="dimline"')).join('')+text((q[0]+r[0])/2+o[0],(q[1]+r[1])/2+o[1],s,'dimension','text-anchor="middle"')}
const panel=(x,y,w,h,title)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#aeb8bb"/>`+text(x+20,y+35,title,'panel')
const notes=(x,y,ss,step=30)=>ss.map((s,i)=>text(x,y+i*step,s,i===0?'reject':'label')).join('')
const tag=(m,p,s)=>{const [x,y]=m.p(p);return `<circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="#963f36" stroke-width="2"/>`+text(x,y+5,s,'small','text-anchor="middle"')}
const plan=([x,y,z,w,d,h])=>[x,y,w,d],xywh=([a,b,c,d])=>[a,b,c-a,d-b]
const x2=v=>v[0]+v[2],y2=v=>v[1]+v[3],ctr=v=>[v[0]+v[2]/2,v[1]+v[3]/2]
const inter=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(x2(a),x2(b))-Math.max(a[0],b[0]),Math.min(y2(a),y2(b))-Math.max(a[1],b[1])]
const style=`text{font-family:Arial,sans-serif;fill:#24343d}.title{font-size:34px;font-weight:bold}.subtitle{font-size:19px;fill:#54636a}.panel{font-size:25px;font-weight:bold}.label{font-size:21px}.small{font-size:17px}.light{font-size:17px;fill:#fff;font-weight:bold}.backlabel{font-size:17px;paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round}.dimension{font-size:18px;font-weight:bold;fill:#324953}.reject{font-size:23px;font-weight:bold;fill:#963f36}.footer{font-size:17px;fill:#536470}.house{fill:#f6f1e6;stroke:#88928d}.wall{fill:#526771;stroke:#42545c;stroke-width:1}.dry{fill:#d2e8e2;stroke:#56877e}.escape{fill:#d6ead4;stroke:#659968}.wet{fill:#d9b99d;stroke:#9d6f56}.water{fill:#cbdde9;stroke:#658bb1}.old{fill:#ddd7cc;fill-opacity:.55;stroke:#837a6b;stroke-dasharray:6 4}.block{fill:#dfaa9a;fill-opacity:.55;stroke:#a04b3a;stroke-width:2}.danger{fill:#c34c3b;fill-opacity:.82;stroke:#963b30;stroke-width:2}.compare{fill:#e4d1e4;stroke:#80578d}.outline{fill:none;stroke:#963f36;stroke-width:2;stroke-dasharray:7 5}.body{fill:#dceada;fill-opacity:.5;stroke:#508359;stroke-width:2;stroke-dasharray:5 3}.gauge{fill:#eacda9;fill-opacity:.78;stroke:#a06a3e;stroke-width:2}.ghost{fill:none;stroke:#a06a3e;stroke-dasharray:6 4;stroke-width:2}.route{fill:none;stroke:#a04b3a;stroke-width:3;stroke-linejoin:round;stroke-dasharray:7 4}.feeder{fill:none;stroke:#80578d;stroke-width:3;stroke-linejoin:round}.goodpath{fill:none;stroke:#518358;stroke-width:3;stroke-dasharray:4 4}.cold{fill:none;stroke:#216ba8;stroke-width:4;stroke-linejoin:round}.cut{stroke:#546771;stroke-width:2;stroke-dasharray:8 5;fill:none}.dimline{stroke:#405964;stroke-width:1.5}.duty0{stroke:#b3523e;fill:none;stroke-width:2.5}.duty1{stroke:#9c7b27;fill:none;stroke-width:2.5}.duty2{stroke:#3c76a6;fill:none;stroke-width:2.5}.duty3{stroke:#267975;fill:none;stroke-width:2.5}`
function shell(w,h,title,sub,body){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>${style}</style><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L6,3 L0,6 Z" fill="#963f36"/></marker></defs><rect width="${w}" height="${h}" fill="#f4f4f0"/>${text(30,48,title,'title')}${text(30,79,sub,'subtitle')}${body}${line([30,h-45],[w-30,h-45],'stroke="#728087"')}${text(30,h-19,'HAD · G114 · All dimensions mm · uniform scale within each geometric panel.','footer')}${text(w-30,h-19,'COMPARISON — NOT FOR CONSTRUCTION','reject','text-anchor="end"')}</svg>\n`
}
function walls(m,ws,range=null){
 let s='';for(const w of ws){const d=w.a[0]===w.b[0]?1:0,[f1,f2]=w.finishedFaces;const lo=Math.min(w.a[d],w.b[d]),hi=Math.max(w.a[d],w.b[d]);let at=lo
 const put=(a,b)=>{if(b<=a)return '';let v=d?[f1,a,f2-f1,b-a]:[a,f1,b-a,f2-f1];if(range){const r=inter(v,range);if(r[2]<=0||r[3]<=0)return '';v=r}return rect(m,v,'wall')}
 for(const [a,b] of w.holes??[]){s+=put(at,a);at=b}s+=put(at,hi)}return s
}
function hostPlan(m,h){
 let s=rect(m,h.outer,'wall')+rect(m,h.room,'house')+rect(m,h.dryExternalApproach,'escape')
 for(const q of h.cargoLanes)s+=rect(m,q.sweep,'outline')+rect(m,q.rest,'gauge')
 for(const q of [h.boardWorking,h.pvWorking])s+=rect(m,q,'dry')
 s+=rect(m,h.dryAisle,'escape')+rect(m,h.board,'wall')+rect(m,h.pv,'wall')+rect(m,h.personnelPortal,'escape')+rect(m,h.cargoPortal,'house')+path(m,h.bodyRoute,'goodpath')
 return s
}
function overview(r,b){
 const g=b.previous.live.bound.geometry,model=b.previous.live.source.selectedHouse.model,ws=b.geometry.retainedCurrentWalls,h=r.dry.host,st=r.dry.sidecar
 let s=panel(24,100,1652,1100,'01  Same-state overall plan')
 const m=M(55,1125,-2100,-6650,.047)
 s+=rect(m,g.house,'house')+walls(m,ws)+rect(m,model.court,'escape')
 for(const p of g.walkway.outerBands)s+=rect(m,p,'escape')
 for(const p of g.walkway.postEnvelopeRectangles)s+=rect(m,p,'wall')
 for(const p of b.g112.wetFixedRWT)s+=rect(m,p,'water')
 s+=rect(m,g.pavilionWorking,'wet')+rect(m,g.pavilionBody,'wet')+rect(m,b.g112.trunk.fixed.bay,'wet')
 for(const [id,p] of Object.entries(g.protectedPlan))if(id!=='dock')s+=rect(m,p,['eastReceiver','eastSpill'].includes(id)?'water':'block')
 s+=rect(m,r.bounds.exterior.oldDock,'outline')+rect(m,r.bounds.rack,'compare')
 s+=hostPlan(m,h)+rect(m,st.outer,'compare')+rect(m,st.approach,'escape')
 for(const [i,q] of b.previous.live.prior.raised.raised.routes.entries())s+=path(m,q.pointsMm.map(p=>p.slice(0,2)),`duty${i}`)
 for(const [i,q] of b.g112.trunk.routes.entries())s+=path(m,q.points.map(p=>p.slice(0,2)),`duty${i}`)
 s+=path(m,b.geometry.retainedCold.map(p=>p.slice(0,2)),'cold')+path(m,b.previous.dry.source.geometry.escape.points,'goodpath')
 s+=L(m,[700,11400],'12 m × 12 m HOUSE','backlabel')+L(m,[13100,9000],'RWT platform','small')+L(m,[14900,4500],'HEAT PUMP','small')+L(m,[14700,1300],'PAVILION','small')+L(m,[12600,-2300],'WET BAY','small')
 s+=dim(m,[0,12300],[12000,12300],'12000')+dim(m,[0,-6600],[5000,-6600],'5000',[0,-10])+text(1047,168,'N ↑','dimension')
 s+=path(m,[[12850,4400],[11550,4400]],'route',true)+L(m,[12300,1600],'STAGE','backlabel')+L(m,[1000,-1000],'Detached dry host / sidecar','small')+tag(m,[12112,4400],'A')+tag(m,[10600,5100],'B')+tag(m,[2300,-2600],'C')+tag(m,[40,-2850],'D')
 s+=notes(1130,176,['HOLD — not an adopted layout','A  Direct east opening: local only.','B  Rack west shift conflicts with riser.','C  Shift whole dry host south 125.','D  Separate west receiving station.'],33)
 s+=notes(1130,408,['Retain all governing territories','Four wet duties and cold crossing.','2429 × 2880 south bay; 685 escape.','690 entry cassette and RWT platform.','Study X3210, niche +125 and stair.','No shared service / walking structure.'],31)
 s+=notes(1130,655,['Exterior dock eliminated in trial','Dashed red = old rejected dock.','Heat-pump and stage retained.','No new exterior route credited.','No site boundary or grade inferred.'],31)
 s+=notes(1130,884,['Colour key','Blue: water / retained cold.','Four solid colours: wet duty centre-lines.','Purple: dry receiving or trial rack.','Green fills/dashes: pedestrian approaches.','Red fill/dashes: obstruction / failed route.'],29)
 return shell(1700,1280,'Direct exterior maintenance · G114','Whole source comparison — G113 exact archive retained; current internal arch unchanged',s)
}
function eastPlan(r,b){
 const e=r.bounds.exterior,wp=b.previous.live.bound.geometry,sg=b.previous.live.source.wet.source.geometry,top=r.structure.exterior.topology
 let s=panel(24,100,1852,790,'02  Exterior approach — retained obstructions; old dock removed only in comparison')
 const m=M(70,848,9100,0,.063)
 s+=rect(m,[9397,1200,2173.5,4580.5],'house')+walls(m,b.geometry.retainedCurrentWalls,[9300,1200,2700,4580.5])
 s+=rect(m,[sg.wallX[0],1200,sg.wallX[1]-sg.wallX[0],2700],'wall')+rect(m,[sg.wallX[0],5300,sg.wallX[1]-sg.wallX[0],480.5],'wall')
 s+=rect(m,[sg.wallX[0],3900,sg.wallX[1]-sg.wallX[0],150],'wall')+rect(m,[sg.wallX[0],5150,sg.wallX[1]-sg.wallX[0],150],'wall')
 for(const p of b.g112.wetFixedRWT)s+=rect(m,p,'water')
 for(const [id,p] of Object.entries(e.protected))if(id!=='dock')s+=rect(m,p,['eastReceiver','eastSpill'].includes(id)?'water':'block')
 s+=rect(m,e.oldDock,'outline')+rect(m,e.leafPlan,'danger')+rect(m,r.bounds.rack,'compare')+rect(m,b.geometry.eastStrip,'escape')
 s+=rect(m,wp.foulStack,'water')+path(m,b.geometry.retainedCold.map(p=>p.slice(0,2)).filter(p=>p[1]>=1200),'cold')
 const hp=e.protected.heatPump,st=e.protected.utilityStage,recv=e.protected.eastReceiver
 s+=L(m,[14900,4150],'HEAT PUMP','dimension')+L(m,[13200,9500],'RWT platform','dimension')+L(m,[12480,7390],'RECEIVER','small')+L(m,[14620,7390],'SPILL','small')+L(m,[13600,1700],'UTILITY STAGE','small')+line(m.p([13500,1725]),m.p([12500,1725]),'class="dimline"')
 s+=dim(m,[e.weather,2300],[st[0],2300],'160',[0,-9])+dim(m,[e.weather,6420],[recv[0],6420],'410',[0,-9])+dim(m,[e.weather,3300],[hp[0],3300],'910',[0,-9])
 s+=path(m,top.southernPath,'route',true)+tag(m,[12545,3000],'×')+path(m,[[12545,6300],[12545,4400],[11220.25,4400]],'route',true)+tag(m,[12545,6300],'×')+circle(m,[12545,4400],350,'body')+tag(m,[12000,4400],'A')
 for(const c of [top.southCut,top.stackCut,top.receiverCut])s+=line(m.p([c.domain[0]-200,c.sliceY]),m.p([c.domain[1]+200,c.sliceY]),'class="cut"')+L(m,[c.domain[1]+320,c.sliceY],`Y${c.sliceY}`,'small')
 s+=L(m,[12545,120],'Start X12545/Y0','small')+L(m,[9450,3550],'Portal Y4400','small')+line(m.p([10750,3650]),m.p([12090,4400]),'class="dimline"')
 s+=dim(m,[9300,380],[10300,380],'1000',[0,17])+text(705,163,'N ↑','dimension')
 s+=notes(785,187,['No continuous exterior approach','Old dock: 2.583 m² heat-pump overlap.','Parked leaf: 10,296 mm² heat-pump overlap.','South: 160 west / 50 east of Utility stage.','North: 410 at receiver; RWT retained.','910 pocket is not a route into the pocket.'],33)
 s+=notes(785,425,['A  Governing portal centre Y4400','Effective 4050–5150 = 1100 (conditional frame).','Door height 2300: no raw head slack over actor.','Original leaf and its actuation fail territory.','Actual door, landing, floor and support held.'],33)
 s+=notes(785,635,['A gauge inside the 910 pocket is not safe escape','700 body + 680 gauge needs 1380 side-by-side.','470 mm short before independent structure.','No simultaneous operation or dry receiving credit.','Portal: 420 largest free side band; 280 short.','Riser: 209.5 raw rack / aisle incompatibility.','× blocked cut; green dashes: operator gauge.','Red dashed arrows: unqualified route.'],29)
 return s
}
function rowPanel(r,b,op,x,number){
 const fit=r.wet.fit,portal=r.wet.portalBounds,ext=r.bounds.exterior
 let s=panel(x,908,600,640,`0${number+2}  Packet ${number}: staged plan`)
 const m=M(x+15,1318,9300,3700,.164)
 s+=rect(m,fit.room,'house')+rect(m,fit.rack,'compare')+rect(m,fit.southAisle,'escape')+rect(m,fit.eastStrip,'escape')+rect(m,fit.riser,'block')+rect(m,fit.emitter,'outline')
 s+=rect(m,inter(fit.rack,fit.riser),'danger')
 s+=rect(m,[portal.wallX[0],3797,portal.wallX[1]-portal.wallX[0],portal.effectiveY[0]-3797],'wall')+rect(m,[portal.wallX[0],portal.effectiveY[1],portal.wallX[1]-portal.wallX[0],5780.5-portal.effectiveY[1]],'wall')
 for(const tail of r.wet.tailClearance)s+=path(m,tail.points.map(v=>v.slice(0,2)),tail.id.includes(op.id)?'duty2':'cut')
 for(const q of r.wet.operations.filter(q=>q.twoRowIndex!==op.twoRowIndex))s+=rect(m,plan(q.initial),'outline')
 const set=[op.firstCapturedRest,op.insideNorthRest,op.eastStripRest,op.portalAlignedAtReleaseHeight,op.outsideRest]
 for(const [i,v] of set.entries())s+=rect(m,plan(v),i===0?'gauge':'ghost')
 for(const st of op.stages){const a=ctr(plan(st.from)),z=ctr(plan(st.to));if(a.some((p,i)=>p!==z[i]))s+=path(m,[a,z],'route',true)}
 const distinct=number===1?[op.firstCapturedRest,op.insideNorthRest,op.eastStripRest,op.portalAlignedAtReleaseHeight,op.outsideRest]:[op.firstCapturedRest,op.eastStripRest,op.portalAlignedAtReleaseHeight,op.outsideRest]
 for(const [i,v] of distinct.entries()){const c=ctr(plan(v));if(number===1&&i<2){const a=[c[0]+(i===0?-240:240),c[1]+(i===0?-125:125)];s+=line(m.p(c),m.p(a),'class="dimline"')+tag(m,a,String(i+1))}else s+=tag(m,c,String(i+1))}
 s+=L(m,[9400,5730],'RISER','small')+L(m,[10880,5710],'EAST','small')+dim(m,[fit.eastStrip[0],3920],[x2(fit.eastStrip),3920],'700.5',[0,18])+dim(m,[9400,3760],[10400,3760],'1000',[0,18])
 s+=notes(x+20,1377,[number===1?'1→2  North 160, then east':'1→2  East from second-row rest',`First X${op.firstCapturedRest[0]}/Y${op.firstCapturedRest[1]}`,`Last X${op.outsideRest[0]}/Y${op.outsideRest[1]}`,number===1?'Dashed red: other row installed.':'Second row north reserve 15.', 'Red: riser clash; blue: own tails.'],29)
 return s
}
function portalSection(r,b){
 const p=r.wet.portalBounds,op=r.wet.operations.find(q=>q.id==='heating-flow'),ring=b.g113.structure.arch.nativeDoorRing
 let s=panel(1260,908,616,640,'05  East aperture Y–Z cut')
 const m=M(1300,1332,3650,-100,.109)
 s+=rect(m,[3650,0,p.rawY[0]-3650,3170],'wall')+rect(m,[p.rawY[1],0,5600-p.rawY[1],3170],'wall')
 const polygon=ring.innerArcDrawing.concat(ring.outerArcDrawing.slice().reverse())
 s+=`<polygon points="${polygon.map(m.p).map(v=>v.join(',')).join(' ')}" fill="#d4c7b6" stroke="#7b6c59"/>`
 s+=rect(m,[p.rawY[0],0,p.effectiveY[0]-p.rawY[0],p.head],'wall')+rect(m,[p.effectiveY[1],0,p.rawY[1]-p.effectiveY[1],p.head],'wall')
 s+=rect(m,[p.effectiveY[0],p.head,p.effectiveY[1]-p.effectiveY[0],60],'wall')+rect(m,[4400-350,0,700,2300],'body')
 s+=rect(m,[op.portalAlignedAtReleaseHeight[1],op.portalAlignedAtReleaseHeight[2],op.portalAlignedAtReleaseHeight[4],op.portalAlignedAtReleaseHeight[5]],'outline')
 s+=rect(m,[op.lowPortalRest[1],op.lowPortalRest[2],op.lowPortalRest[4],op.lowPortalRest[5]],'gauge')+path(m,[[4400,op.portalAlignedAtReleaseHeight[2]+360],[4400,op.lowPortalRest[2]+360]],'route',true)
 s+=dim(m,[p.effectiveY[0],-20],[p.effectiveY[1],-20],'1100 clear',[0,18])+dim(m,[5500,0],[5500,p.head],'2300',[35,0])
 s+=L(m,[4200,2850],'Raw arch','small')+L(m,[4100,770],'LOW REST','small')
 s+=notes(1280,1377,['Upper rest top 2653.','Lower ≥368 before portal exit.','Align at height, then lower at Y4400.','Initial release reserve 5.974 < 15.','No rated support / positive capture.'],29)
 return s
}
function wetSheet(r,b){
 const first=r.wet.operations.find(q=>q.id==='dhw-hot'),second=r.wet.operations.find(q=>q.id==='dhw-return')
 return shell(1900,1620,'Direct east approach & packet stages · G114','Complete movement rejected — local geometric stages do not prove capture, escape or receiving',eastPlan(r,b)+rowPanel(r,b,first,24,1)+rowPanel(r,b,second,642,2)+portalSection(r,b))
}
function drySheet(r,b){
 const d=r.dry,h=d.host,st=d.sidecar,trial=st.offsetNorthDoorTrial,geom=b.previous.dry.source.geometry,fs=d.frontage,cut=d.route.fixedOffAxisCut
 let s=panel(24,100,996,960,'06  Whole shifted dry host & proposed feeder')
 const m=M(50,1000,-2000,-5500,.095)
 s+=rect(m,[0,0,5250,3150.5],'house')+walls(m,b.geometry.retainedCurrentWalls,[0,0,5250,3150.5])+rect(m,[0,0,5250,429.5],'wall')
 for(const q of h.windowInterference.windowRows.filter(v=>v.rawBand[0]>=0&&v.rawBand[1]<=5250))s+=rect(m,[q.rawBand[0],0,q.rawBand[1]-q.rawBand[0],429.5],'water')
 for(const o of geom.studyObstacles)s+=rect(m,xywh(o.boxMm),'old')
 s+=rect(m,xywh(geom.storageBoxMm),'old')+rect(m,xywh(b.previous.dry.source.local.terminal),'dry')+hostPlan(m,h)
 s+=rect(m,st.outer,'wall')+rect(m,st.room,'compare')+rect(m,st.approach,'escape')+rect(m,st.door,'escape')+path(m,st.personPath,'goodpath')
 s+=rect(m,fs.retainedLane,'escape')+rect(m,fs.lateralBand,'compare')
 for(const q of d.segmentation.stations)s+=rect(m,q.actorSquare,'outline')
 for(const seg of d.segmentation.segments){
  s+=path(m,[seg.from.slice(0,2),seg.to.slice(0,2)],'feeder',true)
  if(seg.spanMm>500){const p=[(seg.from[0]+seg.to[0])/2,(seg.from[1]+seg.to[1])/2];s+=L(m,[p[0]+100,p[1]+120],seg.id,'backlabel')}
 }
 s+=L(m,[2850,200],'D5','backlabel')+line(m.p([3100,230]),m.p([3210,214.75]),'class="dimline"')+L(m,[2600,2150],'D6–D8 → 09','backlabel')+line(m.p([3210,2075]),m.p([3303,1911.25]),'class="dimline"')+L(m,[650,2700],'STUDY','dimension')+L(m,[3540,2480],'CLOAK','backlabel')+L(m,[1500,-2070],'BOARD','light')+L(m,[2300,-2060],'PV','light')+L(m,[2890,-2730],'700','small')+L(m,[1500,-4530],'CARGO','small')
 s+=dim(m,[570,-1466],[570,-90],'1376',[-40,-6])+dim(m,[4009,-5000],[5209,-5000],'1200',[0,18])+dim(m,[100,-5350],[1100,-5350],'1000',[0,17])
 s+=text(810,200,'X3210','dimension')+text(810,228,'Z600 axis','small')+text(810,278,'Existing windows','small')+text(810,305,'blue, unchanged.','small')
 s+=notes(798,490,['Held cuts','D1–D8','Each needs two','dry end stations.','Purple: feeder.','Green: approach.','Red boxes:','unqualified actor','reservations.'],28)
 s+=notes(798,790,['Host shift','South 125.','Cargo and east','approach move','together.','1376 vs 1360.'],28)
 s+=panel(1035,100,841,960,'07  Independent 850 × 1939 receiving station')
 const n=M(1070,775,-1970,-5520,.135)
 s+=rect(n,st.outer,'wall')+rect(n,st.room,'house')+rect(n,st.approach,'escape')+rect(n,st.door,'escape')
 s+=rect(n,trial.oldRest,'wet')+rect(n,trial.newRest,'wet')+rect(n,trial.actor,'body')+rect(n,trial.receiver,'compare')+rect(n,trial.activeAxialReceivingLane,'outline')
 const move=trial.movingCoils[0].entry
 for(const q of move.swept){const a=inter(q.plan,trial.actor);if(a[2]>0&&a[3]>0)s+=rect(n,a,'danger');const c=inter(q.plan,trial.newRest);if(c[2]>0&&c[3]>0)s+=rect(n,c,'danger')}
 s+=path(n,trial.ingress.points,'goodpath')+path(n,move.points,'route',true)+tag(n,trial.actorCentre,'A')+tag(n,ctr(trial.oldRest),'O')+tag(n,ctr(trial.newRest),'N')
 s+=dim(n,[st.room[0],st.outer[1]-160],[x2(st.room),st.outer[1]-160],'850',[0,17])+dim(n,[st.outer[0]-150,st.room[1]],[st.outer[0]-150,y2(st.room)],'1939',[-36,-10])
 s+=notes(1510,193,['Static separation only','Offset north mouth.','A Actor 700.','O Old / N New rests.','100 receiver; 500 coils.','Red: moving coil','sweep conflicts.'],30)
 s+=notes(1510,444,['Reach is conditional','Grade D−1800:','626.997 vs 600.','Actual platform,','door, site, bearings','and fire/weather held.'],30)
 s+=notes(1070,841,['Old coil cannot leave with new presenter retained.','Simultaneous actor and moving coil conflict.','No unsupported coils or loaded turns credited.','West approach 1200; extent X−1944 is not site evidence.'],31)
 s+=panel(24,1075,996,440,'08  X3210 feeder section — source-relative Y/Z')
 const j=M(56,1290,-2200,0,.105)
 s+=rect(j,[0,0,429.5,1100],'wall')+line(j.p([429.5,0]),j.p([2100,0]),'class="dimline"')
 s+=line(j.p([-2200,-1800]),j.p([0,-1800]),'class="cut"')
 s+=rect(j,[-1391,550,3302.25,100],'compare')+path(j,d.segmentation.points.filter(p=>p[0]===3210).map(q=>q.slice(1)),'feeder',true)
 s+=dim(j,[-1391,1250],[0,1250],'1391 D4')+dim(j,[0,1450],[429.5,1450],'429.5 D5')+dim(j,[429.5,1250],[1911.25,1250],'1481.75 D6')
 s+=dim(j,[550,0],[550,600],'600',[28,0])+L(j,[-2100,-1650],'D−1800 grade comparator (not surveyed)','small')
 s+=notes(590,1152,['No complete end stations','D2–D3 strike retained sibling.','D4 south hits host aisle.','D6 north needs 1506.75,','only 623.75 available (−883).','No assumed rated carrier / closure.'],29)
 s+=panel(1035,1075,841,440,'09  Study–Cloak cut X3303–3497')
 const k=M(1072,1410,2900,1700,.42)
 s+=rect(k,[3303,1730,194,600],'wall')+rect(k,d.route.branch,'compare')+rect(k,d.route.newReceiver,'compare')+rect(k,cut.studyNorthReceiver,'outline')
 for(const q of cut.studyNorthReceiverConflicts){const z=xywh(q.boxMm);s+=rect(k,z,'old');const a=inter(z,cut.studyNorthReceiver);if(a[2]>0&&a[3]>0)s+=rect(k,a,'danger')}
 s+=path(k,[[3210,1911.25],[3303,1911.25],[3497,1911.25]],'feeder',true)+dim(k,[3303,1710],[3497,1710],'194',[0,18])
 s+=L(k,[2950,1810],'Study','small')+L(k,[3500,1810],'Cloak','small')
 s+=notes(1440,1155,['D8 wall segment','194 + 25 = 219.','214 receiver: −5.','No accessible mid-wall cut.','Corner receiver clashes','7525 / 5187 mm².','Actual penetration held.'],28)
 return shell(1900,1580,'Dry receiving, feeder & local cuts · G114','Conditional static plan gains retained; independent complete renewal and electrical cutover rejected',s)
}
export function drawExterior(r,b){
 return {'wet-exterior-overview.svg':overview(r,b),'wet-exterior-wet.svg':wetSheet(r,b),'wet-exterior-dry.svg':drySheet(r,b)}
}
