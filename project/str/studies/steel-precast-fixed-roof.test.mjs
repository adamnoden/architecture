import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

test('paired end plates under the retained roof reproduce both section outputs and fail just below the nominal limit', () => {
  const file = ext => new URL('steel-precast-fixed-roof.' + ext, import.meta.url)
  execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(file('ts')), '--check'], { timeout: 180000 })
  const result = JSON.parse(readFileSync(file('json'), 'utf8'))
  const r = result.retained
  assert.deepEqual([r.groundMm, r.firstMm, r.currentZoneMm, r.upperCeilingMm, r.eavesMm, r.storageDeckMm],
    [0, 3450, 350, 6550, 6800, null])
  assert.equal(r.ridgeMm.toFixed(3), '7790.904')
  assert.deepEqual([r.sillZMm, r.headZMm, result.baselineStackMm, result.pairedStackMm], [4200, 6300, 664.6, 669.6])
  assert.deepEqual(result.rows.map(row => [row.firstFflMm, row.portalSoffitMm, row.archClearanceMm, row.portalMarginMm]),
    [[3550, 2940, -125, -150], [3625, 3015, -50, -75], [3700, 3090, 25, 0], [3800, 3190, 125, 100]])
  assert.equal(result.adverse.firstFflMm, 3699)
  assert.equal(result.extraCamberAtThreshold.archClearanceMm, 24)
  assert.equal(result.adopted, false)
  assert.equal(result.structuralAcceptance, false)
})
