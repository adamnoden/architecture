import { readFileSync, writeFileSync } from 'node:fs'
import { deriveNorthRoofFit } from '../../../project/str/studies/north-roof-fit.js'
import { ringRoofHeight } from '../../../compiler/reference-house/georgian/roof-surfaces.js'
import { PUBLICATION_DRAWING_TOKENS as T } from '../../../compiler/publication-drawing/tokens.js'
import { PLT_CANDIDATE_TOKENS as P } from '../../../compiler/publication-drawing-v2/plt-candidate-tokens.js'

const study = await deriveNorthRoofFit()
const { cases: [retained, limited, raised, taller], deck, xBack, carton, yStart, yTurn, landing,
  handoff, west, east, court, overhang, ridgeInset, shell, seat, sole, northCourt, northGarden,
  seam, primaryQ, secondaryQ, near, far, straight, gutter, water, alternateHeads, noseMargins } = study
const n = v => Number(v.toFixed(4)), f = (v,k=1) => v.toFixed(k).replace('-', '−')
const xml = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const output = (file, data) => {
  if (/\b(?:undefined|NaN|Infinity)\b/.test(data)) throw Error('Invalid section value in ' + file)
  const url = new URL(file,import.meta.url)
  if (process.argv.includes('--check')) {
    if (readFileSync(url, 'utf8') !== data) throw Error('Stale occupied roof cut ' + file)
  } else writeFileSync(url,data)
}
if (study.completeBasis || !study.permanentAccessRequired) throw Error('Review the continuous-access brief')
for (const [format,w,h] of [['b5',176,250],['a4',210,297]]) {
  const book = format === 'b5', l=14, r=w-l, m=w/2, foot=h-53
  for (const [sheet, name, title, station] of [
    ['01','west','The stair runs out of headroom','West stair    /    Y ' + yStart + '    /    looking north'],
    ['02','north','A narrow seat over the loggia','North court    /    X ' + northCourt.x + '    /    looking west'],
    ['03','court','The drip must reach the tray','South court    /    X ' + f(seam) + '    /    looking west'],
  ]) {
    const scale = name === 'west' ? book ? 40 : 30 : book ? 10 : 8
    const out = [], push = x=>out.push(x)
    const txt = (x,y,s,cls='note',align='start') => push('<text x="'+n(x)+'" y="'+n(y)+'" class="'+cls+'" text-anchor="'+align+'">'+xml(s)+'</text>')
    const row = (x,y,msg,cls='note',align='start')=>msg.forEach((s,i)=>txt(x,y+4*i,s,cls,align))
    const poly = (points,cls='main',fill='none',closed=false) => push('<path d="M'+points.map(([x,y])=>n(x)+' '+n(y)).join('L')+(closed?'Z':'')+'" class="'+cls+'" fill="'+fill+'"/>')
    const line = (a,b,x,y,c='main')=>poly([[a,b],[x,y]],c)
    const box = (x,y,u,v,c='main',fill='white')=>poly([[x,y],[u,y],[u,v],[x,v]],c,fill,true)
    const point = (x,y)=>push('<circle cx="'+n(x)+'" cy="'+n(y)+'" r=".55"/>')
    const arrow = (a,b,x,y,cls='main') => {
      line(a,b,x,y,cls)
      const d = Math.atan2(y-b,x-a)
      for (const t of [d-.47,d+.47]) line(x,y,x-1.7*Math.cos(t),y-1.7*Math.sin(t),cls)
    }
    const vdim = (x,y,z,s,side=1) => {
      line(x,y,x,z,'fine')
      for (const t of [y,z]) line(x-1.15,t+1.15,x+1.15,t-1.15,'main')
      txt(x+2.4*side,(y+z)/2+.8,s,'bold',side===1?'start':'end')
    }
    const lead = (a,b,x,y,lines,side=1) => {
      point(a,b)
      poly([[a,b],[x-side*4,y-1],[x,y-1]],'fine')
      row(x+1.4*side,y,lines,'note',side>0?'start':'end')
    }
    const path = (a,b,fill,c='main') => poly([...a,...b.slice().reverse()],c,fill,true)
    push('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'mm" height="'+h+'mm" viewBox="0 0 '+w+' '+h+'" role="img"><title>'+xml(title)+'</title><desc>'+xml(station)+'. Permanent loft access remains required. No complete option passes.</desc>')
    push('<metadata>'+xml(JSON.stringify({source:study.source,station,scale,developmentOnly:true}))+'</metadata>')
    push('<defs><pattern id="hatch" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 2L2 0M1 3L3 1" class="fine"/></pattern></defs>')
    push('<style>text{font-variant-ligatures:none;font-feature-settings:"liga" 0,"clig" 0;font-family:'+P.fontFamily+';fill:#101010}.title{font-weight:700;font-size:6.1px}.label{font-size:3.15px}.note,.bold{font-size:2.85px}.bold,.tag{font-weight:700}.tag{font-size:2.65px;letter-spacing:.26px}.profile,.cut,.main,.fine,.dash,.datum{stroke:#101010;stroke-linejoin:round}.profile{stroke-width:'+T.lineMm.profile+'}.cut{stroke-width:'+T.lineMm.cut+'}.main{stroke-width:'+T.lineMm.primary+'}.fine,.dash,.datum{stroke-width:'+T.lineMm.secondary+'}.dash{stroke-dasharray:1.5 1}.datum{stroke:#555;stroke-dasharray:5 1.5 1 1.5}</style>')
    push('<rect width="'+w+'" height="'+h+'" fill="white"/>')
    txt(l,13,'OCCUPIED HOUSE     /     ROOF SECTIONS','tag')
    txt(r,13,sheet+'    /    03','tag','end')
    line(l,16,r,16,'profile')
    txt(l,24.6,title,'title')
    txt(l,31,station,'label')
    txt(r,31,format.toUpperCase()+'    /    1 : '+scale,'bold','end')
    const note = (i,label,s) => { const y=foot+i*8.2; line(l,y,r,y,'fine'); txt(l,y+5.05,label,'bold'); txt(l+34,y+5.05,s) }
    line(l,h-17,r,h-17,'profile')
    txt(l,h-10,'Development only    /    Permanent loft access required    /    No complete option passes','note')
    txt(r,h-10,'mm    /    Z0 ground','note','end')
    // Cover to lining. Render each material band at the actual slope,
    // combining the sub-millimetre surface layers into adjacent boundaries.
    const thickness = Object.fromEntries(study.layers.map(v=>[v.id,v.thickness]))
    const cladding = thickness.zinc+thickness.openBoards+thickness.ventCounterrail
    const band = [0,cladding,cladding+thickness.breather+thickness.bareCellularGlass,
      study.normal-seat.primaryDepth,study.normal]
    const fills = ['#d7d7d7','#f3f3f3','#c6c6c6','url(#hatch)']
    if (name==='west') {
      const X = x => m+(x-ridgeInset)/scale
      const Z = z => 41+(taller.ridge-z)/scale
      const roof = (v,x,d=0) => ringRoofHeight(v.roof,x,yStart)-d/Math.cos(v.pitchDeg*Math.PI/180)
      const outer = -overhang, end = Math.min(court+overhang, yStart)
      // The near face changes at X = Y on the southwest diagonal. Stop the cut there.
      const section = (v,d)=>[outer,ridgeInset,end].map(x=>[X(x),Z(roof(v,x,d))])
      for (let i=0;i<4;i++) path(section(raised,band[i]),section(raised,band[i+1]),fills[i],'fine')
      poly(section(raised,0),'cut')
      poly(section(raised,study.normal),'profile')
      poly(section(taller,0),'dash')
      const bx=xBack-carton.width/2, ex=xBack+carton.width/2
      const base=deck+carton.lift, top=base+carton.height
      const contact=ridgeInset+(raised.ridge-raised.vertical-top)/Math.tan(raised.pitchDeg*Math.PI/180)
      box(X(bx),Z(top),X(ex),Z(base),'profile','none')
      poly([[X(contact),Z(top)],[X(ex),Z(top)],[X(ex),Z(roof(raised,ex,study.normal))]],'main','#111',true)
      row(X(xBack),Z(base+1190),['Upright','carton',carton.width+' × '+carton.height],'bold','middle')
      line(X(west),Z(deck),X(east),Z(deck),'cut')
      line(X(east),Z(deck),r,Z(deck),'datum')
      txt(r,Z(deck)+7,'Attic datum  +'+deck,'bold','end')
      const nose=deck+raised.walkClear
      line(X(east),Z(nose),X(east),Z(deck),'dash')
      vdim(X(east)+3,Z(nose),Z(deck),f(raised.walkClear))
      line(X(east),Z(nose),X(east)+4,Z(nose),'fine')
      lead(X(ex),Z(top-45),X(ex)+30,Z(top)-14,['Carton shortfall',f(-raised.cartonReserve)+' mm'])
      lead(X(ridgeInset-550),Z(roof(taller,ridgeInset-550)),X(ridgeInset)-27,44,['Further 350 lift','Ridge +'+f(taller.ridge)],-1)
      lead(X(ridgeInset),Z(raised.ridge),X(ridgeInset)+18,Z(raised.ridge)-1,['Solid ridge +'+f(raised.ridge)])
      lead(X(850),Z(roof(raised,850,study.normal)),X(850)+5,Z(deck)-13,['Underside','50°  /  +900'])
      txt(X(west),Z(deck)+5,'West   X '+west)
      txt(X(east),Z(deck)+5,'Upper nose   X '+east,'bold','end')
      const { window, yNorth, first, steps, going } = study
      const sub = book ? 100 : 75
      line(l,Z(deck)+11,r,Z(deck)+11,'fine')
      txt(l,Z(deck)+17,'WEST WINDOW     /     RETURN LANDING SEEN AGAINST THE OPENING','tag')
      txt(r,Z(deck)+17,'1 : '+sub,'bold','end')
      const Y = v => l+2+(v-yStart)/sub
      const H = v => foot-3-(v-first)/sub
      const radius = ((window.width/2)**2+(window.head-window.spring)**2)/(2*(window.head-window.spring))
      const points=Array.from({length:41},(_,i)=>{
        const d=window.width*(i/40-.5)
        return [Y(window.centre+d),H(first+window.head-radius+Math.sqrt(radius**2-d**2))]
      })
      const sill=H(first+window.sill)
      poly([[points[0][0],sill],...points,[points.at(-1)[0],sill]],'fine','#eee',true)
      const profile = [[Y(yStart),H(first)]]
      for(let i=1;i<=steps;i++){
        const y=Y(yStart+going*(i-1))
        profile.push([y,profile.at(-1)[1]],[y,H(first+(landing-first)*i/steps)])
      }
      poly([...profile,[Y(yNorth),H(landing)]],'cut')
      txt(l,H(first)-13,'First  +'+first,'note')
      lead(Y(yTurn+going),H(landing),Y(yNorth)+6,H(landing)-4,['Landing +'+landing,'Y '+yTurn+' to '+yNorth])
      row(r,H(landing)-4,['West opening at Y '+window.centre,'+'+(first+window.sill)+' to +'+(first+window.head)],'note','end')
      note(0,'01    Walk','Nose clearance falls '+f(2000-raised.walkClear)+' below 2000. Peak clearance is '+f(raised.peakClear)+'.')
      note(1,'02    Handoff','The first-floor landing leaves '+handoff+' against an 1100 target.')
      note(2,'03    Raise again','At +1250 the carton clears by '+f(taller.cartonReserve)+'. The window still crosses the landing.')
      note(3,'04    Support','The higher head adds '+f(alternateHeads[1].additionalKn)+' kN of masonry. Restraint remains open.')
    } else {
      const north=name==='north'
      // Local Q increases into the court on either cut. On the north side
      // the paper axis increases with Y, on the south side with Q.
      const X = q => m+ (north ? 4100-q : q-4300)/scale
      const Z = z => 40 + (7950-z)/scale
      const rise = Math.tan(limited.pitchDeg*Math.PI/180)
      const zinc = q => limited.eaves + (court-q)*rise
      const plane = (q,d) => zinc(q)-d/Math.cos(limited.pitchDeg*Math.PI/180)
      const end=court+overhang, start=3580
      const strip = d => [[X(start),Z(plane(start,d))],[X(end),Z(plane(end,d))]]
      for (let i=0;i<4;i++) path(strip(band[i]),strip(band[i+1]),fills[i],'fine')
      poly(strip(0),'cut')
      poly(strip(study.normal),'profile')
      line(X(court),Z(zinc(court)),X(court),Z(6480),'datum')
      line(X(end),Z(zinc(end)),X(primaryQ),Z(limited.primary),'profile')
      line(X(end),Z(plane(end,cladding)),X(secondaryQ),Z(limited.secondary),'main')
      const [back,front]=gutter.limits
      const gutterLine = [[X(back),Z(gutter.back)],[X(back),Z(gutter.bottom)],[X(front),Z(gutter.bottom)],[X(front),Z(gutter.front)]]
      poly(gutterLine,'profile')
      if (north) {
        const q=shell-northCourt.y, half=seat.receiverSide/2
        const slab = (bottom,height,fill) => box(X(q+half),Z(bottom+height),X(q-half),Z(bottom),'main',fill)
        const bed=seat.head+seat.lowerBed
        slab(6460,seat.head-6460,'url(#hatch)')
        slab(seat.head,seat.lowerBed,'#222')
        slab(bed,seat.receiver,'#ddd')
        slab(bed+seat.receiver,seat.upperBed,'#222')
        slab(sole-seat.sole,seat.sole,'#aaa')
        const hq=seat.heelLength/2
        path([q+hq,q-hq].map(a=>[X(a),Z(plane(a,study.normal))]),[[X(q+hq),Z(sole)],[X(q-hq),Z(sole)]],'#444')
        line(X(q),Z(7420),X(q),Z(6430),'datum')
        lead(X(q),Z(sole+17),X(q)+15,Z(sole)-3,['Heel '+seat.heelLength+' long','Sole '+seat.sole+' at +'+sole])
        lead(X(q),Z(bed+seat.receiver/2),X(q)+15,Z(bed+seat.receiver/2),[seat.receiverSide+' × '+seat.receiverSide+' block',seat.receiver+' deep'])
        lead(X(q-half),Z(seat.head),X(q)+15,Z(seat.head)+6,['Masonry +'+seat.head,'Beds '+seat.lowerBed+' and '+seat.upperBed])
        lead(X(4040),Z(plane(4040,cladding+145)),X(4040)-15,47,['Insulation '+thickness.bareCellularGlass,'Zinc roof 25°'],-1)
        lead(X(end),Z(plane(end,study.normal)),X(end)-9,Z(plane(end,study.normal))-7,['Primary '+seat.primaryDepth,'End +'+f(limited.noseBottom)],-1)
        lead(X(back),Z(gutter.back),X(back)+14,Z(gutter.back)-2,['Back +'+gutter.back,'Gap '+f(limited.gutterBackGap)])
        txt(X(q),Z(6430)+3,'Y '+northCourt.y,'bold','middle')
        txt(X(court),Z(6430)+3,'Court','note','end')
        lead(X(primaryQ),Z(limited.primary),X(primaryQ)-10,Z(limited.primary)-13,['Trial edge','Support open'],-1)
        note(0,'01    Bearing','At Y '+northCourt.y+' and '+northGarden.y+' the adverse web leaves '+f(limited.seat[0])+' beyond the 10 minimum.')
        note(1,'02    Roof lift','The unraised 25° field misses by '+f(-retained.seat[0])+'. The '+f(limited.eaves-retained.eaves)+' lift is a non-loft control.')
        note(2,'03    Hip','Extending the full primary to the second drip loses '+f(-noseMargins[2])+' at the hip.')
        note(3,'04    Jamb','A west shift still misses the window limit by '+f(study.minX-study.maxX,3)+'. No seat is selected.')
      } else {
        const z=Z(straight.crest)
        // This is a projected receiving interval, not a fabricated tray wall.
        line(X(near),z,X(far),z,'cut')
        line(X(near),z-1.7,X(near),z+1.7,'main')
        line(X(far),z-1.7,X(far),z+1.7,'main')
        const [dryA,dryB]=straight.endDry
        line(X(dryA),z+7,X(dryB),z+7,'dash')
        arrow(X(dryA),z+5,X(near),z+5)
        for (const [q,level] of [[primaryQ,limited.primary],[secondaryQ,limited.secondary]]) {
          point(X(q),Z(level)); arrow(X(q),Z(level)+2,X(q),z-1,'dash')
        }
        lead(X(primaryQ),Z(limited.primary),X(primaryQ)+12,Z(limited.primary)-11,['Zinc +'+f(limited.primary),'Q '+primaryQ])
        lead(X(secondaryQ),Z(limited.secondary),X(secondaryQ)+11,Z(limited.secondary)-1,['Breather +'+f(limited.secondary),'Q '+secondaryQ])
        lead(X(3960),Z(plane(3960,cladding+140)),X(3960)+14,45,['25° control',study.normal+' normal'])
        lead(X(4020),Z(plane(4020,study.normal)),X(4020)-9,Z(6870),['Underside','Primary ends','at Q '+end],-1)
        lead(X(far),z,X(near)+19,z-3,['Wet end','Q '+near+'–'+far])
        row(X(dryB)+2,z+10,['Dry park',straight.stroke+' stroke'])
        lead(X(front),Z(gutter.bottom),X(front)-5,Z(gutter.bottom)+5,['Gutter +'+gutter.bottom],-1)
        const dimX = r-11
        vdim(dimX,Z(limited.primary),Z(gutter.bottom),f(limited.primary-gutter.bottom))
        line(dimX-2,Z(limited.primary),dimX+2,Z(limited.primary),'fine')
        line(dimX-2,Z(gutter.bottom),dimX+2,Z(gutter.bottom),'fine')
        txt(X(court)-3,Z(6490),'Court wall line','note','end')
        txt(X(back)+4,Z(6470),'Vertical projection only','bold')
        const yFlow=Z(6700)
        txt(l,yFlow,'DUTY PATHS    /    SCHEMATIC','tag')
        txt(l,yFlow+6,'Court')
        arrow(l+10,yFlow+5,l+17,yFlow+5)
        txt(l+19,yFlow+6,'N   normal')
        poly([[l+13,yFlow+5],[l+13,yFlow+11]],'dash')
        arrow(l+13,yFlow+11,l+17,yFlow+11)
        txt(l+19,yFlow+12,'E   N blocked')
        txt(l,yFlow+18,'Basket spill at '+f(water.service.ground.failedBasket.firstSideOvertopping,2))
        note(0,'01    Normal N','Roof '+f(water.inward,4)+' + court '+f(water.courtFlow,5)+' = '+f(water.duty,5)+' L/s at 216 mm/h.')
        note(1,'02    Exchange','The old edge misses by '+(near-end)+'. New drips fall '+(primaryQ-near)+' and '+(far-secondaryQ)+' inside the wet end.')
        note(2,'03    Blocked N','The narrow E chamber feed carries '+f(water.service.ground.concentrated.uniformHigh,3)+' L/s on the high lip.')
        note(3,'04    Long works','At '+f(water.longBackup,5)+' L/s a half-blocked outlet misses the 20 allowance by '+f(-water.long.halfObstructedReserve,2)+'.')
      }
    }
    push('</svg>')
    output(name+'-'+format+'.svg',out.join('\n')+'\n')
  }
}

const report = [
  '# Occupied roof comparison',
  '',
  'A permanent stair to the loft remains required. All four sections fail as complete options. The limited 25° lift is a non-loft control only.',
  '',
  'Lengths in mm. Headroom is measured at the upper nose. The carton and web columns show signed reserve. The web uses the original sole at +' + sole + ' after the adverse setting shift.',
  '',
  '| Pitch | Eaves | Ridge | Peak clear | Nose | Carton | Court web | Garden web |',
  '|---|---:|---:|---:|---:|---:|---:|---:|',
  ...study.cases.map(v=>'| '+v.pitchDeg+'° | '+[v.eaves,v.ridge,v.peakClear,v.walkClear,v.cartonReserve,...v.seat].map(a=>f(a)).join(' | ')+' |'),
  '',
  '## Read the cuts together',
  '',
  '| Cut | A4 | B5 | What to look for |',
  '|---|---|---|---|',
  '| West at Y'+yStart+' | [1:30](west-a4.svg) | [1:40](west-b5.svg) | Solid upper field at 50° and +900. Even the separate '+study.railProjection+' mm rail inset gives '+f(raised.railEdgeClear)+' mm, short of 2000. The black wedge cuts into the carton. The dashed weather line adds a further 350. The inset shows the landing against the window. |',
  '| North at X'+northCourt.x+' | [1:8](north-a4.svg) | [1:10](north-b5.svg) | Limited 25° control. The two thin beds and the sole consume the wallhead allowance. Watch the first corner where a deeper nose runs into the hip. |',
  '| South at X'+f(seam)+' | [1:8](court-a4.svg) | [1:10](court-b5.svg) | Same 25° control at the tray seam. Drips are vertical projections. Dry travel is offset on paper for clarity. The duty arrows show separate conditions. |',
  '',
  'The hatching marks the primary depth and cut masonry. The zinc, ventilation and boarding share the outer band. The vapour control layer is grouped with the lower board. The west profile stops where X reaches the section Y on the diagonal. These sections reserve positions for the trial weather edges. Their support, joints and performance remain open.',
  '',
  '## Consequences',
  '',
  ...alternateHeads.map(h=>'The +'+h.head+' wallhead puts the sole at +'+h.newSole+' with '+f(h.webAfterSetting,3)+' of web, adds '+f(h.additionalKn,2)+' kN of masonry and needs '+f(h.eachRestraintKnPerMPerKpa,4)+' kN/m per signed kPa at **each** restraint. Neither line is qualified.\n'),
  'The ordinary north route carries a trial duty of '+f(water.duty,5)+' L/s. The full east approach after a lost north route has '+f(water.pairedShort-water.duty,5)+' L/s of reserve under the paired errors, while the concentrated high-lip feed only gives '+f(water.service.ground.concentrated.uniformHigh,5)+' L/s. The separate long renewal duty is '+f(water.longBackup,5)+' L/s. A half-obstructed basket outlet misses the 20 mm allowance by '+f(-water.long.halfObstructedReserve,2)+'. Full blockage first spills at '+f(water.service.ground.failedBasket.firstSideOvertopping,2)+'. No discharge route has been proved.',
  '',
  'Read the [structural interpretation](../../../project/str/north-roof-fit.md), [shared derivation](../../../project/str/studies/north-roof-fit.ts) and [digital proof](proof.md). These specimens are outside the book and gallery.',
  '',
]
output('README.md',report.join('\n'))
