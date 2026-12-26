import { sha256SemanticFingerprint } from '../../../core/identity.js'
import { compareRoomLightingService, screenStraightReceiverPlan, type RoomLightingServiceComponents } from './room-lighting-service.js'
import type { readStudyLightingSection } from '../../../../project/ias/studies/study-lighting-occupied-section.js'
import type { deriveStudyRoomLightingService } from '../../../../project/ias/studies/room-lighting-service.js'

type V=readonly number[]
type Obstacle={readonly id:string;readonly box:V}
type Ref={readonly url:string;readonly model:string}
export interface FittedStationSource {
 readonly sourceId:string; readonly crossingXZMm:V; readonly finishFacesYMm:V; readonly reservedStationPlanMm:V
 readonly mouthMm:number; readonly radialAllowanceMm:number; readonly roomBands:readonly V[]; readonly occupied:readonly Obstacle[]
 readonly ceilingZ:number; readonly operatorOffsetsMm:V; readonly applianceComponents:RoomLightingServiceComponents
 readonly floorConnectionMm:V; readonly leadAllowanceMm:number; readonly suppliedLeadMm:number
 readonly retainedMI:{readonly stockDiameterMm:number;readonly capEnvelopeMm:V}
 readonly doorRoughXMm:V; readonly frontDrawRequirementMm:number; readonly receiverWidthMm:number
 readonly hallOccupied:readonly Obstacle[]
 readonly board:{readonly stationXYWHMm:V;readonly workingFieldXYWHMm:V;readonly incoming:{readonly id:string;readonly path:readonly V[]};readonly dryDistribution:{readonly id:string;readonly path:readonly V[]};readonly retainedWays:readonly {readonly way:string;readonly article:string;readonly ratedA:number}[];readonly obstacles:readonly Obstacle[]}
}
export interface FittedStationChoice {
 readonly schema:'ias-room-fitted-station/1'
 readonly socket:Ref & {readonly overallWHDMm:V;readonly backboxDepthMm:number|null;readonly fixingCentresMm:number;readonly knockoutDiameterMm:number;readonly knockoutCount:number;readonly rearKnockoutPresent:boolean|null;readonly technicalSheetUrl:string;readonly catalogueUrl:string;readonly backboxCatalogueUrl:string;readonly maxTerminalCapacity:string;readonly rearEntryOffsetXZMm:V|null;readonly internalBodyDepthMm:number|null;readonly independentFrontSupportEvidence:string|null}
 readonly alternateSocket:Ref & {readonly overallWHDMm:V;readonly rearKnockoutPresent:boolean|null;readonly rearEntryOffsetXZMm:V|null;readonly catalogueUrl:string}
 readonly adverseSocket:Ref & {readonly overallWHDMm:V;readonly backboxDepthMm:number;readonly rearKnockoutPresent:false;readonly technicalSheetUrl:string}
 readonly conventionalCable:Ref & {readonly mainSectionMm2:number;readonly cpcSectionMm2:number;readonly outerMaxWHMm:V;readonly minBendDiameterMultiple:number;readonly comparisonStock:readonly {readonly sectionMm2:number;readonly cpcSectionMm2:number;readonly outerMaxWHMm:V}[]}
 readonly requirements:{readonly trialEffectiveMouthMm:number;readonly targetPullHeadDiameterLengthMm:V;readonly inletTangentMm:number;readonly supportClearanceMm:number}
 readonly electricalEvidence:readonly Ref[]
}
const finite=(v:V,n:number)=>v.length===n&&v.every(Number.isFinite)
const positive=(v:V)=>v.every(n=>Number.isFinite(n)&&n>0)
const boxValid=(v:V)=>finite(v,4)&&v[2]!>v[0]!&&v[3]!>v[1]!
const gap=(a:V,b:V)=>Math.hypot(Math.max(a[0]!-b[2]!,b[0]!-a[2]!,0),Math.max(a[1]!-b[3]!,b[1]!-a[3]!,0))
const distance=(a:V,b:V)=>Math.hypot(...a.map((n,i)=>n-b[i]!))

/** Extract exact preceding source, not a hand-transcribed room. Caller has already
 * produced its service receipt from this section. No native compilation here. */
