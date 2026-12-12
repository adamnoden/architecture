# East-ground observation replays

These are ordinary `current-engineering-document/1` inputs for the existing RWT receiving stage. They compare the current reservation with the explicitly authored receiving proposal in [`../east-ground-observation.json`](../east-ground-observation.json). They do not adopt that proposal or supply a hydraulic solver, first harmful entry or drainage approval.

All dimensions are mm in the occupied HAD ground-floor Z0 datum. The accepted nominal house remains a separate source. The proposed clear interior is X16800/Y6125–6725/Z−1515; the standing position is X16935/Y7725/Z0. The approach starts at the existing release station with walking covers closed and service movements stopped.

| Input | Changed input | Required result |
| --- | --- | --- |
| `current.json` | Current source reservation; no invented observer or apron profile | Observation withheld; actual first harm unknown. |
| `proposed.json` | Raised 600 mm throat, projected lip, explicit walls, guard and upper approach | Within the declared optical/occupied-volume comparison only; warning remains withheld. |
| `hidden.json` | Same proposal with opaque guard infill | Occluded target and rejected observation comparison; native hydraulic arithmetic cannot override it. |
| `lower-threshold.json` | Same proposal with a **hypothetical**, connected threshold at −1325 | Threshold precedes the −1300 source crest by 25; reject that synthetic level order. Actual first harm remains null. |

The proposed lip has 85 nominal separation above its **required**, unverified local normal-water maximum −1600, or 75 after the two declared 5 mm allowances. Rain can wet an exposed lip. The 50 mm projection beyond the sidewall tips has no demonstrated all-flow confinement. Neither a clear ray nor that level separation establishes a distinguishable fault signal, earliest visibility, arrival time or warning before damage.

Run from the repository root with the locked runtime installed:

```sh
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/current.json > /tmp/rwt-observation-current.bundle.json
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/proposed.json > /tmp/rwt-observation-proposed.bundle.json
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/hidden.json > /tmp/rwt-observation-hidden.bundle.json
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/lower-threshold.json > /tmp/rwt-observation-lower-threshold.bundle.json
node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-east-ground-observation.test.ts compiler/reference-house/current-design-east-ground-receiving.test.ts compiler/reference-house/current-design-water-failure.test.ts
```

Read `engineering.eastGroundReceiving.observation`, its separately scoped `observationComparisonStatus`, and the explicit warning holds. The pre-existing top-level hydraulic/rim comparison retains its narrower scope. All four cases retain null actual first harm and local water, false `observationBeforeHarmProved`, and withheld whole-route admission. The unchanged native schedule and nominal house plans are controls.

The three proposed drawings are presentation of that same derived result, using `renderDrawingSceneV2Svg` from `compiler/publication-drawing-v2/svg.ts`:

| Result scene | Output in the parent directory |
| --- | --- |
| `observationDrawing` | `receiving-observation-section.svg` |
| `observationPlanDrawing` | `receiving-observation-plan.svg` |
| `failureLongitudinalDrawing` | `receiving-observation-longitudinal.svg` |

The conditional 600/300 mm endpoint screens reuse the existing `lane()` method. They do not establish the new contraction, lip, vertical drop, dissipation or actual capacity. At 4.43895 L/s the 300 mm screen leaves only 5.125 mm to its comparison crest; a separate 270 mm native probe fails by 0.138 mm. The old X16000 low-lane boundary and new required X17400 high boundary remain distinct.

Do not automatically refresh a stale saved document. Reassess its design and stage applicability, then explicitly review new bindings. Kernel, renderer, predecessor sources and candidate data are bound; their changes withdraw earlier evidence.

See the [decision and exact unresolved receiving interfaces](../../receiving-observation-comparison.md) and the [independent internal review](../../receiving-observation-independent-review.md). The next first-harm drawing must resolve the catch drain’s distinct receiver and connected susceptible entries; a drain invert or nominated spill crest is not proof of damage.

## Integration evidence

The final kernel/schema passed typecheck and nine focused tests, including the known-interface extension below. The native RWT family passed 227 tests; compiler discovery passed four and source-account/consumer contracts passed thirteen. After the presentation-only refinement, the independent verifier reran all four ordinary CLI inputs, checked all twelve original scene IDs, regenerated the three proposed SVGs and confirmed unchanged geometry, diagnostics and qualification. Repository integrity passed. Exact-head hosted full health remains a separate gate.

Eight existing saved engineering documents were explicitly reviewed and refreshed: eleven binding leaves changed in each, while `design` and `stages` stayed equal. Their dependent outputs were regenerated through the existing producers:

```sh
node --import tsx project/ias/studies/first-lighting-whole-cut.ts --write
node --import tsx project/ias/studies/first-lighting-lining.ts --write
node --import tsx project/str/studies/steel-precast-comparison.ts
node --import tsx project/ccr/studies/current-projection-witnesses.ts --write
```

An independent field audit found only two IAS `source.savedDocumentDigest` leaves and 46 STR `source.bindingDigest`/`source.caseDigest` leaves changed. All four IAS and fifteen STR SVGs are byte-identical. Of thirteen CCR SVG witnesses, eleven are byte-identical: the east receiving witness changes five binding/case attributes, and the court-intake witness changes four binding attributes. All their geometry, text, numbers, statuses and acceptance values remain unchanged. Earlier bound identities are withdrawn; no engineering or physical approval is renewed by this refresh.

## Known outlet interfaces and the uncut/direct conflict

The same receiving stage now reads the bound HAD catch-drain endpoints, dimensions and receiving limit, plus the RWT chute bed, main basin and replayed rims. Inspect `knownGroundInterfaces`, its separately scoped `receivingAssemblyComparisonStatus`, and `knownGroundInterfaceDrawing` in `engineering.eastGroundReceiving`. The resulting [`../receiving-known-ground-interfaces.svg`](../receiving-known-ground-interfaces.svg) has a Y6900 context at 1:25 and an explicitly enlarged 1:2 clash detail.

The MAT source model's straight invert convention places the pipe through the uncut chute sheet. Its two actual pipe-wall intersection intervals are X12582.720–12587.140 and X12696.167–12700.587. The bore between them is hollow; the broad OD envelope is not all solid material. Reject this simultaneous uncut/direct arrangement. A separate receiving pool alone does not fix the crossing.

The known inverts, edges and level constraints are not a first-harm inventory. Their actual construction tolerances and hydraulic connections remain unknown. If the catch shares the main basin, declared fault water −1250 exceeds its distinct receiver's −1300 limit by 50 mm while remaining 75 mm below its outlet invert. The helper does not turn that conditional constraint breach into reverse ingress or damage.

Replay the existing three rim documents through the ordinary path:

```sh
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/existing.json > /tmp/rwt-known-existing.bundle.json
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/higher-rims.json > /tmp/rwt-known-higher-rims.bundle.json
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/low-rims.json > /tmp/rwt-known-low-rims.bundle.json
node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-known-ground-interfaces.test.ts
```

Current rims nominally tie the catch invert at −1175; raised rims move above it and introduce a potential pipe/support crossing at the west return; low rims escape before the chute lip and cannot retain the stated fault demand. The uncut/direct chute conflict remains an unchanged negative control across all three. Missing rim/support data stays unknown; stale or mismatched source identities fail closed. Local support stations, a collar/penetration, a receiver partition and an installed pipe route are not supplied by these checks.

The next physical design must separate or reterminate the catch pipe, or author a real crossing joint, then locate the distinct catch receiver and its continuation. The existing input geometry does not earn any of those changes automatically. Actual first harm and warning before damage remain withheld.
