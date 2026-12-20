import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { sha256SemanticFingerprint } from '../../../../compiler/core/identity.js'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { readStairRouteDocument } from '../../../../compiler/reference-house/current-design/engineering-document.js'
import { compileStairRoute, roofMinusWalkingMinimum, type StairRouteGeometry } from '../../../../compiler/reference-house/current-design/stair-route.js'
import { createNominalStairOccupationDefaults } from '../../../../compiler/reference-house/current-design/assemblies/stair-route-occupation.js'
import { createNorthCorridorCandidate } from './source.js'

const document = await readStairRouteDocument(readGeorgianDesignSnapshot())
const native = document.stages.stairRoute.case
const s = { ...native.stair, originXYMm: [native.stair.originXYMm[0], native.stair.originXYMm[1] + 200] as const, landingDepthMm: native.stair.landingDepthMm - 200 }
const north200 = { ...native, stair: s, aperture: { ...native.aperture,
  rectanglesXYWHMm: [[...s.originXYMm, 2 * s.flightWidthMm + s.wellGapMm, (s.risers / 2 - 1) * s.goingMm + s.landingDepthMm]] },
  openings: native.openings.map(o => o.id === 'GROUND/grand-court-entry-south' ? { ...o, swing: 'right' } : o),
} satisfies StairRouteGeometry
const occupation = createNominalStairOccupationDefaults(north200, native.occupation.furniture)
const lower = { ...north200, occupation: { ...occupation, doorStates: occupation.doorStates.map(d => d.openingId === 'GROUND/grand-court-entry-south' ? { ...d, state: 'open' } : d) } } satisfies StairRouteGeometry

const nativeResult = compileStairRoute(native)
const atRidge = [native.roof.ridgeInset - 450, 6200, 900, 1100] as const
const minWeatherMm = roofMinusWalkingMinimum(atRidge, native.roof, () => 0).clearanceMm + native.roof.buildDepth
const maximum900BareDeckMm = minWeatherMm - native.screen.loftHeightMm
const depthMm = native.levels.storageDeckMm - native.levels.upperCeilingMm
const platform = { id: 'NORTH-CORRIDOR/local-platform-sensitivity', xywhMm: [1575, 6200, 1100, 1100], topMm: 5200, bottomMm: 5200 - depthMm, role: 'structure' } satisfies StairRouteGeometry['obstructions'][number]
const [a,b,w,h] = lower.aperture.rectanglesXYWHMm[0]
const [x,y,u,v] = platform.xywhMm
assert.ok(a < x && b < y && a+w > x+u && b+h > y+v)
const overlaps = (r: { x:number; y:number; width:number; depth:number }) => r.x < x+u && r.x+r.width > x && r.y < y+v && r.y+r.depth > y
const selected = createNorthCorridorCandidate()
const touchedRooms = selected.storeys.FIRST.rooms.filter(room => room.boxes.some(overlaps)).map(room => room.id)
assert.deepEqual(touchedRooms, [])

const old = compileStairRoute(lower)
const add = (obstruction: typeof platform) => compileStairRoute({ ...lower, obstructions: [...lower.obstructions, obstruction] })
const trial = add(platform)
const adverse = add({ ...platform, xywhMm: [x, y - 1500, u, v] })
assert.equal(old.headroom.walkingScreen, true)
assert.equal(trial.headroom.walkingScreen, old.headroom.walkingScreen)
assert.equal(adverse.headroom.walkingScreen, false)
assert.deepEqual(trial.occupation, old.occupation)
const overhead = roofMinusWalkingMinimum(platform.xywhMm, native.roof, () => platform.topMm)
assert.ok(overhead.clearanceMm >= native.screen.loftHeightMm)

const eastNose = old.section.noses.find(n => n.riser === 11)!
assert.ok(eastNose.xyzMm[1] > y)
const governingEastPitchMm = eastNose.xyzMm[2] + (eastNose.xyzMm[1] - y) / s.goingMm * old.stair.riseMm
const lowerClearMm = Math.min(platform.bottomMm - governingEastPitchMm, platform.bottomMm - old.section.landing.zMm)
const result = {
  schema: 'had-north-corridor-local-platform-sensitivity/1', units: native.units, datum: native.datum,
  nominalSource: native.source.id, sourceRevision: nativeResult.revisionDigest,
  northCorridorDesignDigest: sha256SemanticFingerprint(selected),
  scope: 'A local platform volume checked over the existing NORTH-200 lower stair comparison. The selected north corridor supplies the room and hall geometry. The revised stair is unbound.',
  maximum900BareDeckMm, maximum900RepresentedDeckMm: maximum900BareDeckMm - native.roof.buildDepth,
  minimumDeckOverFirstFloorWalkMm: native.levels.firstMm + native.screen.walkingHeightMm + depthMm,
  minimumDeckOverUnchangedCeilingMm: native.levels.storageDeckMm,
  platform, overhead,
  lowerWalkComparison: {
    apertureXYWHMm: lower.aperture.rectanglesXYWHMm[0], touchedRooms,
    eastFlightFirstNoseMm: eastNose.xyzMm, governingEastPitchMm, midlandingZMm: old.section.landing.zMm,
    baselineWalkingScreen: old.headroom.walkingScreen, platformWalkingScreen: trial.headroom.walkingScreen,
    localClearanceBelowPlatformMm: lowerClearMm,
    southShiftMm: 1500, southShiftWalkingScreen: adverse.headroom.walkingScreen,
    southShiftDiagnostics: adverse.diagnostics.filter(item => item.code === 'STAIR_ROUTE_BODY_CONFLICT'),
  },
  bestUprightCarryReserveMm: nativeResult.loft.roofDeckBound.witness.representedUndersideZMm - platform.topMm - native.occupation.payloadXYZMm[2] - native.occupation.payloadLiftMm,
  withheld: ['Connecting flight and full loft route', 'Revised lower stair', 'Finished roof assembly', 'Bearing and load path', 'Fitted rails and guard', 'Supported carrying'],
}

const target = new URL('./local-platform.json', import.meta.url)
const bytes = JSON.stringify(result, null, 2) + '\n'
if (process.argv.includes('--write')) await writeFile(target, bytes)
else assert.equal(await readFile(target, 'utf8'), bytes, 'Local platform receipt differs from its source replay')
console.log(`Local platform comparison: ${overhead.clearanceMm.toFixed(3)} mm above, ${lowerClearMm.toFixed(3)} mm below. South shift rejected.`)
