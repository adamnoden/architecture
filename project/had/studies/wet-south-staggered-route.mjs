// Alternative staggered exterior approach only; the earlier uniform comparison
// remains immutable. Actual fittings, local bay datum and operations are held.
import assert from 'node:assert/strict'
import {pathSeparation} from './service-interface-geometry.mjs'
import {tubeBoxGap,boxGap,compareUtilityRemoval} from './wet-terminal-assembly.mjs'
import {wetSouthRouteSettings as prior} from './wet-south-route.mjs'
import {wetSouthAccessSettings as accessComparison} from './wet-south-access.mjs'
const fmt=v=>+v.toFixed(6),sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),scale=(a,k)=>a.map(v=>v*k)
const norm=a=>Math.hypot(...a),unit=a=>scale(a,1/norm(a)),dot=(a,b)=>a.reduce((q,v,i)=>q+v*b[i],0)
const min=rows=>Math.min(...rows.map(r=>r.reserveMm)),rad=r=>r.radiusMm+r.sagittaMm
export const staggeredRouteSettings={
 ids:['dhw-hot','dhw-return','heating-flow','heating-return'],portXs:[9950,9820,9690,9560],portZs:[2500,2290,2500,2290],
 bayUpperStartZ:2300,laneZs:[3000,2790,3000,2790],dropYs:[-800,-1250,-800,-1250],transitionY:-200,bendR:100,steps:24,
 maxStraightBody:1200,freeConnectorGap:210,radialTravel:250,settingEach:10,
 actual:{siteGrade:null,qualifiedJoints:null,actualTailCapture:null,independentBridgeAndFoundations:null,actualOperativeToolAndAccess:null,
  actualMovingDriveAndFirstRest:null,actualThermalTransition:null,actualFullFittedGauge:null,actualReceivingAndDrainage:null}
}
function polyline(id,vertices,s,r){
 const R=s.bendR,n=s.steps,pointsMm=[vertices[0]],tangents=[]
 for(let i=1;i<vertices.length-1;i++){
  const p=vertices[i],u=unit(sub(vertices[i-1],p)),v=unit(sub(vertices[i+1],p))
  assert(Math.abs(dot(u,v))<1e-9,'Nonorthogonal bend')
  const a=add(p,scale(u,R)),b=add(p,scale(v,R)),c=add(a,scale(v,R))
  assert(dot(sub(a,pointsMm.at(-1)),scale(u,-1))>=-1e-8,'Overlapping tangents')
  tangents.push({in:a,out:b})
  for(let k=0;k<=n;k++){const t=k/n*Math.PI/2;pointsMm.push(add(c,add(scale(u,-R*Math.sin(t)),scale(v,-R*Math.cos(t)))))}
 }
 assert(dot(sub(vertices.at(-1),pointsMm.at(-1)),sub(vertices.at(-1),vertices.at(-2)))>=-1e-8,'Final tangent overrun')
 pointsMm.push(vertices.at(-1))
 return {id,verticesMm:vertices,pointsMm,tangents,radiusMm:r,sagittaMm:R*(1-Math.cos(Math.PI/(4*n)))}
}
function planGap(r,b){
 return b[2]>0&&b[3]>0?tubeBoxGap(r.pointsMm.map(([x,y])=>[x,y,0]),[b[0],b[1],-1,b[2],b[3],2],rad(r)):pathSeparation(r.pointsMm.map(p=>p.slice(0,2)),[[b[0],b[1]],[b[0]+b[2],b[1]+b[3]]])-rad(r)
}
const boxAround=(a,b,r,move=0)=>[...a.map((v,i)=>Math.min(v,b[i])-r+(i===2?Math.min(0,move):0)),...a.map((v,i)=>Math.abs(v-b[i])+2*r+(i===2?Math.abs(move):0))]
const lift=(b,h)=>[b[0],b[1],b[2]+h,b[3],b[4],b[5]]
const pad=(x,y)=>[x-100,y-100,200,200]
const expand=(b,s)=>[b[0]-s,b[1]-s,b[2]+2*s,b[3]+2*s]
export function compareWetSouthStaggeredRoute(bound,entry,s=staggeredRouteSettings){
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(staggeredRouteSettings.actual).sort());assert(Object.values(s.actual).every(v=>v===null),'Actual evidence cannot be invented')
 const w=bound.sourceReceipt,g=bound.geometry,f=bound.g109.wideBayComparison,{support,access}=bound.baySettings,st=entry.staggered
 assert.deepEqual(st.routePorts.map(p=>p.id),s.ids);assert.deepEqual(st.routePorts.map(p=>p.xMm),s.portXs);assert.deepEqual(st.routePorts.map(p=>p.zMm),s.portZs)
 assert.equal(st.transitionY,s.transitionY);assert.deepEqual(support.duties,s.ids)
 const R=s.bendR,r=w.fan.settings.exteriorOD/2+s.settingEach,cap=w.renewal.crossing.section.movingEffectiveWidth/2
 const direct=s.ids.map((id,i)=>({id,portZ:s.portZs[i],signedRiseMm:s.portZs[i]-s.bayUpperStartZ,
  availableVerticalBeforeBendMm:Math.abs(s.portZs[i]-s.bayUpperStartZ)-R,
  direction:s.portZs[i]>=s.bayUpperStartZ?'upward':'downward',actualJoin:null}))
 const routes=s.ids.map((id,i)=>{
  const x=s.portXs[i],y=support.stationY[i],z=s.laneZs[i],d=s.dropYs[i],p=s.portZs[i]
  return {...polyline(id,[[support.stemX,y,s.bayUpperStartZ],[support.stemX,y,z],[x,y,z],[x,d,z],[x,d,p],[x,s.transitionY,p]],s,r),dutyTier:i%2?'low':'high'}
 })
 const pairs=routes.flatMap((a,i)=>routes.slice(i+1).map(b=>({a:a.id,b:b.id,reserveMm:fmt(pathSeparation(a.pointsMm,b.pointsMm)-rad(a)-rad(b))})))
 const obstacles={house:g.house,pavilionWorking:g.pavilionWorking,pavilion:g.pavilionBody,foul:g.foulStack,cartridge:g.cartridgePlan,...g.protectedPlan,
  ...Object.fromEntries(g.walkwayBands.map((b,i)=>['walkway/'+i,b])),...Object.fromEntries(g.walkwayPosts.map((b,i)=>['walkwayPost/'+i,b])),
  ...Object.fromEntries(g.dryRects.map((b,i)=>['dry/'+i,b]))}
 const planMargins=routes.flatMap(a=>Object.entries(obstacles).map(([id,b])=>({route:a.id,id,reserveMm:fmt(planGap(a,b))})))
 const coldLanes=entry.existingCold.receivers.map(o=>({id:o.id,box:[o.x[0],o.receiverY[0],o.overflowCrestZ,o.x[1]-o.x[0],o.receiverY[1]-o.receiverY[0],entry.existingCold.maximumFixedWeatherHousingZ-o.overflowCrestZ]}))
 const sourceBoxes=[...w.source.retained.boxes.map(o=>({id:o.id,box:o.boxMm})),...coldLanes]
 const retainedMargins=routes.flatMap(a=>[
  ...sourceBoxes.map(o=>({route:a.id,id:o.id,reserveMm:fmt(tubeBoxGap(a.pointsMm,o.box,rad(a)))})),
  ...w.source.retained.paths.map(o=>({route:a.id,id:o.id,reserveMm:fmt(pathSeparation(a.pointsMm,o.pointsMm)-rad(a)-o.radiusWithSupportsMm)})),
  ...entry.existingCold.bores.map(o=>({route:a.id,id:o.id,reserveMm:fmt(pathSeparation(a.pointsMm,[o.outer,o.inner])-rad(a)-o.radius)}))])
 const reentry=g.reentryChecks.map(o=>{
  const [X,Y,Z]=o.axesXYZMm
  if(!X||!Y)return {id:o.id,reserveMm:null,qualified:false}
  const b=[X[0],Y[0],X[1]-X[0],Y[1]-Y[0]],three=Boolean(Z&&b[2]>0&&b[3]>0&&Z[1]>Z[0])
  return {id:o.id,reserveMm:fmt(Math.min(...routes.map(a=>three?tubeBoxGap(a.pointsMm,[b[0],b[1],Z[0],b[2],b[3],Z[1]-Z[0]],rad(a)):planGap(a,b)))),comparison:three?'3D':'plan only',qualified:false}
 })
 const utilityRemoval=compareUtilityRemoval(w.source.wideCapture,routes.map(a=>({id:a.id,points:a.pointsMm,radius:rad(a)})))
 const allPads=[...support.x.flatMap(x=>support.y.map(y=>pad(x,y))),...prior.externalPads]
 const padChecks=allPads.map((b,i)=>({id:i,plan:b,routeReserveMm:fmt(Math.min(...routes.map(a=>planGap(a,expand(b,s.settingEach))))),actualFoundation:null}))
 const segments=[],duties=[]
 const gauge=w.source.wideCapture.package.slice(3).map(d=>d+2*access.gaugeOwnSetting),q=s.freeConnectorGap
 for(const a of routes){
  const upperStemStraight=norm(sub(a.tangents[0].in,a.verticesMm[0]))
  duties.push({id:a.id,upperStemStraightMm:upperStemStraight,deficitToG109RetentionComparisonMm:support.releaseBodyAllowance+2*support.stationaryTailAllowanceEach+2*support.captureAllowanceEach-upperStemStraight,
    verticalDoglegStraightMm:norm(sub(a.tangents[2].out,a.tangents[3].in)),actualTailCapture:null,actualElbowAndTerminalModules:null,qualified:false})
  const legs=a.tangents.slice(1).map((t,i)=>[a.tangents[i].out,t.in])
  legs.push([a.tangents.at(-1).out,a.verticesMm.at(-1)])
  for(const [j,[A,B]] of legs.entries()){
   const v=sub(B,A),L=norm(v),u=unit(v),horizontal=Math.abs(v[2])<1e-9
   const count=Math.max(1,Math.ceil((L-q)/(s.maxStraightBody+q))),len=(L-(count+1)*q)/count
   const leg={id:a.id+'/leg-'+(j+1),straightMm:L,horizontal,parts:[],actualConnectorPiecesAndTool:null}
   segments.push(leg)
   if(!horizontal||len<=0)continue
   for(let k=0;k<count;k++){
    const from=add(A,scale(u,q+k*(len+q))),to=add(from,scale(u,len)),others=routes.filter(b=>b!==a)
    const move=a.dutyTier==='low'?-s.radialTravel:s.radialTravel,body=boxAround(from,to,cap)
    const directionalSweep=boxAround(from,to,cap,move),upwardSweep=boxAround(from,to,cap,s.radialTravel),rest=lift(body,move)
    const compare=box=>others.map(b=>({id:b.id,reserveMm:fmt(tubeBoxGap(b.pointsMm,box,rad(b)))}))
    const mid=scale(add(from,to),0.5),gaugeBox=[...mid.map((v,i)=>v-gauge[i]/2),...gauge]
    const gaugeMargins=compare(gaugeBox),directionalMargins=compare(directionalSweep),upwardMargins=compare(upwardSweep),restMargins=compare(rest)
    const sourceMargins=[
     ...sourceBoxes.map(o=>({id:o.id,reserveMm:fmt(boxGap(directionalSweep,o.box))})),
     ...w.source.retained.paths.map(o=>({id:o.id,reserveMm:fmt(tubeBoxGap(o.pointsMm,directionalSweep,o.radiusWithSupportsMm))}))]
    leg.parts.push({id:leg.id+'/part-'+(k+1),lengthMm:fmt(len),from,to,moveMm:move,movingEnvelope:body,
     directionalSweep,upwardSweep,independentFirstRestReservation:rest,directionalMargins,upwardMargins,restMargins,gaugeBox,gaugeMargins,
     minimumDirectionalSiblingReserveMm:min(directionalMargins),minimumCommonUpwardSiblingReserveMm:min(upwardMargins),
     minimumRestSiblingReserveMm:min(restMargins),minimumFullSourceGaugeSiblingReserveMm:min(gaugeMargins),
     stationarySameLegAxialReserveMm:fmt(q-cap-rad(a)),sourceMargins,minimumSourceReserveMm:min(sourceMargins),
     actualDriveAndFirstRest:null,actualFittedCollar:null,actualStationaryTailSupport:null,qualified:false})
   }
  }
 }
 const parts=segments.flatMap(v=>v.parts)
 const idealHead=accessComparison.shoulderHeight+accessComparison.handReach
 return {schema:'had-wet-south-staggered-route/1',units:'mm',settings:s,bay:access.bay,direct,
  directWholeFamilyFitsBends:direct.every(o=>o.availableVerticalBeforeBendMm>=0),
  raised:{routes,pairs,minimumInstalledPairReserveMm:min(pairs),planMargins,minimumPlanReserveMm:min(planMargins),
   retainedMargins,minimumRetainedReserveMm:min(retainedMargins),reentry,utilityRemoval,padChecks,
   minimumPadTubeReserveMm:Math.min(...padChecks.map(p=>p.routeReserveMm)),duties,segments,parts,
   minimumDirectionalMovingSiblingReserveMm:Math.min(...parts.map(p=>p.minimumDirectionalSiblingReserveMm)),
   minimumCommonUpwardMovingSiblingReserveMm:Math.min(...parts.map(p=>p.minimumCommonUpwardSiblingReserveMm)),
   minimumRestSiblingReserveMm:Math.min(...parts.map(p=>p.minimumRestSiblingReserveMm)),
   minimumFullSourceGaugeSiblingReserveMm:Math.min(...parts.map(p=>p.minimumFullSourceGaugeSiblingReserveMm)),
   actualGradeTie:null,idealStationaryHeadReachDeficitMm:s.laneZs.map(z=>fmt(z-w.fan.settings.exteriorOD/2-idealHead)),
   opposedBearingReservation:{transverseSpanYmm:2270,approachSpanXmm:1200,lastApproachBearingY:-400,terminalOverhangToStepMm:s.transitionY-(-400),actualReactionsAndBearing:null,noSharedSupportCredit:true},actualOpposedBearingAndFrame:null,actualNorthSeatOrQualifiedOverhang:null,actualWeatherClosure:null,adopted:false},
  connections:routes.map(a=>({id:a.id,upperStem:a.verticesMm[0],retainedLowerEndpoint:f.route.lower.routes.find(b=>b.id===a.id).verticesMm.at(-1),outsideThermalEndpoint:a.verticesMm.at(-1),actualTransition:null})),
  competingControls:{commonUpwardLiftRejected:true,sourceFullGaugeNotActualFourDutyFitting:true,minimumDirectBayStemChangeLowMm:s.bayUpperStartZ-(Math.min(...s.portZs)-R),
   independentDrySupportRequired:true,stopOnLostSupportOrEscape:true,actualReceiving:null},
  actual:s.actual,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false}
}

