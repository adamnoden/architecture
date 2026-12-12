import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import type { calculateSteelPrecast } from '../../../compiler/reference-house/current-design/steel-precast-kernel.js'
import { compressionOnlyPadContact } from '../../../compiler/reference-house/current-design/portal-bearing-kernel.js'
import { signedElasticBeamResponse } from '../../../compiler/reference-house/current-design/beam-statics-kernel.js'
import { auditWholeFloorGravity, type GravityOrigin, type GravityCut } from '../../../compiler/reference-house/current-design/whole-floor-gravity-kernel.js'

type Split=ReturnType<typeof calculateSteelPrecast>
type Rect=readonly [number,number,number,number]
type XY=readonly [number,number]
type Load=Pick<GravityCut,'originId'|'atXYMm'|'permanentKn'|'variableKn'>
const door='service-spine-bridge', arch='plant-intermediate-bridge', tail='plant-intermediate-cap-tail'
const overlap='unjoined-cap-lintel-overlap/'
const edges=([a,b,c,d]:Rect,t:number):Rect=>[a-t,b-t,c+t,d+t]
const meet=(a:Rect,b:Rect)=>a[0]<b[2] && b[0]<a[2] && a[1]<b[3] && b[1]<a[3]
const surround=(a:Rect,b:Rect)=>a[0]<=b[0] && b[2]<=a[2] && a[1]<=b[1] && b[3]<=a[3]
const centre=(r:Rect):XY=>[(r[0]+r[2])/2,(r[1]+r[3])/2]
const {min,max}=Math
export const twinInput={
  separation:200,railWidth:42,railDepth:160,bridgeWidth:120,bridgeDepth:90,gauge:8,
  setting:4,sideGap:35,sillBearing:100,slot:20,plate:20,interlayer:10,padDepth:200,
  crossOffset:37.5,inset:10,steelKgM3:7850,
}
type Trial=typeof twinInput

