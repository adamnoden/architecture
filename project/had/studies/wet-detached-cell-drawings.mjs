// G115 local, dimensioned presentation. No new geometric authority, hardware or site fact.
const esc=q=>String(q).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const T=(x,y,v,c='body',extra='')=>`<text x="${x}" y="${y}" class="${c}" ${extra}>${esc(v)}</text>`
const line=(a,b,c='dim',extra='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${c}" ${extra}/>`
const M=(x,y,x0,y0,k)=>({k,p:([u,v])=>[x+(u-x0)*k,y-(v-y0)*k]})
const P=(m,q,s,c='label',extra='')=>T(...m.p(q),s,c,extra)
const R=(m,[x,y,w,h],c)=>{const p=m.p([x,y+h]);return `<rect x="${p[0]}" y="${p[1]}" width="${w*m.k}" height="${h*m.k}" class="${c}"/>`}
const poly=(m,points,c)=>`<polygon points="${points.map(m.p).map(q=>q.join(',')).join(' ')}" class="${c}"/>`
const route=(m,pts,c='route',arrow=false)=>`<polyline points="${pts.map(m.p).map(q=>q.join(',')).join(' ')}" class="${c}" ${arrow?'marker-end="url(#'+(c==='walk'?'greenArrow':'arrow')+')"':''}/>`
const center=q=>[q[0]+q[2]/2,q[1]+q[3]/2]
const inter=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]),Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])]
const clash=(m,a,b,c='clash')=>{const q=inter(a,b);return q[2]>0&&q[3]>0?R(m,q,c):''}
const D=(m,a,b,v,o=[0,-9])=>{const p=m.p(a),q=m.p(b),dv=[q[0]-p[0],q[1]-p[1]],h=Math.hypot(...dv),n=[-dv[1]/h*5,dv[0]/h*5];return line(p,q)+[p,q].map(v=>line([v[0]-n[0],v[1]-n[1]],[v[0]+n[0],v[1]+n[1]])).join('')+T((p[0]+q[0])/2+o[0],(p[1]+q[1])/2+o[1],v,'dimension','text-anchor="middle"')}
const mark=(m,p,label,offset=[0,0])=>{const q=m.p(p),x=q[0]+offset[0],y=q[1]+offset[1];return (offset.some(Boolean)?line(q,[x,y]):'')+`<circle cx="${x}" cy="${y}" r="14" fill="white" stroke="#923e35" stroke-width="2"/>`+T(x,y+6,label,'tag','text-anchor="middle"')}
const panel=(x,y,w,h,title)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white" stroke="#aab6b9"/>`+T(x+20,y+35,title,'head')
const notes=(x,y,rows,step=31)=>rows.map((q,i)=>T(x,y+i*step,q,i===0?'reject':'body')).join('')
const style=`text{font-family:Arial,sans-serif;fill:#27363d}.title{font-size:34px;font-weight:bold}.subtitle{font-size:20px;fill:#52646c}.head{font-size:25px;font-weight:bold}.reject{font-size:22px;fill:#923e35;font-weight:bold}.body{font-size:21px}.label{font-size:19px;paint-order:stroke;stroke:white;stroke-width:4px;stroke-linejoin:round}.dimension{font-size:19px;font-weight:bold;paint-order:stroke;stroke:white;stroke-width:4px}.tag{font-size:18px;font-weight:bold}.footer{font-size:18px;fill:#586870}.masonry{fill:#e5ddd2;stroke:#887e6f;stroke-width:1.2}.ring{fill:#c5b399;stroke:#83705c;stroke-width:1.5}.void{fill:#fff;stroke:#9c9386;stroke-width:1.2}.frame{fill:#687780;stroke:#42535a;stroke-width:1.1}.headhold{fill:none;stroke:#923e35;stroke-width:2;stroke-dasharray:5 3}.datum{fill:none;stroke:#657980;stroke-width:1.8;stroke-dasharray:7 4}.wall{fill:#52646c;stroke:#394a54}.wet{fill:#dfc6a8;stroke:#986b47;stroke-width:1.5}.work{fill:#e7ddd0;stroke:#9b8772;stroke-width:1.4}.dry{fill:#d9cfeb;stroke:#7b6591;stroke-width:1.8}.actor{fill:#cfe6d4;stroke:#4e885f;stroke-width:1.7;stroke-dasharray:5 3}.gauge{fill:#efd5a5;stroke:#a57535;stroke-width:2}.ghost{fill:none;stroke:#a57535;stroke-width:2;stroke-dasharray:7 4}.outline{fill:none;stroke:#963f36;stroke-width:2;stroke-dasharray:7 4}.escape{fill:#d3e5d4;stroke:#62946a;stroke-width:1.5}.clash{fill:#cd5348;fill-opacity:.75;stroke:#923e35;stroke-width:2}.cargo{fill:#edcfc6;fill-opacity:.45;stroke:#9b584e;stroke-width:1.8;stroke-dasharray:6 3}.cargoActor{fill:#d2a6a1;fill-opacity:.3;stroke:#9b584e;stroke-width:1.5}.fail{fill:none;stroke:#923e35;stroke-width:3;stroke-linejoin:round;stroke-dasharray:8 4}.walk{fill:none;stroke:#47794e;stroke-width:3;stroke-linejoin:round;stroke-dasharray:7 3}.dim{stroke:#52646c;stroke-width:1.5}.corner{fill:#cd5348;stroke:#923e35;stroke-width:1.5}`
function shell(w,h,title,subtitle,s){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>${style}</style><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L6,3 L0,6 Z" fill="#923e35"/></marker><marker id="greenArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L6,3 L0,6 Z" fill="#47794e"/></marker></defs><rect width="${w}" height="${h}" fill="#f4f5f1"/>${T(30,45,title,'title')}${T(30,76,subtitle,'subtitle')}${s}${line([30,h-42],[w-30,h-42])}${T(30,h-14,'G115 · source-fed comparison · uniform scale within each geometric panel · mm','footer')}${T(w-30,h-14,'NOT FOR CONSTRUCTION','reject','text-anchor="end"')}</svg>\n`}
// Actual ring-family radial sector; not a structural model or lintel/arch adoption.
function archGeometry(q,c,spring=2550){
 const R=q.radiusMm,theta=Math.asin(q.rawWidthMm/2/R),centreZ=spring-(R-q.riseMm),arc=r=>Array.from({length:49},(_,i)=>{const a=-theta+2*theta*i/48;return[c+r*Math.sin(a),centreZ+r*Math.cos(a)]})
 const inner=arc(R),outer=arc(R+q.ringRadialMm)
 return {inner,outer,ring:[...inner,...outer.toReversed()],opening:[[c-q.rawWidthMm/2,0],...inner,[c+q.rawWidthMm/2,0]]}
}
function section(m,outer,q,raw,clear,head,roomEnds,mode){
 const c=(raw[0]+raw[1])/2,g=archGeometry(q,c),roof=3170,span=outer[1]-outer[0]
 let s=R(m,[outer[0],0,span,roof],'masonry')+poly(m,g.opening,'void')+poly(m,g.ring,'ring')
 for(const x of roomEnds)s+=route(m,[[x,0],[x,roof]],'datum')
 s+=R(m,[raw[0],0,clear[0]-raw[0],2550],'frame')+R(m,[clear[1],0,raw[1]-clear[1],2550],'frame')+R(m,[clear[0],head,clear[1]-clear[0],100],'frame')
 if(mode==='wide'){
  s+=R(m,[clear[0],0,700,2300],'actor')+R(m,[clear[0]+700,15,680,720],'gauge')
  s+=P(m,[clear[0]+350,1200],'ACTOR','label','text-anchor="middle"')+P(m,[clear[0]+1040,350],'GAUGE','label','text-anchor="middle"')
 }else if(mode==='gauge'){
  s+=R(m,[c-340,1933,680,720],'ghost')+R(m,[c-340,15,680,720],'gauge')
  s+=route(m,[[c,1875],[c,800]],'fail',true)+P(m,[c,2260],'HIGH REST','label','text-anchor="middle"')
  s+=P(m,[c,350],'LOW REST','label','text-anchor="middle"')
 }else{
  s+=R(m,[clear[0],0,700,2300],'actor')+P(m,[c,1160],'ACTOR','label','text-anchor="middle"')
  s+=R(m,[c-350,2300,700,25],'headhold')
 }
 s+=D(m,[outer[0],-120],[outer[1],-120],String(span),[0,19])+D(m,[roomEnds[0],-355],[roomEnds[1],-355],String(roomEnds[1]-roomEnds[0]),[0,19])
 s+=D(m,[clear[0],105],[clear[1],105],String(clear[1]-clear[0]),[0,-9])
 s+=P(m,[outer[0]+50,3030],'MASONRY / RING','label')
 return s
}
function portalSheet(r,b){
 const w=r.wet,p=w.portals,wide=[p.smallWide,p.wide],startX=24,pw=764,py=100,ph=644
 let s=''
 for(let i=0;i<2;i++){
  const x=startX+i*788,q=wide[i],outerWidth=i===0?b.geometry.wetTrialWidth:b.geometry.wetCell[2],centre=outerWidth/2,raw=[centre-q.rawWidthMm/2,centre+q.rawWidthMm/2],clear=[raw[0]+150,raw[1]-150],ends=[429.5,outerWidth-429.5],m=M(x+382,550,centre,0,.115)
  s+=panel(x,py,pw,ph,i===0?'A  Initial 2794 shell — wide arch':'B  3094 shell — same wide arch')
  s+=section(m,[0,outerWidth],q,raw,clear,2300,ends,'wide')
  const extent=[centre-q.outerSpanMm/2,centre+q.outerSpanMm/2]
  s+=D(m,[extent[0],3300],[extent[1],3300],q.outerSpanMm.toFixed(3)+' ring span')
  if(i===0){
   s+=mark(m,[extent[0],2698],'×',[-28,-2])+mark(m,[extent[1],2698],'×',[28,-2])
   s+=notes(x+20,640,[`Reject ${q.centredResidualMm.toFixed(3)} between clear corner faces.`,`Raw span ${q.rawWidthMm} = ${clear[1]-clear[0]} clear + two 150 budgets.`,'No separate independent actor / cargo portal.'],29)
  }else{
   s+=notes(x+20,640,[`Only geometric ring projection +${q.centredResidualMm.toFixed(3)}.`,`Two separate same-wall rings need ${p.sameWallPair.projectedPairRingWidthMm.toFixed(3)};`,`${q.clearWallSpanMm} clear gives ${p.sameWallPair.projectedPairRingResidualMm.toFixed(3)} before bearing.`],29)
  }
 }
 const pp=[p.northGauge,p.eastActor],yy=758
 for(let i=0;i<2;i++){
  const x=startX+i*788,q=pp[i],outer=i===0?[w.cell[0],w.cell[0]+w.cell[2]]:[w.cell[1],w.cell[1]+w.cell[3]],ends=i===0?[w.room[0],w.room[0]+w.room[2]]:[w.room[1],w.room[1]+w.room[3]],m=M(x+382,1210,(outer[0]+outer[1])/2,0,.115)
  s+=panel(x,yy,pw,644,i===0?'C  North gauge opening — X / Z':'D  East actor opening — Y / Z')
  s+=section(m,outer,q.arch,q.raw,q.clear,q.head,ends,i===0?'gauge':'actor')
  s+=D(m,[q.ringEnds[0],3300],[q.ringEnds[1],3300],q.arch.outerSpanMm.toFixed(3)+' ring span')
  s+=D(m,[outer[1]+130,0],[outer[1]+130,2300],'2300 head',[47,0])
  if(i===0){
   s+=notes(x+20,1300,[`Separate north opening, raw ${q.raw[1]-q.raw[0]} / clear ${q.clear[1]-q.clear[0]}.`,`Jambs ${q.rawJambResiduals.join(' / ')}; ring ends ${q.ringResiduals.map(a=>a.toFixed(0)).join(' / ')}.`,`Upper rest ${w.operations[2].portalAlignedAtReleaseHeight[2]+w.operations[2].portalAlignedAtReleaseHeight[5]} top; lower ≥${w.operations[2].portalAlignedAtReleaseHeight[2]+w.operations[2].portalAlignedAtReleaseHeight[5]+15-q.head} before exit.`,`Source ring crown reserve ${p.sourceRingToRoofMm}; support held.`],29)
  }else{
   s+=notes(x+20,1300,[`Separate east opening, raw ${q.raw[1]-q.raw[0]} / clear ${q.clear[1]-q.clear[0]}.`,`Jambs ${q.rawJambResiduals.join(' / ')}; near ring end only ${Math.min(...q.ringResiduals).toFixed(3)}.`,`${q.head} raw head; ${p.bodyAdverseHeadReserveMm} under added setting/target.`,`Source piers ${p.sourcePierWidths.join(' / ')}; not a capacity rule.`],29)
  }
 }
 return shell(1600,1475,'Wet cell portals: finite arch and opening comparisons','300 rise · 215 radial ring family · 429.5 wall budget · no qualified bearing, roof, frame or door',s)
}
function localSite(r,b){
 const w=r.wet,g=b.geometry,live=b.previous.previous.live.bound.geometry,bay=g.retainedWetBay,walk=g.retainedWalkway
 const c=w.cell,n=w.portals.northGauge,e=w.portals.eastActor
 let s=panel(24,100,1552,1330,'E  Local court, west link and independent east approach')
 const m=M(64,1325,11700,-6500,.124)
 const southCanopy=walk.outerBands[1],eastCanopy=walk.outerBands[2]
 // Draw source canopy and cargo reservations in actual coordinate frame.
 s+=R(m,[11700,southCanopy[1],southCanopy[0]+southCanopy[2]-11700,southCanopy[3]],'escape')+R(m,eastCanopy,'escape')
 for(const p of walk.postEnvelopeRectangles.filter(p=>p[0]>=11700))s+=R(m,p,'wall')
 s+=R(m,bay,'wet')+R(m,live.pavilionBody,'wet')+R(m,live.pavilionWorking,'work')
 s+=R(m,c,'wall')+R(m,w.room,'void')+R(m,w.rack,'dry')+R(m,w.rackSouthAisle,'escape')+R(m,w.eastStrip,'escape')
 s+=R(m,[n.clear[0],n.inner,n.clear[1]-n.clear[0],n.outer-n.inner],'void')+R(m,[e.inner,e.clear[0],e.outer-e.inner,e.clear[1]-e.clear[0]],'escape')
 const cargo=w.site.protectedPlans.filter(p=>/body-sweep|actor-sweep|waiting/.test(p.id))
 for(const p of cargo)s+=R(m,p.plan,p.id.includes('body-sweep')?'cargo':'cargoActor')
 s+=clash(m,c,live.pavilionWorking)
 for(const p of cargo.filter(p=>p.id.includes('actor-sweep')||p.id.includes('waiting')))s+=clash(m,c,p.plan)
 s+=R(m,w.gaugeFieldOutside,'gauge')
 const store=cargo.find(p=>p.id==='store/body-sweep')
 s+=clash(m,w.gaugeFieldOutside,store.plan)
 s+=route(m,[[16200,-2060],[16200,-1000]],'fail',true)
 const path=w.actor.personPath
 s+=route(m,path,'walk',true)+route(m,[[18775,-3550],[18775,-5500],[11700,-5500]],'walk',true)
 // Actual rejected west link, not an empty/qualified corridor.
 const west=w.site.westLink
 s+=route(m,west.comparisonPath.slice(2,4),'fail',true)+route(m,west.comparisonPath.slice(1,3),'fail',true)
 s+=R(m,[west.sourceEscapeX[0],bay[1]+35,west.sourceEscapeWidthMm,bay[3]-70],'outline')
 s+=P(m,[14800,1900],'PAVILION','dimension')+P(m,[15525,1260],'STORE','label','text-anchor="middle"')+P(m,[17100,1260],'BUFFER','label','text-anchor="middle"')+P(m,[14700,-350],'WORKING COURT','label')+P(m,[12300,-2400],'RETAINED BAY','dimension')+P(m,[15150,-4450],'CELL','dimension')+P(m,[15190,-3300],'RACK','label')+P(m,[12550,-6000],'PEDESTRIAN CANOPY','dimension')+P(m,[19100,-950],'N ↑','dimension')
 s+=mark(m,[16200,-1303],'1',[25,-24])+mark(m,[14700,-1650],'2',[-22,-25])+mark(m,[14600,-3900.5],'3',[-28,16])+mark(m,[16100,-4732.5],'4',[28,-14])+mark(m,[17711,-3550],'5',[-26,-28])
 s+=D(m,[c[0],-4940],[c[0]+c[2],-4940],String(c[2]),[0,21])+D(m,[c[0]+c[2]+160,c[1]],[c[0]+c[2]+160,c[1]+c[3]],String(c[3]),[42,0])
 s+=P(m,[18300,-5600],'← onward','label')+D(m,[12153,-6380],[13153,-6380],'1000',[0,19])
 // Notes are a decision panel not a second plan / unverified datum.
 s+=notes(1110,198,['North move fails retained use',`1  Rest ${w.gaugeFieldOutside[2]} × ${w.gaugeFieldOutside[3]}: store cargo`,`     overlap ${(w.site.rows.find(q=>q.id==='store/body-sweep').gaugeReceivingOverlapMm2/1e6).toFixed(6)} m².`,`2  Cell / work ${(w.site.cellNorthOverlapWorkingMm2/1e6).toFixed(3)} m².`,'     Actor sweeps also overlap.','     Waiting band obstructed.','     Dashed: cargo; pink: actor.'],31)
 s+=notes(1110,435,['West link fails',`3  Raw gap ${west.bayGapMm}; ${west.newEscapeWidthMm} needed.`,`     Bay escape ${west.sourceEscapeWidthMm}, short ${west.shortfallMm}.`,`     West arch corner ${west.actorDoorAtAisleCentre.southRingEndResidualMm.toFixed(3)}.`],31)
 s+=notes(1110,610,['No room to shift south',`4  Raw canopy gap only ${w.site.southGapToWalkwayOuterMm}.`,`     Shift ${w.site.minimumSouthShiftToEraseWorkingOverlapMm} clears work only;`,`     overlaps canopy ${w.site.minimumSouthShiftToEraseWorkingOverlapMm-w.site.southGapToWalkwayOuterMm}.`,`     Rest clear needs ${w.site.minimumSouthShiftToEraseWorkingOverlapMm+w.gaugeFieldOutside[3]} shift;`,`     canopy overlap ${w.site.minimumSouthShiftToEraseWorkingOverlapMm+w.gaugeFieldOutside[3]-w.site.southGapToWalkwayOuterMm}.`],31)
 s+=notes(1110,840,['East actor is not site escape',`5  Raw canopy gap ${w.site.eastGapToWalkwayOuterMm}.`,`     East Y${w.settings.actorPortalCentre} passes posts.`,'     Turn X18775/Y−5500;','     onward to source front ramp.','     Door, landing and grade held.'],31)
 s+=notes(1110,1080,['Small internal changes only',`Row spacing needs +${w.rowNeed.centreSpacingDeficitMm.toFixed(3)}.`,`Rack length needs +${w.rowNeed.extraRackLengthMm.toFixed(3)}.`,`West tail wall clash ${w.tailNeed.westTailSolidWallMinimumMm.toFixed(3)};`,`shift +${w.tailNeed.minimumAdditionalRackEastShiftOpposedSettingMm.toFixed(3)} (opposed setting).`,`All ${w.rackExpansionSensitivity.minima.length} corrected moves screen at ${Math.min(...w.rackExpansionSensitivity.minima.map(q=>q.geometricStageReserveMm))},`,'but court / receiving still fails.'],31)
 return shell(1600,1500,'Detached wet cell: court and approach conflict','Actual retained pavilion cargo, escape, bay and canopy reservations — local plan; no assumed site extent',s)
}
export function drawDetachedCell(r,b){
 return {'wet-detached-cell-portals.svg':portalSheet(r,b),'wet-detached-cell-site.svg':localSite(r,b)}
}
