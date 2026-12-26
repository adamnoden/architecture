import { sha256SemanticFingerprint } from '../../../core/identity.js'
import { lookupDesignWall, type DesignSnapshot, type StoreyId, type StoreyObjectId } from '../snapshot.js'
import { inspectNominalGeometry } from '../nominal-geometry.js'
import type { CurrentDesignResolution } from '../resolve.js'

type Point = readonly [number, number, number]
type Box = readonly [number, number, number, number] // XYXY
export type RoomLightingCase = {
  readonly schema: 'ias-room-lighting-case/1'; readonly units: 'mm'
  readonly rooms: readonly {
    readonly roomId: StoreyObjectId
    readonly stations: readonly { readonly id: string; readonly hostWallId: StoreyObjectId; readonly alongMm: number; readonly faceInsetMm: number; readonly zMm: number; readonly accessWidthMm: number; readonly accessDepthMm: number }[]
    readonly lamps: readonly { readonly id:string; readonly kind:'portable'|'fixed-task'|'fixed-general'; readonly positionMm:Point; readonly connectionMm:Point; readonly stationId:string; readonly leadRouteMm:readonly Point[]; readonly maxLeadMm:number|null }[]
    readonly tasks: readonly { readonly id:string; readonly positionMm:Point; readonly preferredLampIds:readonly string[]; readonly maxDistanceMm:number }[]
    readonly obstructions: readonly { readonly id:string; readonly boxMm:Box }[]
  }[]
}
type Room = RoomLightingCase['rooms'][number]
const plain = (v:unknown):v is Record<string,unknown> => v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype
const exact = (v:unknown, keys:readonly string[]):v is Record<string,unknown> => plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0)
const positive=(v:unknown):v is number=>finite(v)&&v>0
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_/-]+$/.test(v)
const scoped=(v:unknown):v is StoreyObjectId=>id(v)&&/^(GROUND|FIRST)\/[A-Za-z0-9_-]+$/.test(v)
const point=(v:unknown):v is Point=>Array.isArray(v)&&v.length===3&&v.every(finite)&&v[2]>=0
const box=(v:unknown):v is Box=>Array.isArray(v)&&v.length===4&&v.every(finite)&&v[0]<v[2]&&v[1]<v[3]
const fail=(what:string):never=>{throw new TypeError('IAS_ROOM_LIGHTING_UNSUPPORTED_INPUT: '+what)}
export function admitRoomLightingCase(value:unknown):RoomLightingCase {
  if(!exact(value,['schema','units','rooms'])||value.schema!=='ias-room-lighting-case/1'||value.units!=='mm'||!Array.isArray(value.rooms)||!value.rooms.length) return fail('versioned room study in mm required')
  const rooms=new Set<string>()
  for(const room of value.rooms){
    if(!exact(room,['roomId','stations','lamps','tasks','obstructions'])||!scoped(room.roomId)||rooms.has(room.roomId)||!Array.isArray(room.stations)||!room.stations.length||!Array.isArray(room.lamps)||!room.lamps.length||!Array.isArray(room.tasks)||!room.tasks.length||!Array.isArray(room.obstructions)) return fail('unique room with stations, lamps, tasks and obstructions required')
    rooms.add(room.roomId)
    const ids=new Set<string>()
    const unique=(v:unknown)=>{if(!id(v)||ids.has(v))return false;ids.add(v);return true}
    for(const s of room.stations){
      if(!exact(s,['id','hostWallId','alongMm','faceInsetMm','zMm','accessWidthMm','accessDepthMm'])||!unique(s.id)||!scoped(s.hostWallId)||!finite(s.alongMm)||!positive(s.faceInsetMm)||!positive(s.zMm)||!positive(s.accessWidthMm)||!positive(s.accessDepthMm))return fail('station identity, host and positive reserve dimensions required')
    }
    for(const l of room.lamps){
      if(!exact(l,['id','kind','positionMm','connectionMm','stationId','leadRouteMm','maxLeadMm'])||!unique(l.id)||!['portable','fixed-task','fixed-general'].includes(l.kind as string)||!point(l.positionMm)||!point(l.connectionMm)||!id(l.stationId)||!Array.isArray(l.leadRouteMm)||l.leadRouteMm.length<2||!l.leadRouteMm.every(point)||!(positive(l.maxLeadMm)||(l.maxLeadMm===null&&l.kind!=='portable')))return fail('lamp identity, feed, emitter/connection and route/lead bound required')
    }
    for(const t of room.tasks){
      if(!exact(t,['id','positionMm','preferredLampIds','maxDistanceMm'])||!unique(t.id)||!point(t.positionMm)||!Array.isArray(t.preferredLampIds)||!t.preferredLampIds.length||!t.preferredLampIds.every(id)||new Set(t.preferredLampIds).size!==t.preferredLampIds.length||!positive(t.maxDistanceMm))return fail('task identity, source IDs and geometric hypothesis required')
    }
    for(const o of room.obstructions){if(!exact(o,['id','boxMm'])||!unique(o.id)||!box(o.boxMm))return fail('unique obstruction with positive XYXY required')}
  }
  return structuredClone(value) as unknown as RoomLightingCase
}

