# North-loggia seat: independent verification

**Final scoped verdict:** prefer the C7300 geometric development direction. The15-case receipt reproduces, and the independent focused suite passes2/2 tests in66.951s. This establishes source-bound envelope/contact/route-allocation checks and explicit failures. Structural adequacy, installed buildability, signed roof actions and the lower positive tension route remain unaccepted. Full repository health also has the separate IAS source-receipt hold described below.

## Baseline and authority

Independent review began at `bed78169f6e509ba472f02a313d95fafaf35047e`. The verifier did not author the candidate, drawing or compiler implementation. This is internal digital challenge, not physical evidence or structural acceptance.

The ordinary compiler reproduced saved steel/precast `/10` case `57054e85b68ffb83e99426dbe73fd52dd24050ab9579665cee45f40ce71af596`, plan `073ac3949a842baee9f81c2b0118df3a1872429013d800d9318477931c24488e`, binding `419ba149a987df8d113b6c3053e162c546be97cd823225b725adccc861fa5bde` from `project/str/studies/steel-precast-upper-envelope-core.json` using `prepareCurrentDesignCompile`, `readGeorgianDesignSnapshot`, `readSteelPrecastCase` and `steelPrecastCase` with the saved settings. Exact source-object equality passed.

`upper-envelope-core-kernel.ts` explicitly describes an **unlocated stock-height budget**, not a receiving elevation. Its `actualVerticalGeometryAccepted` remains false. The compiled `completeSignedLoadEnvelope` remains false. The historical pin shoe at X4700/7300 and RC/band elevations is a different connection, not authority for these X7505.625 seats.

## Datum challenge

The raw HAD water-replan roof has eaves7100, pitch25°, total normal depth500.7 and vertical depth552.4613240245196. The steel/precast `/10` case raises FIRST from3450 to3800. `steel-precast-kernel.ts` explicitly carries the resulting350 shift to roof eaves7450 and ridge8440.903773579372. Neither raw HAD nor MAT's different covering family may silently replace that comparison datum.

X7505.625 originates in the predecessor **plan heel comparison**. It is not evidence that an existing HAD primary frame occupies that plane. Both candidates author a primary/support plane within the explicitly declared roof envelope. A is preferred for fewer added components, not because an existing frame at that axis has been established. Earlier member, secondary and bracing layouts are withdrawn at this changed support.

Using the source-owned `ringRoofHeight` law and the inherited HAD full-depth recipe gives these independently calculated **comparison** lower-field levels, before any additional purlin, connection, covering-family reconciliation or enclosure qualification:

| Footprint at X7505.625, Y8082.5 or11667.5 | Raw HAD minimum Z | `/10` translated minimum Z |
| --- | ---: | ---: |
| Centre only | 6702.585972312 | 7052.585972312 |
| 60×100 foot | 6679.270589404 | 7029.270589404 |
| 80×120 setting envelope | 6674.607512823 | 7024.607512823 |

A centre-only fit overstates the available lower-field level by23.315383mm over the100mm NS foot. This discrepancy was challenged and corrected during review; the350mm datum translation must remain explicit in the result.

## Independent receiving-plan challenge

The verifier intersected each trial rectangle with the actual disjoint native envelope-core cells from the ordinary compile, without importing the candidate's intersection method. Units are mm²; setting is added to each side of the60×100 foot.

| Setting | Complete rectangle | Court allocated area | Garden allocated area | Result |
| --- | ---: | ---: | ---: | --- |
| 0 | 6000 | 6000 | 6000 | Complete plan allocation |
| ±10mm | 9600 | 9600 | 9600 | Complete plan allocation |
| ±20mm | 14000 | 14000 | 13562.5 | Garden loses437.5mm² |

Complete plan allocation establishes neither contact at a selected Z nor resistance. The ±20mm case disproves an unlimited setting allowance at the garden T. The nominal lower east pad remains X7540.625: moving its roof load to X7505.625 introduces a35mm eccentricity, not an automatic aligned lower route.

