import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {eastGround} from './east-ground-outfall.mjs'
import {assessEastGroundTerritories} from './east-ground-territories.mjs'
import {assessEastGroundTerritoryAccess} from './east-ground-territory-access.mjs'

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
// Lightweight method fixture, not an alternate saved compiler receipt. Read the
// exact authored source and reconstruct the same flush mouth coordinates.
const warning=read('./east-ground-warning.json')
const observation=read('./east-ground-warning-observation.json')
const had=read('../../had/studies/water-replan.json')
const source=read('./east-ground-territory-access.json')
const territorySource=read('./east-ground-territories.json')
const schedule=eastGround().wet
const flowsLps=schedule.flows.map(row=>row.flowLps)
const [startX,startBedZMm]=warning.highProfileXZMm.at(-1)
const [southY,northY]=warning.highLaneYRangeMm
const [chamberX,chamberY,chamberLength,chamberWidth]=warning.chamber.planMm
const [lowX,lowY,lowLength,lowWidth]=warning.ordinaryLanePlanMm
const outletXMm=chamberX+chamberLength,reach=warning.extendedReach
const endBedZMm=startBedZMm-reach.lengthMm/reach.fallDenominator
const candidate={
  outletXMm,terminalEdgeXyMm:[[outletXMm,southY],[outletXMm,southY+warning.outletClearWidthMm]],
  ordinaryLanePlanMm:warning.ordinaryLanePlanMm,
  channelPlanMm:[startX,southY,reach.lengthMm,northY-southY],
  chamberPlanMm:[chamberX,chamberY,chamberLength,chamberWidth],
  reach:{startBedZMm,endBedZMm,lengthMm:reach.lengthMm,clearWidthMm:reach.adverseClearWidthMm,
    maximumInletHeadZMm:reach.maximumInletHeadZMm},
  outletCrestZMm:endBedZMm,adverseOutletClearWidthMm:warning.adverseOutletClearWidthMm,
}
const deriveTerritory = (input=territorySource,failure='low-blocked',downstreamWaterZMm=-1800) => assessEastGroundTerritories({
  source:input,expectedDatum:warning.datum,candidate,schedule,flowsLps,nativeLowCapZMm:schedule.tail,
  chamberWaterZMm:-1663,downstreamWaterZMm,failure,
})
const access=(accessSource=source,territory=deriveTerritory())=>assessEastGroundTerritoryAccess({
  source:accessSource,observation,warning,had,localTerritories:territory.local,
  lowBreak:territory.hydraulics.low.breakBay,lowProfileXZMm:territory.hydraulics.low.profileXZMm,receivingSurvey:territory.survey,
  mouths:{high:{xMm:outletXMm,yRangeMm:[southY,southY+warning.outletClearWidthMm],
    freeDischargeStageUpperExclusiveZMm:territory.survey.requirements.highMouthStageUpperExclusiveZMm},
    low:{xMm:lowX+lowLength,yRangeMm:[lowY,lowY+lowWidth],
      freeDischargeStageUpperExclusiveZMm:territory.survey.requirements.lowMouthStageUpperExclusiveZMm}},
  highStageLimitsExclusiveZMm:[territory.hydraulics.high.minimumChamberStageExclusiveZMm,territory.hydraulics.high.maximumChamberStageExclusiveZMm],
  lowTerminalBedZMm:territory.hydraulics.low.profileXZMm.at(-1)[1],
  highTerminalBedZMm:territory.hydraulics.high.profileXZMm.at(-1)[1],
})
const mutate=(obj,change)=>{const clone=structuredClone(obj);change(clone);return clone}
const approximate=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-3,`${value} differs from ${expected}`)

test('actual finite mouth and liner derivation retain independent bounded dry-access geometry',()=>{
  const t=deriveTerritory(),r=access(source,t)
  assert.equal(t.comparisonStatus,'within-declared-local-geometry-and-screens')
  assert.equal(r.status,'within-declared-comparison',JSON.stringify(r.failures))
  assert.deepEqual(r.failures,[])
  assert.equal(r.warningBeforeHarm,'withheld');assert.equal(r.dryEscape,'withheld')
  assert.equal(r.dry.minimumStandingZMm,-1200);assert.equal(r.dry.reserveMm,300)
  assert.equal(r.dry.localLinerSeparationMm,125);assert.equal(r.dry.localLinerCrestHeadroomMm,395)
  approximate(r.sight.guardReserveMm,5.42471042);approximate(r.sight.coverReserveMm,3.61769352)
  approximate(r.witness.faultReserveMm,1.309239);assert.equal(r.witness.normalReserveMm,1)
  for(const id of ['high','low']){
    assert.equal(r.clearing[id].extractionClearMm,35)
    assert.equal(r.clearing[id].guardClearMm,50)
    assert.equal(r.clearing[id].handReachMm,575)
    assert.equal(r.geometry.bays[id].coverSweepBoxMm[2],-1200)
    assert.equal(r.geometry.bays[id].coverSweepBoxMm[5],635)
  }
  assert.equal(r.pavilion.interfaceBandSeparationMm,150)
  approximate(r.clearing.low.toolReachMm,2247.7886911)
})

