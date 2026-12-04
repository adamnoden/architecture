import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { formedStripFamilyWcWitness } from './formed-strip-family-wc.mjs'

const study = formedStripFamilyWcWitness()
const row = id => study.cases.find(c => c.id === id)
const choice = {
  id: 'local-control', portId: 'family-wet-room-port-trial', tailPart: 'plain-retained-wc-tail',
  terminalPart: 'above-floor-demountable-terminal-and-support',
  boreShiftXYMm: [0, 0], tailShiftXYMm: [0, 0], terminalShiftXYMm: [0, 0], hypotheticalMinimumRadialAnnulusMm: null,
}
const run = fields => formedStripFamilyWcWitness([{ ...choice, ...fields }]).cases[0]
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, String(actual) + ' != ' + expected)

test('the actual family WC has a plain 110 tail, 160 bore and a separate 200 terminal, with no seal or design admitted', () => {
  const { parts, fixedColumn, unresolvedActualSeal } = study
  assert.equal(parts.portId, 'family-wet-room-port-trial')
  assert.deepEqual([parts.plainTailOuterDiameterMm, parts.boreDiameterMm, parts.aboveFloorTerminalEnvelopeMm], [110, 160, 200])
  assert.equal(parts.lowBranchAxisOffsetXMm, 20)
  assert.deepEqual(fixedColumn.boreCentreBounds, { xMm: [11402.5, 11462.5], yMm: [6240, 6295] })
  assert.deepEqual(fixedColumn.aboveFloorTerminalCentreBounds, { xMm: [11422.5, 11442.5], yMm: [6260, 6275] })
  assert.equal(fixedColumn.minimumAuthoredClearanceMm, 25)
  assert.deepEqual(study.flange.xExtentMm, [9230, 11661.6])
  near(study.flange.southFaceYMm, 6372.7)
  assert.equal(study.installedOrStructuralAcceptance, false)
  assert.ok(Object.values(unresolvedActualSeal).every(v => v === null))
  const nominal = row('nominal-author-centres')
  assert.equal(nominal.idealAnnulus.minimumSeparationMm, 25)
  assert.equal(nominal.idealAnnulus.hypotheticalMinimumRuledOut, null)
  assert.equal(nominal.idealAnnulus.hypotheticalEccentricityPlusMinimumMm, null)
  near(nominal.separateFlange.nominalBareBoreGeometricClearanceMm, 32.7)
  assert.deepEqual(nominal.fixedColumn.chosenAboveFloorTerminal.edgeReservesMm, [35, 35, 25, 40])
})

test('the independent ±25 former controls exhaust a positive seal despite geometric flange clearance', () => {
  const cases = [row('independent-former-25-north'), row('independent-former-25-south')]
  for (const [i, c] of cases.entries()) {
    assert.deepEqual(c.idealAnnulus.boreMinusTailXYMm, [0, i ? -25 : 25])
    assert.equal(c.idealAnnulus.eccentricityMm, 25)
    assert.equal(c.idealAnnulus.minimumSeparationMm, 0)
    assert.equal(c.idealAnnulus.anyPositiveAnnulusRuledOut, true)
    near(c.separateFlange.nominalBareBoreGeometricClearanceMm, i ? 57.7 : 7.7)
    assert.equal(c.fixedColumn.boreProjection.minimumReserveMm, i ? 20 : 35)
    assert.equal(c.fixedColumn.chosenAboveFloorTerminal.minimumReserveMm, 25)
    assert.equal(c.fixedColumn.counterfactualIfTerminalFollowsBore.minimumReserveMm, i ? 0 : 15)
  }
  const southNearest = cases[1].fixedColumn.counterfactualIfTailAndTerminalRemainCoaxial
  assert.deepEqual(southNearest.nearestCentreWithinAuthoredTerminalBoundsXYMm, [11432.5, 6260])
  assert.equal(southNearest.smallestEccentricityToBoreMm, 25)
  assert.equal(southNearest.anyPositiveAnnulusRuledOut, true)
})

test('true diagonal movement uses all-distance eccentricity and the explicit e plus a threshold', () => {
  const diagonal = row('diagonal-former-15-east-20-north')
  assert.deepEqual(diagonal.idealAnnulus.boreMinusTailXYMm, [15, 20])
  assert.equal(diagonal.idealAnnulus.eccentricityMm, 25)
  assert.equal(diagonal.idealAnnulus.anyPositiveAnnulusRuledOut, true)
  near(diagonal.separateFlange.nominalBareBoreGeometricClearanceMm, 12.7)
  const equal = run({ boreShiftXYMm: [3, 4], hypotheticalMinimumRadialAnnulusMm: 20 }).idealAnnulus
  assert.equal(equal.hypotheticalEccentricityPlusMinimumMm, 25)
  assert.equal(equal.hypotheticalMinimumRuledOut, false)
  const exceeded = run({ boreShiftXYMm: [3, 4], hypotheticalMinimumRadialAnnulusMm: 20.01 }).idealAnnulus
  assert.equal(exceeded.hypotheticalMinimumRuledOut, true)
  assert.equal(study.unresolvedActualSeal.allowableRadialAnnulusMm, null)
})

