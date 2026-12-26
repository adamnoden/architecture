import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetSouthSources} from './wet-south-sources.mjs'
import {compareWetSouthEntry} from './wet-south-entry.mjs'
import {compareWetSouthRoute,wetSouthRouteSettings as S} from './wet-south-route.mjs'
const b=bindWetSouthSources(),e=compareWetSouthEntry(),r=compareWetSouthRoute(b,e)
test('four exact fixed bay axes terminate at south entry, no invented datum or transition',()=>{
 assert.deepEqual(r.connections.map(p=>p.bayXY),[[12650,-2421],[12650,-2971],[12650,-3521],[12650,-4071]])
 assert.deepEqual(r.connections.map(p=>p.outsideThermalEndpoint),[[10165,-200,2465],[10005,-200,2465],[9795,-200,2465],[9635,-200,2465]])
 assert(r.connections.every(p=>p.actualGradeTie===null&&p.actualSleeveFit===null))
 assert(r.connections.every(p=>p.bayXY.every((v,i)=>v===p.lowerExactEndpoint[i])))
 assert.equal(r.selected.minimumInstalledPairReserveMm,5.892917)
 assert.equal(r.selected.minimumPlanReserveMm,122.946459)
 assert.equal(r.selected.reentry.length,74)
 for (const c of [r.selected,r.equalPitch,r.raised]) assert(Number.isFinite(c.reentry.find(p=>p.id==='MAT-duty-power-incoming').reserveMm),'Degenerate incoming-power plan must retain a finite reserve')
 assert(r.selected.reentry.every(v=>!v.qualified))
 assert(r.selected.utilityRemoval.stages.every(v=>v.minimumNewEnvelopeMargin>0))
 assert.equal(r.selected.utilityRemoval.physicalRemovalAccepted,false)
 assert(r.selected.minimumColdReserveMm>0)
})
test('segmentation screens complete vertical sweep, selected 160 pitch fails despite positive installed gap',()=>{
 assert.equal(r.selected.parts.length,18)
 assert(r.selected.parts.every(p=>p.lengthMm<=1200&&!p.qualified))
 assert.equal(r.selected.minimumMovingSiblingReserveMm,-22.053541)
 assert.equal(r.selected.minimumElevatedRestSiblingReserveMm,78.027083)
 assert(r.selected.incompleteModules.every(m=>m.upperStemStraightMm===65&&!m.qualified))
 assert.equal(r.selected.parts[0].stationarySameLegAxialReserveMm,27.946459)
})
test('equal pitch and raised dogleg clear represented straight envelopes only',()=>{
 assert.equal(r.equalPitch.minimumInstalledPairReserveMm,55.892917)
 assert.equal(r.equalPitch.minimumMovingSiblingReserveMm,27.946459)
 assert.equal(r.raised.minimumMovingSiblingReserveMm,27.946459)
 assert(r.raised.incompleteModules.every(m=>m.upperStemStraightMm===600&&m.elbows===4&&!m.qualified))
 assert(r.raised.legLengths.some(m=>m.straightMm===335&&!m.horizontal))
 assert(r.raised.legLengths.some(m=>m.straightMm===350&&m.horizontal&&m.segments===0))
 assert.equal(r.equalPitch.adopted,false);assert.equal(r.raised.adopted,false)
 assert(r.lowLevelSensitivity.every(m=>m.headToGaugeRestTopMm<0&&!m.adopted))
})
test('no source or manufactured rating; wrong south endpoint rejects',()=>{
 assert.equal(r.selected.minimumPadFeederReserveMm,15.946459)
 assert(r.selected.padChecks.every(p=>p.actualBearing===null))
 assert.equal(r.completeRouteProved,false);assert.equal(r.physicalAcceptance,false);assert.equal(r.siteAcceptance,false)
 assert.throws(()=>compareWetSouthRoute(b,e,{...S,actual:{...S.actual,foundations:'invented'}}),/Actual evidence cannot be invented/)
 const bad=structuredClone(e);bad.selected.routePorts[0].xMm++
 assert.throws(()=>compareWetSouthRoute(b,bad))
})