test('covered hatch rotation cannot capture the operator or claim the dry bypass',()=>{
  const blocked=access(mutate(source,a=>{a.bays.high.hatchPlanMm[2]+=50}))
  assert.equal(blocked.status,'rejected')
  assert.ok(blocked.failures.includes('COVER_ROTATION_OBSTRUCTED_HIGH'))
  assert.ok(blocked.failures.includes('OPERATOR_OR_APPROACH_BLOCKED_HIGH'))
  const uncaptured=access(mutate(source,a=>{a.handling.coverCaptured=false}))
  assert.ok(uncaptured.failures.includes('UNCONTROLLED_OPENING_OR_CAPTURE'))
})

test('actual survey dry equality fails without withdrawing the separate comparison margins',()=>{
  const r=access(mutate(source,a=>{a.survey.connectedFloodStageUpperZMm=-1300;a.survey.applicableFloodAllowanceMm=100}))
  assert.equal(r.surveyEnvelope.reserves.dryFloodMm,0)
  assert.equal(r.dry.reserveMm,300)
  assert.ok(r.failures.includes('SURVEY_DRY_RETREAT_FLOODED'))
  const below=access(mutate(source,a=>{a.survey.connectedFloodStageUpperZMm=-1301;a.survey.applicableFloodAllowanceMm=100}))
  assert.equal(below.surveyEnvelope.reserves.dryFloodMm,1)
  assert.equal(below.status,'within-declared-comparison')
  assert.equal(below.dryEscape,'withheld')
})

test('changed actual liner geometry invalidates an end-bearing even if the staff deck is untouched',()=>{
  const changed=deriveTerritory(mutate(territorySource,s=>{s.local.highSouthShiftMm+=125}))
  assert.equal(Math.min(...changed.local.high.outerPlanXYMm.map(p=>p[1])),5500)
  const r=access(source,changed)
  assert.equal(r.dry.localLinerSeparationMm,0)
  assert.ok(r.failures.includes('DECK_BEARING_ENCROACHES_LOCAL_LINER_HIGH'))
  assert.equal(r.status,'rejected')
})


test('rated two apron controls retain exact mouth/final bounds; shallow 50 mm drops fail',()=>{
  const r=deriveTerritory(),q=r.survey.requirements
  assert.equal(q.highMouthStageUpperExclusiveZMm,-1760)
  assert.equal(q.lowMouthStageUpperExclusiveZMm,-1928)
  assert.equal(q.highFinalStageUpperExclusiveZMm,-1930)
  assert.equal(q.lowFinalStageUpperExclusiveZMm,-2098)
  assert.equal(q.highNonspillCrestMinimumZMm,-1725)
  assert.equal(q.lowNonspillCrestMinimumZMm,-1893)
  assert.equal(r.hydraulics.highApron.status,'within-declared-screen')
  assert.equal(r.hydraulics.lowApron.status,'within-declared-screen')
  for(const id of ['high','low']) assert.ok(r.hydraulics.shallowApronRejection[id].failures.includes('no-chamber-stage-window'))
  assert.equal(r.hydraulics.lowAlternatives.continuousShallow.hydraulics.status,'within-declared-screen')
  assert.equal(r.wholeRouteAdmission,'withheld')
})

