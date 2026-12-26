// G110 local source-fed comparison. No authoring or publishing path is changed.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {bindWetSouthSources} from './wet-south-sources.mjs'
import {readWetSouthEntrySources,compareWetSouthEntry} from './wet-south-entry.mjs'
import {compareWetSouthRoute} from './wet-south-route.mjs'
import {compareWetSouthStaggeredRoute,compareWetSouthStaggeredWholeMoving,compareWetSouthStaggeredRelocatedPads} from './wet-south-staggered-route.mjs'
import {compareWetSouthAccess} from './wet-south-access.mjs'
import {compareWetSouthStaggeredAccess} from './wet-south-access-staggered.mjs'
import {compareWetSouthInterior,wetSouthInteriorSettings as S} from './wet-south-interior.mjs'
import {drawWetSouth} from './wet-south-drawings.mjs'
const dir=new URL('./',import.meta.url)
const oldS={...S,eastTurnYs:[1190,1420,1550,1680],passXs:[10980,10775,10980,10775],passZs:[2100,2100,2405,2405],westTurnYs:[3090,2820,3090,2820],secondPassXs:[10645,10440,10645,10440]}
export function compareWetSouth(){
 const bound=bindWetSouthSources(),source=readWetSouthEntrySources(),entry=compareWetSouthEntry(source)
 const prior=compareWetSouthRoute(bound,entry),raised=compareWetSouthStaggeredRoute(bound,entry)
 const priorAccess=compareWetSouthAccess(bound,prior),access=compareWetSouthStaggeredAccess(bound,raised)
 const inside=compareWetSouthInterior(entry,source),insideOld=compareWetSouthInterior(entry,source,oldS)
 const interfaces=raised.connections.map((p,i)=>{
  const q=inside.routes[i];assert.equal(p.id,q.id);assert.deepEqual(p.outsideThermalEndpoint,q.vertices[0])
  assert.deepEqual(p.upperStem.slice(0,2),p.retainedLowerEndpoint.slice(0,2))
  return {duty:p.id,retainedLower:p.retainedLowerEndpoint,upper:p.upperStem,bayAxisOnly:true,commonDatum:null,terminalAndCapture:null,port:q.vertices[0],closure:null,trialInteriorEnd:q.vertices.at(-1),actualTakeoff:null}
 })
 assert.equal(inside.allRepresentedInstalledMarginsMeet15,true)
 assert.equal(inside.allRepresentedRetainedOperationMarginsMeet15,false);assert.equal(inside.allRepresentedMarginsMeet15,false)
 assert(inside.operations.fanWorker.minimumMm<0)
 assert.equal(insideOld.allRepresentedInstalledMarginsMeet15,false)
 assert.equal(access.gaugeRenewal.fullGaugeStressPassed,false)
 assert.equal(access.platformComparison.commonDeckAtWorkingReachPossible,false)
 assert.equal(raised.raised.reentry.length,74);assert(raised.raised.reentry.every(r=>r.reserveMm===null||Number.isFinite(r.reserveMm)));assert(raised.raised.reentry.filter(r=>r.reserveMm!==null).every(r=>r.reserveMm>0))
 assert.deepEqual(access.platformComparison.alternativePads.length,access.redesign.candidatePads.length)
 const minAlt=Math.min(...access.platformComparison.alternativePadChecks.flatMap(p=>[p.retainedPlanReserve,p.tubeReserve,p.lowerReserve,p.phaseReserve]))
 assert(minAlt>=15)
 const pads=access.platformComparison.alternativePads.map(plan=>({plan,actualFooting:null}))
 const relocated=compareWetSouthStaggeredRelocatedPads(bound,raised,access.platformComparison.alternativePads)
 const moving117=compareWetSouthStaggeredWholeMoving(bound,raised,access,117,250),moving118=compareWetSouthStaggeredWholeMoving(bound,raised,access,118,250)
 assert.equal(relocated.allRepresentedPlanReservesMeet15,true);assert.equal(moving117.allRepresentedReservesMeetTarget,true);assert.equal(moving118.allRepresentedReservesMeetTarget,false)
 const holds={actualSiteAndBoundaries:null,actualCommonBayDatum:null,actualPressureAndSimultaneousSupply:null,actualIndependentIsolationValveAndRelief:null,actualFittingToolAndTailRatings:null,actualStructuralSupportAndFoundation:null,actualDryAscentAndFallProtection:null,actualContainmentAndIndependentReceiving:null,actualSleeveWeatherThermalAndFireDetail:null,actualIndoorTakeoff:null,actualIndependentWalkingStructure:null}
 const result={schema:'had-wet-south/1',units:'mm',decision:'Retain fixed bay. Reject old upper route and common row. Carry forward only the staggered southern installed-envelope comparison; full independent operation remains rejected.',sourceAccount:bound.upstream,entrySource:entry.source,exactFixedBay:bound.baySettings,lower:bound.g109.wideBayComparison.route.lower,dryFeeder:bound.g109.dryFeeder,
  interfaces,entry,prior,priorAccess,raised,access,inside,insideOld,moving117,moving118,opposedPadAlternative:{pads,minAlt,relocated,actualReactions:null,actualStructuralFrame:null},holds,
  ownerConstraints:{house:[12000,12000],fourDuties:true,independentHouseColdEntry:true,indoorIsolationRetained:true,rwtUnchanged:true,walkwayPedestrianOnly:true,walkwayIndependent:true,enclosedConnection:false,sharedStructure:false},
  requirement:'Isolate both ends; prove zero energy and drain into visibly independent catchment; capture both stationary tails and moving body on independent rated reactions; release only when positively supported. Move one duty at a time from parked dry stances, transfer into independent captured first rest, reverse and test. Stop on any lost support, drain, warning or escape. No actual joint/force/receiver selected.',
  designFlow:{litresPerMinute:65,components:[20,45],verifiedSupply:false},completeRouteProved:false,adoptedHouse:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
 return {result,bound,source}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {result,bound,source}=compareWetSouth(),files={'wet-south-result.json':JSON.stringify(result)+'\n',...drawWetSouth(result,bound,source)}
 const write=process.argv.includes('--write')
 assert(write||process.argv.includes('--check'),'Use --write or --check')
 for(const [name,body] of Object.entries(files)){
  if(write)writeFileSync(new URL(name,dir),body)
  else assert.equal(readFileSync(new URL(name,dir),'utf8'),body,'stale evidence: '+name)
 }
 console.log('G110 source-fed comparison '+(write?'written':'verified')+'; full fitted renewal rejected; physical/site/operational holds remain.')
}
