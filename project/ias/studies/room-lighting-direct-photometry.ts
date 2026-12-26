/** Project-specific trial adapter using the existing occupied and photometry kernels. */
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {admitRoomLightingCase,deriveRoomLightingGeometry,type RoomLightingCase} from '../../../compiler/reference-house/current-design/assemblies/room-lighting.js'
import {compileOccupiedLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-occupied.js'
import {compareRoomLightingPhotometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-photometry.js'
type XYZ=readonly[number,number,number]
type XY=readonly[number,number]
type Box=readonly[number,number,number,number]
type Basis=Parameters<typeof compileOccupiedLightingGeometry>[0]
type Occupied=ReturnType<typeof compileOccupiedLightingGeometry>
const studyId='GROUND/G-STUDY',kitchenId='GROUND/G-KITCHEN',stationId='study/arrival-outlet',lampId='study/floor-arrival'
const finite=(v:readonly number[],n:number)=>v.length===n&&v.every(Number.isFinite)
export function directLampCase(input:unknown,base:Occupied,directOutlet:XYZ,lampDelta:XY,staleLead=false):RoomLightingCase {
 const c=admitRoomLightingCase(input),study=c.rooms.find(r=>r.roomId===studyId),actual=base.rooms.find(r=>r.roomId===studyId)
 if(!study||!actual||!('stations'in actual)||!actual.stations||!finite(directOutlet,3)||!finite(lampDelta,2))throw Error('IAS_DIRECT_LAMP_SOURCE_INVALID')
 const station=study.stations.find(s=>s.id===stationId),old=actual.stations.find(s=>s.id===stationId),lamp=study.lamps.find(l=>l.id===lampId)
 if(!station||!old?.centreMm||!lamp||lamp.stationId!==stationId||lamp.leadRouteMm.length!==5||station.zMm!==directOutlet[2])throw Error('IAS_DIRECT_LAMP_PREDECESSOR_MISMATCH')
 if(!lamp.leadRouteMm[0].every((v,i)=>v===old.centreMm![i])||!lamp.leadRouteMm.at(-1)!.every((v,i)=>v===lamp.connectionMm[i]))throw Error('IAS_DIRECT_LAMP_PREDECESSOR_ENDPOINT_MISMATCH')
 const [dx,dy]=lampDelta,[x,y,z]=directOutlet,[lx,ly,lz]=lamp.connectionMm
 const setback=lamp.leadRouteMm[0][1]-lamp.leadRouteMm[1][1] // declared plug projection, not a fitted product
 const connection:XYZ=[lx+dx,ly+dy,lz]
 const route:readonly XYZ[]=[directOutlet,[x,y-setback,z],[x,y-setback,lz],[connection[0],y-setback,lz],connection]
 return admitRoomLightingCase({...c,rooms:c.rooms.map(r=>r.roomId!==studyId?r:{...r,
  stations:r.stations.map(s=>s.id!==stationId?s:{...s,alongMm:s.alongMm+x-old.centreMm![0],faceInsetMm:s.faceInsetMm+old.centreMm![1]-y}),
  lamps:r.lamps.map(l=>l.id!==lampId?l:{...l,positionMm:[l.positionMm[0]+dx,l.positionMm[1]+dy,l.positionMm[2]],connectionMm:connection,leadRouteMm:staleLead?l.leadRouteMm:route})})})
}
export function compareDirectLightingPhotos(basis:Basis,original:unknown,config:unknown,directOutlet:XYZ,lampDelta:XY,chairDelta:XY){
 if(!finite(chairDelta,2))throw Error('IAS_DIRECT_LIGHTING_TRIAL_EDIT_INVALID')
 const baseline=compileOccupiedLightingGeometry(basis,original),basePhotos=compareRoomLightingPhotometry(baseline,config)
 const directCase=directLampCase(original,baseline,directOutlet,[0,0])
 const direct=compileOccupiedLightingGeometry(basis,directCase),directPhotos=compareRoomLightingPhotometry(direct,config)
 const trialCase=directLampCase(original,baseline,directOutlet,lampDelta)
 const unchangedFurniture=compileOccupiedLightingGeometry(basis,trialCase)
 // Explicit furniture edit, NOT a mutated accepted occupied binding. Invoke the
 // same room kernel on a cloned native chair; retain the old box and source.
 const study=basis.rooms.find(r=>r.roomId===studyId),native=basis.obstructions.find(r=>r.roomId===studyId),candidate=trialCase.rooms.find(r=>r.roomId===studyId)
 const chair=native?.obstructions.find(o=>o.id==='study-chair')
 if(!study||!native||!candidate||!chair)throw Error('IAS_DIRECT_LIGHTING_CHAIR_SOURCE_MISSING')
 const [dx,dy]=chairDelta,before=chair.boxMm,after:Box=[before[0]+dx,before[1]+dy,before[2]+dx,before[3]+dy]
 const trialObstructions=native.obstructions.map(o=>o.id===chair.id?{...o,boxMm:after}:o)
 const trialStudy=deriveRoomLightingGeometry(study,{...candidate,obstructions:trialObstructions})
 const trialDigest=sha256SemanticFingerprint({source:basis.source.geometryDigest,station:directOutlet,lampDelta,chair:{before,after}})
 const trial={...unchangedFurniture,scope:'Explicit IAS furniture/emitter comparison only, not adopted occupied source or recovered physical evidence.',source:{...unchangedFurniture.source,currentGeometryDigest:trialDigest,trialFurnitureEdit:{scope:'declared unadopted furniture comparison, not an occupied source edit',originalGeometryDigest:basis.source.geometryDigest,trialDigest,chair:{id:chair.id,before,after},lampDeltaMm:lampDelta}},rooms:unchangedFurniture.rooms.map(r=>r.roomId===studyId?trialStudy:r),occupiedPhysicalEvidence:{state:'withheld' as const,reason:'Trial furniture and outlet changes; actual fitted, electrical and physical evidence not transferable.'}}
 const trialPhotos=compareRoomLightingPhotometry(trial,config)
 const stale=compileOccupiedLightingGeometry(basis,directLampCase(original,baseline,directOutlet,[0,0],true))
 const getRoom=(r:Occupied,id:string)=>{const v=r.rooms.find(x=>x.roomId===id);if(!v||!('stations'in v)||!v.stations||!v.lamps)throw Error('IAS_DIRECT_LIGHTING_ROOM_UNAVAILABLE:'+id);return v}
 const getPhoto=(r:ReturnType<typeof compareRoomLightingPhotometry>,id:string)=>{const v=r.rooms.find(x=>x.roomId===id);if(!v||!('checks'in v)||!v.checks)throw Error('IAS_DIRECT_LIGHTING_PHOTO_UNAVAILABLE:'+id);return v}
 const summary=(r:Occupied)=>{const v=getRoom(r,studyId);return{dependencyDigest:v.dependencyDigest,station:v.stations.find(s=>s.id===stationId),lamp:v.lamps.find(l=>l.id===lampId),issues:v.issues}}
 const lab=(p:ReturnType<typeof compareRoomLightingPhotometry>)=>{const r=getPhoto(p,studyId);return{dependencyDigest:r.dependencyDigest,sources:r.sources,checks:r.checks.map(c=>({taskId:c.taskId,glareSightlines:c.glareSightlines,scenarios:c.scenarios.map(s=>({id:s.id,state:s.state,statistics:s.statistics}))}))}}
 return {source:basis.source,trialDigest,chair:{before,after,deltaMm:chairDelta},lampDeltaMm:lampDelta,baseline:{occupied:summary(baseline),photometry:lab(basePhotos)},direct:{occupied:summary(direct),photometry:lab(directPhotos)},trial:{occupied:summary(trial),photometry:lab(trialPhotos)},staleLead:{occupied:summary(stale)},kitchenUnchanged:[directPhotos,trialPhotos].every(p=>JSON.stringify(getPhoto(p,kitchenId))===JSON.stringify(getPhoto(basePhotos,kitchenId))),physicalAcceptance:false,operationalSourceVerified:false,fullTrialPhotometry:trialPhotos}
}
