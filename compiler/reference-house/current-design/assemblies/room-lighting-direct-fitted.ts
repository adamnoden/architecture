import {sha256SemanticFingerprint} from '../../../core/identity.js'
import {compareRoomLightingFittedStation,type FittedStationChoice,type FittedStationSource} from './room-lighting-fitted-station.js'
import {compareRoomLightingService,screenStraightReceiverPlan} from './room-lighting-service.js'
import {hallSegmentRectangleDistance} from './room-lighting-hall-access.js'
import type {readBoundOccupiedServices} from '../occupied-services.js'

type V=readonly number[]
type XY=readonly[number,number]
type Box=readonly[number,number,number,number]
type Obstacle={readonly id:string;readonly box:V}
export interface NativeStudyDoor {
 readonly rough:V;readonly checkedFramePieces:readonly V[];readonly hinge:V;readonly leaf:V
 readonly bodyRadius:number;readonly forearmRadius:number;readonly handleAlong:number;readonly handleFaceOffset:number
 readonly bodyKnots:readonly V[];readonly continuousBodyLowerBound:number;readonly continuousArmLowerBound:number;readonly continuousReachUpperBound:number;readonly pass:boolean
}
export interface DirectFittedSource {
 readonly fitted:FittedStationSource
 readonly bindingDigest:string
 readonly waterReplanBlob:string
 readonly door:NativeStudyDoor
 /** Historical nominal approach is a separate, deliberately stricter screen.
  * Native inward sweep is not inferred from the earlier outward label. */
 readonly legacyApproachBoxes:readonly V[]
}
export interface DirectFittedChoice {
 readonly crossingXZMm:V
 readonly workerCentreMm:V
 readonly floorLampDeltaMm:V
 readonly chairDeltaMm:V
 readonly frontParkingOffsetMm?:number // Study-side project handling requirement, not hardware
}
const finite=(a:V,n:number)=>a.length===n&&a.every(Number.isFinite)
const boxValid=(a:V)=>finite(a,4)&&a[2]!>a[0]!&&a[3]!>a[1]!
const bounds=(a:V):Box=>{if(!boxValid(a))throw TypeError('IAS_DIRECT_FITTED_BOX_INVALID');return[a[0]!,a[1]!,a[2]!,a[3]!]}
const xy=(a:V):XY=>{if(!finite(a,2))throw TypeError('IAS_DIRECT_FITTED_XY_INVALID');return[a[0]!,a[1]!]}
const gap=(a:V,b:V)=>Math.hypot(Math.max(a[0]!-b[2]!,b[0]!-a[2]!,0),Math.max(a[1]!-b[3]!,b[1]!-a[3]!,0))
const pd=(p:V,b:V)=>Math.hypot(Math.max(b[0]!-p[0]!,p[0]!-b[2]!,0),Math.max(b[1]!-p[1]!,p[1]!-b[3]!,0))
const distance=(a:V,b:V)=>Math.hypot(...a.map((v,i)=>v-b[i]!))
const move=(b:V,delta:V):Box=>[b[0]!+delta[0]!,b[1]!+delta[1]!,b[2]!+delta[0]!,b[3]!+delta[1]!]
const expand=(b:V,n:number):Box=>[b[0]!-n,b[1]!-n,b[2]!+n,b[3]!+n]
const enclosing=(a:V,b:V):Box=>[Math.min(a[0]!,b[0]!),Math.min(a[1]!,b[1]!),Math.max(a[2]!,b[2]!),Math.max(a[3]!,b[3]!)]
const positive=(n:number)=>Number.isFinite(n)&&n>0
function validateDoor(d:NativeStudyDoor){
 if(!d.pass||!finite(d.hinge,2)||!finite(d.rough,2)||d.rough[1]!<=d.rough[0]!||!finite(d.leaf,2)||!d.leaf.every(positive)||!d.checkedFramePieces.length||!d.checkedFramePieces.every(f=>finite(f,4)&&positive(f[2]!)&&positive(f[3]!))||![d.bodyRadius,d.forearmRadius,d.handleAlong,d.handleFaceOffset].every(positive)||d.handleAlong>d.leaf[0]!||
 !d.bodyKnots.every(k=>finite(k,3))||d.bodyKnots.length<2||d.bodyKnots[0]![0]!==0||d.bodyKnots.at(-1)![0]!==90||d.bodyKnots.slice(1).some((k,i)=>k[0]!<=d.bodyKnots[i]![0]!)||![d.continuousBodyLowerBound,d.continuousArmLowerBound,d.continuousReachUpperBound].every(positive))throw TypeError('IAS_DIRECT_FITTED_NATIVE_DOOR_INVALID')
}
export function readDirectFittedSource(fitted:FittedStationSource,native:ReturnType<typeof readBoundOccupiedServices>,expectedBindingDigest:string,legacyApproachBoxes?:readonly V[]):DirectFittedSource{
 const waterReplanBlob=native.binding.inputReceiptIdentities['project/had/studies/water-replan.json']
 if(native.binding.digest!==expectedBindingDigest||!waterReplanBlob)throw Error('IAS_DIRECT_FITTED_OCCUPIED_BINDING_MISMATCH')
 const door=(native.house.model as unknown as {studyDoorOperation?:NativeStudyDoor}).studyDoorOperation
 if(!door)throw Error('IAS_DIRECT_FITTED_NATIVE_DOOR_UNAVAILABLE')
 validateDoor(door)
 if(door.rough.some((n,i)=>n!==fitted.doorRoughXMm[i]))throw Error('IAS_DIRECT_FITTED_DOOR_ROUGH_MISMATCH')
 const [x0,x1]=door.rough,studyY=fitted.finishFacesYMm[0]!
 return{fitted,bindingDigest:expectedBindingDigest,waterReplanBlob,door,legacyApproachBoxes:legacyApproachBoxes??[[x0!,studyY-(x1!-x0!),x1!,studyY]]}
}

