import { isDeepStrictEqual } from 'node:util'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import type { MixedBasis } from './mixed-draft-contract.js'
import {
  projectedPlantReplyHash, projectedPlantReplySchema, reconstructProjectedPlant, verifyProjectedPlantReply,
  type ProjectedPlantReply, type ProjectedPlantReplyBody, type ProjectedPlantRequest,
} from './plant-projection-contract.js'

/** Actual source-bound, isolated native method. Never hand a mixed document to
 * the Plant compiler as an accepted case or repair the canonical mixed refusal. */
export async function compileProjectedPlant(input: unknown, basis: MixedBasis): Promise<ProjectedPlantReply> {
  const { request, projection } = reconstructProjectedPlant(input, basis)
  const accepted = readGeorgianDesignSnapshot()
  if (JSON.stringify(accepted) !== basis.sourceDesignJson)
    throw new TypeError('Plant projection does not match the live accepted Georgian source.')
  const compiler = prepareCurrentDesignCompile(accepted)
  const authoredCase = await compiler.readPlantPavilionCase(JSON.parse(projection.document))
  const result = await compiler.plantPavilion(authoredCase)
  const body: ProjectedPlantReplyBody = { schema: projectedPlantReplySchema, request, projection, case: authoredCase, result }
  return { ...body, replyHash: await projectedPlantReplyHash(body) }
}

/** A matching ticket and a content hash do not establish source applicability
 * or exact calculated output. Author the case again on the current live source
 * and invoke the existing native compiler before accepting a cached reply. */
export async function currentProjectedPlantOutput(
  active: ProjectedPlantRequest, reply: unknown, basis: MixedBasis,
): Promise<ProjectedPlantReply | undefined> {
  try {
    if (!await verifyProjectedPlantReply(active, reply, basis)) return undefined
    const expected = await compileProjectedPlant(active, basis)
    return isDeepStrictEqual(reply, expected) ? expected : undefined
  } catch {
    return undefined
  }
}
