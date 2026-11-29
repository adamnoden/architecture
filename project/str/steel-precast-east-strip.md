# Eastern precast strip — remove the long service cap

**Test the long north–south factory units first.** They remove the transverse cap, its intersecting steel junction and its demonstrated one-sided erection failure. Their 86.095 kNm maximum is a calculated demand, not a failed product-capacity check. The [product brief](east-precast-product-brief.md) preserves the real concentrated wall load and all three factory-opening requirements. Keep the short transverse-cap option as the fallback if a suitable long unit cannot be designed. Neither is an adopted floor or a completed STR-FLOOR-PORTAL gate.

The [retained comparison](steel-precast-simplification.md) remains the saved numerical control. The shared version 7 settings expose `serviceSpineSupport` as `steel-cap`, `masonry-ns-east` or `masonry-ns-east-split`. All use the actual occupied source geometry; none adopts a different house, foundation stiffness or roof reaction set.

## The architectural choice

Both NS options retain the 140 mm service wall, its short door lintel, every EW gallery and the current riser reservation. The bathroom transfer gets a direct west masonry/pad bearing instead of crossing a longitudinal service cap. The split adds a short 254x 254x 73 UC head on the existing Y3700 transverse wall, locally bridging its 1275 mm arch. It does not depend on exterior wall bearings at that level.

| Calculated item | Retained EW/cap | Long NS | Split NS |
|---|---:|---:|---:|
| Spanning factory bodies |45|41|43|
| Long eastern bodies |Short EW|6187.5 mm|3387.5/2780 mm|
| Maximum east-body ULS moment, actual scoped upper walls included |19.170 kNm|86.095 kNm|16.006 kNm|
| Floor-layer G |495.165 kN|490.663 kN|490.822 kN|
| Site joint/closure envelope |0.423559 m³|0.401318 m³|0.412442 m³|
| Upper-wall inventory in fixed eastern axis domain |178.531 kN|178.531 kN|178.531 kN|

The NS change removes 6657.5 mm/486.663 kg of service-cap steel outside the retained 1300 mm local lintel. The split adds 2361.6 mm/172.633 kg of transverse UC stock. This is a scoped stock comparison; other altered materials, pads, closures, restraint and whole-house mass are separate.

The split's local arch bridge has 1875 mm physical model length,1575 mm between finite reaction centres and 300 mm seat territories within the actual piers. Its complete cap stock, floor gravity, gross wall and direct remainder are counted once. Both horizontal first moments balance with the unresolved transverse bridge couple retained explicitly.

## Loads that must not disappear

One unchanged axis-domain wall inventory precedes either layout's load routing. The engine uses actual source cores and each face finish, including 27/30 mm asymmetry. It separates wall portions over factory units, grout joints and direct/local receiver remainders. The retained cap control reports these wall transfers separately and diagnoses that they are not joined to its older steel-member challenges. Its cap/bath ledger does not become a complete upper-wall or house calculation. The rear upper wall stays a direct 215 mm rear-wall/local compression obligation; a coincident 5 mm grout strip cannot turn it into a fictitious spanning beam.

For the long NS case, the upstairs wall crosses the long bodies. Their calculated demand includes that concentrated load without inventing prestress, stiffness or strength. In the split case the same wall is over the new cap; its remaining 5.9 mm eastern axis segment stays an unresolved local transfer.

The service-door lintel receives the actual gross upper-wall portion starting 100 mm inside its model span. The bathroom west cut is at X9230, with 140 mm nominal/115 mm shortened beam bearing. Gallery floor reactions and upper-spine portions over the bath flange move onto its 70 mm west overhang once; the direct wall boundary loses those same loads. The 400x 140x 200 mm pad weighs 0.28 kN. Its contact cases are partial beam-plus-pad demands: direct floor/upper/ground masonry on the tails and actual torsional end moments remain excluded. A 354.6 mm pocket allowance and actual 100 mm gallery seat are checked independently of the 140 mm beam-in-wall length.

The untrimmed cap's west end also overlaps the retained local service-door lintel at the same top-bearing level. Their section-envelope intersection is computed and diagnosed. An actual end cut, level change or joint and its transferred forces must resolve that crossing; the independent ideal gravity branches are not a joined installed structure. This short junction is a genuine cost of the split alternative, not a hidden masonry support.

## Erection and services control the next detail

The split has a real adverse erection case: two south pieces at the sampled signed setting give −0.963076 kNm. Even allowing the entire cap selfweight, the resultant is −71.016 mm on a 140 mm wall whose edge is −70 mm. Compression-only support cannot balance this sample. Design temporary/installed restraint or change the receiver; do not borrow the later upper-wall weight to rescue erection. Passing the opposite sample establishes no local bed or installation acceptance.

