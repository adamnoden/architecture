import { lane } from './east-ground-outfall.mjs';

const gravity = 9.81;
const levelAllowanceMm = 5;

function finiteResult(value) {
  if (!Number.isFinite(value)) throw new RangeError('East ground warning hydraulic result exceeds numeric range');
  return value;
}

function criticalDepthMm(flowLps, clearWidthMm) {
  const depth = finiteResult(1000 * Math.cbrt((flowLps / clearWidthMm) ** 2 / gravity));
  if (depth <= 0) throw new RangeError('East ground warning critical depth is below numeric range');
  return depth;
}

function upperStageBound(reachHead, minimumSubcriticalStageZMm, maximumInletHeadZMm, endBedZMm) {
  // Round into the native lane's domain before evaluating its endpoint.
  // The separate domain test checks the unrounded tail depth.
  const resolution = Number.EPSILON * Math.max(1, Math.abs(minimumSubcriticalStageZMm), Math.abs(endBedZMm));
  let low = minimumSubcriticalStageZMm + resolution;
  let high = maximumInletHeadZMm;
  if (low >= high || reachHead(low) >= maximumInletHeadZMm) return null;

  // On the subcritical branch the required head is nondecreasing with stage.
  // The upper bracket fails because the reach head exceeds the stage itself.
  for (let step = 0; step < 64; step++) {
    const middle = low + (high - low) / 2;
    if (middle === low || middle === high) break;
    if (reachHead(middle) < maximumInletHeadZMm) low = middle;
    else high = middle;
  }
  return high;
}

export function screenEastGroundWarningHydraulics({
  flowsLps, reach, outlet, chamberStageZMm, terminalTailwaterZMm,
}) {
  if (!Array.isArray(flowsLps) || flowsLps.length === 0 ||
      ![...flowsLps, reach.lengthMm, reach.clearWidthMm, outlet.clearWidthMm]
        .every(value => Number.isFinite(value) && value > 0) ||
      ![reach.startBedZMm, reach.endBedZMm, reach.maximumInletHeadZMm, outlet.crestZMm].every(Number.isFinite) ||
      ![chamberStageZMm, terminalTailwaterZMm].every(value => value === null || Number.isFinite(value))) {
    throw new TypeError('East ground warning requires positive flow and reach dimensions, finite levels and explicit null stages');
  }

  const rows = flowsLps.map(flowLps => {
    const reachCriticalDepthMm = criticalDepthMm(flowLps, reach.clearWidthMm);
    const minimumSubcriticalStageZMm = finiteResult(reach.endBedZMm + levelAllowanceMm + reachCriticalDepthMm);
    const reachHead = stage => finiteResult(
      lane(flowLps, reach.clearWidthMm, reach.startBedZMm, reach.endBedZMm, stage, reach.lengthMm).requiredHead,
    );
    const maximumChamberStageExclusiveZMm = upperStageBound(
      reachHead, minimumSubcriticalStageZMm, reach.maximumInletHeadZMm, reach.endBedZMm,
    );

    // Critical depth, one velocity head, one allowance for crest loss, and adverse crest level.
    const minimumChamberStageExclusiveZMm = finiteResult(outlet.crestZMm + levelAllowanceMm
      + 2 * criticalDepthMm(flowLps, outlet.clearWidthMm));
    const reachInDomain = chamberStageZMm !== null &&
      chamberStageZMm - reach.endBedZMm - levelAllowanceMm >= reachCriticalDepthMm;
    return {
      flowLps, minimumSubcriticalStageZMm, minimumChamberStageExclusiveZMm, maximumChamberStageExclusiveZMm,
      inletHeadReserveMm: reachInDomain ? finiteResult(reach.maximumInletHeadZMm - reachHead(chamberStageZMm)) : null,
      outletHeadReserveMm: chamberStageZMm === null ? null : finiteResult(chamberStageZMm - minimumChamberStageExclusiveZMm),
    };
  });

  const minimumAcrossDuties = key => rows.some(row => row[key] === null)
    ? null : Math.min(...rows.map(row => row[key]));
  const minimumSubcriticalStageZMm = Math.max(...rows.map(row => row.minimumSubcriticalStageZMm));
  const minimumChamberStageExclusiveZMm = Math.max(...rows.map(row => row.minimumChamberStageExclusiveZMm));
  const maximumChamberStageExclusiveZMm = minimumAcrossDuties('maximumChamberStageExclusiveZMm');
  const inletHeadReserveMm = minimumAcrossDuties('inletHeadReserveMm');
  const outletHeadReserveMm = minimumAcrossDuties('outletHeadReserveMm');
  const terminalTailwaterUpperZMm = outlet.crestZMm - levelAllowanceMm;
  const terminalTailwaterReserveMm = terminalTailwaterZMm === null
    ? null : finiteResult(terminalTailwaterUpperZMm - terminalTailwaterZMm);
  const failures = [];
  const holds = [];
  if (maximumChamberStageExclusiveZMm === null ||
      maximumChamberStageExclusiveZMm <= Math.max(minimumChamberStageExclusiveZMm, minimumSubcriticalStageZMm)) {
    failures.push('no-chamber-stage-window');
  }
  if (chamberStageZMm === null) {
    holds.push('chamber-stage-unassessed');
  } else {
    if (outletHeadReserveMm <= 0) failures.push('outlet-stage-too-low');
    if (inletHeadReserveMm === null) failures.push('outside-subcritical-reach-domain');
    if ((maximumChamberStageExclusiveZMm !== null && chamberStageZMm >= maximumChamberStageExclusiveZMm) ||
        (inletHeadReserveMm !== null && inletHeadReserveMm <= 0)) failures.push('reach-stage-too-high');
  }
  if (terminalTailwaterReserveMm === null) holds.push('terminal-tailwater-unassessed');
  else if (terminalTailwaterReserveMm <= 0) failures.push('terminal-tailwater-submerges-outlet');

  return {
    status: failures.length ? 'rejected-declared-screen' : holds.length ? 'withheld-missing-stage' : 'within-declared-screen',
    chamberStageZMm, terminalTailwaterZMm, terminalTailwaterUpperZMm, terminalTailwaterReserveMm,
    minimumSubcriticalStageZMm, minimumChamberStageExclusiveZMm, maximumChamberStageExclusiveZMm,
    inletHeadReserveMm, outletHeadReserveMm, failures, holds, rows,
  };
}