const contains=(b:Box,x:number,y:number)=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]
const inUnion=(boxes:readonly Box[],p:readonly number[])=>boxes.some(b=>contains(b,p[0],p[1]))
const intersects=(a:Box,b:Box)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const sum=(v:readonly number[])=>v.reduce((a,b)=>a+b,0)
const dist=(a:readonly number[],b:readonly number[])=>Math.hypot(...a.map((v,i)=>v-b[i]))
const intervals=(values:readonly number[])=>{const v=[...new Set(values)].sort((a,b)=>a-b);return v.slice(0,-1).map((a,i)=>[a,v[i+1]] as const)}
function areaUnion(boxes:readonly Box[],clip?:Box){
  const values=clip?[...boxes,clip]:boxes
  return sum(intervals(values.flatMap(b=>[b[0],b[2]])).flatMap(([x0,x1])=>intervals(values.flatMap(b=>[b[1],b[3]])).map(([y0,y1])=>{
    const x=(x0+x1)/2,y=(y0+y1)/2
    return boxes.some(b=>contains(b,x,y))&&(!clip||contains(clip,x,y))?(x1-x0)*(y1-y0):0
  })))
}
const inUnionBox=(boxes:readonly Box[],r:Box)=>Math.abs(areaUnion(boxes,r)-(r[2]-r[0])*(r[3]-r[1]))<1e-6
/** All intervals between exact room-boundary crossings, not just endpoints. */
function routeWithin(boxes:readonly Box[],a:Point,b:Point){
  const t=[0,1]
  for(const r of boxes)for(const axis of [0,1])if(b[axis]!==a[axis])for(const edge of [r[axis],r[axis+2]]){const p=(edge-a[axis])/(b[axis]-a[axis]);if(p>0&&p<1)t.push(p)}
  return inUnion(boxes,a)&&inUnion(boxes,b)&&intervals(t).every(([s,e])=>inUnion(boxes,[a[0]+(s+e)/2*(b[0]-a[0]),a[1]+(s+e)/2*(b[1]-a[1])]))
}
function crossesBox(a:Point,b:Point,r:Box){
  let lo=0,hi=1
  for(const axis of [0,1]){const d=b[axis]-a[axis]
    if(!d){if(a[axis]<=r[axis]||a[axis]>=r[axis+2])return false;continue}
    const x=(r[axis]-a[axis])/d,y=(r[axis+2]-a[axis])/d
    lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));if(lo>=hi)return false
  }return true
}
type Host=ReturnType<typeof lookupDesignWall>
type Face={readonly low:number;readonly high:number;readonly inward:-1|1}
function hostGeometry(boxes:readonly Box[],host:Host,requiredInset:number,additionalFaceInsets:readonly number[]=[]){
  const axis=host.from[0]===host.to[0]?1:0,normal=axis===0?1:0
  const low=Math.min(host.from[axis],host.to[axis]),high=Math.max(host.from[axis],host.to[axis]),fixed=host.from[normal]
  const at=(along:number,n:number):[number,number]=>axis===0?[along,n]:[n,along]
  const faces:Face[]=[]
  for(const [l,h] of intervals([low,high,...boxes.flatMap(b=>[b[axis],b[axis+2]]).filter(v=>v>low&&v<high)])){
    const mid=(l+h)/2
    const plus=boxes.some(b=>mid>b[axis]&&mid<b[axis+2]&&((fixed>=b[normal]&&fixed<b[normal+2])||[requiredInset,...additionalFaceInsets].some(d=>fixed+d===b[normal])))
    const minus=boxes.some(b=>mid>b[axis]&&mid<b[axis+2]&&((fixed>b[normal]&&fixed<=b[normal+2])||[requiredInset,...additionalFaceInsets].some(d=>fixed-d===b[normal+2])))
    if(plus===minus)continue
    const inward=plus?1:-1,prior=faces.at(-1)
    if(prior?.inward===inward&&prior.high===l){faces[faces.length-1]={low:prior.low,high:h,inward};continue}
    faces.push({low:l,high:h,inward})
  }
  const planBox=(l:number,h:number,from:number,to:number):Box=>{const a=at(l,from),b=at(h,to);return[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]}
  return{axis,normal,fixed,faces,at,planBox}
}
const eq=(a:Point,b:Point)=>a.every((v,i)=>Math.abs(v-b[i])<1e-6)
type SourceOpening=(DesignSnapshot['storeys'][StoreyId]['openings'][number] | {readonly id:StoreyObjectId;readonly hostWallId:StoreyObjectId;readonly kind:'passage';readonly centreMm:number;readonly widthMm:number}) & {readonly sillMm?:number;readonly springMm?:number;readonly headMm?:number;readonly opaqueHeadBottomMm?:number;readonly lowerGlazedFieldBeforeEdgeDeductionsM2?:number;readonly operableConfigurationMinimumUnobstructedGlassM2?:number}
export type RoomLightingGeometry={
  readonly roomId:StoreyObjectId;readonly boxes:readonly Box[];readonly clearHeightMm:number|null;readonly domain:'nominal-room-reservation'|'occupied-room-bands'
  readonly hosts:readonly {readonly hostId:StoreyObjectId;readonly host:Host;readonly requiredInsetMm:number;readonly additionalFaceInsetsMm?:readonly number[]}[]
  readonly openings:readonly SourceOpening[]
}
/** Reusable room method over explicit orthogonal room/host/aperture geometry. */
export function deriveRoomLightingGeometry(geometry:RoomLightingGeometry,candidate:Room){
  if(geometry.roomId!==candidate.roomId||!geometry.boxes.length||!geometry.boxes.every(box)||!(geometry.clearHeightMm===null||finite(geometry.clearHeightMm)))return{roomId:candidate.roomId,status:'unavailable' as const,code:'UNSUPPORTED_ROOM_GEOMETRY',dependencyDigest:null}
  const boxes=geometry.boxes, nominalHeightMm=geometry.clearHeightMm
  const hostRows=geometry.hosts.map(r=>({...r,geometry:hostGeometry(boxes,r.host,r.requiredInsetMm,r.additionalFaceInsetsMm)}))
  const nominalWallLands=geometry.domain==='nominal-room-reservation'?hostRows.flatMap(r=>r.geometry.faces.map(f=>({hostId:r.hostId,box:r.geometry.planBox(f.low,f.high,r.geometry.fixed,r.geometry.fixed+f.inward*r.requiredInsetMm)}))):[]
  const openings=geometry.openings.flatMap(o=>{
    const row=hostRows.find(r=>r.hostId===o.hostWallId)
    if(!row)return[]
    const {geometry:g,host}=row,low=o.centreMm-o.widthMm/2,high=o.centreMm+o.widthMm/2
    const cuts=g.faces.map(f=>({...f,low:Math.max(low,f.low),high:Math.min(high,f.high)})).filter(f=>f.low<f.high)
    if(!cuts.length)return[]
    const centerPlanMm=g.at(o.centreMm,g.fixed)
    const facing=(host.to[g.axis]-host.from[g.axis])*(g.axis===0?1:-1)
    const swingInward=o.kind==='door'?(o.operation.swing==='left'?facing:-facing):null
    const doorApproachBoxesMm=o.kind!=='window'?cuts.map(f=>g.planBox(f.low,f.high,g.fixed+f.inward*row.requiredInsetMm,g.fixed+f.inward*(row.requiredInsetMm+o.widthMm/(o.kind==='door'?o.operation.leaves:1)))):[]
    return[{...o,centerPlanMm,axis:g.axis,hostReference:{from:host.from,to:host.to,assemblyId:host.assemblyId},roomContactWidthMm:sum(cuts.map(f=>f.high-f.low)),cuts,roomSideDoorSwing:o.kind==='door'?cuts.some(f=>f.inward===swingInward)?'inward':'outward':null,doorApproachBoxesMm}]
  })
  const doors=openings.filter(o=>o.kind!=='window'),windows=openings.filter(o=>o.kind==='window')
  const stations=candidate.stations.map(s=>{
    const row=hostRows.find(r=>r.hostId===s.hostWallId),issues:string[]=[]
    const unavailable=(code:string)=>({...s,centreMm:null,accessBoxMm:null,issues:[code],state:'blocked' as const,doorIntersections:[],obstructionIntersections:[],apertureIntersections:[]})
    if(!row)return unavailable('HOST_MISSING')
    const g=row.geometry,half=s.accessWidthMm/2,lo=s.alongMm-half,hi=s.alongMm+half
    const f=g.faces.find(x=>lo>=x.low&&hi<=x.high)
    if(!f)return unavailable('HOST_NOT_FULL_ROOM_BOUNDARY')
    if(s.faceInsetMm<row.requiredInsetMm)issues.push('FACE_IN_NOMINAL_WALL')
    const face=g.fixed+f.inward*s.faceInsetMm,centreMm:Point=[...g.at(s.alongMm,face),s.zMm]
    const accessBoxMm=g.planBox(lo,hi,face,face+f.inward*s.accessDepthMm)
    if(!inUnionBox(boxes,accessBoxMm))issues.push('ACCESS_OUTSIDE_ROOM')
    if(nominalHeightMm!==null&&s.zMm>=nominalHeightMm)issues.push('STATION_ABOVE_CLEAR_HEIGHT')
    const apertureIntersections=openings.filter(o=>o.hostWallId===s.hostWallId&&o.cuts.some(c=>lo<c.high&&hi>c.low)).map(o=>o.id)
    if(apertureIntersections.length)issues.push('APERTURE_PLAN_OVERLAP')
    const doorIntersections=doors.filter(o=>o.doorApproachBoxesMm.some(b=>intersects(accessBoxMm,b))).map(o=>o.id)
    if(doorIntersections.length)issues.push('DOOR_APPROACH_OVERLAP')
    const obstructionIntersections=candidate.obstructions.filter(o=>intersects(accessBoxMm,o.boxMm)).map(o=>o.id)
    if(obstructionIntersections.length)issues.push('FURNITURE_ACCESS_OVERLAP')
    return{...s,centreMm,accessBoxMm,requiredInsetMm:row.requiredInsetMm,issues,state:issues.length?'blocked' as const:'access-reserve-screen-only' as const,doorIntersections,obstructionIntersections,apertureIntersections}
  })
  const lamps=candidate.lamps.map(l=>{
    const s=stations.find(s=>s.id===l.stationId),issues:string[]=[]
    if(!s?.centreMm)issues.push('FEED_STATION_MISSING_OR_UNRESOLVED')
    else if(s.state==='blocked')issues.push('FEED_STATION_BLOCKED')
    if(s?.centreMm&&!eq(s.centreMm,l.leadRouteMm[0]))issues.push('ROUTE_STATION_ENDPOINT_STALE')
    if(!eq(l.connectionMm,l.leadRouteMm.at(-1)!))issues.push('ROUTE_CONNECTION_ENDPOINT_STALE')
    if(!inUnion(boxes,l.positionMm)||!inUnion(boxes,l.connectionMm))issues.push('LAMP_OUTSIDE_ROOM')
    if(nominalHeightMm!==null&&[l.positionMm,l.connectionMm,...l.leadRouteMm].some(p=>p[2]>=nominalHeightMm))issues.push('LAMP_OR_LEAD_ABOVE_CLEAR_HEIGHT')
    const segments=l.leadRouteMm.slice(1).map((p,i)=>[l.leadRouteMm[i],p]as const)
    const wallLandCrossings=nominalWallLands.filter(w=>segments.some(([a,b])=>crossesBox(a,b,w.box))).map(w=>w.hostId)
    if(wallLandCrossings.length)issues.push('ROUTE_ENTERS_NOMINAL_WALL_RESERVATION')
    if(segments.some(([a,b])=>!routeWithin(boxes,a,b)))issues.push('ROUTE_EXITS_ROOM_RESERVATION')
    const actualLeadMm=sum(segments.map(([a,b])=>dist(a,b))),spareLeadMm=l.maxLeadMm===null?null:l.maxLeadMm-actualLeadMm
    if(spareLeadMm!==null&&spareLeadMm<0)issues.push('LEAD_LENGTH_EXCEEDED')
    const doorPlanCrossings=doors.filter(o=>o.doorApproachBoxesMm.some(r=>segments.some(([a,b])=>crossesBox(a,b,r)))).map(o=>o.id)
    const obstructionPlanCrossings=candidate.obstructions.filter(o=>segments.some(([a,b])=>crossesBox(a,b,o.boxMm))).map(o=>o.id)
    // Plan-only obstacle/lead overlap remains an explicit height/use review. No fabricated cabinet height.
    if(l.kind==='portable'&&doorPlanCrossings.length)issues.push('PORTABLE_LEAD_CROSSES_DOOR_APPROACH_IN_PLAN')
    return{...l,feedQualification:l.kind==='portable'?'lead geometry only; fixed circuit remains held':'fixed feed, ceiling support, terminal and maintenance route not qualified',actualLeadMm,spareLeadMm,wallLandCrossings,doorPlanCrossings,obstructionPlanCrossings,issues,state:issues.length?'blocked' as const:'route-screen-only' as const}
  })
  const tasks=candidate.tasks.map(t=>{
    const distances=t.preferredLampIds.map(lampId=>{const l=lamps.find(l=>l.id===lampId);return{lampId,distanceMm:l?dist(l.positionMm,t.positionMm):null,geometricSourceAvailable:l?.state==='route-screen-only',operationalSourceVerified:false,feedQualification:l?.feedQualification??null}})
    const nearestWindow=windows.map(w=>{const normal=w.axis===0?1:0,p=t.positionMm,along=p[w.axis];return{windowId:w.id,planDistanceMm:Math.min(...w.cuts.map(c=>Math.hypot(p[normal]-w.centerPlanMm[normal],Math.max(c.low-along,along-c.high,0))))}}).sort((a,b)=>a.planDistanceMm-b.planDistanceMm)[0]??null
    const issues:string[]=[]
    if(!inUnion(boxes,t.positionMm))issues.push('TASK_OUTSIDE_ROOM')
    if(nominalHeightMm!==null&&t.positionMm[2]>=nominalHeightMm)issues.push('TASK_ABOVE_CLEAR_HEIGHT')
    if(distances.some(d=>d.distanceMm===null))issues.push('TASK_LAMP_REFERENCE_MISSING')
    if(!distances.some(d=>d.geometricSourceAvailable&&d.distanceMm!==null&&d.distanceMm<=t.maxDistanceMm))issues.push('NO_FEASIBLE_SOURCE_WITHIN_GEOMETRIC_HYPOTHESIS')
    return{...t,distances,nearestWindow,issues,state:issues.length?'blocked' as const:'geometric-hypothesis-only' as const}
  })
  const obstructionOutsideRoom=candidate.obstructions.filter(o=>!inUnionBox(boxes,o.boxMm)).map(o=>o.id)
  const partialApertures=openings.filter(o=>o.roomContactWidthMm!==o.widthMm).map(o=>o.id)
  const issues=[...(obstructionOutsideRoom.length?['OBSTRUCTION_RESERVATION_OUTSIDE_ROOM']:[]),...(partialApertures.length?['APERTURE_ONLY_PARTIALLY_BORDERS_ROOM']:[]),...(nominalHeightMm!==null&&nominalHeightMm<=0?['INVALID_ROOM_HEIGHT']:[])]
  const dependencyDigest=sha256SemanticFingerprint({method:'ias-room-lighting/1',domain:geometry.domain,boxes,nominalHeightMm,openings,hosts:hostRows.filter(r=>r.geometry.faces.length>0||candidate.stations.some(s=>s.hostWallId===r.hostId)).map(r=>({hostId:r.hostId,host:r.host,requiredInsetMm:r.requiredInsetMm,faces:r.geometry.faces})),candidate})
  return{roomId:candidate.roomId,status:issues.length||stations.some(s=>s.state==='blocked')||lamps.some(l=>l.state==='blocked')||tasks.some(t=>t.state==='blocked')?'findings' as const:'comparison-only' as const,dependencyDigest,roomBoxesMm:boxes,areaM2:areaUnion(boxes)/1e6,clearHeightMm:nominalHeightMm,domain:geometry.domain,heightScreen:nominalHeightMm===null?'unavailable-no-source-clear-height':'reference-clear-height-only',nominalWallLands,openings,stations,lamps,tasks,issues,obstructionOutsideRoom,partialApertures,daylight:{windowCount:windows.length,windowContactWidthMm:sum(windows.map(w=>w.roomContactWidthMm)),state:'plan-aperture-proxy-only' as const},doorCount:doors.length,obstructions:candidate.obstructions,
    withheld:['installed/fitted clearance and removal','door hardware and actual circulation','illuminance / glare / reflectance / daylight sufficiency','electrical circuit protection, support and renewal','thermal, wet-zone and product suitability']}
}
function deriveRoom(design:DesignSnapshot,candidate:Room){
  const level=candidate.roomId.split('/')[0] as StoreyId,storey=design.storeys[level],room=storey.rooms.find(r=>r.id===candidate.roomId)
  if(!room)return{roomId:candidate.roomId,status:'unavailable' as const,code:'ROOM_MISSING',dependencyDigest:null}
  const hostIds=new Set<StoreyObjectId>([...storey.openings.map(o=>o.hostWallId),...candidate.stations.map(s=>s.hostWallId),...storey.partitions.map(w=>w.id),...(['outer-south','outer-east','outer-north','outer-west','court-south','court-east','court-north','court-west'].map(w=>level+'/'+w) as StoreyObjectId[])])
  const hosts=[...hostIds].flatMap(hostId=>{
    try{const host=lookupDesignWall(design,level,hostId),depth=design.assemblies.find(a=>a.id===host.assemblyId)?.depthMm
      return depth===undefined?[]:[{hostId,host,requiredInsetMm:host.reference==='centreline'?depth/2:depth}]
    }catch{return[]}
  })
  const geometry:RoomLightingGeometry={roomId:candidate.roomId,domain:'nominal-room-reservation',boxes:room.boxes.map(b=>[b.x,b.y,b.x+b.width,b.y+b.depth]),clearHeightMm:level==='GROUND'?inspectNominalGeometry(design).nominalClearHeightMm:null,hosts,openings:storey.openings}
  return deriveRoomLightingGeometry(geometry,candidate)
}
export function deriveRoomLighting(design:DesignSnapshot,input:unknown){
  const candidate=admitRoomLightingCase(input)
  return{schema:'ias-room-lighting/1' as const,scope:'nominal-plan geometric comparison; physical service, photometry and construction unproved',units:'mm' as const,source:{id:design.source.id,planDigest:sha256SemanticFingerprint(design),caseDigest:sha256SemanticFingerprint(candidate)},rooms:candidate.rooms.map(room=>deriveRoom(design,room))}
}
export type RoomLightingResult=ReturnType<typeof deriveRoomLighting>
/** Compare recalculated input dependencies; never re-emit a previous result. */
export function compareRoomLightingResults(previous:RoomLightingResult,next:RoomLightingResult){
  return previous.rooms.map(p=>{const n=next.rooms.find(r=>r.roomId===p.roomId);return{roomId:p.roomId,previousDigest:p.dependencyDigest,currentDigest:n?.dependencyDigest??null,state:p.dependencyDigest&&p.dependencyDigest===n?.dependencyDigest?'unchanged-comparison-inputs' as const:'withdrawn-for-changed-or-unavailable-inputs' as const}})
}
export function compileRoomLighting(resolved:CurrentDesignResolution,input:unknown){
  const lighting=deriveRoomLighting(resolved.design,input),occupied=resolved.disciplineBindings.find(b=>b.id==='had-occupied-services'),study=resolved.disciplineBindings.find(b=>b.id==='ias-study-lighting')
  return{...lighting,occupiedEvidence:{state:'withheld' as const,reason:occupied&&study?'Occupied evidence is separate from this nominal comparison; correspondence and fitted renewal not established.':'Selected occupied bindings withdrawn by candidate resolver; no historical receipt reused.',selectedBindingDigests:occupied&&study?{occupied:occupied.digest,study:study.digest}:null}}
}
