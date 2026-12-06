# Study rail and local release — candidate

**Basis:** `fd28d0c56b6627352e990ebddee0397fd8c913f3`, occupied SW200 working-house comparison. This is a development drawing, not a workshop specification or adopted graphic standard.

## Reproduce

From the repository root, with the locked dependencies installed:

```sh
node --import tsx publication/specimens/drawing-offensive/detail/produce.mjs
node --import tsx publication/specimens/drawing-offensive/detail/produce.mjs --check
```

The producer calls the ordinary `prepareCurrentDesignCompile(savedDocument.design).studyRoomKit(savedDocument.stages.studyRoomKit, savedDocument.stages.distributedFloor)` path. It uses the resulting wall assembly and transition. Source receipts retain the controlling document and method hashes, selected component identity, full current wall schedule and diagnostic context. The additive `roomAssembly.releaseDrawing` projection in the existing owning assembly module supplies normal-layer boundaries and each face's installed, lifted and roomward envelopes. An invalid assembly returns a null projection and its ordinary assembly SVG is withheld. This is an allocation and motion result, not a qualified hardware profile.

SVG paper coordinates are millimetres. BOOK is 176 × 250 mm; WALL is portrait A2, 420 × 594 mm. The normal depth cut is 1:1; the retained window-return plan and local release fragments are 1:2. Gravity support and fixed/removable surface comparisons are explicitly schematic. Their positions and diagram box sizes are not physical component dimensions.

The drawing uses the existing DRW-01 line/type tokens and the existing Source Sans 3 publication family mapping. This changes no shared tokens, approved plate or publication machinery.

## Decisions and useful negatives

- **KEEP:** local head fragments at 1:2. The first attempt showed the complete 728.5 mm face at 1:10, making the 10 mm lift too small to read clearly. The revision retains the complete source face dimensions in the note and uses conventional breaks for the drawing crop.
- **KEEP:** show allocated depth, two-land support relationship, fixed protective return and a same-room fixed-face comparator separately. A detailed-looking hook would imply evidence that does not exist.
- **REJECT:** a literal fabricated hook, anchor or positive-stop profile. The current source supplies a 6.35 mm rail allocation, support relationship and local stop identity, not a fabrication cross-section.
- **REJECT:** using one 30 mm head pocket to release every wall row. The current room assembly gives each cassette its own 20 mm local pocket, 10 mm lift, 5 mm setting allocation and 5 mm reserve.
- **REJECT:** borrowing the old 158 mm G1 clearance. The saved SW200 wall-hung service comparison changes the older trial clearance to 33.58 mm. This drawing selects a different low south cassette, not the old 450 × 450 mm trial module. Neither clearance is transferred to it.
- **REVISE:** the first cut omitted its measured pack while describing the installed datum. The revised cut is explicitly through a hard land and includes the 0.50 mm local hard pack. It shows 26.85 mm installed depth against the 27 mm retained datum. Packing is not drawn or described as a continuous new liner.
- **KEEP:** fixed wainscot as the simpler comparator. Its continuous surface requires local repair rather than local cassette lifting. The comparison does not invent a fixing or repair specification.

## Source reconciliation

The nominal book plan and occupied Study are separate sources. The plan uses RH-LAYOUT-REVISION-02; the detail uses the saved working-house comparison and its SW200 room consequence. The latter retains the occupied south window centre at X2100, not the nominal X1800. Both are labelled rather than blended.

The historical baseline SVGs are copied verbatim from the pinned revision. `baseline-retained-rail.svg` is the earlier nominal trial; `baseline-retained-junctions.svg` includes the superseded top-head-pocket illustration. They are comparison evidence, not current cassette geometry.

The current SW200 compile returns 12 wall segments, 99 moving faces and 30 separate skirts. Its selected source face is `GROUND/G-STUDY/room-kit/wall/south/0/0/0`, 207.5 × 728.5 mm, complete oak envelope 10.5 mm and source mass approximately 1.03 kg. The distinct upper face is read from the same wall schedule, so its gap is not guessed. Source-facing stable IDs remain in the receipt rather than reader-facing plate labels.

## Boundary and smallest next task

The source gives two independent hard lands, an accessible local moulding/positive stop, 10 mm upward release and 40 mm roomward draw. It does not qualify the anchor, rail section, sealed collar, positive stop, actual hands/tools or loaded first rest. The permanent air plane, protected window returns, independently supported services, adjacent cassettes and cornice remain undisturbed.

The smallest mechanical next task is one occupied, loaded release witness for this exact scheduled face: select the actual rail/retainer/anchor interfaces, retain the 27 mm datum and independent protective boundary, then draw and test ordinary hand/tool clearance and a protected first rest. A fixed-face solution remains valid if that development fails. No owner appearance acceptance, physical printing, workshop approval or construction release is claimed.


## Checks actually run

- Ordinary `compileEngineeringDocument` nominal current-basis 10 / 12 / 16 mm lift test: pass, one test. Reserve is 5 / 3 / −1 mm; the plausible case changes release envelopes and retains stock/plan; the adverse case gives a named diagnostic and null release projection/SVG. This is a generic method check, not the SW200 room replay.
- Actual SW200 producer and deterministic `--check`: pass after source-coverage and saved-document binding reconciliation. No geometry or stage setting was changed by that reconciliation.
- Scoped SW200 saved-document replay is reproducible with `node --import tsx publication/specimens/drawing-offensive/detail/replay.mjs`. It uses the same saved SW200 design, source bindings and exact distributed-floor/Study choices, requesting those two stages and changing only the release setting in three sequential runs. The other five saved stages are not requested. Its receipt is `sw200-replays.json`; all three completed and passed: 10 / 12 mm retain the drawing with 5 / 3 mm reserve; 16 mm gives −1 mm reserve, a named diagnostic and null drawing. Stock, plan and the independent requested stage remain identical. A prior attempt to replay all seven stages was killed in the unrelated native floor-section calculation; it is retained as an execution negative, not as a structural verdict.
- A full TypeScript check was attempted and killed with exit 137 before diagnostics. It is not reported as a pass.
- One SW200 regeneration attempt timed out in the existing Python structural-renewal subprocess under concurrent runtime load. A subsequent ordinary rerun and deterministic check passed; no guard or timeout was changed.

The new check belongs to the existing assembly test file. No separate analysis engine, hardware qualification rule, token freeze, packet completion or production release is introduced.
