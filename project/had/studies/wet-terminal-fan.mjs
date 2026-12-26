// Local comparison only: finite rounded reservations, never product or installed geometry.
// All dimensions mm. Lower route Z is relative to unknown gallery axis datum;
// above-ground route Z is house local FFL. Their connecting stems are held.
import assert from 'node:assert/strict'
export const wetTerminalFanSettings={
 settingEach:10,exteriorOD:134,outerBendR:100,innerBendR:75,arcSteps:24,
 proposedHeaderDepth:80,portZ:2465,thermalTransitionX:12200,upperStemStartZ:2300,
 galleryX:12650,straightStartY:700,lowerLocalTop:600,priorStraightLength:5050,
 branches:[
  {id:'dhw-hot',materialId:'hot',zLocal:-110,riser:[12335,5880],highZ:3840,highAxisX:12555,innerRiseX:11200,innerNorthY:5280},
  {id:'dhw-return',materialId:'return',zLocal:110,riser:[12650,5830],highZ:3620,highAxisX:12650,innerRiseX:11000,innerNorthY:5125},
  {id:'heating-flow',materialId:'heat-flow',zLocal:-330,riser:[12875,5880],highZ:3400,highAxisX:12875,innerRiseX:10900,innerNorthY:5280},
  {id:'heating-return',materialId:'heat-return',zLocal:330,riser:[12650,5650],highZ:3400,highAxisX:12650,innerRiseX:10750,innerNorthY:5125}],
 actual:{grade:null,trunkDepth:null,externalThermalAssembly:null,actualElbowAndJoints:null,thermalTransition:null,independentFrameAndFoundations:null,actualToolAndCapture:null,accessPlatform:null,actualHeader:null,pressureAndReceiving:null,internalManifold:null,firstRest:null}}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,t)=>a.map(v=>v*t),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/norm(a)),clamp=t=>Math.min(1,Math.max(0,t)),fmt=v=>Math.round(v*1e6)/1e6
