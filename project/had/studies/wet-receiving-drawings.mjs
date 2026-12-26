const C=['#b3523e','#a78026','#3e6da0','#227e78'],esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
const t=(x,y,s,c='label',e='')=>`<text x="${x}" y="${y}" class="${c}" ${e}>${esc(s)}</text>`
const l=(a,b,e='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${e}/>`
const M=(ox,oy,x0,y0,k)=>({k,p:([x,y])=>[ox+(x-x0)*k,oy-(y-y0)*k]})
const B=(m,v,e)=>{const [x,y]=m.p([v[0],v[1]+v[3]]);return `<rect x="${x}" y="${y}" width="${v[2]*m.k}" height="${v[3]*m.k}" ${e}/>`}
const P=(m,q,c,w=2,e='')=>`<polyline points="${q.map(m.p).map(v=>v.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" ${e}/>`
const L=(m,q,s,c='small',e='')=>t(...m.p(q),s,c,e),xywh=v=>[v[0],v[1],v[2]-v[0],v[3]-v[1]]
const dim=(m,a,b,s,o=[0,0])=>{const q=m.p(a),r=m.p(b),v=[r[0]-q[0],r[1]-q[1]],n=[-v[1]/Math.hypot(...v)*4,v[0]/Math.hypot(...v)*4],e='stroke="#596b73" stroke-width="1"';return l(q,r,e)+[q,r].map(p=>l([p[0]-n[0],p[1]-n[1]],[p[0]+n[0],p[1]+n[1]],e)).join('')+t((q[0]+r[0])/2+o[0],(q[1]+r[1])/2+o[1],s,'dim','text-anchor="middle"')}
const house='fill="#f5f2e9" stroke="#6c7880"',wall='fill="#64727a" stroke="#52616a" stroke-width=".6"',old='fill="#dfd9ce" fill-opacity=".7" stroke="#a49989"',retire='fill="#d0b396" fill-opacity=".3" stroke="#ad7650" stroke-dasharray="5 4"',dry='fill="#d8e6e4" stroke="#4d8580"',aisle='fill="#dce9d9" stroke="#75a07c"',wet='fill="#e5d7c0" stroke="#977347"',hold='fill="none" stroke="#a74436" stroke-width="1.4" stroke-dasharray="5 4"',blue='fill="#d5e3ed" stroke="#688da4"',feeder='fill="#d9c4e2" fill-opacity=".75" stroke="#875c99"'
const shell=(title,sub,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1700" height="1700" viewBox="0 0 1700 1700"><style>text{font-family:Arial,sans-serif;fill:#253840}.title{font-size:30px;font-weight:bold}.sub{font-size:15px;fill:#53646b}.head{font-size:20px;font-weight:bold}.label{font-size:14px}.dim{font-size:13px;font-weight:bold;fill:#405965}.small{font-size:12px}.hold{font-size:15px;font-weight:bold;fill:#9d372c}.foot{font-size:13px;fill:#52636f}</style><rect width="1700" height="1700" fill="#fbfaf6"/>${t(35,46,title,'title')}${t(35,74,sub,'sub')}${l([35,92],[1665,92],'stroke="#71828a"')}${body}${l([35,1656],[1665,1656],'stroke="#71828a"')}${t(35,1682,'HAD · G113 · Dimensions mm; design-relative axes; comparison only.','foot')}${t(1665,1682,'NOT FOR CONSTRUCTION','hold','text-anchor="end"')}</svg>\n`
function walls(m,ws){let s='';for(const w of ws){let a=w.a[0]===w.b[0]?1:0,lo=Math.min(w.a[a],w.b[a]),hi=Math.max(w.a[a],w.b[a]),[x,y]=w.finishedFaces,put=(p,q)=>q>p?B(m,a?[x,p,y-x,q-p]:[p,x,q-p,y-x],wall):'';for(const [p,q] of (w.holes??[])){s+=put(lo,p);lo=q}s+=put(lo,hi)}return s}
function hp(m,h){let s=B(m,h.outer,wall)+B(m,h.room,house)+B(m,h.dryExternalApproach,aisle);for(const v of h.cargoLanes)s+=B(m,v.sweep,hold)+B(m,v.rest,retire);for(const v of [h.boardWorking,h.pvWorking])s+=B(m,v,dry);return s+B(m,h.board,'fill="#497c79" stroke="#315f5d"')+B(m,h.pv,'fill="#729e9c" stroke="#315f5d"')+B(m,h.dryAisle,aisle)+B(m,h.cargoPortal,house)+B(m,h.personnelPortal,aisle)+P(m,h.bodyRoute,'#598762',1.3,'stroke-dasharray="3 3"')}
const circ=(m,q,r,a)=>{const [x,y]=m.p(q);return `<circle cx="${x}" cy="${y}" r="${r*m.k}" ${a}/>`}
const note=(x,y,lines)=>lines.map((s,i)=>t(x,y+23*i,s,i===0?'hold':'label')).join('')
const panel=(x,y,w,h,title)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white" stroke="#b3c0c0"/>`+t(x+15,y+28,title,'head')
const gauge=q=>[q[0],q[1],q[3],q[4]]
export function drawReceiving(r,b){
 const a=b.g112,g=b.previous.live.bound.geometry,h=a.host.selectedSouthTrial,w=a.trunk,fd=a.feeder,geom=b.previous.dry.source.geometry
 const st=r.dry.sidecar,wa=r.wet,ws=b.edit.walls,model=b.previous.live.source.selectedHouse.model
 let s=panel(25,105,1650,695,'01  Overall plan — entire arrangement')
 const o=M(55,775,-2000,-6650,.033)
 s+=B(o,g.house,house)+walls(o,ws)+B(o,model.court,aisle)
 for(const p of g.walkway.outerBands)s+=B(o,p,aisle)
 for(const p of g.walkway.postEnvelopeRectangles)s+=B(o,p,wall)
 for(const k of ['pavilionBody','pavilionWorking'])s+=B(o,g[k],wet)
 for(const p of a.wetFixedRWT)s+=B(o,p,blue)
 s+=B(o,w.fixed.bay,wet)+hp(o,h)+B(o,st.outer,feeder)+B(o,st.approach,aisle)+P(o,geom.escape.points,'#608c64',2)
 for(const [i,x] of b.previous.live.prior.raised.raised.routes.entries())s+=P(o,x.pointsMm.map(q=>q.slice(0,2)),C[i],1.5)
 for(const [i,x] of w.routes.entries())s+=P(o,x.points.map(q=>q.slice(0,2)),C[i],1.6)
 s+=L(o,[5000,11300],'HOUSE')+t(790,161,'N ↑','dim')+L(o,[12400,-2090],'BAY','small')+L(o,[14800,1150],'PAVILION')+L(o,[12500,8000],'RWT')+dim(o,[0,12300],[12000,12300],'12000')+dim(o,[0,-6600],[5000,-6600],'5000',[0,-9])
 s+=note(870,180,['Both stations remain held.','Brown: wet pavilion, bay and four duties.','Green: independent pedestrian cover and approaches.','Blue: retained RWT. Purple: separate west station.','No site boundary, level or supply adopted.'])
 s+=note(870,360,['Protected territories unchanged.','2429 × 2880 bay; 685 independent escape;','690 entry cassette; 1130 × 1758 wet rack;','700 aisle; independent house cold water.'])
 s+=note(870,490,['No service support assigned to walkway.','No enclosed link or shared structure.','Dry host remains south of windows.'])
 s+=panel(25,815,790,825,'02  Wet south-lobby approach')
 const m=M(52,1587,8500,-450,.106)
 s+=B(m,[9300,0,2700,5877.5],house)
 const subset=ws.filter(q=>['utility-north','plant-intermediate-arch','plant-north','service-spine'].includes(q.id))
 for(const q of subset){const cl=structuredClone(q);if(cl.a[0]===cl.b[0]){cl.a[1]=Math.max(cl.a[1],0);cl.b[1]=Math.min(cl.b[1],5877.5);cl.holes=cl.holes.filter(v=>v[0]>=0&&v[1]<=5877.5)}s+=walls(m,[cl])}
 for(const k of ['washerReservation','washerFirstRest','sink','rearServiceChase','valveBay'])s+=B(m,b.previous.live.source.occupied.utility[k],old)
 for(const k of ['electricalStation','electricalWorkingField','PVinverter','PVworkingField'])s+=B(m,b.previous.live.source.occupied.utility[k],hold)
 const p=b.previous.live.source.occupied.plant
 for(const q of [p.cylinder.station,p.primaryBuffer.station,p.controlsHydraulics,p.riserGross])s+=B(m,q,retire)
 s+=B(m,w.rack.southAisle.rack,hold)+B(m,w.rack.southAisle.aisle,aisle)+B(m,w.emitter.relocatedPull,retire)+B(m,w.emitter.relocatedBody,wet)
 for(const q of w.rack.southAisle.rows)s+=B(m,gauge(q.rest),wet)
 for(const [i,q] of w.routes.entries())s+=P(m,q.points.map(p=>p.slice(0,2)),C[i],1.5)
 s+=P(m,wa.retainedCold.points.map(q=>q.slice(0,2)),'#226fa1',3)+B(m,[10925,3603,125,194],feeder)
 s+=P(m,wa.approach.afterRetirementBody.path,'#a74436',2,'stroke-dasharray="5 3"')+circ(m,[wa.opening.eastActorCentreX,3700],350,'fill="none" stroke="#a74436" stroke-width="2"')
 s+=L(m,[9510,2260],'UTILITY')+L(m,[9500,3500],'LOBBY')+L(m,[9480,5530],'PLANT')+dim(m,[9960,5680],[11090,5680],'1130')+dim(m,[11190,3905.9],[11190,4605.9],'700',[25,0])
 s+=dim(m,[9300,-230],[10300,-230],'1000',[0,16])
 s+=note(470,895,['Local throat only.','X11050 (+125)','730.997 clear','700 body / 15.499 each.'])
 s+=note(470,1020,['Continuous access fails.','Cold crosses Y3370, Z2260.','West path short 179.003.','Red dashed: blocked approach.'])
 s+=note(470,1145,['Independent rest fails.','East free strip 480.5.','At least 680 required.','Additional 199.5 clear min.'])
 s+=note(470,1270,['Retain west emitter.','Brown: release/rest gauges.','Green: sole 700 aisle.','Old cargo remains held.'])
 s+=note(470,1400,['No pressure or capture credit.','Drain/receiver held.','65 L/min design check only.'])
 s+=panel(830,815,845,825,'03  Dry host and separate station')
 const d=M(856,1580,-1850,-5450,.075)
 s+=B(d,[0,0,5250,3150.5],house)+B(d,[0,0,5250,429.5],wall)
 for(const q of ws.filter(q=>/^(study|cloak)/.test(q.id)))s+=walls(d,[q])
 for(const q of h.windowInterference.windowRows.filter(q=>q.rawBand[0]>=0&&q.rawBand[1]<=5250))s+=B(d,[q.rawBand[0],0,q.rawBand[1]-q.rawBand[0],429.5],blue)
 for(const q of geom.studyObstacles)s+=B(d,xywh(q.boxMm),old)
 s+=B(d,xywh(geom.storageBoxMm),old)+B(d,xywh(b.previous.dry.source.local.terminal),dry)+hp(d,h)
 s+=B(d,st.approach,aisle)+B(d,st.outer,wall)+B(d,st.room,feeder)+B(d,st.door,aisle)+P(d,st.personPath,'#598762',2)
 for(const k of ['externalRun','studyRun','branch','newReceiver'])s+=B(d,xywh(fd.route[k]),feeder)
 s+=P(d,r.dry.lateralAlternatives.frontage.axis,'#875c99',2,'stroke-dasharray="5 3"')
 s+=dim(d,[st.room[0],st.room[1]-630],[st.room[0]+675,st.room[1]-630],'675',[0,17])+dim(d,[st.outer[0]-120,st.room[1]],[st.outer[0]-120,st.room[1]+1200],'1200',[-30,-20])
 s+=L(d,[600,2600],'STUDY')+L(d,[3550,2450],'CLOAK')+L(d,[1480,-1930],'BOARD')+L(d,[2280,-1860],'PV')+L(d,[2850,-2650],'700')+L(d,[1500,-4500],'CARGO')+dim(d,[2700,-5300],[3700,-5300],'1000',[0,17])
 s+=note(1415,925,['X3210 retained.','Study/niche +125.','Host not moved north.'])
 s+=note(1415,1050,['675 × 1200 clear.','700 common actor','short by 25.','Independent actor +','receiver needs 850.'])
 s+=note(1415,1210,['West approach trial.','1200 clear width.','Site boundary held.','35 gap to host.'])
 s+=note(1415,1350,['Renewal not proved.','Purple dashed:','frontage alternative.','−94 after settings;','−109 to target.','No actual support.'])
 return {'wet-receiving-plan.svg':shell('Separate receiving stations · G113','Exact G112 / G44 inherited; +125 east jamb and 675 × 1200 dry sidecar; comparison rejected as a whole',s),'wet-receiving-section.svg':section(r,b)}
}
function section(r,b){
 const a=b.g112,w=a.trunk,wa=r.wet,ar=r.structure.arch,trial=ar.trialRing,oldR=ar.oldRing,st=r.dry.sidecar
 let s=panel(25,105,1650,595,'01  Plant aperture X–Z section — retained cold and west/east jambs')
 const m=M(55,641,9100,-100,.14)
 s+=B(m,[9300,0,trial.raw[0]-9300,3170],wall)+B(m,[trial.raw[1],0,11570.5-trial.raw[1],3170],wall)
 s+=l(m.p([9300,3170]),m.p([11570.5,3170]),'stroke="#4e646d" stroke-width="2"')
 const ringPts=trial.innerArcDrawing.concat(trial.outerArcDrawing.slice().reverse())
 s+=`<polygon points="${ringPts.map(m.p).map(v=>v.join(',')).join(' ')}" fill="#d0c8b6" stroke="#796e60"/>`
 s+=P(m,oldR.innerArcDrawing,'#a74436',1.5,'stroke-dasharray="5 4"')+P(m,oldR.outerArcDrawing,'#a74436',1.5,'stroke-dasharray="5 4"')
 s+=B(m,[10925,0,125,trial.spring],feeder)+circ(m,[10245,2260],wa.retainedCold.radius+wa.retainedCold.sagitta,'fill="#6195b7" stroke="#226fa1"')
 for(const [i,q] of ar.crossings.entries())s+=circ(m,[q.x,q.z],q.radius,`fill="${C[i]}" stroke="#49565a"`)
 s+=B(m,[wa.opening.eastActorCentreX-350,0,700,2300],'fill="#dce9d9" fill-opacity=".22" stroke="#527958" stroke-dasharray="5 3"')
 s+=dim(m,[9650,-15],[11050,-15],'1400 raw',[0,18])+dim(m,[10245+wa.retainedCold.radius+wa.retainedCold.sagitta,2080],[11023,2080],'730.997',[0,-8])
 s+=L(m,[10500,100],'700 body','small')+t(175,159,'New ring sector','small')
 s+=note(470,183,['Local clearance positive; structure held.','New ring computed from actual HAD arch controls.','Dashed red: previous 1275 mm raw span.','Purple: +125 east jamb only. Blue: cold.','730.997 clear, 700 centred (15.499 each).','Four wet duties retain routes.','Earlier STR 1400 span is not current approval.'])
 s+=note(470,385,['Before widening: verify actual load transfer.','No assumed thrust, masonry capacity or frame.','Native RC and perpendicular arch retained.','No rated capture or fire/weather closure.'])
 s+=panel(25,715,1650,452,'02  Whole wet south-lobby approach — Y–Z projection')
 const n=M(65,1100,-250,-100,.101)
 s+=l(n.p([0,3170]),n.p([5877.5,3170]),'stroke="#4e646d" stroke-width="2"')+l(n.p([0,0]),n.p([5877.5,0]),'stroke="#4e646d" stroke-width="2"')
 for(const [i,q] of w.routes.entries())s+=P(n,q.points.map(p=>p.slice(1)),C[i],2)
 s+=P(n,wa.retainedCold.points.map(p=>p.slice(1)),'#226fa1',3)
 s+=B(n,[2453,0,194,2300],hold)+B(n,[3603,0,194,2300],hold)
 for(const q of w.rack.southAisle.rows)s+=B(n,[q.sweep[1],q.sweep[2],q.sweep[4],q.sweep[5]],'fill="#e5d7c0" fill-opacity=".25" stroke="#977347"')
 s+=dim(n,[0,-220],[1000,-220],'1000',[0,16])+t(80,760,'RC +3170','small')+L(n,[2600,1650],'SOUTH LOBBY')+L(n,[4200,100],'PLANT')
 s+=note(755,786,['Retained cold cuts through the attempt.','Finite 3D crossing disconnects body route by 179.003 mm.','Low heating arrival also collides; 2D projection alone is insufficient.','Full gauge rest sweeps overlap independently serviced territory.'])
 s+=note(755,920,['One independent receiving rest requires new territory.','Upper rest translations hit native packet by −153 mm.','Lower translations consume sole dry aisle; 20 mm left.','At least 199.5 mm more east clear width (680 × 690 gauge rest).'])
 s+=note(755,1060,['Catchment: no positive additional basin height at 15 mm floor target.','65 L/min simultaneous 20+45 check; actual pressure and receiver unknown.'])
 s+=panel(25,1182,1650,455,'03  Dry feeder and independent station — Y–Z projection')
 const d=M(55,1470,-3450,0,.087)
 s+=B(d,[0,0,429.5,1100],wall)+l(d.p([429.5,0]),d.p([2100,0]),'stroke="#74878a"')+B(d,[-1770.5,550,3681.75,100],feeder)
 s+=B(d,[st.room[1],-1800,1200,2400],hold)+l(d.p([-3450,-1800]),d.p([0,-1800]),'stroke="#657987" stroke-dasharray="5 4"')
 s+=dim(d,[-1770.5,1170],[1911.25,1170],'3681.75 gross straight',[0,-8])+dim(d,[550,0],[550,600],'600',[26,0])
 s+=L(d,[-3400,1550],'SIDE CAR (projected Y)')+L(d,[550,950],'STUDY')+L(d,[-3400,-1660],'D −1800 comparator only')
 const rec=r.dry.renewal.oneCoilAndWorkerPlanTrial,rd=M(555,1537,st.room[0]-40,st.room[1]-40,.15)
 s+=B(rd,st.room,feeder)+B(rd,rec.coil,dry)+B(rd,rec.worker,'fill="none" stroke="#52616a" stroke-width="1.5"')+B(rd,rec.receiver,wet)
 const overlap=[Math.max(rec.receiver[0],rec.worker[0]),Math.max(rec.receiver[1],rec.worker[1]),Math.min(rec.receiver[0]+rec.receiver[2],rec.worker[0]+rec.worker[2])-Math.max(rec.receiver[0],rec.worker[0]),Math.min(rec.receiver[1]+rec.receiver[3],rec.worker[1]+rec.worker[3])-Math.max(rec.receiver[1],rec.worker[1])]
 s+=B(rd,overlap,'fill="#bc493d" fill-opacity=".8" stroke="#963729"')
 s+=L(rd,[rec.coil[0]+60,rec.coil[1]+275],'COIL','small')+L(rd,[rec.worker[0]+30,rec.worker[1]+220],'WORKER','small')
 s+=t(540,1324,'Station plan test','dim')+t(540,1575,'Red: receiver / worker','small')+t(540,1595,'16,400 mm² overlap','small')
 s+=dim(rd,[st.room[0],st.room[1]-70],[st.room[0]+675,st.room[1]-70],'675',[0,16])
 s+=note(755,1250,['675 × 1200 cannot provide common actor plus receiver.','700 actor width; independent receiver/actor requires 850.','Existing 100 gross carrier and 25 mm radial setting trial.','Frontage route reduces 1200 protected access by 94 mm after settings.'])
 s+=note(755,1390,['Rigid end-only renewal not demonstrated.','6980.75 mm whole sidecar route; three turns.','Requires independently accessible intermediate stations or an actual','qualified fitted carrier and pull operation. No credited overhead carrier.'])
 s+=note(755,1518,['Site / grade, rated supports, doors, weather/fire separation and all-circuit cutover held.','The projected sidecar is not connected to the host structure.'])
 return shell('Separate receiving stations · sections','Uniform scale within each panel; source-relative coordinates, no physical or site acceptance',s)
}
