import {sha256SemanticFingerprint} from '../../../core/identity.js'
import {compareHallLightingAccess,hallSegmentRectangleDistance,type HallAccessGeometry,type HallAccessChoice,type HallAccessEdit} from './room-lighting-hall-access.js'

type XY=readonly [number,number]
type Box=readonly [number,number,number,number]
export type DirectHallTurnWitness={
 readonly sourceId:string
 readonly applicabilityDigest:string
 readonly occupiedBindingDigest:string
 readonly waterReplanBlob:string
 readonly hallTurnPlanMm:readonly number[]
 readonly bendCentrelineLimitsMm:readonly number[]
 readonly bendRadiusMm:number
 readonly inletTangentMm:number
}
export type DirectHallTrial={
 readonly schema:'ias-direct-hall-lighting-trial/1'
 readonly sourceGeometryDigest:string
 readonly landingExtensionMm:number
 readonly turnSetbackMm:number
 /** Index of the interior horizontal protected-path segment to test, not an adopted route. */
 readonly tailSegmentIndex:number
 readonly tailYMm:number
}

const finite=(v:readonly number[],n:number)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const near=(a:number,b:number)=>Math.abs(a-b)<1e-7
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>near(x,b[i]!))
const planGap=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0))
const intersection=(a:Box,b:Box):Box|null=>{
 const x0=Math.max(a[0],b[0]),y0=Math.max(a[1],b[1]),x1=Math.min(a[2],b[2]),y1=Math.min(a[3],b[3])
 return x0<x1&&y0<y1?[x0,y0,x1,y1]:null
}
const area=(b:Box|null)=>b?(b[2]-b[0])*(b[3]-b[1]):0
const contains=(a:Box,b:Box)=>a[0]<=b[0]&&a[1]<=b[1]&&a[2]>=b[2]&&a[3]>=b[3]
const pointPlanGap=(p:XY,b:Box)=>Math.hypot(Math.max(b[0]-p[0],p[0]-b[2],0),Math.max(b[1]-p[1],p[1]-b[3],0))
const asBox=(v:readonly number[]):Box=>{if(!finite(v,4)||v[2]!<=v[0]!||v[3]!<=v[1]!)throw Error('IAS_DIRECT_HALL_INVALID_BOX');return [v[0]!,v[1]!,v[2]!,v[3]!]}
const shiftY=(b:Box,d:number):Box=>[b[0],b[1]+d,b[2],b[3]+d]
function sweptReserve(points:readonly XY[],b:Box,radius:number){
 const rows=points.slice(1).map((p,i)=>({segment:i,reserveMm:hallSegmentRectangleDistance(points[i]!,p,b)-radius}))
 return rows.reduce((a,b)=>b.reserveMm<a.reserveMm?b:a)
}
function reachBoundingBox(b:Box,centre:XY,z:number,shoulder:number,limit:number){
 const corners=[b[0],b[2]].flatMap(x=>[b[1],b[3]].map(y=>({pointMm:[x,y,z],reachMm:Math.hypot(x-centre[0],y-centre[1],z-shoulder)})))
 const limiting=corners.reduce((a,b)=>b.reachMm>a.reachMm?b:a)
 return {boxMm:b,limiting,reserveMm:limit-limiting.reachMm}
}
/**
 * Full-route conditional comparison using the exact occupied hall projector and
 * a separately sourced conventional turn. The source HAD path/landing and
 * published comparator stay untouched. Plan reservations are NOT actual tools.
 */
