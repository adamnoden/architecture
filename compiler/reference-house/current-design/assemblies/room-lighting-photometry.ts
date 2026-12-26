import {sha256SemanticFingerprint} from '../../../core/identity.js'
import type {compileOccupiedLightingGeometry} from './room-lighting-occupied.js'

type Point=readonly[number,number,number]
type Box=readonly[number,number,number,number]
type Volume={minMm:Point;maxMm:Point}
type Anchor={kind:'task'|'furniture';id:string}
type Source={lampId:string;peakCd:number;exponent:number;aim:{kind:'down'}|{kind:'task';taskId:string}}
type Occluder={id:string;anchor:Anchor;minMm:Point;maxMm:Point}
type Scenario={id:string;scales:readonly {lampId:string;fraction:number}[];occluders:readonly Occluder[]}
type Check={taskId:string;supportId:string;offsetsXMm:readonly number[];offsetsYMm:readonly number[];averageTargetLux:number;minimumTargetLux:number;observer:{anchor:Anchor;offsetMm:Point};scenarios:readonly Scenario[]}
export type RoomPhotometryInput={schema:'ias-room-photometry-input/1';units:'mm-cd-lux';rooms:readonly {roomId:string;sources:readonly Source[];checks:readonly Check[]}[]}
type Room=Extract<ReturnType<typeof compileOccupiedLightingGeometry>['rooms'][number],{roomBoxesMm:readonly Box[]}>
const exact=(v:unknown,k:readonly string[]):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x))
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0)
const positive=(v:unknown):v is number=>finite(v)&&v>0
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_/-]+$/.test(v)
const point=(v:unknown):v is Point=>Array.isArray(v)&&v.length===3&&v.every(finite)
const list=(v:unknown):v is unknown[]=>Array.isArray(v)&&v.length>0
const unique=(v:readonly string[])=>new Set(v).size===v.length
const anchor=(v:unknown):v is Anchor=>exact(v,['kind','id'])&&['task','furniture'].includes(String(v.kind))&&id(v.id)
const offsets=(v:unknown):v is readonly number[]=>list(v)&&v.length>=3&&v.length<=21&&v.every(finite)&&v.includes(0)&&v.every((n,i)=>i===0||n>v[i-1])&&(v[0] as number)<0&&(v.at(-1) as number)>0&&v.every((n,i)=>i<2||Math.abs((n-v[i-1])-(v[1]-v[0]))<1e-8)
const fail=(why:string):never=>{throw new TypeError('IAS_ROOM_PHOTOMETRY_UNSUPPORTED_INPUT: '+why)}
export function admitRoomPhotometryInput(value:unknown):RoomPhotometryInput{
  if(!exact(value,['schema','units','rooms'])||value.schema!=='ias-room-photometry-input/1'||value.units!=='mm-cd-lux'||!list(value.rooms))return fail('versioned room study in mm/cd/lux required')
  const roomIds:string[]=[]
  for(const r of value.rooms){
    if(!exact(r,['roomId','sources','checks'])||!id(r.roomId)||!list(r.sources)||!list(r.checks))return fail('room with sources and checks required')
    roomIds.push(r.roomId)
    const sourceIds:string[]=[],checkIds:string[]=[]
    for(const s of r.sources){
      if(!exact(s,['lampId','peakCd','exponent','aim'])||!id(s.lampId)||!positive(s.peakCd)||s.peakCd>100000||!positive(s.exponent)||s.exponent>100||!((exact(s.aim,['kind'])&&s.aim.kind==='down')||(exact(s.aim,['kind','taskId'])&&s.aim.kind==='task'&&id(s.aim.taskId))))return fail('finite positive source intensity/exponent and explicit aiming required')
      sourceIds.push(s.lampId)
    }
    if(!unique(sourceIds))return fail('duplicate lamp photometry')
    for(const c of r.checks){
      if(!exact(c,['taskId','supportId','offsetsXMm','offsetsYMm','averageTargetLux','minimumTargetLux','observer','scenarios'])||!id(c.taskId)||!id(c.supportId)||!offsets(c.offsetsXMm)||!offsets(c.offsetsYMm)||!positive(c.averageTargetLux)||!positive(c.minimumTargetLux)||c.minimumTargetLux>c.averageTargetLux||!exact(c.observer,['anchor','offsetMm'])||!anchor(c.observer.anchor)||!point(c.observer.offsetMm)||!list(c.scenarios))return fail('nontrivial ordered sampling offsets, support, targets, observer and scenarios required')
      checkIds.push(c.taskId)
      const scenarioIds:string[]=[]
      for(const sc of c.scenarios){
        if(!exact(sc,['id','scales','occluders'])||!id(sc.id)||!Array.isArray(sc.scales)||!Array.isArray(sc.occluders))return fail('scenario with scale and occlusion arrays required')
        scenarioIds.push(sc.id)
        const scaleIds:string[]=[],occluderIds:string[]=[]
        for(const scale of sc.scales){
          if(!exact(scale,['lampId','fraction'])||!id(scale.lampId)||!sourceIds.includes(scale.lampId)||!finite(scale.fraction)||scale.fraction<0||scale.fraction>1)return fail('unique defined source scale from 0 to 1')
          scaleIds.push(scale.lampId)
        }
        for(const o of sc.occluders){
          if(!exact(o,['id','anchor','minMm','maxMm'])||!id(o.id)||!anchor(o.anchor)||!point(o.minMm)||!point(o.maxMm)||!o.minMm.every((x,i)=>x<(o.maxMm as Point)[i]))return fail('ordered finite occluder volume and explicit anchor required')
          occluderIds.push(o.id)
        }
        if(!unique(scaleIds)||!unique(occluderIds))return fail('duplicate scenario references')
      }
      if(!unique(scenarioIds)||!c.scenarios.some(s=>exact(s,['id','scales','occluders'])&&s.id==='clear-full'&&Array.isArray(s.scales)&&!s.scales.length&&Array.isArray(s.occluders)&&!s.occluders.length))return fail('unique scenarios and unmodified clear-full case required')
    }
    if(!unique(checkIds))return fail('duplicate task check')
  }
  if(!unique(roomIds))return fail('duplicate room')
  return structuredClone(value) as unknown as RoomPhotometryInput
}
const subtract=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const add=(a:Point,b:Point):Point=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const magnitude=(a:Point)=>Math.hypot(...a)
const unit=(a:Point):Point|null=>{const n=magnitude(a);return n>0&&Number.isFinite(n)?[a[0]/n,a[1]/n,a[2]/n]:null}
const dot=(a:Point,b:Point)=>a.reduce((sum,v,i)=>sum+v*b[i],0)
const clamp=(x:number)=>Math.min(1,Math.max(-1,x))
const contains=(b:Box,p:Point)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3]
const inRoom=(r:Room,p:Point)=>r.roomBoxesMm.some(b=>contains(b,p))&&p[2]>=0&&(r.clearHeightMm===null||p[2]<r.clearHeightMm)
function rectangleWithinRoom(room:Room,a:Point,b:Point){
  if(a[2]!==b[2]||!inRoom(room,a)||!inRoom(room,b))return false
  const coordinates=(axis:number)=>[...new Set([a[axis],b[axis],...room.roomBoxesMm.flatMap(box=>[box[axis],box[axis+2]]).filter(v=>v>a[axis]&&v<b[axis])])].sort((x,y)=>x-y)
  const x=coordinates(0),y=coordinates(1)
  return x.slice(0,-1).every((v,i)=>y.slice(0,-1).every((w,j)=>inRoom(room,[(v+x[i+1])/2,(w+y[j+1])/2,a[2]])))
}
function rayWithinRoom(room:Room,a:Point,b:Point){
  if(!inRoom(room,a)||!inRoom(room,b))return false
  const t=[0,1]
  for(const box of room.roomBoxesMm)for(const axis of [0,1])if(b[axis]!==a[axis])for(const edge of [box[axis],box[axis+2]]){const p=(edge-a[axis])/(b[axis]-a[axis]);if(p>0&&p<1)t.push(p)}
  t.sort((a,b)=>a-b)
  return t.slice(0,-1).every((lo,i)=>{const x=(lo+t[i+1])/2;return inRoom(room,[a[0]+x*(b[0]-a[0]),a[1]+x*(b[1]-a[1]),a[2]+x*(b[2]-a[2])])})
}
/** Closed-volume slab intersection by ray segment. Tangency counts conservatively. */
export function segmentOccluded(a:Point,b:Point,box:Volume){
  let lo=0,hi=1
  for(let i=0;i<3;i++){
    const d=b[i]-a[i]
    if(d===0){if(a[i]<box.minMm[i]||a[i]>box.maxMm[i])return false;continue}
    const x=(box.minMm[i]-a[i])/d,y=(box.maxMm[i]-a[i])/d
    lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y))
    if(hi<lo)return false
  }
  return true
}
/** Direct illuminance on upward receiving plane from an assumed one-sided, cosine-power point source. */
export function directHorizontalLux(emitter:Point,axisUnit:Point,receiver:Point,peakCd:number,exponent:number){
  const ray=subtract(receiver,emitter),distanceM=magnitude(ray)/1000,u=unit(ray)
  if(!u||distanceM<=0)return null
  const beamCos=Math.max(0,clamp(dot(axisUnit,u))),incidenceCos=Math.max(0,-u[2])
  const intensityCd=peakCd*beamCos**exponent
  return {distanceM,beamCos,incidenceCos,intensityCd,lux:intensityCd*incidenceCos/distanceM**2}
}
function anchorPoint(room:Room,a:Anchor):Point|null{
  if(a.kind==='task')return room.tasks.find(t=>t.id===a.id)?.positionMm??null
  const b=room.obstructions.find(o=>o.id===a.id)?.boxMm
  return b?[(b[0]+b[2])/2,(b[1]+b[3])/2,0]:null
}
const stats=(values:readonly number[])=>{const minimumLux=Math.min(...values),averageLux=values.reduce((a,b)=>a+b,0)/values.length;return{minimumLux,averageLux,maximumLux:Math.max(...values),uniformityMinOverMean:averageLux===0?0:minimumLux/averageLux}}
function compareRoom(room:Room,config:RoomPhotometryInput['rooms'][number]){
  const sourceRows=config.sources.map(s=>{
    const lamp=room.lamps.find(l=>l.id===s.lampId)
    const aimTask=s.aim.kind==='task'?room.tasks.find(t=>t.id===(s.aim as {taskId:string}).taskId):null
    const axisUnit:Point|null=s.aim.kind==='down'?[0,0,-1]:lamp&&aimTask?unit(subtract(aimTask.positionMm,lamp.positionMm)):null
    const issues:string[]=[]
    if(!lamp)issues.push('LAMP_ID_NOT_IN_OCCUPIED_CASE')
    else if(lamp.state!=='route-screen-only')issues.push('LAMP_ROUTE_GEOMETRY_BLOCKED')
    if(!axisUnit)issues.push('AIM_MISSING_OR_SINGULAR')
    return {...s,positionMm:lamp?.positionMm??null,axisUnit,hemisphereFluxLm:2*Math.PI*s.peakCd/(s.exponent+1),issues,state:issues.length?'withheld' as const:'conditional-source' as const}
  })
  const checks=config.checks.map(check=>{
    const task=room.tasks.find(t=>t.id===check.taskId),support=room.obstructions.find(o=>o.id===check.supportId)
    const issues:string[]=[]
    if(!task)issues.push('TASK_NOT_IN_OCCUPIED_CASE')
    else if(task.state==='blocked')issues.push('TASK_GEOMETRY_BLOCKED')
    if(!support)issues.push('TASK_SUPPORT_NOT_IN_OCCUPIED_SOURCE')
    const samples=task?check.offsetsYMm.flatMap(y=>check.offsetsXMm.map(x=>add(task.positionMm,[x,y,0]))):[]
    if(!support||samples.some(p=>!contains(support.boxMm,p)))issues.push('TASK_GRID_OUTSIDE_SOURCE_SUPPORT')
    // Not merely samples: the rectangle between extreme samples must lie inside room union.
    if(samples.some(p=>!inRoom(room,p)))issues.push('TASK_GRID_OUTSIDE_ROOM')
    if(samples.length&&!rectangleWithinRoom(room,samples[0],samples.at(-1)!))issues.push('TASK_GRID_ROOM_DISCONTINUITY')
    const preferredSources=sourceRows.filter(s=>task?.preferredLampIds.includes(s.lampId))
    if(task?.preferredLampIds.some(id=>!sourceRows.some(s=>s.lampId===id)))issues.push('PREFERRED_SOURCE_PHOTOMETRY_MISSING')
    if(!preferredSources.length||preferredSources.some(s=>s.state==='withheld'))issues.push('PREFERRED_SOURCE_GEOMETRY_OR_AIM_WITHHELD')
    const eyeBase=anchorPoint(room,check.observer.anchor),eyeMm=eyeBase?add(eyeBase,check.observer.offsetMm):null
    const eyeLook=eyeMm&&task?unit(subtract(task.positionMm,eyeMm)):null
    const glareSightlines=sourceRows.map(s=>{
      const dir=eyeMm&&s.positionMm?unit(subtract(s.positionMm,eyeMm)):null
      return {lampId:s.lampId,eyeMm,sourceState:s.state,eyeWithinRoom:eyeMm?inRoom(room,eyeMm):null,angleFromTaskSightlineDeg:dir&&eyeLook?Math.acos(clamp(dot(dir,eyeLook)))*180/Math.PI:null,
        intensityTowardEyeCd:s.axisUnit&&dir?s.peakCd*Math.max(0,clamp(dot(s.axisUnit,[-dir[0],-dir[1],-dir[2]])))**s.exponent:null,
        lineWithinRoom:eyeMm&&s.positionMm?rayWithinRoom(room,eyeMm,s.positionMm):null,state:'not-a-glare-assessment' as const}
    })
    const scenarios=check.scenarios.map(sc=>{
      const scenarioIssues=[...issues]
      const volumes=sc.occluders.flatMap(o=>{const base=anchorPoint(room,o.anchor);if(!base){scenarioIssues.push('OCCLUSION_ANCHOR_MISSING:'+o.id);return []}const minMm=add(base,o.minMm),maxMm=add(base,o.maxMm);if(minMm[2]<0){scenarioIssues.push('OCCLUSION_BELOW_FLOOR:'+o.id);return []}return[{id:o.id,minMm,maxMm}]})
      const sourceState=preferredSources.map(s=>({...s,fraction:sc.scales.find(x=>x.lampId===s.lampId)?.fraction??1}))
      if(scenarioIssues.length)return {id:sc.id,state:'withheld' as const,issues:scenarioIssues,occluders:volumes,grid:[],statistics:null}
      const grid=samples.map(p=>{
        const sources=sourceState.map(s=>{
          const photometry=directHorizontalLux(s.positionMm!,s.axisUnit!,p,s.peakCd*s.fraction,s.exponent)
          const blockers=volumes.filter(b=>segmentOccluded(s.positionMm!,p,b)).map(b=>b.id)
          const lineWithinRoom=rayWithinRoom(room,s.positionMm!,p)
          const lux=photometry===null?null:blockers.length||!lineWithinRoom?0:photometry.lux
          return {lampId:s.lampId,fraction:s.fraction,photometry,blockers,lineWithinRoom,lux}
        })
        return {pointMm:p,sources,directLux:sources.some(s=>s.lux===null)?null:sources.reduce((sum,s)=>sum+s.lux!,0)}
      })
      if(grid.some(p=>p.directLux===null||!Number.isFinite(p.directLux)))return {id:sc.id,state:'withheld' as const,issues:['SINGULAR_OR_NONFINITE_POINT_SOURCE'],occluders:volumes,grid,statistics:null}
      const statistics=stats(grid.map(p=>p.directLux!))
      const meets=statistics.averageLux>=check.averageTargetLux&&statistics.minimumLux>=check.minimumTargetLux
      return {id:sc.id,state:meets?'meets-selected-direct-hypothesis' as const:'below-selected-direct-hypothesis' as const,issues:[],occluders:volumes,grid,statistics}
    })
    return {taskId:check.taskId,supportId:check.supportId,supportBoxMm:support?.boxMm??null,taskPlaneCentreMm:task?.positionMm??null,
      sampling:'equally weighted grid points; sample minimum, not continuous-plane minimum',targets:{averageLux:check.averageTargetLux,minimumLux:check.minimumTargetLux,scope:'project hypothesis only'},
      sources:preferredSources.map(s=>s.lampId),issues,scenarios,glareSightlines,
      limits:{taskPlaneHeight:'case height only; native footprint does not establish top elevation or task use',ambient:'not quantified; no daylight/interreflection/bystander contribution',glare:'not quantified; source size/luminance, shielding and surface reflections unavailable',shadows:'only authored occluder volumes and room boundary; unknown object heights and occupant variation remain unverified',installation:'all feed, product, support, fitting and measurement evidence held'}}
  })
  const unmodelledLampIds=room.lamps.filter(l=>!config.sources.some(s=>s.lampId===l.id)).map(l=>l.id)
  return {roomId:room.roomId,dependencyDigest:sha256SemanticFingerprint({method:'ias-room-photometry/1',occupied:room.dependencyDigest,config}),sources:sourceRows,checks,unmodelledLampIds,operationalSourceVerified:false,clearHeightMm:room.clearHeightMm}
}
/** Use a freshly compiled occupied comparison, never a separate independent geometry authority. */
export function compareRoomLightingPhotometry(occupied:ReturnType<typeof compileOccupiedLightingGeometry>|{status:'unavailable';rooms:readonly[]},input:unknown){
  const config=admitRoomPhotometryInput(input)
  if(occupied.status!=='comparison')return{schema:'ias-room-photometry-result/1' as const,status:'unavailable' as const,reason:'Occupied source withdrawn',rooms:[]}
  const rooms=config.rooms.map(c=>{
    const room=occupied.rooms.find(r=>r.roomId===c.roomId)
    if(!room||!('roomBoxesMm' in room)||room.roomBoxesMm===undefined)return{roomId:c.roomId,status:'unavailable' as const,dependencyDigest:null,reason:'Occupied room geometry withdrawn'}
    return compareRoom(room as Room,c)
  })
  return {schema:'ias-room-photometry-result/1' as const,status:'conditional-comparison' as const,method:'direct horizontal illuminance from declared cosine-power point sources; preferred task sources only',
    source:{occupied:occupied.source,configDigest:sha256SemanticFingerprint(config)},ambientGlareAndPhysicalAcceptance:'withheld',rooms}
}