## Existing regression boundary

On Node24.24.0, this command passed two relevant baseline tests in1.707s:

```sh
node --import tsx --test --test-name-pattern='eight disjoint|internal T retreat' compiler/reference-house/current-design-upper-envelope-core.test.ts
```

These cover conservation/disjointness, retained unqualified flags, plan ownership changes and unsupported clear-profile rejection. They do not test the proposed seat.

## Candidate verification

The verifier independently ran six cases through the ordinary `prepareCurrentDesignCompile` / `steelPrecastCase` API after its source bindings were refreshed. Each uses the saved `/10` settings plus the versioned `north-roof-seat-inputs.json` choice, rather than replacing the default `/8` settings silently.

Those initial six runs used the80mm-primary control. The final preferred fixture subsequently replaces that layer with200mm primary depth and raises the whole weather field132.405350275499mm, exactly the added120mm normal depth divided bycos25°. This explicitly preserves the checked underside while changing the weather line; it withdraws the old weather/drainage vertical join. Final verification must cover the deeper-primary-without-rise failure and this explicit raised alternative, rather than claiming an80mm frame has earned structural adequacy.

| Replay | Changed input | Independent result |
| --- | --- | --- |
| A | Versioned candidate | Geometry true; minimum web after setting12.607512823mm against10mm reservation |
| Shifted comparator | Offset−35→0mm | Geometry false; garden same-portal setting allocation lacks3375mm²; complete head lacks4900mm² of same-portal allocation |
| Deeper profile | Receiver150→160mm | Geometry false; remaining web2.607512823mm |
| Lost restraint | Uplift restraint false | Geometric fit unchanged; restraint false and explicit missing-restraint diagnostic |
| Closed installation | Open roof→under closed roof; lift25mm | Geometric fit unchanged; installation false, clearance−25mm |
| Excess setting | Each-side allowance10→20mm | Geometry false; garden lacks437.5mm² same-portal allocation, web7.944436241mm and foot exceeds head |

The lower receiver allocation is distinct from the union of all available core stock. Stock belonging to the adjacent internal wall cannot silently establish transfer into the named portal. This was challenged during implementation and the final kernel checks both quantities.

The separate adjudication lane additionally reported an ordinary-compiler source mutation with the final200mm-primary/132.405mm-rise choice unchanged: lower wall core327.5/337.5/317.5/300mm recomputed east reactions X7540.625/7538.125/7543.125/7547.5 and paired seats X7505.625/7503.125/7508.125/7512.5. The last two garden heads lost350/962.5mm² of same-portal allocation despite complete9600mm² heel stock; court geometry and web depth remained unchanged. This result is attributed to that independent lane, not represented as another run by this verifier. It demonstrates a genuine source edit propagating through pad/seat placement and receiver rejection.

For every case, `structuralAdequacy` and `buildabilityAccepted` remained false. The nominal rigid-bed **unit-action comparator**, excluding block weight and real bedding/plate stiffness, reproduces contact13096.613163588/13125mm² and peak0.157623605660MPa per1kN. `resistanceAccepted` remains false. A declared restraint boolean establishes neither restraint dimensions nor a positive lower tension path.

Repeat the independent replays without writing source or saved receipts:

