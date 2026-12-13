# Serial outward-arch check: measured maintenance result

## Decision and boundary

Accept the serial per-cell refinement in [#1773](https://github.com/adamnoden/architecture/pull/1773), not parallel execution. It hoists loop-invariant geometry terms and key names while retaining every fresh solve, original trial, order of numeric operations, witness, and source-account check. The two outward-arch commands, their order, the existing workflow and runner, and both authored numerical receipts are unchanged. No geometry, engineering acceptance, browser or manuscript change follows.

The investigated opt-in parallel pair is **not admitted**. Its earlier single local co-scheduling trial is a different experiment. Eligible runner CPU and memory headroom, ordered diagnostics, and real failure behavior for its exact artifact have not been established on the hosted path. The existing serial execution remains the default. Do not enable a parallel wrapper or add RH-C1 reuse under this closeout; revisit only under a separately owned scope after proving the exact inputs, controls, both failure paths, and resource behavior. The prior landed Utility cold-arm batching is unrelated and is not counted again.

## Evidence

- Original method patch SHA-256 `a39aa75ce6418eec443616823db67cc6b824b4e302bb67b8b354343c0b66c01b`, retained source ancestor `a2e198c6a9585d39b40d373d437917755bd437a2`. The original suite ran `python3 project/str/studies/current-house-outward-arches.py --check` and the same command with `--bearing --check`. Both intact cases passed with exact ordered stdout. Independently altering each receipt made its own check fail at the original equality assertion; both receipts were restored byte-for-byte. [Exact native replay record](https://github.com/adamnoden/architecture/issues/1757#issuecomment-7658391372).
- Reviewed implementation head `eb849454ce3fffe3a672daa251ba41232edfb37e`, successful synthetic validation `2483c00fefe5b58265bfb86530511cfcc2d76c4d`; protected squash `560ccabe61717bd783c0413a21401c3ec4288714` on `7dcda6d49d21e49768d61d45f26c2e8cad0868a9`, tree `037e7e7f553001bcb86cd71b8440e6df1669b662`. [Ordinary validation](https://github.com/adamnoden/architecture/actions/runs/49031614534), [browser companion](https://github.com/adamnoden/architecture/actions/runs/49031614535) and [wind companion](https://github.com/adamnoden/architecture/actions/runs/49031614516) passed. No additional hosted timing run.
- Native source coverage showed all eight old documents stale and all eight narrowly updated bindings admissible; all 12 focused source-account tests passed. Both lighting result bodies matched after only their saved-document digests changed; all four lighting SVGs remained exact. All three regenerated Plant documents matched the selectively rebound fixtures, and the three review ledgers and three Plant SVGs remained exact. All nine rainwater result and SVG outputs remained exact. All three SW200 trials kept the same reserves (5/3/−1 mm) and the rejected drawing stayed withheld. The final drawn retained-component witness kept its entire byte content except for one `data-case` source identity. [Selective replay record](https://github.com/adamnoden/architecture/issues/1757#issuecomment-7658991011).
- Ordinary Pages [49043027380](https://github.com/adamnoden/architecture/actions/runs/49043027380), artifact `16649548548` (SHA-256 `a71806926b6279518fc5b985db54a3d8b4ae41009f9900a2af2f9deb9a12eb45`), deployed `560ccabe61717bd783c0413a21401c3ec4288714` / tree `037e7e7f553001bcb86cd71b8440e6df1669b662` at 01:37:23 UTC on 13 December. Normal and fresh public reads agreed: 604 cards; the existing Supporting study retained ID `drawing-title-project/ccr/studies/retained-component-contact.svg`, the new SVG returned 200 (42,890 bytes, SHA-256 `563e330e1af25e615e977ac0ad81799841387e5f42a3fe0b8dc79877292115bd` and case `289a6c935565136af98646a4c2ab53a4cd2906d09f069b11d18e50fa342130a0`), and the superseded asset returned 404 on fresh readback.

## What was measured

One local bearing comparison on the original method-only change reported child CPU 119.466 → 82.711 seconds. Its baseline wall interval was contended; it is not hosted evidence.

The single ordinary hosted comparison uses [#1758 Full repository health](https://github.com/adamnoden/architecture/actions/runs/48995455948/job/150699590780) at synthetic `ecc55503dc0ef020a17b47d0a605df652b5bbe3f` and [#1773 Full repository health](https://github.com/adamnoden/architecture/actions/runs/49031614534/job/150816877461) at synthetic `2483c00f`. Both used Ubuntu 26.04 image `20261129.15.1`, runner 2.338.2, Python 3.12.16, Node 24.22.3 x64, and one OpenBLAS and OMP thread. All eight authored method input files, both authored receipts, the package entry point and validation workflow had matching Git blobs; the twelve timestamp-stripped result lines match exactly.

| Log interval | Baseline | Candidate |
| --- | ---: | ---: |
| Structural phase start to next test phase | 1233.688 s | 1151.992 s |
| First through last normal result line | 257.652 s | 204.757 s |
| First through last bearing result line | 103.144 s | 78.734 s |
| Repository check start to first cleanup | 6018.047 s | 5883.897 s |

The structural log phase was 81.696 seconds shorter in this comparison. Result-line spans are not full command runtimes or CPU measurements; these intervals start after queuing, which is excluded. The PR bases and VM loads differed, and RH-C1 alone was 49.239 seconds shorter. The full check difference is not attributed to the serial refinement, and neither measurement establishes a durable expected saving.

## Reversal and closeout limit

If future parity, either altered-receipt failure or the resource envelope regresses, revert the bounded method through normal review and selectively regenerate its source account, eight bindings, dependent evidence receipts and the existing witness provenance against then-current main. Do not restore old full files over intervening source changes, repin unrelated evidence, weaken checks, or change runner policy. This completes the measured serial maintenance question only; it does not qualify architecture, authorize concurrency, or close another programme packet.
