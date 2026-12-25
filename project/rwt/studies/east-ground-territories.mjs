import { screenEastGroundWarningHydraulics as screen } from './east-ground-warning-hydraulics.mjs'
const finite = Number.isFinite
const range = value => Array.isArray(value) && value.length === 2 && value.every(finite) && value[0] < value[1]
const positive = value => finite(value) && value > 0
const nonnegative = value => finite(value) && value >= 0
const nullable = value => value === null || finite(value)
const keys = (value, names) => value && names.every(name => Object.hasOwn(value, name))

/** Pre-site twin-liner comparison. Compiler supplies mouth/profile/duty;
 * a finite declared scenario is not a site survey or adopted arrangement. */
export function assessEastGroundTerritories({ source, expectedDatum, candidate, schedule, flowsLps, nativeLowCapZMm,
  chamberWaterZMm, downstreamWaterZMm, failure = 'none' }) {
  if (source?.schema !== 'rwt-east-ground-territories-comparison/1' || source.datum !== expectedDatum ||
      !['none', 'high-blocked', 'low-blocked', 'shared-obstruction'].includes(failure)) throw new TypeError('Expected territory comparison in bound occupied datum')
  const { low, local, survey } = source
  const lowPositive = ['firstFallDenominator','secondFallDenominator','breakDropMm','breakBayLengthMm','breakRimAboveCrestMm','adverseClearFraction','continuousFallDenominator']
  const lowStages = ['firstStageZMm','secondStageZMm','externalTailwaterZMm','continuousStageZMm','continuousTailwaterZMm']
  const localPositive = ['lengthMm','highSouthShiftMm','wallThicknessMm','baseThicknessMm','inletDropMm','fallDenominator','wallHeightAboveBedMm']
  const localNonnegative = ['highFlareMm','wallFootEmbedMm','wallStartOffsetMm','wallEndShortfallMm','endpointErrorMm']
  const localStages=['highStageZMm','lowStageZMm','highFinalTailwaterZMm','lowFinalTailwaterZMm']
  const surveyKeys = ['highMouthMaximumStageZMm','lowMouthMaximumStageZMm','highFinalMaximumStageZMm','lowFinalMaximumStageZMm','highFloodMaximumStageZMm','lowFloodMaximumStageZMm',
    'externalFloodMaximumStageZMm','lowestReconnectionSaddleZMm','additionalFloodAllowanceMm']
  if (!keys(low,[...lowPositive,...lowStages]) || !lowPositive.every(k=>positive(low[k])) || low.adverseClearFraction > 1 || !lowStages.every(k=>nullable(low[k])) ||
      !keys(local,[...localPositive,...localNonnegative,...localStages]) || !localPositive.every(k=>positive(local[k])) || !localNonnegative.every(k=>nonnegative(local[k])) || !localStages.every(k=>nullable(local[k])) ||
      !keys(survey,surveyKeys) || !surveyKeys.every(k=>nullable(survey[k])) || (survey.additionalFloodAllowanceMm !== null && survey.additionalFloodAllowanceMm < 0)) throw new TypeError('Malformed territory dimensions or missing nullable stage/survey input')
  const failures = [], holds = [], wholeRouteAdmission = 'withheld'
  if (!candidate || candidate.outletXMm == null || !candidate.terminalEdgeXyMm) return {
    schema:'rwt-east-ground-territories-result/1',status:'withheld',wholeRouteAdmission,hydraulics:null,local:null,survey:null,failures,holds:['FLUSH_MOUTHS_REQUIRED_FOR_TERRITORIES'],failure }
  const highX=candidate.outletXMm
  const highY=[candidate.terminalEdgeXyMm[0][1],candidate.terminalEdgeXyMm[1][1]]
  const [lowStartX,lowY0,lowLength,lowWidth]=candidate.ordinaryLanePlanMm
  const lowX=lowStartX+lowLength,lowY=[lowY0,lowY0+lowWidth]
  const nativeX=schedule.end,nativeZ=schedule.endBed
  if (![highX,lowX,lowStartX,nativeX,nativeZ,nativeLowCapZMm].every(finite) || !range(highY) || !range(lowY) || !range(schedule.low) ||
      schedule.low[0]!==lowY[0] || schedule.low[1]!==lowY[1] || nativeX>=lowStartX || lowStartX>=lowX ||
      ![chamberWaterZMm,downstreamWaterZMm].every(nullable) || !Array.isArray(flowsLps) || !flowsLps.length || !flowsLps.every(positive)) throw new TypeError('Territory mouths do not bind native low reach and flush comparison')
  if(highX!==lowX) failures.push('TERRITORY_MOUTH_PLANES_DIFFER')
  // Preserve high outer controls; straighten the comparison floor through its chamber.
  const highStartX=candidate.channelPlanMm[0],highStartZ=candidate.reach.startBedZMm
  const highInletX=candidate.chamberPlanMm[0],highCrest=candidate.outletCrestZMm
  const fullHighLength=highX-highStartX,highReachLength=highInletX-highStartX,highFall=highStartZ-highCrest
  const highInletZ=highStartZ-highFall*highReachLength/fullHighLength
  if (![fullHighLength,highReachLength,highFall].every(positive) || highReachLength>=fullHighLength) throw new TypeError('Invalid high floor controls')
  const error=local.endpointErrorMm,highFallReserveMm=highInletZ-highCrest-2*error
  if(highFallReserveMm<=0) failures.push('HIGH_CHAMBER_ADVERSE_FALL_LOST')
  const high=screen({flowsLps,reach:{...candidate.reach,endBedZMm:highInletZ},outlet:{crestZMm:highCrest,clearWidthMm:candidate.adverseOutletClearWidthMm},
    chamberStageZMm:chamberWaterZMm,terminalTailwaterZMm:downstreamWaterZMm})
  // Source-reloaded low profile: maintain 400 nominal / 200 adverse and use two
  // open controls. Conservatively use second reach ENERGY head as first reach
  // tail WATER level, not an inferred actual joint water surface.
  const firstLength=lowStartX-nativeX,secondLength=lowX-lowStartX,adverseWidth=lowWidth*low.adverseClearFraction
  const firstCrest=nativeZ-firstLength/low.firstFallDenominator,secondStart=firstCrest-low.breakDropMm
  const lowCrest=secondStart-secondLength/low.secondFallDenominator,intermediateCap=firstCrest-5
  const lowRun=({start,end,length,cap,stage,tail,width=adverseWidth})=>screen({flowsLps,reach:{startBedZMm:start,endBedZMm:end,lengthMm:length,clearWidthMm:width,maximumInletHeadZMm:cap},
    outlet:{crestZMm:end,clearWidthMm:width},chamberStageZMm:stage,terminalTailwaterZMm:tail})
  const second=lowRun({start:secondStart,end:lowCrest,length:secondLength,cap:intermediateCap,stage:low.secondStageZMm,tail:low.externalTailwaterZMm})
  const intermediateHead=second.inletHeadReserveMm===null?null:intermediateCap-second.inletHeadReserveMm
  const first=lowRun({start:nativeZ,end:firstCrest,length:firstLength,cap:nativeLowCapZMm,stage:low.firstStageZMm,tail:intermediateHead})
  const contrastCrest=nativeZ-(lowX-nativeX)/low.continuousFallDenominator
  const fullLow={profileXZMm:[[nativeX,nativeZ],[lowX,contrastCrest]],hydraulics:lowRun({start:nativeZ,end:contrastCrest,length:lowX-nativeX,cap:nativeLowCapZMm,
    stage:low.continuousStageZMm,tail:low.continuousTailwaterZMm})}
  const lowProfileXZMm=[[nativeX,nativeZ],[lowStartX,firstCrest],[lowStartX,secondStart],[lowX,lowCrest]]
  const breakBay={upstreamPlanMm:[lowStartX-low.breakBayLengthMm,lowY[0],low.breakBayLengthMm,lowWidth],
    catchPlanMm:[lowStartX,lowY[0],low.breakBayLengthMm,lowWidth],dropXMm:lowStartX,
    crestZMm:firstCrest,receivingBedZMm:secondStart,rimZMm:firstCrest+low.breakRimAboveCrestMm,
    rimReserveAtFirstStageMm:low.firstStageZMm===null?null:firstCrest+low.breakRimAboveCrestMm-low.firstStageZMm,
    access:'held: finite catch and control reservation only; no jet capture, rim continuity, debris extraction or support acceptance'}
  if(low.breakBayLengthMm>Math.min(firstLength,secondLength)) failures.push('LOW_BREAK_BAY_OUTSIDE_FINITE_REACH')
  if(breakBay.rimReserveAtFirstStageMm!==null&&breakBay.rimReserveAtFirstStageMm<=0) failures.push('LOW_BREAK_RIM_REACHED')
  const lowFallReservesMm=[nativeZ-firstCrest-2*error,firstCrest-secondStart-2*error,secondStart-lowCrest-2*error]
  if(lowFallReservesMm.some(v=>v<=0)) failures.push('LOW_ADVERSE_FALL_OR_DROP_LOST')
  const addScreen=(prefix,result)=>{
    failures.push(...result.failures.map(code=>prefix+'_'+code.toUpperCase().replaceAll('-','_')))
    holds.push(...result.holds.map(code=>prefix+'_'+code.toUpperCase().replaceAll('-','_')))
  }
  addScreen('HIGH',high);addScreen('LOW_FIRST',first);addScreen('LOW_SECOND',second)
  // Distinct finite open liners, not one shared trench/divider. Anchored to
  // each mouth; no surveyed terrain or actual destination beyond these ends.
  function liner(id,x,yRange,crest){
    const x1=x+local.lengthMm,width=yRange[1]-yRange[0]
    const y1=id==='high'?[yRange[0]-local.highSouthShiftMm-local.highFlareMm,yRange[1]-local.highSouthShiftMm]:yRange.slice()
    const z0=crest-local.inletDropMm,z1=z0-local.lengthMm/local.fallDenominator,t=local.wallThicknessMm
    const clearPlanXYMm=[[x,yRange[0]],[x1,y1[0]],[x1,y1[1]],[x,yRange[1]]]
    const outerPlanXYMm=[[x,yRange[0]-t],[x1,y1[0]-t],[x1,y1[1]+t],[x,yRange[1]+t]]
    const ws=x+local.wallStartOffsetMm,we=x1-local.wallEndShortfallMm
    const at=(station,i)=>yRange[i]+(y1[i]-yRange[i])*(station-x)/local.lengthMm
    const sideWalls=ws<we?[
      [[ws,at(ws,0)-t],[we,at(we,0)-t],[we,at(we,0)],[ws,at(ws,0)]],
      [[ws,at(ws,1)],[we,at(we,1)],[we,at(we,1)+t],[ws,at(ws,1)+t]]]:[]
    const maximumSideSlope=Math.max(Math.abs(y1[1]-yRange[1]),Math.abs(y1[0]-yRange[0]))/local.lengthMm
    return {id,clearPlanXYMm,outerPlanXYMm,sideWalls,startXMm:x,endXMm:x1,startYMm:yRange,endYMm:y1,
      startClearWidthMm:width,endClearWidthMm:y1[1]-y1[0],perpendicularWidthLowerBoundMm:width/Math.sqrt(1+maximumSideSlope*maximumSideSlope),
      floorProfileXZMm:[[x,z0],[x1,z1]],wallCrestProfileXZMm:[[x,z0+local.wallHeightAboveBedMm],[x1,z1+local.wallHeightAboveBedMm]],
      wallBottomProfileXZMm:[[x,z0-local.wallFootEmbedMm],[x1,z1-local.wallFootEmbedMm]],
      baseBottomProfileXZMm:[[x,z0-local.baseThicknessMm],[x1,z1-local.baseThicknessMm]],
      wallExtentXMm:[x+local.wallStartOffsetMm,x1-local.wallEndShortfallMm],
      crestMinimumZMm:z1+local.wallHeightAboveBedMm,adverseFallReserveMm:z0-z1-2*error,adverseInletDropReserveMm:local.inletDropMm-2*error,
      authority:'local comparison; physical joints, rating, support, erosion and continuation unproved'}
  }
  const highLiner=liner('high',highX,highY,highCrest),lowLiner=liner('low',lowX,lowY,lowCrest)
  const mouthGapMm=lowY[0]-highY[1],terminalGapMm=lowLiner.endYMm[0]-highLiner.endYMm[1]
  const minimumDryGapMm=highX===lowX?Math.min(mouthGapMm,terminalGapMm)-2*local.wallThicknessMm:null
  if(minimumDryGapMm!==null&&minimumDryGapMm<=0) failures.push('TERRITORY_LOCAL_LINERS_TOUCH_OR_OVERLAP')
  if(local.wallStartOffsetMm>0) failures.push('TERRITORY_LINER_INLET_END_BYPASS')
  if(local.wallEndShortfallMm>0) failures.push('TERRITORY_LINER_TERMINAL_END_BYPASS')
  if(local.wallStartOffsetMm+local.wallEndShortfallMm>=local.lengthMm) failures.push('TERRITORY_NO_FINITE_SIDEWALL')
  if(local.wallFootEmbedMm<=0) failures.push('TERRITORY_LINER_UNJOINED_BASE')
  if(local.wallFootEmbedMm>local.baseThicknessMm) failures.push('TERRITORY_WALL_FOOT_OUTSIDE_TRIAL_BASE')
  if([highLiner,lowLiner].some(item=>item.adverseFallReserveMm<=0||item.adverseInletDropReserveMm<=0)) failures.push('TERRITORY_APRON_ADVERSE_FALL_OR_DROP_LOST')
  // Survey inputs refer to adverse stage at each mouth, not the distant
  // outfall invert. Separate physical domains and saddle survey completeness
  // cannot be inferred from scalar sensitivities alone.
  const pairedHighBound=high.terminalTailwaterUpperZMm,pairedLowBound=second.terminalTailwaterUpperZMm
  // Conservative bounded rating at each local apron. Stage at X20100 is distinct
  // from final tail at X21300. Passing an inlet energy head below the upstream
  // declared tail level can only bound this local join, not certify the jet impact.
  const rateApron=(liner,mouthBound,declaredMouthStage,stage,tail,drop=local.inletDropMm)=>{
    const start=liner.floorProfileXZMm[0][1]+local.inletDropMm-drop,end=start-local.lengthMm/local.fallDenominator
    const width=liner.perpendicularWidthLowerBoundMm*0.5
    return lowRun({start,end,length:local.lengthMm,cap:declaredMouthStage===null?mouthBound:Math.min(mouthBound,declaredMouthStage),stage,tail,width})
  }
  const highApron=rateApron(highLiner,pairedHighBound,downstreamWaterZMm,local.highStageZMm,local.highFinalTailwaterZMm)
  const lowApron=rateApron(lowLiner,pairedLowBound,low.externalTailwaterZMm,local.lowStageZMm,local.lowFinalTailwaterZMm)
  addScreen('HIGH_APRON',highApron);addScreen('LOW_APRON',lowApron)
  const shallowApronRejection={dropMm:50,high:rateApron(highLiner,pairedHighBound,downstreamWaterZMm,null,null,50),low:rateApron(lowLiner,pairedLowBound,low.externalTailwaterZMm,null,null,50)}
  const highFinalBound=highApron.terminalTailwaterUpperZMm,lowFinalBound=lowApron.terminalTailwaterUpperZMm
  const reserves={highMouthMm:survey.highMouthMaximumStageZMm===null?null:pairedHighBound-survey.highMouthMaximumStageZMm,
    lowMouthMm:survey.lowMouthMaximumStageZMm===null?null:pairedLowBound-survey.lowMouthMaximumStageZMm,
    highFinalMm:survey.highFinalMaximumStageZMm===null?null:highFinalBound-survey.highFinalMaximumStageZMm,
    lowFinalMm:survey.lowFinalMaximumStageZMm===null?null:lowFinalBound-survey.lowFinalMaximumStageZMm,
    highNonspillMm:null,lowNonspillMm:null,reconnectionSaddleMm:null}
  const allowance=survey.additionalFloodAllowanceMm
  const maxima=[survey.highFloodMaximumStageZMm,survey.lowFloodMaximumStageZMm,survey.externalFloodMaximumStageZMm]
  if(allowance!==null){
    if(maxima[0]!==null&&maxima[2]!==null) reserves.highNonspillMm=highLiner.crestMinimumZMm-Math.max(maxima[0],maxima[2])-allowance
    if(maxima[1]!==null&&maxima[2]!==null) reserves.lowNonspillMm=lowLiner.crestMinimumZMm-Math.max(maxima[1],maxima[2])-allowance
    if(survey.lowestReconnectionSaddleZMm!==null&&maxima.every(z=>z!==null)) reserves.reconnectionSaddleMm=survey.lowestReconnectionSaddleZMm-Math.max(...maxima)-allowance
  }
  const surveyFailures=[]
  for (const [maximum,mouth,code] of [[maxima[0],survey.highMouthMaximumStageZMm,'HIGH_FLOOD_MAXIMUM_BELOW_MOUTH'],
    [maxima[1],survey.lowMouthMaximumStageZMm,'LOW_FLOOD_MAXIMUM_BELOW_MOUTH'],
    [maxima[0],survey.highFinalMaximumStageZMm,'HIGH_FLOOD_MAXIMUM_BELOW_FINAL'],[maxima[1],survey.lowFinalMaximumStageZMm,'LOW_FLOOD_MAXIMUM_BELOW_FINAL']])
    if (maximum!==null&&mouth!==null&&maximum<mouth) surveyFailures.push(code)
  for(const [key,code] of Object.entries({highMouthMm:'HIGH_MOUTH_FLOODED',lowMouthMm:'LOW_MOUTH_FLOODED',highFinalMm:'HIGH_FINAL_TAIL_FLOODED',lowFinalMm:'LOW_FINAL_TAIL_FLOODED',
    highNonspillMm:'HIGH_LINER_NONSPILL_CREST_REACHED',lowNonspillMm:'LOW_LINER_NONSPILL_CREST_REACHED',reconnectionSaddleMm:'SHARED_TERRITORY_SADDLE_REACHED'})){
    if(reserves[key]!==null&&reserves[key]<=0) surveyFailures.push(code)
  }
  // Unknown allowance/other maximum cannot mask a known bypass.
  for(const [i,code] of [[0,'HIGH_LINER_NONSPILL_CREST_REACHED'],[1,'LOW_LINER_NONSPILL_CREST_REACHED']]){
    const crest=i===0?highLiner.crestMinimumZMm:lowLiner.crestMinimumZMm
    if([maxima[i],maxima[2],i===0?survey.highMouthMaximumStageZMm:survey.lowMouthMaximumStageZMm].some(z=>z!==null&&z+(allowance??0)>=crest)&&!surveyFailures.includes(code)) surveyFailures.push(code)
  }
  if(survey.lowestReconnectionSaddleZMm!==null&&[...maxima,survey.highMouthMaximumStageZMm,survey.lowMouthMaximumStageZMm,survey.highFinalMaximumStageZMm,survey.lowFinalMaximumStageZMm].some(z=>z!==null&&z+(allowance??0)>=survey.lowestReconnectionSaddleZMm)&&!surveyFailures.includes('SHARED_TERRITORY_SADDLE_REACHED')) surveyFailures.push('SHARED_TERRITORY_SADDLE_REACHED')
  failures.push(...surveyFailures)
  if(surveyKeys.some(key=>survey[key]===null)) holds.push('SURVEY_STAGE_SADDLE_OR_ALLOWANCE_UNBOUND')
  holds.push('LOW_FREE_BREAK_INSTALLED_RATING_AND_ACCESS_UNBOUND','LOCAL_LINER_JOINTS_SUPPORT_EROSION_AND_RATING_UNBOUND',
    'DISTINCT_DOWNSTREAM_TERMINALS_AND_FLOOD_DOMAINS_UNBOUND','NORTH_RECEIVER_AND_ALL_RECONNECTION_PATHS_UNBOUND','SUBSURFACE_BYPASS_AND_SEALED_BED_UNBOUND','FIRST_HARM_AND_DRY_CLEARING_AND_RETREAT_UNBOUND')
  if(failure==='high-blocked') failures.push('EMERGENCY_TERRITORY_BLOCKED')
  if(failure==='shared-obstruction') failures.push('SHARED_TERRITORY_OBSTRUCTION')
  const comparisonStatus=failures.length?'rejected':[high,first,second,highApron,lowApron].some(r=>r.holds.length)?'withheld':'within-declared-local-geometry-and-screens'
  const commonFailure=failures.some(code=>code.startsWith('TERRITORY_')||code.startsWith('SHARED_'))
  const highOwnFailure=failures.some(code=>code.startsWith('HIGH_'))
  const lowOwnFailure=failures.some(code=>code.startsWith('LOW_'))
  const highAvailable=!commonFailure&&!highOwnFailure&&failure!=='high-blocked'&&failure!=='shared-obstruction'&&high.status==='within-declared-screen'&&highApron.status==='within-declared-screen'
  const lowAvailable=!commonFailure&&!lowOwnFailure&&failure!=='low-blocked'&&failure!=='shared-obstruction'&&first.status==='within-declared-screen'&&second.status==='within-declared-screen'&&lowApron.status==='within-declared-screen'
  const flowReplay={mode:failure==='none'?'ordinary':failure==='low-blocked'?'emergency-called':failure==='high-blocked'?'latent-emergency-unavailable':'common-failure',
    normalPath:{highDutyLps:0,lowDutyLps:failure==='none'||failure==='high-blocked'?flowsLps:0},
    faultPath:{highDutyLps:failure==='low-blocked'?flowsLps:0,lowDutyLps:0},
    note:'Duties are alternatives, not simultaneous. Zero credit for a blocked branch; no finite equilibrium when both are unavailable and sustained inflow continues.'}
  return {schema:'rwt-east-ground-territories-result/1',status:failures.length?'rejected':'withheld',comparisonStatus,
    hydraulics:{high:{...high,profileXZMm:[[highStartX,highStartZ],[highInletX,highInletZ],[highX,highCrest]],fallDenominator:fullHighLength/highFall,adverseChamberFallReserveMm:highFallReserveMm},
      low:{first,second,breakBay,intermediateHeadUpperBoundZMm:intermediateHead,profileXZMm:lowProfileXZMm,adverseFallReservesMm:lowFallReservesMm,
        externalTailwaterUpperExclusiveZMm:pairedLowBound,adverseClearWidthMm:adverseWidth},
      lowAlternatives:{continuousShallow:fullLow},highApron,lowApron,shallowApronRejection},
    local:{high:highLiner,low:lowLiner,mouthGapMm,terminalGapMm,minimumDryGapMm,wallThicknessMm:local.wallThicknessMm},
    survey:{status:surveyFailures.length?'rejected':surveyKeys.some(key=>survey[key]===null)?'withheld':'within-declared-envelope',
      requirements:{highMouthStageUpperExclusiveZMm:pairedHighBound,lowMouthStageUpperExclusiveZMm:pairedLowBound,highFinalStageUpperExclusiveZMm:highFinalBound,lowFinalStageUpperExclusiveZMm:lowFinalBound,
        highNonspillCrestMinimumZMm:highLiner.crestMinimumZMm,lowNonspillCrestMinimumZMm:lowLiner.crestMinimumZMm,
        lowestReconnectionSaddleRequiredStrictlyAboveZMm:maxima.every(z=>z!==null)&&allowance!==null?Math.max(...maxima)+allowance:null,
        inequalities:['Hhigh(mouth)<high limit','Hlow(mouth)<low limit','Hhigh(local end)<high final limit','Hlow(local end)<low final limit','max(Hlane(max),Hexternal)+A<minimum liner crest','max(Hhigh,Hlow,Hexternal)+A<lowest complete reconnection saddle']},reserves,inputs:survey,
      requiredPhysicalSurvey:['Complete gravity invert and rating from each open end to its own actual terminal; stage bound at the mouth including local apron losses',
        'Trace canonical identities for both routes and the separate north receiver through every terminal and surcharge domain; no common component, terminal or domain',
        'Survey all connecting saddles, underflow, groundwater and end bypasses across the whole flood extent; prove closed beds, joins and continuity']},
    flowReplay,
    creditedAvailability:{high:highAvailable?'conditional':'zero',low:lowAvailable?'conditional':'zero'},
    failure,failures:[...new Set(failures)],holds:[...new Set(holds)],wholeRouteAdmission,independence:'withheld',warningBeforeHarm:'withheld',dryEscape:'withheld',siteAccepted:false,installedAccepted:false}
}
