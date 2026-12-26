// G111 independent full source gauge stress and separate dry aisle reservation.
// This is not a new pipe fitting selection or physical support proof.
import assert from 'node:assert/strict'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
import {bindWetHouseSources} from './wet-house-sources.mjs'
const f=v=>+v.toFixed(6),min=v=>Math.min(...v)
const toPlan=([x,y,z,w,d])=>[x,y,w,d]
const overlap=(a,b)=>Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])>1e-8&&Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])>1e-8
const expand=(p,d)=>[p[0]-d,p[1]-d,p[2]+2*d,p[3]+2*d]
const stroke=(p,q,r)=>[Math.min(p[0],q[0])-r,Math.min(p[1],q[1])-r,Math.abs(p[0]-q[0])+2*r,Math.abs(p[1]-q[1])+2*r]
function packing(room,obstacles,w,d,extra=10){
 // Exact orthogonal empty-rectangle screen in the represented AABB
 // exclusion union: a feasible rectangle can be translated SW to an edge.
 const [X,Y,W,D]=room,observed=obstacles.map(o=>({...o,expanded:expand(o.plan,extra)})).filter(o=>overlap(room,o.expanded))
 const xs=[X,...observed.map(o=>o.expanded[0]+o.expanded[2])].filter(x=>x>=X&&x+w<=X+W+1e-8)
 const ys=[Y,...observed.map(o=>o.expanded[1]+o.expanded[3])].filter(y=>y>=Y&&y+d<=Y+D+1e-8)
 const tested=xs.flatMap(x=>ys.map(y=>[x,y,w,d])),feasible=tested.filter(p=>observed.every(o=>!overlap(p,o.expanded)))
 return {room,required:[w,d],roomRawWidthDifferenceMm:f(W-w),roomRawDepthDifferenceMm:f(D-d),tested:tested.length,firstRepresentedEmptyPlan:feasible[0]??null,feasibleCount:feasible.length,obstacles:observed,actualAccessAndConnection:null,physicalRoomQualified:false}
}
export const renewalTerritorySettings={targetReserve:15,travel:745,settingEach:10,commonUpward:false,
 actual:{matchedFittingAndTool:null,stationaryTailAndIndependentBearings:null,firstRestDriveAndSupport:null,accessDoorAndApproach:null,siteReceivingAndConditions:null,isolatedDrainAndActualProduct:null}}
