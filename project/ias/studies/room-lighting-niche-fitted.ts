/** Rotated direct Study–Cloak segment: documented accessory geometry, independent
 * support requirements and held stationary local supply boundary. */
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {screenDirectStationNativeDoor} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-direct-fitted.js'
import {compareRoomLightingService} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-service.js'
import {hallSegmentRectangleDistance} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-hall-access.js'
import type {FittedStationChoice,FittedStationSource} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.js'
import {verifyLightingNicheGeometry,type NicheGeometry} from './room-lighting-niche-source.js'
type V=readonly number[]
type XY=readonly[number,number]
type XYZ=readonly[number,number,number]
type Box=readonly[number,number,number,number]
type Obstacle={readonly id:string;readonly boxMm:V}
export interface NicheFittedChoice {
 readonly sourceGeometryDigest:string;readonly predecessorWitness:{readonly fittedSourceDigest:string;readonly occupiedBindingDigest:string;readonly sourceId:string};readonly crossingYZMm:XY
 readonly studyWorkerCentreMm:XY;readonly cloakWorkerCentreMm:XY
 readonly lampConnectionMm:XYZ;readonly lampBasePlanMm:Box
 readonly leadRouteMm:readonly XYZ[];readonly frontParkingOffsetMm?:number
 /** Explicit enclosure reservation from the access comparison, not a product. */
 readonly terminalCabinetPlanMm?:Box
}
const finite=(v:V,n:number)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const validBox=(v:V)=>finite(v,4)&&v[2]!>v[0]!&&v[3]!>v[1]!
const box=(v:V):Box=>{if(!validBox(v))throw Error('IAS_NICHE_FITTED_BOX_INVALID');return[v[0]!,v[1]!,v[2]!,v[3]!]}
const xy=(p:V):XY=>[p[0]!,p[1]!]
const gap=(a:V,b:V)=>Math.hypot(Math.max(a[0]!-b[2]!,b[0]!-a[2]!,0),Math.max(a[1]!-b[3]!,b[1]!-a[3]!,0))
const distance=(a:V,b:V)=>Math.hypot(...a.map((v,i)=>v-b[i]!))
const hull=(v:V,r:number):Box=>[v[0]!-r,v[1]!-r,v[0]!+r,v[1]!+r]
const move=(b:V,x:number,y:number):Box=>[b[0]!+x,b[1]!+y,b[2]!+x,b[3]!+y]
const enclosing=(a:V,b:V):Box=>[Math.min(a[0]!,b[0]!),Math.min(a[1]!,b[1]!),Math.max(a[2]!,b[2]!),Math.max(a[3]!,b[3]!)]
const expand=(v:V,p:number):Box=>[v[0]!-p,v[1]!-p,v[2]!+p,v[3]!+p]
const covered=(b:V,bands:readonly V[])=>{
 const xs=[b[0]!,b[2]!,...bands.flatMap(t=>[t[0]!,t[2]!]).filter(x=>x>b[0]!&&x<b[2]!)].sort((a,b)=>a-b)
 return xs.slice(1).every((x,i)=>{const spans=bands.filter(t=>t[0]!<=(x+xs[i]!)/2&&t[2]!>=(x+xs[i]!)/2).map(t=>[t[1]!,t[3]!]).sort((a,b)=>a[0]!-b[0]!);let y=b[1]!;for(const p of spans){if(p[0]!>y)break;y=Math.max(y,p[1]!)}return y>=b[3]!})
}
const checkField=(id:string,b:Box,bands:readonly V[],obstacles:readonly Obstacle[],setting:number)=>{
 const checks=obstacles.map(o=>({id:o.id,gapMm:gap(b,o.boxMm)})).sort((a,b)=>a.gapMm-b.gapMm||a.id.localeCompare(b.id))
 const contained=covered(b,bands),conflicts=checks.filter(o=>o.gapMm<setting)
 return{id,planMm:b,contained,objectChecks:checks,conflicts,status:contained&&!conflicts.length?'PLAN_RESERVATION_SCREEN_ONLY':'PLAN_RESERVATION_REJECTED'} as const
}
const pass=(r:ReturnType<typeof checkField>)=>r.status==='PLAN_RESERVATION_SCREEN_ONLY'
function leadContained(path:readonly XYZ[],bands:readonly V[],height:number){
 const inside=(x:number,y:number)=>bands.some(b=>x>=b[0]!&&x<=b[2]!&&y>=b[1]!&&y<=b[3]!)
 return path.every(p=>p[2]>=0&&p[2]<=height)&&path.slice(1).every((p,i)=>{
  const a=path[i]!,dx=p[0]-a[0],dy=p[1]-a[1]
  const ts=[0,1,...bands.flatMap(b=>[...(dx===0?[]:[(b[0]!-a[0])/dx,(b[2]!-a[0])/dx]),...(dy===0?[]:[(b[1]!-a[1])/dy,(b[3]!-a[1])/dy])]).filter(t=>t>=0&&t<=1)].sort((a,b)=>a-b)
  return [...ts,...ts.slice(1).map((t,j)=>(t+ts[j]!)/2)].every(t=>inside(a[0]+dx*t,a[1]+dy*t))
 })
}
function routeScreen(path:readonly XYZ[],obstacles:readonly Obstacle[],setting:number){
 const segments=path.slice(1).map((p,i)=>({from:path[i]!,to:p,lengthMm:distance(path[i]!,p),objectGaps:obstacles.map(o=>({id:o.id,gapMm:hallSegmentRectangleDistance(xy(path[i]!),xy(p),box(o.boxMm))})).sort((a,b)=>a.gapMm-b.gapMm||a.id.localeCompare(b.id))}))
 return {pathMm:path,lengthMm:segments.reduce((n,s)=>n+s.lengthMm,0),segments,conflicts:[...new Set(segments.flatMap(s=>s.objectGaps.filter(o=>o.gapMm<setting).map(o=>o.id)))],scope:'Plan-only obstacle screen; no vertical separation, fitted support or installation witness.'}
}
export function compareNicheFitted(g:NicheGeometry,s:FittedStationSource,c:FittedStationChoice,q:NicheFittedChoice){
 verifyLightingNicheGeometry(g)
 const witness=q.predecessorWitness
 if(!witness||witness.fittedSourceDigest!==sha256SemanticFingerprint(s)||witness.occupiedBindingDigest!==g.source.occupiedBindingDigest||witness.sourceId!==s.sourceId||
    sha256SemanticFingerprint(s.doorRoughXMm)!==sha256SemanticFingerprint(g.studyDoor.rough)||
    sha256SemanticFingerprint(s.occupied.filter(o=>o.id!=='candidate-floor-lamp-base').map(o=>({id:o.id,boxMm:o.box})))!==sha256SemanticFingerprint(g.studyObstacles)||
    (g.source.scope==='native-selected-development'&&sha256SemanticFingerprint(s.roomBands)!==sha256SemanticFingerprint(g.studyBandsMm)))throw Error('IAS_NICHE_FITTED_PREDECESSOR_SOURCE_MISMATCH')
 if(q.sourceGeometryDigest!==g.geometryDigest||!s.sourceId||c.schema!=='ias-room-fitted-station/1'||!finite(q.crossingYZMm,2)||!finite(q.studyWorkerCentreMm,2)||!finite(q.cloakWorkerCentreMm,2)||!finite(q.lampConnectionMm,3)||!validBox(q.lampBasePlanMm)||q.leadRouteMm.length<2||!q.leadRouteMm.every(p=>finite(p,3)))throw Error('IAS_NICHE_FITTED_STALE_OR_INVALID_SOURCE')
 const [y,z]=q.crossingYZMm,studyX=g.studyHostFaceXMm,cloakX=g.cloakHostFaceXMm,wallSpan=cloakX-studyX,setting=c.requirements.supportClearanceMm
 const components=s.applianceComponents,r=components.operatorRadiusMm,w=s.receiverWidthMm,head=c.requirements.targetPullHeadDiameterLengthMm
 const [width,height,projection]=c.socket.overallWHDMm,bodyDepth=c.socket.backboxDepthMm
 if(![wallSpan,setting,r,w,...head,width,height,projection,s.frontDrawRequirementMm,s.ceilingZ,s.radialAllowanceMm,s.mouthMm,g.escape.bodyRadiusMm,c.requirements.trialEffectiveMouthMm,c.requirements.inletTangentMm].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0)||!finite(c.socket.overallWHDMm,3)||!finite(head,2)||!finite(c.conventionalCable.outerMaxWHMm,2)||!c.conventionalCable.outerMaxWHMm.every(n=>n>0)||!c.socket.url||!c.socket.catalogueUrl||!c.socket.backboxCatalogueUrl||!c.conventionalCable.url||!c.electricalEvidence.length)throw Error('IAS_NICHE_FITTED_PRODUCT_REQUIREMENT_INVALID')
 const oldLamp=s.occupied.find(o=>o.id==='candidate-floor-lamp-base')
 if(!oldLamp||q.lampBasePlanMm[2]-q.lampBasePlanMm[0]!==oldLamp.box[2]!-oldLamp.box[0]!||q.lampBasePlanMm[3]-q.lampBasePlanMm[1]!==oldLamp.box[3]!-oldLamp.box[1]!||(q.lampBasePlanMm[0]+q.lampBasePlanMm[2])/2!==q.lampConnectionMm[0]||(q.lampBasePlanMm[1]+q.lampBasePlanMm[3])/2!==q.lampConnectionMm[1]||q.lampConnectionMm[2]!==s.floorConnectionMm[2])throw Error('IAS_NICHE_FITTED_LAMP_ENVELOPE_MISMATCH')
 const W=width!,H=height!,P=projection!,receiverLength=wallSpan+head[1]!,outlet:XYZ=[studyX-P,y,z]
 // Intentional host contact only. Keep other trim and actual lined Study
 // furniture; native raw HAD Study furniture is not a substitute.
 const hostTrim=g.obstacles.filter(o=>o.id==='cloak-west+18trim')
 if(hostTrim.length!==1)throw Error('IAS_NICHE_FITTED_HOST_TRIM_MISSING')
 const normalDraw=s.frontDrawRequirementMm+g.trimMm
 const walls=g.obstacles.filter(o=>o.id.endsWith('+18trim')&&o.id!=='cloak-west+18trim')
 const studyObs=[...g.studyObstacles.filter(o=>o.id!=='candidate-floor-lamp-base'),...walls,{id:'candidate-floor-lamp-base',boxMm:q.lampBasePlanMm}]
 const cloakObs=g.obstacles.filter(o=>o.id!=='cloak-west+18trim')
 const field=(id:string,v:Box,side:'study'|'cloak')=>checkField(id,v,side==='study'?g.studyBandsMm:[g.cloakBoundsMm],side==='study'?studyObs:cloakObs,setting)
 const bodyPlan:Box=[outlet[0],y-W/2,studyX,y+W/2]
 const drawBody=move(bodyPlan,-normalDraw,0),parking=q.frontParkingOffsetMm??150
 if(!Number.isFinite(parking)||parking===0)throw Error('IAS_NICHE_FITTED_FRONT_PARK_INVALID')
 const parkedBody=move(drawBody,0,parking),frontRest=expand(parkedBody,setting),frontTransit=enclosing(bodyPlan,enclosing(drawBody,parkedBody))
 const studyReceiver:Box=[studyX-receiverLength,y-w/2,studyX,y+w/2],cloakReceiver:Box=[cloakX,y-w/2,cloakX+receiverLength,y+w/2]
 const studyWorker=hull(q.studyWorkerCentreMm,r),cloakWorker=hull(q.cloakWorkerCentreMm,r)
 const studyWorkerField=field('study-worker',studyWorker,'study'),cloakWorkerField=field('cloak-worker',cloakWorker,'cloak')
 const studyReceiverField=field('study-receiver',studyReceiver,'study'),cloakReceiverField=field('cloak-receiver',cloakReceiver,'cloak')
 const studyWorkerGap=gap(studyWorker,studyReceiver),cloakWorkerGap=gap(cloakWorker,cloakReceiver)
 const appliance=compareRoomLightingService({sourceId:g.geometryDigest,stationId:'IAS/STUDY/cloak-west-direct-station',outlet,inward:[-1,0],roomBands:g.studyBandsMm,occupied:studyObs.map(o=>({id:o.id,box:o.boxMm})),ceilingZ:s.ceilingZ,operatorCentre:q.studyWorkerCentreMm},components)
 const pinDomain=[outlet[0],y-W/2,z-H/2,studyX,y+W/2,z+H/2],shoulder:XYZ=[...q.studyWorkerCentreMm,components.kneelingShoulderMm]
 const corners=[outlet[0],studyX].flatMap(x=>[y-W/2,y+W/2].flatMap(Y=>[z-H/2,z+H/2].map(Z=>[x,Y,Z] as XYZ)))
 const pinReachReserve=components.reachLimitMm-Math.max(...corners.flatMap(p=>[distance(p,shoulder),distance([p[0]-components.plugDrawMm,p[1],p[2]],shoulder)]))
 const maxPlugW=Math.max(components.plugEnvelopeMm[0]!,components.unpluggedPlugEnvelopeMm[0]!),maxPlugH=Math.max(components.plugEnvelopeMm[1]!,components.unpluggedPlugEnvelopeMm[1]!)
 const pinPlan:Box=[outlet[0]-appliance.useDepthMm,y-W/2-maxPlugW/2,studyX,y+W/2+maxPlugW/2]
 const pinField=field('whole-pin-domain-use',pinPlan,'study'),pinZRange=[z-H/2-maxPlugH/2,z+H/2+maxPlugH/2]
 const frontFields={body:field('catalogue-body',bodyPlan,'study'),transit:field('front-transit',frontTransit,'study'),rest:checkField('separate-front-rest',frontRest,g.studyBandsMm,[...studyObs,...hostTrim],setting),restToHostTrimMm:gap(frontRest,hostTrim[0]!.boxMm),restToReceiverMm:gap(frontRest,studyReceiver),restToWorkerMm:gap(frontRest,studyWorker),transitToWorkerMm:gap(frontTransit,studyWorker)}
 const cable=c.conventionalCable,diagonal=Math.hypot(...cable.outerMaxWHMm)
 const mouth=(d:number,stock:number)=>({diameterMm:d,stockEnvelopeMm:stock,radialReserveMm:(d-stock)/2-s.radialAllowanceMm,status:(d-stock)/2>=s.radialAllowanceMm?'RAW_STOCK_SCREEN_ONLY':'RAW_STOCK_REJECTED'})
 const rawCurrent=mouth(s.mouthMm,diagonal),rawTrial=mouth(c.requirements.trialEffectiveMouthMm,diagonal),headTrial=mouth(c.requirements.trialEffectiveMouthMm,head[0]!)
 const portOffset=c.socket.rearEntryOffsetXZMm===null?null:Math.hypot(...c.socket.rearEntryOffsetXZMm),nominalPort=c.socket.rearKnockoutPresent===true&&portOffset!==null?(c.socket.knockoutDiameterMm-c.requirements.trialEffectiveMouthMm)/2-portOffset:null
 const tangent=c.requirements.inletTangentMm,workPoints={study:[[studyX-tangent,y,z],[studyX-receiverLength+tangent,y,z]] as readonly XYZ[],cloak:[[cloakX+tangent,y,z],[cloakX+receiverLength-tangent,y,z]] as readonly XYZ[]}
 const reachPoints=(p:readonly XYZ[],centre:XY)=>p.map(t=>({pointMm:t,reachMm:distance(t,[...centre,components.kneelingShoulderMm]),reserveMm:components.reachLimitMm-distance(t,[...centre,components.kneelingShoulderMm])}))
 const supportReach={study:reachPoints(workPoints.study,q.studyWorkerCentreMm),cloak:reachPoints(workPoints.cloak,q.cloakWorkerCentreMm)}
 // The resident upstream terminal boundary remains installed. Its front
 // opening must expose the entire straight axial capture. Off-axis park is
 // a plan requirement, not dimensions of a selected component.
 const cabinet:Box=q.terminalCabinetPlanMm??[cloakX,y-90,cloakX+120,y+90]
 if(!validBox(cabinet)||cabinet[0]!==cloakX||cabinet[1]>y-w/2||cabinet[3]<y+w/2||cabinet[2]>cloakReceiver[2])throw Error('IAS_NICHE_TERMINAL_CABINET_RESERVATION_INVALID')
 const cabinetField=field('stationary-terminal-cabinet',cabinet,'cloak')
 const cabinetWorkerGap=gap(cabinet,cloakWorker)
 const parkY=Math.max(cabinet[3],cloakReceiver[3])+setting
 // Conservatively reserve the complete project enclosure envelope as the
 // potentially removable front, not a guessed smaller cover. It draws
 // normal first then tangential; it is entirely parked before axial work.
 const closureDraw=move(cabinet,normalDraw,0)
 const closureParked=move(closureDraw,0,parkY+setting-cabinet[1])
 const sidePark=expand(closureParked,setting)
 const closureTransit=enclosing(cabinet,enclosing(closureDraw,closureParked))
 const closureTransitField=field('cloak-closure-transit-before-axial-capture',closureTransit,'cloak')
 const closureTransitWorkerGap=gap(closureTransit,cloakWorker)
 const park=checkField('separate-cloak-terminal-closure-rest',sidePark,[g.cloakBoundsMm],[...cloakObs,...hostTrim],setting)
 const parkGaps={toCaptureMm:gap(sidePark,cloakReceiver),toWorkerMm:gap(sidePark,cloakWorker),toCabinetMm:gap(sidePark,cabinet),toHostTrimMm:gap(sidePark,hostTrim[0]!.boxMm)}
 const parkReach=reachPoints([[sidePark[0],sidePark[1],z],[sidePark[0],sidePark[3],z],[sidePark[2],sidePark[1],z],[sidePark[2],sidePark[3],z]],q.cloakWorkerCentreMm)
 const terminalBoundary={axisYZMm:q.crossingYZMm,hostFaceXMm:cloakX,installedCabinetReservationMm:cabinet,cabinetField,cabinetWorkerGapMm:cabinetWorkerGap,fullOpenCapturePlanMm:cloakReceiver,upperLowerGrossSideBandsMm:[cabinet[3]-cloakReceiver[3],cloakReceiver[1]-cabinet[1]],upperLowerBandsBeyondSettingMm:[cabinet[3]-cloakReceiver[3]-setting,cloakReceiver[1]-cabinet[1]-setting],minimumSourceDrawMm:s.frontDrawRequirementMm,actualReservationNormalDrawMm:normalDraw,closureDrawBodyPlanMm:closureDraw,closureParkedBodyPlanMm:closureParked,closureTransitPlanMm:closureTransit,closureTransitField,closureTransitWorkerGapMm:closureTransitWorkerGap,offAxisClosureRestPlanMm:sidePark,park,parkGapsMm:parkGaps,parkCornerReach:parkReach,requiredEffectiveAxialOpeningMm:c.requirements.trialEffectiveMouthMm,actualStationaryEnclosure:null,terminalCoordinatesMm:null,actualFrontOpeningMm:null,actualSupportAndRest:null,actualToolEnvelopeMm:null,enteredFrom:'Separately retained off-axis resident feeder, independently restrained; local segment remains straight.',scope:'Require independently mounted enclosure exposing aligned full-open axial passage. Release and independently park any obstruction before axial capture; resident terminals/feeder stay off-axis and unloaded. Whole cabinet envelope is a conservative front-removal proxy with normal then lateral motion and a separate padded rest before capture; no actual product or removable component dimensions inferred. Actual termination/tail, opening/cover/box, support, tool and classification remain absent.',qualified:false}
 const leadRoute=q.leadRouteMm,leadEndpoints=leadRoute[0]!.every((v,i)=>v===outlet[i])&&leadRoute.at(-1)!.every((v,i)=>v===q.lampConnectionMm[i])
 const lead=routeScreen(leadRoute,studyObs.filter(o=>o.id!=='candidate-floor-lamp-base'),setting),leadWithinRoom=leadContained(leadRoute,g.studyBandsMm,s.ceilingZ),leadReserve=s.suppliedLeadMm-lead.lengthMm-s.leadAllowanceMm
 // Exact retained board geometry plus deliberately adverse straight low feed.
 // No new way is inferred from clear local board space.
 const xywh=(v:V):Box=>box([v[0]!,v[1]!,v[0]!+v[2]!,v[1]!+v[3]!])
 const boardStation=xywh(s.board.stationXYWHMm),boardField=xywh(s.board.workingFieldXYWHMm)
 const boardChecks=s.board.obstacles.map(o=>({id:o.id,gapMm:gap(boardField,o.box)})).sort((a,b)=>a.gapMm-b.gapMm||a.id.localeCompare(b.id))
 const boardPoint:XYZ=[boardStation[2],(boardStation[1]+boardStation[3])/2,z]
 const directRoute=routeScreen([[cloakX,y,z],[boardPoint[0],y,z],boardPoint],g.obstacles.filter(o=>o.id!=='service-utility-electricalStation'),setting)
 const escapeCut=g.escape.points.slice(1).flatMap((v,i)=>{const a=g.escape.points[i]!;return a[0]===v[0]&&a[0]>cloakX&&a[0]<boardPoint[0]&&y>=Math.min(a[1],v[1])&&y<=Math.max(a[1],v[1])?[{fromMm:a,toMm:v,intersectsDirectFeedPlan:true,bodyRadiusMm:g.escape.bodyRadiusMm,minimumProtectedWorkSeparationMm:setting,minimumClearStripWidthMm:2*(g.escape.bodyRadiusMm+setting)}]:[]})
 // A separate transverse worker crossing in the southern dry hall is bounded
 // by the actual final exit threshold and explicitly excluded outdoor court.
 // This is not a proof against a different independently supported route in 3D.
 const court=g.obstacles.find(o=>o.id==='court-outdoor-not-indoor-shortcut')
 const last=g.escape.points.at(-1)!,penultimate=g.escape.points.at(-2)!
 const dryWorkerCrossing=escapeCut.length===1&&court&&last[0]===penultimate[0]&&last[1]<penultimate[1]&&last[0]>=court.boxMm[0]!&&last[0]<=court.boxMm[2]!&&court.boxMm[1]!>penultimate[1]?
  (()=>{const minY=last[1]+r+setting,maxY=court.boxMm[1]!-r-setting,requiredSouth=last[1]-g.escape.bodyRadiusMm-r-setting,requiredNorth=penultimate[1]+g.escape.bodyRadiusMm+r+setting
   return {crossingXMm:last[0],drySouthernTerritoryYMm:[last[1],court.boxMm[1]],workerCentreYMm:[minY,maxY],protectedRequiredCentreYMm:{southAtMost:requiredSouth,northAtLeast:requiredNorth},southDeficitMm:Math.max(0,minY-requiredSouth),northDeficitMm:Math.max(0,requiredNorth-maxY),maximumNorthWorkerRadiusMm:(court.boxMm[1]!-penultimate[1]-g.escape.bodyRadiusMm-2*setting)/2,status:minY>requiredSouth&&maxY<requiredNorth?'LOCAL_DRY_TRANSVERSE_WORKER_CROSSING_REJECTED':'TRANSVERSE_CENTRE_DOMAIN_ONLY',scope:'Conservative dry south hall boundary at source final-exit endpoint and outdoor court start; 600 square worker held wholly inside this dry territory with 25 setting. Existing route swept body remains available. No claim against a remote supported route outside this local territory or a qualified overhead bridge.'
  }
  })():null
 const upstream={board:{stationXYWHMm:s.board.stationXYWHMm,workingFieldXYWHMm:s.board.workingFieldXYWHMm,stationPlanMm:boardStation,workingFieldPlanMm:boardField,staticChecks:boardChecks,staticFieldClear:boardChecks.every(o=>o.gapMm>=setting),incoming:s.board.incoming,dryDistribution:s.board.dryDistribution,retainedWays:s.board.retainedWays},straightLowTrial:{...directRoute,escapeCut,dryWorkerCrossing,status:'DIRECT_LOW_UPSTREAM_ROUTE_REJECTED'},localIsolationBoundary:{candidateOnly:true,actualDevice:null,actualSupplyCircuit:null,accessibleDryEnclosure:null},actualRenewableDryRoute:null,independentlyAccessibleIsolationConfirmed:false,continuousSupplyQualified:false,electricalEvidence:c.electricalEvidence,scope:'Direct low trial crosses the protected front exit if the source sweep crosses this candidate axis, and fixed/wet territory. A separately accessible local isolator can bound a short branch only after circuit/device/protection and renewable upstream route are established. No hidden head duct, floor trench, protected hall work territory or new way assumed. A different dry route needs complete plan/section with actual permanent and temporary access outside the protected sweep.'}
 const nativeDoor=screenDirectStationNativeDoor(g.studyDoor,[{id:'relocated-lamp-base',box:q.lampBasePlanMm},{id:'fixed-catalogue-outlet',box:bodyPlan}],setting)
 const host=g.walls.find(o=>o.id==='cloak-west')
 if(!host||host.finishedFaces[0]!==studyX||host.finishedFaces[1]!==cloakX)throw Error('IAS_NICHE_FITTED_HOST_SOURCE_MISMATCH')
 const hostTangentialReserve=Math.min(y-host.a[1],host.b[1]-y)-w/2
 const trimEntry={studyHostFaceXMm:studyX,cloakHostFaceXMm:cloakX,retainedDecorativeTrimMm:g.trimMm,actualSleeveAndClosure:null,scope:'Intentional host contact only; local trim exclusion does not authorize a cut. Actual liner, sealing, trim termination, protected/acoustic assembly and retention remain unresolved.'}
 const issues:string[]=[]
 if(!pass(studyWorkerField)||!pass(cloakWorkerField)||!pass(studyReceiverField)||!pass(cloakReceiverField)||studyWorkerGap<setting||cloakWorkerGap<setting||hostTangentialReserve<setting)issues.push('IAS_NICHE_AXIAL_FIELDS_REJECTED')
 if([...supportReach.study,...supportReach.cloak].some(t=>t.reserveMm<0)||receiverLength<=2*tangent)issues.push('IAS_NICHE_SUPPORT_POINT_REACH_REJECTED')
 if(appliance.issues.length||pinReachReserve<0||!pass(pinField)||pinZRange[0]!<setting||s.ceilingZ-pinZRange[1]!<setting)issues.push('IAS_NICHE_APPLIANCE_PIN_ACCESS_REJECTED')
 if(![frontFields.body,frontFields.transit,frontFields.rest].every(pass)||[frontFields.restToReceiverMm,frontFields.restToWorkerMm,frontFields.transitToWorkerMm].some(n=>n<setting))issues.push('IAS_NICHE_FRONT_REST_REJECTED')
 if(terminalBoundary.upperLowerBandsBeyondSettingMm.some(n=>n<0))issues.push('IAS_NICHE_TERMINAL_SIDE_BAND_REJECTED')
 if(nativeDoor.status==='NATIVE_INWARD_GEOMETRY_REJECTED')issues.push('IAS_NICHE_NATIVE_DOOR_FIXED_COMPONENT_REJECTED')
 if(!pass(cabinetField)||cabinetWorkerGap<setting||!pass(closureTransitField)||closureTransitWorkerGap<setting||!pass(park)||Object.values(parkGaps).some(n=>n<setting)||parkReach.some(n=>n.reserveMm<0))issues.push('IAS_NICHE_TERMINAL_CLOSURE_REST_REJECTED')
 if(!leadEndpoints||!leadWithinRoom||leadReserve<0||lead.conflicts.length)issues.push('IAS_NICHE_PORTABLE_LEAD_REJECTED')
 if(nominalPort===null||nominalPort<0||rawTrial.status==='RAW_STOCK_REJECTED'||headTrial.status==='RAW_STOCK_REJECTED'||head[0]!<diagonal)issues.push('IAS_NICHE_TRIAL_PORT_OR_STOCK_REJECTED')
 const stages=[
  {state:'verify circuit identity, isolate and stop service',permanent:'Lamp on its own bearing; all circuit fixings, enclosure and resident supply retained.',temporary:'None released. Actual safe isolation required before fixed work.'},
  {state:'Study front and Cloak closure open and park',permanent:'Backbox, mounted terminal boundary and nonmoving cable restraints remain independently fixed.',temporary:'Engage actual positive independent front/closure rests before final fixing; complete Study body normal then lateral. Verify independently parked before clearing full axial strips. No conductor carries either component.'},
  {state:'straight old branch capture',permanent:'Nonrenewed circuits and resident feeder stay off-axis, restrained and isolated.',temporary:'Near and far supports on both faces; overlap retention before each release. Full wall plus head axial length on each side; no loaded turn, no extraction through a trapped cover.'},
  {state:'straight new branch in reverse',permanent:'Resident upstream route still independently supported.',temporary:'Same full capture corridor and independent support handoffs in reverse. Ø16 trial raw stock only; actual effective liner, head and terminated ends unknown.'},
  {state:'restore supported terminations and both closures',permanent:'Independent new branch restraints, protective conductor, actual terminations, boundary seals and both covers restored.',temporary:'Reverse both separately parked closure paths; supports stay engaged until actual permanent retention and electrical verification.'}
 ]
 const result={schema:'ias-room-lighting-niche-fitted/1',source:{geometry:g.source,predecessorSourceId:s.sourceId,predecessorWitness:witness,scope:'Exact caller-supplied fitted source fingerprint and occupied binding plus retained native furniture/door correspondence; fresh native ownership remains caller responsibility.',comparisonOnly:true},choice:q,wall:{spanMm:wallSpan,axisYZMm:q.crossingYZMm,hostTangentialReserveMm:hostTangentialReserve,trimEntry},product:{reference:c.socket,outlet,bodyPlanMm:bodyPlan,bodyZRangeMm:[z-H/2,z+H/2],fixedBackboxPlanMm:bodyDepth===null?null:[studyX-bodyDepth,y-W/2,studyX,y+W/2],nominalPortOffsetMm:portOffset,nominalTrialPortRadialReserveMm:nominalPort,actualPinCentreMm:null,internalBodyDepthMm:c.socket.internalBodyDepthMm,terminalToolEnvelopeMm:null,bodyQualified:false},
 appliance:{comparison:appliance,pinDomainMm:pinDomain,pinField,pinZRangeMm:pinZRange,pinReachReserveMm:pinReachReserve,lead:{...lead,endpointsMatch:leadEndpoints,withinRoom:leadWithinRoom,allowanceMm:s.leadAllowanceMm,suppliedReferenceLengthMm:s.suppliedLeadMm,reserveMm:leadReserve,actualRoutingQualified:false}},
 nativeDoor,frontRest:{minimumSourceDrawMm:s.frontDrawRequirementMm,actualReservationNormalDrawMm:normalDraw,drawBodyPlanMm:drawBody,parkedBodyPlanMm:parkedBody,restPlanMm:frontRest,frontTransitPlanMm:frontTransit,...frontFields,physicalRestQualified:false},
 capture:{receiverLengthMm:receiverLength,study:studyReceiverField,cloak:cloakReceiverField,studyWorker:studyWorkerField,cloakWorker:cloakWorkerField,studyWorkerGapMm:studyWorkerGap,cloakWorkerGapMm:cloakWorkerGap,workPointsMm:workPoints,supportReach,actualRestraintAndCradleDimensions:null,actualLoadQualified:false},
 supply:{stock:cable,requiredEffectiveMouthMm:diagonal+2*s.radialAllowanceMm,previousGuideReferenceOnly:rawCurrent,trialRaw:rawTrial,trialHead:{...headTrial,lengthMm:head[1],manufacturerEvidence:null},retainedMI:s.retainedMI,terminalBoundary,upstream},stages,issues,status:issues.length?'NICHE_LOCAL_PLAN_REJECTED':'NICHE_LOCAL_AXIAL_AND_APPLIANCE_SCREEN_ONLY',completeRenewalStatus:'HELD_UPSTREAM_AND_ACTUAL_FITTED_SUPPORT',physicalAcceptance:false,ownerAcceptance:false,materialAdmission:false,protectedRouteAcceptance:false,actualFittedMovingEnvelopeQualified:false,unsupportedStateCount:null,minimumWholeClearanceMm:null}
 return {...result,applicabilityDigest:sha256SemanticFingerprint({geometry:g,predecessor:s,products:c,choice:q,result})}
}
