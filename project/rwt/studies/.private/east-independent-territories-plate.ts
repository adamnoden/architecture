/** Source-bound plate: all geometry and cases regenerated through saved compiler. */
import { readFileSync, writeFileSync } from 'node:fs'
import { independentTerritoryDocument } from '../east-ground-territories-replay.js'
import { compileEngineeringDocument } from '../../../../compiler/reference-house/current-design/engineering-document.js'
// Pin one real saved document and replay three cases with only declared failure
// and shared-tail sensitivity changed; all invoke the real saved API.
const saved=await independentTerritoryDocument('none')
async function replay(failure:'none'|'low-blocked'|'shared-obstruction'){
  const doc=JSON.parse(JSON.stringify(saved))
  const w=doc.stages.eastGroundReceiving.containment.warning
  w.downstreamFailure=failure
  if(failure==='shared-obstruction') w.downstreamWaterZMm=-1739
  const result=await compileEngineeringDocument(doc)
  const nativeReceiving=result.engineering.eastGroundReceiving
  const warning=nativeReceiving?.warning
  if(!warning?.territoryComparison||!warning.territoryAccess||!nativeReceiving)throw Error('Missing saved territory replay')
  console.log('Replay '+failure+' '+warning.source.caseDigest.slice(0,12))
  return {...warning,nativeSchedule:nativeReceiving.schedule}
}
const normal=await replay('none'),blocked=await replay('low-blocked'),shared=await replay('shared-obstruction')
if(new Set([normal.source.sourceDigest,blocked.source.sourceDigest,shared.source.sourceDigest]).size!==1||
  new Set([normal.source.caseDigest,blocked.source.caseDigest,shared.source.caseDigest]).size!==3)throw Error('Mixed source or aliased case receipts')
