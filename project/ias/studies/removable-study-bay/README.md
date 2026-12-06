# One dry Study face: trial evidence

Start with [the result and physical procedure](../../removable-study-bay-result.md) and [the printable seven-sheet brief](study-bay-prototype.pdf). The A1 first sheet is 1:1; print at100% and check its100 mm calibration. The other sheets state their own scale. This is a prototype brief, not authority to manufacture or install anything.

## Inputs and ordinary compiler

`request.json` is the sole saved design/parameter input for the revised face: a versioned current engineering document containing explicit `stages.studyRoomKit.wallBayTrial`. The optional input does not replace the source wall stock or other room finishes.

```sh
node --import tsx scripts/compile-current-design.ts --bundle project/ias/studies/removable-study-bay/request.json
node --import tsx --test compiler/reference-house/current-design-study-bay-trial.test.ts
```

The existing room-kit owning method resolves the named opening's east-adjacent lower face, then derives all trial geometry. It supports this dry south-wall situation only. A missing reference, invalid material family, unsupported bearing, dimensional clash or inaccessible grip rejects/withholds evidence explicitly. `physicalEvidence` and `installedAcceptance` are always false; capacity remains unqualified.

## Compact evidence and sheets

```sh
node --import tsx project/ias/studies/removable-study-bay.mjs --write
node --import tsx project/ias/studies/removable-study-bay.mjs --check
python3 project/ias/studies/removable-study-bay-sheet.py
```

The adapter invokes the public compiler and retains current,20 mm opening-move,40 mm finger and missing-reference cases. It contains no second mechanical evaluator. `results.json`, the three technical SVGs and the PDF consume those results. `rail-comparison.json` preserves the rejected rail's published envelope and authored stop comparison; it is not the selected trial input.

Source baseline: `fd28d0c56b6627352e990ebddee0397fd8c913f3`. Reviewed method SHA256: `31964d5549e84de04eca44b44d04127001bff0117d39125714868403def8bcdb`. The saved document pins the refreshed implementations; the result identifies its kit/assembly/request digest. Re-run after any source change. The old nominal convergence receipt's indexed component ID cannot identify this geometry without its revision and bounds.

## Explicit drawing-team delta

The current source face remains347 x728.5 x10.5 mm. This **trial alternative** cuts2 mm from each side and2 mm from its bottom, producing343 x726.5 x12 mm. It uses zero lift,40 mm straight draw, two bottom hard lands, five room-facing retainers and two ordinary projecting pulls. It has wider dry joints and a recessed timber face. No publication plate or other cassette is silently replaced. Appearance, complete carry/rest operation, fixed support/collar/anchor interfaces, physical retention and repeatable fit remain unearned.