export function readFittedStationSource(s:ReturnType<typeof readStudyLightingSection>,r:ReturnType<typeof deriveStudyRoomLightingService>):FittedStationSource {
 const {basis,components,circuit,lighting}=s,design=components.circuitDesign
 if(r.source.roomKitCaseDigest!==basis.source.roomKitCaseDigest||r.source.occupiedBindingDigest!==basis.source.occupiedBindingDigest||r.source.circuitDesignDigest!==circuit.designDigest)throw Error('IAS_FITTED_STATION_PREDECESSOR_SOURCE_MISMATCH')
 const wall=basis.electrical.walls.find(w=>w.id==='study-L-north')
 if(!circuit.installation.sourceSupported)throw Error('IAS_FITTED_STATION_INSTALLATION_UNAVAILABLE')
 const guide=circuit.installation.guides.find(g=>g.wallId===wall?.id&&g.way===design.lighting.way)
 const feeder=circuit.feeders.find(f=>f.way===design.lighting.way)
 const floor=lighting.arrangements.find(r=>r.id==='portable')?.sources.find(f=>f.id==='floor-fill')
 if(!wall||!guide||!feeder||!floor)throw Error('IAS_FITTED_STATION_SOURCE_MISSING')
 if(r.sourceId!==sha256SemanticFingerprint({source:basis.source,circuit:circuit.designDigest,wall,room:basis.room,choice:r.choice}))throw Error('IAS_FITTED_STATION_PREDECESSOR_GEOMETRY_MISMATCH')
 const radius=components.floorLamp.baseDiameterMm/2,[fx,fy]=floor.positionMm
 const occupied=[...basis.room.occupied.map(([id,box])=>({id,box})),{id:'candidate-floor-lamp-base',box:[fx!-radius,fy!-radius,fx!+radius,fy!+radius]}]
 const hallWalls=basis.electrical.walls.filter(w=>w.id!==wall.id).map(w=>{
  const f=(w as typeof w&{finishedFaces?:V}).finishedFaces
  if(w.a[0]===w.b[0]){const x=f??[w.a[0]!-w.t/2,w.a[0]!+w.t/2];return{id:w.id,box:[x[0]!,Math.min(w.a[1]!,w.b[1]!),x[1]!,Math.max(w.a[1]!,w.b[1]!)]}}
  if(w.a[1]===w.b[1]){const y=f??[w.a[1]!-w.t/2,w.a[1]!+w.t/2];return{id:w.id,box:[Math.min(w.a[0]!,w.b[0]!),y[0]!,Math.max(w.a[0]!,w.b[0]!),y[1]!]}}
  throw Error('IAS_FITTED_STATION_HALL_WALL_UNAVAILABLE')
 })
 const e=basis.electrical
 if(!e.consumerStationXYWHMm||!e.consumerWorkingFieldXYWHMm||!e.incoming?.path?.length||!e.dryDistribution?.path?.length)throw Error('IAS_FITTED_STATION_BOARD_SOURCE_MISSING')
 const hallFurniture=basis.electrical.furnitureXYWHMm.map(([id,p])=>({id,box:[p[0]!,p[1]!,p[0]!+p[2]!,p[1]!+p[3]!]}))
 return {sourceId:r.sourceId,crossingXZMm:r.lowBoundary.crossingXZMm,finishFacesYMm:r.lowBoundary.finishFacesYMm,reservedStationPlanMm:r.localOpenRoute.stationPlanMm,
  mouthMm:guide.mouthClearMm,radialAllowanceMm:design.installation.guideEccentricityMm+design.installation.guideRadialClearanceMm,
  roomBands:basis.room.bands,occupied,ceilingZ:basis.room.ceilingZMm,operatorOffsetsMm:[r.choice.newStationOperatorTangentialOffsetMm,r.choice.operatorNormalOffsetMm],
  applianceComponents:{plugEnvelopeMm:design.applianceLead.plugEnvelopeMm,unpluggedPlugEnvelopeMm:design.applianceLead.unpluggedPlugEnvelopeMm,plugDrawMm:design.applianceLead.plugDrawMm,socketGripNormalMm:components.projectRequirements.socketGripNormalMm,operatorRadiusMm:design.applianceLead.operatorRadiusMm,reachLimitMm:design.applianceLead.reachLimitMm,clearanceMm:r.choice.minimumAccessGapMm,kneelingShoulderMm:design.installation.lowShoulderMm},
  floorConnectionMm:[fx!,fy!,0],leadAllowanceMm:lighting.leads.authoredSlackMm,suppliedLeadMm:components.floorLamp.leadLengthMm,retainedMI:{stockDiameterMm:feeder.cable.diameterMm,capEnvelopeMm:guide.capEnvelopeMm},
  doorRoughXMm:basis.room.door.rough,frontDrawRequirementMm:components.projectRequirements.panelRoomwardDrawMm,receiverWidthMm:r.choice.receiverWidthMm,hallOccupied:[...hallWalls,...hallFurniture],board:{stationXYWHMm:e.consumerStationXYWHMm,workingFieldXYWHMm:e.consumerWorkingFieldXYWHMm,incoming:{id:e.incoming.id,path:e.incoming.path},dryDistribution:{id:e.dryDistribution.id,path:e.dryDistribution.path},retainedWays:[design.lighting,design.socket].map(({way,article,ratedA})=>({way,article,ratedA})),obstacles:[...hallWalls,...hallFurniture].filter(o=>o.id!=='service-utility-electricalStation')}
 }
}

