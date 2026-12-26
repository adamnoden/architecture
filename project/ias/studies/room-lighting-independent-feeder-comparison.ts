/** Compare complete topologies, not merely feed-line fit. */
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {verifyIndependentFeederSource,type IndependentFeederSource} from './room-lighting-independent-feeder-source.js'
import {compareIndependentFeederGeometry,type FeederGeometryChoice} from './room-lighting-independent-feeder-geometry.js'
import {compareIndependentFeederRenewal} from './room-lighting-independent-feeder-renewal.js'
import {evaluateFeederSupport,type FeederSpan} from './room-lighting-independent-feeder-support.js'
import type {NicheBox,NicheXY} from './room-lighting-niche-source.js'
type EndRoom={stationXYMm:NicheXY,axialClearMm:number,passageClearMm:null}
const end=(x:number,y:number,a:number):EndRoom=>({stationXYMm:[x,y],axialClearMm:Math.max(0,a),passageClearMm:null})
const overlaps=(a:NicheBox,b:NicheBox)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
export function compareIndependentFeeder(s:IndependentFeederSource,expectedIdentity:string){
 verifyIndependentFeederSource(s,expectedIdentity)
 const {geometry:g,basis:b,support,platform:p,local}=s,h=p.optimisticSquareMm/2,c=s.clearanceMm,t=g.trimMm
 const wall=(id:string)=>{const w=g.walls.find(w=>w.id===id);if(!w)throw Error('Missing wall '+id);return w}
 const obstacle=(id:string)=>{const o=g.obstacles.find(o=>o.id===id);if(!o)throw Error('Missing retained obstruction '+id);return o.boxMm as NicheBox}
 const wcN=wall('wc-north'),spine=wall('service-spine'),plantN=wall('plant-intermediate-arch'),utilityN=wall('utility-north'),returnW=wall('study-L-return')
 const exit=g.escape.points.at(-1)!,longPath=g.escape.points.at(-2)!
 const xWestWall=g.cloakBoundsMm[2],xEastWall=wall('wc-west').finishedFaces[0],escapeHalf=g.escape.bodyRadiusMm+c
 const hallWest=xWestWall+(wall('cloak-east').finishedFaces[1]-wall('cloak-east').finishedFaces[0])+t,hallEast=xEastWall-t
 const hallWestAxialBound=returnW.finishedFaces[1]+t,hallEastAxialBound=spine.finishedFaces[0]-t
 const hallEscapeWest=exit[0]-escapeHalf,hallEscapeEast=exit[0]+escapeHalf,escapeSouth=longPath[1]-escapeHalf
 const actualCloakClearX=g.cloakBoundsMm[2]-g.cloakBoundsMm[0]-2*t
 const actualCloakClearY=g.cloakBoundsMm[3]-t-g.storageBoxMm[3]
 const hallWestWidth=hallEscapeWest-hallWest,hallEastWidth=hallEast-hallEscapeEast
 const operatorY=b.slide!.operatorStripMm![3]+c
 const outerSouth=s.externalFinishMm+t,outerEast=s.houseShellMm-s.externalFinishMm-t,outerWest=s.externalFinishMm+t
 const utilityClearX=outerEast-(spine.finishedFaces[1]+t),utilityClearY=utilityN.finishedFaces[0]-t-outerSouth
 const plantClearY=plantN.finishedFaces[0]-t-(utilityN.finishedFaces[1]+t)
 const common={crossingHalfWidthMm:50,crossingHalfHeightMm:50,receiverLengthMm:s.receiverLengthMm,receiverWidthMm:s.receiverWidthMm,workerHalfWidthMm:h,clearanceMm:c,shoulderMm:p.shoulderMm,bodyTopMm:p.deckMm+p.standingHeightMm,reachMm:p.reachMm,requiredCarryHeadroomMm:s.requiredCarryHeadroomMm}
 // 100x100 gross prism is an explicit design reservation, NOT a fitting selection.
 const direct:FeederGeometryChoice={...common,id:'raised-direct-through-WC',west:{territory:'cloak',mouthMm:[g.cloakBoundsMm[2],2100,p.shoulderMm],workerCentreMm:[4350,2210],entryPathMm:[[5350,2150],[4350,2150],[4350,2210]]},east:{territory:'utility',mouthMm:[spine.finishedFaces[1],2100,p.shoulderMm],workerCentreMm:[9800,1425],entryPathMm:[[10700,3150],[10700,1425],[9800,1425]]}}
 const north:FeederGeometryChoice={...common,id:'raised-north-study-to-plant',west:{territory:'study',mouthMm:[returnW.finishedFaces[0],3000,p.shoulderMm],workerCentreMm:[2377.5,2446],entryPathMm:[[2275,2800],[2377.5,2800],[2377.5,2446]]},east:{territory:'plant',mouthMm:[spine.finishedFaces[1],3000,p.shoulderMm],workerCentreMm:[9972,3000],entryPathMm:[[10700,3200],[9972,3200],[9972,3000]]}}
 const hall:FeederGeometryChoice={...common,id:'independent-visible-hall-bridge-only',west:{territory:'hall',mouthMm:[5300,3000,p.shoulderMm],workerCentreMm:[5375,2625],entryPathMm:[[4036,2150],[5375,2150],[5375,2625]]},east:{territory:'hall',mouthMm:[6900,3000,p.shoulderMm],workerCentreMm:[6700,2625],entryPathMm:[[9700,3150],[6700,3150],[6700,2625]]}}
 const evaluate=(q:FeederGeometryChoice,mode:FeederSpan['supportMode'],west:EndRoom,east:EndRoom,scope:string)=>{
  const geometry=compareIndependentFeederGeometry(g,b,q),supportResult=evaluateFeederSupport(support,{id:q.id,startMm:q.west.mouthMm,endMm:q.east.mouthMm,supportMode:mode},support.identity)
  const renewal=compareIndependentFeederRenewal({spanMm:geometry.crossing.lengthMm,stock:s.stock,conventionalStock:s.conventionalStock,minimumAccessGapMm:c,bodySquareMm:2*h,platformSquareMm:p.optimisticSquareMm,platformInventoryXYMm:p.historicalInventoryXYMm,tailReserveMm:0,throughClearMm:null,ends:{west,east}})
  return {geometry,support:supportResult,renewal,stationTerritory:{west,east,scope},sourceToStationConnection:null,stationToLocalTerminalConnection:null,completeFeederQualified:false as const}
 }
 const cases={
  direct:evaluate(direct,'independent-end-support',end(actualCloakClearX,actualCloakClearY,direct.west.mouthMm[0]-(g.cloakBoundsMm[0]+t)),end(utilityClearX,utilityClearY,0),'Optimistic gross clear rectangles: cloak excludes rack but includes terminal; utility includes board and retained equipment. Direct east mouth occupied by board. No actual supported axial rest.'),
  north:evaluate(north,'bridge-soffit-support',end(returnW.finishedFaces[0]-outerWest,Math.max(...g.studyBandsMm.map(b=>b[3]))-Math.min(...g.studyBandsMm.map(b=>b[1])),returnW.finishedFaces[0]-outerWest),end(utilityClearX,plantClearY,outerEast-spine.finishedFaces[1]),'Gross room bounds only before furniture, plant water/maintenance, door operation or fitted equipment. No closure at plant door head.'),
  hall:evaluate(hall,'bridge-soffit-support',end(hallWestWidth,escapeSouth-operatorY,hall.west.mouthMm[0]-hallWestAxialBound),end(hallEastWidth,escapeSouth-outerSouth,hallEastAxialBound-hall.east.mouthMm[0]),'Alternative packing (not chosen workers): west strip north of operator, east optimistic entire shoulder. Axial bounds at actual Y3000 extend beyond these strips to wall trim, only gross length; neither is a separate dry station or actual carrier rest.')
 }
 // Compare support at full historical bridge width separately (not hall end positions).
 const fullBridge=evaluateFeederSupport(support,{id:'full-STR-bridge-width-conditional-structural-comparison',startMm:[b.voidXYXY[0],3000,p.shoulderMm],endMm:[b.voidXYXY[2],3000,p.shoulderMm],supportMode:'bridge-soffit-support'},support.identity)
 // Smallest necessary territory adjustments; these are not adopted wall/door/board moves.
 const boardDepth=local.board.workingFieldPlanMm[2]-local.board.stationPlanMm[0],boardWidth=local.board.stationPlanMm[3]-local.board.stationPlanMm[1]
 const boardNeed:[number,number]=[boardDepth+2*c,boardWidth+2*c]
 const terminalEdge=local.terminal[2],stationXWithTerminal=g.cloakBoundsMm[2]-t-terminalEdge
 const gapNoTrim=spine.holes[0]![0]-wcN.finishedFaces[1],gapWithTrim=gapNoTrim-t
 const transverseNeed=2*common.crossingHalfWidthMm+2*c
 const boardShiftEast=(spine.finishedFaces[1]+t+2*(h+c))-local.board.stationPlanMm[0]
 const shiftX=(r:NicheBox,dx:number):NicheBox=>[r[0]+dx,r[1],r[2]+dx,r[3]]
 const shiftedBoard=shiftX(local.board.stationPlanMm,boardShiftEast),shiftedField=shiftX(local.board.workingFieldPlanMm,boardShiftEast)
 const fan=b.maintenanceFields.find(r=>r.id==='retained-maintenance-utility')!
 const coilNeed=cases.direct.renewal.stationRequirements.bodyAndCoilMm
 const shell=s.houseShellMm,incoming=local.board.incoming.path[0]!,terminalY=local.terminal[1]+(local.terminal[3]-local.terminal[1])/2,westX=local.terminal[0],trialSouthEntryX=(g.cloakBoundsMm[0]+g.cloakBoundsMm[2])/2
 const radiator=obstacle('service-emitter-study-W'),chair=obstacle('study-chair')
 if(incoming[0]!==shell||incoming[1]!<0||incoming[1]!>shell)throw Error('IAS_FEEDER_EAST_INCOMING_TOPOLOGY_CHANGED')
 const outsideSouthLength=incoming[1]!+incoming[0]!-trialSouthEntryX
 const aroundSouthLength=incoming[1]!+incoming[0]!+terminalY
 const alternatives={
  northSolidWallGap:{untrimmedMm:gapNoTrim,afterTrimMm:gapWithTrim,requiredMm:transverseNeed,deficitMm:transverseNeed-gapWithTrim,scope:'Conservative 100mm gross prism with 25mm each side, not selected sleeve; no hidden door-head route.',neededPlantDoorStartMm:wcN.finishedFaces[1]+t+transverseNeed,shiftedOpeningNorthEndMm:spine.holes[0]![1]+transverseNeed-gapWithTrim,retainedPlantArchSouthFaceMm:plantN.finishedFaces[0],admitted:false},
  easternBoardShift:{minimumEastShiftMm:boardShiftEast,shiftedBoard,shiftedField,utilityMaintenanceCollisionMm2:overlaps(shiftedField,fan.boxMm),utilityMaintenanceField:fan.boxMm,scope:'One 600 square worker with 25 settings west of board; shift only geometric lower bound; new backing and independently dry territory required.',admitted:false},
  westNicheBoard:{requiredXYMm:boardNeed,trimmedGrossXYMm:[actualCloakClearX,g.cloakBoundsMm[3]-g.cloakBoundsMm[1]-2*t],rackRetainedClearXYMm:[actualCloakClearX,actualCloakClearY],terminalRetainedClearXYMm:[stationXWithTerminal,actualCloakClearY],grossWidthDeficitMm:boardNeed[0]-actualCloakClearX,rotatedGrossDepthDeficitMm:boardNeed[0]-(g.cloakBoundsMm[3]-g.cloakBoundsMm[1]-2*t),rotatedRackDepthDeficitMm:boardNeed[0]-actualCloakClearY,terminalWidthDeficitMm:boardNeed[0]-stationXWithTerminal,coilRequiredXYMm:coilNeed,coilGrossWidthDeficitMm:coilNeed[0]-actualCloakClearX,coilTerminalWidthDeficitMm:coilNeed[0]-stationXWithTerminal,hallWestPackingTrial:{availableXYMm:[hallWestWidth,escapeSouth-operatorY],xLongExpansionMm:[Math.max(0,coilNeed[0]-hallWestWidth),Math.max(0,coilNeed[1]-(escapeSouth-operatorY))],yLongExpansionMm:[Math.max(0,coilNeed[1]-hallWestWidth),Math.max(0,coilNeed[0]-(escapeSouth-operatorY))]},scope:'Optimistic single orthogonal pack; board supplied from a newly authored independently accessible west electrical territory, not a tee or proven existing arrival. Rack/terminal stay.',admitted:false},
  externalWestSupply:{retainedIncomingMm:incoming,southEntryHypothesisMm:[trialSouthEntryX,0],outsideSouthPlanLowerBoundMm:outsideSouthLength,westEntryHypothesisMm:[0,terminalY],outsideWestPlanLowerBoundMm:aroundSouthLength,interiorWestToTerminalPlanLowerBoundMm:westX,frontExitMm:exit,frontExitCrossedInProjection:Math.min(trialSouthEntryX,0)<=exit[0]&&exit[0]<=incoming[0]!,westEntryRadiator:terminalY>=radiator[1]&&terminalY<=radiator[3],westEntryChair:terminalY>=chair[1]&&terminalY<=chair[3],southEntryCloakRack:g.storageBoxMm,scope:'Zero-stand-off perimeter plan lower bounds only from actual eastern entry; actual independent incoming source, exterior grade, escape, permissions, dry station, structure, weather and complete route all absent. Separate directly supplied exterior west territory would avoid transverse protected hall only once actual new source is proved.',qualified:false}
 }
 return {schema:'ias-independent-feeder-comparison/1',sourceIdentity:s.identity,applicabilityDigest:digest({source:s.identity,choices:{direct,north,hall},alternatives}),cases,fullBridge,alternatives,decision:'HELD_NO_INDEPENDENT_FEEDER; retain conditional G43 local scheme; seek independently supplied and separately approachable dry west service territory, or deliberate reallocation of board and remote work territories',physicalAcceptance:false,ownerAcceptance:false,actualIndependentFeederQualified:false,engineeringSharedBindings:'UNCHANGED'}
}
export type IndependentFeederComparison=ReturnType<typeof compareIndependentFeeder>
