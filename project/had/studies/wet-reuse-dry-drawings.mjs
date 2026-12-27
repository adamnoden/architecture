import {writeFileSync} from 'node:fs'
import {readReuseDrySources,compareReuseDry} from './wet-reuse-dry.mjs'
const f=(n)=>+n.toFixed(3),e=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const txt=(x,y,s,c='label',a='')=>`<text x="${f(x)}" y="${f(y)}" class="${c}" ${a}>${e(s)}</text>`
const line=(a,b,c='dim')=>`<path d="M${a.join(' ')} L${b.join(' ')}" class="${c}"/>`
const panel=(x,y,w,h,title)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="panel"/>`+txt(x+20,y+32,title,'sub')
const M=(x,y,loX,loY,s)=>({p:([a,b])=>[f(x+(a-loX)*s),f(y-(b-loY)*s)],s})
const R=(m,[x,y,w,h],c)=>{const [a,b]=m.p([x,y+h]);return `<rect x="${a}" y="${b}" width="${f(w*m.s)}" height="${f(h*m.s)}" class="${c}"/>`}
const P=(m,points,c,arrow=false)=>`<path d="${points.map((p,i)=>(i?'L':'M')+m.p(p).join(' ')).join(' ')}" class="${c}" ${arrow?'marker-end="url(#arr)"':''}/>`
const T=(m,p,s,c='label')=>txt(...m.p(p),s,c)
const dot=(m,p,c)=>{const [x,y]=m.p(p);return `<circle cx="${x}" cy="${y}" r="4" class="${c}"/>`}
const d=(a,b,label,dx=0,dy=0)=>line(a,b)+line([a[0]-4,a[1]-4],[a[0]+4,a[1]+4])+line([b[0]-4,b[1]-4],[b[0]+4,b[1]+4])+txt((a[0]+b[0])/2+dx,(a[1]+b[1])/2+dy,label,'small','text-anchor="middle"')
const dim=(m,a,b,label,dx=0,dy=0)=>d(m.p(a),m.p(b),label,dx,dy)
const style=`
 text{font-family:DejaVu Sans,sans-serif;fill:#222}.title{font-size:32px;font-weight:700}.subtitle{font-size:20px;fill:#666}.sub{font-size:23px;font-weight:700}.label{font-size:18px}.small{font-size:16px;paint-order:stroke;stroke:#faf9f5;stroke-width:3}.note{font-size:18px;fill:#333}.failtext{font-size:19px;font-weight:700;fill:#a32d28}.footer{font-size:15px;fill:#555}.panel{fill:#faf9f5;stroke:#b8b8af;stroke-width:1.2}.house{fill:#dfded7;stroke:#777;stroke-width:1.5}.wall{fill:#d7cbbb;stroke:#534b44;stroke-width:2}.room{fill:#fff;stroke:#857c73;stroke-width:1.4}.rest{fill:#a4c5e3;stroke:#355a86;stroke-width:1.5}.person{fill:#b6d6bb;stroke:#3a7046;stroke-width:1.5}.new{fill:none;stroke:#4071a9;stroke-width:1.5;stroke-dasharray:5 4}.source{fill:#e9e2ca;stroke:#aa9057;stroke-width:1.2}.guard{fill:none;stroke:#a6946b;stroke-width:1.2}.extent{fill:none;stroke:#a32d28;stroke-width:2;stroke-dasharray:7 5}.escape{fill:none;stroke:#2d7845;stroke-width:3}.proposal{fill:none;stroke:#2d7845;stroke-width:3;stroke-dasharray:7 4}.cut{fill:none;stroke:#a32d28;stroke-width:2.5;stroke-dasharray:7 4}.carrier{fill:none;stroke:#445bae;stroke-width:2.5;stroke-dasharray:5 4}.dim{stroke:#333;stroke-width:1;fill:none}.furniture{fill:#f3d0a1;stroke:#976735;stroke-width:2}.blocked{fill:#e6b2ae;fill-opacity:.58;stroke:#a32d28;stroke-width:1.4}.bound{fill:#f6f6f3;stroke:#999;stroke-width:1.2}.floor{fill:#ebebe5;stroke:#8b8b83;stroke-width:1}.solid{fill:#a32d28;stroke:none}.end{fill:#2d7845;stroke:none}.window{stroke:#348ba2;stroke-width:5;fill:none}
`
const svg=(title,subtitle,v,height=1250)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${height}" viewBox="0 0 1600 ${height}"><style>${style}</style><defs><marker id="arr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7z" fill="#2d7845"/></marker></defs><rect width="1600" height="${height}" fill="#f4f3ee"/>${txt(28,44,title,'title')}${txt(28,76,subtitle,'subtitle')}${v}${line([28,height-38],[1572,height-38])}${txt(28,height-15,'HAD G116  ·  mm  ·  uniform scale within each plan or section  ·  conditional comparison only','footer')}${txt(1572,height-15,'NOT FOR CONSTRUCTION','failtext','text-anchor="end"')}</svg>\n`
const textlines=(x,y,ss,c='note')=>ss.map((q,i)=>txt(x,y+i*26,q,c)).join('')
export function dryReuseDrawings(r,live){
 const d=r.station,h=r.host,k=r.escape;let v=panel(24,100,590,1060,'D1  Full protected source endpoint')+panel(630,100,946,1060,'D2  Rotated operations, not buildings alone')
 const a=M(65,1070,-4000,-11600,.032)
 for(const p of live.gardenFailureBypass.groundPathEnvelope)v+=R(a,p,'source')
 for(const p of r.guardChecks.slice(0,0))v+=R(a,p.plan,'guard')
 for(const p of live.gardenFailureBypass.frontApproach.ramps)v+=R(a,p.plan,'source')
 for(const p of live.gardenFailureBypass.frontApproach.landings)v+=R(a,p.plan,'source')
 v+=R(a,[0,0,12000,12000],'house')+R(a,d.outer,'wall')+R(a,h.outer,'wall')
 v+=P(a,live.gardenFailureBypass.frontApproach.route,'escape',true)+P(a,k.sourceBypass,'escape',true)+P(a,k.hostRoute,'proposal',true)+P(a,k.stationRoute,'proposal',true)
 v+=dot(a,k.sourceFoot,'end')+dot(a,k.sourceBypass[0],'end')+T(a,[1600,14050],'Garden endpoint','label')+T(a,[3000,11200],'House 12 × 12 m')+T(a,[1000,500],'Source foot [1500, −600]')+T(a,[1100,-11100],'Full folded approach')+T(a,[-3700,-9850],'Host')
 v+=textlines(48,1100,['Source grade comparator −1800; existing land','and clear escape are not proved.'],'small')
 const b=M(695,1030,-3900,-10400,.077)
 v+=R(b,live.gardenFailureBypass.frontApproach.ramps.at(-1).plan,'source')+R(b,[800,-10300,1400,9200],'guard')
 v+=R(b,live.gardenFailureBypass.frontApproach.landings.at(-1).plan,'source')
 v+=R(b,live.gardenFailureBypass.groundPathEnvelope.at(-1),'source')
 v+=R(b,d.outer,'wall')+R(b,d.room,'room')+R(b,d.actorPortal,'person')+R(b,d.coilPortal,'rest')+R(b,d.actor,'person')+R(b,d.receiver,'rest')+R(b,d.oldRest,'rest')+R(b,d.newParkedRest,'rest')+R(b,d.newActiveRest,'new')+R(b,d.outsideOld,'rest')+R(b,d.outsideNew,'rest')
 v+=R(b,h.outer,'wall')+R(b,h.room,'room')+R(b,h.board,'rest')+R(b,h.pv,'rest')+R(b,h.boardWorking,'new')+R(b,h.pvWorking,'new')+R(b,h.dryAisle,'person')+R(b,h.approach,'person')+R(b,h.actorPortal,'person')
 for(const c of h.cargo)v+=R(b,c.rest,'rest')+P(b,c.axis,'carrier')
 v+=P(b,d.actorIngress,'escape',true)+P(b,h.bodyRoute,'escape',true)+P(b,k.hostRoute,'proposal',true)+P(b,k.stationRoute,'proposal',true)
 v+=P(b,[[-2600,-10350],[-2600,-1100]],'extent')+P(b,[[-3328,-10350],[-3328,-1100]],'extent')
 v+=dim(b,[-3328,-10000],[-2600,-10000],'728',0,-9)+dim(b,[765,-7050],[800,-7050],'35',38,0)
 v+=dim(b,[-2058,-5100],[765,-5100],'2823',0,-6)+dim(b,[-1444,-9550],[765,-9550],'2209',0,20)+dim(b,[100,-6454.5],[100,-5184.5],'1270',48,4)
 v+=T(b,[-1980,-2750],'Station')+T(b,[-1400,-9350],'Board / PV')+T(b,[810,-4200],'Flight 4','small')+T(b,[-3700,-1120],'North ↑')
 v+=txt(1170,180,'Plan keys','sub')+textlines(1170,220,['Green = actor / approach','Blue = coil / cabinet rests','Tan = retained folded access','Dashed green = proposed escape','Dashed red = source limit / need'])
 v+=txt(1170,380,'D2 result','sub')+textlines(1170,420,['8 checked territories clear','retained folded guards.','Station/host gap 1270;','east guard gap only 35.','Full route needs X−3328;','source extent ends X−2600.'])
 v+=txt(1170,610,'728 mm beyond source','failtext')+textlines(1170,646,['Not permission to use land.','Full station path intersects','parked new coil (74,800 mm²).','Foot join touches flight 4','guard reservation (130,000 mm²).'])
 v+=txt(1170,830,'Independent operation held','sub')+textlines(1170,865,['No actual west source, PV','isolation, fitted capture,','grade or dry escape proved.','Actor/cargo portals remain','separate comparison only.'])
 v+=txt(648,1128,'Do not count the folded ramp as service support; complete exit must remain physically independent.','small')
 const one=svg('Dry territory D1–D2 · preserve the folded approach','Rotation removes the old building conflicts, not the necessary escape or fitted renewal',v,1210)
 const z=r.height,u=r.localStudy,ca=r.carriers
 v=panel(24,100,795,890,'D3  Study-side cuts — retained geometry')+panel(835,100,741,890,'D4  Manual reach and alternate mechanism')
 const m=M(85,860,-150,-150,.14)
 // Source floor and exact desk/chair/emitter rects (G44); no inferred heights.
 for(const q of r.localStudy.south.sourceFloorBand?[...g44Floor]:[])v+=R(m,[q[0],q[1],q[2]-q[0],q[3]-q[1]],'floor')
 for(const q of u.preservedDeskChairEmitter)v+=R(m,q.plan,'furniture')
 for(const q of u.lowRoutes)v+=R(m,q.plan,'blocked')
 v+=P(m,[[429.5,1300],[429.5,2300]],'window')+T(m,[80,2600],'West window')+T(m,[1050,1010],'Desk')+T(m,[1080,1840],'Chair')+T(m,[680,2390],'Emitter')
 v+=T(m,[3450,2250],'Y2100','small')+T(m,[3450,1890],'Y1911.25','small')+T(m,[1800,310],'Y532.25','small')+line(m.p([1800,350]),m.p([1800,532.25]))+T(m,[2800,2410],'Cloak face')
 v+=dim(m,[680,489.5],[680,600],'110.5',-63,-18)
 v+=txt(70,190,'Source floor narrows at X680–1289.5.','note')+txt(70,218,'Gross receiver100 + adjacent setting25 =125.','note')+txt(70,246,'110.5 available → 14.5 deficit.','failtext')
 v+=txt(70,925,'Moving desk only 14.5 does not create a 650 mm operator/receiver territory.','small')
 v+=txt(70,952,'Retain windows and isolated local bore; independent reauthoring required.','small')
 const c=M(895,760,-100,-1900,.16),slope=z.planReachMm
 v+=line(c.p([-100,-1800]),c.p([860,-1800]))+line(c.p([0,-1800]),c.p([0,z.shoulderZ]))+P(c,[[0,z.shoulderZ],[slope,600]],'cut')+P(c,[[0,z.shoulderZ],[slope,750]],'carrier')
 v+=dot(c,[0,z.shoulderZ],'end')+dot(c,[slope,600],'solid')+dot(c,[slope,750],'end')
 v+=dim(c,[0,1145],[slope,1145],'570.088',0,-8)+dim(c,[slope+215,600],[slope+215,900],'300',26,0)
 v+=T(c,[15,900],'Shoulder Z900')+T(c,[slope+75,480],'M600','small')+T(c,[slope-230,570],'M750','small')+line(c.p([slope-90,630]),c.p([slope,750]))+T(c,[20,-1880],'Grade −1800')
 v+=txt(1180,190,'Rotated G115 actor','sub')+textlines(1180,228,['Reach 644.205 >600.','Independent owner trial:','645.174 >600.','Minimum local raise112.917.','Z750 trial fits manual reach','only as geometric sensitivity.'])
 v+=txt(1180,422,'Remote end release','sub')+textlines(1180,460,['Would need actual rated capture','and restraint at both ends,','fitted support, accessible controls,','tested dead state and safe failure.','No product or remote reach credit.'])
 v+=txt(1180,625,'Remaining indoor cuts','sub')+textlines(1180,665,['D6 −883 mm','D8 −5 mm','Cabinet −110 mm','Low west route hits emitter','and chair; high route not proved.'])
 v+=txt(867,865,'Z800 improves reach but crosses sill + setting envelope by 25 mm.','small')
 v+=txt(867,901,'West mouth approach collides with host approach; east carrier needs150 in35.','small')
 v+=txt(867,938,'Physical dry renewal still rejected. No added footprint.','failtext')
 const two=svg('Dry operation D3–D4 · reauthor the local Study boundary','Changing end height or remote actuation alone cannot remove the fitted path and receiving contradictions',v,1045)
 return {'wet-reuse-dry-plan':one,'wet-reuse-dry-terminal':two}
}
const {g115,g44,live}=readReuseDrySources()
const g44Floor=g44.source.geometry.studyBandsMm
if(process.argv[1]?.endsWith('wet-reuse-dry-drawings.mjs'))for(const [n,v] of Object.entries(dryReuseDrawings(compareReuseDry(g115,g44,live),live)))writeFileSync(new URL('./'+n+'.svg',import.meta.url),v)
