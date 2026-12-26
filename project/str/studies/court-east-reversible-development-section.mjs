import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {sha256SemanticFingerprint as semantic} from '../../../compiler/core/identity.ts'

const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const d=read('court-east-reversible-development-replay.json'),base=d.baseline,extended=d.controlledExtension,
 layout=read('court-east-anchor-cage-layout.json'),cage=read('court-east-anchor-cage-replay.json'),
 upper=read('court-east-upper-reverse-replay.json'),mechanical=read('court-east-mechanical-replay.json'),
 r=read('court-east-restraint-replay.json'),joined=read('court-east-joined-base-replay.json'),
 lower=read('court-east-lower-grid-transition-replay.json'),grid=read('current-house-grid.json')
const A=layout.anchor,cap=upper.checks.capture,G=base.steppedGeometry,S=base.stability,L=base.localDevelopment,
 E=extended.comparison.localDevelopment,P= r.source.portal,hold='GEOMETRY COMPARISON ONLY — NOT STRUCTURAL OR CONSTRUCTION ACCEPTANCE'
assert.equal(base.source.authoredLayout,semantic(layout),'Stale development layout')
assert.equal(base.source.retainedMechanical,semantic(mechanical),'Stale development mechanical receipt')
assert.equal(base.source.retainedTransition,semantic(lower),'Stale transition receipt')
assert.equal(extended.comparison.source.authoredLayout,semantic(extended.authoredLayout),'Stale starter extension')
assert.equal(upper.source.cageLayoutIdentity,semantic(layout),'Stale upper collar/cage interface')
assert.equal(upper.source.mechanicalRevision,mechanical.revision,'Stale upper collar/mechanical interface')
assert.equal(upper.source.joinedRevision,joined.revision,'Stale upper collector interface')
assert.equal(upper.source.restraintRevision,r.revision,'Stale upper receiver interface')
assert.deepEqual(cage.checks.insertion.shaft,layout.assembly.removableShaftBoxXYZXYZMm,'Stale outer shaft reserve')
const axis=A.axisXYMm,Yc=axis[1],shaft=cage.checks.insertion.shaft,cut=L.cutZ,
 host=r.source.floor.host.rect,plank=r.source.floor.plankZMm,opening=r.candidate.opening.rectXYXYMm,trough=r.candidate.trough,
 cl=r.candidate.cleat.boxXYZXYZMm,di=r.candidate.cleat.diaphragmBoxXYZXYZMm,main=joined.candidate.main.box,
 old=mechanical.checks.groundAccess,pc0=r.checks.receiver.existingP30Rect,pc1=r.checks.receiver.proposedHeadRect,
 p30=grid.heads.find(h=>h.id==='P30'),p37=grid.heads.find(h=>h.id==='P37'),p37XY=r.candidate.receiver.headCentreXYMm,
 route=lower.proposedLocalRearForm.comparison,haunch=route.localRearFormComparison
assert([A.upperDuctBoxXYZXYZMm,A.lowerDuctBoxXYZXYZMm,A.plateBoxXYZXYZMm,cap.body,cap.topFlange,cap.undersideCollar,cl].every(b=>b[1]<=Yc&&Yc<=b[4]),'Required stock not cut by Y plane')
assert.equal(p30.capZ[0],cut);assert.equal(p37.capZ[0],cut)
assert.equal(shaft[5],G.boundLowerShaftZ[1]);assert.equal(plank[0],G.unboundCeilingToPlankZ[1])
const roomDryX0=cage.source.roomStock.find(p=>p.id==='loggia-east-weather').rect[2],
 roomDryX1=cage.source.roomStock.find(p=>p.id==='service-spine').rect[0]
