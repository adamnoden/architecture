export function drawCassette(r) {
  const { cargoMm: [diameter, height], jacketMm: [jacket], cargoCentreMm: [x,y] } = r.geometry
  const [dx,dy] = r.offset
  const [hold,rest] = r.route.slice(-2)
  const f = v => v.toFixed(2)
  const line = (x,y,label,style='') => `<text x="${x}" y="${y}" class="${style}">${label}</text>`
  const rows = (x,y,labels) => labels.map((s,i)=>line(x,y+27*i,s)).join('\n')
  const path = r.route.map(([a,b]) => [110 + (a-x)*.32, 690-(b-y)*.32].join(','))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1152 846" width="1152" height="846">
<title>Plant · captive cassette gauge, height budget and guarded route</title>
<style>text{font:17px sans-serif;fill:#173345}.title{font:bold 30px sans-serif}.h{font:bold 19px sans-serif;fill:#006961}.hold{font:bold 17px sans-serif;fill:#993910}</style>
<rect width="1152" height="846" fill="#faf9f3"/>
${line(36,48,'Plant   /   One captive support from parked duty to rest','title')}
${line(36,82,'OCCUPIED FFL   ·   mm   /   hypothetical geometry only   /   no load, service or movement approval','hold')}
${line(36,125,'01    Plan   ·   north up','h')}
<g transform="translate(220 317) scale(.43 -.43)" fill="none" stroke-width="5">
<circle r="${diameter/2}" stroke="#006961"/>
<g transform="translate(${dx} ${dy})">
<circle r="${jacket/2}" stroke="#7097ac" stroke-dasharray="15 9"/>
<rect x="${-r.side/2}" y="${-r.side/2}" width="${r.side}" height="${r.side}" fill="#006961" fill-opacity=".09" stroke="#173345"/>
<path d="M-30 0H30M0 -30V30" stroke="#993910"/>
</g></g>
${line(430,125,'02    Jacket-centred trial','h')}
${rows(430,163,[`Complete Ø${diameter}  /  jacket Ø${jacket}`,`Square ${r.side}  ·  offset (${dx}, +${dy})`,`Aligned spare   ${f(r.square.alignedSpare)}`,`Free yaw spare   ${f(r.square.yawSpare)}`,'Include swivel, brakes and locks.'])}
${line(430,330,'03    Same running gear','h')}
${rows(430,365,['Wet and locked → cool and drain','Support and release services','Restrain → travel → hold at rest','Return → lock → reinstate and test','Horizontal parking restraint only'])}
<g stroke="#006961" fill="none" stroke-width="2">
<rect x="784" y="144" width="80" height="342"/>
<rect x="784" y="144" width="80" height="${342*r.flatProjectionAndAllowance/height}" fill="#f8ceae"/>
<path d="M758 486H1100M864 144H1090"/></g>
${line(770,125,'04    Height limits','h')}
${rows(880,180,[`Z${height} complete`,`Z${r.ports.relief[2]} relief axis`,`ΔB + top + error ≤ ${r.flatProjectionAndAllowance}`,'','No commanded lift.','B and wheel heights','remain unknown.','','Z0 floor contact'])}
${line(36,543,'05    Centre path   /   guarded extension replaces the earlier rest   /   no wheel-track proof','h')}
<polyline points="${path.join(' ')}" fill="none" stroke="#006961" stroke-width="5"/>
${path.map(p=>`<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="6" fill="#173345"/>`).join('')}
${line(60,653,`${r.eastDraw} east to first turn`)}
${line(60,721,`Start  ${x}, ${y}`)}
${line(470,623,`Hold  ${hold.join(', ')}`)}
${line(890,623,`Rest  ${rest.join(', ')}`)}
${line(425,680,`After setting    interior ${f(r.interior)}    /    moving guard ${f(r.destination.gateMovingMm)}    /    open gate ${f(r.destination.gateOpenMm)}`)}
${line(36,774,'HELD    ·    Verify the factory article, wet and dry reactions, restraint, threshold, floor and rest.','hold')}
${line(36,808,'Keep independent service supports, pressure protection, open discharge and dry access throughout the applicable states.')}
</svg>\n`
}