/** Native HAD inward hinge trajectory; conservative leaf capsule and moving
 * person/forearm against each new stationary plan rectangle. Exact segment
 * distance at samples, lower bounds by maximum endpoint motion over half a
 * step; both handle faces at handover. Source operation itself is not adopted
 * by this study, nor a replacement for the native whole-house proof. */
export function screenDirectStationNativeDoor(d:NativeStudyDoor,targets:readonly Obstacle[],setting:number){
 validateDoor(d)
 if(!positive(setting)||!targets.length||!targets.every(t=>t.id&&boxValid(t.box)))throw TypeError('IAS_DIRECT_FITTED_DOOR_SCREEN_INVALID')
 const hinge=xy(d.hinge),w=d.leaf[0]!,half=d.leaf[1]!/2,step=.1
 const bodySpeed=Math.max(...d.bodyKnots.slice(1).map((b,i)=>distance(b.slice(1),d.bodyKnots[i]!.slice(1))/(b[0]!-d.bodyKnots[i]![0]!)))
 const leafBound=w*Math.PI/180*step/2
 const armBound=Math.max(bodySpeed,Math.hypot(d.handleAlong,d.handleFaceOffset)*Math.PI/180)*step/2
 const bodyBound=bodySpeed*step/2
 const frames=d.checkedFramePieces.map((p,i)=>({id:'native-frame-'+i,box:[p[0]!,p[1]!,p[0]!+p[2]!,p[1]!+p[3]!]}))
 const samples=targets.map(t=>({id:t.id,box:t.box,leafSampleMm:Infinity,bodySampleMm:Infinity,armSampleMm:Infinity,frameGapMm:Math.min(...frames.map(f=>gap(t.box,f.box)))}))
 for(let k=0;k<=900;k++){
  const a=k/10,t=a*Math.PI/180,u=[Math.cos(t),-Math.sin(t)],n=[-Math.sin(t),-Math.cos(t)]
  const tip:XY=[hinge[0]+w*u[0]!,hinge[1]+w*u[1]!]
  const i=d.bodyKnots.findIndex((p,i)=>i<d.bodyKnots.length-1&&a>=p[0]!&&a<=d.bodyKnots[i+1]![0]!)
  if(i<0)throw Error('IAS_DIRECT_FITTED_BODY_KNOT_UNAVAILABLE')
  const p=d.bodyKnots[i]!,q=d.bodyKnots[i+1]!,f=(a-p[0]!)/(q[0]!-p[0]!)
  const body:XY=[p[1]!+f*(q[1]!-p[1]!),p[2]!+f*(q[2]!-p[2]!)]
  const grips=(a===45?[1,-1]:[a<45?1:-1]).map(sign=>[hinge[0]+d.handleAlong*u[0]!+sign*d.handleFaceOffset*n[0]!,hinge[1]+d.handleAlong*u[1]!+sign*d.handleFaceOffset*n[1]!] as XY)
  for(const s of samples){
   const b=bounds(s.box)
   s.leafSampleMm=Math.min(s.leafSampleMm,hallSegmentRectangleDistance(hinge,tip,b)-half)
   s.bodySampleMm=Math.min(s.bodySampleMm,pd(body,b)-d.bodyRadius)
   s.armSampleMm=Math.min(s.armSampleMm,...grips.map(g=>hallSegmentRectangleDistance(body,g,b)-d.forearmRadius))
  }
 }
 const checks=samples.map(s=>({...s,leafLowerBoundMm:s.leafSampleMm-leafBound,bodyLowerBoundMm:s.bodySampleMm-bodyBound,armLowerBoundMm:s.armSampleMm-armBound,
  minimumLowerBoundMm:Math.min(s.leafSampleMm-leafBound,s.bodySampleMm-bodyBound,s.armSampleMm-armBound,s.frameGapMm)}))
 return {stepDegrees:step,boundsMm:{leaf:leafBound,person:bodyBound,forearm:armBound},checks,requiredGapMm:setting,
  status:checks.some(s=>s.minimumLowerBoundMm<setting)?'NATIVE_INWARD_GEOMETRY_REJECTED' as const:'NATIVE_INWARD_OPERATION_SCREEN_ONLY' as const,
  actualDoorHardwareQualified:false,actualConcurrentPersonsQualified:false,
  scope:'Replays native inward door rotation, both 45 degree handover grips and body knots against the newly proposed work envelopes; no actual door, force, emergency escape or other side-of-door release.'}
}

