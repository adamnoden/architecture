import { defineNodes } from '../types.js'

export const ccrNodes = defineNodes([
  {
    id: 'CCR-PLANT-PAVILION-EDIT', owners: ['CCR', 'HAD'],
    title: 'Replay a saved Plant opening edit against the pavilion comparison in the shared compiler and CLI',
    dependencies: ['PCO-PLANT-PAVILION-EDIT', 'CCR-EDIT-CONTRACT', 'CCR-SERVICES-INTEGRATION', 'CCR-MUTATION-AUDIT', 'HAD-SERVICES-ADOPTION'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Assign CCR with HAD explicitly after registration. Require an attributable comparison source and a fresh lease. No physical or public admission.' },
    closeoutEvidence: ['project/ccr/plant-pavilion-edit-result.md']
  },
  {
    id: 'CCR-PLAN',
    owners: ['CCR'],
    title: 'Repair rectangle-union area and plate closure',
    dependencies: [],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/ccr-plan-result.md']
  },
  {
    id: 'CCR-STAIR',
    owners: ['CCR'],
    title: 'Repair stair datum arithmetic and discrete topology',
    dependencies: [],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/ccr-stair-result.md']
  },
  {
    id: 'CCR-DRAINAGE',
    owners: ['CCR'],
    title: 'Repair drainage declaration validity and source consistency',
    dependencies: [],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/ccr-drainage-result.md']
  },
  {
    id: 'CCR-IDENTITY',
    owners: ['CCR'],
    title: 'Adjudicate identity guarantees and integrate correctness repairs',
    dependencies: ['CCR-PLAN', 'CCR-STAIR', 'CCR-DRAINAGE'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/ccr-identity-result.md']
  }
])
