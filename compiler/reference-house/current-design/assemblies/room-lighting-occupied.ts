import {readStudyLightingSection} from '../../../../project/ias/studies/study-lighting-occupied-section.js'
import {sha256SemanticFingerprint} from '../../../core/identity.js'
import {readBoundOccupiedServices} from '../occupied-services.js'
import type {CurrentDesignResolution} from '../resolve.js'
import type {StoreyObjectId} from '../snapshot.js'
import {admitRoomLightingCase,deriveRoomLightingGeometry,type RoomLightingGeometry} from './room-lighting.js'
type XY=readonly[number,number]
type Rect=readonly[number,number,number,number]
type Wall={id:string;a:XY;b:XY;finishedFaces:readonly[number,number];holes?:readonly(readonly[number,number])[]}
type Aperture={id:string;wall:string;kind:string;centre:number;width:number;sill?:number;spring?:number;head?:number;serviceHead?:{bandBottom:number;lowerGlazedFieldBeforeGlassEdgeDeductionsM2:number};selectedPurge?:{minimumUnobstructedGlassM2:number}}
type Model={shell:number;envelope:number;groundWalls:Wall[];groundFurniture:Record<string,Rect>;archOpeningRegister:{GROUND:Aperture[]};rooms:{kitchenDining:{bounds:Rect}};protectedRoute:{doors:{id:string;host:string;rough:readonly[number,number];axis:number}[]}}
const scope=(local:string):StoreyObjectId=>('GROUND/'+local) as StoreyObjectId
const toBox=([x,y,w,h]:Rect):Rect=>[x,y,x+w,y+h]
const intersects=(a:Rect,b:Rect)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const validBox=(v:unknown):v is Rect=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)&&v[0]<v[2]&&v[1]<v[3]

