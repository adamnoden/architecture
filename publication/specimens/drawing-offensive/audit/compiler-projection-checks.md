# Ordinary plan projection — bounded compiler result

Starting main: `fd28d0c56b6627352e990ebddee0397fd8c913f3`.
Implementation commit: `0393bba0e31a0d8ccaca358c5b405e983d2cbf7f`.
JSON transport test correction: `748df58e2eb15356bee789528a778ec349bd532c`.

The existing ordinary compile route now accepts `prepareCurrentDesignCompile(input).plans({scaleDenominator:100|50})`. Default remains 100. The admitted exact nominal Georgian input uses the existing rich layout-family scenes at the requested scale; contrast inputs use the existing schematic candidate renderer at the requested scale. No second plan engine, source geometry, shared drawing tokens, publication machinery or technical acceptance was added. Unsupported scales reject explicitly.

Changed owning files: `current-design/compile.ts`, `current-design/candidate-plan.ts`; test: `compiler/reference-house/current-design-plan-projection.test.ts`. The authorized dependent updates are `project/ccr/studies/source-coverage.json` and `working-house-comparison.json`.

Source identity guard first rejected the changed compiler implementation, as intended. The source account was refreshed only for the changed compile.ts hash and the resulting working document hash. The working document's bindings were refreshed through the existing `readSteelPrecastDocument(document.design).bindings` path, preserving its design and stages. The refresh changed exactly the compile.ts/candidate-plan.ts implementation hashes and seven derived discipline binding digests. No physical result, stage setting or design choice changed. Native `readEngineeringDocumentIdentity()` accepted the resulting document; `auditSourceCoverage().findings` was empty.

## Checks actually run

- `npx tsc --noEmit`: PASS.
- `node --import tsx --test compiler/reference-house/current-design-plan-projection.test.ts compiler/reference-house/current-design-compile.test.ts`: 10 PASS, 1 test defect. Every existing compile test passed; new scale, door, rectangular contrast and rejection tests passed. The new final CLI test incorrectly compared parsed JSON with in-memory optional `undefined` fields.
- Corrected that new CLI assertion to compare the exact serialized JSON transport bytes, preserving the intended contract.
- `node --import tsx --test --test-name-pattern='default CLI replays' compiler/reference-house/current-design-plan-projection.test.ts`: PASS, all three independent source inputs.
- Native source account audit: zero findings.
- Native current engineering document identity read: PASS.

The plan tests cover accepted default invariance and rich 1:100/1:50 scenes; a moved candidate door's measured coordinate change, unchanged FIRST, changed source digest and withdrawn services/water applicability; an independent 8.6 × 10.2 m contrast with measured 825 mm door at both scales; missing host, unsupported scale and stale accepted identity rejection; default ordinary CLI replay of accepted, moved-door and independent contrast inputs.

No full repository health, visual plate acceptance, physical print or final drawing standard is claimed. Exact combined-head checks belong to the commander's draft integration. The first failing run and the corrected targeted result are separate evidence, not one invented green run.
