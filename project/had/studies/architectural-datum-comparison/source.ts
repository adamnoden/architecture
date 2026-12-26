import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint, stableJsonStringify } from '../../../../compiler/core/identity.js'
import { admitDesignSnapshot } from '../../../../compiler/reference-house/current-design/snapshot.js'
import { prepareCurrentDesignCompile } from '../../../../compiler/reference-house/current-design/compile.js'
import { exteriorApertures } from '../../../../compiler/reference-house/georgian/exterior-isometrics.js'
import { layoutRevision, entryVoid } from '../../../../compiler/reference-house/georgian/layout-revision.js'
import { layoutFamilySource } from '../../../../compiler/reference-house/georgian/layout-family.js'
import { ringRoofHeightAtDistance } from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
import { createNorthCorridorCandidate } from '../north-corridor/source.js'
import { producerManifest, byteDigest } from './provenance.js'
import { developSection } from './section-development.js'
import { readBoundOccupiedServices } from "../../../../compiler/reference-house/current-design/occupied-services.js"
import { readCurrentDesignResolution } from "../../../../compiler/reference-house/current-design/resolve.js"

type Interval = readonly [number,number]
type XY = readonly [number,number]
type RawOpening = {id:string,wall:string,centre:number,width:number,kind:string,sill?:number,head:number,spring?:number,leaves?:number,radialRingTrial?:number}
type GroundWall = {id:string,a:XY,b:XY,finishedFaces:Interval,holes:Interval[]}
type Pavilion = { pavilion:{body:[number,number,number,number],wallReservation:number,divider:number,storeBayWidth:number,workDepth:number},walkway:{centres:XY[],outerWidth:number,clearWidth:number,siteGradeZ:null,actualRoofReceiver:null}}
type Occupied = { openings:{GROUND:RawOpening[]},insulatedPortal:{rawCrown:number,rawSpring:number,rawSpan:number,finishedWidthAtVerticalJambs:number,finishedAxial:number,courtFaces:Interval,gardenFaces:Interval,finishedCrown:number}, shell:number,court:[number,number,number,number],envelope:number,groundWalls:GroundWall[],archOpeningRegister:{GROUND:RawOpening[],FIRST:RawOpening[]},loggia:{clear:[number,number,number,number]},stair:[number,number,number,number],void:[number,number,number,number],sections:{firstFFL:number},roofDevelopment:{eavesDatum:number,pitch:number,ridgeInset:number,overhang:number,totalVertical:number}}
const read = <T>(p:string):T => JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
export const datum = { ground:0, groundCeiling:3100, first:3675, upperCeiling:6425 } as const
export const predecessor = { drawing:'3236f40e5bc21f732995332608f134944a61490c', print:'a5e4d52b319d1375a3a33261cd352ff1a0c2e8f6', base:'bfe813dc99b142afd92544d42843f2d7bf951edd',comparison:'8f90a448089c9ad8b9b5bb70d781e63d10f99da7',previousBound:'9a69453aa0879584fa4558b66a0fc45f91462a68' }
export const familyId = 'SPECIMEN-ARCHITECTURAL-DATUM-RC-3675'
export type Aperture = {id:string,host:string,level:'GROUND'|'FIRST',u:number,width:number,kind:string,sill:number,head:number,spring?:number,leaves:number}
export type Wall = {id:string,axis:'x'|'y',lo:number,hi:number,band:Interval,holes:Interval[]}
export function candidate(levels:{ground:number,groundCeiling:number,first:number,upperCeiling:number}=datum, selected = createNorthCorridorCandidate()) {
 const bound = readBoundOccupiedServices(readCurrentDesignResolution())
 const occupied = bound.house.model as unknown as Occupied
 const pavilion = read<Pavilion>('../detached-pavilion-case.json')
 if (levels.ground!==0 || levels.groundCeiling!==3100 || levels.upperCeiling-levels.first!==2750 || levels.first<=levels.groundCeiling) throw Error('Invalid owner brief')
 if (occupied.sections.firstFFL!==layoutRevision.levels.first || occupied.shell!==selected.envelope.widthMm ||
     occupied.court.join()!==[selected.envelope.court.x,selected.envelope.court.y,selected.envelope.court.width,selected.envelope.court.depth].join()) throw Error('Source datum or envelope divergence')
 const nominal = exteriorApertures()
 const nominalUpper = nominal.filter(a=>a.level==='FIRST')
 if (nominalUpper.length!==25 || nominalUpper.some(a=>a.kind!=='window'||a.head!==6300)) throw Error('Review changed native window register')
 for(const a of nominalUpper){
   const b=selected.storeys.FIRST.openings.find(o=>o.id==='FIRST/'+a.sourceId)
   if(!b || b.centreMm!==a.u || b.widthMm!==a.width || b.hostWallId!=='FIRST/'+a.host)throw Error('Upper plan/aperture mismatch '+a.id)
 }
 const upper:Aperture[]=occupied.archOpeningRegister.FIRST.map(a=>({id:'FIRST-'+a.id,host:a.wall,level:'FIRST',u:a.centre,width:a.width,kind:a.kind,sill:occupied.sections.firstFFL+(a.sill??0),head:occupied.sections.firstFFL+a.head,spring:occupied.sections.firstFFL+(a.spring??a.head),leaves:a.leaves??1}))
 if(upper.length!==25 || upper.some(a=>a.head!==6300))throw Error('Occupied upper register changed')
 const upperOpenings=selected.storeys.FIRST.openings.map(o=>{
  const a=upper.find(a=>o.id==='FIRST/'+a.id.slice(6))
  return a?{...o,centreMm:a.u,widthMm:a.width}:o
 })
 if(upper.some(a=>!upperOpenings.some(o=>o.id==='FIRST/'+a.id.slice(6)&&o.centreMm===a.u&&o.widthMm===a.width)))throw Error('Incomplete occupied register')
 const margin = Math.min(...upper.map(a=>levels.upperCeiling-a.head))
 if(margin<=0) throw Error('Nonpositive fixed raw opening head margin')
 const ground: Aperture[] = occupied.archOpeningRegister.GROUND.map(a=>({id:'GROUND-'+a.id,host:a.wall,level:'GROUND',u:a.centre,width:a.width,kind:a.kind,
   sill:a.sill??0,head:a.head,spring:a.spring,leaves:a.leaves??1}))
 for(const a of occupied.openings.GROUND.filter(a=>a.kind==='open-loggia')) ground.push({id:'GROUND-'+a.id,host:a.wall,level:'GROUND',u:a.centre,width:a.width,kind:a.kind,sill:0,head:occupied.insulatedPortal.rawCrown,spring:occupied.insulatedPortal.rawSpring,leaves:0})
 if (ground.filter(a=>a.kind==='open-loggia').length!==2) throw Error('Missing open loggia portals')
 const walkwayBands=read<{access:{walkway:{outerBands:number[][],clearBands:number[][],pathLength:number}}}>('../detached-pavilion-result.json').access.walkway
 const reserve = levels.first-levels.groundCeiling
 const snapshot=admitDesignSnapshot({...selected,source:{kind:'contrast-specimen',id:familyId,state:'candidate'},
  assemblies:selected.assemblies.map(a=>a.role==='intermediate-floor'?{...a,depthMm:reserve}:a.id===selected.assemblyRefs.envelope?{...a,depthMm:occupied.envelope}:a),
  storeys:{...selected.storeys,FIRST:{...selected.storeys.FIRST,elevationMm:levels.first,openings:upperOpenings,rooms:selected.storeys.FIRST.rooms.map(r=>r.id==='FIRST/U-NORTH-HALL'&&r.label==='North hall'?{...r,label:'Garden-side corridor'}:r)}}})
 const compiled=prepareCurrentDesignCompile(snapshot).plans({scaleDenominator:100})
 if(compiled.status!=='CANDIDATE_NOMINAL_PLAN_ONLY') throw Error('Do not admit architectural candidate as technical')
 const r=occupied.roofDevelopment
 const roof={shell:layoutRevision.shell,courtInset:layoutRevision.court.x,ridgeInset:r.ridgeInset,
  overhang:r.overhang,eaves:r.eavesDatum,pitchDeg:r.pitch,buildDepth:r.totalVertical}
 const ring=Math.max(...occupied.archOpeningRegister.FIRST.map(a=>a.radialRingTrial??0))
 if(ring!==215)throw Error('Changed occupied arch ring reservation')
 const roofComparisons=[0,-100,-200,-300].map(delta=>{
  const q={...roof,eaves:roof.eaves+delta}
  const underside=(d:number)=>ringRoofHeightAtDistance(q,d)-q.buildDepth
  return {delta,roof:q,ridge:ringRoofHeightAtDistance(q,q.ridgeInset),wallLineClear:underside(0)-levels.upperCeiling,
    roomFaceClear:underside(occupied.envelope)-levels.upperCeiling,
    rawHeadToRoof:underside(0)-Math.max(...upper.map(a=>a.head)),
    ringCrownMargin:underside(0)-(6300+ring)}
 })
 const rawOccupied=read<{model:Occupied}>('../water-replan.json').model
 const historicalEight=nominalUpper.flatMap(a=>{
  const b=rawOccupied.archOpeningRegister.FIRST.find(o=>'FIRST-'+o.id===a.id)!
  const v=[b.centre,b.width,rawOccupied.sections.firstFFL+(b.sill??0),rawOccupied.sections.firstFFL+b.head]
  const n=[a.u,a.width,a.sill,a.head]
  return n.some((x,i)=>x!==v[i])?[{id:a.id,nominal:n,occupied:v}]:[]
 })
 const occupiedUpperDifferences=nominalUpper.flatMap(a=>{
  const b=upper.find(o=>o.id===a.id)
  if(!b)throw Error('Occupied upper opening identity not found: '+a.id)
  return a.u!==b.u||a.width!==b.width||a.sill!==b.sill||a.head!==b.head?[{id:a.id,nominal:[a.u,a.width,a.sill,a.head],occupied:[b.u,b.width,b.sill,b.head]}]:[]
 })
 const coordination=read<typeof import('./coordination-native.json')>('./coordination-native.json')
 for(const [p,h] of Object.entries(coordination.bindings)){
  if(byteDigest(readFileSync(new URL('../../../../'+p,import.meta.url)))!==h)throw Error('Stale native coordination input: '+p)
 }
 const groundWalls:Wall[]=occupied.groundWalls.map(w=>{
  const axis=w.a[1]===w.b[1]?'x':'y',i=axis==='x'?0:1
  return {id:w.id,axis,lo:Math.min(w.a[i],w.b[i]),hi:Math.max(w.a[i],w.b[i]),band:w.finishedFaces,holes:w.holes??[]}
 })
 const upperWalls:Wall[]=snapshot.storeys.FIRST.partitions.map(w=>{
  const axis=w.from[1]===w.to[1]?'x':'y',i=axis==='x'?0:1,j=1-i,at=w.from[j],t=layoutRevision.partition/2
  return {id:w.id,axis,lo:Math.min(w.from[i],w.to[i]),hi:Math.max(w.from[i],w.to[i]),band:[at-t,at+t],holes:snapshot.storeys.FIRST.openings.filter(a=>a.hostWallId===w.id).map(a=>[a.centreMm-a.widthMm/2,a.centreMm+a.widthMm/2])}
 })
 const junctions=['west','east'].map((side,i)=>{
 const a=upper.find(a=>a.id==='FIRST-'+side+'-window-0')!
 const w=snapshot.storeys.FIRST.partitions.find(w=>w.id==='FIRST/bed'+(i+2)+'-north')!
 const edge=a.u+a.width/2,axis=w.from[1],nominalHalf=layoutRevision.partition/2,actualHalf=194/2
 return {side,aperture:a.id,rawInterval:[a.u-a.width/2,edge],partition:w.id,axis,nominalBand:[axis-nominalHalf,axis+nominalHalf],occupied194Band:[axis-actualHalf,axis+actualHalf],nominalOverlap:edge-(axis-nominalHalf),occupiedBandOverlap:edge-(axis-actualHalf)}
 })
 const development=developSection(bound.house.model,levels,upper,upperWalls,roof)
 const data={id:familyId,development,junctions,occupiedBinding:bound.binding,predecessor,levels,reserve,margin,roof,roofComparisons,apertures:[...ground,...upper] as Aperture[],historicalEight,occupiedUpperDifferences,
   groundWalls,upperWalls,groundEnvelope:occupied.envelope,upperEnvelope:occupied.envelope,nominalUpper,coordination,
   envelope:snapshot.envelope,loggia:occupied.loggia.clear,portal:occupied.insulatedPortal,stair:occupied.stair,void:entryVoid,occupiedVoid:occupied.void,pavilion,walkwayBands,
   reservations:['RC200 geometric trial with retained 80 finish / 280 portal wrap; native RC floor guard refuses datum and receiving systems held','Flat upper finished ceiling plane only: closure, fire/acoustic and MAT trunk unqualified','Stair aperture and entrance void coordination; no stair, guard or bearing adopted','Occupied ground and upper raw apertures unified; corridor partitions remain a nominal architectural reservation; support alignment unqualified','Former internal plant territories reserved for indoor service entry/isolation/renewal; not plant installation','Detached pavilion plan and independent pedestrian-only covered route reserved; heights, canopy, site, access and services unresolved','Retained occupied 25-degree weather profile and conditional stack geometry only, no occupied deck or loft']}
 const producers=producerManifest([...Object.keys(bound.binding.identities),...Object.keys(coordination.bindings),...development.extraSources])
 const basis={schema:'architectural-datum-source/2',data,snapshot,compiled,producers}
 return {...basis,digest:sha256SemanticFingerprint(basis)}
}

export type Candidate = ReturnType<typeof candidate>
/**
 * The supplied candidate is evidence, never authority. Re-read the selected
 * comparison from bound real sources, independently recompile and rebuild its
 * full producer ledger. Compare all fields, not caller-provided hash claims.
 */
export function verifyCandidateBasis(c:Candidate) {
 const trusted=candidate()
 if(stableJsonStringify(c.producers)!==stableJsonStringify(trusted.producers))throw Error('Stale or substituted complete producer manifest')
 if(stableJsonStringify(c.data)!==stableJsonStringify(trusted.data))throw Error('Stale or substituted independently derived drawing data')
 if(stableJsonStringify(c.snapshot)!==stableJsonStringify(trusted.snapshot))throw Error('Stale or substituted native source snapshot')
 if(stableJsonStringify(c.compiled)!==stableJsonStringify(trusted.compiled))throw Error('Native compiled plan mismatch')
 if(stableJsonStringify(c)!==stableJsonStringify(trusted))throw Error('Candidate source digest or schema mismatch')
 return trusted
}