/** Read the occupied compositor through its existing exact binding, not a nominal-plan projection. */
export function readOccupiedLightingGeometry(resolved:CurrentDesignResolution,studySource=readStudyLightingSection()){
  const {house,binding}=readBoundOccupiedServices(resolved)
  const model=house.model as unknown as Model
  const wall=(id:string)=>{const w=model.groundWalls.find(w=>w.id===id);if(!w||!Array.isArray(w.finishedFaces)||w.finishedFaces.length!==2||!w.finishedFaces.every(Number.isFinite))throw new Error('IAS_ROOM_LIGHTING_OCCUPIED_WALL_MISSING:'+id);return w}
  const outer=model.envelope,north=wall('study-L-north')
  const studyBasis=studySource.basis
  if(studyBasis.source.occupiedBindingDigest!==binding.digest)throw new Error('IAS_ROOM_LIGHTING_OCCUPIED_STUDY_BASIS_MISMATCH')
  const studyBands=studyBasis.room.bands as readonly Rect[]
  if(!studyBands.every(validBox))throw new Error('IAS_ROOM_LIGHTING_OCCUPIED_STUDY_BANDS_INVALID')
  const kitchenBands=[toBox(model.rooms.kitchenDining.bounds)]
  const outerHosts=([
    ['outer-south',[0,0],[model.shell,0]],['outer-east',[model.shell,0],[model.shell,model.shell]],['outer-north',[model.shell,model.shell],[0,model.shell]],['outer-west',[0,model.shell],[0,0]]
  ] as const).map(([local,from,to])=>({hostId:scope(local),host:{from,to,reference:'right-face' as const,assemblyId:'assembly/RH-ADE-ENVELOPE' as const},requiredInsetMm:outer}))
  const interiorHosts=model.groundWalls.filter(w=>['study-east','cloak-west','cloak-south','study-cloak-north','study-L-return','study-L-north','rear-east','loggia-east-weather'].includes(w.id)).map(w=>{
    const normal=w.a[0]===w.b[0]?0:1
    if((w.a[0]===w.b[0])===(w.a[1]===w.b[1])||!Array.isArray(w.finishedFaces)||!w.finishedFaces.every(Number.isFinite))throw new Error('IAS_ROOM_LIGHTING_OCCUPIED_HOST_UNSUPPORTED:'+w.id)
    return{hostId:scope(w.id),host:{from:w.a,to:w.b,reference:'centreline' as const,assemblyId:'assembly/RH-PART-DRY-01' as const},requiredInsetMm:Math.max(...w.finishedFaces.map(f=>Math.abs(f-w.a[normal])))}
  })
  const hosts=[...outerHosts,...interiorHosts]
  const openings:RoomLightingGeometry['openings'][number][]=model.archOpeningRegister.GROUND.filter(o=>o.kind==='window'&&hosts.some(h=>h.hostId===scope(o.wall))).map(o=>({id:scope(o.id),hostWallId:scope(o.wall),kind:'window',centreMm:o.centre,widthMm:o.width,
    ...(o.sill===undefined?{}:{sillMm:o.sill,springMm:o.spring,headMm:o.head}),
    ...(o.serviceHead?{opaqueHeadBottomMm:o.serviceHead.bandBottom,lowerGlazedFieldBeforeEdgeDeductionsM2:o.serviceHead.lowerGlazedFieldBeforeGlassEdgeDeductionsM2}:{}),
    ...(o.selectedPurge?{operableConfigurationMinimumUnobstructedGlassM2:o.selectedPurge.minimumUnobstructedGlassM2}:{})}))
  const door=model.protectedRoute.doors.find(o=>o.id==='STUDY')
  if(!door||door.host!==north.id||door.rough[0]!==north.holes?.[0]?.[0]||door.rough[1]!==north.holes?.[0]?.[1])throw new Error('IAS_ROOM_LIGHTING_OCCUPIED_DOOR_MISMATCH')
  openings.push({id:scope('study-door'),hostWallId:scope(north.id),kind:'door',centreMm:(door.rough[0]+door.rough[1])/2,widthMm:door.rough[1]-door.rough[0],operation:{leaves:1,swing:'right',hinge:'low'}})
  // Rear-east holes are open arches, not invented swinging doors.
  for(const [i,h]of (wall('rear-east').holes??[]).entries())openings.push({id:scope('rear-east-passage-'+i),hostWallId:scope('rear-east'),kind:'passage',centreMm:(h[0]+h[1])/2,widthMm:h[1]-h[0]})
  const roomGeometry=(roomId:StoreyObjectId,boxes:Rect[]):RoomLightingGeometry=>({roomId,domain:'occupied-room-bands',boxes,clearHeightMm:null,hosts,openings})
  const studyHosts=hosts.map(h=>{
    const axis=h.host.from[0]===h.host.to[0]?0:1,fixed=h.host.from[axis]
    // Permit only actual finite local Study finish offsets from the source room bands. Access still checks the room union.
    const faceIds:Record<string,readonly string[]>={'GROUND/outer-west':['west','sw-west-pilaster'],'GROUND/outer-south':['south','sw-south-pilaster']}
    const faceInsets=studyBasis.room.walls.filter(w=>(faceIds[h.hostId]??[]).includes(w.id)&&w.axis===(axis===0?'y':'x')).map(w=>Math.abs(w.fixedMm-fixed)).filter(v=>v>=h.requiredInsetMm)
    return {...h,additionalFaceInsetsMm:[...new Set(faceInsets)]}
  })
  const rooms:RoomLightingGeometry[]=[{...roomGeometry(scope('G-STUDY'),[...studyBands]),hosts:studyHosts,clearHeightMm:studyBasis.room.ceilingZMm},roomGeometry(scope('G-KITCHEN'),kitchenBands)]
  const obstructions=rooms.map(r=>({roomId:r.roomId,obstructions:r.roomId===scope('G-STUDY')?studyBasis.room.occupied.map(([id,boxMm])=>({id,boxMm:boxMm as Rect})):Object.entries(model.groundFurniture).map(([id,b])=>({id,boxMm:toBox(b)})).filter(o=>validBox(o.boxMm)&&r.boxes.some(b=>intersects(b,o.boxMm)))}))
  return{schema:'ias-occupied-room-lighting-geometry/1' as const,source:{occupiedBindingId:binding.id,bindingDigest:binding.digest,identities:binding.identities,studyBasis:studyBasis.source,geometryDigest:sha256SemanticFingerprint({rooms,obstructions})},rooms,obstructions}
}
type OccupiedBasis=ReturnType<typeof readOccupiedLightingGeometry>
export type OccupiedLightingVariant={readonly schema:'ias-occupied-room-lighting-edit/1';readonly sourceGeometryDigest:string;readonly edits:readonly (
  {readonly kind:'resize-opening'|'move-opening';readonly openingId:StoreyObjectId;readonly valueMm:number} |
  {readonly kind:'replace-room-bands';readonly roomId:StoreyObjectId;readonly boxes:readonly Rect[]}
)[]}
/** Edits only candidate comparison geometry. No adopted walls/receipts are rewritten. */
export function applyOccupiedLightingVariant(basis:OccupiedBasis,input:OccupiedLightingVariant){
  if(!input||typeof input!=='object'||Object.keys(input).length!==3||input.schema!=='ias-occupied-room-lighting-edit/1'||input.sourceGeometryDigest!==basis.source.geometryDigest||!Array.isArray(input.edits)||!input.edits.length)throw new Error('IAS_OCCUPIED_LIGHTING_STALE_OR_INVALID_EDIT')
  let rooms:RoomLightingGeometry[]=structuredClone(basis.rooms)
  for(const edit of input.edits){
    if(edit.kind==='replace-room-bands'){
      if(Object.keys(edit).length!==3||!rooms.some(r=>r.roomId===edit.roomId)||!Array.isArray(edit.boxes)||!edit.boxes.length||!edit.boxes.every(validBox))throw new Error('IAS_OCCUPIED_LIGHTING_ROOM_EDIT_INVALID')
      rooms=rooms.map(r=>r.roomId===edit.roomId?{...r,boxes:structuredClone(edit.boxes)}:r)
      continue
    }
    if(Object.keys(edit).length!==3||!['resize-opening','move-opening'].includes(edit.kind)||!Number.isFinite(edit.valueMm)||(edit.kind==='resize-opening'&&edit.valueMm<=0)||!rooms.some(r=>r.openings.some(o=>o.id===edit.openingId)))throw new Error('IAS_OCCUPIED_LIGHTING_OPENING_EDIT_INVALID')
    rooms=rooms.map(r=>({...r,openings:r.openings.map(o=>{
      if(o.id!==edit.openingId)return o
      // Deliberately discard stale actual glazing, leaf/hardware detail on altered aperture. Plan screen only.
      const {id,hostWallId,kind}=o,centreMm=edit.kind==='move-opening'?edit.valueMm:o.centreMm,widthMm=edit.kind==='resize-opening'?edit.valueMm:o.widthMm
      const host=r.hosts.find(h=>h.hostId===hostWallId)
      if(!host)throw new Error('IAS_OCCUPIED_LIGHTING_MISSING_HOST')
      const axis=host.host.from[0]===host.host.to[0]?1:0
      if(centreMm-widthMm/2<=Math.min(host.host.from[axis],host.host.to[axis])||centreMm+widthMm/2>=Math.max(host.host.from[axis],host.host.to[axis]))throw new Error('IAS_OCCUPIED_LIGHTING_APERTURE_OUTSIDE_HOST')
      return kind==='door'?{id,hostWallId,kind,centreMm,widthMm,operation:o.operation}:{id,hostWallId,kind,centreMm,widthMm}
    })}))
  }
  for(const r of rooms)for(const [i,a]of r.openings.entries())for(const b of r.openings.slice(i+1))if(a.hostWallId===b.hostWallId&&a.centreMm-a.widthMm/2<b.centreMm+b.widthMm/2&&b.centreMm-b.widthMm/2<a.centreMm+a.widthMm/2)throw new Error('IAS_OCCUPIED_LIGHTING_APERTURES_OVERLAP')
  return rooms
}
export function compileOccupiedRoomLighting(resolved:CurrentDesignResolution,input:unknown,variant?:OccupiedLightingVariant,studySource?:ReturnType<typeof readStudyLightingSection>){
  if(!resolved.disciplineBindings.some(b=>b.id==='had-occupied-services'))return{schema:'ias-occupied-room-lighting/1' as const,status:'unavailable' as const,rooms:[],reason:'Selected occupied binding withdrawn: changed nominal plan is not this occupied geometry.'}
  return compileOccupiedLightingGeometry(readOccupiedLightingGeometry(resolved,studySource),input,variant)
}
/** Explicit bound-geometry comparison; callers may replay multiple edits without rerunning the expensive source compiler. */
export function compileOccupiedLightingGeometry(basis:OccupiedBasis,input:unknown,variant?:OccupiedLightingVariant){
  const candidate=admitRoomLightingCase(input)
  const geometry=variant?applyOccupiedLightingVariant(basis,variant):basis.rooms
  const compile=(rooms:readonly RoomLightingGeometry[])=>candidate.rooms.map(r=>{
    const g=rooms.find(x=>x.roomId===r.roomId)
    if(!g)return{roomId:r.roomId,status:'unavailable' as const,code:'OCCUPIED_ROOM_MISSING',dependencyDigest:null}
    const native=basis.obstructions.find(x=>x.roomId===r.roomId)?.obstructions
    if(!native||r.obstructions.length)throw new Error('IAS_OCCUPIED_LIGHTING_REQUIRES_NATIVE_FURNITURE: trial geometry may not replace bound furniture')
    return deriveRoomLightingGeometry(g,{...r,obstructions:native})
  })
  const rooms=compile(geometry)
  const changed=variant?compile(basis.rooms).map(p=>{const n=rooms.find(r=>r.roomId===p.roomId);return{roomId:p.roomId,previousDigest:p.dependencyDigest,currentDigest:n?.dependencyDigest??null,state:p.dependencyDigest&&p.dependencyDigest===n?.dependencyDigest?'unchanged-comparison-inputs' as const:'withdrawn-for-changed-or-unavailable-inputs' as const}}):[]
  return{schema:'ias-occupied-room-lighting/1' as const,status:'comparison' as const,scope:'Exact occupied-development source; candidate lighting and any edited geometry not adopted. No fitted clearance, photometry, electrical or physical release acceptance.',source:{...basis.source,caseDigest:sha256SemanticFingerprint(candidate),variant:variant??null,currentGeometryDigest:sha256SemanticFingerprint(geometry)},rooms,geometry,changed,
    occupiedPhysicalEvidence:{state:'withheld' as const,reason:variant?'Geometry edited; fixed service and glazing/hardware correspondence not transferable.':'Existing rejected Study whole-feed replacement remains held; no installed/physical acceptance.'}}
}