test('ordinary, blocked branch and shared obstruction availability are distinct; tail equality rejects',()=>{
  assert.deepEqual(deriveTerritory(territorySource,'none').creditedAvailability,{high:'conditional',low:'conditional'})
  assert.deepEqual(deriveTerritory(territorySource,'low-blocked').creditedAvailability,{high:'conditional',low:'zero'})
  assert.deepEqual(deriveTerritory(territorySource,'high-blocked').creditedAvailability,{high:'zero',low:'conditional'})
  const shared=deriveTerritory(territorySource,'shared-obstruction',-1739)
  assert.deepEqual(shared.creditedAvailability,{high:'zero',low:'zero'})
  assert.ok(shared.failures.includes('SHARED_TERRITORY_OBSTRUCTION'))
  const mouth=deriveTerritory(territorySource,'low-blocked',-1760)
  assert.ok(mouth.failures.includes('HIGH_TERMINAL_TAILWATER_SUBMERGES_OUTLET'))
  assert.deepEqual(mouth.creditedAvailability,{high:'zero',low:'zero'})
  const final=deriveTerritory(mutate(territorySource,s=>{s.survey.lowFinalMaximumStageZMm=-2098}),'none')
  assert.equal(final.survey.reserves.lowFinalMm,0)
  assert.ok(final.failures.includes('LOW_FINAL_TAIL_FLOODED'))
  assert.deepEqual(final.creditedAvailability,{high:'conditional',low:'zero'})
})

test('separate survey stages cannot hide a saddle or contradict their own maximum',()=>{
  const resolved=mutate(territorySource,s=>Object.assign(s.survey,{
    highMouthMaximumStageZMm:-1800,lowMouthMaximumStageZMm:-1950,
    highFinalMaximumStageZMm:-1950,lowFinalMaximumStageZMm:-2120,
    highFloodMaximumStageZMm:-1800,lowFloodMaximumStageZMm:-1950,externalFloodMaximumStageZMm:-2000,
    additionalFloodAllowanceMm:25,lowestReconnectionSaddleZMm:-1775,
  }))
  const equal=deriveTerritory(resolved,'none')
  assert.equal(equal.survey.reserves.reconnectionSaddleMm,0)
  assert.ok(equal.failures.includes('SHARED_TERRITORY_SADDLE_REACHED'))
  assert.deepEqual(equal.creditedAvailability,{high:'zero',low:'zero'})
  const separated=deriveTerritory(mutate(resolved,s=>{s.survey.lowestReconnectionSaddleZMm=-1774}))
  assert.equal(separated.survey.reserves.reconnectionSaddleMm,1)
  assert.equal(separated.survey.reserves.highNonspillMm,50)
  assert.equal(separated.survey.reserves.lowNonspillMm,32)
  assert.equal(separated.siteAccepted,false)
  assert.equal(separated.independence,'withheld')
  const contradictory=deriveTerritory(mutate(territorySource,s=>{
    s.survey.highFloodMaximumStageZMm=-2000;s.survey.highFinalMaximumStageZMm=-1950
  }))
  assert.ok(contradictory.failures.includes('HIGH_FLOOD_MAXIMUM_BELOW_FINAL'))
})

test('new stations use finite native break and terminal geometry without opening permanent bypass',()=>{
  const r=access(), e=r.extendedClearing
  assert.equal(e.status,'conditional-local-comparison')
  assert.equal(e.physicalAdmission,'withheld')
  assert.equal(e.stations.break.geometry.deckTopZMm,0)
  assert.deepEqual(e.stations.break.geometry.captureCentreXRangeMm,[16800,18000])
  assert.equal(e.stations.break.comparison.knownHighestCrestZMm,-1553)
  assert.equal(e.stations.break.comparison.knownLowestUndersideZMm,-180)
  assert.equal(e.stations.break.comparison.nominalTransitReserveMm,1013)
  assert.equal(e.stations.break.comparison.westSeatAdverseReserveMm,40)
  assert.equal(e.stations.break.comparison.eastSeatAdverseReserveMm,90)
  assert.ok(e.stations.break.geometry.captureBedRangeZMm[0]<-1893)
  assert.ok(e.stations.break.geometry.captureBedRangeZMm[1]>-1753)
  for(const id of ['high','low']){
    const s=e.stations[id]
    assert.equal(s.geometry.deckTopZMm,-1200)
    assert.equal(s.geometry.platformPlanMm[0],21900)
    assert.ok(s.geometry.hatchPlanMm[0]>21900)
    assert.equal(s.comparison.knownLowestUndersideZMm,-1350)
    assert.equal(s.requirements.minimumEffectiveTransitHeightExclusiveMm,260)
    assert.equal(s.admission,'withheld')
    assert.ok(s.survey.missingFields.includes('inspectionCaptureReleaseEvidenceId'))
  }
  approximate(e.stations.high.comparison.nominalTransitReserveMm,11.125)
  approximate(e.stations.low.comparison.nominalTransitReserveMm,179.125)
  assert.equal(e.stations.high.comparison.historicalBareCutReserveMm,25)
  assert.equal(e.stations.high.geometry.representativeBedZMm,-1925)
  assert.equal(e.stations.low.geometry.representativeBedZMm,-2093)
  assert.equal(r.onwardRoute.status,'withheld')
})

