import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {runInletSourceEnvelopeCase} from '../../../compiler/reference-house/current-design/inlet-source-envelope.js'
import {runGroundSectionCase} from '../../../compiler/reference-house/current-design/structural-ground.js'
import type {CurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'

const mat='project/mat/studies/whole-house-service-baseline.json',had='project/had/studies/current-house-services.json'
const sinkId='service-utility-sink',washerId='service-utility-washer'
const exact=(x:unknown,keys:string[]):x is Record<string,unknown>=>!!x&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join(',')===keys.sort().join(',')
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const point=(p:unknown,n:number):p is number[]=>Array.isArray(p)&&p.length===n&&p.every(x=>typeof x==='number'&&Number.isFinite(x))
function readBound(path:string,expected:string|undefined){
 const b=readFileSync(new URL('../../../'+path,import.meta.url))
 const identity=createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
 if(!expected||expected!==identity)throw Error('Unbound Utility cold arm input: '+path)
 return{identity,contents:JSON.parse(b.toString('utf8'))}
}
type Trial={
 scope:'conditional-boundary-trial-not-installation';
 coldTie:'retained-or-unverified'|'assume-retired-at-bound-cold-takeoff';
 sink:{kind:'shared-or-unverified'}|{kind:'assume-independent-pillar-bodies';floodRimUpperLocalMm:number;
   coldMouthLowerLocalMm:number;hotMouthLowerLocalMm:number;minimumFreeGapComparisonMm:number}
}
function admit(v:unknown):Trial|null{
 if(v===undefined)return null
 if(!exact(v,['scope','coldTie','sink'])||v.scope!=='conditional-boundary-trial-not-installation'||
    (v.coldTie!=='retained-or-unverified'&&v.coldTie!=='assume-retired-at-bound-cold-takeoff'))throw Error('Unsupported Utility cold break comparison')
 const s=v.sink
 if(exact(s,['kind'])&&s.kind==='shared-or-unverified')return structuredClone(v) as Trial
 if(!exact(s,['kind','floodRimUpperLocalMm','coldMouthLowerLocalMm','hotMouthLowerLocalMm','minimumFreeGapComparisonMm'])||s.kind!=='assume-independent-pillar-bodies'||
   ![s.floodRimUpperLocalMm,s.coldMouthLowerLocalMm,s.hotMouthLowerLocalMm,s.minimumFreeGapComparisonMm].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=4000)||
   Number(s.minimumFreeGapComparisonMm)<=0)throw Error('Unsupported Utility sink air-gap comparison')
 return structuredClone(v) as Trial
}
/** One declared fed cold-break arm only. Recompute the original inlet and
 * optional ground input here; copied derived results cannot qualify an outlet.
 */
export function compareUtilityColdArm(resolved:CurrentDesignResolution,inletRequest:unknown,groundRequest?:Parameters<typeof runGroundSectionCase>[1],counterfactual?:unknown){
 return compareUtilityColdArmTrials(resolved,inletRequest,groundRequest,[counterfactual])[0]
}
/** Explicit synchronous trials of one upstream case. Native ground and inlet
 * authentication/solves still run on every call; only downstream boundary
 * declarations vary within this batch. No upstream result survives the call or
 * can be supplied by a caller. Each receipt owns its copy of the shared data.
 */
