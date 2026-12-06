# Eight-front compatibility checkpoint

Owner-directed integration enquiry, 6 December 2026. Baseline main is
`fd28d0c56b6627352e990ebddee0397fd8c913f3`. This record owns the observed joins and
their verification, not another task graph. Canonical nodes, leases and each
discipline's source retain their authority. No house choice, public edition or
reading PDF is changed.

## Runnable verification

From the repository root after installing the locked dependencies:

```sh
node --import tsx --test compiler/reference-house/current-design-composition.test.ts
node --import tsx --test project/had/studies/presite-reference/folio.test.mjs
node --import tsx --test compiler/reference-house/current-design-pre-site-handoff.test.ts
```

The new test is automatically included by `npm run test:rh-c1` and canonical
`npm run check`; no alternative compiler, package command or production method
was added. It uses `applyDesignEdit`, `compileCurrentDesignBundle`, the actual
CLI `--bundle` path and `inspectHostedOpening`.

## Source boundary

The accepted nominal source is `RH-LAYOUT-REVISION-02`, plan digest
`073ac3949a842baee9f81c2b0118df3a1872429013d800d9318477931c24488e`.
The occupied comparison is `HAD-SERVICES-02`, binding digest
`8a0cf41e059ebec1c7869ee94cdd7436c6163bb4a732a808153f9e026ef0481b`.
The native handoff retains `STAIR_PLAN_SOURCE_SPLIT`: the occupied stair starts
600 mm north of the nominal stair. These are separate source authorities.

The folio's seventeen occupied input receipts and separately labelled SW200
Study case do not turn it into a unified technical house. Its controlling
source map is `project/had/studies/presite-reference/source-map.json`.
Existing source pins include layout-revision.ts blob
`af955c7da2e2469fd24598f98db6fc942a119ed3`, section-source.ts blob
`1617867dc3441206c116ddf877dcfd5ba89fb5a4`, and occupied current-house.mjs blob
`58bf1a6248af8268de70d838cce23f249ce30b91`.

## Four ordinary compile runs and adverse replay

The harness starts an explicitly synthetic, unselected candidate named
`SPECIMEN-EIGHT-FRONT-COMPOSITION` from the nominal source. A resizes
`GROUND/south-window-1` by +100 mm; B moves `FIRST/south-window-0` by +100 mm.
These are different stable objects on different floors, outside the occupied
Study's `GROUND/south-window-0` aperture. They test admitted operations, not the
pending window-replacement or Study mechanisms.

| Run | Candidate plan digest | Changed output | Unchanged / withheld |
| --- | --- | --- | --- |
| Baseline | `53627322b87c96ce14a5df9d23628ca801095dc614c863e508fc8258c0bd3494` | Explicit candidate identity | No accepted discipline bindings |
| A | `0c90b981b2e4d73402740d2f91ce9990ee5fe801a662bb4f7123154360495f3d` | Ground plan and inspected aperture width | First plan unchanged |
| B | `fe8cd8546dd8b8ef3d33c333ce4c025fe2b665adea35c911983bfe7d1fc4ee53` | First plan and inspected aperture interval | Ground plan unchanged |
| A+B | `fbd17e3303cc1d1416709dd38fcd64ffe0e1c556caa09593aec80ec226a5eec7` | Ground equals A; First equals B | Both application orders and sequential edits agree |
| Adverse | No new accepted result | A plus B moved beyond the envelope is atomically rejected as `geometry-invalid` | Exact baseline state and compiled output retained |

Every run emits its source and plan fingerprints in the ordinary test output.
Candidate diagnostics remain `CANDIDATE_INTERPRETATION_LIMITS`; occupied
services and selected water results are unavailable with
`DOMAIN_REQUIRES_ACCEPTED_SOURCE`. Opening sill/head extent is unresolved.
There is no candidate section computation to compare, and no invented one.
The accepted occupied drawing result expressly withholds nominal applicability;
requesting it on the candidate is refused. Reusing accepted source identity on
edited candidate geometry is also refused. Accepted-source output remains
unchanged after every replay.

Thus the previously accepted discipline evidence is **not transferred** to
these candidates. The existing/plausible/adverse replays establish composition
and refusal at the admitted plan boundary, not section or engineering adequacy.

## Intake and landing decisions

This is a timestamped evidence matrix, not live worker status. A claim proves
reservation; a local changing tree proves content exists; neither proves a
worker remains executing. Three scouts/harness workers were dispatched in this
session. No execution beyond this session is claimed.

