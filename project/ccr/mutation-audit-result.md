# Compiler mutation audit

Owner-directed bounded audit, 6 December 2026; scope and exceptional new-node reservation recorded in [#1672](https://github.com/adamnoden/architecture/issues/1672). Baseline `origin/main`: `fd28d0c56b6627352e990ebddee0397fd8c913f3`. GitHub had no open PRs; fresh ACO reported no claimed nodes at acquisition. Three independent read-only lanes established impacts, hosted-opening replay, and save/reload/revert; the coordinator alone wrote the shared fixes. Model overrides, paid credits and overages were not enabled. Read-only reviewers did not author either fix.

## Findings and owning changes

1. **A reply could belong to another document.** `revision-analysis.ts` previously checked session, revision, request and method labels only. Reloading an edited document under reused caller labels made an old model's completed result appear current. Tickets now carry exact document JSON; dispatch and result acceptance check it against current input. Work captures its document and ticket before yielding. This mirrors the existing engineering-ticket boundary and remains browser-portable. Legacy tickets without a document binding refuse. Exact JSON equality deliberately errs toward refusal on harmless representation differences; it is not semantic equivalence or result authentication.
2. **Native compile omitted an existing geometric error.** `inspectDraftGeometry` detected a floor reservation consuming the storey, while ordinary compile emitted only a scope warning. The same arithmetic now lives in `current-design/nominal-geometry.ts`, consumed by both compiler and editor inspection. Ordinary compile exposes `nominalGeometry.nominalClearHeightMm` and the precise error. This is reservation arithmetic, not an installed ceiling, stair-headroom or structural check. The source ID/plan digest binds native outputs; editor diagnostics retain their session/revision.

Neither repair changes the accepted plan, host positions, stair, panel, water, assembly selection or drawing source. The source-coverage account and saved working-house comparison refresh **only implementation/applicability bindings**. Its `design`, `stages` and authored-default identities remain exact. Regeneration of the two dependent first-lighting comparison receipts changes only `source.savedDocumentDigest`; independent review confirms all 14,677 numerical leaves, geometry, controls, statuses, acceptance statements, method hashes and four SVGs are exact. This is an input metadata reconciliation, not renewal of a physical trial or adoption of a design. Previously saved documents/results remain stale and require explicit review/compile.

## Declared impacts and observed replays

Expected impacts were written before changed outputs were inspected. The independent reference-house opening lane used upper bedroom window `FIRST/south-window-3`, away from the Study and design fronts. The durable regression also uses the existing non-square free-partition specimen so the rule is not house-coordinate-specific.

| Edit | Recomputed | Unchanged control | Withheld/refused |
| --- | --- | --- | --- |
| Upper window centre 8100 → 8200 mm | Aperture interval [7600,8600] → [7700,8700]; two glazing lines and one wall region | All 191 primitive IDs; other 188 primitives; whole ground scene; width 1000; level 3450; assembly depth 417.5; rooms/partitions | Candidate has no accepted discipline bindings; aperture height and room adjacency are not supplied |
| Same window centre 11500 | No accepted change | Original state reference, revision/history and all compiled outputs exact | `geometry-invalid`: crosses host end |
| Non-square specimen door centre 1800 → 1900 | Interval [1387.5,2212.5] → [1487.5,2312.5]; ground aperture/swing | Width 825; door/host/cutout IDs; first scene; other geometry | Declared position evidence stale; technical stages unavailable |
| Specimen door centre 2587.5 | No accepted change | Exact original state and output | `geometry-invalid` at host end |
| Floor reservation 350 / 450 / 3450 / 3500 mm in 3450 mm storey | Clearance 3100 / 3000 / 0 / −50; error at zero and negative | Both horizontal plans, all storey geometry, datum and IDs | Candidate discipline outputs unavailable; stair correspondence null; no invented section result |
| Room rename / use / clear ceiling / storey datum operations | No accepted transaction | Original document, history and outputs exact | `unsupported-operation`; room-use/clear-ceiling fields also fail snapshot schema |
| Direct candidate label change | Document source identity changes | Plan geometry, under explicit warning that labels are withheld | No use inference or engineering applicability |
| Save / cold load / inverse | New-process ordinary CLI equals clean compile; inverse restores exact authored document and compile | Stable object identity and unaffected storey | Old revisions/sessions refuse; source-content collision now refuses even with all labels reused |

A free-standing host translation also moves its door correctly. Global-position consumers must declare host `from`/`to` dependencies; local opening centre alone is not that dependency. No active consumer misuse was found. Admission clones caller JSON, so mutating the original input after preparing a compiler does not change its captured geometry or identity. No fix was warranted for either case.

## Reproduce through existing entry points

```sh
npm ci
node --import tsx scripts/compile-current-design.ts --read-georgian-source > accepted.json
node --import tsx scripts/compile-current-design.ts --bundle accepted.json > accepted-bundle.json
node --import tsx --test compiler/reference-house/current-design-mutation-audit.test.ts
node --import tsx --test compiler/reference-house/current-design-edit.test.ts
npm run typecheck
npm run check
```

The new regression is in the existing `test:rh-c1` glob and canonical health suite. It tests the actual compiler and native CLI rather than a parallel calculation. It contains the expected-impact ledger, existing/plausible/adverse cases, stable IDs/quantities, atomic refusal, unsupported semantics, cold-process replay, exact inverse and stale-result negative controls.

Independent evidence: the original revision-identity assertions fail on baseline and pass with the proposed module. The floor reviewer runs the default CLI and `--bundle` on all four cases: baseline lacks the field/errors (8 failures), repaired source passes all 8. Both opening source variants and ordinary refusal controls are preserved in the chat evidence archive, alongside accepted input, baseline output, manifests, diagnostics and commands. The final attachment records exact candidate and review commit SHAs; this source record does not manufacture a self-referential commit identity.

Focused regression, existing edit and draft checks: 17 passed. TypeScript passed before integration. Full health and exact-head CI must still be checked before merge. The first PR run correctly refused a missed source-account watch on the refreshed saved comparison; the single dependent watch was reconciled, without changing authored inputs. An earlier broad local run overlapped the second source edit and intentionally tripped stale bindings; it was stopped and is not claimed as validation. Local launcher/runtime failures are retained in the evidence, not counted as passing checks.

## Authority and remaining gaps

The accepted native bundle remains nominal plan geometry plus **separately bound** occupied-service/water comparisons, with `STAIR_PLAN_SOURCE_SPLIT`; it is not a joined model. Forked candidates compile nominal plans and withdraw those technical bindings. Section sill/head, actual doorsets, aperture-room adjacency, room-use, clear-ceiling operations and technical consequences of arbitrary plan edits remain outside this admitted boundary. No physical trial, anchor, real outfall, statutory approval or aesthetic judgement is renewed.

`CCR-MUTATION-AUDIT` was reserved through the canonical CAS store before source edits. Because existing edit/change packets were complete, its owner-directed bootstrap definition is committed here rather than reopening another worker's scope. Publication requires fresh lease/head/base preflight and exact-head health. Cleanup and final merged/candidate state are reported in the PR/chat; no edition PDF is rebuilt or released by this audit.

## Directed integration recovery — 6 December 2026

The original PR #1679 head `80bfead2600da31ffbb1eb8053d12304699dc265`
passed its substantive hosted native/publication/editor checks, but later full
health and preflight correctly refused released generation1 ownership. The
owner's continuation reopens unfinished integration under the same canonical
node, with normal `acquireClaimFromStore` and exact connector CAS/readback.
Generation2 uses a new recovery branch; the predecessor branch is preserved.
Current-main harness integration passes all nine mutation/composition tests.
The imported saved document and computed lighting receipts are byte-identical
to the predecessor. No authored design, stage or physical evidence was changed
by recovery. Fresh exact-head CI and publication preflight remain required.

At the next necessary accepted-main reconciliation, the commander reviewed
this actual recovery evidence and the typed node. The prospective lifecycle
is corrected from `complete` to `started`: this explicitly reopened integration
has not landed, and dependent digital-witness reconciliation plus joined
health/publication gates remain unfinished. The bounded audit evidence, node
identity, dependencies and dispatch policy are retained. Any renewal uses the
unmodified canonical operation against this actual tracked graph; no caller
removes or substitutes a complete node.
