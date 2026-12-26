import test from 'node:test'
import assert from 'node:assert/strict'
import {tsImport} from 'tsx/esm/api'
import {compareWetTerminalCutover,wetTerminalCutoverSettings} from './wet-terminal-cutover.mjs'
const {readWetTerminalSource}=await tsImport('./wet-terminal-source.mjs',import.meta.url)
const s=readWetTerminalSource(),r=compareWetTerminalCutover(s)
test('source-straight local stubs avoid retained cold without claiming an actual fitting',()=>{
 assert.deepEqual(r.sourceStraight,[[10350,5000,2945],[10350,4000,2945]])
 assert.deepEqual(r.chamber,[10190,4400,2500,320,430,575])
 assert.deepEqual(r.actualWindowReservesMm,[400,170])
 assert.equal(r.routes.length,4)
 assert(r.minimumColdReserveMm>2&&r.minimumPairReserveMm>0)
 assert(r.minimumRetainedReserveMm>0&&r.minimumChamberReserveMm>0&&r.minimumLocalBodyReserveMm>0)
 assert(r.localReservationPositive)
 assert(!r.physicallyConnected&&!r.completeRouteProved&&!r.physicalAcceptance)
 assert(Object.values(r.holds).every(x=>x===null))
})
test('wider first attempt would invade actual pre-elbow cover; no manufactured platform',()=>{
 const rejected=compareWetTerminalCutover(s,{...wetTerminalCutoverSettings,windowY:[4400,4900],riseY:{...wetTerminalCutoverSettings.riseY,hot:4800,return:4820}})
 assert(rejected.routeMargins.find(x=>x.route==='hot'&&x.id==='unchanged-cover-before-elbow').reserveMm<0)
 assert(rejected.chamberMargins.find(x=>x.id==='unchanged-cover-before-elbow').reserveMm<0)
 assert(!rejected.localReservationPositive)
 assert.equal(r.access.minimumStanceReserveMm,25)
 assert(r.access.platformLowerBoundMm>1300)
 assert(r.access.reachRows.every(x=>x.fflDistanceMm>r.access.sourceReachLimitMm))
 assert(r.access.previousCylinderWorkingFieldOverlapMm2>0&&!r.access.qualified)
})
