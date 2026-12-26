/** Source adapter for the bounded Study–Cloak lighting comparison.
 * The nominal registered edit and the occupied candidate projection are distinct.
 * No edited candidate is ever passed to an accepted occupied-source reader. */
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {beginDesignEdit,applyJoinedWallDesignEdit,editBase,replayDesignEdit,type EditConsumer} from '../../../compiler/reference-house/current-design/edit.js'
import {readGeorgianDesignSnapshot} from '../../../compiler/reference-house/current-design/georgian-source.js'
import {resolveCurrentDesign,readCurrentDesignResolution,type CurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import {readHallAccessGeometry,type HallObstacle} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-hall-access.js'
import type {NativeStudyDoor} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-direct-fitted.js'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'

export type NicheXY=readonly[number,number]
export type NicheBox=readonly[number,number,number,number] // XYXY, not XYWH
type Wall={readonly id:string;readonly a:NicheXY;readonly b:NicheXY;readonly t:number;readonly structuralCore:NicheXY;readonly finishedFaces:NicheXY;readonly faceFinish?:NicheXY;readonly holes:readonly NicheXY[]}
type NativeNicheModel={readonly groundWalls:readonly Wall[];readonly groundFurniture:Readonly<Record<string,readonly number[]>>;readonly studyDoorOperation:NativeStudyDoor}
const wallIds=['cloak-south','cloak-west','cloak-east','study-east'] as const
const ids=wallIds.map(id=>('GROUND/'+id) as `GROUND/${typeof wallIds[number]}`)
const roomIds=['GROUND/G-STUDY','GROUND/G-CLOAK'] as const
const nativeDoorId='study-L-north'
const finite=(a:unknown,n:number):a is readonly number[]=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
const pair=(a:unknown):NicheXY=>{if(!finite(a,2))throw Error('IAS_NICHE_SOURCE_PAIR_INVALID');return[a[0]!,a[1]!]}
const box=(a:unknown):NicheBox=>{if(!finite(a,4)||a[0]!>=a[2]!||a[1]!>=a[3]!)throw Error('IAS_NICHE_SOURCE_BOX_INVALID');return[a[0]!,a[1]!,a[2]!,a[3]!]}
const xywh=(a:unknown):NicheBox=>{if(!finite(a,4))throw Error('IAS_NICHE_SOURCE_RECT_INVALID');return box([a[0],a[1],a[0]!+a[2]!,a[1]!+a[3]!])}
const same=(a:unknown,b:unknown)=>digest(a)===digest(b)
const inside=(a:NicheBox,b:NicheBox)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3]
const overlaps=(a:NicheBox,b:NicheBox)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const area=(b:NicheBox)=> (b[2]-b[0])*(b[3]-b[1])
const inflate=(b:NicheBox,n:number):NicheBox=>[b[0]-n,b[1]-n,b[2]+n,b[3]+n]
const shiftY=(b:NicheBox,n:number):NicheBox=>[b[0],b[1]-n,b[2],b[3]-n]
const wallBy=(walls:readonly Wall[],id:string)=>{const w=walls.filter(w=>w.id===id);if(w.length!==1)throw Error('IAS_NICHE_SOURCE_WALL_MISSING:'+id);return w[0]!}
function wallShape(w:Wall){
 const horizontal=w.a[1]===w.b[1],along=horizontal?0:1,normal=1-along
 if(horizontal===(w.a[0]===w.b[0])||w.b[along]!<=w.a[along]!||w.finishedFaces[1]-w.finishedFaces[0]!==w.t||!w.faceFinish||w.structuralCore[0]-w.faceFinish[0]!==w.finishedFaces[0]||w.structuralCore[1]+w.faceFinish[1]!==w.finishedFaces[1]||w.a[normal]!==w.b[normal]||w.holes.some(h=>h[0]>=h[1]||h[0]<w.a[along]!||h[1]>w.b[along]!))throw Error('IAS_NICHE_SOURCE_WALL_TOPOLOGY:'+w.id)
 return {horizontal,along,normal}
}
function wallSegments(w:Wall,trim:number):HallObstacle[]{
 const {horizontal,along}=wallShape(w)
 const cuts=[...new Set([w.a[along]!,w.b[along]!,...w.holes.flat()])].sort((a,b)=>a-b)
 return cuts.slice(1).flatMap((end,i)=>{const start=cuts[i]!;if(w.holes.some(([lo,hi])=>start>=lo&&end<=hi))return[]
  return[{id:w.id+'+18trim',boxMm:inflate(horizontal?[start,w.finishedFaces[0],end,w.finishedFaces[1]]:[w.finishedFaces[0],start,w.finishedFaces[1],end],trim)}]})
}
type GeometryCore={
 readonly walls:readonly Wall[]
 readonly obstacles:readonly HallObstacle[] // exact native hall projection or explicit candidate replacement
 readonly trimMm:number
 readonly studyBandsMm:readonly NicheBox[]
 readonly studyObstacles:readonly HallObstacle[] // actual lined Study room-kit use geometry, not unlined HAD furniture
 readonly studyDoor:NativeStudyDoor
 readonly studyHostFaceXMm:number
 readonly cloakHostFaceXMm:number
 readonly cloakBoundsMm:NicheBox
 readonly cloakDoorRoughYMm:NicheXY
 readonly storageBoxMm:NicheBox
 readonly escape:{readonly points:readonly NicheXY[];readonly bodyRadiusMm:number;readonly recordedReserveMm:number;readonly scope:string;readonly recordedPass:boolean}
}
export type NicheGeometry=GeometryCore&{
 readonly schema:'ias-niche-access-basis/1'
 readonly source:{readonly occupiedBindingDigest:string;readonly waterReplanBlob:string;readonly nativeHallGeometryDigest:string;readonly nativeGeometryDigest:string;readonly geometryDigest:string;readonly scope:'native-selected-development'|'explicit-unadopted-joined-wall-comparison'}
 readonly cloak:{readonly westFaceMm:number;readonly eastFaceMm:number;readonly southFaceMm:number;readonly northFaceMm:number;readonly eastDoorRawYMm:NicheXY;readonly hangingBoxMm:NicheBox;readonly actualDoorOperation:null}
 readonly study:{readonly floorBandsMm:readonly NicheBox[];readonly obstacles:readonly HallObstacle[];readonly westCloakFaceMm:number;readonly closedDoorBodyPoseMm:NicheXY;readonly closedLeafFrameRectsMm:readonly NicheBox[]}
 readonly hall:{readonly obstacles:readonly HallObstacle[];readonly routePointsMm:readonly NicheXY[];readonly radiusMm:number;readonly recordedReserveMm:number}
 readonly geometryDigest:string
}
const coreOf=(g:NicheGeometry):GeometryCore=>({
 walls:g.walls,obstacles:g.obstacles,trimMm:g.trimMm,studyBandsMm:g.studyBandsMm,studyObstacles:g.studyObstacles,studyDoor:g.studyDoor,studyHostFaceXMm:g.studyHostFaceXMm,cloakHostFaceXMm:g.cloakHostFaceXMm,cloakBoundsMm:g.cloakBoundsMm,cloakDoorRoughYMm:g.cloakDoorRoughYMm,storageBoxMm:g.storageBoxMm,escape:g.escape})
