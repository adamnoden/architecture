import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { PLT_CANDIDATE_TOKENS } from '../../../compiler/publication-drawing-v2/plt-candidate-tokens.js'
import { PUBLICATION_DRAWING_TOKENS as T } from '../../../compiler/publication-drawing/tokens.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
const out = new URL('./', import.meta.url)
const check=process.argv.includes('--check')
function save(name:string,body:string){const path=new URL(name,out);if(check){if(readFileSync(path,'utf8')!==body)throw new Error(`Stale window print candidate: ${name}`)}else writeFileSync(path,body)}
const compile = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const c = await compile.readWindowReplacementCase()
const r = await compile.windowReplacement(c)
const o=r.opening,f=r.frame,i=r.interface,d=r.dimensions,a=r.access
const esc=(s:unknown)=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const n=(v:number)=>Math.round(v*10000)/10000
let p:string[]=[]
function line(x:number,y:number,X:number,Y:number,role:keyof typeof T.lineMm='secondary',dash=false){p.push(`<path d="M${n(x)} ${n(y)}L${n(X)} ${n(Y)}" fill="none" stroke="#000" stroke-width="${T.lineMm[role]}"${dash?' stroke-dasharray="1 1"':''}/>`)}
function rect(x:number,y:number,w:number,h:number,kind='retained'){p.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${kind==='retained'?'url(#hatch)':kind==='frame'?'#fff':'none'}" stroke="#000" stroke-width="${kind==='retained'?T.lineMm.cut:(kind==='frame'||kind==='projected')?T.lineMm.profile:T.lineMm.secondary}"${(kind==='reservation'||kind==='projected')?' stroke-dasharray="1 1"':''}/>`)}
function text(x:number,y:number,s:string,size=7.5,bold=false){p.push(`<text x="${n(x)}" y="${n(y)}" font-size="${size*25.4/72}"${bold?' font-weight="700"':''}>${esc(s)}</text>`)}
function lines(x:number,y:number,ss:string[],size=7.5,step=4.2){ss.forEach((s,k)=>text(x,y+k*step,s,size))}
function arrow(x:number,y:number,X:number,Y:number){line(x,y,X,Y,'primary');const ang=Math.atan2(Y-y,X-x);for(const side of [-1,1])line(X,Y,X-2*Math.cos(ang+side*.45),Y-2*Math.sin(ang+side*.45),'primary')}
function bar(x:number,y:number,scale:number,world=500){line(x,y,x+world/scale,y,'primary');line(x,y-1,x,y+1);line(x+world/scale,y-1,x+world/scale,y+1);text(x,y+5,'0',6.5);text(x+world/scale-5,y+5,`${world} mm`,6.5)}
function dim(x:number,y:number,X:number,Y:number,label:string){line(x,y,X,Y);line(x-1,y-1,x+1,y+1);line(X-1,Y-1,X+1,Y+1);text((x+X)/2+2,(y+Y)/2-1,label,6.5)}
function header(W:number,num:string,title:string,sub:string){text(16,16,'OVID’S HOUSE / WINDOW RENEWAL',7.5,true);text(16,27,title,17);text(16,34,sub,7.5);line(16,40,W-16,40);text(W-23,16,num,9,true)}
function footer(W:number,H:number,caption:string[]){line(16,H-25,W-16,H-25);lines(16,H-20,caption,6.5,3.5);text(16,H-7,'Candidate study · not a construction detail · dimensions in mm',6.5)}
function arch(cx:number,base:number,scale:number,width:number,sill:number,spring:number,crown:number,kind:string){const radius=(kind==='frame'?d.frameRadiusMm:d.openingRadiusMm)/scale;const left=cx-width/2/scale,right=cx+width/2/scale,bot=base-sill/scale,shoulder=base-spring/scale;p.push(`<path d="M${n(left)} ${n(bot)}V${n(shoulder)}A${n(radius)} ${n(radius)} 0 0 1 ${n(right)} ${n(shoulder)}V${n(bot)}Z" fill="${kind==='frame'?'#fff':'none'}" stroke="#000" stroke-width="${kind==='frame'?T.lineMm.profile:T.lineMm.cut}"/>`)}
function main(W:number,H:number){header(W,'01','North window / retained opening','North reading-room window · occupied-house candidate')
 const shift=(H-250)*.25, x=54, y=60+shift,s=10,Z=(z:number)=>y+(1100-z)/s,Q=(q:number)=>x+q/s
 text(16,49,'A / Sill section crop · 1:10',7.5,true)
 text(16,54,'Weather / outward ←   q increases toward room',6.5)
 // Cropped raw wall and declared bare-frame envelope; no product profile.
 rect(Q(0),Z(o.sillZMm),r.source.wallDepthMm/s,25)
 rect(Q(f.exteriorFaceQMm),y,f.depthMm/s,(1100-f.bottomZMm)/s,'frame')
 // Envelope outline only; no sash or manufactured frame profile.
 // Conventional crop breaks, not manufactured end faces.
 p.push(`<path d="M${Q(f.exteriorFaceQMm)-1} ${y+1}l3 -2 3 2 3 -2 3 2 3 -2M${Q(0)-1} ${Z(o.sillZMm)+24}l9 -2 9 2 9 -2 9 2 9 -2" fill="none" stroke="#000" stroke-width="${T.lineMm.primary}"/>`)
 line(Q(0)-4,Z(o.sillZMm+i.returnInsetMm),Q(f.exteriorFaceQMm)-1,Z(o.sillZMm+i.returnInsetMm),'secondary',true)
 line(Q(0)-7,Z(o.sillZMm),Q(0)-7,Z(f.bottomZMm))
 for(const z of [o.sillZMm,o.sillZMm+i.returnInsetMm,f.bottomZMm])line(Q(0)-8,Z(z),Q(0)-6,Z(z))
 text(16,87+shift,`${d.sillReserveMm} free`,6.5);line(37,86+shift,Q(0)-7,Z((o.sillZMm+i.returnInsetMm+f.bottomZMm)/2))
 text(16,100+shift,`${i.returnInsetMm} allocated`,6.5);line(40,98+shift,Q(0)-7,Z(o.sillZMm+i.returnInsetMm/2))
 line(Q(i.sillUpstandQMm),Z(o.sillZMm),Q(i.sillUpstandQMm),Z(i.sillUpstandTopZMm),'primary')
 arrow(Q(f.exteriorFaceQMm)-1,Z(1000),Q(f.exteriorFaceQMm)-51,Z(1000));text(16,Z(1000)-4,'Outward only',7.5,true)
 lines(109,73+shift,['Removable bare frame',`${f.depthMm} deep; profile`,'not specified'],7.5);line(Q(f.exteriorFaceQMm+f.depthMm)+1,90+shift,107,77+shift)
 lines(109,96+shift,['Sash / glass and','hardware released','separately first'],6.5,3.5)
 lines(109,117+shift,[`Frame bottom ${f.bottomZMm}`,`Raw sill ${o.sillZMm}`,`${i.returnInsetMm} return allocation`,`+ ${d.sillReserveMm} remaining reserve`],6.5,3.5)
 lines(16,108+shift,['Retained wall','and sound reveal'],7.5);line(43,110+shift,Q(0)-1,110+shift)
 dim(Q(0),Z(o.sillZMm)+30,Q(r.source.wallDepthMm),Z(o.sillZMm)+30,String(r.source.wallDepthMm))
 text(109,110+shift,`Upstand q${i.sillUpstandQMm} / top${i.sillUpstandTopZMm}`,6.5);line(Q(i.sillUpstandQMm)+1,Z(i.sillUpstandTopZMm),107,108+shift)
 text(16,153+(H-250)*.6,'B / Jamb crop · 1:10',7.5,true)
 const jx=20,jy=160+(H-250)*.6,js=10;rect(jx,jy,r.source.wallDepthMm/js,5);rect(jx+f.exteriorFaceQMm/js,jy+5+(i.returnInsetMm+d.jambReserveMm)/js,f.depthMm/js,5,'frame')

 line(jx+i.fixingQMm/js,jy+3,jx+i.fixingQMm/js,jy+16,'secondary',true);text(jx+r.source.wallDepthMm/js+3,jy+13,`Fixing axis q${i.fixingQMm}`,6.5)
 text(16,jy+20,`${i.returnInsetMm} return + ${d.jambReserveMm} reserve`,6.5);text(16,jy+24,'Allocation only; profile unqualified',6.5);text(16,jy+29,`Driver reach ${i.driverReachMm}; reserve ${d.fixingReachReserveMm}`,6.5);text(16,jy+33,`Rebate ${i.frameRebateToolWidthMm} / driver Ø${i.driverDiameterMm}; no tool pose proved`,6.5)
 text(109,145+(H-250)*.6,'C / Same opening',7.5,true);text(109,150+(H-250)*.6,'Elevation · 1:50',6.5)
 const cx=132,base=210+(H-250)*.6;arch(cx,base,50,o.widthMm,o.sillZMm,o.springZMm,o.crownZMm,'raw');arch(cx,base,50,f.widthMm,f.bottomZMm,f.springZMm,f.crownZMm,'frame');line(cx,base-o.crownZMm/50-3,cx,base-o.sillZMm/50+3,'secondary',true)
 line(cx+o.widthMm/100+1,base-o.sillZMm/50,cx+o.widthMm/100+8,base-o.sillZMm/50);text(cx+o.widthMm/100+10,base-o.sillZMm/50+1,'A',6.5,true);line(cx-o.widthMm/100-1,base-1700/50,cx-o.widthMm/100-8,base-1700/50);text(cx-o.widthMm/100-12,base-1700/50+1,'B',6.5,true)
 text(109,216+(H-250)*.6,'Head drainage unqualified',6.5)
 bar(72,204+(H-250)*.6,10,200)
 footer(W,H,['Hatched cut: intended retained fabric. Open outline: bare-frame envelope.', 'Interrupted seals/backing renewed; trays retained only if untouched and inspected.'])
}
function companion(W:number,H:number){header(W,'02','North window / access and renewal','The same opening · access reservations and operation')
 text(16,49,'A / Access plan · 1:20',7.5,true)
 const s=20,cx=W/2,top=59,wallY=top+a.platformDepthMm/s,roomY=wallY+r.source.wallDepthMm/s
 text(16,55,'Outward / north ↑   q increases toward the room',6.5)
 rect(cx-a.platformWidthMm/2/s,top,a.platformWidthMm/s,a.platformDepthMm/s,'reservation')
 const raw=o.widthMm/s,all=(o.widthMm+2*r.source.wallDepthMm)/s;rect(cx-all/2,wallY,(all-raw)/2,r.source.wallDepthMm/s);rect(cx+raw/2,wallY,(all-raw)/2,r.source.wallDepthMm/s)
 rect(cx-f.widthMm/2/s,wallY+f.exteriorFaceQMm/s,f.widthMm/s,f.depthMm/s,'frame')

 rect(cx-f.widthMm/2/s,wallY+(f.exteriorFaceQMm-c.operation.drawMm)/s,f.widthMm/s,f.depthMm/s,'projected')
 arrow(cx,wallY+f.exteriorFaceQMm/s-1,cx,wallY+(f.exteriorFaceQMm-c.operation.drawMm)/s+1)
 text(cx+8,wallY-8,`${c.operation.drawMm} outward`,7.5,true);text(cx+8,wallY-3,'No lift / tilt',6.5);text(cx-f.widthMm/2/s,wallY+(f.exteriorFaceQMm-c.operation.drawMm)/s-3,'Projected bare-frame position',6.5);text(cx-f.widthMm/2/s,roomY+5,'Bare-frame envelope',6.5)
 rect(cx-r.plan.toolFieldXYWHMm[2]/2/s,roomY,r.plan.toolFieldXYWHMm[2]/s,a.roomWorkDepthMm/s,'reservation')
 text(cx-32,top+6,`${a.platformWidthMm} × ${a.platformDepthMm} authored reservation`,6.5);text(cx-r.plan.toolFieldXYWHMm[2]/2/s+5,roomY+21,`${r.plan.toolFieldXYWHMm[2]} × ${a.roomWorkDepthMm} room work field`,6.5)
 text(16,wallY-3,'Retained wall',6.5)
 const ey=roomY+37;lines(16,ey,['Dashed exterior frame: projected end position only.',`Bare-frame handling envelope ${d.handling.widthMm} × ${d.handling.heightMm} × ${d.handling.depthMm}.`,`Corridor ${a.routeWidthMm} wide × ${a.routeHeightMm} high; no route geometry proved.`],6.5,3.6)
 bar(16,top+17,20,500)
 const start=H-56;const bands=[['01 / Prepare',['Clear room; provide protection,','independent capture and staging.']],['02 / Expose',['Remove trim/board; support and','release sash / glass first.']],['03 / Withdraw',['Capture before fixing release; cut','renewable seals; draw outward.']],['04 / Reinstate',['Inspect; refix; renew seals; test;','refit trim and board.']]] as const
 bands.forEach(([t,body],k)=>{const xx=16+(k%2)*(W-32)/2,yy=start+Math.floor(k/2)*15;text(xx,yy,t,7.5,true);lines(xx,yy+4,[...body],6.5,3.5)})
 footer(W,H,[`Authored grade ${r.source.exteriorGradeZMm}; sill ${d.sillAboveAuthoredGradeMm} above it. Platform and safe lift unqualified.`, 'No capture equipment, tool stroke, lowering route or safe working position is established.'])
}
const generated:string[]=[]
for(const [format,W,H] of [['a4',210,297],['b5',176,250]] as const){for(const [name,draw] of [['retained',main],['sequence',companion]] as const){p=[];draw(W,H);const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" role="img"><title>${name==='retained'?'North window / retained opening':'North window / access and renewal'}</title><defs><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 3L3 0M2 4L4 2" stroke="#000" stroke-width="${T.lineMm.secondary}"/></pattern></defs><g font-family="${esc(PLT_CANDIDATE_TOKENS.fontFamily)}" fill="#000" stroke-linecap="butt" stroke-linejoin="miter">${p.join('')}</g></svg>`;const file=`window-${name}-${format}.svg`;save(file,svg);generated.push(file)}}
const sourcePaths=['project/oas/studies/window-replacement-head-jamb-sill.svg','project/oas/studies/window-replacement-access.svg','project/oas/window-replacement-result.md','project/oas/studies/window-replacement-case.json'];save('source-receipt.json',JSON.stringify({schema:'window-renewal-print-review/1',status:'Presentation candidate only; no design admission',caseDigest:r.caseDigest,bindingDigest:r.source.bindingDigest,opening:o,frame:f,interface:i,dimensions:d,evidence:r.evidence,sourceFiles:sourcePaths.map(path=>({path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')})),outputs:generated},null,2)+'\n')
save('review.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Window renewal — print review</title><style>body{margin:0;background:#ecebe7;color:#111;font:16px Arial}header{max-width:1080px;margin:32px auto;padding:0 16px}h1{font-weight:400}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;max-width:1100px;margin:auto;padding:16px}figure{margin:0}img{width:100%;display:block;background:white}figcaption{padding:12px 0}a{color:inherit}@media(max-width:650px){main{grid-template-columns:1fr}header{margin:20px auto}}</style><header><h1>North window / print review</h1><p>Print-review candidates. Geometry is source-bound; product, weather and handling remain unqualified. No construction release or book insertion.</p><p><a href="window-retained-a4.svg">A4 section</a> · <a href="window-sequence-a4.svg">A4 sequence</a> · <a href="window-retained-b5.svg">B5 section</a> · <a href="window-sequence-b5.svg">B5 sequence</a></p><p>Tap a plate to open it; zoom for notes. Print PDFs at 100%.</p><p>Full-size inspection sources: <a href="../../../project/oas/studies/window-replacement-head-jamb-sill.svg">head / jamb / sill</a> · <a href="../../../project/oas/studies/window-replacement-access.svg">access study</a> · <a href="../../../project/oas/window-replacement-result.md">evidence and limits</a>.</p></header><main><figure><a href="window-retained-b5.svg"><img src="window-retained-b5.svg" alt="Section-first retained fabric and removable frame plate"></a><figcaption>01 · Retained opening / removable frame</figcaption></figure><figure><a href="window-sequence-b5.svg"><img src="window-sequence-b5.svg" alt="Outward bare frame access reservations and sequence"></a><figcaption>02 · Access / release / reinstatement</figcaption></figure></main></html>`)
console.log(JSON.stringify({generated,geometry:r.geometry,acceptance:r.acceptance}))