```sh
TSX_DISABLE_CACHE=1 node --import tsx --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepareCurrentDesignCompile} from './compiler/reference-house/current-design/compile.ts'
import {readGeorgianDesignSnapshot} from './compiler/reference-house/current-design/georgian-source.ts'
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const compiler = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const base = (await compiler.readSteelPrecastCase()).comparison
const saved = read('project/str/studies/steel-precast-upper-envelope-core.json')
const a = read('project/str/studies/north-roof-seat-inputs.json')
const cases = [
  ['A', a, true, true, true],
  ['shift', {...a, offsetFromEastPadXMm:0}, false, true, true],
  ['deep', {...a, receiverDepthMm:a.receiverDepthMm+10}, false, true, true],
  ['restraint', {...a, upliftRestraint:false}, true, true, false],
  ['closed', {...a, installation:'under-closed-roof'}, true, false, true],
  ['setting', {...a, settingEachMm:20}, false, true, true],
]
for (const [name, northRoofSeat, geometry, installation, restraint] of cases) {
  const r = await compiler.steelPrecastCase({...base, settings:{...saved.settings, northRoofSeat}})
  const q = r.northRoofSeat
  assert.equal(q.geometryScreen, geometry)
  assert.equal(q.installationScreen, installation)
  assert.equal(q.restraintProposed, restraint)
  assert.equal(q.structuralAdequacy, false)
  assert.equal(q.buildabilityAccepted, false)
  console.log(name, q.seats.map(s => ({web:s.minWebDepthAfterSettingMm,
    missing:s.unallocatedAreaMm2, headMissing:s.receiverUnallocatedAreaMm2})), q.diagnostics)
}
JS
```

The piecewise roof-extrema method also survived an independent deterministic dense-grid challenge: seed4321, Numerical Recipes32-bit LCG,150 rectangles with centres100–11900mm and dimensions10–6010mm, sampled31×31 each. Its computed minimum was never above any of144150 independent `ringRoofHeight` sample levels, including hip/ridge crossings. This is a numerical adversary, not an analytical proof or physical validation.

The final12-case checkpoint passed independently: **2 tests passed,0 failed,71.452s**. The first test (67.118s) recomputes the published receipt and checks exact equality, exercises three existing `--steel-precast` CLI replays against the same API results, and restores the unsupported null baseline. The second (3.668s) rejects injected actions, missing geometry and missing owning core source.

```sh
NODE_OPTIONS='--max-old-space-size=768' node --import tsx --test compiler/reference-house/current-design-north-roof-seat.test.ts
```

Run this as the sole heavy process. Earlier parallel/uncapped runs failed at file level, and the simultaneous writer observed OS exit137; serial768MB heaps resolved that runtime pressure without changing the calculations or assertions. A separate transient stale-binding failure during implementation correctly rejected mixed source versions. No uncapped/parallel failure is claimed as a pass. This is the12-case checkpoint before the further C7300 comparison; changed C inputs require new verification.

## Drawing and assembly review

The A3 section was visually inspected at `/tmp/north-loggia-seat-section.png` during development. It visibly distinguishes the stock-budget line, actual candidate head, tapered transfer envelope and schematic positive tie; the source-bound result must regenerate its final labels and receipt path. Plate/weld dimensions and the lower tension interface remain unqualified.

Both final section and load-path PNGs were subsequently inspected after regeneration from the compiler receipt. They identify the200mm primary,132.41mm extra whole-field rise, authored support plane,150mm head, correct3679.6mm portal top/3689.6mm masonry base, open court-eave/hip/cleat duties and schematic tension route. The full-height drawing does not invent a lower ground anchor. A direct check of the canonical FIRST arch register found no court/north aperture crossing X7505.625 at either cut.

The first low-side tool implementation began flush with the cross-wall core and checked only internal wall finishes. The verifier challenged that false-clear possibility: the roomside cross-wall finish projects beyond the core. The revised versioned30mm Y stand-off moves the actual box to court Y8182.5–8322.5 and garden Y11427.5–11567.5. The low/west60×140×80mm box has X7450.625–7510.625, Z6800–6880. It nominally clears the divider finish at7525.5 by14.875mm and the authored C-O70 ceiling finish at6900 by20mm, leaving4.875/10mm after the single10mm setting allowance. These are geometric reservations, not verified tools, gripping, covers or maintenance operations.

A provisional claim that the tool reservation clashes with the176mm protected ceiling was challenged: a Z overlap alone is insufficient, because the protected closure's actual plan domains exclude the seat cut. The actual private-zone closure and complete roomside operation must be located before claiming access or a collision. Open-roof assembly can pass its stated geometric sequence while installed dry-side service access remains unknown.

