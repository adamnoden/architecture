import { createNorthCorridorCandidate } from '../north-corridor/source.js'
import { admitDesignSnapshot } from '../../../../compiler/reference-house/current-design/snapshot.js'

/** Only the height decision is newly selected. The plan remains the existing
 * nominal north-corridor candidate, not an occupied structural design. */
export const ownerHeights = { groundMm: 0, firstMm: 3800, groundCeilingMm: 3100, upperCeilingMm: 6550, storageDeckMm: null } as const
export function createOwnerFixedRoofCandidate() {
  const base = createNorthCorridorCandidate()
  return admitDesignSnapshot({
    ...base,
    source: { kind: 'contrast-specimen', id: 'SPECIMEN-NORTH-CORRIDOR-FIXED-ROOF-3800', state: 'candidate' },
    storeys: { ...base.storeys, FIRST: { ...base.storeys.FIRST, elevationMm: ownerHeights.firstMm } },
    assemblies: base.assemblies.map(a => a.role === 'intermediate-floor' ? { ...a, depthMm: ownerHeights.firstMm - ownerHeights.groundCeilingMm } : a),
  })
}

/** Explicit local trial inputs authored 24 December, not selected construction
 * details. All coordinates use the occupied source convention, not Rev 02. */
export const localTrials = {
  study: {
    pad: [2823.5,2577,3123.5,2723], host: [2820.5,2574,3126.5,2726],
    finishedFaces: [2545,2755], settingEach: 1,
  },
  cleat: { rodXY: [7845,8082.5], diameter: 40, setting: 10, extraPanelSetting: 25, reserveEach: 55 },
  stair: { headerTrialClearMm: 2957.777, midSteelGapTrialMm: 192.71,
    guard: { sill: 1925, bottom: 1985, top: 2790, movedX: [432.5,462.5], lift: 916 } },
  facade: {
    guardPlane: [372.5,402.5], frameMax: 360, uncertainty: 5, guardAboveWalkableFloor: 1100,
    trialRadiators: {
      bed2: [2375,429.5,3325,629.5], bed3: [8675,429.5,9625,629.5],
      bed4: [4125,11370.5,5175,11570.5],
      principalWest: [8750,11370.5,9400,11570.5], principalEast: [10800,11370.5,11450,11570.5],
      rearBathWest: [429.5,9200,629.5,9850], familyBathNorthX: [9700,10350],
    },
    upperBranchRetainedGlobal: 6395, oldBranchLocal: 2945,
  },
} as const
