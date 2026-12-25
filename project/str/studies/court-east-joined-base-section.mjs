import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const mm=n=>Number(n.toFixed(3))
const enc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const plan=b=>[b[0],b[1],b[3],b[4]], wx=b=>[b[0],b[2],b[3],b[5]], wy=b=>[b[1],b[2],b[4],b[5]]
const cut=(r,l)=>[Math.max(r[0],l[0]),Math.max(r[1],l[1]),Math.min(r[2],l[2]),Math.min(r[3],l[3])]
const wallRect=w=>w.alongAxis===0?[w.extentMm[0],w.coreMm[0],w.extentMm[1],w.coreMm[1]]:[w.coreMm[0],w.extentMm[0],w.coreMm[1],w.extentMm[1]]
/** Drawing-only replay projection: stock, geometric trials, and held duties. */
export function drawJoinedBase(joined,restraint,mechanicalReceipt){
 const mechanical=mechanicalReceipt.candidate
 const j=joined.source,c=joined.candidate,r=restraint.source,p=restraint.candidate
 if(j.basis.caseDigest!==r.basis.caseDigest||c.previousComparisonIdentity!==j.previousComparison.identity||mechanicalReceipt.schema!=='str-court-east-mechanical-replay/1'||mechanicalReceipt.source.basis.caseDigest!==j.basis.caseDigest||mechanicalReceipt.source.priorRevision!==restraint.revision||mechanicalReceipt.source.joinedInputIdentity!==joined.revision)throw new Error('Unbound joined-base drawing')
 const main=c.main.box,stem=c.stem.box
 const seat=id=>c.seats.find(s=>s.id===id).box
 const west=seat('west'),east=seat('east'),south=seat('south'),north=seat('north')
 const ss=j.support,portal=ss.portalContactRect,pad=ss.padRect,wall=ss.wallRect,ffl=ss.firstFflMm
 const court=j.envelope.rectXYXYMm,ce=j.eastEnvelope.rectXYXYMm,divider=wallRect(j.internalWalls.find(w=>w.id==='rear-divider')),rear=wallRect(j.internalWalls.find(w=>w.id==='rear-east'))
 const cleat=p.cleat.boxXYZXYZMm,diaphragm=p.cleat.diaphragmBoxXYZXYZMm,hole=p.opening.rectXYXYMm,trough=p.trough.rectXYXYMm
 const [tx,ty]=p.tie.axisXYMm,sx=(south[0]+north[3])/2
 const mg=mechanicalDrawingGeometry(mechanicalReceipt,restraint)
 const out=[`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188" role="img" aria-labelledby="title desc"><title id="title">Court-east joined upper T-base and captive restraint detail</title><desc id="desc">Dimensioned architectural plan and sections from current native source and proposed joined seat and captive tie geometry. No construction acceptance.</desc>
<defs><pattern id="concrete" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#eee8dc"/><path d="M2 2l2 1 M8 7l-1 2" stroke="#aa9c83" stroke-width="1"/></pattern><pattern id="masonry" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#ebede7"/><path d="M0 0V8" stroke="#adbaa9" stroke-width="1"/></pattern><pattern id="new" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#dcebe7"/><path d="M0 0V9" stroke="#74aba2" stroke-width="1.25"/></pattern></defs>
<style>text{font-family:Arial,sans-serif;fill:#23332e}.heading{font-size:31px;font-weight:600}.sub{font-size:16px;fill:#516b63}.section{font-size:21px;font-weight:600}.label{font-size:14px}.small,.note{font-size:12px}.key{font-size:14px;font-weight:bold}.dimtxt{font-size:12px;fill:#386967}.hold{font-size:13px;fill:#9b4034;font-weight:bold}.rule{stroke:#c8d1c9;stroke-width:1;fill:none}.line,.leader,.dim{stroke:#63796f;stroke-width:1.2;fill:none}.axis,.projection,.reserve,.reject{fill:none;stroke-width:1.4;stroke-dasharray:6 4;stroke:#6a7d76}.axis,.reserve{stroke:#28716c}.reject{stroke:#a34b3f}.existing{fill:#efebe2;stroke:#766e5e;stroke-width:1.5}.steel{fill:#718f91;stroke:#31575a;stroke-width:1.5}.concrete{fill:url(#concrete);stroke:#817764;stroke-width:1.4}.masonry{fill:url(#masonry);stroke:#6d8177;stroke-width:1.4}.new{fill:url(#new);stroke:#28716c;stroke-width:1.6}.proposed,.metal{fill:#b8d7cd;stroke:#28716c;stroke-width:1.8}.outline{fill:none;stroke:#28716c;stroke-width:1.8}.void{fill:#faf9f5;stroke:#28716c;stroke-width:1.3}.bearing{fill:#c6c9ab;stroke:#7f875f;stroke-width:1.4}</style><rect width="1680" height="1188" fill="#faf9f5"/>`]
 const label=(x,y,v,cls='label',a='start')=>out.push(`<text x="${mm(x)}" y="${mm(y)}" class="${cls}" text-anchor="${a}">${enc(v)}</text>`)
 const line=(ps,cls='line')=>out.push(`<polyline class="${cls}" points="${ps.map(p=>p.map(mm).join(',')).join(' ')}"/>`)
 const rect=([x0,y0,x1,y1],cls)=>{if(x1>x0&&y1>y0)out.push(`<rect x="${mm(x0)}" y="${mm(y0)}" width="${mm(x1-x0)}" height="${mm(y1-y0)}" class="${cls}"/>`)}
 const shape=(r,m,k,l)=>{const a=l?cut(r,l):r;if(a[2]<=a[0]||a[3]<=a[1])return;const [x0,y1]=m([a[0],a[1]]),[x1,y0]=m([a[2],a[3]]);rect([x0,y0,x1,y1],k)}
 const circle=([x,y],radius,cls)=>out.push(`<circle cx="${mm(x)}" cy="${mm(y)}" r="${mm(radius)}" class="${cls}"/>`)
 const map=(x,y,X,Y,n)=>([a,b])=>[X+(a-x)*4/n,Y-(b-y)*4/n]
 const hdim=(a,b,y,v)=>{line([[a,y-5],[a,y+5]],'dim');line([[b,y-5],[b,y+5]],'dim');line([[a,y],[b,y]],'dim');label((a+b)/2,y-6,v,'dimtxt','middle')}
 const vdim=(x,a,b,v,anchor='start')=>{line([[x-5,a],[x+5,a]],'dim');line([[x-5,b],[x+5,b]],'dim');line([[x,a],[x,b]],'dim');label(x+(anchor==='end'?-8:8),(a+b)/2-4,v,'dimtxt',anchor)}
 const leader=(x,y,to)=>line([[x,y],to],'leader')
 const scale=(x,y,n,l)=>hdim(x,x+4*l/n,y,l+' mm')
 label(54,54,'Court-east portal · integral upper T-base and captive restraint','heading')
 label(55,84,'Pre-site geometry and load-path comparison · common mm datum · all connection and seat duties held','sub')
 label(1625,54,'STR  /  COURT-EAST','key','end')
 label(1625,84,`Ground ${ss.groundCeilingMm} clear · FIRST target ${restraint.evidence.ownerUpperFlatCeilingZMm-ffl} · no loft`,'sub','end')
 line([[54,101],[1626,101]],'rule')
 for(const [x,name,k] of [[56,'Existing floor / pad','concrete'],[262,'Existing steel','steel'],[443,'New collector / seats','new'],[683,'Upper wall projection','projection'],[928,'Mechanical trial','metal'],[1110,'Rejected trial','reject']]){rect([x,115,x+25,131],k);label(x+34,128,name,'small')}
 label(1625,128,'No capacity or construction acceptance','hold','end')
 line([[54,144],[1626,144]],'rule');line([[827,155],[827,1110]],'rule');line([[54,623],[1626,623]],'rule')
 // A · floor plan: separate native stock, collector outline, and upper walls.
 label(56,174,'A   Joined court / divider / rear-east collector','section')
 label(56,198,'1:6 at A3 · north ↑ · wall projections and seat footprints superimposed','note')
 const pm=map(7420,8460,78,225,6),lim=[7420,7950,8210,8460]
 const P=(r,k)=>shape(r,pm,k,lim)
 P(wall,'masonry')
 for(const f of j.floorStock)P(f.rect,f.kind==='closure'?'bearing':'concrete')
 P(pad,'concrete');P(portal,'steel');P(trough,'reserve');P(hole,'void')
 P(plan(cleat),'metal');P(plan(diaphragm),'metal')
 for(const s of c.seats)P(plan(s.box),'new')
 for(const w of [court,ce,divider,rear])P(w,'projection')
 const b=main,d=stem
 line([[b[0],b[1]],[b[3],b[1]],[b[3],b[4]],[d[3],d[1]],[d[3],d[4]],[d[0],d[4]],[d[0],d[1]],[b[0],b[4]],[b[0],b[1]]].map(pm),'outline')
 line([pm([lim[0],ty]),pm([lim[2],ty])],'axis');label(65,pm([0,ty])[1]-5,'B','key')
 line([pm([sx,lim[1]]),pm([sx,lim[3]])],'axis');label(pm([sx,0])[0]+6,237,'C','key')
 circle(pm([tx,ty]),p.tie.grossDiameterMm*2/6,'metal')
 hdim(pm([stem[0],0])[0],pm([stem[3],0])[0],214,`${mm(stem[3]-stem[0])} stem`)
 hdim(pm([main[0],0])[0],pm([main[3],0])[0],583,`${mm(main[3]-main[0])} main arm`)
 vdim(288,pm([0,stem[4]])[1],pm([0,stem[1]])[1],`${mm(stem[4]-stem[1])}`)
 scale(80,609,6,100)
 label(620,246,'Joined T · continuous plan','key')
 label(620,265,`${mm(main[5]-main[2])} deep · Z${mm(main[2])}–${mm(main[5])}`,'small')
 leader(614,252,pm([stem[3]-15,stem[4]-10]))
 label(620,300,'South / north wall seats','key')
 label(620,319,`${mm(south[3]-south[0])}×${mm(south[4]-south[1])} / ${mm(north[3]-north[0])}×${mm(north[4]-north[1])}`,'small')
 leader(614,306,pm([south[3]-5,south[4]-5]))
 label(620,354,'Rear-east / divider crossing','key')
 label(620,373,'Gross overlap reconciled','small')
 leader(614,360,pm([divider[2],rear[1]+15]))
 label(620,408,'east-gallery-north/P1','key')
 label(620,427,'Native units / closures shown','small')
 leader(614,414,pm([hole[2]+55,hole[1]+25]))
 label(620,462,'Portal end / cleat','key')
 label(620,481,`X${mm(tx)} / Y${mm(ty)}`,'small')
 leader(614,468,pm([tx,ty]))
 label(620,516,'Bedding / setting held','hold')
 label(620,535,'Wall and plank edge margins','small')
 leader(614,522,pm([east[3]-10,east[1]+18]))
 // B · a cut along the restraint axis through the actual beam and P1.
 label(851,174,'B   Court floor edge / X–Z cut','section')
 label(851,198,`1:8 at A3 · Y${mm(ty)} · through P1 aperture and captive tie`,'note')
 const xm=map(7420,3870,873,225,8),xl=[7420,3140,8240,3870],X=(r,k)=>shape(r,xm,k,xl)
 X([wall[0],xl[1],wall[2],ss.padBottomZMm],'masonry')
 X([pad[0],ss.padBottomZMm,pad[2],ss.padTopZMm],'concrete')
 X([portal[0],r.portal.steelBottomZMm,portal[2],r.portal.steelTopZMm],'steel')
 X([ss.hostRect[0],ss.plankZMm[0],xl[2],ss.plankZMm[1]],'concrete')
 X([trough[0],ss.plankZMm[1]-p.trough.depthMm,trough[2],ss.plankZMm[1]],'void')
 X([hole[0],ss.plankZMm[0],hole[2],ss.plankZMm[1]],'void')
 X(wx(cleat),'metal');X(wx(diaphragm),'metal')
 X([tx-p.tie.grossDiameterMm/2,xl[1],tx+p.tie.grossDiameterMm/2,cleat[5]],'reserve')
 X(wx(mg.keyedNeck),'metal');X(wx(mg.flange),'metal');X(wx(mg.body),'metal')
 X([tx-mg.rodDiameter/2,xl[1],tx+mg.rodDiameter/2,mg.upperRodTop],'steel')
 X(wx(west),'new');X(wx(east),'new');X(wx(main),'proposed')
 X([main[0],main[5],main[3],ffl],'bearing')
 X([court[0],ffl,court[2],xl[3]],'masonry');X([ce[0],ffl,ce[2],xl[3]],'masonry')
 line([xm([xl[0],ffl]),xm([xl[2],ffl])],'projection')
 hdim(xm([east[0],0])[0],xm([east[3],0])[0],611,`${mm(east[3]-east[0])} east seat`)
 label(1310,241,`FIRST FFL +${ffl}`,'key')
 leader(1304,238,xm([main[3]-10,ffl]))
 label(1310,284,'Joined collector vs tie','key')
 label(1310,303,mm(main[2]-mg.flange[5])+' gap to flange; '+mm(mechanicalReceipt.checks.upperCapture.afterSettingGap)+' after setting','small')
 leader(1304,290,xm([cleat[3]-4,cleat[5]+8]))
 label(1310,346,'Retained P1 · '+mm(ss.plankZMm[1]-ss.plankZMm[0])+' deep','key')
 label(1310,365,mm(p.trough.depthMm)+' top recess / '+mm(hole[2]-hole[0])+' aperture','small')
 leader(1304,350,xm([hole[2]+20,ss.plankZMm[1]-45]))
 label(1310,408,'Continuous dry tie reservation','key')
 label(1310,427,'No gravity load assigned to cleat','small')
 leader(1304,411,xm([tx,3400]))
 label(1310,471,'Native lower wall / pad','key')
 label(1310,490,'No raised C seat reinstated','small')
 leader(1304,477,xm([pad[2]-15,ss.padBottomZMm+20]))
 label(1310,540,'Local bearing / transfer held','hold')
 label(1310,560,'Fire, seal, movement / capacity held','small')
 scale(874,609,8,100)
 // C · stepped direct-wall receiver actual Y-Z cut, no inferred load capacity.
 label(56,655,'C   Joined stem / Y–Z cut through both direct seats','section')
 label(56,679,`1:6 at A3 · X${mm(sx)} · pad and 40-wide north seat retained`,'note')
 const ym=map(7900,3860,79,706,6),yl=[7900,3260,8480,3860],Y=(r,k)=>shape(r,ym,k,yl)
 Y([wall[1],yl[1],wall[3],ss.wallTopTrialZMm],'masonry')
 Y([pad[1],ss.padBottomZMm,pad[3],ss.padTopZMm],'concrete')
 Y([portal[1],r.portal.steelBottomZMm,portal[3],ss.portalTopZMm],'steel')
 for(const f of j.floorStock)if(f.rect[0]<=sx&&sx<=f.rect[2])Y([f.rect[1],ss.plankZMm[0],f.rect[3],ss.plankZMm[1]],f.kind==='closure'?'bearing':'concrete')
 // Seats in this exact cut; remote supports are not depicted as bearing.
 for(const s of [west,east,south,north])if(s[0]<=sx&&sx<=s[3])Y(wy(s),'new')
 Y(wy(main),'proposed');Y(wy(stem),'proposed');Y([main[1],main[5],stem[4],ffl],'bearing')
 for(const w of [court,divider,rear])if(w[0]<=sx&&sx<=w[2])Y([w[1],ffl,w[3],yl[3]],'masonry')
 line([ym([yl[0],ffl]),ym([yl[2],ffl])],'projection')
 const gap=south[1]-pad[3]
 const gapX=ym([pad[3],0])[0],gapY=ym([0,ss.padTopZMm])[1]
 line([[gapX,gapY+8],[ym([south[1],0])[0],gapY+8]],'dim')
 leader(480,967,[gapX+gap*2/6,gapY+8])
 label(485,968,`${mm(gap)} pad gap nominal`,'key')
 label(485,987,`${mm(gap-c.relativeSettingMm)} after one 10 shift;`,'small')
 label(485,1004,'Opposing '+(2*c.relativeSettingMm)+(gap<2*c.relativeSettingMm?' fails (held)':' geometrically clears'),'hold')
 label(485,732,'Continuous collector Z'+mm(stem[2])+'–'+mm(stem[5]),'key')
 label(485,751,'Divider / rear-east joined at stem','small')
 label(485,769,`North overhang ${mm(stem[4]-north[4])}; ${mm(ffl-stem[5])} bed above`,'small')
 leader(479,739,ym([stem[4]-8,stem[5]]))
 label(485,803,'South and north seat blocks','key')
 label(485,822,`Common Z${mm(south[2])}–${mm(south[5])}; local width ${mm(north[3]-north[0])}`,'small')
 leader(479,808,ym([north[1]+55,north[2]+165]))
 label(485,874,'Existing portal pad ends','key')
 label(485,893,`Y${mm(pad[3])}; no assumed new bearing`,'small')
 leader(479,879,ym([pad[3]-5,ss.padTopZMm-30]))
 hdim(ym([north[1],0])[0],ym([north[4],0])[0],1098,`${mm(north[4]-north[1])} north seat`)
 scale(80,1123,6,100)
 label(485,1042,joined.checks.equilibrium.contact.find(q=>q.id==='south').fullFaceCompressionShortcutPass?'South seat inside kern (comparison)':'South seat resultant outside kern','hold')
 label(485,1060,'Compression distribution / strength held','hold')
 // D · independent upper and lower finite restraint reservations.
 label(851,655,'D   Captive mechanical restraint / local cuts','section')
 label(851,679,'Upper and lower receiver details · both cut on dry tie axis · not fabrication detail','note')
 // D1 · upper cheek and keyed receiver. Cut through Y tie axis; cheek fastener
 // axes shown in projection because the native web spans this axis.
 label(851,708,'D1 • upper connection  1:5','key')
 const um=map(7500,3710,859,720,5),ul=[7500,3470,7940,3710],U=(t,k)=>shape(t,um,k,ul)
 U([portal[0],r.portal.steelBottomZMm,portal[2],r.portal.steelTopZMm],'steel')
 U([ss.hostRect[0],ss.plankZMm[0],ul[2],ss.plankZMm[1]],'concrete')
 U([trough[0],ss.plankZMm[1]-p.trough.depthMm,trough[2],ss.plankZMm[1]],'void')
 U([hole[0],ss.plankZMm[0],hole[2],ss.plankZMm[1]],'void')
 U(wx(diaphragm),'metal');U(wx(cleat),'metal')
 for(const plate of mg.cheeks)U(wx(plate),'projection')
 for(const a of mg.fastenerAxes){circle(um(a),mg.fastenerHoleDiameter*2/5,'void');circle(um(a),mechanical.cheeks.fastenerDiameter*2/5,'steel')}
 U([tx-mechanical.upper.holeSquare/2,cleat[2],tx+mechanical.upper.holeSquare/2,cleat[5]],'void');U(wx(mg.keyedNeck),'metal');U(wx(mg.flange),'metal');U(wx(mg.body),'metal')
 U([tx-mg.rodDiameter/2,ul[1],tx+mg.rodDiameter/2,mg.upperRodTop],'steel')
 label(1320,725,'Paired web cheeks / four holes','key')
 label(1320,742,`2 × ${mechanical.cheeks.thickness} cheek; 4 × Ø${mechanical.cheeks.holeDiameter} / Ø${mechanical.cheeks.fastenerDiameter} trial`,'small')
 leader(1314,733,um(mg.fastenerAxes.at(-1)))
 label(1320,766,'Captive keyed receiver','key')
 label(1320,783,`${mm(mg.keyedNeck[3]-mg.keyedNeck[0])} sq neck / ${mm(mg.flange[3]-mg.flange[0])} sq flange`,'small')
 label(1320,800,`Rod Ø${mg.rodDiameter}; ${mg.engagement} engagement`,'small')
 leader(1314,774,um([tx+mg.rodDiameter/2,mg.upperRodTop+10]))
 label(1320,817,mechanical.upper.holeSquare+' square cut; flange '+mechanical.upper.flangeDepth+' deep','small')
 label(1320,850,'Shop weld / bolt / movement held','hold')
 label(1320,867,'No field drilling or renewal assumed','small')
 label(1320,884,mm(mechanicalReceipt.checks.upperCapture.shopBodyInsertionClearanceMm)+' each shop insertion clearance','small')
 // D2: section and adjacent plan show the selected off-centre plate,
 // two closest translated historical H22 starters and the failed old envelopes.
 label(851,944,'D2a • anchor 1:5','key')
 label(1023,944,'D2b • translated ring 1:5','key')
 label(1330,944,'D3 • sleeve  1:4','key')
 const am=map(tx-100,-345,858,956,5),al=[tx-100,-530,tx+80,-345],A=(t,k)=>shape(t,am,k,al)
 const lch=mechanicalReceipt.checks.lowerCapture,gch=mechanicalReceipt.checks.groundCut,cage=mechanicalReceipt.checks.cageStock
 A([al[0],al[1],al[2],al[3]],'concrete')
 A(wx(mg.duct),'void');A(wx(mg.narrowDuct),'void')
 A(wx(mg.anchorPlate),'metal');A(wx(mg.anchorNut),'steel')
 A([tx-mg.rodDiameter/2,mg.anchorRodBottom,tx+mg.rodDiameter/2,al[3]],'steel')
 vdim(851,am([0,gch.lowerZ[0]])[1],am([0,lch.plateZ[1]])[1],mm(lch.concreteAbovePlateToDuctMm),'end')
 label(858,1116,'Z'+lch.plateZ.join('…')+' · '+mm(lch.concreteAbovePlateToDuctMm)+' ligament','small')
 label(858,1131,mm(gch.crossBeamResidualDepthBelowDuctMm)+' beam / '+mm(gch.capResidualDepthBelowDuctMm)+' cap below cut','small')
 const qlim=[7790,7960,7990,8180],qm=map(qlim[0],qlim[3],1023,956,5),Q=(r,k)=>shape(r,qm,k,qlim)
 const pp=plan(mg.anchorPlate),dplan=plan(mg.duct),nplan=plan(mg.narrowDuct)
 const setting=2*mechanical.installation.relativeSetting
 const expand=(r,n)=>[r[0]-n,r[1]-n,r[2]+n,r[3]+n]
 const around=(x,y,d)=>[x-d/2,y-d/2,x+d/2,y+d/2]
 Q(mg.anchorReserve,'projection')
 Q(expand(pp,setting),'reserve')
 Q(pp,'metal')
 Q(dplan,'projection');Q(nplan,'reserve')
 Q(cage.rejectedPlate,'reject');Q(around(tx,ty,mechanical.lower.rejectedDuctSquare),'reject')
 circle(qm([tx,ty]),mechanical.lower.nutCircumscribedDiameter*2/5,'outline')
 circle(qm([tx,ty]),mg.rodDiameter*2/5,'steel')
 const visible=cage.barRing.filter(b=>b.at[0]>=qlim[0]&&b.at[0]<=qlim[2]&&b.at[1]>=qlim[1]&&b.at[1]<=qlim[3])
 for(const b of visible){
  circle(qm(b.at),cage.source.diameter*2/5,'steel')
  label(qm(b.at)[0]+10,qm(b.at)[1]+5,'H'+cage.source.diameter,'small')
 }
 const oldWorst=cage.rejectedPlateBarClearances.find(b=>b.opposing20ClearanceMm===cage.minRejectedBarOpposingMm)
 leader(1187,1058,qm(oldWorst.at))
 label(1192,972,mm(pp[2]-pp[0])+'×'+mm(pp[3]-pp[1])+' plate','key')
 label(1192,989,mm(dplan[2]-dplan[0])+'×'+mm(dplan[3]-dplan[1])+' formed duct','small')
 label(1192,1006,mm(nplan[2]-nplan[0])+'×'+mm(nplan[3]-nplan[1])+' lower neck','small')
 label(1192,1023,mechanical.union.shaftSquare+' shaft above','small')
 label(1192,1040,'Nut edge '+mm(lch.nutToPlateEdgeMm)+'; e'+mm(lch.eccentricityXYMm[0]),'small')
 label(1192,1057,'Old 130 / 110 clash','hold')
 label(1192,1074,mm(cage.minSelectedBarOpposingMm)+' bar spare (20)','small')
 label(1192,1091,'Rod '+mm(gch.rodDuctClearanceAfterRelativeSettingMm)+' / '+mm(gch.rodDuctClearanceAfterOpposingSettingMm)+' (10/20)','small')
 label(1192,1108,'Opp.20 deficit '+mm(cage.independentSettingDeficitMm),'hold')
 label(1192,1125,'Co-jig / pressure held','hold')
 label(1023,1131,'Dashed teal: +20 envelope','small')
 const lm=map(tx-40,570,1330,956,4),ll=[tx-40,425,tx+40,570],L=(t,k)=>shape(t,lm,k,ll)
 L(wx(mg.lowerSleeve),'metal')
 for(const n of mg.jamNuts)L(wx(n),'steel')
 L([tx-mg.rodDiameter/2,mg.upperRodBottom,tx+mg.rodDiameter/2,ll[3]],'steel')
 L([tx-mg.rodDiameter/2,ll[1],tx+mg.rodDiameter/2,mg.stubTop],'steel')
 label(1450,978,`${mm(mg.lowerSleeve[5]-mg.lowerSleeve[2])} long sleeve`,'key')
 label(1450,995,`${mg.engagement} each; gap ${mm(mg.upperRodBottom-mg.stubTop)}`,'small')
 leader(1444,1000,lm([mg.lowerSleeve[3],mg.upperRodBottom]))
 label(1450,1014,mm(mechanicalReceipt.checks.groundAccess.sleeveTravelMm)+' run-on from park','small')
 label(1450,1033,mm(mechanicalReceipt.checks.groundAccess.firstFixEastSweepMm)+' east sweep incl nut','small')
 label(1450,1052,mm(mechanicalReceipt.checks.groundAccess.tiltedThroughOpeningReserveMm)+' aperture tilt reserve','small')
 label(1450,1071,'First fix only; renewal held','hold')
 label(1450,1088,`${mechanical.installation.tiltDeg}° east first-fix tilt`,'small')
 label(1450,1105,`Open panel Z${mechanical.union.openPanelZ.join('…')}`,'small')
 label(1450,1122,mm(mechanicalReceipt.checks.groundAccess.pivotStubGapAfterSettingMm)+' pivot/stub gap after setting','small')
 // Footer lines are deliberately outside the drawing frames.
 line([[54,1140],[1626,1140]],'rule')
 label(56,1161,'Native /10 geometry · joined-base + restraint + mechanical replays · translated historical H22 screen only · no capacity, movement, fire or ground acceptance.','note')
 label(1625,1161,'STR-CE / '+j.basis.caseDigest.slice(0,12)+' / A3','note','end')
 out.push('</svg>\n')
 return out.join('\n')
}
// The mechanical comparison owns dimensions; these are drawing-only offsets
// from the authored axis/arm/diaphragm and component sizes, not capacity checks.
function mechanicalDrawingGeometry(m,r){
 const p=r.candidate,[x,y]=p.tie.axisXYMm,b=p.cleat.boxXYZXYZMm,u=m.candidate.upper,k=m.candidate.union,g=m.candidate.cheeks
 const w=m.checks.upperWeb,a=m.checks.upperCapture,l=m.checks.lowerCapture,d=m.checks.groundCut,i=m.checks.groundAccess
 const lift=(xy,z)=>[xy[0],xy[1],z[0],xy[2],xy[3],z[1]]
 const square=(d,z)=>lift([x-d/2,y-d/2,x+d/2,y+d/2],z)
 return {cheeks:w.cheekBoxes,fastenerAxes:w.boltCentres.map(b=>[b[0],b[2]]),fastenerHoleDiameter:g.holeDiameter,
  keyedNeck:lift(a.neck,[b[2],b[5]]),flange:lift(a.flange,a.flangeZ),body:lift(a.body,a.bodyZ),
  rodDiameter:u.rodDiameter,engagement:a.threadEngagementMm,upperRodTop:a.upperRodTopZ,upperRodBottom:i.rodZ[0],
  anchorPlate:lift(l.plate,l.plateZ),anchorNut:lift(l.nut,l.nutZ),anchorReserve:l.anchorReserve,
  duct:lift(d.plan,d.z),narrowDuct:lift(d.lowerPlan,d.lowerZ),anchorRodBottom:l.stubZ[0],
  lowerSleeve:square(k.sleeveSquare,i.sleeveFinalZ),jamNuts:[square(k.jamNutSquare,i.lowerNutZ),square(k.jamNutSquare,i.upperNutZ)],stubTop:i.stubTopZ}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [joined,restraint,mechanical,output]=process.argv.slice(2)
 if(!joined||!restraint||!mechanical||!output)throw new Error('Usage: node court-east-joined-base-section.mjs <joined replay> <restraint replay> <mechanical replay> <output SVG>')
 const read=p=>JSON.parse(readFileSync(p,'utf8'))
 writeFileSync(output,drawJoinedBase(read(joined),read(restraint),read(mechanical)))
}
