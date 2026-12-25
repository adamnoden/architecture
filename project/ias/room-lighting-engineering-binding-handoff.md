# IAS room lighting — engineering-document binding handoff

**HOLD on shared reviewed binding refresh and exact-head hosted health.** This record is a
private admission and retained-stage replay diagnosis with a coordinated replay plan,
not a shared source refresh, full native/hosted admission, physical acceptance or permission to merge.

## Owner and scope

The protected failure at [#1877](https://github.com/adamnoden/architecture/pull/1877),
head `d622088eae1cdcbed010188f3c53ae43a256e5de`, tree
`a5c1971f0a1eb71d25fafa52564ed75003d0d440`, was checked against live main
`0d9940a84ae897f5909cb67131e751c83dec3f4a`. All 271 existing implementation
entries in the saved documents matched main. The IAS candidate added eight admitted
implementation paths; there was no changed or removed old entry. The ordinary binding guard
is correct and stays in place. The same rule must apply to any further IAS implementation
additions: re-read the final exact integrated tree; the historical eight-entry result below
must not be passed off as the final head.

- Hosted run [51782309087](https://github.com/adamnoden/architecture/actions/runs/51782309087):
  finite/editor job [160084327901](https://github.com/adamnoden/architecture/actions/runs/51782309087/job/160084327901)
  rejected the actual working-house `--bundle` at `prepareEngineeringDocument`.
  Publication [160084327809](https://github.com/adamnoden/architecture/actions/runs/51782309087/job/160084327809)
  and full-repo [160084327608](https://github.com/adamnoden/architecture/actions/runs/51782309087/job/160084327608)
  rejected at `project/ias/studies/crafted-study-eye-level.mjs:14`.
- `engineering-document.ts` recursively enumerates all non-test TypeScript within
  its implementation roots (including current-design assemblies); an opt-in
  method is intentionally bound even if the old document requests none of its stages.
  Do not narrow that enumeration, edit the guard, or relocate implementations to escape it.
- Precedent: [mutation audit](../ccr/mutation-audit-result.md) and
  [coupled comparison integration](../ccr/coupled-comparison-integration-result.md),
  including [#1694 coordination](https://github.com/adamnoden/architecture/pull/1694#issuecomment-7476596113).
  They re-read the eight shared documents under coordinated source ownership,
  preserved authored choices, then replayed native comparisons and dependent receipts.
- The IAS generation 41 lease is not a shared CCR/RWT/HAD source licence.
  The [RWT generation 17 sole-writer coordination](https://github.com/adamnoden/architecture/pull/1877#issuecomment-8065893202)
  and [IAS acknowledgement](https://github.com/adamnoden/architecture/pull/1877#issuecomment-8065989249)
  allocate the shared refresh to RWT's nominated writer. The writer subsequently
  [confirmed the mandatory removable Study-bay document and its actual plate replay](https://github.com/adamnoden/architecture/pull/1877#issuecomment-8066663447).
  No competing edit of saved
  documents, coverage watch or other commanders' evidence from this IAS branch.

## Exact historical read-only finding

The following paths relative to `compiler/reference-house/current-design/assemblies/`
were the eight new fingerprint entries at d622088e. Their values are Git blob identities,
not a new source-coverage family or a stage result.

| Implementation | Git blob |
| --- | --- |
| room-lighting-drawing.ts | ad2d7bbb0f74b90c01879bf6fb5faa182101c55b |
| room-lighting-fitted-station.ts | e957850384e0aac73f4567a3b8af0bfad0fee52d |
| room-lighting-hall-access.ts | 63d316e6c6ab6d3a5110ca94a0bf17aa28eda9d0 |
| room-lighting-low-station-drawing.ts | 4aa1a9bd158e8e94f3fb3a4c07461dd4d06a7524 |
| room-lighting-occupied.ts | 9ee365c1bd39a23cb953c007992ac79caa799ed4 |
| room-lighting-photometry.ts | aaf43416dd11963ecda232177335e711c83dd17c |
| room-lighting-service.ts | 36d4a7ebdf4ff85af5890fa8741129928625dd2c |
| room-lighting.ts | dd902cfdd1b582821e156d579145063c11768c5c |

Eight private copied documents were tested with the ordinary synchronous
`readSteelPrecastDocument(design).bindings` source reader, which uses exactly the same
`sourceBindings` as the engineering-document admission, and then
`readEngineeringDocumentIdentity`, documented as the same admission and identity as
the heavy compiler **without running analysis**. Each original was rejected as stale;
each private reviewed substitution admitted. Its schema, design, all authored stages,
discipline bindings and authored-default bindings were deep-equal to its original.
Only eight implementation entries were added. No canonical file changed.

| Saved document | Original Git blob | Private trial semantic document digest |
| --- | --- | --- |
| project/ccr/studies/working-house-comparison.json | 763e600b559a53374d293292053835d375656451 | f27050673be78070b9cdfe49746d3c17707239d15d83fe06a931160b2b0df2ab |
| project/ias/studies/removable-study-bay/request.json | a7d559e4724832372b8e90060ce6e30d68f97b92 | f236f774ce00d1c5bea9b84f256e6c03b97cf78b64d5df83893a8a3ce553ea6a |
| project/had/studies/plant-exchange-operation/existing.document.json | 3e01552dd52dabdd9e59f83e0b4d9ff384afbd04 | 9f820330d3cfaec75c300739ad19b99e8b2ddcec2b2be1eadcdf82e1016b43ef |
| project/had/studies/plant-exchange-operation/failing.document.json | 055f6aecc45575306a87dabdd439a240881ae98a | e6edb9efb2e1456a0fa93f7d277723db195d8132930146d42f224678a3dca297 |
| project/had/studies/plant-exchange-operation/wider.document.json | 6b6478d9b126fd04bf2d1ce34958ad8dea513bff | b80dc485d5fc49a44b7dd596d09f863b4fefcf40d16b8a28f9663c8c0228fe1e |
| project/rwt/studies/failure-replay/existing.json | a331fe9549e74ac4e67598dc5af08422c8391129 | c45bbffa23339f108a6e0fec56d2694a7344facc8aacbafc9d1b16be4a482e02 |
| project/rwt/studies/failure-replay/higher-rims.json | 3b7d966e73652d58ba183ea70d21f5974dbdd451 | 6c3cfd3e414d6dbfcf89eb6d40f955fa8ca864a45a5857e92fef7006ae0ad906 |
| project/rwt/studies/failure-replay/low-rims.json | 69a7a449750cf1666cc00101223511108f433507 | d180ad6423fc36d7137d22a9999a08c38f879bd251d1957a74f8573eeea473af |

Common admitted historical plan digest:
`073ac3949a842baee9f81c2b0118df3a1872429013d800d9318477931c24488e`.
Common admitted historical source-bindings digest:
`fb8ec30e89da83529aa774fa733f47047ae421c73b88562ee802dd5b16f853ec`.

The saved working-house and removable-bay document stages are distributedFloor,
masonryFrame, upperRoofBearing, roofPitch, floorSection, studyRoomKit, studyLighting.
The removable trial's authored values are different and remain its own comparison.
The three HAD documents preserve their own roofPitch and inletSourceEnvelope
stages; the three RWT documents preserve their own eastGroundReceiving stage.
The bindings-only trial does not run any one of those stages.

## Generation 41 frozen implementation replay

After the independent review correction to worker/escape geometry, the two
additional implementation leaves were frozen and the same private reader was
rerun with `REVIEWED_IMPL_DELTA=10` in a **separate private checkout** of
d622088e plus the two exact methods. It completed successfully (exit 0).
The eight historical entries above remained byte-identical. The implementation
blobs were then rechecked against the published G41 checkpoint
`963cdb5f` / tree `430e063309116ef5470a048630ac7cf1812ecb8b`, whose remaining
candidate files do not change the observed implementation list. The two new
entries were:

| Implementation (same assembly directory) | Git blob |
| --- | --- |
| room-lighting-direct-fitted.ts | 596bf922882b0df75897543518ed7b2d31e592ae |
| room-lighting-direct-hall.ts | fff28ac7b5f8db53124155f8e99d30ae62930584 |

All eight originals again failed stale admission. Every private copy admitted
with the same design, stage values, discipline/default bindings and unchanged
old implementation entries, now 281 implementation entries total. The common
plan digest was unchanged, `073ac3949a842baee9f81c2b0118df3a1872429013d800d9318477931c24488e`;
the common new bindings digest is
`4ac0afe761234357522017852630f6847606d34047f43b8263ede2cf38dcbad4`.

| Saved document | Final Gen41 private trial semantic document digest |
| --- | --- |
| project/ccr/studies/working-house-comparison.json | d7d3cde2a792039ff0568a47aeaf500e9470cb7be7030500e25db7ca8f28d29c |
| project/ias/studies/removable-study-bay/request.json | 8bd07541dcb88ae662c511776eefbe401e1a9c66923bca25f1f5fa4504ce550e |
| project/had/studies/plant-exchange-operation/existing.document.json | db4b962c1c0f25b78c820f2dfce563a46db68b7fdd2bcf7b7b76c45610394c31 |
| project/had/studies/plant-exchange-operation/failing.document.json | cfe18fbb809077d6a0043a9bafd52d912cade62e61c2b69f246a1d6457991f89 |
| project/had/studies/plant-exchange-operation/wider.document.json | 7f11df38f38b7722127948b11df2075239331f738baeace017e2f6d2aec6b214 |
| project/rwt/studies/failure-replay/existing.json | f2d6a8697fcfb40c0500311478ae0cf3977a4bba2aff961df10b920a009f1cb6 |
| project/rwt/studies/failure-replay/higher-rims.json | ddb898f7fe1705ee8a6d687fee071c17563961e3212452945397b5795cfb9ce5 |
| project/rwt/studies/failure-replay/low-rims.json | e0c5a134abec4ba4930c71396feb699e8ffdb8186157d743d39b7a7de8a6c09f |


This proves the exact frozen implementation binding surface, not that any
subsequent join or edited method has been checked. Repeat on the actual joined
head; the sole writer must still coordinate the saved document refresh and
remaining actual stage/artifact replays below. The local private reader
receipt was written outside the shared checkout; no canonical saved JSON was
modified. An intermediate ten-entry replay before the corrected hall geometry
is superseded and is deliberately not reported as final evidence.

## Read-only reproduction / final refresh input review

In a clean exact candidate checkout, before a shared refresh, the following
command writes only to a new private temporary directory. For the historical
d622088e candidate, use the d622088e checkout itself. For any later join, set
`OLD` to the exact saved-document baseline and `REVIEWED_IMPL_DELTA` to the count
actually reviewed on that candidate, **not** a presumed eight; inspect all printed
new paths and verify their content against the candidate tree. Do not run this
against a changing worktree. A changed old implementation or discipline is a
review stop, not a reason to weaken the assertion. Do not commit these copies.

```sh
OLD=d622088eae1cdcbed010188f3c53ae43a256e5de REVIEWED_IMPL_DELTA=8 \
node --import tsx --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { execFileSync as gitExec } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sha256SemanticFingerprint as digest } from './compiler/core/identity.ts'
import { readSteelPrecastDocument, readEngineeringDocumentIdentity } from
  './compiler/reference-house/current-design/engineering-document.ts'
const git = (...args) => gitExec('git', args, {encoding:'utf8'}).trim()
const paths = [
  'project/ccr/studies/working-house-comparison.json',
  'project/ias/studies/removable-study-bay/request.json',
  ...['existing','failing','wider'].map(n =>
    'project/had/studies/plant-exchange-operation/'+n+'.document.json'),
  ...['existing','higher-rims','low-rims'].map(n =>
    'project/rwt/studies/failure-replay/'+n+'.json')
]
const directory = mkdtempSync(join(tmpdir(),'ias-reviewed-bindings-'))
const data = []
for (const path of paths) {
  const old = JSON.parse(git('show',process.env.OLD+':'+path))
  const next = readSteelPrecastDocument(old.design).bindings
  const extra = Object.entries(next.implementations)
    .filter(([p]) => !Object.hasOwn(old.bindings.implementations,p))
  assert.equal(extra.length, Number(process.env.REVIEWED_IMPL_DELTA))
  for (const [p,b] of Object.entries(old.bindings.implementations))
    assert.equal(next.implementations[p],b,p)
  for (const [p,b] of extra) assert.equal(git('hash-object',p),b,p)
  assert.deepEqual(next.disciplines,old.bindings.disciplines)
  assert.deepEqual(next.authoredDefaults,old.bindings.authoredDefaults)
  assert.throws(()=>readEngineeringDocumentIdentity(old),/Stale engineering/)
  const trial = {...old,bindings:next}
  assert.deepEqual({...trial,bindings:old.bindings},old)
  const identity = readEngineeringDocumentIdentity(trial)
  assert.equal(identity.digest,digest(trial))
  const file = join(directory,path.replaceAll('/','__'))
  writeFileSync(file,JSON.stringify(trial,null,2)+'\n')
  data.push({path,extra,oldDocumentDigest:digest(old),identity,file})
}
writeFileSync(join(directory,'receipt.json'),JSON.stringify({
  scope:'identity-only-stale-rejection-and-reviewed-copy-admission',
  old:process.env.OLD,head:git('rev-parse','HEAD'),
  tree:git('rev-parse','HEAD^{tree}'),data
},null,2)+'\n')
console.log(directory,data)
JS
```

This is an admission witness, not a script to rewrite engineering documents.
It uses the observed binding, not the stage defaults from the steel/precast reader.

## Actual private retained-lighting stage replay

In that same private checkout only, the admitted working-house JSON was copied
into its saved-document position. The single working-house watch in the private
source-account copy was then updated to that actual file's Git blob. No other
of the eight private substitutions was applied to the checkout. The private
auditor reported **zero findings**; all discipline-family identity digests were
exactly equal to the old document's discipline bindings.

| Private input | Original | Reviewed trial |
| --- | --- | --- |
| Working document Git blob | 763e600b559a53374d293292053835d375656451 | 8fa9f3f2e516503f3b8e993e66287f649b829f87 |
| Working document SHA-256 | a4b90c88b5bf2db2fe0a87cf5ef2ed8c6c948e9872aaebb05add9236d266466a | da4afe5629663dff0396c288ea0ba0e40c0357735ab8fc6a51e6d0c4cb95fe74 |
| Source account SHA-256 | c7decbbbb89ebbcbf4541aa05756625c26cec089eac1ea9f0fd555db0907277d | 610c63965451939a3ea6bc0c9d84ecc026d1f7e3e657eea8d523d74a3b4bdc07 |

The actual `node --import tsx project/ias/studies/first-lighting-whole-cut.ts --write`
completed successfully and ran the existing Study room-kit and whole-cut
geometry methods, not a synthetic receipt rehash. The result JSON was deep-equal
to the d622088e saved receipt after restoring only `source.savedDocumentDigest`
(the old digest `1793eca6b81361bc9dac5018b9acdd76f1600c78731d60f52f0a0ae01f2310fa`,
new `d7d3cde2a792039ff0568a47aeaf500e9470cb7be7030500e25db7ca8f28d29c`).
Its file SHA-256 changed from
`fb36209d9cc86f5bc35e612b8a67ae5264abe0847bed124fa8127f961fc0e55c`
to `6e949bfc49e88fccee4c91cbf4c996c030697855159d233da06e8f7d5e668d00`.

The verdict remains **NECESSARY_WHOLE_CUT_GEOMETRY_REJECTED**:
81 phases, 11 failed phases at `wall/study-L-north`, maximum analytic
cut residual 0 mm. A successful replay says the negative result is preserved,
not that the operation is physically demonstrated.

The subsequent actual `node --import tsx project/ias/studies/first-lighting-lining.ts --write`
also completed successfully. It rederived the Study room kit, lining method
and matched failure controls. Its result JSON was deep-equal after restoring
only the same `source.savedDocumentDigest`; no geometry, diagnostic, qualified
status or authored comparison changed. File SHA-256 changed from
`93697eab2f8a045ff4457fbe40876781827c9a35b5a73eafc59994e19c12405a`
to `55e597f864e3d6803c39f3f7b70343604fe6a0af08c59c5921d565a8b0a1d9f4`.

| Retained lining SVG (in project/ias/studies/) | Identical byte size | Identical SHA-256 |
| --- | ---: | --- |
| first-lighting-lining.svg | 13342 | bb7ad517143b09be0e0eca531a8e3fa728794459530cb76a2e47b62dd97b9127 |
| first-lighting-lining-normal.svg | 13310 | 0fb22508750c48048bb2c76bb854df0b856ad3d915f09ad1759d47c11bb365fd |
| first-lighting-lining-land.svg | 13814 | 4ea9f350c52260d258b336214a1445c0e8be6ea06098139e65baba06705c026b |
| first-lighting-lining-reserve.svg | 13747 | da0272b8aed01d3a44d6b28b6416f37653a7c40e752454ed12e3aa941fc69f28 |


Normal-thickness case remains negative, the short/long land and additional
reserve negative controls are retained, and both narrow/oversize body
controls remain rejected for the nominated comparison. The favourable
unadopted geometry remains a reservation, not supplied hardware, support,
seal/fire/air/acoustic or physical-operation qualification. Both executed
producer writes occurred exclusively in the private checkout. The only
tracked private changes were the working document, its source-account watch,
and two result receipts; the four SVG bytes were unchanged.
The actual shared-writer replay on the final joined head is still required.

## Required coordinated actual replays

Only the nominated shared writer should apply reviewed copies to the shared
eight inputs, after assessing applicability and final exact source identities.
Use a separate coordinated integration branch, preserving the authored payload
and existing accepted/held/rejected status. Record the exact base, source
identity, full implementation delta and command outcomes.

1. **Source account.** The existing `project/ccr/studies/source-coverage.json` has
   a Git-blob watch for `project/ccr/studies/working-house-comparison.json`.
   Refresh that single affected watch after the reviewed working document
   changes; it is not an authored discipline-family input. Run
   `node --import tsx project/ccr/studies/source-coverage.ts` (zero findings),
   `node --import tsx --test project/ccr/studies/source-coverage.test.mjs project/ccr/studies/source-consumers.test.mjs`,
   and re-read all eight actual document identities. Confirm the refreshed source
   account has not silently changed their discipline bindings. If another
   source/family changes as part of the joined branch, assess it separately.

2. **IAS retained comparison.** Run the existing producers (do not overwrite
   geometry just to make a check pass):

   ```sh
   node --import tsx project/ias/studies/first-lighting-whole-cut.ts --write
   node --import tsx project/ias/studies/first-lighting-lining.ts --write
   node --import tsx project/ias/studies/first-lighting-whole-cut.ts --check
   node --import tsx project/ias/studies/first-lighting-lining.ts --check
   node --import tsx project/ias/studies/crafted-study-eye-level.mjs --check
   node --import tsx project/ias/studies/adaptable-study-lighting.mjs --check
   node --import tsx project/ias/studies/removable-study-bay.mjs --check
   node --import tsx project/ias/studies/study-lighting-occupied-section.ts --check
   ```

   Compare `first-lighting-whole-cut.results.json` and
   `first-lighting-lining.results.json` with the exact pre-refresh copies:
   only `source.savedDocumentDigest` should change; require all four
   `first-lighting-lining{,-normal,-land,-reserve}.svg` bytes identical.
   The held occupied lighting results, rejected replacement operation,
   movable/free-standing and other predecessor receipts remain as authored.
   Stop on any unexpected changed geometry or verdict.

3. **RWT ordinary CLI.** Run all three genuine saved-input bundles from
   [failure replay instructions](../rwt/studies/failure-replay/README.md):

   ```sh
   for name in existing higher-rims low-rims; do
     node --import tsx scripts/compile-current-design.ts --bundle \
       "project/rwt/studies/failure-replay/$name.json" > "/tmp/water-$name-bundle.json"
   done
   ```

   Compare each extracted `engineering.eastGroundReceiving` JSON and its
   `planDrawing` and `drawing` rendered with
   `renderDrawingSceneV2Svg` (nine exact result/artwork outputs).
   The statuses remain respectively `withheld`, `within-declared-comparison`,
   `rejected`; retain ordinary/high spill separation and whole-route hold.
   The nominated RWT writer then records actual commands and identity changes in
   `proof-receipt.json`, including the source-account blob and three actual saved
   document file SHA-256s. Preserve case/result/artifact digests if proven equal;
   preserve historic execution baseline separately from the newly replayed joined
   tree. No invented stage, event, timestamp or hosted pass.

4. **HAD ordinary CLI.**

   ```sh
   for name in existing failing wider; do
     node --import tsx scripts/compile-current-design.ts --bundle \
       "project/had/studies/plant-exchange-operation/$name.document.json" \
       > "/tmp/plant-$name-bundle.json"
   done
   ```

   For each, take `engineering.plantExchangeReview`, write its `reviewSvg` to
   a private SVG and compare it byte-for-byte with the owning SVG; compare
   `JSON.stringify({...review,reviewSvg:undefined},null,2)+'\n'` to
   the owning `*.review.json` bytes. All six must be identical for identity-only
   refresh. Verify the existing/wider load geometry checks and failing short
   deck rejection, with `HOLD_ON_NAMED_EVIDENCE`, no installed or complete-operation
   acceptance. After actual replay the nominated writer coordinates HAD's
   `manifest.json` file hashes / replay record, including SHA-256 of the
   current source account, retaining the historical integration baseline.
   A freshly computed hash by itself is not a new HAD operation.

5. **Drawing development dependency audit (no publication PDFs).** The
   SW200 drawing-offensive detail producers consume the working document.
   In a controlled copy:
   `node --import tsx publication/specimens/drawing-offensive/detail/produce.mjs`
   regenerates the five SVGs and `source-receipt.json`; require byte-identical
   SVGs and only the working-document hash in that receipt to change.
   `node --import tsx publication/specimens/drawing-offensive/detail/replay.mjs`
   actually reruns the three scoped native cases, asserting 5 / 3 / −1 mm reserve,
   unchanged plan/stock/unrelated stages, and withheld inadequate-lift drawing.
   Compare `sw200-replays.json` allowing only exact new document/source identities;
   preserve the stage/output evidence itself. The dependent
   `hung-access.mjs --write` regenerates its comparison and depends on that
   first new source-receipt; own change is document identity and resulting receipt
   digest only unless there is a separately reviewed geometric change.
   `study-window-bay/study-bay-review-plates.mjs --write` similarly depends on
   the working-document identity. Verify with their `--check` modes and compare
   all views/quantities; do not rewrite historical plates or republish.
   The historical HAD pre-site folio `source-map.json` already pins the older
   working-document blob `e8c056b4eebd4bee4ddd8a3f0b10d04333f0efda` and
   deliberately rejects byte drift. It is not the active saved engineering
   document and must not be silently repinned to the new IAS candidate. If a new
   folio edition is requested, that is a separate HAD/Study whole-geometry review.

6. **Ordinary native gate and regression.** Run
   `node --import tsx scripts/compile-current-design.ts --bundle project/ccr/studies/working-house-comparison.json`
   to a private file, preserving unrelated stages; the historical identity-only
   witness above did not run it. Existing CCR validation commands in the
   [joined comparison result](../ccr/coupled-comparison-integration-result.md)
   cover composition, mutation audit, water failure, window replacement, plant
   exchange, Study trial, plan projection and Study room assembly; rerun those
   tests with `--test-concurrency=1`, as well as
   `project/ccr/studies/current-projection-witnesses.ts --check`.
   Replay the exact IAS positive/negative/edit tests and each candidate producer
   check independently; do not conflate a nominal result with occupied authority.
   Run `npm run typecheck`, `npm run test:repo`, and the unmodified protected
   finite/editor, publication, and full repository jobs on the actual joined
   head. Verify fresh canonical leases and coordinate with the sole refresh
   writer before any remote merge. A failed or missing native stage or protected
   result remains a hold.

This handoff deliberately contains no shared refreshed documents or newly
asserted physical acceptance. The executed proofs recorded here are the ordinary
identity-reader admissions, stale rejections and the two private retained-lighting
operation replays described above.
The shared staged refresh, remaining dependent replays and hosted health still
remain with the coordinated writer.
