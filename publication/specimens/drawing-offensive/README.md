# Drawing offensive — review candidates

Baseline main: `fd28d0c56b6627352e990ebddee0397fd8c913f3`, observed 6 December 2026. Scope and exceptional candidate-node bootstrap: [#1677](https://github.com/adamnoden/architecture/issues/1677). This draft does not replace an approved plate, adopt a design, freeze shared tokens, integrate a manuscript or authorise printing. The nodes remain planned on this unmerged branch; no canonical packet has completed on main.

## Decisions

| Reading | Internal judgement | Consequence |
|---|---|---|
| Ground plan, quiet layered A | REJECT as lead; retain comparison | Better than the pale baseline, but less immediate architectural order than black cut B. |
| Ground plan, inset montage | REJECT | Two export attempts exposed overprinting/clipped content. The alternative is retained as negative proof, not described as a successful composition. |
| Ground plan, complete cut-wall B | KEEP as candidate | Preserve source-owned cavity voids, door operation and stair geometry; move overall dimension inside trim safety. |
| Facing first floor | KEEP as the one transfer | Same nominal source, scale, orientation and registration; independently checked against source. No transfer to sections/elevations in this rush. |
| Study cut and local release | KEEP as development explanation; HOLD mechanical completeness | Per-face pocket and local head fragments clarify the sequence. Seat, stop, anchors, seals and hand/loaded access remain unqualified. |
| Fixed wainscot | KEEP as simpler comparator | Same retained protective boundaries; continuous fixed face and local repair. No contrived complexity or inferior appearance assumed. |

The cold reviewer did not make the drawings. Source fidelity was reviewed separately. Fixed-resolution screen inspection is not calibrated monitor actual-size viewing or physical printing, and is not Adam's aesthetic acceptance.

## Two source bases

The plans use the versioned `current-design/1` nominal `RH-LAYOUT-REVISION-02` continuation: 12 m square, 3.5 m court, nominal assembly reservations. The detail uses `project/ccr/studies/working-house-comparison.json`, the unselected occupied SW200 Study: its pilasters, occupied window position, wall-hung service reserve and component schedule. They are labelled independently and never combined into a supposed coordinated house.

Historical DRW03–06 coordinates belong to a different house. Retained nominal Study trials are not the SW200 schedule. The old head-only release pocket and literal hook-like SVG profiles do not specify the current local mechanism.

## Methods and consumers

| Changed input or method | Owning implementation | Consumer / invalidation |
|---|---|---|
| Plan projection at 1:100 or 1:50 | Existing `current-design/compile.ts` and `candidate-plan.ts` | Ordinary `prepareCurrentDesignCompile(document).plans(...)`; specimen only composes its scenes. Default output is preserved. Unsupported scale or malformed host rejects; contrast plans withhold rich/technical claims. |
| Local normal layers and installed/lifted/drawn face envelopes | Existing `current-design/assemblies/study-room-assembly.ts` | Ordinary Study response and assembly renderer share `releaseDrawing`; rejected geometry gives null. The specimen projects that result instead of accumulating physical coordinates itself. |
| Candidate visual treatment | `plan/prepare.ts`, `detail/produce.mjs` | Paper composition and semantic roles only. No new wall, hardware, anchor capacity or physical trial is inferred. |

Source-account and saved-document identities are refreshed through the existing binding method after implementation changes. The design and stage choices are preserved. A new method fingerprint does not renew physical, professional or owner evidence. Exact checks and failed trials are in `audit/` and `proof/digital-proof-result.md`.

## Reproduce

Use the repository's locked runtime/dependencies. Source Sans 3 comes from the existing pinned TYP supply chain; proof export fails closed on font-file or embedded-family substitution. Inkscape, PyMuPDF and Poppler are required for PDF proof. No publication machinery is altered.

```sh
node --import tsx publication/specimens/drawing-offensive/plan/prepare.ts
node --import tsx publication/specimens/drawing-offensive/plan/validate.ts
node --import tsx publication/specimens/drawing-offensive/detail/produce.mjs
node --import tsx publication/specimens/drawing-offensive/detail/produce.mjs --check
node --import tsx publication/specimens/drawing-offensive/detail/replay.mjs
node --import tsx --test compiler/reference-house/current-design-plan-projection.test.ts compiler/reference-house/current-design-study-room-assembly.test.ts
python3 publication/specimens/drawing-offensive/proof/export.py --output /absolute/proof/path publication/specimens/drawing-offensive/detail/study-rail-book-cut.svg
```

BOOK is B5 176 × 250 mm, plans 1:100. WALL is A2 420 × 594 mm, plans 1:50. Detail views carry their individual scale. View labels, line widths and type remain paper-sized. The facing pair has 32 mm shell clearance at each inner edge; separate PDFs remain individually complete. Digital geometry does not establish actual trim or binding loss.

The ordinary replay record distinguishes the accepted/current case, a plausible edit and a failing alternative, identifying changed results, unchanged controls and withdrawn evidence. Requests outside the supported range return an explicit rejection or narrower result; no old green result is reused.

## Exact open fronts

- Plan: owner review of the selected digital candidates, then actual BOOK/WALL reproduction if desired. Rich edited stair/fitting/technical geometry remains outside the versioned nominal snapshot; contrast output correctly withdraws those claims. Next engineering step is an owning stair/occupation source, not drawing invented detail.
- Study: author one dimensioned seating and positive-stop proposition, including real substrate/anchor route and hand/tool envelope, then test against the fixed comparator. Current drawing has no qualified hook profile, anchor capacity, loaded release/first rest, sealed moving interface or as-built tolerance.
- Successor: one transfer is verified. Other view families need their own source and representation audit before transfer.
- Canonical preparation/freeze: still belongs to HRS/current-release reconciliation, actual manuscript integration and explicit owner/physical decisions. This draft closes none of those gates.

Only Adam can supply aesthetic acceptance, select the interior alternative and authorise any eventual final manufacture. No owner decision is needed to retain these bounded candidates for review.
