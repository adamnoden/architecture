# Independent drawing source audit

Audit baseline: `fd28d0c56b6627352e990ebddee0397fd8c913f3` (`origin/main` at startup, 6 December 2026). Read-only audit; no drawing source or canonical packet changed. Fidelity judgement is separate from visual judgement and physical inspection.

## Authority and non-mixing rule

| Basis | Owning source | Drawing consequence |
|---|---|---|
| Nominal book layout | `compiler/reference-house/georgian/layout-revision.ts:11–38`; accepted continuation in `docs/reference-house/layout-revision-02.md:19–22` | `RH-LAYOUT-REVISION-02`, 12 m square, centred 3.5 m court. Nominal envelope 417.5 mm and partition 125 mm are reservations, not selected fabrication thicknesses. |
| Coordinated nominal drawings | `compiler/reference-house/georgian/layout-family.ts:12–19`; book composition `book-composition.ts:5–7,46–50` | Current nominal BOOK source and mirrored page composition. Protected historical released drawings remain separate. |
| Occupied Study, current working comparison | `project/ccr/studies/working-house-comparison.json`; `project/ias/crafted-room-kit-result.md:3–9,38–44` | SW200 structural-room consequence, unselected. 136 floor pieces, 12 wall edges, 99 wall faces, 30 skirts. South opening remains occupied X2100, not nominal X1800. |
| Retained nominal room concept | `crafted-room-kit-result.md:9,44–58`; `crafted-study-convergence.mjs:8–17` | 140 mm room/144 floor pieces and older eight-edge schedule are historical comparison evidence; do not substitute for SW200 working room. |

The old PLT02 admission table describes its historical 12.0 × 10.8 m source (`architectural-plate-plt02-information-admission.md:6,53`), not the present 12 m square. Its rejection of unsourced internal door positions was correct at that time. The current nominal layout explicitly authors door positions/handing (`layout-revision.ts:25–35`); use those as candidate facts rather than perpetuating historical omissions. Neither source selects actual ironmongery, frame construction or threshold weathering.

## Nominal plan geometry reconstruction

All values below are world millimetres, north +Y, front south.

- Court: X4250/Y4250/3500×3500 (`layout-revision.ts:14`).
- Stair: X417.5/Y3832.5, envelope2400×4335, flight1100, well200, landing1635 (`:16`). Twenty172.5 rises, 300 going, floor-to-floor3450 are confirmed by `layout-revision-02.md:29–34`; not the older18-riser topology in PLT02.
- Ground rooms, walls and furniture are authored at `layout-revision.ts:17,19,21–23`. Do not use old `source.ts:18,23` room geography.
- Garden entry: centre6000/width2400 (`:28`). Court north and south doors centre6000/width2400 (`:30`). Internal current doors at `:33`.
- Nominal front opening axes derive from `source.ts:14`, [1800,3900,6000,8100,10200]. `revisionOpenings` retains applicable outer apertures via `layout-revision.ts:27`. Detail's occupied X2100 opening must not appear silently in this plan.
- Stair depiction consumes current stair primitives (`layout-revision.ts:44–45`). Add no fabricated handrail/string/nosing/guard profiles. Existing geometry is a candidate reservation and does not prove carrying, headroom or escape.

## Study rail / release reconciliation

