# Ground-floor drawing candidates

These are presentation studies of **the nominal book layout**, not the occupied
SW200 working-house comparison. No architecture, engineering claim, shared token,
released plate or control node changes here.

Baseline: `fd28d0c56b6627352e990ebddee0397fd8c913f3`.

## Reproduce

From repository root with its locked dependencies installed:

```sh
node --import tsx publication/specimens/drawing-offensive/plan/prepare.ts
node --import tsx publication/specimens/drawing-offensive/plan/validate.ts
```

The generated `.work` contains source-bound SVGs, full paper-space scenes and a
manifest. For a vector PDF, export the SVG's page without fitting or resizing;
Source Sans 3 must resolve to the repository-pinned font, then inspect the PDF's
embedded fonts and physical page box. The proof-production record owns actual
exports, font identities, visual inspections and final comparison decisions.

## Owning inputs

- `compiler/reference-house/georgian/layout-revision.ts` owns
  `RH-LAYOUT-REVISION-02`: current nominal 12 m square shell, 3.5 m courtyard,
  rooms, authored partitions/openings and stair. Its imported predecessors are
  resolved through this current adapter; the old DRW03/04 house is not mixed in.
- The candidate consumes `readGeorgianDesignSnapshot()` (`current-design/1`)
  through `prepareCurrentDesignCompile(snapshot).plans({scaleDenominator})`, the
  ordinary compiler entry point at both BOOK/WALL scales. No wall, aperture or
  stair coordinates are copied into this specimen. A non-admitted rich drawing
  basis rejects; it cannot silently borrow the nominal house. The generated
  versioned snapshot and manifest bind the source digest, method and diagnostics.
  The exact historical baseline remains on its original source adapter. The drawing retains its
  approximate/provisional provenance and schematic joinery representation.
- `book-composition.ts` owns the exact B5 ground-plan baseline.
- `PUBLICATION_DRAWING_TOKENS` supplies DRW01B physical widths and type minima;
  the existing PLT interface supplies the Source Sans 3 family. These are
  candidate-local choices, not a shared token edit or a freeze.

The baseline SVG uses the exact existing PLT candidate token family, including
its 6 pt annotations. New candidates use 7.5 pt room labels and 6.5 pt notes,
with 0.50 / 0.35 / 0.25 / 0.18 mm semantic widths. The manifest records both.

## Alternatives

**A: quiet hierarchy.** Keep the nominal assembly bands and cavity, subtract
subordinate band outlines, strengthen the joined region and door leaf hierarchy,
and give the complete plan a restrained physical-page composition. Source
fittings and room labels remain because they help read use and occupancy.

**B: cut-wall reading.** Show the same source-defined nominal bands and
partitions in black, retain the white cavity, and distinguish visible stair
edges and door leaves from swings/overhead work. No new sill, threshold, frame,
handrail, masonry bond, bearing or structural detail is invented.

A proposed three-crop BOOK montage failed export clipping and readability in two
attempts. It was rejected, not adopted as an architectural solution. The frozen
first-proof evidence preserves that useful negative; the recurring generator
contains only the complete-plan reading. An independent source crop is preferable
to a miniature architectural montage competing with the principal plan.

## Check boundary

The validator compares every retained source path, line and rectangle against
its candidate after explicit paper translation; its purpose is to catch a
presentation edit changing architectural geometry. It separately checks physical
page sizes, exact 3 m scale bars, SVG identities and minimum annotation style.
The validator does not certify a building, actual paper reproduction, architectural
merit or owner taste. Source/model perturbation testing belongs to the owning
compiler route; no design parameter changes here.

Neither candidate establishes correct stair headroom/carrying, guard/fire strategy,
structural supports or assembly adequacy. Current nominal wall reservations are
not the accepted final technical house. Physical printing and Adam's aesthetic
acceptance have not occurred.

## Internal decision and bounded transfer

The commander's internal comparison keeps **B**, rejects the broken inset
montage and retains A as a useful quieter alternative. This is not Adam's
appearance acceptance. Only B is transferred to the facing first-floor plan.

The B5 pair keeps each 12 m shell 120 mm wide, at the same vertical datum.
Ground shell: X24–144 / Y48–168 mm. First shell: X32–152 / Y48–168 mm.
These positions reserve 32 mm to each binding edge; they intentionally mirror
the architecture rather than the asymmetric inherited SVG canvas. Each complete
plan remains readable alone. The inherited left overall dimension is recomposed
from 18 mm to a 10 mm paper offset for BOOK; its measured endpoints, value and
model geometry do not move. WALL retains the source dimension offset. Physical
bound-page loss remains unmeasured.

The ordinary-compile adapter was checked against the frozen v3 proof: all eight
complete baseline/candidate primitive arrays, physical dimensions and scales
remained identical. The scene source identity now follows the ordinary family
receipt; this is a provenance change, not a redraw. Generic admitted contrast
replay and adverse-source tests belong to the compiler extension, not this plate.
