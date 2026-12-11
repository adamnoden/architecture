# North-loggia roof seat: preferred junction and remaining interfaces

**Pre-site development decision:** move the proposed primary to X7300, use a shallow tapered heel on a 140 × 140 mm located receiver at each end, and raise the complete matched roof 132.405350275 mm around its 200 mm-normal primary envelope. This avoids the requested X7505.625 plane's hip conflict without introducing a separate post or eave trimmer. Reject the deeper member under the unchanged weather line and the isolated-post alternative. This is a junction comparison, not an accepted whole roof or a construction detail.

The starting main is `bed78169f6e509ba472f02a313d95fafaf35047e`. The five original lanes covered geometry, structure, architectural alternatives, compiler implementation and independent verification; a separate senior challenge tested source changes and physical false passes. Exact source identities, inputs, derived geometry and adverse cases are in the [ordinary replay receipt](studies/north-roof-seat-replay.json). The [structural interpretation](north-loggia-roof-seat-structural-review.md), [alternative decision](north-loggia-seat-alternative.md) and [independent verification](north-loggia-seat-verification.md) retain their distinct jobs.

## What changed

The old Z6900 stock allowance is not a bearing datum. The joined comparison instead authors the masonry head, lower bedding, receiver block, upper bedding, sole and physical tapered transfer. The existing steel/precast `/10` storey translation is explicit; neither historical RC reactions nor the later MAT weather family supplies spare height or load acceptance. X7505.625 is a previous comparison cut, not an evidenced existing primary axis.

Replacing the inherited 80 mm primary reservation with the sourced 200 mm envelope makes the unraised candidate fail. Raising the complete field by the derived depth difference preserves the proposed lower interface. A lower, west-shifted tool reservation and removable local finish replace the failed high access box. Survey and cut the heel before erection; fixed fabricated tapers do not acquire free adjustment or closed-roof lift clearance.

Gravity is traced through the heel, receiver, declared masonry and actual portal steel to its two named bearings. The existing compression-only pads establish no positive lower uplift path. The proposed capture remains unrated. New masonry/head/hardware mass and roof point actions have not been joined to the existing floor load ledger; unchanged floor results are calculation controls, not a total candidate load proof.

The full courtyard eave nose at X7505.625 fails the finite hip-clearance comparison. X7300 clears the full nose and the actual first purlin row with their different finite envelopes. The requested cut remains a clearly labelled comparison; the preferred actual bearing section lies 205.625 mm west of it. The court head clears the actual arch extrados, while its narrow jamb margin and arch/abutment resistance remain explicit. The inherited primary end extensions retain their bending, restraint and action obligations; geometric separation does not qualify an overhang or a whole frame.

## Reproduce

```sh
node --import tsx project/str/studies/north-roof-seat-replay.ts --check
node --import tsx --test compiler/reference-house/current-design-north-roof-seat.test.ts
```

The replay uses the ordinary owning steel/precast compiler stage and current versioned inputs. It changes profile, roof rise, seat placement, restraint, installation and access independently. The focused tests exercise the existing CLI. The renderer consumes the same derived result; it does not establish engineering acceptance.

## Ordered continuation

1. Regenerate the primary/secondary layout and finite joints at the selected X7300 plane, retaining the source-bound nose, purlin, head and arch checks. Qualify its existing end extensions rather than assuming their resistance from geometric clearance.
2. Supply the same roof topology's signed force, moment and imposed-movement programme; replace overlapping roof proxies and join actual receiver/connection mass once.
3. Complete the upper capture, portal local load introduction and positive lower tension route at both bearings. The internal diaphragms are an explicit fabrication proposal, not inherited RHS capacity.
4. Join air, rain, thermal and closure geometry to the raised field; demonstrate the actual hardware, temporary stability and access operation.

A real plot and external review are not used to defer these internal pre-site questions. Packet lifecycle and accepted house geometry remain unchanged. Remote branch, exact submitted head, CI and lease handoff belong in the associated draft PR and Work checkpoint.
