import type {deriveFirstLightingFeedProposal} from './first-lighting-renewal-operation.js'
type Result=ReturnType<typeof deriveFirstLightingFeedProposal>
const esc=(v:unknown)=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;')
const f=(v:number)=>Number(v.toFixed(3))
/** Presentation only: all physical dimensions and paths come from the owning check. */
export function drawStudyFeedCandidate(r:Result){
 const p=r.ordinaryProfile,t=r.finiteTipTransit,s=r.selectedInstalled
 const tx=(x:number,y:number,v:unknown,size=3.1,col='#263a3b')=>`<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${col}">${esc(v)}</text>`
 const line=(x:number,y:number,xx:number,yy:number,col='#52696b',dash='')=>`<path d="M${f(x)} ${f(y)}L${f(xx)} ${f(yy)}" fill="none" stroke="${col}" stroke-width=".3"${dash?` stroke-dasharray="${dash}"`:''}/>`
 const rect=(x:number,y:number,w:number,h:number,fill:string,col='#52696b',dash='')=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" stroke="${col}" stroke-width=".3"${dash?` stroke-dasharray="${dash}"`:''}/>`
 const dim=(a:number,z:number,y:number,label:string)=>line(a,y,z,y)+line(a,y-1.5,a,y+1.5)+line(z,y-1.5,z,y+1.5)+tx((a+z)/2-label.length*.65,y-2,label,2.8)
 const X=(y:number)=>48+y-p.fullWallYMm[0]!,cy=99
 let out=tx(15,18,'Replace the feed; leave the room lining in place',6.4)
 out+=tx(15,27,'PRE-SITE CHOICE · ordinary straight sleeve · upper cable bow above the closed service station',3.5)
 out+=tx(15,36,'Two necessary geometric stages are checked. Transfer, pulling hardware and electrical qualification remain unproved.',3,'#9a4933')
 out+=tx(15,49,'01  Feed protected raw stock through the accessible mouth',4.1)
 out+=dim(X(p.fullWallYMm[0]!),X(p.fullWallYMm[1]!),61,`${f(p.fullWallYMm[1]!-p.fullWallYMm[0]!)} mm complete wall`)
 out+=dim(X(p.coreYMm[0]!),X(p.coreYMm[1]!),71,`${f(p.coreYMm[1]!-p.coreYMm[0]!)} mm masonry core / ${p.boreDiameterMm} mm bore`)
 for(const [a,z,fill,opening]of [[p.fullWallYMm[0]!,p.coreYMm[0]!,'#d8be9c',p.mouthMm],[p.coreYMm[0]!,p.coreYMm[1]!,'#c5cfcb',p.boreDiameterMm],[p.coreYMm[1]!,p.fullWallYMm[1]!,'#d8be9c',p.mouthMm]]as const){out+=rect(X(a),80,z-a,cy-opening/2-80,fill)+rect(X(a),cy+opening/2,z-a,121-cy-opening/2,fill)}
 for(const sign of [-1,1])out+=rect(X(p.coreYMm[0]!),cy+(sign<0?-p.sleeveODMm/2:p.clearIDMm/2),p.coreYMm[1]!-p.coreYMm[0]!,(p.sleeveODMm-p.clearIDMm)/2,'#65817e')
 out+=line(16,cy,278,cy,'#738c86','2 1')
 const ys=[t.endCentreMm[1]!, (t.startCentreMm[1]!+t.endCentreMm[1]!)/2,t.startCentreMm[1]!]
 for(const [i,y]of ys.entries())out+=rect(X(y-t.lengthMm/2),cy-t.diameterMm/2,t.lengthMm,t.diameterMm,i===1?'#d6e5df':'none','#2d6e60',i===1?'':'1.5 1')
 out+=line(X(t.startCentreMm[1]!),132,X(t.endCentreMm[1]!),132,'#2d6e60')+line(X(t.endCentreMm[1]!),132,X(t.endCentreMm[1]!)+3,130,'#2d6e60')+line(X(t.endCentreMm[1]!),132,X(t.endCentreMm[1]!)+3,134,'#2d6e60')
 out+=tx(18,143,`${t.diameterMm} × ${t.lengthMm} mm finite protected-tip envelope: Y ${f(t.startCentreMm[1]!)} → ${f(t.endCentreMm[1]!)}.`,2.9)
 out+=tx(18,151,`${p.sleeveODMm} sleeve body / ${p.clearIDMm} clear bore / ${p.mouthMm} clear mouth (mm); radial tip reserve ${f(t.profileReserveMm)} mm.`,2.9)
 out+=tx(18,159,'Nominal section 1:1 at A3. Both lining faces stay installed; no new flare, hatch or screw heads.',2.8)
 out+=tx(18,169,'Feed-stage → receiving-stage transfer is NOT PROVED.',3.4,'#9a4933')
 out+=tx(18,177,'Remove the temporary tip at an accessible dry work end before forming the final bends.',2.9)
 out+=tx(18,185,'No claim that the protected tip follows a finished bend or passes a sealed MI pot.',2.9)
 out+=line(15,194,279,194)
 out+=tx(18,204,'Rejected controls remain evidence',3.8)
 out+=tx(18,213,'Intact pot / gland / locknut cannot pass the controlling mouth.',2.9)
 out+=tx(18,221,'Whole-height cable offsets conflict with the closed station.',2.9)
 out+=tx(18,229,'Removing the top face meets retained sleeves and formed wires.',2.9)
 out+=tx(18,237,`New installed route/order +${f(r.quantities.installedLengthDeltaMm)} mm; both end allowances retained.`,2.8)
 out+=tx(294,49,'02  Installed receiving geometry',4.1)
 const high=Math.max(...s.localPathMm.map(v=>v[2]!)),entryY=s.entryMm[1]!,NY=(y:number)=>329+y-entryY,NZ=(z:number)=>57+(high-z)*.047
 const visible=s.localPathMm.filter(v=>v[1]!<=entryY+62)
 out+=line(NY(entryY),NZ(high),NY(entryY),NZ(s.entryMm[2]!),'#99a7a2','1.5 1')
 out+=line(286,NZ(s.stationTopZMm),400,NZ(s.stationTopZMm),'#99a7a2','1.5 1')
 out+=`<polyline points="${visible.map(v=>[NY(v[1]!),NZ(v[2]!)].map(f).join(',')).join(' ')}" fill="none" stroke="#2d6e60" stroke-width=".9"/>`
 out+=tx(286,NZ(s.stationTopZMm)+6,`Closed station top +${f(s.stationTopZMm)} mm`,2.6)
 out+=tx(286,NZ(s.upperBowBottomZMm)-4,`Bow ends +${f(s.upperBowBottomZMm)} mm`,2.6)
 out+=tx(294,198,`Upper offset ${s.offsetMm} mm; fixed entry [${s.entryMm.map(f).join(', ')}].`,2.65)
 out+=tx(294,206,`Upper bow +${f(s.upperBowBottomZMm)}..${f(s.upperBowTopZMm)} mm.`,2.8)
 out+=tx(294,214,`Closed-station reserve ${f(s.minimumClosedReserveMm)} mm.`,2.8)
 out+=tx(294,222,`Finished-socket reserve ${f(s.minimumSocketReserveMm)} mm.`,2.8)
 out+=tx(294,230,`Straight-wall reserve ${f(s.wallReserveMm)} mm.`,2.8)
 out+=tx(294,238,'Normal-depth diagram: horizontal 1:1 / vertical 1:21.28.',2.6)
 out+=line(15,245,405,245)+tx(15,255,'Renewal sequence · proposed, with the unproved transition kept visible',4)
 const steps=[['1  Isolate','Lock/prove dead; disconnect labelled ends and counterhold glands.'],['2  Retire','Cut supported spent MI for scrap; leave the top lining face installed.'],['3  Feed','Pass protected raw stock through the ordinary accessible sleeve.'],['4  Form and restore','Remove the tip; form the upper bow; remake seals, restore bonds and test.']]
 steps.forEach((v,i)=>out+=tx(15+(i>1?205:0),265+(i%2)*8,v[0],2.9)+tx(53+(i>1?205:0),265+(i%2)*8,v[1],2.55))
 out+=tx(15,288,`Geometry comparison only · no supplied-tip, physical, electrical or owner appearance acceptance · ${r.designDigest.slice(0,20)}`,2.7)
 return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" data-source-digest="${r.designDigest}" role="img" aria-labelledby="title desc"><title id="title">Study lighting feed with retained lining and ordinary sleeve</title><desc id="desc">Dimensioned straight sleeve, finite raw-tip stage and upper-only installed cable bow; stage transfer unproved.</desc><style>text{font-family:Arial,sans-serif}</style><rect width="420" height="297" fill="#fffdf7"/>${out}</svg>\n`
}
