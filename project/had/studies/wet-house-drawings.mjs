// Scale drawings from a single G111 source account and its comparison receipts.
const C=['#bd593e','#9a7220','#4c6eaa','#247d78']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
const t=(x,y,s,c='label',e='')=>`<text x="${x}" y="${y}" class="${c}" ${e}>${esc(s)}</text>`
const line=(a,b,e='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${e}/>`
const pl=(a,e)=>`<polyline points="${a.map(v=>v.join(',')).join(' ')}" ${e}/>`
const rc=(x,y,w,h,e)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${e}/>`
const circ=(x,y,r,e)=>`<circle cx="${x}" cy="${y}" r="${r}" ${e}/>`
const M=(ox,oy,x0,y0,k)=>({k,p:([x,y])=>[ox+(x-x0)*k,oy-(y-y0)*k]})
const box=(m,r,e)=>{const [x,y]=m.p([r[0],r[1]+r[3]]);return rc(x,y,r[2]*m.k,r[3]*m.k,e)}
const path=(m,pts,c,w=2,e='')=>pl(pts.map(m.p),`fill="none" stroke="${c}" stroke-width="${w}" ${e}`)
const label=(m,p,s,c='label',e='')=>t(...m.p(p),s,c,e)
const dim=(m,a,b,s,off=[0,0])=>{const q=m.p(a),r=m.p(b),v=[r[0]-q[0],r[1]-q[1]],len=Math.hypot(...v),n=[-v[1]/len*5,v[0]/len*5],e='stroke="#455762" stroke-width="1"';return line(q,r,e)+[q,r].map(p=>line([p[0]-n[0],p[1]-n[1]],[p[0]+n[0],p[1]+n[1]],e)).join('')+t((q[0]+r[0])/2+off[0],(q[1]+r[1])/2+off[1],s,'dim','text-anchor="middle"')}
const outline='fill="#f0eee9" stroke="#71808a" stroke-width="1.1"',green='fill="#dce9de" stroke="#638b74"',blue='fill="#dbe6ed" stroke="#7094aa"',tan='fill="#efe2cd" stroke="#af9262"',wall='fill="#58636a" stroke="#48545d"',dash='fill="none" stroke="#a74436" stroke-width="1.2" stroke-dasharray="5 4"',ghost='fill="#ad7650" fill-opacity=".10" stroke="#ad7650" stroke-width="1" stroke-dasharray="5 3"',dark='fill="#d2d5d6" stroke="#8b9295"',newDry='fill="#dde9e9" stroke="#4c7f80" stroke-width="1.1"',work='fill="#d5e6e2" fill-opacity=".35" stroke="#548175" stroke-dasharray="4 3"'
const shell=(title,subtitle,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1150" viewBox="0 0 1500 1150"><style>text{font-family:Arial,sans-serif;fill:#293a45}.heading{font-size:29px;font-weight:bold}.sub{font-size:15px;fill:#586773}.section{font-size:20px;font-weight:bold}.label{font-size:14px}.small{font-size:12px}.dim{font-size:13px;font-weight:bold;fill:#405563}.hold{font-size:15px;font-weight:bold;fill:#a43c2d}.foot{font-size:12px;fill:#586773}line,polyline,path{stroke-linejoin:round;stroke-linecap:round}</style><rect width="1500" height="1150" fill="#fbfaf7"/>${t(40,45,title,'heading')}${t(40,73,subtitle,'sub')}${line([40,91],[1460,91],'stroke="#768591"')}${body}${line([40,1106],[1460,1106],'stroke="#768591"')}${t(40,1129,'HAD · G111 · Comparison only · all dimensions mm; Z relative to authored ground FFL, no site or physical acceptance.','foot')}${t(1460,1129,'NOT FOR CONSTRUCTION','hold','text-anchor="end"')}</svg>\n`
export function drawWetHouse(r,inputs){
 const {bound:b,source:s,prior:p}=inputs,g=b.geometry,w=r.wetZone,q=r.renewal,d=r.dryPairDrawing
 const bay=p.exactFixedBay.access.bay,ex=p.exactFixedBay.access.escapeAisleX,escape=[ex[0],bay[1],ex[1]-ex[0],bay[3]]
 const rw=g.reentry.filter(v=>v.id.startsWith('E-fixed-service-platform-')).map(v=>{const [x,y]=v.axesXYZMm;return [x[0],y[0],x[1]-x[0],y[1]-y[0]]})
 const ov=M(50,590,0,-6400,.0235)
 let a=t(45,125,'01  Fixed external arrangement','section')
 a+=box(ov,g.house,outline)+label(ov,[6000,6400],'12 × 12 m HOUSE','label','text-anchor="middle"')+box(ov,g.pavilionBody,outline)+box(ov,g.pavilionWorking,tan)+label(ov,[16225,1100],'PAVILION','small','text-anchor="middle"')
 for(const p of g.walkwayBands)a+=box(ov,p,green)
 for(const p of rw)a+=box(ov,p,blue)
 a+=box(ov,bay,tan)+box(ov,escape,green)
 for(const v of p.lower.routes)a+=path(ov,v.pointsMm.map(a=>a.slice(0,2)),C[p.raised.settings.ids.indexOf(v.id)],1.3,'stroke-dasharray="4 2"')
 for(const [i,v] of p.raised.raised.routes.entries())a+=path(ov,v.pointsMm.map(a=>a.slice(0,2)),C[i],1.7)
 a+=label(ov,[12100,8000],'RWT retained','small')+label(ov,[11400,-5300],'PEDESTRIAN ONLY','small','text-anchor="middle"')+label(ov,[11900,-1600],'Fixed G109 bay','small')
 a+=dim(ov,[0,12300],[12000,12300],'12000',[0,-8])+dim(ov,[0,-6650],[5000,-6650],'5 m',[0,15])
 a+=t(45,640,'Fixed 2429 × 2880 bay · 685 escape · 690 cassette.','dim')+t(45,667,'No exterior renewal failure has been withdrawn.','hold')
 a+=t(45,710,'02  Whole former Plant · separate comparison','section')
 const tr=q.entirePlantWetOnlyTrial.radiatorRelocation, rack=tr.east.firstRepresentedEmptyPlan, im=M(45,985,9397,3797,.116)
 a+=box(im,q.rooms.plant,outline)+box(im,s.occupied.plant.riserGross,'fill="#c9c1d8" stroke="#77628b"')+box(im,tr.sourcePull,ghost)
 a+=box(im,tr.rotatedTrialPull,'fill="#e5ad8a" fill-opacity=".5" stroke="#a74436" stroke-dasharray="4 3"')+box(im,tr.rotatedTrialBody,'fill="#c97658" stroke="#a74436"')
 if(rack){a+=box(im,rack,'fill="#e1eee7" stroke="#4b7d66"')+box(im,[rack[0],rack[1],rack[2],q.minimumRackPlan[0]],'fill="#e3ddd0" stroke="#80705e"')+label(im,[rack[0]+rack[2]/2,rack[1]+500],'RACK','small','text-anchor="middle"')+label(im,[rack[0]+rack[2]/2,rack[1]+q.minimumRackPlan[0]+350],'700 aisle','small','text-anchor="middle"')}
 a+='<defs><clipPath id="plant-inset"><rect x="45" y="755" width="252.126" height="230.086"/></clipPath></defs><g clip-path="url(#plant-inset)">';for(const c of s.underSill.branches.filter(v=>v.id==='plant'))a+=path(im,c.coordinates.map(v=>v.slice(0,2)),'#5a9bb5',1.5,'stroke-dasharray="4 3"');a+='</g>'
 a+=label(im,[9420,5250],'RISER','small')+dim(im,[9397,5830],[11570.5,5830],'2173.5',[0,-8])
 a+=t(315,752,'Wet-only candidate (not adopted).','hold')+t(315,777,'Rotated rack + independent aisle:','label')+t(315,800,'1130 × 1758 at X9960/Y3899.9.','dim')
 a+=t(315,830,'Only after vessel, controls and old','label')+t(315,851,'task retirement + emitter relocation.','label')+t(315,881,'New heat branch, dry host, approach','label')+t(315,902,'and full fitted capture not resolved.','label')
 a+=t(315,930,'West jamb X9610 still fails cold,','hold')+t(315,951,'washer and incumbent fixtures.','hold')+t(315,980,'Dashed old emitter front pull.','small')
 for(let i=0;i<4;i++)a+=line([45+i*128,1022],[70+i*128,1022],`stroke="${C[i]}" stroke-width="3"`)+t(45+i*128,1045,['DHW hot','DHW return','Heating flow','Heating return'][i],'small')
 // Detailed plan includes actual source rooms and both candidate zones. Same scale, no distorted axes.
 const m=M(635,1047,8700,-200,.128)
 let detail=box(m,[9300,0,2700,5877.5],outline)
 for(const [name,r] of Object.entries(q.rooms))detail+=box(m,r,'fill="#f8f6f0" stroke="#aeb4b6" stroke-width=".6"')
 for(const z of s.wet.source.geometry.groundWalls.filter(v=>['utility-north','plant-intermediate-arch','plant-north'].includes(v.id))){
  const [ys,yn]=z.finishedFaces,holes=z.holes??[]
  let X=9300;for(const [lo,hi] of holes){detail+=box(m,[X,ys,lo-X,yn-ys],wall);X=hi}detail+=box(m,[X,ys,12000-X,yn-ys],wall)
 }
 const sp=s.wet.source.geometry.groundWalls.find(v=>v.id==='service-spine')
 let y=429.5;for(const [lo,hi] of sp.holes){detail+=box(m,[sp.finishedFaces[0],y,sp.finishedFaces[1]-sp.finishedFaces[0],lo-y],wall);y=hi}detail+=box(m,[sp.finishedFaces[0],y,sp.finishedFaces[1]-sp.finishedFaces[0],5780.5-y],wall)
 const east=s.wet.source.geometry.wallX,door=s.wet.source.geometry.opening.rawY
 detail+=box(m,[east[0],429.5,east[1]-east[0],door[0]-429.5],wall)+box(m,[east[0],door[1],east[1]-east[0],5780.5-door[1]],wall)
 const win=p.entry.actualWindow.clear
 detail+=box(m,[9300,0,win[0]-9300,429.5],wall)+box(m,[win[1],0,12000-win[1],429.5],wall)
 const h=s.occupied.utility,plant=s.occupied.plant
 for(const k of ['washerReservation','washerFirstRest','sink','rearServiceChase','valveBay'])detail+=box(m,h[k],dark)
 for(const k of ['electricalStation','electricalWorkingField','PVinverter','PVworkingField'])detail+=box(m,h[k],ghost)
 for(const v of p.inside.utilityRemoval.stages)detail+=box(m,[v.box[0],v.box[1],v.box[3],v.box[4]],dash)
 for(const k of [plant.cylinder.station,plant.primaryBuffer.station,plant.controlsHydraulics])detail+=box(m,k,ghost)
 for(const o of p.inside.operations.cargoChecks.flatMap(c=>c.conservativeSweptPrisms))detail+=box(m,[o[0],o[1],o[3],o[4]],ghost)
 detail+=box(m,plant.riserGross,'fill="#c9c1d8" stroke="#77628b"')
 // Both dry cabinets are trial geometry only; old cargo/cabinets are not deleted.
 detail+=box(m,w.rooms.dryRoom,'fill="#e2eeea" fill-opacity=".65" stroke="#487769"')+box(m,[w.rooms.partition[0],w.rooms.partition[1],w.rooms.partition[3],w.rooms.partition[4]],'fill="#8ca4a4" stroke="#4b7371"')
 const ret=w.rooms.reservedReversibleEastArchReturn;detail+=box(m,[ret[0],ret[1],ret[3],ret[4]],'fill="#8ca4a4" stroke="#4b7371" stroke-dasharray="3 2"')
 for(const v of d.workFields)detail+=box(m,v,work)
 for(const v of d.cabinets)detail+=box(m,v,newDry)
 detail+=box(m,r.dryPair.retainedWetEmitter.requiredPullPlan,'fill="#e5ad8a" fill-opacity=".5" stroke="#a74436" stroke-dasharray="4 3"')+box(m,r.dryPair.retainedWetEmitter.physicalPlan,'fill="#c97658" stroke="#a74436"')
 detail+=path(m,r.dryPair.retainedWetEmitter.wetPressurePairAxis.map(v=>v.slice(0,2)),'#ad553b',2,'stroke-dasharray="5 3"')
 // Abstract rotated full gauge service rack/aisle overlays actual riser (not a new room).
 const left=q.splitComparison.wetRoom;detail+=box(m,[left[0],left[1],q.totalPlan[1],q.totalPlan[0]],'fill="none" stroke="#9d3a2c" stroke-width="2" stroke-dasharray="7 4"')
 const fan=s.wet.source.retained.fan;detail+=box(m,fan.selectedRoute.maintenance.platform,'fill="#eed8bf" stroke="#a67f52"')+circ(...m.p(fan.selectedRoute.maintenance.body),300*m.k,'fill="#e7ba84" fill-opacity=".4" stroke="#a67f52"')
 for(const z of s.underSill.branches)detail+=path(m,z.coordinates.map(v=>v.slice(0,2)),'#5a9bb5',1.6,'stroke-dasharray="4 3"')
 for(const [i,v] of w.routes.entries())detail+=path(m,v.points.map(v=>v.slice(0,2)),C[i],2.5)
 for(const p of r.combinedAccess.checks)detail+=path(m,p.path,'#a83e36',1.25,'stroke-dasharray="3 4"')
 detail+=box(m,w.exteriorAccess.requiredExistingDeck,ghost)+box(m,w.exteriorAccess.protectedHeatPump,'fill="#d8e4ed" fill-opacity=".9" stroke="#7096a9"')+box(m,g.protectedPlan.utilityStage,dark)
 const hp=w.exteriorAccess.protectedHeatPump,deck=w.exteriorAccess.requiredExistingDeck
 const ix=Math.max(hp[0],deck[0]),iy=Math.max(hp[1],deck[1]),iw=Math.min(hp[0]+hp[2],deck[0]+deck[2])-ix,ih=Math.min(hp[1]+hp[3],deck[1]+deck[3])-iy
 detail+=box(m,[ix,iy,iw,ih],'fill="#c26450" fill-opacity=".45" stroke="#a43e32"')
 detail+=label(m,[9850,2380],'UTILITY','small')+label(m,[9400,3480],'LOBBY','small')+label(m,[9520,5700],'WET ROOM TRIAL','small')+label(m,[10835,5675],'DRY','small')+label(m,[12255,2200],'STAGE','small')+label(m,[13050,5750],'HEAT PUMP','small')+label(m,[13120,4490],'DECK COLLISION','small')
 detail+=label(m,[9440,5300],'RISER','small')+label(m,[10780,4200],'EMITTER CLASH','small')
 detail+=box(m,[9397,5820,2173.5,235],'fill="#f8f6f0" stroke="#aeb4b6" stroke-width=".6"')+dim(m,[9397,5870],[10620,5870],'1223',[0,-8])+dim(m,[10814,5870],[11570.5,5870],'756.5',[0,-8])+dim(m,[11820,3797],[11820,5780.5],'1983.5',[20,0])+dim(m,[9400,-90],[10400,-90],'1000 raw',[0,-8])
 detail+=dim(m,[12100,0],[13100,0],'1 m',[0,15])
 a+=t(635,125,'03  Rejected split and west service route · source plan','section')+`<defs><clipPath id="detail"><rect x="625" y="142" width="835" height="932"/></clipPath></defs><g clip-path="url(#detail)">${detail}</g>`
 a+=t(635,1088,'Dashed outlines: retained cargo/work, rejected body paths or abstract renewal reservation. All source operations retained.','small')
 // Section sheet: finite longitudinal Y-Z projection and independent 2×2 ideal stress cross-section.
 const z=M(65,710,-200,0,.118)
 let ss=t(45,125,'01  West route longitudinal projection · Y–Z','section')
 ss+=line(z.p([-200,3170]),z.p([4100,3170]),'stroke="#58636a" stroke-width="2"')
 for(const [i,v] of w.routes.entries())ss+=path(z,v.points.map(v=>v.slice(1)),C[i],2.2)
 for(const r of w.partitionRows){const [a,b]=r.finishedY;ss+=box(z,[a,2550,b-a,620],'fill="#dedbd1" stroke="#888"')}
 ss+=line(z.p([-200,0]),z.p([4100,0]),'stroke="#8a9698" stroke-dasharray="5 3"')
 const gauge=r.renewal.gauge,high=w.settings.highZ
 ss+=box(z,[1500-gauge[1]/2,high-gauge[2]/2,gauge[1],gauge[2]],'fill="#bb644a" fill-opacity=".20" stroke="#af4535" stroke-dasharray="5 3"')
 ss+=dim(z,[1500,3170],[1500,high+gauge[2]/2],'245 raw',[34,-3])
 ss+=dim(z,[-200,0],[-200,1000],'1 m',[-15,0])+t(45,745,'High axes +3055; RC underside +3170.','dim')+t(45,767,'Whole 640 × 630 × 720 stress body protrudes 245 mm above RC.','hold')
 ss+=t(45,789,'260 short with 15 reserve; 270 with a further 10 ceiling setting.','label')
 ss+=t(45,822,'Old arch width is not an installed door head.','label')+t(45,844,'No physical trunk takeoff at Y4050.','label')
 const k=M(905,710,-500,0,.167)
 ss+=t(700,125,'02  Independent full-gauge rack · abstract X–Z','section')
 ss+=line(k.p([-500,3170]),k.p([1150,3170]),'stroke="#58636a" stroke-width="2"')+line(k.p([-500,0]),k.p([1150,0]),'stroke="#58636a" stroke-width="2"')
 const rows=q.rows
 for(const v of rows){const [x,y,z,w,d,h]=v.initial;ss+=box(k,[x,z,w,h],'fill="none" stroke="#9a9c9c" stroke-dasharray="4 3"')}
 for(const v of [rows[0],rows[3]]){const [x,y,z,w,d,h]=v.sweep;ss+=box(k,[x,z,w,h],v.direction<0?'fill="#e9c3ae" fill-opacity=".35" stroke="#ab5b48"':'fill="#b6d6cf" fill-opacity=".35" stroke="#4b8a7c"');const [xr,yr,zr,wr,dr,hr]=v.rest;ss+=box(k,[xr,zr,wr,hr],'fill="none" stroke="#445d66" stroke-width="1.2" stroke-dasharray="6 3"')}
 for(const [i,v] of rows.entries())ss+=circ(...k.p([v.x,v.z]),q.maximumNativeInteriorTubeRadiusMm*k.k,`fill="${C[i]}" stroke="#545e62"`)
 ss+=dim(k,[0,q.highAxisMm+85],[q.pitchX,q.highAxisMm+85],'388',[0,-7])+dim(k,[q.pitchX+140,q.lowAxisMm],[q.pitchX+140,q.highAxisMm],'428',[35,0])
 ss+=dim(k,[-420,0],[-420,1000],'1 m',[-17,0])
 ss+=t(700,748,'Opposite travel 745; same-state sibling min +15.97.','dim')+t(700,771,'First-rest sibling +338.93; floor +15; RC +517.','dim')
 ss+=t(700,799,'Rack plan 1058 × 1130 + 700 separate dry aisle.','label')+t(700,823,'Total 1758 × 1130; no current occupied room fits.','hold')
 ss+=t(700,846,'Actual stationary tail retention, drive, seat and capture not selected.','label')
 ss+=line([45,878],[1455,878],'stroke="#a1a9ad"')+t(45,912,'03  Required change, not construction approval','section')+t(45,944,'Prefer a full wet-only former Plant room. Clear old vessels before change; relocate emitter and pressure branch; find an independent dry electrical/PV host and access.','label')
 ss+=t(45,974,'Both proposed arch widenings still fail the existing cold or washer/620 operation; source geometry must change, not be waived. External deck overlaps the heat-pump zone by 2.583 m².','hold')
 ss+=t(45,1004,'Drain and isolate both ends; independently rated stationary tails, captured moving fitting and first rest; no person below load, no shared receiving or canopy carriers. 65 L/min is comparison only.','label')
 return {'wet-house-plan.svg':shell('House-side service territories · G111','West wet diversion, rejected split and whole former Plant wet-only comparison',a),'wet-house-section.svg':shell('House-side renewal and geometry · G111','Actual high route versus a dedicated, independently accessible full-source-gauge stress reservation',ss)}
}
