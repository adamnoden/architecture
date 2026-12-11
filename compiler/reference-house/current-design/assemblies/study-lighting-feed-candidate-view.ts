import type {compareFirstLightingLining} from './first-lighting-lining.js'
import type {deriveFirstLightingRenewalOperation} from './first-lighting-renewal-operation.js'
type Input={profile:ReturnType<typeof compareFirstLightingLining>['profile'];renewalOperation:ReturnType<typeof deriveFirstLightingRenewalOperation>;designDigest:string}
const esc=(v:unknown)=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;')
const f=(v:number)=>Number(v.toFixed(3))
/** All physical geometry comes from the owning lining and renewal results. */
export function drawStudyFeedCandidate(r:Input){
 const p=r.profile,o=r.renewalOperation,t=o.finiteTipTransit,g=o.faceRelease
 const tx=(x:number,y:number,v:unknown,size=3.1,col='#283638')=>`<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${col}">${esc(v)}</text>`
 const line=(x:number,y:number,xx:number,yy:number,col='#53676c',dash='')=>`<path d="M${f(x)} ${f(y)}L${f(xx)} ${f(yy)}" fill="none" stroke="${col}" stroke-width=".3"${dash?` stroke-dasharray="${dash}"`:''}/>`
 const rect=(x:number,y:number,w:number,h:number,fill:string,stroke='#53676c',dash='')=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" stroke="${stroke}" stroke-width=".3"${dash?` stroke-dasharray="${dash}"`:''}/>`
 const circle=(x:number,y:number,rad:number,fill:string,stroke='#53676c')=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}" fill="${fill}" stroke="${stroke}" stroke-width=".3"/>`
 const poly=(pts:readonly(readonly number[])[],fill:string)=>`<polygon points="${pts.map(v=>v.map(f).join(',')).join(' ')}" fill="${fill}" stroke="#53676c" stroke-width=".25"/>`
 const dim=(a:number,z:number,y:number,label:string)=>line(a,y,z,y)+line(a,y-1.5,a,y+1.5)+line(z,y-1.5,z,y+1.5)+tx((a+z)/2-label.length*.7,y-2,label,2.8)
 const X=(y:number)=>48+y-p.fullWallYMm[0]!,Y=(rad:number)=>102-rad
 let out=tx(15,17,'A replaceable feed needs a lining that can actually come off',6.2)
 out+=tx(15,26,'CANDIDATE · existing top face, normal-only release · protected raw stock first; bare MI seated afterwards',3.3,'#8a5132')
 out+=tx(15,35,`${g.faceId} · Study north feed X ${p.axisXZMm[0]} / Z ${p.axisXZMm[1]} mm`,2.8)
 out+=tx(15,47,'01  Same masonry; shaped lining guide',4.1)
 out+=dim(X(p.fullWallYMm[0]!),X(p.fullWallYMm[1]!),59,`${f(p.fullWallYMm[1]!-p.fullWallYMm[0]!)} mm complete wall`)
 out+=dim(X(p.coreYMm[0]!),X(p.coreYMm[1]!),69,`${f(p.coreYMm[1]!-p.coreYMm[0]!)} mm core / ${p.coreBoreDiameterMm} mm retained bore`)
 for(const side of [-1,1]){
  for(const piece of p.liningOpenings){const y0=side<0?78:126;out+=poly([[X(piece.fromYMm),y0],[X(piece.toYMm),y0],[X(piece.toYMm),Y(side*piece.requiredOpeningDiameterMm[1]!/2)],[X(piece.fromYMm),Y(side*piece.requiredOpeningDiameterMm[0]!/2)]],'#d6bd9c')}
  out+=poly([[X(p.coreYMm[0]!),side<0?78:126],[X(p.coreYMm[1]!),side<0?78:126],[X(p.coreYMm[1]!),Y(side*p.coreBoreDiameterMm/2)],[X(p.coreYMm[0]!),Y(side*p.coreBoreDiameterMm/2)]],'#c5ceca')
  const outer=p.outerPieces!.flatMap(v=>[[X(v.fromYMm),Y(side*v.outerRadiusMm[0])],[X(v.toYMm),Y(side*v.outerRadiusMm[1])]]),inner=p.pieces.flatMap(v=>[[X(v.fromYMm),Y(side*v.clearRadiusMm[0])],[X(v.toYMm),Y(side*v.clearRadiusMm[1])]])
  out+=poly([...outer,...inner.reverse()],'#687f7e')
 }
 out+=line(16,102,277,102,'#a9865e','2 1')
 const centres=[t.endCentreMm[1]!, (t.startCentreMm[1]!+t.endCentreMm[1]!)/2,t.startCentreMm[1]!]
 for(const [i,c]of centres.entries())out+=rect(X(c-t.lengthMm/2),102-t.diameterMm/2,t.lengthMm,t.diameterMm,i===1?'#d6e4dc':'none','#245f58',i===1?'':'1.5 1')
 out+=line(X(t.startCentreMm[1]!),136,X(t.endCentreMm[1]!),136,'#245f58')+line(X(t.endCentreMm[1]!),136,X(t.endCentreMm[1]!)+3,134,'#245f58')+line(X(t.endCentreMm[1]!),136,X(t.endCentreMm[1]!)+3,138,'#245f58')
 out+=tx(18,145,`${t.diameterMm} × ${t.lengthMm} mm finite tip: Y ${f(t.startCentreMm[1]!)} → ${f(t.endCentreMm[1]!)}; straight translation at roomward work pose.`,2.9)
 out+=tx(18,152,`Approach reserve ${f(t.approachReserveMm)} mm / exit ${f(t.exitReserveMm)} mm / profile radial reserve ${f(t.profileReserveMm)} mm.`,2.9)
 out+=tx(18,159,'Section 1:1 at A3. Envelope is authored; a documented pulling head and fabricated guide remain absent.',2.8)
 out+=tx(298,48,'02  Sequence and limits',4.1)
 const notes=['Isolate, lock and prove dead.','Open the existing local face.','Support retained cables and services.','Disconnect and cut spent MI for scrap.','Feed protected new raw stock straight.','Remove tip at accessible dry work end.','Then seat the bare cable through bends.','Remake matched ends; restore and test.']
 notes.forEach((n,i)=>out+=tx(298,59+i*8,`${i+1}. ${n}`,2.9))
 out+=tx(298,131,'Tip stage → bare seating: transfer NOT PROVED.',2.8,'#973f31')
 out+=tx(298,139,'No proof of progressive forming between stages.',2.8)
 out+=tx(298,147,'Tip force / moisture protection: unqualified.',2.8)
 out+=tx(298,155,'Guide joints / boundary seals: unqualified.',2.8)
 out+=line(15,166,405,166)
 out+=tx(15,177,'03  Existing lift traps the face',4.1)+tx(218,177,'04  Same face; local normal-release proposal',4.1)
 const box=g.faceBoxXZMm,scale=.23,fx=(x:number)=>23+(x-box[0]!)*scale,fz=(z:number)=>239-(z-box[1]!)*scale,faceW=(box[2]!-box[0]!)*scale,faceH=(box[3]!-box[1]!)*scale
 out+=rect(fx(box[0]!),fz(box[3]!),faceW,faceH,'#d6bd9c')+rect(fx(box[0]!),fz(box[3]!+g.baseline.liftMm),faceW,faceH,'none','#a44b3a','1.5 1')
 for(const h of g.holes){out+=circle(fx(h.centreXZMm[0]!),fz(h.centreXZMm[1]!),h.bodyRadiusMm*scale,'#687f7e')+circle(fx(h.centreXZMm[0]!),fz(h.centreXZMm[1]!+g.baseline.liftMm),h.apertureDiameterMm/2*scale,'none','#a44b3a')}
 out+=circle(fx(g.socketGuide.centreMm[0]!),fz(g.socketGuide.centreMm[2]!),g.socketGuide.outerDiameterMm/2*scale,'#687f7e')
 out+=tx(132,190,`Lift ${g.baseline.liftMm} mm; then draw ${g.baseline.drawMm} mm.`,3)
 g.baseline.checks.forEach((c,i)=>out+=tx(132,199+i*8,`${c.id}: ${f(c.reserveMm)} mm nominal`,2.8,'#973f31'))
 out+=tx(23,250,`Existing face ${f(box[2]!-box[0]!)} × ${f(box[3]!-box[1]!)} × ${g.movingFaceThicknessMm} mm.`,2.9)
 out+=tx(23,258,'Red: proposed movement of the existing hung face; clashes retained.',2.8)
 const draw=g.proposal.drawMm,n0=g.skinYMm[0]!,n1=g.skinYMm[1]!,NX=(v:number)=>280+(v-n0),nz=209,light=g.holes.find(h=>h.id==='lighting')!
 for(const shift of [0,-draw]){out+=rect(NX(n0+shift),nz-22,n1-n0,22-light.apertureDiameterMm/2,shift===0?'#d6bd9c':'none','#53676c',shift===0?'':'1 1')+rect(NX(n0+shift),nz+light.apertureDiameterMm/2,n1-n0,22-light.apertureDiameterMm/2,shift===0?'#d6bd9c':'none','#53676c',shift===0?'':'1 1')}
 out+=rect(NX(p.fullWallYMm[0]!),nz-light.bodyRadiusMm,p.coreYMm[0]!-p.fullWallYMm[0]!,light.bodyRadiusMm*2,'none','#245f58','1 1')+line(NX(n0),237,NX(n0-draw),237,'#245f58')
 out+=dim(NX(n0-draw),NX(n0),246,`${draw} mm normal draw / zero lift`)
 out+=tx(313,190,`${f(light.apertureDiameterMm)} mm cylindrical opening`,2.9)
 out+=tx(313,198,`through full ${g.movingFaceThicknessMm} mm moving face.`,2.9)
 out+=tx(313,210,'Existing stopped joints remain visible.',2.8)
 out+=tx(313,218,'Accessible ordinary screw heads replace',2.8)+tx(313,225,'the local lift retention; no new hatch.',2.8)
 const miniature=.12,mx=(x:number)=>345+(x-box[0]!)*miniature,mz=(z:number)=>256-(z-box[1]!)*miniature
 out+=rect(mx(box[0]!),mz(box[3]!),faceW/scale*miniature,faceH/scale*miniature,'#d6bd9c')
 for(const h of g.holes)out+=circle(mx(h.centreXZMm[0]!),mz(h.centreXZMm[1]!),h.apertureDiameterMm/2*miniature,'#fffdf7')
 for(const q of g.proposal.fixingPointsXZMm)out+=circle(mx(q[0]!),mz(q[1]!),.55,'#687f7e')
 out+=tx(313,264,'Visible heads; fixed finish would hide this access.',2.6)
 out+=tx(218,258,'Local aperture checks only; full scene sweep / fixing / handling unqualified.',2.8)
 out+=line(15,267,405,267)+tx(15,278,`Geometry candidate: ${o.necessaryGeometry?'necessary checks pass':'REJECTED'} · no electrical / supplied hardware / owner aesthetic acceptance`,3.1,'#8a5132')
 out+=tx(15,288,`Source ${r.designDigest} · preserve the intact-termination rejection as a separate control`,2.6)
 return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" data-source-digest="${r.designDigest}" role="img" aria-labelledby="title desc"><title id="title">Study lighting feed raw-stock renewal candidate</title><desc id="desc">Same-source shaped sleeve, complete finite tip translation and existing-face release comparison; geometric candidate only.</desc><style>text{font-family:Arial,sans-serif}</style><rect width="420" height="297" fill="#fffdf7"/>${out}</svg>\n`
}