/** Whole direct station moves to crossing, rather than an extra 350 mm lateral
 * concealed or open carrier. The old comparison is unchanged. Authored furniture
 * deltas and signed posture are explicit unadopted sensitivity inputs. */
export function compareRoomLightingDirectFitted(s:DirectFittedSource,c:FittedStationChoice,q:DirectFittedChoice){
 const b=s.fitted,d=s.door,setting=c.requirements.supportClearanceMm
 validateDoor(d)
 if(!s.bindingDigest||!s.waterReplanBlob||!s.legacyApproachBoxes.length||!s.legacyApproachBoxes.every(boxValid)||![q.crossingXZMm,q.workerCentreMm,q.floorLampDeltaMm,q.chairDeltaMm].every(v=>finite(v,2))||d.rough.some((n,i)=>n!==b.doorRoughXMm[i])||!positive(setting))throw TypeError('IAS_DIRECT_FITTED_SOURCE_INVALID')
 const dx=q.crossingXZMm[0]!-b.crossingXZMm[0]!,x=q.crossingXZMm[0]!,z=q.crossingXZMm[1]!,dy=0
 const floor=b.occupied.find(o=>o.id==='candidate-floor-lamp-base'),chair=b.occupied.find(o=>o.id==='study-chair')
 if(!floor||!chair)throw Error('IAS_DIRECT_FITTED_RETAINED_FURNITURE_MISSING')
 const occupied=b.occupied.map(o=>({id:o.id,box:o.id===floor.id?move(o.box,q.floorLampDeltaMm):o.id===chair.id?move(o.box,q.chairDeltaMm):o.box}))
 const newFloor=occupied.find(o=>o.id===floor.id)!,newChair=occupied.find(o=>o.id===chair.id)!
 const candidateSourceId=sha256SemanticFingerprint({predecessor:b,door:d,bindingDigest:s.bindingDigest,waterReplanBlob:s.waterReplanBlob,legacyApproachBoxes:s.legacyApproachBoxes,choice:q})
 const shifted:FittedStationSource={...b,sourceId:candidateSourceId,crossingXZMm:q.crossingXZMm,reservedStationPlanMm:move(b.reservedStationPlanMm,[dx,dy]),occupied,
  floorConnectionMm:[b.floorConnectionMm[0]!+q.floorLampDeltaMm[0]!,b.floorConnectionMm[1]!+q.floorLampDeltaMm[1]!,b.floorConnectionMm[2]!]}
 // Predecessor comparator only supports its own positive tangent offset. Keep
 // that posture as an adverse separate witness, not the new signed posture.
 const conventional=compareRoomLightingFittedStation(shifted,c),m=conventional.station.directMounted
 const direct=compareRoomLightingService({sourceId:candidateSourceId,stationId:'IAS/STUDY/relocated-direct-low',outlet:m.outlet,inward:[0,-1],roomBands:b.roomBands,occupied,ceilingZ:b.ceilingZ,operatorCentre:q.workerCentreMm},b.applianceComponents)
 const centreDomain=m.pinCentreDomain.centreDomainMm
 const shoulder=[...q.workerCentreMm,b.applianceComponents.kneelingShoulderMm]
 const corners=[centreDomain[0]!,centreDomain[3]!].flatMap(i=>[centreDomain[1]!,centreDomain[4]!].flatMap(j=>[centreDomain[2]!,centreDomain[5]!].map(k=>[i,j,k])))
 const pinReach=b.applianceComponents.reachLimitMm-Math.max(...corners.flatMap(p=>[distance(p,shoulder),distance([p[0]!,p[1]!-b.applianceComponents.plugDrawMm,p[2]!],shoulder)]))
 const workerReceiverGap=gap(direct.operatorPlanMm,conventional.fixedFeed.roomReceiver.planMm)
 const legacyDoorApproachGap=Math.min(...s.legacyApproachBoxes.map(o=>gap(direct.operatorPlanMm,o)))
 const defaultDoorApproachGap=Math.min(...s.legacyApproachBoxes.map(o=>gap(m.appliance.operatorPlanMm,o)))
 const screen=(id:string,box:V,obstructions:readonly Obstacle[]=occupied)=>({...screenStraightReceiverPlan((box[0]!+box[2]!)/2,[box[1]!,box[3]!],box[2]!-box[0]!,setting,obstructions,b.roomBands),id})
 const floorField=screen(floor.id,newFloor.box,occupied.filter(o=>o.id!==floor.id)),chairField=screen(chair.id,newChair.box,occupied.filter(o=>o.id!==chair.id))
 // Rectangular conservative complete catalogue assembly as front part rather
 // than inventing a slimmer removable panel. The old normal draw is a project
 // requirement. Park it laterally on an independent rest, clear of receiver.
 const drawBody=move(m.bodyPlanMm,[0,-b.frontDrawRequirementMm])
 const parkingOffset=q.frontParkingOffsetMm??-150
 if(!Number.isFinite(parkingOffset)||parkingOffset===0)throw TypeError('IAS_DIRECT_FITTED_PARKING_OFFSET_INVALID')
 const parkedBody=move(drawBody,[parkingOffset,0]),restPlan=expand(parkedBody,setting)
 const movePlan=enclosing(m.bodyPlanMm,enclosing(drawBody,parkedBody))
 const restField=screen('proposed-front-rest',restPlan),frontTransit=screen('complete-catalogue-front-bound',movePlan)
 const restReceiverGap=gap(restPlan,conventional.fixedFeed.roomReceiver.planMm),restWorkerGap=gap(restPlan,direct.operatorPlanMm)
 const frontTransitWorkerGap=gap(movePlan,direct.operatorPlanMm)
 const native=screenDirectStationNativeDoor(d,[
  {id:'direct-body',box:m.bodyPlanMm},{id:'pin-access-domain',box:m.pinCentreDomain.planAccess.planMm},{id:'study-worker',box:direct.operatorPlanMm},
  {id:'214-mm-receiver',box:conventional.fixedFeed.roomReceiver.planMm},{id:'front-rest',box:restPlan},{id:'front-transit',box:movePlan},
  newFloor,newChair
 ],setting)
 const defaultDoor=screenDirectStationNativeDoor(d,[{id:'predecessor-positive-tangent-worker',box:m.appliance.operatorPlanMm}],setting)
 // Native inside operation ends at the closed-pose knot. Move to the
 // work position only after closure; reverse to that knot before opening.
 // A route is charged as a full square body extrusion, not sampled centres.
 const accessPath=[d.bodyKnots[0]!.slice(1),[d.bodyKnots[0]![1]!,q.workerCentreMm[1]!],q.workerCentreMm]
 const r=b.applianceComponents.operatorRadiusMm
 const workingObstructions=[...occupied,{id:'receiver-reservation',box:conventional.fixedFeed.roomReceiver.planMm},{id:'parked-front-rest-reservation',box:restPlan},{id:'station-body',box:m.bodyPlanMm}]
 const closedHinge=xy(d.hinge),closedTip:XY=[closedHinge[0]+d.leaf[0]!,closedHinge[1]]
 const frameBoxes=d.checkedFramePieces.map(p=>[p[0]!,p[1]!,p[0]!+p[2]!,p[1]!+p[3]!])
 const accessStrips=accessPath.slice(1).map((p,i)=>{
  const a=accessPath[i]!,swept:Box=[Math.min(a[0]!,p[0]!)-r,Math.min(a[1]!,p[1]!)-r,Math.max(a[0]!,p[0]!)+r,Math.max(a[1]!,p[1]!)+r]
  const frameGapMm=Math.min(...frameBoxes.map(f=>gap(swept,f)))
  const closedLeafGapMm=hallSegmentRectangleDistance(closedHinge,closedTip,swept)-d.leaf[1]!/2
  return {from:a,to:p,field:screen('worker-closed-door-access-'+i,swept,workingObstructions),frameGapMm,closedLeafGapMm}
 })
 const accessRejected=accessStrips.some(t=>t.field.status==='REJECTED'||t.frameGapMm<setting||t.closedLeafGapMm<setting)
 const issues:string[]=[]
 if(direct.issues.length)issues.push(...direct.issues)
 if(pinReach<0||m.pinCentreDomain.planAccess.status==='REJECTED'||m.pinCentreDomain.accessZRangeMm[0]!<setting||b.ceilingZ-m.pinCentreDomain.accessZRangeMm[1]!<setting)issues.push('IAS_DIRECT_FITTED_PIN_DOMAIN_REJECTED')
 if(m.lead.reserveMm<0||m.lead.clearance.some(o=>o.gapMm<setting))issues.push('IAS_DIRECT_FITTED_LEAD_REJECTED')
 if(floorField.status==='REJECTED'||chairField.status==='REJECTED')issues.push('IAS_DIRECT_FITTED_FURNITURE_EDIT_REJECTED')
 if(workerReceiverGap<setting||conventional.fixedFeed.roomReceiver.status==='REJECTED')issues.push('IAS_DIRECT_FITTED_WORKER_RECEIVER_REJECTED')
 if(restField.status==='REJECTED'||frontTransit.status==='REJECTED'||restReceiverGap<setting||restWorkerGap<setting||frontTransitWorkerGap<setting)issues.push('IAS_DIRECT_FITTED_FRONT_REST_REJECTED')
 if(accessRejected)issues.push('IAS_DIRECT_FITTED_WORKER_ACCESS_PATH_REJECTED')
 if(native.status==='NATIVE_INWARD_GEOMETRY_REJECTED')issues.push('IAS_DIRECT_FITTED_NATIVE_DOOR_REJECTED')
 if(conventional.station.rearPort.status==='REAR_PORT_ABSENT'||conventional.station.rearPort.status==='PORT_ALIGNMENT_REJECTED'||m.bodyAndFrontDraw.status==='REJECTED'||conventional.station.issues.includes('IAS_FITTED_STATION_RESERVATION_REJECTED')||conventional.station.issues.includes('IAS_FITTED_STATION_BODY_DRAW_REJECTED'))issues.push('IAS_DIRECT_FITTED_BODY_OR_PORT_REJECTED')
 if(conventional.fixedFeed.issues.some(i=>i!=='IAS_CONVENTIONAL_FIXED_FEED_CURRENT_MOUTH_REJECTED'))issues.push('IAS_DIRECT_FITTED_FEED_TRIAL_REJECTED')
 const result={
  schema:'ias-room-direct-fitted/1',source:{predecessorId:b.sourceId,candidateSourceId,bindingDigest:s.bindingDigest,waterReplanBlob:s.waterReplanBlob,nativeDoor:d,legacyApproachBoxes:s.legacyApproachBoxes,priorFindings:'WITHDRAWN_FOR_AUTHORED_COMPARISON'},
  choice:q,previousCrossingXZMm:b.crossingXZMm,relocatedCrossingXZMm:q.crossingXZMm,shiftedStationMm:dx,roomSideFixedCarrierLateralMm:0,scope:'Compare entire ordinary rear-entry station relocated with the low crossing; authored furniture sensitivity and signed worker are not adopted.',
  product:{reference:conventional.station.component,outlet:m.outlet,bodyPlanMm:m.bodyPlanMm,bodyZRangeMm:m.bodyZRangeMm,fixedBackboxPlanMm:m.fixedBackboxPlanMm,bodyAndFrontDraw:m.bodyAndFrontDraw,rearPort:conventional.station.rearPort,bodyQualified:false,internalBodyDepthMm:conventional.station.internalBodyDepthMm,terminalToolEnvelopeMm:conventional.station.terminalToolEnvelopeMm},
  furniture:{floorBeforeMm:floor.box,floorAfterMm:newFloor.box,chairBeforeMm:chair.box,chairAfterMm:newChair.box,floorField,chairField,sourceAdopted:false},
  appliance:{comparison:direct,pinCentreDomainMm:centreDomain,pinCentreAccess:m.pinCentreDomain.planAccess,pinReachReserveMm:pinReach,actualPinCentreMm:null,lead:m.lead,nominalLeadOnly:true},
  defaultPositiveWorker:{centreMm:m.appliance.operatorCentreMm,planMm:m.appliance.operatorPlanMm,legacyDoorApproachGapMm:defaultDoorApproachGap,nativeDoor:defaultDoor,status:'PREDECESSOR_POSTURE_NOT_TRANSFERRED'},
  legacyApproach:{gapMm:legacyDoorApproachGap,requiredGapMm:setting,status:legacyDoorApproachGap<setting?'LEGACY_FULL_APPROACH_REJECTED':'LEGACY_FULL_APPROACH_SCREEN_ONLY',scope:'Earlier outward nominal label not the native inward operation. Keep broad proxy conflict explicit; do not promote native operation screen to emergency egress.'},
  nativeDoor:native,
  workerAccess:{pathMm:accessPath,reversePathMm:[...accessPath].reverse(),strips:accessStrips,status:accessRejected?'CLOSED_DOOR_ACCESS_REJECTED':'CLOSED_DOOR_ACCESS_SCREEN_ONLY',requiresNativeClosedPose:true,actualFirstOpeningQualified:false,emergencyEgressQualified:false,scope:'Enter through independently qualified door procedure, close to native body knot, move on explicit path, leave in reverse before reopening. Entire square worker swept against stationary furniture, receiver/parked rest and closed leaf/frame. Actual hardware, door forces, simultaneous loaded support and safe exit remain unqualified.'},
  frontRest:{drawBodyPlanMm:drawBody,parkedBodyPlanMm:parkedBody,parkedBodyZRangeMm:m.bodyZRangeMm,frontTransit,restPlanMm:restPlan,restField,restReceiverGapMm:restReceiverGap,restWorkerGapMm:restWorkerGap,frontTransitWorkerGapMm:frontTransitWorkerGap,physicalRestSupplied:false,coverReleaseQualified:false,scope:'Project positive support/capture demand only. Independently supported front during normal and lateral draw; after independent parked rest engaged, any transit support must wholly clear the receiver. No product, fixing, support mass, load or tool envelope inferred.'},
  supply:{...conventional.fixedFeed,workerReceiverGapMm:workerReceiverGap,upstreamBoard:conventional.upstreamBoard,
   reverseSequence:[
    {state:'isolated and unplugged',support:'Lamp rests independently; fixed station backing and upstream restraints remain engaged. Prove isolation by actual authorised method before access.'},
    {state:'front engaged and disconnected',support:'Independent positive temporary front rest engaged before final front fixing release; no conductor carries front mass; actual terminal tool/tails and rest held.'},
    {state:'front received separately',support:'Full normal and lateral draw envelope to separate parked rest; confirm its independent retention before retracting all transit support from the axial strip.'},
    {state:'old cable captured',support:'Independent near/far axial restraints both sides; positive overlapping handoff before releasing any permanent cable restraint. Consume retired cable into a separate supported rest; no implied recoverability.'},
    {state:'new continuous raw cable presented',support:'Use the same clear 214 mm corridor in reverse direction with both side restraints overlapping; existing Ø14 same-section fails, Ø16 is unapproved trial and actual protective head absent.'},
    {state:'new cable secured and front reinstated',support:'Re-establish actual permanent cable supports, terminations, protective conductor, closure and seals; use the same separately held front-rest route in reverse, maintain support until the final fixing retains front independently. Actual isolation and circuit/electrical verification required before service.'}
   ],permanentSupportsQualified:false,reverseFittedSequenceQualified:false},
  issues,status:issues.length?'DIRECT_PLAN_REJECTED':'DIRECT_CONDITIONAL_PLAN_RESERVATION',
  materialAdmission:false,hallAcceptance:false,protectedRouteAcceptance:false,minimumWholeClearanceMm:null,unsupportedStateCount:null,physicalAcceptance:false,ownerAcceptance:false
 }
 return {...result,applicabilityDigest:sha256SemanticFingerprint({source:s,components:c,choice:q,result})}
}
