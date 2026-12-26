import { defineNodes } from '../types.js'

export const publicationNodes = defineNodes([
  {
    id: 'EDA-WORKING-ACCURACY', owners: ['EDA', 'PUB'],
    title: 'Correct source accuracy in the ordinary Working Edition',
    dependencies: ['EDA-NARRATIVE'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Directed editorial corrections and reader-output verification only; no private, design or print release.' },
    closeoutEvidence: ['project/eda/working-accuracy-result.md']
  },
  {
    id: 'PLT-PLAN-EXEMPLAR', owners: ['PLT'],
    title: 'Review source-bound plan compositions and one facing successor',
    dependencies: ['PLT-CURRENT-REVIEW'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed candidate drawing offensive; not final plate adoption.' },
    closeoutEvidence: ['project/ccr/coupled-comparison-integration-result.md', 'publication/specimens/drawing-offensive/README.md']
  },
  {
    id: 'CCR-PLATE-PROJECTION', owners: ['CCR', 'PLT'],
    title: 'Expose exact-scale candidate plan projection through the ordinary compiler',
    dependencies: ['CCR-CURRENT-COMPILE'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed drawing and three-case replay candidate; no new design acceptance.' },
    closeoutEvidence: ['project/ccr/coupled-comparison-integration-result.md', 'publication/specimens/drawing-offensive/README.md']
  },
  {
    id: 'IAS-RELEASE-EXEMPLAR', owners: ['IAS', 'PLT'],
    title: 'Derive and review local cassette release geometry without invented hardware',
    dependencies: ['CCR-ASSEMBLY-INTEGRATION'], lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed development cut and release replay; hardware and appearance remain unaccepted.' },
    closeoutEvidence: ['publication/specimens/drawing-offensive/README.md']
  },
  {
    id: 'PUB-PRESITE-PROOF', owners: ['PUB', 'EDA'],
    title: 'Write and render the bounded pre-site book and drawing proof',
    dependencies: ['PCO-PRESITE-EDITION', 'PUB-02-PREP', 'EDA-ADAPTER', 'EDA-NARRATIVE', 'PLT-CURRENT-REVIEW'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/pub/pre-site-proof-result.md']
  },
  {
    id: 'PUB-PRESITE-EDITION', owners: ['PUB', 'HAD', 'CCR', 'ADE'],
    title: 'Assemble and internally review the pre-site edition for the owner',
    dependencies: ['HAD-PRESITE-REFERENCE', 'CCR-PRESITE-HANDOFF', 'ADE-PRESITE-EDITOR', 'PUB-PRESITE-PROOF'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/pub/pre-site-edition-result.md']
  },
  {
    id: 'PUB-PRINT-DRAFT-PAGES', owners: ['PUB', 'EDA', 'SWE'],
    title: 'Release the verified Print Edition draft through ordinary Pages',
    dependencies: ['EDA-NARRATIVE', 'PUB-PRESITE-EDITION', 'SWE-PUBLICATION'], lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Explicit owner-directed bounded public reading-draft PDF only; require fresh exact current-source full rendered verification, draft-labelled first PDF menu, sole allowlisted Print PDF, no private proof artifacts, ordinary protected checks and live Pages verification. No final print, physical acceptance or other release.' },
    closeoutEvidence: ['project/pub/print-draft-pages-result.md']
  },
  {
    id: 'PLT-CURRENT-REVIEW',
    owners: ['PLT'],
    title: 'Current-house digital plate capability and review handoff',
    dependencies: ['BSR-ROOT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/plt/current-review-digital-closeout.md'],
  },
  {
    id: 'PLT-FINAL-FREEZE',
    owners: ['PLT'],
    title: 'Final resolved-house plate integration and freeze',
    dependencies: ['PLT-FINAL-PREP', 'PLT-PRINT-REVIEW', 'PLT-OWNER-FINAL-DESIGN-ACCEPTANCE', 'EDA-RENEWED'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/plt/final-freeze-result.md'],
  },
  {
    id: 'EDA-RENEWED',
    owners: ['EDA'],
    title: 'Renewed editorial-doctrine assurance over enlarged final source',
    dependencies: ['PLT-FINAL-PREP', 'EDA-ADAPTER'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/eda/eda-renewed-result.md'],
  },
  {
    id: 'PUB-02-PREP',
    owners: ['PUB'],
    title: 'Content-independent private-object preparation',
    dependencies: ['BSR-ROOT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/pub/pub-02-preparation-result.md'],
  },
  {
    id: 'PUB-02-FINAL',
    owners: ['PUB'],
    title: 'Final private-object content, drawing and manufacture gate',
    dependencies: ['PUB-02-PREP', 'EDA-RENEWED', 'PLT-FINAL-FREEZE'],
    lifecycle: 'planned',
    agentDispatch: {
      mode: 'manual',
      reason: 'Final private-object manufacture/release is an owner-controlled gate rather than generic idle-agent work.'
    },
    closeoutEvidence: []
  },
  {
    id: 'EDA-ADAPTER',
    owners: ['EDA'],
    title: 'Restore authored ownership of architectural publication prose',
    dependencies: [],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/eda/eda-adapter-result.md']
  },
  {
    id: 'PLT-FINAL-PREP',
    owners: ['PLT'],
    title: 'Prepare coherent final current-house digital and print proof set',
    dependencies: ['HRS-SYNTHESIS', 'PLT-CURRENT-REVIEW', 'CCR-CURRENT-RELEASE'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/plt/final-preparation-result.md']
  },
  {
    id: 'PLT-OWNER-FINAL-DESIGN-ACCEPTANCE',
    owners: ['PLT'],
    title: 'Receive the owner’s acceptance of the assembled book and final design drawings',
    dependencies: ['PLT-FINAL-PREP'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'The owner personally reviews the rendered book, final drawings and changes since the first approval.' },
    closeoutEvidence: ['project/plt/owner-final-design-acceptance.md'],
  },
  {
    id: 'PLT-PRINT-REVIEW',
    owners: ['PLT'],
    title: 'Receive and disposition actual-size BOOK and WALL print verdicts',
    dependencies: ['PLT-FINAL-PREP'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Actual-size physical print inspection needs owner or competent human evidence; digital rendering alone cannot close it.' },
    closeoutEvidence: ['project/plt/physical-print-review-result.md']
  },
  {
    id: 'EDA-ARGUMENT', owners: ['EDA'],
    title: 'Red-team architectural contribution and evidence for the central thesis',
    dependencies: [], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/eda/eda-argument-result.md']
  },
  {
    id: 'EDA-NARRATIVE', owners: ['EDA'],
    title: 'Reshape and subtract for a compelling architectural reader journey',
    dependencies: ['EDA-ARGUMENT', 'EDA-ADAPTER'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/eda/eda-narrative-result.md']
  }
])