| Lane / canonical discussion | Observed input and output identity | Join / decision / next action |
| --- | --- | --- |
| Drawing, #1677 | Local proof-only commit `ca757df2d770fdc09ad44d0258796e25fad45508`; five files under `publication/specimens/drawing-offensive/proof/`, no house geometry in that committed delta | **LAND INDEPENDENTLY** is available for the bounded proof tools after owning registration, exact-head CI and preflight; actual plan/detail exemplars remain **HOLD** until committed source/output receipts and section identity. Never join private folio illustrations to public output. |
| Stair, #1673 / PR #1675 | Registration head `5008b7d15fa67e904aea79bad1ae6509e9c09ff0`; PCO-STAIR-ROUTE generation 1 | **LAND INDEPENDENTLY** for registration only after exact-head CI/preflight. Then owner acquires HAD-STAIR-ROUTE normally. Feature remains **HOLD** pending current/plausible/failing route checks; redraw any exemplar affected by an admitted source change. |
| Study, #1555 | Uncommitted SW200 south-face trial; panel `GROUND/G-STUDY/room-kit/wall/south/4/0/0`; kit schedule baseline blob `68578bf7df8caf1e2805439529997ecadf3550ec` | **REBASE AND REPROVE** with plant source bindings; keep trial a labelled comparison until selected. Freeze full part/release schedule and current/plausible/failing checks. |
| Drainage, #1674 | Proposed RWT-FAILURE-REPLAY; selected-water method blob `de40b284d0891a17180401c51581107a3e6b54db`; east-ground receiving boundary | **HOLD** frozen candidate and receiving-state replays. Serialize shared compile.ts integration; compare actual outlet/collector/dock operating states with plant. Separate rectangles do not establish flood independence. |
| Compiler, #1672 | CCR-MUTATION-AUDIT generation 1; frozen local commit `b80a3e7b74880a4a508e66f69e2a6db16193f355`, analysis/edit/nominal-geometry changes | **REBASE AND REPROVE**: content-collision fix independently passes, but the composed suite refuses a stale working-house comparison binding. No production patch copied here. |
| Plant, #1477 | HAD-INLET-RESOLUTION generation 81; uncommitted plant-exchange case on occupied source; existing plant-release-route.mjs blob `b84fcfafc0456eee29593bdf0b5c8076a0878368` | **REBASE AND REPROVE** source bindings with Study; **HOLD** physical receiving/carry-route join pending actual geometry and operating-state receipts. Existing diameter830 east release is a reservation, not handling proof. |
| Window, #1676 / draft PR #1678 | Draft head `a9d09fa4b1659a8126aff83ee8a66a6d978a8440`; OAS-WINDOW-REPLACEMENT generation 1; occupied outer-north/north-window-0 at X2100 | **HOLD** compiler and three CLI replays: draft presently contains registration/result only. This bay differs from Study south-window-0, so a shared return conflict is not demonstrated. Preserve conditional occupied/nominal applicability. |
| Editor, #1008 | Existing nominal candidate editor and separate saved engineering editor; SPECIMEN-FREE-PARTITION is deliberately synthetic | **KEEP AS COMPARISON**. New workflow requires exact source label, content-bound response admission and browser proof on its submitted head. A synthetic demonstration cannot acquire occupied-house engineering evidence. |

These are proposed landing decisions, not records that anyone else's branch was
merged. At initial intake no PR was open. PR #1675 subsequently began five
exact-head CI jobs; PR #1678 was draft with validation pending. The pinned main's
two successful projection/report jobs alone were not full repository-health CI.
Canonical briefing at 11:09:18Z reported automatic dispatch unsafe with six
invalid live claims during registration bootstraps. No new packet was acquired
and no dispatcher bypass was attempted here. This narrow new regression and
evidence record use `Work: none`; no canonical node source is modified.

## Independently reproduced failures

### Text-clean Study and plant snapshots refuse stale evidence

At 11:08:41Z read-only snapshots captured tracked changes plus separately
fingerprinted new files from both local Architecture checkouts. Base for both
was the pinned main. Tracked patch SHA-256 identities:

- Study: `a35cf807ed21c6f6d0669a0d8b02cb347ac6993c05961de5779cfd1d109b8c8c`.
- Plant: `e56ed0964f65f78d488120ecec5809588c079471e9626c0b614aac5437b772ed`.

Both application orders passed `git apply --check`. An isolated frozen
composition then ran the actual new Study test:

```sh
node --import tsx --test --test-reporter=spec compiler/reference-house/current-design-study-bay-trial.test.ts
```

It exited 1 at `current-design/resolve.ts:16`, before semantic tests. The
source-binding auditor expected plant-only engineering-document.ts blob
`792eaaaff87304b6d3454b0b26c6206c2e6631e1` but observed composed blob
`42f7e6e7ed9cec8504d18b4ab308d150bc8aca13`. Study projection/kit bindings also
differed, and adaptable-study-lighting.results.json retained a source SHA-256
`0c6e4fb27babcf1a2ca898438ed3087eb7bc332c9c634a83d908027dc305b974`
against observed `f549f4ef2ba9988878a4b45da0283ab8776f4ef87cbeb11e8ebb2b190af893d9`.

This is a useful fail-closed result, **not a proven architectural conflict**.
Both owners must freeze complete candidate heads, compose the shared adapter,
regenerate legitimately affected producers/coverage and Study lighting receipts,
then rerun both normal lane paths. Hash-only repinning was not used. Exact
root causes were handed to #1555 and #1477. No upstream checkout was modified.

### Same labels can admit another document's analysis

