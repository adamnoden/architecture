import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { tsImport } from 'tsx/esm/api'

const { headPairs, studyTransfer, threeHeadBalance } = await tsImport('./stair-south-transfer.ts', import.meta.url)
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const grid = read('current-house-grid.json')
const saved = read('stair-south-transfer.json')
const { axis, pad } = saved
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, actual + ' vs ' + expected)

test('native terminal and live grid reproduce the plan, receipt and pair exclusion', () => {
  execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('stair-south-transfer-proof.ts', import.meta.url)), '--check'],
    { timeout: 120000 })
  assert.deepEqual(axis, [2942.5, 2650])
  assert.deepEqual(saved.overlapMm, [17.5, 140])
  assert.equal(saved.westOfCapMm, 157.5)
  assert.equal(saved.westOfCentreMm, 457.5)
  close(saved.isolated.P49, -457.5 / 1400)
  close(saved.isolated.P51, 1 + 457.5 / 1400)
  assert.equal(saved.isolated.compressionOnly, false)
  assert.equal(saved.pairs.tested, 1326)
  assert.deepEqual(saved.pairs.containing, [])
  assert.equal(saved.pairs.nearestStrictlyWest.id, 'P13')
  close(saved.pairs.nearestStrictlyWest.distanceMm, Math.hypot(2610, 597.5))
  const positive = headPairs([4100, 2650], grid.heads)
  assert.ok(positive.containing.some(pair => pair.includes('P49') && pair.includes('P51')))
  assert.equal(saved.actualHeadReactions, null)
  assert.equal(saved.belowPadLoadPathAccepted, false)
  assert.equal(saved.structuralAcceptance, false)
})

test('independent global moments and the sign on each isolated cut', () => {
  const f = saved.witness.fractions
  const west = 457.5 / 3067.5
  close(f.P13, west)
  close(f.P50, west * 597.5 / 1450)
  close(f.P13 + f.P50 + f.P51, 1)
  for (const i of [0, 1]) {
    close(Object.entries(f).reduce((sum, [id, r]) => sum + r * grid.heads.find(h => h.id === id).xy[i], 0), axis[i])
  }
  for (const [cut, arm] of [[saved.cuts.J, .5975], [saved.cuts.K, 0]]) {
    const expected = [0, 0, west, west * arm, west * 2.485, 0]
    expected.forEach((v, i) => {
      close(cut.external[i], v)
      close(cut.balancingCut[i], -v)
    })
  }
})

test('a moved axis needs tension and a missing head or broken return cannot supply this witness', () => {
  const shifted = threeHeadBalance([axis[0], 2740], grid.heads)
  assert.ok(shifted.fractions.P50 < 0 && !shifted.compressionOnly)
  assert.equal(threeHeadBalance(axis, grid.heads.filter(h => h.id !== 'P13')), null)
  const broken = structuredClone(grid)
  broken.crossBeams['study-L-return'].b[1] = saved.cuts.K.origin[1] - 1
  assert.throws(() => studyTransfer(broken, axis, pad))
  delete broken.crossBeams['study-L-return']
  assert.throws(() => studyTransfer(broken, axis, pad), /Missing grid route/)
})