/** Independent plan setting of stock and contact strips against fixed masonry and floor. */
export function twinTerritory(r:Split,q=twinInput) {
  assert.ok(Object.keys(twinInput).every(k=>Number.isFinite(q[k as keyof Trial])&&q[k as keyof Trial]>0)
    && min(q.railWidth,q.railDepth,q.bridgeDepth,q.bridgeWidth,q.sillBearing)>2*q.gauge)
  const wall=r.masonryServiceSpine?.geometry, cap=r.transverseCapBoundary?.geometry
  const service=r.beams.find(b=>b.id===door),uc=r.beams.find(b=>b.id===arch)?.section
  const s=r.settings
  assert.ok(wall && cap && service && uc && s.serviceSpineSupport==='masonry-ns-east-split'
    && !s.upperWallEdits.walls.length && !s.upperEnvelopeCore && !r.rearEndPlate)
  const raw=readFileSync(new URL('../../had/studies/water-replan.json',import.meta.url))
  assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),'089f0dac2f2e89272dc2ea85a10c2208f2fd797d')
  const rings=JSON.parse(raw.toString()).model.internalArchControls
  const [x0,x1]=wall.sourceWallCoreXMm, [lo,hi]=[service.a[1],service.b[1]]
  const [start,end]=cap.capExtentXMm, y=cap.axisYMm,x=wall.axisXMm
  const east=r.geometry.eastArchReceiver,ex=east.wallAxisXMm
  const [ds,dn]=wall.doorYMm, [aw,ae]=cap.archXMm
  assert.deepEqual([rings.plantAxisY,rings.plant.centre,rings.plant.rawSpan,rings.spine.centre,rings.spine.rawSpan],
    [y,(aw+ae)/2,ae-aw,(ds+dn)/2,dn-ds])
  assert.equal(rings.ringCrown,rings.head+rings.radialRing)
  assert.equal(s.padstoneWidthMm,east.coreWidthMm)
  const {setting:t,railWidth:w,bridgeWidth:b,slot,interlayer:shim}=q
  const z=r.section.topBearingSteelTopMm,qz=z-q.plate,rz=qz-q.railDepth,bz=rz-shim,bottom=bz-q.bridgeDepth
  const soffit=bottom-s.groundCeilingMm-s.soffitReserveMm
  assert.ok(soffit>=0 && bottom>rings.ringCrown+s.minimumArchClearanceMm,'Stack too deep')
  const ys=[y-q.separation/2,y+q.separation/2], xs=[x-q.crossOffset,x+q.crossOffset]
  const [south,north]=ys
  const flange:Rect=[x1,y-uc.widthMm/2,end,y+uc.widthMm/2]
  const capZone:Rect=[x0,flange[1],ex+east.coreWidthMm/2,flange[3]]
  const strip:Rect=[x0,lo,x1,hi],bridge:Rect=[x-b/2,lo,x+b/2,hi]
  const rails:Rect[]=ys.map(v=>[x-b/2,v-w/2,ex+east.coreWidthMm/2-10,v+w/2])
  assert.ok(rails.every(a=>surround(capZone,edges(a,t))) && q.separation-w-2*t>=s.layout.steelSideClearanceMm
    && x-b/2-t>=x0 && x+b/2+t<=x1,'Rail outside plate or core')
  const gap=q.sideGap
  const fillers:Rect[]=[[lo,rails[0][1]-gap],[rails[0][3]+gap,rails[1][1]-gap],[rails[1][3]+gap,hi]]
    .map(([a,d])=>[x-q.sillBearing/2,a+q.inset,x+q.sillBearing/2,d-q.inset])
  assert.ok(gap-2*t>=s.layout.steelSideClearanceMm && fillers.every(a=>a[3]-a[1]>2*q.gauge
    && surround(edges(bridge,-t),edges(a,t)) && !rails.some(b=>meet(edges(b,t),edges(a,t)))),'Filler conflict')
  const bearing=(along:number,v:number):Rect=>[along-q.sillBearing/2,v-slot/2,along+q.sillBearing/2,v+slot/2]
  const west=ys.map(v=>bearing(x,v)), eastFeet=ys.map(v=>bearing(ex,v))
  const length=s.padstoneLengthMm
  const eastPad:Rect=[ex-east.coreWidthMm/2,y-length/2,ex+east.coreWidthMm/2,y+length/2]
  const doorPads:Rect[]=[lo+q.inset,hi-q.inset-length].map(v=>[x0,v,x1,v+length])
  const doorFeet:Rect[]=doorPads.flatMap(p=>xs.map(u=>[u-slot/2,p[1],u+slot/2,p[3]] as Rect))
  const doorAxes=doorPads.map(p=>centre(p)[1])
  const pierSlack=min(ds-doorPads[0][3],doorPads[1][1]-dn)-t
  assert.ok(pierSlack>=0 && east.allOpeningsYMm.every(([a,b])=>eastPad[3]+t<=a || eastPad[1]-t>=b),
    'Bed enters opening')
  assert.ok(doorFeet.every(a=>surround(edges(bridge,-t),edges(a,t))) && 2*q.crossOffset>slot+2*t,
    'Door feet leave bridge')
  assert.ok(west.every((a,i)=>surround(edges(rails[i],-t),edges(a,t)) && surround(edges(bridge,-t),edges(a,t)))
    && eastFeet.every((a,i)=>surround(edges(rails[i],-t),edges(a,t)) && surround(edges(eastPad,-t),edges(a,t))),
    'Contact edge leaves seat')
  // Bound both complete segmental rings at the nearest edge of each swept
  // bed. Their extrados is concentric, so it decreases away from the crown.
  const ring=(width:number,delta:number)=>{
    const radius=(width**2/4+rings.rise**2)/(2*rings.rise)
    return rings.head-radius+Math.sqrt(max(0,(radius+rings.radialRing)**2-delta**2))
  }
  const padBase=bottom-shim-q.padDepth,eastBase=bz-q.padDepth
  // Exhaust the occupied volumes before solving reactions. Full-core pads
  // can slide only along the wall, and the two plate legs share a fixed datum.
  function solid(id:string,a:Rect,low:number,high:number,move:'fixed'|'pad'|'free'='free') {
    const swept:Rect=move==='fixed'?a:move==='pad'?[a[0],a[1]-t,a[2],a[3]+t]:edges(a,t)
    assert.ok(high>low && low>0 && a[2]>a[0] && a[3]>a[1])
    return {id,rect:a,swept,low,high}
  }
  const solids=[
    solid('spine-plate',strip,qz,z,'fixed'),solid('arch-plate',flange,qz,z,'fixed'),
    ...rails.map((r,i)=>solid('rail'+i,r,rz,qz)),
    ...fillers.map((r,i)=>solid('riser'+i,r,bz,qz)),
    ...[...west,...eastFeet].map((r,i)=>solid('rail-bed'+i,r,bz,rz)),
    solid('bridge',bridge,bottom,bz),
    ...doorFeet.map((r,i)=>solid('bridge-bed'+i,r,bottom-shim,bottom)),
    ...doorPads.map((r,i)=>solid('door-pad'+i,r,padBase,bottom-shim,'pad')),
    solid('east-pad',eastPad,eastBase,bz,'pad')]
  for(const [i,a] of solids.entries()) for(const b of solids.slice(i+1))
    assert.ok(a.high<=b.low || b.high<=a.low || !meet(a.swept,b.swept),'Volume clash '+a.id+' / '+b.id)
  const spineWall=r.geometry.floorSupportWalls.find(a=>a.id==='service-spine')
  assert.ok(spineWall && spineWall.core[0]===x0 && spineWall.core[1]===x1
    && doorPads.every(p=>p[1]-t>=spineWall.a[1] && p[3]+t<=spineWall.b[1]),'Missing support core')
  const outer=r.precastFloor.topology.supports.find(a=>a.id==='outer-east')
  assert.ok(outer && outer.atMm===ex && outer.widthMm===east.coreWidthMm
    && eastPad[1]-t>=outer.extentMm[0] && eastPad[3]+t<=outer.extentMm[1],'Missing outer support')
  const serviceReserve=padBase-ring(dn-ds,(dn-ds)/2+pierSlack)
  const plantReserve=min(padBase-ring(ae-aw,(aw+ae)/2-x1),eastBase-ring(ae-aw,eastPad[0]-(aw+ae)/2))
  assert.ok(min(serviceReserve,plantReserve)>=s.minimumArchClearanceMm,'Pad enters arch ring')
  const walls=r.geometry.floorSupportWalls
  const checks=walls.flatMap(a=>a.holes.map(([i,j])=>{
    const [m,n]=a.core
    const rect:Rect=a.a[0]===a.b[0] ? [m,i,n,j] : [i,m,j,n]
    return {id:a.id,rect}
  }))
  assert.ok(checks.every(c=>![...doorPads,eastPad].some(p=>meet(c.rect,edges(p,t)))),'Pad over adjacent hole')
  for (const m of r.beams.filter(b=>b.id!==arch && b.id!==door)) {
    const [u,v]=m.a,[j,k]=m.b,h=m.section.widthMm/2
    const rect:Rect=u===j ? [u-h,min(v,k),u+h,max(v,k)] : [min(u,j),v-h,max(u,j),v+h]
    assert.ok([strip,flange,...rails].every(a=>!meet(edges(a,t+s.layout.steelSideClearanceMm),rect)),'Adjacent steel')
  }
  const ledger=r.wholeFloorGravity
  if (ledger?.status==='computed-boundary-ledger')
    for (const a of ledger.locatedPadInterfaces.filter(l=>l.memberId!==door && l.memberId!==arch))
      assert.ok([eastPad,...doorPads].every(p=>!meet(edges(p,t),a.rectXYXYMm as Rect)),'Other receiving pad')
  const left=rails[0][1]-t-flange[1]
  const plantDoorGap=min(...east.allOpeningsYMm.filter(([a])=>a>y).map(([a])=>a))-eastPad[3]-t
  return {x0,x1,x,y,lo,hi,ex,start,end,flange,ys,xs,west,eastFeet,doorFeet,doorAxes,doorPads,eastPad,
    strip,bridge,rails,fillers,z,qz,rz,bz,bottom,soffit,padBase,plantDoorGap,pierSlack,serviceReserve,
    plantReserve,solids,eastBase,plateEdge:left,railSolidGap:q.separation-w-2*t}
}