function geometry(core:GeometryCore,sourceIds:Pick<NicheGeometry['source'],'occupiedBindingDigest'|'waterReplanBlob'|'nativeHallGeometryDigest'>,scope:NicheGeometry['source']['scope'],nativeGeometryDigest?:string):NicheGeometry{
 const geometryDigest=digest(core),[west,south,east,north]=core.cloakBoundsMm,d=core.studyDoor
 const [hx,hy]=pair(d.hinge),[w,t]=pair(d.leaf)
 const closedLeaf=box([hx,hy-t/2,hx+w,hy+t/2])
 const pose=d.bodyKnots.find(k=>k[0]===0)
 if(!pose||!finite(pose,3))throw Error('IAS_NICHE_STUDY_CLOSED_POSE_MISSING')
 return{schema:'ias-niche-access-basis/1',...core,source:{...sourceIds,nativeGeometryDigest:nativeGeometryDigest??geometryDigest,geometryDigest,scope},geometryDigest,
  cloak:{westFaceMm:west,eastFaceMm:east,southFaceMm:south,northFaceMm:north,eastDoorRawYMm:core.cloakDoorRoughYMm,hangingBoxMm:core.storageBoxMm,actualDoorOperation:null},
  study:{floorBandsMm:core.studyBandsMm,obstacles:core.studyObstacles,westCloakFaceMm:core.studyHostFaceXMm,closedDoorBodyPoseMm:pair(pose.slice(1)),closedLeafFrameRectsMm:[closedLeaf,...d.checkedFramePieces.map(xywh)]},
  hall:{obstacles:core.obstacles,routePointsMm:core.escape.points,radiusMm:core.escape.bodyRadiusMm,recordedReserveMm:core.escape.recordedReserveMm}}
}
/** Refuse stale/mutated aliases as well as core geometry before passing this
 * projection to a comparison kernel. This is content identity, not external
 * authentication of a caller-selected source. */
