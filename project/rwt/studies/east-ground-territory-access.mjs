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

// Exact axis-aligned union coverage. A body/path may cross a seated deck seam;
// containment in just one rectangle would incorrectly reject the joined route.
function coversRect(outerRects, target) {
  const cuts=target.map(([lo,hi],axis)=>[...new Set([lo,hi,...outerRects.flatMap(r=>r[axis]).filter(v=>v>lo&&v<hi)])].sort((a,b)=>a-b))
  return cuts[0].slice(1).every((x,i)=>cuts[1].slice(1).every((y,j)=>{
    const centre=[midpoint([cuts[0][i],x]),midpoint([cuts[1][j],y])]
    return outerRects.some(r=>r.every((pair,k)=>pair[0]<=centre[k]&&pair[1]>=centre[k]))
  }))
}
function profileMaximum(profile, interval, minimum=false) {
  if(!Array.isArray(profile)||profile.length<2||profile.some(p=>!finite(p,2))||!contains([profile[0][0],profile.at(-1)[0]],interval)) return null
  const values=profile.filter(p=>p[0]>=interval[0]&&p[0]<=interval[1]).map(p=>p[1])
  for(let i=1;i<profile.length;i++) for(const x of interval) {
    const point=linearAt(profile[i-1],profile[i],0,x)
    if(point) values.push(point[1])
  }
  return values.length?(minimum?Math.min(...values):Math.max(...values)):null
}
const planOfRect = r => [r[0][0],r[1][0],span(r[0]),span(r[1])]
const expandRect = (r,a) => r.map(([lo,hi])=>[lo-a,hi+a])
const rectangleOverlap = (a,b) => a.every(([lo,hi],i)=>Math.min(hi,b[i][1])>Math.max(lo,b[i][0]))