| Apparent contradiction | Exact source | Disposition |
|---|---|---|
| Old 18 mm face +7 capture +2 fit versus current10.5 moving face | `workable-room-assemblies.mjs:48`; `study-room-assembly.ts:182–184` | Use current complete10.5 face. Retain old as labelled rejected/superseded comparison only. |
| One top30 mm pocket,25 after setting versus20 mm per-face pocket | `crafted-study-wall-transition.md:15`; `crafted-room-kit-result.md:31,52`; `study-room-assembly.ts:11–14,97–104,131` | Current whole-room schedule supersedes head-only release:20 pocket−5 setting−10 lift=5 nominal reserve. Cornice and adjacent panels remain independently fixed. |
| 450×450 trial face versus actual scheduled face | `crafted-study-wall-transition.json:20–24`; `study-room-assembly.ts:84–108` | Trial X2675–3125/Z1280–1730 is not an actual per-face schedule. Select actual current face by stableID and derive dimensions from it. |
| Historical G1 reserve158 versus current33.58 | `crafted-study-wall-transition.json:47–57`; current SW200 compiled `detail-source.json` wallTransition | Historical saved transition uses G1 lowerZ1898. Current wall-hung candidate reserves lowerZ1773.58; trial lifted top1740 gives33.58. Neither is hand clearance for the selected face. |
| Hook-like profile in existing SVG versus controlled rail allocation | `study-wall-transition-views.ts:26,35–39,55`; `study-wall-transition.ts:18–19` | Existing hook paths are authored rendering geometry; no hook dimensions are admitted. Draw6.35 rail/interface envelope, mark hook/profile/anchor/retainer geometry unresolved. ViewB depth is explicitly exaggerated, not measurable exact section. |

Current local mechanism (`study-room-assembly.ts:102–108,185–199`): hung face bears on two independent hard lands; each face has its own positive stopID. Undo local moulding and anti-lift screws from room, lift10 within its own pocket, draw40 roomward, support protected first rest; neighbouring faces, cornice, fixed returns, protective backing and service carriers stay. Narrow edge faces release forward on their own screws without lift. Source authorises this relationship, not exact hook section, anchor selection, screw/head/tool geometry, hand clearance, loaded motion or first-rest ergonomics.

Depth stack (`crafted-study-wall-transition.md:13`, `study-room-assembly.ts:182–184`):0.5 air plane+0.5 correction+6.5 board+6.35 rail+2 fitting+10.5 complete face=26.35 before measured pack.0.50 pack and±0.15 gauge/set uncertainty give26.70–27.00 total. The27 datum must not be relabelled a verified as-built tolerance. The30 mm fixed lap is a geometric overlap requiring seal/movement evidence (`crafted-study-wall-transition.md:9`). Retain both fixed wainscot and mineral opening returns as credible simpler comparators.

## Drawing specification checks

**Two graphic authorities must be labelled.** The original DRW01B v1 grammar below differs from current screen-approved but physically unaccepted `compiler/publication-drawing-v2/plt-candidate-tokens.ts:10–44`:PLT candidate strokes0.42/0.28/0.20/0.14 mm and label7pt/note6pt. `architectural-plate-plt03b1-wall-scale-review.md` explicitly advances that unchanged candidate grammar through screen review while retaining physical/token-freeze hold. Retaining the PLT family is legitimate as a controlled candidate comparison. Applying DRW minima in a local specimen is a scoped proposal, not an automatic change to the shared standard. Fidelity review must identify which family is used rather than silently treating the two as equal.

- DRW01B `:25–30`:0.50/0.35/0.25/0.18 mm physical semantic strokes, preserved across scale changes (`:39–43`). Essential linework must not fall below0.18.
- DRW01B `:150–154`:label7.5pt; note/marker6.5pt minimum. Metadata/provenance does not belong as dense drawing labels (`:156–178`).
- DRW01C `:43–57`:world geometry and paper notation independent; exact approved scales. BOOK plan1:100/WALL1:50 are current handoff choices.
- DRW01D `:88–105`:facing plans individually complete, same scale and orientation, comparable mirrored frame, outer folios; no unique information in gutter. `book-composition.ts:49–50` supplies the current mirrored placement.
- DRW01A `:45–60`:Caruso St John supports restraint and related view families; does not author construction certainty or copied office plotting. DETAIL clarity does not permit invented mechanism.

## Reproduction actually run

