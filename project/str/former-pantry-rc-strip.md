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

**Prefer the separate steel head for the next detailed comparison.** It avoids adding bars through the congested east slab edge, leaves the known RC plate intact and can be installed before casting the floor. Test a real hot-finished SHS 150 × 150 × 8 as a reference size. SCI P363 gives 35.1 kg/m and an elastic section modulus of 199 cm³. No stock reservation or grade acceptance follows from the catalogue. [SCI P363, hot-finished SHS dimensions and properties, PDF p. 86](https://www.steelconstruction.info/images/b/b7/SCI_P363.pdf#page=86)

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

The minimum next model change is local. Author the section and two bearing/contact patches of the upper head above the actual slider/packet, its supported masonry inventory and any roof action actually terminating there. Map its end forces and moments through the two upper jambs onto the RC plate; the east edge of the upper opening at X10800 lies inside the lower cut. Add the lower steel head and finite slab-to-steel contact along the cut; replace the old wall-head contacts over both 300 mm pockets with the proposed bed–tube–bed path. Then recover both end wrenches and reopen contact, eccentricity and anchorage under the same loads. This is pre-site structural design work.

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
