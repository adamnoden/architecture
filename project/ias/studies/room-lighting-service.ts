import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import { compareRoomLightingService,compareLowStraightBoundary,screenStraightReceiverPlan } from '../../../compiler/reference-house/current-design/assemblies/room-lighting-service.js'
import { readStudyLightingSection } from './study-lighting-occupied-section.js'

type Source=ReturnType<typeof readStudyLightingSection>
export type ServiceChoice={
 schema:'ias-room-service-study/1';stationId:string;operatorTangentialOffsetMm:number;operatorNormalOffsetMm:number;lowCrossingHeightMm:number;lowCrossingDoorwardOffsetMm:number;minimumAccessGapMm:number;receiverWidthMm:number;surfaceStationProjectionMm:number;surfaceStationWidthMm:number;newStationOperatorTangentialOffsetMm:number;authority:string
}
export function deriveStudyRoomLightingService(s:Source, choice:ServiceChoice) {
 if(choice.schema!=='ias-room-service-study/1'||!choice.stationId||![choice.operatorTangentialOffsetMm,choice.operatorNormalOffsetMm,choice.lowCrossingHeightMm,choice.lowCrossingDoorwardOffsetMm,choice.minimumAccessGapMm,choice.receiverWidthMm,choice.surfaceStationProjectionMm,choice.surfaceStationWidthMm,choice.newStationOperatorTangentialOffsetMm].every(Number.isFinite)||choice.operatorNormalOffsetMm<=0||choice.lowCrossingHeightMm<=0||choice.minimumAccessGapMm<=0||choice.receiverWidthMm<=0||choice.surfaceStationProjectionMm<=0||choice.surfaceStationWidthMm<=0)throw TypeError('IAS_ROOM_SERVICE_CHOICE_INVALID')
 const {basis,components,circuit,lighting}=s,design=components.circuitDesign
 if(!circuit.installation.sourceSupported)throw Error('IAS_ROOM_SERVICE_CURRENT_INSTALLATION_UNAVAILABLE')
 const guide=circuit.installation.guides.find(g=>g.wallId==='study-L-north'&&g.way===design.lighting.way)
 const socketGuide=circuit.installation.guides.find(g=>g.wallId==='study-L-north'&&g.way===design.socket.way)
 const wall=basis.electrical.walls.find(w=>w.id==='study-L-north') as (typeof basis.electrical.walls[number] & {finishedFaces?:readonly number[]})|undefined
 const face=basis.room.walls.find(w=>w.id==='north-door')
 const feeder=circuit.feeders.find(f=>f.way===design.lighting.way)
 if(!guide||!socketGuide||!wall?.finishedFaces||!wall.structuralCore||!face||!feeder||wall.a[1]!==wall.b[1])throw Error('IAS_ROOM_SERVICE_CURRENT_BOUNDARY_UNAVAILABLE')
 const sourceId=sha256SemanticFingerprint({source:basis.source,circuit:circuit.designDigest,wall,room:basis.room,choice})
 const outlet=lighting.corner.socketCentreMm
 const op=[outlet[0]!+choice.operatorTangentialOffsetMm,outlet[1]!-choice.operatorNormalOffsetMm]
 const floor=lighting.arrangements.find(r=>r.id==='portable')?.sources.find(r=>r.id==='floor-fill')
 if(!floor)throw Error('IAS_ROOM_SERVICE_PORTABLE_POSITION_UNAVAILABLE')
 const floorR=components.floorLamp.baseDiameterMm/2, [fx,fy]=floor.positionMm
 const occupied=[...basis.room.occupied.map(([id,box])=>({id,box})),{id:'candidate-floor-lamp-base',box:[fx!-floorR,fy!-floorR,fx!+floorR,fy!+floorR]}]
 const comparisonComponents={
   plugEnvelopeMm:design.applianceLead.plugEnvelopeMm,unpluggedPlugEnvelopeMm:design.applianceLead.unpluggedPlugEnvelopeMm,plugDrawMm:design.applianceLead.plugDrawMm,socketGripNormalMm:components.projectRequirements.socketGripNormalMm,
   operatorRadiusMm:design.applianceLead.operatorRadiusMm,reachLimitMm:design.applianceLead.reachLimitMm,clearanceMm:choice.minimumAccessGapMm,kneelingShoulderMm:design.installation.lowShoulderMm
 }
 const appliance=compareRoomLightingService({sourceId,stationId:choice.stationId,outlet,inward:[0,-1],roomBands:basis.room.bands,occupied,ceilingZ:basis.room.ceilingZMm,operatorCentre:op},comparisonComponents)
 const low=compareLowStraightBoundary({sourceId,
  existingAxis:[guide.centreMm[0]!,guide.centreMm[2]!],adjacentAxis:[socketGuide.centreMm[0]!,socketGuide.centreMm[2]!],
  coreFacesYMm:wall.structuralCore,finishFacesYMm:wall.finishedFaces,wallXRangeMm:[Math.min(wall.a[0]!,wall.b[0]!),Math.max(wall.a[0]!,wall.b[0]!)],
  doorRoughXMm:basis.room.door.rough,crossingXZMm:[basis.room.door.rough[0]!+choice.lowCrossingDoorwardOffsetMm,choice.lowCrossingHeightMm],
  mouthMm:guide.mouthClearMm,stockDiameterMm:feeder.cable.diameterMm,capEnvelopeMm:guide.capEnvelopeMm,guideRadialAllowanceMm:design.installation.guideEccentricityMm+design.installation.guideRadialClearanceMm,
  boreMm:guide.boreDiameterMm,roomHeightMm:basis.room.ceilingZMm,settingMm:basis.room.settingMm})
 const candidateLowX=low.crossingXZMm[0]!,candidateLowZ=low.crossingXZMm[1]!
 // Project the actual independent wall/furniture records, not the nominal house.
 const hallWallObstacles=basis.electrical.walls.filter(w=>w.id!==wall.id).map(w=>{
  const f=(w as typeof w & {finishedFaces?:readonly number[]}).finishedFaces
  if(w.a[0]===w.b[0]){const x=f??[w.a[0]!-w.t/2,w.a[0]!+w.t/2];return{id:w.id,box:[x[0]!,Math.min(w.a[1]!,w.b[1]!),x[1]!,Math.max(w.a[1]!,w.b[1]!)]}}
  if(w.a[1]===w.b[1]){const y=f??[w.a[1]!-w.t/2,w.a[1]!+w.t/2];return{id:w.id,box:[Math.min(w.a[0]!,w.b[0]!),y[0]!,Math.max(w.a[0]!,w.b[0]!),y[1]!]}}
  throw Error('IAS_ROOM_SERVICE_NON_ORTHOGONAL_HALL_WALL')
 })
 const hallFurniture=basis.electrical.furnitureXYWHMm.map(([id,p])=>({id,box:[p[0]!,p[1]!,p[0]!+p[2]!,p[1]!+p[3]!]}))
 const receivers={
   study:screenStraightReceiverPlan(candidateLowX,low.studyStraightReceiverYMm,choice.receiverWidthMm,choice.minimumAccessGapMm,occupied,basis.room.bands),
   hall:screenStraightReceiverPlan(candidateLowX,low.hallStraightPresenterYMm,choice.receiverWidthMm,choice.minimumAccessGapMm,[...hallWallObstacles,...hallFurniture],null),
   doorRoughGapMm:Math.max(basis.room.door.rough[0]!-candidateLowX,candidateLowX-basis.room.door.rough[1]!,0)-choice.receiverWidthMm/2,
   scope:'100 mm candidate presentation corridor is reserved only; not a supplied guide, cradle, rest or worker. Hall furniture/wall screen does not establish containment or simultaneous worker/escape route.'
 }
 // Smallest alternative: put the new fixed outlet directly on the low axis,
 // rather than force a return bend into a concealed local route. This is a reserved
 // ordinary surface station, not a catalogue body or actual through-box port.
 const newOutlet=[candidateLowX,face.fixedMm-choice.surfaceStationProjectionMm,candidateLowZ]
 const stationPlanMm=[candidateLowX-choice.surfaceStationWidthMm/2,newOutlet[1]!,candidateLowX+choice.surfaceStationWidthMm/2,face.fixedMm]
 const newStation=compareRoomLightingService({sourceId,stationId:'IAS/STUDY/direct-low-ordinary-outlet',outlet:newOutlet,inward:[0,-1],roomBands:basis.room.bands,occupied,ceilingZ:basis.room.ceilingZMm,
  operatorCentre:[candidateLowX+choice.newStationOperatorTangentialOffsetMm,newOutlet[1]!-choice.operatorNormalOffsetMm]},comparisonComponents)
 const leadPlaneY=newOutlet[1]!-design.applianceLead.plugEnvelopeMm[2]!
 const applianceLeadPathMm=[[fx!,fy!,0],[fx!,leadPlaneY,0],[candidateLowX,leadPlaneY,0],[candidateLowX,leadPlaneY,candidateLowZ]]
 const leadLengthMm=applianceLeadPathMm.slice(1).reduce((sum,p,i)=>sum+Math.hypot(...p.map((n,j)=>n-applianceLeadPathMm[i]![j]!)),0)
 const roomObjects=basis.room.occupied.map(([id,b])=>({id,box:b}))
 const leadClearance=roomObjects.map(o=>{
  const reserve=Math.min(...applianceLeadPathMm.slice(1).map((p,i)=>{
   const a=applianceLeadPathMm[i]!,x0=Math.min(a[0]!,p[0]!),x1=Math.max(a[0]!,p[0]!),y0=Math.min(a[1]!,p[1]!),y1=Math.max(a[1]!,p[1]!)
   return Math.hypot(Math.max(o.box[0]!-x1,x0-o.box[2]!,0),Math.max(o.box[1]!-y1,y0-o.box[3]!,0))
  }))
  return{id:o.id,centrelineGapMm:reserve,requiredGapMm:choice.minimumAccessGapMm}
 })
 const leadAllowanceMm=lighting.leads.authoredSlackMm
 const localOpenRoute={
  wallSidePathMm:[[candidateLowX,face.fixedMm,candidateLowZ],newOutlet],
  directNormalFinishOffsetMm:choice.surfaceStationProjectionMm,
  stationPlanMm,newOutlet,newStation,
  surfaceStationReservation:{widthMm:choice.surfaceStationWidthMm,projectionMm:choice.surfaceStationProjectionMm,referenceSocketPlateMm:[components.socket.plateWidthMm,components.socket.plateHeightMm],referenceRecessedBoxMm:[components.backBox.widthMm,components.backBox.heightMm,components.backBox.depthMm],
   grossDepthBeyondBoxWitnessMm:choice.surfaceStationProjectionMm-components.backBox.depthMm,completeFittedAssemblyQualified:false},
  applianceLeadPathMm,leadLengthMm,leadAllowanceMm,suppliedReferenceLeadMm:components.floorLamp.leadLengthMm,leadReserveMm:components.floorLamp.leadLengthMm-leadLengthMm-leadAllowanceMm,leadClearance,
  leadInstallationQualified:false,
  routingDuty:'Direct accessible ordinary low outlet, independently supported; no Study-side fixed bend or room-side trunk from X800 to X1145. Open front/independent closure must expose straight crossing for supported raw-stock renewal; fixed station must not be trapped over sleeve. On hall side, separate open-front surface containment routes to upstream and bends outside lining. Actual box rear entry, head and seal, gland/termination, opening/supports, flex exit and strain relief, room-side unplug grip and complete carry remain unqualified.'
 }
 return {method:'ias-study-room-service/1',sourceId,choice,source:{roomKitCaseDigest:basis.source.roomKitCaseDigest,occupiedBindingDigest:basis.source.occupiedBindingDigest,circuitDesignDigest:circuit.designDigest},appliance,lowBoundary:low,receivers,localOpenRoute,
  sourceWitness:{existingPlugReference:components.plug,deskLampReference:components.deskLamp,floorLampReference:components.floorLamp,previousCircuit:design.lighting.way,retainedSocketCircuit:design.socket.way,
   existingLightingContinuity:circuit.consumedCableRenewal,existingLightingInstalledMouthQualified:false},
  decision:'Compare ordinary plug-in appliance lighting with a source-independent room-side service route at a low straight access; retain high sleeve and adjacent socket as held evidence. No installed topology changed.',
  physicalAcceptance:false,ownerAcceptance:false}
}
export function produceStudyRoomLightingService(){
 return deriveStudyRoomLightingService(readStudyLightingSection(),JSON.parse(readFileSync('project/ias/studies/room-lighting-service-inputs.json','utf8')) as ServiceChoice)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=JSON.stringify(produceStudyRoomLightingService(),null,2)+'\n'
 const p='project/ias/studies/room-lighting-service.results.json'
 if(process.argv.includes('--write'))writeFileSync(p,result)
 else assert.equal(readFileSync(p,'utf8'),result,'stale room service comparison')
}
