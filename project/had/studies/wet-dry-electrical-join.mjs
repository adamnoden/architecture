// Cross-house electrical cutover is a whole-system dependency, not just a box move.
import assert from 'node:assert/strict'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const f=x=>+x.toFixed(6)
const P=p=>p.map(([x,y])=>[x,y,0])
export function compareElectricalJoin(inputs,host,wetRoutes,settings={}){
 const {oldDuties,live,dry}=inputs
 const actual={newProviderSupply:null,equipmentAndIsolation:null,newWholeHouseDistribution:null,newPVDCAndACRoutes:null,verifiedCutoverBeforeWetService:null,roofAndWallSupports:null,primaryDryApproach:null,cableAndTerminations:null,...settings.actual}
 assert(Object.values(actual).every(v=>v===null),'Cannot invent electrical commissioning or physical evidence')
 const body=host.outer,room=host.room,board=host.board
 // Actual old endpoints, retained conductors until independently proven dead and cut over.
 const comparisons=oldDuties.map(d=>{
  const clearances=wetRoutes.map(w=>({wet:w.id,axisGapToWetEnvelopeMm:f(pathSeparation(d.path,w.points)-w.radius-(w.sagitta??0)),projectedAxisToWetEnvelopeMm:f(pathSeparation(P(d.path),P(w.points))-w.radius-(w.sagitta??0))}))
  return {id:d.id,oldSourcePath:d.path,clearances,actualConductorGaugeAndBarrier:null,retirementAllowed:false}
 })
 // A purely geometric shortest external transverse connection to east-side branch
 // cannot be treated as usable: use a horizontal line at the host north side,
 // then existing south boundary projection. It necessarily crosses the actual
 // front pedestrian/canopy band. No elevation or carrier proposed.
 const x0=room[0]+room[2]/2,y=body[1]+body[3]
 const front=live.bound.geometry.walkwayBands[0],crossPath=[[x0,y,0],[12000,y,0]]
 const gap=tubeBoxGap(crossPath,[front[0],front[1],-1,front[2],front[3],2],0)
 const canopyRows=[...live.bound.geometry.walkway.outerBands.map((p,i)=>({id:"canopy-band-"+i,p})),...live.bound.geometry.walkway.postEnvelopeRectangles.map((p,i)=>({id:"post-"+i,p}))].map(({id,p})=>({id,axisGapMm:f(tubeBoxGap(crossPath,[p[0],p[1],-1,p[2],p[3],2],0))}))
 const across=Math.max(0,Math.min(front[0]+front[2],12000)-Math.max(front[0],x0))
 return {schema:'had-g112-electrical-cutover/1',actualOldBoard:dry.source.local.board.stationXYWHMm,actualOldWorking:dry.source.local.board.workingFieldXYWHMm,oldSupplyOrigin:oldDuties.find(d=>d.id==='power-incoming').path[0],
  hostOuter:body,hostBoard:board,comparisons,scope:"Zero conductor radius axis and projected axis stress only; no leakage barrier, support or hardware implied.",declaredWestSupplyOrigin:null,oldEastSupplyStillInSource:true,
  directOuterSouthCrossing:{axisXY:crossPath.map(v=>v.slice(0,2)),planIntersectionWithPedestrianBand:gap<=0,canopyRows,overlapAlongAxisMm:f(across),actualIndependentGradeSeparationAndSupports:null},
  directCrossHouseLowRoute:dry.source.local.lowTrial.dryWorkerCrossing,oldPVSource:oldDuties.find(d=>d.id==='PV-generation').path[0],
  actual,requiredCutover:['New provider-authorised independent west entry and isolation; no actual supply site assumed.','Actual dry separated distribution to ALL retained circuits, not just Study. Independently qualified PV DC/AC route with shutdown, supports, access, bonding and test.','Prove all retained east routes individually deenergised, secured and physically transferred or isolated before wet conversion; no assumed coexistence beneath water.','Preserve existing supply and duties until new complete source state and cutover proven.'],physicalAcceptance:false,wholeHouseElectricalSupplyEstablished:false}
}
