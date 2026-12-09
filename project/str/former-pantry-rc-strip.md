# The former pantry opening in the RC200 comparison

**Retain the 900 mm opening. Reject the inherited 600 mm integral strip as drawn.** At Y8290 its south edge is Y7990. The known RC plate over the cut starts at Y8152.5 because the principal wet floor inventory is withheld there. Only 393,750 of the proposed 540,000 mm² across the clear span is in the modeled plate. The missing 162.5 mm is a reservation, not a demonstrated hole. There is no basis for counting either that floor area or an infilled wall. The neighboring open arch at X8250–9150 remains separate.

This comparison joins the [occupied layout](../had/studies/water-replan.json), [RC strip](studies/current-house-wall-transfers.json), [one-way floor fields](studies/open-loggia-support.json), [known plate and unilateral core model](vertical-rc-floor-gravity-result.md) and [ground grid](studies/current-house-grid.json) at source main `73448f1a75a4928a6508eab9f012817d40a712b8`. Run `python project/str/studies/pantry-strip-review.py` from the repository root to inspect the inputs and numerical comparison. No precast opening action or steel/precast support elevation enters this calculation.

## Both ends on the same datum

A slimmer integral strip following the 215 mm masonry core gives a simpler trial. From the outer ends of its two seats, the entire 1500 × 215 mm rectangle lies in the known RC plate at Z3170–3370. Nominal contact is at the slab soffit, Z3170. The ground comparison has a 600 mm wide rear-E crossbeam at Y8290, Z−630 to −180. Both jamb footprints project onto it. The east jamb also reaches the outer-east return. The native comparison models unilateral zero-gap fibres and assigned stiffness. These neither establish bedding elevations at each finished head nor provide a transferable pair of design reactions.

| End | Trial seat X, at Y8182.5–8397.5 mm | Plan area on both core and plate | Straight length from opening face in known plate |
|---|---|---:|---:|
| West | 10150–10450 | 64,500 mm² | 1,275 mm before adjacent opening, with 25 mm end allowance |
| East | 11350–11650 | 64,500 mm² | 362.5 mm to outer plate edge X11737.5, with the same allowance |

The NE one-way field spans 3.3775 m north–south. Its south-edge tributary is **1.68875 m**. At 7.5 G and 2 Q kPa the local floor allocation becomes **12.666 G / 3.378 Q kN/m**. The east-strip field south of Y8290 spans east–west. Its primary one-way reaction goes to its east and west supports. This replaces the strip's historical 9 G / 2.4 Q budget for this comparison only. The native plate redistributes actions under its own stiffness and contact laws. These one-way actions must never be added to its ledger.

With a trial resultant at each seat centre, the span is 1.20 m. The gross upper-wall line of 13.631 G kN/m gives 7.30 kNm midspan and 24.34 kN per end under 1.35 G + 1.5 Q. The actual upper door X9900–10800 terminates over the lower cut. As an adverse sensitivity, replace that wall line by the entire 36.804 kN gross wall stock at a single station. Independent placements give upper bounds of 18.90 kNm for bending and 62.98 kN for end reaction with the same distributed floor. This stock-only sensitivity leaves the upper opening head and its end reactions unresolved. The [disjoint rectangular-opening trial](disjoint-house-actions.md) gave asymmetric 14.64/16.93 kN ULS at its own two patch axes. It assumed a 2250 mm high rectangular upper cut and uniform floor-edge load. Those figures cannot be reused as head or jamb reactions here.