function assessExtendedClearing({source,observation,warning,lowBreak,lowProfileXZMm,localTerritories,receivingSurvey,
  deckRect,deckTop,deckBottom,bypassRect,returnX,upperLandingRect,radius,eyes,targets,add,hold,occludingSolidIds,failures}) {
  const firstFailure=failures.length
  const q=source.extendedClearing,{stair:s,workDeck:d,handling:h,survey}=source
  if(!q||!q.captureAndGuide||!q.break||!q.terminals||!survey.extendedClearing||
    ![q.minimumTransitClearanceMm,q.minimumServicePassageWidthMm,q.gateClearWidthMm].every(positive)||
    !Number.isFinite(q.historicalStaffDeckTopZMm)||!Number.isFinite(q.captureAndGuide.trialStationaryIntrusionMm)||q.captureAndGuide.trialStationaryIntrusionMm<0||
    !['captureBeforeLift','continuousPositiveCapture','independentSupport','lockCoverBeforeLift','remoteActuationOutsideLoadSweep'].every(k=>typeof q.captureAndGuide[k]==='boolean'))
    throw new TypeError('Missing finite extended clearing and guide comparison source')
  const t=observation.tolerance,m=q.minimumTransitClearanceMm+t
  const upper=q.break,pods=q.terminals
  for(const p of [upper,pods.high,pods.low]){
    if(!p||![p.platformPlanMm,p.hatchPlanMm,p.restPlanMm].every(plan)||!finite(p.stanceXYMm,2)||!finite(p.restCentreXYMm,2)||
      !Number.isFinite(p.accessCentreYMm)||!finite(p.debrisEnvelopeMm,3)||!p.debrisEnvelopeMm.every(positive)) throw new TypeError('Missing finite clearing station geometry')
  }
  if(!plan(upper.causewayPlanMm)||!plan(upper.eastBeamPlanMm)||!Array.isArray(upper.eastPostPlansMm)||!upper.eastPostPlansMm.length||
    !upper.eastPostPlansMm.every(plan)||!positive(upper.deckThicknessMm)||!positive(upper.beamDepthMm)||typeof upper.retainedWestSeatId!=='string'||
    typeof upper.gateRetainedClearProtectedSightPanel!=='boolean') throw new TypeError('Expected seated upper service spur')
  for(const p of [pods.high,pods.low]) if(!Array.isArray(p.endBeamPlansMm)||p.endBeamPlansMm.length!==2||!p.endBeamPlansMm.every(plan)||
    !Array.isArray(p.postPlansMm)||p.postPlansMm.length<4||!p.postPlansMm.every(plan)||!positive(p.endBeamDepthBelowDeckMm)) throw new TypeError('Expected terminal pod support reservations')
  if(!lowBreak||!localTerritories||!Array.isArray(lowProfileXZMm)) {
    hold(true,'EXTENDED_CLEARING_NATIVE_BREAK_OR_TERMINALS_UNBOUND')
    return {status:'withheld',stations:null,physicalAdmission:'withheld'}
  }
  if(!plan(lowBreak.upstreamPlanMm)||!plan(lowBreak.catchPlanMm)||![lowBreak.dropXMm,lowBreak.crestZMm,lowBreak.receivingBedZMm,lowBreak.rimZMm].every(Number.isFinite))
    throw new TypeError('Expected actual finite low break from territory compiler')
  const startZ=observation.landingTopZ
  const upperBottom=startZ-upper.deckThicknessMm
  const causewayRect=rect(upper.causewayPlanMm),upperRect=rect(upper.platformPlanMm)
  const stairRect=rect([returnX,s.yRangeMm[0],(s.riserCount-1)*s.goingMm,span(s.yRangeMm)])
  const gateBand=causewayRect[1]
  add(causewayRect[0][0]!==returnX||causewayRect[0][1]!==upperRect[0][0]||
    !contains(upperLandingRect[1],gateBand)||!contains(upperRect[1],gateBand)||
    span(gateBand)-40<q.minimumServicePassageWidthMm||q.gateClearWidthMm>span(gateBand)-40||q.gateClearWidthMm<2*radius+2*q.minimumTransitClearanceMm||
    !upper.gateRetainedClearProtectedSightPanel||!separates([gateBand],[source.guardOpening.yRangeMm],t),'BREAK_SERVICE_SPUR_GATE_OR_SIGHT_BLOCKED')
  add([causewayRect,upperRect].some(r=>!separates(r,stairRect,t)||rectangleOverlap(r,deckRect)||r[0][1]>deckRect[0][0]),'BREAK_SPUR_INTERFERES_WITH_STAFF_STAIR_OR_DECK')
  add(Object.entries(q.captureAndGuide).some(([key,v])=>key!=='trialStationaryIntrusionMm'&&v!==true),'EXTENDED_CLEARING_GUIDE_OR_CAPTURE_UNCONTROLLED')
  const westSeat=observation.landingStructureReservations.find(([id])=>id===upper.retainedWestSeatId)?.[1]
  const westSeatReserve=westSeat?Math.min(causewayRect[0][1],westSeat[0]+westSeat[3])-Math.max(causewayRect[0][0],westSeat[0])-2*t:null
  const eastBeamRect=rect(upper.eastBeamPlanMm),eastSeatReserve=Math.min(upperRect[0][1],eastBeamRect[0][1])-Math.max(upperRect[0][0],eastBeamRect[0][0])-2*t
  add(!westSeat||Math.abs(westSeat[2]+westSeat[5]-upperBottom)>1e-6||westSeatReserve<=0||
    !contains([westSeat?.[1]??0,(westSeat?.[1]??0)+(westSeat?.[4]??0)],causewayRect[1])||
    eastSeatReserve<=0||!contains(eastBeamRect[1],upperRect[1])||
    upper.eastPostPlansMm.some(p=>!inRect(eastBeamRect,rect(p)))||
    Math.min(...upper.eastPostPlansMm.map(p=>p[1]))>upperRect[1][0]||Math.max(...upper.eastPostPlansMm.map(p=>p[1]+p[3]))<upperRect[1][1],
    'BREAK_SPUR_POSITIVE_SEAT_OR_POST_RESERVATION_FAILED')
  const highWet=[rect([warning.highProfileXZMm.at(-1)[0],warning.highLaneYRangeMm[0],
    warning.chamber.planMm[0]-warning.highProfileXZMm.at(-1)[0],span(warning.highLaneYRangeMm)]),rect(warning.chamber.planMm)]
  const firstLowRect=rect(lowBreak.upstreamPlanMm), secondLowRect=rect(warning.ordinaryLanePlanMm)
  add(upper.eastPostPlansMm.some(p=>[...highWet,firstLowRect,secondLowRect].some(wet=>!separates(rect(p),wet,t))),'BREAK_SPUR_POST_ENCROACHES_WET_REACH')
  const upperSolids=[
    ['break-spur-causeway',solidDeck(upper.causewayPlanMm,upperBottom,startZ)],
    ['break-spur-working-deck',solidDeck(upper.platformPlanMm,upperBottom,startZ)],
    ['break-spur-east-bearing',solidDeck(upper.eastBeamPlanMm,upperBottom-upper.beamDepthMm,upperBottom)],
    ...upper.eastPostPlansMm.map((p,i)=>['break-spur-post-'+i,solidDeck(p,Math.min(...targets.map(v=>v[2]))-t,upperBottom-upper.beamDepthMm)])
  ]
  // Permanent edge guards are finite reservations, not omitted from witness
  // screening. The gate remains above the protected sight slot.
  const guardEdge = (x0,x1,y0,y1,z) => [x0,y0,z,x1-x0,y1-y0,d.guardHeightMm]
  for(const [name,r] of [['causeway',causewayRect],['platform',upperRect]]) {
    upperSolids.push(['break-spur-'+name+'-south-guard',guardEdge(r[0][0],r[0][1],r[1][0],r[1][0]+20,startZ)],
      ['break-spur-'+name+'-north-guard',guardEdge(r[0][0],r[0][1],r[1][1]-20,r[1][1],startZ)])
  }
  upperSolids.push(['break-spur-east-guard',guardEdge(upperRect[0][1]-20,upperRect[0][1],upperRect[1][0],upperRect[1][1],startZ)])
  const addedOcclusion=upperSolids.filter(([,box])=>intersectsFan(eyes,targets,box,t)).map(([id])=>id)
  occludingSolidIds.push(...addedOcclusion)
  add(addedOcclusion.length>0,'BREAK_SPUR_SOLID_OCCLUDES_WITNESS')
  const podRects={high:rect(pods.high.platformPlanMm),low:rect(pods.low.platformPlanMm)}
  const podRouteChecks=['high','low'].map(id=>{
    const p=pods[id],r=podRects[id],beams=p.endBeamPlansMm.map(rect),posts=p.postPlansMm.map(rect)
    return r[0][0]===deckRect[0][1]&&contains(bypassRect[1],r[1])&&span(r[1])>=q.minimumServicePassageWidthMm&&
      beams.every(b=>inRect(r,b)&&contains(b[1],r[1]))&&beams[0][0][0]===r[0][0]&&beams[1][0][1]===r[0][1]&&
      posts.every(post=>beams.some(b=>inRect(b,post)))&&beams.every(b=>posts.filter(post=>inRect(b,post)).length>=2)&&
      beams.every(b=>Math.min(...posts.filter(post=>inRect(b,post)).map(post=>post[1][0]))===r[1][0]&&
        Math.max(...posts.filter(post=>inRect(b,post)).map(post=>post[1][1]))===r[1][1])
  })
  add(!podRouteChecks.every(Boolean)||!separates(podRects.high,podRects.low,t),'TERMINAL_PODS_DISCONNECTED_OR_SHARED')
  const siteRoute=survey.pavilionPedestrianRoutePlanMm
  if(siteRoute!==null&&plan(siteRoute))add([causewayRect,upperRect,...Object.values(podRects)].some(r=>!separates(r,rect(siteRoute),t)),'SURVEY_EXTENDED_CLEARING_OVERLAPS_PAVILION_ROUTE')
  const stations={}
  for(const id of ['break','high','low']){
    const isBreak=id==='break',p=isBreak?upper:pods[id],station=p.stanceXYMm,top=isBreak?startZ:deckTop,
      bottom=isBreak?upperBottom:deckBottom,platform=rect(p.platformPlanMm),hatch=rect(p.hatchPlanMm),rest=rect(p.restPlanMm),
      body=pointRect(station,[radius,radius]),gauge=p.debrisEnvelopeMm,[halfX,halfY]=gauge.slice(0,2).map(v=>v/2)
    const captureXRange=isBreak?[lowBreak.upstreamPlanMm[0],lowBreak.catchPlanMm[0]+lowBreak.catchPlanMm[2]]:[localTerritories[id].endXMm,localTerritories[id].endXMm]
    const liner=isBreak?null:localTerritories[id]
    const captureFootX=[captureXRange[0]-halfX-t,captureXRange[1]+halfX+t]
    let captureYRange,knownCrest,knownBed,knownDeepestBed,representativeBed
    if(isBreak){
      captureYRange=[Math.max(firstLowRect[1][0],rect(lowBreak.catchPlanMm)[1][0],secondLowRect[1][0]),Math.min(firstLowRect[1][1],rect(lowBreak.catchPlanMm)[1][1],secondLowRect[1][1])]
      knownCrest=lowBreak.rimZMm
      knownBed=profileMaximum(lowProfileXZMm,captureFootX)
      knownDeepestBed=profileMaximum(lowProfileXZMm,captureFootX,true)
      representativeBed=lowBreak.receivingBedZMm
      add(captureFootX[0]<lowProfileXZMm[0][0]||captureFootX[1]>lowProfileXZMm.at(-1)[0],'BREAK_CAPTURE_OUTSIDE_NATIVE_LOW_REACH')
    } else {
      if(!pair(liner.startYMm)||!pair(liner.endYMm)||!Number.isFinite(liner.startXMm)||liner.startXMm>=liner.endXMm)throw new TypeError('Expected finite source liner terminal')
      const fraction=(captureFootX[0]-liner.startXMm)/(liner.endXMm-liner.startXMm)
      const before=liner.startYMm.map((y,i)=>y+(liner.endYMm[i]-y)*fraction)
      captureYRange=[Math.max(before[0],liner.endYMm[0]),Math.min(before[1],liner.endYMm[1])]
      knownCrest=profileMaximum(liner.wallCrestProfileXZMm,[captureFootX[0],liner.endXMm])
      knownBed=profileMaximum(liner.floorProfileXZMm,[captureFootX[0],liner.endXMm])
      knownDeepestBed=profileMaximum(liner.floorProfileXZMm,[captureFootX[0],liner.endXMm],true)
      representativeBed=liner.floorProfileXZMm.at(-1)[1]
      add(fraction<0,'TERMINAL_CAPTURE_OUTSIDE_FINITE_LINER_'+id.toUpperCase())
    }
    const captureY=midpoint(captureYRange),captureClearMm=span(captureYRange)/2-halfY-t
    add(!pair(captureYRange)||captureClearMm<=q.minimumTransitClearanceMm||knownCrest===null||knownBed===null||knownDeepestBed===null,'CAPTURE_GAUGE_CANNOT_LIFT_INSIDE_'+id.toUpperCase())
    const extractXY=[midpoint(hatch[0]),captureY]
    const extract=pointRect(extractXY,[halfX,halfY])
    const coverPark=[[hatch[0][0]+h.guardFrameIntrusionMm,hatch[0][0]+h.guardFrameIntrusionMm+h.coverParkIntrusionMm],
      [hatch[1][0]+h.guardFrameIntrusionMm,hatch[1][1]-h.guardFrameIntrusionMm]]
    const clearHatch=[[coverPark[0][1]+t,hatch[0][1]-h.guardFrameIntrusionMm-t],[hatch[1][0]+h.guardFrameIntrusionMm+t,hatch[1][1]-h.guardFrameIntrusionMm-t]]
    const sweep=[[coverPark[0][0],hatch[0][1]-h.guardFrameIntrusionMm],coverPark[1]]
    const restPackage=pointRect(p.restCentreXYMm,[halfX,halfY])
    const accessStartX=isBreak?upperLandingRect[0][1]-radius:midpoint(bypassRect[0])
    const accessPoints=[[accessStartX,p.accessCentreYMm],[station[0],p.accessCentreYMm],station]
    const accessPaths=accessPoints.slice(1).map((v,i)=>hull(accessPoints[i],v,[2*radius,2*radius]))
    const across=[p.restCentreXYMm[0],extractXY[1]]
    const transferPaths=[hull(extractXY,across,gauge),hull(across,p.restCentreXYMm,gauge)]
    // Inset the permanent guards along the sides and far platform edge.
    const guardedPlatform=[[platform[0][0],platform[0][1]-20],[platform[1][0]+20,platform[1][1]-20]]
    const guardedCauseway=[causewayRect[0],[causewayRect[1][0]+20,causewayRect[1][1]-20]]
    const routeDecks=isBreak?[upperLandingRect,guardedCauseway,guardedPlatform]:[deckRect,guardedPlatform]
    add(![hatch,rest,body].every(r=>inRect(platform,r))||![body,extract,restPackage].every(r=>inRect(guardedPlatform,r,t))||accessPaths.some(r=>!coversRect(routeDecks,r))||
      accessPaths.some(r=>!separates(r,hatch,t)||!separates(r,rest,t)),'EXTENDED_CLEARING_DRY_APPROACH_BLOCKED_'+id.toUpperCase())
    add(!isBreak&&[hatch,rest,sweep,...transferPaths].some(r=>!separates(r,bypassRect,t)),'TERMINAL_CLEARING_OPENING_OR_LOAD_BLOCKS_BYPASS_'+id.toUpperCase())
    add(!pair(clearHatch[0])||!pair(clearHatch[1])||!inRect(clearHatch,extract,q.minimumTransitClearanceMm)||
      !separates(sweep,body,t)||!separates(sweep,rest,t)||accessPaths.some(r=>!separates(r,sweep,t)),'EXTENDED_CLEARING_HATCH_OR_COVER_BLOCKED_'+id.toUpperCase())
    add(!inRect(rest,restPackage,q.minimumTransitClearanceMm)||transferPaths.some(r=>!inRect(platform,r)||!separates(r,body,q.minimumTransitClearanceMm)||
      accessPaths.some(a=>!separates(r,a,q.minimumTransitClearanceMm))),'EXTENDED_CLEARING_TRANSFER_OR_REST_BLOCKED_'+id.toUpperCase())
    const transitRect=[[Math.min(captureXRange[0],extractXY[0])-halfX,Math.max(captureXRange[1],extractXY[0])+halfX],[captureY-halfY,captureY+halfY]]
    const requiredCorridor=expandRect(transitRect,m)
    const supportPlans=isBreak?upper.eastPostPlansMm:p.postPlansMm
    add(supportPlans.some(post=>!separates(rect(post),requiredCorridor,t)),'EXTENDED_CLEARING_SUPPORT_IN_WITHDRAWAL_'+id.toUpperCase())
    // Known lower deck/landing solids count as the ceiling of the entire sweep.
    const overheadSolids=isBreak?[...observation.landingStructureReservations,['upper-landing',solidDeck(observation.landingPlan,observation.landingBottomZ,startZ)],...upperSolids]:
      [['staff-deck',solidDeck(d.planMm,deckBottom,deckTop)],['terminal-pod',solidDeck(p.platformPlanMm,bottom,top)],...p.endBeamPlansMm.map((beam,i)=>['terminal-beam-'+i,solidDeck(beam,bottom-p.endBeamDepthBelowDeckMm,bottom)])]
    const overheads=overheadSolids.filter(([,box])=>box[2]+box[5]>knownCrest&&rectangleOverlap(rect([box[0],box[1],box[3],box[4]]),requiredCorridor)).map(([,box])=>box[2])
    const knownUnderside=Math.min(bottom,...overheads)
    // No generic dry-route flood stage may impersonate a local receiver stage.
    // This local comparison is conditional on actual water + allowance staying
    // below the controlling crest and the full onward corridor being supplied.
    const intrusion=q.captureAndGuide.trialStationaryIntrusionMm
    const minHeight=gauge[2]+2*m
    const maximumStationaryIntrusion=knownUnderside-knownCrest-minHeight
    const nominalReserve=maximumStationaryIntrusion-intrusion
    const nominalRange=[knownCrest+m,knownUnderside-intrusion-gauge[2]-m]
    const transitBottom=midpoint(nominalRange)
    add(!(nominalReserve>0),'EXTENDED_CLEARING_NO_TRANSIT_WINDOW_'+id.toUpperCase())
    const occupied=observation.landingStructureReservations.concat(observation.channelWallReservations)
    const sweptVertically=expandRect([[captureXRange[0]-halfX,captureXRange[1]+halfX],[captureY-halfY,captureY+halfY]],t)
    const sweptHorizontally=expandRect(transitRect,t)
    add(occupied.some(([,box])=>{
      const boxPlan=rect([box[0],box[1],box[3],box[4]]),boxZ=[box[2],box[2]+box[5]]
      return (rectangleOverlap(boxPlan,sweptVertically)&&boxZ[1]>=knownDeepestBed-t&&boxZ[0]<=transitBottom+gauge[2]+t)||
        (rectangleOverlap(boxPlan,sweptHorizontally)&&boxZ[1]>=transitBottom-t&&boxZ[0]<=transitBottom+gauge[2]+t)
    }),'EXTENDED_CLEARING_OCCUPIED_SOLID_IN_CAPTURE_SWEEP_'+id.toUpperCase())
    const minimumVerticalInspectionStroke=transitBottom-knownDeepestBed
    const maximumHorizontalGuideTravel=Math.max(...captureXRange.map(x=>Math.abs(extractXY[0]-x)))
    const liftBottom=top+h.debrisLiftBottomAboveDeckMm
    add(liftBottom-top-d.guardHeightMm<=q.minimumTransitClearanceMm,'EXTENDED_CLEARING_CANNOT_CLEAR_GUARD_'+id.toUpperCase())
    const site=survey.extendedClearing[id]
    const levels=['maximumInterveningSolidCrestZMm','connectedFloodStageUpperZMm','applicableFloodAllowanceMm','minimumOverheadUndersideZMm','stationaryGuideIntrusionMm','minimumStandingSurfaceZMm',
      'connectedStandingFloodStageUpperZMm','standingFloodAllowanceMm','maximumCapturedLoadKg','minimumQualifiedGuideCapacityKg','minimumQualifiedVerticalInspectionStrokeMm','minimumQualifiedHorizontalGuideTravelMm']
    const plans=['captureCorridorClearPlanMm','receivingWetOuterPlanMm']
    const evidence=['guideAndDeckSupportEvidenceId','routeAndCaptureContinuityEvidenceId','inspectionCaptureReleaseEvidenceId']
    if(!site||![...levels,...plans,...evidence,'maximumFittedMovingGaugeMm','maximumFittedInspectionGaugeMm'].every(k=>Object.hasOwn(site,k))||
      !levels.every(k=>site[k]===null||Number.isFinite(site[k]))||
      !['applicableFloodAllowanceMm','stationaryGuideIntrusionMm','standingFloodAllowanceMm','maximumCapturedLoadKg','minimumQualifiedGuideCapacityKg','minimumQualifiedVerticalInspectionStrokeMm','minimumQualifiedHorizontalGuideTravelMm'].every(k=>site[k]===null||site[k]>=0)||
      !plans.every(k=>site[k]===null||plan(site[k]))||!evidence.every(k=>site[k]===null||typeof site[k]==='string'&&site[k].trim().length>0)||
      !['maximumFittedMovingGaugeMm','maximumFittedInspectionGaugeMm'].every(k=>site[k]===null||finite(site[k],3)&&site[k].every(positive)))
      throw new TypeError('Explicit nullable, finite surveyed extended clearing fields required for '+id)
    // Known receiving-stage information cannot be hidden by a blank or lower clearing value.
    const stageInputs=receivingSurvey?.inputs??{}
    const actualStages=isBreak?[site.connectedFloodStageUpperZMm]:[site.connectedFloodStageUpperZMm,stageInputs[id+'FinalMaximumStageZMm'],stageInputs[id+'FloodMaximumStageZMm'],stageInputs.externalFloodMaximumStageZMm]
    const finiteStages=actualStages.filter(Number.isFinite),waterStage=finiteStages.length?Math.max(...finiteStages):null
    const allowance=Math.max(site.applicableFloodAllowanceMm??0,isBreak?0:(stageInputs.additionalFloodAllowanceMm??0))
    const limitingLower=Math.max(knownCrest,site.maximumInterveningSolidCrestZMm??-Infinity,waterStage===null?-Infinity:waterStage+allowance)
    const limitingUpper=Math.min(knownUnderside,site.minimumOverheadUndersideZMm??Infinity)
    // Until actual guide intrusion is supplied, retain the guide allowance used
    // to draw the nominal path. A positive different survey interval cannot
    // certify that path; changing its altitude would require a fresh sweep.
    const actualIntrusion=site.stationaryGuideIntrusionMm??intrusion
    const surveyedTransitRange=[limitingLower+m,limitingUpper-actualIntrusion-gauge[2]-m]
    const surveyedTransitReserve=limitingUpper-actualIntrusion-limitingLower-minHeight
    add(surveyedTransitReserve<=0,'SURVEY_EXTENDED_CLEARING_TRANSIT_CLOSED_'+id.toUpperCase())
    add(surveyedTransitReserve>0&&!(transitBottom>surveyedTransitRange[0]&&transitBottom<surveyedTransitRange[1]),
      'SURVEY_EXTENDED_CLEARING_NOMINAL_TRANSIT_OUTSIDE_SURVEY_'+id.toUpperCase())
    add(site.captureCorridorClearPlanMm!==null&&!inRect(rect(site.captureCorridorClearPlanMm),requiredCorridor),'SURVEY_EXTENDED_CLEARING_CORRIDOR_TOO_NARROW_'+id.toUpperCase())
    add(site.receivingWetOuterPlanMm!==null&&supportPlans.some(post=>!separates(rect(post),rect(site.receivingWetOuterPlanMm),t)),'SURVEY_EXTENDED_CLEARING_FOOTING_IN_RECEIVER_'+id.toUpperCase())
    add(site.maximumFittedMovingGaugeMm!==null&&site.maximumFittedMovingGaugeMm.some((v,i)=>v>gauge[i]),'SURVEY_EXTENDED_CLEARING_MOVING_GAUGE_EXCEEDED_'+id.toUpperCase())
    add(site.maximumCapturedLoadKg!==null&&site.minimumQualifiedGuideCapacityKg!==null&&site.minimumQualifiedGuideCapacityKg<=site.maximumCapturedLoadKg,'SURVEY_EXTENDED_CLEARING_CAPTURE_CAPACITY_INSUFFICIENT_'+id.toUpperCase())
    add(site.maximumFittedInspectionGaugeMm!==null&&site.maximumFittedInspectionGaugeMm.some((v,i)=>v>gauge[i]),'SURVEY_EXTENDED_CLEARING_INSPECTION_GAUGE_EXCEEDED_'+id.toUpperCase())
    add(site.minimumQualifiedVerticalInspectionStrokeMm!==null&&site.minimumQualifiedVerticalInspectionStrokeMm<minimumVerticalInspectionStroke,'SURVEY_EXTENDED_CLEARING_INSPECTION_STROKE_SHORT_'+id.toUpperCase())
    add(site.minimumQualifiedHorizontalGuideTravelMm!==null&&site.minimumQualifiedHorizontalGuideTravelMm<maximumHorizontalGuideTravel,'SURVEY_EXTENDED_CLEARING_GUIDE_TRAVEL_SHORT_'+id.toUpperCase())
    const standingMinimum=Math.min(top,site.minimumStandingSurfaceZMm??Infinity)
    const standingFloodReserve=site.connectedStandingFloodStageUpperZMm===null?null:standingMinimum-site.connectedStandingFloodStageUpperZMm-(site.standingFloodAllowanceMm??0)
    add(standingFloodReserve!==null&&standingFloodReserve<=0,'SURVEY_EXTENDED_CLEARING_STANDING_FLOODED_'+id.toUpperCase())
    const missingSurvey=Object.keys(site).filter(k=>site[k]===null)
    hold(missingSurvey.length>0,'EXTENDED_CLEARING_SITE_CONTINUATION_OR_EQUIPMENT_UNBOUND_'+id.toUpperCase())
    hold(true,'EXTENDED_CLEARING_REAL_GUIDE_CAPTURE_AND_SUPPORT_REVIEW_'+id.toUpperCase())
    const captureCentre=isBreak?lowBreak.dropXMm:liner.endXMm
    stations[id]={
      geometry:{platformPlanMm:p.platformPlanMm,causewayPlanMm:isBreak?upper.causewayPlanMm:null,deckTopZMm:top,deckBottomZMm:bottom,
        hatchPlanMm:p.hatchPlanMm,stanceXYZMm:[...station,top],coverParkedPlanMm:planOfRect(coverPark),coverSweepBoxMm:[sweep[0][0],sweep[1][0],top,span(sweep[0]),span(sweep[1]),span(sweep[0])+h.coverParkIntrusionMm],
        restPlanMm:p.restPlanMm,postPlansMm:supportPlans,beamPlansMm:isBreak?[upper.eastBeamPlanMm]:p.endBeamPlansMm,debrisEnvelopeMm:gauge,
        captureCentreXRangeMm:captureXRange,captureCentreYMm:captureY,captureClearBandYMm:captureYRange,
        captureBedUpperZMm:knownBed,captureBedRangeZMm:[knownDeepestBed,knownBed],representativeBedZMm:representativeBed,requiredCorridorPlanMm:planOfRect(requiredCorridor),accessPathXYZMm:accessPoints.map(v=>[...v,top]),
        inspectionPathXYZMm:[[...extractXY,top],[...extractXY,transitBottom],[captureCentre,captureY,transitBottom],[captureCentre,captureY,representativeBed]],
        debrisPathXYZMm:[[captureCentre,captureY,knownBed+t],[captureCentre,captureY,transitBottom],[...extractXY,transitBottom],[...extractXY,liftBottom],[...across,liftBottom],[...p.restCentreXYMm,liftBottom],[...p.restCentreXYMm,top]]},
      comparison:{captureClearMm,extractionClearMm:minRectReserve(clearHatch,extract),restClearMm:minRectReserve(rest,restPackage),
        knownHighestCrestZMm:knownCrest,knownLowestUndersideZMm:knownUnderside,trialStationaryIntrusionMm:intrusion,nominalTransitReserveMm:nominalReserve,
        nominalTransitBottomRangeExclusiveZMm:nominalRange,transitBottomZMm:transitBottom,
        historicalBareCutReserveMm:isBreak?null:q.historicalStaffDeckTopZMm-d.thicknessMm-liner.crestMinimumZMm-gauge[2]-2*q.minimumTransitClearanceMm,
        westSeatAdverseReserveMm:isBreak?westSeatReserve:null,eastSeatAdverseReserveMm:isBreak?eastSeatReserve:null},
      requirements:{minimumEffectiveTransitHeightExclusiveMm:minHeight,maximumStationaryGuideIntrusionExclusiveMm:maximumStationaryIntrusion,
        surveyedTransitBottomRangeExclusiveZMm:surveyedTransitRange,minimumRequiredClearPlanMm:planOfRect(requiredCorridor),
        standingFloodPlusAllowanceUpperExclusiveZMm:standingMinimum,maximumCompleteMovingGaugeMm:gauge,
        minimumQualifiedGuideCapacityStrictlyAboveKg:site.maximumCapturedLoadKg,minimumVerticalInspectionStrokeMm:minimumVerticalInspectionStroke,minimumHorizontalGuideTravelMm:maximumHorizontalGuideTravel,
        continuity:'Prove remote inspection, engagement and release from actual debris on the bed, and the full swept under-deck corridor continuously. Rigid captured gauge cannot start below the maximum bed over its footprint; the lower inspection point is not its support datum. At X21300 surveyed onward geometry is required. Above-water translation follows positive capture, not hand reach. Do not infer fixed-guide fit or installed capacity.'},
      survey:{missingFields:missingSurvey,transitReserveMm:surveyedTransitReserve,standingFloodReserveMm:standingFloodReserve,physicalReviewRequired:true},
      admission:'withheld'
    }
  }
  return {status:failures.length>firstFailure?'rejected':'conditional-local-comparison',stations,physicalAdmission:'withheld',
    onwardDryRoute:'retreat via retained 900 mm bypass and staff stair/upper landing; external continuation still requires connected survey'}
}