/** Intersect both plate legs with every floor rectangle and gross core.
 * A projected solid is a conflict until it has a known entry line. */
export function plateEntries(r:Split, fit:ReturnType<typeof twinTerritory>) {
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
  assert.equal(entries.length,23,'Changed contact inventory')
  const wc=entries.flatMap(p=>p.lines.filter(v=>v.support==='wc-north').map(v=>({...v,originId:p.originId})))
  for (const a of wc) {
    const solid=entries.find(e=>e.originId===a.originId)!
    if (a.right!==solid.rect[2] || a.left!==Math.max(x0,solid.rect[0]))
      throw Error('Unsupported interior WC line')
  }
  assert.deepEqual(wc.map(w=>w.originId).sort(),['floor/closure-48','floor/south-east-front/P2','internal-wall/bed3-north-main'])
  return {entries,wc,legs}
}

type Line=Load & { extent?:readonly [number,number] }
type Fit=ReturnType<typeof twinTerritory>
type Contacts=ReturnType<typeof plateEntries>
const capId='plant-intermediate-cap',doorId='service-spine-wall',wcId='wc-north'
const weighted=(l:Line,f:number,atXYMm:XY):Line=>({...l,atXYMm,permanentKn:l.permanentKn*f,variableKn:l.variableKn*f})
const share=(p:number,a:number,b:number,i:number)=>i===0?(b-p)/(b-a):(p-a)/(b-a)
type Path='cap'|'spine'
type Input=Line & {path:Path}

