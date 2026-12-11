import { defineNodes } from '../types.js'

/** Owner-house delivery route. Publication completion is not a prerequisite. */
export const houseDeliveryNodes = defineNodes([
  // Owner-directed registry-only bootstrap, 11 December 2026. Register before
  // acquiring these independent leases; none releases the public door editor.
  ...([
    ['ADE-ROOM-USE-CONTRACT', 'Bind the Study room-use operation to its native design sources', ['ADE', 'CCR']],
    ['CCR-ROOM-USE', 'Recompute or withdraw native room-use dependent evidence', ['CCR', 'ADE']],
    ['ADE-ROOM-USE-UI', 'Stage the Study room-use inspector workflow in a separate browser entry', ['ADE']],
    ['ADE-ROOM-USE-DRAFT', 'Prove source-bound room-use draft recovery and portability', ['ADE']],
    ['ADE-ROOM-USE-VERIFY', 'Independently verify the room-use workflow in Chrome', ['ADE']],
  ] as const).map(([id, title, owners]) => ({
    id, title, owners: [...owners],
    dependencies: ['ADE-BROWSER-EDITOR', 'CCR-EDIT-CONTRACT'],
    lifecycle: 'started' as const,
    agentDispatch: { mode: 'manual' as const, reason: 'Owner-directed room-use candidate only; separate source, compiler, UI, recovery and independent verification writers. No public deployment.' },
    closeoutEvidence: ['project/ade/room-use-workflow-result.md'],
  })),
  {
    id: 'ADE-PUBLIC-DOOR', owners: ['ADE', 'SWE'],
    title: 'Release the bounded Chrome Family Bath workflow on ordinary Pages',
    dependencies: ['ADE-BROWSER-EDITOR'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Directed static public release; require exact accepted #1712 stage evidence and current Chrome and Pages verification.' },
    closeoutEvidence: ['project/ade/public-door-result.md']
  },
  {
    id: 'DEL-BRIEF', owners: ['DEL'], title: 'Reconcile owner requirements and open project decisions',
    dependencies: [], lifecycle: 'complete', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/del/owner-brief-result.md']
  },
  {
    id: 'DEL-ISSUE-PROFILES', owners: ['DEL'], title: 'Define purpose-specific information and issue requirements',
    dependencies: [], lifecycle: 'complete', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/del/issue-profiles-result.md']
  },
  {
    id: 'ADE-DOOR-WORKFLOW', owners: ['ADE'],
    title: 'Stage one source-bound Family Bath door review and local recovery workflow',
    dependencies: ['ADE-BROWSER-EDITOR', 'CCR-EDIT-CONTRACT'],
    lifecycle: 'started',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed bounded interaction staging; no public launch or broader editing support.' },
    closeoutEvidence: ['project/ade/door-workflow-result.md']
  },
  {
    id: 'ADE-DELIVERY-AUDIT', owners: ['ADE'], title: 'Map construction-information needs to existing capabilities',
    dependencies: [], lifecycle: 'complete', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/delivery-audit-result.md']
  },
  {
    id: 'BCR-BAY-BRIEF', owners: ['BCR'], title: 'Select one consequential construction bay and its proof obligations',
    dependencies: ['DEL-BRIEF', 'HRS-BASELINE', 'BCR-PREFLIGHT'], lifecycle: 'complete', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/bcr/bay-brief-result.md']
  },
  {
    id: 'BCR-BAY-INTERFACES', owners: ['BCR'], title: 'Test current front-study bay interfaces and occupied renewal actions',
    dependencies: ['BCR-BAY-BRIEF', 'IAS-03', 'MAT-ENVELOPE', 'MAT-INTERIORS', 'HAD-SERVICES-ADOPTION'],
    lifecycle: 'complete', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/bcr/bay-interface-study.md']
  },
  {
    id: 'BCR-BAY-DESIGN', owners: ['BCR'], title: 'Resolve the selected bay as a coordinated design study',
    dependencies: ['BCR-BAY-BRIEF', 'BCR-BAY-INTERFACES', 'TRIAD-GATE', 'IAS-WORKABLE-DETAILS'], lifecycle: 'planned', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/bcr/bay-design-result.md']
  },
  // Owner-directed ADE section-view uplift, 31 Oct 2026 (#1187).
  // Exceptional registry-only bootstrap: these nodes must exist on main before an
  // ACO claim can be safely written without blocking dispatcher on an unknown ID.
  {
    id: 'ADE-SECTION-VIEW', owners: ['ADE'],
    title: 'Prove source-owned orthographic cut, context and occlusion semantics',
    dependencies: ['ADE-DELIVERY-AUDIT'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed section-view engine uplift; prove generality before Reference House migration.' },
    closeoutEvidence: ['project/ade/section-view-result.md']
  },
  {
    id: 'ADE-SECTION-PARITY', owners: ['ADE'],
    title: 'Migrate principal and service sections to source-bound visible geometry and cross-view parity',
    dependencies: ['ADE-SECTION-VIEW', 'PLT-CURRENT-REVIEW'], lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/section-parity-result.md']
  },
  {
    id: 'ADE-MODEL', owners: ['ADE'], title: 'Connect current design identities to construction-information outputs',
    dependencies: ['ADE-DELIVERY-AUDIT', 'CCR-CURRENT-SOURCE'], lifecycle: 'complete', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/model-integration-result.md']
  },
  {
    id: 'ADE-DETAILS', owners: ['ADE'], title: 'Produce source-bound technical bay drawings and details',
    dependencies: ['ADE-MODEL', 'BCR-BAY-DESIGN', 'HRS-TECHNICAL'], lifecycle: 'planned', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/detail-output-result.md']
  },
  {
    id: 'ADE-SCHEDULES', owners: ['ADE'], title: 'Produce linked bay schedules specifications and quantities',
    dependencies: ['ADE-MODEL', 'BCR-BAY-DESIGN', 'HRS-TECHNICAL'], lifecycle: 'planned', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/schedule-output-result.md']
  },
  {
    id: 'ADE-EVIDENCE', owners: ['ADE'], title: 'Bind bay calculations and external evidence to controlling inputs',
    dependencies: ['ADE-DELIVERY-AUDIT', 'BCR-BAY-DESIGN', 'CCR-IDENTITY', 'PCO-APPLICABILITY', 'ADE-MODEL', 'HRS-TECHNICAL'], lifecycle: 'planned', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/ade/evidence-integration-result.md']
  },
  {
    id: 'DEL-BAY-PACK', owners: ['DEL'], title: 'Assemble one coherent construction-bay review issue',
    dependencies: ['ADE-DETAILS', 'ADE-SCHEDULES', 'ADE-EVIDENCE', 'DEL-ISSUE-PROFILES'], lifecycle: 'planned', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/del/bay-pack-result.md']
  },
  {
    id: 'EPR-BAY-REVIEW', owners: ['EPR'], title: 'Obtain and disposition actual designer and contractor bay feedback',
    dependencies: ['DEL-BAY-PACK'], lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Requires real competent practitioner responses and any separately authorised commissioning; agents cannot simulate review or authorise spend.' },
    closeoutEvidence: ['project/epr/bay-review-result.md']
  },
  {
    id: 'DPL-SITE-BRIEF', owners: ['DPL'], title: 'Derive owner-house plot criteria and evidence requirements',
    dependencies: ['DEL-BRIEF', 'HRS-BASELINE'], lifecycle: 'complete', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/dpl/owner-site-brief.md']
  },
  {
    id: 'DPL-COMMISSION', owners: ['DPL'], title: 'Receive owner-nominated real plot and authorised assessment scope',
    dependencies: ['DPL-SITE-BRIEF'], lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Needs an actual owner-nominated plot and authorised study scope; a hypothetical site cannot satisfy this gate.' },
    closeoutEvidence: ['project/dpl/commission-activation.md']
  },
  {
    id: 'DPL-SITE-ASSESSMENT', owners: ['DPL'], title: 'Assess actual site applicability and explicit adaptation choices',
    dependencies: ['DPL-COMMISSION'], lifecycle: 'planned', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/dpl/site-assessment-result.md']
  },
  {
    id: 'DEL-COMMISSION-PLAN', owners: ['DEL'], title: 'Register grounded whole-house design construction and handover packets',
    dependencies: ['DPL-SITE-ASSESSMENT', 'DEL-BAY-PACK'], lifecycle: 'planned', agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/del/commission-execution-plan.md']
  }
])
