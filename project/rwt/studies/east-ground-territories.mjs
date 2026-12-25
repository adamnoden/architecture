import { screenEastGroundWarningHydraulics as screen } from './east-ground-warning-hydraulics.mjs'
const finite = Number.isFinite
const range = value => Array.isArray(value) && value.length === 2 && value.every(finite) && value[0] < value[1]
const positive = value => finite(value) && value > 0
const nonnegative = value => finite(value) && value >= 0
const nullable = value => value === null || finite(value)
const keys = (value, names) => value && names.every(name => Object.hasOwn(value, name))

const id = value => typeof value === 'string' && value.trim().length > 0 && value===value.trim()
const xyz = value => Array.isArray(value) && value.length === 3 && value.every(finite)
const plan = value => Array.isArray(value) && value.length === 4 && value.every(finite) && value[2]>0 && value[3]>0
const equalPoint = (a,b,dimensions=3) => a.slice(0,dimensions).every((x,i)=>x===b[i])
const containsPoint = (box,point) =>
  point[0]>=box[0] && point[0]<=box[0]+box[2] && point[1]>=box[1] && point[1]<=box[1]+box[3]
// Positive separation is strict. Touching surveyed occupied plans does not earn a dry boundary.
const separationMm = (a,b) => Math.max(b[0]-(a[0]+a[2]),a[0]-(b[0]+b[2]),b[1]-(a[1]+a[3]),a[1]-(b[1]+b[3]))
const uniqueStrings = value => Array.isArray(value) && value.length>0 && value.every(id) && new Set(value).size===value.length

/** Whole-domain topology is deliberately a separate, fail-closed screen from
 * local geometry. Survey coordinates must connect the actual occupied cuts;
 * distinct labels alone do not constitute distinct flood domains. */