function recover(r:Split,contacts:Contacts) {
  const g=r.wholeFloorGravity
  assert.ok(g.status==='computed-boundary-ledger' && g.splitCapComparison?.junction.coplanarServiceLintelEnvelopeOverlap)
  const old=new Set([door,arch,'plant-intermediate-cap-west-tail','plant-intermediate-cap-east-tail'].map(id=>'steel/'+id))
  const retired=new Set(['pad/service-spine-bridge/seat-0/beam-seat',door+'/ideal-end-1-seat-held-at-cap-clash',
    arch+'/ideal-west-seat-held',arch+'/ideal-east-pier-plan-cut',overlap+door,overlap+arch,overlap+tail])
  const origins=g.origins.filter(l=>!old.has(l.id))
  assert.equal(g.origins.length-origins.length,4)
  // Discard the former line-to-axis obligations only. Return the actual
  // contact centroids below, retaining all unrelated unresolved actions.
  const couples=g.unresolvedCoupleObligations.filter(l=>![door,arch].some(id=>l.interfaceId===id+'/transverse-load-entry'))
  const cuts:GravityCut[]=[]
  const wc=g.terminalCuts.filter(l=>l.receiverId===wcId)
  for (const l of g.terminalCuts) {
    if (old.has(l.originId)||retired.has(l.receiverId)||l.receiverId.startsWith(tail+'/')) continue
    const entry=contacts.wc.find(e=>e.originId===l.originId)
    if (entry && l.receiverId===wcId && !wc.some(k=>k.originId===l.originId && k.atXYMm[0]>l.atXYMm[0])) {
      const left=2*l.atXYMm[0]-entry.right,right=entry.left
      assert.ok(left<=right && right<entry.right && !l.openingTransferRequired)
      if (left<right) cuts.push({...l,...weighted(l,(right-left)/(entry.right-left),[(left+right)/2,l.atXYMm[1]])})
    } else cuts.push(l)
  }
  const floor=[...r.precastFloor.units,...r.precastFloor.closures]
  const rows:Input[]=contacts.entries.flatMap(p=>p.lines.map(a=>{
    const o=origins.find(x=>x.id===p.originId)
    if (!o) throw Error('Missing contact origin '+p.originId)
    const isWall=p.originId.startsWith('internal-wall/')
    const n=a.support===doorId ? 0 : 1
    const reaction=floor.find(u=>'floor/'+u.id===p.originId)?.reactions.find(k=>k.supportId===a.support)
    if (!isWall && !reaction) throw Error('No source contact')
    const line=reaction?.crossMm??[p.rect[1-n],p.rect[3-n]]
    const u=(a.left+a.right)/2, v=isWall?o.atXYMm[n]:a.centre
    const at:XY=n===0?[v,u]:[u,v]
    const span=a.right-a.left,f=span/(line[1]-line[0])
    assert.ok(f>0 && f<=1 && v>=p.rect[n] && v<=p.rect[n+2])
    return {originId:o.id,path:a.support===capId?'cap' as const:'spine' as const,atXYMm:at,
      permanentKn:f*(reaction??o).permanentKn,variableKn:f*(reaction??o).variableKn,
      extent:a.support===wcId?undefined:[a.left,a.right] as const}
  }))
  return {origins,couples,cuts,rows}
}

