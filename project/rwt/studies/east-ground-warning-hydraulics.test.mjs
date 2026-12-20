import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { screenEastGroundWarningHydraulics } from './east-ground-warning-hydraulics.mjs';

const archived = {
  flowsLps: [3.60375, 4.43895],
  reach: {
    startBedZMm: -1725, endBedZMm: -1755, lengthMm: 1500, clearWidthMm: 300, maximumInletHeadZMm: -1600,
  },
  outlet: { crestZMm: -1720, clearWidthMm: 300 },
  chamberStageZMm: -1640,
  terminalTailwaterZMm: -1800,
};
const flush = {
  ...archived, outlet: { ...archived.outlet, crestZMm: archived.reach.endBedZMm }, chamberStageZMm: -1663,
};
const millimetres = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.000001, `${actual} != ${expected}`);

test('replays both duties and rejects the exact endpoints of the archived strict stage window', () => {
  const result = screenEastGroundWarningHydraulics(archived);
  assert.equal(result.status, 'within-declared-screen');
  millimetres(result.rows[0].minimumChamberStageExclusiveZMm, -1665.996256);
  millimetres(result.rows[0].maximumChamberStageExclusiveZMm, -1629.791749);
  millimetres(result.minimumChamberStageExclusiveZMm, -1658.690761);
  millimetres(result.maximumChamberStageExclusiveZMm, -1633.066727);
  millimetres(result.inletHeadReserveMm, 6.827154);
  millimetres(result.outletHeadReserveMm, 18.690761);

  const stage = chamberStageZMm => screenEastGroundWarningHydraulics({ ...archived, chamberStageZMm });
  assert.deepEqual(stage(result.minimumChamberStageExclusiveZMm).failures, ['outlet-stage-too-low']);
  assert.deepEqual(stage(result.maximumChamberStageExclusiveZMm).failures, ['reach-stage-too-high']);
  assert.deepEqual(stage(-1660).failures, ['outlet-stage-too-low']);
  assert.deepEqual(stage(-1633).failures, ['reach-stage-too-high']);
});

test('flush terminal has useful declared chamber headroom and a different free-tailwater requirement', () => {
  const result = screenEastGroundWarningHydraulics(flush);
  assert.equal(result.status, 'within-declared-screen');
  millimetres(result.minimumChamberStageExclusiveZMm, -1693.690761);
  millimetres(result.maximumChamberStageExclusiveZMm, -1633.066727);
  millimetres(result.inletHeadReserveMm, 29.275090);
  millimetres(result.outletHeadReserveMm, 30.690761);
  assert.equal(result.terminalTailwaterUpperZMm, -1760);
  assert.equal(result.terminalTailwaterReserveMm, 40);
  const stage = chamberStageZMm => screenEastGroundWarningHydraulics({ ...flush, chamberStageZMm });
  assert.equal(stage(-1683).status, 'within-declared-screen');
  assert.equal(stage(-1643).status, 'within-declared-screen');
  assert.deepEqual(stage(-1633).failures, ['reach-stage-too-high']);
  assert.deepEqual(screenEastGroundWarningHydraulics({ ...archived, chamberStageZMm: flush.chamberStageZMm }).failures,
    ['outlet-stage-too-low']);
});

test('terminal tailwater can independently remove free discharge with identical chamber hydraulics', () => {
  const free = screenEastGroundWarningHydraulics(flush);
  const submerged = screenEastGroundWarningHydraulics({ ...flush, terminalTailwaterZMm: free.terminalTailwaterUpperZMm });
  assert.equal(submerged.status, 'rejected-declared-screen');
  assert.deepEqual(submerged.failures, ['terminal-tailwater-submerges-outlet']);
  assert.deepEqual(submerged.rows, free.rows);
  assert.equal(submerged.terminalTailwaterReserveMm, 0);
});

test('continuous high floor drains to the existing crest without borrowing the historical stage limit', () => {
  const report = JSON.parse(execFileSync(process.execPath, [
    'project/rwt/studies/east-ground-downstream-sweep.mjs', '--repo', '.',
    '--downstream', 'project/rwt/studies/east-ground-downstream.json', '--chamber', '-1663', '--drainable-chamber',
  ], { encoding: 'utf8' }));
  const floor = report.drainableChamberComparison;
  assert.deepEqual(floor.profileXZMm, [[17400, -1725], [18900, -1725 - 1500/90], [20100, -1755]]);
  assert.equal(floor.fallDenominator, 90);
  millimetres(floor.adverseChamberFallMm, 10 / 3);
  assert.equal(floor.highTerminalStageUpperExclusiveZMm, report.strictBounds.highTerminalStageUpperExclusiveZMm);
  assert.equal(floor.stageLimitsExclusiveZMm[0], report.strictBounds.chamberStageLowerExclusiveZMm);
  millimetres(floor.stageLimitsExclusiveZMm[1], -1633.294904);
  assert.equal(floor.status, 'local-comparison');
  assert.equal(floor.wholeRouteAdmission, 'withheld');
  const current = screenEastGroundWarningHydraulics(flush);
  assert.deepEqual(screenEastGroundWarningHydraulics({
    ...flush, reach: { ...flush.reach, endBedZMm: floor.profileXZMm[1][1] },
    chamberStageZMm: current.maximumChamberStageExclusiveZMm,
  }).failures, ['reach-stage-too-high']);
});

test('unknown levels withhold results, and invalid or unworkable inputs cannot preserve a passing screen', () => {
  const unknown = screenEastGroundWarningHydraulics({ ...flush, chamberStageZMm: null, terminalTailwaterZMm: null });
  assert.equal(unknown.status, 'withheld-missing-stage');
  assert.deepEqual(unknown.holds, ['chamber-stage-unassessed', 'terminal-tailwater-unassessed']);
  assert.equal(unknown.inletHeadReserveMm, null);
  assert.equal(unknown.outletHeadReserveMm, null);
  assert.equal(unknown.terminalTailwaterReserveMm, null);
  millimetres(unknown.minimumChamberStageExclusiveZMm, -1693.690761);
  millimetres(unknown.maximumChamberStageExclusiveZMm, -1633.066727);

  const outOfDomain = screenEastGroundWarningHydraulics({ ...flush, chamberStageZMm: -1722 });
  assert.deepEqual(outOfDomain.failures, ['outlet-stage-too-low', 'outside-subcritical-reach-domain']);
  const insufficientOutlet = screenEastGroundWarningHydraulics({
    ...flush, outlet: { ...flush.outlet, clearWidthMm: 50 },
  });
  assert.deepEqual(insufficientOutlet.failures, ['no-chamber-stage-window', 'outlet-stage-too-low']);
  assert.throws(() => screenEastGroundWarningHydraulics({ ...flush, terminalTailwaterZMm: Number.NaN }), TypeError);
  assert.throws(() => screenEastGroundWarningHydraulics({ ...flush, flowsLps: [0] }), TypeError);
});

test('finite source numbers that underflow or overflow the hydraulic method fail closed', () => {
  assert.throws(() => screenEastGroundWarningHydraulics({
    ...flush, flowsLps: [Number.MIN_VALUE], outlet: { ...flush.outlet, crestZMm: -1760 }, chamberStageZMm: -1750,
  }), /critical depth is below numeric range/);
  assert.throws(() => screenEastGroundWarningHydraulics({ ...flush, flowsLps: [Number.MAX_VALUE] }),
    /hydraulic result exceeds numeric range/);
});