function assessSurveyTopology({site,receiving,highLiner,lowLiner,flowsLps,survey,endpointErrorMm}) {
  const names=['high','low','north'], pairs=[['high','low'],['high','north'],['low','north']]
  const failures=[],holds=[],routeResults={},pairResults=[]
  const actualAnchor=(liner)=>[liner.endXMm,(liner.endYMm[0]+liner.endYMm[1])/2,liner.floorProfileXZMm.at(-1)[1]]
  const north=receiving?.north?.blockedOutletSpill
  const northPlan=north?.requiredContinuation
  const northBound=north?.farEndMaximumWater
  const northFaultReceiverStage=north?.maximumFaultedReceiverWater
  const anchorFor=(liner)=>({centreXYZMm:actualAnchor(liner),clearWidthMm:liner.endClearWidthMm,cut:'east-local-'+liner.id+'-terminal',
    axis:0,transverseOccupiedRangeMm:[liner.outerPlanXYMm[1][1],liner.outerPlanXYMm[2][1]]})
  const anchors={
    high:anchorFor(highLiner),low:anchorFor(lowLiner),
    north:plan(northPlan)&&finite(northBound)?
      {centreXYZMm:[northPlan[0]+northPlan[2]/2,northPlan[1]+northPlan[3],null],clearWidthMm:northPlan[2],cut:'native-north-continuation-end',
        axis:1,transverseOccupiedRangeMm:[northPlan[0],northPlan[0]+northPlan[2]]}:null,
  }
  // North's authored far-end maximum is an inclusive bound, separate from
  // the high/low free-discharge conditions. Its invert is not authored.
  const required={routeAnchors:anchors,northFarEndStageMaximumInclusiveZMm:finite(northBound)?northBound:null,
    northFaultReceiverStageReferenceZMm:finite(northFaultReceiverStage)?northFaultReceiverStage:null,
    northAuthoredCutInvertZMm:null,
    maximumAssignedFlowLps:Math.max(...flowsLps),pairs:pairs.map(p=>p.join(':')),
    componentRule:'Separate contiguous gravity reaches, occupied plans, canonical bodies, terminals and surcharge domains',
    cutRule:'Exact authored XY cut and occupied band; receiving bed below adverse cut water and positive free drop from authored crest after opposing endpoint errors (north invert unbound)',
    endpointErrorMm,
    crossingRule:'For each pair, a complete surface saddle above both maxima and external flood plus allowance, AND separately qualified subsurface isolation'}
  if(site==null) return {status:'withheld',requirements:required,routes:routeResults,pairs:pairResults,
    failures,holds:['SITE_TOPOLOGY_UNBOUND'],wholeRouteAdmission:'withheld',physicalHolds:['NORTH_CUT_INVERT_AND_DROP_UNQUALIFIED','SITE_ROUTE_SUPPORT_AND_RATING_UNQUALIFIED']}
  if(!site||!id(site.surveyRef)||typeof site.inventoryComplete!=='boolean'||!site.routes||!Array.isArray(site.pairs)||
    !nullable(site.northFarEndMaximumStageZMm)||!nullable(site.northFloodMaximumStageZMm)) throw new TypeError('Malformed receiving topology survey')
  if(!site.inventoryComplete) holds.push('SITE_TOPOLOGY_INVENTORY_INCOMPLETE')
  if(anchors.north===null||!finite(northFaultReceiverStage)) holds.push('SITE_NORTH_REFERENCE_UNBOUND')
  if(Object.keys(site.routes).some(name=>!names.includes(name))) throw new TypeError('Unknown receiving-site route')
  if(site.northFarEndMaximumStageZMm!==null&&finite(northBound)&&site.northFarEndMaximumStageZMm>northBound) failures.push('TERRITORY_NORTH_FAR_END_STAGE_EXCEEDED')
  if(site.northFloodMaximumStageZMm!==null&&site.northFarEndMaximumStageZMm!==null&&site.northFloodMaximumStageZMm<site.northFarEndMaximumStageZMm)
    failures.push('TERRITORY_NORTH_FLOOD_MAXIMUM_BELOW_FAR_END')
  const laneMax={high:survey.highFloodMaximumStageZMm,low:survey.lowFloodMaximumStageZMm,north:site.northFloodMaximumStageZMm}
  const mouthStage={high:survey.highFinalMaximumStageZMm,low:survey.lowFinalMaximumStageZMm,north:site.northFarEndMaximumStageZMm}
  const allowance=survey.additionalFloodAllowanceMm, external=survey.externalFloodMaximumStageZMm
  // North's native receiving basin, not just its later continuation, is a
  // candidate cross-domain saddle source in a fault. Keep that adverse
  // reference even if a later surveyed reach sits much lower.
  const pairMax={...laneMax,north:laneMax.north===null?null:finite(northFaultReceiverStage)?Math.max(laneMax.north,northFaultReceiverStage):laneMax.north}
  if([allowance,external,survey.highMouthMaximumStageZMm,survey.lowMouthMaximumStageZMm,...Object.values(laneMax),...Object.values(mouthStage)].some(v=>v===null)) holds.push('SITE_ROUTE_STAGE_OR_ALLOWANCE_UNBOUND')
  for(const name of names){
    const route=site.routes[name],prefix=name==='north'?'TERRITORY_NORTH':name.toUpperCase()
    if(route==null){holds.push('SITE_ROUTE_UNBOUND_'+name.toUpperCase());continue}
    if(!id(route.terminalBodyId)||!uniqueStrings(route.surchargeDomainIds)||!Array.isArray(route.segments)||route.segments.length===0)
      throw new TypeError('Malformed site route '+name)
    const rows=[],bodies=new Set(),components=new Set()
    let prior=null,minCapacity=null,minNonspillReserve=null,cutDropReserveMm=null,cutDepthReserveMm=null
    for(const seg of route.segments){
      if(!id(seg.physicalComponentId)||!id(seg.hydraulicBodyId)||(seg.ratingEvidenceRef!==null&&!id(seg.ratingEvidenceRef))||!xyz(seg.fromXYZMm)||!xyz(seg.toXYZMm)||!plan(seg.occupiedPlanMm)||
        !nullable(seg.minimumCapacityLps)||!nullable(seg.maximumAdverseStageZMm)||!nullable(seg.minimumNonspillCrestZMm)||
        (seg.minimumCapacityLps!==null&&seg.minimumCapacityLps<0)) throw new TypeError('Malformed finite receiving segment '+name)
      if(components.has(seg.physicalComponentId)) failures.push(prefix+'_SITE_REPEATED_PHYSICAL_COMPONENT')
      components.add(seg.physicalComponentId);bodies.add(seg.hydraulicBodyId)
      const anchor=anchors[name]
      if(prior===null&&anchor!==null){
        if(!equalPoint(anchor.centreXYZMm,seg.fromXYZMm,2)) failures.push(prefix+'_SITE_ROUTE_MISJOINS_AUTHORED_CUT')
        // The selected local end must free-discharge: the receiving bed is
        // below, not a fictitious continuous floor at the source crest.
        if(anchor.centreXYZMm[2]!==null){
          cutDropReserveMm=anchor.centreXYZMm[2]-seg.fromXYZMm[2]-2*endpointErrorMm
          if(cutDropReserveMm<=0) failures.push(prefix+'_SITE_CUT_ADVERSE_DROP_LOST')
        }
        if(mouthStage[name]!==null){
          cutDepthReserveMm=mouthStage[name]-seg.fromXYZMm[2]-endpointErrorMm
          if(cutDepthReserveMm<=0) failures.push(prefix+'_SITE_CUT_WATER_BELOW_ADVERSE_BED')
        }
        const transverse=1-anchor.axis
        if(seg.occupiedPlanMm[transverse]>anchor.transverseOccupiedRangeMm[0]||
          seg.occupiedPlanMm[transverse]+seg.occupiedPlanMm[transverse+2]<anchor.transverseOccupiedRangeMm[1])
          failures.push(prefix+'_SITE_CUT_OCCUPIED_BAND_SHORTFALL')
      }
      if(anchor!==null&&seg.occupiedPlanMm[anchor.axis]<anchor.centreXYZMm[anchor.axis]) failures.push(prefix+'_SITE_ROUTE_REENTERS_AUTHORED_CORRIDOR')
      if(prior!==null&&!equalPoint(prior,seg.fromXYZMm)) failures.push(prefix+'_SITE_ROUTE_DISCONTINUOUS')
      prior=seg.toXYZMm
      if(!containsPoint(seg.occupiedPlanMm,seg.fromXYZMm)||!containsPoint(seg.occupiedPlanMm,seg.toXYZMm)||
        Math.hypot(seg.toXYZMm[0]-seg.fromXYZMm[0],seg.toXYZMm[1]-seg.fromXYZMm[1])===0||
        seg.fromXYZMm[2]-seg.toXYZMm[2]<=2*endpointErrorMm) failures.push(prefix+'_SITE_REACH_NOT_CONTINUOUS_GRAVITY')
      const stage=seg.maximumAdverseStageZMm,crest=seg.minimumNonspillCrestZMm
      if([stage,crest,seg.minimumCapacityLps].some(v=>v===null)||!seg.ratingEvidenceRef) holds.push('SITE_REACH_RATING_OR_STAGE_UNBOUND_'+name.toUpperCase())
      if(seg.minimumCapacityLps!==null){
        minCapacity=minCapacity===null?seg.minimumCapacityLps:Math.min(minCapacity,seg.minimumCapacityLps)
        if(seg.minimumCapacityLps<required.maximumAssignedFlowLps) failures.push(prefix+'_SITE_REACH_CAPACITY_SHORTFALL')
      }
      if(stage!==null&&stage<Math.max(seg.fromXYZMm[2],seg.toXYZMm[2])) failures.push(prefix+'_SITE_STAGE_BELOW_REACH_BED')
      if(stage!==null&&laneMax[name]!==null&&stage>laneMax[name]) failures.push(prefix+'_SITE_FLOOD_MAXIMUM_BELOW_REACH_STAGE')
      if(rows.length===0&&stage!==null&&mouthStage[name]!==null&&stage<mouthStage[name]) failures.push(prefix+'_SITE_REACH_MAXIMUM_BELOW_CUT_STAGE')
      const known=[stage,laneMax[name],external].filter(v=>v!==null)
      const reserve=crest!==null&&known.length===3&&allowance!==null?crest-Math.max(...known)-allowance:null
      if(reserve!==null) minNonspillReserve=minNonspillReserve===null?reserve:Math.min(minNonspillReserve,reserve)
      if(crest!==null&&known.some(v=>v+(allowance??0)>=crest)) failures.push(prefix+'_SITE_REACH_NONSPILL_REACHED')
      rows.push({...seg,nonspillReserveMm:reserve})
    }
    if(route.segments.at(-1).hydraulicBodyId!==route.terminalBodyId) failures.push(prefix+'_SITE_TERMINAL_NOT_CONNECTED')
    routeResults[name]={terminalBodyId:route.terminalBodyId,surchargeDomainIds:route.surchargeDomainIds,physicalComponentIds:[...components],
      hydraulicBodyIds:[...bodies],segments:rows,minimumRatedCapacityLps:minCapacity,minimumNonspillReserveMm:minNonspillReserve,cutDropReserveMm,cutDepthReserveMm}
  }
  if(site.pairs.some(row=>!Array.isArray(row?.routes)||row.routes.length!==2||row.routes[0]===row.routes[1]||
    !row.routes.every(name=>names.includes(name))||!nullable(row.lowestSurfaceSaddleZMm)||
    !['separate','connected','unbound'].includes(row.subsurfaceConnection)||typeof row.complete!=='boolean'||
    (row.evidenceRef!==null&&!id(row.evidenceRef)))) throw new TypeError('Malformed cross-domain connection survey')
  const seenPairs=new Set()
  for(const p of pairs){
    const [a,b]=p,found=site.pairs.filter(row=>row.routes.includes(a)&&row.routes.includes(b))
    if(found.length>1) throw new TypeError('Duplicate cross-domain connection pair '+p.join(':'))
    const pair=found[0], A=routeResults[a],B=routeResults[b]
    const tags=p.join('_').toUpperCase()
    if(!pair||!pair.complete||!pair.evidenceRef||pair.lowestSurfaceSaddleZMm===null||pair.subsurfaceConnection==='unbound') holds.push('SITE_PAIR_CONNECTION_UNBOUND_'+tags)
    if(pair) seenPairs.add(pair)
    const upstreamMouth={high:survey.highMouthMaximumStageZMm,low:survey.lowMouthMaximumStageZMm,north:null}
    const known=[pairMax[a],pairMax[b],external,mouthStage[a],mouthStage[b],upstreamMouth[a],upstreamMouth[b],...(p.includes('north')&&finite(northFaultReceiverStage)?[northFaultReceiverStage]:[]),...((A?.segments??[]).map(s=>s.maximumAdverseStageZMm)),...((B?.segments??[]).map(s=>s.maximumAdverseStageZMm))].filter(v=>v!==null)
    let saddleReserveMm=null,minimumOccupiedPlanSeparationMm=null
    if(pair&&pair.lowestSurfaceSaddleZMm!==null){
      if([pairMax[a],pairMax[b],external,allowance].every(v=>v!==null)) saddleReserveMm=pair.lowestSurfaceSaddleZMm-Math.max(pairMax[a],pairMax[b],external)-allowance
      if(known.some(v=>v+(allowance??0)>=pair.lowestSurfaceSaddleZMm)) failures.push('SHARED_SITE_SURFACE_SADDLE_REACHED_'+tags)
    }
    if(pair?.subsurfaceConnection==='connected') failures.push('SHARED_SITE_SUBSURFACE_CONNECTION_'+tags)
    if(A&&B){
      for(const key of ['physicalComponentIds','hydraulicBodyIds','surchargeDomainIds'])
        if(A[key].some(value=>B[key].includes(value))) failures.push('SHARED_SITE_'+key.toUpperCase()+'_'+tags)
      minimumOccupiedPlanSeparationMm=Math.min(...A.segments.flatMap(x=>B.segments.map(y=>separationMm(x.occupiedPlanMm,y.occupiedPlanMm))))
      if(minimumOccupiedPlanSeparationMm<=0) failures.push('SHARED_SITE_OCCUPIED_PLAN_TOUCH_OR_OVERLAP_'+tags)
    }
    pairResults.push({routes:p,saddleReserveMm,minimumOccupiedPlanSeparationMm,lowestSurfaceSaddleRequiredStrictlyAboveZMm:
      [pairMax[a],pairMax[b],external,allowance].every(v=>v!==null)?Math.max(pairMax[a],pairMax[b],external)+allowance:null})
  }
  if(seenPairs.size!==site.pairs.length) throw new TypeError('Unknown receiving-domain pair')
  return {status:failures.length?'rejected':holds.length?'withheld':'within-declared-site-envelope',requirements:required,routes:routeResults,pairs:pairResults,
    failures:[...new Set(failures)],holds:[...new Set(holds)],wholeRouteAdmission:'withheld',
    physicalHolds:['NORTH_CUT_INVERT_AND_DROP_UNQUALIFIED','SITE_ROUTE_SUPPORT_AND_RATING_UNQUALIFIED']}
}

