# Study lighting feed renewal — independent verification

11 December 2026. Source baseline: `bed78169f6e509ba472f02a313d95fafaf35047e`. Final verified implementation: `539d30a47e0ce8b75e9032ab7dfd75a4e5e8e4e4`.

**Independent outcome:** current intact-termination withdrawal is rejected; the ordinary cut/feed/remake sequence remains a development candidate. Final ordinary-path, existing rejected-design compatibility and saved lining CLI/browser integration checks pass. Electrical and physical qualification remain unearned.

## Reconstructed operation and governing failure

The exact feed is `DB-UTILITY/L3/STUDY-LIGHTING`, Pyrotenax 2L2.5 MI, 6.6 mm outside diameter. The existing circuit's consumed-cable renewal cuts isolated retired MI into supported scrap lengths, progressively feeds a new continuous length, then makes new matched sealed ends. It does not disconnect a reusable pot from a bare cable tail. Keeping an MI pot stationary cannot by itself release the cable inside it. No new separable joint or cable substitution is credited.

The existing lining comparison represents a 194 mm wall, 140 mm permanent core, 27 mm lining on either face, 20 mm planned bore and 14 mm minimum clear mouth. These are versioned geometric requirements, not installed product evidence. First installation from unmade stock is not proof of subsequent intact terminated-cable replacement.

## Independent checks against the existing owning method

`node --import tsx --test compiler/reference-house/current-design-first-lighting-lining.test.ts`

Result: **8 tests passed, 0 failed**, 4.475 s total on this execution. This establishes the baseline helper's bounded profile/clearance behavior only.

A read-only stdin replay recreated that test's explicit isolated fixture and called `compareFirstLightingLining` with only `capOuterMm` varied. With the unchanged 0.5 mm eccentricity and 0.5 mm radial clearance:

| Travelling envelope | Diameter (mm) | Minimum axial radius reserve (mm) | Geometric result |
|---|---:|---:|---|
| Authored temporary tip | 10 | 1 | Eligible in this isolated fixture |
| Sampled sealpot | 14.8 | −1.4 | Reject |
| 22 mm across-flats regular hexagon, enclosing circle | 25.403411844 | −6.701705922 | Reject |
| Existing locknut corner envelope | 27.7 | −7.85 | Reject |

The circular envelope is conservative. A hexagon's across-flats dimension alone underbounds arbitrary orientation. The 10 mm tip row is not evidence of a supplied pulling cap or its retention, moisture protection or pulling capacity. Actual washer geometry remains unestablished; it must be included if it travels, or checked with the stationary assembly if it stays.

## Installed datum challenge

The feeder enters the side of the fixed sourcebox at `[1115, 3118.5, 250]` mm. Its final 90 mm nominal run with R50 bend leaves 40 mm tangent straight. The existing upward local home-run release allowance cannot qualify this side entry.

The historical `21 + 11 + 16.7 = 48.7 mm` whole-end reservation must not be presented as a measured or manufacturer-established outward extraction stroke. The 21 mm exterior gland projection does not necessarily travel through the enclosure face. The thread is not the enclosure wall thickness. True stroke and full-body clearance require the actual seating face, enclosure-wall/washer stack, pot far-face position and allowed cable motion. A collision cannot be inferred from catalogue overall length alone; absent those datums, the installed operation remains unsupported.

## Evidence boundaries and next qualification

- **Geometry:** baseline profile and larger-envelope rejection are reproducible; stationary complete-assembly fit and the full replacement operation require their own result.
- **Documentary evidence:** MI gland-before-pot assembly supports remake-after-feed, not separable pot withdrawal. Storage protection is not pulling protection.
- **Physical/electrical qualification:** none performed or inferred. Independent supports, controlled handling, actual supplied fit/protection, forces, termination and electrical tests remain unearned.

The smallest useful next qualification is a dead assembly using the exact selected sleeve, cable protection, enclosure entry and complete gland/pot/washer stack, measured from the installed face. Demonstrate protection retention, complete travel and tool access without permanent-wall contact before claiming a physical replacement operation.