function stock(v:Fit,q:Trial) {
  const origins:GravityOrigin[]=[],rows:Input[]=[]
  function add(id:string,path:Path,volume:number,atXYMm:XY,extent?:readonly [number,number]) {
    const permanentKn=volume*q.steelKgM3*9.81/1e12, originId='twin/'+id
    assert.ok(permanentKn>0)
    origins.push({id:originId,atXYMm,permanentKn,variableKn:0,kind:'steel-selfweight',basis:'Trial fabricated plate stock'})
    rows.push({originId,path,atXYMm,permanentKn,variableKn:0,extent})
  }
  function member(name:string,path:Path,r:Rect,depth:number,stations?:number[]) {
    const n=path==='cap'?0:1,w=r[3-n]-r[1-n],lo=r[n],hi=r[n+2],t=q.gauge
    const inner=stations?(w-2*t)*(depth-2*t):0
    add(name,path,(w*depth-inner)*(hi-lo),centre(r),[lo,hi])
    // Separate internal closure plates. Do not add them to solid steel or
    // assume they stiffen the trial elastic section.
    if(stations) {
      const pos=[lo+t/2,...stations,hi-t/2].sort((a,b)=>a-b)
      assert.ok(pos.every((x,i)=>!i||x-pos[i-1]>=t),'Diaphragm clash')
      for(const [i,p] of pos.entries()) {
        const [x,y]=centre(r)
        add(name+'-web'+i,path,inner*t,n===0?[p,y]:[x,p])
      }
    }
  }
  member('door plate','spine',v.strip,q.plate)
  member('arch plate','cap',v.flange,q.plate)
  member('bridge','spine',v.bridge,q.bridgeDepth,[...v.doorAxes,...v.ys])
  v.rails.forEach((r,i)=>member('rail'+i,'cap',r,q.railDepth,[v.x,v.ex]))
  v.fillers.forEach((r,i)=>member('riser'+i,'spine',r,v.qz-v.bz,[]))
  // Bearing strips are evaluated at their seats, excluding substrate below.
  for (const [i,a] of [...v.west,...v.eastFeet,...v.doorFeet].entries())
    add('bed'+i,i<4?'cap':'spine',(a[2]-a[0])*(a[3]-a[1])*q.interlayer,centre(a))
  return {origins,rows}
}
function memberDemand(lines:Line[],rect:Rect,pair:number[],along:0|1,depth:number,q:Trial,r:Split) {
  const left=rect[along],span=rect[along+2]-left,w=rect[3-along]-rect[1-along]
  const t=q.gauge,ixx=(w*depth**3-(w-2*t)*(depth-2*t)**3)/12
  const s=r.settings
  const run=(g:number,v:number)=>{
    const f=(l:Line)=>l.permanentKn*g+l.variableKn*v
    const line=lines.flatMap(l=>l.extent?[{fromMm:l.extent[0]-left,toMm:l.extent[1]-left,
      knM:f(l)*1000/(l.extent[1]-l.extent[0])}]:[])
    const point=lines.flatMap(l=>l.extent?[]:[{atMm:l.atXYMm[along]-left,kn:f(l)}])
    return signedElasticBeamResponse(span,{ixxCm4:ixx/1e4},s.steelEMpa,line,point,[pair[0]-left,pair[1]-left])
  }
  const service=run(1,1),factored=run(s.permanentFactor,s.variableFactor)
  const elasticStressMpa=factored.maximumMomentKnm*1e6*depth/(2*ixx)
  const deflectionTarget=(pair[1]-pair[0])/s.deflectionRatio
  return {service,factored,elasticStressMpa,deflectionTarget,ixx,
    elasticYieldMargin:s.steelYieldMpa-elasticStressMpa,deflectionMargin:deflectionTarget-service.maximumDeflectionMm}
}

function gravity(v:Fit,q:Trial,r:Split,inputs:Input[]) {
  const rail:Line[][]=[[],[]],spine:Line[]=[],cuts:GravityCut[]=[]
  const reactions=(n:number)=>Array.from({length:n},()=>({permanentKn:0,variableKn:0}))
  const cap=reactions(4),door=reactions(4)
  const cut=(l:Line,i:number)=>cuts.push({originId:l.originId,atXYMm:l.atXYMm,permanentKn:l.permanentKn,variableKn:l.variableKn,
    receiverId:'twin/'+i,status:'unlocated-cut',openingTransferRequired:false})
  for(const l of inputs){
    if(l.path==='spine') {spine.push(l);continue}
    const [x,y]=l.atXYMm
    for(const [i,Y] of v.ys.entries()){
      const item=weighted(l,share(y,v.ys[0],v.ys[1],i),[x,Y])
      rail[i].push(item)
      for(const [j,X] of [v.x,v.ex].entries()){
        const k=j*2+i, out=weighted(item,share(x,v.x,v.ex,j),[X,Y])
        cap[k].permanentKn+=out.permanentKn
        cap[k].variableKn+=out.variableKn
        if(j===0) spine.push({...out,extent:undefined})
        else cut(out,k)
      }
    }
  }
  for(const l of spine) {
    const [x,y]=l.atXYMm
    for(const [i,Y] of v.doorAxes.entries()) for(const [j,X] of v.xs.entries()){
      const k=i*2+j
      const out=weighted(l,share(y,v.doorAxes[0],v.doorAxes[1],i)*share(x,v.xs[0],v.xs[1],j),[X,Y])
      door[k].permanentKn+=out.permanentKn
      door[k].variableKn+=out.variableKn
      cut(out,k+4)
    }
  }
  const members=rail.map((lines,i)=>memberDemand(lines,v.rails[i],[v.x,v.ex],0,q.railDepth,q,r))
  members.push(memberDemand(spine,v.bridge,v.doorAxes,1,q.bridgeDepth,q,r))
  const loads=[...cap,...door].map((x,i)=>{
    const area=q.slot*(i<4?q.sillBearing:r.settings.padstoneLengthMm)
    return {...x,area,meanMpa:(x.permanentKn+x.variableKn)*1000/area}
  })
  const check=(i:number,end:number,total:number)=>assert.ok(Math.abs(total-members[i].service.reactionsKn[end])<1e-7)
  const sum=(i:number)=>loads[i].permanentKn+loads[i].variableKn
  for(const i of [0,1]){
    check(i,0,sum(i))
    check(i,1,sum(i+2))
    check(2,i,sum(4+i*2)+sum(5+i*2))
  }
  return {cuts,loads,members}
}