const f=n=>+n.toFixed(3),nm=n=>Number(n.toFixed(2)).toString(),z=n=>n<0?'−'+nm(-n):nm(n)
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const txt=(x,y,t,style='note',anchor='start')=>`<text x="${f(x)}" y="${f(y)}" class="${style}" text-anchor="${anchor}">${esc(t)}</text>`
const lines=(x,y,ts,style='note',gap=20,anchor='start')=>ts.map((t,i)=>txt(x,y+i*gap,t,style,anchor)).join('')
const ln=(x1,y1,x2,y2,style='rule',attrs='')=>`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${style}" ${attrs}/>`
const rec=(x1,y1,x2,y2,style,attrs='')=>`<rect x="${f(Math.min(x1,x2))}" y="${f(Math.min(y1,y2))}" width="${f(Math.abs(x2-x1))}" height="${f(Math.abs(y2-y1))}" class="${style}" ${attrs}/>`
const circle=(x,y,rad,style)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}" class="${style}"/>`
const path=(points,style,attrs='')=>`<polyline points="${points.map(p=>p.map(f).join(',')).join(' ')}" class="${style}" ${attrs}/>`
const group=(id,body)=>`<g clip-path="url(#${id})">${body}</g>`
const map=(x0,z1,ox,oy,n)=>({x:x=>ox+(x-x0)*4/n,y:z=>oy+(z1-z)*4/n,k:4/n})
const rect=(m,x0,z0,x1,z1,st,attrs='')=>rec(m.x(x0),m.y(z1),m.x(x1),m.y(z0),st,attrs)
const bx=(m,b,st,attrs='')=>rect(m,b[0],b[2],b[3],b[5],st,attrs)
const lineM=(m,x1,z1,x2,z2,st,attrs='')=>ln(m.x(x1),m.y(z1),m.x(x2),m.y(z2),st,attrs)
const leader=(m,x,z,lx,ly,msg,st='note')=>ln(m.x(x),m.y(z),lx-6,ly-5,'lead')+txt(lx,ly,msg,st)
const hdim=(m,x0,x1,py,label)=>ln(m.x(x0),py-8,m.x(x0),py+8,'dim')+ln(m.x(x1),py-8,m.x(x1),py+8,'dim')+ln(m.x(x0),py,m.x(x1),py,'dim')+txt((m.x(x0)+m.x(x1))/2,py-7,label,'small','middle')
const vdim=(m,z0,z1,px,label,anchor='middle')=>{
 const y0=m.y(z0),y1=m.y(z1)
 return ln(px-7,y0,px+7,y0,'dim')+ln(px-7,y1,px+7,y1,'dim')+ln(px,y0,px,y1,'dim')+`<text transform="translate(${f(px-8)} ${f((y0+y1)/2)}) rotate(-90)" class="small" text-anchor="${anchor}">${esc(label)}</text>`
}
const scale=(x,y,n,mm)=>ln(x,y,x+4/n*mm,y,'scale')+ln(x,y-5,x,y+5,'scale')+ln(x+4/n*mm,y-5,x+4/n*mm,y+5,'scale')+txt(x+2/n*mm,y-9,mm+' mm','small','middle')
const chord=(xy,diam)=>Math.sqrt((diam/2)**2-(Yc-xy[1])**2)
const shaftChord1=chord(p37XY,p37.shaftDiameter),shaftChord0=chord(p30.xy,p30.shaftDiameter)
assert(Number.isFinite(shaftChord1)&&Number.isFinite(shaftChord0))
const arcAt=(s,t)=>{
 if(s.kind==='line')return s.a.map((v,i)=>v+(s.b[i]-v)*t)
 const u=s.a.map((v,i)=>v-s.centre[i]),n=s.normal,v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],q=s.sweepRad*t
 return s.centre.map((x,i)=>x+Math.cos(q)*u[i]+Math.sin(q)*v[i])
}
const barPath=(m,b,st,attrs='')=>path(b.segments.flatMap(s=>Array.from({length:s.kind==='line'?2:17},(_,i)=>{
 const p=arcAt(s,i/(s.kind==='line'?1:16));return[m.x(p[0]),m.y(p[2])]
})),st,attrs)

// A. True vertical cut through the tie. Only the authored lower outer shaft
// reservation is outlined; no invented empty clear shaft or soil/base.
const M=map(7180,3950,91,170,22),outlineZ=-1080
const groundLayers=m=>{
 let q='',top=0
 for(const [id,thick] of [['stone',15],['screed',65],['glass',100],['concrete',200]]){
  q+=rect(m,roomDryX0,top-thick,roomDryX1,top,id)
  top-=thick
 }
 return q
}
const caps=m=>rect(m,pc0[0],cut,pc1[2],p37.capZ[1],'concrete')+
 lineM(m,pc1[0],cut,pc1[0],p37.capZ[1],'axis')+
 lineM(m,pc0[2],cut,pc0[2],p37.capZ[1],'axis')
