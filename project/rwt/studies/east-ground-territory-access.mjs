const finite = (array, length) => Array.isArray(array) && array.length === length && array.every(Number.isFinite)
const pair = a => finite(a, 2) && a[0] < a[1]
const positive = n => Number.isFinite(n) && n > 0
const plan = a => finite(a, 4) && a[2] > 0 && a[3] > 0
const rect = ([x, y, w, d]) => [[x, x+w], [y, y+d]]
const span = ([a,b]) => b-a
const contains = (outer, inner, clearance=0) => outer[0]+clearance <= inner[0] && outer[1]-clearance >= inner[1]
const strictlyContains = (outer, inner, clearance=0) => outer[0]+clearance < inner[0] && outer[1]-clearance > inner[1]
const inRect = (outer, inner, clearance=0) => outer.every((axis,i) => contains(axis, inner[i],clearance))
const separates = (a,b,clearance=0) => a.some(([lo,hi],i) => hi+clearance < b[i][0] || lo-clearance > b[i][1])
const midpoint = ([lo,hi]) => (lo+hi)/2
const ends = (...bounds) => bounds.reduce((all, row) => all.flatMap(point => row.map(v=>[...point,v])),[[]])
const bounds = (points,i) => [Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]
const linearAt = (a,b,axis,n) => {
  if (b[axis]===a[axis]) return null
  const t = (n-a[axis])/(b[axis]-a[axis])
  if (t<0 || t>1) return null
  return a.map((v,i)=> v+t*(b[i]-v))
}
const envelope = (eyes, targets, axis, faces) => {
  const crossings = eyes.flatMap(eye => targets.flatMap(target => faces.map(face=>linearAt(eye,target,axis,face))))
  return crossings.includes(null) ? null : [0,1,2].map(i=>bounds(crossings,i))
}
// Conservative convex-hull section of the sight fan in the expanded slab of an
// existing solid. All vertex-pair intersections bound the projected hull; the
// resulting bounding rectangle can reject an uncertain ray but cannot pass one
// because the centre ray happens to miss.
function intersectsFan(eyes, targets, box, tolerance) {
  const vertices = [...eyes,...targets]
  return [0,1,2].every(axis=>{
    const [near,far]=[box[axis]-tolerance,box[axis]+box[axis+3]+tolerance]
    const clipped=vertices.filter(v=>v[axis]>=near&&v[axis]<=far)
    for(let i=0;i<vertices.length;i++) for(const b of vertices.slice(i+1)) {
      for(const face of [near,far]) {
        const point=linearAt(vertices[i],b,axis,face)
        if(point) clipped.push(point)
      }
    }
    return clipped.length>0&&[0,1,2].filter(i=>i!==axis).every(i=>
      bounds(clipped,i)[1]>=box[i]-tolerance&&bounds(clipped,i)[0]<=box[i]+box[i+3]+tolerance)
  })
}
const solidDeck = (p,z0,z1) => [p[0],p[1],z0,p[2],p[3],z1-z0]
const hull = (a,b,extents) => [0,1].map(i=>[Math.min(a[i],b[i])-extents[i]/2,Math.max(a[i],b[i])+extents[i]/2])
const pointRect=(p,half)=>p.slice(0,2).map((v,i)=>[v-half[i],v+half[i]])
const reserve=(outer,inner)=>Math.min(inner[0]-outer[0],outer[1]-inner[1])
const minRectReserve = (outer,inner)=>Math.min(...outer.map((axis,i)=>reserve(axis,inner[i])))

/** Geometry comparison for a downstream warning and two dedicated dry work bays.
 * All levels share occupied FFL Z0; no survey, operator permission, physical
 * equipment/support, or flood qualification is inferred from a geometric result.
 */