/** Geometry comparison for a downstream warning and two dedicated dry work bays.
 * All levels share occupied FFL Z0; no survey, operator permission, physical
 * equipment/support, or flood qualification is inferred from a geometric result.
 */
export function assessEastGroundTerritoryAccess({
  source, observation, warning, mouths, highStageLimitsExclusiveZMm,
  lowTerminalBedZMm = null, highTerminalBedZMm = null, had = null, localTerritories = null,
  lowBreak = null, lowProfileXZMm = null, receivingSurvey = null,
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
    warningBeforeHarm:'withheld',dryEscape:'withheld',extendedClearing:null,
  }
  if(!mouths||['high','low'].some(id=>!Number.isFinite(mouths[id]?.xMm)||!pair(mouths[id]?.yRangeMm))||!pair(highStageLimitsExclusiveZMm)||
    !observation||!warning||!plan(observation.landingPlan)||!plan(warning.chamber?.planMm)||!Number.isFinite(warning.chamber?.rimZMm)||
    !finite(observation.observer?.feet,3)||![observation.observer.bodyRadius,observation.observer.eyeHeight,observation.observer.bodyHeight].every(positive)||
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
  const releaseStation=observation.approachAfterReleaseStation?.[0]??null
  let onwardRoute={anchorXYZMm:releaseStation,status:'withheld',segments:null,minimumWidthMm:null,minimumDryReserveMm:null,
    requiredContinuity:'Survey dry route from retained release station to an actual independently confirmed dry refuge, with connected segments; no receiver, wet or pavilion crossing.'}
  if(onward!==null){
    // Scalar minima alone cannot prove a path. Bind every declared segment to
    // the preceding endpoint, actual retained release station and dry refuge.
    const chain=onward.segments
    if(chain==null){
      hold(true,'SURVEY_ONWARD_ROUTE_CHAIN_UNBOUND')
    } else {
      if(!Array.isArray(chain)||!chain.length||!finite(releaseStation,3)||!chain.every(row=>
        finite(row.startXYZMm,3)&&finite(row.endXYZMm,3)&&Math.hypot(...row.startXYZMm.map((v,i)=>v-row.endXYZMm[i]))>0&&
        [row.minimumWalkingSurfaceZMm,row.connectedFloodStageUpperZMm,row.applicableFloodAllowanceMm,row.clearWidthMm,row.minimumHeadroomMm].every(Number.isFinite)&&
        row.applicableFloodAllowanceMm>=0&&positive(row.clearWidthMm)&&positive(row.minimumHeadroomMm)&&
        typeof row.intersectsWetReceiver==='boolean'&&typeof row.usesPavilionPedestrianRoute==='boolean'&&typeof row.surveyPathId==='string'&&row.surveyPathId===row.surveyPathId.trim()&&row.surveyPathId.length>0))
        throw new TypeError('Expected surveyed ordered dry-route segments anchored to current release station')
      const eq=(a,b)=>a.every((v,i)=>v===b[i])
      const connected=eq(chain[0].startXYZMm,releaseStation)&&chain.slice(1).every((row,i)=>eq(row.startXYZMm,chain[i].endXYZMm))
      const refs=chain.map(row=>row.surveyPathId.toLowerCase())
      const width=Math.min(...chain.map(row=>row.clearWidthMm))
      const dryRes=Math.min(...chain.map(row=>row.minimumWalkingSurfaceZMm-row.connectedFloodStageUpperZMm-row.applicableFloodAllowanceMm))
      const minWalk=Math.min(...chain.map(row=>row.minimumWalkingSurfaceZMm))
      const maxWater=Math.max(...chain.map(row=>row.connectedFloodStageUpperZMm))
      const maxAllowance=Math.max(...chain.map(row=>row.applicableFloodAllowanceMm))
      const badBound=chain.some(row=>row.minimumWalkingSurfaceZMm>Math.min(row.startXYZMm[2],row.endXYZMm[2]))
      const crosses=chain.some(row=>row.intersectsWetReceiver||row.usesPavilionPedestrianRoute)
      // A surveyed path with only a boolean negative is insufficient where
      // actual receiver/pavilion reservation geometry is already available.
      const pathBoxes=chain.map(row=>hull(row.startXYZMm,row.endXYZMm,[row.clearWidthMm,row.clearWidthMm]))
      const enteredKnownReceiver=localTerritories!==null&&['high','low'].some(id=>{
        const liner=localTerritories[id]
        const body=[bounds(liner.outerPlanXYMm,0),bounds(liner.outerPlanXYMm,1)]
        return pathBoxes.some(r=>!separates(r,body,t))
      }) || [rect(warning.chamber.planMm),rect(warning.ordinaryLanePlanMm)].some(wet=>pathBoxes.some(r=>!separates(r,wet,t)))
      const enteredPavilion=survey.pavilionPedestrianRoutePlanMm!==null&&plan(survey.pavilionPedestrianRoutePlanMm)&&
        pathBoxes.some(r=>!separates(r,rect(survey.pavilionPedestrianRoutePlanMm),t))
      const duplicate=refs.length!==new Set(refs).size
      const refuge=typeof onward.dryGroundEvidenceId==='string'&&onward.dryGroundEvidenceId.trim().length>0&&finite(onward.dryRefugeXYZMm,3)&&eq(chain.at(-1).endXYZMm,onward.dryRefugeXYZMm)
      const failed=!connected||duplicate||!refuge||badBound||crosses||enteredKnownReceiver||enteredPavilion||width<Math.max(d.minimumBypassWidthMm,2*radius)||
        chain.some(row=>row.minimumHeadroomMm<=eye.bodyHeight+t)||dryRes<=0||onward.minimumWalkingSurfaceZMm>minWalk||onward.connectedFloodStageUpperZMm<maxWater||onward.applicableFloodAllowanceMm<maxAllowance
      add(failed,'SURVEY_ONWARD_ROUTE_CHAIN_REJECTED')
      hold(true,'SURVEY_ONWARD_ROUTE_REFUGE_AND_SURFACE_PHYSICAL_REVIEW')
      onwardRoute={...onwardRoute,status:failed?'rejected':'within-declared-survey-chain',segments:chain,minimumWidthMm:width,minimumDryReserveMm:dryRes,refugeXYZMm:onward.dryRefugeXYZMm??null}
    }
  }
  if(survey.pavilionPedestrianRoutePlanMm!==null) {
    if(!plan(survey.pavilionPedestrianRoutePlanMm)) throw new TypeError('Expected a finite pavilion route comparison plan or null')
    add(!separates(deckRect,rect(survey.pavilionPedestrianRoutePlanMm),t),'SURVEY_STAFF_DECK_OVERLAPS_PAVILION_ROUTE')
  }
  const extendedClearing=assessExtendedClearing({source,observation,warning,lowBreak,lowProfileXZMm,localTerritories,receivingSurvey,deckRect,deckTop,deckBottom,bypassRect,returnX,upperLandingRect,radius,eyes,targets,add,hold,occludingSolidIds,failures:fail})
  const geometry={
    eyeBoxXYZMm:eyes,targetBoxMm:[targetX,targetYRange[0],targetZRange[0],0,span(targetYRange),span(targetZRange)],
    guardPlaneXMm:returnX,guardOpening:g,coverOpening:c,
    deckPlanMm:d.planMm,deckTopZMm:deckTop,deckBottomZMm:deckBottom,
    lowerLandingPlanMm:lowerLandingPlan,stairPlanMm:[returnX,s.yRangeMm[0],stairEnd-returnX,span(s.yRangeMm)],
    stairStartZMm:startZ,stairRisesMm:s.riserMm,stairRiserCount:s.riserCount,stairGoingMm:s.goingMm,
    bypassPlanMm:bypassPlan,bays:geometryBays,pavilionHouseInterfaceNorthYMm:pavilionNorth,
  }
  return {
    status:fail.length?'rejected':dryReserveMm===null||normalReserveMm===null||lowTerminalBedZMm===null||extendedClearing.status==='withheld'?'withheld':'within-declared-comparison',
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
    clearing:assessments,extendedClearing,onwardRoute,
    pavilion:{northInterfaceYMm:pavilionNorth,staffDeckSouthYMm:d.planMm[1],interfaceBandSeparationMm:pavilionSeparationMm,
      externalPedestrianRoute:'withheld-unbound-not-a-drainage-carrier'},
    warningBeforeHarm:'withheld',dryEscape:'withheld',
  }
}