/** Rebind potential ingress openings to the occupied HAD model. Earliest harm
 * is ordered by lower-bound equivalent WITNESS stage, never by unrelated sill
 * elevation. Unlisted joints/penetrations and unknown connectivity withhold. */
function assessHarmSurvey({site,had,witnessSource}){
  const failures=[],holds=[]
  const model=had?.model,raw=model?.openings?.GROUND,mark=witnessSource?.witness
  const markTop=range(mark?.markZRangeMm)&&nonnegative(mark.settingToleranceMm)?mark.markZRangeMm[1]+mark.settingToleranceMm:null
  let inventory=null
  if(Array.isArray(raw)&&finite(model.shell)){
    const exposed=raw.filter(o=>typeof o.wall==='string'&&(o.wall.startsWith('outer-')||o.wall.startsWith('court-')))
    if(exposed.some(o=>!id(o.id)||!finite(o.centre)||!positive(o.width))||new Set(exposed.map(o=>o.id)).size!==exposed.length)
      throw new TypeError('Malformed occupied HAD ingress inventory')
    inventory=exposed.map(o=>({id:o.id,wall:o.wall,centreMm:o.centre,rawWidthMm:o.width,
      finishedWidthMm:positive(o.finishedWidth)?o.finishedWidth:null,jambFinishEachMm:nonnegative(o.jambFinishEach)?o.jambFinishEach:null,
      authoredSillZMm:finite(o.sill)?o.sill:null}))
  }
  const portal=inventory?.find(o=>o.id===model?.outerServiceArch?.sourceOpening)
  const rawYMm=portal?[portal.centreMm-portal.rawWidthMm/2,portal.centreMm+portal.rawWidthMm/2]:null
  const finishedYMm=rawYMm&&portal.jambFinishEachMm!==null?
    [rawYMm[0]+portal.jambFinishEachMm,rawYMm[1]-portal.jambFinishEachMm]:null
  if(portal&&(!range(finishedYMm)||finishedYMm[1]-finishedYMm[0]!==portal.finishedWidthMm||
    !range(model.outerServiceArch.rawY)||!range(model.outerServiceArch.finishedY)||
    !equalPoint(rawYMm,model.outerServiceArch.rawY,2)||!equalPoint(finishedYMm,model.outerServiceArch.finishedY,2)))
    failures.push('FIRST_HARM_OCCUPIED_PORTAL_GEOMETRY_MISMATCH')
  const actualPortal=portal?{...portal,planeXMm:model.shell,rawYMm,finishedYMm,
    walkingDeckZMm:finite(had?.renewal?.operatorDeckZ)?had.renewal.operatorDeckZ:null}:null
  const requirements={sourceOpeningInventory:inventory,actualServicePortal:actualPortal,adverseWitnessMarkUpperZMm:markTop,
    ordering:'For every connected opening, minimum equivalent witness stage at entry less allowance; strict minimum above adverse witness mark',
    additionalRequired:'Inventory of all susceptible joints, penetrations and connected spill paths; path IDs and equivalent stages are declared evidence, not a solved connected hydraulic graph or global conclusion from opening sill alone'}
  if(site==null) return {status:failures.length?'rejected':'withheld',requirements,firstKnownConnected:null,firstConnected:null,openings:[],failures,holds:['FIRST_HARM_SURVEY_UNBOUND']}
  if(!id(site.surveyRef)||typeof site.inventoryComplete!=='boolean'||!Array.isArray(site.openings)||!Array.isArray(site.additionalEntryPaths))
    throw new TypeError('Malformed first-harm survey')
  if(!site.inventoryComplete) holds.push('FIRST_HARM_INVENTORY_INCOMPLETE')
  if(!inventory||!actualPortal||markTop===null) holds.push('FIRST_HARM_OCCUPIED_SOURCE_OR_MARK_UNBOUND')
  const actualById=new Map((inventory??[]).map(row=>[row.id,row])),seen=new Set(),openings=[]
  function addOpening(row,authored){
    if(!id(row.id)||seen.has(row.id)||!['connected','isolated','unbound'].includes(row.connection)||
      !nullable(row.thresholdZMm)||!nullable(row.equivalentWitnessStageAtEntryLowerZMm)||!nullable(row.additionalAllowanceMm)||
      (row.additionalAllowanceMm!==null&&row.additionalAllowanceMm<0)||
      (row.evidenceRef!==null&&!id(row.evidenceRef))||(row.hydraulicPathId!==null&&!id(row.hydraulicPathId))) throw new TypeError('Malformed first-harm opening survey')
    seen.add(row.id)
    if(authored){
      if(row.wall!==authored.wall||row.centreMm!==authored.centreMm||row.rawWidthMm!==authored.rawWidthMm||row.finishedWidthMm!==authored.finishedWidthMm||
        row.authoredSillZMm!==authored.authoredSillZMm||row.jambFinishEachMm!==authored.jambFinishEachMm) failures.push('FIRST_HARM_STALE_OCCUPIED_OPENING_GEOMETRY')
      if(row.thresholdZMm!==null&&authored.authoredSillZMm!==null&&row.thresholdZMm>authored.authoredSillZMm)
        failures.push('FIRST_HARM_THRESHOLD_EXCEEDS_AUTHORED_SILL')
    }else if(!xyz(row.entryXYZMm)) throw new TypeError('Additional harmful entry requires a surveyed XYZ location')
    if(row.connection==='unbound'||!row.evidenceRef||
      (row.connection==='connected'&&([row.thresholdZMm,row.equivalentWitnessStageAtEntryLowerZMm,row.additionalAllowanceMm].some(v=>v===null)||!row.hydraulicPathId)))
      holds.push('FIRST_HARM_OPENING_PATH_OR_THRESHOLD_UNBOUND_'+row.id)
    const adverseEquivalentZMm=row.connection==='connected'&&row.equivalentWitnessStageAtEntryLowerZMm!==null?
      row.equivalentWitnessStageAtEntryLowerZMm-(row.additionalAllowanceMm??0):null
    const reserveMm=adverseEquivalentZMm!==null&&row.additionalAllowanceMm!==null&&markTop!==null?adverseEquivalentZMm-markTop:null
    // Missing allowance/evidence is not a reason to conceal a known failure.
    if(adverseEquivalentZMm!==null&&markTop!==null&&adverseEquivalentZMm<=markTop) failures.push('FIRST_HARM_ENTRY_BEFORE_OR_AT_WITNESS')
    if(row.connection==='isolated'&&(row.hydraulicPathId!==null||row.equivalentWitnessStageAtEntryLowerZMm!==null)) failures.push('FIRST_HARM_ISOLATED_WITH_CONNECTED_PATH')
    openings.push({id:row.id,connection:row.connection,thresholdZMm:row.thresholdZMm,
      equivalentWitnessStageAtEntryLowerZMm:row.equivalentWitnessStageAtEntryLowerZMm,additionalAllowanceMm:row.additionalAllowanceMm,
      adverseEquivalentZMm,reserveMm,hydraulicPathId:row.hydraulicPathId})
  }
  for(const row of site.openings){
    if(inventory&&!actualById.has(row.id)) failures.push('FIRST_HARM_OPENING_NOT_IN_OCCUPIED_SOURCE')
    addOpening(row,actualById.get(row.id)??null)
  }
  if(inventory) for(const row of inventory) if(!seen.has(row.id)) holds.push('FIRST_HARM_OCCUPIED_OPENING_UNBOUND_'+row.id)
  for(const row of site.additionalEntryPaths){
    if(actualById.has(row.id)) throw new TypeError('Duplicate occupied and additional entry')
    addOpening(row,null)
  }
  const firstKnownConnected=openings.filter(row=>row.adverseEquivalentZMm!==null).sort((a,b)=>a.adverseEquivalentZMm-b.adverseEquivalentZMm||a.id.localeCompare(b.id))[0]??null
  if(firstKnownConnected===null) holds.push('FIRST_HARM_NO_CONNECTED_ENTRY_BOUND')
  // The older access scalar cannot silently overrule the full entry inventory.
  // Only compare it when the new inventory itself supplies a complete ordering;
  // legacy-only cases remain the historical access screen.
  const legacy=witnessSource?.survey?.firstConnectedHarmOpening
  if(legacy!=null&&firstKnownConnected!==null&&holds.length===0&&site.inventoryComplete&&(
    legacy.id!==firstKnownConnected.id||legacy.thresholdZMm!==firstKnownConnected.thresholdZMm||
    legacy.equivalentWitnessStageAtFirstHarmZMm!==firstKnownConnected.equivalentWitnessStageAtEntryLowerZMm||
    legacy.additionalAllowanceMm!==firstKnownConnected.additionalAllowanceMm||legacy.hydraulicPathId!==firstKnownConnected.hydraulicPathId))
    failures.push('FIRST_HARM_LEGACY_SCALAR_CONTRADICTS_INVENTORY')
  return {status:failures.length?'rejected':holds.length?'withheld':'within-declared-entry-envelope',requirements,
    firstKnownConnected,firstConnected:holds.length||failures.length?null:firstKnownConnected,openings,failures:[...new Set(failures)],holds:[...new Set(holds)]}
}


