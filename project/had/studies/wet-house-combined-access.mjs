// Same-state west wet route with actual width of a separate dry person path.
// Compare both source arches; do not credit earlier east route's access proof.
import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetHouseWetZone} from './wet-house-wet-zone.mjs'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const f=v=>+v.toFixed(6),min=v=>Math.min(...v)
const plan3=([x,y])=>[x,y,0]
function clipSegment(a,b,z0,z1){
 const dz=b[2]-a[2];if(!dz)return a[2]>=z0&&a[2]<=z1?[plan3(a),plan3(b)]:null
 let lo=Math.min((z0-a[2])/dz,(z1-a[2])/dz),hi=Math.max((z0-a[2])/dz,(z1-a[2])/dz)
 lo=Math.max(0,lo);hi=Math.min(1,hi);if(lo>hi)return null
 return [lo,hi].map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,0])
}
const toPlan=([x,y,z,w,d])=>[x,y,w,d]
export function compareWetHouseCombinedAccess(inputs=bindWetHouseSources(),wet=compareWetHouseWetZone(inputs),trialWest=9610){
 const {source:s,prior}=inputs,actorR=325,setting=10,target=15,head=2300,required=2*(actorR+setting+target),radialFinish=s.selectedHouse.model.internalArchControls.actualRadialFinish
 assert.equal(wet.schema,'had-wet-house-wet-zone/1')
 const native=wet.partitionRows,low=wet.routes.filter((r,i)=>wet.settings.passZs[i]-(r.radius+r.sagitta)-setting<head+target)
 const leftEdge=Math.min(...low.map(r=>{const i=wet.routes.findIndex(q=>q.id===r.id);return wet.settings.passXs[i]-r.radius-r.sagitta-setting}))
 const permissibleRawWest=leftEdge-required-radialFinish
 const archRows=native.map(p=>({id:p.id,sourceRawX:p.sourceRawX,trialRawX:[trialWest,p.sourceRawX[1]],
  sourceWestIntervalMm:f(leftEdge-p.sourceRawX[0]-radialFinish),trialWestIntervalMm:f(leftEdge-trialWest-radialFinish),
  maximumWestJambMm:f(permissibleRawWest),minimumRequiredWestExpansionMm:f(p.sourceRawX[0]-permissibleRawWest),
  rawWestPierMm:trialWest-9300,physicalStructuralAndFittedFrame:null}))
 const centreX=trialWest+radialFinish+required/2,sp=s.wet.source.geometry.plantReferenceDoor.effectiveOpenClearY,centreY=(sp[0]+sp[1])/2
 const pathFromHall=[[8800,centreY],[centreX,centreY]],paths={utility:[...pathFromHall,[centreX,1900]],plant:[...pathFromHall,[centreX,4100]]}
 const h=s.occupied.utility,coldRadius=s.material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+setting
 const pipes=[...wet.routes.map(r=>({id:r.id,points:r.points,r:r.radius+r.sagitta})),...s.underSill.branches.map(b=>({id:'retained-cold/'+b.id,points:b.coordinates,r:coldRadius})),...s.wet.source.retained.paths.map(v=>({id:v.id,points:v.pointsMm,r:v.radiusWithSupportsMm}))]
 const p=s.occupied.plant,obstacles=[...['washerReservation','washerFirstRest','sink','rearServiceChase','valveBay','electricalStation','electricalWorkingField','PVinverter','PVworkingField'].map(id=>({id,plan:h[id]})),...prior.inside.utilityRemoval.stages.map(v=>({id:v.id,plan:toPlan(v.box)})),{id:'retained-fan-platform',plan:s.wet.source.retained.fan.selectedRoute.maintenance.platform},...Object.entries({cylinder:p.cylinder.station,buffer:p.primaryBuffer.station,cylinderWorking:p.cylinder.workingEast,riser:p.riserGross,controls:p.controlsHydraulics}).map(([id,plan])=>({id,plan})),...s.occupied.heatBodies.filter(x=>['utility','plant'].includes(x.room)).map(x=>({id:x.id,plan:x.plan})),...prior.inside.operations.cargoChecks.flatMap(c=>c.conservativeSweptPrisms.map((v,i)=>({id:c.id+'/cargo/'+i,plan:toPlan(v)})))]
 const checks=Object.entries(paths).map(([id,p])=>{
  const pts=p.map(plan3)
  const pipeRows=pipes.flatMap(q=>{const clipped=q.points.slice(1).flatMap((b,i)=>{const v=clipSegment(q.points[i],b,-q.r,head+q.r+setting+target);return v?[v]:[]});return clipped.length?[{id:q.id,reserveMm:f(min(clipped.map(v=>pathSeparation(pts,v)))-q.r-actorR-setting)}]:[]})
  const fixtureRows=obstacles.map(o=>({id:o.id,reserveMm:f(tubeBoxGap(pts,[o.plan[0],o.plan[1],-1,o.plan[2],o.plan[3],2],actorR+setting))}))
  return {id,path:p,pipeRows,fixtureRows,minimumPipeReserveMm:min(pipeRows.map(v=>v.reserveMm)),minimumFixtureReserveMm:min(fixtureRows.map(v=>v.reserveMm)),actualPathAndApproach:null}
 })
 return {schema:'had-wet-house-combined-access/1',scope:'Necessary raw west corridor widenings for revised all-wet route plus same-state finite conservative body paths. Does not assert even a wider raw arch is a structurally accepted opening.',
  requiredActorWidthMm:required,leftmostLowTubeWestFaceMm:f(leftEdge),maximumRawWestJambMm:f(permissibleRawWest),archRows,oldWidenedUtilityTrial9620:{rawWidthDeficitMm:f(required-(leftEdge-9620-radialFinish))},centreX,centreY,
  nativeSpineEffectiveOpening:sp,spineActorReserveMm:f(Math.min(centreY-sp[0],sp[1]-centreY)-actorR-setting),checks,
  actualIndependentDoorAndFire:null,actualSafeBodyAndRenewal:null,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
}
