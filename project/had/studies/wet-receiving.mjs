import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {bindReceivingSources} from './wet-receiving-sources.mjs'
import {compareWetReceivingApproach} from './wet-receiving-approach.mjs'
import {compareWetReceivingDry} from './wet-receiving-dry.mjs'
import {compareWetReceivingStructure} from './wet-receiving-structure.mjs'
import {drawReceiving} from './wet-receiving-drawings.mjs'

export function reconcileReceiving(b,wet,dry,structure){
 assert.deepEqual(wet.opening.trialRawX,b.edit.rawAfter)
 assert.deepEqual(structure.arch.trialRing.raw,b.edit.rawAfter)
 assert.deepEqual(dry.sidecar.outer,structure.settings.sidecar.outer)
 assert.deepEqual(dry.sidecar.room,structure.settings.sidecar.clear)
 assert.deepEqual(dry.sidecar.approach,structure.settings.sidecar.westApproach)
 assert.deepEqual(dry.sidecar.door,structure.settings.sidecar.westDoor)
 assert.deepEqual(dry.retained.studyAxis,[3210,1911.25,600])
 assert.deepEqual(dry.retained.hostOuter,b.g112.sameState.dryHost.outerXYWH)
 assert.deepEqual(dry.retained.dryAisle,b.g112.sameState.dryHost.dryAisleXYWH)
 assert.deepEqual(wet.receiving.unchangedRack,structure.containment.rack)
 assert.deepEqual(wet.receiving.unchangedDryAisle,structure.containment.aisle)
 assert.deepEqual(wet.receiving.unchangedRack,b.g112.sameState.wetRack)
 assert.deepEqual(wet.receiving.unchangedDryAisle,b.g112.sameState.wetAisle)
 assert.equal(wet.topology.topologyProvedDisconnected,true)
 assert.equal(dry.sidecar.commonActorWidthDeficitMm,25)
 assert.equal(wet.completeRouteProved,false);assert.equal(dry.completeDryRenewalQualified,false);assert.equal(structure.completeRouteProved,false)
 for(const x of [wet,dry,structure])for(const k of ['physicalAcceptance','operationalPermission','adoptedHouse'])assert.equal(x[k],false)
 return {jamb:b.edit.rawAfter,sidecar:dry.sidecar.room,wetRack:b.g112.sameState.wetRack,wetAisle:b.g112.sameState.wetAisle,externalWet:b.g112.sameState.wetExternalFixed,retainedHost:b.g112.sameState.dryHost,retainedStudyAxis:dry.retained.studyAxis,retainedCold:wet.retainedCold.vertices,retainedEmitter:b.g112.trunk.emitter.relocatedPull,niche:b.g112.sameState.localNiche,stairRetained:true,escapeReserveMm:17.5,canonicalEdit:false}
}
export function compareReceiving(){
 const b=bindReceivingSources(),wet=compareWetReceivingApproach(b.g112),dry=compareWetReceivingDry(b.g112),structure=compareWetReceivingStructure(b.g112)
 const sameState=reconcileReceiving(b,wet,dry,structure)
 const producers=Object.fromEntries(['wet-receiving-sources.mjs','wet-receiving-approach.mjs','wet-receiving-dry.mjs','wet-receiving-structure.mjs','wet-receiving-drawings.mjs','wet-receiving.mjs'].map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')]))
 const result={schema:'had-g113-independent-receiving-stations/1',sourceAccount:b.account,producers,sameState,edit:{changedWallId:b.edit.changedWallId,rawBefore:b.edit.rawBefore,rawAfter:b.edit.rawAfter,unchangedWallCount:b.edit.unchangedWallCount},wet,dry,structure,
 decision:'REJECT both receiving operations in the same held comparison. Local +125 east raw jamb fit is positive but the retained cold/low wet arrival blocks approach; upper first-rest transfer clashes and independent rest does not fit. 675×1200 west sidecar has no independent complete worker/receiver space or renewable feeder route. Do not move the whole house.',
 actual:{measuredFittingsAndPositiveCapture:null,actualColdSupplyAndIsolation:null,actualStructuralAndFireInterfaces:null,actualDrySiteAccessAndRoof:null,actualPressureDrainAndReceiver:null,actualElectricalSupplyAndAllCircuitCutover:null},
 completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false,adoptedHouse:false}
 return {result,source:b}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {result,source}=compareReceiving(),files={'wet-receiving-result.json':JSON.stringify(result)+'\n',...drawReceiving(result,source)}
 const write=process.argv.includes('--write');assert(write||process.argv.includes('--check'))
 for(const [name,data] of Object.entries(files)){const path=new URL(name,import.meta.url);if(write)writeFileSync(path,data);else assert.equal(readFileSync(path,'utf8'),data,'stale G113 '+name)}
 console.log('G113 exact same-source receiving comparison '+(write?'written':'verified')+'; both rejected; no adoption')
}