At the pinned baseline an independent repro created two documents with
`same-session`, revision0, candidate ID `SPECIMEN-SAME-LABELS`, request
`same-request` and method `fingerprint-only/1`. B resized ground south-window-1
by100mm. A's digest was
`538ccd8b6f47dbda5ca2d8de40b7173d524de3fe03f94f99798f0d75c9e15d9c`;
B's was `d37d3099559c08947642b1c8ce3c3d04846b7686018b4d10e22bcfddf96c5e3f`.
`currentAnalysisOutput(B, ticketB, replyA)` returned A's digest. Ordinary stale
revision rejection passes, but it does not cover this content collision.

Minimal reproduction from the repository root:

```sh
node --import tsx --input-type=module <<'JS'
import {sha256SemanticFingerprint as digest} from './compiler/core/identity.ts'
import {beginDesignEdit} from './compiler/reference-house/current-design/edit.ts'
import {readGeorgianDesignSnapshot} from './compiler/reference-house/current-design/georgian-source.ts'
import {analysisTicket,currentAnalysisOutput,runRevisionAnalysis} from './compiler/reference-house/current-design/revision-analysis.ts'
const sourceA=readGeorgianDesignSnapshot(), sourceB=structuredClone(sourceA)
sourceB.storeys.GROUND.openings.find(x=>x.id==='GROUND/south-window-1').widthMm+=100
const a=beginDesignEdit(sourceA,'same-session','SPECIMEN-SAME-LABELS')
const b=beginDesignEdit(sourceB,'same-session','SPECIMEN-SAME-LABELS')
const ticketA=analysisTicket(a,'same-request','fingerprint-only/1')
const ticketB=analysisTicket(b,'same-request','fingerprint-only/1')
const reply=await runRevisionAnalysis(a,ticketA,new AbortController().signal,design=>digest(design))
const result=currentAnalysisOutput(b,ticketB,reply)
console.log({wrongContentAccepted:result!==undefined&&result!==digest(b.design)})
JS
```

Baseline prints `wrongContentAccepted: true`. Owner #1672 retains the fix.
Require false after the actual patch and retention of the four-way composition
suite before landing dependent UI output. No failing assertion was weakened and
no second analysis engine was introduced.

### Frozen compiler repair fixes the bug but exposes another binding gate

During intake the compiler producer committed
`b80a3e7b74880a4a508e66f69e2a6db16193f355`. An isolated read-only Git archive
(SHA-256 `42b627b97b195c101ec49f003afab49bcf393aafcf92b0ba7519e4d60d13512f`)
froze that exact tree. The same-label repro above returns **false** on it, with
the identical A/B digests. Its revision-analysis.ts blob is
`4b7a97a561ec02d80769b9546ef420408fb83670`.

Running this PR's unchanged composition test on that tree gives **2/3 pass**.
Four-way independent edits and adverse/stale controls pass. Accepted
nominal/occupied admission refuses
`project/ias/studies/working-house-comparison.json`: expected blob
`e8c056b4eebd4bee4ddd8a3f0b10d04333f0efda`, observed
`666f5fce6976fb5189dc9c4684375fdad706e06d`. This is an owning source/receipt
reconciliation gate, not permission to repin blindly. The compiler owner must
regenerate legitimate dependencies and repeat all three tests at the submitted
head. No repair or audit bypass was made by integration.

## Ordering and scope

1. Let each canonical owner land necessary bounded registrations independently,
   with exact-head checks and fresh publication preflight.
2. Land the content-bound compiler result fix before relying on browser analysis
   admission. Serialize compiler/drawing/drainage/window `compile.ts` patches.
3. Rebase Study and plant in either order only with regeneration of the actual
   shared source bindings and affected producers, then replay the combined path.
   A single candidate may package that reconciliation; neither design is adopted
   by integration testing.
4. Keep nominal plans, occupied technical comparisons, private folio and
   synthetic editor cases distinct. Recompute any genuinely affected drawing or
   applicability receipt when an owning design source changes.

The new regression changes no design inputs or production methods. Its
downstream consumer is the existing reference-house/canonical health suite.
Remaining debt is executable candidate section support, the exact submitted
lane heads, their legitimate receipt regeneration and owning engineering/browser
replays. These are not silently automated or closed by plan-only tests.

## Validation and closeout

On the pinned baseline plus this new test: focused composition **3/3 pass**,
TypeScript check passes, compiler discovery **4/4 pass**, folio **5/5 pass**, and
native pre-site handoff **5/5 pass**. `git diff --check` passes. The broad local
reference-house suite was stopped with exit130 and is explicitly **incomplete**;
full `npm run check` and applicable exact-head CI remain merge gates.

All read-only scout and harness processes stopped after their bounded proofs.
No canonical lease was acquired by this verification-only lane. No upstream
checkout, accepted design, publication PDF or source receipt was modified.
The retained draft verification branch/PR is intentional review evidence;
isolated intake archives/logs are disposable scratch and no extra registered
worktree remains. Cleanup: clean within this bounded verification scope.
