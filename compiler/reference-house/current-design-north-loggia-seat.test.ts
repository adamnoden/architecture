import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { replayNorthLoggiaClosure } from '../../project/str/studies/north-loggia-seat-closure.js'
import { replayNorthLoggiaUplift } from './current-design/north-loggia-seat.js'

const studies = new URL('../../project/str/studies/', import.meta.url)
const read = (name: string) => JSON.parse(readFileSync(new URL(name, studies), 'utf8'))
const caseInput = read('north-loggia-seat-closure-inputs.json')
const replay = replayNorthLoggiaClosure(caseInput)
const { section, replays } = replay

test('north loggia replays the current /10 datum and finite X7300 bearing geometry', () => {
  const reference = read('steel-precast-upper-envelope-core.json')
  assert.equal(replay.source.caseDigest, reference.source.caseDigest)
  assert.deepEqual([section.xMm, section.nominalEaveZMm, section.firstFflZMm], [7300, 7450, 3800])
  assert.ok(Math.abs(section.raisedEaveZMm - (7450 + 132.40535027549902)) < 1e-7)
  assert.deepEqual(replay.separateHistoricalControl, { xMm: 7505.625, offsetEastMm: 205.625 })
  assert.deepEqual(section.heels.map(heel => [heel.centreXYMm[1], heel.masonryHeadZMm, ...heel.portal.wallFacesYMm]),
    [[8082.5, 6830, 8012.5, 8152.5], [11667.5, 6830, 11597.5, 11737.5]])
  assert.ok(section.heels.every(heel => heel.bearingGeometryScreen && Math.abs((heel.heelStockAfterSettingMm ?? 0) - 12.6075128227) < 1e-7))
  assert.ok(section.heels.every(heel => heel.portal.ends.every(end => end.footingId === null)))
  assert.deepEqual(replays.current.diagnostics.map(d => d.code), ['NORTH_LOGGIA_NO_LOCATED_HEEL', 'NORTH_LOGGIA_NO_LOCATED_HEEL'])
  assert.ok(replays.raisedUplift.diagnostics.some(d => d.code === 'NORTH_LOGGIA_TRANSFER_TO_PORTAL_MISSING'))
  assert.equal(section.bearingResistanceQualified, false)
})

test('one removed restraint fails only at the loaded court east interface', () => {
  const baseline = replays.successorUplift, adverse = replays.upliftWithoutLowerRestraint
  assert.equal(baseline.syntheticPathContinuous, true)
  assert.equal(adverse.syntheticPathContinuous, false)
  assert.equal(adverse.successorRodForcesCalculated, false)
  assert.equal(adverse.signedRoofActionsAdmitted, false)
  assert.equal(adverse.foundationAnchorsAuthored, false)
  assert.deepEqual(adverse.diagnostics, [{
    code: 'NORTH_LOGGIA_LOWER_RESTRAINT_MISSING',
    interfaceId: 'portal-court/east/steel-to-lower-restraint',
  }])
  const court = adverse.portals[0], garden = adverse.portals[1]
  assert.ok(Math.abs(court.bearings[0].nominalBearingTensionProbeKn - 0.078093306288) < 1e-8)
  assert.ok(Math.abs(court.bearings[1].nominalBearingTensionProbeKn - 0.921906693712) < 1e-8)
  assert.deepEqual(garden.bearings.map(bearing => bearing.nominalBearingTensionProbeKn), [0, 0])
  assert.deepEqual(adverse.portals.map(portal => portal.bearings.map(bearing => bearing.lowerCapture)),
    [['proposed', 'unlocated'], ['proposed', 'proposed']])
})

test('the dry-side passage proposal identifies each current floor collision', () => {
  assert.deepEqual(replay.successorPassages.map(passage => passage.unitTerritoryClashes),
    [[{ unitId: 'west-gallery-north/P1', widthMm: 40, depthMm: 40 }],
      [{ unitId: 'east-gallery-north/P1', widthMm: 40, depthMm: 40 }],
      [{ unitId: 'north-west-inner/P3', widthMm: 40, depthMm: 15 }],
      [{ unitId: 'north-east/P1', widthMm: 40, depthMm: 40 }]])
  assert.ok(replay.successorPassages.every(passage => passage.reserveAfterFinishAndSettingMm === 1.75))
})

test('the uplift replay rejects invalid capture claims and cannot qualify an unlocated heel', () => {
  assert.throws(() => replayNorthLoggiaUplift(section, caseInput.raisedSeat, 'missing' as never, 1))
  const invalidRestraint = { ...caseInput.raisedSeat, footingCapture: {} }
  assert.throws(() => replayNorthLoggiaUplift(section, invalidRestraint, 'portal-court', 1))
  const completeFixture = { ...caseInput.raisedSeat, heelCapture: 'proposed', transferToPortal: 'proposed',
    footingCapture: Object.fromEntries(section.heels.flatMap(heel => heel.portal.ends.map(end => [end.id, 'proposed']))) }
  const current = replayNorthLoggiaUplift(replays.current, completeFixture, 'portal-garden', 1)
  assert.equal(current.syntheticPathContinuous, false)
  assert.deepEqual(current.diagnostics, [{ code: 'NORTH_LOGGIA_HEEL_GEOMETRY_UNRESOLVED', interfaceId: 'north-roof/portal-garden' }])
})

test('the checked north-loggia section renders from the same native replay', () => {
  const directory = mkdtempSync(join(tmpdir(), 'north-loggia-section-'))
  try {
    const nativeReplay = join(directory, 'replay.json')
    const rendered = join(directory, 'section.svg')
    writeFileSync(nativeReplay, JSON.stringify(replay))
    execFileSync(process.execPath, [fileURLToPath(new URL('north-loggia-seat-decision-section.mjs', studies)), nativeReplay, rendered])
    assert.deepEqual(readFileSync(rendered), readFileSync(new URL('north-loggia-seat-decision-section.svg', studies)))
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
