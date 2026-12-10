import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readCurrentDesignResolution } from '../../../compiler/reference-house/current-design/resolve.js'
import { readStairRouteCase } from '../../../compiler/reference-house/current-design/stair-route.js'
import { createNominalStairOccupationDefaults } from '../../../compiler/reference-house/current-design/assemblies/stair-route-occupation.js'
import { prepareUpperLandingOneYawStudy, type UpperLandingOneYawCase } from '../../../compiler/reference-house/current-design/assemblies/stair-landing-yaw-study.js'
import { sha256SemanticFingerprint as hash } from '../../../compiler/core/identity.js'

const [requestPath, ...extra] = process.argv.slice(2)
assert.ok(requestPath && extra.length === 0, 'Usage: stair-upper-landing-yaw.ts fixture.json')
const request = JSON.parse(readFileSync(requestPath, 'utf8')) as {
  schema: 'had-upper-landing-one-yaw-study/1'
  source: { id: string; geometryDigest: string }
  preferred: { caseId: string; semanticDigest: string; startShiftNorthMm: number; courtDoorId: string; courtDoorSwing: 'left' | 'right' }
  cases: { id: string; case: UpperLandingOneYawCase }[]
}
assert.equal(request.schema, 'had-upper-landing-one-yaw-study/1')
const original = await readStairRouteCase(readCurrentDesignResolution())
const source = { id: original.source.id, geometryDigest: original.source.geometryDigest }
assert.deepEqual(source, request.source)
const s = original.stair
const stair = { ...s, originXYMm: [s.originXYMm[0], s.originXYMm[1] + request.preferred.startShiftNorthMm] as const,
  landingDepthMm: s.landingDepthMm - request.preferred.startShiftNorthMm }
const openings = original.openings.map(o => o.id === request.preferred.courtDoorId ? { ...o, swing: request.preferred.courtDoorSwing } : o)
const preferred = { ...original, id: request.preferred.caseId, stair, openings,
  aperture: { ...original.aperture, rectanglesXYWHMm: [[...stair.originXYMm, 2 * stair.flightWidthMm + stair.wellGapMm,
    (stair.risers / 2 - 1) * stair.goingMm + stair.landingDepthMm] as const] } }
const o = createNominalStairOccupationDefaults(preferred, original.occupation.furniture)
const admitted = { ...preferred, occupation: { ...o, doorStates: o.doorStates.map(d =>
  d.openingId === request.preferred.courtDoorId ? { ...d, state: 'open' as const } : d) } }
const preferredDigest = hash(admitted)
assert.equal(preferredDigest, request.preferred.semanticDigest)
const compare = prepareUpperLandingOneYawStudy(admitted)
const results = request.cases.map(({ id, case: input }) => ({ id, evidence: compare(input) }))
console.log(JSON.stringify({ source, preferredDigest, cases: results }, null, 2))
