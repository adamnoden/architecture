// Bounded direct exterior comparison; actual grades, fittings and supports held.
import assert from 'node:assert/strict'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap,boxGap,compareUtilityRemoval} from './wet-terminal-assembly.mjs'
const fmt=v=>+v.toFixed(6),end=(b,i)=>b[i]+b[i+2]
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,k)=>a.map(v=>v*k)
const norm=a=>Math.hypot(...a),unit=a=>scale(a,1/norm(a)),dot=(a,b)=>a.reduce((q,v,i)=>q+v*b[i],0)
const min=rows=>Math.min(...rows.map(r=>r.reserveMm)),exp=(b,s)=>[b[0]-s,b[1]-s,b[2]+2*s,b[3]+2*s]
const gap=(a,b)=>{let x=Math.max(a[0]-end(b,0),b[0]-end(a,0)),y=Math.max(a[1]-end(b,1),b[1]-end(a,1));return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)}
const pad=(x,y)=>[x-100,y-100,200,200]
export const wetSouthRouteSettings={
 units:'mm',settingEach:10,requiredResidual:15,bendR:100,steps:24,upperStemStartZ:2300,selectedLaneZ:2465,
 thermalStepY:-200,portZ:2465,ids:['dhw-hot','dhw-return','heating-flow','heating-return'],
 portX:[10165,10005,9795,9635],equalPitchX:[10215,10005,9795,9585],raisedLaneZ:3000,raisedDoglegY:-650,
 maxStraightBodyLength:1200,proposedConnectorFreeGap:210,verticalCaptureTravel:250,
 externalPads:[...([11300,11750,9300,10500].flatMap(x=>[-4380,-2110].map(y=>pad(x,y)))),...([9300,10500].flatMap(x=>[-1800,-400].map(y=>pad(x,y))))],
 actual:{siteGrade:null,foundations:null,spanAndReactions:null,windLoad:null,actualSupportAndToolClearance:null,actualEndConnectorAndBlank:null,
  stationaryTailCapture:null,movingPositiveDriveAndRest:null,sourcePressure:null,receivingAndDrainage:null,thermalTransition:null,
  independentDryCrossingProtection:null,exteriorSleeveAndFitting:null,actualWeatherAndPurge:null}
}
function rounded(id,vertices,R,n,radius,extra={}){
 assert(Number.isInteger(n)&&n>=4&&R>0)
 const pointsMm=[vertices[0]],tangents=[]
 for(let i=1;i<vertices.length-1;i++){
  const p=vertices[i],u=unit(sub(vertices[i-1],p)),v=unit(sub(vertices[i+1],p))
  assert(Math.abs(dot(u,v))<1e-9,'Bend must be a proper right angle')
  const a=add(p,scale(u,R)),b=add(p,scale(v,R)),c=add(a,scale(v,R))
  assert(dot(sub(a,pointsMm.at(-1)),scale(u,-1))>=-1e-8,'Bend tangents overlap')
  tangents.push({in:a,out:b})
  for(let k=0;k<=n;k++){const t=k/n*Math.PI/2;pointsMm.push(add(c,add(scale(u,-R*Math.sin(t)),scale(v,-R*Math.cos(t)))))}
 }
 assert(dot(sub(vertices.at(-1),pointsMm.at(-1)),sub(vertices.at(-1),vertices.at(-2)))>=-1e-8,'Final tangent overrun')
 pointsMm.push(vertices.at(-1))
 return {id,verticesMm:vertices,pointsMm,tangents,radiusMm:radius,sagittaMm:R*(1-Math.cos(Math.PI/(4*n))),...extra}
}
const rad=r=>r.radiusMm+r.sagittaMm
const planGap=(r,b,radius=rad(r))=>b[2]>0&&b[3]>0?tubeBoxGap(r.pointsMm.map(([x,y])=>[x,y,0]),[b[0],b[1],-1,b[2],b[3],2],radius):pathSeparation(r.pointsMm.map(p=>p.slice(0,2)),[[b[0],b[1]],[b[0]+b[2],b[1]+b[3]]])-radius
const pairMargins=routes=>routes.flatMap((a,i)=>routes.slice(i+1).map(b=>({a:a.id,b:b.id,reserveMm:fmt(pathSeparation(a.pointsMm,b.pointsMm)-rad(a)-rad(b))})))
const boxAround=(a,b,r,lift=0)=>[...a.map((v,i)=>Math.min(v,b[i])-r),...a.map((v,i)=>Math.abs(v-b[i])+2*r+(i===2?lift:0))]
const lifted=(b,h)=>[b[0],b[1],b[2]+h,b[3],b[4],b[5]]
const rectOf=b=>[b[0],b[1],b[3],b[4]]
function compareFamily(receipt,g,access,support,lower,ports,laneZ,cold,s){
 const R=s.bendR,n=s.steps,r=receipt.fan.settings.exteriorOD/2+s.settingEach,cap=receipt.renewal.crossing.section.movingEffectiveWidth/2
 const routes=s.ids.map((id,i)=>{
  const x=ports[i],y=support.stationY[i],v=[[support.stemX,y,s.upperStemStartZ],[support.stemX,y,laneZ],[x,y,laneZ]]
  if(laneZ!==s.portZ)v.push([x,s.raisedDoglegY,laneZ],[x,s.raisedDoglegY,s.portZ])
  v.push([x,s.thermalStepY,s.portZ])
  return rounded(id,v,R,n,r,{portX:x,portZ:s.portZ,datum:'House FFL comparison; actual bay/site tie held'})
 })
 const routePairMargins=pairMargins(routes)
 const obstacles={house:g.house,pavilionWorking:g.pavilionWorking,pavilion:g.pavilionBody,foul:g.foulStack,cartridge:g.cartridgePlan,
  ...g.protectedPlan,...Object.fromEntries(g.walkwayBands.map((p,i)=>['walkway/'+i,p])),...Object.fromEntries(g.walkwayPosts.map((p,i)=>['walkway-post/'+i,p])),
  ...Object.fromEntries(g.dryRects.map((p,i)=>['dry/'+i,p]))}
 const receivers=cold.receivers.map(a=>({id:'cold-receiver/'+a.id,plan:[a.x[0],a.receiverY[0],a.x[1]-a.x[0],a.receiverY[1]-a.receiverY[0]],z:[a.overflowCrestZ,cold.maximumFixedWeatherHousingZ]}))
 const coldLaneBoxes=receivers.map(a=>({id:a.id,box:[a.plan[0],a.plan[1],a.z[0],a.plan[2],a.plan[3],a.z[1]-a.z[0]]}))
 const coldMargins=routes.flatMap(a=>[
  ...coldLaneBoxes.map(o=>({route:a.id,id:o.id,reserveMm:fmt(tubeBoxGap(a.pointsMm,o.box,rad(a)))})),
  ...cold.bores.map(o=>({route:a.id,id:o.id,reserveMm:fmt(pathSeparation(a.pointsMm,[o.outer,o.inner])-rad(a)-o.radius)}))])
 const geometryMargins=routes.flatMap(a=>Object.entries(obstacles).map(([id,b])=>({route:a.id,id,reserveMm:fmt(planGap(a,b))})))
 const source3D=[...receipt.source.retained.boxes.map(o=>({id:o.id,box:o.boxMm})),{id:'Utility-stage',box:receipt.source.geometry.stageBox}]
 const retainedMargins=routes.flatMap(a=>[
  ...source3D.map(o=>({route:a.id,id:o.id,reserveMm:fmt(tubeBoxGap(a.pointsMm,o.box,rad(a)))})),
  ...receipt.source.retained.paths.map(o=>({route:a.id,id:o.id,reserveMm:fmt(pathSeparation(a.pointsMm,o.pointsMm)-rad(a)-o.radiusWithSupportsMm)}))])
 const utilityRemoval=compareUtilityRemoval(receipt.source.wideCapture,routes.map(a=>({id:a.id,points:a.pointsMm,radius:rad(a)})))
 const reentry=g.reentryChecks.map(row=>{
  const [X,Y,Z]=row.axesXYZMm
  if(!X||!Y)return {id:row.id,reserveMm:null,availableAxes:row.axesXYZMm,qualified:false}
  const b=[X[0],Y[0],X[1]-X[0],Y[1]-Y[0]],three=Boolean(Z&&b[2]>0&&b[3]>0&&Z[1]>Z[0])
  const checks=routes.map(a=>({id:a.id,reserveMm:fmt(three?tubeBoxGap(a.pointsMm,[b[0],b[1],Z[0],b[2],b[3],Z[1]-Z[0]],rad(a)):planGap(a,b))}))
  return {id:row.id,availableAxes:row.axesXYZMm,comparison:three?'3D':'plan only',reserveMm:min(checks),qualified:false}
 })
 const oldPads=Array.from(support.x).flatMap(x=>support.y.map(y=>pad(x,y))),allPads=[...oldPads,...s.externalPads]
 const escape=[access.escapeAisleX[0],access.bay[1]+access.inset,access.escapeAisleX[1]-access.escapeAisleX[0],access.bay[3]-2*access.inset]
 const padChecks=allPads.map((b,i)=>({i,plan:b,existingBay:i<oldPads.length,
  routeMinMm:fmt(Math.min(...routes.map(a=>planGap(a,exp(b,s.settingEach))))),
  protectedLowerFeederMinMm:fmt(Math.min(...lower.routes.map(a=>planGap(a,exp(b,s.settingEach),receipt.renewal.crossing.galleryPlan[2]/2+a.sagittaMm)))),
  escapeReserveMm:fmt(gap(exp(b,s.settingEach),escape)),coldReceiverPlanMargins:receivers.map(o=>({id:o.id,reserveMm:fmt(gap(exp(b,s.settingEach),o.plan))})),obstacles:Object.entries(obstacles).map(([id,o])=>({id,reserveMm:fmt(gap(exp(b,s.settingEach),o))})),
  actualBearing:null}))
 const parts=[],legLengths=[]
 for(const a of routes){
  const upperStraight=norm(sub(a.tangents[0].in,a.verticesMm[0]))
  const legs=a.tangents.slice(1).map((t,i)=>[a.tangents[i].out,t.in])
  legs.push([a.tangents.at(-1).out,a.verticesMm.at(-1)])
  for(const [i,[A,B]] of legs.entries()){
   const delta=sub(B,A),L=norm(delta),axis=unit(delta),q=s.proposedConnectorFreeGap
   // Each end and intermediate joint is an explicitly separate reservation.
   // The unknown connector itself must be captured and removed before motion.
   const count=Math.max(1,Math.ceil((L-q)/(s.maxStraightBodyLength+q))),length=(L-(count+1)*q)/count
   const horizontal=Math.abs(delta[2])<1e-9,legId=a.id+'/leg-'+(i+1)
   legLengths.push({id:legId,straightMm:L,wholeBodyFitsBayLength:L<access.bay[3],horizontal,
     upperStemStraightMm:upperStraight,segments:horizontal&&length>0?count:0,segmentBodyLengthMm:horizontal&&length>0?length:null,
     actualConnectorRemovedBeforeMotion:null})
   if(!horizontal||length<=0)continue
   for(let k=0;k<count;k++){
    const from=add(A,scale(axis,q+k*(length+q))),to=add(from,scale(axis,length))
    const envelope=boxAround(from,to,cap),sweep=boxAround(from,to,cap,s.verticalCaptureTravel),rest=lifted(envelope,s.verticalCaptureTravel)
    const others=routes.filter(b=>b.id!==a.id)
    const siblingMargins=others.map(b=>({id:b.id,reserveMm:fmt(tubeBoxGap(b.pointsMm,sweep,rad(b)))}))
    const restMargins=others.map(b=>({id:b.id,reserveMm:fmt(tubeBoxGap(b.pointsMm,rest,rad(b)))}))
    const sourceMargins=[...source3D,...coldLaneBoxes].map(o=>({id:o.id,reserveMm:fmt(boxGap(sweep,o.box))}))
    parts.push({id:legId+'/part-'+(k+1),from,to,lengthMm:fmt(length),movingRadiusMm:cap,movingEnvelope:envelope,continuousVerticalSweep:sweep,
      elevatedFirstRest:rest,siblingMargins,minimumSiblingReserveMm:min(siblingMargins),minimumRestSiblingReserveMm:min(restMargins),
      sourceMargins,minimumSourceMarginMm:min(sourceMargins),planMargins:Object.entries(obstacles).map(([id,b])=>({id,reserveMm:fmt(gap(rectOf(sweep),b))})),stationarySameLegAxialReserveMm:fmt(q-cap-rad(a)),
      floorProjectedPadObstacles:allPads.map((p,j)=>({pad:j,reserveMm:fmt(gap(rectOf(rest),exp(p,s.settingEach)))})),
      actualConnectorAndRelease:null,actualIndependentDriveAndSupportedRest:null,actualStationaryTailRetention:null,qualified:false})
   }
  }
 }
 const incompleteModules=routes.map(a=>({id:a.id,elbows:a.tangents.length,upperStemStraightMm:fmt(norm(sub(a.tangents[0].in,a.verticesMm[0]))),
   actualElbowBodyAndCapture:null,actualTerminalDogleg:null,actualStationaryTailRetention:null,qualified:false}))
 return {portsX:ports,laneZ,routes,routePairMargins,minimumInstalledPairReserveMm:min(routePairMargins),geometryMargins,minimumPlanReserveMm:min(geometryMargins),
  retainedMargins,minimumRetainedReserveMm:min(retainedMargins),coldMargins,minimumColdReserveMm:min(coldMargins),coldInventoryScope:'Source bore cylinders and known receiver plan lanes conservatively screened up to source housing maximum; no invented full housing or operating space.',utilityRemoval,reentry,padChecks,escape,
  minimumPadTubeReserveMm:Math.min(...padChecks.map(p=>p.routeMinMm)),minimumPadFeederReserveMm:Math.min(...padChecks.map(p=>p.protectedLowerFeederMinMm)),
  legLengths,parts,minimumMovingSiblingReserveMm:Math.min(...parts.map(p=>p.minimumSiblingReserveMm)),
  minimumElevatedRestSiblingReserveMm:Math.min(...parts.map(p=>p.minimumRestSiblingReserveMm)),incompleteModules,
  actualExteriorOverheadInventory:null,actualOpposedFrameAndFoundations:null,actualJointAndRestSupport:null,
  actualThermalStep:null,completeRouteProved:false,physicalAcceptance:false}
}
export function compareWetSouthRoute(bound,entry,s=wetSouthRouteSettings){
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetSouthRouteSettings.actual).sort())
 assert(Object.values(s.actual).every(v=>v===null),'Actual evidence cannot be invented')
 const w=bound.sourceReceipt,g=bound.geometry,{access,support}=bound.baySettings
 assert.deepEqual(access.bay,[12153,-4715,2429,2880]);assert.deepEqual(support.bay,access.bay)
 assert.deepEqual(s.ids,support.duties);assert.equal(g.reentryChecks.length,74)
 for(const [candidate,ports] of [[entry.selected,s.portX],[entry.equalPitch,s.equalPitchX]]){
  const rows=candidate.routePorts
  assert.deepEqual(rows.map(p=>p.id),s.ids);assert.deepEqual(rows.map(p=>p.xMm),ports)
  assert(rows.every(p=>p.zMm===s.portZ),'Entry plane mismatch');assert.equal(candidate.transitionY,s.thermalStepY)
 }
 assert.equal(entry.existingCold.independentCuts,true)
 const lower=bound.g109.wideBayComparison.route.lower
 const selected=compareFamily(w,g,access,support,lower,s.portX,s.selectedLaneZ,entry.existingCold,s)
 const equalPitch=compareFamily(w,g,access,support,lower,s.equalPitchX,s.selectedLaneZ,entry.existingCold,s)
 const raised=compareFamily(w,g,access,support,lower,s.equalPitchX,s.raisedLaneZ,entry.existingCold,s)
 return {schema:'had-wet-south-route/1',units:'mm',settings:s,bay:access.bay,lower,
  selected,equalPitch:{...equalPitch,adopted:false},raised:{...raised,adopted:false},
  connections:selected.routes.map(r=>({id:r.id,bayXY:r.verticesMm[0].slice(0,2),outsideThermalEndpoint:r.verticesMm.at(-1),lowerExactEndpoint:lower.routes.find(a=>a.id===r.id).verticesMm.at(-1),actualGradeTie:null,actualSleeveFit:null})),
  lowLevelSensitivity:[1800,1850].map(z=>({laneZ:z,highestIdealReachZ:2100,headToGaugeRestTopMm:z-rad(selected.routes[0])-access.restZ[1],
    necessaryChangeInStationStartMm:s.upperStemStartZ-(z-s.bendR),actualBayGradeAndIndependentSupport:null,adopted:false})),
  retentionAndIsolation:{independentHouseAndPavilionCuts:w.constraints.sourceTopology.eachWetLegRequires,
   actualIndependentColdSource:w.constraints.sourceTopology.sourcePressure.actualSourceCurve,actualReceivingAndDrainage:null,actualPositiveZeroEnergyProof:null,
   failureControls:['Isolate and prove each side independently; pressure, temperature and stored energy verified zero before uncoupling.',
    'Capture both stationary tails and the moving section independently before removing either joint. Blank retained ends; do not share the dry route or walkway.',
    'A blocked outlet, lost support, failed drain, sibling interference or lost escape inhibits motion and re-enable.',
    'Individual protected wet catchment, warning and receiving test required. No service spill into dry escape, cold access or pedestrian route.']},
  actual:s.actual,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false}
}
