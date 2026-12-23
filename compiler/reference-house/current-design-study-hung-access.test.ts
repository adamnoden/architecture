import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const detail = new URL('../../publication/specimens/drawing-offensive/detail/', import.meta.url)
const read = (name: string) => readFileSync(new URL(name, detail), 'utf8')

test('SW200 first hung face has a conditional prepared stance but no walk-through after parking', async () => {
  const { readAccess, compareAccess } = await import(new URL('hung-access.mjs', detail).href)
  const { drawAccess } = await import(new URL('hung-access-plate.mjs', detail).href)
  const input = await readAccess()
  const result = compareAccess(input)
  assert.equal(JSON.stringify(result, null, 2) + '\n', read('hung-access.json'))
  assert.equal(drawAccess(result), read('hung-access.svg'))
  assert.match(input.piece.id, /\/south\/0\/0\/0$/)
  assert.equal(input.piece.movingKg, 1.03169259375)
  assert.equal(input.finish - input.core, 27)
  assert.deepEqual(input.release.installedNormalZMm, [16.35, 151.5, 26.85, 880])
  assert.deepEqual(result.liftSweep, [1341, 418.85, 151.5, 1548.5, 429.35, 890])
  assert.deepEqual(result.drawSweep, [1341, 418.85, 161.5, 1548.5, 469.35, 890])
  assert.equal(result.remainingUpperGap, 11.5)
  assert.deepEqual(input.daily.desk, [680, 600, 2280, 1300])
  assert.deepEqual(input.west, [660, 600, 2260, 1300])
  assert.deepEqual(input.park, { desk: [660, 1400, 2260, 2100], chair: [2325, 1470, 3225, 2470] })
  assert.equal(result.dailyExcluded, true)
  assert.deepEqual(result.limits, { minX: 734.5, minY: 734.5, westMax: 375, southMax: 295, eastMin: 2585, northMin: 1605 })
  assert.deepEqual([result.dailyLateral, result.dailyNormal], [1036.5, 1135.65])
  assert.ok(Math.abs(result.dailySweepGap - 130.65) < 1e-9)
  assert.deepEqual(result.body, [1139.75, 545, 1749.75, 1155])
  assert.equal(result.pointOnly, true)
  assert.ok(Math.abs(result.panelGap - 75.65) < 1e-9)
  assert.deepEqual(result.distances.map(Math.round), [429, 427, 388])
  assert.deepEqual(input.returnPoint, [2275, 2800])
  assert.deepEqual(result.cut, { y: 1785, limits: [429.5, 3303], gaps: [230.5, 65, 78], largest: 230.5, blocked: true })
  assert.equal(result.operationQualified, false)
  assert.equal(result.continuousSupport, null)
  assert.equal(result.firstRest, null)

  // Synthetic perturbations, never written to the design.
  assert.equal(compareAccess(input, 812.5).pointOnly, true)
  assert.equal(compareAccess(input, 811.5).pointOnly, false)
  const early = structuredClone(input)
  early.park.desk = [660, 1154, 2260, 1854]
  assert.equal(compareAccess(early).pointOnly, false)
  const alternate = structuredClone(input)
  alternate.park.chair = [2325, 490, 3225, 1490]
  alternate.park.desk = [660, 1500, 2260, 2200]
  assert.equal(compareAccess(alternate).cut, null)
  assert.equal(compareAccess(alternate).accessProved, false)
  const removed = structuredClone(input)
  removed.daily.desk = input.park.desk
  assert.equal(compareAccess(removed).dailyExcluded, false)
  const wrong = structuredClone(input)
  wrong.piece.id = wrong.piece.id.replace('south/0', 'south/4')
  assert.throws(() => compareAccess(wrong))
})
