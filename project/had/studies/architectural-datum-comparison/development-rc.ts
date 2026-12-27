/** +3675 receiving geometry comparison. Geometric contact is not a transfer law. */
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
type Rect=[number,number,number,number]
type XY=[number,number]
type Pair=[number,number]
type Port={id:string,wallId:string,xyMm:XY,clearGroundAlongIntervalMm:Pair,pathKind:string,implementedMechanics:string}
type Head={id:string,xy:XY,capXY:XY,capZ:Pair}
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const paths=['project/str/studies/current-house-grid.json','project/str/studies/vertical-rc-floor-proof.json','project/str/studies/continuous-rc-closed-links-proof.json','project/str/studies/continuous-rc-cage-proof.json','project/str/studies/monolithic-rc-native96-proof.json']
const read=(path:string)=>JSON.parse(readFileSync(new URL(path,new URL('../../../../',import.meta.url)),'utf8'))
const area=(r:Rect)=>Math.max(0,r[2]-r[0])*Math.max(0,r[3]-r[1])
const intersect=(a:Rect,b:Rect):Rect=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]
const cap=(h:Head):Rect=>[h.xy[0]-h.capXY[0]/2,h.xy[1]-h.capXY[1]/2,h.xy[0]+h.capXY[0]/2,h.xy[1]+h.capXY[1]/2]
const unionCover=(target:Rect,rects:Rect[])=>{
 const rs=rects.map(x=>intersect(x,target)).filter(x=>area(x)>0)
 const xs=[...new Set([target[0],target[2],...rs.flatMap(x=>[x[0],x[2]])])].sort((a,b)=>a-b),ys=[...new Set([target[1],target[3],...rs.flatMap(x=>[x[1],x[3]])])].sort((a,b)=>a-b)
 let covered=0;const missing:Rect[]=[]
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
  const cell:Rect=[xs[i],ys[j],xs[i+1],ys[j+1]],cx=(cell[0]+cell[2])/2,cy=(cell[1]+cell[3])/2
  if(rs.some(r=>r[0]<=cx&&cx<=r[2]&&r[1]<=cy&&cy<=r[3])) covered+=area(cell)
  else missing.push(cell)
 }
 return {covered,missingArea:area(target)-covered,missing}
}
const footprint=(a:XY,b:XY,width:number):Rect=>a[0]===b[0]?[a[0]-width/2,Math.min(a[1],b[1]),a[0]+width/2,Math.max(a[1],b[1])]:a[1]===b[1]?[Math.min(a[0],b[0]),a[1]-width/2,Math.max(a[0],b[0]),a[1]+width/2]:(()=>{throw Error('Unbound nonorthogonal receiving geometry')})()
export function developRc(model:any,L:{first:number;groundCeiling:number},corridorWallY=9205,corridorThickness=194,capSouth=185){
 if(L.first!==3675||L.groundCeiling!==3100)throw Error('RC development selected +3675 architectural comparison only')
 const result=spawnSync('python3',['-B',fileURLToPath(new URL('./development-rc-native.py',import.meta.url))],{cwd:root,encoding:'utf8'})
 if(result.status!==0)throw Error('Native receiving inventory replay failed: '+result.stderr)
 const n=JSON.parse(result.stdout),[grid,vertical,closed,cage,mono]=paths.map(read)
 const heads:Head[]=grid.heads
 const girderRects:{id:string;rectangle:Rect}[]=Object.entries(grid.girders).map(([id,r]:[string,any])=>({id,rectangle:footprint(r.axis==='x'?[r.extent[0],r.datum]:[r.datum,r.extent[0]],r.axis==='x'?[r.extent[1],r.datum]:[r.datum,r.extent[1]],r.width)}))
 const beamRects:{id:string;rectangle:Rect}[]=Object.entries(grid.crossBeams).flatMap(([id,r]:[string,any])=>r.z[1]===-180?[{id,rectangle:footprint(r.a,r.b,r.width)}]:[])
 const oldCaps=heads.map(h=>({id:h.id,rectangle:cap(h)}))
 const gridSupport=[...girderRects,...beamRects]
 const sideWalls=['west','east'].map(s=>model.groundWalls.find((w:any)=>w.id==='loggia-'+s+'-weather'))
 if(sideWalls.some(w=>!w||w.holes.length||w.a[0]!==w.b[0]))throw Error('Loggia continuous structural side core changed')
 const x0=sideWalls[0].a[0],x1=sideWalls[1].a[0],lo=corridorWallY-corridorThickness/2,hi=corridorWallY+corridorThickness/2
 const slabs=model.sections.firstFloorRC,slabDepth=slabs.top-slabs.bottom,finish=model.sections.firstFFL-slabs.top
 const top=L.first-finish,bottom=top-slabDepth,downstand=bottom-L.groundCeiling,wrap=model.sections.loggiaSoffit.insulation+model.sections.loggiaSoffit.railLathTerritory+model.sections.loggiaSoffit.mineralProtection
 const transverseFootprint:Rect=[sideWalls[0].structuralCore[0],lo,sideWalls[1].structuralCore[1],hi]
 const sideContacts=sideWalls.map(w=>{
  const core:Rect=[w.structuralCore[0],Math.min(w.a[1],w.b[1]),w.structuralCore[1],Math.max(w.a[1],w.b[1])]
  const contact=intersect(core,transverseFootprint)
  const foundation=unionCover(contact,[...gridSupport,...oldCaps].map(r=>r.rectangle))
  return {id:w.id,rectangle:contact,area:area(contact),foundationCoverage:foundation,capContact:false}
 })
 if(sideContacts.some(c=>c.area!==27160||c.foundationCoverage.missingArea!==0)||x1-x0!==3245||downstand!==295||slabDepth!==200)throw Error('Changed transverse comparison needs explicit reauthoring')
 const transverse={axisY:corridorWallY,width:corridorThickness,span:x1-x0,slab:[bottom,top],bareDownstand:downstand,downstandBottom:L.groundCeiling,footprint:transverseFootprint,sideContacts,wrappedUnderside:L.groundCeiling-wrap,hold:'Section envelope only: actual slab/downstand shear, cage, side-core compression, end anchorage, foundation action, thermal wrap and sealed junctions unknown. No ground wall across loggia.'}
 const p32head=heads.find(h=>h.id==='P32')
 if(!p32head)throw Error('P32 missing')
 const original=cap(p32head),trial:Rect=[original[0],original[1]-capSouth,original[2],original[3]]
 const lost=vertical.baseline.missingGroundContactFibres
 const missedRects:Rect[]=[...new Map(lost.map((r:any)=>[r.contactSubrectangleXYMm.join('/'),r.contactSubrectangleXYMm])).values()] as Rect[]
 const missingRect:Rect=[Math.min(...missedRects.map(r=>r[0])),Math.min(...missedRects.map(r=>r[1])),Math.max(...missedRects.map(r=>r[2])),Math.max(...missedRects.map(r=>r[3]))]
 const before=unionCover(missingRect,[...gridSupport,...oldCaps].map(r=>r.rectangle))
 const newCaps=oldCaps.map(c=>c.id==='P32'?{id:'P32',rectangle:trial}:c)
 const after=unionCover(missingRect,[...gridSupport,...newCaps].map(r=>r.rectangle))
 if(before.missingArea!==102.5**2||Math.abs(before.missingArea-vertical.baseline.missingGroundContactAreaMm2)>1e-6)throw Error('Native P32 receiving defect changed')
 if(after.missingArea!==0)throw Error('P32 cap trial leaves '+after.missingArea+' mm² uncovered in original missing contact')
 const p32={originalRectangle:original,trialRectangle:trial,missingRectangle:missingRect,missingAreaBefore:before.missingArea,missingAreaAfter:after.missingArea,before,after,capAddedArea:area(trial)-area(original),headXY:p32head.xy,overlapOtherCaps:newCaps.filter(c=>c.id!=='P32'&&area(intersect(trial,c.rectangle))>0).map(c=>c.id),hold:'Exact 10,506.25mm² contact deficit geometrically eliminated; eccentric cap/grid cage, DPC, ground and physical transfer not accepted.'}
 const allPorts=n.ports as Port[]
 if(allPorts.length!==28)throw Error('Native receiver inventory count changed')
 const axes={outer:[grid.girders['outer-S'].datum,grid.girders['outer-NW'].datum],court:[allPorts.find(p=>p.wallId==='court-west')!.xyMm[0],allPorts.find(p=>p.wallId==='court-east')!.xyMm[0]]}
 const outerMove=(w:string,along:number)=>['outer-north','outer-south'].includes(w)&&(along<3100||along>8900)
 const guards=n.cageCase,capDepth=p32head.capZ[1]-p32head.capZ[0],good16=n.cageGeometry16.goodBondFullYieldDevelopmentMm
 const anchor={comparandDiameter:16,capDepth,minimumCover:guards.minimumCoverMm,nominalCover:guards.nominalLinkCoverMm,availableMinimumCover:capDepth-2*guards.minimumCoverMm,availableNominalCover:capDepth-2*guards.nominalLinkCoverMm,requiredGoodBond:good16,requiredPoorBond:n.cageGeometry16.poorBondFullYieldDevelopmentMm,minimumCoverDeficit:good16-(capDepth-2*guards.minimumCoverMm),nominalCoverDeficit:good16-(capDepth-2*guards.nominalLinkCoverMm),goodBond12:n.cageGeometry12.goodBondFullYieldDevelopmentMm,poorBond12:n.cageGeometry12.poorBondFullYieldDevelopmentMm,minimumCapDepth16Good:good16+2*guards.nominalLinkCoverMm,minimumCapDepth16Poor:n.cageGeometry16.poorBondFullYieldDevelopmentMm+2*guards.nominalLinkCoverMm,footLoopH16SurfaceGap:n.cageGeometry16.minimumFootLoopToRoundedHoopSurfaceMm,depthSensitivities:[670,680,690,700,919].map(depth=>({depth,bottomZ:p32head.capZ[1]-depth,goodBondReserve:depth-2*guards.nominalLinkCoverMm-good16,poorBondReserve:depth-2*guards.nominalLinkCoverMm-n.cageGeometry16.poorBondFullYieldDevelopmentMm,remainingGroundDepthReserve:model.sections.groundSupport.Dsurplus-(depth-capDepth),complete:false})),hold:'H16 straight development cannot fit even minimum-cover cap. Deeper, hooked, headed or coupler solution needs actual bar action, bend/cage/cap-grid/ground clearance and barrier tests; H12 is not equivalent capacity.'}
 const frames=n.piers.map((p:any)=>{
  const normal=guards.normalCoreMm,cy=p.footCentroidXYMm[1],rect:Rect=[p.footprintXYMm[0],cy-normal/2,p.footprintXYMm[2],cy+normal/2]
  const capHead=heads.find(h=>h.id===p.headId)!
  return {id:p.id,headId:p.headId,footprint:rect,oldFootprint:p.footprintXYMm,oldTop:n.originalSlab[0],oldSkewbackZ:p.skewbackXYZMm[2],newTop:bottom,baseZ:p.baseZMm,addedHeight:bottom-n.originalSlab[0],cap:cap(capHead),capContact:area(intersect(rect,cap(capHead))),area:area(rect),missingToSlabFromSkewback:bottom-p.skewbackXYZMm[2],anchor,hold:'Full-height 212.5×290 unqualified monolithic RC comparator, integral curved arch/ring joint required; not a column pushed through existing masonry. No cage/anchor/force/capacity/fire/water/thermal acceptance.'}
 })
 if(frames.some((f:any)=>f.capContact!==f.area))throw Error('North frame trial outside existing nominal cap')
 const receivers=allPorts.map(p=>{
  const w=p.wallId,j=w.endsWith('south')||w.endsWith('north')?0:1,k=1-j
  const along=p.xyMm[j],edge=axes[w.startsWith('outer')?'outer':'court']
  const openings=model.openings.GROUND.filter((a:any)=>a.wall===w).map((a:any)=>[a.centre-a.width/2,a.centre+a.width/2] as Pair).sort((a:Pair,b:Pair)=>a[0]-b[0])
  const clearInterval:Pair=[Math.max(edge[0],...openings.filter((h:Pair)=>h[1]<along).map((h:Pair)=>h[1])),Math.min(edge[1],...openings.filter((h:Pair)=>h[0]>along).map((h:Pair)=>h[0]))]
  if(openings.some((h:Pair)=>h[0]<along&&along<h[1]))throw Error('Native receiver lies in occupied aperture '+p.id)
  const coordinate=outerMove(w,along)?(clearInterval[0]+clearInterval[1])/2:along
  const xy=p.xyMm.slice() as XY;xy[j]=coordinate
  const archHoles=[...model.archOpeningRegister.GROUND.filter((a:any)=>a.wall===w).map((a:any)=>[a.centre-a.width/2-a.radialRingTrial,a.centre+a.width/2+a.radialRingTrial] as Pair),...model.openings.GROUND.filter((a:any)=>a.wall===w&&a.kind==='open-loggia').map((a:any)=>[a.centre-a.width/2-model.insulatedPortal.ring,a.centre+a.width/2+model.insulatedPortal.ring] as Pair)]
  const coreHalf=(sideWalls[0].structuralCore[1]-sideWalls[0].structuralCore[0])/2
  const archClear:Pair=[Math.max(edge[0]-coreHalf,...archHoles.filter((h:Pair)=>h[1]<=coordinate).map((h:Pair)=>h[1])),Math.min(edge[1]+coreHalf,...archHoles.filter((h:Pair)=>h[0]>=coordinate).map((h:Pair)=>h[0]))]
  const inArch=archHoles.filter((h:Pair)=>h[0]<coordinate&&coordinate<h[1])
  const rect:Rect=j===0?[archClear[0],xy[k]-coreHalf,archClear[1],xy[k]+coreHalf]:[xy[k]-coreHalf,archClear[0],xy[k]+coreHalf,archClear[1]]
  const route=unionCover(rect,[...gridSupport,...newCaps].map(c=>c.rectangle))
  const frame=frames.find((f:any)=>n.piers.find((b:any)=>b.id===f.id).floorReceiverId===p.id)
  return {id:coordinate===along?p.id:'FLOOR/RECEIVER/'+w+'/'+coordinate,oldId:p.id,oldXY:p.xyMm,xy,shift:coordinate-along,clearInterval,archClearInterval:inArch.length?null:archClear,archProjectionConflict:inArch.length>0,kind:p.pathKind,groundCoreTrial:inArch.length?null:{rectangle:rect,gridCover:route,geometricOnly:true},frameId:frame?.id??null,complete:false,hold:p.implementedMechanics+' Changed slab and source require a new finite work-dual trace and actual contact/anchor/DPC/force transfer.'}
 })
 const moved=receivers.filter(p=>p.shift!==0)
 if(moved.length!==4||moved.map(p=>p.xy[0]).sort((a,b)=>a-b).join(',')!=='2975,3000,9000,9025')throw Error('Four receiver rebind did not match occupied opening clear-pier geometry')
 return {status:'GEOMETRY DEVELOPMENT HOLD — 0/28 complete receiving paths',transverse,p32,receivers,frames,anchor,nativeRefusal:n.changedNativeRefusal,oldComplete:mono.completeReceivingPaths,oldUnresolved:mono.unresolvedReceivingPortCount,complete:0,unresolved:receivers.length,closedCageRejected:closed.completeCageFabricationGeometryRejected,cageReleased:cage.cageFabricationReleased,extraSources:[...new Set([...paths,...Object.keys(n.identities),'project/had/studies/architectural-datum-comparison/development-rc.ts'])]}
}