A fixed tapered heel shifted in Y does not automatically keep full contact with the sloping primary. The ±10mm shift changes the fitted height by4.663076582mm. Survey and fabricate to the installed position, or qualify a real adjustment/bedding method; the result explicitly withholds fixed-taper contact after setting. Digital web-stock fit, structural resistance and buildability remain three separate conclusions.

## Further C7300 challenge

After the12-case checkpoint, the commander directed comparison C at X7300 with a140×140mm head to avoid A's court-eave/hip trimming problem. This is a further authored candidate, not acceptance of historical roof reactions. Its signed unit vertical transfer into the same ideal portal is7.809330629% west and92.190669371% east; its changed load allocation must be recomputed with actual current actions.

Independent source inspection confirms the nearest court FIRST window's clear right jamb is X7200. A140mm head at7300 starts7230, leaving30mm nominal/20mm after10mm setting. Arch-ring contact, load spread and thrust remain separate from this clear-opening comparison.

The verifier independently reconstructed that source arch: width1000, rise300 and radial ring215 give inner radius566.666666667, outer781.666666667 and current centre Z6083.333333333. Its extrados at head west edge7230 is6657.879047596,172.120952404 below the proposed masonry head6830. At the adverse west position7220 it is6666.945171611, leaving163.054828389mm. This proves no represented geometric interference; it does not qualify arch force redistribution, masonry load spread or receiver stiffness.

The existing compression-only contact method independently reproduces full19600mm² rigid-bed unit-action contact for140×140mm at[10,10]mm eccentricity, peak0.094752186589MPa and zero residuals. At[20,20]mm it reduces to17277.543009453mm² and0.145005857354MPa. Both retain `resistanceAccepted:false`; no material or structural acceptance follows.

The canonical MAT secondary rows are7750,8300,8850,9400,9875,10400,10950,11500 and12000. The first purlin joint at7750 is not the court eave itself; a joint-space check at one cannot qualify the other.

A further access challenge found the actual canonical weather room finish is27mm. A30mm tool stand-off from the cross-wall core leaves3mm nominal and **−7mm** after10mm setting. The earlier low-side tool screen, which checked internal finishes alone, cannot establish clearance from that cross-wall finish. C must increase the stand-off or fail the source-derived finish check. Its eventual tool screen remains distinct from an actual removable enclosure, selected tool and physical operation.

The C design now proposes50mm stand-off:27mm source finish plus10mm setting leaves13mm; the low tool remains10mm below the authored private-ceiling finish after setting. C avoids A's new hip-clearance repair/trimmer/post. It does **not** eliminate the inherited532.5mm primary end projection. That structural projection remains unqualified and is not an adopted exception to the owner's compression/cantilever constraint. An outboard bearing or a justified, qualified tail arrangement is a separate required decision before whole-house acceptance.

## Final C verification

At frozen code checkpoint `60a3db278d11b717d186a796bba59f6bcac91eec`, this independent command passed **2 tests,0 failures,66.951s** (62.690s and3.767s):

```sh
NODE_OPTIONS='--max-old-space-size=768' node --import tsx --test compiler/reference-house/current-design-north-roof-seat.test.ts
```

It recomputes and deep-compares the complete published15-case receipt, verifies ordinary CLI equivalence for no seat/C/unraised C, restores the null baseline, and rejects injected actions/missing geometry. The receipt SHA256 is `0fff6b8dccbab4ba5b5f161b5f827283d8d95d6f06494caeca9bd28ea5c374ec`. No baseline12-case result substitutes for this changed-input run.

The15 cases retain current unsupported state; A; plausible14mm sole; unraised200mm primary; deeper sole; displaced heel; lost uplift restraint; high/wide tool; closed-roof installation; full court-eave nose;317.5mm receiver-core change; inherited80mm control; preferred C; C's failing30mm stand-off; and unraised C. C is a serialisable versioned input in `north-roof-seat-inboard-inputs.json`, not a second calculation engine.

### Actual floor interface