test('guide equality, old deck and lost capture control reject the extra clearing comparison',()=>{
  const equality=access(mutate(source,a=>{a.extendedClearing.captureAndGuide.trialStationaryIntrusionMm=111.125}))
  assert.equal(equality.extendedClearing.stations.high.comparison.nominalTransitReserveMm,0)
  assert.ok(equality.failures.includes('EXTENDED_CLEARING_NO_TRANSIT_WINDOW_HIGH'))
  assert.equal(equality.extendedClearing.status,'rejected')
  const prior=access(mutate(source,a=>{a.stair.riserCount=9;a.workDeck.planMm=[19600,5450,2300,3800]}))
  assert.ok(prior.failures.includes('EXTENDED_CLEARING_NO_TRANSIT_WINDOW_HIGH'))
  const capture=access(mutate(source,a=>{a.extendedClearing.captureAndGuide.continuousPositiveCapture=false}))
  assert.ok(capture.failures.includes('EXTENDED_CLEARING_GUIDE_OR_CAPTURE_UNCONTROLLED'))
  assert.equal(capture.extendedClearing.status,'rejected')
})

// Keep the nominal, source-derived, swept path fixed. A newly measured positive
// clearance elsewhere in the section does not prove that particular path fits.
test('unset surveyed guide retains the drawn allowance, not a fictional zero intrusion',()=>{
  const r=access(),e=r.extendedClearing
  assert.equal(e.status,'conditional-local-comparison')
  assert.equal(e.physicalAdmission,'withheld')
  for(const id of ['break','high','low']){
    const s=e.stations[id]
    assert.ok(s.survey.missingFields.includes('stationaryGuideIntrusionMm'))
    assert.equal(s.survey.transitReserveMm,s.comparison.nominalTransitReserveMm)
    assert.deepEqual(s.requirements.surveyedTransitBottomRangeExclusiveZMm,s.comparison.nominalTransitBottomRangeExclusiveZMm)
    assert.equal(s.admission,'withheld')
  }
  assert.equal(e.stations.high.survey.transitReserveMm,11.125)
  assert.equal(e.stations.high.comparison.transitBottomZMm,-1685.5625)
})

test('positive surveyed height cannot certify the fixed nominal sweep outside its strict interval',()=>{
  const baseline=access().extendedClearing.stations.high
  const cases=[
    {name:'positive interval entirely above nominal',site:{maximumInterveningSolidCrestZMm:-1715,stationaryGuideIntrusionMm:100},
      range:[-1685,-1680],reserve:5},
    {name:'lower equality',site:{maximumInterveningSolidCrestZMm:-1685.5625-30,stationaryGuideIntrusionMm:100},
      range:[-1685.5625,-1680],reserve:5.5625},
    {name:'upper equality',site:{stationaryGuideIntrusionMm:105.5625},
      range:[-1691.125,-1685.5625],reserve:5.5625},
    {name:'upper equality with nominal guide allowance when unset',site:{minimumOverheadUndersideZMm:-1355.5625},
      range:[-1691.125,-1685.5625],reserve:5.5625},
  ]
  for(const {name,site,range,reserve} of cases){
    const r=access(mutate(source,a=>Object.assign(a.survey.extendedClearing.high,site)))
    const e=r.extendedClearing,s=e.stations.high
    assert.equal(r.status,'rejected',name)
    assert.equal(e.status,'rejected',name)
    assert.equal(s.survey.transitReserveMm,reserve,name)
    assert.deepEqual(s.requirements.surveyedTransitBottomRangeExclusiveZMm,range,name)
    assert.ok(r.failures.includes('SURVEY_EXTENDED_CLEARING_NOMINAL_TRANSIT_OUTSIDE_SURVEY_HIGH'),name)
    assert.ok(!r.failures.includes('SURVEY_EXTENDED_CLEARING_TRANSIT_CLOSED_HIGH'),name)
    assert.deepEqual(s.geometry,baseline.geometry,name)
    assert.deepEqual(s.comparison,baseline.comparison,name)
    assert.equal(e.physicalAdmission,'withheld',name)
    assert.equal(s.admission,'withheld',name)
  }
})

