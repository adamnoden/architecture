// Draw the joined receipt, never a separately authored geometry.
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;')
const colors=['#b8443c','#aa7649','#1d779b','#36538d']
const t=(x,y,v,cl='small',extra='')=>`<text x="${x}" y="${y}" class="${cl}" ${extra}>${esc(v)}</text>`
const line=(x1,y1,x2,y2,cl='dim')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cl}"/>`
function panel(x,y,s,x0,y0){
  const X=a=>x+(a-x0)*s,Y=b=>y-(b-y0)*s
  return {X,Y,rect:([a,b,w,h],cl)=>`<rect x="${X(a)}" y="${Y(b+h)}" width="${w*s}" height="${h*s}" class="${cl}"/>`,
    route:(pts,c,sw=2.5,d='')=>`<polyline points="${pts.map(p=>`${X(p[0])},${Y(p[1])}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round" stroke-dasharray="${d}"/>`,
    dot:([a,b],r,c)=>`<circle cx="${X(a)}" cy="${Y(b)}" r="${r*s}" fill="white" stroke="${c}" stroke-width="1.4"/>`,
    label:([a,b],v,dx=0,dy=0,cl='small')=>t(X(a)+dx,Y(b)+dy,v,cl),
    h:(a,b,c,v)=>line(X(a),Y(c),X(b),Y(c))+line(X(a),Y(c)-4,X(a),Y(c)+4)+line(X(b),Y(c)-4,X(b),Y(c)+4)+t((X(a)+X(b))/2,Y(c)-6,v,'dimtxt','text-anchor="middle"'),
    v:(a,b,c,v)=>line(X(c),Y(a),X(c),Y(b))+line(X(c)-4,Y(a),X(c)+4,Y(a))+line(X(c)-4,Y(b),X(c)+4,Y(b))+t(X(c)-7,(Y(a)+Y(b))/2,v,'dimtxt',`transform="rotate(-90 ${X(c)-7} ${(Y(a)+Y(b))/2})" text-anchor="middle"`)
  }
}
const start=(w,h,title,sub)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>text{font:12px Arial,sans-serif;fill:#273236}.title{font:30px Georgia,serif}.head{font:bold 17px Arial,sans-serif}.sub{font:14px Arial,sans-serif;fill:#536365}.dimtxt{font:11px Arial,sans-serif;paint-order:stroke;stroke:white;stroke-width:3px}.ob{fill:#e8e4d9;stroke:#8a8173;stroke-dasharray:4 3}.house{fill:#f6f5f0;stroke:#626967;stroke-width:1.5}.wet{fill:#c4dbe8;stroke:#1d779b;fill-opacity:.62}.rest{fill:#e2e9d6;stroke:#687b52}.walk{fill:#d9e9dc;stroke:#618565;fill-opacity:.65}.dry{fill:#f4e3cd;stroke:#aa7649}.hold{fill:#f1d4cc;stroke:#b8443c;stroke-dasharray:5 3}.pavilion{fill:#d9e1dc;stroke:#4a6854;stroke-width:1.5}.dim{stroke:#59676b;stroke-width:1;fill:none}.rule{stroke:#b9c1bc;fill:none}.sweep{fill:#dce9f0;fill-opacity:.38;stroke:#55809b;stroke-dasharray:4 3}.foot{fill:#494b45;stroke:#343a35}</style><rect width="${w}" height="${h}" fill="white"/>${t(40,43,title,'title')}${t(40,69,sub,'sub')}`
const h=(x,y,v)=>t(x,y,v,'head')
const pb=b=>[b[0],b[1],b[3],b[4]]
const close='</svg>\n'
export function drawWetTerminal(r){
  const {source:s,previous:p,fan:f,renewal:n,aperture:a,renewalInput:ni}=r
  const full=panel(45,752,.034,0,-6500),local=panel(790,748,.097,11800,500)
  const axis=ni.wetPath.at(-2)[0]
  let o=start(1600,1040,'Wet-service pavilion | independent route','Reference comparison · local house FFL and millimetres · products, foundations, depth and receiving held')
  o+=h(40,103,'01  Whole arrangement')+h(750,103,'02  Retained crossings and north terminal')
  o+=full.rect([0,0,s.geometry.shell,s.geometry.shell],'house')+full.label([620,10500],'12 000 × 12 000 house')
  for(const b of Object.values(s.protectedPlan))o+=full.rect(b,'ob')
  o+=full.rect(s.foulStack,'hold')+full.rect(p.case.pavilion.body,'pavilion')+full.rect(p.wetSettings.cargo,'rest')
  for(const b of p.access.walkway.outerBands)o+=full.rect(b,'walk')
  for(const b of p.utilities.dry.runs)o+=full.rect(b.envelope,'dry')
  o+=full.route(ni.wetPath,'#1d779b',3)+full.rect(n.renewal.restField,'rest')+full.rect(ni.turn,'wet')
  o+=full.route(n.crossing.southTurn.feeder,'#1d779b',3)+full.route(n.crossing.southTurn.arcPlan,'#1d779b',3)
  o+=full.label([14500,2100],'Pavilion',2,-7)+full.label([14500,-1800],'1800 work strip',0,13)
  o+=full.label([9950,-4200],'First rest',-15,0)+full.label([4650,-6500],'Separate dry route',-23,17)
  o+=full.label([6550,-5500],'Covered pedestrian only',0,-5)
  o+=full.label([15000,4200],'Heat pump reserve',0,0)+full.label([12000,6000],'North terminal',-106,-9)
  o+=full.v(700,ni.wetPath.at(-1)[1],11300,`${n.crossing.length} longitudinal spool`)
  o+=full.label([6500,9000],'N ↑',0,0,'head')+line(720,95,720,970,'rule')
  o+=local.rect([11800,500,200,6000],'house')
  o+=local.rect(s.protectedPlan.dock,'ob')+local.rect(s.protectedPlan.utilityStage,'ob')+
    local.rect([s.protectedPlan.eastReceiver[0],s.protectedPlan.eastReceiver[1],s.protectedPlan.eastReceiver[2],400],'ob')+
    local.rect([13000,2500,1900,4000],'ob')
  o+=local.rect(s.foulStack,'hold')+local.rect(n.crossing.galleryPlan,'wet')
  for(const b of s.geometry.stageFeetPlan)o+=local.rect(b,'foot')
  o+=local.route(ni.wetPath,'#1d779b',3,'7 3')+local.rect(ni.turn,'wet')
  o+=local.route(n.crossing.southTurn.feeder,'#1d779b',2)+local.route(n.crossing.southTurn.arcPlan,'#1d779b',2)
  for(const [i,route] of f.exterior.routes.entries())o+=local.route(route.pointsMm,colors[i%4],2.8)
  for(const [i,route] of f.lower.routes.entries())o+=local.route(route.pointsMm,colors[i%4],2,'5 4')
  for(const [i,port] of a.current.projection.entries())o+=local.dot([12000,port.y],55,colors[i])
  o+=local.label([12250,1450],'Utility stage',-52,0)+local.label([12130,3400],'Retained dock',5,14)
  o+=local.label([12000,5475],'Foul stack',-12,14)+local.label([12500,6100],'D2 territory',12,-12)
  o+=local.label([13000,5100],'Heat pump (partial)',8,0)+local.label([axis,2000],`X${axis}`,-5,0,'dimtxt')
  o+=local.h(12250,12950,1080,'700 stage')+local.h(12090,13000,6070,'910 weather / HP')
  o+=local.label([12090,4335],'Four Ø110 sleeves',-70,0,'dimtxt')
  o+=`<circle cx="${local.X(12650)}" cy="${local.Y(5750)}" r="${300*.097}" fill="none" stroke="#b8443c" stroke-dasharray="4 3" stroke-width="1.4"/>`
  o+=local.label([12650,5750],'Old R300 stance fails',36,-8,'dimtxt')
  o+=h(1140,127,'03  Internal cutover (rejected)')
  const inP=panel(1150,450,.14,9400,3700)
  o+=inP.rect(s.retained.plant.riserGross,'hold')+inP.rect(pb(f.interior.preElbowBox),'ob')
  for(const [i,route] of f.interior.routes.entries())o+=inP.route(route.pointsMm,colors[i],2.3,'5 3')
  o+=inP.route(s.geometry.retainedTrunk.selected3DProfile.slice(0,3),'#496b79',5)
  o+=inP.label([9800,5000],'Native start',-8,-25)+inP.label([10350,5000],'Elbow / not a port',-10,28,'dimtxt')
  o+=inP.label([9400,4700],'Retained riser',0,16)+inP.h(9800,10350,5270,'550 cover')
  o+=t(1140,476,`Cold overlap ${f.interior.minimumColdPresegmentReserveMm.toFixed(1)} mm`)
  o+=t(1140,496,'Existing cover and riser remain; no cutover permission.')
  o+=h(1140,530,'04  South elbow withdrawal')
  const sb=n.crossing.southTurn,sp=panel(1160,728,.30,12150,350)
  o+=sp.rect(ni.turn,'wet')+sp.rect(sb.installedPlan,'sweep')+sp.rect(sb.southShiftPlan,'sweep')+sp.rect(sb.liftPlan,'rest')
  o+=sp.route(sb.arcPlan,'#1d779b',2.6)+sp.route(sb.moduleCentreline,'#1d779b',2)
  o+=sp.h(ni.turn[0],ni.turn[0]+ni.turn[2],360,`${ni.turn[2]} chamber`)
  o+=sp.label([ni.turn[0],ni.turn[1]+ni.turn[3]],'Lift bay',5,18)+sp.label([12650,700],'Spool',5,-9)
  o+=t(1140,752,'Part, shift south 75, west 330, then lift. Actual fit held.')
  o+=t(750,790,'Solid axes: exterior fan-down · dashed: subgrade/fan-up reservation','sub')
  o+=t(750,814,'Dark feet: retained frame. Unknown foundation volumes not cleared.','sub')
  o+=h(40,800,'Retained source and isolation')
  o+=t(40,825,'65 L/min simultaneous design check: 20 Utility + 45 Plant family.')
  o+=t(40,846,'Direct house Utility/cold entry and indoor isolation retained; pavilion cut separate.')
  o+=t(40,867,'Four duties: domestic hot and return, secondary heating flow and return.')
  o+=t(40,888,'No service carried by covered walkway.')
  o+=h(750,855,'Disposition')
  o+=t(750,879,'North operation, final fitted joints, independent supports and site remain held.')
  o+=t(750,900,'A route silhouette, a clear sleeve or a dry plan is not a commissioned system.')
  for(const [i,label] of ['DHW hot','DHW return','Heating flow','Heating return'].entries()){
    const x=750+i*185;o+=`<line x1="${x}" y1="930" x2="${x+26}" y2="930" stroke="${colors[i]}" stroke-width="3"/>`+t(x+32,934,label)
  }
  o+=t(40,997,'Comparative pre-site drawing only. No physical, structural, hydraulic or site acceptance.','sub')
  return o+close
}
export function drawWetTerminalDetails(r){
  const {source:s,fan:f,renewal:n,utilityRemoval:u,aperture:a,renewalInput:ni}=r
  let o=start(1600,1040,'Wet terminal | sections and retained removal','House FFL except gallery local datum · finite reservations; no installation or structural acceptance')
  o+=h(40,105,'01  Entry elevation · looking west')
  const p=panel(84,500,.145,3800,0)
  o+=p.rect([3900,0,1400,2550],'house')+p.rect([3900,0,1400,s.geometry.requiredDoorHeight],'sweep')+p.rect([3900,2300,1400,f.frame.headerDepthMm],'hold')
  for(const [i,q] of a.current.projection.entries())o+=p.dot([q.y,f.frame.portZMm],q.sleeveDiameter/2,colors[i])
  o+=p.h(3900,5300,-140,'1400 rough')+p.v(0,s.geometry.requiredDoorHeight,3800,'2300 clear head requirement')
  o+=p.label([5300,2300],'Z2300',7,4)+p.label([5300,2550],'Z2550 spring',7,-4)
  o+=p.label([5300,f.frame.portZMm],`Z${f.frame.portZMm} axis`,7,6)
  o+=t(42,552,'Four Ø110 · Y4335 / 4495 / 4705 / 4865')
  o+=t(42,572,'Raw 1400 → 1200 gives +370 → +270 sleeve edge margin.')
  o+=t(42,592,'600 edit → −30: native projection withdrawn.')
  o+=h(510,105,'02  Exterior fan-down · unfolded Y/Z')
  const q=panel(542,522,.107,4200,0)
  for(const [i,route] of f.exterior.routes.entries())o+=q.route(route.pointsMm.map(v=>[v[1],v[2]]),colors[i%4],3)
  o+=q.h(4335,4865,2050,'four entry axes')+q.label([4250,2300],'Z2300',0,3)
  o+=h(510,331,'Straight-cutover alternative (local only)')
  const co=r.cutover,ca=co.chamber,cv=panel(532,519,.35,10160,4350)
  o+=cv.rect(pb(ca),'ob')
  for(const [i,route] of co.routes.entries())o+=cv.route(route.pointsMm,colors[[2,3,0,1][i]],2)
  const section=s.material.pipeInsulation,coldPart=section.sectionCentres.find(v=>v.id==='cold'),coldX=co.sourceStraight[0][0]-s.geometry.retainedTrunk.ordinaryBand[0]/2+coldPart.xy[0]
  o+=cv.route([[coldX,ca[1]],[coldX,ca[1]+ca[4]]],'#66865f',2,'5 3')
  o+=cv.h(ca[0],ca[0]+ca[3],4370,`${ca[3]} wide`)+cv.v(ca[1],ca[1]+ca[4],10170,`${ca[4]} long`)
  o+=t(700,372,`Cold minimum +${co.minimumColdReserveMm.toFixed(2)} mm`)
  o+=t(700,395,`Stub separation +${co.minimumPairReserveMm.toFixed(2)} mm`)
  o+=t(700,418,`Platform point-reach rise ≥${Math.ceil(co.access.platformLowerBoundMm)} mm`)
  o+=t(700,441,'Existing cold stays in place.')
  o+=t(700,464,'No exterior connection or actual manifold.')
  o+=t(510,552,'Unfolded projection: apparent crossings require separate X lanes.')
  o+=t(510,572,'Fitted elbows, clamp/tool sweeps, thermal transitions and reactions held.')
  o+=h(1010,105,'03  Utility removal · complete package')
  const v=panel(1040,477,.23,10000,650)
  o+=v.rect(pb(u.stand),'rest')
  for(const [i,c] of u.stages.entries())o+=v.rect(pb(c.box),i===0?'hold':'sweep')
  o+=v.rect(pb(u.package),'wet')
  for(const b of s.retained.boxes.filter(x=>x.id.includes('fan-pod')||x.id.includes('hot-H0')))o+=v.rect(pb(b.boxMm),'ob')
  o+='<defs><clipPath id="utility-clip"><rect x="1010" y="125" width="550" height="365"/></clipPath></defs><g clip-path="url(#utility-clip)">'
  for(const r of s.retained.paths)o+=v.route(r.pointsMm,r.id.includes('hot')?'#b8443c':'#7d8180',1.6)
  o+='</g>'
  o+=v.label([11225,1040],'0',3,-6,'head')+v.label([11225,1840],'1',8,8,'head')+v.label([10825,2050],'2',4,-8,'head')+v.label([10505,1800],'3',-3,3,'head')
  o+=v.h(u.package[0],u.package[0]+u.package[3],670,'620 fitted')
  o+=t(1010,510,'0  Initial lift 385 · 1 North 760 · 2 West 720')
  o+=t(1010,530,'3  Lower 585 onto the separate 690 × 670 rest.')
  o+=t(1010,550,'Complete 620 × 610 × 700, not bare top.')
  o+=t(1010,570,'Load, initial support and actual product held.')
  o+=line(40,620,1560,620,'rule')+h(40,652,'04  Grade-separated gallery · cross-section')
  const g=ni.gallery,axis=ni.wetPath.at(-2)[0],w=g.clearWidth,sh=g.shellEach,set=g.settingEach,outer=w+2*(sh+set),ht=g.clearHeight
  const z0=n.crossing.section.galleryFloorRelativeZ,z1=z0+ht
  const ss=panel(208,957,.23,axis-outer/2,z0-50)
  o+=ss.rect([axis-outer/2,z0-sh-set,outer,ht+2*(sh+set)],'ob')+ss.rect([axis-w/2,z0,w,ht],'sweep')
  for(let i=0;i<4;i++){
    const row=z0+g.firstSeat+i*g.rowPitch
    o+=ss.rect([axis-g.channelClearWidth/2,row,g.channelClearWidth,g.rowHeight],'sweep')+
      ss.dot([axis,(i-1.5)*g.rowPitch],ni.carrier.bodyOD/2,colors[[2,0,1,3][i]])+ss.label([axis+outer/2,(i-1.5)*g.rowPitch],['Flow','Hot','Return','Heat return'][i],7,4,'dimtxt')
  }
  o+=ss.h(axis-outer/2,axis+outer/2,z0-60,`${outer} set envelope`)+ss.v(z0,z1,axis-outer/2-35,`${ht} clear`)
  o+=t(420,700,`X${axis} centre · four vertically stacked independently captured legs`)
  o+=t(420,724,`${w} clear width · ${g.rowPitch} row pitch · ${ni.carrier.bodyOD} jacket OD comparison`)
  o+=t(420,748,'Section is relative; absolute Z and crossed foundations are not known.')
  o+=t(420,772,'Cover and supports may not rest on dock, stage or pedestrian canopy.')
  o+=t(420,798,'Positive capture and continuous bearing tests are bounded by declared parts.')
  const c=ni.carrier,cp=panel(460,956,.65,-125,0)
  o+=h(420,831,'Captured shoe · nominal section')
  o+=cp.rect([-c.flangeOuter,0,2*c.flangeOuter,c.flangeThickness],'wet')
  o+=cp.dot([0,c.bodyCentreZ],c.bodyOD/2,'#1d779b')
  for(const sign of [-1,1]){
    const lower=sign<0?-c.shelfOuter:c.shelfInner,upper=sign<0?-c.lipOuter:c.lipInner
    o+=cp.rect([lower,-10,c.shelfOuter-c.shelfInner,10],'foot')+
      cp.rect([upper,c.lipUnderside,c.lipOuter-c.lipInner,c.lipThickness],'foot')
  }
  o+=cp.h(-c.flangeOuter,c.flangeOuter,-22,`${c.width} shoe`)
  o+=t(650,856,`Lower / upper engagement ${n.capture.lowerEngagement} / ${n.capture.upperEngagement} mm`)
  o+=t(650,880,`Minimum vertical play ${n.capture.minimumVerticalPlay} mm`)
  o+=t(650,904,'Independent axial drive and rated rails required.')
  o+=h(1010,652,'05  Explicit failure conditions')
  o+=t(1010,684,'Old mast conflicts with retained foul stack.')
  o+=t(1010,708,'Old X12800 route conflicts with actual stage feet.')
  o+=t(1010,732,'Source pressure, receiving and drainage levels unverified.')
  o+=t(1010,756,'Blocked receiving, common outlet, support loss, joint or')
  o+=t(1010,775,'access failure cannot produce physical acceptance.')
  o+=t(40,1010,'Analytical reservations only. Read signed gaps and rejected controls in the joined JSON receipt.','sub')
  return o+close
}
