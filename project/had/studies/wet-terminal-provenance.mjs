import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const root = new URL('../../../', import.meta.url)
export const bytes = path => readFileSync(new URL(path, root))
export const json = path => JSON.parse(bytes(path))
export const gitBlob = path => {
  const data = bytes(path)
  return createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex')
}

export function bindPredecessor() {
  const manifest = json('project/had/studies/wet-terminal-predecessor.json')
  const previous = json('project/had/studies/detached-pavilion-result.json')
  for (const [path, expected] of Object.entries(manifest.paths))
    assert.equal(gitBlob(path), expected, `Preserved predecessor changed: ${path}`)
  for (const { path, blob } of Object.values(previous.sources))
    assert.equal(gitBlob(path), blob, `Predecessor input drift requires explicit reconciliation: ${path}`)
  for (const [path, blob] of Object.entries(previous.acceptedOccupied.identities))
    assert.equal(gitBlob(path), blob, `Occupied source drift: ${path}`)
  const { topology, dry } = previous.utilities
  assert.equal(topology.selectedInterbuildingWetLegs, 4)
  assert.equal(topology.independentHouseIndoorCutsRequired, true)
  assert.deepEqual(topology.states['pavilion-isolated'], ['utility-cold','house-cold'])
  assert.deepEqual(topology.states['house-isolated'], ['utility-cold','pavilion-cold'])
  assert.equal(topology.dutyLpm.utility+topology.dutyLpm.plantFamily, 65)
  assert.equal(topology.dutyLpm.actualHousePavilionSplit, null)
  assert.equal(topology.sourcePressure.accepted, false)
  assert.equal(previous.access.walkway.utilityCarrier, false)
  assert.equal(previous.access.walkway.sharedStructure, false)
  assert.equal(dry.commonReceiver, false)
  assert.equal(previous.physicalAcceptance, false)
  return { manifest, previous }
}
