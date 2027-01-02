import { createHash } from 'node:crypto'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import { inspectHostedOpening } from '../../../compiler/reference-house/construction-bay/opening-inspection.js'
import { compileCurrentDesignBundle } from '../../../compiler/reference-house/current-design/compile.js'
import { replayJoinedWallSpecimen } from './joined-wall-specimen.js'
import type { DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'

const jsonHash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const sameBytes = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Native comparison binds the separate read-only browser replay to exact drawings and candidate holds. */
export async function loadJoinedWallReference(design: DesignSnapshot) {
  const { before, joined, operationSummary, ordinaryRejection, adverseRejection } = replayJoinedWallSpecimen(design)
  const ref = { bayId: 'JOINED-CLOAK', level: 'GROUND', hostWallId: 'GROUND/cloak-east', openingId: 'GROUND/cloak-door' } as const
  const openingBefore = inspectHostedOpening(before.design, ref)
  const openingAfter = inspectHostedOpening(joined.state.design, ref)
  const [bundleBefore, bundleAfter] = await Promise.all([compileCurrentDesignBundle(before.design), compileCurrentDesignBundle(joined.state.design)])
  if (bundleAfter.plans.status !== 'CANDIDATE_NOMINAL_PLAN_ONLY' || bundleAfter.occupiedServices.status !== 'unavailable' || bundleAfter.selectedWaterEvent.status !== 'unavailable' || bundleAfter.stairCorrespondence !== null) {
    throw new Error('Expected an unbound nominal joined-wall candidate')
  }
  const receiptSide = (bundle: typeof bundleBefore, opening: typeof openingBefore) => ({
    planDigest: bundle.source.planDigest,
    groundHash: jsonHash(bundle.plans.plans.GROUND),
    firstHash: jsonHash(bundle.plans.plans.FIRST),
    openingRowHash: jsonHash(opening.row),
    openingCutoutHash: jsonHash(opening.model.cutout.rect),
    openingRow: opening.row,
    hostNodes: opening.model.plan.nodes,
  })
  return {
    input: design,
    receipt: {
      candidateId: before.design.source.id,
      operation: operationSummary,
      before: receiptSide(bundleBefore, openingBefore),
      after: receiptSide(bundleAfter, openingAfter),
      changes: joined.state.undo[0].changes,
      effects: joined.effects,
      ordinaryRejection,
      adverseRejection,
      controls: {
        groundChanged: !sameBytes(bundleBefore.plans.plans.GROUND, bundleAfter.plans.plans.GROUND),
        firstUnchanged: sameBytes(bundleBefore.plans.plans.FIRST, bundleAfter.plans.plans.FIRST),
        openingRowUnchanged: sameBytes(openingBefore.row, openingAfter.row),
        openingCutoutUnchanged: sameBytes(openingBefore.model.cutout.rect, openingAfter.model.cutout.rect),
      },
      status: bundleAfter.plans.status,
      planDiagnostics: bundleAfter.plans.diagnostics,
      occupiedServices: bundleAfter.occupiedServices,
      selectedWaterEvent: bundleAfter.selectedWaterEvent,
      stairCorrespondence: bundleAfter.stairCorrespondence,
    },
    beforeSvg: renderDrawingSceneV2Svg(bundleBefore.plans.plans.GROUND),
    afterSvg: renderDrawingSceneV2Svg(bundleAfter.plans.plans.GROUND),
  }
}