// Recompute the full straight-piece finite box, not a small gauge at its
// midpoint. Each end, section and its continuous motion is included.
const rectGap=(a,b)=>{
 const x=Math.max(a[0]-b[0]-b[2],b[0]-a[0]-a[2]),y=Math.max(a[1]-b[1]-b[3],b[1]-a[1]-a[3])
 return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)
}
const projection=b=>[b[0],b[1],b[3],b[4]]
const coldLaneBoxes=bound=>bound.southInlet.branches.map(v=>({id:'cold-receiver/'+v.id,box:[
 v.reliefReceiver.x[0],v.reliefReceiver.receiverY[0],v.reliefReceiver.overflowCrestZ,
 v.reliefReceiver.x[1]-v.reliefReceiver.x[0],v.reliefReceiver.receiverY[1]-v.reliefReceiver.receiverY[0],
 bound.southInlet.receivers.maximumFixedWeatherHousingZ-v.reliefReceiver.overflowCrestZ]}))
export function compareWetSouthStaggeredWholeMoving(bound,route,access,radius=117,travel=250){
 assert.equal(route.schema,'had-wet-south-staggered-route/1');assert.equal(access.schema,'had-wet-south-staggered-access/1')
 assert(Number.isFinite(radius)&&radius>0&&Number.isFinite(travel)&&travel>0)
 const w=bound.sourceReceipt,routes=route.raised.routes,s=access.settings,target=s.reserve
 const sourceBoxes=[...w.source.retained.boxes.map(v=>({id:v.id,box:v.boxMm})),...coldLaneBoxes(bound),
  ...w.utilityRemoval.stages.map(v=>({id:'source-620/'+v.id,box:v.box}))]
 const workY=access.platformComparison.workY
 const parked=[s.westRetreatX,s.eastRetreatX].map(x=>({x,plan:[x-s.actorRadius,workY-s.actorRadius,2*s.actorRadius,2*s.actorRadius]}))
 const rows=route.raised.parts.map(p=>{
  const owner=routes.find(o=>p.id.startsWith(o.id+'/'));assert(owner)
  const move=owner.dutyTier==='low'?-travel:travel,others=routes.filter(o=>o!==owner)
  const initial=boxAround(p.from,p.to,radius),swept=boxAround(p.from,p.to,radius,move),rest=lift(initial,move)
  const sibling=bb=>others.map(o=>({id:o.id,reserveMm:fmt(tubeBoxGap(o.pointsMm,bb,rad(o)))}))
  const installed=sibling(initial),moving=sibling(swept),restSiblings=sibling(rest)
  const sourceMargins=[...sourceBoxes.map(o=>({id:o.id,reserveMm:fmt(boxGap(swept,o.box))})),
   ...w.source.retained.paths.map(o=>({id:o.id,reserveMm:fmt(tubeBoxGap(o.pointsMm,swept,o.radiusWithSupportsMm))}))]
  const parkedMargins=parked.map(o=>({id:String(o.x),reserveMm:fmt(rectGap(projection(swept),o.plan))}))
  const sameTail=fmt(route.settings.freeConnectorGap-radius-rad(owner)),restSeparation=fmt(travel-2*radius)
  const reserves={installedSibling:min(installed),movingSibling:min(moving),firstRestSibling:min(restSiblings),sameLegStationaryTail:sameTail,
   installedToRestSeparation:restSeparation,retainedSource:min(sourceMargins),parkedWorker:min(parkedMargins)}
  return {id:p.id,owner:owner.id,from:p.from,to:p.to,moveMm:move,initial,swept,rest,installed,moving,restSiblings,
   sourceMargins,parkedMargins,reserves,allRepresentedReservesMeetTarget:Object.values(reserves).every(v=>v>=target),
   actualFittedEnvelope:null,actualConnectorRemoval:null,actualTailSupportAndThrust:null,actualSupportAndFirstRestDrive:null,qualified:false}
 })
 const minima=Object.fromEntries(Object.keys(rows[0].reserves).map(k=>[k,Math.min(...rows.map(r=>r.reserves[k]))]))
 const necessaryMaxRadius=fmt(Math.min(...routes.map(r=>route.settings.freeConnectorGap-rad(r)-target)))
 return {schema:'had-wet-south-staggered-whole-moving/1',radiusMm:radius,diameterMm:2*radius,travelMm:travel,targetReserveMm:target,rows,minima,
  necessaryMaximumRadiusFromTailGapMm:necessaryMaxRadius,minimumTravelFromDisjointRestMm:2*radius+target,
  allRepresentedReservesMeetTarget:rows.every(r=>r.allRepresentedReservesMeetTarget),
  actualFittingAndTools:null,actualStationaryAnchorAndCapture:null,actualRestShelfAndDrive:null,
  actualPadShaftAndHeadInventory:null,physicalAcceptance:false,operationalPermission:false}
}