| Command | Result |
|---|---|
| `node --import tsx project/ias/studies/crafted-study-wall-transition.mjs --check` | PASS, exit0; retained nominal trial JSON/SVG byte-reproduced. |
| `node --import tsx project/ias/studies/crafted-study-convergence.mjs --check` | PASS, exit0; retained nominal144-piece joined outputs byte-reproduced. This does not validate SW200 by inheritance. |
| `node --import tsx --test compiler/reference-house/current-design-study-room-assembly.test.ts compiler/reference-house/current-design-study-structural-consequence.test.ts compiler/reference-house/current-design-study-oak-composition.test.ts` | PASS,19 tests,0 failures,69.888s. Includes width/material perturbations, opening-move invalidation, excess-lift/bad-reference rejection,SW200→180 recomputation and unchanged140 control, actual receiver invalidation, saved-document replay and deterministic joined outputs. |

No physical printing, aesthetic owner acceptance, fabrication qualification or external review is claimed. Frozen candidate fidelity review will be appended after writers supply exact revisions.

## First candidate fidelity review

### Nominal ground plan v1

Reviewed `wt-plan/publication/specimens/drawing-offensive/plan/prepare.ts`, manifest, sceneJSON and fourSVGs. Both alternatives retain the nominal current scene. Independent comparison regenerated `createRevisionScene(GROUND,100/50)` directly from pinned source, applied only the declared page translations (BOOK +2/+28 mm; WALL +0/−20 mm), and compared every retained architectural record including metadata/provenance while excluding the declared style fields. **All371 retained source records match in each of A/BOOK,B/BOOK,A/WALL,B/WALL.** A/B change roles/fills, no architectural coordinates. Captions identify nominal basis, provisional stair/openings and unearned technical acceptance.

Initial export falsifier found duplicate`title` and`desc` IDs(4 each) in B/BOOK from nested cropSVGs. Writer instructed to namespace or remove copied IDs and preserve accessible labelling. This is an export-integrity revision, not an architectural error. Insets are explicitly1:50 and do not add threshold construction. New DRW-minimum candidate tokens are recorded alongside smaller PLT baseline tokens; no shared freeze implied.

### Study detail v1

**REVISE.** Producer correctly selected an actual SW200 south face (`south/0/0/0`),207.5×728.5 mm, and used current20 mm pocket/10lift/40draw. No unsupported literal hook/anchor/stop profile was added. Three source-propagation/normal-geometry defects were sent directly to writer:

1. Normal cut literal layers end at26.35 mm while caption describes installed26.85 trial face. The computed`installed=26.85` was unused. Require either a clearly labelled unpacked allocation or an explicitly derived measured-pack construction.
2. Sequence fixed-plane line`xx−2.7` with face`xx…xx+10.5/scale` yields37.5 mm plane-to-face at1:10 and24 mm at1:5, inconsistent with27 datum. Require same source-derived normal positions in cut and every sequence state.
3. Return literal2600/2650/2620 must derive from`t.field` so an admitted opening move recomputes the drawing rather than preserving old coordinates. Full depth and text should derive from`a.layersMm`/`t.fitUm`, not copied constants.

These findings withhold fidelity approval pending regenerated revision. Cold visual verdict remains independent.

## Executable-source addendum: smallest owning change

The existing compiler already has the necessary ownership routes. Do not create a second drawing engine or use report snapshots as current input.

### Nominal plan

`current-design/compile.ts:23–53,375–378` owns `compileCurrentDesign(versionedDesign)` and returns nominal plans and scope diagnostics. `resolve.ts:8–27` binds the exact accepted Georgian source; contrast snapshots deliberately carry no discipline binding. `candidate-plan.ts` is the existing schema-driven altered-plan route and withholds rich room/stair/technical interpretations. The specimen should read a versioned`current-design/1` document, call the ordinary compiler and compose its scene. If WALL requires scale50, extend that existing plan route with a bounded supported scale parameter rather than bypassing it through a legacy current-global adapter. Preserve paper notation when changing geometric scale.