export function compareDirectHallLighting(native:HallAccessGeometry,choice:HallAccessChoice,turn:DirectHallTurnWitness,trial:DirectHallTrial){
 if(trial.schema!=='ias-direct-hall-lighting-trial/1'||trial.sourceGeometryDigest!==native.source.geometryDigest||
   ![trial.landingExtensionMm,trial.turnSetbackMm,trial.tailYMm].every(Number.isFinite)||trial.landingExtensionMm<0||trial.turnSetbackMm<0||
   !Number.isInteger(trial.tailSegmentIndex)||trial.tailSegmentIndex<=0||trial.tailSegmentIndex>=native.existing.points.length-2)throw Error('IAS_DIRECT_HALL_STALE_OR_INVALID_TRIAL')
 if(choice.alternateRoutePointsMm)throw Error('IAS_DIRECT_HALL_EXPLICIT_ALTERNATE_UNSUPPORTED')
 const points=structuredClone(native.existing.points) as XY[],i=trial.tailSegmentIndex,a=points[i]!,b=points[i+1]!
 if(a[1]!==b[1]||a[0]===b[0]||a[0]!==points[i-1]![0]||b[0]!==points[i+2]![0])throw Error('IAS_DIRECT_HALL_TAIL_NOT_INTERIOR_ORTHOGONAL_RUN')
 points[i]=[a[0],trial.tailYMm];points[i+1]=[b[0],trial.tailYMm]
 const edits:HallAccessEdit['edits'][number][]=[]
 if(trial.landingExtensionMm>0)edits.push({kind:'extend-landing-north',additionalDepthMm:trial.landingExtensionMm})
 if(trial.tailYMm!==a[1])edits.push({kind:'replace-escape-witness',points})
 const edit:HallAccessEdit|undefined=edits.length?{schema:'ias-hall-lighting-access-edit/1',sourceGeometryDigest:native.source.geometryDigest,edits}:undefined
 const hall=compareHallLightingAccess(native,choice,edit)
 const g=hall.geometry,setting=choice.minimumAccessGapMm,x=choice.crossingXZMm[0]!,z=choice.crossingXZMm[1]!,h=choice.receiverWidthMm/2,f=g.hallFaceYMm
 const radius=turn.bendRadiusMm,tangent=turn.inletTangentMm
 if(!turn.sourceId||!turn.applicabilityDigest||turn.occupiedBindingDigest!==native.source.occupiedBindingDigest||turn.waterReplanBlob!==native.source.waterReplanBlob||![radius,tangent].every(v=>Number.isFinite(v)&&v>0)||
   !same(turn.hallTurnPlanMm,[x-h,f,x+radius+tangent+h,f+tangent+radius+h])||
   !same(turn.bendCentrelineLimitsMm,[x,f+tangent,x+radius,f+tangent+radius]))throw Error('IAS_DIRECT_HALL_TURN_SOURCE_OR_CROSSING_MISMATCH')
 const baseTurn=asBox(turn.hallTurnPlanMm),turnPlan=shiftY(baseTurn,trial.turnSetbackMm),stemPlan=asBox(hall.presenterPlanMm),workerPlan=asBox(hall.worker.planMm)
 // The full existing 214 mm axial reservation is the straight stem and is
 // intentionally continued within the displaced turn reservation. Its entry
 // overlaps one strip of source trim: only that exact overlap is excepted
 // for a potential independently detailed sleeve. Other obstacles still fail.
 const stemToTurnOverlap=intersection(stemPlan,turnPlan),floorSupport=asBox(hall.supportFloorReservationMm)
 const floorSupportToTurnOverlap=intersection(floorSupport,turnPlan)
 const expectedTrimEntry:Box=[stemPlan[0],f,stemPlan[2],f+g.trimMm]
 const stemNear=g.obstacles.flatMap(o=>{
  const gapMm=planGap(stemPlan,o.boxMm)
  if(gapMm>=setting)return []
  const overlap=intersection(stemPlan,o.boxMm)
  const intentionalEntry=o.id===g.studyWallId+'+18trim'&&overlap!==null&&same(overlap,expectedTrimEntry)
  return[{id:o.id,boxMm:o.boxMm,gapMm,overlapMm:overlap,overlapMm2:area(overlap),intentionalEntry}]
 })
 const turnNear=g.obstacles.map(o=>({id:o.id,boxMm:o.boxMm,gapMm:planGap(turnPlan,o.boxMm),overlapMm2:area(intersection(turnPlan,o.boxMm))})).sort((a,b)=>a.gapMm-b.gapMm||a.id.localeCompare(b.id))
 const fixedReserve=hall.alternate.fixed.minimumReserveMm
 const path=hall.alternate.fixed.points
 const stemEscape=sweptReserve(path,stemPlan,g.existing.bodyRadiusMm),turnEscape=sweptReserve(path,turnPlan,g.existing.bodyRadiusMm)
 // The inherited local comparator models a circular worker while its square
 // floor reservation was only screened against the floor boundary. Neither
 // that circle nor the floor check warrants a simultaneous square tool field.
 const rectangularWorkEscape=sweptReserve(path,workerPlan,g.existing.bodyRadiusMm)
 const rectangularWorkFixed=g.obstacles.map(o=>({id:o.id,reserveMm:planGap(workerPlan,o.boxMm)})).sort((a,b)=>a.reserveMm-b.reserveMm||a.id.localeCompare(b.id))
 const rectangularWorkIssues=[
  ...(rectangularWorkEscape.reserveMm<setting?['IAS_DIRECT_HALL_RECTANGULAR_WORK_ESCAPE_REJECTED']:[]),
  ...(rectangularWorkFixed.some(o=>o.reserveMm<setting)?['IAS_DIRECT_HALL_RECTANGULAR_WORK_FIXED_OBSTACLE_REJECTED']:[]),
 ]
 const stemWorkerGap=planGap(stemPlan,workerPlan),turnWorkerGap=planGap(turnPlan,workerPlan)
 // Separate front-open support alternative: move the turn far enough north
 // that its reservation is independently clear of the whole axial stem. The
 // continuous stock still needs a separately supported straight continuation
 // between both reservations; this bridge is not an actual fitted support.
 const axialSeparationMm=turnPlan[1]-stemPlan[3]
 const continuationPlan:Box|null=axialSeparationMm>0?[stemPlan[0],stemPlan[3],stemPlan[2],turnPlan[1]]:null
 const continuation=continuationPlan?{
  planMm:continuationPlan,axialSeparationMm,
  contained:contains(g.floorBayMm,continuationPlan),
  fixedObstacles:g.obstacles.map(o=>({id:o.id,reserveMm:planGap(continuationPlan,o.boxMm)})).sort((a,b)=>a.reserveMm-b.reserveMm||a.id.localeCompare(b.id)),
  escape:sweptReserve(path,continuationPlan,g.existing.bodyRadiusMm),
  workerRectangleGapMm:planGap(continuationPlan,workerPlan),
  independentlySupportedStockQualified:false
 }:null
 const separateContinuationScreen=continuation!==null&&axialSeparationMm>=setting&&continuation.contained&&
  continuation.fixedObstacles.every(o=>o.reserveMm>=setting)&&continuation.escape.reserveMm>=setting&&continuation.workerRectangleGapMm>=setting
 const commonSupportScreen=stemToTurnOverlap!==null&&floorSupportToTurnOverlap!==null
 const supportMode=commonSupportScreen?'OVERLAPPING_STEM_AND_TURN_RESERVATIONS' as const:
  separateContinuationScreen?'SEPARATED_STEM_AND_TURN_WITH_CONTINUATION_PLAN_SCREEN_ONLY' as const:'SUPPORT_RESERVATION_REJECTED' as const
 const turnStart:XY=[x,f+tangent+trial.turnSetbackMm],turnEnd:XY=[x+radius,turnStart[1]+radius],outgoingEnd:XY=[turnEnd[0]+tangent,turnEnd[1]]
 // All points of the positive-Y stem, quarter-circle radius, and positive-X
 // outgoing tangent are in this axis-aligned stock-centreline bound. Maximum
 // Euclidean reach on this box occurs at a corner, so this is conservative
 // continuous reach, not sampling. The outer turn/tool envelope is separate.
 // Exact axial workpoint coordinates from the existing receiver end and inlet
 // tangent. A common rectangle is not an overlapping loaded-support proof.
 const axialWorkpoints=(['near','far'] as const).map((id,i)=>{
  const point:XY=[x,i===0?stemPlan[1]+tangent:stemPlan[3]-tangent]
  const gapMm=pointPlanGap(point,turnPlan)
  return{id,pointMm:[...point,z],gapMm,pointInsideOrOnTurnReservation:gapMm===0,reserveAgainstPointBelowSetting:gapMm<setting}
 })
 const axialTransfer={
  workpoints:axialWorkpoints,
  mustRemoveOrParkTurnBeforeAxialCapture:axialWorkpoints.some(p=>p.reserveAgainstPointBelowSetting),
  pointGeometryStatus:axialWorkpoints.some(p=>p.reserveAgainstPointBelowSetting)?'AXIAL_POINT_CONFLICT_REQUIRES_STAGED_PARKING' as const:'AXIAL_POINTS_SEPARATED_SCREEN_ONLY' as const,
  simultaneousLoadedCaptureQualified:false,independentTurnParkPositionQualified:false,forwardAndInverseLoadTransferQualified:false,
  requiredStages:[
   'Open the independently supported hall run; keep the turn stock in an independently retained, accessible state outside the axial capture work territory.',
   'Confirm both axial near/far supports and receive the released stock before releasing or removing any loaded turn support; keep released turn tools/stock parked in a separately evidenced reservation.',
   'Renew through the straight sleeve with independently captured stock. Refit the turn only after transfer to independent permanent restraints and withdrawal of the conflicting axial fixture.',
   'Reverse the sequence for withdrawal/renewal: first independently retain the turn, withdraw interfering support from the axial territory, receive stock with both axial supports, then release permanent restraints.'
  ],
  scope:'Point-to-reservation geometry only: an absence of point conflict is not an absence of actual fixture conflict, not the actual hands, clamps, tool, cable sweep or capture width. Parking location, temporary load state and moving/reverse support must be evidenced; coincident plan cannot warrant simultaneous loaded capture.'
 }
 const centrelineBounds:Box=[x,f,outgoingEnd[0],outgoingEnd[1]]
 const stockReach=reachBoundingBox(centrelineBounds,hall.worker.centreMm,z,choice.workerShoulderMm,choice.workerReachLimitMm)
 const outerEnvelopeReach=reachBoundingBox(turnPlan,hall.worker.centreMm,z,choice.workerShoulderMm,choice.workerReachLimitMm)
 // Necessary bound for the horizontal escape start and west-side stationary
 // worker. Don't infer an optimum where these geometry conditions don't hold.
 const r=choice.workerRadiusMm,e=g.existing.bodyRadiusMm,required=r+e+setting,limit=choice.workerReachLimitMm,dz=z-choice.workerShoulderMm
 const minX=g.floorBayMm[0]+r+setting,minY=g.floorBayMm[1]+r+setting,maxX=g.floorBayMm[2]-r-setting,maxY=g.floorBayMm[3]-r-setting
 const mouthYDelta=Math.max(minY-f,f-maxY,0),mouthXTerm=limit**2-mouthYDelta**2-dz**2
 let outerReachTranslationBound:null|{
  necessaryWorkerCentreBoundsMm:Box;minimumReachToFarCornerMm:number;bestPossibleReserveMm:number
  necessaryWorkerXAtMinimumYForOuterReachMm:number|null;impossible:boolean;scope:string
 }=null
 const start=path[0]!, second=path[1]!
 // Necessary additional landing depth at this unchanged rectangular field,
 // same X, horizontal start row and source escape-body radius. Only a replay
 // of the whole candidate path can show the bound also suffices.
 const startDX=pointPlanGap([start[0],workerPlan[3]],workerPlan)
 const rectangleStartRequiredNormalMm=Math.sqrt(Math.max(0,(e+setting)**2-startDX**2))
 const rectangleStartAdditionalLandingNecessaryMm=start[1]>=workerPlan[3]&&start[0]>workerPlan[2]&&second[1]===start[1]&&second[0]>start[0]?
  Math.max(0,rectangleStartRequiredNormalMm-(start[1]-workerPlan[3])):null
 const rectangularWorkLandingSensitivity=rectangleStartAdditionalLandingNecessaryMm===null?null:{
  requiredStartNormalGapMm:rectangleStartRequiredNormalMm,actualStartNormalGapMm:start[1]-workerPlan[3],startTangentGapMm:startDX,
  additionalLandingDepthNecessaryMm:rectangleStartAdditionalLandingNecessaryMm,
  minimumTotalLandingExtensionMm:Math.max(0,trial.landingExtensionMm+rectangleStartRequiredNormalMm-(start[1]-workerPlan[3])),
  minimumWholeMmLandingExtension:Math.ceil(Math.max(0,trial.landingExtensionMm+rectangleStartRequiredNormalMm-(start[1]-workerPlan[3]))),
  scope:'Necessary start-corner clearance at the same stationary worker square, same route X and northward departure. This is not an adopted stair/landing and says nothing about actual tools; full route replay required.'
 }
 if(mouthXTerm>=0&&minX<=maxX&&minY<=maxY&&start[1]===second[1]&&start[0]<second[0]&&minX<start[0]&&maxY<=start[1]&&start[1]-minY<required){
  // A worker in the horizontal start segment's X range cannot separate
  // from the escape body by the required centre distance in this floor bay.
  const mouthMaxX=Math.min(maxX,x+Math.sqrt(mouthXTerm)),distanceTerm=required**2-(start[0]-minX)**2
  if(mouthMaxX<=second[0]&&distanceTerm>0){
   let necessaryMaxX=Math.min(mouthMaxX,start[0])
   const necessaryMaxY=Math.min(maxY,start[1]-Math.sqrt(distanceTerm))
   // Every feasible worker rectangle overlaps the stem normally; its only
   // available tangential side is west. No hidden east shift is earned.
   if(necessaryMaxY-r<=stemPlan[3]&&minY+r>=stemPlan[1]&&necessaryMaxX-r<stemPlan[2]+setting){
    necessaryMaxX=Math.min(necessaryMaxX,stemPlan[0]-r-setting)
    if(minX<=necessaryMaxX&&minY<=necessaryMaxY&&necessaryMaxX<=turnPlan[2]&&minY>=turnPlan[1]){
     const minimumReachToFarCornerMm=Math.hypot(turnPlan[2]-necessaryMaxX,minY-turnPlan[1],dz),eastTerm=limit**2-(minY-turnPlan[1])**2-dz**2
     outerReachTranslationBound={necessaryWorkerCentreBoundsMm:[minX,minY,necessaryMaxX,necessaryMaxY],minimumReachToFarCornerMm,bestPossibleReserveMm:limit-minimumReachToFarCornerMm,
      necessaryWorkerXAtMinimumYForOuterReachMm:eastTerm>=0?turnPlan[2]-Math.sqrt(eastTerm):null,impossible:minimumReachToFarCornerMm>limit,
      scope:'Necessary bound from floor reserve, mouth reach, horizontal escape-start separation and stem/worker rectangle clearance. Negative best bound defeats all stationary centres in this territory for reaching the whole turn reserve, not actual tool fit.'}
    }
   }
  }
 }
 const maxOuterXDistance=Math.max(Math.abs(turnPlan[0]-hall.worker.centreMm[0]),Math.abs(turnPlan[2]-hall.worker.centreMm[0]))
 const outerSetbackTerm=limit**2-maxOuterXDistance**2-dz**2
 const setbackInterval=outerSetbackTerm>=0?[hall.worker.centreMm[1]-Math.sqrt(outerSetbackTerm)-baseTurn[1],hall.worker.centreMm[1]+Math.sqrt(outerSetbackTerm)-baseTurn[3]]:null
 const outerReachSetbackSensitivity=setbackInterval&&setbackInterval[1]!>=Math.max(0,setbackInterval[0]!)?{
  minimumSetbackMm:Math.max(0,setbackInterval[0]!),maximumSetbackMm:setbackInterval[1]!,minimumWholeMmSetback:Math.ceil(Math.max(0,setbackInterval[0]!)),
  scope:'Outer box reach interval for this unchanged worker only. Replay all other stem, turn, escape and support reserves at new setbacks; no actual tool requirement inferred.'
 }:null
 const localIssues:string[]=[]
 if(hall.alternate.status!=='CONDITIONAL_SIMULTANEOUS_PLAN_RESERVATION')localIssues.push('IAS_DIRECT_HALL_LOCAL_PRESENTATION_REJECTED')
 if(fixedReserve===null||fixedReserve<setting)localIssues.push('IAS_DIRECT_HALL_GLOBAL_ROUTE_RESERVE_REJECTED')
 if(stemNear.length!==1||!stemNear[0]!.intentionalEntry)localIssues.push('IAS_DIRECT_HALL_STEM_OBSTACLE_OR_ENTRY_REJECTED')
 if(turnNear.some(o=>o.gapMm<setting))localIssues.push('IAS_DIRECT_HALL_TURN_OBSTACLE_REJECTED')
 if((!commonSupportScreen&&!separateContinuationScreen)||!contains(g.floorBayMm,turnPlan))localIssues.push('IAS_DIRECT_HALL_TURN_SUPPORT_PLAN_REJECTED')
 if(stemEscape.reserveMm<setting||turnEscape.reserveMm<setting||stemWorkerGap<setting||turnWorkerGap<setting)localIssues.push('IAS_DIRECT_HALL_STEM_OR_TURN_SIMULTANEOUS_RESERVE_REJECTED')
 if(stockReach.reserveMm<0)localIssues.push('IAS_DIRECT_HALL_STOCK_CENTRELINE_REACH_REJECTED')
 const result={
  schema:'ias-direct-hall-lighting-result/1' as const,
  source:{native:native.source,turn,trial,priorGeometryFindings:hall.source.priorGeometryFindings,currentGeometryDigest:hall.source.currentGeometryDigest},
  globalRoute:{recordedSourceScope:native.existing.scope,recordedSourcePointsMm:native.existing.points,recordedSourceReserveMm:native.existing.recordedReserveMm,
   recordedSourcePass:native.existing.recordedPass,comparisonPointCount:path.length,comparisonPointsMm:path,
   editedTail:{index:i,oldYMm:a[1],candidateYMm:trial.tailYMm},startRailReserveMm:hall.alternate.startRailReserveMm,
   fixedReserveMm:fixedReserve,controlling:hall.alternate.fixed.controlling,projectTargetMm:setting,
   reserveBeyondProjectTargetMm:fixedReserve===null?null:fixedReserve-setting,
   scope:'Candidate whole-path direct segment/rectangle sweep with source body proxy and unchanged HAD reserved obstacles; the declared project reserve target is not a revised protected-route check.'},
  hall,
  workerEscape:{circularBodyReserveMm:hall.alternate.workerEscapeReserveMm,circularBodyStatus:hall.alternate.workerEscapeReserveMm>=setting?'BODY_PROXY_RESERVE_SCREEN_ONLY' as const:'BODY_PROXY_RESERVE_REJECTED' as const,
   rectangularWorkReservation:{...rectangularWorkEscape,planMm:workerPlan,minimumFixedObstacle:rectangularWorkFixed[0]??null,issues:rectangularWorkIssues,status:rectangularWorkIssues.length?'RECTANGULAR_WORK_RESERVATION_REJECTED' as const:'RECTANGULAR_WORK_RESERVATION_PLAN_SCREEN_ONLY' as const},
   combinedRectangularStatus:localIssues.length||rectangularWorkIssues.length?'COMBINED_RECTANGULAR_PLAN_REJECTED' as const:'COMBINED_RECTANGULAR_PLAN_SCREEN_ONLY' as const,
   rectangularWorkLandingSensitivity,
   scope:'Distinct exact sweep against a circular worker body proxy and the enclosing rectangular work reservation; the latter is not a measured tool envelope. A positive circular proxy does not admit a simultaneous rectangular reservation.'},
  stem:{planMm:stemPlan,floorSupportPlanMm:floorSupport,nearObstacles:stemNear,escape:stemEscape,workerRectangleGapMm:stemWorkerGap,
   intentionalTrimEntryMm:expectedTrimEntry,actualSleeveSealAndSupportQualified:false},
  turn:{basePlanMm:baseTurn,translatedPlanMm:turnPlan,setbackMm:trial.turnSetbackMm,controllingObstacle:turnNear[0]??null,nearObstacles:turnNear.filter(o=>o.gapMm<setting),
   stemOverlapMm:stemToTurnOverlap,stemOverlapMm2:area(stemToTurnOverlap),floorSupportOverlapMm:floorSupportToTurnOverlap,floorSupportOverlapMm2:area(floorSupportToTurnOverlap),
   escape:turnEscape,workerRectangleGapMm:turnWorkerGap,stockCentreline:{mouthMm:[x,f,z],bendStartMm:[...turnStart,z],bendEndMm:[...turnEnd,z],arcCentreMm:[x+radius,turnStart[1],z],bendRadiusMm:radius,outgoingTangentEndMm:[...outgoingEnd,z],reach:stockReach},
   outerReservationReach:outerEnvelopeReach,outerReachTranslationBound,outerReachSetbackSensitivity,axialTransfer,supportMode,axialSeparationMm,continuation,separateContinuationScreen,outerReservationReachIsToolFit:false,actualToolCaptureCradleAndMovingSupportQualified:false},
  sensitivities:{workerEscapeReserveMm:hall.alternate.workerEscapeReserveMm,optionalWorkerEscape30MmComparison:hall.alternate.workerEscapeReserveMm>=30,
   scope:'Optional 30 mm worker/escape robustness diagnostic only; not a pass requirement or a changed protected/circuit check.'},
  issues:localIssues,status:localIssues.length?'GEOMETRY_REJECTED' as const:'CONDITIONAL_DIRECT_HALL_CIRCULAR_BODY_RESERVATION' as const,
  protectedRouteAcceptance:false,constructionAcceptance:false,physicalAcceptance:false,sourceAdopted:false,completeFittedMovingEnvelopeQualified:false,
  minimumWholeClearanceMm:null,unsupportedStateCount:null,
  holds:['Caller-provided turn witness source ID, applicability digest and selected occupied identity must correspond; the binding check is equality of caller-provided identifiers, not authentication of independent evidence.',
   'The overall conditional body status refers only to the circular source proxy, not the rectangular field: use the separate whole-route rectangle result. No tool storage in the route or emergency release credit.',
   'Both the full original protected route and its recorded reserve remain the source; the edited horizontal tail and stair landing are unadopted trial geometry only.',
   'Exact stem/turn plan overlap or separated straight continuation is a plan comparison, not an actual support, split gland/cover or temporary capture assembly. The crossing intersects source trim and requires its own approved retained boundary details.',
   'Centreline reach is conditional on a declared stationary proxy. Actual hand/tool/stock presentation, support loads, moving and reverse handling, vertical clearances, substrate, seals and safe circuit isolation remain unresolved.']
 }
 return {...result,applicabilityDigest:sha256SemanticFingerprint(result)}
}
