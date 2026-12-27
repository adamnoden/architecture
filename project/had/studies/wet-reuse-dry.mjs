// G116: polar rotation of the actual G115 dry operations, NOT adopted lodge design.
// All rectangles use [x,y,width,length] in design millimetres.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const ROOT=fileURLToPath(new URL('../../../',import.meta.url))
const F=x=>+x.toFixed(6),X=r=>r[0]+r[2],Y=r=>r[1]+r[3]
const overlap=(a,b)=>F(Math.max(0,Math.min(X(a),X(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(Y(a),Y(b))-Math.max(a[1],b[1])))
const box=([a,b,c,d])=>[a,b,c-a,d-b]
const band=(a,b,r)=>{assert(a[0]===b[0]||a[1]===b[1]);return [Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r]}
const bounds=ps=>[Math.min(...ps.map(p=>p[0])),Math.min(...ps.map(p=>p[1])),Math.max(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[1]))]
const rect=(r,T)=>box(bounds([[r[0],r[1]],[X(r),r[1]],[X(r),Y(r)],[r[0],Y(r)]].map(T)))
const hits=(r,obs)=>obs.map(o=>({id:o.id,overlapMm2:overlap(r,o.plan)})).filter(o=>o.overlapMm2>0)
const sweep=(points,r,obs)=>points.slice(1).map((to,i)=>({from:points[i],to,plan:band(points[i],to,r),clashes:hits(band(points[i],to,r),obs)}))
const actualNull=Object.freeze({allSourcesDeadAndProtected:null,actualWestSupplyAndPV:null,receivedSiteAndGrade:null,ratedRemoteEndCapture:null,actualFittedReelStockAndTools:null,actualSupportedFrameCarrierAndPassage:null,actualStructuralAndFireWeatherOpening:null,actualHouseTerminalAndReturn:null,actualStationaryAndMovingRetention:null,actualSafeFloodFreeEscape:null})
export const REUSE_DRY=Object.freeze({station:Object.freeze([-2058,-5184.5,2823,2714.5]),host:Object.freeze([-1444,-9463.5,2209,3009]),separationEachMm:35})
function rotStation(d,T){
 const c=d.coils
 return {outer:rect(d.station.outer,T),room:rect(d.station.room,T),mouth:T(d.station.mouth),actor:rect(c.actor,T),actorCentre:T(d.reach.baseline.actorCentre),receiver:rect(c.receiver,T),actorPortal:rect(c.actorPortal,T),coilPortal:rect(c.coilPortal,T),actorApproach:rect(c.westApproach,T),oldRest:rect(c.oldRest,T),newParkedRest:rect(c.newParkedRest,T),newActiveRest:rect(c.newActiveRest,T),outsideOld:rect(c.outsideRestOld,T),outsideNew:rect(c.outsideRestNew,T),actorIngress:c.actorIngress.points.map(T),axisOld:rect(c.oldAxis,T),axisNew:rect(c.newAxis,T),
 stages:c.localStages.map(q=>({id:q.id,points:q.points?.map(T)??null,swept:q.swept?.map(v=>rect(v.plan,T))??[],overlapMm2:q.overlaps?.reduce((n,o)=>n+o.overlapMm2,0)??null,actualCapture:null})),sameTangentClashMm2:overlap(rect(c.oldAxis,T),rect(c.newActiveRest,T)),actualDoorsAndCapture:null}
}
function rotHost(h,T){return {outer:rect(h.outer,T),room:rect(h.room,T),approach:rect(h.dryExternalApproach,T),board:rect(h.board,T),pv:rect(h.pv,T),boardWorking:rect(h.boardWorking,T),pvWorking:rect(h.pvWorking,T),dryAisle:rect(h.dryAisle,T),actorPortal:rect(h.personnelPortal,T),cargoPortal:rect(h.cargoPortal,T),bodyRoute:h.bodyRoute.map(T),cargo:h.cargoLanes.map(q=>({id:q.id,axis:q.axis.map(T),sweep:rect(q.sweep,T),rest:rect(q.rest,T),gauge:q.requiredCaptureGauge,actualCapture:null})),actualIndependentSupply:null}}
export function readReuseDrySources(root=ROOT){
 const git=(rev,path)=>JSON.parse(execFileSync('git',['-C',root,'show',rev+':'+path],{maxBuffer:30*1024*1024}))
 return {g115:git('5e9fb37c','project/had/studies/wet-detached-result.json'),g44:git('a74231d8','project/ias/studies/room-lighting-independent-feeder.results.json'),live:JSON.parse(readFileSync(root+'/project/had/studies/water-replan.json')).model}
}
export function compareReuseDry(g115,g44,live,actual=actualNull){
 assert.deepEqual(Object.keys(actual).sort(),Object.keys(actualNull).sort())
 assert(Object.values(actual).every(x=>x===null),'No physical evidence or remote fittings supplied by comparison')
 assert.equal(g115.physicalAcceptance,false);assert.equal(g44.physicalAcceptance,false)
 const d=g115.dry,s=g44.source,g=s.geometry,t=s.clearanceMm,r=s.receiverWidthMm/2,grade=live.gardenFailureBypass.grade
 assert.deepEqual(d.routeToFoot.protectedFrontRoute,live.gardenFailureBypass.frontApproach.route,'retained full folded route drift')
 assert.deepEqual(d.routeToFoot.westBypass,live.gardenFailureBypass.bypass,'retained endpoint drift')
 assert.equal(grade,d.reach.baseline.sourceGradeComparatorMm)
 assert.deepEqual(g115.sameState.dryAxis,[3210,1911.25,600])
 const [x0,y0,W,H]=REUSE_DRY.station,[hx,hy]=REUSE_DRY.host
 const p=d.station.outer,h=d.host.outer
 // Clockwise rigid transform. Former west personnel/cargo portals now north;
 // former north axial terminal now east. Opposite rigid rotation tests west mouth.
 const transform=(p,q,sign)=>(v)=>sign===1?[q[0]+v[1]-p[1],q[1]+X(p)-v[0],...v.slice(2)]:[q[0]+Y(p)-v[1],q[1]+v[0]-p[0],...v.slice(2)]
 const station=rotStation(d,transform(p,REUSE_DRY.station,1)),westMouth=rotStation(d,transform(p,REUSE_DRY.station,-1))
 // Host source explicitly permits mirrored plan, preserving independent lane reservations.
 const host=rotHost(d.host,v=>[hx+v[1]-h[1],hy+v[0]-h[0],...v.slice(2)])
 assert.deepEqual(station.outer,REUSE_DRY.station);assert.deepEqual(westMouth.outer,REUSE_DRY.station);assert.deepEqual(host.outer,REUSE_DRY.host)
 const guards=d.routeToFoot.protectedFrontGuards,sourceBypass=live.gardenFailureBypass.groundPathEnvelope
 const territory=[{id:'station',plan:station.outer},{id:'station north access',plan:station.actorApproach},{id:'station old rest',plan:station.outsideOld},{id:'station new rest',plan:station.outsideNew},{id:'board/PV host',plan:host.outer},{id:'host north approach',plan:host.approach},...host.cargo.map(q=>({id:q.id+' cargo',plan:q.sweep}))]
 const guardChecks=territory.map(q=>({...q,foldedClashes:hits(q.plan,guards)}))
 // Foot endpoint exists in source; no assertion about land beyond source envelope.
 const w=d.station.requiredProtectedFrontageMm-REUSE_DRY.separationEachMm // 1200 source approach target
 assert.equal(w,d.host.windowInterference.sourceApproachTargetMm)
 const side=REUSE_DRY.separationEachMm*2,westEdge=x0-side-w,centreX=westEdge+w/2,sourceWest=Math.min(...sourceBypass.map(q=>q[0]))
 const foot=d.routeToFoot.endpoint,bypass=d.routeToFoot.westBypass,joinY=foot[1],hostExit=host.bodyRoute.at(-1),stationExit=station.actorIngress[0]
 const routeHost=[hostExit,[centreX,hostExit[1]],[centreX,joinY],foot.slice(0,2)]
 const routeStation=[stationExit,[stationExit[0],joinY],foot.slice(0,2)]
 const solids=[{id:'station wall/body',plan:station.outer},{id:'host body',plan:host.outer},...guards.filter(q=>!q.id.includes('landing 5'))]
 const hostEscape=sweep(routeHost,w/2,[...solids,...host.cargo.map(q=>({id:q.id+' cargo',plan:q.rest}))])
 const stationEscape=sweep(routeStation,w/2,[...solids,{id:'station old exterior rest',plan:station.outsideOld},{id:'station new exterior rest',plan:station.outsideNew}])
 // End roles remain independent; whole route missing irrespective of clearance.
 const escape={sourceWestExtentMm:sourceWest,minimumWestReservationMm:westEdge,extentShortfallMm:F(sourceWest-westEdge),eastStationGuardGapMm:guards.filter(q=>q.plan[0]>=X(station.outer)).reduce((n,o)=>Math.min(n,o.plan[0]-X(station.outer)),Infinity),hostStationOuterGapMm:station.outer[1]-Y(host.outer),requiredLanePlusTwoMarginsMm:w+side,hostRoute:routeHost,stationRoute:routeStation,hostSweeps:hostEscape,stationSweeps:stationEscape,sourceFoot:foot,sourceBypass:bypass,actualSiteAndProtection:null}
 // Reflection/rotation never improves the same local reach. Height trial shifts
 // only the terminal Z; no claim of installed tail, pull head or remote mechanism.
 const centre=station.actorCentre,mouth=station.mouth,plan=Math.hypot(centre[0]-mouth[0],centre[1]-mouth[1]),shoulder=grade+s.platform.shoulderMm,reach=s.platform.reachMm,delta=Math.sqrt(Math.max(0,reach**2-plan**2))
 const reachAt=z=>F(Math.hypot(plan,z-shoulder))
 const zMin=F(shoulder-delta),zMax=F(shoulder+delta)
 const westWindow=live.archOpeningRegister.GROUND.find(q=>q.id==='west-window-0')
 // Source raw west window centre and sill used only for an under-window stress.
 const highAt=800,windowMax=westWindow.sill-r-t
 const height={actorCentre:centre,mouth,gradeComparatorMm:grade,shoulderZ:shoulder,planReachMm:F(plan),lowReachMm:reachAt(mouth[2]),lowReserveMm:F(reach-reachAt(mouth[2])),minimumMouthRaiseMm:F(zMin-mouth[2]),allowableMouthZ:[zMin,zMax],underWindowGrossZMax:windowMax,underWindowReachIntersection:[zMin,Math.min(windowMax,zMax)],highTrialZ:highAt,highTrialReachMm:reachAt(highAt),highTrialWindowReserveMm:windowMax-highAt,ownerIndependentLowWestReachMm:645.174,ownerIndependentLowWestReserveMm:-45.174,scope:'Owner independent 645.174 comparator recorded distinctly; exact G115 transformed actor shape returns its invariant 644.204936. A 600 manual reach is not established merely by rotating plan. Height adjustment necessary only; no mechanism, port, supplied fitting or vertical support.',actualReachAndHeight:null}
 // Indoor source floor bands at x=680..1289.5 are clipped at Y489.5.
 // A route needs a 100 receiver +25 adjacent-object setting even before floor-side allowance.
 const desk=g.studyObstacles.find(q=>q.id==='study-desk'),floor=g.studyBandsMm.find(q=>q[0]===489.5&&q[1]===489.5)
 assert(floor&&desk)
 const southBandGap=desk.boxMm[1]-floor[1],southNeed=2*r+t
 const south={sourceFloorBand:floor,desk:desk.boxMm,governingXBand:[desk.boxMm[0],g.studyBandsMm[0][0]],rawDepthMm:southBandGap,minimumGrossDepthMm:southNeed,deficitMm:F(southNeed-southBandGap),centreAtLeastMm:floor[1]+r,centreAtMostMm:desk.boxMm[1]-r-t,twoSettingsDeficitMm:F(2*r+2*t-southBandGap),actor650DeficitMm:2*(s.platform.optimisticSquareMm/2+t)-southBandGap,actualSouthUnderfloorOrDeskRelease:null}
 // Test the direct west indoor routes on both retained and off-axis bands.
 const indoorObs=g.studyObstacles.map(o=>({id:o.id,plan:box(o.boxMm)}))
 const trialYs=[2100,g115.sameState.dryAxis[1],(south.centreAtLeastMm+south.centreAtMostMm)/2]
 const routes=trialYs.map(y=>{const a=[s.externalFinishMm,y],b=[g.studyHostFaceXMm,y],p=band(a,b,r);return {axis:[...a,mouth[2],...b,mouth[2]],plan:p,conflicts:hits(p,indoorObs),sourceFloorExcluded:y===trialYs[2],actualReachablePortAndSupport:null}})
 // Elevated lane may avoid planar furniture only with actual heights and positive
 // stationary/moving support. Remote actuator cannot erase fitted path conflicts.
 const carrierNeed=2*r+2*t
 const westMouthExit=[westMouth.outer[0],westMouth.mouth[1]]
 const eastMouthExit=[X(station.outer),station.mouth[1]]
 const externalCarrierPoints=[westMouth.mouth.slice(0,2),westMouthExit,[centreX,westMouthExit[1]],[centreX,2100],[d.host.windowInterference.weatherPlaneDesignRelativeTrialMm,2100],[s.externalFinishMm,2100]]
 const externalCarrier=sweep(externalCarrierPoints,r,guards)
 const carriers={eastMouth:{exit:eastMouthExit,availableAlongGuardMm:escape.eastStationGuardGapMm,minimumGrossCarrierMm:carrierNeed,shortfallMm:carrierNeed-escape.eastStationGuardGapMm},westMouth:{route:externalCarrierPoints,sweeps:externalCarrier,sourceGradeComparatorMm:grade,sourceGradeCarryReserveAt600Mm:600-r-grade-s.requiredCarryHeadroomMm-t,sourceGradeCarryReserveAt750Mm:750-r-grade-s.requiredCarryHeadroomMm-t,stationApproachOverlapsMm2:overlap(westMouth.actorApproach,host.approach),hostApproachClashes:hits(westMouth.actorApproach,[{id:'host body',plan:host.outer},...host.cargo.map(q=>({id:q.id,plan:q.rest}))]),actualSupportedBendsAndDryEndStations:null,actualSafeLoadingOrIndependentCarrier:null},height750:{reachMm:reachAt(750),sillReserveAfterSettingMm:windowMax-750,actualSupportAndWindowAccess:null}}
 const held=d.route.finalCuts,windowOpening=[westWindow.centre-westWindow.width/2,westWindow.centre+westWindow.width/2]
 const isolatedRemote={required:['all-source dead test and retained protective conductor','both-end independent remote positive retention, safe failure and load limit','separate supported exterior rigid pieces and exposed dry bends','individual fitted passage/tool envelopes','reachable actuator and both terminal closures without entering the wet or protected route','measured cable/reel bending and pull-force limits','rated receiving/rest, no loaded turns or hidden midspan release','test and restore electrical protection'],endOnlyProtocol:d.protocol.sourceStages.map(q=>q.id),actualMechanism:null,manualReachWaived:false,lowDirectRouteClashesRetained:true,actualSafeRenewal:false}
 const localStudy={preservedDeskChairEmitter:indoorObs,westWindowRawBand:windowOpening,westWindowSill:westWindow.sill,south,lowRoutes:routes,highAtPlanObstaclesStillRetained:true,actualThreeDimensionalFurnitureAndWindowOperation:null,existingD6DeficitMm:held.D6.deficitMm,existingD8DeficitMm:held.D8.deficitMm,existingCabinetDeficitMm:held.cabinet.deficitMm,studyReauthorMinimum:'A continuous dry maintenance/receiver strip within the existing Study: at the clipped south floor, desk face Y≥614.5 (one setting) or ≥639.5 (two settings) to fit gross 100 band only; no 650 actor access yet. Alternatively reauthor a reachable distinct stationary terminal on a qualified exposed high route. Keep windows and occupied local bore unchanged; then prove complete fitted removal and reinstatement, not simply modify desk by 14.5 mm.'}
 return {schema:'had-g116-stepped-dry/1',station,westMouth,host,guardChecks,escape,height,carriers,localStudy,isolatedRemote,actual,physicalAcceptance:false,siteAcceptance:false,completeDryRenewalQualified:false,completeRouteProved:false,adoptedHouse:false,
 decision:'Reject local dry rotation as complete operation; buildings clear folded guard, but independent west escape needs additional 728 mm authored site extent and direct indoor renewal remains obstructed. The necessary architectural decision is separate, genuinely maintainable local Study electrical territory (without changing windows); no more displaced footprints. Any future dry host also requires qualified west escape and real isolation/support.'}
}