const actualShaft=(m,xy,ch,low)=>rect(m,xy[0]-ch,low,xy[0]+ch,cut,'concrete','stroke="none"')+
 lineM(m,xy[0]-ch,cut,xy[0]-ch,low,'cut')+lineM(m,xy[0]+ch,cut,xy[0]+ch,low,'cut')+
 path([[m.x(xy[0]-ch),m.y(low)+3],[m.x(xy[0]-ch*.35),m.y(low)-3],[m.x(xy[0]+ch*.35),m.y(low)+3],[m.x(xy[0]+ch),m.y(low)-3]],'break')
const upperCut=m=>{
 const wall=P.end.wallCoreXMm,pad=P.end.padXYXYMm
 let a=rect(m,wall[0],-180,wall[1],P.end.padTopZMm,'masonry')
 a+=rect(m,pad[0],P.end.padBottomZMm,pad[2],P.end.padTopZMm,'concrete')
 a+=rect(m,7180,P.steelBottomZMm,P.end.steelContactXYXYMm[2],P.steelTopZMm,'steel')
 a+=rect(m,host[0],plank[0],host[2],plank[1],'concrete')
 a+=rect(m,trough.rectXYXYMm[0],plank[1]-trough.depthMm,trough.rectXYXYMm[2],plank[1],'void')
 a+=rect(m,opening[0],plank[0],opening[2],plank[1],'void')
 a+=bx(m,cl,'trial')+bx(m,di,'trial')+bx(m,cap.body,'trial')+bx(m,cap.topFlange,'tension')+bx(m,cap.undersideCollar,'compression')
 for(const s of joined.candidate.seats)if(s.box[1]<=Yc&&Yc<=s.box[4])a+=bx(m,s.box,'bearing')
 a+=bx(m,main,'bearing')+rect(m,main[0],main[5],main[3],r.source.floor.firstFflMm,'mortar')
 a+=rect(m,r.source.upperCoreRect[0],r.source.floor.firstFflMm,r.source.upperCoreRect[2],3950,'masonry')
 return a
}
const anchorCut=m=>bx(m,A.upperDuctBoxXYZXYZMm,'void')+bx(m,A.lowerDuctBoxXYZXYZMm,'void')+
 rect(m,axis[0]-A.rodDiameterMm/2,A.rodZMm[0],axis[0]+A.rodDiameterMm/2,A.rodZMm[1],'tension')+
 bx(m,A.plateBoxXYZXYZMm,'trial')+bx(m,A.upperNutBoxXYZXYZMm,'compression')+bx(m,A.lowerNutBoxXYZXYZMm,'tension')
const unionCut=m=>{
 const du=mechanical.candidate.union.sleeveSquare,dn=mechanical.candidate.union.jamNutSquare
 return rect(m,axis[0]-du/2,old.sleeveFinalZ[0],axis[0]+du/2,old.sleeveFinalZ[1],'metal')+
 [old.lowerNutZ,old.upperNutZ].map(zs=>rect(m,axis[0]-dn/2,zs[0],axis[0]+dn/2,zs[1],'steel')).join('')
}
const body=m=>rect(m,axis[0]-mechanical.candidate.upper.rodDiameter/2,old.rodZ[0],axis[0]+mechanical.candidate.upper.rodDiameter/2,old.rodZ[1],'tension')+
 lineM(m,axis[0]-G.bodyDiameterMm/2,G.stepZ[0],axis[0]-G.bodyDiameterMm/2,G.stepZ[1],'rejectedGauge')+
 lineM(m,axis[0]+G.bodyDiameterMm/2,G.stepZ[0],axis[0]+G.bodyDiameterMm/2,G.stepZ[1],'rejectedGauge')
const sump=m=>rect(m,7500,grid.crossBeams['rear-E'].z[0],9203,grid.crossBeams['rear-E'].z[1],'concrete')+caps(m)+groundLayers(m)
const mainArt=group('mainClip',sump(M)+actualShaft(M,p30.xy,shaftChord0,outlineZ)+actualShaft(M,p37XY,shaftChord1,outlineZ)+upperCut(M)+
 bx(M,shaft,'reserve')+body(M)+anchorCut(M)+unionCut(M)+
 lineM(M,roomDryX0,r.source.floor.groundCeilingMm,roomDryX1,r.source.floor.groundCeilingMm,'datum')+
 lineM(M,7180,0,9203,0,'datum')+
 lineM(M,axis[0],G.unboundCeilingToPlankZ[0],axis[0],G.unboundCeilingToPlankZ[1],'unbound'))
