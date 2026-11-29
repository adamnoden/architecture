/** Drawing projection only; all selected geometry/checks come from the register. */
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function drawInternalOpeningProfiles(register){
 const cols=4,w=320,h=345,scale=.058,rows=Math.ceil((register.profiles.length+register.retired.length)/cols);
 const pieces=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols*w} ${rows*h+110}" width="${cols*w}" height="${rows*h+110}"><rect width="100%" height="100%" fill="#fff"/><style>text{font-family:Arial,sans-serif;fill:#202329}.title{font-size:23px;font-weight:bold}.head{font-size:15px;font-weight:bold}.note{font-size:12px}.small{font-size:11px}</style><text x="16" y="29" class="title">Internal raw-opening profiles</text><text x="16" y="51" class="note">Occupied RC reference. Local heights; rough void continues to structural floor top. Rings/supports and net masonry remain unqualified.</text>`];
 for(const [index,p]of register.profiles.entries()){
  const x=index%cols*w,y=75+Math.floor(index/cols)*h,cx=x+w/2,base=y+245,
   X=v=>cx+(v-(p.roughIntervalMm[0]+p.roughIntervalMm[1])/2)*scale,Z=z=>base-z*scale,
   [lo,hi]=p.roughIntervalMm,half=(hi-lo)/2,R=(half*half+p.riseMm*p.riseMm)/(2*p.riseMm),cz=p.headLocalMm-R,angle=Math.asin(half/R),
   arc=(radius,reverse=false)=>Array.from({length:49},(_,i)=>{const a=-angle+2*angle*(reverse?48-i:i)/48;return[cx+radius*Math.sin(a)*scale,Z(cz+radius*Math.cos(a))];}),
   inner=arc(R),outer=arc(R+p.radialRingMm,true),path=[...inner,...outer].map((q,i)=>(i?'L':'M')+q.map(v=>v.toFixed(3)).join(' ')).join(' ')+'Z';
  pieces.push(`<g><rect x="${x+6}" y="${y}" width="${w-12}" height="${h-7}" rx="3" fill="#fafafa" stroke="#d5d8dc"/><text x="${x+16}" y="${y+21}" class="head">${esc(p.level+' · '+p.id)}</text><text x="${x+16}" y="${y+39}" class="small">${esc(p.wallId+' · raw '+(hi-lo)+' mm')}</text>`);
  const bottom=Z(p.rawBottomLocalMm),spring=Z(p.springLocalMm);
  for(const [side,jamb]of [[-1,p.hostJambPlanWidthsMm[0]],[1,p.hostJambPlanWidthsMm[1]]]){
   const depth=Math.min(400,jamb),start=side<0?X(lo-depth):X(hi);
   if(depth>0)pieces.push(`<rect x="${start}" y="${spring}" width="${depth*scale}" height="${bottom-spring}" fill="#d5d1c7" stroke="#666"/>`);
  }
  pieces.push(`<path d="${path}" fill="#d5d1c7" stroke="#666"/><line x1="${x+25}" x2="${x+w-25}" y1="${base}" y2="${base}" stroke="#333"/><line x1="${x+25}" x2="${x+w-25}" y1="${bottom}" y2="${bottom}" stroke="#999" stroke-dasharray="3 3"/>`);
  const check=register.crossoverChecks.find(c=>c.openingId===p.id);
  if(check){const start=X(check.packetAlongMm[0]),end=X(check.packetAlongMm[1]);
   pieces.push(`<rect x="${start}" y="${Z(check.bandLocalMm[1])}" width="${end-start}" height="${(check.bandLocalMm[1]-check.bandLocalMm[0])*scale}" fill="#c3d8e5" stroke="#315d78"/><text x="${x+16}" y="${y+296}" class="note">Finished packet margin ${check.minimumReserveMm.toFixed(1)} mm</text>`);
  }
  pieces.push(`<text x="${x+16}" y="${y+276}" class="small">Head / spring ${p.headLocalMm} / ${p.springLocalMm} · base ${p.rawBottomLocalMm}</text><text x="${x+16}" y="${y+317}" class="small">${p.ringNeedsReturnOrJunctionUnion?'Ring needs actual return / junction union':'Host jamb footprint only; resistance not accepted'}</text></g>`);
 }
 for(const [i,p]of register.retired.entries()){
  const index=register.profiles.length+i,x=index%cols*w,y=75+Math.floor(index/cols)*h;
  pieces.push(`<g><rect x="${x+6}" y="${y}" width="${w-12}" height="${h-7}" fill="#eee" stroke="#bbb"/><text x="${x+16}" y="${y+25}" class="head">${esc(p.level+' · '+p.id)}</text><text x="${x+16}" y="${y+53}" class="note">Retired opening; full wall infill</text><text x="${x+16}" y="${y+80}" class="small">${esc(p.wallId+' · '+p.formerRoughIntervalMm.join('–'))}</text><text x="${x+16}" y="${y+108}" class="small">Former height unknown: no net mass credit.</text></g>`);
 }
 return pieces.join('')+'</svg>';
}
