import { isDeepStrictEqual } from 'node:util'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint as digest, stableJsonStringify as json } from '../../core/identity.js'
import { analysisTicket, currentAnalysisOutput } from './revision-analysis.js'
import { admitSavedDesignDraft, type EditorState } from './edit.js'
import { readBoundOccupiedServices } from './occupied-services.js'
import { resolveCurrentDesign, type CurrentDesignResolution } from './resolve.js'

export const plantPavilionMethod = 'ccr-plant-pavilion-aperture/1'
const openingId = 'GROUND/plant-replacement'
const hostWallId = 'GROUND/outer-east'
const root = new URL('../../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root))
const blob = (bytes: Buffer) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')

type Aperture = {
  schema: 'ccr-detached-pavilion-aperture/1', units: 'mm', house: 'HAD-SERVICES-02',
  openingId: typeof openingId, hostWallId: typeof hostWallId,
  centresY: number[], sleeveDiameter: number, settingEach: number
}
type Arch = { id: string, wall: string, kind: string, centre: number, width: number }

function basis(resolved: CurrentDesignResolution) {
  const accepted = resolved.design
  if (accepted.source.kind !== 'georgian-layout-revision') throw Error('Plant comparison requires the accepted design')
  const live = resolveCurrentDesign(accepted)
  const { house, binding } = readBoundOccupiedServices(live)
  const model = house.model as unknown as { archOpeningRegister: { GROUND: Arch[] } }
  const arches = model.archOpeningRegister.GROUND.filter(o => 'GROUND/' + o.id === openingId)
  const arch = arches[0]
  const door = accepted.storeys.GROUND.openings.find(o => o.id === openingId)
  if (arches.length !== 1 || arch.kind !== 'door' || 'GROUND/' + arch.wall !== hostWallId
      || door?.kind !== 'door' || door.hostWallId !== hostWallId || arch.centre !== door.centreMm
      || arch.width !== door.widthMm) throw Error('Plant opening correspondence lost')

  const schedule = 'project/had/studies/current-house-services.json'
  const bytes = read(schedule)
  if (blob(bytes) !== binding.identities[schedule]) throw Error('Stale occupied schedule')
  const services = JSON.parse(bytes.toString())
  const originalY = [arch.centre - arch.width / 2, arch.centre + arch.width / 2]
  if (json(services.plant.cylinder.doorRaw) !== json(originalY)) throw Error('Occupied Plant jambs disagree')
  const cargoWidth: number = services.plant.cylinder.minDoor[0]
  if (services.proposal !== 'HAD-SERVICES-02' || !Number.isFinite(cargoWidth) || cargoWidth <= 0)
    throw Error('Invalid occupied cargo basis')

  // Only the revised four-port setting is active. The five-port evidence stays archival.
  const proposal = read('project/ccr/studies/plant-pavilion-v1.json')
  const aperture: Aperture = JSON.parse(proposal.toString())
  const { centresY, sleeveDiameter, settingEach } = aperture
  if (aperture.schema !== 'ccr-detached-pavilion-aperture/1' || aperture.units !== 'mm'
      || aperture.house !== services.proposal || aperture.openingId !== openingId || aperture.hostWallId !== hostWallId
      || !Array.isArray(centresY) || centresY.length !== 4 || !centresY.every((y,i) => Number.isFinite(y) && (!i || y > centresY[i-1]))
      || ![sleeveDiameter, settingEach].every(v => Number.isFinite(v) && v > 0)) throw Error('Invalid pavilion source')
  const sources = {
    plan: digest(accepted), occupied: binding.digest, proposal: blob(proposal),
    implementation: blob(read('compiler/reference-house/current-design/plant-pavilion.ts')),
    compiler: blob(read('compiler/reference-house/current-design/compile.ts')),
    cli: blob(read('scripts/compile-current-design.ts')),
  }
  return { sources, aperture, door, cargoWidth }
}

function author(current: ReturnType<typeof basis>, design: ReturnType<typeof admitSavedDesignDraft>) {
  return { schema: 'ccr-plant-pavilion-case/1' as const, method: plantPavilionMethod, sources: current.sources,
    aperture: current.aperture, draft: { schema: 'current-design-draft/1' as const, design } }
}

/** Explicit authoring only. Replaying a case never repairs stale settings. */
export function readPlantPavilionCase(resolved: CurrentDesignResolution, saved: unknown) {
  return author(basis(resolved), admitSavedDesignDraft(saved))
}
export type PlantPavilionCase = ReturnType<typeof readPlantPavilionCase>

// The ordinary revision guard also needs the active settings when a design is unchanged.
export function plantPavilionTicket(state: EditorState, active: PlantPavilionCase) {
  if (json(state.design) !== json(active.draft.design)) throw Error('Plant draft is not active')
  return analysisTicket(state, digest(active), plantPavilionMethod)
}

export function compilePlantPavilion(resolved: CurrentDesignResolution, input: unknown) {
  if (!input || typeof input !== 'object' || !('draft' in input)) throw TypeError('Expected saved Plant case')
  const design = admitSavedDesignDraft(input.draft)
  const current = basis(resolved)
  const expected = author(current, design)
  if (!isDeepStrictEqual(input, expected)) throw TypeError('Stale or unsupported Plant case, source or settings')
  const { sources, aperture, door, cargoWidth } = current
  const ground = design.storeys.GROUND
  const opening = ground.openings.find(o => o.id === openingId)
  const restored = { ...design, source: resolved.design.source, storeys: { ...design.storeys,
    GROUND: { ...ground, openings: ground.openings.map(o => o.id === openingId ? { ...o, widthMm: door.widthMm } : o) } } }
  if (!opening || opening.hostWallId !== hostWallId || design.source.id === resolved.design.source.id
      || json(restored) !== json(resolved.design)) throw Error('Only the Plant door width may change')

  const { centreMm, widthMm } = opening
  const low = centreMm - widthMm / 2, high = centreMm + widthMm / 2
  const { centresY, settingEach, sleeveDiameter } = aperture
  const radius = sleeveDiameter / 2
  const centreMargins = [Math.min(...centresY) - low - settingEach, high - Math.max(...centresY) - settingEach]
  const sleeveMargins = centreMargins.map(m => m - radius)
  const siblingMargin = Math.min(...centresY.slice(1).map((y, i) => y - centresY[i] - sleeveDiameter - 2 * settingEach))
  const cargoSurplus = widthMm - cargoWidth
  const fits = Math.min(...sleeveMargins, siblingMargin, cargoSurplus) >= 0
  return {
    method: plantPavilionMethod, units: 'mm', sources, caseDigest: digest(expected), draftDigest: digest(design),
    openingId, hostWallId, rawY: [low, high], centreMargins, sleeveMargins, siblingMargin, cargoWidth, cargoSurplus,
    status: fits ? 'RAW_GEOMETRY_ONLY' : 'WITHHELD',
    projection: fits ? centresY.map(y => ({ y, sleeveDiameter })) : null,
    fittedClearance: null, physicalAcceptance: false, siteAcceptance: false,
  } as const
}

type Output = ReturnType<typeof compilePlantPavilion>
type Reply = Parameters<typeof currentAnalysisOutput<Output>>[2]

/** A matching transport ticket alone cannot establish the contents of a cached reply. */
export function currentPlantPavilionOutput(resolved: CurrentDesignResolution, state: EditorState,
  active: PlantPavilionCase | null, reply: Reply): Output | undefined {
  if (!active) return undefined
  try {
    const ticket = plantPavilionTicket(state, active)
    const output = currentAnalysisOutput(state, ticket, reply)
    if (!output || output.method !== plantPavilionMethod || output.caseDigest !== ticket.requestId
        || output.draftDigest !== digest(state.design) || !isDeepStrictEqual(output.sources, active.sources)) return undefined
    // Recheck live sources and every derived field, including a withdrawn projection.
    const expected = compilePlantPavilion(resolved, active)
    return isDeepStrictEqual(output, expected) ? expected : undefined
  } catch {
    // Invalidated draft, settings or source. Only a fresh compile can restore evidence.
    return undefined
  }
}