let panelA=txt(50,135,'A  Continuous reversible path / X–Z section','section')+
 txt(50,158,`1:22 at A3 · true cut Y${nm(Yc)} · ground FFL Z0 · local crop`,'note')+mainArt
const mainCallouts=[
 [7880,3683,505,183,['Captured upper module',`${upper.candidate.collar.squareMm}×${upper.candidate.collar.squareMm}×${upper.candidate.collar.depthMm} underside collar`,'Top flange T+ / lower collar T−']],
 [8100,3530,505,261,['P1 retained, formed through opening',`${opening[2]-opening[0]} × ${opening[3]-opening[1]} · joined gravity collector above`]],
 [8190,r.source.floor.groundCeilingMm,505,319,[`Ground ceiling Z${r.source.floor.groundCeilingMm}`,`Flat upper ceiling Z${r.evidence.ownerUpperFlatCeilingZMm} outside crop`]],
 [axis[0],3070,505,384,['Unbound upper dry route',`Z${G.unboundCeilingToPlankZ[0]}–${G.unboundCeilingToPlankZ[1]}`,'Not a proven clear lining / penetration']],
 [axis[0]+14,2150,505,476,[`Ø20 baseline; Ø${G.bodyDiameterMm} stepped trial rejected`,`Shoulders Z${nm(G.stepZ[0])} / ${nm(G.stepZ[1])}`,`Ø${G.bodyDiameterMm}: ${z(G.shaftOuterEnvelopeBudgetWithAdditionalKeyPlayMm)} mm after added key play`,`Ø${d.smallerStemOuterOnly.comparison.bodyDiameterMm}: +${nm(d.smallerStemOuterOnly.comparison.shaftOuterEnvelopeBudgetWithAdditionalKeyPlayMm)} mm outer budget only`,'No clear lining or lateral guide credited']],
 [shaft[3],1550,505,600,[`${shaft[3]-shaft[0]} × ${shaft[4]-shaft[1]} outer shaft reservation`,`Z${shaft[2]}–${shaft[5]} only; liner/fixings unbound`]],
 [axis[0],500,505,794,['Lower union and two jam nuts',`40 square sleeve Z${old.sleeveFinalZ.join('–')}`,`First-fix access panel Z${old.openPanelZ.join('–')}`]],
 [axis[0],-535,505,951,['Positive lower plate; twin nut envelopes','See B. No ground resistance assigned.']]
]
for(const [x,zz,lx,ly,msg] of mainCallouts){panelA+=ln(M.x(x),M.y(zz),lx-7,ly-5,'lead')+lines(lx,ly,msg,'note',18)}
panelA+=vdim(M,S.freeZ[0],S.freeZ[1],447,`Free stem ${nm(S.freeLengthMm)} mm`)+
 txt(83,M.y(r.source.floor.firstFflMm)-6,'Z'+r.source.floor.firstFflMm,'small')+txt(83,M.y(r.source.floor.groundCeilingMm)-6,'Z'+r.source.floor.groundCeilingMm,'small')+
 txt(83,M.y(0)-6,'Z0','small')+txt(83,M.y(cut)-7,'Z'+z(cut),'small')+
 scale(90,1103,22,500)+txt(320,1107,'Cut masonry core / actual dry boundary held','small')

