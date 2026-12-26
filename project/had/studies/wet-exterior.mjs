import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {bindExteriorSources} from './wet-exterior-sources.mjs'
import {exteriorReservationBounds} from './wet-exterior-bounds.mjs'
import {compareWetExteriorApproach} from './wet-exterior-approach.mjs'
import {compareWetExteriorDry} from './wet-exterior-dry.mjs'
import {compareWetExteriorStructure} from './wet-exterior-structure.mjs'
import {drawExterior} from './wet-exterior-drawings.mjs'
export function portalSeparator(wet){
 const [a,b]=wet.portalBounds.effectiveY,r=wet.operator.requiredRadius
 const sw=wet.operations[0].stages.find(q=>q.id.startsWith('06-')).settingSweep
 const [y1,y2]=[sw[1],sw[1]+sw[4]],free=[y1-a,b-y2]
 assert.deepEqual([a,b,r,y1,y2],[4050,5150,350,4070,4730])
 return {opening:[a,b],movingGaugeSettingY:[y1,y2],remainingClearBandsMm:free,
  largestSideBandMm:Math.max(...free),requiredBodyWidthMm:2*r,shortfallMm:2*r-Math.max(...free),
  bodyCentreDomainY:[a+r,b-r],blockedCentreY:[y1-r,y2+r],disconnectedAcrossPortal:y1-r<=a+r&&y2+r>=b-r,actualIndependentEscape:null}
}
export function reconcileExterior(b,wet,dry,str,bounds){
 assert.deepEqual(wet.fit.rack,b.geometry.rack);assert.deepEqual(str.containment.rack,b.geometry.rack);assert.deepEqual(bounds.rack,b.geometry.rack)
 assert.deepEqual(wet.fit.eastStrip,b.geometry.eastStrip);assert.deepEqual(str.portal.eastStrip,[b.geometry.eastStrip[0],b.geometry.rack[1],b.geometry.eastStrip[2],b.geometry.rack[3]])
 assert.deepEqual(wet.source.retainedCold,b.geometry.retainedCold);assert.deepEqual(wet.source.innerArchAuthored,[9650,10925])
 assert.deepEqual(wet.source.g113TrialJambRetired,b.geometry.historicalG113Jamb)
 assert.deepEqual(wet.portalBounds.effectiveY,str.portal.clearY);assert.deepEqual(wet.portalBounds.rawY,str.portal.rawY)
 assert.equal(wet.portalBounds.bodyCentreY,b.geometry.portalCentreY)
 assert.deepEqual(wet.exteriorRest.rest,str.exterior.receiver.targetRest)
 assert(wet.operations.every(q=>q.outsideRest.every((v,i)=>v===wet.exteriorRest.rest[i])))
 assert.equal(wet.fit.rackRiserOverlapMm2,bounds.rackRiserOverlapMm2)
 for(const k of ['outer','room','board','boardWorking','pv','pvWorking','dryAisle','cargoPortal','personnelPortal','dryExternalApproach','cargoLanes','bodyRoute'])assert.deepEqual(dry.host[k],str.dryHost.shifted[k],'Mixed shifted host '+k)
 assert.deepEqual(dry.sidecar.outer,str.dryHost.sidecar.outer);assert.deepEqual(dry.sidecar.room,str.dryHost.sidecar.clear)
 assert.deepEqual(dry.sidecar.approach,str.dryHost.sidecar.westApproach);assert.deepEqual(dry.sidecar.door,str.dryHost.sidecar.westDoorNorthSensitivity)
 assert.deepEqual(dry.sidecar.room.slice(2),b.geometry.sidecarClear);assert.deepEqual(dry.preserved.studyAxis,[3210,1911.25,600])
 assert.equal(str.dryHost.frontageWidthMm,1376);assert.equal(dry.frontage.reserveAfterSettingsMm,31)
 for(const x of [wet,dry,str])for(const k of ['physicalAcceptance','operationalPermission','adoptedHouse'])assert.equal(x[k],false)
 const portalEscape=portalSeparator(wet);assert.equal(portalEscape.disconnectedAcrossPortal,true)
 return {rack:b.geometry.rack,eastStripFullRoom:wet.fit.eastStrip,eastStripRackLength:str.portal.eastStrip,retainedCold:b.geometry.retainedCold,retainedCurrentInnerArch:wet.source.innerArchAuthored,archG113HistoricalOnly:b.geometry.historicalG113Jamb,
  portalY:b.geometry.portalCentreY,firstPacketNorthMm:b.geometry.firstNorthMm,wetRest:wet.exteriorRest.rest,portalEscape,dryHost:dry.host.outer,drySidecar:dry.sidecar.room,sidecarApproach:dry.sidecar.approach,
  dryFrontageMm:str.dryHost.frontageWidthMm,studyAxis:dry.preserved.studyAxis,wetExternalFixed:b.g113.sameState.externalWet,retainedNiche:b.g113.sameState.niche,retainedEmitter:b.g113.sameState.retainedEmitter,retainedHouseColdIndependent:true,walkwayPedestrianOnly:true,selectedSourceChanged:false}
}
export function compareExterior(){
 const b=bindExteriorSources(),bounds=exteriorReservationBounds(b),wet=compareWetExteriorApproach(b.g113),dry=compareWetExteriorDry(b.g113),structure=compareWetExteriorStructure(b.g113)
 const sameState=reconcileExterior(b,wet,dry,structure,bounds)
 const producers=Object.fromEntries(['wet-exterior-sources.mjs','wet-exterior-bounds.mjs','wet-exterior-approach.mjs','wet-exterior-dry.mjs','wet-exterior-structure.mjs','wet-exterior-drawings.mjs','wet-exterior.mjs'].map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')]))
 const result={schema:'had-g114-direct-exterior-maintenance/1',sourceAccount:b.account,producers,sameState,bounds,wet,dry,structure,
 decision:'REJECT the coordinated operation, retain the genuine static improvements. Direct exterior maintenance governs future wet work, but the shifted rack conflicts with intact riser, stationary tails, actual independent support, protected exterior approach, receiving and escape. Shifted dry host and offset sidecar have local static gains, but complete end-station withdrawal, carriage, support/cuts and all-circuit renewal fail. Do not adopt either scheme.',
 actual:{siteGradeAndBoundary:null,actualIndependentSupportsAndCapture:null,actualPressureIsolationAndDrain:null,actualRatedFittingsAndTailClosure:null,actualFireWeatherAndAcousticRestoration:null,actualElectricalSupplyAndCutover:null},
 physicalAcceptance:false,siteAcceptance:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false}
 return {result,source:b}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {result,source}=compareExterior(),files={'wet-exterior-result.json':JSON.stringify(result)+'\n',...drawExterior(result,source)}
 const write=process.argv.includes('--write');assert(write||process.argv.includes('--check'))
 for(const [name,contents] of Object.entries(files)){const f=new URL(name,import.meta.url);if(write)writeFileSync(f,contents);else assert.equal(readFileSync(f,'utf8'),contents,'Stale G114 '+name)}
 console.log('G114 same-source direct exterior comparison '+(write?'written':'verified')+'; both operations held')
}
