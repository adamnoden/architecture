# Eastern floor — specify the long factory units first

**Development decision, 29 November 2026:** retain the 200 mm long north–south option as the first product-design target. It has fewer interfaces than the split: no new transverse steel cap, no cap/service-lintel crossing and no transverse-cap erection-restraint problem. This selection is a reasoned development priority, not a claim that an available product already satisfies every load and opening.

## Controlling demand

The [existing long-NS receipt](studies/steel-precast-east-ns.json), case `east-ns-uncapped-long-25-camber`, owns the geometry and calculations. The [unit drawing](studies/steel-precast-east-ns-units.svg) locates them. The figures below are the enquiry snapshot from the recovered f8a58079 source, not a second editable load model. Regenerate with the existing `steel-precast-comparison.ts` driver before using a changed design. Supply the full receipt, including joint-closure and direct-remainder loads, rather than treating the two-unit table as the complete wall allocation. No floor algorithm, material, geometry, saved stage or generated result is changed by this priority decision.

| Item | east-south/P1 | east-south/P2 |
|---|---:|---:|
| Physical length |6187.5 mm|6187.5 mm|
| Body width |1190 mm|1081.6 mm|
| Body X interval |9375–10565 mm|10575–11656.6 mm|
| Bearing span |6078.85 mm|6078.85 mm|
| Transverse masonry Gk, concentrated |15.56758 kN|14.14949 kN|
| Maximum factored moment |86.09517 kNm|78.25255 kNm|
| Maximum factored shear |47.82047 kN|43.46439 kN|
| Factored south/north support reactions |46.27494/48.51981 kN|42.05964/44.10002 kN|

The physical Y interval is 302.5–6490 mm. Bearing centres are 352.5/6431.35 mm; the wall-load resultant line is Y3701.40047 mm (wall axis Y3700),3348.90047 mm from the south bearing centre. Its upper-wall load must remain concentrated. Do not distribute it across the span or assume neighbouring units take a share. Floor characteristic loads remain G = 5.2 kN/m², including 3.1 selfweight and 2.1 finishes, plus Q = 2.0 kN/m², with factors1.35/1.5. The receipt includes the small physical overhangs and retains signed moments.

Nominal seats are 100 mm on south masonry and 117.3 mm on the north steel, becoming75/92.3 mm after the authored25 mm body-position loss. These are geometric screens; product end zones, receiving masonry/steel and actual tolerances still require their own matched detail. The lower Plant wall is not silently added as a third floor bearing, nor its arch credited with carrying the upstairs wall through the units. The long option explicitly supports that concentrated upper-wall weight by the spanning floor; its exception to preferred direct support must be compared with the split's additional beam/joint. A real non-bearing head interface below the units must accommodate predicted floor deflection and tolerances while maintaining fire/acoustic closure. The two-support numerical model does not itself prove that separation.

## Published 200 mm gross capacity supports this direction