export function verifyLightingNicheGeometry(g:NicheGeometry){
 const ids={occupiedBindingDigest:g.source.occupiedBindingDigest,waterReplanBlob:g.source.waterReplanBlob,nativeHallGeometryDigest:g.source.nativeHallGeometryDigest}
 if(!Object.values(ids).every(v=>typeof v==='string'&&v.length>0)||!['native-selected-development','explicit-unadopted-joined-wall-comparison'].includes(g.source.scope)||
   (g.source.scope==='native-selected-development'&&g.source.nativeGeometryDigest!==g.geometryDigest)||
   !same(g,geometry(coreOf(g),ids,g.source.scope,g.source.nativeGeometryDigest)))throw Error('IAS_NICHE_STALE_GEOMETRY')
 return g
}
const consumers:readonly EditConsumer[]=[
 {id:'ias-niche-ground-plan',kind:'view',dependsOn:ids.flatMap(objectId=>[{objectId,field:'from' as const},{objectId,field:'to' as const}])},
 {id:'ias-retained-study-room-and-lighting',kind:'evidence',dependsOn:[{objectId:roomIds[0],field:'boxes'},{objectId:'GROUND/study-east',field:'to'},{objectId:'GROUND/cloak-west',field:'from'}]},
 {id:'ias-niche-cloak-access',kind:'evidence',dependsOn:[{objectId:roomIds[1],field:'boxes'},{objectId:'GROUND/cloak-south',field:'from'},{objectId:'GROUND/cloak-west',field:'from'},{objectId:'GROUND/cloak-east',field:'from'}]},
 {id:'ias-niche-cloak-door-host',kind:'evidence',dependsOn:[{objectId:'GROUND/cloak-east',field:'from'},{objectId:'GROUND/cloak-door',field:'centreMm'},{objectId:'GROUND/cloak-door',field:'widthMm'}]},
 {id:'ias-unrelated-kitchen',kind:'view',dependsOn:[{objectId:'GROUND/G-KITCHEN',field:'boxes'}]}
]
export function readLightingNicheSource(resolved:CurrentDesignResolution=readCurrentDesignResolution(),study=readStudyLightingSection()){
 const native=readBoundOccupiedServices(resolved),m=native.house.model as unknown as NativeNicheModel
 const hall=readHallAccessGeometry(native,study.basis.source.occupiedBindingDigest)
 if(hall.trimMm!==18)throw Error('IAS_NICHE_TRIM_SOURCE_CHANGED')
 const walls:Wall[]=m.groundWalls.map(w=>({...w,a:pair(w.a),b:pair(w.b),finishedFaces:pair(w.finishedFaces),structuralCore:pair(w.structuralCore),...(w.faceFinish?{faceFinish:pair(w.faceFinish)}:{}),holes:(w.holes??[]).map(pair)}))
 const south=wallBy(walls,'cloak-south'),west=wallBy(walls,'cloak-west'),east=wallBy(walls,'cloak-east'),studyEast=wallBy(walls,'study-east'),north=wallBy(walls,'study-cloak-north')
 for(const w of [south,west,east,studyEast,north,wallBy(walls,nativeDoorId)])wallShape(w)
 if(!same(south.a,west.a)||!same(south.b,east.a)||!same(south.b,studyEast.b)||west.b[1]!==east.b[1]||north.a[1]!==west.b[1]||north.b[1]!==west.b[1]||north.a[0]>west.a[0]||north.b[0]!==east.b[0]||south.holes.length||west.holes.length||studyEast.holes.length||east.holes.length!==1)throw Error('IAS_NICHE_OCCUPIED_JOINED_TOPOLOGY_CHANGED')
 const expectedDoor=(resolved.design.storeys.GROUND.openings.find(o=>o.id==='GROUND/cloak-door'))
 if(!expectedDoor||expectedDoor.hostWallId!=='GROUND/cloak-east'||!same(east.holes[0],[expectedDoor.centreMm-expectedDoor.widthMm/2,expectedDoor.centreMm+expectedDoor.widthMm/2]))throw Error('IAS_NICHE_CLOAK_DOOR_CORRESPONDENCE_MISSING')
 // The occupied L-return/north Study room differs from the nominal rectangle.
 // Only the four exact local joined axes correspond; both source families stay separate.
 for(const id of wallIds){const nominal=resolved.design.storeys.GROUND.partitions.find(w=>w.id==='GROUND/'+id),w=wallBy(walls,id)
  if(!nominal||!same([nominal.from,nominal.to],[w.a,w.b]))throw Error('IAS_NICHE_NOMINAL_OCCUPIED_LOCAL_AXES_DIFFER:'+id)}
 const storageBox=xywh(m.groundFurniture['cloak-hanging'])
 const cloakBounds=box([west.finishedFaces[1],south.finishedFaces[1],east.finishedFaces[0],north.finishedFaces[0]])
 if(!inside(storageBox,cloakBounds))throw Error('IAS_NICHE_NATIVE_STORAGE_OUTSIDE_CLOAK')
 const studyBands=study.basis.room.bands.map(box)
 const studyObstacles=study.basis.room.occupied.map(([id,b])=>({id,boxMm:box(b)}))
 // Verify exact hall projection segment identities before authoring a replacement.
 for(const id of wallIds){const w=wallBy(walls,id),actual=hall.obstacles.filter(o=>o.id===id+'+18trim')
  if(!same(actual,wallSegments(w,hall.trimMm)))throw Error('IAS_NICHE_HALL_WALL_PROJECTION_DIFFERS:'+id)}
 const storageRow=hall.obstacles.filter(o=>o.id==='cloak-hanging')
 if(storageRow.length!==1||!same(storageRow[0]!.boxMm,storageBox))throw Error('IAS_NICHE_HALL_STORAGE_PROJECTION_DIFFERS')
 const core:GeometryCore={walls,obstacles:hall.obstacles,trimMm:hall.trimMm,studyBandsMm:studyBands,studyObstacles,studyDoor:m.studyDoorOperation,
  studyHostFaceXMm:west.finishedFaces[0],cloakHostFaceXMm:west.finishedFaces[1],cloakBoundsMm:cloakBounds,cloakDoorRoughYMm:east.holes[0]!,storageBoxMm:storageBox,
  escape:{points:hall.existing.points,bodyRadiusMm:hall.existing.bodyRadiusMm,recordedReserveMm:hall.existing.recordedReserveMm,scope:hall.existing.scope,recordedPass:hall.existing.recordedPass}}
 const nativeGeometry=geometry(core,{occupiedBindingDigest:hall.source.occupiedBindingDigest,waterReplanBlob:hall.source.waterReplanBlob,nativeHallGeometryDigest:hall.source.geometryDigest},'native-selected-development')
 return{schema:'ias-lighting-niche-source/1' as const,sourceGeometryDigest:nativeGeometry.geometryDigest,nominal:resolved.design,native:nativeGeometry}
}
export type NicheSource=ReturnType<typeof readLightingNicheSource>
export type NicheSourceEdit={readonly schema:'ias-lighting-niche-source-edit/1';readonly sourceGeometryDigest:string;/** Positive means SOUTH (decreasing Y), independently for wall and storage. */readonly cloakSouthShiftMm:number;readonly storageSouthShiftMm:number}
export function compareLightingNicheSource(basis:NicheSource,edit:NicheSourceEdit) {
 const native=verifyLightingNicheGeometry(basis.native)
 if(edit.schema!=='ias-lighting-niche-source-edit/1'||Object.keys(edit).length!==4||edit.sourceGeometryDigest!==basis.sourceGeometryDigest||basis.sourceGeometryDigest!==native.source.geometryDigest||digest(coreOf(native))!==native.geometryDigest||!same(basis.nominal,readGeorgianDesignSnapshot())||![edit.cloakSouthShiftMm,edit.storageSouthShiftMm].every(v=>Number.isFinite(v)&&v>=0))throw Error('IAS_NICHE_STALE_OR_INVALID_EDIT')
 const d=edit.cloakSouthShiftMm,s=edit.storageSouthShiftMm,oldSouth=wallBy(native.walls,'cloak-south'),y=oldSouth.a[1],newY=y-d
 const session=beginDesignEdit(basis.nominal,'ias-niche-private-candidate','SPECIMEN-IAS-NICHE-NOMINAL-COMPARISON')
 const tx={schema:'current-design-edit/1',units:'mm',base:editBase(session),operations:[{kind:'move-joined-wall',level:'GROUND',wallId:'GROUND/cloak-south',coordinateMm:newY,incidentWallIds:['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],adjacentRoomIds:roomIds,basisDesignJson:JSON.stringify(session.design)}]}
 const actual=applyJoinedWallDesignEdit(session,tx,consumers)
 if(actual.status!=='applied')throw Error('IAS_NICHE_NOMINAL_EDIT_REJECTED:'+actual.diagnostic.code+':'+actual.diagnostic.message)
 const next=actual.state.design,nominalResolution=resolveCurrentDesign(next)
 if(nominalResolution.disciplineBindings.length!==0||next.source.state!=='candidate'||next.source.kind!=='contrast-specimen')throw Error('IAS_NICHE_EDIT_CANNOT_CARRY_OCCUPIED_AUTHORITY')
 const nominalOld= session.design.storeys.GROUND, nominalNew=next.storeys.GROUND
 const affected=new Set<string>(ids)
 const unchangedNominal=nominalOld.partitions.filter(w=>!affected.has(w.id))
 if(!same(unchangedNominal,nominalNew.partitions.filter(w=>!affected.has(w.id)))||!same(nominalOld.openings,nominalNew.openings)||!same(session.design.storeys.FIRST,next.storeys.FIRST)||!same(nominalOld.rooms.filter(r=>!roomIds.some(id=>r.id===id)),nominalNew.rooms.filter(r=>!roomIds.some(id=>r.id===id))))throw Error('IAS_NICHE_NOMINAL_UNRELATED_GEOMETRY_CHANGED')
 const oldRooms=nominalOld.rooms.filter(r=>roomIds.some(id=>r.id===id)),newRooms=nominalNew.rooms.filter(r=>roomIds.some(id=>r.id===id))
 const grossBoxes=(r:typeof oldRooms)=>r.flatMap(r=>r.boxes.map(b=>box([b.x,b.y,b.x+b.width,b.y+b.depth])))
 const oldGross=grossBoxes(oldRooms),newGross=grossBoxes(newRooms)
 const grossUnion=(a:readonly NicheBox[])=>{
  if(a.some((v,i)=>a.some((q,j)=>i!==j&&overlaps(v,q))))throw Error('IAS_NICHE_NOMINAL_ROOM_OVERLAP')
  const hull=box([Math.min(...a.map(b=>b[0])),Math.min(...a.map(b=>b[1])),Math.max(...a.map(b=>b[2])),Math.max(...a.map(b=>b[3]))])
  if(a.reduce((n,b)=>n+area(b),0)!==area(hull))throw Error('IAS_NICHE_NOMINAL_ROOM_UNION_GAP')
  return hull
 }
 const union=grossUnion(oldGross)
 if(!same(union,grossUnion(newGross)))throw Error('IAS_NICHE_NOMINAL_ROOM_UNION_CHANGED')
 // Undo/redo actual editor, not a standalone coordinate adjustment.
 let editorHistory:null|{undoRestored:boolean;redoRestored:boolean}=null
 if(d!==0){
  const undo=replayDesignEdit(actual.state,editBase(actual.state),'undo',consumers)
  if(undo.status!=='applied'||!same(undo.state.design,session.design))throw Error('IAS_NICHE_EDITOR_UNDO_DIVERGED')
  const redo=replayDesignEdit(undo.state,editBase(undo.state),'redo',consumers)
  if(redo.status!=='applied'||!same(redo.state.design,next))throw Error('IAS_NICHE_EDITOR_REDO_DIVERGED')
  editorHistory={undoRestored:true,redoRestored:true}
 }
 // Replay only the locally corresponding joined axes into a separate occupied
 // comparison. Normal translation changes that wall's core/finish coordinates
 // by the same editor-derived delta; endpoint-only edits preserve finish planes.
 const editedWalls=native.walls.map(w=>{
  if(!affected.has('GROUND/'+w.id))return w
  const old=nominalOld.partitions.find(p=>p.id==='GROUND/'+w.id)!,edited=nominalNew.partitions.find(p=>p.id==='GROUND/'+w.id)!
  if(!old||!edited||!same([w.a,w.b],[old.from,old.to]))throw Error('IAS_NICHE_OCCUPIED_CORRESPONDENCE_CHANGED')
  const {normal}=wallShape(w),n=edited.from[normal]!-old.from[normal]!
  const moved:Wall={...w,a:pair(edited.from),b:pair(edited.to),structuralCore:[w.structuralCore[0]+n,w.structuralCore[1]+n],finishedFaces:[w.finishedFaces[0]+n,w.finishedFaces[1]+n]}
  wallShape(moved);return moved
 })
 const actualSouth=wallBy(editedWalls,'cloak-south')
 if(actualSouth.a[1]!==newY||!same(native.walls.filter(w=>!affected.has('GROUND/'+w.id)),editedWalls.filter(w=>!affected.has('GROUND/'+w.id))))throw Error('IAS_NICHE_OCCUPIED_UNRELATED_GEOMETRY_CHANGED')
 const oldFace=oldSouth.finishedFaces[0],newFace=actualSouth.finishedFaces[0],extendedEast=wallBy(native.walls,'study-east').finishedFaces[0],retractedEast=native.studyHostFaceXMm
 // Exactly two actual finished Study bands meet this local boundary. Do not
 // regenerate the remote Study north end from the smaller nominal rectangle.
 const lower=native.studyBandsMm.filter(b=>b[3]===oldFace&&b[2]===extendedEast)
 const upper=native.studyBandsMm.filter(b=>b[1]===oldFace&&b[2]===retractedEast)
 if(lower.length!==1||upper.length!==1||lower[0]![0]!==upper[0]![0]||newFace<=lower[0]![1]||newFace>upper[0]![3])throw Error('IAS_NICHE_OCCUPIED_STUDY_LOCAL_BANDS_UNSUPPORTED')
 const studyBands=native.studyBandsMm.map(b=>b===lower[0]?box([b[0],b[1],b[2],newFace]):b===upper[0]?box([b[0],newFace,b[2],b[3]]):b)
 if(studyBands.some((b,i)=>studyBands.some((q,j)=>i!==j&&overlaps(b,q))))throw Error('IAS_NICHE_OCCUPIED_STUDY_BAND_OVERLAP')
 const newCloak=box([native.cloakBoundsMm[0],actualSouth.finishedFaces[1],native.cloakBoundsMm[2],native.cloakBoundsMm[3]])
 if(studyBands.some(b=>overlaps(b,newCloak)))throw Error('IAS_NICHE_OCCUPIED_ROOM_OVERLAP')
 const storage=shiftY(native.storageBoxMm,s)
 // Replace every exact source solid segment, not a moved bounding box which
 // silently fills the extant cloak-door opening. No edited native read.
 const candidateObstacles:HallObstacle[]=[]
 const replaced=new Set<string>()
 for(const o of native.obstacles){
  const id=wallIds.find(id=>o.id===id+'+18trim')
  if(id){if(!replaced.has(id)){candidateObstacles.push(...wallSegments(wallBy(editedWalls,id),native.trimMm));replaced.add(id)}}
  else candidateObstacles.push(o.id==='cloak-hanging'?{id:o.id,boxMm:storage}:o)
 }
 if(replaced.size!==wallIds.length)throw Error('IAS_NICHE_CANDIDATE_WALL_PROJECTION_INCOMPLETE')
 const candidateCore:GeometryCore={...coreOf(native),walls:editedWalls,obstacles:candidateObstacles,studyBandsMm:studyBands,cloakBoundsMm:newCloak,storageBoxMm:storage}
 const candidate=geometry(candidateCore,{occupiedBindingDigest:native.source.occupiedBindingDigest,waterReplanBlob:native.source.waterReplanBlob,nativeHallGeometryDigest:native.source.nativeHallGeometryDigest},'explicit-unadopted-joined-wall-comparison',native.geometryDigest)
 const studyAreaDeltaMm2=studyBands.reduce((n,b)=>n+area(b),0)-native.studyBandsMm.reduce((n,b)=>n+area(b),0),cloakAreaDeltaMm2=area(newCloak)-area(native.cloakBoundsMm)
 if(studyAreaDeltaMm2!==(retractedEast-extendedEast)*d||cloakAreaDeltaMm2!==(newCloak[2]-newCloak[0])*d)throw Error('IAS_NICHE_OCCUPIED_AREA_LEDGER_DIVERGED')
 const storageContained=inside(storage,newCloak)
 const coveredArea=(b:NicheBox,bands:readonly NicheBox[])=>bands.reduce((n,q)=>n+Math.max(0,Math.min(b[2],q[2])-Math.max(b[0],q[0]))*Math.max(0,Math.min(b[3],q[3])-Math.max(b[1],q[1])),0)
 const studyFurnitureStruck=native.studyObstacles.flatMap(o=>{const before=coveredArea(o.boxMm,native.studyBandsMm),after=coveredArea(o.boxMm,studyBands);return after<before?[{id:o.id,oldCoveredAreaMm2:before,newCoveredAreaMm2:after}]:[]})
 return{schema:'ias-lighting-niche-source-comparison/1' as const,native,candidate,edit,identity:digest({source:native.source,edit,candidate:candidate.geometryDigest,nominal:next}),
  nominal:{document:next,oldDocumentDigest:digest(session.design),newDocumentDigest:digest(next),sourceOccupiedAuthorityWithdrawn:true,sourceState:next.source.state,actualEditorEffects:actual.effects,history:editorHistory,grossCombinedRoomUnionMm:union,allUnrelatedPartitionsOpeningsRoomsAndFirstUnchanged:true},
  occupied:{localWallIds:[...wallIds],studySouthCloakFaceBeforeAfterMm:[oldFace,newFace],cloakSouthFaceBeforeAfterMm:[native.cloakBoundsMm[1],newCloak[1]],studyAreaDeltaMm2,cloakAreaDeltaMm2,combinedUsableFloorAreaDeltaMm2:studyAreaDeltaMm2+cloakAreaDeltaMm2,areaScope:'Nominal gross union conserved; actual usable area reflects retained finite wall finish and changed incident wall lengths.',storageContained,studyFurnitureStruck,retainedOpeningAndProtectedRouteUnchanged:same(candidate.cloakDoorRoughYMm,native.cloakDoorRoughYMm)&&same(candidate.escape,native.escape)&&same(candidate.studyDoor,native.studyDoor),priorGeometryFindings:d||s?'WITHDRAWN_FOR_EDIT' as const:'UNEDITED_COMPARISON' as const},
  holds:['The native editor produced nominal candidate geometry only; this local occupied projection is a separately scoped explicit sensitivity, not a new selected HAD document, fitted room-kit or structural result.','Cloak east aperture is an actual rough opening only: fitted door, swing, classified closure, frame, lining and actual operation are unavailable. No physical or protected-route qualification.','Changing the partition and storage positions withdraws prior applicability; rerun room lighting, full-route, support, tool and door access checks against the candidate geometry.'],physicalAcceptance:false,sourceAdopted:false}
}
