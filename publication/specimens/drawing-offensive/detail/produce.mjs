import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareCurrentDesignCompile} from '../../../../compiler/reference-house/current-design/compile.js';
import {readEngineeringEditDocument} from '../../../../compiler/reference-house/current-design/engineering-edit.js';
import {PUBLICATION_DRAWING_TOKENS as T} from '../../../../compiler/publication-drawing/tokens.js';
import {PLT_CANDIDATE_TOKENS} from '../../../../compiler/publication-drawing-v2/plt-candidate-tokens.js';
const root=new URL('../../../../',import.meta.url), dir=new URL('./',import.meta.url);
const check=process.argv.includes('--check');
const read=p=>readFileSync(new URL(p,root),'utf8');
const d=readEngineeringEditDocument(JSON.parse(read('project/ccr/studies/working-house-comparison.json')));
const r=await prepareCurrentDesignCompile(d.design).studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit},d.stages.distributedFloor);
const a=r.roomAssembly,t=r.wallTransition;
if(a.state==='geometry-rejected')throw Error('Current wall assembly rejected');
const southWall=a.walls.find(w=>w.id==='south');
const piece=southWall.pieces.find(p=>p.id.endsWith('/south/0/0/0'));
const upper=southWall.pieces.find(p=>p.id.endsWith('/south/0/1/0'));
if(!piece||!upper||piece.family!=='gravity-hung-cassette')throw Error('Selected source face or upper neighbour unavailable');
const projection=a.releaseDrawing;
if(!projection)throw Error('Wall-release projection withheld');
const release=projection.faces.find(face=>face.faceId===piece.id);
if(!release||release.upperFaceId!==upper.id||release.upperFaceGapMm===null)throw Error('Unbound upper face or release envelope');
const L=a.layersMm, pack=projection.measuredHardPackMm, faceDepth=L.movingFace.oakComplete;
const [faceBack,faceEnd]=projection.installedFaceNormalMm, upperGap=release.upperFaceGapMm;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const n=x=>Number(x.toFixed(4));
let o=[];const push=s=>o.push(s);
function text(x,y,s,role='note',extra=''){push(`<text x="${n(x)}" y="${n(y)}" class="${role}" ${extra}>${esc(s)}</text>`)}
function line(x,y,u,v,role='secondary',dash=false){push(`<path d="M${n(x)} ${n(y)}L${n(u)} ${n(v)}" class="${role}" ${dash?'stroke-dasharray="1 1"':''}/>`)}
function rect(x,y,w,h,role='primary',fill='white',dash=false){push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" class="${role}" fill="${fill}" ${dash?'stroke-dasharray="1 1"':''}/>`)}
function lines(x,y,ss,gap=4){ss.forEach((s,i)=>text(x,y+i*gap,s))}
function arrow(x,y,u,v){line(x,y,u,v,'primary');const angle=Math.atan2(v-y,u-x); for(const delta of [-.6,.6])line(u,v,u-1.3*Math.cos(angle+delta),v-1.3*Math.sin(angle+delta),'primary')}
function dim(x,y,u,v,label){line(x,y,u,v);line(x-1,y+1,x+1,y-1);line(u-1,v+1,u+1,v-1);text((x+u)/2,(y+v)/2-2,label,'note','text-anchor="middle"')}
function begin(w,h,title,sub){o=[];push(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(title)}</title><desc>${esc(sub)}</desc><metadata>${esc(JSON.stringify({source:'occupied SW200 working-house-comparison',assembly:a.source,view:'development envelope; hardware geometry unqualified'}))}</metadata><style>text{font-family:${PLT_CANDIDATE_TOKENS.fontFamily};fill:black}.note{font-size:${T.textMm.note}px}.label{font-size:${T.textMm.label}px}.title{font-size:5px}.secondary,.primary,.profile,.cut{stroke:black;stroke-linecap:butt;stroke-linejoin:miter}.secondary{stroke-width:${T.lineMm.secondary}}.primary{stroke-width:${T.lineMm.primary}}.profile{stroke-width:${T.lineMm.profile}}.cut{stroke-width:${T.lineMm.cut}}path{fill:none}</style><rect width="${w}" height="${h}" fill="white"/>`);text(20,20,title,'title');text(20,28,sub);}
function finish(){push('</svg>');return o.join('\n')+'\n'}
function footer(w,h,p){line(20,h-20,w-18,h-20);text(20,h-13,'Development drawing. Geometry is reserved; hardware and loaded access remain unqualified.');text(w-18,h-7,p,'note','text-anchor="end"')}
// A genuine normal cut through allocated layers. Unknown hardware has no drawn profile.
function cut(x,y,sc=1){
 const H=65/sc;
 rect(x-9,y,9,H,'cut','#ededed');
 projection.normalLayers.forEach(layer=>{rect(x+layer.fromMm/sc,y,(layer.toMm-layer.fromMm)/sc,H,layer.role==='complete-moving-face'?'profile':'secondary',layer.role==='fixed-mineral-backing'?'#ededed':'white',layer.role==='rail-allocation'||layer.role==='fitting-allocation');});
 const datum=x+L.retainedFinishDatum/sc;line(datum,y-5,datum,y+H+5,'secondary',true);
 // True release pocket above the selected face, not a fabricated cover profile.
 rect(x+faceBack/sc,y-a.design.releasePocketMm/sc,faceDepth/sc,a.design.releasePocketMm/sc,'secondary','white',true);
 rect(x+faceBack/sc,y-35/sc,faceDepth/sc,(35-upperGap)/sc,'profile');text(x+32/sc,y-26/sc,'Upper face stays installed');
 arrow(x+(faceBack+faceDepth/2)/sc,y+13/sc,x+(faceBack+faceDepth/2)/sc,y+(13-piece.releaseMm)/sc);text(x+33/sc,y+7/sc,`${piece.releaseMm} lift`);
 line(x,y+H+4,x,y+H+12);line(datum,y+H+4,datum,y+H+12);dim(x,y+H+10,datum,y+H+10,`${L.retainedFinishDatum} datum`);
 text(x-9,y-39/sc,'Core');text(x+12/sc,y-39/sc,'Room');
 text(x+32/sc,y-10/sc,`${a.design.releasePocketMm} local pocket`);
 text(x+32/sc,y-5/sc,`${a.design.settingMm} setting + ${a.releaseReserveMm} reserve`);
 // Keyed leaders identify allocations without inventing a rail profile.
 const keys=['fixed-air-plane','fixed-mineral-backing','rail-allocation','fitting-allocation','complete-moving-face'].map(role=>{const layer=projection.normalLayers.find(layer=>layer.role===role);return(layer.fromMm+layer.toMm)/2});
 keys.forEach((depth,i)=>{const yy=y+(18+i*8)/sc;line(x+depth/sc,yy,x-10/sc,yy);text(x-14/sc,yy+.7,String(i+1));});
 // No fabricated anchor, cleat, screw or stop shown.
 arrow(x+12/sc,y+40/sc,x-3/sc,y+40/sc);
 text(x+32/sc,y+42/sc,'Hard-land load route (schematic)');
 text(x+32/sc,y+47/sc,'Anchor and collar profile unresolved');
 text(x+32/sc,y+57/sc,'Fixed air plane remains in place');
 line(x+.25/sc,y+55/sc,x+29/sc,y+55/sc);
}
function returnPlan(x,y,scale=2){
 const S=1/scale; const [raw,stop]=t.field.jambStopsXMm[0], [lapStart]=t.field.fixedLapXMm; const from=raw-20,to=stop+75;
 const X=v=>x+(v-from)*S;
 rect(x,y,(to-from)*S,12,'cut','#ededed');
 rect(X(raw),y-L.retainedFinishDatum*S,(stop-raw)*S,L.retainedFinishDatum*S,'profile','#ededed');
 rect(X(stop),y-(L.fixedAirPlane+L.fixedSetting+L.fixedMineralMaximum)*S,(to-stop)*S,(L.fixedAirPlane+L.fixedSetting+L.fixedMineralMaximum)*S,'secondary');
 line(X(lapStart),y-L.fixedAirPlane*S,X(to),y-L.fixedAirPlane*S,'primary');
 line(X(lapStart),y-L.fixedAirPlane*S,X(lapStart),y-8*S,'primary',true);
 line(X(stop),y-L.retainedFinishDatum*S,X(to),y-L.retainedFinishDatum*S,'secondary',true);
 dim(X(raw),y-L.retainedFinishDatum*S-8,X(stop),y-L.retainedFinishDatum*S-8,`${stop-raw} fixed strip`);
 dim(X(lapStart),y+18,X(stop),y+18,`${stop-lapStart} overlap`);
 text(x,y+27,'Keep window, mineral return and permanent seal fixed.');
 text(x,y+32,'Overlap is not a verified movement-compatible air seal.');
}
function sequence(x,y,scale,gap,book=false){
 const h=40/scale,depth=faceDepth/scale;
 ['1 · Remove local stop','2 · Lift locally','3 · Draw roomward','4 · Protected first rest'].forEach((label,i)=>{
  const xx=x+(book?i%2:i)*gap, yy=y+(book?Math.floor(i/2)*75:0);
  text(xx-8,yy-24,label,'label');
  line(xx,yy-15,xx,yy+h+4,'primary');
  rect(xx+faceBack/scale,yy-35/scale,depth,(35-upperGap)/scale,'primary');
  const envelope=i>=2?release.drawnNormalZMm:i===1?release.liftedNormalZMm:release.installedNormalZMm;
  const dy=-(envelope[3]-release.installedNormalZMm[3])/scale,dx=envelope[0]/scale;
  if(i===0){rect(xx+faceBack/scale,yy-a.design.releasePocketMm/scale,depth,a.design.releasePocketMm/scale,'secondary','white',true);text(xx+18,yy-5,'Stop off first');}
  rect(xx+dx,yy+dy,depth,h,'profile');
  // Break mark identifies a local head fragment, not a shorter invented cassette.
  line(xx+dx-1,yy+dy+h-2,xx+dx+depth+1,yy+dy+h+1,'secondary');
  line(xx+dx-1,yy+dy+h,xx+dx+depth+1,yy+dy+h+3,'secondary');
  if(i===1){arrow(xx+18,yy+8,xx+18,yy+8-piece.releaseMm/scale);text(xx+21,yy+5,`${piece.releaseMm} lift`)}
  if(i===2){arrow(xx+faceBack/scale,yy+h/2,xx+faceBack/scale+piece.roomwardDrawMm/scale,yy+h/2);text(xx+4,yy+h+10,`${piece.roomwardDrawMm} draw`)}
  if(i===3){text(xx-8,yy+h+12,'First rest position / hands unspecified');}
  text(xx-8,yy+h+20,['Upper face and backing stay fixed',`Local ${release.releasePocketMm} pocket; ${release.settingMm} + ${release.releaseReserveMm} reserve`,'Fixed air plane stays in place','Inspect; refit; restore positive stop'][i]);
 });
}
function comparator(x,y,gap=70){
 text(x,y,'Same occupied field · surface comparison schematic','label');
 ['Fixed wainscot','Removable face'].forEach((label,i)=>{const xx=x+i*gap;text(xx,y+8,label);rect(xx,y+13,48,12,'profile');if(i)line(xx+24,y+13,xx+24,y+25);line(xx,y+25,xx+48,y+25,'profile');});
 text(x,y+32,'Continuous fixed face: local repair. Removable face: local joint and release.');
 text(x,y+37,'Same retained return and protective boundary. Fixed fixing method is unspecified.');
}
function support(x,y){
 text(x,y,'Gravity support relationship · schematic','label');
 rect(x,y+8,22,10);text(x+3,y+14,'Face');arrow(x+11,y+18,x+11,y+25);
 rect(x,y+25,22,10);text(x+3,y+31,'Rail');
 arrow(x+11,y+35,x-12,y+43);arrow(x+11,y+35,x+34,y+43);
 rect(x-23,y+43,24,10);text(x-20,y+49,'Hard land');rect(x+24,y+43,24,10);text(x+27,y+49,'Hard land');
 line(x-11,y+53,x-11,y+61);line(x+36,y+53,x+36,y+61);line(x-11,y+61,x+36,y+61);arrow(x+12,y+61,x+12,y+67);text(x-3,y+72,'Structural wall');
 text(x+65,y+20,'Both lands must bear. A lost land passes the full face action to the other.');
 text(x+65,y+27,`Selected face gravity action ${piece.supports.totalGravityN.toFixed(2)} N; capacity unqualified.`);
 text(x+65,y+34,'No anchor, rail section, stop shape or reaction spacing is specified.');
}
begin(176,250,'Study wall · rail and release','Occupied SW200 development · normal cut 1:1 · fixed return 1:2');
text(20,40,'Through a hard land · depth allocations','label');cut(36,83,1);
lines(20,162,[`1 air plane ${L.fixedAirPlane}; 2 backing ${L.fixedMineralMaximum} + correction ${L.fixedSetting}; 3 rail ${L.rail};`, `4 fitting ${L.fitting}; 5 complete oak ${faceDepth}. Local dry pack ${pack.toFixed(2)} at hard land.`, `${faceEnd.toFixed(2)} installed trial; ${L.retainedFinishDatum} datum. Unknown hardware profiles stay blank.`],4);
text(20,179,'Fixed window return · plan at rail level','label');returnPlan(27,208,2);
// footer intentionally compact to retain full-size cut and return.

const bookCut=finish();
begin(176,250,'One face releases locally','Occupied SW200 development · local head fragments 1:2');
text(20,40,`Same ${piece.sizeMm[0]} × ${piece.sizeMm[1]} × ${faceDepth} mm oak face; ${piece.movingKg.toFixed(2)} kg.`, 'label');
text(20,47,'Breaks shorten the view only. Upper face and backing stay fixed throughout.');
sequence(30,78,2,72,true);
comparator(20,201,72);
const bookSequence=finish();
begin(420,594,'Study wall · rail, return and independent release','Occupied SW200 comparison · development plate · print A2 at actual size');
text(20,45,'A · Normal cut 1:1','label');cut(40,105,1);
lines(175,70,[
'Depth allocations in millimetres',
`${L.fixedAirPlane} fixed air plane + ${L.fixedSetting} correction`,
`${L.fixedMineralMaximum} fixed mineral backing`,
`${L.rail} rail allocation + ${L.fitting} fitting`,
`${faceDepth} complete moving oak face`,
`${L.maximumTotalBeforeMeasuredPack} maximum before measured packing`,
`${pack.toFixed(2)} dry pack only at the hard lands`,
`${t.fitUm.maximumStack.possibleFaceUm.map(v=>(v/1000).toFixed(2)).join('–')} face under ±${t.fitUm.measurementAndSetUm/1000} trial uncertainty`,
'Rail, anchor, seal and retainer profiles are not selected.'
],6);
text(20,224,'B · Independent window return, plan at rail level 1:2','label');returnPlan(35,258,2);
lines(175,235,[
`${t.field.jambStopsXMm[0][1]-t.field.jambStopsXMm[0][0]} mm mineral jamb strip remains fixed.`,
`${t.field.fixedLapXMm[1]-t.field.fixedLapXMm[0]} mm fixed overlap needs a verified seal.`,
'The window renewal route is independent.',
'No decorative cassette carries the window or services.',
'Packing is measured at hard lands; a proud face rejects.',
'Board and air plane do not carry the gravity rail load.'
],6);
text(20,316,'C · One source-bound face, four local head fragments 1:2','label');
text(20,326,`Same ${piece.sizeMm[0]} × ${piece.sizeMm[1]} × ${faceDepth} mm oak cassette; ${piece.movingKg.toFixed(2)} kg; stop and rest remain unqualified.`);
sequence(43,375,2,94);
support(52,450);comparator(235,450,80);
lines(20,545,[
'Fixed wainscot remains the simpler comparator: a continuous face with local repair, without the lifting sequence.',
'Keep fixed protective planes separate in either case. No hardware capacity, loaded handling or owner appearance verdict is earned.'
],5);
footer(420,594,'A2');const wall=finish();
const inputs=['project/ccr/studies/working-house-comparison.json','compiler/reference-house/current-design/assemblies/study-room-assembly.ts','compiler/reference-house/current-design/assemblies/study-wall-transition.ts','project/ias/crafted-room-kit-result.md','project/ias/crafted-study-wall-transition.md'];
const receipt={baseline:'fd28d0c56b6627352e990ebddee0397fd8c913f3',source:'occupied SW200; not nominal book plan',inputs:Object.fromEntries(inputs.map(p=>[p,createHash('sha256').update(read(p)).digest('hex')])),selectedFace:piece,currentSchedule:a.schedule,currentRelease:a.design,currentTransition:t.field,claims:{development:true,ownerApproval:false,hardwareQualified:false,physicalPrint:false},dispositions:{oldHeadPocket:'REJECT for local cassette operation; historical 30/25mm preserved only as baseline',literalHookProfile:'REJECT: allocated6.35mm rail does not specify cross-section',fixedWainscot:'KEEP as conventional comparator'}};
const files={'baseline-retained-rail.svg':read('project/ias/studies/crafted-study-wall-transition.svg'),'baseline-retained-junctions.svg':read('project/ias/studies/crafted-study-junctions.svg'),'study-rail-book-cut.svg':bookCut,'study-rail-book-sequence.svg':bookSequence,'study-rail-wall.svg':wall,'source-receipt.json':JSON.stringify(receipt,null,2)+'\n'};
for(const [name,content]of Object.entries(files)){const p=new URL(name,dir);if(check){if(readFileSync(p,'utf8')!==content)throw Error('Stale '+name)}else writeFileSync(p,content)}
console.log(`${check?'Verified':'Produced'} source-bound detail: ${piece.id}; ${Object.keys(files).length} outputs`);