The 550x 700 mm riser box is a gross service reservation. It is not a slab aperture. The separate MAT requirements are:

| Source proposal/requirement | Derived coordination issue |
|---|---|
| Plant aperture 465x 545 mm at 9440/4760 |65 mm from the current first body's west edge; an actual factory notch/reinforced opening/trimmer is needed |
| Bath formed port Ø110 at 10950/4150 |Explicit factory/product opening design |
| Wet-room trial port Ø160 at 11432.5/6260 |Only 32.7 mm between the opening's north bounding edge and bath flange face; actual end shear/strand transfer/support design |

Bounding rectangles locate these requirements without removing floor mass, cutting strands or accepting a penetration. Bison's [current load-span sheet](https://forterra.cdn.cloud-infra.co.uk/media/2020/12/24140641/Hollowcore-Loadspan-Tables-V3-3.pdf) excludes penetrations and concentrated masonry loads from its generic spans, and provides no generic solid-plank tables. Its [product guidance](https://www.forterra.co.uk/bison/precast-hollowcore-solid-floors/) offers factory openings; [F109](https://forterra.cdn.cloud-infra.co.uk/media/2020/12/24143033/BISON_F109-Trimmer-Angles-3.pdf) describes steel trimmers that deliver loads to their end supports. Those mechanisms need an actual matched detail. Heavier long solid units do not automatically resolve the openings or their own increased gravity demand.

## Executable evidence

`steel-precast-comparison.ts` genuinely regenerates the retained comparison and the separate [long NS](studies/steel-precast-east-ns.json)/[split NS](studies/steel-precast-east-split.json) receipts and [long](studies/steel-precast-east-ns-units.svg)/[split](studies/steel-precast-east-split-units.svg) unit drawings. The long witness uses 25 mm camber allowance; the split and retained controls keep 20 mm. A guide exceeding the edited allowance remains a review diagnostic, never a fabricated maximum-camber criterion.

The shared saved engineering document and public CLI execute the same kernels. Tests independently check gross wall take-off, asymmetric finite reactions, force/first-moment balances, zero-wall and reduced-seat/pocket controls, complete stock and the failing erection sample. Changed source bindings invalidate old documents. Product openings, wall heads, actual arch crown/room/service junctions, diaphragm/ties, restraint, installed materials and complete house/roof/ground coupling remain open.


## Imposed loggia cut to the reference ground grid

The optional saved `groundCut` setting transfers the live loggia wall-boundary actions into the existing ground-grid operator. Its [authored rigidity input](studies/steel-precast-ground-cut-inputs.json) is a numerical comparison law: E30000 MPa, Poisson 0.2, flexural/torsion factors 0.5 and shear-area factor 0.8. It is not selected material, reinforcement or soil data. The default is `null`, so ordinary floor cases run without a native ground solve.

The [ground-cut witness](studies/steel-precast-ground-cut.json) locates all 37 current actions on real finite grid-beam footprints and solves 95 members/75 nodes with all 52 named bilateral ideal pinned heads. Input G438.436/Q44.188 kN includes the existing local gross-wall, portal and roof challenge budgets. Independent origin, mapped-node and head sums close all six global wrench components. Support forces and moments, rather than only axial head force, remain visible. A point outside every actual receiver rejects; no nearest-head fallback is supplied.

This is imposed cut demand through an unchanged reference grid. It does not prove the physical lower-wall transfer, full house mass, precast/roof compatibility, diaphragm/ties, grid resistance, soil or pile capacity. No old monolithic RC floor stiffness or reaction is reused. Only the existing grid construction and work-dual vertical point-load operators enter; their complete imported method identities and the separately loaded factorisation are bound.

Doubling E preserves head reactions and halves displacements; changing torsional rigidity changes the six-component head distribution while retaining equilibrium. Module/load changes regenerate the live actions and response. Ground-only law changes leave the floor, steel and stair computations unchanged. The public saved-document CLI executes the same optional comparison.

The head translations are constrained bilaterally. The partial gravity cut produces minimum vertical reactions G−0.531/Q−0.0867 kN: these require tension in the ideal boundary, not compression-only ground contact. Signed values and affected head IDs are retained; no unmodelled house dead load is added to suppress them. At 21 of 37 origins, multiple grid footprints overlap. The existing operator chooses the closest centreline, then member ID on ties; the output preserves overlap counts and states that this conditional routing is not proved physical lower-wall load partition.

The saved ground-cut inspection receipt prints derived numbers to eight decimal places for stable cross-runtime presentation. Native/API results and independent equilibrium checks use unrounded values; the solver threshold remains1e−7 kN/kNm. Rounded displayed residuals do not assert exact arithmetic or installed adequacy.