// Separate exact alternative pad list; keep the baseline route and earlier
// duplicate-row evidence untouched. Independent footprints are not foundations.
export function compareWetSouthStaggeredRelocatedPads(bound,route,alternativePlans){
 assert.equal(route.schema,'had-wet-south-staggered-route/1')
 const priorExternal=route.raised.padChecks.filter(v=>v.id>=4).map(v=>v.plan)
 const isRow=(p,y)=>[9200,10400].includes(p[0])&&p[1]===y&&p[2]===200&&p[3]===200
 const removed=priorExternal.filter(p=>isRow(p,-1900)),shifted=priorExternal.filter(p=>isRow(p,-2210))
 assert.equal(removed.length,2);assert.equal(shifted.length,2)
 const expected=priorExternal.filter(p=>!isRow(p,-1900)).map(p=>isRow(p,-2210)?[p[0],p[1]-41,p[2],p[3]]:p)
 assert.deepEqual(alternativePlans,expected,'Alternative pads must be exact duplicate-row removal and 41 mm independent row shift')
 const w=bound.sourceReceipt,g=bound.geometry,set=route.settings.settingEach,routes=route.raised.routes,lower=bound.g109.wideBayComparison.route.lower.routes
 const galleryR=w.renewal.crossing.section.effectiveGalleryWidth/2
 const protectedPlans={...g.protectedPlan,house:g.house,pavilion:g.pavilionWorking,bay:bound.baySettings.access.bay,
  ...Object.fromEntries(g.walkwayPosts.map((p,i)=>['walkway-post/'+i,p])),...Object.fromEntries(g.dryRects.map((p,i)=>['dry/'+i,p])),
  ...Object.fromEntries(coldLaneBoxes(bound).map(o=>[o.id,projection(o.box)]))}
 const phaseChecks=p=>g.reentryChecks.map(o=>{
  const seen=o.axesXYZMm.slice(0,2).flatMap((iv,i)=>iv===null?[]:[Math.max(iv[0]-p[i]-p[i+2],p[i]-iv[1])])
  return {id:o.id,axes:o.axesXYZMm,reserveMm:seen.length?fmt(Math.max(...seen)-2*set):null,qualified:false}
 })
 const checks=alternativePlans.map((p,i)=>{
  const e=expand(p,set)
  const tube=routes.map(o=>({id:o.id,reserveMm:fmt(planGap(o,p)-set)}))
  const feeder=lower.map(o=>({id:o.id,reserveMm:fmt(tubeBoxGap(o.pointsMm.map(([x,y])=>[x,y,0]),[p[0],p[1],-1,p[2],p[3],2],galleryR+o.sagittaMm)-set)}))
  const retained=Object.entries(protectedPlans).map(([id,b])=>({id,reserveMm:fmt(rectGap(p,b)-2*set)}))
  const phases=phaseChecks(p),opposed=alternativePlans.flatMap((q,j)=>j===i?[]:[{id:j,reserveMm:fmt(rectGap(e,expand(q,set)))}])
  return {id:i,plan:p,tube,feeder,retained,phases,opposed,tubeReserve:min(tube),lowerReserve:min(feeder),
   retainedPlanReserve:min(retained),phaseReserve:min(phases.filter(q=>q.reserveMm!==null)),opposedPadReserve:min(opposed),
   actualFoundationAndVerticalShaft:null,actualBearingReaction:null,qualified:false}
 })
 const minima=Object.fromEntries(['tubeReserve','lowerReserve','retainedPlanReserve','phaseReserve','opposedPadReserve'].map(k=>[k,Math.min(...checks.map(p=>p[k]))]))
 return {schema:'had-wet-south-staggered-relocated-pads/1',previousExternalPlans:priorExternal,removed,shifted,alternativePlans,checks,minima,
  preservedFixedBayPads:route.raised.padChecks.filter(v=>v.id<4).map(v=>v.plan),independentApproachSpanMm:-400-(-2151),
  allRepresentedPlanReservesMeet15:Object.values(minima).every(v=>v>=15),actualContinuousFrameAndReactions:null,actualIndependentFoundationAndGrade:null,
  actualStationaryTailAndMovingSupport:null,actualNorthSeatOrOverhang:null,physicalAcceptance:false,siteAcceptance:false}
}
