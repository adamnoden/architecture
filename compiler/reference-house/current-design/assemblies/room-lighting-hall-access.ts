import {sha256SemanticFingerprint} from '../../../core/identity.js'

type XY=readonly [number,number]
type Box=readonly [number,number,number,number] // XYXY
export type HallObstacle={readonly id:string;readonly boxMm:Box}
type Wall={id:string;a:XY;b:XY;finishedFaces:XY;holes?:readonly XY[]}
type Door={id:string;level:string;host:string;rough:XY;axis:number;closed?:Box;opening?:string;frameDepth?:number}
type HallModel={
 shell:number;envelope:number;court:Box;stair:Box;groundWalls:Wall[];groundFurniture:Record<string,Box>;
 fixedObstacles:{GROUND:readonly (readonly [string,Box])[]};wetBoundaryPatches?:readonly (readonly unknown[])[];
 openings:{GROUND:readonly {id:string;wall:string;kind:string;centre:number;width:number}[]};
 protectedRoute:{geometry:{groundProtected:string};doors:Door[]};
 stairGuard:{lowerFlightX:XY;handrail:{wallsideProjection:number;lowerBetweenRails:number;declaredCombinedPositionLoss:number};stairRailSouthExtension:number;treadGeometry:{lowerFirstNose:XY}};
 studyDoorOperation:{checkedFramePieces:Box[]};pantrystandardDoor:{open?:Box;operation:string};
 actions:{method:string;witnesses:readonly {id:string;points:XY[];bodyRadius:number;state:string;minimumReserve:number;pass:boolean}[]}
}
export type HallAccessGeometry={readonly schema:'ias-hall-lighting-access-geometry/1';readonly source:{readonly occupiedBindingDigest:string;readonly waterReplanBlob:string;readonly geometryDigest:string};readonly floorBayMm:Box;readonly untrimmedBayMm:Box;readonly studyWallId:string;readonly studyDoorRoughXMm:XY;readonly hallFaceYMm:number;readonly stairNoseYMm:number;readonly lowerBetweenRailsXMm:XY;readonly southRailExtensionMm:number;readonly trimMm:number;readonly obstacles:readonly HallObstacle[];readonly existing:{readonly id:string;readonly points:readonly XY[];readonly bodyRadiusMm:number;readonly recordedReserveMm:number;readonly recordedPass:boolean;readonly state:string;readonly scope:string}}
const finite=(p:readonly number[],n:number)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite)
const boxValid=(b:Box)=>finite(b,4)&&b[2]>b[0]&&b[3]>b[1]
const xywh=([x,y,w,h]:Box):Box=>[x,y,x+w,y+h]
const inflate=([x0,y0,x1,y1]:Box,n:number):Box=>[x0-n,y0-n,x1+n,y1+n]
const inside=(a:Box,b:Box)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3]
const gap=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0))
const pointsValid=(points:readonly XY[])=>Array.isArray(points)&&points.length>=2&&points.every(p=>finite(p,2))
const hull=(p:XY,r:number):Box=>[p[0]-r,p[1]-r,p[0]+r,p[1]+r]
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(n,hi))
const pd=(p:XY,b:Box)=>Math.hypot(p[0]-clamp(p[0],b[0],b[2]),p[1]-clamp(p[1],b[1],b[3]))
const ps=(p:XY,a:XY,b:XY)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
const cross=(a:XY,b:XY,c:XY)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function ss(a:XY,b:XY,c:XY,d:XY){if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;return Math.min(ps(a,c,d),ps(b,c,d),ps(c,a,b),ps(d,a,b))}
/** Exact continuous segment-to-rectangle plan clearance; no discrete sample acceptance. */
export function hallSegmentRectangleDistance(a:XY,b:XY,r:Box){if(pd(a,r)===0||pd(b,r)===0)return 0;const c:XY[]=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];return Math.min(...c.map((p,i)=>ss(a,b,p,c[(i+1)%4]!)))}
function chainRectClearance(points:readonly XY[],r:Box,radius:number){const values=points.slice(1).map((p,i)=>hallSegmentRectangleDistance(points[i]!,p,r)-radius);return {reserveMm:Math.min(...values),segment:values.indexOf(Math.min(...values))}}
function chainPointClearance(points:readonly XY[],p:XY,radius:number){return Math.min(...points.slice(1).map((q,i)=>ps(p,points[i]!,q)))-radius}
function routeCheck(points:readonly XY[],radius:number,obs:readonly HallObstacle[]){const checks=obs.map(o=>({id:o.id,...chainRectClearance(points,o.boxMm,radius)})).sort((a,b)=>a.reserveMm-b.reserveMm||a.id.localeCompare(b.id));return{points,minimumReserveMm:checks[0]?.reserveMm??null,controlling:checks[0]??null,conflicts:checks.filter(c=>c.reserveMm<0),passes:checks.every(c=>c.reserveMm>=0)}}
function wallParts(w:Wall):HallObstacle[]{
 const h=w.a[1]===w.b[1];if(h===(w.a[0]===w.b[0])||!finite(w.finishedFaces,2)||w.finishedFaces[1]<=w.finishedFaces[0])throw Error('IAS_HALL_INVALID_WALL:'+w.id)
 const lo=Math.min(w.a[h?0:1],w.b[h?0:1]),hi=Math.max(w.a[h?0:1],w.b[h?0:1]),holes=w.holes??[]
 const cuts=[...new Set([lo,hi,...holes.flat().filter(x=>x>lo&&x<hi)])].sort((a,b)=>a-b)
 return cuts.slice(1).flatMap((end,i)=>{const start=cuts[i]!;if(holes.some(([a,b])=>start>=a&&end<=b))return[];const boxMm:Box=h?[start,w.finishedFaces[0],end,w.finishedFaces[1]]:[w.finishedFaces[0],start,w.finishedFaces[1],end];return [{id:w.id,boxMm}]})
}
/** Project exact selected HAD native model, not a saved IAS result. The caller supplies its resolved occupied binding. */
export function readHallAccessGeometry(native:{readonly binding:{readonly digest:string;readonly inputReceiptIdentities:Readonly<Record<string,string>>};readonly house:{readonly model:unknown}},studyOccupiedBindingDigest:string):HallAccessGeometry {
 const m=native.house.model as HallModel,waterReplanBlob=native.binding.inputReceiptIdentities['project/had/studies/water-replan.json']
 if(native.binding.digest!==studyOccupiedBindingDigest||!waterReplanBlob)throw Error('IAS_HALL_OCCUPIED_BINDING_MISMATCH')
 const w=m.groundWalls.find(w=>w.id==='study-L-north'),door=m.protectedRoute.doors.find(d=>d.id==='STUDY'),witness=m.actions.witnesses.find(w=>w.id==='protected-stair-bottom-to-front')
 if(!w||!door||door.host!==w.id||door.rough.some((v,i)=>v!==w.holes?.[0]?.[i])||door.opening?.toUpperCase().includes('SOUTH')!==true||!witness||!witness.state.includes('CLOSED')||!pointsValid(witness.points))throw Error('IAS_HALL_STUDY_BOUNDARY_OR_PROTECTED_ROUTE_MISSING')
 // Same source-defined conservative trim as HAD's protected body proxy. Wall clearance is kept separate from the elevated, open straight stock presentation.
 const trimMm=18,e=m.envelope,s=m.shell,[cx,cy,cw,ch]=m.court,roof=m.stairGuard,stairNoseYMm=roof.treadGeometry.lowerFirstNose[0]
 if(!m.actions.method.includes('18mm trim'))throw Error('IAS_HALL_SOURCE_TRIM_CONVENTION_CHANGED')
 const hallFaceYMm=w.finishedFaces[1],bayEnd=Math.max(w.a[0],w.b[0]),untrimmedBayMm:Box=[e,hallFaceYMm,bayEnd,stairNoseYMm],floorBayMm:Box=[e+trimMm,hallFaceYMm+trimMm,bayEnd,stairNoseYMm]
 const lowerBetweenRailsXMm:XY=[roof.lowerFlightX[0]+roof.handrail.wallsideProjection,roof.lowerFlightX[1]]
 if(!boxValid(floorBayMm)||lowerBetweenRailsXMm[1]-lowerBetweenRailsXMm[0]!==roof.handrail.lowerBetweenRails||m.stair[1]!==stairNoseYMm)throw Error('IAS_HALL_STAIR_OR_LANDING_SOURCE_CHANGED')
 const outer=(id:string,a:XY,b:XY,faces:XY):Wall=>({id,a,b,finishedFaces:faces,holes:m.openings.GROUND.filter(o=>o.wall===id&&['door','open-loggia'].includes(o.kind)).map(o=>[o.centre-o.width/2,o.centre+o.width/2])})
 const enclosure=[outer('outer-south',[0,0],[s,0],[0,e]),outer('outer-north',[0,s],[s,s],[s-e,s]),outer('outer-west',[0,e],[0,s-e],[0,e]),outer('outer-east',[s,e],[s,s-e],[s-e,s]),outer('court-south',[cx-e,cy],[cx+cw+e,cy],[cy-e,cy]),outer('court-north',[cx-e,cy+ch],[cx+cw+e,cy+ch],[cy+ch,cy+ch+e]),outer('court-west',[cx,cy],[cx,cy+ch],[cx-e,cx]),outer('court-east',[cx+cw,cy],[cx+cw,cy+ch],[cx+cw,cx+cw+e])]
 const obstacles:HallObstacle[]=[...m.groundWalls.flatMap(wallParts),...enclosure.flatMap(wallParts)].map(o=>({id:o.id+'+18trim',boxMm:inflate(o.boxMm,trimMm)}))
 for(const [id,b]of m.fixedObstacles.GROUND){const r=xywh(b);obstacles.push({id,boxMm:id==='stairMidPostFinished'?[r[0],r[1]-18,r[2]+18,r[3]+18]:(m.wetBoundaryPatches??[]).some(p=>p[0]===id)?r:inflate(r,trimMm)})}
 for(const [id,b]of Object.entries(m.groundFurniture))obstacles.push({id,boxMm:xywh(b)})
 obstacles.push({id:'stair-plan-void',boxMm:xywh(m.stair)},{id:'court-outdoor-not-indoor-shortcut',boxMm:xywh(m.court)})
 if(m.pantrystandardDoor.open)obstacles.push({id:'pantry-open-leaf',boxMm:xywh(m.pantrystandardDoor.open)})
 for(const d of m.protectedRoute.doors.filter(d=>d.level==='GROUND'&&d.id.startsWith('FD-'))){if(!d.closed)throw Error('IAS_HALL_CLOSED_CROSS_DOOR_MISSING');obstacles.push({id:d.id,boxMm:xywh(d.closed)})}
 for(const [i,b]of m.studyDoorOperation.checkedFramePieces.entries())obstacles.push({id:'study-door-retained-frame-'+i,boxMm:xywh(b)})
 // Source rail extends south of first nosing: the solid side reservation stays outside between-rails territory.
 obstacles.push({id:'lower-wallside-rail-extension',boxMm:[roof.lowerFlightX[0],stairNoseYMm-roof.stairRailSouthExtension,lowerBetweenRailsXMm[0],stairNoseYMm]})
 if(!obstacles.every(o=>o.id&&boxValid(o.boxMm)))throw Error('IAS_HALL_SOURCE_OBSTACLE_INVALID')
 const geometry={schema:'ias-hall-lighting-access-geometry/1' as const,floorBayMm,untrimmedBayMm,studyWallId:w.id,studyDoorRoughXMm:door.rough,hallFaceYMm,stairNoseYMm,lowerBetweenRailsXMm,southRailExtensionMm:roof.stairRailSouthExtension,trimMm,obstacles,existing:{id:witness.id,points:witness.points,bodyRadiusMm:witness.bodyRadius,recordedReserveMm:witness.minimumReserve,recordedPass:witness.pass,state:witness.state,scope:m.protectedRoute.geometry.groundProtected}}
 return{...geometry,source:{occupiedBindingDigest:native.binding.digest,waterReplanBlob,geometryDigest:sha256SemanticFingerprint(geometry)}}
}
export type HallAccessChoice={readonly crossingXZMm:readonly number[];readonly hallStraightPresenterYMm:readonly number[];readonly receiverWidthMm:number;readonly minimumAccessGapMm:number;readonly workerRadiusMm:number;readonly workerReachLimitMm:number;readonly workerShoulderMm:number;readonly workerCentreMm?:XY;readonly alternateRoutePointsMm?:readonly XY[]}
/** Candidate-only edits are independently bound; a changed source must be projected afresh. */
export type HallAccessEdit={readonly schema:'ias-hall-lighting-access-edit/1';readonly sourceGeometryDigest:string;readonly edits:readonly ({readonly kind:'move-obstacle';readonly id:string;readonly boxMm:Box}|{readonly kind:'replace-floor-bay';readonly boxMm:Box}|{readonly kind:'replace-escape-witness';readonly points:readonly XY[]}|{readonly kind:'extend-landing-north';readonly additionalDepthMm:number})[]}
function applyHallAccessEdit(g:HallAccessGeometry,edit:HallAccessEdit){
 if(edit.schema!=='ias-hall-lighting-access-edit/1'||edit.sourceGeometryDigest!==g.source.geometryDigest||!edit.edits.length)throw Error('IAS_HALL_STALE_OR_INVALID_EDIT')
 let result=structuredClone(g)
 for(const e of edit.edits){if(e.kind==='move-obstacle'){if(!boxValid(e.boxMm)||!result.obstacles.some(o=>o.id===e.id)||result.obstacles.filter(o=>o.id===e.id).length!==1)throw Error('IAS_HALL_INVALID_OBSTACLE_EDIT');result={...result,obstacles:result.obstacles.map(o=>o.id===e.id?{...o,boxMm:e.boxMm}:o)}}else if(e.kind==='replace-floor-bay'){if(!boxValid(e.boxMm))throw Error('IAS_HALL_INVALID_FLOOR_EDIT');result={...result,floorBayMm:e.boxMm}}else if(e.kind==='replace-escape-witness'){if(!pointsValid(e.points)||e.points.length<3||e.points[0]!.some((p,i)=>p!==result.existing.points[0]![i])||e.points.at(-1)!.some((p,i)=>p!==result.existing.points.at(-1)![i]))throw Error('IAS_HALL_INVALID_ESCAPE_EDIT');result={...result,existing:{...result.existing,points:e.points}}}else if(e.kind==='extend-landing-north'){
   const d=e.additionalDepthMm,nose=result.stairNoseYMm+d,stair=result.obstacles.find(o=>o.id==='stair-plan-void')
   if(!Number.isFinite(d)||d<=0||!stair||nose>=stair.boxMm[3])throw Error('IAS_HALL_INVALID_LANDING_EXTENSION')
   result={...result,stairNoseYMm:nose,floorBayMm:[result.floorBayMm[0],result.floorBayMm[1],result.floorBayMm[2],nose],untrimmedBayMm:[result.untrimmedBayMm[0],result.untrimmedBayMm[1],result.untrimmedBayMm[2],nose],obstacles:result.obstacles.map(o=>o.id==='stair-plan-void'?{...o,boxMm:[o.boxMm[0],nose,o.boxMm[2],o.boxMm[3]]}:o.id==='lower-wallside-rail-extension'?{...o,boxMm:[o.boxMm[0],o.boxMm[1]+d,o.boxMm[2],o.boxMm[3]+d]}:o)}
  }else throw Error('IAS_HALL_UNKNOWN_EDIT')}
 return result
}

