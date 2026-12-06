# Drawing offensive — independent successor inventory

Inspected main: `fd28d0c56b6627352e990ebddee0397fd8c913f3`, 6 December 2026.
Role: read-only source inventory and independent FIRST source/facing verification. No drawing source changed. Live lease occupancy is the commander's separate responsibility.

## Decision

**KEEP FIRST as the one low-risk successor**, conditional on the ground exemplar using the same nominal PLT layout. Transfer only rules accepted after ground critique; preserve FIRST geometry and label source limitations.

| View | Owning chain | Disposition |
|---|---|---|
| FIRST | `compiler/reference-house/georgian/layout-revision.ts` → `layout-family.ts:180` → `book-composition.ts:23,46` | First successor: same nominal source, projection, wall and stair representation as ground |
| Principal section | `layout-family.ts:106,189`, `section-source.ts`, `book-composition.ts:53` | Defer: distinct roof/assembly/void semantics and BOOK 1:50 fold task |
| Front elevation | `layout-family.ts:39,202` | Defer: nominal joinery/five-bay face requires its own hierarchy judgement |

The release handoff is `docs/publication/architectural-plate-candidate-admission-and-handoff.md`; the current digital index is `project/plt/current-review-digital-closeout.md`. Both distinguish digital candidates from physical acceptance, final source reconciliation and drawing-publication-v2.

## Source boundaries

1. Current nominal PLT: `RH-LAYOUT-REVISION-02` / `RH-LAYOUT-FAMILY-02`; 12,000 mm square shell and 3,500 mm square court at x/y 4,250; five front bays, centred entrance. Ground and first are complete BOOK pair pages 2–3 at 1:100; WALL A2 is 1:50.
2. Historical DRW04/05/06 coordinates describe the former 12 × 10.8 m / 3.6 × 4 m court / four-bay house. Their representation authority principles remain relevant; those coordinates are not current nominal input.
3. `current-design/georgian-source.ts:42–67` explicitly provides the nominal snapshot. It excludes installed assemblies, structure, services and roof from that snapshot's authority.
4. `current-design/occupied-plan.ts:64–77` is a separate edited-wall comparison. Vertical coordination, recomputed room fit/services and architectural adoption are explicitly false. Its output is 1:75 and must not donate walls or the steel FFL to the nominal pair.
5. `project/control/nodes/publication.ts:78–104` retains PLT final preparation, owner design acceptance and print review as distinct canonical packets. Useful candidate work in this rush does not close them.

## Reproduction actually run

Node 24 + tsx direct imports from the pinned clone reproduced all four shortlisted nominal views at both scales without a write or render.

| Scene | 1:100 primitives | 1:50 primitives |
|---|---:|---:|
| GROUND | 381 | 381 |
| FIRST | 276 | 276 |
| PRINCIPAL | 170 | 172 |
| FRONT | 128 | 128 |

B5 scenes from `createBookPageScene(2/3,'b5')`: 176 × 250 mm, 1:100, 379/274 primitives after removing two review notes. FIRST has 33 source openings. `auditRevisionAccess('FIRST')` passed all eight room reservations using a 600 mm person on a 50 mm grid; courtyard shortcuts were disabled and carrying remained explicitly unverified.

No PDF, physical print, visual approval or source adequacy was inferred from these checks.

## Known graphic discrepancy

| Grammar | Cut / profile / primary / secondary | Label / note |
|---|---|---|
| DRW01B frozen publication tokens | 0.50 / 0.35 / 0.25 / 0.18 mm | 7.5 / 6.5 pt |
| Retained PLT candidate tokens | 0.42 / 0.28 / 0.20 / 0.14 mm | 7 / 6 pt |

`compiler/publication-drawing-v2/plt-candidate-tokens.ts` labels the latter a later screen-approved candidate grammar, not physical acceptance. PLT16/17 validators intentionally assert 6 pt notes. Compare and label the specimen basis; do not silently claim DRW01 compliance or change shared tokens to make a specimen pass.