export function assessEastGroundTerritoryAccess({
  source, observation, warning, mouths, highStageLimitsExclusiveZMm,
  lowTerminalBedZMm = null, highTerminalBedZMm = null, had = null, localTerritories = null,
}) {
  const fail=[], holds=[]
  const add=(cond,code)=>{if(cond) fail.push(code)}
  const hold=(cond,code)=>{if(cond) holds.push(code)}
  const {guardOpening:g,coverOpening:c,witness:w,stair:s,workDeck:d,handling:h,bays,survey}=source??{}
  if(source?.schema!=='rwt-east-ground-territory-access/1'||!g||!c||!w||!s||!d||!h||!bays||!survey||
      ![g.thicknessMm,c.thicknessMm,w.targetWidthMm,s.riserMm,s.goingMm,s.minimumLandingLengthMm,d.thicknessMm,d.minimumBypassWidthMm,d.guardHeightMm,
        h.coverParkIntrusionMm,h.guardFrameIntrusionMm,h.debrisLiftBottomAboveDeckMm,h.minimumMovingClearanceMm,h.maximumToolReachFromShoulderMm,h.shoulderHeightMm,h.maximumHandReachMm].every(positive)||
      ![g.yRangeMm,g.zRangeMm,c.xRangeMm,c.yRangeMm,w.markZRangeMm,s.yRangeMm,d.clearBypassXRangeMm].every(pair)||
      !Number.isInteger(s.riserCount)||s.riserCount<2||!plan(d.planMm)||!Array.isArray(d.endBearingYRangesMm)||!d.endBearingYRangesMm.every(pair)||
      !Number.isFinite(w.settingToleranceMm)||w.settingToleranceMm<0||
      ![g.clearProtectedSightPanel,c.clearProtectedSightPanel,h.guardBeforeOpen,h.coverCaptured,h.debrisCaptured,d.independentlySupported,d.receivesNoRouteWater,d.notPavilionPedestrianRoute].every(v=>typeof v==='boolean')||
      ![source.normalWitnessStageUpperZMm,source.connectedFloodStageZMm,source.floodAllowanceMm,lowTerminalBedZMm,highTerminalBedZMm].every(v=>v===null||Number.isFinite(v))||
      (source.floodAllowanceMm!==null&&source.floodAllowanceMm<0)||
      ['high','low'].some(id=>!bays[id]||!plan(bays[id].hatchPlanMm)||!plan(bays[id].restPlanMm)||!finite(bays[id].stanceXYMm,2)||
        !finite(bays[id].restCentreXYMm,2)||!finite(bays[id].debrisEnvelopeMm,3)||bays[id].debrisEnvelopeMm.some(v=>v<=0))) {
    throw new TypeError('Expected finite downstream access comparison source and explicit nullable comparison levels')
  }
  if(mouths===null||highStageLimitsExclusiveZMm===null) return {
    status:'withheld',failures:[],holds:['ACCESS_COMPARISON_MOUTHS_OR_STAGE_UNBOUND'],sight:null,witness:null,dry:null,clearing:null,pavilion:null,geometry:null,
    warningBeforeHarm:'withheld',dryEscape:'withheld',
  }
  if(!mouths||['high','low'].some(id=>!Number.isFinite(mouths[id]?.xMm)||!pair(mouths[id]?.yRangeMm))||!pair(highStageLimitsExclusiveZMm)||
    !observation||!warning||!plan(observation.landingPlan)||!plan(warning.chamber?.planMm)||!Number.isFinite(warning.chamber?.rimZMm)||
    !finite(observation.observer?.feet,3)||![observation.observer.bodyRadius,observation.observer.eyeHeight].every(positive)||
    ![observation.observer.eyePlanTolerance,observation.observer.eyeHeightTolerance,observation.tolerance].every(v=>Number.isFinite(v)&&v>=0)) {
    throw new TypeError('Expected bound observation, chamber, mouth bands and strictly ordered hydraulic stage limits')
  }
  const t=observation.tolerance
  const eye=observation.observer
  const eyes=ends([eye.feet[0]-eye.eyePlanTolerance,eye.feet[0]+eye.eyePlanTolerance],
    [eye.feet[1]-eye.eyePlanTolerance,eye.feet[1]+eye.eyePlanTolerance],
    [eye.feet[2]+eye.eyeHeight-eye.eyeHeightTolerance,eye.feet[2]+eye.eyeHeight+eye.eyeHeightTolerance])
  const [cx,cy,cw,cd]=warning.chamber.planMm
  const targetX=cx+cw/2, targetY=midpoint(mouths.high.yRangeMm)
  const mark=[w.markZRangeMm[0]-w.settingToleranceMm,w.markZRangeMm[1]+w.settingToleranceMm]
  const targetYRange=[targetY-w.targetWidthMm/2,targetY+w.targetWidthMm/2]
  const targetZRange=[Math.min(mark[0],highStageLimitsExclusiveZMm[0]),Math.max(mark[1],highStageLimitsExclusiveZMm[1])]
  const targets=ends([targetX],targetYRange,targetZRange)
  add(!strictlyContains([cy,cy+cd],targetYRange)||!strictlyContains(mouths.high.yRangeMm,targetYRange),'TARGET_OUTSIDE_HIGH_CHAMBER')
  const rim=warning.chamber.rimZMm
  const returnX=observation.landingPlan[0]+observation.landingPlan[2]
  const guardFaces=[returnX-g.thicknessMm/2-t,returnX+g.thicknessMm/2+t]
  const coverFaces=[rim+t,rim-c.thicknessMm-t]
  const guardFan=envelope(eyes,targets,0,guardFaces)
  const coverFan=envelope(eyes,targets,2,coverFaces)
  const guardReserveMm=guardFan?Math.min(reserve(g.yRangeMm,guardFan[1]),reserve(g.zRangeMm,guardFan[2]))-t:null
  const coverReserveMm=coverFan?Math.min(reserve(c.xRangeMm,coverFan[0]),reserve(c.yRangeMm,coverFan[1]))-t:null
  add(guardReserveMm===null||guardReserveMm<=0||!g.clearProtectedSightPanel,'GUARD_SIGHT_OCCLUDED')
  add(coverReserveMm===null||coverReserveMm<=0||!c.clearProtectedSightPanel,'COVER_SIGHT_OCCLUDED')

  const startZ=observation.landingTopZ
  if(!Number.isFinite(startZ)||!Number.isFinite(observation.landingBottomZ)||observation.landingBottomZ>=startZ) throw new TypeError('Invalid current landing elevation')
  const deckTop=startZ-s.riserCount*s.riserMm
  const deckBottom=deckTop-d.thicknessMm
  const stairEnd=returnX+(s.riserCount-1)*s.goingMm
  const deckRect=rect(d.planMm), upperLandingRect=rect(observation.landingPlan)
  const lowerLandingPlan=[stairEnd,s.yRangeMm[0],s.minimumLandingLengthMm,span(s.yRangeMm)]
  const bypassPlan=[d.clearBypassXRangeMm[0],d.planMm[1],span(d.clearBypassXRangeMm),d.planMm[3]]
  const bypassRect=rect(bypassPlan)
  const radius=eye.bodyRadius+t
  add(!contains(upperLandingRect[1],s.yRangeMm)||span(s.yRangeMm)<2*radius,'STAIR_APPROACH_DISCONNECTED')
  add(!inRect(deckRect,rect(lowerLandingPlan)),'LOWER_LANDING_UNSUPPORTED')
  add(!inRect(deckRect,bypassRect)||span(d.clearBypassXRangeMm)<Math.max(d.minimumBypassWidthMm,2*radius),'DRY_BYPASS_TOO_NARROW')
  // Lower landing and bypass must have continuous deck joining them with the
  // source-owned stair strip. A separate floor at the right height is not enough.
  add(!contains(deckRect[1],s.yRangeMm)||bypassRect[0][0]<stairEnd,'DRY_BYPASS_DISCONNECTED')
  const dryReserveMm=source.connectedFloodStageZMm===null||source.floodAllowanceMm===null?null:
    deckTop-source.connectedFloodStageZMm-source.floodAllowanceMm
  add((dryReserveMm!==null&&dryReserveMm<=0)||(source.connectedFloodStageZMm!==null&&source.connectedFloodStageZMm>=deckTop),'DRY_RETREAT_FLOODED')
  hold(dryReserveMm===null,'DRY_COMPARISON_LEVEL_UNBOUND')
  const wetHeadroomMm=deckBottom-highStageLimitsExclusiveZMm[1]
  add(wetHeadroomMm<=t,'WORK_DECK_OBSTRUCTS_HIGH_STAGE')

  // Existing south guard, landing and declared wall/support solids still count.
  const oldGuard=observation.guard
  if(!oldGuard||![oldGuard.extentX,oldGuard.toeZ,oldGuard.topRailZ,oldGuard.barZ].every(pair)||
      ![oldGuard.planeY,oldGuard.thickness,oldGuard.barWidth].every(Number.isFinite)||
      !Array.isArray(oldGuard.barCentresX)||!oldGuard.barCentresX.every(Number.isFinite)||
      !Array.isArray(observation.landingStructureReservations)||!Array.isArray(observation.channelWallReservations)) throw new TypeError('Missing existing observation solids')
  const guardBox=(x,z)=>[x[0],oldGuard.planeY-oldGuard.thickness/2,z[0],span(x),oldGuard.thickness,span(z)]
  const solids=[
    ['landing',solidDeck(observation.landingPlan,observation.landingBottomZ,startZ)],
    ['staff-work-deck',solidDeck(d.planMm,deckBottom,deckTop)],
    ['south-guard-toe',guardBox(oldGuard.extentX,oldGuard.toeZ)],
    ['south-guard-rail',guardBox(oldGuard.extentX,oldGuard.topRailZ)],
    ...oldGuard.barCentresX.map(x=>['south-guard-bar-'+x,guardBox([x-oldGuard.barWidth/2,x+oldGuard.barWidth/2],oldGuard.barZ)]),
    ...observation.landingStructureReservations,...observation.channelWallReservations,
  ]
  if(solids.some(([id,box])=>!id||!finite(box,6)||box.slice(3).some(v=>v<=0))) throw new TypeError('Invalid occupied observation solids')
  const occludingSolidIds=solids.filter(([,box])=>intersectsFan(eyes,targets,box,t)).map(([id])=>id)
  add(occludingSolidIds.length>0,'EXISTING_SOLID_OCCLUDES_WITNESS')

  const normalReserveMm=source.normalWitnessStageUpperZMm===null?null:mark[0]-source.normalWitnessStageUpperZMm
  const faultReserveMm=highStageLimitsExclusiveZMm[0]-mark[1]
  add(normalReserveMm!==null&&normalReserveMm<=0,'NORMAL_WITNESS_WETTING')
  add(faultReserveMm<=0,'FAULT_WITNESS_NOT_WET_AT_LOWER_STAGE')
  hold(normalReserveMm===null,'NORMAL_WITNESS_COMPARISON_UNBOUND')
  // Frame and mark must sit within the water depth, not beneath the local bed.
  // Derive the straight-floor 1:90 comparison from its current controls.
  const [highStartX,highStartZ]=warning.highProfileXZMm.at(-1)
  const highBed=highTerminalBedZMm??(highStartZ-warning.extendedReach.lengthMm/warning.extendedReach.fallDenominator)
  const terminalX=mouths.high.xMm
  const localBed=highStartZ+(highBed-highStartZ)*(targetX-highStartX)/(terminalX-highStartX)
  add(!(terminalX>targetX&&targetX>highStartX)||mark[0]<=localBed+t,'WITNESS_MARK_BELOW_ADVERSE_BED')

  add(!h.guardBeforeOpen||!h.coverCaptured||!h.debrisCaptured,'UNCONTROLLED_OPENING_OR_CAPTURE')
  add(!d.independentlySupported||!d.receivesNoRouteWater||!d.notPavilionPedestrianRoute,'STAFF_DECK_SHARED_WITH_WET_OR_PAVILION_ROUTE')
  const guardTop=deckTop+d.guardHeightMm
  const liftBottom=deckTop+h.debrisLiftBottomAboveDeckMm
  add(liftBottom-guardTop<=h.minimumMovingClearanceMm,'DEBRIS_CANNOT_CLEAR_GUARD')
  const geometryBays={}, assessments={}
  for(const id of ['high','low']) {
    const b=bays[id], mouth=mouths[id], mouthXY=[mouth.xMm,midpoint(mouth.yRangeMm)]
    const hatch=rect(b.hatchPlanMm), rest=rect(b.restPlanMm)
    const body=pointRect(b.stanceXYMm,[radius,radius])
    const parkedCover=[[hatch[0][0]+h.guardFrameIntrusionMm,hatch[0][0]+h.guardFrameIntrusionMm+h.coverParkIntrusionMm],
      [hatch[1][0]+h.guardFrameIntrusionMm,hatch[1][1]-h.guardFrameIntrusionMm]]
    const clearHatch=[[parkedCover[0][1]+t,hatch[0][1]-h.guardFrameIntrusionMm-t],
      [hatch[1][0]+h.guardFrameIntrusionMm+t,hatch[1][1]-h.guardFrameIntrusionMm-t]]
    // Conservative 0–90 degree cover rotation volume before parked restraint.
    const coverSweepPlan=[[parkedCover[0][0],hatch[0][1]-h.guardFrameIntrusionMm],parkedCover[1]]
    const coverSweepHeightMm=span(coverSweepPlan[0])+h.coverParkIntrusionMm
    const coverSweepBoxMm=[coverSweepPlan[0][0],coverSweepPlan[1][0],deckTop,
      span(coverSweepPlan[0]),span(coverSweepPlan[1]),coverSweepHeightMm]
    add(!coverSweepPlan.every(pair)||!separates(coverSweepPlan,body,t)||!separates(coverSweepPlan,bypassRect,t)||
      !separates(coverSweepPlan,rest,t),'COVER_ROTATION_OBSTRUCTED_'+id.toUpperCase())
    const extraction=pointRect(mouthXY,b.debrisEnvelopeMm.slice(0,2).map(v=>v/2))
    const restPackage=pointRect(b.restCentreXYMm,b.debrisEnvelopeMm.slice(0,2).map(v=>v/2))
    const workPath=hull([midpoint(bypassRect[0]),b.stanceXYMm[1]],b.stanceXYMm,[2*radius,2*radius])
    const across=[mouthXY[0],b.restCentreXYMm[1]]
    const transferPaths=[hull(mouthXY,across,b.debrisEnvelopeMm),hull(across,b.restCentreXYMm,b.debrisEnvelopeMm)]
    add(!inRect(deckRect,hatch)||!inRect(deckRect,rest)||!inRect(deckRect,body)||!inRect(deckRect,workPath),'WORK_BAY_UNSUPPORTED_'+id.toUpperCase())
    add(!pair(clearHatch[0])||!pair(clearHatch[1])||!inRect(clearHatch,extraction,h.minimumMovingClearanceMm)||
      !strictlyContains(hatch[1],mouth.yRangeMm,t)||mouth.xMm<=hatch[0][0]||mouth.xMm>=hatch[0][1],'HATCH_EXTRACTION_OBSTRUCTED_'+id.toUpperCase())
    add(!separates(body,hatch,t)||!separates(workPath,hatch,t)||!separates(body,rest,t)||!separates(workPath,rest,t),'OPERATOR_OR_APPROACH_BLOCKED_'+id.toUpperCase())
    add([hatch,rest,body,...transferPaths].some(r=>!separates(r,bypassRect,t)),'DRY_BYPASS_BLOCKED_'+id.toUpperCase())
    add(!inRect(rest,restPackage,h.minimumMovingClearanceMm)||transferPaths.some(r=>!inRect(deckRect,r)||!separates(r,body,h.minimumMovingClearanceMm)),'DEBRIS_TRANSFER_OR_REST_OBSTRUCTED_'+id.toUpperCase())
    const handReachMm=Math.hypot(...mouthXY.map((v,i)=>v-b.stanceXYMm[i]))
    const terminalBed=id==='high'?highBed:lowTerminalBedZMm
    const toolReachMm=terminalBed===null?null:Math.hypot(handReachMm,deckTop+h.shoulderHeightMm-terminalBed)
    add(handReachMm>h.maximumHandReachMm||(toolReachMm!==null&&toolReachMm>h.maximumToolReachFromShoulderMm),'CLEARING_REACH_EXCEEDED_'+id.toUpperCase())
    hold(toolReachMm===null,'CLEARING_TERMINAL_BED_UNBOUND_'+id.toUpperCase())
    const debrisLiftPathXYZMm=[
      [...mouthXY,terminalBed], [...mouthXY,liftBottom],
      [...across,liftBottom],[...b.restCentreXYMm,liftBottom],[...b.restCentreXYMm,deckTop],
    ]
    geometryBays[id]={hatchPlanMm:b.hatchPlanMm,stanceXYZMm:[...b.stanceXYMm,deckTop],restPlanMm:b.restPlanMm,
      coverParkedPlanMm:[parkedCover[0][0],parkedCover[1][0],span(parkedCover[0]),span(parkedCover[1])],
      debrisLiftPathXYZMm,debrisEnvelopeMm:b.debrisEnvelopeMm,coverSweepBoxMm}
    assessments[id]={clearHatchMm:clearHatch,extractionClearMm:minRectReserve(clearHatch,extraction),
      restClearMm:minRectReserve(rest,restPackage),handReachMm,toolReachMm,
      workPathBoundsMm:workPath,transferPathBoundsMm:transferPaths,guardClearMm:liftBottom-guardTop,
      coverSweepBoxMm,coverHandling:'captured-west-hinge-before-debris-lift',debrisHandling:'capture-lift-translate-lower-to-dry-rest'}
  }
  for(const id of ['high','low']) for(const other of ['high','low'].filter(v=>v!==id)) {
    const otherBay=bays[other], otherBody=pointRect(otherBay.stanceXYMm,[radius,radius])
    const r=[rect(otherBay.hatchPlanMm),rect(otherBay.restPlanMm),otherBody]
    const path=assessments[id].transferPathBoundsMm
    add(path.some(p=>r.some(v=>!separates(p,v,h.minimumMovingClearanceMm))),'CROSS_BAY_TRANSFER_OBSTRUCTION_'+id.toUpperCase())
  }
  add(d.endBearingYRangesMm.some(r=>!contains(deckRect[1],r)||['high','low'].some(id=>!separates([r],[mouths[id].yRangeMm],t))),'BEARING_ENCROACHES_WET_MOUTH')

  let localLinerSeparationMm=null,localLinerCrestHeadroomMm=null
  if(localTerritories!==null) {
    for(const id of ['high','low']) {
      const liner=localTerritories[id]
      if(!Array.isArray(liner?.outerPlanXYMm)||!liner.outerPlanXYMm.every(p=>finite(p,2))||!liner.outerPlanXYMm.length||
          !Array.isArray(liner.wallCrestProfileXZMm)||!liner.wallCrestProfileXZMm.every(p=>finite(p,2))||!liner.wallCrestProfileXZMm.length)
        throw new TypeError('Expected finite local liner geometry')
      const linerY=bounds(liner.outerPlanXYMm,1)
      const gap=Math.min(...d.endBearingYRangesMm.map(r=>Math.max(linerY[0]-r[1],r[0]-linerY[1])))
      const vertical=deckBottom-Math.max(...liner.wallCrestProfileXZMm.map(p=>p[1]))
      localLinerSeparationMm=localLinerSeparationMm===null?gap:Math.min(localLinerSeparationMm,gap)
      localLinerCrestHeadroomMm=localLinerCrestHeadroomMm===null?vertical:Math.min(localLinerCrestHeadroomMm,vertical)
      add(gap<=t,'DECK_BEARING_ENCROACHES_LOCAL_LINER_'+id.toUpperCase())
      add(vertical<=t,'DECK_UNDERSIDE_OBSTRUCTS_LOCAL_LINER_'+id.toUpperCase())
    }
  } else holds.push('LOCAL_LINER_SUPPORT_INTERFACE_UNBOUND')
  const plant=had?.model?.openings?.GROUND?.find(o=>o.id==='plant-replacement'&&o.wall==='outer-east')
  const pavilionNorth=plant&&Number.isFinite(plant.centre)&&positive(plant.width)?plant.centre+plant.width/2:null
  const pavilionSeparationMm=pavilionNorth===null?null:d.planMm[1]-pavilionNorth
  add(pavilionSeparationMm!==null&&pavilionSeparationMm<=t,'STAFF_DECK_OVERLAPS_PAVILION_INTERFACE_Y_RESERVATION')
  const siteFields=['normalWitnessWettingUpperZMm','firstConnectedHarmOpening','connectedFloodStageUpperZMm','applicableFloodAllowanceMm',
    'onwardDryGrade','pavilionPedestrianRoutePlanMm','supportAndReceivingCorridorJunction','equipmentAndMaximumRetainedObstruction']
  for(const key of siteFields) {
    if(!Object.hasOwn(survey,key)) throw new TypeError('Explicit survey hold required: '+key)
    holds.push(survey[key]===null?'SURVEY_'+key+'_UNBOUND':'SURVEY_'+key+'_REQUIRES_PHYSICAL_REVIEW')
  }
  hold(pavilionNorth===null,'PAVILION_INTERFACE_UNBOUND')
  if(![survey.normalWitnessWettingUpperZMm,survey.connectedFloodStageUpperZMm,survey.applicableFloodAllowanceMm].every(v=>v===null||Number.isFinite(v))||
      (survey.applicableFloodAllowanceMm!==null&&survey.applicableFloodAllowanceMm<0)) throw new TypeError('Invalid surveyed comparison levels')
  const surveyNormalReserveMm=survey.normalWitnessWettingUpperZMm===null?null:mark[0]-survey.normalWitnessWettingUpperZMm
  const surveyFloodReserveMm=survey.connectedFloodStageUpperZMm===null||survey.applicableFloodAllowanceMm===null?null:
    deckTop-survey.connectedFloodStageUpperZMm-survey.applicableFloodAllowanceMm
  add(surveyNormalReserveMm!==null&&surveyNormalReserveMm<=0,'SURVEY_NORMAL_WITNESS_WETTING')
  add((surveyFloodReserveMm!==null&&surveyFloodReserveMm<=0)||(survey.connectedFloodStageUpperZMm!==null&&survey.connectedFloodStageUpperZMm>=deckTop),'SURVEY_DRY_RETREAT_FLOODED')
  // A sill elevation in a different hydraulic volume is not an equivalent
  // witness stage. Require the explicit connection map result to compare it.
  let surveyFirstHarmReserveMm=null
  const opening=survey.firstConnectedHarmOpening
  if(opening!==null) {
    if(typeof opening.id!=='string'||!opening.id||!Number.isFinite(opening.thresholdZMm)||
      !Number.isFinite(opening.equivalentWitnessStageAtFirstHarmZMm)||!Number.isFinite(opening.additionalAllowanceMm)||
      opening.additionalAllowanceMm<0||typeof opening.hydraulicPathId!=='string'||!opening.hydraulicPathId)
      throw new TypeError('First harm requires a located threshold and equivalent witness stage on a declared hydraulic path')
    surveyFirstHarmReserveMm=opening.equivalentWitnessStageAtFirstHarmZMm-opening.additionalAllowanceMm-mark[1]
    add(surveyFirstHarmReserveMm<=0,'SURVEY_FIRST_HARM_BEFORE_OR_AT_SIGNAL')
  }
  const onward=survey.onwardDryGrade
  let surveyOnwardReserveMm=null
  if(onward!==null) {
    if(![onward.minimumWalkingSurfaceZMm,onward.connectedFloodStageUpperZMm,onward.applicableFloodAllowanceMm].every(Number.isFinite)||
      onward.applicableFloodAllowanceMm<0||typeof onward.continuousToDryGround!=='boolean') throw new TypeError('Expected surveyed onward dry-route bounds')
    surveyOnwardReserveMm=onward.minimumWalkingSurfaceZMm-onward.connectedFloodStageUpperZMm-onward.applicableFloodAllowanceMm
    add(surveyOnwardReserveMm<=0||!onward.continuousToDryGround,'SURVEY_ONWARD_DRY_ROUTE_FAILED')
  }
  if(survey.pavilionPedestrianRoutePlanMm!==null) {
    if(!plan(survey.pavilionPedestrianRoutePlanMm)) throw new TypeError('Expected a finite pavilion route comparison plan or null')
    add(!separates(deckRect,rect(survey.pavilionPedestrianRoutePlanMm),t),'SURVEY_STAFF_DECK_OVERLAPS_PAVILION_ROUTE')
  }
  const geometry={
    eyeBoxXYZMm:eyes,targetBoxMm:[targetX,targetYRange[0],targetZRange[0],0,span(targetYRange),span(targetZRange)],
    guardPlaneXMm:returnX,guardOpening:g,coverOpening:c,
    deckPlanMm:d.planMm,deckTopZMm:deckTop,deckBottomZMm:deckBottom,
    lowerLandingPlanMm:lowerLandingPlan,stairPlanMm:[returnX,s.yRangeMm[0],stairEnd-returnX,span(s.yRangeMm)],
    stairStartZMm:startZ,stairRisesMm:s.riserMm,stairRiserCount:s.riserCount,stairGoingMm:s.goingMm,
    bypassPlanMm:bypassPlan,bays:geometryBays,pavilionHouseInterfaceNorthYMm:pavilionNorth,
  }
  return {
    status:fail.length?'rejected':dryReserveMm===null||normalReserveMm===null||lowTerminalBedZMm===null?'withheld':'within-declared-comparison',
    failures:fail,holds,geometry,
    sight:{status:fail.some(code=>code.includes('OCCLUDE'))?'occluded':'declared-geometric-fan-clear',
      guardFanYZMm:guardFan?[guardFan[1],guardFan[2]]:null,coverFanXYMm:coverFan?[coverFan[0],coverFan[1]]:null,
      guardReserveMm,coverReserveMm,occludingSolidIds},
    witness:{normalReserveMm,faultReserveMm,localBedZMm:localBed,adverseMarkRangeZMm:mark,
      scope:'Conditional indication of a called high route; does not expose a latent dry blockage or prove warning before first harm.'},
    dry:{reserveMm:dryReserveMm,minimumStandingZMm:deckTop,floodStageZMm:source.connectedFloodStageZMm,allowanceMm:source.floodAllowanceMm,
      deckHighStageUndersideReserveMm:wetHeadroomMm,bypassWidthMm:span(d.clearBypassXRangeMm),
      localLinerSeparationMm,localLinerCrestHeadroomMm},
    surveyEnvelope:{
      normalWitnessStageUpperExclusiveZMm:mark[0],
      floodStageUpperExclusiveZMm:survey.applicableFloodAllowanceMm===null?null:deckTop-survey.applicableFloodAllowanceMm,
      firstHarmEquivalentWitnessStageLowerExclusiveZMm:opening===null?null:mark[1]+opening.additionalAllowanceMm,
      inequalities:['Hnormal < adverse mark bottom','Hconnected flood + allowance < minimum dry walking level',
        'equivalent witness stage at first connected harm > adverse mark top + allowance','onward walking minimum > connected flood + allowance'],
      reserves:{normalWitnessMm:surveyNormalReserveMm,dryFloodMm:surveyFloodReserveMm,firstHarmMm:surveyFirstHarmReserveMm,onwardDryMm:surveyOnwardReserveMm},
      physicalReviewRequired:true
    },
    clearing:assessments,
    pavilion:{northInterfaceYMm:pavilionNorth,staffDeckSouthYMm:d.planMm[1],interfaceBandSeparationMm:pavilionSeparationMm,
      externalPedestrianRoute:'withheld-unbound-not-a-drainage-carrier'},
    warningBeforeHarm:'withheld',dryEscape:'withheld',
  }
}