test('exact tangency rules out every positive hypothetical annulus, even when e plus a rounds to the budget', () => {
  const tangent = run({ boreShiftXYMm: [15, 20], hypotheticalMinimumRadialAnnulusMm: 0 }).idealAnnulus
  assert.equal(tangent.minimumSeparationMm, 0)
  assert.equal(tangent.hypotheticalMinimumRuledOut, false)
  const positive = run({ boreShiftXYMm: [15, 20], hypotheticalMinimumRadialAnnulusMm: Number.EPSILON }).idealAnnulus
  assert.equal(positive.minimumSeparationMm, 0)
  assert.equal(positive.anyPositiveAnnulusRuledOut, true)
  assert.equal(positive.hypotheticalEccentricityPlusMinimumMm, positive.radiusBudgetMm)
  assert.equal(positive.hypotheticalMinimumRuledOut, true)
  const available = run({ boreShiftXYMm: [15, 19.999999999999], hypotheticalMinimumRadialAnnulusMm: Number.EPSILON }).idealAnnulus
  assert.ok(available.minimumSeparationMm > Number.EPSILON)
  assert.equal(available.hypotheticalMinimumRuledOut, false)
})

test('common bore and tail movement neither moves the cabinet nor silently moves the upper terminal', () => {
  const common = row('common-bore-tail-25-north-fixed-terminal')
  assert.deepEqual(common.planeCentres.formedBoreXYMm, common.planeCentres.plainTailXYMm)
  assert.deepEqual(common.planeCentres.aboveFloorTerminalXYMm, [11432.5, 6260])
  assert.equal(common.idealAnnulus.eccentricityMm, 0)
  assert.equal(common.idealAnnulus.minimumSeparationMm, 25)
  near(common.separateFlange.nominalBareBoreGeometricClearanceMm, 7.7)
  assert.equal(common.fixedColumn.chosenAboveFloorTerminal.minimumReserveMm, 25)
  assert.equal(common.fixedColumn.counterfactualIfTerminalFollowsBore.signedMarginAgainstAuthoredClearanceMm, -10)
  const shiftedTerminal = run({ boreShiftXYMm: [0, 25], tailShiftXYMm: [0, 25], terminalShiftXYMm: [0, 25] })
  assert.equal(shiftedTerminal.idealAnnulus.eccentricityMm, 0)
  assert.equal(shiftedTerminal.fixedColumn.chosenAboveFloorTerminal.signedMarginAgainstAuthoredClearanceMm, -10)
})

test('unrelated parts, non-finite data, negative annulus and arbitrary approval or cabinet motion are refused', () => {
  for (const fields of [{ portId: 'family-bath-formed-port-requirement' }, { tailPart: 'factory-socket' },
    { terminalPart: 'through-floor-terminal' }]) assert.throws(() => run(fields), /occurrence or part/)
  for (const fields of [{ boreShiftXYMm: [NaN, 0] }, { tailShiftXYMm: [0, Infinity] }, { terminalShiftXYMm: [0] },
    { hypotheticalMinimumRadialAnnulusMm: -1 }, { hypotheticalMinimumRadialAnnulusMm: Infinity }]) {
    assert.throws(() => run(fields), /finite signed shifts/)
  }
  for (const fields of [{ installedApproval: true }, { cabinetShiftXYMm: [0, 25] }, { actualSelectedSeal: 'unsupported' }]) {
    assert.throws(() => run(fields), /no installed approval/)
  }
  assert.throws(() => run({ boreShiftXYMm: [1000, 0] }), /comparison span/)
})

test('every authority must supply its complete exact bytes, even if a changed file parses to the same data', () => {
  const root = new URL('../../../', import.meta.url)
  const read = path => readFileSync(new URL(path, root))
  for (const affected of Object.keys(study.sourceGitBlobs)) {
    assert.throws(() => formedStripFamilyWcWitness([choice], path => (
      path === affected ? Buffer.concat([read(path), Buffer.from('\n')]) : read(path)
    )), /Stale authentic WC witness source/)
  }
  assert.throws(() => formedStripFamilyWcWitness([choice], path => read(path).toString('utf8')), /actual source bytes/)
})
