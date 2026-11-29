# Eastern precast strip — remove the long service cap

**Develop the short transverse-cap option next.** It puts the upstairs masonry wall over the existing downstairs wall/arch and reduces the long-plank bending demand substantially. Its erection restraint, factory apertures and masonry/arch bearings remain design work. This is a preferred development direction, not an adopted floor or a completed STR-FLOOR-PORTAL gate.

The [retained comparison](steel-precast-simplification.md) remains the saved numerical control. The shared version 6 settings expose `serviceSpineSupport` as `steel-cap`, `masonry-ns-east` or `masonry-ns-east-split`. All use the actual occupied source geometry; none adopts a different house, foundation stiffness or roof reaction set.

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