Reuse the historical four H12 bars per face, 161 mm effective depth and C30/S500 comparison. At 215 mm width the bending screen gives 26.37 kNm, but the concrete-only shear screen gives 28.22 kN against the adverse 62.98 kN end-reaction envelope. That envelope is deliberately conservative; it is not a recovered shear at a design section. The [occupied-interface bond comparison](studies/current-house-occupied-interfaces.py) at 2.1 MPa and a shear-shift allowance of 1.25V needs 249 mm straight at its calculated 174 MPa. Full yield needs 621 mm: the east side is 259 mm short. These are face-based geometric budgets. The effective contact line, laps, mesh/outer-ring intersections, cover and confinement need an actual bar layout. [Concrete Centre detailing guidance](https://www.concretecentre.com/Structural-design/Eurocode-2-concrete/Detailing.aspx)

**Keep the 215 mm trial as a candidate only.** It clears the floor reservation without a separate downstand. Before selecting it, STR needs the upper opening head’s two end forces and moments with the one-sided slab reaction and any transverse couple, a source-backed bearing layer at each jamb with top/base/contact heights and tolerances, and a cage that transfers those actions into the two real jambs and grid. Those inputs decide whether the simple straight bars suffice, links or an east return are needed, or a separate fabricated head is preferable. The current record supports no full-contact, full-yield or shear-resistance claim for both ends.

## A fabricated head below the slab

**Take a separate steel head into the two-level comparison below.** It avoids adding bars through the congested east slab edge, leaves the known RC plate intact and can be installed before casting the floor. Test a real hot-finished SHS 150 × 150 × 8 as a reference size. SCI P363 gives 35.1 kg/m and an elastic section modulus of 199 cm³. No stock reservation or grade acceptance follows from the catalogue. [SCI P363, hot-finished SHS dimensions and properties, PDF p. 86](https://www.steelconstruction.info/images/b/b7/SCI_P363.pdf#page=86)

Place the 1,500 mm tube at Y8215–8365, across the same clear cut and 300 mm seats. **Both proposed masonry heads finish at Z3000.** Each has a trial 10 mm bearing bed, followed by the tube at Z3010–3160 and a trial 10 mm slab-contact bed to the RC soffit at Z3170. Lower the two actual jamb heads locally by 170 mm for this alternative. Existing modeled contact at Z3170 cannot also be credited in those pockets. The steel underside is 85 mm above the inherited cable centre; the complete tray and assembly are unknown on that line. The indoor cable alternative below avoids the lintel entirely.

The complete tube adds 0.5165 kN G. Its factored weight raises the separate stock-only bounds to **18.98 kNm** sagging and **63.33 kN** at either end. Elastic bending stress is 95.4 MPa. On a full nominal 150 × 300 mm footprint the larger end reaction averages 1.41 MPa. Actual flat contact is narrower at the rounded tube corners. These are member and gross-pressure demands. Bed and finish stock, local tube-face bending, patch load transfer into the two webs, masonry resistance, deflection, protection and installation remain to be determined.

The tube centre has 75 mm to a nominal bearing edge, while the upper core reaches 107.5 mm either side. Thus a one-sided load at the outer core face can fall **32.5 mm beyond** the bare tube footprint. A closed section can carry internal torque only if the load can enter it and a real end restraint can take it out. STR must locate the actual transverse resultant and upper opening head reactions first. If they require a spreader or roll restraint, detail the slab collector, end plates, welds and jamb anchorage into the actual beds at both ends. Preserve the adjacent arch and its independent thrust path. No two-end contact or anchorage capacity has been demonstrated in this alternative; the comparison defines the dimensions and the missing forces for that decision.

## What the existing RC model can recover

The [upper masonry inventory](studies/upper_masonry_inventory.py) counts continuous upper core from Z3370–6540. On Y8290 its clear-core bodies stop at X9900 and resume at X10800. It explicitly excludes head and spandrel material. The [bathroom slider move](../mat/interiors-b-wetroom-assembly.md) leaves a real opening but requires its support to be redesigned. In the [services baseline](../mat/studies/whole-house-service-baseline.json), `pipeCrossovers/principal-ensuite` puts a 320 × 260 mm packet at X10350, Z5820–6080. The required intrados is at least Z6130. This leaves 410 mm up to the modeled core top for the upper head and material above. There is no authored head, bedding or signed end-load model at these two jambs. An arch would require its own ring, spring positions and thrust path. A straight head could preserve the same packet without that mechanism.

The existing RC plate does contain recoverable signed shear and moment fields. Run `node --import tsx project/str/studies/pantry-floor-cuts.mjs`. It reads two hash-verified stored solutions and uses the existing MITC4 cut routines. Across X10450–11350, at 1 mm outside each long face of the 215 mm core, the results are:

| Existing RC200 control | Qy south / north (kN) | Normal bending south / north (kNm) | Twisting south / north (kNm) |
|---|---:|---:|---:|
| current200 | +0.429 / −1.234 | +0.024 / +0.342 | −0.712 / −1.585 |
| matched200, 1.35 G + Q2, density 27 | +0.058 / −2.818 | +0.010 / −0.318 | −1.093 / −2.478 |

The south/north cut coordinates are Y8181.5/8398.5. Both use positive Y as the section normal. The reproducer also reports the short west/east cuts. Physical plate-energy closure is within 8 × 10⁻¹³ in both recovered controls. These are cuts in an intact plate model with **neither proposed head present**. No summation of the cuts supplies an end reaction for a member absent from that model.

## Two straight plates over the staggered openings

**Carry the 215 × 30 mm upper plate and a 215 × 60 mm lower plate into the pre-site section. Reject the bare 150 mm tube as an unrestrained lower bearing for the one-sided floor case.** Two flat plates span in the wall thickness, without a ring, tie, closed tube or welded spreader. The lower plate is heavier but provides a flat, full-core bearing face and raises its soffit by 90 mm. This is the preferred arrangement for development; its contact and restraint are still design work. Run `node --import tsx project/str/studies/pantry-floor-cuts.mjs --heads` for the disjoint stock, two-level forces and comparison cases.

![Same-datum section through the upper slider head, occupied RC floor, lower opening and both finite jambs](studies/pantry-head-section.svg)

| Detail | Upper head | Lower head |
|---|---|---|
| Steel and opening X (mm) | 9600–11100 over 9900–10800 | 10150–11575 over 10450–11350 |
| West / east seat length (mm) | 300 / 300 | 300 / 225 |
| Trial reaction axes X (mm) | 9750 / 10950 | 10300 / 11462.5 |
| Two jamb tops, steel underside / top (Z mm) | 6170, 6180 / 6210 | 3090, 3100 / 3160 |
| Supported stock | 10 mm top bed to Z6220, 320 mm masonry to Z6540 | 10 mm top bed to RC soffit Z3170 |

The upper underside leaves 50 mm over the required Z6130 intrados for the finished head and setting tolerance. Both plates have 10 mm bedding below their ends. Use 78.5 kN/m³ for steel, the source's 20 kN/m³ for masonry, and an explicit 22 kN/m³ trial for the bed stock. The upper plate, new masonry and beds weigh 2.923 kN. Pocketing removes 0.955 kN of counted upper core, for a **net 1.968 kN** above the previous clear-core inventory. The lower solid plate alone weighs 1.443 kN versus 0.491 kN for the same-length tube. Its net addition with beds and removed jamb stock is 1.355 kN at the same trial densities. Keep the 900 mm lower opening clear to the exposed head zone; no unsecured masonry panel hangs above the retired doorway. These totals exclude finishes, track brackets and protection.

The boundary-ring roof has no native seat on the upper plate. The separate [ceiling load budget](studies/current-house-head-actions.py) is different. Here the shorter ground-plan spans of the upper ceiling are north–south, 1790 mm to the south wall and 3377.5 mm to the north wall. Under the source's 1.5 kPa allowance, half of each span gives **3.876 kN/m** at Y8290. This is an upper ceiling comparison, separate from first-floor soffit finishes and from the much heavier RC floor on the lower head. The historical ceiling allocator ignores the aperture and routes through the lower grid. Applying its allowance to the new upper head is a separate authored comparison.

| Vertical reaction on the trial bed | West G / Q (kN) | East G / Q (kN) | West / east at 1.35 G + 1.5 Q (kN) |
|---|---:|---:|---:|
| Upper plate including its ceiling | 4.354 / 0 | 4.354 / 0 | 5.878 / 5.878 |
| Lower plate including the upper east reaction, local upper stock and one-way floor | 14.507 / 2.484 | 21.348 / 2.329 | 23.311 / 32.312 |

The upper west reaction projects onto the uncut west jamb. The upper east reaction and its 0.014 kN end-bed weight project at X10950 inside the lower opening; the lower ledger also carries 3.612 kN of retained upper core below that pocket. Beyond X11100 the unmodified source core is counted once. Each plate's reaction pair balances its vertical force and longitudinal first moment. Both are centric in Y for the basic vertical case. The sensitivity below tests where that assumption matters.

The [slider comparison](../had/had-03-relocation-trial.md) identifies a kit with a 100 kg maximum leaf. Charging that entire mass where it enters at either extremity of the upper plate gives either end up to 7.368 kN ULS, including the loaded overhang. It gives lower ends up to 23.968 / 33.145 kN ULS. The upper plate has a positive-moment bound of 1.808 kNm, 56.1 MPa elastic bending stress and a 1.89 mm simple-span deflection comparison at an assumed steel modulus of 210 GPa. The 100 kg is an adverse mass sensitivity, not a selected leaf. At the outer face of the modeled closed leaf, 184 mm north of the wall axis, this test creates 0.244 kNm of factored torque. Applying it to the least-loaded upper end gives a nominal 0.196 MPa peak. The north-face track and brackets need their actual support coordinates and eccentric loads. Loads from track fixings outside the plate belong to their own supports.

The nearest native roof-seat **axis** is X11667.5/Y8200. Its 100 mm upper column footprint starts at X11617.5, above the floor. It projects over 2,194 mm² of the original 300 mm east seat in plan, without physically intersecting the lower head. The 225 mm east seat ends 42.5 mm short of the projected column. Shortening the seat raises centric pressure and **does not remove roof action through the connected slab**. As a separate sensitivity, send the complete matched-control roof contact plus its column and pad weight to the east lower seat. The 10.721 kN downward force at the source location requires +0.965 kNm about X and +2.198 kNm about Y when moved to the shorter east seat centre. The free-top masonry stock excludes this roof column. This is a whole-action transfer test, not a prediction based on overlap or an envelope over all roof programmes. Even with the maximum slider case, concentrating the other lower gravity loads at midspan and charging that longitudinal couple gives a positive-moment bound of 18.80 kNm and 145.7 MPa elastic stress in the lower plate.

**The bearing decision depends on roll.** Move the entire one-way floor action to the north edge of the 215 mm core. The total applied torque is 3.395 kNm. In the stated trial where each longitudinal floor reaction keeps its own transverse eccentricity, the bare 150 mm tube misses compression-only equilibrium at the west end with either east seat length. The full-width plate gives west/east end eccentricities of 75.2 / 50.8 mm and nominal rigid-bed peak pressures of **1.60 / 1.69 MPa**. Forcing all floor torque to the west end gives no compression-only equilibrium; forcing it all east gives about 39.6 MPa at the toe. Neither extreme is the claimed physical split. The pressure calculation uses the [existing compression-only contact method](../../compiler/reference-house/current-design/portal-bearing-kernel.ts). The native rear-east clear-core records explicitly leave the core material unqualified.

For a checkable restraint demand, retain the all-floor-torque case at one end at a time. On the support, the vertical force is downward and the north-side floor load gives −3.395 kNm about X. A trial opposing force pair 150 mm apart in Y provides the following demand. No hole, bolt or tensile action in the masonry is assumed.

| Demand using the full-width lower head | West-only torque | East-only torque |
|---|---:|---:|
| Vertical load at that bed | 23.311 kN | 32.312 kN |
| Restraint moment beyond the mathematical compression footprint | >0.889 kNm | 0 kNm; high toe pressure |
| Corresponding vertical force pair at 150 mm | >5.93 kN each | 0 kN |
| Restraint to keep the bed within the full-width linear kernel | 2.560 kNm | 2.238 kNm |
| Force pair at that criterion | 17.07 kN each | 14.92 kN each |
| Remaining nominal peak pressure | 0.723 MPa | 1.336 MPa |

The west geometric limit would put the compression resultant exactly at the footprint edge; a finite bearing needs more restraint. For the combined **east** sensitivity, transfer the complete roof-column action to the east seat and place all floor torque there. The simultaneous support action is Fz −43.033 kN, Mx −2.430 kNm and My +2.198 kNm. The nominal rectangular bed then gives a 5.15 MPa peak. This separate case retains both components of the original force transport; the separate bed-pressure peaks cannot be added.

**Next local decision.** Insert the two heads with these revised jamb levels into the occupied RC plate model and delete the old Z3170 contact over the lower pockets. Give the upper track its real brackets, the slab-to-lower-plate bed its finite footprint, and each end its measured or specified contact law. Recover both end forces and moments with plausible variation of the two supports; then select a compressive bed or detail a positive anti-roll restraint and its masonry anchors. The upper slider/head must preserve the 320 mm service packet. The vertical calculation does not grant anchorage, lateral restraint or fire performance to either plate.

## The dry cooking-power route

The [services baseline](../mat/studies/whole-house-service-baseline.json) sends the cooker cable through X11200/Y8290 at Z2925, 245 mm below the trial slab soffit. Before reaching the cut, it crosses the plant-north and east-passage-north weather walls and the **1,200 mm outdoor passage**. Reject that alignment as a dry indoor route.

Compare a separate 60 × 50 mm tray routed from the source utility end through the dry east gallery to the cooking station. The trial keeps the original electrical endpoints. Its four crossing centres and the clearance to the existing 320 mm wet-service packet are:

| Host | X, Y, Z mm | Clearance to wet packet | Minimum raw jamb clearance |
|---|---|---:|---:|
| Utility north | 10915, 2550, 2500 | 25 mm | 205 mm |
| Plant/service spine | 9300, 3415, 2500 | 25 mm | 205 mm |
| Protected east cross-door | 8915, 4250, 2500 | 33.75 mm | 196.25 mm |
| Kitchen open arch | 8915, 8290, 2500 | 25 mm | 205 mm |

A level route collides with the plant pipe turn. In the trial the cable drops from Z2500 to Z2300 at X10600, continues west to X10100 on Y3415, and rises again. Its minimum separation from the swept rectangular envelopes of all five ground wet-trunk profiles is then **25 mm**. This is an indoor comparison with independent supports. The four raw apertures do not establish an installed tray or permission to penetrate classified door assemblies. HAD/MAT must check the finished heads, adjacent services and supports, bend and access envelopes, actual cable/termination, and the local 2275 mm underside against plant removal and occupied use before changing the owning route. No part of this alternative crosses the former pantry cut or needs a wall across the outdoor passage.
