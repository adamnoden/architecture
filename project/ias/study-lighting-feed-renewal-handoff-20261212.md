# Study lighting feed renewal — interrupted execution handoff

Execution stopped on 12 December 2026 because the selected executor went offline. Process recovery timed out; the final attempted command did not start. This is an execution record, not construction or electrical approval.

## Exact refs and authority

- Starting main: `bed78169f6e509ba472f02a313d95fafaf35047e`.
- Main observed after the interruption: `7f4584953e5f66230e229b050cd1b1e4b67acc52`. Reconcile it before admission; do not assume the old house inputs still govern.
- Scoped draft: [PR #1750](https://github.com/adamnoden/architecture/pull/1750), primary branch `work/study-lighting-feed-renewal-20261211`, head `7faf26c5f955cc46184e72cfe235fa0378af1d46`.
- Verified baseline code/outputs: `539d30a47e0ce8b75e9032ab7dfd75a4e5e8e4e4`. The 7faf commit adds its independent verification record.
- Last recoverable, explicitly **unadmitted** candidate: `e09c62e79a3313d169dd562f56d5cdd9658e042b`, branch `work/study-lighting-feed-renewal-candidate-20261211`.
- Canonical packet is `IAS-ROOM-LIGHTING`. Execution used lease UUID `2e12584a-601f-46d4-8638-619abd516412`, generation 28. Read runtime/claims for current occupancy; this historical identity is not permission to resume after release.
- Working directories, if recovered: `/workspace/scratch/0ae521ff0f15/architecture` (baseline), `/workspace/scratch/0ae521ff0f15/lighting-candidate` (later work). Preserve all tracked and untracked bytes before changing HEAD. Connector publication explains why their local HEADs can lag remote commits.

No merge, public deployment, material admission, owner aesthetic acceptance or real electrical work occurred. Keep the primary PR draft.

## Selected pre-site geometry and actual evidence

Exact feed: `DB-UTILITY/L3/STUDY-LIGHTING`, Pyrotenax 2L2.5, nominal diameter 6.6 mm, Study north crossing X960 / Y3247.5 / Z2925.

Select the ordinary **upper-only D20 bow**, with return height derived from the closed station top plus the existing setting and clearance allowances (currently 2100 + 5 + 5 = 2110 mm). Retain the straight sleeve requirement (18 outside / 16 inside / 14 clear mouth), the 20 mm structural bore and 140 mm core. Keep the general top face installed. No special flare, new panel, front-screw conversion or panel escape sequence is selected.

Read-only and later formal local results:
- Closed body reserve about 8.401 mm; finished socket reserve about 8.380 mm.
- Full straight-wall reserve about 1.141 mm after curve-error charges.
- Upper S-bow radius lower bound 4876.875 mm. The entire route still includes R50 bends; do not label the whole route R4877.
- Lower bend radius 50.730733846 mm; actual final straight before the host about 39.269266154 mm, not the old nominal 40 mm.
- Final installed route is exactly 20 mm longer. Preserve both end-treatment allowances by increasing replacement cut/order length by 20 mm. The lower bend cancels only the local S-bow excess, about 0.31363 mm.
- A raw trial can conserve its old cut by moving the free CU loop. That is not a final installed quantity adjustment or spare length available in the retired installed cable.
- Formal D80-to-D20 upper-bow comparison: **61 phases, zero failures**, using the installed socket and the corrected whole-cut analytic method.
- Last promoted current-model producer observed canonical length 14611.746759 mm versus nominal D0 control 14591.746759 mm. It emitted a specified-development circuit with no issues. This was a local result, not an admitted final head.

The 10 x 20 mm finite protected-tip passage is a separate unformed-stock stage. It does not prove the continuous transfer from the sleeve exit into the receiving/forming pose. That geometry, actual stock handling, supplied tip, end assembly and physical/electrical qualification remain explicitly unsupported.

## Rejected controls and corrections to preserve

- Intact pot/gland/locknut cannot pass the 14 mm mouth; the sampled pot alone is 14.8 mm.
- A permanent MICC seal pot is not a detachable cable-tail connector.
- 48.7 mm sampled overall end extent is **not** an evidenced extraction stroke. Installed washer, host skin and actual pot seating datum are still unknown.
- Whole-height distributed offsets have no overlap: closed-front checks pass D0–D6, straight-wall checks pass D11–D80.
- Existing top-face lift traps the sleeve and overlaps the socket guide. Normal withdrawal also hits the formed lighting and finished socket. Raw parked socket is not the replacement scene.
- The tight flush-cut / staged panel escape proposal was rejected as unnecessary and insufficiently supported.
- New raw stock and retired installed stock must not share an unexplained raw-loop allowance.
- The genuine narrow-bay regression was fixed by returning withheld geometry, not throwing before the existing rejected-design result.
- Pair error budget must subtract the sum of both feeder curve-error bounds.
- JSON round trips must not contain negative zero or non-finite diagnostics.
- D0/raw-park legacy controls must explicitly use nominal path and length after the canonical current route becomes D20.

## What was actually verified

At baseline 539: unchanged legacy compound 1/1, feed renewal 4/4, saved lining API/CLI/edit parity 6/6 — **11 passed**. Typecheck, source audit, source inventory, ordinary lighting producer check, publication source validation and local visual bounds passed. Visual bounds used the installed Chrome 151 headless shell after the full Chrome launcher hit IPC restrictions.

Later candidate work earned three formal obligations (including the targeted negative-zero rerun) and the 61-phase result above. Promotion was then implemented and partially regenerated locally. Do not transfer the baseline's green status to that later source.

Last normal producers:
- Run 74316 emitted the promoted actual D20 circuit and quantities.
- Run 4778 later emitted actual lower-bend / 39.269 mm stationary metadata.
- Both stopped only at their expected saved-binding refresh guard after writes.
- Final promoted-source audit, full producer verification, independent CLI replays and final publication validation were **not completed**.

The final attempted command to strip legacy controls and run typecheck **never started** after the executor disconnected. Some earlier post-e09 edits may survive locally; none may be assumed remotely saved. The recovery commit e09 itself has intentionally stale records.

## Resume in this order

1. Recover the workspace or fetch the two remote branches into an available executor. Read current main, AGENTS and live claims; acquire a fresh canonical lease. Preserve and compare all surviving local bytes with e09 before any reset.
2. Compiler owner: inspect/apply the pending nominal-control strip in `first-lighting-lining-context.ts` and `project/ias/studies/first-lighting-whole-cut.ts`. Preserve actual current D20 path/length before all current collision, electrical and drawing consumers. Do not double-add 20 mm. Return withheld diagnostics for unsupported narrow geometry.
3. Run typecheck with a bounded heap. Refresh only legitimately owned authored source identities. Regenerate the existing lighting family, refresh canonical saved bindings and its standalone blob, then regenerate the selected fixture/result/SVG and legacy controls.
4. Register candidate result/SVG as family receipts; keep the full working-proposal fixture a standalone resource to avoid a self-binding cycle. Preserve all occupied upstream stages; do not use the default factory that drops them.
5. Require a zero-finding source audit, then independent current D20 / plausible D30 / failing D0 replays, oversized/long tip, lost clearance, unchanged defaults, and current-config D0 versus alternative-stage D20 consistency. A comparison pass must not rescue a failed actual current route.
6. Render the latest actual SVG, verify the physical A3 output, create the promised printable review, then publish admitted changes in the same scoped PR. Reconcile moved main and require exact-head CI before any later merge.

Useful commands (after source and binding reconciliation):

```bash
NODE_OPTIONS=--max-old-space-size=1024 npm run typecheck
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx project/ias/studies/adaptable-study-lighting.mjs
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx project/ias/studies/first-lighting-whole-cut.ts --write
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx project/ias/studies/first-lighting-lining.ts --write
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-first-lighting-renewal.test.ts
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-study-feed-renewal.test.ts
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-study-cable-installation.test.ts
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-first-lighting-lining-integration.test.ts
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx scripts/compile-current-design.ts --bundle - < project/ias/studies/first-lighting-renewal-working-proposal.json > /tmp/study-feed-current.json
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx project/ias/studies/adaptable-study-lighting.mjs --check
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx project/ias/studies/first-lighting-whole-cut.ts --check
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx project/ias/studies/first-lighting-lining.ts --check
node --test project/ccr/studies/source-consumers.test.mjs
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx publication/scripts/validate.ts
```

The old lining integration suite took 744 seconds; do not invent a timeout because output is buffered. Earlier 3 GB/concurrent runs were killed; 1 GB sequential runs succeeded. Parallel bounded readers were used only after measured free memory recovered.

## Next assignments and remaining qualification

- Compiler: source reconciliation, nominal/current separation, complete regeneration and current-model tests.
- Independent verifier: promoted-source adverse replays and exact proof/qualification boundaries.
- Integration reviewer: three public CLI comparisons, actual-current versus comparison consistency and moved-main admission.
- Drawing lead: latest actual selected drawing, dynamic rejected labels, exact analytic +20 mm quantities, A3 render/PDF.
- Services/evidence: final operation text and supplied matched Pyro protection / complete end assembly / actual tool dimensions.

The ordinary operation is isolate/prove dead; open existing local service fronts; support and cut consumed cable in accessible sections; feed protected new raw stock through the prepared route; form the upper bow; make matched new ends; restore bonds, covers and test. The general top face is not removed. No executed physical event is claimed.

The smallest physical qualification is a dead matched sleeve/upper-bow/side-entry rig with the actual protection, cable, gland, pot, washer and tools, including the transfer stage. No plot or outside review is required to complete the pre-site comparison.

The printable PDF was not created before the outage. Existing SVGs in the recovery branch are intermediate and can contain older sampled-length labels; do not hand them out as a final promoted drawing.

Wick: the Work thread title is “ZERG RUSH · Make one lighting feed replaceable without opening the wall”. No direct Wick messaging channel or Work-thread URL was exposed, so direct delivery was not performed. The PR and this handoff are the recoverable references.