export function compareWetHouseRenewalTerritory(inputs=bindWetHouseSources(),settings=renewalTerritorySettings){
 const {source:s,prior}=inputs,ref=prior.access.gaugeRenewal.sourceGauge,margin=settings.targetReserve
 assert.deepEqual(ref,[640,630,720]);assert.equal(settings.targetReserve,15);assert.equal(settings.settingEach,10);assert(Object.values(settings.actual).every(v=>v===null))
 const radius=Math.max(...prior.inside.routes.map(r=>r.radius+r.sagitta)),neededX=ref[0]/2+radius+margin,neededZ=ref[2]/2+radius+margin
 const px=settings.pitchX??Math.ceil(neededX),pz=settings.pitchZ??Math.ceil(neededZ)
 const low=ref[2]/2+settings.travel+margin,high=low+pz,height=s.wet.source.geometry.firstRCUnderside
 const capture=prior.exactFixedBay.support.releaseBodyAllowance+2*prior.exactFixedBay.support.stationaryTailAllowanceEach+2*prior.exactFixedBay.support.captureAllowanceEach
 assert.equal(capture,1100)
 const dims=[ref[0]+px+2*margin,capture+2*margin],aisle=2*(prior.access.settings.actorRadius+settings.settingEach+margin),totalWidth=dims[0]+aisle,axial=dims[1]
 const q=[[0,low],[px,low],[0,high],[px,high]].map(([x,z],i)=>({id:prior.raised.settings.ids[i],x,z,low:i<2}))
 const rows=q.map(t=>{
  const dir=settings.commonUpward?1:t.low?-1:1,delta=dir*settings.travel,initial=[t.x-ref[0]/2,-ref[1]/2,t.z-ref[2]/2,...ref],sweep=[initial[0],initial[1],initial[2]+Math.min(delta,0),initial[3],initial[4],initial[5]+Math.abs(delta)],rest=[initial[0],initial[1],initial[2]+delta,...initial.slice(3)]
  const tube=(a,b)=>tubeBoxGap([[a.x,-capture/2,a.z],[a.x,capture/2,a.z]],b,radius)
  const siblings=q.filter(a=>a!==t).map(a=>({id:a.id,installed:f(tube(a,initial)),moving:f(tube(a,sweep)),firstRest:f(tube(a,rest))}))
  const tail=f((capture-ref[1])/2-radius),floor=f(sweep[2]),ceiling=f(height-sweep[2]-sweep[5])
  return {id:t.id,x:t.x,z:t.z,direction:dir,initial,sweep,rest,siblings,tail,floor,ceiling,installedToRest:settings.travel-ref[2],actualRatedSupport:null,actualFitting:null}
 })
 const reserves={movingSibling:min(rows.flatMap(r=>r.siblings.map(v=>v.moving))),firstRest:min(rows.flatMap(r=>r.siblings.map(v=>v.firstRest))),tail:min(rows.map(r=>r.tail)),floor:min(rows.map(r=>r.floor)),ceiling:min(rows.map(r=>r.ceiling)),installedToRest:min(rows.map(r=>r.installedToRest))}
 const walls=s.wet.source.geometry.groundWalls,wall=id=>walls.find(w=>w.id===id),west=wall('service-spine').finishedFaces[1],east=s.wet.source.geometry.wallX[0],south=s.utilityInlet.walls.innerFaceY
 const utilN=wall('utility-north').finishedFaces,plantS=wall('plant-intermediate-arch').finishedFaces,plantN=wall('plant-north').finishedFaces[0]
 const rooms={utility:[west,south,east-west,utilN[0]-south],lobby:[west,utilN[1],east-west,plantS[0]-utilN[1]],plant:[west,plantS[1],east-west,plantN-plantS[1]]}
 const h=s.occupied.utility,p=s.occupied.plant,fan=s.wet.source.retained.fan
 const obstacles=[
  ...['washerReservation','washerFirstRest','sink','rearServiceChase','valveBay','electricalStation','electricalWorkingField','PVinverter','PVworkingField'].map(id=>({id,plan:h[id],kind:id.startsWith('PV')||id.startsWith('electrical')?'dry-electrical':'utility-task'})),
  {id:'actual-fan-platform',plan:fan.selectedRoute.maintenance.platform,kind:'fan-task'},
  ...prior.inside.utilityRemoval.stages.map(v=>({id:v.id,plan:toPlan(v.box),kind:'utility-task'})),
  ...Object.entries({cylinder:p.cylinder.station,buffer:p.primaryBuffer.station,cylinderWork:p.cylinder.workingEast,riser:p.riserGross,controls:p.controlsHydraulics}).map(([id,plan])=>({id,plan,kind:['cylinder','buffer','cylinderWork'].includes(id)?'plant-vessels':'plant-retained'})),
  ...prior.inside.operations.cargoChecks.flatMap(c=>c.conservativeSweptPrisms.map((v,i)=>({id:c.id+'/cargo/'+i,plan:toPlan(v),kind:'plant-vessels'}))),
  ...s.occupied.heatBodies.filter(x=>['plant','utility'].includes(x.room)).map(x=>({id:x.id,plan:x.plan,kind:'retained-emitter'}))]
 const plantEmitter=s.material.heat.emitterSchedule.find(e=>e.id==='plant-N'),utilityEmitter=s.material.heat.emitterSchedule.find(e=>e.id==='utility-E')
 const [ex,ey,ew,ed]=plantEmitter.completePlanWithValvesAndBrackets,epull=plantEmitter.renewal.requiredFrontPull
 const [ux,uy,uw,ud]=utilityEmitter.completePlanWithValvesAndBrackets,upull=utilityEmitter.renewal.requiredFrontPull
 obstacles.push({id:'plant-N/full-front-pull',plan:[ex,ey,ew,ed+epull],kind:'retained-emitter'},{id:'utility-E/full-front-pull',plan:[ux-upull,uy,uw+upull,ud],kind:'retained-emitter'})
 const operator=s.wet.source.geometry.plantReferenceDoor,op=operator.operatorCentrePath
 obstacles.push(...op.slice(1).map((v,i)=>({id:'retained-plant-operator/'+i,plan:stroke(op[i],v,operator.retainedBodyRadius),kind:'retained-access'})))
 const coldRadius=s.material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+settings.settingEach
 for(const b of s.underSill.branches)obstacles.push(...b.coordinates.slice(1).map((v,i)=>({id:'independent-cold/'+b.id+'/'+i,plan:stroke(b.coordinates[i],v,coldRadius),kind:'retained-cold'})))
 const states=[['all-retained',obstacles],['electrical-only-relocated-comparison',obstacles.filter(o=>o.kind!=='dry-electrical')],['fan-only-relocated-comparison',obstacles.filter(o=>o.kind!=='fan-task')],['vessels-and-native-cargo-retired-comparison',obstacles.filter(o=>o.kind!=='plant-vessels')],['all-other-tasks-removed-abstract-empty-room',[]]]
 const placement=states.map(([id,obs])=>({id,roomTests:Object.entries(rooms).map(([name,room])=>({name,northGoing:packing(room,obs,totalWidth,axial,settings.settingEach),eastGoing:packing(room,obs,axial,totalWidth,settings.settingEach)})),actualRelocationAuthority:null}))
 // Proposed split-Plant territory, preserving independent cold and riser.
 const wallWest=10620,wallEast=10814,wetRoom=[rooms.plant[0],rooms.plant[1],wallWest-rooms.plant[0],rooms.plant[3]],dryRoom=[wallEast,rooms.plant[1],east-wallEast,rooms.plant[3]]
 const splitObstacles=obstacles.filter(o=>o.kind!=='plant-vessels'&&o.id!=='controls'&&o.kind!=='retained-access')
 const splitPlanTests={allPresentNorth:packing(wetRoom,obstacles,totalWidth,axial),allPresentEast:packing(wetRoom,obstacles,axial,totalWidth),
 afterExplicitVesselControlsAndTaskRetirementNorth:packing(wetRoom,splitObstacles,totalWidth,axial),afterExplicitVesselControlsAndTaskRetirementEast:packing(wetRoom,splitObstacles,axial,totalWidth)}
 const [rw,rd]=p.riserGross.slice(2),neededBeside=axial+rw+2*settings.settingEach,neededBefore=totalWidth+rd+2*settings.settingEach
 const retainedEmitterNorth=packing(rooms.plant,splitObstacles,totalWidth,axial),retainedEmitterEast=packing(rooms.plant,splitObstacles,axial,totalWidth)
 // Rotate the exact source emitter and full pull into a new west-wall reservation;
 // no selected pressure branch, heat output, mounting, valve set or authority.
 const movedEmitter=[rooms.plant[0],3900,ed,ew],movedPull=[movedEmitter[0],movedEmitter[1],ed+epull,ew]
 const movedObstacles=[...splitObstacles.filter(o=>!['plant-N','plant-N/full-front-pull'].includes(o.id)),{id:'plant-N/rotated-trial-body',plan:movedEmitter,kind:'trial-emitter'},{id:'plant-N/rotated-trial-front-pull',plan:movedPull,kind:'trial-emitter'}]
 const movedNorth=packing(rooms.plant,movedObstacles,totalWidth,axial),movedEast=packing(rooms.plant,movedObstacles,axial,totalWidth)
 const entirePlantWetOnlyTrial={afterExplicitVesselControlsAndTaskRetirementNorth:retainedEmitterNorth,afterExplicitVesselControlsAndTaskRetirementEast:retainedEmitterEast,
  radiatorRelocation:{sourceBody:plantEmitter.completePlanWithValvesAndBrackets,sourcePull:[ex,ey,ew,ed+epull],sourcePressurePairPlan:plantEmitter.pressurePairBranchPlan,sourceBranchAxis:plantEmitter.upperBranchAxisLocal,rotatedTrialBody:movedEmitter,rotatedTrialPull:movedPull,north:movedNorth,east:movedEast,
  actualReplacementPressurePairAndRetainedTrunk:null,actualNewDutyAndRatedFixings:null,actualFullPullTransferAndIndependentApproach:null},
  actualDryServicesNewHost:null,actualRetirementAndFutureCargo:null,actualFittedRouteAndAccess:null,physicalAcceptance:false}
 const splitComparison={partitionFinishedX:[wallWest,wallEast],wetRoom,dryRoom,tests:splitPlanTests,
  wetRoomWidthMm:wetRoom[2],wetRoomDepthMm:wetRoom[3],emptyRotatedRackFits:axial<=wetRoom[2]&&totalWidth<=wetRoom[3],
  retainedRiserPlan:p.riserGross,necessaryAdjacentWidthMm:neededBeside,adjacentWidthDeficitMm:f(neededBeside-wetRoom[2]),necessaryBeforeAfterDepthMm:neededBefore,beforeAfterDepthDeficitMm:f(neededBefore-wetRoom[3]),
  scope:'Necessary plan-wise independent rack and unchanged riser rectangle; rotating/moving riser, sharing levels, or extending a room would require explicit new source and proof. Current fixtures not retired. No pressure path, support or dry closure.',
  actualRetirementAndRiserRedistribution:null,actualPhysicalAccess:null,physicalAcceptance:false}
 const highCurrent=prior.inside.settings.highZ,currentTop=highCurrent+ref[2]/2,overheadMax=height-ref[2]/2-margin
 const workerX=fan.selectedRoute.maintenance.body[0],workerR=prior.inside.operations.fanWorker.sourceRadiusMm,fieldEast=h.electricalWorkingField[0]+h.electricalWorkingField[2]
 const midAxisMin=fieldEast+radius+margin,midAxisMax=workerX-workerR-radius-settings.settingEach-margin
 const minOverFan=fan.workerEquipmentRequirement.maximumHeadTopLocal+radius+settings.settingEach+margin,arch=s.selectedHouse.model.internalArchControls,maxThroughArch=arch.head-arch.actualRadialFinish-radius-margin
 const inheritedCorridor={workerX,workerR,fieldEast,midAxisMin:f(midAxisMin),midAxisMax:f(midAxisMax),midHeightDeficitMm:f(midAxisMin-midAxisMax),minimumAxisAboveWorkerMm:f(minOverFan),maximumAxisAtOptimisticArchCrestMm:f(maxThroughArch),overheadDeficitMm:f(minOverFan-maxThroughArch),lowerDescentRejected:prior.inside.operations.fanWorker.minimumMm<0,scope:'Necessary full capsule axis bounds from native fan/electrical working and optimistic arch apex; finite off-centre arch only worsens.'}
 return {schema:'had-wet-house-renewal-territory/1',scope:'Necessary dedicated service rack/aisle and source plan reservation comparison; complete Utility gauge is stress proxy, not actual four-duty fitting. Existing source operations not retired.',
  settings,gauge:ref,maximumNativeInteriorTubeRadiusMm:f(radius),requiredCrossPitchMm:f(neededX),requiredTierPitchMm:f(neededZ),pitchX:px,pitchZ:pz,axialStationReservationMm:capture,minimumRackPlan:dims,independentDryAisleWidthMm:aisle,totalPlan:[totalWidth,axial],sheetHeightMm:height,
  lowAxisMm:low,highAxisMm:high,rows,reserves,representedIdealRackGeometricStressPass:Object.values(reserves).every(x=>x>=margin),
  currentOverhead:{axisMm:highCurrent,topMm:currentTop,maximumCentreMm:overheadMax,deficitToTargetMm:highCurrent-overheadMax,actualPipeFitting:null},
  inheritedCorridor,rooms,obstacles,placement,splitComparison,entirePlantWetOnlyTrial,actual:settings.actual,siteAcceptance:false,physicalAcceptance:false,operationalPermission:false}
}
