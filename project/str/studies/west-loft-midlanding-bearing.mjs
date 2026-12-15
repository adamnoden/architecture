import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// These are retained comparison constants, not reads from a live design.
// Re-author the comparison when the cited nominal inputs change.
const source = Object.freeze({
  revision: 'RH-LAYOUT-REVISION-02/NORTH-200',
  comparison: 'b4cb7b06cb6fe1b9b94411ab2dc9cee202eac369',
  firstFloorMm: 3450,
  lowerMidlandingZMm: 1725,
  upperMidlandingZMm: 5081,
  landingX: [417.5, 2817.5],
  landingY: [6732.5, 8167.5],
  galleryBodyWestMm: 3000,
  galleryPayloadWestMm: 2950,
  galleryWalkingHeadroomMm: 2000,
  rearDryPartitionAxisMm: 8230,
  archivedRejectedPostXYMm: [2765, 8056],
})

const contains = (v, [lo, hi]) => v >= lo && v <= hi

// Opt-in exclusion replay for the exact nominal comparison. It neither sizes
// nor certifies a bearing. A gross strip is not a free volume or receiver.
export function evaluateWestLoftMidlandingBearing() {
  const s = source
  const galleryRequiredTopMm = s.firstFloorMm + s.galleryWalkingHeadroomMm
  const galleryMaximumClearanceMm = s.upperMidlandingZMm - s.firstFloorMm
  const [postX, postY] = s.archivedRejectedPostXYMm
  const rejectedPostIntersectsLowerLanding =
    contains(postX, s.landingX) && contains(postY, s.landingY) &&
    s.lowerMidlandingZMm < s.upperMidlandingZMm
  return {
    evidenceBasis: 'PINNED_NOMINAL_COMPARISON_CONSTANTS',
    liveDesignRead: false,
    source: { ...s, landingX: [...s.landingX], landingY: [...s.landingY],
      archivedRejectedPostXYMm: [...s.archivedRejectedPostXYMm] },
    verdict: 'HOLD_NO_SOURCE_BOUND_INBOARD_BEARING',
    admittedBearing: null,
    controls: {
      directGalleryCrossing: {
        galleryRequiredTopMm,
        galleryMaximumClearanceMm,
        deficitBeforeMemberDepthMm: s.galleryWalkingHeadroomMm - galleryMaximumClearanceMm,
        verdict: 'REJECT_HEADROOM',
      },
      archivedPostThroughLowerLanding: {
        intersectsLowerLanding: rejectedPostIntersectsLowerLanding,
        verdict: 'REJECT_LANDING_ENVELOPE_AND_UNBOUND_BASE',
      },
      rearDryPartition: {
        distanceToAxisMm: s.rearDryPartitionAxisMm - s.landingY[1],
        verdict: 'NO_STRUCTURAL_RECEIVER',
      },
    },
    grossBoundsNotFit: {
      toWalkingBandMm: s.galleryBodyWestMm - s.landingX[1],
      toPayloadProjectionMm: s.galleryPayloadWestMm - s.landingX[1],
    },
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write(JSON.stringify(evaluateWestLoftMidlandingBearing(), null, 2) + '\n')
}