/** Full simultaneous plan screen for the exact route and declared comparison envelopes. No actual tools/support or worker fit is asserted. */
export function compareHallLightingAccess(native:HallAccessGeometry,c:HallAccessChoice,edit?:HallAccessEdit){
 const {source,...sourceGeometry}=native
 if(source.geometryDigest!==sha256SemanticFingerprint(sourceGeometry))throw Error('IAS_HALL_STALE_GEOMETRY')
 const g=edit?applyHallAccessEdit(native,edit):native
 const {source:_original,...currentGeometry}=g
 const currentGeometryDigest=sha256SemanticFingerprint(currentGeometry)
 if(!finite(c.crossingXZMm,2)||!finite(c.hallStraightPresenterYMm,2)||c.hallStraightPresenterYMm[0]!==g.hallFaceYMm||c.hallStraightPresenterYMm[1]!<=g.hallFaceYMm||![c.receiverWidthMm,c.minimumAccessGapMm,c.workerRadiusMm,c.workerReachLimitMm,c.workerShoulderMm,g.existing.bodyRadiusMm].every(v=>Number.isFinite(v)&&v>0))throw Error('IAS_HALL_ACCESS_INPUT_INVALID')
 const x=c.crossingXZMm[0]!,z=c.crossingXZMm[1]!,h=c.receiverWidthMm/2,y=c.hallStraightPresenterYMm[1]!,r=c.workerRadiusMm,e=g.existing.bodyRadiusMm,setting=c.minimumAccessGapMm
 const presenter:Box=[x-h,g.hallFaceYMm,x+h,y],supportFloorReservationMm:Box=[x-h,g.floorBayMm[1],x+h,y]
 const r0=g.existing.points[0]!,r1=g.existing.points[1]!,r2=g.existing.points[2]!
 if(!r2)throw Error('IAS_HALL_EGRESS_WITNESS_TOO_SHORT')
 // New unselected path shifts east within the lower between-rail entry, stays along the north side until past the service bay, then rejoins the HAD route before the cross-door turn.
 // A separate route is never called the recorded protected witness; the stair approach/rail allowances and whole route need HAD agreement.
 const alternateStartX=g.lowerBetweenRailsXMm[1]-e-setting,alternateStartY=g.stairNoseYMm-e-setting
 const alternativeRoute=c.alternateRoutePointsMm??[[alternateStartX,alternateStartY],[(g.lowerBetweenRailsXMm[1]+g.untrimmedBayMm[2])/2,alternateStartY],[g.untrimmedBayMm[2]-2*e,r1[1]],...g.existing.points.slice(2)] as readonly XY[]
 const sameTail=g.existing.points.slice(2),altTail=alternativeRoute.slice(-sameTail.length)
 if(!pointsValid(alternativeRoute)||alternativeRoute.length<=sameTail.length||!sameTail.every((p,i)=>p[0]===altTail[i]?.[0]&&p[1]===altTail[i]?.[1])||alternativeRoute.slice(0,-sameTail.length).some(p=>p[0]<g.floorBayMm[0]||p[0]>r2[0]||p[1]<g.floorBayMm[1]||p[1]>g.stairNoseYMm))throw Error('IAS_HALL_ALTERNATE_ROUTE_INVALID')
 const workerCentre=c.workerCentreMm??[g.floorBayMm[0]+r+setting,g.floorBayMm[1]+r+setting] as XY
 if(!finite(workerCentre,2))throw Error('IAS_HALL_WORKER_CENTRE_INVALID')
 const workerPlanMm=hull(workerCentre,r),workerFloorReserveMm=Math.min(workerPlanMm[0]-g.floorBayMm[0],workerPlanMm[1]-g.floorBayMm[1],g.floorBayMm[2]-workerPlanMm[2],g.floorBayMm[3]-workerPlanMm[3])
 const workerReachReserveMm=c.workerReachLimitMm-Math.max(...[g.hallFaceYMm,y].map(n=>Math.hypot(x-workerCentre[0],n-workerCentre[1],z-c.workerShoulderMm)))
 const workerPresenterReserveMm=pd(workerCentre,presenter)-r
 const workerObstacles=g.obstacles.map(o=>({id:o.id,reserveMm:pd(workerCentre,o.boxMm)-r})).sort((a,b)=>a.reserveMm-b.reserveMm)
 const supportFloorContained=boxValid(supportFloorReservationMm)&&inside(supportFloorReservationMm,g.floorBayMm)
 const supportObstacles=g.obstacles.filter(o=>o.id!==g.studyWallId+'+18trim').map(o=>({id:o.id,reserveMm:gap(supportFloorReservationMm,o.boxMm)})).sort((a,b)=>a.reserveMm-b.reserveMm)
 const presenterObstructions=g.obstacles.filter(o=>o.id!==g.studyWallId+'+18trim').map(o=>({id:o.id,reserveMm:gap(presenter,o.boxMm)})).sort((a,b)=>a.reserveMm-b.reserveMm)
 const roughGap=Math.max(g.studyDoorRoughXMm[0]-presenter[2],presenter[0]-g.studyDoorRoughXMm[1],0)
 const hallPresenterContained=inside(presenter,g.untrimmedBayMm)
 const route=(points:readonly XY[],isAlternate:boolean)=>{
  const fixed=routeCheck(points,e,g.obstacles),presentation=chainRectClearance(points,presenter,e),support=chainRectClearance(points,supportFloorReservationMm,e),workerEscapeReserveMm=chainPointClearance(points,workerCentre,r+e)
  const first=points[0]!,startRailReserveMm=Math.min(first[0]-g.lowerBetweenRailsXMm[0]-e,g.lowerBetweenRailsXMm[1]-first[0]-e,g.stairNoseYMm-first[1]-e)
  const maxProjection=(reserve:number)=>{const clear=(depth:number)=>chainRectClearance(points,[presenter[0],g.hallFaceYMm,presenter[2],g.hallFaceYMm+depth],e).reserveMm>=reserve;if(!clear(0))return 0;let lo=0,hi=g.untrimmedBayMm[3]-g.hallFaceYMm;for(let j=0;j<60;j++){const mid=(lo+hi)/2;if(clear(mid))lo=mid;else hi=mid}return lo}
  const pass=fixed.passes&&(!isAlternate||startRailReserveMm>=setting-1e-7)&&hallPresenterContained&&supportFloorContained&&roughGap>=setting&&presenterObstructions.every(o=>o.reserveMm>=setting)&&supportObstacles.every(o=>o.reserveMm>=setting)&&presentation.reserveMm>=setting&&support.reserveMm>=setting&&workerFloorReserveMm>=setting&&workerPresenterReserveMm>=setting&&workerObstacles.every(o=>o.reserveMm>=setting)&&workerReachReserveMm>=0&&workerEscapeReserveMm>=setting
  return{status:pass?'CONDITIONAL_SIMULTANEOUS_PLAN_RESERVATION' as const:'GEOMETRY_REJECTED' as const,fixed,presentation,support,workerEscapeReserveMm,startRailReserveMm,maxPresenterProjectionAtZeroReserveMm:maxProjection(0),maxPresenterProjectionAtSettingMm:maxProjection(setting),sourceStatus:isAlternate?'unselected-new-route' as const:edit?'edited-comparison-route' as const:'replayed-existing-HAD-route' as const}
 }
 // Necessary upper bound for any worker centre reaching the mouth from floor bay, even before reserving the support/presenter. Failure of this bound proves that keeping the recorded escape start cannot work for these two body proxies.
 const dz=Math.abs(z-c.workerShoulderMm),planReach=Math.sqrt(Math.max(0,c.workerReachLimitMm*c.workerReachLimitMm-dz*dz)),minWorkerY=g.floorBayMm[1]+r,maxWorkerY=g.floorBayMm[3]-r,minWorkerX=g.floorBayMm[0]+r,maxWorkerX=g.floorBayMm[2]-r
 const minYDelta=Math.max(minWorkerY-g.hallFaceYMm,g.hallFaceYMm-maxWorkerY,0),maxReachX=Math.sqrt(Math.max(0,planReach*planReach-minYDelta*minYDelta)),feasibleX:XY=[Math.max(minWorkerX,x-maxReachX),Math.min(maxWorkerX,x+maxReachX)],feasibleY:XY=[Math.max(minWorkerY,g.hallFaceYMm-planReach),Math.min(maxWorkerY,g.hallFaceYMm+planReach)]
 const empty=dz>c.workerReachLimitMm||minYDelta>planReach||feasibleX[0]>feasibleX[1]||feasibleY[0]>feasibleY[1]
 const anyWorkerDistanceUpperBoundMm=empty?null:Math.hypot(Math.max(...feasibleX.map(v=>Math.abs(v-r0[0]))),Math.max(...feasibleY.map(v=>Math.abs(v-r0[1]))))
 // Exact local east-shift range for this declared worker reservation, independent of the protected route failure.
 const tangentDy=Math.max(g.hallFaceYMm-workerCentre[1],workerCentre[1]-y,0)
 const minimumTangentialDistanceMm=Math.sqrt(Math.max(0,(r+setting)**2-tangentDy**2))+h
 const reachY=Math.max(Math.abs(workerCentre[1]-g.hallFaceYMm),Math.abs(workerCentre[1]-y))
 const reachTangentialMm=Math.sqrt(Math.max(0,c.workerReachLimitMm**2-reachY**2-dz**2))
 const westLandStart=Math.max(g.floorBayMm[0]+h+setting,workerCentre[0]+minimumTangentialDistanceMm),westLandEnd=Math.min(g.studyDoorRoughXMm[0]-h-setting,g.floorBayMm[2]-h-setting,workerCentre[0]+reachTangentialMm)
 const candidateShiftRangeMm:XY|null=westLandEnd>=westLandStart&&reachY**2+dz**2<=c.workerReachLimitMm**2?[westLandStart,westLandEnd]:null
 const newStart=alternativeRoute[0]!,requiredCentreDistance=r+e+setting,dx=Math.abs(newStart[0]-workerCentre[0]),dy=Math.abs(newStart[1]-workerCentre[1]);
 const extraNormalMm=Math.max(0,Math.sqrt(Math.max(0,requiredCentreDistance**2-dx**2))-dy),extraTangentialMm=Math.max(0,Math.sqrt(Math.max(0,requiredCentreDistance**2-dy**2))-dx)
 const alternateStartFixedWorkerBoundMm=Math.hypot(dx,dy)-r-e
 const whole={method:'ias-room-lighting-hall-access/1' as const,source:{...native.source,edit:edit??null,currentGeometryDigest,priorGeometryFindings:edit?'WITHDRAWN_FOR_EDIT' as const:'CURRENT_INPUT_COMPARISON_ONLY' as const},geometry:g,choice:c,presenterPlanMm:presenter,hallPresenterContained,presenterObstructions,doorRoughGapMm:roughGap,supportFloorReservationMm,supportFloorContained,supportObstacles,
 worker:{centreMm:workerCentre,bodyRadiusMm:r,planMm:workerPlanMm,floorReserveMm:workerFloorReserveMm,presenterReserveMm:workerPresenterReserveMm,reachReserveMm:workerReachReserveMm,obstacles:workerObstacles},
 existing:route(g.existing.points,false),alternate:route(alternativeRoute,true),eastShiftScreen:{westSolidLandCandidateCrossingXMm:candidateShiftRangeMm,minimumEastwardShiftFromCurrentXMm:candidateShiftRangeMm?Math.max(0,candidateShiftRangeMm[0]-x):null,minimumWholeMillimetreCandidateXMm:candidateShiftRangeMm?Math.ceil(candidateShiftRangeMm[0]):null,alternateStartFixedWorkerBoundMm,requiredWorkerEscapeGapMm:setting,additionalNorthwardStartTerritoryMm:extraNormalMm,additionalEastwardStartTerritoryMm:extraTangentialMm,requiredCentreDistanceMm:requiredCentreDistance,scope:'Necessary planar requirements only; shifted crossing would need a new open supportable carrier, not a hidden bend. Extra rail or landing territory changes need HAD/STR review. A crossing shift alone does not cure the simultaneous stationary-worker escape failure.'},necessaryWorkerVsExistingStart:{feasibleCentreBoundsMm:empty?null:[feasibleX[0],feasibleY[0],feasibleX[1],feasibleY[1]],anyWorkerDistanceUpperBoundMm,requiredCentreDistanceMm:r+e,requiredCentreDistanceAtSettingMm:r+e+setting,impossible:empty||anyWorkerDistanceUpperBoundMm!<r+e,impossibleAtSetting:empty||anyWorkerDistanceUpperBoundMm!<r+e+setting},
 physicalAcceptance:false,protectedRouteAcceptance:false,completeFittedSupportQualified:false,actualWorkerAndToolQualified:false,sourceAdopted:false,unsupportedStateCount:null,minimumWholeClearanceMm:null,
 holds:['No actual capture cradle, hand tool, support footprint, load or fitted moving envelope is supplied; the floor rectangle is only an available-plan reservation under the proposed presentation.','Conservative hall trim and fixed obstacles are charged; the mouth strip is an elevated service territory, not a floor-level wall removal. Actual independent cover, sealing, rail hardware and vertical geometry remain held.','A new alternate path is not the recorded HAD protected route and requires full stair approach, other door approaches, egress and boundary agreement. A hypothetical north-landing extension models only the reserved first nose/rail extension: redesign stair going/risers and substrate/guard, coordinate HAD and STR; do not shorten the existing flight or move the constructed source by inference. No emergency relocation of tools or worker is credited.','Actual workers and escape users may differ from these existing 300 mm source body proxies; no capacity, fire, access or construction admission.']}
 return{...whole,applicabilityDigest:sha256SemanticFingerprint(whole)}
}