// B. Local lower receiver (same actual Y plane). Draw the exact heads and
// straight H8 crossings; nearby H22/H20 centreline projections are dashed,
// not misrepresented as cut bars. Cap/shaft bases and full inventory unbound.
const N=map(7700,40,868,195,6),detailLow=-1060,starters=layout.bars.filter(b=>['P37-H22-0','P37-H22-3'].includes(b.id)),headRows=layout.ring.barHeads.filter(h=>starters.some(b=>b.id===h.barId))
let detailArt=sump(N)+actualShaft(N,p37XY,shaftChord1,detailLow)+anchorCut(N)+bx(N,haunch,'gauge')
detailArt+=barPath(N,{segments:route.route.segments},'projH20',`stroke-width="${route.candidate.diameterMm*N.k}"`)
for(const b of starters){
 assert(b.segments.every(s=>Math.abs(s.a[1]-Yc)>b.diameterMm/2&&Math.abs(s.b[1]-Yc)>b.diameterMm/2),'Projected starter now cuts plane; change renderer')
 detailArt+=barPath(N,b,'projH22',`stroke-width="${b.diameterMm*N.k}"`)
 const eb=extended.authoredLayout.bars.find(q=>q.id===b.id),a=eb.segments[0].a,p=b.segments[0].a
 detailArt+=lineM(N,a[0],a[2],p[0],p[2],'extension',`stroke-width="${b.diameterMm*N.k}"`)
}
for(const h of headRows){const half=chord(h.xyMm,h.diameterMm);detailArt+=rect(N,h.xyMm[0]-half,h.zMm[0],h.xyMm[0]+half,h.zMm[1],'barCut')}
const hoop=layout.bars.filter(b=>b.kind==='hoop'&&b.headId==='P37')
for(const b of hoop){
 const hit=b.segments.filter(s=>s.kind==='line'&&Math.abs(s.a[0]-s.b[0])<1e-8&&Math.min(s.a[1],s.b[1])<Yc&&Math.max(s.a[1],s.b[1])>Yc)
 // Other inclined crossings in changed hoop forms remain undrawn rather
 // than invent a circle when a different finite cut shape is required.
 for(const s of hit)detailArt+=circle(N.x(s.a[0]),N.y(s.a[2]),b.diameterMm*N.k/2,'barCut')
}
let panelB=txt(830,135,'B  Common cap, opposed anchor, starter development','section')+
 txt(830,158,`1:6 at A3 · same Y${nm(Yc)} cut · H22 and H20 shown in dashed projection`,'note')+
 group('detailClip',detailArt)+
 lineM(N,7700,cut,8400,cut,'datum')+
 txt(875,N.y(-180)-6,'Z−180 slab top','small')+txt(875,N.y(cut)-7,'Z'+z(cut)+' P37 cut-off','small')+
 txt(874,N.y(-245),'P30 cap continues west','small')+
 hdim(N,pc1[0],pc1[2],193,`${pc1[2]-pc1[0]} cap X`)+
 hdim(N,p37XY[0]-shaftChord1,p37XY[0]+shaftChord1,948,nm(2*shaftChord1)+' cut chord')+
 txt(875,976,'Ø'+p37.shaftDiameter+' shaft · base / continuation UNKNOWN','hold')+
 vdim(N,cut,L.rows[0].headUndersideZ,1350,`${nm(L.rows[0].capAboveCutCentrelineMm)} nominal / ${nm(L.minimumCapCentrelineAfterSettingMm)} adverse`)+
 vdim(N,L.rows[0].bottomZ,cut,1350,`${nm(L.rows[0].shaftBelowCutCentrelineMm)} nominal / ${nm(L.minimumShaftCentrelineAfterSettingMm)} adverse`)+
 scale(872,1011,6,100)
const detailCalls=[
 [7880,-185,1372,222,[`Upper duct ${A.upperDuctBoxXYZXYZMm[3]-A.upperDuctBoxXYZXYZMm[0]} × ${A.upperDuctBoxXYZXYZMm[4]-A.upperDuctBoxXYZXYZMm[1]}`,'Slab / dry layers cut']],
 [7880,-390,1372,284,[`${A.lowerDuctBoxXYZXYZMm[3]-A.lowerDuctBoxXYZXYZMm[0]} × ${A.lowerDuctBoxXYZXYZMm[4]-A.lowerDuctBoxXYZXYZMm[1]} lower neck`,'Seal and trimmers held']],
 [7880,-535,1372,385,[`${A.plateBoxXYZXYZMm[3]-A.plateBoxXYZXYZMm[0]}×${A.plateBoxXYZXYZMm[4]-A.plateBoxXYZXYZMm[1]}×${A.plateBoxXYZXYZMm[5]-A.plateBoxXYZXYZMm[2]} anchor plate`,'Twin Ø40 nut envelopes','Opposed bearing only']],
 [8188.25658,-278,1372,465,[`Ø${headRows[0].diameterMm} × ${headRows[0].zMm[1]-headRows[0].zMm[0]} head`,'Actual chord in Y cut']],
 [8015.7434,-545,1372,542,[`H22 projection +${nm(starters[1].segments[0].a[1]-Yc)} Y`,'Not a bar through this plane']],
 [8330,-565,1372,617,[`H20 projection Y${route.candidate.y}`,'Haunch trial; bond held']],
 [8070,-880,1372,718,['Actual P37 cap cut-off Z−750','Shaft extends beyond detail']]
]
for(const [x,zz,lx,ly,msg] of detailCalls)panelB+=ln(N.x(x),N.y(zz),lx-7,ly-5,'lead')+lines(lx,ly,msg,'small',18)