Three required ordinary replays: accepted current document→same nominal architecture; plausible saved opening edit→actual changed schematic aperture and rich/discipline claims withdrawn; malformed host/unsupported topology→explicit rejection. Do not promise that an arbitrary edited plan retains the rich nominal source's stair and furniture interpretation.

Independent ordinary CLI replay already run against pinned baseline (`node --import tsx scripts/compile-current-design.ts -`, JSON stdin, after ordinary`--read-georgian-source`):

| Case | Observed semantic result |
|---|---|
| Current document | exit0;`NOMINAL_PLAN_ONLY`;19 discipline bindings;381 ground primitives;35 stair marks;`TECHNICAL_OUTPUTS_OUTSIDE_SCOPE`;planDigest`073ac3949a842baee9f81c2b0118df3a1872429013d800d9318477931c24488e`. |
| Same versioned snapshot forked to`SPECIMEN-AUDIT-OPENING-EDIT`, south-window-0 centre+20 | exit0;`CANDIDATE_NOMINAL_PLAN_ONLY`;0bindings;297 ground primitives;0stair marks;`CANDIDATE_INTERPRETATION_LIMITS`;planDigest`dd3afc47c42bfcf724f137524cfa7e606b380bc3f4d25d60b075dea854c6b323`. |
| Same edit with host`GROUND/missing-wall` | exit1;`GROUND.openings[0].hostWallId: unknown wall GROUND/missing-wall`. |

These establish existing source-route behavior, not the yet-to-be-integrated specimen route. A trial with an invalid non-SPECIMEN sourceID first rejected at schema admission; the table uses the corrected valid ID so the intended geometric checks are actually exercised.

### Study release

`engineering-document.ts:648–650` consumes saved`stages.studyRoomKit` and`stages.distributedFloor`; `compile.ts:338–341` resolves the SW room and calls`compileStudyRoomKitProjection`; `study-room-kit-projection.ts:9–20` supplies room assembly, transition, plans, elevations and perspectives from one result. Existing`study-room-assembly.ts` already owns release parameters, layers, per-face geometry and diagnostics.

Smallest useful addition is derived local-normal layer boundaries and per-face installed/lifted/drawn envelopes inside that existing owning module, exposing dimensional geometry to both specimen and diagnostics. Paper placement and scale remain specimen responsibilities. Do not choose a hook, anchor, retainer profile or hand envelope. Keep first-rest geometry unqualified rather than synthesising a false location.

Use saved stage release10mm (existing),12mm (plausible change),16mm (deliberate failure). Ordinary`compileEngineeringDocument` replays must show reserve5→3→−1, motion recomputed, unchanged wall stock/plan controls, and failure diagnostic`IAS_ROOM_KIT_INDEPENDENT_RELEASE_POCKET_EXCEEDED` with release drawing withheld. Existing focused tests cover related behavior, but new output geometry needs its own semantic three-case replay. Any owning compiler modification requires canonical occupancy/lease verification; this read-only audit has acquired no such write permission.

### Detail v2 mechanical rereview

The revised cut now derives faceBack16.35 and faceEnd26.85 from current layers plus local0.50pack and labels the section through a hard land; return derives its actual raw/stop/lap coordinates. The local-head sequence uses the same normal core/face positions at1:2, an explicit break instead of an invented short cassette, and the actual upper neighbour21.5 mm head gap. These changes resolve the first normal-datum contradiction. The module move and ordinary replay still remain required by the addendum. Suggested source revision: remove the scaled dashed first-rest line because source does not specify a rest position, and interpolate pocket/setting/reserve in state notes instead of literal20/5+5.

## Final integration audit: owning release projection

