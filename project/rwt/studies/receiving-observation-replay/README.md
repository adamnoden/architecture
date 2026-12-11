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

The final kernel/schema passed typecheck and seven focused tests. The native RWT family passed 227 tests; compiler discovery passed four. After the presentation-only refinement, the independent verifier reran all four ordinary CLI inputs, checked all twelve scene IDs, regenerated the three proposed SVGs and confirmed unchanged geometry, diagnostics and qualification. Repository integrity passed. Exact-head hosted full health remains a separate gate.

Eight existing saved engineering documents were explicitly reviewed and refreshed: eleven binding leaves changed in each, while `design` and `stages` stayed equal. Their dependent outputs were regenerated through the existing producers:

```sh
node --import tsx project/ias/studies/first-lighting-whole-cut.ts --write
node --import tsx project/ias/studies/first-lighting-lining.ts --write
node --import tsx project/str/studies/steel-precast-comparison.ts
node --import tsx project/ccr/studies/current-projection-witnesses.ts --write
```

An independent field audit found only two IAS `source.savedDocumentDigest` leaves and 46 STR `source.bindingDigest`/`source.caseDigest` leaves changed. All four IAS and fifteen STR SVGs are byte-identical. Of thirteen CCR SVG witnesses, eleven are byte-identical: the east receiving witness changes five binding/case attributes, and the court-intake witness changes four binding attributes. All their geometry, text, numbers, statuses and acceptance values remain unchanged. Earlier bound identities are withdrawn; no engineering or physical approval is renewed by this refresh.
