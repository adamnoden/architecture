// Drawing data is computed, never supplied separately from the comparison.
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
const text=(x,y,s,size=23,fill='#182d39',weight=400)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${esc(s)}</text>`
function canvas(w,h,title,sub){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0 0 L6 3 L0 6 z" fill="#245e85"/></marker><marker id="wetarrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0 0 L6 3 L0 6 z" fill="#a24b22"/></marker></defs><rect width="100%" height="100%" fill="#fffdf8"/><g font-family="DejaVu Sans, sans-serif">${text(35,48,title,33,'#182d39',700)}${text(35,83,sub,19)}</g><g font-family="DejaVu Sans, sans-serif">`}
function plot(x,y,s){const pt=p=>[x+p[0]*s,y-p[1]*s],rect=(b,fill,stroke='#52616a',opacity=1)=>{const q=pt([b[0],b[1]+b[3]]);return `<rect x="${q[0]}" y="${q[1]}" width="${b[2]*s}" height="${b[3]*s}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" opacity="${opacity}"/>`};const path=(p,color='#245e85',dash='',arrow='arrow')=>`<polyline points="${p.map(v=>pt(v).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-dasharray="${dash}" marker-end="url(#${arrow})"/>`;const label=(p,s,sz=18,color='#182d39')=>{const q=pt(p);return text(q[0],q[1],s,sz,color,700)};return {pt,rect,path,label}}
export function drawReuseOverview(r){
 const {wet,dry}=r,f=r.sourcePlan.folded,src=f.frontApproach
 const w=1500,h=1645,p=plot(250,850,.046)
 let a=canvas(w,h,'G116 / coordinated service reservations','12 × 12 m retained house · dashed orange wet actor · blue source route · no acceptance')
 a+=p.rect(r.sourcePlan.house,'#e6e8e6','#324750')
 for(const q of r.sourcePlan.pavilion){if(q.id==='south-bay')continue;a+=p.rect(q.plan,'#d9d9dd','#858691',.7)}
 for(const q of f.groundPathEnvelope)a+=p.rect(q,'#c6dfec','#4b809b',.6)
 for(const q of [...src.ramps,...src.landings])a+=p.rect(q.plan,'#d9ebf2','#6798ad')
 a+=p.rect(wet.main,'#edc6a7','#a24b22')+p.rect(wet.nib,'#edc6a7','#a24b22')+p.rect(wet.rack,'#b2673e','#81431c')+p.rect(wet.receiver,'#f6ddae','#a24b22')
 a+=p.rect(dry.station.outer,'#bacfdf','#245e85')+p.rect(dry.host.outer,'#bacfdf','#245e85')
 a+=p.path(src.route)+p.path([...f.bypass].reverse())+p.path(wet.actor.path,'#a24b22','8 5','wetarrow')
 a+=p.label([14800,2300],'PAVILION / RWT',17)+p.label([1000,10300],'HOUSE',24)+p.label([11900,-2300],'WET BAY',17,'#8a4122')+p.label([-2600,-3800],'DRY STATION',17,'#245e85')+p.label([-2600,-8500],'DRY HOST',17,'#245e85')+p.label([7100,-10000],'FOLDED APPROACH',18)
 a+=p.label([1000,13500],'GARDEN END',17)+p.label([1200,-200],'FOLD FOOT',17)
 a+=text(35,1460,'Wet stepped bay: +0.025744 m²; separated portal and static obstacle screens only.',22)+text(35,1500,'Dry rotation clears folded guard footprint; independent west route and Study end still fail.',22)+text(35,1540,'Scale: 1 m = 46 drawing units. North up. All coordinates in mm.',19)
 a+='</g></svg>'
 // Escape dedicated panel: path from actual wet exit via canopy, threshold,
 // each folded flight, foot and west bypass, plus both dry approaches.
 const q=plot(260,850,.046);let b=canvas(w,h,'G116 / protected escape is not proved','Full source route to garden endpoint; dashed orange = wet proposal, dotted purple = dry proposal')
 b+=q.rect(r.sourcePlan.house,'#ececea','#6e7f84')
 for(const z of f.groundPathEnvelope)b+=q.rect(z,'#d5e7ef','#7199ae')
 for(const z of [...src.ramps,...src.landings])b+=q.rect(z.plan,'#d5e7ef','#7199ae')
 b+=q.rect(wet.main,'#edc6a7','#a24b22')+q.rect(wet.nib,'#edc6a7','#a24b22')+q.rect(dry.station.outer,'#bacfdf','#245e85')+q.rect(dry.host.outer,'#bacfdf','#245e85')
 for(const z of r.sourcePlan.pavilion.filter(v=>v.id.includes('post')||v.id.includes('canopy')))b+=q.rect(z.plan,'#999999','#52616a',.7)
 b+=q.path(wet.actor.path,'#a24b22','8 5','wetarrow')+q.path(r.sourcePlan.folded.frontApproach.route)+q.path([...f.bypass].reverse())
 b+=q.path(dry.escape.hostRoute,'#9c459c','4 6')+q.path(dry.escape.stationRoute,'#9c459c','4 6')
 b+=q.path([[0,-600],[-1500,-600]],'#245e85')+q.path([[4500,-8000],[4500,-4000]],'#245e85')
 b+=q.label([-3250,-5400],'ESC-H · approach held',16,'#9c459c')+q.label([-1600,-1880],'ESC-S · approach held',16,'#9c459c')
 b+=q.label([1000,13500],'ESC-G · garden',18)+q.label([1450,-350],'ESC-F · foot',18)+q.label([6100,200],'ESC-T · threshold',18)
 b+=q.label([6500,-1750],'ESC-C · canopy joint',17,'#bd4131')+q.label([12000,-2900],'ESC-W · wet exit',18,'#a24b22')+q.label([-2600,-9700],'ESC-D · dry host',18)
 const [cx,cy]=q.pt([6000,-1500]);b+=`<circle cx="${cx}" cy="${cy}" r="8" fill="none" stroke="#b94435" stroke-width="3"/><line x1="${cx+8}" y1="${cy}" x2="${cx+60}" y2="${cy-15}" stroke="#b94435" stroke-width="2"/>`
 const [lx,ly]=q.pt([dry.escape.sourceWestExtentMm,-8200]),[rx]=q.pt([dry.escape.minimumWestReservationMm,-8200])
 b+=`<line x1="${lx}" y1="${ly}" x2="${rx}" y2="${ly}" stroke="#b94435" stroke-width="4"/><line x1="${lx}" y1="${ly-65}" x2="${lx}" y2="${ly+65}" stroke="#b94435" stroke-dasharray="6 4"/><line x1="${rx}" y1="${ly-65}" x2="${rx}" y2="${ly+65}" stroke="#b94435" stroke-dasharray="6 4"/>`+text(34,1450,'West reservation −3328 vs source −2600: 728 mm unproved extent.',22,'#b94435',700)
 b+=text(34,1490,'Threshold Z0 → folded foot Z−1800 → west bypass → garden [1000,13500,−1800].',19)+text(34,1530,'Canopy endpoint Z−15 vs threshold Z0; four post/guard conflicts; dry approaches unproved.',19)+text(34,1570,'Scale: 1 m = 46 drawing units. North up.',19)
 b+='</g></svg>'
 return {'wet-reuse-overview.svg':a,'wet-reuse-escape.svg':b}
}