// C. Bottom of the H22/lowest H8 detail at 1:2. This is a projection of
// the nearest off-plane starter with actual hoop crossing: not a false
// statement of physical bar intersection.
const west=starters.find(b=>b.id==='P37-H22-3'),bext=extended.authoredLayout.bars.find(q=>q.id===west.id),wx=west.segments[0].a[0],
 lowHoop=hoop.reduce((a,b)=>a.segments[0].a[2]<b.segments[0].a[2]?a:b),
 firstH8=lowHoop.segments.find(s=>s.kind==='line'&&Math.abs(s.a[0]-s.b[0])<1e-8&&s.a[0]<wx&&Math.min(s.a[1],s.b[1])<Yc&&Math.max(s.a[1],s.b[1])>Yc),
 I=map(wx-32,-980,1392,805,2),bz=west.segments[0].a[2],ez=bext.segments[0].a[2],hz=lowHoop.segments[0].a[2]
assert(firstH8&&bz-ez===extended.extraP37StarterLengthMm)
panelB+=txt(1372,775,'C  Lowest link / end projection','key')+txt(1372,793,'1:2 at A3 · H22 dashed','small')+
 group('insetClip',lineM(I,wx,-980,wx,bz,'projH22',`stroke-width="${west.diameterMm*I.k}"`)+lineM(I,wx,bz,wx,ez,'extension',`stroke-width="${west.diameterMm*I.k}"`)+circle(I.x(firstH8.a[0]),I.y(hz),lowHoop.diameterMm*I.k/2,'barCut'))+
 ln(I.x(wx),I.y(bz),1515,I.y(bz),'dim')+ln(I.x(wx),I.y(ez),1515,I.y(ez),'dim')+
 txt(1520,I.y(hz)-6,`H8 Z${z(hz)}`,'small')+txt(1520,I.y(bz)+4,`Z${z(bz)}`,'small')+txt(1520,I.y(ez)+4,`Z${z(ez)}`,'small')+
 textSafe()
function textSafe(){return lines(1372,916,[`+${extended.extraP37StarterLengthMm} mm nonadopted extension`,
 `Lowest link adverse reserve ${nm(L.lowestLinkEndReserveMm)} → ${nm(E.lowestLinkEndReserveMm)}`,
 `Shaft length ${nm(L.minimumShaftCentrelineAfterSettingMm)} → ${nm(E.minimumShaftCentrelineAfterSettingMm)} adverse`,
 `Cap length remains ${nm(E.minimumCapCentrelineAfterSettingMm)} adverse`],'small',18)}

