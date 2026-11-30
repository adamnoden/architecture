# Editable upper-wall loads and known-floor gravity

30 November 2026 · STR-FLOOR-PORTAL remains open.

## Result

The steel/precast comparison now counts the floor bodies and closures, all seventeen source internal upper-wall axis budgets, the complete physical steel stock, stair flights/end block/landing/post and the explicitly dimensioned portal, stair and bathroom pads as separate physical origins. Reactions passed between members are transfers, never additional mass. Every origin independently closes G, Q and both horizontal first moments at its terminal cuts, including explicit eccentric-entry couple obligations. Signed overhang reactions remain signed.

The added whole-floor boundary currently supports the long north–south eastern precast option. It excludes the exterior/court upper enclosure, roof, lower masonry, ground selfweight and unquantified installation stock. An unlocated end, interrupted masonry opening or unqualified couple remains a named obligation. This ledger is not a complete house inventory or a foundation response. The earlier optional loggia-to-grid calculation is not reused as its ground result.

The new wall inventory exposes the previously omitted load of `bed2-L-north` on the study cap. The earlier component member comparisons retain their stated proxy/challenge scope. Their favourable results do not qualify the newly joined demands, product openings, connections or the whole structure.

## Editing and propagation

Settings version 8 adds an explicit `str-occupied-upper-wall-edits/1` placement overlay. Actual level-qualified `FIRST/…` wall IDs retain their source core width and asymmetric finishes. Supported edits translate or resize orthogonal upper-wall axis intervals. The normal core band translates with the axis. Missing/duplicate IDs, rotation, nonfinite/zero/reversed geometry and out-of-domain endpoints reject. Old settings versions do not silently acquire these semantics.

Ground walls, floor support topology, steel, rooms, openings and junctions remain fixed in this comparison. A moved upper wall changes its load placement; it does not summon a new beam underneath. The engine recomputes wall quantities, spanning/direct partitions, factory-unit demands, per-origin member transfers and receiving obligations. The plan draws the effective upper walls over the retained steel. Earlier member screens and source-house coordination evidence are explicitly withheld after a wall edit.

The engineering editor can open the actual steel/precast document directly, edit an upper wall or floor module, compare the revised drawings, undo/redo, save/reload and export that same document to the public CLI. Roof-only and steel-only documents use the same revision-bound transport; a roof stage is no longer required to import an unrelated engineering stage. Earlier asynchronous responses cannot replace later edits.

This is a bounded occupied-house engineering editor path. The schematic plan editor remains a separate nominal geometry client. Arbitrary ground-wall topology, new wall/beam families, opening/room coordination and automatic structural redesign are not implemented by this overlay. Their evidence must not survive an unsupported edit by implication.

## Validation and remaining work

The regression suite checks signed finite-seat statics against independent solutions; per-origin force/first-moment closure; a real wall translation and 100 mm extension with independently calculated mass/moment changes; unchanged floor layout; missing receivers, duplicate origins, invalid geometry; and saved steel-document/API/compiler parity with undo and stale-response protection. The public browser path also requires real HTTP/edit/export/CLI and rendered inspection.

Finish the remaining physical receiver and opening transfers, complete member/connection/product and diaphragm/tie/lateral design, join the missing exterior/roof inventory to the ground, and propagate the higher floor datum through the inhabited architecture before structural selection. Product, material, physical and owner acceptance remain distinct. No canonical packet is closed by this development result.

## Known-load member response continuation

The same constant-EI Macaulay implementation now serves the existing downward-only member controls and a separate signed-load API. The known-floor ledger combines G and Q fields before locating service deflection and factored moment extrema; it does not add independently attained maxima. Each actual member reports known-load bending stress, service deflection and the authored yield/deflection comparators. Exceedance and negative support reactions produce explicit obligations. The engineering editor presents these revised member values alongside the edited walls and layout.

The inherited component beam and floor payloads are exact unchanged controls. The study cap and stair trimmer now expose the larger demands caused by the previously omitted internal wall, instead of borrowing the earlier proxy screen. These are known-load comparisons only: missing roof/exterior actions, axial/torsion, lateral stability, connections, finite bearings and receiver resistance remain unqualified. The support-span deflection ratio is an authored comparator, not a free-tip or finish-movement approval.

