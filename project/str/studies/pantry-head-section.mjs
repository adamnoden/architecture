/** X–Z section. Both level bands use the same scale and the same FFL0 datum. */
export function renderPantryHeadSection(result) {
  const g = result.geometry, upper = g.upper, lower = g.lower, scale = 0.39
  const xMin = upper.ends[0] - 220, xMax = g.floorEdgeMm
  const upperLow = g.service.z[0] - 60, lowerHigh = g.slabTopMm + 220
  const lowerLow = lower.bedBottom - 220
  const x = value => 115 + (value-xMin)*scale
  const y = value => value >= upperLow ? 120+(g.upperWallTopMm-value)*scale : 512+(lowerHigh-value)*scale
  const out = []
  const text = (xx, yy, label, css='note', anchor='start') =>
    out.push(`<text x="${xx}" y="${yy}" class="${css}" text-anchor="${anchor}">${label}</text>`)
  const rect = (a, b, lo, hi, css) =>
    out.push(`<rect x="${x(a)}" y="${y(hi)}" width="${(b-a)*scale}" height="${(hi-lo)*scale}" class="${css}"/>`)
  const line = (a,b,c,d,css='rule') =>
    out.push(`<path d="M${a} ${b} L${c} ${d}" class="${css}"/>`)
  const zTick = z => {line(x(xMin)-9,y(z),x(xMin),y(z));text(x(xMin)-14,y(z)+5,String(z),'tick','end')}
  const note = (yy, title, rows) => {
    text(1068,yy,title,'label')
    rows.forEach((v,i)=>text(1068,yy+25+i*20,v))
  }
  const dimension = (a,b,yy,label) => {
    line(x(a),yy,x(b),yy,'dim');line(x(a),yy-4,x(a),yy+4,'dim');line(x(b),yy-4,x(b),yy+4,'dim')
    text((x(a)+x(b))/2,yy-7,label,'tick','middle')
  }
  const pocket = (head, top) => {
    for (const [a,b] of [[head.ends[0],head.opening[0]],[head.opening[1],head.ends[1]]]) {
      rect(a,b,head.bedBottom,head.bottom,'bed')
      // This is the outline of locally replaced stock; never add it back as a bearing.
      rect(a,b,head.bedBottom,top,'pocket')
    }
    rect(...head.ends,head.bottom,head.top,'steel')
    rect(...head.ends,head.top,head.bedTop,'bed')
  }
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 880" role="img" aria-labelledby="title desc">
<title id="title">Two straight heads at the former pantry opening</title>
<desc id="desc">An aligned X–Z section through the upper slider, upper plate, lower opening, lower plate and their finite jamb pockets. Both level bands share one scale; the intervening vertical distance is omitted.</desc>
<style>text{font-family:Arial,sans-serif;fill:#182b35}.heading{font-size:31px;font-weight:700}.deck{font-size:17px}.label{font-size:18px;font-weight:700}.note{font-size:15px}.tick{font:14px monospace}.minor{font-size:13px}.rule,.dim,.break,.trace,.pocket,.sight{fill:none}.rule,.dim{stroke:#52656b;stroke-width:1}.break{stroke:#889695;stroke-dasharray:8 6}.masonry{fill:#ece5da;stroke:#ac9c8a}.rc{fill:#d7e1e4;stroke:#708b94}.steel{fill:#24516a;stroke:#16374a}.bed{fill:#daa94f;stroke:#a77b31;stroke-width:.7}.service{fill:#bde4dd;stroke:#327b73}.pocket{stroke:#a34231;stroke-width:1.7;stroke-dasharray:6 3}.trace{stroke:#70569a;stroke-width:1.8;stroke-dasharray:7 4}.sight{stroke:#7a8e96;stroke-width:1;stroke-dasharray:2 5}</style>
<rect width="1400" height="880" fill="#fffdf9"/>`)
  text(44,52,'Two straight heads at the former pantry opening','heading')
  text(44,83,`Aligned X–Z section at Y${g.axisYMm}. Dimensions in mm. Z is measured from ground FFL0.`,'deck')
  line(44,99,1352,99)
  // Upper head, masonry and the formed packet. The opening is deliberately clear.
  rect(xMin,upper.opening[0],upperLow,upper.bedBottom,'masonry')
  rect(upper.opening[1],xMax,upperLow,upper.bedBottom,'masonry')
  rect(xMin,upper.ends[0],upper.bedBottom,g.upperWallTopMm,'masonry')
  rect(upper.ends[1],xMax,upper.bedBottom,g.upperWallTopMm,'masonry')
  rect(...upper.ends,upper.bedTop,g.upperWallTopMm,'masonry')
  pocket(upper,upper.bedTop)
  rect(...g.service.x,...g.service.z,'service')
  text(x((g.service.x[0]+g.service.x[1])/2),y((g.service.z[0]+g.service.z[1])/2)+5,'320 × 260','tick','middle')
  line(x(upper.opening[0]),y(g.service.minimum),x(upper.opening[1]),y(g.service.minimum),'sight')
  for (const z of [g.upperWallTopMm,upper.bottom,g.service.z[1],g.service.z[0]]) zTick(z)
  dimension(upper.opening[0],upper.opening[1],y(upperLow)-4,`upper opening ${upper.opening[1]-upper.opening[0]}`)
  ;[upper.opening[0],upper.opening[1]].forEach(v=>text(x(v),y(upperLow)+19,'X'+v,'tick','middle'))
  note(132,'Upper slider head',[
    `Steel  ${upper.ends[1]-upper.ends[0]} × ${g.coreBoundsYMm[1]-g.coreBoundsYMm[0]} × ${upper.top-upper.bottom}`,
    `Both jamb tops  Z${upper.bedBottom}`,
    `Steel underside / top  ${upper.bottom} / ${upper.top}`,
    `Top bed ends at  Z${upper.bedTop}`,
    `Masonry above bed  ${g.upperWallTopMm-upper.bedTop}`,
    `West seat  X${upper.ends[0]}–${upper.opening[0]}`,
    `East seat  X${upper.opening[1]}–${upper.ends[1]}`
  ])
  note(335,'Service crossover',[
    `Packet  Z${g.service.z[0]}–${g.service.z[1]}`,
    `Minimum finished intrados  Z${g.service.minimum}`,
    `Bare steel reserve  ${upper.bottom-g.service.minimum}`
  ])
  line(x(xMin),467,x(xMax),467,'break')
  text(44,492,`Vertical break  ·  Z${lowerHigh}–${upperLow} omitted. Horizontal positions and scale continue across the break.`,'minor')
  // Keep the upper jamb over the lower opening rather than projecting a solid wall across it.
  rect(xMin,upper.opening[0],g.slabTopMm,lowerHigh,'masonry')
  rect(upper.opening[1],xMax,g.slabTopMm,lowerHigh,'masonry')
  rect(xMin,xMax,g.slabBottomMm,g.slabTopMm,'rc')
  text(x(xMin)+12,y((g.slabBottomMm+g.slabTopMm)/2)+5,'RC200','label')
  rect(xMin,lower.opening[0],lowerLow,lower.bedBottom,'masonry')
  rect(lower.opening[1],xMax,lowerLow,lower.bedBottom,'masonry')
  rect(xMin,lower.ends[0],lower.bedBottom,lower.bedTop,'masonry')
  rect(lower.ends[1],xMax,lower.bedBottom,lower.bedTop,'masonry')
  pocket(lower,lower.bedTop)
  const xe=x(result.upperAxes[1])
  line(xe,y(upper.bedBottom)+8,xe,y(upperLow)-3,'trace')
  line(xe,513,xe,y(g.slabTopMm)-2,'trace')
  text(xe+8,538,'Upper east axis','minor')
  text(xe+8,557,'X'+result.upperAxes[1],'tick')
  for (const z of [g.slabTopMm,g.slabBottomMm,lower.bottom]) zTick(z)
  dimension(lower.opening[0],lower.opening[1],y(lowerLow)-2,`retained lower opening ${lower.opening[1]-lower.opening[0]}`)
  ;[lower.opening[0],lower.opening[1]].forEach(v=>text(x(v),y(lowerLow)+23,'X'+v,'tick','middle'))
  note(526,'Lower opening head',[
    `Steel  ${lower.ends[1]-lower.ends[0]} × ${g.coreBoundsYMm[1]-g.coreBoundsYMm[0]} × ${lower.top-lower.bottom}`,
    `Both jamb tops  Z${lower.bedBottom}`,
    `Steel underside / top  ${lower.bottom} / ${lower.top}`,
    `Top bed ends at  Z${lower.bedTop}`,
    `West seat  X${lower.ends[0]}–${lower.opening[0]}`,
    `East seat  X${lower.opening[1]}–${lower.ends[1]}`,
    `Floor edge  X${g.floorEdgeMm}`
  ])
  line(44,827,1352,827)
  text(44,852,`Blue = steel   ·   Ochre = ${g.bedMm} mm trial bed   ·   Dashed red = locally replaced jamb stock   ·   Purple = projected reaction axis`,'note')
  text(1068,790,'Pre-site comparison','label')
  text(1068,812,'Bed, masonry and roll restraint unqualified.','minor')
  out.push('</svg>')
  return out.join('\n')+'\n'
}