The [Milbank January 2016 hollowcore sheet](https://www.milbank.co.uk/app/uploads/2023/12/HC-Complete-2.pdf), linked from its [current downloads](https://www.milbank.co.uk/online-tools/downloads/), publishes these nominal full-unit PS-200 capacities:

| Strand/wire pattern | Ms, kNm | Mu, kNm | Vco, kN |
|---|---:|---:|---:|
|6s + 4w|69.25|101.32|142.55|
|8s + 2w|75.79|116.59|149.80|
|10s|82.05|132.90|159.08|
|12s|91.61|155.28|166.13|

P1's combined characteristic G+Q moment at the wall is62.56578 kNm; P2's is56.86651 kNm. Against the nominal6s+4w values, P1's gross moment ratios are0.850 ultimate and0.903 service. These are useful unperforated/full-unit comparisons: gross flexure does not compel increasing the floor depth to250 mm. Develop200 mm with a properly detailed higher-strand arrangement first.

The cropped widths, actual holes, prestress transfer and wall load remain separate product checks. Do not scale full-unit resistance by width or combine an older strand drawing with this sheet's different section properties. No holed unit, installed resistance or actual product selection is accepted here.

## Openings are part of the product design

| Requirement | Actual bounds/centre | Critical interface |
|---|---|---|
| Plant aperture, P1 |X9440–9905/Y4760–5305 mm|Only 65 mm to the west body edge; do not credit that sliver as a proved strand/load path |
| Bath Ø110, P2 |Centre10950/4150 mm|Actual factory formation, local web/core and reinforcement design |
| Wet-room Ø160 trial, P2 |Centre11432.5/6260 mm|North edgeY6340,150 mm from the body end and 32.7 mm before the steel bearing face; high-shear/prestress end zone |

The Plant opening may need a genuine factory edge notch or an explicit trimmer. Either changes stock, strand continuity, reactions and support requirements and must be recomputed. The wet-room opening is a trial requirement, not an accepted outlet; its position cannot disappear from the enquiry because it is inconvenient. Gross floor mass remains counted: no opening subtraction or strand-cut permission is inferred.

The last opening may govern more than the 86.095 kNm moment. A product with enough flexural strands still needs a real high-shear/end-zone opening solution. If service coordination can legitimately move the trial, make that change in its owning service source and regenerate every affected demand and clearance; do not move only the structural hole marker.

### A small Plant-aperture move is a real coordination candidate

A source-level geometry replay found that moving only the465 ×545 mm Plant aperture25 mm east, to[9465,4760,465,545], preserves every pipe, cabinet, foot and room. The six complete service envelopes retain edge reserves33/53/63/38/196.5/25 mm. The upper cabinet retains68/67 mm west/east margins; its four floor toes retain their existing20 mm minimum gap. The actual supporting frame/closure remains unqualified; the gross riser reservation's20 mm east margin is not a proved frame rim.

This is a candidate, **not an adopted hole relocation**. Under an older illustrative strand layout it changes the western strand-to-hole clearance from about1.35 mm to26.35 mm, but also cuts another illustrative strand position. A25 mm target is an authored illustration, not manufacturer permission; its1.35 mm nominal surplus is not a production tolerance. Obtain the actual strand/web and opening design before choosing a final position. If selected, change the MAT opening source, IAS household-water literal/receipt and STR source-bound demands together; never move only this drawing marker.

The present Plant aperture's local ULS demand runs approximately63.25→46.28 kNm and27.89→34.39 kN across its Y span. The upper-wall resultant is1058.60 mm south of its start; no transfer-length adequacy is inferred. The near-end Ø160 opening retains about40.74→42.47 kN shear across its span. These local actions matter as well as the gross maximum moment.

## Evidence and selection rule

[Bison's product guidance](https://www.forterra.co.uk/bison/precast-hollowcore-solid-floors/) offers factory notches, slots and reinforcement arrangements. [FP McCann's guidance](https://fpmccann.co.uk/portfolio-items/hollowcore-flooring/) says reinforcement patterns vary with span/load and separates hole requirements from its generic tables. These are credible manufacturing routes, not a matched product calculation.

[Bison's load-span sheet](https://forterra.cdn.cloud-infra.co.uk/media/2020/12/24140641/Hollowcore-Loadspan-Tables-V3-3.pdf) expressly excludes additional concentrated masonry loads and service penetrations. Its stated fire, exposure, frequency and finish assumptions also need checking. The table supplies neither a pass nor a failure for this case. Do not convert its UDL spans into a fictional resistance for the holed, wall-loaded units.

The existing200 mm comparison fits its proposed700 mm floor zone with 30.4 mm margin, including 25 mm camber and 25 mm setting reserves. That zone raises the comparison's first FFL to 3800 above a3100 ground ceiling; it is not adopted occupied-house geometry. A deeper unit requires a real floor/finish/steel-depth replan; it is not a drop-in upgrade. Preserve the removable room-kit, service and stone/tile duties rather than stealing finish depth without coordination.

Before adopting a named long-unit product, require its actual section and strand/reinforcement arrangement; concentrated-wall flexure, shear and transverse load-transfer checks; each formed opening and end-zone detail; actual weight, bearings and ties/diaphragm actions; lifting/erection sequence; applicable fire/acoustic/material requirements; and short/long-term deflection and differential camber compatible with masonry and finishes. Bind the product result to these exact source inputs, then propagate changed mass, seats and restraints through the shared steel/receiver model.

That product-design evidence is the specific unresolved dependency for choosing the long floor, needed before house adoption. No supplier contact, quotation or acceptance is implied. Retain the split as a fallback only if the full product/whole-house comparison justifies its extra head, joint and restraint work. Its lower plank moment alone does not establish a simpler house.