## Independent FIRST/facing verification to run on the frozen transfer

1. Reconfirm selected ground and FIRST use the same pinned nominal inputs. Hash owning source files, not only family names.
2. Compare retained architectural primitives against independently generated baseline scenes after removing a single composition translation. Record every omitted/added/altered primitive by ID. Any geometry change needs source authority; role/style changes are separate representation decisions.
3. Verify FIRST still contains four bedroom fields, two en-suite reservations, family bath, walk-in, entrance void/bridge, same stair arrival/direction and authored openings. No occupancy/steel geometry may enter by similarity.
4. Check ground/FIRST share orientation, architectural scale, shell/court registration and physical line/type treatment. Mirror page offsets for binding, not model geometry.
5. Check the exported B5 facing pair and A2 pages at intended dimensions; measure shell and scale bars from vector output/PDF, inspect fonts, text bounds, small labels and the 12 mm binding exclusion on both pages. A screen crop cannot prove actual physical gutter loss.
6. Cold visual review judges whether the pair is worth keeping, separately from this source comparison.

Existing proof checks: `publication/specimens/plt16/validate.ts` tests current source/scene identities, pages, scales, Source Sans embedding/Unicode and text bounds. `publication/specimens/plt17/validate.ts` additionally checks facing composition/binding and section fold. These tests are references, not evidence that this rush's exports have run them.

### Independent comparator prepared

`successor-baseline.json` captures independently imported plan scenes and nominal-input digest from the pinned baseline. `compare-successor.py` compares a frozen candidate JSON against those scenes after one paper-space translation and reports geometry, text, omissions/additions and styles separately. The unchanged B5 FIRST control produced exactly +23.5/+28 mm translation, the expected `scope`/`clearances` omissions and no unexplained geometry change. A deliberate +1 mm door-leaf endpoint mutation was caught. This is a comparator check, not a candidate pass.

### Existing facing asymmetry to adjudicate

Measured source wall-region vectors, not an inferred screenshot:

| Baseline B5 page | Shell X extent | Shell Y extent | Inner shell clearance |
|---|---|---|---:|
| Ground / left | 29.5–149.5 mm | 48–168 mm | 26.5 mm |
| FIRST / right | 45.5–165.5 mm | 48–168 mm | 45.5 mm |

Both shells measure 120 × 120 mm (12 m at 1:100). Their Y registration is exact, but mirrored source-canvas offsets do not produce equal inner shell clearances because the source drawing is off-centre inside its 145 mm canvas. The chosen rush composition should set architecture registration deliberately. This is a compositional concern for cold review, not architectural geometry drift or a claim that the existing proof validator failed.

Smallest next task: accepted ground treatment → scoped FIRST transfer → independent fidelity/facing proof → visual verdict. No section/elevation implementation is in this lane.

## Frozen FIRST transfer — independent result

Writer source commit `179d7587aa640b03e4536df20f4e507e8a89cb9c`; candidate v3, FIRST B.

**KEEP at nominal source-fidelity scope.** Comparison against the independent pinned-main scenes found no changed architectural vector, no changed source text, and no missing source architecture. The six BOOK depth-dimension primitive changes reduce an annotation offset from 18 to 10 mm while preserving its model endpoints; the WALL north mark is repositioned as page furniture. Thirty style differences are the declared B treatment; scale and page furniture are replaced explicitly. The first-floor void, bridge, DN direction and all four source beds remain present.

BOOK uses ground shell X24–144 / FIRST X32–152, both Y48–168 mm: 120 mm shells at 1:100, equal 32 mm inner clearances on facing 176 mm pages. WALL uses matching X90–330/Y130–370 mm shells at 1:50. `first-independent-verdict.json` records hashes; `first-book-fidelity.json` and `first-wall-fidelity.json` preserve the complete difference lists. No PDF or physical-print approval follows from these vector checks. A later adapter regeneration must be compared to these frozen scenes.
