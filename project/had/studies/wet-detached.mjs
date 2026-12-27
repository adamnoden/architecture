import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {bindDetachedSources} from './wet-detached-sources.mjs'
import {compareDetachedCell} from './wet-detached-cell.mjs'
import {compareDetachedDry} from './wet-detached-dry.mjs'
import {compareDetachedInterfaces} from './wet-detached-interfaces.mjs'
import {compareDetachedCoordination} from './wet-detached-coordination.mjs'
import {drawDetachedCore} from './wet-detached-drawings.mjs'
const hold=['physicalAcceptance','siteAcceptance','completeRouteProved','operationalPermission','adoptedHouse']
function reconcileIdentity(bound,wet,dry,interfaces,coordination){
 const {geometry:g,g114}=bound
 for(const p of [wet,dry,interfaces,coordination])for(const k of hold)assert.equal(p[k],false,'Mixed/false acceptance '+k)
 assert.deepEqual(wet.cell,g.wetCell);assert.deepEqual(wet.rack,g.wetRack)
 assert.deepEqual(interfaces.escape.cell,g.wetCell);assert.deepEqual(coordination.wet.cell,g.wetCell)
 assert.deepEqual(wet.gaugeFieldOutside,interfaces.escape.receiver);assert.deepEqual(wet.gaugeFieldOutside.slice(2),g.wetReceiving)
 assert.equal(wet.site.cellNorthOverlapWorkingMm2,coordination.wet.workingOverlapMm2)
 assert.deepEqual(wet.source.sourceCold,g.retainedCold);assert.deepEqual(interfaces.source.retainedCold,g.retainedCold)
 assert.deepEqual(interfaces.source.house,g.house);assert.deepEqual(interfaces.source.retainedBay,g.retainedWetBay);assert.deepEqual(interfaces.source.retainedRWT,g.retainedRwt)
 assert.deepEqual(wet.source.sourceFourDuties,['dhw-hot','dhw-return','heating-flow','heating-return'])
 assert.deepEqual(wet.actor.actorFullPath.slice(-3),[...g.retainedWalkway.centres].reverse().slice(1))
 assert.deepEqual(wet.actor.actorFullPath.at(-1),interfaces.escape.eastEscape.completePathToCanopyEndpoint.at(-1))
 assert.deepEqual(wet.actor.actorFullPath.slice(2),interfaces.escape.eastEscape.completePathToCanopyEndpoint.filter((_,i)=>i!==1))
 assert.deepEqual(dry.station.outer,g.dryStation);assert.deepEqual(dry.host.outer,g.dryHost);assert.deepEqual(coordination.dry.station,g.dryStation);assert.deepEqual(coordination.dry.host,g.dryHost)
 assert.equal(dry.station.frontageRawMm,g.dryFrontage)
 assert.deepEqual(dry.route.points.at(-3),g.dryAxis)
 assert.deepEqual(dry.routeToFoot.protectedFrontRoute,interfaces.escape.sourceFoldedApproach.route)
 assert.deepEqual(dry.routeToFoot.endpoint,interfaces.escape.sourceFoldedApproach.foot)
 assert.deepEqual(dry.routeToFoot.endpoint,coordination.dry.foot)
 assert.deepEqual(dry.routeToFoot.protectedFrontRoute,coordination.dry.foldedRoute)
 assert.deepEqual(dry.routeToFoot.protectedFrontRoute,bound.previous.previous.live.source.selectedHouse.model.gardenFailureBypass.frontApproach.route)
 for(const q of [wet.actual,dry.actual,interfaces.actual])assert(Object.values(q).every(v=>v===null),'fabricated evidence')
 const rampConflict=coordination.dry.stationFlightOverlapMm2>0&&coordination.dry.hostFlightOverlapMm2>0
 assert.equal(rampConflict,true);assert.equal(interfaces.escape.sourceFoldedApproach.routeClearOfDryBuildings,false)
 assert.equal(dry.exterior.actualFoldedRouteRetirementNotPermitted,true)
 assert.equal(g114.sameState.retainedHouseColdIndependent,true);assert.equal(g114.sameState.walkwayPedestrianOnly,true)
 return {house:g.house,houseWindows:g.retainedWindows,retainedCold:g.retainedCold,retainedRwt:g.retainedRwt,retainedWetBay:g.retainedWetBay,wetCell:g.wetCell,wetRack:g.wetRack,wetNorthRest:wet.gaugeFieldOutside,wetActorPath:wet.actor.actorFullPath,wetConnectedSourcePath:interfaces.escape.eastEscape.completePathToCanopyEndpoint,sourceThresholdJoin:interfaces.escape.sourceFoldedApproach.approachGap.sourceRampedCentreline,sourceFoldedProtectedRoute:coordination.dry.foldedRoute,actualFoldedFoot:coordination.dry.foot,dryStation:g.dryStation,dryHost:g.dryHost,dryAxis:g.dryAxis,dryFeederPoints:dry.route.points,retainedStudyNiche:g.retainedStudyNiche,protectedRampObstructedByBothDryBuildings:rampConflict,retainedHouseColdIndependent:true,walkwayPedestrianOnly:true,selectedSourceChanged:false}
}
// External receipt admission derives the expected result independently from actual bound sources.
// Caller-supplied hashes or aliased lane objects are not evidence.
export function reconcileDetached(bound,wet,dry,interfaces,coordination){
 const source=bindDetachedSources();assert.deepEqual(bound.geometry,source.geometry);assert.deepEqual(bound.account,source.account);assert.deepEqual(bound.g114,source.g114)
 const result=reconcileIdentity(source,wet,dry,interfaces,coordination)
 const expectedWet=compareDetachedCell(source),expectedDry=compareDetachedDry(source),expectedInterfaces=compareDetachedInterfaces(source,expectedWet),expectedCoordination=compareDetachedCoordination(source)
 assert.deepEqual(wet,expectedWet,'Wet operation receipt differs from independent source recomputation')
 assert.deepEqual(dry,expectedDry,'Dry operation receipt differs from independent source recomputation')
 assert.deepEqual(interfaces,expectedInterfaces,'Connection/escape receipt differs from independent source recomputation')
 assert.deepEqual(coordination,expectedCoordination,'Coordination receipt differs from independent source recomputation')
 return result
}
export function compareDetached(){
 const bound=bindDetachedSources(),wet=compareDetachedCell(bound),dry=compareDetachedDry(bound),interfaces=compareDetachedInterfaces(bound,wet),coordination=compareDetachedCoordination(bound)
 const sameState=reconcileIdentity(bound,wet,dry,interfaces,coordination)
 const producers=Object.fromEntries(['wet-detached-sources.mjs','wet-detached-cell.mjs','wet-detached-dry.mjs','wet-detached-interfaces.mjs','wet-detached-coordination.mjs','wet-detached-drawings.mjs','wet-detached-cell-drawings.mjs','wet-detached-dry-drawings.mjs','wet-detached.mjs'].map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')]))
 const result={schema:'had-g115-detached-maintenance/1',sourceAccount:bound.account,producers,sameState,g114Fit:{riser:bound.g114.wet.fit.riser,emitter:bound.g114.wet.fit.emitter},wet,dry,interfaces,coordination,
  decision:'REJECT both expanded territories in the same source state. Wet cell overlaps occupied pavilion working/cargo territory and lacks complete supported receiver/tails/compact house branches. Dry station and host block the protected folded front ramp; direct low carrier, winding and real house ends fail. Local improvements do not qualify an actual safe operation.',
  actual:{siteAndGrade:null,actualCompleteIsolationAndSupply:null,actualFittedHardwareAndSupport:null,actualSafeDrainAndFrost:null,actualFireWeatherAndRestoration:null,actualElectricalSupplyAndCutover:null},physicalAcceptance:false,siteAcceptance:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false}
 return {result,source:bound}
}
export async function drawDetached(r,b){
 const {drawDetachedCell}=await import('./wet-detached-cell-drawings.mjs'),{drawDetachedDry}=await import('./wet-detached-dry-drawings.mjs')
 return {...drawDetachedCore(r,b),...drawDetachedCell(r,b),...drawDetachedDry(r,b)}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {result,source}=compareDetached(),files={'wet-detached-result.json':JSON.stringify(result)+'\n',...await drawDetached(result,source)}
 const write=process.argv.includes('--write');assert(write||process.argv.includes('--check'))
 for(const [name,contents] of Object.entries(files)){const f=new URL(name,import.meta.url);if(write)writeFileSync(f,contents);else assert.equal(readFileSync(f,'utf8'),contents,'Stale G115 '+name)}
 console.log('G115 same-source detached maintenance '+(write?'written':'verified')+'; both operations held')
}
