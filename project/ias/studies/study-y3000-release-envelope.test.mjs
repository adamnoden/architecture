import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { studyReleaseScreen as screen } from './study-y3000-release-envelope.mjs';
const fixture = JSON.parse(readFileSync(new URL('./study-y3000-release-envelope.json', import.meta.url)));
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8);
const shadow = nearestY => ({ x: [990, 1010], z: [2955, 2975], nearestY, evidence: 'synthetic-guard-not-a-product' });

test('proposed Y3000 separates from fixed finish and modelled bare stock only', () => {
  const r = screen(fixture.inputs);
  assert.deepEqual(r.headX, [925.5, 994.5]);
  assert.deepEqual(r.headZ, [2890.5, 2959.5]);
  assert.equal(r.allowedRearY, 3060);
  assert.deepEqual(r.retainedFinish, { reserveMm: 90.5, state: 'POSITIVE_REAR_PLANE_RESERVE' });
  near(r.bareSocketOnly.bareStockFaceY, 3115.18286624878);
  near(r.bareSocketOnly.reserveMm, 55.18286624878);
  assert.equal(r.substitutedProjection, null);
  for (const key of ['actualSocketClearance','actualToolClosureSweep','actualWithdrawalStroke','independentlySupportedDraw']) assert.equal(r[key], null);
  assert.equal(r.admitted, false);
});

test('intersecting X/Z hardware substitutes its own nearest-Y plane: +1, contact, −1', () => {
  for (const [face, reserve, state] of [[3061, 1, 'POSITIVE_REAR_PLANE_RESERVE'], [3060, 0, 'ZERO_REAR_PLANE_RESERVE'], [3059, -1, 'FAILS_REAR_PLANE_SCREEN']]) {
    const r = screen({ ...fixture.inputs, hardwareProjection: shadow(face) });
    assert.deepEqual(r.substitutedProjection, { evidence: 'synthetic-guard-not-a-product', projectionClass: 'XZ_INTERIOR_OVERLAP', reserveMm: reserve, state, occupiedIntersection: null });
    assert.equal(r.actualSocketClearance, null);
    assert.equal(r.verdict, 'HOLD_UNBOUND_OCCUPIED_RELEASE_AND_SUPPORT');
  }
  const disjoint = screen({ ...fixture.inputs, hardwareProjection: { ...shadow(3059), x: [995, 1015] } });
  assert.equal(disjoint.substitutedProjection.projectionClass, 'DISJOINT_XZ');
  assert.equal(disjoint.substitutedProjection.state, 'DISJOINT_XZ_PROJECTIONS');
  const touching = screen({ ...fixture.inputs, hardwareProjection: { ...shadow(3059), x: [994.5, 1015] } });
  assert.deepEqual(touching.substitutedProjection, {
    evidence: 'synthetic-guard-not-a-product', projectionClass: 'XZ_BOUNDARY_TOUCH',
    reserveMm: -1, state: 'FAILS_REAR_PLANE_SCREEN', occupiedIntersection: null,
  });
  // A roomward nearest face alone could describe hardware wholly roomward of the tool.
  // The one-sided screen fails but actual Y-overlap is indeterminate.
  const ahead = screen({ ...fixture.inputs, hardwareProjection: { ...shadow(2800), evidence: 'possible-out-of-depth-no-far-plane' } });
  assert.equal(ahead.substitutedProjection.projectionClass, 'XZ_INTERIOR_OVERLAP');
  assert.equal(ahead.substitutedProjection.state, 'FAILS_REAR_PLANE_SCREEN');
  assert.equal(ahead.substitutedProjection.occupiedIntersection, null);
});

test('a 1 mm greater rear reach flips the bare-stock reserve, and malformed shadow rejects', () => {
  near(screen({ ...fixture.inputs, rearHeadMm: 105 }).bareSocketOnly.reserveMm, 0.18286624878);
  assert.equal(screen({ ...fixture.inputs, rearHeadMm: 106 }).bareSocketOnly.state, 'FAILS_REAR_PLANE_SCREEN');
  assert.throws(() => screen({ ...fixture.inputs, hardwareProjection: { ...shadow(3061), x: [1010, 990] } }), /unordered envelope/);
  assert.throws(() => screen({ ...fixture.inputs, hardwareProjection: { ...shadow(3061), nearestY: NaN } }), /finite X/);
});