export function compareUtilityColdArmTrials(resolved:CurrentDesignResolution,inletRequest:unknown,groundRequest:Parameters<typeof runGroundSectionCase>[1]|undefined,counterfactuals:readonly unknown[]){
 const trials=counterfactuals.map(admit),ground=groundRequest===undefined?undefined:runGroundSectionCase(resolved,groundRequest)
 const inlet=runInletSourceEnvelopeCase(resolved,inletRequest,ground)
 const occupiedBinding=resolved.disciplineBindings.find(f=>f.id==='had-occupied-services')
 const base=readBound(mat,inlet.source.inputs[mat]),occupied=readBound(had,inlet.source.inputs[had])
 // Use the returned *composed* occupied occurrence, not water-replan's
 // pre-IAS boxes. Authenticate its equivalent published source projection as
 // an independent correspondence check, never as fresh fitted hardware.
 const topology=inlet.joinedDirection.topology,furniture=inlet.joinedDirection.room.retainedFurniture
 const sink=furniture[sinkId],washer=furniture[washerId]
 const trunks=base.contents.trunks as {id:string;duties:string[];selected3DProfile:number[][]}[]
 const fixtureStarts=base.contents.fixtures as {id:string;duties:string[];waterBranchPlan:number[][]}[]
 const tree=trunks.find(r=>r.id==='ground-front-west'),branch=trunks.find(r=>r.id==='ground-utility')
 const takeoff=branch?.selected3DProfile?.[0],tail=branch?.selected3DProfile?.at(-1)
 const sinkDemand=fixtureStarts.find(r=>r.id==='utility-sink-PROPOSED'),washerDemand=fixtureStarts.find(r=>r.id==='washer-PROPOSED')
 if(!point(takeoff,3)||!tree?.selected3DProfile?.some(p=>same(p,takeoff))||!point(tail,3)||
    !tree?.duties?.includes('cold')||!branch?.duties?.includes('cold')||
    topology.retireColdTreeConnection!==`ground-utility/cold from ground-front-west at [${takeoff[0]},${takeoff[1]}]`||
    !point(sink,4)||!point(washer,4)||!same(occupied.contents.utility?.sink,sink)||!same(occupied.contents.utility?.washer,washer)||
    !same(topology.directUtilityColdOnly,['utility-sink-PROPOSED','washer-PROPOSED'])||
    !sinkDemand?.duties?.includes('hot')||!sinkDemand?.duties?.includes('cold')||!washerDemand?.duties?.includes('cold')||
    !same(sinkDemand?.waterBranchPlan?.[0],tail.slice(0,2))||!same(washerDemand?.waterBranchPlan?.[0],tail.slice(0,2))||
    !topology.utilityHotRemainsPlantFed||!topology.requiredSink.mixingOnlyInOpenBowl||topology.requiredSink.kind!=='two-independent-pillar-taps')
  throw Error('Unsupported current Utility cold takeoff/fixture correspondence')
 return trials.map(trial=>{
 const coldIsolated=trial?.coldTie==='assume-retired-at-bound-cold-takeoff'
 const s=trial?.sink
 const gap=s?.kind==='assume-independent-pillar-bodies'?{
  coldGapMm:s.coldMouthLowerLocalMm-s.floodRimUpperLocalMm,hotGapMm:s.hotMouthLowerLocalMm-s.floodRimUpperLocalMm,
  minimumComparisonMm:s.minimumFreeGapComparisonMm}:null
 const freePillars=gap!==null&&Math.min(gap.coldGapMm,gap.hotGapMm)>=gap.minimumComparisonMm
 const utilityOnly=coldIsolated&&freePillars
 const utility=inlet.branches.find(b=>b.id==='utility')!,plant=inlet.branches.find(b=>b.id==='plant')!
 const rows=inlet.outfallProfiles.utility?.sourceOnly??[]
 const eligible=utilityOnly&&rows.length===2&&new Set(rows.map(r=>r.id)).size===2&&rows.every(r=>r.state==='actual-route-free-surface-comparison'&&
   r.necessaryActualFreeSurfaceScreen===true&&r.maximumLmin===utility.maximumLimitedEachLmin)
 return structuredClone({schema:'had-utility-washer-cold-arm/1',trial,ordinaryService:{bothIndoorCutsOpen:true,hotPathCharged:true,noResponseOrCheckValveCredit:true},
  scope:'Single fed upstream arm of a washer-side cold break. Counterfactual topology and same-rate existing receiver only; actual source-to-floor capture, hot faults, other arm and installed independence remain unqualified.',
  source:{inletBindingDigest:inlet.source.bindingDigest,planDigest:inlet.source.planDigest,inletRequestDigest:sha256SemanticFingerprint(inletRequest),
    groundCaseDigest:ground?.source.caseDigest??null,occupiedServiceBindingDigest:occupiedBinding?.digest,geometryIdentities:{[mat]:base.identity,[had]:occupied.identity}},
  incident:{id:washerId+'/fed-cold-arm',fixtureReservationMm:washer,actualTailOrCutCoordinateQualified:false},
  boundaries:{coldTie:{id:'ground-front-west/ground-utility/cold',localOccupiedGroundFflDatum:true,takeoffMm:takeoff,oldTrunkTailMm:tail,oldColdFixtureStartXYMm:{sink:sinkDemand?.waterBranchPlan[0],washer:washerDemand?.waterBranchPlan[0]},physicalFinalConnectorsQualified:false,assumedRetired:coldIsolated,actualCapVerified:false},
    sink:{id:sinkId,fixtureReservationMm:sink,requiredPillarHolesMm:topology.requiredSink.holesMm,requiredCentresMm:topology.requiredSink.centresMm,
      assumedIndependentAboveFloodRim:freePillars,geometryComparison:gap,actualOutletsAndInstalledAirGapQualified:false}},
  sourceDutiesLmin:{utility:utility.requiredDeliveryEachLmin,plant:plant.requiredDeliveryEachLmin},
  possibleNominalFeeds:['utility-lodge-cold',...(!coldIsolated?['plant-cold-header']:[]),...(!freePillars?['plant-hot-at-utility-sink']:[])],
  utilityOnlyUnderDeclaredConditions:utilityOnly,actualSingleSourceQualified:false,
  receiverComparison:eligible?{scope:'Existing Utility-only source envelope; conditional on both explicit boundaries and a free surviving outlet',
    maximumSourceComparisonLmin:utility.maximumLimitedEachLmin,notActualReleaseOrReceiverRating:true,knownInstalledReceiverOrSource:false,
    survivingRoutes:rows.map(r=>({id:r.id,reservoirStageMm:r.requiredReservoirStageMm,indoorCoverAirReserveMm:r.minimumIndoorCoverAirReserveMm}))}:null,
  otherArmMaximumReleaseLitres:null,hotStoreOrUpperInventoryMaximumLitres:null,actualIncidentDischargeLmin:null,
  actualDischargeCaptureSiteAndMaterialsQualified:false,wholeRoomOrPlantQualified:false,
  diagnostics:[...(!coldIsolated?['UTILITY_COLD_ARM/COLD_TIE_MAY_FEED']:[]),...(!freePillars?['UTILITY_COLD_ARM/SINK_HOT_CROSSFEED_NOT_EXCLUDED']:[]),
    ...(utilityOnly&&!eligible?['UTILITY_COLD_ARM/NO_APPLICABLE_UTILITY_OUTFALL_COMPARISON']:[]),'UTILITY_COLD_ARM/NO_INSTALLED_EVIDENCE']
 })
 })
}
