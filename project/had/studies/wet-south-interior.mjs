// Source-bound installed diversion through two actual existing arches.
import assert from 'node:assert/strict'
import {finiteBends} from './incoming-water-geometry.mjs'
import {pathSeparation,segmentBodyDistance} from './service-interface-geometry.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {derivePlantReleaseProfiles} from './plant-release-profiles.mjs'
import {tubeBoxGap,compareUtilityRemoval} from './wet-terminal-assembly.mjs'
import {readWetSouthEntrySources} from './wet-south-entry.mjs'
const f=n=>+n.toFixed(6),min=a=>Math.min(...a)
const cargoSources={
 'project/had/studies/plant-release-route.json':'3f26fdd31187298c86c5a4e63e1c167afbdb6f27',
 'project/had/studies/plant-release-profiles.mjs':'6c140a8bb44a2ca8e36e6fd4f87303ddf2779e6a',
 'project/mat/studies/plant-threshold.json':'58c0c78aa8985d4299c8d8b8750e55c98a129de2',
 'project/had/studies/utility-wide-capture.mjs':'6d5550e414d68a5b2e7189b5e1517689c3ee1614',
}
function readPinned(path){const bytes=readFileSync(new URL('../../../'+path,import.meta.url));assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),cargoSources[path],`South-interior source drift: ${path}`);return path.endsWith('.json')?JSON.parse(bytes):null}
function exactCurrentGoods(source){
 const files=Object.fromEntries(Object.keys(cargoSources).map(path=>[path,readPinned(path)]))
 const release=files['project/had/studies/plant-release-route.json'],threshold=files['project/mat/studies/plant-threshold.json'],walls=source.wet.source.geometry.groundWalls
 const profiles=derivePlantReleaseProfiles({plant:source.occupied.plant,insideWestMm:walls.find(w=>w.id==='service-spine').finishedFaces[1],insideSouthMm:walls.find(w=>w.id==='plant-intermediate-arch').finishedFaces[1],openingHeightMm:threshold.opening.height})
 for(const id of ['cylinder','buffer']){assert.deepEqual(profiles[id].pathMm,release[id].centrePath);assert.equal(profiles[id].completeRadiusMm,release[id].completeRadiusMM);assert.equal(profiles[id].maximumCompleteHeightMm,release[id].maximumTransportHeightMM)}
 return profiles
}
const exactPorts=[['dhw-hot',9950,2500,'hot22'],['dhw-return',9820,2290,'return15'],['heating-flow',9690,2500,'heat32'],['heating-return',9560,2290,'heat32']]
function assertInteriorCaller(entry,source,s){
 // The caller is not a source authority: ensure exact source-bound native
 // geometry and the selected exterior/entry four-port transition.
 assert.deepEqual(source,readWetSouthEntrySources(),'Interior supplied source is not the exact current source')
 assert.deepEqual(entry.source,source.source,'Interior entry source account differs')
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetSouthInteriorSettings.actual).sort());assert(Object.values(s.actual).every(v=>v===null),'Actual interior evidence cannot be invented')
 assert.equal(s.settingEach,wetSouthInteriorSettings.settingEach);assert.equal(s.targetReserve,wetSouthInteriorSettings.targetReserve);assert.equal(s.bendR,wetSouthInteriorSettings.bendR);assert.equal(s.stepDeg,wetSouthInteriorSettings.stepDeg)
 assert.equal(s.settingEach,entry.settings.settingEach);assert.equal(s.targetReserve,entry.settings.targetReserve);assert.equal(s.bendR,entry.settings.bendRadius);assert.equal(s.stepDeg,entry.settings.bendStepDeg)
 assert.equal(entry.settings.earlyRiseTopZ,3004);assert.equal(entry.settings.localEndY,2300)
 const st=entry.staggered;assert.equal(st.transitionY,-200);assert.deepEqual(st.routePorts,exactPorts.map(([id,xMm,zMm])=>({id,xMm,zMm})))
 assert.equal(st.earlyRise.routes.length,4)
 for(const [i,[id,x,z,materialKey]] of exactPorts.entries()){
  const r=st.earlyRise.routes[i],radius=source.material.pipeInsulation.pipeBodiesAndInsulatedOD[materialKey]/2+s.settingEach,y=Math.ceil(source.utilityInlet.walls.innerFaceY+radius+s.targetReserve+s.bendR)
  assert.equal(r.id,id);assert.equal(r.radius,radius);assert.deepEqual(r.vertices,[[x,st.transitionY,z],[x,y,z],[x,y,entry.settings.earlyRiseTopZ],[x,entry.settings.localEndY,entry.settings.earlyRiseTopZ]])
 }
}

