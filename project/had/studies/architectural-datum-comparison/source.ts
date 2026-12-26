import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint } from '../../../../compiler/core/identity.js'
import { admitDesignSnapshot } from '../../../../compiler/reference-house/current-design/snapshot.js'
import { prepareCurrentDesignCompile } from '../../../../compiler/reference-house/current-design/compile.js'
import { exteriorApertures } from '../../../../compiler/reference-house/georgian/exterior-isometrics.js'
import { layoutRevision, entryVoid } from '../../../../compiler/reference-house/georgian/layout-revision.js'
import { layoutFamilySource } from '../../../../compiler/reference-house/georgian/layout-family.js'
import { ringRoofHeightAtDistance } from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
import { createNorthCorridorCandidate } from '../north-corridor/source.js'

type Interval = readonly [number,number]
type XY = readonly [number,number]
type RawOpening = {id:string,wall:string,centre:number,width:number,kind:string,sill?:number,head:number,spring?:number,leaves?:number}
type GroundWall = {id:string,a:XY,b:XY,finishedFaces:Interval,holes:Interval[]}
type Pavilion = { pavilion:{body:[number,number,number,number],wallReservation:number,divider:number,storeBayWidth:number,workDepth:number},walkway:{centres:XY[],outerWidth:number,clearWidth:number,siteGradeZ:null,actualRoofReceiver:null}}
type Occupied = { openings:{GROUND:RawOpening[]},insulatedPortal:{rawCrown:number,rawSpring:number,rawSpan:number,finishedWidthAtVerticalJambs:number,finishedAxial:number,courtFaces:Interval,gardenFaces:Interval,finishedCrown:number}, shell:number,court:[number,number,number,number],envelope:number,groundWalls:GroundWall[],archOpeningRegister:{GROUND:RawOpening[],FIRST:RawOpening[]},loggia:{clear:[number,number,number,number]},stair:[number,number,number,number],void:[number,number,number,number],sections:{firstFFL:number}}
const read = <T>(p:string):T => JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
export const datum = { ground:0, groundCeiling:3100, first:3575, upperCeiling:6325 } as const
export const predecessor = { drawing:'3236f40e5bc21f732995332608f134944a61490c', print:'a5e4d52b319d1375a3a33261cd352ff1a0c2e8f6', base:'77a457e52ed91498c00b811cfe4cc292676625b9' }
export const familyId = 'SPECIMEN-ARCHITECTURAL-DATUM-3575'
export type Aperture = {id:string,host:string,level:'GROUND'|'FIRST',u:number,width:number,kind:string,sill:number,head:number,spring?:number,leaves:number}
export type Wall = {id:string,axis:'x'|'y',lo:number,hi:number,band:Interval,holes:Interval[]}
export function candidate(levels:{ground:number,groundCeiling:number,first:number,upperCeiling:number}=datum) {
 const selected = createNorthCorridorCandidate()
 const occupied = read<{model:Occupied}>('../water-replan.json').model
 const pavilion = read<Pavilion>('../detached-pavilion-case.json')
 if (levels.ground!==0 || levels.groundCeiling!==3100 || levels.upperCeiling-levels.first!==2750 || levels.first<=levels.groundCeiling) throw Error('Invalid owner brief')
 if (occupied.sections.firstFFL!==layoutRevision.levels.first || occupied.shell!==selected.envelope.widthMm ||
     occupied.court.join()!==[selected.envelope.court.x,selected.envelope.court.y,selected.envelope.court.width,selected.envelope.court.depth].join()) throw Error('Source datum or envelope divergence')
 const nominal = exteriorApertures()
 const upper = nominal.filter(a=>a.level==='FIRST')
 if (upper.length!==25 || upper.some(a=>a.kind!=='window'||a.head!==6300)) throw Error('Review changed native window register')
 for(const a of upper){
   const b=selected.storeys.FIRST.openings.find(o=>o.id==='FIRST/'+a.sourceId)
   if(!b || b.centreMm!==a.u || b.widthMm!==a.width || b.hostWallId!=='FIRST/'+a.host)throw Error('Upper plan/aperture mismatch '+a.id)
 }
 const margin = Math.min(...upper.map(a=>levels.upperCeiling-a.head))
 if(margin<=0) throw Error('Nonpositive fixed raw opening head margin')
 const ground: Aperture[] = occupied.archOpeningRegister.GROUND.map(a=>({id:'GROUND-'+a.id,host:a.wall,level:'GROUND',u:a.centre,width:a.width,kind:a.kind,
   sill:a.sill??0,head:a.head,spring:a.spring,leaves:a.leaves??1}))
 for(const a of occupied.openings.GROUND.filter(a=>a.kind==='open-loggia')) ground.push({id:'GROUND-'+a.id,host:a.wall,level:'GROUND',u:a.centre,width:a.width,kind:a.kind,sill:0,head:occupied.insulatedPortal.rawCrown,spring:occupied.insulatedPortal.rawSpring,leaves:0})
 if (ground.filter(a=>a.kind==='open-loggia').length!==2) throw Error('Missing open loggia portals')
 const walkwayBands=read<{access:{walkway:{outerBands:number[][],clearBands:number[][],pathLength:number}}}>('../detached-pavilion-result.json').access.walkway
 const reserve = levels.first-levels.groundCeiling
 const snapshot=admitDesignSnapshot({...selected,source:{kind:'contrast-specimen',id:familyId,state:'candidate'},
  assemblies:selected.assemblies.map(a=>a.role==='intermediate-floor'?{...a,depthMm:reserve}:a),
  storeys:{...selected.storeys,FIRST:{...selected.storeys.FIRST,elevationMm:levels.first}}})
 const compiled=prepareCurrentDesignCompile(snapshot).plans({scaleDenominator:100})
 if(compiled.status!=='CANDIDATE_NOMINAL_PLAN_ONLY') throw Error('Do not admit architectural candidate as technical')
 const roof={shell:layoutRevision.shell,courtInset:layoutRevision.court.x,ridgeInset:layoutRevision.roof.ridgeInset,
  overhang:layoutRevision.roof.overhang,eaves:layoutRevision.roof.eaves,pitchDeg:layoutRevision.roof.upperPitchDeg,buildDepth:layoutFamilySource.roofBuildZone}
 const roofComparisons=[0,-100,-200,-225].map(delta=>{
  const r={...roof,eaves:roof.eaves+delta}
  const underside=(d:number)=>ringRoofHeightAtDistance(r,d)-r.buildDepth
  return {delta,roof:r,ridge:ringRoofHeightAtDistance(r,r.ridgeInset),wallLineClear:underside(0)-levels.upperCeiling,
    roomFaceClear:underside(layoutRevision.envelope)-levels.upperCeiling,
    rawHeadToRoof:underside(0)-Math.max(...upper.map(a=>a.head)),
    nominalHeadZoneMargin:underside(0)-(6300+200)}
 })
 const actualUpper=occupied.archOpeningRegister.FIRST.map(a=>({...a,sill:layoutRevision.levels.first+(a.sill??0),head:layoutRevision.levels.first+a.head}))
 const occupiedUpperDifferences=upper.flatMap(a=>{
  const b=actualUpper.find(o=>'FIRST-'+o.id===a.id)
  if(!b)throw Error('Occupied upper opening identity not found: '+a.id)
  return a.u!==b.centre||a.width!==b.width||a.sill!==b.sill||a.head!==b.head?[{id:a.id,nominal:[a.u,a.width,a.sill,a.head],occupied:[b.centre,b.width,b.sill,b.head]}]:[]
 })
 const groundWalls:Wall[]=occupied.groundWalls.map(w=>{
  const axis=w.a[1]===w.b[1]?'x':'y',i=axis==='x'?0:1
  return {id:w.id,axis,lo:Math.min(w.a[i],w.b[i]),hi:Math.max(w.a[i],w.b[i]),band:w.finishedFaces,holes:w.holes??[]}
 })
 const upperWalls:Wall[]=snapshot.storeys.FIRST.partitions.map(w=>{
  const axis=w.from[1]===w.to[1]?'x':'y',i=axis==='x'?0:1,j=1-i,at=w.from[j],t=layoutRevision.partition/2
  return {id:w.id,axis,lo:Math.min(w.from[i],w.to[i]),hi:Math.max(w.from[i],w.to[i]),band:[at-t,at+t],holes:snapshot.storeys.FIRST.openings.filter(a=>a.hostWallId===w.id).map(a=>[a.centreMm-a.widthMm/2,a.centreMm+a.widthMm/2])}
 })
 const data={id:familyId,predecessor,levels,reserve,margin,roof,roofComparisons,apertures:[...ground,...upper] as Aperture[],occupiedUpperDifferences,
   groundWalls,upperWalls,groundEnvelope:occupied.envelope,upperEnvelope:layoutRevision.envelope,
   envelope:snapshot.envelope,loggia:occupied.loggia.clear,portal:occupied.insulatedPortal,stair:occupied.stair,void:entryVoid,occupiedVoid:occupied.void,pavilion,walkwayBands,
   reservations:['Undifferentiated intermediate-floor depth; not a selected assembly','Flat upper finished ceiling plane only: closure, fire/acoustic and MAT trunk unqualified','Stair aperture and entrance void coordination; no stair, guard or bearing adopted','Occupied ground bands/arches retained; upper nominal corridor aperture register distinct','Former internal plant territories reserved for indoor service entry/isolation/renewal; not plant installation','Detached pavilion plan and independent pedestrian-only covered route reserved; heights, canopy, site, access and services unresolved','Roof geometry comparison only, no occupied deck or loft']}
 return {data,compiled,snapshot,digest:sha256SemanticFingerprint(data)}
}
