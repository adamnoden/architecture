import type { calculateSteelPrecast } from '../../../compiler/reference-house/current-design/steel-precast-kernel.js'
import { erectionTorqueEnvelope } from '../../../compiler/reference-house/current-design/steel-stability-kernel.js'
import { auditWholeFloorGravity, type GravityOrigin, type GravityCut, type GravityCouple } from '../../../compiler/reference-house/current-design/whole-floor-gravity-kernel.js'

type Split = ReturnType<typeof calculateSteelPrecast>
type Rect = readonly [number, number, number, number]
type XY = readonly [number, number]
type Load = Pick<GravityCut,'originId'|'atXYMm'|'permanentKn'|'variableKn'>
const door = 'service-spine-bridge', arch = 'plant-intermediate-bridge', tail = 'plant-intermediate-cap-tail'
const overlap = 'unjoined-cap-lintel-overlap/'
export const boxTrial = {
  boxAxis: 9273, width: 56, depth: 200, gauge: 8, doorBed: 74, doorInset: 10,
  capStart: 9336, bedInset: 5, archBed: 110, bearingAxis: 3710, setting: 4, plate: 20, steelKgM3: 7850,
}
type Trial = typeof boxTrial
const edges = ([a,b,c,d]: Rect, t: number): Rect => [a-t,b-t,c+t,d+t]
const meet = (a: Rect,b: Rect) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
const surround = (a: Rect,b: Rect) => a[0] <= b[0] && b[2] <= a[2] && a[1] <= b[1] && b[3] <= a[3]
const centre = (r: Rect): XY => [(r[0]+r[2])/2,(r[1]+r[3])/2]

/** Independent XY setting of every member and bed. For rectangular translations
 * the swept rectangle and common intersection are exact in both axes. */
