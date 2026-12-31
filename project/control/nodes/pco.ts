import { defineNodes } from '../types.js'

export const pcoNodes = defineNodes([
  {
    id: 'PCO-PLANT-PAVILION-EDIT', owners: ['PCO'],
    title: 'Register one shared Plant opening and pavilion edit comparison',
    dependencies: [], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Exceptional owner-directed registration only. No implementation, service selection or physical acceptance.' },
    closeoutEvidence: ['project/pco/plant-pavilion-edit-registration.md']
  },
  {
    id: 'PCO-ROOM-USE', owners: ['PCO'],
    title: 'Register the five owner-directed room-use editing lanes',
    dependencies: [], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed exceptional registry-only bootstrap recorded in PR #1746; no feature, deployment or design acceptance.' },
    closeoutEvidence: ['project/pco/room-use-registration.md']
  },
  {
    id: 'PCO-CI-WAIT', owners: ['PCO'],
    title: 'Reduce measured CI execution time without reducing proof',
    dependencies: ['PCO-OPERATIONS'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed bounded maintenance; requires normal admission and a fresh canonical lease before activation.' },
    closeoutEvidence: ['project/pco/ci-wait-result.md']
  },
  {
    id: 'PCO-CI-SHADOW', owners: ['PCO'],
    title: 'Measure authenticated shadow-only compiler health partition parity',
    dependencies: ['PCO-CI-WAIT'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Explicit PCO assignment after registry-only admission and a fresh normal lease. Compare exact-input shadow evidence against the unchanged ordinary health oracle; no required check, runner policy or gate change.' },
    closeoutEvidence: ['project/pco/ci-shadow-result.md']
  },
  {
    id: 'PCO-CI-VALIDATION-MAINTENANCE', owners: ['PCO', 'CCR', 'PUB'],
    title: 'Check saved engineering bindings and publication patterns before expensive validation',
    dependencies: ['PCO-CI-WAIT', 'PCO-06', 'CCR-MUTATION-AUDIT'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Explicit PCO assignment with CCR and PUB after registry admission and a fresh lease. Limit work to early saved-source and packet checks, workflow assertions and early pattern rejection. Preserve all required jobs, late checks, runner policy, protection and public admission. No paid capacity, test partitioning, source refresh or aggregate wiring.' },
    closeoutEvidence: ['project/pco/ci-validation-maintenance-result.md']
  },
  {
    id: 'PCO-CI-SHADOW-V2', owners: ['PCO'],
    title: 'Qualify source-preserving weighted compiler health shadow partitions',
    dependencies: ['PCO-CI-SHADOW', 'PCO-CI-VALIDATION-MAINTENANCE'], lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Explicit owner-directed PCO assignment after registry-only admission and a fresh normal lease. Qualify isolated shadow-only current RH, STR and core partitions against one unchanged ordinary health oracle and one independently authenticated RH oracle on the same exact source. Preserve every original test, command, required job and protection. No bound source edits, test-body splits, protected promotion, changed runner policy, companion gate change or paid capacity.' },
    closeoutEvidence: ['project/pco/ci-shadow-v2-result.md']
  },
  {
    id: 'PCO-CI-HEALTH-COLD-FANOUT', owners: ['PCO', 'CCR', 'STR', 'PUB'],
    title: 'Qualify separate cold reference-house and remaining health jobs against full repository health',
    dependencies: ['PCO-CI-SHADOW', 'PCO-CI-VALIDATION-MAINTENANCE', 'PCO-CI-LIGHTING-SIX-SIBLINGS'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Explicit owner-directed PCO qualification after registry admission and a fresh normal lease. Compare the complete reference-house suite and every remaining health command in original order on separate fresh VMs against the unchanged same-source ordinary run. Recreate full preparation in each VM. Authenticate provider, source, runtime, effects, raw outcomes, timing and memory. Require all workers to succeed. Preserve the protected health ID, Full repository health name, dependency edges, worker checks and protections. Non-gating only. No promotion, omissions, proof reuse, paid capacity or public or physical admission.' },
    closeoutEvidence: ['project/pco/ci-health-cold-fanout-result.md']
  },
  {
    id: 'PCO-CI-LIGHTING-SIX-SIBLINGS', owners: ['PCO', 'CCR', 'IAS'],
    title: 'Schedule the six first-lighting lining cases in separate native test files',
    dependencies: ['PCO-CI-WAIT', 'PCO-NATIVE-LIGHTING-GEOMETRY'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Explicit owner-directed PCO assignment with CCR and IAS after registry-only admission and a fresh normal lease. Retain the original path and add five siblings. Preserve all six test bodies, assertions, adverse cases and ordinary discovery. Update the IAS consumer list and ordered producer check. Require current cold parity, resource telemetry, all document admissions and owner-reviewed dependent RWT and STR replay evidence. Preserve source bindings, raw inputs, receipt checks and all required validation. No forced concurrency, skips, reuse, production design changes, paid capacity or public or physical admission.' },
    closeoutEvidence: ['project/pco/ci-lighting-six-siblings-result.md']
  },
  {
    id: 'PCO-CI-AFFECTED-PROOF-SHADOW', owners: ['PCO', 'CCR', 'STR'],
    title: 'Qualify authenticated affected-proof shadow reuse for exact independent input closures',
    dependencies: ['PCO-CI-VALIDATION-MAINTENANCE', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Explicit owner-directed PCO assignment with CCR and STR after registry-only admission and a fresh normal lease. Qualify one actual cold-origin and current identity test and one source-owned structural-interface numerical projection in non-gating shadow only, with fresh complete engineering and live control admission. Require independently authenticated exact source, runtime, role command, complete read/effect/coverage closure and raw cold evidence; reject changed-source, stale-attempt, cross-role and PR-versus-Pages substitutions. Preserve the unchanged ordinary oracle, every required job, existing protections and current publication checks. No protected reuse or promotion, test skip, scientific source change, physical admission, changed runner policy or paid capacity.' },
    closeoutEvidence: ['project/pco/ci-affected-proof-shadow-result.md']
  },
  {
    id: 'PCO-CI-LOCAL-DEV-FEEDBACK', owners: ['PCO', 'CCR'],
    title: 'Give developers quick local feedback on changed files and saved engineering bindings',
    dependencies: ['PCO-CI-WAIT', 'PCO-CI-VALIDATION-MAINTENANCE'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed local feedback after registration and a fresh normal lease. Limit work to a local command, typed controls and scoped evidence. Check source and runtime before and after focused tests, bound child cleanup and report incomplete coverage explicitly. Leave every protected job pending. No package, workflow, engineering binding or deployment changes, proof reuse or paid capacity.' },
    closeoutEvidence: ['project/pco/ci-local-dev-feedback-result.md']
  },
  {
    id: 'PCO-CI-REGISTRY-PAGES-SHADOW', owners: ['PCO', 'PUB', 'SWE', 'ADE'],
    title: 'Measure repeated Pages health checks after registry-only merges',
    dependencies: ['PCO-CI-WAIT', 'PCO-CI-VALIDATION-MAINTENANCE'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed diagnostic after registration and a fresh normal lease. Compare full PR health, full postmerge Pages and isolated fresh site and PDF assembly for an exact registry-only merge. Authenticate ordered parents, source, provider, roles, runtime, actual reads, effects and raw outputs. Record omitted tests as unexecuted. Keep full cold validation on every production path. No shadow Pages permissions, deployment, lease replay, proof reuse, promotion, gate change or paid capacity.' },
    closeoutEvidence: ['project/pco/ci-registry-pages-shadow-result.md']
  },
  {
    id: 'PCO-CI-ORDERED-SITE-SEARCH', owners: ['PCO', 'SWE', 'PUB'],
    title: 'Qualify deterministic local search indexing during parallel VitePress rendering',
    dependencies: ['PCO-CI-VALIDATION-MAINTENANCE', 'SWE-PUBLICATION'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed site-only comparison after registry admission and a fresh normal lease. Compare one clean locked original with two isolated ordered builds, preserving parallel rendering. Verify actual date inputs, source, dependencies, runtime, provider, raw index and site bytes, search results and browser evidence. Preserve all protected checks, Pages deployment and PDF gates. No production patch, proof reuse, promotion, public release or paid capacity.' },
    closeoutEvidence: ['project/pco/ordered-site-search-result.md']
  },
  {
    id: 'PCO-CI-SITE-SEARCH-ADOPTION', owners: ['PCO', 'SWE', 'PUB'],
    title: 'Qualify ordered local search through the ordinary site build entry point',
    dependencies: ['PCO-CI-VALIDATION-MAINTENANCE', 'SWE-PUBLICATION'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed successor to #1920 after registry admission and a fresh normal lease. Qualify one docs:build alias and strict runner with parallel rendering, canonical serial tie order, ADE arguments and environment preserved. Reject the control transform outside the private reference. Require fresh locked PR and Pages-equivalent builds, real clocks, provider, raw site, browser and recomputed dependent proofs. Retain full cold fallback, protected checks and PDF gates. No deployment, public release, promotion, proof reuse or paid capacity.' },
    closeoutEvidence: ['project/pco/site-search-adoption-result.md']
  },
  {
    id: 'PCO-CI-FLOOR-SECTION', owners: ['PCO', 'CCR', 'STR'],
    title: 'Qualify bounded child scheduling inside the floor-section proof test',
    dependencies: ['PCO-CI-WAIT', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed CI qualification after registry admission and a fresh normal lease. Limit opt-in concurrency to two proven independent children inside floor-section.test.mjs. Preserve serial default, outer test identity, all 28 fresh invocations, arguments, environment, statuses, native receipts and dispositions. Require source and effect checks, ordered results, descendant teardown and deadline refusals, resource limits, same-host alternating trials and actual STR alias timing. No solver changes, interpreter pooling, proof reuse, gate weakening, paid capacity or physical admission.' },
    closeoutEvidence: ['project/pco/ci-floor-section-result.md']
  },
  {
    id: 'PCO-NATIVE-WET-POST', owners: ['PCO', 'CCR', 'STR', 'PUB'],
    title: 'Qualify exact path preparation for wet-post collision reviews',
    dependencies: ['PCO-CI-WAIT', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed native CI improvement after registry admission and a fresh normal lease. Limit preparation to immutable path data within one collision report. Preserve serial arithmetic, ordered pairs, ties, exceptions, every variant and failure witness. Require measured native parity and timing, canonical verification of all eleven captures, genuine dependent proof regeneration, current source account, all eight saved documents and affected publication provenance. No cross-report cache, hash-only refresh, altered design, gate weakening, paid capacity or physical admission.' },
    closeoutEvidence: ['project/pco/native-wet-post-result.md']
  },
  {
    id: 'PCO-NATIVE-OUTWARD-ARCHES', owners: ['PCO', 'CCR', 'STR'],
    title: 'Qualify opt-in two-worker outward arch cases against serial receipts',
    dependencies: ['PCO-CI-WAIT', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed native CI qualification after registry admission and a fresh normal lease. Limit parallelism to two fresh processes for independent outward and bearing cases. Preserve serial default, traversal, tie order, both raw JSON products and every check. Require alternating native trials, resource and failure controls, actual source-bound dependent proof requalification and independent review. No spatial solver changes, default activation, proof reuse, gate weakening, paid capacity or physical admission.' },
    closeoutEvidence: ['project/pco/native-outward-arches-result.md']
  },
  {
    id: 'PCO-NATIVE-FLOOR-MANIFEST-PAIR', owners: ['PCO', 'CCR', 'STR', 'PUB'],
    title: 'Qualify independent floor model and corner manifest execution for ordinary saved edits',
    dependencies: ['PCO-NATIVE-FLOOR-SCHEDULER', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'planned',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed CI qualification after registration and a fresh normal lease. Limit opt-in overlap to two fresh ordinary floor and manifest processes for a single dry request without a finite comparison. Preserve serial default, process containment, exact later request and case ID checks, existing special paths, independent baseline, CLI edit and undo. Require measured whole-file benefit, raw output and effect parity, genuine source and receipt migration, eight saved documents and affected publication proofs. No reuse, skipped checks, altered design, physical admission or paid capacity.' },
    closeoutEvidence: ['project/pco/native-floor-manifest-pair-result.md']
  },
  {
    id: 'PCO-NATIVE-FLOOR-SCHEDULER', owners: ['PCO', 'CCR', 'STR', 'PUB'],
    title: 'Integrate the measured opt-in native floor scheduler with current source-bound proofs',
    dependencies: ['PCO-CI-WAIT', 'CCR-STRUCTURE-INTEGRATION', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Explicit owner-directed ordinary native-performance successor after registry-only admission and a fresh normal lease. Limit implementation to the reviewed two-worker opt-in, serial default, process-tree containment, eight saved-document and dependent HAD/IAS/RWT/STR proof migrations, and two exact Print provenance-lock corrections. Preserve authored designs, stages, physics, every required check and protection; no default enablement, shadow promotion, physical admission or paid capacity.' },
    closeoutEvidence: ['project/pco/native-floor-scheduler-result.md']
  },
  {
    id: 'PCO-NATIVE-LIGHTING-GEOMETRY', owners: ['PCO', 'CCR', 'IAS', 'PUB'],
    title: 'Qualify source-preserving reuse of exact cable-path broad-phase geometry',
    dependencies: ['PCO-CI-WAIT', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Explicit owner-directed ordinary performance packet after registry-only admission and a fresh normal lease. Restrict to invocation-local exact repeated cable-path block assembly, preserving original traversal, distance, adverse and cold independent routes; require actual current target A/B, raw parity, all eight saved-document and dependent source/proof migrations, and exact affected Print provenance locks. No geometry or stage adoption, global cache, test or protection weakening, physical admission, shadow promotion or paid capacity.' },
    closeoutEvidence: ['project/pco/native-lighting-geometry-result.md']
  },
  {
    id: 'PCO-NATIVE-INLET-STORE-DRAIN', owners: ['PCO', 'HAD', 'CCR', 'STR', 'RWT', 'IAS', 'PUB'],
    title: 'Qualify exact scalar moving-segment evaluation for inlet store-drain removal',
    dependencies: ['PCO-CI-WAIT', 'CCR-MUTATION-AUDIT'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed qualification after registry admission and a fresh normal lease. Limit arithmetic changes to removing intermediate allocations in the store-drain moving-segment loop. Preserve every sample, operation, order, witness and refusal. Recompute six source receipts, HAD predecessors, eight saved documents and affected HAD, RWT, STR, IAS and publication proofs. Measure intact-file parity and timing. No shared point-distance shortcut, cache, gate change, physical admission or paid capacity.' },
    closeoutEvidence: ['project/pco/native-inlet-store-drain-result.md']
  },
  {
    id: 'PCO-NATIVE-HAD-FRONT-SEARCH', owners: ['PCO', 'HAD', 'CCR', 'STR', 'RWT', 'IAS', 'PUB'],
    title: 'Qualify exact obstacle separation in the selected HAD service route search',
    dependencies: ['PCO-CI-WAIT', 'CCR-MUTATION-AUDIT', 'HAD-SERVICES-ADOPTION'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed qualification after registry admission and a fresh normal lease. Limit changes to a conservative axis separation screen for distant obstacles only in open-north-loggia frontSearch links. Preserve serial execution, route and tie order, exact controlling witnesses, failures, deadlines and flags. Require all 20 paths and seven outputs unchanged, adverse controls and measured service authentication. Recompute selected-water bindings, eight saved documents and affected HAD, RWT, STR, IAS and publication proofs. No design change, proof reuse, gate relaxation, physical admission or paid capacity.' },
    closeoutEvidence: ['project/pco/native-had-front-search-result.md']
  },
  {
    id: 'PCO-RELEASE-SURFACES', owners: ['PCO'],
    title: 'Register the two bounded ordinary release-surface packets',
    dependencies: [], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Exceptional registry-only bootstrap; no feature authorisation, deployment or design acceptance.' },
    closeoutEvidence: ['project/pco/release-surfaces-registration.md']
  },
  {
    id: 'PCO-PRINCIPAL-FOUL-HOST', owners: ['PCO'],
    title: 'Register the owner-directed principal shower waste-host comparison',
    dependencies: ['PCO-PRESITE-EDITION'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed exceptional registry-only bootstrap; no accepted design, check or gate changes.' },
    closeoutEvidence: ['project/pco/principal-foul-host-registration.md']
  },
  {
    id: 'PCO-STAIR-ROUTE', owners: ['PCO'],
    title: 'Register the owner-directed source-bound stair route successor',
    dependencies: ['PCO-PRESITE-EDITION'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Exceptional registry-only bootstrap directed by the owner; recorded in #1673.' },
    closeoutEvidence: ['project/pco/stair-route-registration.md']
  },
  {
    id: 'PCO-PRESITE-EDITION', owners: ['PCO'],
    title: 'Register a bounded pre-site edition finish track',
    dependencies: ['PCO-CURRENT-GALLERY', 'PCO-REVIEW-POLICY'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed registry-only bootstrap recorded in #1665.' },
    closeoutEvidence: ['project/pco/pre-site-edition-registration.md']
  },
  {
    id: 'PCO-CURRENT-GALLERY', owners: ['PCO'],
    title: 'Register the current compiler cutover for the public drawing gallery',
    dependencies: ['PCO-EXECUTABLE-DESIGN'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed registry-only bootstrap recorded in #1570.' },
    closeoutEvidence: ['project/ccr/current-house-integration-programme.md'],
  },
  {
    id: 'PCO-LOCAL-OPENING', owners: ['PCO'],
    title: 'Register the source-bound local opening comparison for owner review',
    dependencies: ['PCO-WORKABLE-INTERIORS'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed exceptional registration recorded in #1531.' },
    closeoutEvidence: ['project/oas/study-subframe-comparison.md'],
  },
  {
    id: 'PCO-WORKABLE-INTERIORS', owners: ['PCO'],
    title: 'Register workable interior design and personal owner approval gates',
    dependencies: ['PCO-REVIEW-POLICY'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed registry-only bootstrap recorded in #1516.' },
    closeoutEvidence: ['project/ias/workable-interior-design-plan.md'],
  },
  {
    id: 'PCO-INDEPENDENT-STUDIES', owners: ['PCO'],
    title: 'Separate bounded bay and internal-water studies from final house integration',
    dependencies: ['PCO-REVIEW-POLICY'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed independent-study split on 10 November 2026; exceptional registration bootstrap recorded in #1474.' },
    closeoutEvidence: ['project/pco/independent-studies-result.md']
  },
  {
    id: 'PCO-GIT-DEADLINE', owners: ['PCO'],
    title: 'Bound configurable Git command deadlines across canonical lease operations',
    dependencies: ['PCO-SNAPSHOT'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed throughput repair (#1241); exceptional lease bootstrap recorded in #953 before registration.' },
    closeoutEvidence: ['project/pco/git-deadline-result.md']
  },
  {
    id: 'PCO-REVIEW-POLICY', owners: ['PCO'],
    title: 'Separate internal development from external assurance and remove unnecessary review waits',
    dependencies: ['PCO-HOUSE-PLAN'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed review-gate audit and development-policy change on 31 October 2026.' },
    closeoutEvidence: ['project/pco/review-gate-audit.md']
  },
  {
    id: 'PCO-MODES', owners: ['PCO'],
    title: 'Close regular-chat PR association and confirm shared worker topologies',
    dependencies: ['PCO-GATEWAY'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed MVB release fix and cross-topology regression (#1091).' },
    closeoutEvidence: ['project/pco/mvb-barbell-modes-result.md']
  },
  {
    id: 'PCO-GATEWAY', owners: ['PCO'],
    title: 'Expose canonical self-service leases to connector-only chats through a minimal issue gateway',
    dependencies: ['PCO-CRASH'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed, security-sensitive privileged workflow change (#1088).' },
    closeoutEvidence: ['project/pco/mvb-issue-gateway-result.md']
  },
  {
    id: 'PCO-CRASH', owners: ['PCO'],
    title: 'Recover interrupted swarms and support connector-constrained chat execution',
    dependencies: ['PCO-COMMS'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed crash-recovery and cross-runtime MVB uplift (issue #1083).' },
    closeoutEvidence: ['project/pco/mvb-crash-recovery-result.md']
  },
  {
    id: 'PCO-COMMS', owners: ['PCO'],
    title: 'Introduce readable MVB communication discipline and scoped preflight observations',
    dependencies: ['PCO-MVB-REVIEW'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed red team, implementation and MVB 1.1 communications release.' },
    closeoutEvidence: ['project/control/communications.md', 'project/pco/mvb-communications-result.md']
  },
  {
    id: 'PCO-MVB-REVIEW', owners: ['PCO'],
    title: 'Assess external orchestration systems and version the MVB operating contract',
    dependencies: ['PCO-MANUAL'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed build-versus-adopt review and first explicit MVB version baseline.' },
    closeoutEvidence: ['project/pco/mvb-platform-review.md', 'project/control/releases.md']
  },
  {
    id: 'PCO-MANUAL', owners: ['PCO'],
    title: 'Document the integrated project execution system for outsiders and maintainers',
    dependencies: ['PCO-SNAPSHOT'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed cohesive documentation and discoverability review.' },
    closeoutEvidence: ['project/pco/execution-manual-result.md']
  },
  {
    id: 'PCO-SNAPSHOT', owners: ['PCO'],
    title: 'Keep claim and briefing snapshots correct during main updates',
    dependencies: ['PCO-OPERATIONS'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed operations verification exposed shared FETCH_HEAD interference.' },
    closeoutEvidence: ['project/pco/claim-snapshot-result.md']
  },
  {
    id: 'PCO-OPERATIONS', owners: ['PCO'],
    title: 'Integrate agent briefing, scoped proof CI and safe post-merge reconciliation',
    dependencies: ['PCO-RESILIENCE'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed coordination-system upgrade on 29 October 2026.' },
    closeoutEvidence: ['project/pco/operations-result.md']
  },
  {
    id: 'PCO-RESILIENCE', owners: ['PCO'],
    title: 'Bound failure recovery and expose lease freshness and handoff evidence',
    dependencies: ['PCO-SWARM'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed resilience hardening on 29 October 2026.' },
    closeoutEvidence: ['project/pco/lease-resilience-result.md']
  },
  {
    id: 'PCO-HOUSE-PLAN', owners: ['PCO'],
    title: 'Record owner-house objective and delivery execution plan',
    dependencies: ['PCO-DISPATCH'], lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed project planning; register before acquiring its normal lease.' },
    closeoutEvidence: ['project/pco/pco-house-plan-result.md']
  },
  {
    id: 'PCO-REFURB-PLAN',
    owners: ['PCO'],
    title: 'Record owner-directed refurbishment scope and swarmable handoffs',
    dependencies: ['PCO-DISPATCH'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed coordination packet; bootstrap before acquiring its ACO lease.' },
    closeoutEvidence: ['project/pco/pco-refurbishment-plan-result.md']
  },
  {
    id: 'PCO-00',
    owners: ['PCO'],
    title: 'Control-plane inventory and authority map',
    dependencies: [],
    lifecycle: 'complete',
    closeoutEvidence: ['project/pco/pco-00-control-plane-inventory.md']
  },
  {
    id: 'PCO-01',
    owners: ['PCO'],
    title: 'Schema and concurrency-safe storage',
    dependencies: ['PCO-00'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'project/control/workstreams.ts',
      'project/control/types.ts',
      'project/control/nodes/pco.ts'
    ]
  },
  {
    id: 'PCO-02',
    owners: ['PCO'],
    title: 'Derivation engine',
    dependencies: ['PCO-01'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'project/control/derive.ts',
      'project/control/validate.ts',
      'project/control/control.test.ts',
      'scripts/project-control.ts'
    ]
  },
  {
    id: 'PCO-03',
    owners: ['PCO'],
    title: 'Live-frontier migration',
    dependencies: ['PCO-02'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'project/control/nodes/architecture.ts',
      'project/control/nodes/publication.ts',
      'project/control/nodes/index.ts'
    ]
  },
  {
    id: 'PCO-04',
    owners: ['PCO'],
    title: 'Status and naming projections',
    dependencies: ['PCO-03'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'project/control/render.ts',
      'scripts/update-status.ts',
      '.github/workflows/project-control-projections.yml'
    ]
  },
  {
    id: 'PCO-05',
    owners: ['PCO'],
    title: 'Maturity separation and stale-evidence guard',
    dependencies: ['PCO-04'],
    lifecycle: 'complete',
    closeoutEvidence: ['project/maturity-freshness.ts', 'project/control/render.ts']
  },
  {
    id: 'PCO-06',
    owners: ['PCO'],
    title: 'Repository, CI and agent guardrails',
    dependencies: ['PCO-04', 'PCO-05'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'scripts/validate-project-control.ts',
      '.github/workflows/validate-pr.yml',
      'project/control/control.test.ts',
      'project/control/README.md'
    ]
  },
  {
    id: 'PCO-07',
    owners: ['PCO'],
    title: 'Wider migration and overlap removal',
    dependencies: ['PCO-06'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'project/control/nodes/evidence.ts',
      'project/control/nodes/index.ts',
      'project/programme-controls.ts'
    ]
  },
  {
    id: 'PCO-08',
    owners: ['PCO'],
    title: 'Adversarial closeout',
    dependencies: ['PCO-07'],
    lifecycle: 'complete',
    closeoutEvidence: ['project/pco/pco-08-adversarial-closeout.md']
  },
  {
    id: 'PCO-VIS',
    owners: ['PCO'],
    title: 'Generated structural and live Mermaid control graphs',
    dependencies: ['PCO-08'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'project/control/mermaid.ts',
      'project/control/mermaid.test.ts',
      'scripts/project-control-graph.ts',
      'scripts/update-status.ts',
      '.github/workflows/project-control-projections.yml',
      'project/control/README.md'
    ]
  },
  {
    id: 'PCO-DISPATCH',
    owners: ['PCO'],
    title: 'Self-service agent dispatcher and race-safe claim-next policy',
    dependencies: ['PCO-VIS'],
    lifecycle: 'complete',
    closeoutEvidence: [
      'project/pco/pco-dispatcher-design.md',
      'project/pco/pco-dispatcher-closeout.md',
      'project/control/types.ts',
      'project/control/validate.ts',
      'project/control/dispatch.ts',
      'project/control/dispatch.test.ts',
      'scripts/project-claims.ts',
      'project/control/README.md',
      'AGENTS.md'
    ]
  },
  {
    id: 'PCO-APPLICABILITY',
    owners: ['PCO'],
    title: 'Bind maturity applicability to assessed design sources',
    dependencies: ['PCO-DISPATCH', 'HRS-BASELINE'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'self-service' },
    closeoutEvidence: ['project/pco/pco-applicability-result.md']
  },
  {
    id: 'PCO-SWARM',
    owners: ['PCO'],
    title: 'Swarm continuation, startup transport and evidence-based run reporting',
    dependencies: ['PCO-DISPATCH'],
    lifecycle: 'complete',
    agentDispatch: { mode: 'manual', reason: 'Owner-directed operating-contract and runtime integration change; explicitly assigned on 29 October 2026.' },
    closeoutEvidence: ['project/pco/swarm-operations-result.md', 'project/control/swarm-runbook.md', 'project/control/run-report.ts', 'project/control/git-connector-claim-store.ts']
  }

])
