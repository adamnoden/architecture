import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { sha256SemanticFingerprint } from '../../core/identity.js'
import type { calculateSteelPrecast } from './steel-precast-kernel.js'

const root = new URL('../../../', import.meta.url)
const backend = 'project/str/studies/steel_precast_ground_cut.py'
export const steelGroundCutNativePaths = [backend, 'project/str/studies/current-house-grid.json',
  'project/str/studies/continuous_rc_portal.py', 'project/str/studies/distributed_floor_compatibility.py',
  'project/str/studies/joined_rc_floor.py', 'project/str/studies/joined_rc_floor_views.py',
  'project/str/studies/joined_successor_compatibility.py', 'project/str/studies/joined_successor_kernel.py',
  'project/str/studies/north_portal_receiving.py', 'project/str/studies/perforated_floor_condensation.py',
  'project/str/studies/rc_floor_house_loads.py', 'project/str/studies/rc_portal_monolithic.py',
  'project/str/studies/retained_component_geometry.py', 'project/str/studies/retained_components.py',
  'project/str/studies/structural-linear.py', 'project/str/studies/vertical_floor_numerics.py',
  'project/str/studies/vertical_floor_plate.py', 'project/str/studies/vertical_rc_floor.py'] as const
export const steelGroundCutPaths = [...steelGroundCutNativePaths,
  'compiler/reference-house/current-design/structural-steel-ground-cut.ts',
  'compiler/reference-house/current-design/steel-precast-ground-settings.ts'] as const
const sha = (path: string) => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex')
const same = (a: unknown, b: unknown) => sha256SemanticFingerprint(a) === sha256SemanticFingerprint(b)
type Six = readonly [number, number, number, number, number, number]
interface GroundCutResult {
  readonly schema: 'str-steel-ground-cut-result/1'; readonly status: 'imposed-loggia-cut-comparison'
  readonly settings: unknown; readonly actions: readonly unknown[]; readonly routes: readonly unknown[]
  readonly nodeCount: number; readonly physicalMemberCount: number; readonly headCount: number; readonly scope: string
  readonly headBoundary: 'ideal-bilateral-pinned-translations-at52-heads'; readonly receiverRule: string
  readonly installedAcceptance: false; readonly completeHouseProof: false; readonly physicalLowerWallTransferQualified: false
  readonly families: Readonly<Record<'permanentKn' | 'variableKn', {
    readonly appliedDownKn: number; readonly originWrenchKnKnm: Six; readonly mappedWrenchKnKnm: Six
    readonly mappingResidualKnKnm: Six; readonly headEquilibriumResidualKnKnm: Six
    readonly headContact: { readonly minimumVerticalSupportKn: number; readonly upliftRequiredHeadIds: readonly string[]; readonly classificationToleranceKn: number; readonly translationsConstrainedBilaterally: true }
    readonly maximumFreeResidualKnOrKnmm: number; readonly displacementsMmRad: Readonly<Record<string, Six>>
    readonly heads: readonly { readonly id: string; readonly xyzMm: readonly number[]; readonly supportWrenchKnKnm: Six; readonly displacementMmRad: Six }[]
  }>>
}
export function runSteelGroundCut(steel: ReturnType<typeof calculateSteelPrecast>) {
  const settings = steel.settings.groundCut
  if (settings === null) return null
  const methods = Object.fromEntries(steelGroundCutPaths.map(p => [p, sha(p)]))
  const sourceSHA256 = Object.fromEntries(steelGroundCutNativePaths.map(p => [p, methods[p]]))
  const actions = steel.portalBearings.wallBoundary.flatMap(w => w.actions.map((a, i) => ({ id: `${w.id}/${i}/${a.id}`, wallId: w.id, permanentKn: a.permanentKn, variableKn: a.variableKn, atXYMm: a.atXYMm })))
  const liveCaseDigest = sha256SemanticFingerprint({ settings: steel.settings, geometry: steel.geometry, actions })
  const request = { schema: 'str-steel-ground-cut-request/1', settings, actions, sourceSHA256, liveCaseDigest }
  const response = JSON.parse(execFileSync('python3', ['-B', fileURLToPath(new URL(backend, root))], {
    input: JSON.stringify(request), encoding: 'utf8', stdio: 'pipe', maxBuffer: 8 * 1024 * 1024, timeout: 30000,
    env: { ...process.env, OPENBLAS_NUM_THREADS: '1', OMP_NUM_THREADS: '1' },
  }))
  const result = response.result as GroundCutResult
  const grid = JSON.parse(readFileSync(new URL('project/str/studies/current-house-grid.json', root), 'utf8')) as { heads: { id: string }[] }
  const expected = grid.heads.map(h => h.id).sort()
  if (response.schema !== 'str-steel-ground-cut-response/1' || response.liveCaseDigest !== liveCaseDigest
    || !same(response.sourceSHA256, sourceSHA256) || result.schema !== 'str-steel-ground-cut-result/1'
    || result.status !== 'imposed-loggia-cut-comparison' || !same(result.settings, settings) || !same(result.actions, actions)
    || result.routes.length !== actions.length || result.installedAcceptance !== false || result.completeHouseProof !== false
    || result.physicalLowerWallTransferQualified !== false || result.headCount !== 52
    || result.headBoundary !== 'ideal-bilateral-pinned-translations-at52-heads'
    || Object.keys(result.families).sort().join(',') !== 'permanentKn,variableKn'
    || Object.values(result.families).some(f => f.headContact.translationsConstrainedBilaterally !== true
      || !same(f.headContact.upliftRequiredHeadIds, f.heads.filter(h => h.supportWrenchKnKnm[2] < -1e-9).map(h => h.id))
      || !same(f.heads.map(h => h.id).sort(), expected)
      || [...f.mappingResidualKnKnm, ...f.headEquilibriumResidualKnKnm].some(n => !Number.isFinite(n) || Math.abs(n) > 1e-7))
    || !same(methods, Object.fromEntries(steelGroundCutPaths.map(p => [p, sha(p)])))) throw new Error('Ground cut lost its exact source, live action origins, named heads, closure or evidence scope')
  return { ...result, liveCaseDigest, method: { id: 'str-steel-loggia-ground-cut/1', sourceSHA256: methods } }
}