test('compatible surveyed interval admits the unchanged nominal sweep as conditional only',()=>{
  const baseline=access().extendedClearing.stations.high
  const r=access(mutate(source,a=>Object.assign(a.survey.extendedClearing.high,{
    maximumInterveningSolidCrestZMm:-1716,stationaryGuideIntrusionMm:104,
  }))),e=r.extendedClearing,s=e.stations.high
  assert.deepEqual(s.requirements.surveyedTransitBottomRangeExclusiveZMm,[-1686,-1684])
  assert.equal(s.survey.transitReserveMm,2)
  assert.equal(r.status,'within-declared-comparison')
  assert.equal(e.status,'conditional-local-comparison')
  assert.ok(!r.failures.includes('SURVEY_EXTENDED_CLEARING_NOMINAL_TRANSIT_OUTSIDE_SURVEY_HIGH'))
  assert.deepEqual(s.geometry,baseline.geometry)
  assert.deepEqual(s.comparison,baseline.comparison)
  assert.equal(e.physicalAdmission,'withheld')
  assert.equal(s.admission,'withheld')
})

test('finite guard, supports, probe stroke and actual terminal transfer corridor reject exact negatives',()=>{
  const guard=access(mutate(source,a=>{a.extendedClearing.break.stanceXYMm[0]=19180}))
  assert.ok(guard.failures.includes('EXTENDED_CLEARING_DRY_APPROACH_BLOCKED_BREAK'))
  const beam=access(mutate(source,a=>{a.extendedClearing.terminals.high.endBeamDepthBelowDeckMm+=12}))
  assert.ok(beam.failures.includes('EXTENDED_CLEARING_NO_TRANSIT_WINDOW_HIGH'))
  const site=access(mutate(source,a=>{
    const s=a.survey.extendedClearing.high
    s.captureCorridorClearPlanMm=[21120,5800,1272,610]
    s.minimumQualifiedHorizontalGuideTravelMm=900
    s.minimumQualifiedVerticalInspectionStrokeMm=200
    s.maximumCapturedLoadKg=30
    s.minimumQualifiedGuideCapacityKg=30
    s.connectedStandingFloodStageUpperZMm=-1300
    s.standingFloodAllowanceMm=100
  }))
  for(const code of ['CORRIDOR_TOO_NARROW','GUIDE_TRAVEL_SHORT','INSPECTION_STROKE_SHORT','CAPTURE_CAPACITY_INSUFFICIENT','STANDING_FLOODED'])
    assert.ok(site.failures.includes('SURVEY_EXTENDED_CLEARING_'+code+'_HIGH'),code)
  const surveyed=access(mutate(source,a=>{a.survey.extendedClearing.high.stationaryGuideIntrusionMm=111.125}))
  assert.equal(surveyed.extendedClearing.stations.high.survey.transitReserveMm,0)
  assert.ok(surveyed.failures.includes('SURVEY_EXTENDED_CLEARING_TRANSIT_CLOSED_HIGH'))
})

test('surveyed dry onward route binds exact retained release anchor and every connected segment',()=>{
  const segment={startXYZMm:[13100,7775,0],endXYZMm:[12000,7775,0],minimumWalkingSurfaceZMm:0,connectedFloodStageUpperZMm:-200,
    applicableFloodAllowanceMm:100,clearWidthMm:900,minimumHeadroomMm:2000,intersectsWetReceiver:false,usesPavilionPedestrianRoute:false,surveyPathId:'synthetic-path-01'}
  const survey={minimumWalkingSurfaceZMm:0,connectedFloodStageUpperZMm:-200,applicableFloodAllowanceMm:100,continuousToDryGround:true,
    dryGroundEvidenceId:'synthetic-refuge-not-a-real-site',dryRefugeXYZMm:[12000,7775,0],segments:[segment]}
  const candidate=access(mutate(source,a=>{a.survey.onwardDryGrade=survey}))
  assert.equal(candidate.onwardRoute.status,'within-declared-survey-chain')
  assert.equal(candidate.onwardRoute.minimumDryReserveMm,100)
  assert.equal(candidate.dryEscape,'withheld')
  const gap=access(mutate(source,a=>{a.survey.onwardDryGrade={...survey,segments:[{...segment,startXYZMm:[13099,7775,0]}]}}))
  assert.ok(gap.failures.includes('SURVEY_ONWARD_ROUTE_CHAIN_REJECTED'))
  const flooded=access(mutate(source,a=>{a.survey.onwardDryGrade={...survey,segments:[{...segment,connectedFloodStageUpperZMm:-100}]}}))
  assert.ok(flooded.failures.includes('SURVEY_ONWARD_ROUTE_CHAIN_REJECTED'))
})
