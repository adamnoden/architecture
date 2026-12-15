// Opt-in nominal geometry only. No reads from the occupied model or G32.
const bound = (lo, hi) => {
  if (![lo, hi].every(Number.isFinite) || lo >= hi) throw new TypeError('unordered envelope');
  return [lo, hi];
};

export function studyReleaseScreen({
  releaseY, axisX, axisZ, headHalfMm, rearHeadMm, allowanceMm,
  finishY, socketCoreNearY, socketRiserSetbackMm, bareSocketODMm,
  socketBendRadiusMm, hardwareProjection = null,
}) {
  if (![releaseY, axisX, axisZ, finishY, socketCoreNearY].every(Number.isFinite) ||
      ![headHalfMm, rearHeadMm, allowanceMm, socketRiserSetbackMm,
        bareSocketODMm, socketBendRadiusMm].every(n => Number.isFinite(n) && n > 0)) {
    throw new TypeError('invalid release dimensions');
  }
  const headX = bound(axisX - headHalfMm - allowanceMm, axisX + headHalfMm + allowanceMm);
  const headZ = bound(axisZ - headHalfMm - allowanceMm, axisZ + headHalfMm + allowanceMm);
  const allowedRearY = releaseY + rearHeadMm + allowanceMm;
  const chordAllowanceMm = socketBendRadiusMm * (1 - Math.cos(Math.PI / 120));
  const bareStockFaceY = socketCoreNearY - socketRiserSetbackMm - bareSocketODMm / 2 - chordAllowanceMm;
  if (![allowedRearY, bareStockFaceY].every(Number.isFinite)) throw new TypeError('nonfinite derived dimensions');
  const state = n => n < 0 ? 'FAILS_REAR_PLANE_SCREEN' : n === 0 ? 'ZERO_REAR_PLANE_RESERVE' : 'POSITIVE_REAR_PLANE_RESERVE';
  const gap = y => {
    const reserveMm = y - allowedRearY;
    if (!Number.isFinite(reserveMm)) throw new TypeError('nonfinite reserve');
    return { reserveMm, state: state(reserveMm) };
  };
  let substitutedProjection = null;
  if (hardwareProjection !== null) {
    const { x, z, nearestY, evidence } = hardwareProjection;
    if (!Array.isArray(x) || x.length !== 2 || !Array.isArray(z) || z.length !== 2 ||
        !Number.isFinite(nearestY) || typeof evidence !== 'string' || !evidence.trim()) {
      throw new TypeError('hardware projection requires finite X/Z extents, nearest Y and evidence');
    }
    const [x0, x1] = bound(...x);
    const [z0, z1] = bound(...z);
    const dx = Math.min(x1, headX[1]) - Math.max(x0, headX[0]);
    const dz = Math.min(z1, headZ[1]) - Math.max(z0, headZ[0]);
    const projectionClass = dx < 0 || dz < 0 ? 'DISJOINT_XZ' :
      dx === 0 || dz === 0 ? 'XZ_BOUNDARY_TOUCH' : 'XZ_INTERIOR_OVERLAP';
    // Treat an edge/corner touch conservatively as a reason to run the rear-plane screen.
    // A nearest-Y witness is one-sided: there is no tool near-Y or hardware far-Y
    // here, so failure cannot establish actual 3D collision or contact.
    substitutedProjection = {
      evidence, projectionClass,
      ...(projectionClass !== 'DISJOINT_XZ' ? gap(nearestY) : { reserveMm: null, state: 'DISJOINT_XZ_PROJECTIONS' }),
      occupiedIntersection: null,
    };
  }
  return {
    headX, headZ, allowedRearY,
    retainedFinish: gap(finishY),
    bareSocketOnly: { bareStockFaceY, chordAllowanceMm, ...gap(bareStockFaceY) },
    substitutedProjection,
    actualSocketClearance: null, actualToolClosureSweep: null,
    actualWithdrawalStroke: null, independentlySupportedDraw: null, admitted: false,
    verdict: 'HOLD_UNBOUND_OCCUPIED_RELEASE_AND_SUPPORT',
  };
}
