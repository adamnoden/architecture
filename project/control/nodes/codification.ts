import { defineNodes } from '../types.js'

export const codificationNodes = defineNodes([
  {
    id: 'CCR-EDIT-JUNCTION', owners: ['CCR', 'ADE'],
    title: 'Verify hosted-opening edits through compilation and retained drafts',
    dependencies: ['CCR-MUTATION-AUDIT', 'ADE-DOOR-WORKFLOW', 'ADE-PUBLIC-DOOR'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed edit propagation and fail-closed Family Bath draft import.' },
    closeoutEvidence: ['project/ccr/edit-propagation-integration-result.md'],
  },
  {
    id: 'CCR-MUTATION-AUDIT', owners: ['CCR'],
    title: 'Prove mutation propagation and document-bound analysis replies',
    dependencies: ['CCR-CHANGE-PROOF'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/coupled-comparison-integration-result.md', 'project/ccr/mutation-audit-result.md']
  },
  {
    id: 'CCR-PRESITE-HANDOFF', owners: ['CCR'],
    title: 'Compile an explicit deterministic pre-site Reference House handoff',
    dependencies: ['PCO-PRESITE-EDITION', 'CCR-CHANGE-PROOF', 'CCR-CURRENT-GALLERY'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/pre-site-handoff-result.md']
  },
  {
    id: 'ADE-PRESITE-EDITOR', owners: ['ADE'],
    title: 'Protect current pre-site editor intent and admitted draft history',
    dependencies: ['PCO-PRESITE-EDITION', 'ADE-BROWSER-EDITOR', 'CCR-EDIT-CONTRACT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/pre-site-editor-result.md']
  },
  {
    id: 'PCO-EXECUTABLE-DESIGN', owners: ['PCO'],
    title: 'Require executable design, early current-house integration and an editor-ready model contract',
    dependencies: ['PCO-REVIEW-POLICY'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed instruction and graph repair recorded in #1539 and #1542.' },
    closeoutEvidence: ['project/pco/codification-direction-result.md']
  },
  {
    id: 'CCR-CURRENT-SOURCE', owners: ['CCR', 'HRS'],
    title: 'Implement one versioned current-design snapshot and inventory active consumers',
    dependencies: ['PCO-EXECUTABLE-DESIGN', 'HRS-BASELINE', 'CCR-IDENTITY'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/current-source-result.md']
  },
  {
    id: 'CCR-CURRENT-COMPILE', owners: ['CCR'],
    title: 'Implement the explicit current-house compile path without historical fallback',
    dependencies: ['CCR-CURRENT-SOURCE'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/current-compile-result.md']
  },
  {
    id: 'CCR-STRUCTURE-INTEGRATION', owners: ['CCR', 'STR'],
    title: 'Integrate active structural computations through current-source parameters and methods',
    dependencies: ['CCR-CURRENT-COMPILE'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/structure-integration-result.md']
  },
  {
    id: 'CCR-SERVICES-INTEGRATION', owners: ['CCR', 'HAD', 'RWT'],
    title: 'Integrate active service and water computations through current-source contracts',
    dependencies: ['CCR-CURRENT-COMPILE'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/services-integration-result.md']
  },
  {
    id: 'CCR-ASSEMBLY-INTEGRATION', owners: ['CCR', 'IAS', 'OAS'],
    title: 'Integrate editable floor wall skirting grate and opening assembly families',
    dependencies: ['CCR-CURRENT-COMPILE', 'ADE-MODEL'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/assembly-integration-result.md']
  },
  {
    id: 'CCR-EDIT-CONTRACT', owners: ['CCR', 'ADE'],
    title: 'Prove serialisable semantic edits reversal and revision-bound compiler responses',
    dependencies: ['CCR-CURRENT-SOURCE', 'ADE-MODEL'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/editor-contract-result.md']
  },
  {
    id: 'CCR-CHANGE-PROOF', owners: ['CCR'],
    title: 'Prove end-to-end change propagation and selective evidence invalidation',
    dependencies: ['CCR-STRUCTURE-INTEGRATION', 'CCR-SERVICES-INTEGRATION', 'CCR-ASSEMBLY-INTEGRATION', 'CCR-EDIT-CONTRACT'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/change-propagation-result.md']
  },
  {
    id: 'CCR-CURRENT-GALLERY', owners: ['CCR', 'PLT'],
    title: 'Route public floor plans and occupied service drawings through the current compiler',
    dependencies: ['PCO-CURRENT-GALLERY', 'CCR-CURRENT-COMPILE', 'CCR-SERVICES-INTEGRATION', 'PLT-CURRENT-REVIEW'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/current-gallery-result.md']
  },
  {
    id: 'CCR-CURRENT-RELEASE', owners: ['CCR', 'HRS', 'ADE'],
    title: 'Eliminate historical fallback and split current models from all active final outputs',
    dependencies: ['CCR-CHANGE-PROOF', 'CCR-CURRENT-GALLERY', 'HRS-SYNTHESIS', 'ADE-DETAILS', 'ADE-SCHEDULES', 'ADE-EVIDENCE'], lifecycle: 'planned',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ccr/current-release-result.md']
  },
  {
    id: 'ADE-BROWSER-EDITOR', owners: ['ADE'],
    title: 'Demonstrate browser authoring through the shared current engineering document',
    dependencies: ['CCR-CHANGE-PROOF'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/browser-editor-result.md']
  }
])
