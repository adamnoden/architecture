# Study lighting feed renewal — independent verification

11 December 2026. Source baseline: `bed78169f6e509ba472f02a313d95fafaf35047e`.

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

## Current integrated-check checkpoint

`node --import tsx --test compiler/reference-house/current-design-study-feed-renewal.test.ts` initially stopped before test execution because the normal current-discipline source audit correctly detected changed component/circuit sources and stale `adaptable-study-lighting.results.json` method hashes. This is not a geometric replay failure or pass. The owning source/receipt integration must be regenerated before the ordinary compile path can be verified. No source guard was bypassed.

## Drawing review

The source-derived A3 plate was visually inspected after the bore/sleeve correction. It distinguishes 20 mm permanent bore, 18 mm sleeve body, 16 mm sleeve clear passage and 14 mm mouths; names the sourcebox side-entry drawing schematic; and explicitly says the 48.7 mm sampled extent is not an extraction stroke. The preview has readable labels and no observed clipping. It is accepted here as a bounded rejection/comparison plate, not as a qualified fabrication or electrical installation detail.

Final generated SVG visually rechecked after producer regeneration: SHA-256 `79d730edecaa9081232292cd2c2225591e232a65fd9750048f1a4aee69757935`, path `project/ias/studies/study-lighting-feed-renewal.svg`, A3 landscape 420 × 297 mm. Review disposition unchanged.

The targeted existing circuit adversarial test subsequently passed:

`node --import tsx --test --test-name-pattern='short bend, shallow box' compiler/reference-house/current-design-study-lighting-circuit.test.ts`

**1 passed, 0 failed**, 82.886 s wall duration reported by Node. It exercises the existing tighter-bend, shallow-host, arch crossing, old low origin, overloaded source and missing-cable rejection controls. This result does not establish protected-tip bending or real pulling force.

After standalone saved-document binding refresh, a concurrent three-file batch ran the new feed-renewal test plus existing cable-installation and lining-integration tests. **All four new feed-renewal tests passed**: ordinary compiler result; current/plausible/larger-tip replay; lost bore/missing evidence; installed washer/lost-access controls. The other two file workers failed with only file-level `test failed` messages, without an assertion stack or signal in the returned reporter output. Batch wall duration: 140.664 s. This is a failed batch; no pass is claimed for those two integration files and no definitive resource-failure diagnosis is inferred. They require sequential reruns after the final source changes and owning receipt refresh.

## Final serialized ordinary-path verification

After final production-source freeze, sequential regeneration of whole-cut and lining receipts, and a zero-finding source audit, the new feed-renewal tests passed on the actual ordinary compile path:

`NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-study-feed-renewal.test.ts`

**4 passed, 0 failed**, 75.595 s reported duration. These cover the ordinary current compiler result and diagonal-entry guard, current/plausible 11 mm/failing 15 mm protected-tip envelopes, lost throat and missing evidence, and oversized washer/lost-access adverse controls. The production helper includes the final explicit X-side-entry/non-diagonal-wall supported domain and labels the conservative tool reservation. During execution the diagonal test fixture was rewritten from mutation to an equivalent immutable map solely to satisfy readonly typing; production behavior and assertion were unchanged. Final type checking applies to the immutable fixture.

This supersedes the earlier source-binding-blocked new-test checkpoints. The earlier concurrent legacy file failures remain failures until their independent serialized reruns complete.

The serialized legacy cable-installation rerun exposed a real integration regression:

`NODE_OPTIONS=--max-old-space-size=1024 node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-study-cable-installation.test.ts`

**2 passed, 1 failed**, 165.055 s. The existing 310 mm narrow-bay adverse case at line 120 should return its existing `GEOMETRY_REJECTED`/`sourceSupported: false` diagnostics. The new renewal helper instead throws `IAS_FEED_RENEWAL_X_SIDE_ENTRY_REQUIRED`, aborting the compile. This is an actual behavioral regression, not an inferred memory failure. The independent recommendation is to withhold the bounded renewal screen for unsupported entry geometry while retaining the owning compiler's rejected-design diagnostic contract. The lining-integration rerun was paused pending this correction; no success is claimed for it.
