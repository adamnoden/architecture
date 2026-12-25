import { createCandidatePlanScene } from '../../../compiler/reference-house/current-design/candidate-plan.js'
import { renderDrawingSceneV2Svg } from '../../../compiler/publication-drawing-v2/svg.js'
import type { DesignSnapshot } from '../../../compiler/reference-house/current-design/snapshot.js'
import { replayJoinedWallSpecimen } from './joined-wall-specimen.js'

const jsonHash = async (value: unknown) => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)))
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
}

/** The user can request this registered comparison, never author or save its geometry. */
export async function compareJoinedWallInBrowser(input: DesignSnapshot) {
  const { before, joined, operationSummary, ordinaryRejection, adverseRejection } = replayJoinedWallSpecimen(input)
  const side = async (design: DesignSnapshot) => {
    const ground = createCandidatePlanScene(design, 'GROUND')
    const first = createCandidatePlanScene(design, 'FIRST')
    return { groundHash: await jsonHash(ground), firstHash: await jsonHash(first), groundSvg: renderDrawingSceneV2Svg(ground) }
  }
  const [beforeSide, afterSide] = await Promise.all([side(before.design), side(joined.state.design)])
  return {
    receipt: {
      candidateId: before.design.source.id,
      operation: operationSummary,
      before: { groundHash: beforeSide.groundHash, firstHash: beforeSide.firstHash },
      after: { groundHash: afterSide.groundHash, firstHash: afterSide.firstHash },
      changes: joined.state.undo[0].changes,
      effects: joined.effects,
      ordinaryRejection,
      adverseRejection,
    },
    beforeSvg: beforeSide.groundSvg,
    afterSvg: afterSide.groundSvg,
  }
}