Independent controls cover upward UDL and load reversal, exact signed cancellation and E scaling, opposite point forces with two off-knot deflection extrema, and a short overhang whose maximum deflection occurs inside the supported span. Real-house mutations change wall placement, finish load and steel stiffness; excessive loading exposes failed comparators without granting acceptance.

### Six nominal pad contact cuts

Four portal ends, the west stair half-landing end and the west bath-beam end now bind to their existing finite pad plan geometries. The ledger checks the complete nominal contact footprint against the actual member cut/seat and pad rectangle, preserving the eccentric reaction position. Missing/moved pads, ambiguous end references or a fictitiously shrunken contact revert to an unresolved cut. Earlier pad reactions or pressures are not imported.

This locates six nominal beam-to-pad plan cuts, reducing the default long-NS unlocated interface count from31to25. It does not join every direct floor/wall load on each pad, establish a complete underface demand, qualify the bed/receiver or resolve transfer through the lower masonry to the ground. Those boundaries remain explicitly false.

### Full wall footprint remains visible

The mass and first-moment calculation is explicitly a centroid-line gravity budget. It does not establish full-width bearing, load spread across adjacent factory units/joints or wall coordination. A moved core extending beyond the selected direct flange produces an object/interface-specific warning even while its centroid remains over that flange. A core crossing the normal edge of an assigned unit/closure similarly identifies the outstanding distribution. The plan draws the actual core widths above the void masks, so unsupported edits remain visible rather than disappearing behind a courtyard or stair blank.

An adverse control moves the study wall 100 mm while retaining its centroid over the 254.6 mm flange: the core projection is flagged, conserved gravity remains calculable and no bearing acceptance is granted. A 50 mm move keeps that core inside the flange. Drawing controls verify all authored core widths and their order above the void masks.

### Direct occupied-wall manipulation

The engineering view now provides a focused plan for dragging an existing upper wall normal to its axis in 10 mm steps. The printed plan owns both the affine coordinate mapping and the occupied-source viewport; the client does not invent a second model or copy drawing-scale constants. A pointer preview makes no document revision and runs no engineering. Release uses its own final position and commits one existing wall-placement operation; the same compiler, undo, saved JSON and CLI own every consequence. Escape, pointer cancellation, import or a newer edit cancels the gesture. An exact current reply and captured editor state are required before commit. The coordinate fields retain exact placement and resizing.

The visual path retains fixed ground supports and steel and the same explicit room/opening/junction and full-width load-distribution holds. It does not convert schematic plan coordinates into occupied-house engineering bindings.

### Occupied architectural plan and structural geometry share one edit

The same saved steel-stage document now produces an occupied ground support comparison and the edited first-floor wall plan. The selected bound HAD compositor owns the source: 22 ground walls, 17 upper walls, actual exterior/court apertures and the stair reservation at Y4432.5 mm. The nominal schematic client remains a labelled reference and is not converted by wall IDs or a guessed offset. The structural kernel applies the upper-wall overlay once; the occupied-plan projection consumes its effective wall geometry directly. Ground core widening proposed by the portal comparison also appears explicitly, with its source core retained for comparison.

Hosted aperture intervals retain their source along-wall coordinates and follow normal translation of the host. Resizing past an aperture keeps its identity/interval and reports the broken host instead of erasing or shrinking it. The plotted gaps do not deduct from the structural gross-wall mass budget. Weather-facing build-ups derive from the source finished faces when no plaster-only finish pair is declared; those budgets do not acquire new thermal, room or junction acceptance.

The direct manipulation view now draws that occupied first-floor plan, with both full plan sheets available alongside the steel comparison. A source room/furniture fit, door operation or service route is not copied into this changed geometry. The occupied first datum remains Z3450 while the steel comparison is Z3800: the drawings state both, and vertical coordination remains false. This joins edited XY geometry and its calculations without inventing architectural adoption.

Generated source comparisons: [ground wall plan](studies/occupied-ground-wall-plan.svg) and [first-floor wall plan](studies/occupied-first-wall-plan.svg).