Read-only inspection resumed against the detail writer's submitted module/test/producer. At this inspection the owning moduleSHA256 was`efe5e099c8c179c218e6228e51578e68c77037850130dde9a13bab4e1f1ae588`, testSHA256`4477f5e497558c52920d585d55094c40b7db0357418893cd16be5781d151255f`, producerSHA256`132a964ccb53fd0e70381b276bc4784e36e386aa7302bec1bdfa787db302889b`. These identify inspected bytes before final integration; the commander records the final commit and any later correction.

**Fidelity decision: KEEP the bounded development representation; retain verification hold until the full SW200 receipt is present.** The existing`study-room-assembly.ts` now owns`releaseDrawing`:normal layer bounds from the transition result, measured pack, core-face datum, and each actual scheduled face's installed/lifted/drawn normal-Z envelope. The selected source face remains207.5×728.5×10.5 mm, mass1.03169259375 kg, gravity10.120904344687501 N. The drawing consumes that result; fixed return coordinates consume`t.field`. The scaled first-rest line was removed, the first-rest position remains unspecified, and notes interpolate pocket/setting/reserve. Remaining literal values in the producer are paper placement, crop extent, break/symbol size or explicitly NTS comparison layout; no new house opening location or fabricated hardware geometry was identified.

The added ordinary saved-document test checks baseline10/plausible12/failure16 mm release,5/3/−1 reserve, envelope perturbation, identical installed envelope, stock/plan controls and negative-case null`releaseDrawing`/assemblySVG with the existing diagnostic. The full SW200 replay script preserves all seven saved stages, changes only the lift, compares stock/plan and unrelated stage result digests, and checks the same null/diagnostic behavior. The auditor did not rerun those expensive checks while the writer ran them. Receipt completion must be observed, not inferred from the script.

One bounded code concern was sent directly to writer and commander: access to`transition.fitUm.maximumStack.packUm` must narrow`admitted` first, because rejected gauge results omit that value. Rejected depth must preserve its diagnostic and null projection without relying on an undefined arithmetic intermediate. The attempted full TypeScript check exited137; it supplies no clean typecheck evidence. This concern requires explicit disposition in the final commit.

### Mechanical evidence still unresolved

- **Support and restraint:** actual rail/hook section and engagement; two hard-land geometry, substrate and edge distances; anchors/shear/tension, local bending and one-land-loss behavior; positive stop and failed/missing-retainer behavior. The face action is a demand, not capacity.
- **Face and materials:** complete10.5 mm cassette constituent identity, stiffness/warp/impact, attachment, wear edge and repeated release behavior. Proposed oak appearance is not a qualified fabrication method.
- **Permanent boundary:** sealed penetration/collar with both sides inspectable before concealment; actual movement-compatible30 mm overlap; head/foot/corner continuity and air-path performance after movement/removal. Existing window seal/support/drainage remain fixed.
- **Occupation and tolerance:** actual screw/tool/grip access,10 mm lift and40 mm draw with loaded face, protected first rest, and restoration on both lands in this exact furnished room. The±0.15 gauge/set trial and26.70–27.00 face interval remain process assumptions to test, not measured installation evidence.

Smallest viable next mechanical task: one complete occupied release witness for the named south face, with selected ordinary rail/retainer/anchor interfaces and full hand/tool/rest geometry inside the retained27 mm datum, followed by loaded fit/removal checks. If it fails, retain the credible fixed-wainscot comparator. Only Adam can supply the appearance choice and later physical BOOK/WALL verdict; neither is implied by internal fidelity or cold visual review.

### Final observed SW200 receipt and concern disposition

**Final fidelity verdict: KEEP at development-drawing scope.** The null/diagnostic failure behavior and same-source motion propagation are now evidenced by the completed ordinary compiler receipt, independently inspected by this auditor. The pack access now explicitly narrows`maximumStack.admitted`; a failed gauge yields no normal layers and null release projection. Complete moving depth derives from`Object.values(layersMm.movingFace)` rather than a repeated10.5 literal. No outstanding source-fidelity error was found in this final read.