/** Pre-site twin-liner comparison. Compiler supplies mouth/profile/duty;
 * a finite declared scenario is not a site survey or adopted arrangement. */
export function assessEastGroundTerritories({ source, expectedDatum, candidate, schedule, flowsLps, nativeLowCapZMm,
  chamberWaterZMm, downstreamWaterZMm, failure = 'none', receiving = null, had = null, witnessSource = null }) {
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
  const requiredMouthHead=(result,declaredMouthStage,upperBound)=>result.inletHeadReserveMm===null?null:
    (declaredMouthStage===null?upperBound:Math.min(declaredMouthStage,upperBound))-result.inletHeadReserveMm
  const highMouthStageLowerExclusiveZMm=requiredMouthHead(highApron,downstreamWaterZMm,pairedHighBound)
  const lowMouthStageLowerExclusiveZMm=requiredMouthHead(lowApron,low.externalTailwaterZMm,pairedLowBound)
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
  // For the same duty, the mouth's surveyed maximum is also an adverse
  // ceiling on the inlet energy head credited to the local apron, not just
  // a high-water exclusion. Keep the original declared comparison intact
  // and independently re-screen it against tighter known site bounds.
  const tighter=(a,b)=>a===null?b:b===null?a:Math.min(a,b)
  const higher=(a,b)=>a===null?b:b===null?a:Math.max(a,b)
  const surveyApronRatings={
    high:survey.highMouthMaximumStageZMm===null&&survey.highFinalMaximumStageZMm===null?null:
      rateApron(highLiner,pairedHighBound,tighter(downstreamWaterZMm,survey.highMouthMaximumStageZMm),local.highStageZMm,
        higher(local.highFinalTailwaterZMm,survey.highFinalMaximumStageZMm)),
    low:survey.lowMouthMaximumStageZMm===null&&survey.lowFinalMaximumStageZMm===null?null:
      rateApron(lowLiner,pairedLowBound,tighter(low.externalTailwaterZMm,survey.lowMouthMaximumStageZMm),local.lowStageZMm,
        higher(local.lowFinalTailwaterZMm,survey.lowFinalMaximumStageZMm)),
  }
  for(const [i,name,mouthStage,liner,localStage] of [
    [0,'high',survey.highMouthMaximumStageZMm,highLiner,local.highStageZMm],
    [1,'low',survey.lowMouthMaximumStageZMm,lowLiner,local.lowStageZMm]]){
    const prefix=name.toUpperCase(),rating=surveyApronRatings[name]
    if(mouthStage!==null&&mouthStage<=liner.floorProfileXZMm[0][1]+error) surveyFailures.push(prefix+'_SURVEY_MOUTH_BELOW_ADVERSE_APRON_BED')
    if(maxima[i]!==null&&localStage!==null&&maxima[i]<localStage) surveyFailures.push(prefix+'_SURVEY_FLOOD_MAXIMUM_BELOW_DECLARED_APRON_STAGE')
    if(rating){
      surveyFailures.push(...rating.failures.map(code=>prefix+'_SURVEY_APRON_'+code.toUpperCase().replaceAll('-','_')))
      holds.push(...rating.holds.map(code=>prefix+'_SURVEY_APRON_'+code.toUpperCase().replaceAll('-','_')))
    }
  }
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
  const topology=assessSurveyTopology({site:source.siteTopology,receiving,highLiner,lowLiner,flowsLps,survey,endpointErrorMm:error})
  const firstHarm=assessHarmSurvey({site:source.firstHarmSurvey,had,witnessSource})
  failures.push(...topology.failures,...firstHarm.failures)
  holds.push(...topology.holds,...firstHarm.holds)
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
    survey:{status:surveyFailures.length?'rejected':surveyKeys.some(key=>survey[key]===null)||Object.values(surveyApronRatings).some(row=>row?.holds.length)?'withheld':'within-declared-envelope',
      requirements:{highMouthStageLowerExclusiveZMm,lowMouthStageLowerExclusiveZMm,
        highMouthStageUpperExclusiveZMm:pairedHighBound,lowMouthStageUpperExclusiveZMm:pairedLowBound,highFinalStageUpperExclusiveZMm:highFinalBound,lowFinalStageUpperExclusiveZMm:lowFinalBound,
        highNonspillCrestMinimumZMm:highLiner.crestMinimumZMm,lowNonspillCrestMinimumZMm:lowLiner.crestMinimumZMm,
        lowestReconnectionSaddleRequiredStrictlyAboveZMm:maxima.every(z=>z!==null)&&allowance!==null?Math.max(...maxima)+allowance:null,
        inequalities:['At assigned flow, survey mouth upper stage must also leave a positive rated apron inlet-head reserve','Hhigh(mouth)<high limit','Hlow(mouth)<low limit','Hhigh(local end)<high final limit','Hlow(local end)<low final limit','max(Hlane(max),Hexternal)+A<minimum liner crest','max(Hhigh,Hlow,Hexternal)+A<lowest complete reconnection saddle']},reserves,apronRatings:surveyApronRatings,inputs:survey,
      requiredPhysicalSurvey:['Complete gravity invert and rating from each open end to its own actual terminal; stage bound at the mouth including local apron losses',
        'Trace canonical identities for both routes and the separate north receiver through every terminal and surcharge domain; no common component, terminal or domain',
        'Survey all connecting saddles, underflow, groundwater and end bypasses across the whole flood extent; prove closed beds, joins and continuity']},
    topology,firstHarm,
    // Even a complete declared numerical envelope is a physical review candidate,
    // not permission to rely on an unsurveyed/uncertified receiving territory.
    siteAvailability:{high:'zero',low:'zero'},
    flowReplay,
    creditedAvailability:{high:highAvailable?'conditional':'zero',low:lowAvailable?'conditional':'zero'},
    failure,failures:[...new Set(failures)],holds:[...new Set(holds)],wholeRouteAdmission,independence:'withheld',warningBeforeHarm:'withheld',dryEscape:'withheld',siteAccepted:false,installedAccepted:false}
}
