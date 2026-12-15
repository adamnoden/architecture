import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { assessEastGroundDownstream } from './east-ground-downstream.mjs'
const source = JSON.parse(readFileSync(new URL('./east-ground-downstream.json', import.meta.url)))
const warning = JSON.parse(readFileSync(new URL('./east-ground-warning.json', import.meta.url)))
const [cx,,cl] = warning.chamber.planMm
const outletBed = warning.highProfileXZMm.at(-1)[1] - warning.extendedReach.lengthMm / warning.extendedReach.fallDenominator
const [ox, oy, ol, ow] = warning.ordinaryLanePlanMm
const mouths = { high: { xMm: cx + cl, yRangeMm: warning.highLaneYRangeMm, freeDischargeStageUpperExclusiveZMm: outletBed - 5 },
  low: { xMm: ox + ol, yRangeMm: [oy, oy + ow], freeDischargeStageUpperExclusiveZMm: null } }
const run = (changes = {}, failure = 'none') => assessEastGroundDownstream({ source: { ...source, ...changes }, mouths, expectedDatum: warning.datum, failure })
test('current source gap stays unproved and preserves exact rejected sensitivity', () => {
  const result = run()
  assert.equal(result.status, 'withheld')
  assert.equal(result.planGapMm, 550)
  assert.equal(result.rejectedSensitivity.dividerReserveMm, -1)
  assert.equal(result.rejectedSensitivity.highFreeDischargeReserveMm, -21)
  assert.equal(result.rejectedSensitivity.status, 'rejected')
  for (const code of ['HIGH_RECEIVING_ROUTE_UNBOUND','LOW_RECEIVING_ROUTE_UNBOUND','CONTINUOUS_SEPARATOR_UNBOUND','FIRST_VULNERABLE_OPENING_UNBOUND','DRY_EGRESS_UNBOUND','DRY_INSPECTION_AND_CLEARING_UNBOUND']) assert.ok(result.holds.includes(code))
})
test('blocked high and shared obstruction reject; blocked low cannot establish an emergency receiving route', () => {
  assert.ok(run({}, 'high-blocked').failures.includes('EMERGENCY_RECEIVING_ROUTE_BLOCKED'))
  assert.ok(run({}, 'shared-obstruction').failures.includes('SHARED_DOWNSTREAM_OBSTRUCTION'))
  assert.equal(run({}, 'low-blocked').status, 'withheld')
  assert.ok(run({ sharedDownstreamObjects: ['one-common-drain'] }).failures.includes('SHARED_DOWNSTREAM_OBJECT'))
})
test('finite separator loses its result at crest, either end or bottom, despite a plan gap', () => {
  const bed = outletBed - 100, join = warning.highProfileXZMm.at(-1)[0], end = mouths.high.xMm
  const separator = { extentXMm: [join,end], extentYMm: [mouths.high.yRangeMm[1],mouths.high.yRangeMm[1]+100],
    bottomZMm:bed, crestZMm: source.rejectedSensitivity.sharedStageZMm+1,
    upstreamJoinXMm:join,downstreamJoinXMm:end,sealedBedZMm:bed }
  const control = run({separator})
  assert.equal(control.status,'withheld')
  assert.equal(control.separator.crestReserveAtSensitivityMm,1)
  for(const [edit,code] of [
    [{crestZMm:separator.crestZMm-1},'SEPARATOR_CREST_REACHED'],
    [{extentXMm:[join+1,end]},'SEPARATOR_UPSTREAM_END_BYPASS'],
    [{extentXMm:[join,end-1]},'SEPARATOR_DOWNSTREAM_END_BYPASS'],
    [{bottomZMm:bed+1},'SEPARATOR_UNDERFLOW_BYPASS'],
  ]) assert.ok(run({separator:{...separator,...edit}}).failures.includes(code))
  assert.equal(control.independence,'withheld')
  assert.equal(control.warningBeforeHarm,'withheld')
})

test('different boundaries and datum cannot claim independence',()=>{
 const result=assessEastGroundDownstream({source,mouths:{...mouths,low:{...mouths.low,xMm:mouths.low.xMm+1}},expectedDatum:warning.datum})
 assert.ok(result.holds.includes('RECEIVING_MOUTHS_AT_DIFFERENT_BOUNDARIES'))
 assert.equal(result.independence,'withheld')
 const offsetOverlap=assessEastGroundDownstream({source,mouths:{...mouths,low:{...mouths.low,xMm:mouths.low.xMm+1,yRangeMm:mouths.high.yRangeMm}},expectedDatum:warning.datum})
 assert.equal(offsetOverlap.planGapMm,null)
 assert.equal(offsetOverlap.status,'withheld')
 assert.ok(!offsetOverlap.failures.includes('RECEIVING_MOUTHS_OVERLAP'))
 assert.throws(()=>assessEastGroundDownstream({source,mouths,expectedDatum:'other-datum'}),/datum/)
})

test('an unknown end cannot hide a known upstream bypass; malformed mouths reject',()=>{
 const x=warning.highProfileXZMm.at(-1)[0], end=mouths.high.xMm, bed=outletBed-100
 const separator={extentXMm:[x+1,end],extentYMm:[mouths.high.yRangeMm[1],mouths.high.yRangeMm[1]+100],bottomZMm:bed,crestZMm:source.rejectedSensitivity.sharedStageZMm+1,upstreamJoinXMm:x,downstreamJoinXMm:null,sealedBedZMm:bed}
 const result=run({separator})
 assert.equal(result.separator.upstreamGapMm,1)
 assert.equal(result.separator.downstreamGapMm,null)
 assert.ok(result.failures.includes('SEPARATOR_UPSTREAM_END_BYPASS'))
 assert.ok(result.holds.includes('SEPARATOR_ENDS_OR_BOTTOM_UNBOUND'))
 assert.throws(()=>assessEastGroundDownstream({source,mouths:{...mouths,high:{...mouths.high,xMm:NaN}},expectedDatum:warning.datum}),/finite receiving mouths/)
 assert.throws(()=>assessEastGroundDownstream({source,mouths:{...mouths,high:{...mouths.high,yRangeMm:[0,NaN]}},expectedDatum:warning.datum}),/finite receiving mouths/)
})

test('the private dimensioned plate remains reproducible from current source and checked hydraulic evidence', () => {
  const script = fileURLToPath(new URL('./east-boundary-rejection.py', import.meta.url))
  const evidence = fileURLToPath(new URL('./.private/east-ground-downstream-sweep.json', import.meta.url))
  const result = spawnSync('python3', [script, '--evidence', evidence, '--check'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stdout + result.stderr)
})