The full seven-stage replay attempt was killed in an unrelated retained`floorSection` stage. It supplies no pass. The successful bounded replay uses the **same saved SW200 design, source bindings, exact distributed-floor choice and exact Study settings**, requesting two stages; five unrelated saved stages are explicitly not requested. This supersedes the earlier proposed seven-stage replay description above. It is not the older nominal room control. Ordinary compiler base manifests additionally contain plans, occupied services, selected water event and stair correspondence.

Receipt:`publication/specimens/drawing-offensive/detail/sw200-replays.json`,SHA256`be71ca0da505baa729c0a4d88ee8635ffd91d576a3802db2163f3e8075bfd83f`. Every receipt source-file hash matches the inspected saved working document.

| Same-source case | Observed output |
|---|---|
| Existing10 mm |`candidate-unqualified`,reserve5; selected face1.03169259375 kg and[1341,151.5,1548.5,880]; installed normal-Z[16.35,151.5,26.85,880],lifted[16.35,161.5,26.85,890],drawn[56.35,161.5,66.85,890];drawing present. |
| Plausible12 mm |same stock,installed face and mass;reserve3;lifted[16.35,163.5,26.85,892],drawn[56.35,163.5,66.85,892];drawing present. |
| Deliberate16 mm |same stock,plan and face;reserve−1;`geometry-rejected`;`IAS_ROOM_KIT_INDEPENDENT_RELEASE_POCKET_EXCEEDED`;null releaseDrawing and no assemblySVG. |

All three plan digests equal`cb944e7d52801f823fd6c10bed96dccf6c7419abc1f57e78deab5b9868bc8644`;all stock digests equal`7ee9451955932e52c01c4dceda89b40089e35cbbac381f6469caebc666906313`;assembly input digests differ across all three cases. The auditor independently asserted these comparisons, both movement differences, unchanged protection flags, negative withdrawal and source-hash match without rerunning the expensive compiler. The writer's log records all three completed ordinary runs and PASS. No claim is made that the five omitted stages were newly checked.

Final inspected moduleSHA256 remains`efe5e099c8c179c218e6228e51578e68c77037850130dde9a13bab4e1f1ae588`;producer`132a964ccb53fd0e70381b276bc4784e36e386aa7302bec1bdfa787db302889b`;scoped replay script`91923e6f3eee619daea6e9db6455fd4bc23a9deb291b0bfd762d7a86b3a079d0`. Mechanical evidence holds listed above remain unchanged. Full TypeScript health and physical print judgement remain separate evidence boundaries.

### Final ground/first fidelity after ordinary-plan integration

The plan producer now obtains the versioned nominal snapshot and calls`prepareCurrentDesignCompile(snapshot).plans({scaleDenominator:100|50})`, explicitly requiring`NOMINAL_PLAN_ONLY`; no rich historical fallback is permitted. Legacy calls remain only for the labelled comparison baseline. Compiler source commit`5738ee90` binds this route; scale support is a bounded change to the existing compile method, not a second plan engine.

Independent final comparison regenerated ground/first nominal source scenes from the integrated checkout and compared them with all six writer output sceneJSONs. Excluding declared style differences and source furniture, every architectural record matches exactly after the declared page translation. Ground BOOK A/B each match359 architectural records; ground WALL A/B each match371; first BOOK B matches254; first WALL B matches266. BOOK separately repositions12 source dimension annotations; their text and measured witness endpoints remain unchanged. First BOOK translates+10/+28 mm versus ground+2/+28 mm to produce the mirrored pair; WALL translates0/−20 mm. No geometry from the occupied SW200 detail enters either plan.

**Final source-fidelity verdict: KEEP B ground and first as a candidate pair, with A retained as comparison evidence.** This approves fidelity and the bounded transfer only; cold visual choice, PDF proof and owner physical judgement remain independent. The retired inset montage's duplicate-ID failure is a preserved negative rather than a hidden defect in the surviving plain-plan output.
