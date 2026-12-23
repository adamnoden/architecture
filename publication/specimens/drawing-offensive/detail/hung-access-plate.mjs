// Same plan scale on both sides. Detail uses a separate, uniform Y/Z scale.
export function drawAccess(r){
 const {input:i,cut,body,limits}=r
 const ink='#182f41',blue='#176782',rust='#a53f24',green='#11685e'
 const label=(x,y,s,size=16,c=ink,w=400)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="${w}">${s}</text>`
 const rect=([x,y,x1,y1],fill,stroke=ink,weight=6)=>`<rect x="${x}" y="${y}" width="${x1-x}" height="${y1-y}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
 const plan=(left,prepared)=>{
  const {desk,chair}=prepared?i.park:i.daily
  const name=(b,s)=>label((b[0]+b[2])/2-114,(b[1]+b[3])/2+(prepared&&s==="desk"?-45:43),s,99,ink,700)
  return `<g transform="translate(${left} 113)">
  ${label(0,0,prepared?'02    Prepared   /   stance only':'01    Daily   /   no stance',21,ink,700)}
  <g transform="translate(-49 -13) scale(.122)">
  ${i.bands.map(b=>rect(b,'#fff',ink,4)).join('')}
  ${Object.entries(i.fixed).filter(([k])=>k.includes('SW/')||k.includes('plinth')).map(([,b])=>rect(b,'#bac6cb')).join('')}
  ${rect(desk,'#d1e4ec')+name(desk,'desk')+rect(chair,'#d1e4ec')+name(chair,'chair')}
  ${rect([r.swept[0],r.swept[1],r.swept[3],r.swept[4]],rust,rust,14)}
  ${prepared?rect(body,'#bbded5',green,12)+name(body,'low')+
    `<circle cx="${i.returnPoint[0]}" cy="${i.returnPoint[1]}" r="60" fill="${rust}"/>`+
    label(i.returnPoint[0]-550,i.returnPoint[1]+33,'return',106,rust):''}
  ${prepared&&cut?`<path stroke="${rust}" stroke-width="17" stroke-dasharray="45 18" d="M${cut.limits[0]} ${cut.y}H${cut.limits[1]}"/>`:''}
  </g></g>`
 }
 const [a,b,c]=i.poses
 const top=a[5]+i.release.upperFaceGapMm
 const section=(p,color)=>rect([p[1],-p[5],p[4],-p[2]],color,color,1)
 const lines=(x,y,items)=>items.map((s,j)=>label(x,y+j*25,s,16,j?ink:blue,j?400:700)).join('')
 const dim=([x,y,u,v])=>[x,y,u,v].join(' / ')
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1210" height="783" viewBox="0 0 1210 783">
 <rect width="1210" height="783" fill="#f5f5f0"/>
 <g font-family="DejaVu Sans, sans-serif">
 ${label(32,45,'Study   /   Access to the first gravity-hung face',30,ink,700)}
 ${label(32,73,'SW200     •     south/0/0/0     •     mm     •     +Y down in plan, +Z up in section     •     red marks the panel and blocked crossing',16)}
 ${plan(32,false)+plan(602,true)}
 ${lines(32,512,['Daily desk   /   '+dim(i.daily.desk),
 'South Y ≤ '+limits.southMax+' or west X ≤ '+limits.westMax+' falls outside the room.',
 'Minimum centre X and Y are at least '+limits.minY+'.',
 'East leaves '+r.dailyLateral+' lateral. North leaves '+r.dailyNormal+' normal.',
 'Either exceeds the '+i.crew.reach+' reach even to the nearest edge.'])}
 ${lines(602,512,['Parked desk   /   '+dim(i.park.desk),
 'Chair   /   '+dim(i.park.chair),
 'Low body   /   '+dim(body),
 ...(cut?['At Y '+cut.y+' the openings are at most '+cut.gaps.join(' / ')+'.',
 'Body width '+(body[2]-body[0])+'. '+(cut.blocked?'No crossing from the return point.':'Route unproved.')]:['No shared cut. Route unproved.'])])}
 <path d="M32 636H1178" stroke="#9cabaf"/>
 <g transform="translate(-5 775) scale(.14)">
 ${section(a,blue)+section(c,rust)}
 ${rect([a[1],-top-45,a[4],-top],ink,ink,1)}
 <path d="M${a[1]} ${-b[5]}H${c[4]}" stroke="${green}" stroke-width="3"/>
 </g>
 ${lines(120,666,['Y–Z   /   '+i.piece.sizeMm.join(' × ')+' × '+(a[4]-a[1])+'     •     '+i.piece.movingKg.toFixed(5)+' kg',
 'Blue installed Z '+a[2]+'–'+a[5]+'. Lift '+i.piece.releaseMm+', then draw '+i.piece.roomwardDrawMm+' to Y '+c[4]+'.',
 'Upper gap '+i.release.upperFaceGapMm+' → '+r.remainingUpperGap+'. Body to sweep '+r.panelGap.toFixed(2)+'.',
 'Midpoint distances   /   '+r.distances.map(d=>d.toFixed(2)).join(' → ')+'.'])}
 ${lines(660,666,['Held   /   comparison only','Point reach cannot demonstrate a grip or stop release.',
 'No support transfer, first rest or crew access proved.', 'Replay   /   '+r.digest.slice(0,26)])}
 </g></svg>\n`.replace(/ +$/gm,"")
}
