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
out.push('<style>text{font-family:Arial,sans-serif;fill:#252b24}.title{font-family:Georgia,serif;font-size:34px}.subtitle{font-size:15px;fill:#525952}.head{font-size:21px;font-weight:bold}.label{font-size:15px;font-weight:bold}.note{font-size:14px}.small{font-size:12px;fill:#4d554d}.measure{font-size:12px;font-weight:bold;fill:#4d554d}.blueText{font-size:14px;font-weight:bold;fill:#245e7e}.amberText{font-size:14px;font-weight:bold;fill:#ab5b21}.redText{font-size:14px;font-weight:bold;fill:#9b3333}.ink{stroke:#343b34;stroke-width:1.8;fill:none}.dim{stroke:#626c62;stroke-width:1;fill:none}.grid{stroke:#dce1d8;stroke-width:1;fill:none;stroke-dasharray:3 5}.boundary{stroke:#706f68;stroke-width:1.2;fill:none;stroke-dasharray:7 5}.high{fill:#f4e4d1;stroke:#ab5b21;stroke-width:1.7}.low{fill:#deedf3;stroke:#245e7e;stroke-width:1.7}.wall{fill:#606860;stroke:#343b34;stroke-width:1}.deck{fill:#e4e8de;fill-opacity:.64;stroke:#5e685f;stroke-width:1.5;stroke-dasharray:5 3}.walk{fill:#d6dfd2;stroke:#5d6b5d;stroke-width:1.2}.hatch{fill:#faf7ee;stroke:#343b34;stroke-width:2;stroke-dasharray:4 2}.rest{fill:#f3e2ac;stroke:#7f6a2a;stroke-width:1.4}.highflow{fill:none;stroke:#ab5b21;stroke-width:3.2;marker-end:url(#amber)}.lowflow{fill:none;stroke:#245e7e;stroke-width:3.2;marker-end:url(#blue)}.highstage{fill:none;stroke:#ab5b21;stroke-width:2.1;stroke-dasharray:6 3}.lowstage{fill:none;stroke:#245e7e;stroke-width:2.1;stroke-dasharray:6 3}.failure{fill:none;stroke:#9b3333;stroke-width:2.5;stroke-dasharray:6 4}.level{fill:none;stroke:#3e7150;stroke-width:2.2}.rule{stroke:#7d8478;stroke-width:1}.faint{stroke:#999e94;fill:none;stroke-width:1;stroke-dasharray:5 3}</style>')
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
line([42,704],[1558,704],'rule')
t(45,733,'02   Longitudinal wet sections · strict stages','head')
t(1055,732,'Levels in mm relative to ground FFL. Vertical scale exaggerated.','small')
type SectionInput={x0:number;x1:number;baseX:number;profile:readonly (readonly number[])[];liner:typeof l.high;stage:number|null;stage2?:number|null;mouthBound:number;finalBound:number;apronStage:number|null;apronTail:number|null;cls:string;label:string;sub:string}
function section(s:SectionInput){
 const top=790,bottom=1115,w=710,sx=(x:number)=>s.baseX+(x-s.x0)*w/(s.x1-s.x0),sy=(z:number)=>top+(-1500-z)*(bottom-top)/740
 const S=([x,z]:readonly number[])=>[sx(x),sy(z)]
 const sectionLine=(a:readonly number[],b:readonly number[],k:string)=>line(S(a),S(b),k)
 for(const z of [-1600,-1800,-2000,-2200]){sectionLine([s.x0,z],[s.x1,z],'grid');t(s.baseX+4,sy(z)-4,'Z'+f(z),'small')}
 for(const x of [...new Set(s.profile.map(p=>p[0]).concat(s.liner.endXMm))]){sectionLine([x,-1500],[x,-2240],'grid');t(sx(x)+3,top-8,'X'+x,'small')}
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
 mark(mouthX,s.mouthBound,500,'failure');mark(endX,s.apronStage,600,s.cls);mark(endX,s.finalBound,450,'failure')
 if(s.apronTail!==null)mark(endX,s.apronTail,280,s.cls)
 t(s.baseX,765,s.label,s.cls==='highstage'?'amberText':'blueText')
 t(s.baseX+245,765,s.sub,'small')
 t(s.baseX+12,1109,'Mouth free tail < Z'+f(s.mouthBound)+'    |    Local end free tail < Z'+f(s.finalBound),'label')
 t(s.baseX+12,1133,'Local stage Z'+f(s.apronStage)+'; declared final tail Z'+f(s.apronTail)+'; downstream survey held.','small')
 t(s.baseX+12,1152,'Local invert Z'+f(final[0][1])+' → '+f(final[1][1])+'; separate wall crests shown dashed.','small')
}
section({x0:h.high.profileXZMm[0][0],x1:l.high.endXMm,baseX:54,profile:h.high.profileXZMm,liner:l.high,stage:h.high.chamberStageZMm,
 mouthBound:r.highMouthStageUpperExclusiveZMm,finalBound:r.highFinalStageUpperExclusiveZMm,apronStage:h.highApron.chamberStageZMm,apronTail:h.highApron.terminalTailwaterZMm,cls:'highstage',label:'HIGH  ·  emergency',sub:'1:'+f(h.high.fallDenominator)+' floor / called stage Z'+f(h.high.chamberStageZMm)})
section({x0:h.low.profileXZMm[0][0],x1:l.low.endXMm,baseX:835,profile:h.low.profileXZMm,liner:l.low,stage:h.low.first.chamberStageZMm,stage2:h.low.second.chamberStageZMm,
 mouthBound:r.lowMouthStageUpperExclusiveZMm,finalBound:r.lowFinalStageUpperExclusiveZMm,apronStage:h.lowApron.chamberStageZMm,apronTail:h.lowApron.terminalTailwaterZMm,cls:'lowstage',label:'LOW  ·  ordinary',sub:'free break Z'+f(h.low.breakBay.crestZMm)+' / '+f(h.low.breakBay.receivingBedZMm)})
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
const file=new URL('./east-independent-territories.svg',import.meta.url),contents=out.join('\n')+'\n'
if(process.argv.includes('--check')){if(readFileSync(file,'utf8')!==contents)throw Error('Stale independent receiving territory plate');console.log('PASS source-bound independent territories plate')}
else writeFileSync(file,contents)
