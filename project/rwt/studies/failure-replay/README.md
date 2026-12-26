# Saved receiving-boundary replays

**Current accepted replay inputs. Initial binding-refresh history, 25 December 2026.** These three saved cases are part of the accepted engineering-document inventory, not optional historical inputs. The independent-territories implementation changed the bound rainwater adapter; the original documents correctly rejected current identity admission. The canonical reviewed refresh derived actual current implementation bindings from the normal reader, admitted the candidates, and retained the exact authored design, stages, discipline-source and default bindings. Only the single reviewed rainwater implementation blob changed.

After the separate, reviewed clearing-path correction, three independent ordinary CLI replays on the same unchanged refreshed documents completed at 14:15:02, 14:15:12 and 14:15:26 UTC. All three full bundles, all three native result JSONs and all six regenerated SVGs were byte-identical to the [held predecessor](https://github.com/adamnoden/architecture/tree/042dd6be9980f2157e58706d3307384d3eee35ed/project/rwt/studies/failure-replay); native status, schedule, containment and method are unchanged. The earlier 13:19 executions and binding refresh remain preserved there. [Proof receipt](proof-receipt.json) pins the actual current input documents, generated bundles, source blobs, execution times, regenerated artifact hashes and comparison results. Regeneration, not rehashing old outputs, establishes this identity.

The exact original accepted evidence remains in the [pre-successor checkout](https://github.com/adamnoden/architecture/tree/0d9940a84ae897f5909cb67131e751c83dec3f4a/project/rwt/studies/failure-replay) and the [rejected first successor #1875](https://github.com/adamnoden/architecture/tree/124a965aa3fd2ac8c84da005cfe52da7b4d424fc/project/rwt/studies/failure-replay); all original directory bytes were checked identical between those two immutable Git objects. Use the [successor reproduction](../../east-independent-territories-successor.md) separately for current independent receiving and clearing cases. Nothing here adopts the site, a physical outfall or the separate held warnings.

These are three `current-engineering-document/1` inputs for the ordinary compiler. They bind one accepted nominal design and the source-owned RWT receiving comparison. They do not reconcile the separate nominal/occupied roof families or adopt the proposed retaining works. No independent drainage engine or replacement house source lives here.

| Input | Change | Expected aggregate result | Wider admission |
| --- | --- | --- | --- |
| `existing.json` | Native−1175 basin rims, far water−1600, source allowance null | `withheld`; nominal75 above declared fault water, allowance unknown | Withheld |
| `higher-rims.json` | Three basin rims−1150; declared50 allowance; far water−1620 | `within-declared-comparison`,50 residual; recomputed native receiving head and section | Withheld |
| `low-rims.json` | Three basin rims−1300; declared50 allowance; original far water−1600 | `rejected`;50 overtopping at declared fault,−100 reserve after allowance | Withheld |

Ordinary400-wide low mouth at−1650 and exceptional1100-wide high crest at−1300 remain separate. The old1600-wide full-spill edge remains labelled source-interface metadata, not the later native low/high arrangement. This check covers three basin rims only. Divider/channel sides, joins, actual first wetting, N boundary and real outfall remain unqualified.

Run from repository root, with the repository's locked runtime installed:

```sh
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/existing.json > /tmp/water-existing-bundle.json
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/higher-rims.json > /tmp/water-higher-rims-bundle.json
node --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/low-rims.json > /tmp/water-low-rims-bundle.json
node --import tsx --test --test-concurrency=1 compiler/reference-house/current-design-water-failure.test.ts compiler/reference-house/current-design-east-ground-receiving.test.ts compiler/reference-house/current-design-court-intake.test.ts
```

Each `*-result.json` is the bundle's `engineering.eastGroundReceiving`, not another authored result. Render its `planDrawing` and `drawing` with the existing `renderDrawingSceneV2Svg` function in `compiler/publication-drawing-v2/svg.ts` to reproduce the supplied plan and section SVGs. Numeric diagnostics, labels and geometry share that one derived result.

For example, the following is only extraction/presentation after the ordinary compile:

```sh
node --import tsx --input-type=module <<'JS'
import {readFileSync, writeFileSync} from 'node:fs';
import {renderDrawingSceneV2Svg} from './compiler/publication-drawing-v2/svg.ts';
const directory = 'project/rwt/studies/failure-replay/';
for (const name of ['existing', 'higher-rims', 'low-rims']) {
  const bundle = JSON.parse(readFileSync(`/tmp/water-${name}-bundle.json`, 'utf8'));
  const result = bundle.engineering.eastGroundReceiving;
  writeFileSync(directory + name + '-result.json', JSON.stringify(result, null, 2) + '\n');
  writeFileSync(directory + name + '-plan.svg', renderDrawingSceneV2Svg(result.planDrawing));
  writeFileSync(directory + name + '-section.svg', renderDrawingSceneV2Svg(result.drawing));
}
JS
```

A changed implementation, source binding or unsupported plan must reject an old saved document. **Do not refresh its bindings automatically to make it compile.** Read and review a new engineering document only after reassessing applicability, then preserve the exact intended authored design and stages. The canonical reviewed refresh of all accepted inputs uses `readSteelPrecastDocument(old.design).bindings` and validates `readEngineeringDocumentIdentity` before writing; regenerate all affected results and views through their ordinary producers. The 25 December replay changed one implementation identity only, not native source geometry or hydraulics; the prior document identities remain historical evidence, not current executable inputs. Exact-head protected validation is still required.

The local independent review also tried unequal crests, exactly zero reserve, a null crest, a null allowance, a low crest with unknown allowance, missing RWT source/method, unsupported port and stale/injected authority. None earned whole-route admission. Far water−1599 rejects the maximum boundary;−1700 is outside the native subcritical model. Roof/ground edits withhold receiving applicability; altered nominal wall/opening geometry is outside this bound source and rejects instead of silently borrowing the old result.

[Owning decision, normal/blocked route and source map](../../water-failure-comparison.md)

**Scheduler source qualification.** At replay input head `580e494de42ab80246f879ca9af0aa2fafd4bd1b`, all three actual saved CLI comparisons were recomputed in serial-default mode against the reviewed current implementation and discipline bindings. All three result JSONs and six rendered SVGs are byte-identical to exact prior main `77a457e52ed91498c00b811cfe4cc292676625b9`. The new bundle and document identities and fresh execution timings are in the [proof receipt](proof-receipt.json). Authored designs, stages, defaults, rainwater geometry, native schedules, containment dispositions and whole-route hold are unchanged. Superseded receipt evidence remains recoverable from the exact prior main object, not used as a current substitute.
