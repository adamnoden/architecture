import test from 'node:test'
import assert from 'node:assert/strict'
import {bindWetSouthSources} from './wet-south-sources.mjs'
import {compareWetSouthEntry} from './wet-south-entry.mjs'
import {compareWetSouthStaggeredRoute,compareWetSouthStaggeredWholeMoving,compareWetSouthStaggeredRelocatedPads,staggeredRouteSettings as S} from './wet-south-staggered-route.mjs'
import {compareWetSouthStaggeredAccess} from './wet-south-access-staggered.mjs'
const b=bindWetSouthSources(),e=compareWetSouthEntry(),r=compareWetSouthStaggeredRoute(b,e),x=r.raised
test('staggered direct entry fails at low tangent, fixed bay and source entry exact',()=>{
 assert.deepEqual(r.direct.map(p=>p.availableVerticalBeforeBendMm),[100,-90,100,-90])
 assert.equal(r.directWholeFamilyFitsBends,false)
 assert.deepEqual(r.connections.map(p=>p.outsideThermalEndpoint),[[9950,-200,2500],[9820,-200,2290],[9690,-200,2500],[9560,-200,2290]])
 assert(r.connections.every(p=>p.actualTransition===null&&p.upperStem.slice(0,2).every((v,i)=>v===p.retainedLowerEndpoint[i])))
})
test('raised staggered approach finite installed and retained checks are positive but not qualification',()=>{
 assert.equal(x.minimumInstalledPairReserveMm,92.874698)
 assert.equal(x.minimumPlanReserveMm,122.946459)
 assert.equal(x.minimumPadTubeReserveMm,72.946459)
 assert.equal(x.reentry.length,74)
 assert(x.reentry.every(p=>!p.qualified&&(p.reserveMm===null||p.reserveMm>0)))
 assert(x.utilityRemoval.stages.every(p=>p.minimumNewEnvelopeMargin>0))
 assert.equal(x.opposedBearingReservation.terminalOverhangToStepMm,200)
 assert.equal(x.actualOpposedBearingAndFrame,null)
 assert.deepEqual(x.idealStationaryHeadReachDeficitMm,[833,623,833,623])
 assert.deepEqual(x.duties.map(p=>p.upperStemStraightMm),[600,390,600,390])
 assert(x.duties.every(p=>p.verticalDoglegStraightMm===300&&!p.qualified))
})
test('bidirectional finite straight move is separated, upward-only and full source gauge fail',()=>{
 assert.equal(x.parts.length,18)
 assert.equal(x.minimumDirectionalMovingSiblingReserveMm,30.881624)
 assert.equal(x.minimumCommonUpwardMovingSiblingReserveMm,-52.053541)
 assert.equal(x.minimumFullSourceGaugeSiblingReserveMm,-77.053541)
 assert(x.parts.every(p=>p.lengthMm<=1200&&!p.qualified&&p.actualDriveAndFirstRest===null))
 assert(x.parts.filter(p=>p.id.startsWith('dhw-return')).every(p=>p.moveMm===-250))
 assert(x.parts.filter(p=>p.id.startsWith('dhw-hot')).every(p=>p.moveMm===250))
 assert(x.segments.filter(p=>!p.horizontal).every(p=>p.parts.length===0))
})
test('wrong endpoint and fabricated actual evidence rejected',()=>{
 const bad=structuredClone(e);bad.staggered.routePorts[0].xMm++
 assert.throws(()=>compareWetSouthStaggeredRoute(b,bad))
 assert.throws(()=>compareWetSouthStaggeredRoute(b,e,{...S,actual:{...S.actual,qualifiedJoints:'invented'}}),/Actual evidence cannot be invented/)
 assert.equal(r.completeRouteProved,false);assert.equal(r.physicalAcceptance,false);assert.equal(r.siteAcceptance,false)
})

test('fresh full-body finite 117 mm radius passes represented sibling, tail and rest targets; 118 mm fails',()=>{
 const a=compareWetSouthStaggeredAccess(b,r),pass=compareWetSouthStaggeredWholeMoving(b,r,a),fail=compareWetSouthStaggeredWholeMoving(b,r,a,118)
 assert.equal(pass.rows.length,18)
 assert.equal(pass.necessaryMaximumRadiusFromTailGapMm,117.946459)
 assert.equal(pass.minima.movingSibling,16.850665)
 assert.equal(pass.minima.sameLegStationaryTail,15.946459)
 assert.equal(pass.minima.firstRestSibling,118.235987)
 assert.equal(pass.minima.installedToRestSeparation,16)
 assert(pass.allRepresentedReservesMeetTarget)
 assert.equal(fail.minima.sameLegStationaryTail,14.946459)
 assert(!fail.allRepresentedReservesMeetTarget)
 assert.equal(pass.physicalAcceptance,false);assert(pass.rows.every(p=>!p.qualified))
})
test('exact alternative pad list is freshly checked; retained prior list unchanged',()=>{
 const a=compareWetSouthStaggeredAccess(b,r),plans=a.platformComparison.alternativePads
 const fresh=compareWetSouthStaggeredRelocatedPads(b,r,plans)
 assert.equal(fresh.previousExternalPlans.length,12);assert.equal(fresh.alternativePlans.length,10)
 assert.equal(fresh.preservedFixedBayPads.length,4);assert.equal(fresh.removed.length,2)
 assert.equal(fresh.independentApproachSpanMm,1751)
 for(const k of ['tubeReserve','lowerReserve','retainedPlanReserve','phaseReserve'])
  assert.equal(fresh.minima[k],Math.min(...a.platformComparison.alternativePadChecks.map(v=>v[k])),k)
 assert(fresh.allRepresentedPlanReservesMeet15);assert.equal(fresh.physicalAcceptance,false)
 assert.throws(()=>compareWetSouthStaggeredRelocatedPads(b,r,fresh.previousExternalPlans),/Alternative pads/)
})
