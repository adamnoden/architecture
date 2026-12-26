// Alternative local source-straight comparison only. No fitted port or route.
import assert from 'node:assert/strict'
import {pathSeparation,pointRectDistance} from './service-interface-geometry.mjs'
import {tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'
export const wetTerminalCutoverSettings={
 windowY:[4400,4830],cutY:4500,approachZ:2600,chamberBottomZ:2500,bendR:75,steps:24,settingEach:10,
 riseY:{hot:4760,return:4770,'heat-flow':4650,'heat-return':4660},
 stance:[10860,4650],operatorRadius:300,stanceSetting:25
}
const min=rows=>Math.min(...rows.map(r=>r.reserveMm))
const pair=(a,b)=>pathSeparation(a.pointsMm,b.pointsMm)-a.radiusMm-b.radiusMm-a.sagittaMm-b.sagittaMm
const straight=(id,pointsMm,radiusMm)=>({id,pointsMm,radiusMm,sagittaMm:0})
function stub(part,axisX,axisZ,band,s){
 const x=axisX-band[0]/2+part.xy[0],z=axisZ-band[1]/2+part.xy[1],y=s.riseY[part.id],r=s.bendR,n=s.steps
 assert(y-r>=s.cutY&&z-r>=s.approachZ,'Finite tangent overrun')
 const pointsMm=[[x,y,s.approachZ]]
 for(let i=0;i<=n;i++){
  const t=i/n*Math.PI/2;pointsMm.push([x,y-r+r*Math.cos(t),z-r+r*Math.sin(t)])
 }
 pointsMm.push([x,s.cutY,z])
 return {id:part.id,pointsMm,radiusMm:part.diameter/2+s.settingEach,sagittaMm:r*(1-Math.cos(Math.PI/(4*n))),projectedCutFaceMm:[x,s.cutY,z],actualJoint:false}
}
export function compareWetTerminalCutover(source,s=wetTerminalCutoverSettings){
 assert.equal(source.schema,'had-wet-terminal-source/1');assert.equal(source.units,'mm')
 const g=source.geometry,trunk=g.retainedTrunk,profile=trunk.selected3DProfile,section=source.material.pipeInsulation
 const [axisX,northY,axisZ]=profile[1],[sx,southY,sz]=profile[2]
 assert(axisX===sx&&axisZ===sz&&northY>southY);assert.deepEqual(trunk.ordinaryBand,section.internalBandClear)
 const band=trunk.ordinaryBand,[start,end]=s.windowY
 assert(start>southY&&end<northY&&start<end)
 const chamber=[axisX-band[0]/2,start,s.chamberBottomZ,band[0],end-start,axisZ+band[1]/2-s.chamberBottomZ]
 const routes=section.sectionCentres.filter(c=>c.id!=='cold').map(c=>stub(c,axisX,axisZ,band,s))
 const c=section.sectionCentres.find(p=>p.id==='cold'),offset=c.xy[0]-band[0]/2,cz=axisZ-band[1]/2+c.xy[1],radius=c.diameter/2+s.settingEach
 // Both projected handednesses, including untouched pre-elbow straight.
 const cold=[-1,1].flatMap(sign=>[
  straight('retained-cold-north-south/'+sign,[[axisX+sign*offset,northY,cz],[axisX+sign*offset,southY,cz]],radius),
  straight('retained-cold-east-west/'+sign,[[profile[0][0],northY+sign*offset,cz],[axisX,northY+sign*offset,cz]],radius)])
 const pairMargins=routes.flatMap((a,i)=>routes.slice(i+1).map(b=>({a:a.id,b:b.id,reserveMm:pair(a,b)})))
 const coldMargins=routes.flatMap(a=>cold.map(b=>({a:a.id,b:b.id,reserveMm:pair(a,b)})))
 const existingOutsideCut=[
  {id:'unchanged-cover-north',boxMm:[chamber[0],end,axisZ-band[1]/2,band[0],northY-end,band[1]]},
  {id:'unchanged-cover-south',boxMm:[chamber[0],southY,axisZ-band[1]/2,band[0],start-southY,band[1]]},
  {id:'unchanged-cover-before-elbow',boxMm:[profile[0][0],northY-band[0]/2,axisZ-band[1]/2,axisX-profile[0][0],band[0],band[1]]}]
 const wallBoxes=g.groundWalls.map(w=>{
  const vertical=w.a[0]===w.b[0],i=vertical?1:0,lo=Math.min(w.a[i],w.b[i]),hi=Math.max(w.a[i],w.b[i]),[f0,f1]=w.finishedFaces
  return {id:'full-ground-wall/'+w.id,boxMm:vertical?[f0,lo,0,f1-f0,hi-lo,g.firstRCUnderside]:[lo,f0,0,hi-lo,f1-f0,g.firstRCUnderside]}
 })
 const riser=source.retained.plant.riserGross
 const obstacles=[...source.retained.boxes,...wallBoxes,...existingOutsideCut,{id:'retained-riser-full-plan',boxMm:[...riser.slice(0,2),0,...riser.slice(2),g.firstRCUnderside]}]
 const routeMargins=routes.flatMap(r=>[
  ...obstacles.map(o=>({route:r.id,id:o.id,reserveMm:tubeBoxGap(r.pointsMm,o.boxMm,r.radiusMm+r.sagittaMm)})),
  ...source.retained.paths.map(o=>({route:r.id,id:o.id,reserveMm:pair(r,straight(o.id,o.pointsMm,o.radiusWithSupportsMm))})),
  {route:r.id,id:'first-RC-underside',reserveMm:g.firstRCUnderside-Math.max(...r.pointsMm.map(p=>p[2]))-r.radiusMm-r.sagittaMm}])
 const chamberMargins=[...obstacles.filter(o=>!['unchanged-cover-north','unchanged-cover-south'].includes(o.id)).map(o=>({id:o.id,reserveMm:boxGap(chamber,o.boxMm)})),
  ...source.retained.paths.map(o=>({id:o.id,reserveMm:tubeBoxGap(o.pointsMm,chamber,o.radiusWithSupportsMm)})),
  {id:'first-RC-underside',reserveMm:g.firstRCUnderside-chamber[2]-chamber[5]}]
 const localBodyMargins=routes.map(r=>({id:r.id,reserveMm:Math.min(...r.pointsMm.flatMap(p=>p.map((v,i)=>Math.min(v-chamber[i],chamber[i]+chamber[i+3]-v))))-r.radiusMm-r.sagittaMm}))
 const stanceRadius=s.operatorRadius+s.stanceSetting,stanceBox=[s.stance[0]-stanceRadius,s.stance[1]-stanceRadius,2*stanceRadius,2*stanceRadius]
 const floorPlanObstacles=[{id:'chamber-plan',box:[chamber[0],chamber[1],chamber[3],chamber[4]]},{id:'retained-riser',box:riser},
  ...wallBoxes.map(o=>({id:o.id,box:[o.boxMm[0],o.boxMm[1],o.boxMm[3],o.boxMm[4]]})),
  ...source.retained.emitters.filter(o=>o.level===0).map(o=>({id:o.id,box:o.completePlanWithValvesAndBrackets}))]
 const stanceMargins=floorPlanObstacles.map(o=>({id:o.id,reserveMm:pointRectDistance(s.stance,o.box)-stanceRadius}))
 const shoulder=source.fittedFrame.choice.operatorShoulderHeightMm,reach=source.fittedDoor.reachLimitMm
 assert(shoulder>0&&reach>0)
 const gripCentres=routes.flatMap(r=>[r.projectedCutFaceMm,r.pointsMm.at(-2)].map(point=>({id:r.id,point})))
 const reachRows=gripCentres.map(({id,point})=>{
  const horizontal=Math.hypot(point[0]-s.stance[0],point[1]-s.stance[1])
  const necessaryPlatformRiseMm=horizontal>=reach?null:Math.max(0,point[2]-shoulder-Math.sqrt(reach*reach-horizontal*horizontal))
  return {id,point,horizontal,fflDistanceMm:Math.hypot(horizontal,point[2]-shoulder),necessaryPlatformRiseMm}
 })
 const platformLowerBoundMm=reachRows.some(r=>r.necessaryPlatformRiseMm===null)?null:Math.max(...reachRows.map(r=>r.necessaryPlatformRiseMm))
 const previousWorking=source.retained.plant.cylinder.workingEast
 const oldWorkOverlap=[Math.max(0,Math.min(stanceBox[0]+stanceBox[2],previousWorking[0]+previousWorking[2])-Math.max(stanceBox[0],previousWorking[0])),Math.max(0,Math.min(stanceBox[1]+stanceBox[3],previousWorking[1]+previousWorking[3])-Math.max(stanceBox[1],previousWorking[1]))]
 const actualWindowReservesMm=[start-southY,northY-end]
 const localReservationPositive=[min(pairMargins),min(coldMargins),min(routeMargins),min(chamberMargins),min(localBodyMargins),...actualWindowReservesMm].every(v=>v>0)
 return {schema:'had-wet-terminal-straight-cutover/1',units:'mm',sourceStraight:[profile[1],profile[2]],scope:'Projected section stubs only in a local proposed four-wet-duty cutover window; no native ports, alteration of cold, installed fitting or approved connection.',
  settings:s,chamber,actualWindowReservesMm,routes,coldMargins,pairMargins,routeMargins,chamberMargins,localBodyMargins,
  minimumColdReserveMm:min(coldMargins),minimumPairReserveMm:min(pairMargins),minimumRetainedReserveMm:min(routeMargins),minimumChamberReserveMm:min(chamberMargins),minimumLocalBodyReserveMm:min(localBodyMargins),localReservationPositive,
  access:{stanceBox,stanceMargins,minimumStanceReserveMm:min(stanceMargins),sourceShoulderMm:shoulder,sourceReachLimitMm:reach,reachRows,platformLowerBoundMm,
   actualPlatformSupport:null,previousCylinderWorkingFieldOverlapMm2:oldWorkOverlap[0]*oldWorkOverlap[1],actualToolAndAccess:null,qualified:false},
  holds:{existingWetTakeoffsAndActualTrunkOrientation:null,actualManifoldAndPairedUnions:null,actualColdRetentionAtCutover:null,actualRouteFromExteriorFan:null,
   actualRemovableEnclosure:null,actualSupportsAndLoads:null,actualIsolationAndCutover:null},
  physicallyConnected:false,completeRouteProved:false,physicalAcceptance:false}
}