## Final ordinary-path and compatibility checks

All three final runs below used the unchanged implementation at `539d30a47e0ce8b75e9032ab7dfd75a4e5e8e4e4`, sequentially with `NODE_OPTIONS=--max-old-space-size=1024` and `--test-concurrency=1`. No source guard was bypassed.

| Check | Result | Reported duration |
|---|---|---:|
| Previously failing legacy saved-source compound, unchanged old test | 1 passed, 0 failed | 164.875 s |
| New feed-renewal tests | 4 passed, 0 failed | 76.830 s |
| Existing saved lining / CLI / browser API integration | 6 passed, 0 failed | 744.019 s |

Exact commands:

```sh
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 --test-name-pattern='actual saved source computes both full-cut receiving poses' compiler/reference-house/current-design-study-cable-installation.test.ts
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-study-feed-renewal.test.ts
NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-first-lighting-lining-integration.test.ts
```

The new tests exercise current compilation, unsupported diagonal-entry withholding, current 10 mm/plausible 11 mm/failing 15 mm protected-tip envelopes, lost throat, missing versioned evidence, oversized washer and lost access. The unchanged legacy compound checks existing receiving poses, raw cuts, local hand/crew bounds and adverse geometry, including the narrow-bay rejected-design result. The six lining integration tests verify saved/direct/public-CLI/browser-API parity, edit/save/reverse/stale handling, null/adverse controls, normal thickness/reserve, straight lining lands and the 16 mm sleeve comparison with undo.

The existing targeted circuit adverse check also passed before the final unsupported-geometry correction: **1 passed, 0 failed**, 82.886 s. Its tighter-bend, shallow-host, arch crossing, old low origin, overloaded source and missing-cable controls were not changed by that correction:

```sh
node --import tsx --test --test-name-pattern='short bend, shallow box' compiler/reference-house/current-design-study-lighting-circuit.test.ts
```

### Regression found and corrected

The first bounded-heap legacy cable run exposed a real regression: the 310 mm narrow-bay adverse case threw `IAS_FEED_RENEWAL_X_SIDE_ENTRY_REQUIRED` instead of returning its existing rejected-design diagnostics. The fix makes the bounded renewal result `sourceSupported: false`, with null travel/stationary screens and a diagnostic, for unsupported entry/wall geometry. The existing legacy test was left unchanged and passed in the final run above. Missing versioned specification remains an input error; geometrically rejected house alternatives no longer abort unrelated diagnostics.

Earlier source-binding failures were resolved through owning receipt/source refresh. An earlier concurrent legacy batch returned file-level failures without assertion or signal detail; no definitive cause is inferred. The final sequential runs above supply actual passing results. An interrupted intermediate legacy run had no retrievable completion and is not counted.

## Drawing review

The source-derived A3 plate was visually inspected after the bore/sleeve correction and again after producer regeneration. It distinguishes 20 mm permanent bore, 18 mm sleeve body, 16 mm sleeve clear passage and 14 mm mouths; names the sourcebox side-entry drawing schematic; and explicitly says the 48.7 mm sampled extent is not an extraction stroke. Labels were readable and no clipping was observed. It is accepted here as a bounded rejection/comparison plate, not as a qualified fabrication or electrical installation detail.

Final SVG: `project/ias/studies/study-lighting-feed-renewal.svg`, 420 × 297 mm. SHA-256: `79d730edecaa9081232292cd2c2225591e232a65fd9750048f1a4aee69757935`, rechecked after final tests.

## Separate integration-lane checks

The integration lane reported the following green against the same final implementation; these are distinct from this verifier's directly executed tests above: ordinary producer `--check`; publication validator; figure bounds (5 FLOW and 7 Part IV plates, existing Chrome 151 headless-shell fallback); source-consumer inventory (1 passed); and final typecheck. The compiler owner separately regenerated whole-cut and lining receipts and reported a zero-finding current source audit. None qualifies supplied hardware, physical handling, electrical work or installation readiness.
