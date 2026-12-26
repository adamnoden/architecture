/* Independent presentation: geometry comes from the assembled result and exact bound source.
 * Each geometric panel uses one linear scale; dimensions in mm. No clip paths. */
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const T=(x,y,v,c='body',extra='')=>`<text x="${x}" y="${y}" class="${c}" ${extra}>${esc(v)}</text>`
const L=(a,b,c='dim')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${c}"/>`
const map=(x,y,x0,y0,k)=>({k,p:([u,v])=>[x+(u-x0)*k,y-(v-y0)*k]})
const P=(m,q,s,c='label',extra='')=>T(...m.p(q),s,c,extra)
const R=(m,[x,y,w,h],c)=>{let p=m.p([x,y+h]);return `<rect x="${p[0]}" y="${p[1]}" width="${w*m.k}" height="${h*m.k}" class="${c}"/>`}
const route=(m,pts,c='fail',arrow=true)=>`<polyline points="${pts.map(m.p).map(q=>q.join(',')).join(' ')}" class="${c}" ${arrow?'marker-end="url(#'+(c==='walk'?'greenArrow':'arrow')+')"':''}/>`
const tag=(m,q,v)=>{let [x,y]=m.p(q);return `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="#923e35" stroke-width="2"/>`+T(x,y+6,v,'tag','text-anchor="middle"')}
const center=([x,y,w,h])=>[x+w/2,y+h/2]
const plan=([x,y,z,w,d,h])=>[x,y,w,d]
const box=([a,b,c,d])=>[a,b,c-a,d-b]
const inter=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]),Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])]
const clash=(m,a,b)=>{let q=inter(a,b);return q[2]>0&&q[3]>0?R(m,q,'clash'):''}
const D=(m,a,b,v,o=[0,-9])=>{const q=m.p(a),r=m.p(b),d=[r[0]-q[0],r[1]-q[1]],ll=Math.hypot(...d),n=[-d[1]/ll*5,d[0]/ll*5];return L(q,r)+L([q[0]-n[0],q[1]-n[1]],[q[0]+n[0],q[1]+n[1]])+L([r[0]-n[0],r[1]-n[1]],[r[0]+n[0],r[1]+n[1]])+T((q[0]+r[0])/2+o[0],(q[1]+r[1])/2+o[1],v,'dimension','text-anchor="middle"')}
const style=`text{font-family:Arial,sans-serif;fill:#27363d}.title{font-size:34px;font-weight:bold}.subtitle{font-size:20px;fill:#52646c}.head{font-size:26px;font-weight:bold}.reject{font-size:23px;fill:#923e35;font-weight:bold}.body{font-size:22px}.label{font-size:18px;paint-order:stroke;stroke:white;stroke-width:4px;stroke-linejoin:round}.dimension{font-size:19px;font-weight:bold;paint-order:stroke;stroke:white;stroke-width:4px}.tag{font-size:18px;font-weight:bold}.footer{font-size:18px;fill:#586870}.house{fill:#f6f1e8;stroke:#697b80;stroke-width:1.3}.wall{fill:#52646c;stroke:#394a54}.window{fill:#86b6d5;stroke:#377ca4}.wet{fill:#dfc6a8;stroke:#986b47;stroke-width:1.5}.water{fill:#b9d2e4;stroke:#688ca4}.dry{fill:#d9cfeb;stroke:#7b6591;stroke-width:1.8}.actor{fill:#cfe6d4;stroke:#4e885f;stroke-width:1.7;stroke-dasharray:5 3}.gauge{fill:#efd5a5;stroke:#a57535;stroke-width:2}.ghost{fill:none;stroke:#a57535;stroke-width:2;stroke-dasharray:7 4}.outline{fill:none;stroke:#963f36;stroke-width:2;stroke-dasharray:7 4}.escape{fill:#d3e5d4;stroke:#62946a;stroke-width:1.5}.old{fill:#e4dfd4;stroke:#867e6f;stroke-width:1.5;stroke-dasharray:5 3}.obstacle{fill:#d8b3a9;stroke:#a96152;stroke-width:1.5}.clash{fill:#cd5348;fill-opacity:.75;stroke:#923e35;stroke-width:2}.fail{fill:none;stroke:#923e35;stroke-width:3;stroke-linejoin:round;stroke-dasharray:8 4}.walk{fill:none;stroke:#47794e;stroke-width:3;stroke-linejoin:round;stroke-dasharray:7 3}.cold{fill:none;stroke:#2775b4;stroke-width:3;stroke-linejoin:round}.duty0{stroke:#bb573c;fill:none;stroke-width:2.3}.duty1{stroke:#ac8625;fill:none;stroke-width:2.3}.duty2{stroke:#437eb2;fill:none;stroke-width:2.3}.duty3{stroke:#287b76;fill:none;stroke-width:2.3}.feeder{stroke:#77578e;fill:none;stroke-width:3;stroke-linejoin:round}.dim{stroke:#52646c;stroke-width:1.5}.cut{stroke:#66757b;stroke-width:2;stroke-dasharray:6 4;fill:none}`
const panel=(x,y,w,h,title)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white" stroke="#aab6b9"/>`+T(x+22,y+37,title,'head')
const notes=(x,y,lines,step=31)=>lines.map((s,i)=>T(x,y+i*step,s,i===0?'reject':'body')).join('')
function shell(w,h,title,subtitle,s){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>${style}</style><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L6,3 L0,6 Z" fill="#923e35"/></marker><marker id="greenArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L6,3 L0,6 Z" fill="#47794e"/></marker></defs><rect width="${w}" height="${h}" fill="#f4f5f1"/>${T(30,46,title,'title')}${T(30,78,subtitle,'subtitle')}${s}${L([30,h-42],[w-30,h-42])}${T(30,h-14,'G115 · comparison · uniform geometric panel scales · dimensions mm','footer')}${T(w-30,h-14,'NOT FOR CONSTRUCTION','reject','text-anchor="end"')}</svg>\n`}
function walls(m,ws,range=null){let s='';for(const w of ws){const d=w.a[0]===w.b[0]?1:0,[f1,f2]=w.finishedFaces;const lo=Math.min(w.a[d],w.b[d]),hi=Math.max(w.a[d],w.b[d]);let at=lo;const put=(a,b)=>{if(b<=a)return '';let v=d?[f1,a,f2-f1,b-a]:[a,f1,b-a,f2-f1];if(range){v=inter(v,range);if(v[2]<=0||v[3]<=0)return ''}return R(m,v,'wall')};for(const [a,b] of w.holes??[]){s+=put(at,a);at=b}s+=put(at,hi)}return s}
function sourcePlan(r,b){
 const g=b.geometry,live=b.previous.previous.live.bound.geometry,model=b.previous.previous.live.source.selectedHouse.model,front=model.gardenFailureBypass.frontApproach
 let s=panel(24,100,1552,1200,'01  Coordinated source plan — no selected geometry changed')
 const m=map(55,1248,-3000,-11700,.044)
 s+=R(m,g.house,'house')+walls(m,g.retainedWalls)+R(m,model.court,'escape')
 for(const p of g.retainedRwt)s+=R(m,p,'water')
 for(const p of g.retainedWalkway.outerBands)s+=R(m,p,'escape')
 for(const p of g.retainedWalkway.postEnvelopeRectangles)s+=R(m,p,'wall')
 for(const f of front.ramps)s+=R(m,f.plan,'escape')
 for(const f of front.landings)s+=R(m,f.plan,'escape')
 s+=R(m,live.pavilionWorking,'obstacle')+R(m,live.pavilionBody,'wet')+R(m,g.retainedWetBay,'wet')
 for(const [id,p] of Object.entries(live.protectedPlan))if(id!=='dock')s+=R(m,p,['eastReceiver','eastSpill'].includes(id)?'water':'obstacle')
 s+=R(m,g.wetCell,'wet')+R(m,g.wetRack,'dry')+R(m,g.dryStation,'dry')+R(m,g.dryHost,'dry')
 for(const f of front.ramps){s+=clash(m,f.plan,g.dryStation)+clash(m,f.plan,g.dryHost)}
 s+=clash(m,live.pavilionWorking,g.wetCell)
 s+=route(m,g.retainedCold,'cold',false)+route(m,g.retainedWalkway.centres,'walk',false)+route(m,front.route,'walk',false)
 for(const q of g.retainedWindows.GROUND.filter(q=>q.wall==='outer-south'))s+=R(m,[q.centre-q.width/2,0,q.width,429.5],'window')
 s+=route(m,r.dry.route.points,'feeder',false)
 for(const [k,q] of r.interfaces.wetConnection.routeFamilies[1].routes.entries())s+=route(m,q.vertices,'duty'+(k%4),false)
 s+=P(m,[350,11600],'12 × 12 m HOUSE','dimension')+P(m,[13200,9800],'RWT PLATFORM')+P(m,[14000,4200],'HEAT PUMP')+P(m,[14500,2040],'PAVILION')+P(m,[12050,-3500],'BAY')+P(m,[14650,-4600],'CELL')+P(m,[950,-3600],'STATION')+P(m,[1000,-6000],'BOARD/PV')
 s+=tag(m,[16200,-1303],'A')+tag(m,[18775,-3550],'B')+tag(m,[3210,-1000],'C')+tag(m,[1500,-600],'D')
 s+=D(m,[0,12300],[12000,12300],'12000')+D(m,[0,-11800],[5000,-11800],'5000',[0,20])+T(990,167,'N ↑','dimension')
 s+=notes(1090,185,['HOLD — both operations fail','A  Wet gauge exit to north court.','B  Actor exit to separate canopy.','C  Dry direct X3210 feeder.','D  Source ramp foot.'],34)
 s+=notes(1090,420,['Retained boundaries','Blue: independent cold and RWT.','Green: pedestrian canopy / ramp.','Brown: pavilion and wet territories.','Purple: dry station, host, feeder.','Red: retained territory overlaps.'],33)
 s+=notes(1090,665,['Wet failure','Working field overlap 1.538 m².','North receiving crosses cargo.','West / south raw gap only 35.','No actual independent opening','or foundation.'],33)
 s+=notes(1090,895,['Dry failure','Station enters source folded ramp.','Host also blocks retained flights.','No assumed south site extent.','Direct axis does not fix end cuts.'],33)
 s+=notes(1090,1100,['Whole protected approach held','Canopy source stops Y−1500.','Folded ramp foot D at','[1500,−600,−1800].'],33)
 return shell(1600,1370,'Detached maintenance study · G115','Source-fed coordinated trial; no physical acceptance, construction or service cutover',s)
}
function wetStages(r,b){
 const w=r.wet,live=b.previous.previous.live.bound.geometry
 let s=''
 for(const [i,id] of ['dhw-hot','dhw-return'].entries()){
  const op=w.operations.find(q=>q.id===id),x=24+i*776,m=map(x+45,825,14350,-4910,.154)
  s+=panel(x,100,752,1130,i===0?'02 First row — independent gauge stages':'03 Second row — independent gauge stages')
  const cut=[14350,-4910,4425,4360]
  const work=inter(live.pavilionWorking,cut)
  s+=R(m,work,'obstacle')+R(m,w.cell,'wall')+R(m,w.room,'house')+R(m,w.rack,'dry')+R(m,w.rackSouthAisle,'escape')+R(m,w.eastStrip,'escape')
  s+=clash(m,w.cell,live.pavilionWorking)
  for(const q of w.site.protectedPlans.filter(p=>p.id.includes('actor-sweep')||p.id.includes('body-sweep'))){const v=inter(q.plan,cut);if(v[2]>0&&v[3]>0)s+=R(m,v,'outline')}
  const n=w.portals.northGauge,a=w.portals.eastActor
  s+=R(m,[n.clear[0],n.inner,n.clear[1]-n.clear[0],n.outer-n.inner],'house')+R(m,[a.inner,a.clear[0],a.outer-a.inner,a.clear[1]-a.clear[0]],'escape')
  for(const t of w.tailClearance)s+=route(m,t.points,t.id.startsWith(id+'/')?'cold':'cut',false)
  for(const q of w.operations.filter(q=>q.twoRowIndex!==op.twoRowIndex))s+=R(m,plan(q.initial),'outline')
  const stages=[op.firstCapturedRest,op.northRest,op.portalAlignedAtReleaseHeight,op.outsideRest]
  for(const [j,v] of stages.entries())s+=R(m,plan(v),j===0?'gauge':'ghost')
  for(let j=1;j<stages.length;j++){const aa=center(plan(stages[j-1])),zz=center(plan(stages[j]));if(aa[0]!==zz[0]||aa[1]!==zz[1])s+=route(m,[aa,zz],'fail')}
  for(const [j,v] of stages.entries()){const q=center(plan(v)),a=[q[0]+(j===1?-160:j===2?160:0),q[1]+(j===1?-60:j===2?60:0)];if(j===1||j===2)s+=L(m.p(q),m.p(a));s+=tag(m,a,String(j+1))}
  s+=R(m,w.gaugeFieldOutside,'outline')+clash(m,w.gaugeFieldOutside,live.pavilionWorking)+route(m,w.actor.personPath,'walk',true)+tag(m,center(plan(op.outsideRest)),'4')
  s+=P(m,[14650,-1700],'RETAINED WORKING FIELD')+P(m,[15120,-3430],'RACK')+P(m,[16700,-3810],'ACTOR EAST')+P(m,[16620,-900],'GAUGE REST')+P(m,[14700,-4820],'N ↑')
  s+=D(m,[w.cell[0],-4900],[w.cell[0]+w.cell[2],-4900],String(w.cell[2]),[0,21])+D(m,[w.rack[0],-4110],[w.rack[0]+w.rack[2],-4110],String(w.rack[2]),[0,20])
  s+=D(m,[w.rack[0]+w.rack[2],-2640],[w.room[0]+w.room[2],-2640],String(w.eastStrip[2]),[0,-10])
  s+=notes(x+24,900,[i===0?'First row, hot / heating flow':'Second row, return / heating return','1  Released first rest (not rated).','2  North at release height.','3  Align to gauge portal, lower.','4  North to independent rest trial.',`Gauge 630 × 640 × 720; set rest 680 × 690.`,`Lowest adverse clearance ${op.minimumSettingMm.toFixed(3)} mm.`,'Red: sibling / working / failed sweep.'],31)
 }
 return shell(1600,1300,'Wet cell: actual staged movement · G115','Two row plans; vertical release and lowering shown in opening sections. Reinstatement remains unproved.',s)
}
function fullEscape(r,b){
 const g=b.geometry,live=b.previous.previous.live.bound.geometry,model=b.previous.previous.live.source.selectedHouse.model,front=model.gardenFailureBypass.frontApproach,west=model.gardenFailureBypass
 let s=panel(24,100,1552,1240,'04 Entire onward route — actual source endpoints and missing joints')
 const m=map(55,1280,-2850,-11700,.038)
 s+=R(m,g.house,'house')+walls(m,g.retainedWalls)+R(m,model.court,'escape')+R(m,west.usableGarden.plan,'escape')
 for(const q of west.groundPathEnvelope)s+=R(m,q,'escape')
 for(const q of g.retainedWalkway.outerBands)s+=R(m,q,'escape')
 for(const q of g.retainedWalkway.postEnvelopeRectangles)s+=R(m,q,'wall')
 for(const q of g.retainedRwt)s+=R(m,q,'water')
 for(const q of [west.receivingN.plan,west.receivingN.requiredSpillContinuation])s+=R(m,q,'water')
 for(const q of [...front.ramps,...front.landings])s+=R(m,q.plan,'escape')
 s+=R(m,live.pavilionBody,'wet')+R(m,live.pavilionWorking,'obstacle')+R(m,g.retainedWetBay,'wet')+R(m,g.wetCell,'wet')+R(m,g.dryStation,'dry')+R(m,g.dryHost,'dry')
 for(const f of front.ramps)s+=clash(m,f.plan,g.dryStation)+clash(m,f.plan,g.dryHost)
 s+=clash(m,g.wetCell,live.pavilionWorking)
 s+=route(m,r.wet.actor.actorFullPath,'fail')+route(m,[g.retainedWalkway.centres[0],front.route[0]],'fail')+route(m,front.route,'walk',false)+route(m,[...west.bypass].reverse(),'walk',true)
 s+=route(m,r.dry.routeToFoot.points,'fail')+route(m,r.dry.hostEscape.points,'fail')
 s+=tag(m,[18775,-3550],'A')+tag(m,g.retainedWalkway.centres[0],'B')+tag(m,front.route[0],'C')+tag(m,front.foot,'D')+tag(m,west.bypass[0],'E')
 s+=P(m,[-2300,16500],'PROTECTED GARDEN')+P(m,[800,11500],'12 m HOUSE')+P(m,[14000,1200],'PAVILION')+P(m,[15000,-4200],'CELL')+P(m,[1050,-3400],'STATION')+P(m,[1050,-5980],'BOARD/PV')
 s+=D(m,[0,-11500],[5000,-11500],'5000',[0,18])
 s+=notes(1000,180,['Continuous escape is not proved','A  East actor exit to canopy.','B  Source canopy end [6000,−1500].','C  Front threshold [6000,0,0].','D  Folded ramp foot [1500,−600,−1800].','E  Garden end [1000,13500,−1800].'],34)
 s+=notes(1000,454,['Actual source route','B→C: no qualified canopy/grade joint.','C→D: source folded ramp / landings.','D→E: retained west bypass.','Green: source reservations.','Source ramp level at B is −15; no datum.'],33)
 s+=notes(1000,700,['Dry station defeats onward route','Station/ramp overlap 6.493 m².','Host/ramp overlap 5.321 m².','Host approach also strikes flights.','Four canopy posts strike ramp guards.'],33)
 s+=notes(1000,920,['Wet egress is conditional','Crossing to canopy is a pedestrian','connection only, not utility carrier.','Retained north receiver is wet territory.','Separate gauge transfer and drainage','are not established.'],32)
 s+=notes(1000,1180,['Key','Green: retained route.','Red dashes: held transfers.','Red fills: source conflicts.'],29)
 return shell(1600,1410,'Whole protected escape · G115','From cell and dry station to source threshold, ramp foot and garden endpoint; no invented site connection.',s)
}
function wetInterfaces(r,b){
 const i=r.interfaces,h=i.compactHouse,c=i.wetConnection,g=b.geometry,w=r.wet
 let s=panel(24,100,752,750,'05 Compact house-side takeoff — XY')+panel(800,100,776,750,'06 Independent bay-to-cell connector — XY')
 const m=map(75,700,9270,3560,.209)
 const scope=[9270,3560,2500,2400]
 s+=R(m,[9397,3797,2173.5,1983.5],'house')+walls(m,g.retainedWalls,scope)
 s+=R(m,r.g114Fit.riser,'obstacle')+R(m,r.g114Fit.emitter,'obstacle')
 for(const row of h.rows){
  s+=R(m,plan(row.initial),'gauge')
  for(const p of row.branchTargets)s+=route(m,p.points,'fail',false)
  s+=route(m,[row.finalStraightAfterArch.slice(0,3),row.finalStraightAfterArch.slice(3)],'cold',false)
 }
 const cold=g.retainedCold.filter(p=>p[1]>=3560);s+=route(m,cold,'cold',false)
 s+=P(m,[9420,5360],'RETAINED RISER')+P(m,[10020,4270],'FOUR STACKED CAPSULES')+P(m,[9450,3860],'EMITTER')
 s+=D(m,[10740,3797],[10740,4050],'253',[45,0])+D(m,[9500,3610],[10500,3610],'1000',[0,21])
 s+=notes(48,748,['No native compact independent renewal','253 straight vs 420 connector budget (−167).','Native riser-face span 239 vs 420 (−181).'],31)
 const n=map(835,708,11950,-4870,.114)
 s+=R(n,g.retainedWetBay,'wet')+R(n,g.wetCell,'wall')+R(n,w.room,'house')+R(n,w.rack,'dry')+R(n,w.rackSouthAisle,'escape')
 s+=R(n,c.critical.bayEscape,'escape')+R(n,w.gaugeFieldOutside,'outline')+R(n,w.gaugeFieldInside,'outline')
 for(const q of c.routeFamilies[0].routes)s+=route(n,q.vertices,'cut',false)
 for(const [k,q] of c.routeFamilies[1].routes.entries())s+=route(n,q.vertices,'duty'+(k%4),false)
 for(const q of c.jointMap){s+=tag(n,q.west,'W')+tag(n,q.east,'E')}
 s+=P(n,[12180,-4500],'RETAINED BAY')+P(n,[14800,-4480],'CELL')+P(n,[12780,-2080],'4 DUTIES')+P(n,[16580,-950],'N RECEIVER')
 s+=D(n,[14582,-4780],[14617,-4780],'35',[0,21])+D(n,[12000,-4860],[13000,-4860],'1000',[0,19])
 s+=notes(824,748,['Both connection families rejected','Grey: direct tail diagnostics, cross escape.','High return: hot / return / heat flow / return.'],31)
 s+=panel(24,870,1552,430,'07 Cross-bay X/Z projection — complete high family, no support assumed')
 const j=map(60,1232,12050,0,.099)
 s+=R(j,[c.critical.bayEscape[0],0,c.critical.bayEscape[2],2300],'actor')+R(j,[w.cell[0],0,w.room[0]-w.cell[0],3170],'wall')
 for(const [k,q] of c.routeFamilies[1].routes.entries())s+=route(j,q.vertices.map(p=>[p[0],p[2]]),'duty'+(k%4),false)
 s+=P(j,[c.critical.bayEscape[0]-480,620],'OLD ESCAPE')+L(j.p([c.critical.bayEscape[0]-30,690]),j.p([c.critical.bayEscape[0]+200,690]))+P(j,[15350,2050],'CELL WALL / TAILS')+L(j.p([15300,2050]),j.p([14800,2050]))
 s+=notes(850,950,['No rated support, capture, drain or frost solution','High return clears old aisle but sibling clashes persist.','Local link turn envelope 167.054 vs 70 (−97.054).','West tail exposed 50; needed 167.054 for trial turn.','65 L/min = 20+45 simultaneous design check only.','Gauge at Z15 leaves zero guaranteed upstand.','Red / ochre / blue / teal: four duty axes.'],30)
 return shell(1600,1370,'Four wet duties and compact house-side branches · G115','Moving the rack outside does not remove the native branch, independent supporting or safe drain obligations.',s)
}
export function drawDetachedCore(r,b){
 return {'wet-detached-overview.svg':sourcePlan(r,b),'wet-detached-stages.svg':wetStages(r,b),'wet-detached-escape.svg':fullEscape(r,b),'wet-detached-interfaces.svg':wetInterfaces(r,b)}
}
