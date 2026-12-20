import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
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

const topology = {
  identities: [
    { id: 'high-receiver', aliases: ['east-hatch-high', 'high-rill'] },
    { id: 'low-receiver', aliases: ['east-hatch-low'] },
    { id: 'high-terminal', aliases: ['first-discharge', 'first-destination'] },
    { id: 'low-terminal', aliases: ['second-discharge'] },
    { id: 'high-domain', aliases: ['surcharge-a', 'flood-a'] },
    { id: 'low-domain', aliases: ['surcharge-b'] },
  ],
  high: { path: ['east-hatch-high'], terminal: 'first-discharge', backwaterDomain: 'surcharge-a' },
  low: { path: ['east-hatch-low'], terminal: 'second-discharge', backwaterDomain: 'surcharge-b' },
}
const compareTopology = (changes = {}) => run({
  receiverTopology: { ...topology, ...changes },
  sharedDownstreamObjects: [],
})

test('separate canonical names still withhold independence and unresolved references stay unknown', () => {
  const distinct = compareTopology()
  assert.equal(distinct.independence, 'withheld')
  assert.deepEqual(distinct.receiverTopology.high, {
    path: ['high-receiver'], terminal: 'high-terminal', backwaterDomain: 'high-domain',
  })
  const partial = compareTopology({ low: { path: ['east-hatch-low', null, 'unregistered'], terminal: null, backwaterDomain: null } })
  assert.deepEqual(partial.receiverTopology.low.path, ['low-receiver', null, null])
  assert.ok(partial.holds.includes('LOW_RECEIVER_TOPOLOGY_UNBOUND'))
  assert.equal(partial.independence, 'withheld')
  assert.equal(partial.firstHarmMarginMm, null)
  assert.equal(partial.dryExitMarginMm, null)
})

test('route aliases, a shared terminal and a shared backwater domain reject independently', () => {
  for (const [low, code] of [
    [{ path: [' HIGH-RILL ', null] }, 'SHARED_DOWNSTREAM_ROUTE_COMPONENT'],
    [{ terminal: 'FIRST-DESTINATION' }, 'SHARED_DOWNSTREAM_TERMINAL'],
    [{ backwaterDomain: 'Flood-A' }, 'SHARED_DOWNSTREAM_BACKWATER_DOMAIN'],
    [{ path: ['first-destination'] }, 'SHARED_DOWNSTREAM_ROUTE_COMPONENT'],
    [{ path: ['flood-a'] }, 'SHARED_DOWNSTREAM_ROUTE_COMPONENT'],
  ]) {
    const result = compareTopology({ low: { ...topology.low, ...low } })
    assert.deepEqual(result.failures, [code])
    assert.equal(result.independence, 'rejected')
    assert.equal(result.warningBeforeHarm, 'withheld')
    assert.equal(result.dryEscape, 'withheld')
  }
  assert.throws(() => compareTopology({
    identities: [...topology.identities, { id: 'separate-id', aliases: [' High-Rill '] }],
  }), /Ambiguous downstream topology alias/)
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

test('the private plate uses the finite outlet mouth after a width edit and rejects a mixed receipt', () => {
  const root = fileURLToPath(new URL('../../../', import.meta.url))
  const fixture = mkdtempSync(join(tmpdir(), 'rwt-mouth-plate-'))
  try {
    const evidence = JSON.parse(readFileSync(new URL('./.private/east-ground-downstream-sweep.json', import.meta.url)))
    const paths = new Set([...Object.keys(evidence.inputs),
      'project/rwt/studies/east-ground-warning-observation.json', 'project/had/studies/water-replan.json'])
    for (const path of paths) {
      mkdirSync(dirname(join(fixture, path)), { recursive: true })
      cpSync(join(root, path), join(fixture, path))
    }
    const geometryPath = 'project/rwt/studies/east-ground-warning.json'
    const geometry = JSON.parse(readFileSync(join(fixture, geometryPath)))
    geometry.outletClearWidthMm -= 1
    const bytes = JSON.stringify(geometry, null, 2) + '\n'
    writeFileSync(join(fixture, geometryPath), bytes)
    evidence.inputs[geometryPath] = createHash('sha1').update(`blob ${Buffer.byteLength(bytes)}\0`).update(bytes).digest('hex')
    // Only the nominal terminal width changes. The unchanged 300 mm adverse
    // hydraulic comparison retains its original calculations and source bytes.
    evidence.mouths.highY[1] -= 1
    const receipt = join(fixture, 'evidence.json'), output = join(fixture, 'plate.svg')
    writeFileSync(receipt, JSON.stringify(evidence))
    const script = fileURLToPath(new URL('./east-boundary-rejection.py', import.meta.url))
    const args = [script, '--repo', fixture, '--evidence', receipt, '--out', output]
    const fresh = spawnSync('python3', args, { encoding: 'utf8' })
    assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr)
    const svg = readFileSync(output, 'utf8')
    assert.ok(svg.includes('551 gap'))
    assert.ok(svg.includes('Terminal clear 599'))
    evidence.mouths.highY = geometry.highLaneYRangeMm
    writeFileSync(receipt, JSON.stringify(evidence))
    const mixed = spawnSync('python3', args, { encoding: 'utf8' })
    assert.notEqual(mixed.status, 0)
    assert.match(mixed.stderr, /does not bind the finite outlet mouth/)
  } finally { rmSync(fixture, { recursive: true, force: true }) }
})
