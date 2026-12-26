// Dimensioned drawings from the same finite source-bound comparison, not a new compiler.
const C=['#bc5639','#a67a20','#486a9b','#2b7b78']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
const t=(x,y,s,c='label',e='')=>`<text x="${x}" y="${y}" class="${c}" ${e}>${esc(s)}</text>`
const l=(a,b,e='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${e}/>`
const path=(a,e)=>`<polyline points="${a.map(p=>p.join(',')).join(' ')}" ${e}/>`
const rc=(x,y,w,h,e)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${e}/>`
const circ=(x,y,r,e)=>`<circle cx="${x}" cy="${y}" r="${r}" ${e}/>`
const sheet=(title,sub,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1120" viewBox="0 0 1400 1120"><style>
text{font-family:Arial,sans-serif;fill:#283845}.heading{font-size:29px;font-weight:bold}.sub{font-size:15px;fill:#54636e}.section{font-size:20px;font-weight:bold}.label{font-size:14px}.small{font-size:12px}.dim{font-size:13px;font-weight:bold;fill:#42556a}.hold{font-size:15px;font-weight:bold;fill:#a13e2e}.foot{font-size:12px;fill:#54636e}line,polyline,path{stroke-linejoin:round;stroke-linecap:round}
</style><rect width="1400" height="1120" fill="#fbfaf7"/>${t(40,45,title,'heading')}${t(40,73,sub,'sub')}${l([40,91],[1360,91],'stroke="#687784"')}${body}${l([40,1079],[1360,1079],'stroke="#687784"')}${t(40,1100,'HAD · G110 · all coordinates mm; Z relative to authored house FFL (not surveyed grade).','foot')}${t(1360,1100,'NOT FOR CONSTRUCTION','hold','text-anchor="end"')}</svg>\n`
const M=(ox,oy,x0,y0,k)=>({k,p:([x,y])=>[ox+(x-x0)*k,oy-(y-y0)*k]})
const box=(m,r,e)=>{const [x,y]=m.p([r[0],r[1]+r[3]]);return rc(x,y,r[2]*m.k,r[3]*m.k,e)}
const route=(m,pts,c,w=2,e='')=>path(pts.map(m.p),`fill="none" stroke="${c}" stroke-width="${w}" ${e}`)
const lab=(m,p,s,c='label',e='')=>t(...m.p(p),s,c,e)
const dim=(m,a,b,s,off=[0,0])=>{const q=m.p(a),r=m.p(b),v=[r[0]-q[0],r[1]-q[1]],L=Math.hypot(...v),n=[-v[1]/L*5,v[0]/L*5],e='stroke="#42556a" stroke-width="1"';return l(q,r,e)+[q,r].map(p=>l([p[0]-n[0],p[1]-n[1]],[p[0]+n[0],p[1]+n[1]],e)).join('')+t((q[0]+r[0])/2+off[0],(q[1]+r[1])/2+off[1],s,'dim','text-anchor="middle"')}
const outline='fill="#f0efea" stroke="#67757d" stroke-width="1.2"',wet='fill="#d8e4ee" stroke="#7798af" stroke-width="1"',pad='fill="#596b75" stroke="#334753" stroke-width=".7"',green='fill="#d9e9db" stroke="#5b8a69" stroke-width="1"',dash='fill="none" stroke="#a94b37" stroke-dasharray="5 4" stroke-width="1"'
export function drawWetSouth(r,b,s){
 const g=b.geometry,raised=r.raised.raised,inside=r.inside,entry=r.entry,alt=r.access.platformComparison
 const cold=entry.existingCold.receivers.map(p=>[p.x[0],p.receiverY[0],p.x[1]-p.x[0],p.receiverY[1]-p.receiverY[0]])
 const rw=g.reentry.filter(v=>v.id.startsWith('E-fixed-service-platform-')).map(v=>{const [x,y]=v.axesXYZMm;return [x[0],y[0],x[1]-x[0],y[1]-y[0]]})
 const bay=r.exactFixedBay.access.bay,ex=r.exactFixedBay.access.escapeAisleX
 const escape=[ex[0],bay[1],ex[1]-ex[0],bay[3]]
 const frames=r.exactFixedBay.support.x.flatMap(x=>r.exactFixedBay.support.y.map(y=>[x-100,y-100,200,200]))
 const base=(m,detail=false)=>{
  let o=box(m,g.house,outline)+box(m,g.pavilionBody,outline)+box(m,g.pavilionWorking,'fill="#f4ead8" stroke="#bba17d"')
  for(const p of g.walkwayBands)o+=box(m,p,green);for(const p of g.walkwayPosts)o+=box(m,p,pad)
  for(const p of rw)o+=box(m,p,wet)
  o+=box(m,bay,'fill="#f4ead8" stroke="#b59162"')+box(m,escape,green)
  for(const p of cold)o+=box(m,p,wet)
  for(const p of frames.concat(alt.alternativePads))o+=box(m,p,pad)
  for(const p of alt.sideStances)o+=box(m,p.platform,'fill="#e0eae4" fill-opacity=".85" stroke="#38845b" stroke-dasharray="4 2"')
  for(const v of r.lower.routes)o+=route(m,v.pointsMm.map(p=>p.slice(0,2)),C[raised.routes.findIndex(x=>x.id===v.id)],detail?2:1.3,'stroke-dasharray="4 2"')
  for(const [i,v] of raised.routes.entries())o+=route(m,v.pointsMm.map(p=>p.slice(0,2)),C[i],detail?3:1.8)
  return o
 }
 const m=M(45,690,0,-6400,.0285),d=M(730,680,8200,-5100,.077)
 let a=t(45,125,'01  Whole site reservation','section')+t(730,125,'02  Direct southern approach · enlarged','section')
 let ov=base(m)+lab(m,[6000,5000],'12 × 12 m HOUSE','label','text-anchor="middle"')+lab(m,[16225,1100],'PAVILION','small','text-anchor="middle"')+lab(m,[12800,8000],'RWT retained','small')+lab(m,[11200,-5480],'PEDESTRIAN ONLY','small','text-anchor="middle"')+lab(m,[12000,-1680],'G109 BAY','small')
 ov+=dim(m,[0,12200],[12000,12200],'12000',[0,-7])+dim(m,[0,-6650],[5000,-6650],'5 m',[0,14])
 let det=base(d,true)+route(d,[[8800,-5500],[8800,alt.workY],[10730,alt.workY]],'#438254',2,'stroke-dasharray="5 4"')
 det+=lab(d,[8350,200],'SOUTH WALL','small')+lab(d,[10500,-700],'Cold receivers','small')+dim(d,[bay[0],bay[1]-130],[bay[0]+bay[2],bay[1]-130],'2429',[0,14])+dim(d,[bay[0]-150,bay[1]],[bay[0]-150,bay[1]+bay[3]],'2880',[-22,0])+dim(d,[ex[0],-2020],[ex[1],-2020],'685',[0,-7])+dim(d,[8500,-4700],[10500,-4700],'2 m',[0,14])
 a+=`<defs><clipPath id="ov"><rect x="40" y="135" width="660" height="585"/></clipPath><clipPath id="de"><rect x="720" y="135" width="640" height="585"/></clipPath></defs><g clip-path="url(#ov)">${ov}</g><g clip-path="url(#de)">${det}</g>`
 a+=t(45,735,'Canopy independently supported and pedestrian-only.','label')+t(730,735,'Revised support lines Y−2151 / −400 (1751 span); not sized.','label')
 // Interior plan inset. Same scale in both axes.
 const im=M(50,1055,9250,0,.065)
 let inn=box(im,[9300,0,2700,4200],outline)
 for(const w of s.wet.source.geometry.groundWalls.filter(w=>['utility-north','plant-intermediate-arch'].includes(w.id))){const [lo,hi]=w.holes[0],[ys,yn]=w.finishedFaces;inn+=box(im,[9300,ys,lo-9300,yn-ys],pad)+box(im,[hi,ys,12000-hi,yn-ys],pad)}
 for(const k of ['PVworkingField','electricalWorkingField'])inn+=box(im,s.occupied.utility[k],'fill="#e5e7e9" stroke="#9b9fa5" stroke-dasharray="3 2"')
 for(const q of b.sourceReceipt.utilityRemoval.stages)inn+=box(im,[q.box[0],q.box[1],q.box[3],q.box[4]],dash)
 for(const q of s.underSill.branches)inn+=route(im,q.coordinates.map(p=>p.slice(0,2)),'#5599b8',1.1,'stroke-dasharray="3 2"')
 const fan=s.wet.source.retained.fan.selectedRoute.maintenance.body
 inn+=circ(...im.p(fan),300*im.k,'fill="#dd967a" fill-opacity=".35" stroke="#a13e2e"')
 for(const [j,v] of inside.routes.entries())inn+=route(im,v.points.map(p=>p.slice(0,2)),C[j],2)
 a+=t(45,773,'03  Indoor diversion · operational clash','section')+inn
 a+=t(250,808,'Plant intermediate arch: 1275 raw','label')+t(250,830,'Utility north arch: 900 raw','label')+t(250,858,'Trial ends Y4050; actual takeoff held.','hold')+t(250,886,'Red dashed: existing 620 handling sweeps.','small')+t(250,907,'Red circle: retained fan worker. CLASH.','hold')+t(250,928,'Blue dashed: independent cold entry.','small')+t(250,954,`Static retained +${inside.bounds.retainedMinimumMm.toFixed(2)}; sibling +${inside.bounds.pairMinimumMm.toFixed(2)} mm.`,'dim')+t(250,976,'Static fit is not maintenance access.','small')+dim(im,[12050,0],[12050,1000],'1 m',[18,0])
 const names=['DHW hot','DHW return','Heating flow','Heating return']
 for(let j=0;j<4;j++)a+=l([735,780+j*22],[770,780+j*22],`stroke="${C[j]}" stroke-width="3"`)+t(782,785+j*22,names[j],'label')
 a+=t(730,880,'REJECT full fitted renewal','hold')+t(730,903,'640 × 630 × 720 stress gauge: −77.05 moving; −42.05 first rest.','label')+t(730,925,'−142.05 stationary-tail comparison; actual pipe module unknown.','label')+t(730,951,'Both raised side platforms overlap the low access corridor.','hold')+t(730,974,'No actual ascent, receiving, base or supported handoff demonstrated.','label')
 // Separate section sheet: literal scale panel and Y–Z projected axes.
 const e=M(65,705,9200,0,.19),q=M(735,700,-4300,0,.073)
 let z=t(45,125,'01  Existing south-window-4 · elevation','section')
 const R=(500**2+300**2)/600,zc=2850-R
 const arch=Array.from({length:51},(_,j)=>{const x=9400+j*20;return [x,zc+Math.sqrt(R*R-(x-9900)**2)]})
 z+=path([[9400,750],[9400,2550],...arch,[10400,750],[9400,750]].map(e.p),'fill="#f1eee9" stroke="#455c6a" stroke-width="1.6"')
 const verts=entry.staggered.facetedPanel.verticesXZ
 z+=path([...verts,verts[0]].map(e.p),'fill="#e1e8ed" stroke="#455c6a" stroke-width="1.4"')
 for(const [i,p] of entry.staggered.routePorts.entries())z+=circ(...e.p([p.xMm,p.zMm]),entry.staggered.rawSleevesMm[i]*e.k/2,`fill="${C[i]}" fill-opacity=".22" stroke="${C[i]}" stroke-width="1.3"`)
 for(const p of entry.existingCold.bores)z+=circ(...e.p([p.outer[0],p.outer[2]]),p.radius*e.k,'fill="#d8e4ee" stroke="#477b91"')
 z+=dim(e,[9435,2030],[10125,2030],'690',[0,15])+dim(e,[9400,650],[10400,650],'1000 raw',[0,14])+dim(e,[9200,0],[9200,1000],'1 m',[-15,0])
 z+=t(320,190,'Faceted cassette reservation:','label')+t(320,214,'minimum raw corner +20.63 mm','dim')+t(320,237,'sleeve-edge +28.00 mm','dim')+t(320,263,'Sleeve bores 144 / 137 / 154 / 154','label')+t(320,287,'Weather seal, glazing and fitting held.','hold')+t(320,610,'Retained cold entries below sill.','label')+t(320,633,'Pressure / relief bores shown exactly.','small')
 z+=t(730,125,'02  Longitudinal projection Y–Z · four axes','section')+t(730,158,'Upper axes +3000 / +2790; drops to +2500 / +2290.','label')+t(730,183,'Projection of four separate axes, not a single section cut.','small')
 z+=box(q,[-90,0,519.5,3170],'fill="#e9e5de" stroke="#999"')+l(q.p([-4300,0]),q.p([4050,0]),'stroke="#aaa" stroke-dasharray="6 4"')
 for(const w of inside.partitions){const [ys,yn]=w.finishedY;z+=box(q,[ys,2550,yn-ys,620],'fill="#e2ded7" stroke="#999"')}
 z+=l(q.p([429.5,3170]),q.p([4050,3170]),'stroke="#5c6970" stroke-width="2"')
 for(const [j,v] of raised.routes.entries())z+=route(q,v.pointsMm.map(p=>p.slice(1)),C[j],2.2)
 for(const [j,v] of inside.routes.entries())z+=route(q,v.points.map(p=>p.slice(1)),C[j],2.2)
 z+=dim(q,[-4300,0],[-3300,0],'1 m',[0,14])+dim(q,[-4300,0],[-4300,3000],'3000',[-20,0])+t(730,732,'Z0 = house FFL, not site grade; actual bridge datum held.','small')
 z+=t(730,218,'Low deck maximum with merged row: +13.18 mm.','dim')+t(730,240,'Shifted row deck ≤ +387.91; platforms overlap the passage.','label')+t(730,265,'Minimum separate stance elevation +1142 west / +1019.79 east.','dim')+t(730,288,'No common working deck; no independent ascent proven.','hold')
 z+=l([45,777],[1355,777],'stroke="#a2aeb4"')+t(45,810,'03  Supported renewal · not established','section')
 z+=t(45,840,'Both-end isolation and zero energy → independently retain each stationary tail → capture the moving body → release → move → positively retained first rest → reverse/test.','label')
 z+=t(45,868,'18 straight reservations pass a smaller geometric comparison only. Elbows, short upper stems, stationary-tail ratings and fitted tool envelopes are unresolved.','label')
 z+=t(45,898,'Full source handling gauge fails; fan maintenance worker conflicts indoors. Separate access, receiving and rated independently supported capture required.','hold')
 z+=t(45,930,'No cantilever, structural connection, assumed supply, shared receiving or walkway support is credited.','label')
 return {'wet-south-plan.svg':sheet('Detached pavilion · direct southern service route','Fixed G109 bay and retained rainwater reservations · conditional installed route, rejected operational assembly',a),'wet-south-section.svg':sheet('Southern entry and tiered service route','Existing rough opening and projected heights · no fitted or physical adoption',z)}
}