const sourceName=n=>createHash('sha256').update(readFileSync(new URL(n,import.meta.url))).digest('hex').slice(0,12)
const legend=rec(1032,86,1048,99,'concrete')+txt(1056,98,'cut concrete','small')+ln(1164,93,1186,93,'projH22')+txt(1193,98,'projected stock','small')+ln(1320,93,1342,93,'extension','stroke-width="4"')+txt(1350,98,'trial extension','small')+ln(1475,93,1500,93,'reserve')+txt(1507,98,'reservation','small')
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188">
<title>Court east reversible bearing path and lower receiver development</title>
<defs><pattern id="rc" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V11" stroke="#b8c3c9" stroke-width="1.1"/></pattern><pattern id="brick" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M0 0H14 M7 0V5 M0 5H14 M0 5V10" fill="none" stroke="#ccbca4" stroke-width=".8"/></pattern>
<clipPath id="mainClip"><rect x="91" y="170" width="${f(M.x(9203)-91)}" height="${f(M.y(outlineZ)-170+5)}"/></clipPath>
<clipPath id="detailClip"><rect x="868" y="195" width="${f(N.x(8400)-868)}" height="${f(N.y(detailLow)-195+4)}"/></clipPath>
<clipPath id="insetClip"><rect x="1386" y="803" width="125" height="80"/></clipPath>
<style>
text{font-family:Arial,Helvetica,sans-serif;fill:#243642} .title{font-size:29px;font-weight:700;letter-spacing:.2px}.sub{font-size:15px}.section{font-size:20px;font-weight:700}.key{font-size:15px;font-weight:700}.note{font-size:15px}.small{font-size:13px}.hold{font-size:13px;fill:#a33b2c;font-weight:700}.rule{stroke:#bec9ce;stroke-width:1;fill:none}.lead{stroke:#60717b;stroke-width:.9;fill:none}.dim{stroke:#60717b;stroke-width:1;fill:none}.datum{stroke:#506572;stroke-width:1.1;stroke-dasharray:7 4;fill:none}.axis{stroke:#637783;stroke-width:1.3;stroke-dasharray:3 4;fill:none}.break{stroke:#586e78;stroke-width:1.2;fill:none}.cut{stroke:#60717b;stroke-width:1.1;fill:none}.scale{stroke:#243642;stroke-width:1.5}.concrete{fill:url(#rc);stroke:#8799a3;stroke-width:1}.masonry{fill:url(#brick);stroke:#a58f6a;stroke-width:.9}.steel{fill:#405968;stroke:#243642;stroke-width:.8}.bearing{fill:#b7d1c2;stroke:#367259;stroke-width:1}.mortar{fill:#d9c9aa;stroke:#a58f6a;stroke-width:.6}.trial{fill:#314f63;stroke:#263f51;stroke-width:.8}.tension{fill:#274e64;stroke:#193b4c;stroke-width:.65}.compression{fill:#b56c29;stroke:#814b1d;stroke-width:.65}.metal{fill:#839ea9;stroke:#345565;stroke-width:1}.glass{fill:#d5e7e8;stroke:#849da0;stroke-width:.5}.stone{fill:#899b9f;stroke:#60717b;stroke-width:.5}.screed{fill:#dedad0;stroke:#979384;stroke-width:.7}.void{fill:white;stroke:#60717b;stroke-width:.9}.reserve{fill:none;stroke:#0b807b;stroke-width:1.4;stroke-dasharray:5 3}.gauge{fill:none;stroke:#14817c;stroke-width:1.1;stroke-dasharray:5 3}.rejectedGauge{fill:none;stroke:#a33b2c;stroke-width:1.1;stroke-dasharray:5 3}.unbound{fill:none;stroke:#ad7049;stroke-width:1;stroke-dasharray:5 5}.projH22{fill:none;stroke:#a33b2c;stroke-dasharray:8 5;stroke-linecap:butt;stroke-linejoin:round}.projH20{fill:none;stroke:#ad8757;stroke-dasharray:6 4;stroke-linecap:butt;stroke-linejoin:round}.extension{stroke:#16817a;stroke-dasharray:2 2;fill:none;stroke-linecap:butt}.barCut{fill:#a33b2c;stroke:#6e271d;stroke-width:.8}
</style></defs>
<rect width="1680" height="1188" fill="white"/>
${txt(50,45,'COURT EAST   |   REVERSIBLE BEARING PATH & LOWER DEVELOPMENT','title')}
${txt(50,72,'STR-FLOOR-PORTAL · portal-court/east through east-gallery-north/P1 · authored /10 geometry and signed local comparisons','sub')}
${txt(50,97,hold,'hold')}${legend}
${ln(50,112,1630,112)}${ln(814,124,814,1116)}
${panelA}${panelB}
${txt(830,1040,`Ø20 pin ideal ${nm(S.gross20IdealPinnedCriticalKn)} kN; Ø${d.smallerStemOuterOnly.comparison.bodyDiameterMm} Rayleigh upper bound ${nm(d.smallerStemOuterOnly.stability.steppedIdealPinnedRayleighUpperBoundKn)} kN (comparison only).`,'small')}
${txt(830,1060,'Not safe resistance: actual signed compression, roots, stiffness, imperfections, movement and shaft clearance held.','small')}
${txt(830,1080,`${base.gridDevelopment.westEastStraightBeyondCapsNominalMm[0]} mm straight grid space beyond caps ≠ development; actual head attachment, bar anchorage and all site resistance held.`,'small')}
${ln(50,1122,1630,1122)}
${txt(50,1144,`Source receipts SHA256 (prefix): development ${sourceName('court-east-reversible-development-replay.json')} · upper capture ${sourceName('court-east-upper-reverse-replay.json')} · cage ${sourceName('court-east-anchor-cage-replay.json')}`,'small')}
${txt(50,1165,'Scale only at exact A3 landscape size; all dimensions in mm. Undrawn projected bars and receiver continuation not inferred.','small')}
</svg>\n`
const out=new URL('court-east-reversible-development-section.svg',import.meta.url)
if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),svg,'Stale reversible development section')
else writeFileSync(out,svg)
