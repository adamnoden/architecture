import type {deriveStudyFeedRenewal} from './study-lighting-feed-renewal.js'
import type {StudyLightingResult} from './study-lighting.js'
type Result=ReturnType<typeof deriveStudyFeedRenewal>
const esc=(v:unknown)=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fmt=(v:number)=>Number(v.toFixed(2))
/** Presentation of the same computed screens; no independent dimensional authority. */
export function drawStudyFeedRenewal(r:Result,room:StudyLightingResult['commonRoom']){
 const text=(x:number,y:number,v:unknown,size=3.2,colour='#252d30')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${colour}">${esc(v)}</text>`
 const rect=(x:number,y:number,w:number,h:number,fill:string,stroke='#526266')=>`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${fill}" stroke="${stroke}" stroke-width=".3"/>`
 const line=(x:number,y:number,xx:number,yy:number,colour='#526266',dash='')=>`<path d="M${fmt(x)} ${fmt(y)}L${fmt(xx)} ${fmt(yy)}" fill="none" stroke="${colour}" stroke-width=".35"${dash?` stroke-dasharray="${dash}"`:''}/>`
 const dim=(x:number,xx:number,y:number,label:string)=>line(x,y,xx,y)+line(x,y-1.5,x,y+1.5)+line(xx,y-1.5,xx,y+1.5)+text((x+xx)/2-label.length*.7,y-2,label,3)
 if(!r.sourceSupported)return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><title>Study feed geometry withheld</title><text x="15" y="25">${esc(r.issues.join('; '))}</text></svg>\n`
 const cross=r.sourceBinding.crossings.find(c=>c.wallId==='study-L-north')!,full=cross.fullWallNormalRangeMm,core=cross.coreNormalRangeMm
 const sx=(v:number)=>23+v-full[0]!,cy=95,bore=r.travel.minimumBoreMm
 let out=text(15,18,'The Study lighting feed: keep access, remake the ends',7)
 out+=text(15,27,'PRE-SITE COMPARISON · intact terminated cable rejected · new raw-stock operation remains unqualified',3.5,'#9b4235')
 out+=text(15,35,r.sourceBinding.way,3.2)+text(15,43,`Study north crossing: X ${fmt(cross.centreMm[0]!)} / Z ${fmt(cross.centreMm[2]!)} mm; normal direction Y`,3.2)
 out+=text(15,54,'01  The permanent wall stays',4.5)
 out+=dim(sx(full[0]!),sx(full[1]!),65,`${fmt(full[1]!-full[0]!)} mm full wall`)
 out+=dim(sx(core[0]!),sx(core[1]!),75,`${fmt(core[1]!-core[0]!)} mm masonry core`)
 for(const [a,z,fill,opening] of [[full[0]!,core[0]!,'#d8b994',r.travel.mouthClearMm],[core[0]!,core[1]!,'#c3c8c5',cross.boreDiameterMm],[core[1]!,full[1]!,'#d8b994',r.travel.mouthClearMm]] as const){out+=rect(sx(a),80,z-a,cy-opening/2-80,fill)+rect(sx(a),cy+opening/2,z-a,112-cy-opening/2,fill)}
 for(const sign of [-1,1]){const ra=r.travel.sleeveClearMm/2,rz=r.travel.sleeveOuterMm/2;out+=rect(sx(core[0]!),cy+(sign<0?-rz:ra),core[1]!-core[0]!,rz-ra,'#657471')}
 out+=line(16,cy,223,cy,'#667779','2 1')+line(16,cy,226,cy,'#ae7543')
 out+=text(23,119,`${fmt(core[0]!-full[0]!)} mm accessible lining`,3)+text(149,119,`${fmt(full[1]!-core[1]!)} mm lining`,3)
 out+=text(23,126,`${fmt(bore)} mouth / ${r.travel.sleeveClearMm} sleeve clear / ${r.travel.sleeveOuterMm} body / ${cross.boreDiameterMm} core bore (mm).`,3)
 out+=text(23,133,'Nominal wall section 1:1 at A3; sleeve-mouth joints remain unqualified.',3)
 out+=text(244,54,'02  What travels through that opening?',4.5)
 out+=text(244,62,'Necessary radial screen, including authored allowances',3)
 r.travel.travelChecks.forEach((c,i)=>{const y=73+i*11;out+=text(244,y,c.id.replaceAll('-',' '),3.1)+text(318,y,`${fmt(c.diameterMm)} mm`,3.1)+text(353,y,`${fmt(c.reserveMm)} radial`,3.1)+text(392,y,c.passesNecessaryGeometry?'FIT*':'FAIL',3.1,c.passesNecessaryGeometry?'#3c6b5d':'#a33c31')})
 out+=text(244,133,'*Axis envelope only: no pulling-force or moisture-seal proof.',3)
 out+=text(244,140,'A fixed MI sealpot has no documented replaceable cable tail.',3)
 out+=line(15,146,405,146)
 out+=text(15,156,'03  Side entry: inspect the installed datum',4.5)+text(23,163,'Sourcebox elevation / schematic; dimensions govern',2.8)
 const b=r.sourceBinding.sourceBoxMm,entry=r.sourceBinding.entryMm,scale=.32,bx=23,by=166,w=b[3]!*scale,h=b[5]!*scale
 out+=rect(bx,by,w,h,'#e4e8e4')+text(bx+4,by+7,'Independent accessible sourcebox',3)
 const ez=by+(b[2]!+b[5]!-entry[2]!)*scale,ex=bx+w,tail=r.stationary.straightBeforeBendMm*scale
 out+=line(ex-15,ez,ex+tail,ez,'#ae7543')+line(ex+tail,ez,ex+tail+12,ez-12,'#ae7543')
 out+=dim(ex,ex+tail,ez+9,`${fmt(r.stationary.straightBeforeBendMm)} mm straight`)
 const xs=room.bands.flatMap(v=>[v[0]!,v[2]!]),ys=room.bands.flatMap(v=>[v[1]!,v[3]!]),xmin=Math.min(...xs),ymax=Math.max(...ys),rs=Math.min(75/(Math.max(...xs)-xmin),47/(ymax-Math.min(...ys))),px=(x:number)=>137+(x-xmin)*rs,py=(y:number)=>167+(ymax-y)*rs
 for(const band of room.bands)out+=rect(px(band[0]!),py(band[3]!),(band[2]!-band[0]!)*rs,(band[3]!-band[1]!)*rs,'#eee5d7')
 for(const[id,p]of room.occupied)out+=rect(px(p[0]!),py(p[3]!),(p[2]!-p[0]!)*rs,(p[3]!-p[1]!)*rs,id==='study-desk'?'#b48f6f':'#b9c4bd')
 out+=rect(px(b[0]!),py(b[1]!+b[4]!),Math.max(1.5,b[3]!*rs),Math.max(1.5,b[4]!*rs),'#a33c31')
 out+=text(137,220,'Actual occupied room / sourcebox in red',2.8)
 out+=rect(23,203,70,1.5,'#c8c7c0')+text(96,205,'Fixed finish: continuous',2.7)
 out+=rect(23,211,34,1.5,'#d8b994')+rect(59,211,34,1.5,'#d8b994')+text(96,213,'Existing stopped seam',2.7)
 out+=text(23,224,`Host ${b[3]} × ${b[4]} × ${b[5]} mm; entry [${entry.map(fmt).join(', ')}].`,3)
 out+=text(23,231,'Cable enters side in −X; lid opens towards the room.',3)
 out+=text(244,157,`${fmt(r.stationary.sampledAxialExtentMm)} mm sampled overall axial extent`,4)
 out+=text(244,165,'This is not a demonstrated extraction stroke.',3.2,'#9b4235')
 out+=text(244,174,'Host skin, pot offset and installed washer: UNKNOWN.',3.2)
 out+=text(244,182,'Catalogue length cannot establish the installed movement.',3.2)
 out+=text(244,190,'Counterhold and full tool approach remain unqualified.',3.2)
 out+=text(244,201,'Occupied room: retain the existing lining seams.',3.2)
 out+=text(244,209,'A fixed plaster finish would need breaking for access.',3.2)
 out+=text(244,217,'No additional visible hatch or special fitting is proposed.',3.2)
 out+=line(15,237,405,237)+text(15,247,'04  Proposed renewal: ordinary cut / feed / remake',4.5)
 const steps=[['1  Isolate','Lock and prove dead; support retained cables.'],['2  Open and disconnect','Release existing fronts; label ends; counterhold glands.'],['3  Remove spent MI','Cut supported scrap; do not pull pots through sleeves.'],['4  Replace','Feed protected raw stock progressively; form bends;'],['','remake sealed ends, restore bonds/closures, then test.']]
 steps.forEach((s,i)=>{const col=i<3?0:1,row=i<3?i:i-3;out+=text(15+col*205,257+row*8,s[0],3.1)+text(55+col*205,257+row*8,s[1],2.75)})
 out+=text(15,288,`Geometry only · pulling head, installed assembly, physical electrical work unqualified · source ${r.designDigest.slice(0,16)}`,2.8)
 return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" data-source-digest="${r.designDigest}" role="img" aria-labelledby="title desc"><title id="title">Study lighting feed replacement comparison</title><desc id="desc">Dimensioned wall and side-entry sections, travelling envelope rejection and proposed raw-stock renewal sequence. No electrical qualification.</desc><style>text{font-family:Arial,sans-serif}text{text-anchor:start}</style><rect width="420" height="297" fill="#fffdf7"/>${out}</svg>\n`
}