export function checkBoxTerritory(r: Split, v: Trial) {
  const wall = r.masonryServiceSpine?.geometry, cap = r.transverseCapBoundary?.geometry
  const service = r.beams.find(b=>b.id===door), uc = r.beams.find(b=>b.id===arch)?.section
  if (!wall || !cap || !service || !uc || r.settings.serviceSpineSupport !== 'masonry-ns-east-split'
    || !cap.finitePierGeometryScreen || r.settings.upperWallEdits.walls.length || r.settings.upperEnvelopeCore || r.rearEndPlate)
    throw Error('Unedited occupied split case required')
  if (Object.values(boxTrial).length !== Object.keys(v).length
    || Object.keys(boxTrial).some(k => !(Number.isFinite(v[k as keyof Trial]) && v[k as keyof Trial] > 0))
    || Math.min(v.width,v.depth) <= 2*v.gauge) throw Error('Invalid box or setting')
  const [x0,x1] = wall.sourceWallCoreXMm, [doorS,doorN] = wall.doorYMm
  const [y0,y1] = cap.sourceCoreYMm, [archW,archE] = cap.archXMm
  const [start,end] = cap.capExtentXMm, y = cap.axisYMm, lo = service.a[1], hi = service.b[1]
  const { boxAxis: x, bearingAxis: by, setting: t, capStart: cut } = v
  const length = r.settings.padstoneLengthMm
  if (![x0,x1,doorS,doorN,y0,y1,archW,archE,start,end,y,lo,hi,length,uc.widthMm,uc.depthMm,
    r.settings.layout.steelSideClearanceMm,r.section.topBearingSteelTopMm,r.settings.soffitReserveMm,
    r.settings.groundCeilingMm].every(Number.isFinite)
    || !(lo<doorS && doorS<doorN && doorN<hi && start<archW && archW<archE && archE<end
      && x0<x1 && y0<y1 && length>0 && v.gauge<v.doorInset && v.gauge<length))
    throw Error('Invalid occupied geometry or diaphragm')
  const box: Rect = [x-v.width/2,lo,x+v.width/2,hi]
  const flange: Rect = [cut,y-uc.widthMm/2,end,y+uc.widthMm/2]
  const bedD = (a: number): Rect => [x-v.doorBed/2,a,x+v.doorBed/2,a+length]
  const bedA = (a: number): Rect => [a,by-v.archBed/2,a+length,by+v.archBed/2]
  const beds = [bedD(lo+v.doorInset),bedD(hi-length-v.doorInset),bedA(archW-length-v.bedInset),bedA(archE+v.bedInset)]
  // Use the occupied cores as proposed local seat territory. Measure the
  // extension beyond the old finite stock cuts separately. No transfer credit.
  const [[westStart,westEnd],[eastStart,eastEnd]] = cap.finiteBearingTerritoriesXMm
  if (![westStart,westEnd,eastStart,eastEnd].every(Number.isFinite) || westEnd!==archW || eastStart!==archE)
    throw Error('Missing original seat cuts')
  const supports: Rect[] = [[x0,lo,x1,doorS],[x0,doorN,x1,hi],[start,y0,archW,y1],[archE,y0,end,y1]]
  const holes: Rect[] = [[x0,doorS,x1,doorN],[archW,y0,archE,y1]]
  // Do not allow an edited third beam through the two proposed swept heads.
  for (const b of r.beams) if (b.id!==door && b.id!==arch) {
    const [[u,w],[m,n]]=[b.a,b.b]
    const half = b.section.widthMm/2
    const footprint: Rect = u===m ? [u-half,Math.min(w,n),u+half,Math.max(w,n)]
      : [Math.min(u,m),w-half,Math.max(u,m),w+half]
    if ((u!==m && w!==n) || !footprint.every(Number.isFinite) || [box,flange].some(h=>meet(edges(h,t),footprint)))
      throw Error('Unsupported adjacent stock')
  }
  const swept = beds.map(b=>edges(b,t))
  if (swept.some((b,i) => holes.some(h=>meet(b,h)) || !surround(supports[i],b))) throw Error('Adverse bed crosses opening or core')
  if (swept.some((b,i) => swept.slice(i+1).some(n=>meet(b,n)) || meet(b,edges(i<2 ? flange : box,t))))
    throw Error('Adverse bed crosses neighbouring stock')
  if (swept.slice(2).some(b=>!surround(edges(flange,-t),b))) throw Error('Arch bed extends past flange')
  // The door base sits within its wider bed. The contact width is only the box width.
  const lip = (v.doorBed-v.width)/2-2*t
  if (lip < 0 || v.doorInset < 2*t) throw Error('Door flange loses bed')
  const gap = cut-box[2]-2*t
  if (gap < r.settings.layout.steelSideClearanceMm || meet(edges(box,t),edges(flange,t)))
    throw Error('Steel gap lost')
  if (!(x < start && start < cut && cut < x1 && flange[1] >= lo && flange[3] <= hi))
    throw Error('Plate no longer covers the junction')
  const soffit = r.section.topBearingSteelTopMm-v.plate-Math.max(v.depth,uc.depthMm)
    - r.settings.soffitReserveMm-r.settings.groundCeilingMm
  if (soffit < 0) throw Error('Head invades reserved soffit')
  return { x0,x1,y,lo,hi,start,end,uc,length,box,flange,beds,swept,gap,lip,soffit,
    extraStockBedMm: [Math.max(0,westStart-swept[2][0]),Math.max(0,swept[3][2]-eastEnd)],
    bedToDoor: swept[2][1]-doorN, bedToArch: archW-swept[2][2],
    archLip: swept[2][0]-edges(flange,-t)[0], contactAreas: [v.width*length,v.archBed*length] }
}

/** Intersect both plate legs with every floor rectangle and gross core.
 * A projected solid is a conflict until it has a known entry line. */
function plateEntries(r:Split, fit:ReturnType<typeof checkBoxTerritory>) {
  const {x0,x1,lo,hi,flange,end}=fit
  const legs:Rect[]=[[x0,lo,x1,hi],[x1,flange[1],end,flange[3]]]
  const floor=r.precastFloor
  const supports=floor.topology.supports
  const solids=[
    ...[...floor.units,...floor.closures].map(p=>({id:'floor/'+p.id,rect:p.rect,
      lines:p.reactions.map(q=>({id:q.supportId,span:q.crossMm,centre:q.bearingCentreMm}))})),
    ...r.geometry.upperWalls.map(w=>{
      const vertical=w.a[0]===w.b[0]
      const axis=vertical ? 0 : 1
      const extent=[w.a[1-axis],w.b[1-axis]]
      const span=[Math.min(...extent),Math.max(...extent)]
      const rect:Rect=vertical ? [w.core[0],span[0],w.core[1],span[1]] : [span[0],w.core[0],span[1],w.core[1]]
      const lines=supports.filter(s=>s.axis===(vertical?'x':'y') && s.atMm===w.a[axis])
        .map(s=>({id:s.id,span,centre:s.atMm}))
      return {id:'internal-wall/'+w.id,rect,lines}
    })]
  const entries=solids.flatMap(p=>{
    if (!p.rect.every(Number.isFinite) || p.rect[0]>=p.rect[2] || p.rect[1]>=p.rect[3]) throw Error('Invalid floor contact solid')
    const touched=legs.filter(t=>meet(t,p.rect))
    if (!touched.length) return []
    const lines=p.lines.flatMap(q=>{
      const s=supports.find(s=>s.id===q.id)
      if (!s) throw Error('Missing entry support')
      const n=s.axis==='x'?0:1, i=1-n
      return touched.flatMap(t=>{
        const left=Math.max(q.span[0],s.extentMm[0],t[i],p.rect[i])
        const right=Math.min(q.span[1],s.extentMm[1],t[i+2],p.rect[i+2])
        return q.centre>=t[n] && q.centre<=t[n+2] && q.centre>=p.rect[n] && q.centre<=p.rect[n+2] && left<right
          ? [{support:s.id,left,right,centre:q.centre}] : []
      })
    })
    if (!lines.length || lines.some(l=>!['wc-north','plant-intermediate-cap','service-spine-wall'].includes(l.support)))
      throw Error('Unresolved foreign plate contact '+p.id)
    return [{originId:p.id,rect:p.rect,lines}]
  })
  if (new Set(entries.map(e=>e.originId)).size!==entries.length) throw Error('Duplicate plate contact')
  const wc=entries.flatMap(p=>p.lines.filter(v=>v.support==='wc-north').map(v=>({...v,originId:p.originId})))
  for (const a of wc) {
    const solid=entries.find(e=>e.originId===a.originId)!
    if (a.right!==solid.rect[2] || a.left!==Math.max(x0,solid.rect[0]))
      throw Error('Unsupported interior WC line')
  }
  return {entries,wc,legs}
}

