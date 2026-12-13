import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { compareGuardedRest } from './plant-guarded-rest.mjs'
import { readPlantSupportTransferStudy } from './plant-support-transfer.mjs'

const readCompanion = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const roundForDrawing = value => Number(value.toFixed(8))

export function verifyPlantSupportTransferDrawing(review) {
  const svg = readCompanion('./plant-support-transfer.svg')
  const matches = [...svg.matchAll(/<metadata id="plant-source-bindings">([^<]*)<\/metadata>/g)]
  assert.equal(matches.length, 1, 'Expected one Plant drawing source binding')
  const binding = JSON.parse(matches[0][1])
  const guardCase = readCompanion('./plant-guarded-rest-case.json')
  const guardedRest = compareGuardedRest(review, JSON.parse(guardCase))
  const cylinder = guardedRest.loads.find(item => item.id === 'actual-cylinder-full-profile')
  const services = JSON.parse(readCompanion('./current-house-services.json'))
  assert.equal(review.overallVerdict, 'HOLD_ON_NAMED_EVIDENCE', 'Redraw when the Plant operation verdict changes')
  assert.equal(readPlantSupportTransferStudy().transfer, null, 'Redraw when a Plant support transfer case is authored')
  assert.equal(guardedRest.status, 'declared-gate-and-rest-geometry-clears-operation-withheld',
    'Redraw when the shifted rest geometry no longer clears')
  assert.deepEqual(binding, {
    reviewSourceDigest: review.sourceDigest,
    guardCaseDigest: createHash('sha256').update(guardCase).digest('hex'),
    supportCaseState: 'held',
    topTpCentreZMm: services.plant.independentSafety.directTopTP[2],
    restMm: cylinder.rest,
    movingGuardClearanceMm: roundForDrawing(cylinder.afterSettingMm.gateMovesAtNewRest),
    openGuardClearanceMm: roundForDrawing(cylinder.afterSettingMm.openGatePass),
    requiredGuardClearanceMm: guardedRest.required,
  }, 'Plant support transfer drawing is stale. Regenerate it from the current occupied review and guarded-rest comparison.')
  return createHash('sha256').update(svg).digest('hex')
}
