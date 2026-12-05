import assert from 'node:assert/strict'
import test from 'node:test'
import { derivedState, directBlockers } from './derive.js'
import { controlNodes } from './nodes/index.js'
import type { ControlNode } from './types.js'

const lanes = ['HAD-PRESITE-REFERENCE', 'CCR-PRESITE-HANDOFF', 'ADE-PRESITE-EDITOR', 'PUB-PRESITE-PROOF']
const construction = ['TRIAD-GATE', 'BCR-CONVERGENCE', 'HRS-SYNTHESIS', 'CCR-CURRENT-RELEASE', 'PLT-FINAL-FREEZE', 'PUB-02-FINAL']
const humanGates = ['DPL-COMMISSION', 'EPR-RH11', 'EPR-BAY-REVIEW', 'PHY-04', 'PLT-PRINT-REVIEW',
  'PLT-OWNER-FINAL-DESIGN-ACCEPTANCE', 'PUB-02-FINAL']

function node(id: string, graph: readonly ControlNode[] = controlNodes): ControlNode {
  const n = graph.find(entry => entry.id === id)
  assert.ok(n, id)
  return n
}

test('the four pre-site design, compiler, editor and proof lanes can move independently before final selection', () => {
  const fixture: ControlNode[] = controlNodes.map(n => ({
    ...n, lifecycle: lanes.includes(n.id) || construction.includes(n.id) || n.id === 'PUB-PRESITE-EDITION'
      ? 'planned' : n.lifecycle
  }))
  assert.equal(node('PCO-PRESITE-EDITION', fixture).lifecycle, 'complete')
  for (const id of lanes) {
    assert.equal(node(id, fixture).agentDispatch?.mode, 'self-service', id)
    assert.equal(derivedState(node(id, fixture), fixture), 'ready', id)
  }
  const edition = node('PUB-PRESITE-EDITION', fixture)
  assert.equal(derivedState(edition, fixture), 'blocked')
  assert.deepEqual([...directBlockers(edition, fixture)].sort(), [...lanes].sort())
})

test('internal pre-site assembly cannot close real plot, review, owner, print or final gates', () => {
  const dependencies = new Set<string>()
  function visit(id: string) {
    for (const prerequisite of node(id).dependencies) {
      if (dependencies.has(prerequisite)) continue
      dependencies.add(prerequisite)
      visit(prerequisite)
    }
  }
  visit('PUB-PRESITE-EDITION')
  for (const id of humanGates) {
    assert.equal(node(id).agentDispatch?.mode, 'manual', id)
    assert.ok(!dependencies.has(id), id)
  }
  for (const id of construction) assert.ok(!dependencies.has(id), id)
  const fixture: ControlNode[] = controlNodes.map(n => ({
    ...n,
    lifecycle: lanes.includes(n.id) ? 'complete' : [...construction, 'PUB-PRESITE-EDITION',
      'PLT-OWNER-FINAL-DESIGN-ACCEPTANCE', 'PLT-PRINT-REVIEW'].includes(n.id) ? 'planned' : n.lifecycle
  }))
  assert.equal(derivedState(node('PUB-PRESITE-EDITION', fixture), fixture), 'ready')
  assert.ok(directBlockers(node('PLT-FINAL-FREEZE', fixture), fixture).includes('PLT-OWNER-FINAL-DESIGN-ACCEPTANCE'))
  assert.ok(directBlockers(node('PLT-FINAL-FREEZE', fixture), fixture).includes('PLT-PRINT-REVIEW'))
  assert.ok(directBlockers(node('PUB-02-FINAL', fixture), fixture).includes('PLT-FINAL-FREEZE'))
})
