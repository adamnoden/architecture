import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readPreSiteFolioSource, verifyFolioSource } from './folio.mjs'

const native = await readPreSiteFolioSource()
const check = (mutate = () => {}) => {
  const { map, house, compilerSource, drawings } = structuredClone(native)
  mutate({ map, house, compilerSource, drawings })
  return verifyFolioSource(map, house, compilerSource, drawings)
}

test('the actual selected occupied model and separate Study and Rev02 authority are admitted only as held-pre-site', () => {
  assert.doesNotThrow(() => check())
  assert.equal(Object.keys(native.house.inputs).length, 17)
  assert.deepEqual(native.house.model.stair, [417.5, 4432.5, 2400, 4335])
  assert.equal(native.drawings.stairCorrespondence.nominal.footprintXYWHMm[1], 3832.5)
})

test('copying only the nominal stair into an otherwise authentic occupied house is refused', () => {
  assert.throws(() => check(({ house, drawings }) => {
    house.model.stair = drawings.stairCorrespondence.nominal.footprintXYWHMm
  }), /must not use the nominal stair/)
})

test('changing one input receipt while keeping all geometry and IDs is refused', () => {
  const path = 'project/had/studies/water-replan.json'
  assert.throws(() => check(({ house }) => { house.inputs[path] = 'a'.repeat(40) }),
    /Occupied input receipt drift: project\/had\/studies\/water-replan\.json/)
})

test('a geometry change under the exact same source receipts and identifiers is refused', () => {
  assert.throws(() => check(({ house }) => { house.model.roofSelectionComparison.retained.outerEave -= 300 }),
    /Derived occupied model changed/)
})

test('a workbook label cannot join or select the SW200 Study or promote physical claims', () => {
  assert.throws(() => check(({ map }) => { map.studyComparison.scope = 'adopted-whole-house' }),
    /Study must not be silently joined or selected/)
  assert.throws(() => check(({ house }) => { house.model.technicalAdmission.structural = true }),
    /Do not repurpose this held folio/)
})