function rounded(vertices,r,n){
 assert(vertices.length>1&&r>0&&Number.isInteger(n)&&n>=4)
 const points=[vertices[0]],tangents=[]
 for(let i=1;i<vertices.length-1;i++){
   const p=vertices[i],u=unit(sub(vertices[i-1],p)),v=unit(sub(vertices[i+1],p))
   assert(Math.abs(dot(u,v))<1e-8,'Only orthogonal nonzero bends')
   const a=add(p,mul(u,r)),b=add(p,mul(v,r)),c=add(a,mul(v,r))
   tangents.push({in:a,out:b})
   assert(dot(sub(a,points.at(-1)),mul(u,-1))>=-1e-8,'Tangents overlap')
   for(let k=0;k<=n;k++){const t=(k/n)*Math.PI/2;points.push(add(c,add(mul(u,-r*Math.sin(t)),mul(v,-r*Math.cos(t)))))}
 }
 assert(!tangents.length||dot(sub(vertices.at(-1),points.at(-1)),sub(vertices.at(-1),vertices.at(-2)))>=-1e-8,'Last tangent overrun')
 points.push(vertices.at(-1))
 return {pointsMm:points,sagittaMm:r*(1-Math.cos(Math.PI/(4*n))),tangents}
}
// Exact closest distance of two finite line segments; degenerate chords allowed.
function segDist(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c),aa=dot(u,u),bb=dot(u,v),cc=dot(v,v),dd=dot(u,w),ee=dot(v,w),det=aa*cc-bb*bb
 if(aa<1e-12&&cc<1e-12)return norm(w)
 if(aa<1e-12)return norm(sub(w,mul(v,clamp(ee/cc))))
 if(cc<1e-12)return norm(add(w,mul(u,clamp(-dd/aa))))
 let s=det>1e-12?clamp((bb*ee-cc*dd)/det):0,t=(bb*s+ee)/cc
 if(t<0){t=0;s=clamp(-dd/aa)}else if(t>1){t=1;s=clamp((bb-dd)/aa)}
 return norm(sub(add(w,mul(u,s)),mul(v,t)))
}
function pair(a,b){
 let m=Infinity
 for(let i=1;i<a.pointsMm.length;i++)for(let j=1;j<b.pointsMm.length;j++)m=Math.min(m,segDist(a.pointsMm[i-1],a.pointsMm[i],b.pointsMm[j-1],b.pointsMm[j]))
 return fmt(m-a.radiusMm-b.radiusMm-a.sagittaMm-b.sagittaMm)
}
// Distance to a finite rect/box via exact minimizer of convex piecewise quadratic.
function segBox(a,b,box,dim){
 a=a.slice(0,dim);b=b.slice(0,dim);const d=sub(b,a),breaks=[0,1]
 for(let i=0;i<dim;i++)if(d[i])for(const wall of [box[i],box[i]+box[i+dim]]){const t=(wall-a[i])/d[i];if(t>0&&t<1)breaks.push(t)}
 breaks.sort((x,y)=>x-y)
 const f=t=>a.reduce((sum,x,i)=>{const p=x+t*d[i],q=Math.max(box[i]-p,0,p-box[i]-box[i+dim]);return sum+q*q},0)
 let min=Infinity
 for(let i=1;i<breaks.length;i++){const l=breaks[i-1],h=breaks[i],mid=(l+h)/2;let A=0,B=0
 for(let j=0;j<dim;j++){const p=a[j]+mid*d[j],edge=p<box[j]?box[j]:p>box[j]+box[j+dim]?box[j]+box[j+dim]:null;if(edge!==null){A+=d[j]**2;B+=d[j]*(a[j]-edge)}}
 min=Math.min(min,f(l),f(h));if(A>0)min=Math.min(min,f(Math.max(l,Math.min(h,-B/A))))}
 return Math.sqrt(min)
}
function obstacle(r,b,dim=3){let m=Infinity;for(let i=1;i<r.pointsMm.length;i++)m=Math.min(m,segBox(r.pointsMm[i-1],r.pointsMm[i],b,dim));return fmt(m-r.radiusMm-r.sagittaMm)}
const route=(id,vs,bend,n,radiusMm,extra={})=>({id,verticesMm:vs,radiusMm,bendCentrelineRadiusMm:bend,...rounded(vs,bend,n),...extra})
const straight=(id,pointsMm,radiusMm)=>({id,pointsMm,radiusMm,sagittaMm:0})
const pairs=rs=>rs.flatMap((a,i)=>rs.slice(i+1).map(b=>({a:a.id,b:b.id,reserveMm:pair(a,b)})))
const least=rows=>Math.min(...rows.map(r=>r.reserveMm))
const rectSep=(a,b)=>{const gx=Math.max(a[0]-b[0]-b[2],b[0]-a[0]-a[2]),gy=Math.max(a[1]-b[1]-b[3],b[1]-a[1]-a[3]);return gx>0||gy>0?Math.hypot(Math.max(0,gx),Math.max(0,gy)):Math.max(gx,gy)}
const circlePlan=(centre,r,b)=>fmt(segBox(centre,centre,b,2)-r)
export function compareWetTerminalFan(source,s=wetTerminalFanSettings){
 assert.equal(source.schema,'had-wet-terminal-source/1');assert.equal(source.units,'mm')
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetTerminalFanSettings.actual).sort(),'Actual evidence fields must remain complete')
 assert(Object.values(s.actual).every(v=>v===null),'Actual evidence cannot be invented')
 assert(s.branches.length===4&&new Set(s.branches.map(b=>b.id)).size===4)
 const g=source.geometry,f=source.fittedFrame,p=source.protectedPlan,st=source.foulStack,mat=source.material.pipeInsulation
 const ports=source.apertureSettings.centresY,sleeve=source.apertureSettings.sleeveDiameter,set=s.settingEach
 const rawR=sleeve/2+set,oldTop=f.choice.clearHeightMm+f.choice.headerDepthMm,newTop=f.choice.clearHeightMm+s.proposedHeaderDepth;
 const frameAt=(z,top)=>({header:fmt(z-rawR-top-set),spring:fmt(g.opening.spring-set-z-rawR)})
 assert.deepEqual(f.resolvedInput.rawOpeningYMm,g.opening.rawY,'Fitted frame evidence stale: native aperture edit must refresh it')
 assert.equal(f.resolvedInput.rawSpringMm,g.opening.spring)
 const effectiveY=f.effectiveClearYMm
 const frame={old:frameAt(source.predecessor.fan.ports[0].centre[2],oldTop),raisedOldHeader:frameAt((g.opening.spring+oldTop)/2,oldTop),
   candidate:frameAt(s.portZ,newTop),oldHeaderTopMm:oldTop,candidateHeaderTopMm:newTop,headerDepthMm:s.proposedHeaderDepth,requiredHeadMm:g.requiredDoorHeight,
   portZMm:s.portZ,portsY:ports,sleeveDiameterMm:sleeve,rawRadialExtentMm:rawR,
   rawYReservesMm:ports.map(y=>fmt(Math.min(y-g.opening.rawY[0],g.opening.rawY[1]-y)-rawR-set)),
   fittedYReservesMm:ports.map(y=>fmt(Math.min(y-effectiveY[0],effectiveY[1]-y)-rawR-set)),
   exteriorPrimaryRawReserveMm:sleeve/2-s.exteriorOD/2-set,exteriorPrimaryAfterTwoSettingsMm:sleeve/2-s.exteriorOD/2-2*set,
   actualHeaderQualified:false,actualHardwareAndSealsQualified:false,sourceWidthMm:g.opening.rawY[1]-g.opening.rawY[0],
   scope:'Conditional slimmer header, same 2300 head; no structural, fitting or weather credit.'}
 const northPocket={oldMastCollisionMm:fmt(rectSep([12120,5400,200,650],st)),oldBodyReserveMm:circlePlan([12650,5750],300,st),
   foulStackPlan:st,stackHeight:null,ordinaryAccess:false,scope:'Full-height foul exclusion in plan. No ordinary stance, no capture or access platform proved.'}
 const outerR=s.exteriorOD/2+set,lowerRoutes=[],exteriorRoutes=[],interiorRoutes=[]
 const trunk=g.retainedTrunk,profile=trunk.selected3DProfile
 const trunkEnd=profile[1];assert.deepEqual(profile[2].filter((_,i)=>i!==1),trunkEnd.filter((_,i)=>i!==1),'Expected north end of retained straight')
 assert.deepEqual(trunk.ordinaryBand,mat.internalBandClear)
 const projectedCentre=part=>[trunkEnd[0]-trunk.ordinaryBand[0]/2+part.xy[0],trunkEnd[1],trunkEnd[2]-trunk.ordinaryBand[1]/2+part.xy[1]]
 const trunkTargets=mat.sectionCentres.map(c=>({id:c.id,targetMm:projectedCentre(c),radiusMm:c.diameter/2+set,actualConnection:false}))
 for(let i=0;i<s.branches.length;i++){
  const b=s.branches[i], [x,y]=b.riser, z=b.zLocal,py=ports[i],target=trunkTargets.find(t=>t.id===b.materialId)
  assert(target,'Branch source material absent')
  const lv=[[s.galleryX,s.straightStartY,z],[s.galleryX,y,z]]
  if(x!==s.galleryX)lv.push([x,y,z])
  lv.push([x,y,s.lowerLocalTop])
  lowerRoutes.push(route(b.id,lv,s.outerBendR,s.arcSteps,outerR,{zDatum:'unknown gallery centreline',straightLengthMm:y-s.outerBendR-s.straightStartY}))
  const ev=[[x,y,s.upperStemStartZ],[x,y,b.highZ]]
  if(x!==b.highAxisX)ev.push([b.highAxisX,y,b.highZ])
  ev.push([b.highAxisX,py,b.highZ],[b.highAxisX,py,s.portZ],[s.thermalTransitionX,py,s.portZ])
  exteriorRoutes.push(route(b.id,ev,s.outerBendR,s.arcSteps,outerR,{zDatum:'house local FFL',thermalTransitionRequired:true}))
  const [tx,ty,tz]=target.targetMm,ix=b.innerRiseX,iy=b.innerNorthY
  const iv=[[s.thermalTransitionX,py,s.portZ],[ix,py,s.portZ],[ix,py,tz],[ix,iy,tz],[tx,iy,tz],[tx,ty,tz]]
  interiorRoutes.push(route(b.id,iv,s.innerBendR,s.arcSteps,target.radiusMm,{zDatum:'house local FFL',materialId:b.materialId,rawSleeveReserveMm:sleeve/2-target.radiusMm,targetMm:target.targetMm}))
 }
 const lowerPairs=pairs(lowerRoutes),upperPairs=pairs(exteriorRoutes),innerPairs=pairs(interiorRoutes)
 const maxStraightLength=Math.max(...lowerRoutes.map(r=>r.straightLengthMm))
 // Entire narrow gallery must be checked elsewhere on its own section. Local
 // turns and stems are checked independently against the retained full plan.
 const northPlanObstacles=[
  {id:'foul-stack-unknown-height',box:st},{id:'HP-entire-reservation',box:p.heatPump},
  {id:'east-receiver',box:p.eastReceiver},{id:'east-spill',box:p.eastSpill}]
 const lowerTurnObstacles=lowerRoutes.flatMap(r=>{
  const truncated={...r,pointsMm:r.pointsMm.slice(1)}
  return northPlanObstacles.map(o=>({route:r.id,id:o.id,reserveMm:obstacle(truncated,o.box,2)}))
 })
 const external3d=[{id:'actual-utility-stage',boxMm:g.stageBox},{id:'fitted-parked-leaf',boxMm:source.fittedDoor.parkedLeafBoxMm},
  {id:'retained-2300-cargo-head',boxMm:[p.dock[0],p.dock[1],0,p.dock[2],p.dock[3],g.requiredDoorHeight]}]
 const exteriorObstacles=exteriorRoutes.flatMap(r=>[
  ...northPlanObstacles.map(o=>({route:r.id,id:o.id,reserveMm:obstacle(r,o.box,2)})),
  ...external3d.map(o=>({route:r.id,id:o.id,reserveMm:obstacle(r,o.boxMm)})),
  {route:r.id,id:'trial-weather-face',reserveMm:fmt(Math.min(...r.pointsMm.map(q=>q[0]))-r.radiusMm-r.sagittaMm-g.trialWeatherFaceX)}])
 const headerBox=[g.wallX[0],effectiveY[0],g.requiredDoorHeight,g.trialWeatherFaceX-g.wallX[0],effectiveY[1]-effectiveY[0],s.proposedHeaderDepth]
 const internalObstacles=[...source.retained.boxes,...g.belowSpringPiers,...f.infills.map(o=>({id:o.id,boxMm:o.fullReservedBoxMm})),{id:'candidate-header',boxMm:headerBox}]
 // Conservative full-plan wall rectangles, counting even their apertures as
 // solid. The candidate remains in the original dry bay north of utility.
 const fullWallPlans=g.groundWalls.map(w=>{
   const vertical=w.a[0]===w.b[0],lo=Math.min(w.a[vertical?1:0],w.b[vertical?1:0]),hi=Math.max(w.a[vertical?1:0],w.b[vertical?1:0])
   const [face0,face1]=w.finishedFaces
   return {id:'full-ground-wall/'+w.id,box:vertical?[face0,lo,face1-face0,hi-lo]:[lo,face0,hi-lo,face1-face0]}
 })
 const groundEmitterBoxes=source.retained.emitters.filter(e=>e.level===0).map(e=>({id:'ground-emitter/'+e.id,boxMm:[...e.completePlanWithValvesAndBrackets.slice(0,2),e.bottomLocal,...e.completePlanWithValvesAndBrackets.slice(2),e.topLocal-e.bottomLocal]}))
 const extraPlanObstacles=[...fullWallPlans,{id:'retained-riser-gross-plan',box:source.retained.plant.riserGross}]
 const retainedPaths=source.retained.paths.map(o=>straight(o.id,o.pointsMm,o.radiusWithSupportsMm))
 const cold=trunkTargets.find(t=>t.id==='cold')
 const coldRoute=straight('projected-cold-unchanged', [cold.targetMm,[cold.targetMm[0],profile[2][1],cold.targetMm[2]]],cold.radiusMm)
 const retainedMargins=interiorRoutes.flatMap(r=>[
  ...[...internalObstacles,...groundEmitterBoxes].map(o=>({route:r.id,id:o.id,reserveMm:obstacle(r,o.boxMm)})),
  ...retainedPaths.map(o=>({route:r.id,id:o.id,reserveMm:pair(r,o)})),
  ...extraPlanObstacles.map(o=>({route:r.id,id:o.id,reserveMm:obstacle(r,o.box,2)})),
  {route:r.id,id:coldRoute.id,reserveMm:pair(r,coldRoute)},
  {route:r.id,id:'first-RC-underside',reserveMm:fmt(g.firstRCUnderside-Math.max(...r.pointsMm.map(q=>q[2]))-r.radiusMm-r.sagittaMm)}])
 // Exterior / local thermal sections share an ordered centre endpoint and
 // independently sized bodies. All OTHER branch pair transitions must clear.
 const crossMargins=exteriorRoutes.flatMap(a=>interiorRoutes.filter(b=>b.id!==a.id).map(b=>({a:a.id,b:b.id,reserveMm:pair(a,b)})))
 const routeJoins=s.branches.map((b,i)=>({id:b.id,riserXYMm:b.riser,lowerDatumEndMm:lowerRoutes[i].verticesMm.at(-1),houseDatumStartMm:exteriorRoutes[i].verticesMm[0],
  transitionPointMm:exteriorRoutes[i].verticesMm.at(-1),localStartMm:interiorRoutes[i].verticesMm[0],sameTransition:JSON.stringify(exteriorRoutes[i].verticesMm.at(-1))===JSON.stringify(interiorRoutes[i].verticesMm[0]),
  verticalStemLengthMm:null,gradeAndJointProved:false}))
 const lower={routes:lowerRoutes,pairMargins:lowerPairs,turnObstacles:lowerTurnObstacles,maxStraightLength,requiredDrawDelta:maxStraightLength-s.priorStraightLength,
  minimumPairReserveMm:least(lowerPairs),minimumTurnReserveMm:least(lowerTurnObstacles),datumAbsoluteMm:null,actualElbowsAndSupport:false}
 const exterior={routes:exteriorRoutes,pairMargins:upperPairs,obstacles:exteriorObstacles,minimumPairReserveMm:least(upperPairs),minimumObstacleReserveMm:least(exteriorObstacles),
  independentSupportsProved:false,actualAccess:false,actualThermalTransfer:false}
 // The selected trunk begins to the west, then turns south. The
 // perpendicular north comparison plane lies at the bend, NOT an existing
 // four-port manifold. Explicitly account for the encroachment into the
 // retained pre-elbow reservation; no permission to cut the cover or cold.
 const trunkStart=profile[0], halfBand=trunk.ordinaryBand.map(v=>v/2)
 assert(trunkStart[1]===trunkEnd[1]&&trunkStart[2]===trunkEnd[2]&&trunkStart[0]<trunkEnd[0])
 const preElbowBox=[trunkStart[0],trunkStart[1]-halfBand[0],trunkStart[2]-halfBand[1],trunkEnd[0]-trunkStart[0],...trunk.ordinaryBand]
 const preElbowOverlaps=interiorRoutes.map(r=>({route:r.id,id:'retained-trunk-pre-elbow-full-cover',reserveMm:obstacle(r,preElbowBox)}))
 const actualStartPlane=mat.sectionCentres.map(c=>({id:c.id,pointMm:[trunkStart[0],trunkStart[1]-halfBand[0]+c.xy[0],trunkStart[2]-halfBand[1]+c.xy[1]],actualConnection:false}))
 // A simpler connection into the actual native start approaches from the
 // west at its reported section. Both possible section handednesses put
 // the cold centre approximately on Y5000 in the retained east-west leg.
 // Exact physical ports and orientation are absent; negative controls do
 // not depend on choosing handedness, and forbid an invented tap.
 const coldPart=mat.sectionCentres.find(c=>c.id==='cold')
 const coldOffset=coldPart.xy[0]-halfBand[0],coldZ=trunkStart[2]-halfBand[1]+coldPart.xy[1]
 const coldPresegments=[-1,1].map(sign=>straight('projected-retained-east-west-cold/'+sign,[[trunkStart[0],trunkStart[1]+sign*coldOffset,coldZ],[trunkEnd[0],trunkEnd[1]+sign*coldOffset,coldZ]],coldPart.diameter/2+set))
 const coldPresegmentMargins=interiorRoutes.flatMap(r=>coldPresegments.map(c=>({route:r.id,id:c.id,reserveMm:pair(r,c)})))
 const nativeStartApproaches=actualStartPlane.filter(c=>c.id!=='cold').map(c=>{
   const t=mat.sectionCentres.find(p=>p.id===c.id),r=straight(c.id,[[trunkStart[0]-200,c.pointMm[1],c.pointMm[2]],c.pointMm],t.diameter/2+set)
   return {id:c.id,pointsMm:r.pointsMm,approachWestMm:200,reserveToRetainedRiserMm:obstacle(r,source.retained.plant.riserGross,2)}
 })
 const interior={routes:interiorRoutes,trunkTargets,retainedMargins,crossMargins,pairMargins:innerPairs,
  coldPresegmentMargins,minimumColdPresegmentReserveMm:least(coldPresegmentMargins),nativeStartApproaches,
  nativeStartMinimumRiserReserveMm:Math.min(...nativeStartApproaches.map(a=>a.reserveToRetainedRiserMm)),
  cutover:{projectedTapRejected:true,actualWestFaceApproachRejected:true,coverAlreadyOccupied:true,
   minimumExistingCoverReservationMm:preElbowBox,required:'Actual identified existing takeoffs, cold-preserving local manifold arrangement with accessible paired unions, exact complete elbows/jacket, independently supported demountable enclosure and isolated/capped cutover sequence. Do not cut cover or reroute the house cold branch on this evidence.',adopted:false},
  actualSourceTrunkStartMm:trunkStart,actualStartPlane,projectedPlaneAtElbow:true,preElbowBox,preElbowOverlaps,
  minimumPreElbowCoverReserveMm:least(preElbowOverlaps),actualTakeoffProved:false,
  minimumPairReserveMm:least(innerPairs),minimumRetainedReserveMm:least(retainedMargins),minimumCrossReserveMm:least(crossMargins),
  actualSectionsAtTurnsAndManifold:false,scope:'Projected MAT section at elbow of actual retained north straight requires replacement of its cover/local fitted manifold, not a native open endpoint; neither internal manifold nor replacement of existing hot/fan/condensate approved. Clearance rows exclude unmodelled existing branch geometry.'}
 const allReservationsPositive=[...Object.values(frame.candidate),...frame.rawYReservesMm,...frame.fittedYReservesMm,lower.minimumPairReserveMm,lower.minimumTurnReserveMm,exterior.minimumPairReserveMm,exterior.minimumObstacleReserveMm,interior.minimumPairReserveMm,interior.minimumRetainedReserveMm,interior.minimumCrossReserveMm,interior.minimumPreElbowCoverReserveMm,interior.minimumColdPresegmentReserveMm,...interiorRoutes.map(r=>r.rawSleeveReserveMm)].every(v=>v>0)
 return {schema:'had-wet-terminal-fan/1',units:'mm',settings:s,frame,northPocket,lower,exterior,interior,routeJoins,allReservationsPositive,
  completeRouteProved:false,actual:s.actual,physicalAcceptance:false,siteAcceptance:false}
}