const result=normal.territoryComparison!, access=normal.territoryAccess!
if(!result.local||!result.hydraulics||!result.survey||!normal.candidate||!access.geometry||!access.dry) throw Error('Missing finite replay')
if(shared.territoryComparison?.status!=='rejected'||!blocked.territoryComparison)throw Error('Missing fault replay')
const h=result.hydraulics,l=result.local,r=result.survey.requirements,c=normal.candidate
const g=access.geometry,b=g.bays,d=access.dry
const out:string[]=[]
const e=(v:unknown)=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const n=(v:number)=>Number(v.toFixed(3)),f=(v:number|null|undefined,k=1)=>v==null?'?':String(Number(v.toFixed(k))).replace('-','−')
const t=(x:number,y:number,v:unknown,k='note')=>out.push('<text x="'+n(x)+'" y="'+n(y)+'" class="'+k+'">'+e(v)+'</text>')
const line=(a:readonly number[],b:readonly number[],k='ink')=>out.push('<line x1="'+n(a[0])+'" y1="'+n(a[1])+'" x2="'+n(b[0])+'" y2="'+n(b[1])+'" class="'+k+'"/>')
const box=(x:number,y:number,w:number,ht:number,k:string)=>out.push('<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(ht)+'" class="'+k+'"/>')
const poly=(p:readonly (readonly number[])[],k:string,closed=true)=>out.push('<'+(closed?'polygon':'polyline')+' points="'+p.map(a=>n(a[0])+','+n(a[1])).join(' ')+'" class="'+k+'"/>')
const dim=(a:readonly number[],b:readonly number[],label:string,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2-7)=>{line(a,b,'dim');for(const q of [a,b])line([q[0]-4,q[1]+4],[q[0]+4,q[1]-4],'dim');t(x,y,label,'measure')}
out.push('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1770" viewBox="0 0 1600 1770" role="img" aria-label="East rainwater independent receiving territories">')
out.push('<metadata>'+e(JSON.stringify({normal:normal.source,lowBlocked:blocked.source,shared:shared.source,authority:'bounded comparison only'}))+'</metadata>')
out.push('<defs><marker id="blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#245e7e"/></marker><marker id="amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#ab5b21"/></marker></defs>')
out.push('<style>text{font-family:Arial,sans-serif;fill:#252b24}.title{font-family:Georgia,serif;font-size:34px}.subtitle{font-size:15px;fill:#525952}.head{font-size:21px;font-weight:bold}.label{font-size:15px;font-weight:bold}.note{font-size:14px}.small{font-size:12px;fill:#4d554d}.measure{font-size:12px;font-weight:bold;fill:#4d554d}.blueText{font-size:14px;font-weight:bold;fill:#245e7e}.amberText{font-size:14px;font-weight:bold;fill:#ab5b21}.redText{font-size:14px;font-weight:bold;fill:#9b3333}.ink{stroke:#343b34;stroke-width:1.8;fill:none}.dim{stroke:#626c62;stroke-width:1;fill:none}.grid{stroke:#dce1d8;stroke-width:1;fill:none;stroke-dasharray:3 5}.boundary{stroke:#706f68;stroke-width:1.2;fill:none;stroke-dasharray:7 5}.high{fill:#f4e4d1;stroke:#ab5b21;stroke-width:1.7}.low{fill:#deedf3;stroke:#245e7e;stroke-width:1.7}.wall{fill:#606860;stroke:#343b34;stroke-width:1}.deck{fill:#e4e8de;fill-opacity:.64;stroke:#5e685f;stroke-width:1.5;stroke-dasharray:5 3}.walk{fill:#d6dfd2;stroke:#5d6b5d;stroke-width:1.2}.hatch{fill:#faf7ee;stroke:#343b34;stroke-width:2;stroke-dasharray:4 2}.rest{fill:#f3e2ac;stroke:#7f6a2a;stroke-width:1.4}.highflow{fill:none;stroke:#ab5b21;stroke-width:3.2;marker-end:url(#amber)}.lowflow{fill:none;stroke:#245e7e;stroke-width:3.2;marker-end:url(#blue)}.highstage{fill:none;stroke:#ab5b21;stroke-width:2.1;stroke-dasharray:6 3}.lowstage{fill:none;stroke:#245e7e;stroke-width:2.1;stroke-dasharray:6 3}.failure{fill:none;stroke:#9b3333;stroke-width:2.5;stroke-dasharray:6 4}.level{fill:none;stroke:#3e7150;stroke-width:2.2}.rule{stroke:#7d8478;stroke-width:1}.faint{stroke:#999e94;fill:none;stroke-width:1;stroke-dasharray:5 3}.corridor{stroke:#a86c29;stroke-width:1.7;stroke-dasharray:6 4;fill:#e9cfa0;fill-opacity:.28}.drypath{stroke:#3b7952;stroke-width:3.2;stroke-dasharray:5 3;fill:none}.gaugepath{stroke:#a86c29;stroke-width:2.8;stroke-dasharray:6 4;fill:none}.gauge{stroke:#a86c29;stroke-width:1.6;fill:#f3dda8;fill-opacity:.75}.support{fill:#4d564c;stroke:#343b34;stroke-width:1}.guide{stroke:#a86c29;stroke-width:1.5;fill:none;stroke-dasharray:4 3}.fineLabel{font-size:12px;font-weight:bold;fill:#252b24}</style>')
out.push('<rect width="1600" height="1770" fill="#fffdf7"/>')
t(42,50,'East rainwater · two receiving territories','title')
t(43,80,'OVID’S HOUSE  /  RWT-FAILURE-REPLAY  /  BOUNDED LOCAL COMPARISON — SITE AND INSTALLATION HELD','subtitle')
line([42,100],[1558,100],'rule')
t(45,130,'01   Plan · normal and called emergency','head')
const px=(x:number)=>65+(x-14500)*.125,py=(y:number)=>157+(9700-y)*.125,P=([x,y]:readonly number[])=>[px(x),py(y)]
const pp=(p:readonly (readonly number[])[],k:string)=>poly(p.map(P),k)
const pr=(p:readonly number[],k:string)=>box(px(p[0]),py(p[1]+p[3]),p[2]*.125,p[3]*.125,k)
const pl=(a:readonly number[],b:readonly number[],k:string)=>line(P(a),P(b),k)
const pt=(x:number,y:number,v:unknown,k='small')=>t(px(x),py(y),v,k)
for(const x of [16000,17400,18900,20100,21300]){pl([x,5400],[x,9700],'grid');pt(x,9780,'X'+x)}
for(const y of [6000,7000,8000,9000]){pl([14500,y],[21900,y],'grid');pt(14500,y+90,'Y'+y)}
const hys=c.highLaneYMm,firstX=c.highProfileXZMm[0][0],lowStart=h.low.profileXZMm[0][0]
const ns=normal.nativeSchedule
if(ns.start!==firstX||ns.end!==lowStart)throw Error('Native apron does not join the comparison')
pr([ns.start,ns.high[0],ns.end-ns.start,ns.high[1]-ns.high[0]],'boundary')
pr([firstX,hys[0],c.channelPlanMm[0]-firstX,hys[1]-hys[0]],'high')
pr(c.channelPlanMm,'high');pr(c.chamberPlanMm,'high')
pr([firstX,c.ordinaryLanePlanMm[1],c.ordinaryLanePlanMm[0]+c.ordinaryLanePlanMm[2]-firstX,c.ordinaryLanePlanMm[3]],'low')
pr(h.low.breakBay.upstreamPlanMm,'hatch');pr(h.low.breakBay.catchPlanMm,'hatch')
for(const liner of [l.high,l.low]){pp(liner.outerPlanXYMm,'wall');pp(liner.clearPlanXYMm,liner.id==='high'?'high':'low');for(const wall of liner.sideWalls)pp(wall,'wall')}
pr(g.stairPlanMm,'walk');pr(g.deckPlanMm,'deck');pr(g.lowerLandingPlanMm,'walk');pr(g.bypassPlanMm,'walk')
for(const by of [b.high,b.low]){pr(by.hatchPlanMm,'hatch');pr(by.restPlanMm,'rest');pr(by.coverParkedPlanMm,'faint');const [x,y]=P(by.stanceXYZMm);out.push('<circle cx="'+x+'" cy="'+y+'" r="11" fill="#fffdf7" stroke="#343b34"/>')}
const hm=(hys[0]+hys[1])/2,lm=(l.low.startYMm[0]+l.low.startYMm[1])/2
poly([[firstX+400,hm],[17400,hm],[18900,hm],[l.high.startXMm,hm],[l.high.endXMm,(l.high.endYMm[0]+l.high.endYMm[1])/2]].map(P),'highflow',false)
poly([[firstX+400,lm],[lowStart,lm],[l.low.endXMm,lm]].map(P),'lowflow',false)
dim(P([l.high.startXMm-120,l.high.startYMm[1]]),P([l.high.startXMm-120,l.low.startYMm[0]]),f(l.mouthGapMm)+' clear',px(19100),py(7000))
dim(P([l.high.startXMm,5400]),P([l.high.endXMm,5400]),f(l.high.endXMm-l.high.startXMm)+' local apron',px(20100),py(5400)-8)
pt(14700,6800,'EMERGENCY CALLED','amberText');pt(14700,7795,'ORDINARY FULL DUTY','blueText')
pt(14950,7110,'Native high '+(ns.high[1]-ns.high[0])+' clear · restricted trial '+(hys[1]-hys[0]),'small')
pt(16700,7850,'low free break + inspection');pt(17400,9440,'dry descent');pt(19600,9450,'raised deck');pt(21100,9490,'bypass')
pt(20000,5660,'high diverges south');pl([l.high.endXMm,5400],[l.high.endXMm,9250],'boundary')
t(1015,176,'Two separate open liners','label')
t(1015,201,'X'+l.high.startXMm+'  high Y'+l.high.startYMm.join('–'),'amberText')
t(1015,224,'X'+l.low.startXMm+'  low Y'+l.low.startYMm.join('–'),'blueText')
t(1015,252,l.wallThicknessMm+' mm walls, distinct closed bases.','note')
t(1015,275,'Dry gap '+f(l.minimumDryGapMm)+' minimum; '+f(l.terminalGapMm-2*l.wallThicknessMm)+' at local end.','note')
t(1015,298,'High end Y'+l.high.endYMm.join('–')+'; low Y'+l.low.endYMm.join('–')+'.','note')
t(1015,326,'Beyond X'+l.high.endXMm+': no site outfall asserted.','label')
t(1015,350,'Survey independently the full receiving extent, actual','note')
t(1015,370,'terminals, surcharge domains and all flood connections.','note')
t(1015,400,'Deck: dry standing, hatches, cover parks, rests.','label')
t(1015,423,'Independent covered pavilion route is not a carrier.','note')
t(1015,453,'Shared receiver remains rejected','redText')
t(1015,476,'Shared tail Z'+f(shared.settings.downstreamWaterZMm)+'; high mouth reserve '+f(shared.downstream.rejectedSensitivity.highFreeDischargeReserveMm)+' mm.','redText')
t(1015,500,'A common trench or higher divider cannot fix this.','note')
t(1015,535,'Normal → low lane.  Blocked low → high lane.','label')
t(1015,558,'High standby blockage can be latent; inspect both.','note')
t(1015,581,'No credited discharge with both routes blocked.','note')
t(1015,610,'Site availability: '+result.siteAvailability?.high+' / '+result.siteAvailability?.low+'; see clearing plate.','redText')
line([42,704],[1558,704],'rule')
t(45,733,'02   Longitudinal wet sections · strict stages','head')
t(1055,732,'Levels in mm relative to ground FFL. Vertical scale exaggerated.','small')
type SectionInput={x0:number;x1:number;baseX:number;profile:readonly (readonly number[])[];liner:typeof l.high;stage:number|null;stage2?:number|null;mouthLower:number|null;mouthBound:number;finalBound:number;apronStage:number|null;apronTail:number|null;cls:string;label:string;sub:string}
function section(s:SectionInput){
 const top=790,bottom=1115,w=710,sx=(x:number)=>s.baseX+(x-s.x0)*w/(s.x1-s.x0),sy=(z:number)=>top+(-1500-z)*(bottom-top)/740
 const S=([x,z]:readonly number[])=>[sx(x),sy(z)]
 const sectionLine=(a:readonly number[],b:readonly number[],k:string)=>line(S(a),S(b),k)
 for(const z of [-1600,-1800,-2000,-2200]){sectionLine([s.x0,z],[s.x1,z],'grid');t(s.baseX+4,sy(z)-4,'Z'+f(z),'small')}
 for(const x of [...new Set(s.profile.map(p=>p[0]).concat(s.liner.endXMm))]){sectionLine([x,-1500],[x,-2240],'grid');t(sx(x)+(x===s.x1?-28:3),top-8,'X'+x,'small')}
 const wet=s.cls==='highstage'?'high':'low'
 const final=s.liner.floorProfileXZMm
 poly([...s.profile,...final].map(S),'ink',false)
 poly(s.liner.wallCrestProfileXZMm.map(S),'boundary',false)
 poly([...s.liner.floorProfileXZMm,...s.liner.baseBottomProfileXZMm.slice().reverse()].map(S),'wall')
 const mouthX=s.liner.startXMm,endX=s.liner.endXMm
 const mark=(x:number,z:number|null,length:number,cls:string)=>{if(z!==null)sectionLine([x-length,z],[x,z],cls)}
 const profileLast=s.profile.at(-1)!, localStart=final[0]
 for(const p of [s.profile[0],...s.profile.slice(1,-1),profileLast,localStart,final.at(-1)!]) {
  const [x,z]=S(p);out.push('<circle cx="'+x+'" cy="'+z+'" r="2.5" fill="#343b34"/>')
 }
 if(s.stage2!==undefined){mark(s.profile[1][0],s.stage,580,s.cls);mark(mouthX,s.stage2,550,s.cls)}else mark(mouthX,s.stage,700,s.cls)
 mark(mouthX,s.mouthBound,500,'failure');mark(mouthX,s.mouthLower,400,'boundary');mark(endX,s.apronStage,600,s.cls);mark(endX,s.finalBound,450,'failure')
 if(s.apronTail!==null)mark(endX,s.apronTail,280,s.cls)
 t(s.baseX,765,s.label,s.cls==='highstage'?'amberText':'blueText')
 t(s.baseX+245,765,s.sub,'small')
 t(s.baseX+12,1109,'Mouth: Z'+f(s.mouthLower,3)+' < stage < Z'+f(s.mouthBound)+'    |    Local end < Z'+f(s.finalBound),'label')
 t(s.baseX+12,1133,'Local stage Z'+f(s.apronStage)+'; declared final tail Z'+f(s.apronTail)+'; downstream survey held.','small')
 t(s.baseX+12,1152,'Local invert Z'+f(final[0][1])+' → '+f(final[1][1])+'; separate wall crests shown dashed.','small')
}
section({x0:h.high.profileXZMm[0][0],x1:l.high.endXMm,baseX:54,profile:h.high.profileXZMm,liner:l.high,stage:h.high.chamberStageZMm,
 mouthLower:r.highMouthStageLowerExclusiveZMm,mouthBound:r.highMouthStageUpperExclusiveZMm,finalBound:r.highFinalStageUpperExclusiveZMm,apronStage:h.highApron.chamberStageZMm,apronTail:h.highApron.terminalTailwaterZMm,cls:'highstage',label:'HIGH  ·  emergency',sub:'1:'+f(h.high.fallDenominator)+' floor / called stage Z'+f(h.high.chamberStageZMm)})
section({x0:h.low.profileXZMm[0][0],x1:l.low.endXMm,baseX:835,profile:h.low.profileXZMm,liner:l.low,stage:h.low.first.chamberStageZMm,stage2:h.low.second.chamberStageZMm,
 mouthLower:r.lowMouthStageLowerExclusiveZMm,mouthBound:r.lowMouthStageUpperExclusiveZMm,finalBound:r.lowFinalStageUpperExclusiveZMm,apronStage:h.lowApron.chamberStageZMm,apronTail:h.lowApron.terminalTailwaterZMm,cls:'lowstage',label:'LOW  ·  ordinary',sub:'free break Z'+f(h.low.breakBay.crestZMm)+' / '+f(h.low.breakBay.receivingBedZMm)})
line([42,1175],[1558,1175],'rule')
t(45,1203,'03   Dry approach section · access separate from wet receiving','head')
const dx=(x:number)=>65+(x-g.stairPlanMm[0])*.208,dz=(z:number)=>1230-z*.078,DP=([x,z]:readonly number[])=>[dx(x),dz(z)]
const stair: number[][]=[[g.stairPlanMm[0],g.stairStartZMm]]
let x=g.stairPlanMm[0],z=g.stairStartZMm
for(let i=0;i<g.stairRiserCount;i++){z-=g.stairRisesMm;stair.push([x,z]);if(i<g.stairRiserCount-1){x+=g.stairGoingMm;stair.push([x,z])}}
poly(stair.map(DP),'level',false)
line(DP([g.deckPlanMm[0],g.deckTopZMm]),DP([g.deckPlanMm[0]+g.deckPlanMm[2],g.deckTopZMm]),'level')
line(DP([g.deckPlanMm[0],g.deckBottomZMm]),DP([g.deckPlanMm[0]+g.deckPlanMm[2],g.deckBottomZMm]),'ink')
const flood=d.floodStageZMm,allow=d.allowanceMm
if(flood!==null){line(DP([g.stairPlanMm[0],flood]),DP([g.deckPlanMm[0]+g.deckPlanMm[2],flood]),'failure');t(80,dz(flood)+15,'Declared flood Z'+f(flood),'redText')}
if(flood!==null&&allow!==null){line(DP([g.deckPlanMm[0],flood+allow]),DP([g.deckPlanMm[0]+g.deckPlanMm[2],flood+allow]),'boundary');dim(DP([g.deckPlanMm[0]+1000,g.deckTopZMm]),DP([g.deckPlanMm[0]+1000,flood+allow]),'+'+f(d.reserveMm),dx(g.deckPlanMm[0]+1000)+10,dz(g.deckTopZMm)-8)}
t(dx(g.stairPlanMm[0]),1220,'Z'+f(g.stairStartZMm)+' · approach','small');t(dx(g.deckPlanMm[0]),dz(g.deckTopZMm)-10,'Z'+f(g.deckTopZMm)+' standing','label')
t(1100,1236,'Dry section is conditional','label')
t(1100,1260,'Flood allowance '+f(allow)+' mm → dry reserve '+f(d.reserveMm)+' mm.','note')
t(1100,1284,'Underside clearance to liner crest '+f(d.localLinerCrestHeadroomMm)+' mm.','note')
t(1100,1308,'No onward dry grade or bearing is assumed.','note')
t(1100,1332,'Wet/fault witness mark Z'+access.witness?.adverseMarkRangeZMm.map(v=>f(v)).join(' … '),'note')
t(1100,1356,'First harmful connected opening remains unbound.','note')
// Historical #1827 trial, explicitly not selected geometry.
const historicLandingZ=-1800,historicStart=20700,historicEnd=21900
line(DP([historicStart,historicLandingZ]),DP([historicEnd,historicLandingZ]),'failure')
t(dx(historicStart)-20,dz(historicLandingZ)+16,'Prior trial Z−1800','redText')
const nearHighTail=r.highMouthStageUpperExclusiveZMm-1
t(1100,1380,'Prior trial: Z'+f(nearHighTail)+' connected tail → '+f(nearHighTail-historicLandingZ)+' mm wet.','redText')
line([42,1410],[1558,1410],'rule')
t(45,1439,'04   Passive warning · finite eye-to-water section','head')
const eyes=g.eyeBoxXYZMm,target=g.targetBoxMm
const eyeX=eyes.reduce((v,p)=>v+p[0],0)/eyes.length,eyeZ=eyes.reduce((v,p)=>v+p[2],0)/eyes.length
const [targetX,,targetZ,,,targetDepth]=target
const ox=(x:number)=>65+(x-eyeX)*.335,oz=(z:number)=>1460+(1600-z)*.066,O=([x,z]:readonly number[])=>[ox(x),oz(z)]
const eyeXs=eyes.map(p=>p[0]),eyeZs=eyes.map(p=>p[2])
for(const ex of [Math.min(...eyeXs),Math.max(...eyeXs)])for(const ez of [Math.min(...eyeZs),Math.max(...eyeZs)])for(const tz of [targetZ,targetZ+targetDepth])line(O([ex,ez]),O([targetX,tz]),'highstage')
const opening=g.guardOpening,cover=g.coverOpening
const guardX=g.guardPlaneXMm
line(O([guardX,0]),O([guardX,opening.zRangeMm[0]]),'ink')
line(O([guardX,opening.zRangeMm[1]]),O([guardX,opening.zRangeMm[1]+180]),'ink')
box(ox(guardX-opening.thicknessMm/2),oz(opening.zRangeMm[1]),opening.thicknessMm*.335,(opening.zRangeMm[1]-opening.zRangeMm[0])*.066,'hatch')
const rim=c.chamberRimZMm
line(O([c.chamberPlanMm[0],rim]),O([cover.xRangeMm[0],rim]),'ink')
line(O([cover.xRangeMm[1],rim]),O([c.chamberPlanMm[0]+c.chamberPlanMm[2],rim]),'ink')
line(O([targetX,targetZ]),O([targetX,targetZ+targetDepth]),'level')
t(ox(eyeX),oz(eyeZ)-10,'eye box','small')
t(ox(guardX)+10,oz(opening.zRangeMm[1])-12,'guard aperture Z'+opening.zRangeMm.map(v=>f(v)).join('…'),'label')
t(ox(cover.xRangeMm[0])-170,oz(rim)-8,'finite cover sight opening','small')
t(ox(targetX)-105,oz(targetZ+targetDepth)+20,'wet/dry witness','label')
t(1090,1486,'Adverse sightline reserve','label')
t(1090,1510,'Guard '+f(access.sight?.guardReserveMm)+' mm; cover '+f(access.sight?.coverReserveMm)+' mm.','note')
t(1090,1534,'Geometry '+access.sight?.status+'.','note')
t(1090,1558,'Witness mark Z'+access.witness?.adverseMarkRangeZMm.map(v=>f(v)).join('…')+'.','note')
t(1090,1586,'Normal wetting and first connected harm','label')
t(1090,1609,'are still unqualified. A latent dry blockage','note')
t(1090,1630,'will not necessarily change the mark.','note')
line([42,1720],[1558,1720],'rule')
t(43,1745,'Source '+normal.source.sourceDigest.slice(0,16)+'   •   normal '+normal.source.caseDigest.slice(0,12)+'   •   low blocked '+blocked.source.caseDigest.slice(0,12)+'   •   shared '+shared.source.caseDigest.slice(0,12),'small')
out.push('</svg>')
const primary=out.join('\n')+'\n'
const [,metadata,defs,styles]=out
out.length=0
// Continuation: source-bound finite geometry only. The corridor is a required
// swept clear volume, not a surveyed watercourse or an assumed receiver.
const topology=result.topology, harm=result.firstHarm, extended=access.extendedClearing
if(!topology||!harm||!extended?.stations||!harm.requirements.actualServicePortal||!harm.requirements.sourceOpeningInventory)
  throw Error('Missing topology, entry inventory or extended clearing result')
const anchors=topology.requirements.routeAnchors
const portal=harm.requirements.actualServicePortal,inventory=harm.requirements.sourceOpeningInventory
if(!anchors.high||!anchors.low||!anchors.north)throw Error('Missing actual three-cut anchors')
out.push('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="2480" viewBox="0 0 1600 2480" role="img" aria-label="East rainwater independent receiving cuts and clearing arrangements">',metadata,defs,styles)
out.push('<rect width="1600" height="2480" fill="#fffdf7"/>')
t(42,50,'Independent receiving cuts · dry fault clearing','title')
t(43,80,'OVID’S HOUSE  /  RWT-FAILURE-REPLAY  /  LOCAL COMPARISON — SITE CONTINUATION, GUIDE AND SUPPORT HELD','subtitle')
line([42,100],[1558,100],'rule')
t(45,131,'05   Three actual cut interfaces · no site geometry invented','head')
t(50,161,'EAST: X cut, Y transverse.  NORTH: Y cut, X transverse.  Independent cut bands, not a common plan.','small')
for(const [i,id] of (['high','low','north'] as const).entries()){
  const a=anchors[id]!,[x,y,z]=a.centreXYZMm
  const row=212+i*100,cls=id==='high'?'high':id==='low'?'low':'walk',a0=a.transverseOccupiedRangeMm[0],a1=a.transverseOccupiedRangeMm[1]
  const bx=95,sc=.31,center=a.centreXYZMm[a.axis===0?1:0]
  const cx=bx+(center-a0)*sc
  box(bx,row-13,(a1-a0)*sc,26,cls)
  box(cx-a.clearWidthMm*.5*sc,row-9,a.clearWidthMm*sc,18,'hatch')
  line([cx,row-22],[cx,row+22],'ink')
  dim([bx,row+25],[bx+(a1-a0)*sc,row+25],f(a1-a0)+' occupied',bx,row+43)
  t(580,row-11,id.toUpperCase()+'  X'+x+' Y'+y+'  invert '+(z===null?'UNBOUND':'Z'+f(z,3)),id==='high'?'amberText':id==='low'?'blueText':'label')
  t(580,row+10,'Clear '+f(a.clearWidthMm)+'; occupied '+(a.axis===0?'Y':'X')+' '+a0+'…'+a1,'note')
  const stage=id==='high'?'Mouth Z'+f(r.highMouthStageLowerExclusiveZMm,3)+' < max < Z'+f(r.highMouthStageUpperExclusiveZMm)+' | end < Z'+f(r.highFinalStageUpperExclusiveZMm):id==='low'?'Mouth Z'+f(r.lowMouthStageLowerExclusiveZMm,3)+' < max < Z'+f(r.lowMouthStageUpperExclusiveZMm)+' | end < Z'+f(r.lowFinalStageUpperExclusiveZMm):'Far end ≤ Z'+f(topology.requirements.northFarEndStageMaximumInclusiveZMm)+'; fault reference Z'+f(topology.requirements.northFaultReceiverStageReferenceZMm)
  t(580,row+33,stage,'small')
}
line([1007,173],[1007,466],'rule')
t(1030,161,'Harm inventory · service portal','label')
const fY=portal.finishedYMm
if(!fY)throw Error('Missing finished service portal width')
const raw=portal.rawYMm,porX=(y:number)=>1052+(y-raw[0])*.337
box(porX(raw[0]),227,(raw[1]-raw[0])*.337,42,'wall')
box(porX(fY[0]),227,(fY[1]-fY[0])*.337,42,'hatch')
dim([porX(raw[0]),204],[porX(raw[1]),204],f(portal.rawWidthMm)+' raw',porX(raw[0]),196)
dim([porX(fY[0]),292],[porX(fY[1]),292],f(portal.finishedWidthMm)+' finished',porX(fY[0]),310)
t(1052,331,'X'+portal.planeXMm+'  raw Y'+raw.join('…')+'; finished Y'+fY.join('…'),'small')
t(1052,353,'Walking deck Z'+f(portal.walkingDeckZMm)+' ≠ sill Z'+f(portal.authoredSillZMm)+'.','redText')
t(1052,379,inventory.length+' authored openings; '+inventory.filter(o=>o.authoredSillZMm===null).length+' without authored sill.','note')
t(1052,401,'Include lower, indirect and additional connected entries.','small')
t(1052,425,'First harmful entry '+(harm.firstConnected?'Z'+f(harm.firstConnected.adverseEquivalentZMm):'UNBOUND')+'.','redText')
t(1052,447,'Equivalent entry stage less allowance > Z'+f(harm.requirements.adverseWitnessMarkUpperZMm)+'.','small')
line([42,478],[1558,478],'rule')
t(45,505,'Strict continuation screen','label')
t(45,530,'No shared physical or hydraulic body, surcharge domain or intersecting receiving extents.','note')
t(45,552,'Pairwise saddle > both route maxima, upstream mouths and external flood + allowance.','note')
t(45,574,'Each route independently rated for '+f(topology.requirements.maximumAssignedFlowLps,3)+' L/s; surveyed continuity and terminal body required.','note')
t(1010,505,'Site availability '+result.siteAvailability?.high+' / '+result.siteAvailability?.low,'redText')
t(1010,530,'All site bounds are requirements, not surveyed facts.','note')
t(1010,552,'External dry retreat remains held.','note')
t(1010,574,'Cut bed < invert − '+f(topology.requirements.endpointErrorMm*2)+' and < adverse water − '+f(topology.requirements.endpointErrorMm)+' mm (north invert held).','small')
line([42,600],[1558,600],'rule')

const stations=extended.stations
type Station=typeof stations.break
type Projection={P:(v:readonly number[])=>[number,number]; R:(v:readonly number[],k:string)=>void; L:(a:readonly number[],b:readonly number[],k:string)=>void; T:(x:number,y:number,v:unknown,k?:string)=>void; Q:(p:readonly (readonly number[])[],k:string,closed?:boolean)=>void}
function planProjection(x0:number,y0:number,bx:number,by:number,scale:number):Projection{
  const P=([x,y]:readonly number[]):[number,number]=>[bx+(x-x0)*scale,by+(y0-y)*scale]
  const R=(p:readonly number[],k:string)=>{const [x,y]=P([p[0],p[1]+p[3]]);box(x,y,p[2]*scale,p[3]*scale,k)}
  return {P,R,L:(a,b,k)=>line(P(a),P(b),k),T:(x,y,v,k='small')=>{const[a,b]=P([x,y]);t(a,b,v,k)},Q:(p,k,closed=true)=>poly(p.map(P),k,closed)}
}
function stationPlan(q:Projection,s:Station){
  const a=s.geometry
  q.R(a.requiredCorridorPlanMm,'corridor')
  if(a.causewayPlanMm)q.R(a.causewayPlanMm,'walk')
  q.R(a.platformPlanMm,'deck')
  for(const p of a.beamPlansMm)q.R(p,'boundary')
  for(const p of a.postPlansMm)q.R(p,'support')
  q.R(a.hatchPlanMm,'hatch');q.R([a.coverSweepBoxMm[0],a.coverSweepBoxMm[1],a.coverSweepBoxMm[3],a.coverSweepBoxMm[4]],'faint');q.R(a.coverParkedPlanMm,'boundary');q.R(a.restPlanMm,'rest')
  q.Q(a.accessPathXYZMm,'drypath',false);q.Q(a.debrisPathXYZMm,'gaugepath',false);q.Q(a.inspectionPathXYZMm,'faint',false)
  const [x,y]=q.P(a.stanceXYZMm)
  out.push('<circle cx="'+n(x)+'" cy="'+n(y)+'" r="5" fill="#fffdf7" stroke="#343b34" stroke-width="1.5"/>')
  const [lo,hi]=a.captureCentreXRangeMm
  q.L([lo,a.captureCentreYMm],[hi,a.captureCentreYMm],'guide')
  q.T(a.hatchPlanMm[0]+a.hatchPlanMm[2]*.45,a.hatchPlanMm[1]+a.hatchPlanMm[3]*.58,'H','fineLabel')
  q.T(a.restPlanMm[0]+a.restPlanMm[2]*.45,a.restPlanMm[1]+a.restPlanMm[3]*.65,'R','fineLabel')
  q.T(a.coverParkedPlanMm[0],a.coverParkedPlanMm[1]+a.coverParkedPlanMm[3],'P','fineLabel')
  const p=a.platformPlanMm
  dim(q.P([p[0],p[1]-45]),q.P([p[0]+p[2],p[1]-45]),f(p[2])+' platform',q.P([p[0],p[1]-45])[0],q.P([p[0],p[1]-45])[1]+16)
}
const stationName=(id:'break'|'high'|'low')=>id==='break'?'LOW FREE BREAK':id==='high'?'HIGH TERMINAL':'LOW TERMINAL'
function stationNotes(s:Station,id:'break'|'high'|'low',x:number,y:number){
  const a=s.geometry,p=s.comparison,b=s.requirements
  t(x,y,stationName(id)+'  ·  deck Z'+f(a.deckTopZMm),'label')
  t(x,y+23,'Corridor plan X'+f(a.requiredCorridorPlanMm[0],3)+' Y'+f(a.requiredCorridorPlanMm[1],3)+'; '+f(a.requiredCorridorPlanMm[2],3)+' × '+f(a.requiredCorridorPlanMm[3],3),'small')
  t(x,y+44,'Capture centre X'+a.captureCentreXRangeMm.map(v=>f(v,3)).join('…')+'; clear Y'+a.captureClearBandYMm.map(v=>f(v,3)).join('…'),'small')
  t(x,y+65,'Hatch '+a.hatchPlanMm[2]+' × '+a.hatchPlanMm[3]+'; package '+a.debrisEnvelopeMm.join(' × ')+' mm max.','note')
  t(x,y+86,'Capture / hatch / rest reserves +'+f(p.captureClearMm)+' / +'+f(p.extractionClearMm)+' / +'+f(p.restClearMm)+' mm.','small')
  t(x,y+107,'Transit bottom Z'+p.nominalTransitBottomRangeExclusiveZMm.map(v=>f(v,3)).join(' < z < Z')+' ('+f(p.trialStationaryIntrusionMm)+' guide trial, strict).','small')
  t(x,y+128,'Nominal reserve +'+f(p.nominalTransitReserveMm,3)+'; fixed guide intrusion < '+f(b.maximumStationaryGuideIntrusionExclusiveMm,3)+' mm.','note')
  t(x,y+149,'Standing flood + allowance < Z'+f(b.standingFloodPlusAllowanceUpperExclusiveZMm)+'.','redText')
  t(x,y+170,'Inspection stroke ≥ '+f(b.minimumVerticalInspectionStrokeMm)+'; guide travel ≥ '+f(b.minimumHorizontalGuideTravelMm)+' mm.','small')
}
// XZ projection of capture package lower centre, actual platforms/known limits.
// Dashed datums bound a swept route; they do not represent a fictitious ceiling.
function stationSection(s:Station,id:'break'|'high'|'low',bx:number,by:number,w:number){
  const a=s.geometry,p=s.comparison,path=a.debrisPathXYZMm,cp=a.requiredCorridorPlanMm
  const x0=Math.min(a.causewayPlanMm?.[0]??Infinity,cp[0],a.platformPlanMm[0])-100
  const x1=Math.max(cp[0]+cp[2],a.platformPlanMm[0]+a.platformPlanMm[2])+100
  const z0=Math.min(...path.map(v=>v[2]),...a.inspectionPathXYZMm.map(v=>v[2]),a.captureBedRangeZMm[0])-120,z1=Math.max(...path.map(v=>v[2]),a.deckTopZMm)+a.debrisEnvelopeMm[2]+90
  const height=235,S=([x,z]:readonly number[])=>[bx+(x-x0)*w/(x1-x0),by+(z1-z)*height/(z1-z0)]
  const L=(x:number,z:number,X:number,Z:number,k:string)=>line(S([x,z]),S([X,Z]),k)
  t(bx,by-23,stationName(id)+'  ·  XZ capture (vertical scale varies)','label')
  for(const z of [a.captureBedUpperZMm,p.knownHighestCrestZMm,p.knownLowestUndersideZMm,a.deckTopZMm]){
    L(x0,z,x1,z,'grid')
    t(bx+2,S([x0,z])[1]-4,'Z'+f(z,3),'small')
  }
  for(const p of [a.causewayPlanMm,a.platformPlanMm])if(p){
    const [x,y]=S([p[0],a.deckTopZMm]),[xx,yy]=S([p[0]+p[2],a.deckBottomZMm])
    box(x,y,xx-x,yy-y,'deck')
  }
  const [hX,,hW]=a.hatchPlanMm
  const [hx,hy]=S([hX,a.deckTopZMm]),[hx2,hy2]=S([hX+hW,a.deckBottomZMm])
  box(hx,hy,hx2-hx,hy2-hy,'hatch')
  const xA=Math.min(path[1][0],path[2][0]),xB=Math.max(path[1][0],path[2][0])
  L(xA,p.knownHighestCrestZMm,xB,p.knownHighestCrestZMm,'boundary')
  L(xA,p.knownLowestUndersideZMm,xB,p.knownLowestUndersideZMm,'boundary')
  L(xA,p.knownLowestUndersideZMm-p.trialStationaryIntrusionMm,xB,p.knownLowestUndersideZMm-p.trialStationaryIntrusionMm,'guide')
  poly(a.inspectionPathXYZMm.map(([x,,z])=>S([x,z])),'faint',false)
  poly(path.map(([x,,z])=>S([x,z])),'gaugepath',false)
  for(const i of [1,2,4]){
    const [x,,z]=path[i],hw=a.debrisEnvelopeMm[0]/2
    const [gx,gy]=S([x-hw,z+a.debrisEnvelopeMm[2]]),[gxx,gyy]=S([x+hw,z])
    box(gx,gy,gxx-gx,gyy-gy,'gauge')
  }
  const captureX=path[0][0]
  L(captureX,z0,captureX,z1,'faint')
  t(S([captureX,z0])[0]-25,by+height+18,'X'+captureX,'small')
  t(bx,by+height+42,'Crest Z'+f(p.knownHighestCrestZMm,3)+' / underside Z'+f(p.knownLowestUndersideZMm,3)+' / transit bottom Z'+f(p.transitBottomZMm,3),'small')
  t(bx,by+height+61,'Guide capture → raise → translate beneath deck → hatch → lift → rest.','small')
  t(bx,by+height+80,'Effective vertical transit > '+f(s.requirements.minimumEffectiveTransitHeightExclusiveMm)+' mm; bed Z'+a.captureBedRangeZMm.map(v=>f(v,3)).join('…')+'.','note')
}
t(45,629,'06   X'+h.low.breakBay.dropXMm+' · free-break clearing from an independent dry spur','head')
t(45,654,'H = extraction hatch   P = parked cover   R = isolated rest   • = stance   · grey dashed = cover sweep','small')
t(45,675,'Green = operator access/retreat; amber = capture path / clear corridor; grey = inspection path.','small')
const qb=planProjection(16400,8650,72,710,.248)
for(const y of [7000,7600,8300]){qb.L([16400,y],[19700,y],'grid');qb.T(16400,y+35,'Y'+y)}
qb.R(h.low.breakBay.upstreamPlanMm,'low');qb.R(h.low.breakBay.catchPlanMm,'low')
stationPlan(qb,stations.break)
qb.L([h.low.breakBay.dropXMm,6900],[h.low.breakBay.dropXMm,8550],'boundary')
qb.T(h.low.breakBay.dropXMm+20,8550,'X'+h.low.breakBay.dropXMm,'label')
qb.T(16400,6900,'Source upstream & catch geometry only','small')
stationSection(stations.break,'break',1015,735,520)
stationNotes(stations.break,'break',75,1185)
t(880,1185,'Spur uses existing upper approach at Z'+f(stations.break.geometry.deckTopZMm)+'.','label')
t(880,1208,'Seat adverse reserve west/east +'+f(stations.break.comparison.westSeatAdverseReserveMm)+' / +'+f(stations.break.comparison.eastSeatAdverseReserveMm)+' mm.','note')
t(880,1229,'No standing on the break channel; positive guide capture,','note')
t(880,1250,'not hand-reach into falling water.','note')
t(880,1271,'Support, anchorage, debris load and guide installation held.','redText')
line([42,1375],[1558,1375],'rule')

t(45,1405,'07   X'+l.high.endXMm+' · separate terminal pods and retained '+f(d.bypassWidthMm)+' mm bypass','head')
t(45,1427,'Terminal water routes end here in authored geometry. Dashed corridor is a survey requirement only.','small')
const qt=planProjection(20000,9400,76,1468,.143)
for(const y of [5500,6000,7000,8000,9000]){qt.L([20000,y],[23100,y],'grid');qt.T(20000,y+35,'Y'+y)}
for(const x of [20100,21300,21900,23000]){qt.L([x,5500],[x,9400],'grid');qt.T(x,9460,'X'+x)}
// Draw the authored terminal liners in full; crop only the retained deck to
// the plotted region; no local receiver drawn beyond the actual cut.
for(const liner of [l.high,l.low]){qt.Q(liner.outerPlanXYMm,'wall');qt.Q(liner.clearPlanXYMm,liner.id==='high'?'high':'low');for(const wall of liner.sideWalls)qt.Q(wall,'wall')}
const boundedPlan=(p:readonly number[],from:number)=>[Math.max(p[0],from),p[1],p[0]+p[2]-Math.max(p[0],from),p[3]]
for(const p of [g.deckPlanMm,g.bypassPlanMm,g.lowerLandingPlanMm])if(p[0]+p[2]>20000)qt.R(boundedPlan(p,20000),p===g.bypassPlanMm?'walk':'deck')
stationPlan(qt,stations.high);stationPlan(qt,stations.low)
for(const id of ['high','low'] as const){const a=stations[id].geometry,p=a.platformPlanMm;qt.T(p[0]+65,p[1]+p[3]-165,id.toUpperCase(),id==='high'?'amberText':'blueText')}
qt.L([l.high.endXMm,5400],[l.high.endXMm,9400],'boundary')
qt.T(l.high.endXMm+45,5550,'LOCAL CUT','fineLabel')
t(610,1465,'HATCH / COVER / REST · two independent guarded pods','label')
stationNotes(stations.high,'high',610,1502)
stationNotes(stations.low,'low',610,1700)
t(610,1900,'Dry retreat: pod → retained bypass → staff stair → upper landing.','label')
t(610,1924,'Standing reserve +'+f(d.reserveMm)+' mm; liner headroom '+f(d.localLinerCrestHeadroomMm)+' mm.','note')
t(610,1948,'Prior Z−1350 deck: high bare cut +'+f(stations.high.comparison.historicalBareCutReserveMm,3)+' mm before fixed guide.','redText')
t(610,1972,'No separate site continuum or pavilion route credited.','redText')
line([42,2045],[1558,2045],'rule')
stationSection(stations.high,'high',55,2085,710)
stationSection(stations.low,'low',835,2085,710)
line([42,2420],[1558,2420],'rule')
t(43,2444,'Local geometric comparison only: guide fit, real loaded capture and bearing; full wet and dry site continuity all withheld.','redText')
t(43,2465,'Source '+normal.source.sourceDigest.slice(0,16)+'   •   normal '+normal.source.caseDigest.slice(0,12)+'   •   low blocked '+blocked.source.caseDigest.slice(0,12)+'   •   shared '+shared.source.caseDigest.slice(0,12)+'   •   failed #1875 preserved at 124a965a','small')
out.push('</svg>')
const outputs=[['east-independent-territories.svg',primary],['east-independent-territories-clearing.svg',out.join('\n')+'\n']] as const
for(const [name,contents] of outputs){
  const file=new URL('./'+name,import.meta.url)
  if(process.argv.includes('--check')){if(readFileSync(file,'utf8')!==contents)throw Error('Stale source-bound plate '+name);console.log('PASS '+name)}
  else {writeFileSync(file,contents);console.log('WROTE '+name)}
}
