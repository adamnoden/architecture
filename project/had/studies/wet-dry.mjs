import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {bindWetDrySources} from './wet-dry-sources.mjs'
import {compareWetDryHost} from './wet-dry-host.mjs'
import {compareWetDryFeeder,feederStudyHost} from './wet-dry-feeder.mjs'
import {compareWetDryTrunk} from './wet-dry-trunk.mjs'
import {compareElectricalJoin} from './wet-dry-electrical-join.mjs'
import {drawWetDry} from './wet-dry-drawings.mjs'
export function compareWetDry(){
 const b=bindWetDrySources(),host=compareWetDryHost(b.live),trunk=compareWetDryTrunk(b.live),h=host.selectedSouthTrial
 const sharedHost={outerXYWH:h.outer,roomXYWH:h.room,boardXYWH:h.board,pvXYWH:h.pv,boardWorkingXYWH:h.boardWorking,pvWorkingXYWH:h.pvWorking,dryAisleXYWH:h.dryAisle}
 assert.deepEqual(sharedHost,feederStudyHost,'Host/feeder state mismatch')
 const feeder=compareWetDryFeeder(undefined,{host:sharedHost}),electrical=compareElectricalJoin(b,h,trunk.routes)
 assert.deepEqual(feeder.choice.host,sharedHost);assert.equal(feeder.operations.podAisleOverlapMm2,18900)
 assert.equal(host.selectedSouthTrial.geometricIndependentDryEnvelopeScreen,true)
 assert.equal(trunk.conditionalStaticRoute.allRepresentedMarginsMeet15,true)
 assert.deepEqual(trunk.rack.southAisle.rack,[9960,3905.9,1130,1758]);assert.deepEqual(trunk.rack.southAisle.aisle,[9960,3905.9,1130,700])
 assert(trunk.access.internalApproach.westShortfallMm>0&&trunk.access.internalApproach.eastShortfallMm>0)
 for(const v of [host,feeder,trunk,electrical])assert.equal(v.physicalAcceptance,false)
 const wetFixedRWT=b.live.bound.geometry.reentry.filter(v=>v.id.startsWith('E-fixed-service-platform')).map(v=>{const [x,y]=v.axesXYZMm;return [x[0],y[0],x[1]-x[0],y[1]-y[0]]})
 const r={schema:'had-coordinated-wet-electrical/1',sourceAccount:b.account,commonWalls:b.common,host,feeder,trunk,electrical,wetFixedRWT,sameState:{dryHost:sharedHost,wetRack:trunk.rack.southAisle.rack,wetAisle:trunk.rack.southAisle.aisle,localNiche:b.dry.source.local.sourceEdit,escapeReserveMm:b.dry.source.geometry.escape.recordedReserveMm,stairRetained:true,wetExternalFixed:b.wet.g110.fixedBay,independentColdRetained:true},
  decision:'HOLD. Prefer separately approachable dry west host reservation + whole former Plant wet-only; reject assembled operation. South-west host/short feeder fails independent end receiving; corrected wet tube route does not prove fitted connection, capture or independent body route. No new shared layout or source acceptance.',
  orderedPrerequisites:['Qualify new west dry host independently served from real supply, maintain all whole-house circuit and PV functions during proven cutover.','Re-author local off-axis feeder end stations, separate withdrawal rest and actual support outside dry aisle and retained Study work.','Verify occupied old vessels/controls and cargo retirement, pressure safety/heat continuity, new dry approach and all wet duty connections.','Independent positive capture, full fitted renewal, accessible isolation both sides and visible independent drain/relief receiver with blocked-failure protection.','Only then author coordinated selected geometry, with STR/IAS/HAD review and actual site/fitted evidence.'],
  actual:{newSupplierAndSite:null,actualHostStructuralFireAndAccess:null,oldElectricalAndPlantRetirement:null,newActualFeederAndPVAndAllCircuits:null,actualWetPortAndTrunkCapture:null,actualPressureIsolationDrainage:null},completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false,adoptedHouse:false}
 return {result:r,source:b}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {result,source}=compareWetDry(),files={'wet-dry-result.json':JSON.stringify(result)+'\n',...drawWetDry(result,source)}
 const write=process.argv.includes('--write');assert(write||process.argv.includes('--check'))
 for(const [name,data] of Object.entries(files)){const path=new URL(name,import.meta.url);if(write)writeFileSync(path,data);else assert.equal(readFileSync(path,'utf8'),data,'stale exact G112 '+name)}
 console.log('G112 source-joined comparison '+(write?'written':'verified')+'; no adoption')
}