export const wetSouthInteriorSettings={settingEach:10,targetReserve:15,bendR:75,stepDeg:3,highZ:3055,
 eastTurnYs:[1100,1230,1435,1565],passXs:[10980,10980,10775,10775],passZs:[2100,2405,2100,2405],
 westTurnYs:[3090,3090,2820,2820],secondPassXs:[10645,10645,10440,10440],endY:4050,
 actual:{fitAndThermalClosure:null,positiveIndependentSupports:null,actualOpeningAndWeather:null,actualTrunkTakeoff:null,actualIsolationAndReceiving:null,fireAndStructuralPermission:null}}
const mk=(id,vertices,radius,bend,step)=>{const p=finiteBends(vertices,bend,step);return {id,vertices,points:p.path,radius,sagitta:p.hausdorffError,bends:p.bends}}
const tube=(a,b)=>f(pathSeparation(a.points,b.points)-a.radius-a.sagitta-b.radius-(b.sagitta??0))
const box=(a,b)=>f(tubeBoxGap(a.points,b,a.radius+a.sagitta))
export function compareWetSouthInterior(entry,source=readWetSouthEntrySources(),s=wetSouthInteriorSettings){
 const {wet,underSill,occupied,material,selectedHouse,wide}=source
 assertInteriorCaller(entry,source,s)
 const goods=exactCurrentGoods(source),port=entry.staggered.routePorts
 const rts=port.map((p,i)=>{
  const early=entry.staggered.earlyRise.routes.find(r=>r.id===p.id)
  const y=early.vertices[1][1],x=p.xMm,z=p.zMm,u=s.eastTurnYs[i],px=s.passXs[i],pz=s.passZs[i],v=s.westTurnYs[i],qx=s.secondPassXs[i]
  return mk(p.id,[[x,entry.staggered.transitionY,z],[x,y,z],[x,y,s.highZ],[x,u,s.highZ],[px,u,s.highZ],[px,u,pz],[px,v,pz],[qx,v,pz],[qx,s.endY,pz]],early.radius,s.bendR,s.stepDeg)
 })
 const cold=underSill.branches.map(c=>mk(c.id,c.coordinates,material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+s.settingEach,75,1))
 const retained=[...cold,...wet.source.retained.paths.map(c=>({id:c.id,points:c.pointsMm,radius:c.radiusWithSupportsMm,sagitta:0}))]
 const h=occupied.utility,boxes=[...wet.source.retained.boxes,{id:'actual-PV-inverter',boxMm:[...h.PVinverter.slice(0,2),h.PVinverterLocalZ[0],...h.PVinverter.slice(2),h.PVinverterLocalZ[1]-h.PVinverterLocalZ[0]]},
 ...[['PV-working',h.PVworkingField],['electrical-working',h.electricalWorkingField]].map(([id,p])=>({id,boxMm:[p[0],p[1],0,p[2],p[3],2800]}))]
 const againstRetained=rts.flatMap(r=>retained.map(c=>({id:r.id,retained:c.id,reserveMm:tube(r,c)})))
 const againstBoxes=rts.flatMap(r=>boxes.map(c=>({id:r.id,retained:c.id,reserveMm:box(r,c.boxMm)})))
 const pairs=rts.flatMap((r,i)=>rts.slice(i+1).map(q=>({id:r.id,other:q.id,reserveMm:tube(r,q)})))
 const arch=selectedHouse.model.internalArchControls,ceil=wet.source.geometry.firstRCUnderside
 const partitions=wet.source.geometry.groundWalls.filter(w=>['utility-north','plant-intermediate-arch'].includes(w.id)).map((w,j)=>{
  const [lo,hi]=w.holes[0],[ys,yn]=w.finishedFaces
  const jambs=[[w.a[0],ys,0,lo-w.a[0],yn-ys,ceil],[hi,ys,0,w.b[0]-hi,yn-ys,ceil]]
  const crossing=rts.map((r,i)=>{
   const x=j===0?s.passXs[i]:s.secondPassXs[i],z=s.passZs[i],full=r.radius+r.sagitta
   const before=r.vertices[j===0?5:7],after=r.vertices[j===0?6:8]
   const tangentStart=before[1]+s.bendR,tangentEnd=after[1]-(j===0?s.bendR:0)
   const raw=Math.min(x-lo,hi-x,arch.spring-z)-full
   return {id:r.id,crossing:[x,ys,z,x,yn,z],tangentSpan:[tangentStart,tangentEnd],crossingEntirelyStraight:tangentStart<ys&&tangentEnd>yn,
    rawJambMm:f(Math.min(...jambs.map(b=>box(r,b)))),finishedBelowSpringReserveMm:f(raw-arch.actualRadialFinish),actualFittedLeafFrameAndSupport:null}
  })
  return {id:w.id,rawX:[lo,hi],finishedY:[ys,yn],spring:arch.spring,radialFinish:arch.actualRadialFinish,crossing,actualPermission:null}
 })
 // The retained native maintenance body is a different operation from static
 // fan pod/duct clearance. Preserve the exact source method's R300 and Z700
 // convention and the second independent setting. No human fit claim.
 const fan=wet.source.retained.fan,body=fan.selectedRoute.maintenance.body,fanZ=[700,fan.workerEquipmentRequirement.maximumHeadTopLocal],bodyR=300
 const fanWorker=rts.map(r=>({id:r.id,reserveMm:f(min(r.points.slice(1).map((p,i)=>segmentBodyDistance(r.points[i],p,body,fanZ,bodyR)))-r.radius-r.sagitta-s.settingEach)}))
 const cargoChecks=['cylinder','buffer'].map(id=>{
  const g=goods[id],p=g.pathMm,r=g.completeRadiusMm+s.settingEach,z=g.maximumCompleteHeightMm
  const sweptPrisms=p.slice(1).map((v,i)=>[Math.min(v[0],p[i][0])-r,Math.min(v[1],p[i][1])-r,0,Math.abs(v[0]-p[i][0])+2*r,Math.abs(v[1]-p[i][1])+2*r,z])
  const rows=rts.map(q=>({id:q.id,reserveMm:min(sweptPrisms.map(b=>box(q,b)))}))
  return {id,nativeProfile:g,conservativeSweptPrisms:sweptPrisms,rows,minimumMm:min(rows.map(r=>r.reserveMm)),actualLoadedProfile:null,qualified:false}
 })
 const utilityWall=partitions.find(p=>p.id==='utility-north'),latestY=utilityWall.finishedY[0]-s.bendR
 // A fixed-axis descent must pass the worker's vertical height and finish the
 // lower bend before the south wall face; these are necessary bounds only.
 const northRows=rts.map((r,i)=>{
  const x=s.passXs[i],d=Math.abs(x-body[0]),radial=bodyR+r.radius+r.sagitta+s.settingEach+s.targetReserve
  const requiredY=body[1]+Math.sqrt(Math.max(0,radial*radial-d*d)),available=latestY-requiredY
  const clearanceAtLatest=f(Math.max(0,Math.hypot(d,latestY-body[1])-bodyR)-r.radius-r.sagitta-s.settingEach)
  const rawJamb=Math.min(x-utilityWall.rawX[0],utilityWall.rawX[1]-x)-r.radius-r.sagitta
  const belowSpring=Math.min(rawJamb,arch.spring-s.passZs[i]-r.radius-r.sagitta)-arch.actualRadialFinish
  return {id:r.id,xMm:x,earliestNorthDescentYMm:f(requiredY),latestCentreYMm:latestY,availableStationWindowMm:f(available),workerReserveAtLatestMm:clearanceAtLatest,
   rawJambReserveMm:f(rawJamb),conservativeBelowSpringAndFinishReserveMm:f(belowSpring),actualUtilityHeadAndFrame:null}
 })
 const sameAxes=rts.flatMap((r,i)=>rts.slice(i+1).map((q,j)=>({r,q,i,j:i+j+1})).filter(({i,j})=>s.passXs[i]===s.passXs[j]).map(({r,q,i,j})=>{
  const individualWindowsExist=northRows[i].availableStationWindowMm>=0&&northRows[j].availableStationWindowMm>=0
  const longest=individualWindowsExist?Math.max(0,latestY-Math.min(northRows[i].earliestNorthDescentYMm,northRows[j].earliestNorthDescentYMm)):0
  return {a:r.id,b:q.id,commonAxisMm:s.passXs[i],individualWindowsExist,maximumPossibleStationSeparationMm:f(longest),minimumRequiredStationSeparationMm:f(r.radius+r.sagitta+q.radius+q.sagitta+s.targetReserve),overlappingVerticalLifts:true,
   necessarySeparationSurplusMm:f(longest-r.radius-r.sagitta-q.radius-q.sagitta-s.targetReserve)}
 }))
 const operations={fanWorker:{bodyPlan:body,bodyHeightMm:fanZ,sourceRadiusMm:bodyR,platformPlan:fan.selectedRoute.maintenance.platform,rows:fanWorker,minimumMm:min(fanWorker.map(x=>x.reserveMm)),actualWorkerAndEquipment:null,qualified:false},cargoChecks,
  minimumSourceCargoMm:min(cargoChecks.map(c=>c.minimumMm)),northOfWorkerDescent:{scope:'Fixed X axes, before the retained south wall face; necessary geometric test, no actual door header or installed bend support. Cannot earn service-state fit by scheduling the fan away.',rows:northRows,sameAxes,minimumStationWindowMm:min(northRows.map(v=>v.availableStationWindowMm)),qualified:false},
  maintenanceScheduling:{selectedInstalledPipesMayNotBeWishedAway:true,actualIsolatedDrainAndCapturedTemporaryRemoval:null,actualRetainedFanMaintenanceRestoration:null,qualified:false}}
 const removal=compareUtilityRemoval(wide,rts.map(r=>({id:r.id,points:r.points,radius:r.radius+r.sagitta})))
 const bounds={retainedMinimumMm:min(againstRetained.map(x=>x.reserveMm)),boxMinimumMm:min(againstBoxes.map(x=>x.reserveMm)),pairMinimumMm:min(pairs.map(x=>x.reserveMm)),
 ceilingMinimumMm:min(rts.map(r=>f(ceil-Math.max(...r.points.map(p=>p[2]))-r.radius-r.sagitta))),wallMinimumMm:min(partitions.flatMap(p=>p.crossing.map(c=>Math.min(c.rawJambMm,c.finishedBelowSpringReserveMm)))),
 sourceUtilitySweepMinimumMm:min(removal.stages.map(p=>p.minimumNewEnvelopeMargin))}
 const byDuty={'dhw-hot':'hot','dhw-return':'return','heating-flow':'heat-flow','heating-return':'heat-return'}
 const targetComparison=rts.map(r=>{const t=wet.fan.interior.trunkTargets.find(t=>t.id===byDuty[r.id]);return {id:r.id,trialEnd:r.vertices.at(-1),oldUnqualifiedTarget:t.targetMm,delta:t.targetMm.map((v,i)=>v-r.vertices.at(-1)[i]),actualTakeoff:null}})
 return {schema:'had-wet-south-interior/1',scope:'Finite installed diversion to provisional Y4050 cut through two existing rough apertures; no new wall cut, actual trunk takeoff, renewal or support.',settings:s,operationSourceBlobs:cargoSources,routes:rts,againstRetained,againstBoxes,pairs,partitions,utilityRemoval:removal,bounds,targetComparison,operations,
 allRepresentedInstalledMarginsMeet15:Object.values(bounds).every(v=>v>=s.targetReserve)&&partitions.every(p=>p.crossing.every(x=>x.crossingEntirelyStraight)),
 allRepresentedRetainedOperationMarginsMeet15:operations.fanWorker.minimumMm>=s.targetReserve&&operations.minimumSourceCargoMm>=s.targetReserve,
 allRepresentedMarginsMeet15:Object.values(bounds).every(v=>v>=s.targetReserve)&&partitions.every(p=>p.crossing.every(x=>x.crossingEntirelyStraight))&&operations.fanWorker.minimumMm>=s.targetReserve&&operations.minimumSourceCargoMm>=s.targetReserve,actual:s.actual,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false}
}