export function twinLines(r:Split,q=twinInput) {
  const fit=twinTerritory(r,q),contacts=plateEntries(r,fit)
  const original=recover(r,contacts), steel=stock(fit,q)
  const result=gravity(fit,q,r,[...original.rows,...steel.rows])
  const pads=[...fit.doorPads,fit.eastPad]
  const padStock:GravityOrigin[]=pads.map((a,i)=>({id:'twin/pad'+i,kind:'pad-selfweight',atXYMm:centre(a),
    permanentKn:(a[2]-a[0])*(a[3]-a[1])*q.padDepth*r.settings.layout.solidConcreteWeightKnM3/1e9,
    variableKn:0,basis:'Trial pad volume at floor case concrete weight'}))
  const padCuts:GravityCut[]=padStock.map(a=>({...a,originId:a.id,receiverId:a.id+'/bed',
    status:'unlocated-cut',openingTransferRequired:false}))
  const cuts=[...original.cuts,...result.cuts,...padCuts]
  const audit=auditWholeFloorGravity([...original.origins,...steel.origins,...padStock],cuts,original.couples)
  assert.ok(audit.maximumAbsoluteResidualKnOrKnm<1e-9,'Unbalanced contact ledger')
  const underface=pads.map((rect,i)=>{
    const rows=cuts.filter(l=>surround(rect,[...l.atXYMm,...l.atXYMm]))
    const ref=centre(rect)
    function demand(g:number,v:number) {
      const load=(l:Load)=>g*l.permanentKn+v*l.variableKn
      const forceKn=rows.reduce((a,b)=>a+load(b),0)
      const momentKnm=ref.map((z,j)=>rows.reduce((a,b)=>a+(b.atXYMm[j]-z)*load(b)/1000,0))
      const eccentricity=momentKnm.map(m=>m*1000/forceKn)
      return {forceKn,momentKnm,eccentricity,bed:compressionOnlyPadContact(forceKn,eccentricity,
        rect[2]-rect[0],rect[3]-rect[1])}
    }
    return {selfKn:padStock[i].permanentKn,service:demand(1,1),factored:demand(r.settings.permanentFactor,r.settings.variableFactor)}
  })
  const together=original.cuts.filter(l=>[...fit.doorPads,fit.eastPad].some(([u,v,j,k])=>
    u<=l.atXYMm[0]&&l.atXYMm[0]<=j&&v<=l.atXYMm[1]&&l.atXYMm[1]<=k))
  assert.deepEqual(together.map(c=>c.receiverId),['wall-junction/outer-east+plant-intermediate-arch'])
  const bounds=boundLoads(fit,q.setting,[...original.rows,...steel.rows])
  return {fit,contacts,rows:original.rows,steel,audit,together,underface,cuts,bounds,loads:result.loads,members:result.members,accepted:false}
}

/** Bound every lever independently, including signed transfers. This relaxes
 * common settings across members, so extrema are bounds, not attained loads.
 * The Y pair of rail lines translates as two parallel lines. The two door
 * feet in each row translate together longitudinally with their pad. */
type Range=readonly [number,number]
const endpoints=(x:number,d:number):Range=>[x-d,x+d]
const plus=(a:Range,b:Range):Range=>[a[0]+b[0],a[1]+b[1]]
const times=(a:Range,b:Range):Range=>{
  const z=a.flatMap(x=>b.map(y=>x*y))
  return [min(...z),max(...z)]
}
const addSeats=(a:Range[],b:Range[])=>a.map((c,i)=>plus(c,b[i]))
function boundLoads(v:Fit,t:number,items:Input[]) {
  const out:Range[]=Array.from({length:8},()=>[0,0])
  function ratio(p:Range,[a,b]:number[],i:number):Range {
    assert.ok(b-a>2*t)
    const u=p.flatMap(x=>endpoints(a,t).flatMap(l=>endpoints(b,t).map(h=>share(x,l,h,i))))
    return [min(...u),max(...u)]
  }
  function bridge(g:Range,x:Range,y:Range) {
    for (const i of [0,1]) for(const j of [0,1]) {
      const k=4+i*2+j
      out[k]=plus(out[k],times(g,times(ratio(y,v.doorAxes,i),ratio(x,v.xs,j))))
    }
  }
  for (const l of items) {
    const d=l.originId.startsWith('twin/')&&!l.originId.endsWith(' plate')?t:0
    const [x,y]=l.atXYMm.map(c=>endpoints(c,d)),f=l.permanentKn+l.variableKn
    if(l.path==='spine') bridge([f,f],x,y)
    else for (const i of [0,1]) for (const j of [0,1]) {
      const k=j*2+i,force=times([f,f],times(ratio(y,v.ys,i),ratio(x,[v.x,v.ex],j)))
      out[k]=plus(out[k],force)
      if(j===0) bridge(force,endpoints(v.x,t),endpoints(v.ys[i],t))
    }
  }
  return out
}