/** Substitute only the local plant heads, preserving every affected origin.
 * Compare terminal reactions and outstanding couples without a stiffness law. */
export function closedBoxHeads(r: Split, v = boxTrial, southTransfer = false) {
  const fit = checkBoxTerritory(r,v)
  const { x0,x1,y,lo,hi,start,end,uc,beds,flange } = fit
  const contacts=plateEntries(r,fit)
  const g = r.wholeFloorGravity, axis = v.boxAxis
  if (g.status !== 'computed-boundary-ledger' || !g.splitCapComparison?.junction.coplanarServiceLintelEnvelopeOverlap)
    throw Error('Missing original stock conflict')
  const old = new Set([door,arch,'plant-intermediate-cap-west-tail','plant-intermediate-cap-east-tail'].map(id=>'steel/'+id))
  const retired = new Set(['pad/service-spine-bridge/seat-0/beam-seat',door+'/ideal-end-1-seat-held-at-cap-clash',
    arch+'/ideal-west-seat-held',arch+'/ideal-east-pier-plan-cut'])
  const cuts: GravityCut[] = [], couples: GravityCouple[] = [...g.unresolvedCoupleObligations]
  const origins = g.origins.filter(o=>!old.has(o.id))
  if (g.origins.length-origins.length !== old.size) throw Error('Missing original stock')
  const stock: GravityOrigin[] = [], boxRows: Load[] = [], capRows: Load[] = [], seam: Load[] = []
  // Preserve transverse free moments already recorded at these beam axes.
  for (const id of [door,arch]) {
    const b = g.beamTransfers.find(t=>t.id===id)
    if (!b) throw Error('Missing bridge actions')
    const target = id===door ? boxRows : capRows
    for (const l of b.loads) if (!old.has(l.originId)) {
      target.push({...l,atXYMm:[(l.a[0]+l.b[0])/2,(l.a[1]+l.b[1])/2]})
    }
  }
  const disputed:GravityCut[]=[]
  const wc=g.terminalCuts.filter(l=>l.receiverId==='wc-north')
  if (contacts.entries.some(e=>!origins.some(o=>o.id===e.originId))) throw Error('Foreign contact absent from ledger')
  for (const l of g.terminalCuts) {
    const to = l.receiverId
    if (old.has(l.originId) || retired.has(to)) continue
    // Cut only the eastern fragment from the existing WC load. Its final
    // interval is uniform, ending at the actual clipped line's east end.
    const contact=contacts.wc.find(a=>a.originId===l.originId)
    if (contact && to==='wc-north' && !wc.some(k=>k.originId===l.originId && k.atXYMm[0]>l.atXYMm[0])) {
      const [x,y]=l.atXYMm,{left:split,right}=contact,left=2*x-right
      if (!(left<=split && split<right && Math.abs(y-contact.centre)<1e-6) || l.openingTransferRequired)
        throw Error('Unsupported WC split')
      const segment=(a:number,b:number):GravityCut=>({...l,atXYMm:[(a+b)/2,y],
        permanentKn:l.permanentKn*(b-a)/(right-left),variableKn:l.variableKn*(b-a)/(right-left)})
      if (left<split) cuts.push(segment(left,split))
      const held:GravityCut={...segment(split,right),status:'unlocated-cut',receiverId:'box-trial/held-at-wc'}
      disputed.push(held)
      if (southTransfer) boxRows.push(held)
      else cuts.push(held)
    } else if (to === overlap+door) boxRows.push(l)
    else if (to === overlap+arch || to.startsWith(tail+'/')) capRows.push(l)
    else if (to === overlap+tail) {
      const [x,station] = l.atXYMm
      if (x < start || x > x1 || station < flange[1] || station > flange[3]) throw Error('Entry off T plate')
      seam.push(l)
      // Trial local plate reactions at the box axis and service-wall east face.
      const capFraction = (x-axis)/(x1-axis)
      boxRows.push({...l,atXYMm:[axis,station],permanentKn:l.permanentKn*(1-capFraction),variableKn:l.variableKn*(1-capFraction)})
      capRows.push({...l,atXYMm:[x1,station],permanentKn:l.permanentKn*capFraction,variableKn:l.variableKn*capFraction})
    } else cuts.push(l)
  }
  if (disputed.length!==contacts.wc.length) throw Error('Missing WC entries')
  if (seam.length !== 4) throw Error('Expected three closure strips and the wall at the seam')
  function steel(rows: Load[], name: string, kg: number, atXYMm: XY) {
    const id = 'box-trial/'+name, permanentKn = kg*.00981
    stock.push({id,permanentKn,variableKn:0,atXYMm,kind:'steel-selfweight',basis:'Unqualified plate stock'})
    rows.push({originId:id,permanentKn,variableKn:0,atXYMm})
    return permanentKn
  }
  const kg = v.steelKgM3/1e9, h = v.depth-2*v.gauge, b = v.width-2*v.gauge
  const boxKg = ((v.width*v.depth-b*h)*(hi-lo)+4*b*h*v.gauge)*kg
  const boxG = steel(boxRows,'closed',boxKg,[axis,(lo+hi)/2])
  const coverG = steel(boxRows,'door-leg',kg*(hi-lo)*(x1-x0)*v.plate,[(x0+x1)/2,(lo+hi)/2])
  const ucG = steel(capRows,'UC',uc.massKgM*(end-v.capStart)/1000,[(v.capStart+end)/2,y])
  const plateG = steel(capRows,'arch-leg',kg*uc.widthMm*(end-x1)*v.plate,[(end+x1)/2,y])

  function freeBody(id: string, along: 0|1, rows: Load[], pair: Rect[], contact: number) {
    const normal = 1-along
    const ends = pair.map(rect=>({atXYMm:centre(rect),permanentKn:0,variableKn:0}))
    const [a,b] = ends.map(e=>e.atXYMm[along])
    if (b<=a || ends[0].atXYMm[normal] !== ends[1].atXYMm[normal]) throw Error('Invalid bed axes')
    const vector = (m: number) => along===0 ? [0,m] : [m,0]
    const prior = couples.filter(p=>p.interfaceId===id+'/transverse-load-entry')
    let freeG = prior.reduce((s,p)=>s+p.permanentFirstMomentsKnm[normal],0)
    let freeQ = prior.reduce((s,p)=>s+p.variableFirstMomentsKnm[normal],0)
    for (const l of rows) {
      const ratio = (l.atXYMm[along]-a)/(b-a)
      const arm = (l.atXYMm[normal]-ends[0].atXYMm[normal])/1000
      const mg = l.permanentKn*arm, mq = l.variableKn*arm
      freeG+=mg
      freeQ+=mq
      couples.push({originId:l.originId,interfaceId:'box-trial/'+id,permanentFirstMomentsKnm:vector(mg),variableFirstMomentsKnm:vector(mq)})
      ends.forEach((e,i)=>{
        const f=i===0 ? 1-ratio : ratio
        const permanentKn=l.permanentKn*f, variableKn=l.variableKn*f
        e.permanentKn+=permanentKn
        e.variableKn+=variableKn
        cuts.push({originId:l.originId,receiverId:'box-trial/'+id+'/'+i,atXYMm:e.atXYMm,
          permanentKn,variableKn,status:'unlocated-cut',openingTransferRequired:false})
      })
    }
    return {freeG,freeQ,ends:ends.map(e=>({...e,meanGPlusQMpa:(e.permanentKn+e.variableKn)*1000/contact}))}
  }
  const service = freeBody(door,1,boxRows,beds.slice(0,2),fit.contactAreas[0])
  const transverse = freeBody(arch,0,capRows,beds.slice(2),fit.contactAreas[1])
  const audit = auditWholeFloorGravity([...origins,...stock],cuts,couples)
  if (!(audit.maximumAbsoluteResidualKnOrKnm < 1e-9)) throw Error('Per-origin gravity imbalance')
  // Maximum over absent or one discrete position per precast body, about
  // each actual contact edge. Re-optimise at that edge, not at the old axis.
  function roll(cap: boolean, side: -1|1, includePlate: boolean) {
    const support = cap ? 'plant-intermediate-cap' : 'service-spine-wall'
    const [a,b] = cap ? [x1,end] : [lo,hi]
    const edge = (cap ? v.bearingAxis : axis)+side*((cap?v.archBed:v.width)/2-v.setting)
    const pieces = r.stability.bodies.flatMap(p=>{
      const [l,h] = p.crossMm
      const overlapMm = Math.min(b,h)-Math.max(a,l)
      const transverseEntry=cap ? undefined : contacts.wc.find(q=>q.originId==='floor/'+p.id)
      if (!transverseEntry && (overlapMm<=0 || !p.supportIds.includes(support))) return []
      if (!(h>l) || p.cases.length!==3) throw Error('Invalid placement cases')
      const cases = p.cases.map(s=>{
        const reaction = s.reactions.find(c=>c.supportId===(transverseEntry?.support ?? support))
        if (!s.compressionContacts || !reaction || ![s.shiftMm,reaction.bearingCentreMm,reaction.reactionKn].every(Number.isFinite)) throw Error('Unknown placement contacts')
        return {shiftMm:s.shiftMm,reactionKn:reaction.reactionKn*(transverseEntry ? transverseEntry.right-transverseEntry.left : overlapMm)/(h-l),
          eccentricityMm:(transverseEntry ? (transverseEntry.left+transverseEntry.right)/2 : reaction.bearingCentreMm)-edge}
      })
      return [{partId:p.id,cases,rect:p.rect,normal:p.normalAxis}]
    })
    const expected=contacts.entries.filter(e=>r.precastFloor.units.some(u=>'floor/'+u.id===e.originId)
      && e.lines.some(l=>cap ? l.support===support : l.support===support || l.support==='wc-north'))
    if (expected.length!==pieces.length || expected.some(e=>!pieces.some(p=>'floor/'+p.partId===e.originId
      && p.rect.every((v,i)=>v===e.rect[i])))) throw Error('Missing placement contact')
    if (pieces.length !== (cap ? 4 : 3)) throw Error('Unsupported placement set')
    const envelope = erectionTorqueEnvelope(pieces).placementChallenge
    const witness = side===1 ? envelope.positiveFirst : envelope.negativeFirst
    // Retain the algebraic bound only where a disjoint state attains it.
    let count=0, extreme=-Infinity
    function place(i:number,occupied:Rect[],torque:number) {
      if (i===pieces.length) {
        ++count
        extreme=Math.max(extreme,side*torque)
        return
      }
      place(i+1,occupied,torque)
      const p=pieces[i],r=p.rect
      for (const c of p.cases) {
        const d=c.shiftMm
        const now:Rect=p.normal===0 ? [r[0]+d,r[1],r[2]+d,r[3]] : [r[0],r[1]+d,r[2],r[3]+d]
        if (!occupied.some(k=>meet(k,now))) place(i+1,[...occupied,now],torque+c.reactionKn*c.eccentricityMm/1000)
      }
    }
    place(0,[],0)
    if (Math.abs(extreme-side*witness.torqueKnm)>1e-9) throw Error('Erection extreme requires overlapping bodies')
    // UC stock can move toward the adverse edge. Narrow door contact moves
    // with its box. Keep the floor and T plate on the source axes.
    const memberMoment = cap ? ucG*(y + side*v.setting-edge) : boxG*(-side*v.width/2)
    const plateMoment = cap ? plateG*(y-edge) : coverG*((x0+x1)/2-edge)
    const netKnm = side*(witness.torqueKnm + (memberMoment+(includePlate?plateMoment:0))/1000)
    return {edge,disjointStates:count,parts:witness.pieces,netKnm,minimumCounterMomentKnm:Math.max(0,netKnm)}
  }
  const stage = (cap: boolean, plate: boolean) => [roll(cap,-1,plate),roll(cap,1,plate)]
  return {fit,service,transverse,audit,stock,boxKg,seam,contacts,disputed,southTransfer,
    erection:{bareCap:stage(true,false),platedCap:stage(true,true),platedBox:stage(false,true)},
    restraintProved:false,assemblyProved:false,capacityAccepted:false}
}
