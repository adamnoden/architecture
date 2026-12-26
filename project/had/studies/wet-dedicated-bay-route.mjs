// Local finite routing comparison. Native source geometry remains unchanged.
import assert from 'node:assert/strict'
import {pathSeparation,segmentBoxDistance} from './service-interface-geometry.mjs'
import {tubeBoxGap,compareUtilityRemoval} from './wet-terminal-assembly.mjs'
const fmt=v=>Math.round(v*1e6)/1e6,x1=r=>r[0]+r[2],y1=r=>r[1]+r[3]
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k)
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/norm(a))
const expand=(r,s)=>[r[0]-s,r[1]-s,r[2]+2*s,r[3]+2*s]
const sep=(a,b)=>{const x=Math.max(a[0]-x1(b),b[0]-x1(a)),y=Math.max(a[1]-y1(b),b[1]-y1(a));return x>0||y>0?Math.hypot(Math.max(x,0),Math.max(y,0)):Math.max(x,y)}
const inside=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],x1(b)-x1(a),y1(b)-y1(a))
const min=rows=>Math.min(...rows.map(x=>x.reserveMm))
export const wetDedicatedBayRouteSettings={
 bay:[12153,-4715,2312,2880],axisX:12650,feederAxisX:14000,bendR:100,steps:24,settingEach:10,targetReserve:15,
 lowerRelativeTopZ:1000,upperStartZ:2300,
 branches:[
  {id:'dhw-hot',riserY:-2300,laneZ:3400},{id:'dhw-return',riserY:-2850,laneZ:3620},
  {id:'heating-flow',riserY:-3400,laneZ:3840},{id:'heating-return',riserY:-3950,laneZ:4060}],
 bayPads:[[12235,-4530,200,200],[13125,-4530,200,200],[12235,-2080,200,200],[13125,-2080,200,200]],
 proposedSouthSeamY:0,proposedDryRest:[12350,-4680,600,5845],
 actual:{grade:null,actualBearingAndFoundations:null,completeBridgeAndSupport:null,actualRatingAndReactions:null,actualFittedJointsAndThermalClosure:null,
  ratedIndependentStationaryAndMovingCapture:null,actualOperatorAccessAndToolSweep:null,actualReceivingAndDrain:null,actualSourceAndInventory:null,
  actualPavilionSleeve:null,actualHouseInletAndManifold:null,actualFirstRestAndDrive:null}
}
function route(id,vertices,r,n,radius,extra={}){
 assert(vertices.length>2&&Number.isInteger(n)&&n>=4&&r>0)
 const pointsMm=[vertices[0]],tangents=[]
 for(let i=1;i<vertices.length-1;i++){
  const p=vertices[i],u=unit(sub(vertices[i-1],p)),v=unit(sub(vertices[i+1],p))
  assert(Math.abs(dot(u,v))<1e-9,'Nonorthogonal or zero bend')
  const a=add(p,mul(u,r)),b=add(p,mul(v,r)),c=add(a,mul(v,r))
  assert(dot(sub(a,pointsMm.at(-1)),mul(u,-1))>=-1e-8,'Overlapping bend tangents')
  tangents.push({in:a,out:b})
  for(let k=0;k<=n;k++){const t=k/n*Math.PI/2;pointsMm.push(add(c,add(mul(u,-r*Math.sin(t)),mul(v,-r*Math.cos(t)))))}
 }
 assert(dot(sub(vertices.at(-1),pointsMm.at(-1)),sub(vertices.at(-1),vertices.at(-2)))>=-1e-8,'Final tangent overrun')
 pointsMm.push(vertices.at(-1))
 return {id,verticesMm:vertices,pointsMm,tangents,radiusMm:radius,sagittaMm:r*(1-Math.cos(Math.PI/(4*n))),...extra}
}
const pairMargins=rs=>rs.flatMap((a,i)=>rs.slice(i+1).map(b=>({a:a.id,b:b.id,reserveMm:fmt(pathSeparation(a.pointsMm,b.pointsMm)-a.radiusMm-b.radiusMm-a.sagittaMm-b.sagittaMm)})))
const planGap=(r,b,radius=r.radiusMm+r.sagittaMm)=>b[2]>0&&b[3]>0?tubeBoxGap(r.pointsMm.map(([x,y])=>[x,y,0]),[b[0],b[1],-1,b[2],b[3],2],radius):Math.min(...r.pointsMm.slice(1).map((v,i)=>segmentBoxDistance(r.pointsMm[i].slice(0,2),v.slice(0,2),b)))-radius
const tubeBox=(r,b)=>tubeBoxGap(r.pointsMm,b,r.radiusMm+r.sagittaMm)
export function compareWetDedicatedBayRoute(receipt,geometry,s=wetDedicatedBayRouteSettings){
 assert.equal(receipt.schema,'had-wet-terminal-result/1');assert.equal(receipt.units,'mm');assert(!receipt.physicalAcceptance)
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetDedicatedBayRouteSettings.actual).sort())
 assert(Object.values(s.actual).every(v=>v===null),'Actual evidence cannot be invented')
 const q=receipt.source,g=q.geometry,p=geometry.protectedPlan,set=s.settingEach,R=receipt.fan.settings.exteriorOD/2+set,
  lower=[],upper=[],r=s.bendR,n=s.steps
 assert.deepEqual(p,q.protectedPlan);assert.equal(geometry.reentryChecks.length,74)
 assert.equal(s.bay.length,4);assert.equal(s.branches.length,4);assert.equal(new Set(s.branches.map(b=>b.id)).size,4)
 const [feedStartX,feedY]=receipt.renewal.crossing.southTurn.feeder[0]
 assert.equal(feedStartX,geometry.pavilionBody[0])
 const portYs=receipt.fan.frame.portsY,portZ=receipt.fan.frame.portZMm,transitionX=receipt.fan.settings.thermalTransitionX
 for(const b of s.branches){
  const prev=receipt.fan.settings.branches.find(x=>x.id===b.id),i=receipt.fan.settings.branches.findIndex(x=>x.id===b.id),py=portYs[i],z=prev.zLocal,y=b.riserY
  lower.push(route(b.id,[[feedStartX,feedY,z],[s.feederAxisX,feedY,z],[s.feederAxisX,y,z],[s.axisX,y,z],[s.axisX,y,s.lowerRelativeTopZ]],r,n,R,{datum:'relative lower; unknown absolute site/grade',pavilionConnectionHeld:true}))
  upper.push(route(b.id,[[s.axisX,y,s.upperStartZ],[s.axisX,y,b.laneZ],[s.axisX,py,b.laneZ],[s.axisX,py,portZ],[transitionX,py,portZ]],r,n,R,{datum:'house local FFL; lower-to-upper bridge held',portY:py,thermalTransitionHeld:true}))
 }
 const lowerPairs=pairMargins(lower),upperPairs=pairMargins(upper)
 const lowerUpperJoins=lower.map((a,i)=>{const A=a.verticesMm.at(-1),B=upper[i].verticesMm[0];assert.deepEqual(A.slice(0,2),B.slice(0,2));return {id:a.id,riserXY:A.slice(0,2),lowerRelativeEndZ:A[2],upperFFLStartZ:B[2],actualVerticalBridgeLength:null,actualGrade:null}})
 const allPlanObstacles={house:geometry.house,pavilionWorking:geometry.pavilionWorking,foul:geometry.foulStack,receiver:p.eastReceiver,spill:p.eastSpill,
  heatPump:p.heatPump,stage:p.utilityStage,dock:p.dock,cartridge:geometry.cartridgePlan,
  ...Object.fromEntries(geometry.walkwayBands.map((b,i)=>['walkway/'+i,b])),...Object.fromEntries(geometry.dryRects.map((b,i)=>['dry/'+i,b]))}
 const lowerPlanMargins=lower.flatMap(a=>Object.entries(allPlanObstacles).map(([id,b])=>({route:a.id,id,reserveMm:fmt(planGap(a,b))})))
 const upper3D=[{id:'actual-Utility-stage',box:g.stageBox},{id:'actual-dock-2300-head',box:[p.dock[0],p.dock[1],0,p.dock[2],p.dock[3],g.requiredDoorHeight]},
  {id:'retained-parked-door-leaf',box:q.fittedDoor.parkedLeafBoxMm},...q.retained.boxes.map(o=>({id:o.id,box:o.boxMm}))]
 const upperMargins=upper.flatMap(a=>[
  ...upper3D.map(o=>({route:a.id,id:o.id,reserveMm:fmt(tubeBox(a,o.box))})),
  ...Object.entries(allPlanObstacles).filter(([id])=>!['stage','dock'].includes(id)).map(([id,b])=>({route:a.id,id,reserveMm:fmt(planGap(a,b))})),
  ...q.retained.paths.map(o=>({route:a.id,id:o.id,reserveMm:fmt(pathSeparation(a.pointsMm,o.pointsMm)-a.radiusMm-a.sagittaMm-o.radiusWithSupportsMm)}))])
 const absoluteTubes=upper.map(a=>({id:a.id,points:a.pointsMm,radius:a.radiusMm+a.sagittaMm}))
 const utilityRemoval=compareUtilityRemoval(q.wideCapture,absoluteTubes)
 // Require source phases to retain their coordinates: unknown axes are
 // evaluated only in available dimensions; no credit for a guessed Z.
 const reentry=geometry.reentryChecks.map(c=>{
  const [X,Y,Z]=c.axesXYZMm
  if(!X||!Y)return {id:c.id,axes:c.axesXYZMm,absoluteUpperReserveMm:null,relativeLowerPlanReserveMm:null,unknownPlanHeld:true}
  const box=[X[0],Y[0],X[1]-X[0],Y[1]-Y[0]]
  const upperReserves=upper.map(a=>({id:a.id,reserveMm:fmt(Z&&X[1]>X[0]&&Y[1]>Y[0]&&Z[1]>Z[0]?tubeBox(a,[X[0],Y[0],Z[0],X[1]-X[0],Y[1]-Y[0],Z[1]-Z[0]]):planGap(a,box))}))
  const lowerReserves=lower.map(a=>({id:a.id,reserveMm:fmt(planGap(a,box))}))
  return {id:c.id,axes:c.axesXYZMm,absoluteUpperReserveMm:min(upperReserves),relativeLowerPlanReserveMm:min(lowerReserves),upperDimension:Z?'absolute3D-or-degenerate-plan':'plan-only',actualReentryQualified:false}
 })
 // Source full gallery width is a conservative protected feeder plan; it
 // cannot be used as a bearing for a separate mast. Pads are independent
 // reservation rectangles, not proven sole sizes or actual foundations.
 const protectedRadius=receipt.renewal.crossing.galleryPlan[2]/2
 const padChecks=s.bayPads.map((b,i)=>{
  const e=expand(b,set),lowerMargins=lower.map(a=>({route:a.id,reserveMm:fmt(planGap(a,e,protectedRadius+a.sagittaMm))}))
  const upperMargins=upper.map(a=>({route:a.id,reserveMm:fmt(planGap(a,e))}))
  const obstacles=Object.entries(allPlanObstacles).map(([id,o])=>({id,reserveMm:fmt(sep(e,o))}))
  return {id:i,plan:b,bayReserveMm:inside(e,s.bay),lowerMargins,upperMargins,obstacles,
   protectedFeederMinMm:min(lowerMargins),tubeMinMm:min(upperMargins),actualPadAndFoundation:null}
 })
 const padHull=[Math.min(...s.bayPads.map(b=>b[0])),Math.min(...s.bayPads.map(b=>b[1])),
  Math.max(...s.bayPads.map(x1))-Math.min(...s.bayPads.map(b=>b[0])),Math.max(...s.bayPads.map(y1))-Math.min(...s.bayPads.map(b=>b[1]))]
 const centredLoads=lowerUpperJoins.map(j=>({id:j.id,plan:j.riserXY,insideOptimisticFootprintHullMm:inside([j.riserXY[0],j.riserXY[1],0,0],padHull)}))
 const stageDockRaw=p.dock[1]-y1(p.utilityStage),rawDockWest=p.dock[0]-geometry.weatherFaceX,rawDockEast=p.heatPump[0]-x1(p.dock)
 const needed=4*set+2*s.targetReserve,spanToPort=upper.map(a=>({id:a.id,necessaryUnsupportedProjectionMm:Math.max(0,a.portY-p.dock[1])}))
 const independentBridge={interimStageDockStripRawMm:stageDockRaw,interimNominalFootDepthAtSettingsAndReserveMm:stageDockRaw-needed,
  dockWestStripRawMm:rawDockWest,dockWestUsableMm:rawDockWest-needed,dockEastStripRawMm:rawDockEast,
  projectionBeyondOptimisticDockSouthBearing:spanToPort,maximumNecessaryProjectionMm:Math.max(...spanToPort.map(r=>r.necessaryUnsupportedProjectionMm)),
  sourceStageCompleteTopMm:g.stageBox[2]+g.stageBox[5],actualContinuousBridgeAndNorthernBearing:null,
  noCreditFromHouseOrWalkwayOrUtilityStage:true,balancedIndependentBridgeProved:false,
  scope:'Bay support polygon does not supply an opposing northern bearing over retained dock/HP/stage. No unsupported overhang or shared carrier is admitted.'}
 const retention=lower.map((a,i)=>{
  const from=a.tangents.at(-1).out[2],to=a.verticesMm.at(-1)[2],len=to-from
  const union=a.id==='dhw-hot'?{code:'P4330 02200000',lengthMm:89,af:[31,41]}:a.id==='dhw-return'?{code:'P4330 01500000',lengthMm:78.5,af:[25,30.5]}:null
  return {id:a.id,riserXY:lowerUpperJoins[i].riserXY,relativeStraight:[from,to],relativeLengthMm:len,
   unionReference:union,unionBodyOnlyLengthReserveMm:union?len-union.lengthMm:null,actualExposedLength:null,
   actualMatched32Joint:union?null:false,actualStationaryTailSupport:null,actualMovingTailCapture:null,actualToolAndAxialTravel:null,qualified:false}
 })
 const rest=s.proposedDryRest,restToObstacles=Object.entries(allPlanObstacles).map(([id,b])=>({id,reserveMm:fmt(sep(rest,b)-2*set)}))
 const draw=upper.map(a=>{
  const start=a.tangents[0].out[1],end=a.tangents[1].in[1],L=end-start,short=end-s.proposedSouthSeamY
  return {id:a.id,jointFreeLongitudinalStraightMm:L,bayLengthMm:s.bay[3],bayLengthDeficitMm:Math.max(0,L-s.bay[3]),
   proposedSeparateSouthSeamY:s.proposedSouthSeamY,shorterCrossingStraightMm:short,
   clearanceToDryRestLengthMm:rest[3]-short-2*set,actualEndReleaseAndCapturedDrive:null,actualRestSupport:null}
 })
 // Compare the full continuous draw with the other installed siblings.
 const movingRadius=receipt.renewal.crossing.section.movingEffectiveWidth/2
 function drawScreen(routes,restPlan,align){
  return routes.map(a=>{
   const north=a.tangents[1].in[1],length=north-s.proposedSouthSeamY
   const finalSouth=align==='south'?restPlan[1]+set:y1(restPlan)-set-length
   const sweep=[[s.axisX,Math.min(finalSouth,s.proposedSouthSeamY),a.verticesMm[1][2]],[s.axisX,north,a.verticesMm[1][2]]]
   const siblings=routes.filter(b=>b.id!==a.id).map(b=>({id:b.id,reserveMm:fmt(pathSeparation(sweep,b.pointsMm)-movingRadius-b.radiusMm-b.sagittaMm)}))
   const anchoredObstacles=upper3D.map(o=>({id:o.id,reserveMm:fmt(tubeBoxGap(sweep,o.box,movingRadius))}))
   return {id:a.id,length,align,finalSouth,finalNorth:finalSouth+length,sweepPointsMm:sweep,movingRadiusMm:movingRadius,
    siblingMargins:siblings,minimumSiblingReserveMm:min(siblings),anchoredMargins:anchoredObstacles,minimumAnchoredReserveMm:min(anchoredObstacles),
    retainedSubjectTailReleasedAndCapped:null,qualified:false}
  })
 }
 const southAlignedDraw=drawScreen(upper,rest,'south'),latestNorthAlignedDraw=drawScreen(upper,rest,'north')
 const padOverlap=(a,b)=>Math.max(0,Math.min(x1(a),x1(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y1(a),y1(b))-Math.max(a[1],b[1]))
 const restFieldPadOverlapMm2=s.bayPads.map(b=>padOverlap(rest,b))
 // Isolated irregular-spacing sensitivity, NOT the authored uniform rows.
 const altY=[-2050,-3400,-3950,-4500],altPads=[[12230,-4530,200,200],[14230,-4530,200,200],[12230,-2080,200,200],[14230,-2080,200,200]]
 const altLower=lower.map((a,i)=>{const y=altY[i],v=a.verticesMm.map((p,j)=>j>=2?[p[0],y,p[2]]:p);return route(a.id,v,r,n,R,{datum:a.datum})})
 const altUpper=upper.map((a,i)=>{const y=altY[i],v=a.verticesMm.map((p,j)=>j<2?[p[0],y,p[2]]:p);return route(a.id,v,r,n,R,{datum:a.datum,portY:a.portY})})
 const altPadChecks=altPads.map((b,i)=>({id:i,plan:b,insideBayMm:inside(expand(b,set),s.bay),
    feederReserveMm:Math.min(...altLower.map(a=>fmt(planGap(a,expand(b,set),protectedRadius+a.sagittaMm))))}))
 const alternateDraw={riserYs:altY,pads:altPads,lower:altLower,upper:altUpper,
   lowerMinimumPairReserveMm:min(pairMargins(altLower)),upperMinimumPairReserveMm:min(pairMargins(altUpper)),padChecks:altPadChecks,
   latestNorthAlignedDraw:drawScreen(altUpper,rest,'north'),restFieldPadOverlapMm2:altPads.map(b=>padOverlap(rest,b)),
   actualBayAccessCompared:false,adopted:false,scope:'Irregular longitudinal spacing only; local installed support, working approach, seam, north released elbow, shared dry field and products unresolved.'}
 const ap=receipt.fan.frame,span=Math.max(...portYs)-Math.min(...portYs)
 const inlet={existingPortYs:portYs,existingConditionalHeaderDepthMm:ap.headerDepthMm,portZMm:portZ,
  actualExteriorPrimaryRawReserveMm:ap.exteriorPrimaryRawReserveMm,
  retainedColdConflictMm:receipt.fan.interior.minimumColdPresegmentReserveMm,actualFittedTransition:null,actualNativeTrunkTakeoff:null,
  southAlternative:{relativeSleeveSpanMm:span,requiredOpeningWidthBeforeFrameMm:span+ap.sleeveDiameterMm+2*set,
   with15ResidualEachMm:span+ap.sleeveDiameterMm+2*(set+s.targetReserve),
   existingSeparateColdAxes:geometry.existingHouseColdAxes,newSouthPosition:null,newNativeStructuralOpening:null,actualOccupiedUtilityRoutes:null,
   scope:'Necessary raw sleeve band only. No assigned south aperture, structural opening or duct/cold conflict clearance.'}}
 return {schema:'had-wet-dedicated-bay-route/1',units:'mm',settings:s,lower:{routes:lower,pairMargins:lowerPairs,planMargins:lowerPlanMargins,minimumPairReserveMm:min(lowerPairs),minimumPlanReserveMm:min(lowerPlanMargins)},
  upper:{routes:upper,pairMargins:upperPairs,retainedMargins:upperMargins,minimumPairReserveMm:min(upperPairs),minimumRetainedReserveMm:min(upperMargins)},
  lowerUpperJoins,reentry,utilityRemoval,padChecks,padHull,centredLoads,independentBridge,retention,
  renewal:{draw,restField:rest,restToObstacles,restFieldPadOverlapMm2,southAlignedDraw,latestNorthAlignedDraw,alternateDraw,actualJointAtSouthSeam:null,actualNorthElbowRelease:null,actualCapturedDrive:null,actualIndependentRest:null,qualified:false},
  inlet,actual:s.actual,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false}
}
