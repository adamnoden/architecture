# A dry reading room in the Study

The owner can review a different use for `GROUND/G-STUDY` and keep that choice locally. The design question is whether the Study could become a dry reading room **without changing its plan**. The edit establishes the proposed use and identifies what needs reassessment. It cannot establish that the reading room works.

The starting main was `bed78169f6e509ba472f02a313d95fafaf35047e`. The 10 December local comparison was described in prior context. Searches of repository history, available workspace files and project context did not recover its executable artefact. This candidate reconstructs the comparison from the owning methods. It claims no replay of those earlier bytes.

## What changes

[The intent](../../compiler/reference-house/room-use/intent.ts) admits exactly `schema`, `roomId`, `sourceRevision` and `use`. The schema is `current-room-use/1`. The only choices are `study` and `dry-reading-room`. The schedule carries the typed use, from which the plan and table take their label. A proposal leaves the accepted source and kept draft untouched.

| Witness | Study | Dry reading room |
| --- | --- | --- |
| Selected room | `GROUND/G-STUDY`, Study | Same ID, Reading room |
| Nominal reservation | Two rectangles, 10.69 m² | Same two rectangles |
| Neighbour | `GROUND/G-CLOAK`, Cloak, 2.03 m² | Same ID, label and box, no overlap |
| Geometry and equipment | Existing walls, openings, doors, ceiling and service positions | No edit to any of these |
| Technical findings | Four Study comparisons | Four withdrawals, no carried result |

The areas are rectangle unions of nominal reservations. They do not measure usable floor or clearance. There is no new furniture placement, wet conversion, electrical layout or lighting calculation for reading.

## Source and applicability

[The build adapter](../../compiler/reference-house/room-use/comparison.ts) requires the exact `RH-LAYOUT-REVISION-02` [Georgian plan](../../compiler/reference-house/georgian/layout-revision.ts). It checks the complete accepted snapshot, including the source behind the two room reservations. The plan locates the edit. The occupied HAD and IAS studies provide separately scoped comparisons. For example, `GROUND/south-window-0` is centred at X1800 mm in the nominal plan and X2100 mm in the [occupied development](model-integration-result.md). Those coordinates remain separate.

The compiler admits [the saved engineering comparison](../ccr/studies/working-house-comparison.json) through `readEngineeringDocumentIdentity` and checks its plan against the requested plan. The source revision fingerprints the method, both reservations, plan, engineering document, source bindings and native comparison data. A change to a bound input can therefore invalidate an older draft even if the room ID survives. This intentionally conservative boundary requires a fresh comparison on the changed sources.

| Native input | Study comparison | Why applicability is withdrawn |
| --- | --- | --- |
| Saved `distributedFloor` and `studyRoomKit` | 99 moving wall faces, with the Study desk, chair and emitter | A reading layout needs its own fit and removal sequence. |
| Saved `studyLighting` on that kit | Four desk-based arrangements, no measured light levels | Reading positions and task lighting are unresolved. |
| `readStudyLightingLiningCase()` on that lighting and kit | The reference straight entry fails 11 of 81 phases. The alternative remains unadopted. | Cable access depends on the next chosen layout. |
| `occupiedServices()` | `HAD-SERVICES-02` includes emitter `study-W`. Stair correspondence already fails. | The Study schedule cannot establish heat, air or electrical provision for reading. |

The lining case is an explicit native reference outside the saved stages. A saved lining choice would require reconciliation. [The applicability method](../../compiler/reference-house/room-use/evidence.ts) runs on the compiled basis in the browser and headless client. Each affected row loses its comparison digest and carries a `STUDY_USE_EVIDENCE_WITHDRAWN` warning linked to the room, field and output. Returning to Study restores comparison status only. The static browser does not run the heavy engineering solvers or change an accepted design.

## Local review and recovery

Open `room-use.html` in Chrome. Select the Study from the plan or **Find Study**, choose **Dry reading room**, then **Review room use**. **Undo change** discards the proposal. **Keep in browser draft** requires a current review, a Web Lock and the same saved checkpoint. To reverse a kept change, review and keep Study again.

[The portable draft](browser-editor/room-use-draft.ts) contains only the intent. Import proposes a choice for review. The browser checkpoint adds its own schema and unique ID so an old tab cannot silently save over a newer write, even after a return to the same use. Restore and import recompute the schedule and evidence. A wrong room, stale revision, unsupported use, extra geometry or forged result is rejected. Recovery cannot migrate a changed source or repair corrupt bytes automatically.

## Reproduction and scope

Use the locked Node dependencies and the existing numerical requirements. Run from the repository root with Google Chrome and Python Playwright 1.62.0 installed.

```sh
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1
export NODE_OPTIONS='--max-old-space-size=384 --max-semi-space-size=8'
node --import tsx --test compiler/reference-house/room-use-intent.test.ts project/ade/room-use-draft.test.ts
node --import tsx --test compiler/reference-house/current-design-room-use-evidence.test.ts
out=$(mktemp -d)
node node_modules/vite/bin/vite.js build --config project/ade/browser-editor/vite.room-use.config.ts --outDir "$out/dist"
python project/ade/room-use-workflow-test.py --dist "$out/dist" --evidence "$out/evidence"
```

The adverse native case shortens a Study rectangle by 10 mm while retaining its source ID. The adapter must reject it. The browser proof compares the before and proposed receipts with a fresh native run and checks drawing primitives, the unchanged Cloak, recovery, import rejection and an interrupted Keep. The scope is a separate static Chrome candidate. There is no public deployment. The Family Bath app and its pre-existing proof jobs are unchanged.

## Local verification

The tested source revision was `54a825e82aff05d07201fef31802d2382f0b66a8af0bab78e22e0d641b07cd56`. All three native comparisons, eight intent and draft tests, four compiler discovery checks, one inventory check and 25 focused project control checks passed. The existing [browser editor proof workflow](../../.github/workflows/ade-browser-editor-proof.yml) adds the Study room-use Chrome job unchanged from the standalone proof and retains all previous jobs. A separate review found that the expanded workflow triggers cover all 912 identified source binding and input paths.

An independent internal run in Google Chrome for Testing 151.0.7922.34 passed 18 checks. A supplemental check on the same assets brought the total to 19 by showing that a malformed import superseding a queued Keep prevented that write. Rejected Restore also preserved the exact corrupt checkpoint bytes. The four rebuilt Family Bath assets matched the existing release byte for byte. The narrow viewport run measures responsive layout in Chrome only.

## Review handoff

The [registration record](../pco/room-use-registration.md) explains the exceptional bootstrap. The [11 December adjustment](https://github.com/adamnoden/architecture/pull/1746#issuecomment-7637508457) supersedes the initial plan to wait for registration on main. The five directed writers acquire separate leases on the exact additive graph at `e265a562a` before writing their own feature paths. While claimed IDs are absent from main, automatic dispatch fails closed. Registration on main or release of all absent-node claims removes that temporary obstruction. The draft does not change dispatcher policy.

Hosted checks on the reviewed head remain pending at handoff. The draft PR records the exact candidate and subsequent check results. No merge or release is implied.