/** Compare a documented matched ordinary surface accessory; do not promote it
 * to fitted renewal until rear port, terminal, mounting, support and safety
 * evidence exist. A cable stock screen is not an approved installation. */
export function compareRoomLightingFittedStation(s:FittedStationSource,c:FittedStationChoice){
 const d=c.socket,k=c.conventionalCable,q=c.requirements
 if(c.schema!=='ias-room-fitted-station/1'||!s.sourceId||
 ![s.crossingXZMm,s.finishFacesYMm,s.operatorOffsetsMm,s.doorRoughXMm,s.retainedMI.capEnvelopeMm,k.outerMaxWHMm,q.targetPullHeadDiameterLengthMm].every(v=>finite(v,2))||
 !finite(s.floorConnectionMm,3)||!finite(d.overallWHDMm,3)||!positive([...d.overallWHDMm,d.fixingCentresMm,d.knockoutDiameterMm,d.knockoutCount,s.mouthMm,s.radialAllowanceMm,s.ceilingZ,s.suppliedLeadMm,s.frontDrawRequirementMm,s.receiverWidthMm,s.retainedMI.stockDiameterMm,...s.retainedMI.capEnvelopeMm,...s.operatorOffsetsMm,k.mainSectionMm2,k.cpcSectionMm2,...k.outerMaxWHMm,k.minBendDiameterMultiple,q.trialEffectiveMouthMm,...q.targetPullHeadDiameterLengthMm,q.inletTangentMm,q.supportClearanceMm])||
 !Number.isFinite(s.leadAllowanceMm)||s.leadAllowanceMm<0||!boxValid(s.reservedStationPlanMm)||!s.roomBands.length||!s.roomBands.every(boxValid)||![...s.occupied,...s.hallOccupied].every(o=>o.id&&boxValid(o.box))||
 s.finishFacesYMm[1]!<=s.finishFacesYMm[0]!||s.doorRoughXMm[1]!<=s.doorRoughXMm[0]!||(d.backboxDepthMm!==null&&(!Number.isFinite(d.backboxDepthMm)||d.backboxDepthMm<=0||d.backboxDepthMm>d.overallWHDMm[2]!))||
 !c.alternateSocket.model||!c.alternateSocket.url||!finite(c.alternateSocket.overallWHDMm,3)||!positive(c.alternateSocket.overallWHDMm)||!d.url||!d.model||!d.technicalSheetUrl||!d.backboxCatalogueUrl||!d.catalogueUrl||!c.adverseSocket.url||!c.adverseSocket.technicalSheetUrl||!finite(c.adverseSocket.overallWHDMm,3)||!positive(c.adverseSocket.overallWHDMm)||c.adverseSocket.rearKnockoutPresent!==false||!k.url||!k.model||!d.maxTerminalCapacity||!k.comparisonStock.every(t=>positive([t.sectionMm2,t.cpcSectionMm2,...t.outerMaxWHMm])&&finite(t.outerMaxWHMm,2))||
 (d.rearEntryOffsetXZMm!==null&&!finite(d.rearEntryOffsetXZMm,2))||(d.internalBodyDepthMm!==null&&(!Number.isFinite(d.internalBodyDepthMm)||d.internalBodyDepthMm<=0||d.internalBodyDepthMm>(d.backboxDepthMm??d.overallWHDMm[2]!))))throw TypeError('IAS_FITTED_STATION_INPUT_INVALID')
 const [x,z]=s.crossingXZMm,[studyY,hallY]=s.finishFacesYMm,[w,h,projection]=d.overallWHDMm
 const [xt,normal]=s.operatorOffsetsMm,wallSpan=hallY!-studyY!,bodyFace=studyY!-projection!,bodyPlan=[x!-w!/2,bodyFace,x!+w!/2,studyY!]
 if(s.reservedStationPlanMm[3]!==studyY||Math.abs((s.reservedStationPlanMm[0]!+s.reservedStationPlanMm[2]!)/2-x!)>1e-7)throw Error('IAS_FITTED_STATION_RESERVED_SOURCE_MISMATCH')
 const reservationWidth=s.reservedStationPlanMm[2]!-s.reservedStationPlanMm[0]!,reservationProjection=studyY!-s.reservedStationPlanMm[1]!
 const outlet=[x!,bodyFace,z!]
 const appliance=compareRoomLightingService({sourceId:s.sourceId,stationId:'IAS/STUDY/direct-low-conventional-matched-box',outlet,inward:[0,-1],roomBands:s.roomBands,occupied:s.occupied,ceilingZ:s.ceilingZ,operatorCentre:[x!+xt!,bodyFace-normal!]},s.applianceComponents)
 const bodyAndFrontDraw=screenStraightReceiverPlan(x!,[bodyFace-s.frontDrawRequirementMm,studyY!],w!,q.supportClearanceMm,s.occupied,s.roomBands)
 const bodyZRangeMm=[z!-h!/2,z!+h!/2]
 // Catalogue size is not socket pin-centre. Bound the whole outer body
 // and both face-depth extremes; fixed operator does not move with it.
 const centreDomainMm=[x!-w!/2,bodyFace,z!-h!/2,x!+w!/2,studyY!,z!+h!/2]
 const plugHalfW=Math.max(s.applianceComponents.plugEnvelopeMm[0]!,s.applianceComponents.unpluggedPlugEnvelopeMm[0]!)/2
 const plugHalfH=Math.max(s.applianceComponents.plugEnvelopeMm[1]!,s.applianceComponents.unpluggedPlugEnvelopeMm[1]!)/2
 const pinCentreAccess=screenStraightReceiverPlan(x!,[bodyFace-appliance.useDepthMm,studyY!],w!+2*plugHalfW,q.supportClearanceMm,s.occupied,s.roomBands)
 const pinCentreAccessZRangeMm=[z!-h!/2-plugHalfH,z!+h!/2+plugHalfH]
 const corners=[centreDomainMm[0]!,centreDomainMm[3]!].flatMap(i=>[centreDomainMm[1]!,centreDomainMm[4]!].flatMap(j=>[centreDomainMm[2]!,centreDomainMm[5]!].map(k=>[i,j,k])))
 const operatorShoulder=[appliance.operatorCentreMm[0]!,appliance.operatorCentreMm[1]!,s.applianceComponents.kneelingShoulderMm]
 const boundedReachReserveMm=s.applianceComponents.reachLimitMm-Math.max(...corners.flatMap(point=>[distance(point,operatorShoulder),distance([point[0]!,point[1]!-s.applianceComponents.plugDrawMm,point[2]!],operatorShoulder)]))
 const pinCentreDomainRejected=pinCentreAccess.status==='REJECTED'||boundedReachReserveMm<0||pinCentreAccessZRangeMm[0]!<q.supportClearanceMm||s.ceilingZ-pinCentreAccessZRangeMm[1]!<q.supportClearanceMm
 const leadY=bodyFace-s.applianceComponents.plugEnvelopeMm[2]!
 const leadRoute=[s.floorConnectionMm,[s.floorConnectionMm[0]!,leadY,s.floorConnectionMm[2]!],[x!,leadY,s.floorConnectionMm[2]!],[x!,leadY,z!]]
 const leadLengthMm=leadRoute.slice(1).reduce((sum,v,i)=>sum+distance(v,leadRoute[i]!),0)
 const leadClearance=s.occupied.filter(o=>o.id!=='candidate-floor-lamp-base').map(o=>({id:o.id,gapMm:Math.min(...leadRoute.slice(1).map((b,i)=>{const a=leadRoute[i]!;return gap([Math.min(a[0]!,b[0]!),Math.min(a[1]!,b[1]!),Math.max(a[0]!,b[0]!),Math.max(a[1]!,b[1]!)],o.box)}))}))
 const leadReserveMm=s.suppliedLeadMm-s.leadAllowanceMm-leadLengthMm
 const portOffset=d.rearEntryOffsetXZMm===null?null:Math.hypot(...d.rearEntryOffsetXZMm)
 // Sufficient straight containment criterion for circular aperture and offset
 // documented rear hole; actual grommet/edge protection reduces this aperture.
 const portContainmentReserveMm=portOffset===null?null:d.knockoutDiameterMm/2-portOffset-s.mouthMm/2
 const trialPortReserveMm=portOffset===null?null:d.knockoutDiameterMm/2-portOffset-q.trialEffectiveMouthMm/2
 const rearPortStatus=d.rearKnockoutPresent===false?'REAR_PORT_ABSENT':d.rearKnockoutPresent!==true||portContainmentReserveMm===null?'PORT_UNLOCATED':portContainmentReserveMm<0||trialPortReserveMm!<0?'PORT_ALIGNMENT_REJECTED':'NOMINAL_PORT_ALIGNMENT_ONLY'
 const stationIssues:string[]=[]
 if(w!>reservationWidth||projection!>reservationProjection)stationIssues.push('IAS_FITTED_STATION_RESERVATION_REJECTED')
 if(bodyAndFrontDraw.status==='REJECTED'||bodyZRangeMm[0]!<q.supportClearanceMm||s.ceilingZ-bodyZRangeMm[1]!<q.supportClearanceMm)stationIssues.push('IAS_FITTED_STATION_BODY_DRAW_REJECTED')
 if(appliance.issues.length)stationIssues.push(...appliance.issues)
 if(pinCentreDomainRejected)stationIssues.push('IAS_FITTED_STATION_UNLOCATED_PIN_DOMAIN_REJECTED')
 if(leadReserveMm<0||leadClearance.some(o=>o.gapMm<q.supportClearanceMm))stationIssues.push('IAS_FITTED_STATION_LEAD_REJECTED')
 if(rearPortStatus==='PORT_ALIGNMENT_REJECTED'||rearPortStatus==='REAR_PORT_ABSENT')stationIssues.push('IAS_FITTED_STATION_PORT_ALIGNMENT_REJECTED')
 const stockDiagonalMm=Math.hypot(...k.outerMaxWHMm),requiredEffectiveMouthMm=stockDiagonalMm+2*s.radialAllowanceMm
 const stockScreen=(mouth:number,diagonal:number)=>({mouthMm:mouth,diagonalMm:diagonal,radialReserveMm:mouth/2-diagonal/2-s.radialAllowanceMm,status:mouth>diagonal+2*s.radialAllowanceMm?'RAW_STOCK_SCREEN_ONLY':'RAW_STOCK_REJECTED'})
 const mainCurrent=stockScreen(s.mouthMm,stockDiagonalMm),mainTrial=stockScreen(q.trialEffectiveMouthMm,stockDiagonalMm)
 const [headD,headL]=q.targetPullHeadDiameterLengthMm
 const targetHead=stockScreen(q.trialEffectiveMouthMm,headD!)
 const headFitsRaw=headD!>stockDiagonalMm
 const receiverLengthMm=wallSpan+headL!,roomReceiver=screenStraightReceiverPlan(x!,[studyY!-receiverLengthMm,studyY!],s.receiverWidthMm,q.supportClearanceMm,s.occupied,s.roomBands)
 // Independent temporary receiving frame working points, not hardware dimensions.
 // Near room point is outside the full fitted accessory depth, far point is
 // within the raw-stock straight receiver. The same supports must reverse.
 const supportWorkPointsMm={study:[[x!,bodyFace-q.inletTangentMm,z!],[x!,studyY!-receiverLengthMm+q.inletTangentMm,z!]],hall:[[x!,hallY!+q.inletTangentMm,z!],[x!,hallY!+receiverLengthMm-q.inletTangentMm,z!]]}
 const workPointOrderClear=supportWorkPointsMm.study[0]![1]!>supportWorkPointsMm.study[1]![1]!&&supportWorkPointsMm.hall[1]![1]!>supportWorkPointsMm.hall[0]![1]!
 const hallPresenter=screenStraightReceiverPlan(x!,[hallY!,hallY!+receiverLengthMm],s.receiverWidthMm,q.supportClearanceMm,s.hallOccupied,null)
 // Conservative flat-cable bend comparison: use bounding diagonal as D.
 // Radius and straight tangent are design requirements, not supplied fitting.
 const bendRadiusMm=stockDiagonalMm*k.minBendDiameterMultiple
 const tangentStartY=hallY!+q.inletTangentMm
 const bendCentrelineLimitsMm=[x!,tangentStartY,x!+bendRadiusMm,tangentStartY+bendRadiusMm]
 const halfReceiver=s.receiverWidthMm/2
 const hallTurnPlanMm=[x!-halfReceiver,hallY!,x!+bendRadiusMm+q.inletTangentMm+halfReceiver,tangentStartY+bendRadiusMm+halfReceiver]
 const hallTurnObstructions=s.hallOccupied.map(o=>({id:o.id,gapMm:gap(hallTurnPlanMm,o.box)}))
 const hallDoorTangentialGapMm=Math.max(s.doorRoughXMm[0]!-hallTurnPlanMm[2]!,hallTurnPlanMm[0]!-s.doorRoughXMm[1]!,0)
 const localIssues:string[]=[]
 if(mainCurrent.status==='RAW_STOCK_REJECTED')localIssues.push('IAS_CONVENTIONAL_FIXED_FEED_CURRENT_MOUTH_REJECTED')
 if(mainTrial.status==='RAW_STOCK_REJECTED'||targetHead.status==='RAW_STOCK_REJECTED'||!headFitsRaw)localIssues.push('IAS_CONVENTIONAL_FIXED_FEED_TRIAL_MOUTH_OR_HEAD_REJECTED')
 if(!workPointOrderClear||roomReceiver.status==='REJECTED'||hallPresenter.status==='REJECTED'||hallTurnObstructions.some(o=>o.gapMm<q.supportClearanceMm)||hallDoorTangentialGapMm<q.supportClearanceMm)localIssues.push('IAS_CONVENTIONAL_FIXED_FEED_ROUTE_SCREEN_REJECTED')
 const xywh=(v:V)=>{if(!finite(v,4)||!positive(v.slice(2)))throw TypeError('IAS_BOARD_WORKING_FIELD_INVALID');return [v[0]!,v[1]!,v[0]!+v[2]!,v[1]!+v[3]!]}
 const b=s.board,boardPlanMm=xywh(b.stationXYWHMm),boardFieldPlanMm=xywh(b.workingFieldXYWHMm)
 if(!b.incoming.id||!b.dryDistribution.id||!b.incoming.path.length||!b.dryDistribution.path.length||![...b.incoming.path,...b.dryDistribution.path].every(p=>finite(p,3))||!b.obstacles.every(o=>o.id&&boxValid(o.box))||!b.retainedWays.length||!b.retainedWays.every(w=>w.article&&w.way&&positive([w.ratedA])))throw TypeError('IAS_FITTED_STATION_UPSTREAM_BOARD_INVALID')
 const overlap=(a:V,b:V)=>Math.max(0,Math.min(a[2]!,b[2]!)-Math.max(a[0]!,b[0]!))*Math.max(0,Math.min(a[3]!,b[3]!)-Math.max(a[1]!,b[1]!))
 const boardChecks=b.obstacles.map(o=>({id:o.id,fieldGapMm:gap(boardFieldPlanMm,o.box),fieldOverlapMm2:overlap(boardFieldPlanMm,o.box)}))
 const boardConflicts=boardChecks.filter(o=>o.fieldOverlapMm2>0||o.fieldGapMm<q.supportClearanceMm)
 const result={
  method:'ias-room-fitted-station/1',sourceId:s.sourceId,
  station:{component:d,issues:stationIssues,status:stationIssues.length?'GEOMETRY_REJECTED':'DOCUMENTED_EXTERNAL_ENVELOPE_ONLY',
   directMounted:{outlet,bodyPlanMm:bodyPlan,bodyZRangeMm,fixedBackboxPlanMm:d.backboxDepthMm===null?null:[x!-w!/2,studyY!-d.backboxDepthMm,x!+w!/2,studyY!],bodyAndFrontDraw,frontDrawRequirementMm:s.frontDrawRequirementMm,appliance,pinCentreDomain:{centreDomainMm,planAccess:pinCentreAccess,accessZRangeMm:pinCentreAccessZRangeMm,boundedReachReserveMm,status:pinCentreDomainRejected?'DOMAIN_REJECTED':'BOUNDED_ACCESS_ONLY',actualPinCentreMm:null,scope:'Outlet datum is the body-centre design axis, not measured pin axis. Whole-body rectangular pin-centre domain conservatively bounds plug access; actual pin and cord exit remain undocumented.'},
    lead:{routeMm:leadRoute,lengthMm:leadLengthMm,allowanceMm:s.leadAllowanceMm,suppliedMm:s.suppliedLeadMm,reserveMm:leadReserveMm,clearance:leadClearance,installedQualified:false}},
   reservedPlane:{planMm:s.reservedStationPlanMm,projectionMm:reservationProjection,carrierGrossDepthMm:reservationProjection-projection!,widthReserveMm:reservationWidth-w!,carrierQualified:false},
   rearPort:{status:rearPortStatus,offsetMm:portOffset,nominalReserveMm:portContainmentReserveMm,trialNominalReserveMm:trialPortReserveMm,boundary:'Published central-base knockout provides nominal alignment only; actual manufacturing tolerance, grommet-lined passage and fitted draw path remain unmeasured.'},
   alternateSocket:{...c.alternateSocket,faceY:studyY!-c.alternateSocket.overallWHDMm[2]!,status:'REAR_PORT_EXISTS_CENTRE_UNLOCATED'},
   adverseSocket:{...c.adverseSocket,faceY:studyY!-c.adverseSocket.overallWHDMm[2]!,carrierGrossDepthMm:reservationProjection-c.adverseSocket.overallWHDMm[2]!,status:'DIRECT_REAR_ENTRY_REJECTED'},
   internalBodyDepthMm:d.internalBodyDepthMm,terminalToolEnvelopeMm:null,frontSupportEvidence:d.independentFrontSupportEvidence,frontComponentQualified:false},
  fixedFeed:{
   disposition:'Separate comparison only: same-section LSNH sheathed stock in an openable, independently supported route, not an admitted replacement of the MI stock or a circuit selection.',
   conventionalCable:k,stockDiagonalMm,requiredEffectiveMouthMm,mainCurrent,mainTrial,targetHead:{...targetHead,requirementDiameterLengthMm:q.targetPullHeadDiameterLengthMm,containsRawDiagonal:headFitsRaw,manufacturerEvidence:null},comparisonStock:k.comparisonStock.map(t=>({...t,...stockScreen(s.mouthMm,Math.hypot(...t.outerMaxWHMm))})),
   retainedMI:{...s.retainedMI,rawRadialReserveMm:s.mouthMm/2-s.retainedMI.stockDiameterMm/2-s.radialAllowanceMm,capRadialReserveMm:s.mouthMm/2-s.retainedMI.capEnvelopeMm[0]!/2-s.radialAllowanceMm,fittedQualified:false},
   wallSpanMm:wallSpan,receiverLengthMm,roomReceiver,hallPresenter,temporarySupport:{workPointsMm:supportWorkPointsMm,workPointOrderClear,railWidthRequirementMm:s.receiverWidthMm,scope:'Proposed independent receiving-frame working points within screened strips, not a selected load-bearing frame, clip, pull aid or anchor. Both near and far supports must hold/transfer load without entering the cable aperture. No load or grip qualification.'},hallTurn:{bendRadiusMm,bendCentrelineLimitsMm,hallTurnPlanMm,hallDoorTangentialGapMm,hallTurnObstructions,containmentQualified:false,protectedRouteQualified:false},
   issues:localIssues,stageTable:[
    {state:'normal service stopped',permanentSupport:'Fixture backbox fixed to structural host; existing feed remains secured; separate hall containment independently fixed.',temporarySupport:'None released.',witness:'Upstream supply/board identity, isolating boundary and actual circuit/protective devices are required.'},
    {state:'front opening / prepare',permanentSupport:'Backbox and remaining cable fixings stay closed and independently supported.',temporarySupport:'Independent positive front-component rest engaged before its last fixing releases; zero load transferred to cable tails.',witness:'External body/50 mm draw screen above; actual captive rest, fixing reaction, mass, tool/access and termination coordinates absent.'},
    {state:'old feed release / receive',permanentSupport:'All retained wiring remains independently secured; detachable box/access must clear straight port.',temporarySupport:'Positive restraints at both sleeve mouths; capture before final upstream release; no unsupported moving stock allowed.',witness:'Room receiver/hall presenter strips above; actual cradle, protective pull head, disconnection and reverse-state support not demonstrated.'},
    {state:'continuous stock place',permanentSupport:'Opened independently fixed hall containment receives stock as a continuous run; separate local outlet backbox remains supported.',temporarySupport:'Both axial supports overlap holding state until new independent restraints are engaged; new stock remains raw across sleeve, bend outside lining.',witness:'Trial raw/target head, straight receiver and hall bend envelope above. Actual full upstream route, containment shape, support interval/load, sleeve/seals and material admission absent.'},
    {state:'terminate / restore',permanentSupport:'Both fixed boxes, earth connections, all cable restraints, containment, boundary seals and covers restored before service restored.',temporarySupport:'Temporary support remains until permanent support and independently retained closure demonstrably engaged.',witness:'No approved port, internal terminals/tails/strain protection, fire support, protective-conductor/earth/fault/thermal verification or physical test.'}
   ],minimumWholeClearanceMm:null,unsupportedStateCount:null,continuousSupplyQualified:false,fittedMovingEnvelopeQualified:false},
  upstreamBoard:{sourceId:s.sourceId,stationXYWHMm:b.stationXYWHMm,workingFieldXYWHMm:b.workingFieldXYWHMm,boardPlanMm,boardFieldPlanMm,boardFieldOverlapMm2:overlap(boardPlanMm,boardFieldPlanMm),stationFieldGapMm:gap(boardPlanMm,boardFieldPlanMm),boardChecks,boardConflicts,geometryStatus:boardConflicts.length||overlap(boardPlanMm,boardFieldPlanMm)>0?'WORKING_FIELD_CONFLICT_SCREEN':'DECLARED_WORKING_FIELD_STATIC_SCREEN_ONLY',incoming:b.incoming,dryDistribution:b.dryDistribution,retainedWays:b.retainedWays,actualDeviceAndSpareWayQualified:false,newLowFeedQualified:false,workingFieldContainmentQualified:false,workingFieldBodyAndToolsQualified:false,scope:'Existing authored utility board and working field; static obstruction screen only. Incoming/distribution duties and retained Study ways do not establish an actual energised circuit, spare way, board access profile, water exposure or new low feed.'},
  protection:{references:c.electricalEvidence,isolation:'Identify and isolate all supply sources, secure against reconnection and verify absence of voltage under documented competent procedure. Accessory switching is not the fixed-circuit isolation boundary.',electrical:'Existing B6 Type A RCBO and MI protective conductor calculations do not apply automatically to a new cable/route/outlet. Require selected circuit loading, derating, disconnection and earth-loop/fault verification, RCD selection, CPC/metal box and containment earthing/bonding, terminal capacity/torque/strain, fire-safe supports, enclosure entry protection, boundary seals and inspection/test record before reinstatement.',qualified:false},
  smallestNextChange:'Obtain the matched accessory/box section locating its rear port and terminals, independently supported front removal/rest and entry liner; either prove the same-size cable through an explicitly approved effective mouth strictly greater than the computed stock requirement plus a real protective head, or keep MI with separately proven openable gland/termination assembly. A new aperture, material or containment is not admitted by this calculation.',
  physicalAcceptance:false,ownerAcceptance:false
 }
 return {...result,applicabilityDigest:sha256SemanticFingerprint({source:s,choice:c,result})}
}
