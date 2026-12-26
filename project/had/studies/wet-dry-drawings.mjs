const C=['#b3523e','#a78026','#3e6da0','#227e78'],esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
const t=(x,y,s,c='label',e='')=>`<text x="${x}" y="${y}" class="${c}" ${e}>${esc(s)}</text>`
const l=(a,b,e='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${e}/>`
const M=(ox,oy,x0,y0,k)=>({k,p:([x,y])=>[ox+(x-x0)*k,oy-(y-y0)*k]})
const B=(m,v,e)=>{const [x,y]=m.p([v[0],v[1]+v[3]]);return `<rect x="${x}" y="${y}" width="${v[2]*m.k}" height="${v[3]*m.k}" ${e}/>`}
const P=(m,q,c,w=2,e='')=>`<polyline points="${q.map(m.p).map(v=>v.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" ${e}/>`
const L=(m,q,s,c='small',e='')=>t(...m.p(q),s,c,e),xywh=v=>[v[0],v[1],v[2]-v[0],v[3]-v[1]]
const dim=(m,a,b,s,o=[0,0])=>{const q=m.p(a),r=m.p(b),v=[r[0]-q[0],r[1]-q[1]],n=[-v[1]/Math.hypot(...v)*4,v[0]/Math.hypot(...v)*4],e='stroke="#596b73" stroke-width="1"';return l(q,r,e)+[q,r].map(p=>l([p[0]-n[0],p[1]-n[1]],[p[0]+n[0],p[1]+n[1]],e)).join('')+t((q[0]+r[0])/2+o[0],(q[1]+r[1])/2+o[1],s,'dim','text-anchor="middle"')}
const house='fill="#f5f2e9" stroke="#6c7880"',wall='fill="#64727a" stroke="#52616a" stroke-width=".6"',old='fill="#dfd9ce" fill-opacity=".7" stroke="#a49989"',retire='fill="#d0b396" fill-opacity=".3" stroke="#ad7650" stroke-dasharray="5 4"',dry='fill="#d8e6e4" stroke="#4d8580"',aisle='fill="#dce9d9" stroke="#75a07c"',wet='fill="#e5d7c0" stroke="#977347"',hold='fill="none" stroke="#a74436" stroke-width="1.4" stroke-dasharray="5 4"',blue='fill="#d5e3ed" stroke="#688da4"',feeder='fill="#d9c4e2" fill-opacity=".75" stroke="#875c99"'
const shell=(title,sub,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1700" height="1210" viewBox="0 0 1700 1210"><style>text{font-family:Arial,sans-serif;fill:#253840}.title{font-size:30px;font-weight:bold}.sub{font-size:15px;fill:#53646b}.head{font-size:20px;font-weight:bold}.label{font-size:14px}.dim{font-size:13px;font-weight:bold;fill:#405965}.small{font-size:12px}.hold{font-size:15px;font-weight:bold;fill:#9d372c}.foot{font-size:13px;fill:#52636f}</style><rect width="1700" height="1210" fill="#fbfaf6"/>${t(35,46,title,'title')}${t(35,74,sub,'sub')}${l([35,92],[1665,92],'stroke="#71828a"')}${body}${l([35,1166],[1665,1166],'stroke="#71828a"')}${t(35,1192,'HAD · G112 · Dimensions mm; design-relative axes; comparison only.','foot')}${t(1665,1192,'NOT FOR CONSTRUCTION','hold','text-anchor="end"')}</svg>\n`
const clip=(id,x,y,w,h,body)=>`<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs><g clip-path="url(#${id})">${body}</g>`
function walls(m,ws){let s='';for(const w of ws){let a=w.a[0]===w.b[0]?1:0,lo=Math.min(w.a[a],w.b[a]),hi=Math.max(w.a[a],w.b[a]),[x,y]=w.finishedFaces,put=(p,q)=>q>p?B(m,a?[x,p,y-x,q-p]:[p,x,q-p,y-x],wall):'';for(const [p,q] of (w.holes??[])){s+=put(lo,p);lo=q}s+=put(lo,hi)}return s}
function hp(m,h){let s=B(m,h.outer,wall)+B(m,h.room,house)+B(m,h.dryExternalApproach,aisle);for(const v of h.cargoLanes)s+=B(m,v.sweep,hold)+B(m,v.rest,retire);for(const v of [h.boardWorking,h.pvWorking])s+=B(m,v,dry);return s+B(m,h.board,'fill="#497c79" stroke="#315f5d"')+B(m,h.pv,'fill="#729e9c" stroke="#315f5d"')+B(m,h.dryAisle,aisle)+B(m,h.cargoPortal,house)+B(m,h.personnelPortal,aisle)+P(m,h.bodyRoute,'#598762',1.3,'stroke-dasharray="3 3"')}
export function drawWetDry(r,b){
 const g=b.live.bound.geometry,model=b.live.source.selectedHouse.model,geom=b.dry.source.geometry,h=r.host.selectedSouthTrial,w=r.trunk,fd=r.feeder
 const a=M(35,835,-1000,-6600,.035),v=M(765,1080,650,-5550,.105),e=M(1350,880,9000,0,.094)
 let s=t(35,125,'01  Coordinated house and external territories','head')+B(a,g.house,house)+walls(a,b.common.sourceGroundWalls)+B(a,model.court,aisle)
 for(const p of g.walkway.outerBands)s+=B(a,p,aisle)
 for(const p of g.walkway.postEnvelopeRectangles)s+=B(a,p,wall)
 for(const k of ['pavilionBody','pavilionWorking'])s+=B(a,g[k],wet)
 s+=B(a,b.live.prior.exactFixedBay.access.bay,wet)
 for(const p of r.wetFixedRWT)s+=B(a,p,blue)
 s+=hp(a,h)+P(a,geom.escape.points,'#608c64',3)
 for(const [i,x] of b.live.prior.raised.raised.routes.entries())s+=P(a,x.pointsMm.map(q=>q.slice(0,2)),C[i],1.2)
 for(const [i,x] of w.routes.entries())s+=P(a,x.points.map(q=>q.slice(0,2)),C[i],1.5)
 s+=L(a,[6000,11500],'12 × 12 m HOUSE','label','text-anchor="middle"')+L(a,[16200,950],'WET PAVILION')+L(a,[1300,-2500],'DRY TRIAL')+L(a,[12100,8700],'RWT RETAINED')
 s+=dim(a,[0,12300],[12000,12300],'12000',[0,-7])+dim(a,[0,-6900],[5000,-6900],'5 m',[0,16])
 s+=t(35,890,'No services carried by pedestrian canopy.','hold')+t(35,915,'Fixed wet bay 2429 × 2880; 685 escape; 690 entry.','label')+t(35,947,'SW dry host: pre-site reservation, not selected building.','hold')+t(35,973,'No supply, host level, roof or window performance selected.','label')+t(35,1005,'All actual board/PV circuits remain until independent cutover.','hold')+t(35,1034,'G44 +125 niche and stair retained. All physical holds remain.','label')+t(35,1061,'Green: dry aisle and pedestrian route. Dashed: failed operation / cargo.','small')
 let d=B(v,[0,0,5250,3150.5],house)+walls(v,b.common.sourceGroundWalls.filter(q=>/^(study|cloak)/.test(q.id)))+B(v,[0,0,5250,429.5],wall)
 for(const p of h.windowInterference.windowRows)d+=B(v,[p.rawBand[0],0,p.rawBand[1]-p.rawBand[0],429.5],blue)
 for(const q of geom.studyObstacles)d+=B(v,xywh(q.boxMm),old)
 d+=B(v,xywh(geom.storageBoxMm),old)+B(v,xywh(b.dry.source.local.terminal),dry)+B(v,xywh(b.dry.source.local.closureRest),hold)+hp(v,h)
 for(const k of ['externalRun','studyRun','branch','newReceiver','northRun'])if(Array.isArray(fd.route?.[k]))d+=B(v,xywh(fd.route[k]),feeder)
 for(const k of ['podReceiver','studyReceiverNorth'])if(Array.isArray(fd.operations?.[k]))d+=B(v,xywh(fd.operations[k]),hold)
 d+=dim(v,[h.room[0],h.room[1]-220],[h.room[0]+h.room[2],h.room[1]-220],'2150',[0,-8])+dim(v,[h.room[0]-130,h.room[1]],[h.room[0]-130,h.room[1]+h.room[3]],'1350',[-25,0])+dim(v,[4009,-4900],[5209,-4900],'1200',[0,-8])
 d+=L(v,[h.board[0]+325,h.board[1]+100],'BOARD','small','text-anchor="middle"')+L(v,[h.pv[0]+250,h.pv[1]+90],'PV','small','text-anchor="middle"')+L(v,[h.dryAisle[0]+350,h.dryAisle[1]+500],'700 aisle','small','text-anchor="middle"')+L(v,[1600,2850],'STUDY')+L(v,[3530,1390],'HANGING')+L(v,[3530,2490],'CLOAK')+L(v,[1250,-4500],'Cargo rests')
 d+=dim(v,[750,-5400],[1750,-5400],'1 m',[0,16])
 s+=t(765,125,'02  West host and off-axis feeder trial','head')+clip('west',754,145,555,990,d)+t(765,1148,'Purple: unqualified short feeder; dashed receiver clashes aisle.','small')
 let z=B(e,[9300,0,2700,5877.5],house)+walls(e,b.common.sourceGroundWalls.filter(q=>['utility-north','plant-intermediate-arch','plant-north','service-spine'].includes(q.id)))
 for(const k of ['washerReservation','washerFirstRest','sink','rearServiceChase','valveBay'])z+=B(e,b.live.source.occupied.utility[k],old)
 for(const k of ['electricalStation','electricalWorkingField','PVinverter','PVworkingField'])z+=B(e,b.live.source.occupied.utility[k],hold)
 const p=b.live.source.occupied.plant
 for(const q of [p.cylinder.station,p.primaryBuffer.station,p.controlsHydraulics])z+=B(e,q,retire)
 z+=B(e,p.riserGross,'fill="#cac2df" stroke="#77658b"')
 for(const q of b.live.source.underSill.branches)z+=P(e,q.coordinates.map(x=>x.slice(0,2)),'#6298b3',1.5,'stroke-dasharray="3 3"')
 for(const [i,q] of w.routes.entries())z+=P(e,q.points.map(x=>x.slice(0,2)),C[i],2)
 const fixed=w.rack.southAisle.rack
 for(const p of w.nativeTrunk.packets.filter(p=>p.box[0]>=9000))z+=B(e,[p.box[0],p.box[1],p.box[3],p.box[4]],'fill="#a0a4a8" fill-opacity=".22" stroke="#66727e" stroke-dasharray="3 3"')
 z+=P(e,w.emitter.trialBranchRows[0].branch.points.map(p=>p.slice(0,2)),'#9e573c',1.2,'stroke-dasharray="4 3"')
 z+=B(e,fixed,hold)+B(e,w.rack.southAisle.aisle,aisle)+B(e,w.emitter.relocatedPull,retire)+B(e,w.emitter.relocatedBody,wet)
 for(const q of w.rack.southAisle.rows){const [x,y,z0,ww,dd]=q.rest;z+=B(e,[x,y,ww,dd],hold)}
 z+=L(e,[9550,2350],'UTILITY')+L(e,[9430,3500],'LOBBY')+L(e,[9520,5680],'WHOLE PLANT')+dim(e,[fixed[0],fixed[1]+fixed[3]-180],[fixed[0]+fixed[2],fixed[1]+fixed[3]-180],'1130',[0,-6])+dim(e,[11250,fixed[1]],[11250,fixed[1]+fixed[3]],'1758',[20,0])+dim(e,[9400,-450],[10400,-450],'1 m',[0,16])
 s+=t(1345,125,'03  Wet-only Plant','head')+clip('east',1320,320,345,665,z)+t(1345,171,'Held / no retirement','hold')+t(1345,195,'700 dry aisle trial','small')+t(1345,222,'Rack moved north 6 mm;','small')+t(1345,241,'trunk cover dashed grey.','small')+t(1345,1010,'Wet approach −179 / −94 mm.','hold')+t(1345,1035,'New emitter pull −249 mm.','small')
 const m=M(65,620,-100,0,.14),k=M(1120,620,-450,0,.145),q=b.wet.renewal
 let sec=t(35,125,'01  Corrected wet tube route · Y–Z projection','head')+l(m.p([0,3170]),m.p([5800,3170]),'stroke="#58666d" stroke-width="2"')+l(m.p([0,0]),m.p([5800,0]),'stroke="#74878a"')
 for(const [i,x] of w.routes.entries())sec+=P(m,x.points.map(z=>z.slice(1)),C[i],2.5)
 sec+=L(m,[50,3200],'RC +3170')+dim(m,[0,-250],[1000,-250],'1 m',[0,16])+t(35,700,'Corrected installed tube clearance is not a fitted trunk connection.','hold')+t(35,726,'Native trunk, branch, capture, dry access and drainage remain held.','label')
 sec+=t(1050,125,'02  Abstract opposed renewal rack','head')+l(k.p([-450,3170]),k.p([1150,3170]),'stroke="#58666d" stroke-width="2"')+l(k.p([-450,0]),k.p([1150,0]),'stroke="#58666d" stroke-width="2"')
 for(const row of q.rows){let [x,y,z,W,D,H]=row.initial;sec+=B(k,[x,z,W,H],hold)}
 for(const row of [q.rows[0],q.rows[3]]){let [x,y,z,W,D,H]=row.sweep;sec+=B(k,[x,z,W,H],row.direction<0?'fill="#eed2c4" fill-opacity=".55" stroke="#a65a48"':'fill="#cde5dc" fill-opacity=".5" stroke="#59857b"')}
 for(const [i,row] of q.rows.entries()){const [x,y]=k.p([row.x,row.z]);sec+=`<circle cx="${x}" cy="${y}" r="${q.maximumNativeInteriorTubeRadiusMm*k.k}" fill="${C[i]}"/>`}
 sec+=dim(k,[0,q.highAxisMm+110],[q.pitchX,q.highAxisMm+110],'388',[0,-8])+dim(k,[q.pitchX+150,q.lowAxisMm],[q.pitchX+150,q.highAxisMm],'428',[32,0])+t(1050,700,'Full 640 × 630 × 720 stress gauge; 745 travel.','dim')+t(1050,726,'No physical capture or rated first rest.','hold')
 sec+=l([35,760],[1665,760],'stroke="#87979a"')+t(35,794,'03  Dry feeder longitudinal section · Y–Z comparison, X3210','head')
 const j=M(65,990,-2000,0,.15)
 sec+=B(j,[0,0,429.5,1100],wall)+l(j.p([429.5,0]),j.p([2100,0]),'stroke="#74878a"')+l(j.p([-1770.5,600]),j.p([1911.25,600]),'stroke="#875c99" stroke-width="2.5" stroke-dasharray="6 4"')
 sec+=B(j,[-1770.5,550,1911.25+1770.5,100],feeder)+dim(j,[-1770.5,1160],[1911.25,1160],'3681.75 gross straight comparison',[0,-8])+dim(j,[-120,0],[-120,600],'600',[-24,0])
 sec+=L(j,[-1770.5,980],'HOST NORTH FACE')+L(j,[430,980],'STUDY')+L(j,[1000,100],'FFL')
 sec+=t(750,833,'Host level unknown; no physical support or service opening selected.','hold')+t(750,858,'The actual G44 local aperture X3303–3497 / Y2100 / Z600 remains separate.','label')+t(750,883,'The new off-axis Y1911.25 terminal needs its own access and supported receiving.','label')+t(750,908,'Rigid withdrawal needs 3706.75; Study receiving 623.75 and pod 1350 fail.','hold')+t(750,934,'D1800 grade comparator would make this port Z2400 locally at grade-level host.','small')+t(750,960,'No selected host floor or roof, site, supply route or rated fittings.','small')
 sec+=t(35,1085,'All local positive static screens are conditional. No energisation, wet cutover, removal, drainage, physical access or renewal is authorised.','hold')
 return {'wet-dry-plan.svg':shell('Wet renewal / dry electrical territory · G112','Source-fed common comparison; G111 and G44 preserved; no selected layout change',s),'wet-dry-section.svg':shell('Coordinated service sections · G112','Corrected wet static route and full renewal stress; dry feeder held',sec)}
}
