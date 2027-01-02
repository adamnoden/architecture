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
    id: 'CCR-JOINED-WALL-EDIT', owners: ['CCR', 'ADE'],
    title: 'Replay one registered joined-wall edit through the nominal compiler and draft history',
    dependencies: ['CCR-EDIT-JUNCTION'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Explicitly assign CCR with ADE after registry-only admission and a fresh normal lease. Scope is one source-bound nominal joined partition transaction; no public or occupied technical admission.' },
    closeoutEvidence: ['project/ccr/joined-wall-edit-result.md']
  },
  {
    id: 'ADE-JOINED-WALL-DRAFT', owners: ['ADE', 'CCR'],
    title: 'Stage a private source-bound Study–Cloak joined-wall authored draft with persistent history and exact browser/native parity',
    dependencies: ['CCR-JOINED-WALL-EDIT', 'ADE-BROWSER-EDITOR', 'CCR-EDIT-CONTRACT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed bounded successor (#1878). Assign ADE with CCR after registry admission and a fresh normal lease. One registered GROUND/cloak-south nominal topology, local-only draft and recovery, strict source binding and stale-evidence withdrawal; no public, occupied, technical or physical admission.' },
    closeoutEvidence: ['project/ade/private-joined-wall-draft-result.md']
  },
  {
    id: 'ADE-MIXED-NOMINAL-DRAFT', owners: ['ADE', 'CCR'],
    title: 'Compose the registered joined-wall and Plant opening edits in one private nominal draft and persistent history',
    dependencies: ['ADE-JOINED-WALL-DRAFT', 'CCR-PLANT-PAVILION-EDIT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'After the joined draft is complete, assign ADE with CCR under its own normal lease. Exactly two supported nominal operations, order, native replay, portable hidden-redo and revision/lock checks; direct mixed technical refusal remains; no public, occupied, technical or physical admission.' },
    closeoutEvidence: ['project/ade/private-mixed-nominal-draft-result.md']
  },
  {
    id: 'ADE-MIXED-PLAN-VIEWER', owners: ['ADE', 'CCR'],
    title: 'Keep stationary geometry aligned in the private mixed draft plan comparison',
    dependencies: ['ADE-MIXED-NOMINAL-DRAFT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed private viewer correction (#1948) after registration and a fresh normal lease. Limit changes to the mixed editor, paired viewport styles, sizing and lifecycle controls. Verify both edit orders, history, source pins and raw SVG identity. Preserve checkpoint semantics, all technical holds and public routes.' },
    closeoutEvidence: ['project/ade/private-mixed-plan-viewer-result.md']
  },
  {
    id: 'ADE-FIRST-TWO-DOOR-DIAGNOSTIC', owners: ['ADE', 'CCR'],
    title: 'Review reversible Principal and Bed 4 door edits in a private FIRST plan',
    dependencies: ['ADE-MIXED-PLAN-VIEWER', 'CCR-EDIT-CONTRACT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed private loopback diagnostic after registration and a fresh normal lease. Use pinned archived +3675 sources and read-only inputs. Limit the in-memory draft to Principal width and centre and Bed 4 centre. Test exact bounds, missing or stale inputs, same-draft geometry, undo and browser lifecycle. Preserve GROUND, shared compiler and schema, all holds and checks. No publication, deployment or physical admission.' },
    closeoutEvidence: ['project/ade/private-first-two-door-diagnostic-result.md']
  },
  {
    id: 'ADE-LOCAL-DRAFT-WRITES', owners: ['ADE', 'CCR'],
    title: 'Prevent stale tabs from overwriting local plan and engineering drafts',
    dependencies: ['ADE-PRESITE-EDITOR', 'CCR-EDIT-CONTRACT'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Require explicit assignment and a fresh lease after registration. Protect the private plan editor first, then engineering. Coordinate CCR source identities and STR and RWT replay evidence before engineering changes. In two same-origin windows prove stale saves cannot undo a 1000 to 1110 mm opening edit or a 25 to 27 degree roof edit. Require an exclusive lock per key, exact loaded or saved bytes, current intent and readback. Test no-op saves, interrupted loads, imports, missing locks, quota and access failures, export recovery and truthful status. Require the exact current compiler reply for engineering saves and preserve rejection at 24 degrees. Preserve schemas, layout, compiler decisions, Family Bath and public delivery.' },
    closeoutEvidence: ['project/ade/local-draft-writes-result.md']
  },
  {
    id: 'CCR-HAD-ADE-PLANT-PROJECTION', owners: ['CCR', 'HAD', 'ADE'],
    title: 'Correlate a separately authored Plant-only native comparison with one private mixed nominal draft',
    dependencies: ['ADE-MIXED-NOMINAL-DRAFT', 'CCR-PLANT-PAVILION-EDIT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'After mixed nominal completion, assign CCR with HAD and ADE under its own normal lease. Independently reconstruct one Plant-only case, bind current complete mixed ticket and distinct case/result, strict fresh signed four-role native/browser parity; withdraw on any edit or restore. No mixed technical, fitted, physical, site or public admission.' },
    closeoutEvidence: ['project/ade/private-projected-plant-result.md']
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
