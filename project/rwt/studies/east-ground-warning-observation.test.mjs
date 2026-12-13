import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { assessEastGroundWarningObservation } from './east-ground-warning-observation.mjs'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const had = read('../../had/studies/water-replan.json')
const receiving = read('./selected-receiving-interface.json')
const candidate = read('./east-ground-warning-observation.json')
const targetSegmentXYZMm = [[16800, 6125, -1515], [16800, 6725, -1515]]
const compare = (changes = {}) => assessEastGroundWarningObservation({
  had, receiving, candidate, targetSegmentXYZMm, ...changes,
})

test('the retained receiver has occupied portal plan geometry and a held sill and warning', () => {
  const result = compare({ candidate: null })
  assert.deepEqual(result.portal, {
    id: 'east-outdoor-water-portal', planeXMm: 12000, finishedYMm: [6300, 7500], walkingDeckZMm: 0, sillZMm: null,
  })
  assert.equal(result.optical.status, 'withheld')
  assert.equal(result.qualifiedWarningZMm, null)
  assert.equal(result.qualifiedFirstHarmZMm, null)
})

test('raised lip and approach clear the declared envelope without qualifying a wet signal or egress', () => {
  const result = compare()
  assert.equal(result.optical.status, 'declared-geometry-clear')
  assert.equal(result.approach.status, 'declared-closed-cover-geometry-clear')
  assert.deepEqual(result.geometry.guard.adverseSlotXMm, [16853, 16933])
  assert.equal(result.geometry.normalSeparationMm, 75)
  assert.equal(result.qualifiedFirstHarmZMm, null)
  assert.equal(result.qualifiedWarningZMm, null)
})

test('opaque guard and beneath-deck target withdraw geometric visibility', () => {
  const opaque = compare({ opaqueGuard: true })
  assert.equal(opaque.optical.status, 'occluded')
  assert(opaque.optical.obstructionIds.includes('opaque-guard-control'))
  const hidden = compare({ targetSegmentXYZMm: [[16000, 6125, -1475], [16000, 6725, -1475]] })
  assert.equal(hidden.optical.status, 'occluded')
  assert(hidden.optical.obstructionIds.some(id => id.startsWith('deck-')))
  assert.equal(hidden.qualifiedWarningZMm, null)
})

test('a plan change recomputes the portal and withdrawal of floor support independently', () => {
  const changed = structuredClone(had)
  const opening = changed.model.openings.GROUND.find(o => o.id === changed.model.outerServiceArch.sourceOpening)
  opening.centre += 100
  opening.sill = -1325
  changed.renewal.servicePlatformRegions[1][2] -= 100
  const result = compare({ had: changed })
  assert.deepEqual(result.portal.finishedYMm, [6400, 7600])
  assert.equal(result.portal.sillZMm, -1325)
  assert.equal(result.approach.status, 'blocked-or-unsupported')
  assert.equal(result.qualifiedFirstHarmZMm, null)
  assert.equal(result.qualifiedWarningZMm, null)
  assert.equal(result.optical.status, 'declared-geometry-clear')
})
