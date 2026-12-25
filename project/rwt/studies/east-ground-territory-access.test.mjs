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
  assert.equal(r.status,'within-declared-comparison')
  assert.deepEqual(r.failures,[])
  assert.equal(r.warningBeforeHarm,'withheld');assert.equal(r.dryEscape,'withheld')
  assert.equal(r.dry.minimumStandingZMm,-1350);assert.equal(r.dry.reserveMm,150)
  assert.equal(r.dry.localLinerSeparationMm,125);assert.equal(r.dry.localLinerCrestHeadroomMm,245)
  approximate(r.sight.guardReserveMm,5.42471042);approximate(r.sight.coverReserveMm,3.61769352)
  approximate(r.witness.faultReserveMm,1.309239);assert.equal(r.witness.normalReserveMm,1)
  for(const id of ['high','low']){
    assert.equal(r.clearing[id].extractionClearMm,35)
    assert.equal(r.clearing[id].guardClearMm,50)
    assert.equal(r.clearing[id].handReachMm,575)
    assert.equal(r.geometry.bays[id].coverSweepBoxMm[2],-1350)
    assert.equal(r.geometry.bays[id].coverSweepBoxMm[5],635)
  }
  assert.equal(r.pavilion.interfaceBandSeparationMm,150)
  approximate(r.clearing.low.toolReachMm,2103.1295728)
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
  const r=access(mutate(source,a=>{a.survey.connectedFloodStageUpperZMm=-1450;a.survey.applicableFloodAllowanceMm=100}))
  assert.equal(r.surveyEnvelope.reserves.dryFloodMm,0)
  assert.equal(r.dry.reserveMm,150)
  assert.ok(r.failures.includes('SURVEY_DRY_RETREAT_FLOODED'))
  const below=access(mutate(source,a=>{a.survey.connectedFloodStageUpperZMm=-1451;a.survey.applicableFloodAllowanceMm=100}))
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
