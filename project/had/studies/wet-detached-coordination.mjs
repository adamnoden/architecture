const end=(v,i)=>v[i]+v[i+2]
const area=(a,b)=>Math.max(0,Math.min(end(a,0),end(b,0))-Math.max(a[0],b[0]))*Math.max(0,Math.min(end(a,1),end(b,1))-Math.max(a[1],b[1]))
export function compareDetachedCoordination(bound){
 const {geometry:g}=bound,live=bound.previous.previous.live.bound.geometry,model=bound.previous.previous.live.source.selectedHouse.model
 const ramp=model.gardenFailureBypass.frontApproach,body=live.pavilionBody,work=live.pavilionWorking
 const wetCell=g.wetCell,wetBay=g.retainedWetBay,walk=g.retainedWalkway
 const southCanopy=walk.outerBands[1],eastCanopy=walk.outerBands[2],receiverDepth=g.wetReceiving[1]
 const ySouthShift=end(wetCell,1)-work[1],southGap=wetCell[1]-end(southCanopy,1)
 const minimumForReceiving=ySouthShift+receiverDepth
 const westGap=wetCell[0]-end(wetBay,0),eastGap=eastCanopy[0]-end(wetCell,0)
 const clearWidth=eastCanopy[0]-end(wetBay,0),rawSurplus=clearWidth-wetCell[2]
 const wet={
  cell:wetCell,bay:wetBay,pavilionBody:body,pavilionWorking:work,southCanopy,eastCanopy,
  workingOverlapMm2:area(wetCell,work),
  westGapMm:westGap,southGapMm:southGap,eastGapMm:eastGap,
  rawCombinedTransverseGapMm:rawSurplus,rawDeficitFor700AlongsideMm:g.wetEscape-rawSurplus,
  minimumSouthShiftForWorkingClearMm:ySouthShift,
  southCanopyOverlapAtWorkingClearMm:ySouthShift-southGap,
  minimumSouthShiftForNorthReceivingBelowWorkingMm:minimumForReceiving,
  southCanopyOverlapAtNorthReceivingClearMm:minimumForReceiving-southGap,
  scope:'Raw lower bounds only; no further shift adopted, body, structure, posts, fittings, movement, grade and site may require more.'
 }
 const station=g.dryStation,host=g.dryHost
 const cuts=[...ramp.ramps.map((r,i)=>({id:'flight-'+(i+1),...r})),...ramp.landings.map((r,i)=>({id:'landing-'+(i+1),...r}))]
 const impacts=cuts.map(c=>({id:c.id,plan:c.plan,from:c.from??null,to:c.to??null,z:c.z??null,stationOverlapMm2:area(station,c.plan),hostOverlapMm2:area(host,c.plan)}))
 const stationFlightArea=impacts.filter(c=>c.id.startsWith('flight')).reduce((s,c)=>s+c.stationOverlapMm2,0),hostFlightArea=impacts.filter(c=>c.id.startsWith('flight')).reduce((s,c)=>s+c.hostOverlapMm2,0)
 const stationYAxisIntersectsFlight=ramp.ramps.filter(c=>g.dryAxis[0]>=c.plan[0]&&g.dryAxis[0]<=end(c.plan,0)&&Math.min(end(station,1),end(c.plan,1))>Math.max(station[1],c.plan[1])).map(c=>c.plan)
 const dry={station,host,axis:g.dryAxis,foldedRoute:ramp.route,foot:ramp.foot,frontRampFootprint:ramp.footprint,impacts,stationFlightOverlapMm2:stationFlightArea,hostFlightOverlapMm2:hostFlightArea,stationYAxisIntersectsFlight,
  scope:'The source folded bypass is a conditional protected reservation, not established site/height. A detached dry building intersecting it in plan cannot claim the same operation without an authored replacement protective route or a genuinely qualified separate vertical structure. Direct X3210 lies within source flight 3; relocating along that occupied longitudinal band alone cannot solve the cut.'}
 const canopy={centres:walk.centres,completeRoute:ramp.route,canopyHouseEndpoint:walk.centres[0],sourceThreshold:ramp.route[0],actualGradeFoot:ramp.foot,
  canopyStopsBeforeThresholdMm:Math.abs(walk.centres[0][1]-ramp.route[0][1]),
  dryStationBlocksProtectedRamp:stationFlightArea>0,dryHostBlocksProtectedRamp:hostFlightArea>0,
  noAssumedUnderpass:true,sourceSiteAccepted:model.gardenFailureBypass.checks.siteAccepted,actualContinuousProtectedJoint:null}
 return {wet,dry,canopy,physicalAcceptance:false,siteAcceptance:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false}
}
