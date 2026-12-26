/** Unadopted room-specific lighting comparison over the existing room/photometry kernels. */
import assert from 'node:assert/strict'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {admitRoomLightingCase,deriveRoomLightingGeometry,type RoomLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting.js'
import {compileOccupiedLightingGeometry,type readOccupiedLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-occupied.js'
import {compareRoomLightingPhotometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-photometry.js'
export type XY=readonly [number,number]
export type XYZ=readonly [number,number,number]
export type Box=readonly [number,number,number,number]
type Basis=ReturnType<typeof readOccupiedLightingGeometry>
export type NichePhotoGeometry={sourceGeometryDigest:string;studyBandsMm:readonly Box[];walls:readonly {id:string;a:XY;b:XY;finishedFaces:XY}[]}
export type NicheLampChoice={outletMm:XYZ;lampConnectionMm:XYZ;leadRouteMm:readonly XYZ[]}
const studyId='GROUND/G-STUDY', kitchenId='GROUND/G-KITCHEN', stationId='study/arrival-outlet', lampId='study/floor-arrival'
const equal=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((v,i)=>v===b[i])
const finite=(p:readonly number[],n:number)=>p.length===n&&p.every(Number.isFinite)
export function compareNicheLighting(basis:Basis,geometry:NichePhotoGeometry,original:unknown,config:unknown,choice:NicheLampChoice){
 const nativeCase=admitRoomLightingCase(original),base=compileOccupiedLightingGeometry(basis,nativeCase),basePhotos=compareRoomLightingPhotometry(base,config)
 const oldStudy=basis.rooms.find(r=>r.roomId===studyId),originalRoom=nativeCase.rooms.find(r=>r.roomId===studyId),nativeFurniture=basis.obstructions.find(r=>r.roomId===studyId)
 const oldRoom=base.rooms.find(r=>r.roomId===studyId)
 if(!geometry.sourceGeometryDigest||!oldStudy||!originalRoom||!nativeFurniture||!oldRoom||!('stations'in oldRoom)||!oldRoom.stations||!finite(choice.outletMm,3)||!finite(choice.lampConnectionMm,3)||choice.leadRouteMm.length<2||!choice.leadRouteMm.every(v=>finite(v,3)))throw Error('IAS_NICHE_LIGHTING_INPUT_INVALID')
 const originalOutlet=oldRoom.stations.find(s=>s.id===stationId),originalLamp=originalRoom.lamps.find(l=>l.id===lampId),w=geometry.walls.find(w=>w.id==='cloak-west')
 if(!originalOutlet?.centreMm||!originalLamp||!w||w.a[0]!==w.b[0]||!equal(originalLamp.leadRouteMm[0]!,originalOutlet.centreMm)||!equal(originalLamp.leadRouteMm.at(-1)!,originalLamp.connectionMm)||choice.outletMm[0]>=w.finishedFaces[0]||choice.outletMm[2]!==originalOutlet.centreMm[2])throw Error('IAS_NICHE_LIGHTING_SOURCE_MISMATCH')
 // Author the exact candidate geometry, never claim that it is the retained HAD geometry.
 const candidateStudy:RoomLightingGeometry={...oldStudy,boxes:[...geometry.studyBandsMm],hosts:oldStudy.hosts.map(h=>{
  const edit=geometry.walls.find(w=>'GROUND/'+w.id===h.hostId)
  if(!edit)return h
  const n=edit.a[0]===edit.b[0]?0:1
  return {...h,host:{...h.host,from:edit.a,to:edit.b},requiredInsetMm:Math.max(...edit.finishedFaces.map(f=>Math.abs(f-edit.a[n]!)))}
 })}
 const lampPosition:XYZ=[choice.lampConnectionMm[0],choice.lampConnectionMm[1],originalLamp.positionMm[2]]
 const make=(stale:boolean)=>admitRoomLightingCase({...nativeCase,rooms:nativeCase.rooms.map(r=>r.roomId!==studyId?r:{...r,stations:r.stations.map(s=>s.id!==stationId?s:{...s,hostWallId:'GROUND/cloak-west',alongMm:choice.outletMm[1],faceInsetMm:w.a[0]-choice.outletMm[0]}),lamps:r.lamps.map(l=>l.id!==lampId?l:{...l,positionMm:lampPosition,connectionMm:choice.lampConnectionMm,leadRouteMm:stale?l.leadRouteMm:choice.leadRouteMm})})})
 const getStudy=(stale:boolean)=>{const trial=make(stale).rooms.find(r=>r.roomId===studyId)!;return deriveRoomLightingGeometry(candidateStudy,{...trial,obstructions:nativeFurniture.obstructions})}
 const trial=getStudy(false),stale=getStudy(true)
 if(!('stations'in trial)||!trial.stations||!trial.lamps||!('lamps'in stale)||!stale.lamps)throw Error('IAS_NICHE_LIGHTING_ROOM_UNAVAILABLE')
 const digest=sha256SemanticFingerprint({native:basis.source.geometryDigest,trialGeometry:geometry.sourceGeometryDigest,study:candidateStudy,choice})
 const comparison={...base,scope:'Unadopted joined-partition and lighting trial, not occupied authority. Physical evidence withheld.',source:{...base.source,currentGeometryDigest:digest,trialGeometryDigest:geometry.sourceGeometryDigest,originalOccupiedGeometryDigest:basis.source.geometryDigest},geometry:base.geometry.map(r=>r.roomId===studyId?candidateStudy:r),rooms:base.rooms.map(r=>r.roomId===studyId?trial:r),occupiedPhysicalEvidence:{state:'withheld' as const,reason:'Changed native-derived candidate; no retained occupied binding or physical acceptance.'}}
 const photos=compareRoomLightingPhotometry(comparison,config)
 const kitchen=(p:ReturnType<typeof compareRoomLightingPhotometry>)=>p.rooms.find(r=>r.roomId===kitchenId)
 const photo=photos.rooms.find(r=>r.roomId===studyId)
 if(!photo||!('checks'in photo))throw Error('IAS_NICHE_LIGHTING_PHOTOMETRY_UNAVAILABLE')
 const station=trial.stations.find(s=>s.id===stationId)!,lamp=trial.lamps.find(l=>l.id===lampId)!,oldLamp=stale.lamps.find(l=>l.id===lampId)!
 // Stale legacy lead endpoint is an explicit refusal, not an implicitly moved route.
 assert.ok(oldLamp.issues.includes('ROUTE_STATION_ENDPOINT_STALE'))
 return {source:{nativeGeometryDigest:basis.source.geometryDigest,candidateGeometryDigest:geometry.sourceGeometryDigest,trialDigest:digest,priorFindings:'WITHDRAWN_FOR_CANDIDATE_TOPOLOGY_AND_LEAD'},choice,original:{station:originalOutlet,positionMm:originalLamp.positionMm},candidate:{station,lamp,tasks:trial.tasks,issues:trial.issues,dependencyDigest:trial.dependencyDigest},staleLead:oldLamp,kitchenUnchanged:JSON.stringify(kitchen(photos))===JSON.stringify(kitchen(basePhotos)),studyPhotometry:photo,physicalAcceptance:false,operationalSourceVerified:false,scope:'The lamp and its removable cord move only in a candidate. Existing declared intensity fields, task criteria, glare and daylight holds preserved; no electrical or actual cord-use qualification.'}
}
