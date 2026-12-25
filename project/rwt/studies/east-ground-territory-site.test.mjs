import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {eastGround} from './east-ground-outfall.mjs'
import {assessEastGroundTerritories} from './east-ground-territories.mjs'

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
const receiving=read('./selected-receiving-interface.json')
const replay=(authored=territorySource,overrides={})=>assessEastGroundTerritories({source:authored,candidate,schedule,flowsLps,receiving,had,witnessSource:source,
  expectedDatum:warning.datum,nativeLowCapZMm:schedule.tail,chamberWaterZMm:-1663,downstreamWaterZMm:-1800,...overrides})
const held=replay()
const mark=held.firstHarm.requirements.adverseWitnessMarkUpperZMm
const mutate=(source,edit)=>{const s=structuredClone(source);edit(s);return s}
const trial=structuredClone(territorySource)
// Deliberately synthetic survey input to exercise inequalities, not actual site coordinates.
Object.assign(trial.survey,{highMouthMaximumStageZMm:-1800,lowMouthMaximumStageZMm:-1950,highFinalMaximumStageZMm:-1950,
  lowFinalMaximumStageZMm:-2120,highFloodMaximumStageZMm:-1800,lowFloodMaximumStageZMm:-1950,externalFloodMaximumStageZMm:-2300,
  additionalFloodAllowanceMm:25,lowestReconnectionSaddleZMm:-1774})
const anchor=held.topology.requirements.routeAnchors
const segment=(name,fromXYZMm,toXYZMm,occupiedPlanMm,maximumAdverseStageZMm,minimumNonspillCrestZMm)=>({
  physicalComponentId:name+'-component',hydraulicBodyId:name+'-body',ratingEvidenceRef:'synthetic-rating',
  fromXYZMm,toXYZMm,occupiedPlanMm,maximumAdverseStageZMm,minimumNonspillCrestZMm,minimumCapacityLps:Math.max(...flowsLps)})