export function twinPlacement(r:Split,q=twinInput) {
  const v=twinTerritory(r,q),contacts=plateEntries(r,v)
  const assembly=stock(v,q),placed=boundLoads(v,q.setting,assembly.rows)
  const units=r.precastFloor.units
  const touched=contacts.entries.filter(e=>units.some(u=>'floor/'+u.id===e.originId))
  const fixed=units.filter(u=>!touched.some(e=>e.originId==='floor/'+u.id))
  const pieces=touched.map(e=>{
    const b=r.stability.bodies.filter(x=>'floor/'+x.id===e.originId)
    assert.equal(b.length,1,'Missing placement body')
    const [p]=b,[a]=e.lines
    assert.deepEqual(p.rect,e.rect)
    assert.equal(e.lines.length,1)
    assert.deepEqual(p.cases.map(c=>c.shiftMm).sort((a,b)=>a-b),
      [-r.settings.bearingToleranceEachMm,0,r.settings.bearingToleranceEachMm])
    // Rebuild both contacts independently from the shifted footprint. A
    // cached compression flag or zero residual cannot stand in for a seat.
    const u=units.find(u=>u.id===p.id)!
    const n=u.direction==='EW'?0:1,ids=u.reactions.map(x=>x.supportId)
    const area=(u.rect[2]-u.rect[0])*(u.rect[3]-u.rect[1])/1e6
    const density=u.type==='hollowcore'?r.settings.plankSelfWeightKnM2:
      r.settings.plankDepthMm*r.settings.layout.solidConcreteWeightKnM3/1000
    const weight=area*density
    const close=(x:number,y:number)=>Math.abs(x-y)<1e-9
    assert.equal(n,a.support===doorId?0:1)
    assert.equal(p.normalAxis,n)
    assert.deepEqual(p.crossMm,[u.rect[1-n],u.rect[3-n]])
    assert.deepEqual(p.supportIds,ids)
    assert.ok(ids.length===2 && new Set(ids).size===2 && ids.includes(a.support),'Missing independent support')
    assert.ok(weight>0 && close(p.selfWeightKn,weight) && close(u.areaM2,area)
      && close(u.selfWeightKnM2,density),'Stale unit weight')
    const cases=p.cases.map(c=>{
      const d=c.shiftMm,[x,y,j,k]=p.rect
      const rect:Rect=n===0?[x+d,y,j+d,k]:[x,y+d,j,k+d]
      const centroid=(rect[n]+rect[n+2])/2
      const beds=ids.map(supportId=>{
        const supports=r.precastFloor.topology.supports.filter(t=>t.id===supportId)
        assert.equal(supports.length,1)
        const [s]=supports
        assert.equal(s.axis,n===0?'x':'y')
        const fromMm=max(rect[n],s.atMm-s.widthMm/2),toMm=min(rect[n+2],s.atMm+s.widthMm/2)
        const bearingLengthMm=toMm-fromMm
        assert.ok(bearingLengthMm>0,'Lost end bearing')
        return {supportId,fromMm,toMm,bearingLengthMm,centreMm:(fromMm+toMm)/2}
      })
      assert.deepEqual(c.contacts,beds,'Stale bearing pair')
      const [left,right]=beds
      assert.ok(left.toMm<centroid && centroid<right.fromMm && c.centroidMm===centroid
        && c.compressionContacts && c.reactions.length===2 && c.forceResidualKn!==null && close(c.forceResidualKn,0)
        && c.normalFirstMomentResidualKnm!==null && close(c.normalFirstMomentResidualKnm,0),'Unverified plank contact')
      const forces=beds.map((h,i)=>{
        const f=c.reactions[i],force=weight*share(centroid,left.centreMm,right.centreMm,i)
        assert.ok(f.supportId===h.supportId && f.bearingCentreMm===h.centreMm && close(f.reactionKn,force),
          'Stale end reaction')
        assert.deepEqual(f.crossMm,p.crossMm)
        return force
      })
      const which=ids.indexOf(a.support),h=beds[which]
      assert.ok(h.bearingLengthMm>=r.settings.nominalSteelBearingMm)
      const limits=[left.fromMm,left.toMm].flatMap(l=>[right.fromMm,right.toMm]
        .map(h=>weight*share(centroid,l,h,which)))
      const endForce:Range=[min(...limits),max(...limits)]
      if(a.support===capId) assert.deepEqual([a.left,a.right],p.crossMm)
      const band:Rect=n===0?[h.fromMm,a.left,h.toMm,a.right]:[a.left,h.fromMm,a.right,h.toMm]
      assert.ok(surround(rect,band) && contacts.legs.some(l=>surround(l,band)),'Plank off plate')
      const mid=(a.left+a.right)/2
      const input:Input={path:a.support===capId?'cap':'spine',originId:e.originId,
        atXYMm:n===0?[h.centreMm,mid]:[mid,h.centreMm],variableKn:0,
        permanentKn:forces[which]*(a.right-a.left)/(p.crossMm[1]-p.crossMm[0])}
      return {d,rect,band,input,endForce,loads:boundLoads(v,q.setting,[input])}
    })
    return {id:p.id,cases}
  })
  assert.equal(pieces.length,7,'Incomplete placement set')
  const minima=placed.map(()=>Infinity),maxima=placed.map(()=>-Infinity)
  const minState:string[][]=placed.map(()=>[]),maxState:string[][]=placed.map(()=>[])
  let disjoint=0,withFixed=0
  function place(i:number,occupied:Rect[],seats:Range[],state:string[],fixedClash:boolean) {
    if(i===pieces.length) {
      ++disjoint
      if (!fixedClash) ++withFixed
      seats.forEach(([a,b],j)=>{
        if(a<minima[j]) {minima[j]=a;minState[j]=state}
        if(b>maxima[j]) {maxima[j]=b;maxState[j]=state}
      })
      return
    }
    place(i+1,occupied,seats,state,fixedClash)
    const p=pieces[i]
    for(const c of p.cases) if(!occupied.some(s=>meet(s,c.rect))) {
      place(i+1,[...occupied,c.rect],addSeats(seats,c.loads),[...state,p.id+'@'+c.d],
        fixedClash||fixed.some(x=>meet(x.rect,c.rect)))
    }
  }
  place(0,[],placed,[],false)
  assert.ok([...minima,...maxima].every(Number.isFinite))
  // One unseated shim under the transverse free body. The other three
  // complete rectangles are strictly on one side of the support diagonal.
  // Allow their setting to help, and the steel to move away from overturn.
  // Credit no transfer across the leg junction beyond the modelled seats.
  const dx=v.ex-v.x,dy=v.ys[1]-v.ys[0],t=q.setting
  const suspended=assembly.rows.filter(l=>l.path==='cap'&&!l.originId.startsWith('twin/bed'))
  const missing=[...v.west,...v.eastFeet].map((seat,k)=>{
    const lim=1+(q.sillBearing/2+t)/dx+(q.slot/2+t)/dy
    function moment(l:Input,movable:boolean) {
      const [x,y]=l.atXYMm
      const u=k>=2?(x-v.x)/dx:(v.ex-x)/dx
      const w=k%2?(y-v.ys[0])/dy:(v.ys[1]-y)/dy
      return l.permanentKn*(u+w-lim-(movable?t/dx+t/dy:0))/Math.hypot(1/dx,1/dy)/1000
    }
    const dead=suspended.reduce((s,l)=>s+moment(l,!l.originId.endsWith(' plate')),0)
    const trials=pieces.flatMap(p=>p.cases.filter(c=>c.input.path==='cap' && !fixed.some(x=>meet(x.rect,c.rect)))
      .map(c=>{
        // Relax plank transverse equilibrium and allow the two longitudinal
        // resultants anywhere in their complete bearing bands. Both end
        // forces and distance to the support diagonal are bounded at corners.
        const [x,y,j,h]=c.band
        const arms=[x,j].flatMap(u=>[y,h].map(w=>moment({...c.input,atXYMm:[u,w],permanentKn:1},false)))
        const [lower]=times(c.endForce,[min(...arms),max(...arms)])
        return {id:p.id,shiftMm:c.d,counterMomentKnm:dead+moment(c.input,false),
          relaxedLowerBoundKnm:dead+lower}
      }))
    return {seat,adverse:trials.sort((a,b)=>b.counterMomentKnm-a.counterMomentKnm)[0]}
  })
  return {pieces,missing,choices:4**pieces.length,disjoint,withFixed,minima,maxima,minState,maxState,
    assemblyProved:false,restraintProved:false}
}
