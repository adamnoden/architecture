// G111 integrated independent service territories study. No native source
// or selected design register changed; all G110 artifacts remain exact.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetSouth} from './wet-south.mjs'
import {compareWetHouseWetZone} from './wet-house-wet-zone.mjs'
import {compareWetHouseFanZone} from './wet-house-fan-zone.mjs'
import {compareWetHouseAccessZone} from './wet-house-access-zone.mjs'
import {compareWetHouseExternalFan} from './wet-house-external-fan.mjs'
import {compareWetHouseRenewalTerritory} from './wet-house-renewal-territory.mjs'
import {compareWetHouseCombinedAccess} from './wet-house-combined-access.mjs'
import {compareWetHouseDryPair} from './wet-house-dry-pair.mjs'
import {drawWetHouse} from './wet-house-drawings.mjs'
const dir=new URL('./',import.meta.url)
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
export function compareWetHouse(){
 const inputs=bindWetHouseSources(),{bound,prior,account}=inputs
 // Complete prior native recomputation; prove the rejected route hasn't been
 // overwritten, revived or silently accepted.
 const rebuilt=compareWetSouth().result,raw=Buffer.from(JSON.stringify(rebuilt)+'\n')
 assert.equal(blob(raw),account.artifacts['project/had/studies/wet-south-result.json'],'G110 exact source recompute changed')
 const wetZone=compareWetHouseWetZone(inputs),fanZone=compareWetHouseFanZone(),accessZone=compareWetHouseAccessZone(),outsideFan=compareWetHouseExternalFan(inputs),renewal=compareWetHouseRenewalTerritory(inputs),combinedAccess=compareWetHouseCombinedAccess(inputs,wetZone),dryPair=compareWetHouseDryPair()
 assert.deepEqual(dryPair.room,wetZone.rooms.dryRoom)
 assert.deepEqual(dryPair.divider.plan,[wetZone.rooms.partition[0],wetZone.rooms.partition[1],wetZone.rooms.partition[3],wetZone.rooms.partition[4]])
 assert.deepEqual(dryPair.divider.reversibleReturnScreen,[wetZone.rooms.reservedReversibleEastArchReturn[0],wetZone.rooms.reservedReversibleEastArchReturn[1],wetZone.rooms.reservedReversibleEastArchReturn[3],wetZone.rooms.reservedReversibleEastArchReturn[4]])
 assert.deepEqual(renewal.splitComparison.dryRoom,dryPair.room)
 assert.deepEqual(wetZone.entryPorts,prior.entry.staggered.routePorts)
 assert.equal(wetZone.allRepresentedInstalledMarginsMeet15AfterElectricalRelocation,true)
 assert.equal(wetZone.retainedPVContainment.independentWetDryContainmentProved,false)
 assert.equal(dryPair.retainedWetEmitter.roomGenuinelyDry,false)
 assert.equal(fanZone.standaloneDedicatedTerritoryExistsOnRepresentedPlan,false)
 assert.equal(accessZone.completeRouteProved,false);assert.equal(outsideFan.allRepresentedMarginsMeet15,false)
 assert(renewal.placement.slice(0,4).every(s=>s.roomTests.every(t=>t.northGoing.feasibleCount===0&&t.eastGoing.feasibleCount===0)))
 assert(renewal.representedIdealRackGeometricStressPass);assert(combinedAccess.checks.every(c=>Math.min(c.minimumPipeReserveMm,c.minimumFixtureReserveMm)<0))
 for(const t of [wetZone,fanZone,accessZone,outsideFan,renewal,combinedAccess,dryPair])assert.equal(t.physicalAcceptance,false)
 const g110={commit:account.commit,tree:account.tree,rawResultBlob:blob(raw),nativeRecomputeExact:true,fixedBay:prior.exactFixedBay,facetedPanel:prior.entry.staggered.facetedPanel,ports:prior.entry.staggered.routePorts,
  retainedLowerFeeder:prior.dryFeeder,retainedRWT:bound.geometry.reentry.filter(v=>v.id.startsWith('E-fixed-service-platform')),failure:{moving:prior.access.gaugeRenewal.minimumMovingSiblingReserve,rest:prior.access.gaugeRenewal.minimumRestSiblingReserve,tail:prior.access.gaugeRenewal.minimumSameLegStationaryReserve,oldFan:prior.inside.operations.fanWorker.minimumMm,priorOperationsAccepted:false}}
 const dryPairDrawing={cabinets:[dryPair.literal.electrical,dryPair.literal.pv],workFields:[dryPair.literal.workElectrical,dryPair.literal.workPV],state:'literal end-wall reserve comparison (fails retained emitter and screen)'}
 const result={schema:'had-wet-house/1',units:'mm',decision:'Keep external fixed bay and entry. Carry forward west-of-fan straight route only as a static development comparison. Prefer whole former Plant wet-only allocation over a rejected wet/dry split; conditional planar rack fit requires actual vessel/control/task retirement and emitter relocation. No separate dry host, branch, access, capture or full fitted route proved. Reject operational assembly.',sourceAccount:account,g110,wetZone,fanZone,accessZone,outsideFan,renewal,combinedAccess,dryPair,dryPairDrawing,
  designFlow:{simultaneousLmin:65,components:[20,45],verifiedSupply:false},
  requiredSequence:['Retain four duties, independent house cold entry and both indoor isolations; preserve existing protected cargo operations until actual cutover.','Independently qualify old vessel/obsolete controls retirement and original service continuity before changing compartment; keep whole former Plant as wet-only development territory rather than split it.','Reauthor a genuinely separate dry electrical/PV host and relocate the Plant emitter and pressure pair with real heat continuity, isolation and verified support.','Provide independent dry access from actual safe territory, not the conflicting east deck or walkway structure; verify all assemblies and emergency egress.','Verify actual fitted module and tool envelope, all pressure and drain isolation, independently rated opposed stationary tails and positively captured moving support/first rest; no worker below moving load.','Prove primary drain, relief and independent visible dry-safe spill with real receiving level, flow, worst supply and inventory; stop for blocked/shared/submerged receiving, lost capture or access.'],
  actual:{layoutAndStructuralPermission:null,plantRetirementAndHeatContinuity:null,actualDryElectricalAndPVIsolation:null,actualSiteBoundaryAndDryApproach:null,actualTrunkAndFittedWetModule:null,actualPositiveLoadRetentionAndRest:null,actualDrainageReceivingAndSupply:null,actualIndependentPedestrianStructure:null},ownerConstraints:prior.ownerConstraints,completeRouteProved:false,adoptedHouse:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
 return {result,inputs}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {result,inputs}=compareWetHouse(),files={'wet-house-result.json':JSON.stringify(result)+'\n',...drawWetHouse(result,inputs)}
 const write=process.argv.includes('--write');assert(write||process.argv.includes('--check'),'Use --write or --check')
 for(const [name,data] of Object.entries(files)){if(write)writeFileSync(new URL(name,dir),data);else assert.equal(readFileSync(new URL(name,dir),'utf8'),data,'Stale G111 result: '+name)}
 console.log('G111 same-state comparison '+(write?'written':'verified')+'; G110 replays byte-exact; no physical/operational adoption.')
}