const route=(name,seg)=>({terminalBodyId:seg.hydraulicBodyId,surchargeDomainIds:[name+'-domain'],segments:[seg]})
trial.siteTopology={
  surveyRef:'synthetic - not a site',inventoryComplete:true,
  routes:{
    high:route('high',segment('high',[anchor.high.centreXYZMm[0],anchor.high.centreXYZMm[1],-2000],
      [22300,anchor.high.centreXYZMm[1],-2220],[21300,5625,1000,900],-1950,-1700)),
    low:route('low',segment('low',[anchor.low.centreXYZMm[0],anchor.low.centreXYZMm[1],-2200],
      [22300,anchor.low.centreXYZMm[1],-2400],[21300,7175,1000,600],-2120,-1850)),
    north:route('north',segment('north',[anchor.north.centreXYZMm[0],anchor.north.centreXYZMm[1],-1250],
      [5000,17650,-1400],[4250,16650,1500,1000],-1000,-700)),
  },
  northFarEndMaximumStageZMm:-1000,northFloodMaximumStageZMm:-900,
  pairs:[{routes:['high','low'],lowestSurfaceSaddleZMm:-1774},{routes:['high','north'],lowestSurfaceSaddleZMm:-624},
    {routes:['low','north'],lowestSurfaceSaddleZMm:-624}].map(p=>({...p,complete:true,evidenceRef:'synthetic-pair',subsurfaceConnection:'separate'}))
}
trial.firstHarmSurvey={
  surveyRef:'synthetic - not a site',inventoryComplete:true,additionalEntryPaths:[],
  openings:held.firstHarm.requirements.sourceOpeningInventory.map(o=>({id:o.id,wall:o.wall,centreMm:o.centreMm,rawWidthMm:o.rawWidthMm,finishedWidthMm:o.finishedWidthMm,authoredSillZMm:o.authoredSillZMm,jambFinishEachMm:o.jambFinishEachMm,
    connection:o.id==='east-outdoor-water-portal'?'connected':'isolated',thresholdZMm:o.id==='east-outdoor-water-portal'?-1:o.authoredSillZMm,
    equivalentWitnessStageAtEntryLowerZMm:o.id==='east-outdoor-water-portal'?mark+11:null,
    additionalAllowanceMm:o.id==='east-outdoor-water-portal'?10:null,evidenceRef:'synthetic-entry-trace',
    hydraulicPathId:o.id==='east-outdoor-water-portal'?'synthetic-wet-path':null})),
}
test('actual source anchors and ingress inventory surface missing site facts, never infer arch sill from deck',()=>{
  assert.equal(held.topology.status,'withheld');assert.deepEqual(held.siteAvailability,{high:'zero',low:'zero'})
  assert.deepEqual(anchor.high.centreXYZMm,[21300,6075,-1925]);assert.deepEqual(anchor.high.transverseOccupiedRangeMm,[5625,6525])
  assert.deepEqual(anchor.low.centreXYZMm,[21300,7475,-2093]);assert.deepEqual(anchor.north.centreXYZMm,[5000,16650,null])
  assert.equal(held.topology.requirements.northFarEndStageMaximumInclusiveZMm,-1000)
  assert.equal(held.topology.requirements.northFaultReceiverStageReferenceZMm,-650)
  assert.equal(held.topology.requirements.northAuthoredCutInvertZMm,null)
  const p=held.firstHarm.requirements.actualServicePortal
  assert.equal(p.id,'east-outdoor-water-portal');assert.equal(p.planeXMm,12000)
  assert.deepEqual(p.finishedYMm,[6300,7500]);assert.equal(p.authoredSillZMm,null);assert.equal(p.walkingDeckZMm,0)
  assert.equal(mark,-1695);assert.equal(held.firstHarm.firstConnected,null)
})
test('complete declared synthetic topology and entry envelope can screen but cannot grant site admission',()=>{
  const r=replay(trial)
  assert.equal(r.topology.status,'within-declared-site-envelope',JSON.stringify(r.topology.failures))
  assert.equal(r.firstHarm.status,'within-declared-entry-envelope',JSON.stringify(r.firstHarm.failures))
  assert.equal(r.firstHarm.firstConnected.id,'east-outdoor-water-portal')
  assert.equal(r.firstHarm.firstConnected.reserveMm,1)
  assert.equal(r.topology.routes.high.cutDropReserveMm,65)
  assert.equal(r.topology.routes.high.cutDepthReserveMm,45)
  assert.equal(r.topology.routes.north.cutDropReserveMm,null)
  assert.ok(r.topology.physicalHolds.includes('NORTH_CUT_INVERT_AND_DROP_UNQUALIFIED'))
  assert.equal(r.topology.pairs[0].minimumOccupiedPlanSeparationMm,650)
  assert.equal(r.topology.pairs[0].saddleReserveMm,1)
  assert.equal(r.topology.pairs[1].lowestSurfaceSaddleRequiredStrictlyAboveZMm,-625)
  assert.equal(r.topology.pairs[1].saddleReserveMm,1)
  assert.deepEqual(r.siteAvailability,{high:'zero',low:'zero'});assert.equal(r.wholeRouteAdmission,'withheld')
})
test('site route must begin on actual cut, with full band, sufficient free drop, adverse fall and capacity',()=>{
  const change=edit=>replay(mutate(trial,s=>edit(s.siteTopology.routes.high.segments[0])))
  assert.ok(change(seg=>{seg.fromXYZMm[0]+=1}).failures.includes('HIGH_SITE_ROUTE_MISJOINS_AUTHORED_CUT'))
  assert.ok(change(seg=>{seg.occupiedPlanMm[1]+=1}).failures.includes('HIGH_SITE_CUT_OCCUPIED_BAND_SHORTFALL'))
  assert.ok(change(seg=>{seg.fromXYZMm[2]=-1935}).failures.includes('HIGH_SITE_CUT_ADVERSE_DROP_LOST'))
  assert.ok(change(seg=>{seg.fromXYZMm[2]=-1955}).failures.includes('HIGH_SITE_CUT_WATER_BELOW_ADVERSE_BED'))
  assert.ok(change(seg=>{seg.toXYZMm[2]=-2010}).failures.includes('HIGH_SITE_REACH_NOT_CONTINUOUS_GRAVITY'))
  assert.ok(change(seg=>{seg.minimumCapacityLps=Math.max(...flowsLps)-0.01}).failures.includes('HIGH_SITE_REACH_CAPACITY_SHORTFALL'))
  assert.equal(change(seg=>{seg.ratingEvidenceRef=null}).topology.status,'withheld')
  const changed=mutate(candidate,s=>{s.terminalEdgeXyMm[1][1]-=1})
  assert.ok(replay(trial,{candidate:changed}).failures.includes('HIGH_SITE_ROUTE_MISJOINS_AUTHORED_CUT'))
})
test('different route names and separated plans cannot hide common components, body, terminal, or surcharge domain',()=>{
  const change=edit=>replay(mutate(trial,s=>edit(s.siteTopology.routes)))
  const shared=change(routes=>{routes.low.segments[0].physicalComponentId=routes.high.segments[0].physicalComponentId})
  assert.ok(shared.failures.includes('SHARED_SITE_PHYSICALCOMPONENTIDS_HIGH_LOW'))
  assert.deepEqual(shared.creditedAvailability,{high:'zero',low:'zero'})
  assert.ok(change(routes=>{routes.low.segments[0].hydraulicBodyId=routes.high.segments[0].hydraulicBodyId;
    routes.low.terminalBodyId=routes.high.terminalBodyId}).failures.includes('SHARED_SITE_HYDRAULICBODYIDS_HIGH_LOW'))
  assert.throws(()=>change(routes=>{routes.low.segments[0].hydraulicBodyId=' '+routes.high.segments[0].hydraulicBodyId}),/Malformed finite receiving segment/)
  assert.ok(change(routes=>{routes.north.surchargeDomainIds=routes.high.surchargeDomainIds}).failures.includes('SHARED_SITE_SURCHARGEDOMAINIDS_HIGH_NORTH'))
  assert.ok(change(routes=>{routes.high.terminalBodyId='not-joined'}).failures.includes('HIGH_SITE_TERMINAL_NOT_CONNECTED'))
  assert.ok(change(routes=>{routes.high.segments[0].occupiedPlanMm[3]+=650}).failures.includes('SHARED_SITE_OCCUPIED_PLAN_TOUCH_OR_OVERLAP_HIGH_LOW'))
})
test('pairwise strict saddles include native north fault reference and known reconnection masks no missing-stage failure',()=>{
  const change=edit=>replay(mutate(trial,s=>edit(s)))
  assert.ok(change(s=>{s.siteTopology.pairs[0].lowestSurfaceSaddleZMm=-1775}).failures.includes('SHARED_SITE_SURFACE_SADDLE_REACHED_HIGH_LOW'))
  assert.ok(change(s=>{s.survey.highFloodMaximumStageZMm=null;s.siteTopology.pairs[0].lowestSurfaceSaddleZMm=-1775}).failures.includes('SHARED_SITE_SURFACE_SADDLE_REACHED_HIGH_LOW'))
  assert.ok(change(s=>{s.siteTopology.pairs[1].lowestSurfaceSaddleZMm=-625}).failures.includes('SHARED_SITE_SURFACE_SADDLE_REACHED_HIGH_NORTH'))
  assert.ok(change(s=>{s.siteTopology.northFloodMaximumStageZMm=null;s.survey.additionalFloodAllowanceMm=null;
    s.siteTopology.pairs[1].lowestSurfaceSaddleZMm=-650}).failures.includes('SHARED_SITE_SURFACE_SADDLE_REACHED_HIGH_NORTH'))
  assert.ok(change(s=>{s.siteTopology.northFarEndMaximumStageZMm=-999}).failures.includes('TERRITORY_NORTH_FAR_END_STAGE_EXCEEDED'))
  assert.ok(change(s=>{s.siteTopology.pairs[2].subsurfaceConnection='connected'}).failures.includes('SHARED_SITE_SUBSURFACE_CONNECTION_LOW_NORTH'))
  assert.equal(change(s=>{s.siteTopology.pairs.pop()}).topology.status,'withheld')
})
test('first entry derives earliest equivalent stage across all openings, not the chosen portal or numerically lowest sill',()=>{
  let r=replay(mutate(trial,s=>{
    s.firstHarmSurvey.additionalEntryPaths.push({id:'synthetic-joint',entryXYZMm:[12000,6200,-100],connection:'connected',thresholdZMm:-100,
      equivalentWitnessStageAtEntryLowerZMm:mark+10,additionalAllowanceMm:10,evidenceRef:'synthetic-path',hydraulicPathId:'joint-wet-path'})
  }))
  assert.equal(r.firstHarm.status,'rejected');assert.ok(r.failures.includes('FIRST_HARM_ENTRY_BEFORE_OR_AT_WITNESS'))
  assert.equal(r.firstHarm.firstKnownConnected.id,'synthetic-joint');assert.equal(r.firstHarm.firstKnownConnected.reserveMm,0)
  r=replay(mutate(trial,s=>{s.firstHarmSurvey.openings=s.firstHarmSurvey.openings.filter(o=>o.id!=='east-outdoor-water-portal')}))
  assert.equal(r.firstHarm.status,'withheld');assert.equal(r.firstHarm.firstConnected,null)
  r=replay(mutate(trial,s=>{s.firstHarmSurvey.openings.find(o=>o.id==='east-outdoor-water-portal').centreMm+=1}))
  assert.ok(r.failures.includes('FIRST_HARM_STALE_OCCUPIED_OPENING_GEOMETRY'))
  const changedFinished=mutate(had,h=>{h.model.openings.GROUND.find(o=>o.id==='east-outdoor-water-portal').finishedWidth-=2})
  assert.ok(replay(trial,{had:changedFinished}).failures.includes('FIRST_HARM_STALE_OCCUPIED_OPENING_GEOMETRY'))
  assert.ok(replay(territorySource,{had:changedFinished}).failures.includes('FIRST_HARM_OCCUPIED_PORTAL_GEOMETRY_MISMATCH'))
  const changedSill=mutate(had,h=>{h.model.openings.GROUND.find(o=>o.id==='east-window-0').sill+=1})
  assert.ok(replay(trial,{had:changedSill}).failures.includes('FIRST_HARM_STALE_OCCUPIED_OPENING_GEOMETRY'))
  const changedMark=mutate(source,s=>{s.witness.markZRangeMm[1]+=1})
  assert.ok(replay(trial,{witnessSource:changedMark}).failures.includes('FIRST_HARM_ENTRY_BEFORE_OR_AT_WITNESS'))
})
test('legacy scalar cannot contradict complete inventory; legacy-only retained comparison does not mutate domain result',()=>{
  const legacy=mutate(source,s=>{s.survey.firstConnectedHarmOpening={id:'east-outdoor-water-portal',thresholdZMm:-1,
    equivalentWitnessStageAtFirstHarmZMm:mark+11,additionalAllowanceMm:10,hydraulicPathId:'synthetic-wet-path'}})
  assert.equal(replay(trial,{witnessSource:legacy}).firstHarm.status,'within-declared-entry-envelope')
  const conflicting=mutate(legacy,s=>{s.survey.firstConnectedHarmOpening.additionalAllowanceMm=9})
  assert.ok(replay(trial,{witnessSource:conflicting}).failures.includes('FIRST_HARM_LEGACY_SCALAR_CONTRADICTS_INVENTORY'))
  assert.deepEqual(replay(territorySource,{witnessSource:conflicting}),held)
})
test('site mouth upper stage must still rate the actual apron, not just satisfy the upper free-tail limit',()=>{
  const change=edit=>replay(mutate(trial,s=>edit(s.survey)))
  assert.ok(Math.abs(held.survey.requirements.highMouthStageLowerExclusiveZMm+1815.350869)<0.001)
  assert.ok(Math.abs(held.survey.requirements.lowMouthStageLowerExclusiveZMm+1961.587515)<0.001)
  const tooLow=change(s=>{s.highMouthMaximumStageZMm=-1900})
  assert.ok(tooLow.failures.includes('HIGH_SURVEY_MOUTH_BELOW_ADVERSE_APRON_BED'))
  assert.ok(tooLow.failures.includes('HIGH_SURVEY_APRON_NO_CHAMBER_STAGE_WINDOW'))
  assert.equal(tooLow.hydraulics.highApron.status,'within-declared-screen')
  assert.equal(tooLow.survey.apronRatings.high.status,'rejected-declared-screen')
  const cap=change(s=>{s.highMouthMaximumStageZMm=-1820})
  assert.ok(cap.failures.includes('HIGH_SURVEY_APRON_REACH_STAGE_TOO_HIGH'))
  assert.ok(cap.survey.apronRatings.high.inletHeadReserveMm<0)
  const maximum=change(s=>{s.highMouthMaximumStageZMm=-1875;s.highFloodMaximumStageZMm=-1860})
  assert.ok(maximum.failures.includes('HIGH_SURVEY_FLOOD_MAXIMUM_BELOW_DECLARED_APRON_STAGE'))
})
