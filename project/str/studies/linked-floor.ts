import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {readGeorgianDesignSnapshot} from '../../../compiler/reference-house/current-design/georgian-source.js'
import {prepareCurrentDesignCompile} from '../../../compiler/reference-house/current-design/compile.js'
import {calculateSteelPrecast,type SteelPrecastGeometry} from '../../../compiler/reference-house/current-design/steel-precast-kernel.js'
import {calculateWholeFloorGravity,type GravityPad} from '../../../compiler/reference-house/current-design/whole-floor-gravity-kernel.js'
import {compressionOnlyPadContact} from '../../../compiler/reference-house/current-design/portal-bearing-kernel.js'
import type {Rect} from '../../../compiler/reference-house/current-design/precast-floor-kernel.js'
import {twinLines,twinPlacement,twinInput} from './twin-line-head.js'

type Floor=ReturnType<typeof calculateSteelPrecast>
type Layout=Floor['precastFloor']
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`)
const area=(r:readonly number[])=>(r[2]-r[0])*(r[3]-r[1])/1e6
const sum=<T>(rows:readonly T[],f:(a:T)=>number)=>rows.reduce((s,r)=>s+f(r),0)
const read=(name:string)=>JSON.parse(readFileSync(new URL(name+'-inputs.json',import.meta.url),'utf8'))

export const linkedInput=Object.freeze({
  schema:'str-linked-floor/1',
  parentCase:'cca9b185a55b9c88058dc407bc397ded42eb1a7b599d8c0d5640e5263b58d0b4',
  occupiedBinding:'8a0cf41e059ebec1c7869ee94cdd7436c6163bb4a732a808153f9e026ef0481b',
  going:255,headerOffset:200,setback:50,apron:40,edgeLoss:10,verticalLoss:20,loftDepth:300,
})
type Request={ [K in keyof typeof linkedInput]:typeof linkedInput[K] extends number?number:string }

export async function readLinkedParent() {
  const c=prepareCurrentDesignCompile(readGeorgianDesignSnapshot()),q=await c.readSteelPrecastCase()
  const settings={...q.comparison.settings,schema:'str-steel-precast-settings/10',caseId:'north-roof-fit-screen',
    serviceSpineSupport:'masonry-ns-east-split',camberReserveMm:25,rearEndPlate:read('rear-endplate'),
    upperWallEdits:read('upper-wall-termination'),upperEnvelopeCore:read('upper-envelope-core')}
  const base=await c.steelPrecastCase({...q.comparison,settings})
  const {planDigest,bindingDigest,occupiedBindingDigest,caseDigest}=base.source
  return {source:{planDigest,bindingDigest,occupiedBindingDigest,caseDigest},settings,geometry:base.geometry,
    units:base.precastFloor.units,header:base.beams.find(b=>b.id==='stair-upper-header')!}
}
type Parent=Awaited<ReturnType<typeof readLinkedParent>>

export function checkArrival(units:Layout['units'],axis:number,width:number,minimum:number) {
  const row=units.filter(u=>u.bayId==='west-arrival')
  assert.deepEqual(row.map(p=>p.id),['west-arrival/P1','west-arrival/P2','west-arrival/P3'])
  const from=axis-width/2
  return row.map(p=>{
    const to=Math.min(axis+width/2,p.rect[3]),length=to-Math.max(from,p.rect[1])
    assert.ok(length>=minimum-1e-8,`${p.id} signed bearing ${length} mm`)
    const reaction=p.reactions.find(a=>a.supportId==='stair-header')
    assert.ok(reaction && p.rect[1]<from)
    near(reaction.bearingCentreMm,(from+to)/2)
    return {id:p.id,end:p.rect[3],length,centre:reaction.bearingCentreMm}
  })
}

function transform(base:Parent,q:Request) {
  assert.deepEqual(Object.keys(q).sort(),Object.keys(linkedInput).sort())
  assert.ok(q.schema===linkedInput.schema && q.parentCase===linkedInput.parentCase && q.occupiedBinding===linkedInput.occupiedBinding
    && q.parentCase===base.source.caseDigest && q.occupiedBinding===base.source.occupiedBindingDigest
    && Object.keys(linkedInput).every(k=>{const v=q[k as keyof Request];return typeof v===typeof linkedInput[k as keyof Request] && (typeof v!=='number'||Number.isFinite(v)&&v>0)}),'Unsupported linked input')
  assert.equal(base.source.caseDigest,sha256SemanticFingerprint({schema:'str-steel-precast-case/1',
    planDigest:base.source.planDigest,bindingDigest:base.source.bindingDigest,settings:base.settings}),'Stale parent settings')
  assert.equal(sha256SemanticFingerprint({geometry:base.geometry,units:base.units,header:base.header}),
    'd31e0ee1e28e79904975dfc4e6b916a50f56bc7ce4762d8cdd9d57d5e70601c3','Changed occupied parent')
  const g=base.geometry,s=g.stair,[x,start,w,d]=s.footprintXYWHMm,[old,mid]=s.bearingAxesYMm
  assert.deepEqual([x,start,w,d,s.risers,s.goingMm,old,mid],[417.5,4432.5,2400,4335,20,300,4332.5,7257.5])
  const steps=s.risers/2,turn=start+(steps-1)*s.goingMm,nose=turn-(steps-1)*q.going
  const axis=nose-q.headerOffset,edge=nose-q.setback
  const width=base.header.section.widthMm
  const south=axis-width/2,lip=axis+width/2
  const first=base.settings.firstFflMm,deck=g.referenceAtticDatumMm+first-g.referenceFirstFflMm
  const rises=[first/s.risers,(deck-first)/s.risers]
  assert.ok(q.going>=220 && q.going<=300 && rises.every(z=>z/q.going<=Math.tan(42*Math.PI/180)
    && 2*z+q.going>=550 && 2*z+q.going<=700 && z>q.apron+q.verticalLoss),'Stair pitch or apron')
  assert.ok(edge>=lip+q.edgeLoss && deck-q.loftDepth>first+base.settings.upperWallHeightMm,'Header or deck obstruction')
  const west=s.finishedWestEdgeMm, east=x+w, arrival=east-s.finishedFlightWidthBeforeRailMm
  const room=g.upperWalls.find(w=>w.id==='bed2-L-north')!
  const handoff=nose-room.core[1]-room.faceFinish[1]-18-2*q.edgeLoss
  assert.ok(handoff>=1100,'Landing below transfer target')
  const footprint=[x,nose,w,d+start-nose]
  const fields=g.floorFields.map(f=>{
    const [a,b,c,e]=f.rectangleXYXYMm
    if(f.id==='west-south'||f.id==='SW-collector-bay'){
      near(e,old)
      return {...f,rectangleXYXYMm:[a,b,c,axis],spanMm:axis-b}
    }
    if(f.id==='west-stair-gallery'){
      near(b,start)
      return {...f,rectangleXYXYMm:[a,axis,c,e]}
    }
    return f
  })
  const gross=g.grossSourceFloorAreaM2+w*(nose-start)/1e6
  const field=fields.find(a=>a.id==='west-south')!
  const geometry:SteelPrecastGeometry={...g,stair:{...s,footprintXYWHMm:footprint,goingMm:q.going,
    bearingAxesYMm:[axis,mid],headerFloorTributaryMm:field.spanMm/2},
    floorFields:fields,grossSourceFloorAreaM2:gross,
    residualAreaM2:gross-g.bridgeAreaM2-sum(fields,f=>area(f.rectangleXYXYMm))}
  return {geometry,handoff,axis,nose,turn,edge,lip,south,first,deck,west,east,arrival,width,rises,mid,
    originalGap:south-base.units.find(u=>u.id==='west-arrival/P1')!.rect[3]}
}
type Cut=ReturnType<typeof transform>

// The raw native floor leaves a rectangular strip outside the header.
// Replace the adjacent closure and fill the strip with a stepped section.
// Coverage counts the top once. Two disjoint vertical bodies supply G.
function closeEdge(n:Floor,c:Cut,q:Request) {
  const f=n.precastFloor,s=n.settings,{axis:y,west:x,arrival:u,lip,edge,nose,first}=c
  const contact='stair-header'
  const gap=f.coverage.cells.filter(a=>a.kind==='unallocated')
  assert.deepEqual(gap.map(a=>a.rect),[[x,lip,u,nose]],'Unexpected opening beyond header')
  assert.deepEqual(f.diagnostics.map(a=>a.code),['PRECAST_LAYOUT_UNALLOCATED'])
  const pieces=f.closures.filter(a=>a.kind==='steel-head-closure' && a.references.includes(contact)
    && a.rect[1]===y && a.rect[2]===u && a.rect[3]===lip)
  assert.equal(pieces.length,1,'Missing closure at stair')
  const [old]=pieces,lo=old.rect[0]
  assert.ok(lo<x && x<u)
  const bottom=n.section.plankEndBottomMm
  function part(id:string,rect:Rect,low:number,high:number,top:boolean) {
    const areaM2=area(rect), concreteVolumeM3=areaM2*(high-low)/1000
    const permanentKn=concreteVolumeM3*s.layout.solidConcreteWeightKnM3+(top?areaM2*s.finishLoadKnM2:0)
    const variableKn=top?areaM2*s.imposedLoadKnM2:0
    const bearingCentreMm=(rect[1]+rect[3])/2
    assert.ok(areaM2>0 && high>low && bearingCentreMm>=y && bearingCentreMm<=lip-q.edgeLoss,'Closure resultant off beam')
    return {...old,id,rect,areaM2,concreteVolumeM3,permanentKn,variableKn,low,high,
      quantityBasis:'Linked stepped section. One finish and imposed allowance at top.',
      primaryReceiverRule:'Projected onto header with explicit eccentric action. Joined piece required.',
      scope:'Solid trial envelopes. No local flexure, joint or seat resistance.',
      reactions:[{supportId:contact,bearingCentreMm,crossMm:[rect[0],rect[2]] as const,permanentKn,variableKn}]}
  }
  const wing=part('header-west-return',[lo,y,x,lip],bottom,n.section.plankEndTopMm,true)
  const stem=part('header-stem',[x,y,u,edge],bottom,first-q.apron,false)
  const top=part('header-apron',[x,y,u,nose],first-q.apron,first,true)
  const additions=[wing,stem,top],closures=f.closures.flatMap(a=>a===old?additions:[a])
  const cells=f.coverage.cells.filter(a=>a!==gap[0] && !a.rect.every((z,i)=>old.rect[i]===z))
  cells.push(...[wing,top].map(a=>({kind:a.kind,rect:a.rect,areaM2:a.areaM2,references:[contact]})))
  near(sum(cells,a=>a.areaM2),sum(f.coverage.cells,a=>a.areaM2))
  const areasM2=Object.fromEntries([...new Set(cells.map(a=>a.kind))].map(k=>[k,sum(cells.filter(a=>a.kind===k),a=>a.areaM2)]))
  const coverage={...f.coverage,cells,areasM2,geometricAllocationComplete:true}
  const capArea=(lip-y)*(u-x)
  const demand=(g:number,v:number)=>{
    const items=[stem,top],force=(p:typeof top)=>p.permanentKn*g+p.variableKn*v
    const total=sum(items,force),offset=sum(items,p=>force(p)*(p.reactions[0].bearingCentreMm-y))/total
    const contact= compressionOnlyPadContact(total,[0,offset-(lip-y)/2],u-x,lip-y)
    assert.ok(contact.converged && offset<lip-y-q.edgeLoss,'Stepped closure equilibrium')
    return {total,offset,contact,loadedArea:capArea,torqueKnm:total*offset/1000}
  }
  const service=demand(1,1),factored=demand(s.permanentFactor,s.variableFactor)
  const adverse= compressionOnlyPadContact(service.total,[0,service.offset-(lip-y-q.edgeLoss)/2],u-x,lip-y-q.edgeLoss)
  assert.ok(adverse.converged)
  return {old,gap:gap[0],additions,coverage,closures,service,factored,adverse}
}

function rebuildLayout(n:Floor,e:ReturnType<typeof closeEdge>):Layout {
  const f=n.precastFloor,coverage=e.coverage,closures=e.closures
  const parts=[...f.units,...closures]
  const receiverLoads=f.receiverLoads.map(z=>{
    if(z.id!=='stair-header')return z
    const loads=parts.flatMap(p=>p.reactions.filter(a=>a.supportId===z.id).map(a=>{
      const eccentricityMm=a.bearingCentreMm-z.atMm
      return {partId:p.id,...a,eccentricityMm,permanentEccentricMomentKnm:a.permanentKn*eccentricityMm/1000,
        variableEccentricMomentKnm:a.variableKn*eccentricityMm/1000}
    }))
    assert.equal(z.openings.length,0)
    return {...z,loads,permanentKn:sum(loads,l=>l.permanentKn),variableKn:sum(loads,l=>l.variableKn)}
  })
  function check(key:'permanentKn'|'variableKn'){
    const force=sum(parts,p=>p[key]),balance=force-sum(receiverLoads,p=>p[key])
    const moments=[0,1].map(i=>sum(parts,p=>p[key]*(p.rect[i]+p.rect[i+2])/2000)
      -sum(receiverLoads,s=>sum(s.loads,p=>p[key]*((s.axis==='x'?0:1)===i?p.bearingCentreMm:(p.crossMm[0]+p.crossMm[1])/2)/1000)))
    for(const residual of [balance,...moments])near(residual,0)
    return {force,balance,moments}
  }
  const g=check('permanentKn'),v=check('variableKn')
  return {...f,coverage,closures,receiverLoads,diagnostics:[],
    quantities:{...f.quantities,siteClosureVolumeEnvelopeM3:sum(closures.filter(p=>p.kind!=='precast-head-block-on-bath-beam'),p=>p.concreteVolumeM3)},
    gravity:{...f.gravity,floorLayerPermanentKn:g.force,floorLayerVariableKn:v.force,
      permanentBalanceResidualKn:g.balance,variableBalanceResidualKn:v.balance,
      permanentFirstMomentResidualKnm:g.moments,variableFirstMomentResidualKnm:v.moments,
      scope:'Rebuilt floor with the two stepped header layers and the west return. G and Q separately.'},
    evidence:{...f.evidence,floorLayerMassAllocated:true}}
}

function rerun(n:Floor,layout:Layout) {
  const g=n.wholeFloorGravity
  assert.ok(g.status==='computed-boundary-ledger' && g.explicitJointInterfaces?.length===1 && n.transverseCapBoundary)
  const pads:GravityPad[]=g.locatedPadInterfaces.map(p=>{
    const own=g.origins.find(o=>o.id==='pad/'+p.padId)
    assert.ok(p.planContactContained && (p.end===0||p.end===1))
    return {id:p.padId,atXYMm:own?.atXYMm??p.reactionXYMm,permanentKn:own?.permanentKn,
      receiver:{...p,end:p.end as 0|1,sourcePlanGeometryScreen:p.planContactContained}}
  })
  // Restore the second service-spine interface, intercepted before it can
  // appear in the pad table by the old coplanar overlap. Still no weight.
  const beam=n.beams.find(z=>z.id==='service-spine-bridge')!,s=n.settings
  const y=beam.a[1]+beam.supportPositionsMm[1],x=beam.a[0],w=s.padstoneWidthMm/2,d=s.padstoneLengthMm/2
  const rect=[x-w,y-d,x+w,y+d]
  assert.ok(!pads.some(p=>p.receiver?.memberId===beam.id&&p.receiver.end===1))
  pads.push({id:beam.id+'/seat-1',atXYMm:[x,y],receiver:{memberId:beam.id,end:1,coreWallId:'service-spine',
    rectXYXYMm:rect,beamContactXYXYMm:rect,sourcePlanGeometryScreen:true}})
  const calc=(floor:Layout)=>calculateWholeFloorGravity(n.geometry,n.settings,floor,n.beams,pads,g.explicitJointInterfaces,n.transverseCapBoundary)
  const unchanged=calc(n.precastFloor)
  assert.ok(unchanged.status==='computed-boundary-ledger')
  assert.deepEqual(unchanged.audit,g.audit,'Pad or joint replay drift')
  const next=calc(layout)
  assert.ok(next.status==='computed-boundary-ledger' && next.audit.maximumAbsoluteResidualKnOrKnm<1e-9)
  return next
}

// The native header runs to joint axes. Expose the two intersecting end
// zones and the parts of the unit and closure lines that depend on them.
// This is a partition of existing demand, never an extra gravity input.
function headerZones(n:Floor,c:Cut,header:ReturnType<typeof rerun>['beamTransfers'][number]) {
  const beam=(id:string)=>n.beams.find(b=>b.id===id)!
  const h=beam(header.id),left=beam('stair-west-upper-lintel'),right=beam('stair-east-south')
  assert.ok([left,right].every((b,i)=>b.a[0]===b.b[0] && b.a[1]<c.south && b.b[1]>c.lip
    && b.a[0]===(i?h.b[0]:h.a[0])),'Missing header end receiver')
  const clear=[left.a[0]+left.section.widthMm/2,right.a[0]-right.section.widthMm/2]
  const breaks=[h.a[0],...clear,h.b[0]]
  const parts=breaks.slice(1).map((to,i)=>{
    const from=breaks[i]
    assert.ok(to>from)
    const floor=header.loads.flatMap(l=>{
      if(!l.originId.startsWith('floor/'))return []
      const a=Math.max(from,l.a[0]),b=Math.min(to,l.b[0])
      if(a>=b)return []
      const fraction=(b-a)/(l.b[0]-l.a[0])
      return [{originId:l.originId,from:a,to:b,permanentKn:l.permanentKn*fraction,variableKn:l.variableKn*fraction}]
    })
    return {from,to,floor,permanentKn:sum(floor,a=>a.permanentKn),variableKn:sum(floor,a=>a.variableKn)}
  })
  for(const key of ['permanentKn','variableKn'] as const) {
    const entries=header.loads.filter(l=>l.originId.startsWith('floor/'))
    near(sum(entries,l=>l[key]),sum(parts,p=>p[key]))
    near(sum(entries,l=>l[key]*(l.a[0]+l.b[0])/2000),sum(parts,p=>sum(p.floor,a=>a[key]*(a.from+a.to)/2000)))
  }
  const top=n.section.topBearingSteelTopMm
  return {parts,clear,top,bottom:top-h.section.depthMm,jointAccepted:false}
}

export function linkedFloor(base:Parent,q:Request=linkedInput) {
  const c=transform(base,q),revision=sha256SemanticFingerprint({source:base.source,q,head:twinInput})
  const n=calculateSteelPrecast(c.geometry,base.settings)
  near(n.floorCoverage.areaResidualM2,0)
  const s=n.settings,arrival=checkArrival(n.precastFloor.units,c.axis,c.width,s.nominalSteelBearingMm+s.bearingToleranceEachMm)
  const e=closeEdge(n,c,q),layout=rebuildLayout(n,e),gravity=rerun(n,layout)
  // Do not export raw component screens or drawings from the pre-closure
  // run. Its section locates the existing planks. Only the joined ledger
  // below replaces the two old steel heads.
  const working={...n,precastFloor:layout,wholeFloorGravity:gravity}
  const twin=twinLines(working),placement=twinPlacement(working)
  const header=gravity.beamTransfers.find(x=>x.id==='stair-upper-header')!
  const axis=layout.topology.supports.find(x=>x.id==='stair-header')!
  near(axis.atMm,c.axis)
  const allowance=arrival.map(a=>({id:a.id,
    minBearing:a.length-s.bearingToleranceEachMm-q.edgeLoss,
    nominalJoint:c.axis-a.end, intrusionIfLate:a.end+s.bearingToleranceEachMm-c.axis}))
  assert.ok(allowance.every(a=>a.minBearing>=s.nominalSteelBearingMm))
  const {closures,...edge}=e
  const {geometry,...cut}=c
  const zones=headerZones(n,c,header)
  const couples=twin.couples.filter(a=>a.interfaceId===header.id+'/transverse-load-entry')
  const headerTorque={permanentKnm:sum(couples,a=>a.permanentFirstMomentsKnm[1]),
    variableKnm:sum(couples,a=>a.variableFirstMomentsKnm[1]),resistanceAccepted:false}
  // Drop the ordinary-UC extrema. The new bridge spans below the remaining
  // steel. Its shims sit over the pads, outside the clear soffit span.
  const {deepestSteelBottomMm,requiredOrdinaryFloorZoneMm,ordinaryMarginMm,...retained}=n.section
  const bridgeBottomMm=twin.fit.bottom,bridgeZoneMm=c.first-bridgeBottomMm+s.soffitReserveMm
  const bridgeMarginMm=retained.availableOrdinaryFloorZoneMm-bridgeZoneMm
  const doorBeds=twin.fit.solids.filter(a=>a.id.startsWith('bridge-bed'))
  assert.ok(bridgeBottomMm<deepestSteelBottomMm && bridgeZoneMm>requiredOrdinaryFloorZoneMm
    && bridgeMarginMm<ordinaryMarginMm && doorBeds.length===4)
  near(bridgeMarginMm,twin.fit.soffit)
  const section={...retained,bridgeBottomMm,bridgeZoneMm,bridgeMarginMm,
    doorSeatUndersideMm:Math.min(...doorBeds.map(a=>a.low))}
  const {eavesMm,ridgeMm,...levels}=n.vertical
  const vertical={...levels,controlEavesMm:eavesMm,controlRidgeMm:ridgeMm}
  return {source:{...base.source,revision},input:{...q},cut,geometry:n.geometry,section,zones,
    vertical,arrival,allowance,edge,layout,header,headerTorque,twin,placement,
    existingEnvelope:gravity.upperEnvelopeCoreStock,preReplacementRoutes:gravity.envelopeReceiverPaths,
    unresolved:{latePlank:allowance.some(a=>a.intrusionIfLate>0),jointStrength:true,stairOperation:true,
      aboveStockHeightMm:c.first+s.upperWallHeightMm},accepted:false}
}

export async function deriveLinkedFloor(q:Request=linkedInput) {
  return linkedFloor(await readLinkedParent(),q)
}
