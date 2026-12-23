import type {FeedResult} from './study-stock-feed.js'

export function drawFeed(r:FeedResult) {
 const {wall:w,feed:f,access:a}=r,[x,z]=w.axis,[sx,sz]=w.socket
 const Y=(y:number)=>420+3.7*(y-w.face),Z=(h:number)=>310+3.7*(z-h)
 const X=(v:number)=>946+2.15*(v-x),H=(h:number)=>371+2.15*(z-h)
 const n=(v:number)=>Number(v.toFixed(2))
 const text=(x:number,y:number,t:string,c='')=>`<text x="${x}" y="${y}" class="${c}">${t}</text>`
 const rows=(x:number,y:number,ts:string[])=>ts.map((t,i)=>text(x,y+26*i,t)).join('\n')
 const rect=(x:number,y:number,x2:number,y2:number,c:string)=>`<rect x="${x}" y="${y}" width="${x2-x}" height="${y2-y}" class="${c}"/>`
 const [,,top]=f.tangent,ty=f.tangent[1],ey=f.end[1],ez=f.end[2]
 const cap=f.cases[0],rad=w.socketSleeveRadius
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1300 930" width="1300" height="930">
<title>Study north · straight stock and temporary downward bend, held</title>
<style>text{font:17px sans-serif;fill:#153546}.big{font:bold 32px sans-serif}.head{font:bold 21px sans-serif;fill:#006653}.warn{font:bold 18px sans-serif;fill:#a5411c}.face{fill:#f0cd99;stroke:#986129}.layer{fill:#dae4e6;stroke:#99adb3}.void{fill:white;stroke:#183d4a}.move{fill:none;stroke:#be4e26;stroke-width:2;stroke-dasharray:6 4}.tip{fill:#028470;fill-opacity:.32;stroke:#006653}.axis{fill:none;stroke:#006653;stroke-width:3}</style>
<rect width="1300" height="930" fill="#fafaf6"/>
${text(44,55,'Study north   /   Feed the continuous length','big')}
${text(44,92,'HELD    ·    No sleeve joint, fitted-body extraction or authorised work. Dimensions in mm.','warn')}
${text(44,146,`01   Section X${x}   ·   Study left, hall beyond core →`,'head')}
${w.layers.map(l=>rect(Y(l.y[0]),202,Y(l.y[1]),596,l.role==='complete-moving-face'?'face':'layer')).join('\n')}
${rect(Y(w.core[0]),202,706,596,'layer')}
${rect(Y(w.face),Z(z+f.guide.sleeveOuterMm/2),706,Z(z-f.guide.sleeveOuterMm/2),'void')}
${rect(Y(w.face),Z(z+f.guide.mouthClearMm/2),706,Z(z-f.guide.mouthClearMm/2),'tip')}
${rect(Y(ty-f.L),Z(z+f.cap),Y(ty),Z(z-f.cap),'tip')}
<path class="axis" d="M706 310 H${Y(ty)} A${3.7*f.R} ${3.7*f.R} 0 0 0 ${Y(ey)} ${Z(ez)}"/>
${rect(Y(ey-f.cap),Z(ez),Y(ey+f.cap),Z(ez-f.L),'tip')}
${rect(Y(cap.y[0]),Z(cap.z[1]),Y(cap.y[1]),Z(cap.z[0]),'move')}
${text(47,212,`Tangent Y${ty} / Z${top}`)}
${text(47,240,`Rear datum · Ø${2*f.cap} × ${f.L} ahead`)}
${text(47,341,`R${f.R} turn`)}
${text(47,369,'Cap sweep')}
${text(28,469,`Y${ey} / Z${ez}`)}
${text(535,250,`Core Y${w.core[0]}`)}
${text(535,391,`ID ${f.guide.sleeveClearMm} / mouth ${f.guide.mouthClearMm}`)}
${text(535,420,'Straight screen')}
${text(535,449,'Cut unproved','warn')}
${text(45,620,`Finish Y${w.face}   ·   oak Y${n(w.parked[1])}–${n(w.parked[4])}   ·   hall finish Y${w.hall}`)}
${text(782,146,'02   Retained face   /   XZ detail','head')}
${rect(X(w.parked[0]),H(w.parked[5]),1248,470,'face')}
<path d="M${X(w.parked[0])} ${H(w.lifted[5])} H1248" class="move"/>
${[[x,z],[sx,sz]].map(([u,v])=>`<circle cx="${X(u)}" cy="${H(v)}" r="${2.15*rad}" class="void"/>`).join('')}
${text(845,213,`Socket X${sx} / Z${sz} stationary`)}
${text(1070,277,`Lift to ${w.lifted[5]}`)}
${text(1070,349,`Top ${w.parked[5]}`)}
${text(842,435,`Lighting X${x} / Z${z}`)}
${rows(790,507,[`OD ${2*rad} socket sleeve screen, if continuous`,`Top gap ${n(w.installedSocketEdge)} → ${n(w.liftedSocketEdge)} on lift before draw`,`Lighting slot bound ${w.cutIfLiftOverSleeve.join(' × ')} before setting`,'No face cut or first rest established.'])}
<path d="M44 655H1256" stroke="#9badad"/>
${text(44,700,'03   Registration governs','head')}
${rows(44,739,[`Local tip spare ${n(f.localTipSpare)} · stock ${n(f.stockTurnSpare)}`,`Rear / centre / lead to finish`,cap.finishReserve+' / '+f.cases[1].finishReserve+' / '+f.cases[2].finishReserve+' with assumed inflation','Actual capture datum unknown.'])}
${text(462,700,'04   Access fails','head')}
${rows(462,739,[`Shoulder reach ${a.reach}`,`Mouth ${n(a.mouthSpare)} · leading tip ${n(a.leadingPointSpare)}`,`Type80 overlap ${a.overlap.map(n).join(' × ')}`,'No supported presentation.'])}
${text(885,700,'05   Whole route held','head')}
${rows(885,739,[`Hall straight ${n(f.hallStraight)}`,`Installed plan tangent Y${r.continuity.installedPlanTangent}`,'Downturn is a temporary trial.','No return to installed path proved.'])}
${text(44,891,'IAS    /    source '+r.digest.slice(0,16)+'    ·    Dimensions govern. Service fronts below the cut stay separate from the upper oak face.')}
</svg>\n`
}