The verifier then compiled C separately through the ordinary API, checked its roof-seat result exactly against the published C row, and checked its complete precast-floor semantic fingerprint against the unchanged control. Actual C case is `122aace851a510e1a66ff6172742d1b8ea8c41e5c721665868f82033ae146dbb`; floor fingerprint is `163de9288f9c48977671942e31179d177f0705a7825fbdab7073405b8c5661ff`.

| C140mm head | Head plan XYXY, mm | Nearest precast unit | Plan separation | After10mm setting |
| --- | --- | --- | ---: | ---: |
| Court | 7230,8012.5,7370,8152.5 | over-loggia/P1, northward fromY8210.4 | 57.9mm | 47.9mm |
| Garden | 7230,11597.5,7370,11737.5 | over-loggia/P3, endingY11539.6 | 57.9mm | 47.9mm |

There is no represented XY intersection between either head/body footprint and any precast unit. The nominal plank-end top3670 and proposed masonry base3689.6 give19.6mm Z separation. That alone would not defeat the25mm camber reserve; the demonstrated separation relies on the actual XY gap, not an optimistic vertical budget. It remains a bounded model fit, not an installed-floor survey or bearing/resistance proof.

Repeat that actual-C query after the focused suite, as a separate sole heavy process:

```sh
NODE_OPTIONS='--max-old-space-size=768' node --import tsx --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {northRoofSeatDocument} from './project/str/studies/north-roof-seat-replay.ts'
import {prepareCurrentDesignCompile} from './compiler/reference-house/current-design/compile.ts'
import {sha256SemanticFingerprint} from './compiler/core/identity.ts'
const read = p => JSON.parse(readFileSync(p))
const d = northRoofSeatDocument(), compile = prepareCurrentDesignCompile(d.design)
const request = await compile.readSteelPrecastCase()
const r = await compile.steelPrecastCase({...request.comparison, settings:{...d.stages.steelPrecast,
  northRoofSeat:read('project/str/studies/north-roof-seat-inboard-inputs.json')}})
const receipt = read('project/str/studies/north-roof-seat-replay.json')
const saved = receipt.cases.find(s => s.id === 'C-inboard-7300')
assert.equal(r.source.caseDigest, saved.caseDigest)
assert.deepEqual(r.northRoofSeat, saved.result)
assert.equal(sha256SemanticFingerprint(r.precastFloor), receipt.controlFingerprints.floorUnits)
for (const s of r.northRoofSeat.seats) {
  const b = s.receiverBoxXYZXYZMm, rect = [b[0],b[1],b[3],b[4]]
  const gaps = r.precastFloor.units.map(u => ({id:u.id,
    gap:Math.max(rect[0]-u.rect[2],u.rect[0]-rect[2],rect[1]-u.rect[3],u.rect[1]-rect[3])}))
    .sort((a,b) => a.gap-b.gap)
  assert.ok(gaps.every(u => u.gap >= 0))
  assert.ok(Math.abs(gaps[0].gap-57.9) < 1e-7)
  console.log(s.id, gaps[0], 'after setting', gaps[0].gap-10)
}
JS
```

## Separate integration hold

Whole-repository health is not established by roof geometry tests. The verifier independently read and normalised `project/ccr/studies/working-house-comparison.json` with `readEngineeringEditDocument`: its semantic digest is `322c29e9b7ac35196650dfe09dea1601859d064dddd61558bb822c64e6175f55`. Both `project/ias/studies/first-lighting-whole-cut.results.json` and `project/ias/studies/first-lighting-lining.results.json` still record `ffb5d3226fea5a9dcfe55481c1cdd59458334037271285575c362450bab6ccd7`.

This is a concrete downstream source-identity hold, separate from the roof's physical limitations. `IAS-ROOM-LIGHTING` has a live generation28 owner on PR1750. The commander handed over narrowly scoped regeneration in comment7638178375; this verifier made no IAS edits. Retain that ownership boundary and do not claim full health green until its actual receipt propagation and validation complete.
