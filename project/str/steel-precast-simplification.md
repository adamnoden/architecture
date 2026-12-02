# Ordinary steel and precast: development choice

## Editable floor-load boundary — 30 November 2026

The [dynamic gravity result](dynamic-floor-gravity-result.md) adds settings version8, actual occupied upper-wall placement edits, a per-origin floor/internal-wall/steel/stair/pad ledger and a shared engineering-editor/CLI path. Its long-NS boundary recomputes load placement and preserves unlocated receivers, opening transfers and eccentric-entry obligations. Earlier member screens are withheld after wall edits; whole-house selection and STR-FLOOR-PORTAL remain open.

## Decision — 29 November 2026

**Develop ordinary rolled steel with precast floors, retaining a 700 mm intermediate floor zone and genuine, separately supported masonry arches.** The floor now has a located candidate unit layout, a complete floor-layer gravity ledger and fourteen affected steel member screens. The entrance beams use the same wide UC as the main floor supports to provide opposed seats. The loggia wall beams now bear directly on four precast padstones in two widened masonry walls, removing both loggia steel caps and all four crossed-steel joints. A fifth precast pad below the stair window now removes the 2.1 m steel sill and its crossed landing-beam joint, while retaining the 140 mm wall core.

This advances the owner's steel permission, prefab preference and simplicity priority. STR-FLOOR-PORTAL remains open. Product reinforcement, connections, actual masonry and arch receivers, diaphragm/ties and the assembled roof-to-ground response still have to be joined. The higher house has not been adopted into the occupied architectural model. Earlier RC investigations remain evidence for their original structures.

The current [calculation receipt](studies/steel-precast-comparison.json), [numbered unit plan](studies/steel-precast-units.svg), [critical-member plan](studies/steel-precast-plan.svg) and [section](studies/steel-precast-section.svg) [direct portal bearing detail](studies/steel-precast-portal-bearing.svg) and [direct stair bearing detail](studies/steel-precast-stair-bearing.svg) derive from the selected occupied HAD source, including its actual stair at Y4432.5. The previous broad floor-tributary challenges are superseded by located unit and closure reactions. No RC force or resistance is imported.

## Architectural consequences

| Consequence | Current development result |
|---|---:|
| First finished floor | 3800 mm; up 350 mm |
| Ground ceiling | 3100 mm; retained |
| Floor zone / required stack / spare | 700 / 664.6 / 35.4 mm |
| Stair: 20 rises, retained 300 mm going | 190 mm rise; 32.3° pitch; 2R+G 680 mm |
| Half-landing / window sill | 1900 / 1925 mm |
| Window head / loss of window height | 2850 / 175 mm |
| Attic datum / eaves / ridge | 7250 / 7450 / 8440.9 mm |
| Entrance clear width between beam/fire envelopes | **2095.4 mm; loss 134.6 mm** |
| East stair beam/fire envelope to raw stair | 26.35 mm |
| Insulated portal beam to arch outer crown | 130 mm |
| Two loggia support walls | 327.5 mm core; each face projects 93.75 mm |
| Added gross wall-strip plan envelope | 1.59375 m², before intersection deductions |

The earlier narrow entrance-beam comparison retained 2202.7 mm. That option fails the new opposed-unit bearing budget. The selected 254.6 mm flange costs another 107.3 mm of clear entrance width. The room and elevation review must carry the full 134.6 mm reduction.

Levels remain relative to the source ground floor. The separate raised-ground/service-floor proposal is not combined with them. The deeper floor still requires reconciliation with courtyard proportions, upper windows, risers, fire heights and continuous stair headroom. The stair dimensions meet only the stated England AD K rise/going/pitch comparison, whose primary reference is recorded in the [source register](studies/steel-precast-sources.json).

The stack contains 200 mm precast, 80 mm finish depth, 20 mm camber reserve, 25 mm setting reserve, a 10 mm bearing bed, the deepest 259.6 mm ordinary beam and 70 mm soffit reserve. These are authored allowances requiring assembly design. The manufacturer's L/300 camber guide is not a maximum installed tolerance. The floor finish needs an explicit levelling detail.

## Located units and ordinary support lines

The floor has **45 spanning pieces in 18 bays: 43 candidate hollowcore units and two solid precast strips**, plus one solid head block directly over the bath beam. Units range from 1053.65 to 3400 mm long. The numbered plan gives every width and length by bay; the receipt retains individual rectangles, bearings, forces and floor-only moments.

Use a 1200 mm setting-out pitch with a provisional 10 mm joint envelope. That gives 1190 mm bodies on full pitches. When a final narrow remainder is below the authored 600 mm hollowcore threshold, share the final two pitches. Pieces below 600 mm wide or 1000 mm long become candidate 200 mm solid precast. These thresholds and the 1190 mm body are design assumptions, **not manufacturer limits or confirmed stock dimensions**. Actual body widths, key profiles, prestress, rips, short lengths and lifting details must replace the assumptions together. No site cutting is authorised by the drawing.

The main simplifications are:

- South galleries span east–west between ordinary supports. They do not recreate the old southwest RC collector corner.
- The study's north cap uses a 254×254×73 UC from the solid west pier to the stair trimmer. Its full 2.610 m simple span bridges the study door and the final wall-end gap; its east reaction enters the stair trimmer explicitly.
- The service spine retains the wide UC cap. Its actual 900 mm door is screened over a 1.300 m pier-axis span; its remaining length bears on masonry. The two loggia support walls instead widen to 327.5 mm and receive the floor directly.
- Both entrance beams use the wide UC. The rear wet-wall beam still reaches the north wall directly. The bath beam receives a factory-made head block; adjacent east–west planks run parallel to it and load the spine/east wall.
- The portal beams remain within floor depth, alongside the loggia units, with explicit 25 mm side grout gaps. No reduced hollowcore ends, fabricated shelf beams or sliding corner interfaces are introduced.

A 254.6 mm flange with a 20 mm central joint gives **117.3 mm nominal bearing on each side**, leaving **92.3 mm after the authored 25 mm position loss**. The calculation requires the 75 mm nominal steel bearing plus that position budget. Masonry uses 100 mm nominal ends. Bison's guidance gives 190 mm shared masonry, while PFF recommends 215 mm with additional tie conditions for narrower walls. Those distinct source positions are preserved; neither justifies silently crediting opposed seats on the existing 140 mm walls. The study and service caps supply width without blanket wall thickening. Only the two loggia support walls widen in this candidate. All masonry contacts, eccentric restraint and connections still require their actual resistance checks.

## Coverage, quantities and load accounting

The exact partition reconciles the original **100.6602 m²** axis-domain area and separately extends to actual bearing ends. It finds no overlapping units, units crossing the selected openings, cold-side clashes or unallocated cells. Continuing wall cores, 27 mm lining edges, courtyard weather territory, portal steel and the stair arrival are identified separately. The old sixteen RC rectangles are retained only as source geometry references.

The 100 mm upper stair-arrival strip is already part of the precast flight calculation and is excluded from floor closure weight. Every other spanning body, rectangular joint envelope and head closure receives its stated selfweight, finish and imposed load once. The resulting **floor-layer G/Q actions are 495.165 / 187.792 kN**, balanced at the actual receiving lines. Both horizontal first moments also balance using the bearing centres. Receiver records retain the resulting signed eccentric moments; the vertical beam screens do not qualify torsional restraint.

| Local concrete quantity | Geometric allowance |
|---|---:|
| Longitudinal joint envelopes | 0.184034 m³ |
| Steel head closures | 0.207076 m³ |
| Portal side closures | 0.032450 m³ |
| **Site closure envelope** | **0.423559 m³** |
| Separate candidate factory-made bath head block | 0.120253 m³ |
| Four factory portal padstones, separately weighed | 0.048000 m³ |
| One factory stair padstone, separately weighed | 0.011200 m³ |

Joint quantities use full-depth rectangular envelopes. Actual key profiles change the volume and installed weight. These figures exclude bearing beds, tied cores, tie zones and any structural topping. A full topping is not selected; its necessity depends on the actual diaphragm, ties, point loads, fire/acoustic assembly and finish. Factory manufacture remains the preference while the necessary site grout and levelling work stay visible.

The ledger is specifically for the floor layer. Continuing masonry, complete steel selfweight, the separate stair, upper walls and roof have distinct scopes. Opening records show the floor contribution over each actual hole; they do not claim the complete arch/lintel demand. Joining all those actions to the ground remains outstanding.

## Member screens using the located floor reactions

| Member | Span | Section | Factored moment | Service deflection |
|---|---:|---|---:|---:|
| Court / garden portal wall beam, each | 3.081 m between bearing centres | 203×203×60 UC | 43.08 kNm | 2.41 mm |
| Rear wet-wall beam | 2.815 m | 254×254×73 UC | 38.40 kNm | 0.95 mm |
| Entrance west / east | 3.585 m | 254×254×73 UC | 31.59 / 31.93 kNm | 1.27 / 1.29 mm |
| Bath north transfer | 2.362 m | 254×254×73 UC | 15.05 kNm | 0.26 mm |
| Stair east, south / north | 4.608 / 1.595 m | 254×146×43 UB | 57.59 / 2.34 kNm | 5.95 / 0.03 mm |
| Stair upper header | 2.604 m | 254×254×73 UC | 17.55 kNm | 0.33 mm |
| Midlanding beam | 2.598 m between bearing and post axes | 254×254×73 UC | 25.25 kNm | 0.55 mm |
| Study north cap | 2.610 m | 254×254×73 UC | 18.14 kNm | 0.38 mm |
| East water-arch lintel | 1.800 m | 203×102×23 UB | 22.68 kNm | 1.26 mm |
| West upper-stair lintel | 1.400 m | 203×102×23 UB | 11.11 kNm | 0.36 mm |
| Service-spine door bridge | 1.300 m | 254×254×73 UC | 4.93 kNm | 0.03 mm |

All fourteen are within the authored elastic-stress and L/360 screens. Gross upper masonry and roof budgets remain explicit challenges. The conditional section-class, buckling and floor-body placement comparisons below distinguish the rejected narrow-sill control from the retained main beams. Actual combined torsion, connections, vibration, fire and receiver resistance remain unqualified. The service-cap boundary below now joins its complete untrimmed stock, bridge/direct support split and separate bath transfer. The old 0.4 mm portal/cap gap remains only in the recomputed steel-cap control. The direct masonry candidate removes that crossing and supplies an explicit 10 mm bed.

The newly explicit study cap increases the south stair-trimmer moment. Its shifted 300×140 mm pad retains 25 mm eccentricity and now has a **0.700–2.101 MPa** linear pressure demand. The rear wet/stair shared pad receives **60.71 kN factored**, at **1.446 MPa** nominal pressure, separately from the 24.82 kN half-landing reaction entering that wall lower down. Geometric fit does not settle either receiving wall's capacity.

## Steel stability and installation actions

**Retain the current main profiles for development and replace the narrow stair-window sill with a direct precast pad. Prioritise actual end/erection restraint.** The [stability sheet](studies/steel-precast-stability.svg) separates the completed gravity comparison from intermediate prefab placement. No restraint is credited merely because a slab, wall or grout joint exists nearby.

The calculation now consumes the published flange/web/fillet dimensions, minor-axis inertia, plastic modulus, warping and torsion constants, and area from the [British Steel UB](https://www.britishsteel.co.uk/wp-content/uploads/2026/02/british-steel-universal-beams-datasheet-190724.pdf) and [UC](https://www.britishsteel.co.uk/wp-content/uploads/2026/02/british-steel-universal-columns-datasheet-100723.pdf) tables. All five tabulated comparison sections, including the removed sill control, satisfy the rounded Class 1 pure-bending limits in [SCI P362 Table 5.1](https://steelconstruction.info/upload/Wiki-Files/6/6a/SCI_P362.pdf). Authored yield remains 275 MPa; E/G are 210000/81000 MPa. The computed maximum shears are below half the nominal plastic shear resistances. Axial force, torsion, notches and concentrated web loading are separate checks.

The [SCI P360](https://steelconstruction.info/upload/Wiki-Files/0/0e/Sci_p360.pdf) comparison uses top-flange loading, C1=1, no intermediate restraint, and bearing-only effective length **1.4L+2h**. It evaluates the rolled-section buckling reduction with both prescribed caps and no beneficial moment-shape correction. A second calculation uses **1.2L+2h**, conditional on a positive bottom-flange connection. That connection has not been adopted or sized. Ordinary spans use nominal support axes. The finite-bearing portal and midlanding members use their longer model extent as a proxy. Only the portal cuts and midlanding west cut are located; remaining end cuts/joints and bearing overhangs remain unqualified by this simply-supported buckling formula.

| Governing or representative member | Factored moment | Bearing-only conditional resistance | Ratio | Positive bottom connection control |
|---|---:|---:|---:|---:|
| Removed steel-sill control, 152×89×16 UB | 20.64 kNm | 20.76 kNm | **0.994** | 0.908 |
| South stair trimmer, 254×146×43 UB | 57.59 kNm | 75.82 kNm | 0.760 | 0.677 |
| East arch lintel, 203×102×23 UB | 22.68 kNm | 44.00 kNm | 0.515 | 0.476 |
| Portal, 203×203×60 UC | 43.08 kNm | 152.09 kNm | 0.283 | 0.272 |
| Rear wet-wall beam, 254×254×73 UC | 38.40 kNm | 250.47 kNm | 0.153 | 0.149 |

These ratios compare pure major-axis bending with hypothetical unnotched end conditions. They are not whole-member acceptance. The **180 mm flight-waist challenge** retains the old sill's elastic bending/deflection screen but fails its bearing-only buckling comparison. That control explains the direct-pad change; it is not silently deleted. The direct-pad candidate passes the same conditional member comparisons at both 170 and 180 mm flight waists. The south stair trimmer now governs at 0.760. The actual pad/masonry resistance, half-height post joint and restraint remain open.

### Floor-body placement envelope

The **45 spanning units plus the factory bath head block weigh 287.394 kN** before finishes and site grout. Their nominal reactions independently close vertical force and both horizontal first moments. Each ±25 mm spanwise body shift recomputes finite contact intersections, reaction centres and the two support forces. All default shifted cases retain compression contact. The output keeps each piece and each challenge, including its equilibrium residuals; it does not assert complete room clearance, erection tolerance or bearing resistance.

For each receiver, the calculation sums positive and negative torque subsets separately, allowing either side to be placed first. It then selects the worst of the three sampled positions (0 and ±25 mm) for each piece in that subset; this is not a proven maximum over the continuous placement interval. A finished-floor cancellation cannot erase a prior one-sided stage.

| Steel receiving line | All bodies placed, nominal signed torque | Worst nominal subset | Worst shifted subset |
|---|---:|---:|---:|
| Study north cap | −0.483 kNm | 0.769 kNm | 0.901 kNm |
| Service spine cap | +1.064 kNm | **1.944 kNm** | **2.273 kNm** |
| Rear wet-wall beam | −0.352 kNm | 0.770 kNm | 0.901 kNm |
| Entrance west / east | +0.058 / −0.034 kNm | 0.297 kNm each | 0.347 kNm each |
| Stair edge, both spans | +0.156 kNm | 0.156 kNm | 0.305 kNm |
| Stair upper header | −0.286 kNm | 0.286 kNm | 0.329 kNm |
| Bath head block | 0 | 0 | 0.075 kNm |

These are **unfactored static applied torques along the stated receiving lines**, not end torques, internal torsional peaks, anchor loads or prop reactions. The service cap line includes its supported lengths as well as its door bridge. Individual member records separately clip floor actions to actual spans and measure eccentricity from actual beam axes, including the roomward-shifted lintels.

The [MPA installation note](https://www.mpaprecast.org/MPAPrecast/media/root/Resources/MPA-Precast-Datasheet-Supporting-Steelwork-6pp-DIGITAL-(1).pdf) distinguishes restraint against erection rotation from lateral buckling; a central prop does not necessarily restrain an eccentrically loaded seat. The present ledger supplies actions for that next detail. It excludes stair erection, incoming steel-joint eccentricities, construction live load, wind, impact and restraint stiffness/capacity. No propping sequence is approved by the envelope.

The method is explicitly a **first-generation UK SCI comparison**. [BSI's second-generation annex](https://knowledge.bsigroup.com/products/uk-national-annex-to-eurocode-3-design-of-steel-structures-general-rules-and-rules-for-buildings-1) was published on 31 July 2026; the generations coexist until 30 March 2028. No second-generation clause or compliance claim is imported into this calculation.

## Complete service-cap boundary

The cap at X9300 runs **7957.5 mm**, Y332.5–8290. Its untrimmed UC stock weighs **581.693 kg / 5.706 kN**. The earlier 1300 mm door-bridge calculation omitted **4.774 kN** in the supported lengths. Actual joint cuts, including the coplanar bath/cap intersection, remain to be designed; this is a stock envelope, not a complete fabricated steel take-off.

| Boundary contribution | G kN | Q kN |
|---|---:|---:|
| Complete located floor receiver | 70.660 | 26.795 |
| Complete cap stock | 5.706 | 0 |
| **Cap applied boundary** | **76.366** | **26.795** |
| Door-bridge input, included above | 15.385 | 5.525 |
| Remaining direct support, included above | 60.981 | 21.270 |
| Separate bath west transfer | 18.209 | 0.601 |
| **Receiving wall before masonry/upper/roof** | **94.575** | **27.396** |

The shared kernel partitions load strips at the actual bridge axes, integrates full cap weight, and checks force and both global horizontal first moments independently. Bridge reactions replace their applied load once. Moving eccentric floor forces to the steel axis leaves an explicit **unresolved transverse couple**; it does not assign that couple safely to the door piers. The bath is a separate wall input, with its crossing/direct-bearing detail still unqualified.

Outside the bridge model span, every local subset of the actual prefab bodies is enumerated at nominal or supplied discrete positions. Independent transverse strips include local cap weight and assume rigid transverse steel on linear compression-only bedding. Longitudinal torsional redistribution and substrate flexibility are omitted. For partial contact, width is `3 × (B/2 − |e|)` and peak pressure is `2N / contact width`, with N in kN/m and width in mm. These are conditional demands, not installed pressure predictions or material resistance.

At Y7980–8285, nominal placement gives **0.270 MPa**; a sampled one-sided shift gives **2.444 MPa** over only **3.833 mm** of the 140 mm bed. Every sampled local case retains compression-only equilibrium. That tiny footprint still requires a deliberate support/restraint solution. Bridge-end couples, bath/stair erection, grout, finishes, imposed loads, wind and impact are excluded.

Next compare an actual retained-cap restraint/bearing detail against wider ordinary masonry with a local door lintel. Charge the latter's opposed-unit tolerance, bath seat, mass, room territory and riser conflicts together. The wider-bed control changes only the contact calculation; no wider wall or source-house change is adopted.

## Four direct portal seats

Keep both physical portal beams **3245 mm long**, cut on the wall axes. Each 327.5 mm wall provides **163.75 mm nominal beam bearing**, leaving **138.75 mm after the authored 25 mm end-position loss**. The opposing floor plank has its own 100 mm masonry bearing; the nominal plank-end/beam-cut gap is **63.75 mm**. The 215 mm wall control offers only 107.5 mm beam bearing and a 7.5 mm gap, failing the authored 150 mm nominal beam-seat and 25 mm nominal-clearance requirements. These are explicit design allowances, not a claim that 150 mm is a universally applicable minimum.

Use four repeated candidate factory padstones, **200 × 300 × 200 mm**, flush with the loggia-side wall face. The opposing plank bears on adjacent masonry. A pad extending across the entire 327.5 mm wall creates unnecessary nominal contact eccentricity; that option remains a computed control. Actual concrete grade, pad bending and masonry strength are still to be selected and checked.

The nominal beam reactions act 81.875 mm inward from each cut. Macaulay integration therefore uses **3081.25 mm between bearing centres**, while retaining loads over the full physical steel length and both short overhangs. Each portal still sends **38.903 kN G and 4.362 kN Q** to each end under the explicit gross upper-wall/roof challenge. Its factored positive moment falls from 47.91 to 43.08 kNm; the small support hogging moment is retained. This is an ideal pin/roller gravity model, not proof of a rotating, restrained or tied installed joint.

The beam and plank undersides now align at **3475 mm**. The pad top is 3465 mm, with the 10 mm bed between. The 209.6 mm portal extends to 3684.6 mm, leaving **10.4 mm beyond the finish and setting allowances**. The existing 280 mm soffit envelope ends at 3195 mm, 130 mm above the arch outer crown. This improves the geometric route for the soffit; it does not establish the thermal wall return, condensation, fire or installed assembly.

Each local pad receives **60.323 kN factored** from its portal end, its own mass and the floor strips actually over it. The nominal linear peak is **1.598 MPa**, rising to **1.972 MPa** after the end-contact loss. Adding a ±25 mm transverse beam-action challenge produces partial contact. The compression-only model removes the tensile part and solves force plus both first moments; its worst peak is **2.507 MPa** over a **56,209 mm²** contact footprint. These are demands under a rigid-pad/linear-bed assumption. No masonry tensile capacity, material strength, pad bending capacity or complete installed tolerance acceptance is credited.

The two receiving-wall boundaries carry **225.052 / 24.419 kN G/Q west** and **213.383 / 19.768 kN G/Q east** for their stated scope. Their floor receivers are counted once; local pad floor subsets are not added again. Pad concrete replaces masonry, and the removed masonry volume and centroid are deducted. A separate applied-load calculation closes vertical force and both horizontal first moments against the boundary sums. Upper side walls, complete roof actions, lateral stability, intersections, foundations and the rest of the house remain outside these two isolated strips.

### Cost of removing the crossings

The two discarded caps total **572.74 kg of steel** in the original 3.9175 m support-line envelopes. The two wider 4.250 m gross wall strips add **5.8011 m³ of masonry envelope**, including replacement of the old cap depth. After removing cap weight and substituting concrete for masonry at the pads, the local structural change adds **122.149 kN permanent action**. Shorter floor pieces and fewer closures remove **3.794 kN**, giving **118.355 kN**, about **12.06 tonnes**, for the combined gross-strip and floor comparison.

This is a deliberate exchange of two long steel caps and four difficult intersections for wider ordinary masonry and four repeated precast blocks. The quantity is before intersecting-wall deductions and excludes changed finishes and foundations. The 1.59375 m² gross plan-envelope increase is not a measured net room-area loss. Room clearances, ground receivers and thermal faces must absorb the actual change before whole-house adoption. No blanket wall-thickness rule is introduced.

## Stair, openings and real receiving points

Retain the two 1094 mm flight bodies, 2925 mm bearing spans, 200 mm central well and the source post position. The 150×150×6.3 SHS and provisional fire envelope fit the old 250 mm post territory. The actual two flights, separate landing, upper header, midlanding beam, split trimmer and study cap form an explicit acyclic gravity route. Its **143.155 kN permanent and 53.029 kN variable** balance at eight external receivers, including the new pad underface. The post-base factored gravity is **73.90 kN**. The landing enters the continuous post at half height; it does not bear on a fictitious post head there.

The 170 mm normal flight waist, average step triangles and finishes give 8.306 kN/m² permanent action. The 300 mm long thickened upper end adds 0.810 kN. The top end is 300 mm deep; the retained ground toe requires a different 145 mm profile. Precast end reinforcement, seats and lifting remain unqualified. The landing steel top remains 1665 mm. Full headroom and the guard/window maintenance arrangement still need reconciliation.

### One pad below the stair window

The new [stair bearing detail](studies/steel-precast-stair-bearing.svg) uses a **140 × 400 × 200 mm** factory pad, within the unchanged 140 mm core. Its plan is X262.5–402.5 / Y7057.5–7457.5; its top/bottom are Z1400.9/1200.9. A 10 mm bed meets the landing beam underside at Z1410.9. The beam top and reserved fire envelope remain below the raised window sill at Z1925. This proposes a new masonry spandrel in place of the source RC sill; no source RC strength is inherited.

The west cut is X287.5, retaining a 25 mm cold-face end allowance. It gives **115 mm nominal contact**, with **90 mm after 25 mm cold-edge bedding loss**. The authored requirements are 100 mm nominal and 75 mm remaining; these are local comparison allowances, not universal code minima. The bearing centre X345 gives a 2597.5 mm span to the unchanged post axis. The 2655 mm model extent includes the 57.5 mm west overhang; the eastern joint/end cut remains unqualified. The conservative landing-load strip stays on its original global footprint.

The 300 mm pad control fails full flange contact under the transverse ±25 mm challenges. A 350 mm control fits the bare steel but fails the **354.6 mm** combined flange, fire-side and position envelope. The 400 mm pad accommodates that envelope. The reserved pocket is deducted from spandrel masonry; its eventual bedding, fire lining and closure masses are still to be added. Pocket closure and masonry above the beam remain design obligations.

The pad receives **20.511 kN G / 8.012 kN Q**, including its own 0.280 kN, giving **39.708 kN factored**. The nominal compression-only bed peak is **1.085 MPa**. The combined end-contact-loss and transverse-action challenges reach **1.765 MPa**, over a minimum **51,928 mm²** compression footprint. Both landing-beam reactions are recomputed when the bedding contact shortens. These are local rigid-pad demand comparisons; neither the finite contact nor the pressure result supplies pad, masonry, restraint or installed tolerance acceptance.

Removing the sill removes **33.6 kg of steel and one crossed joint**. The longer landing-beam model adds 3.2895 kg, and the pad adds 0.0112 m³ of factory concrete. The stair-network permanent action falls by only **0.017 kN**: the benefit is a simpler load path and fewer parts, not a material weight saving. A separate wall continuation contains **0.593318 m³ net masonry** after the pad and 0.014352 m³ pocket deductions. It delivers **33.564 / 8.012 kN G/Q** for its stated scope. That downstream total replaces its upstream pad reaction when joined; adding both would double-count. It excludes pocket fill, upper walls, window/guard, finishes, lateral actions and foundation resistance. No whole-house mass delta is claimed.

The guard's source legs remain at **Y7100 and Y7700**, with their base at Z1900. The old source explicitly anchored into the RC sill. The new pad top is **499.1 mm below the base**, and only one leg centre lies within its plan. **Neither old guard fixing transfers to this pad.** Both replacement fixings and the independent window/guard load path remain explicit unfinished work; no hidden longitudinal steel sill is retained to claim closure.

## Reproduction and remaining work

The versioned [settings](studies/steel-precast-inputs.json), [primary evidence and assumptions](studies/steel-precast-sources.json), pure `precast-floor-kernel.ts`, `portal-bearing-kernel.ts`, `steel-stability-kernel.ts`, `stair-bearing-kernel.ts` and `steel-precast-kernel.ts` feed the existing source-bound current-design stage. Numbered drawings, individual unit schedule, coverage, G/Q actions, bearing eccentricities, opening demands and member screens all derive from the same result. The public CLI and saved engineering document use the same methods. The saved document continues to withhold unrelated source-house evidence for this changed scheme.

```sh
node --import tsx project/str/studies/steel-precast-comparison.ts --check
node --import tsx --test compiler/reference-house/current-design-steel-precast.test.ts compiler/reference-house/current-design-service-spine.test.ts
```

Changing module width, joint size, solid density, floor datum or floor action recomputes its affected quantities and members. The 900 mm module leaves the vertical profile and parallel portal beams unchanged. A narrow entrance flange fails the bearing budget; enlarged voids expose clashes; shallow floors, a stacked portal and excessive loading fail their own checks. Old or unknown settings and stale bindings are rejected. Force and first-moment checks are independent of stored golden outputs. Beam integration is checked against independent overhang solutions. Pad contact is checked against full rectangular contact, a triangular strip and a biaxial corner triangle, including mirrored loads. The prior cap arrangement, narrow masonry and full-width pad are retained as controls. Buckling reproduces SCI P360 Appendix A Example 1, including the failed top-loaded case. Independent opposite-side erection pieces prove that zero completed torque cannot hide a one-sided peak. Heavier stair geometry exposes the retained sill-control failure; the direct pad removes that member, independently reproduces support reactions and rejects short seats/pads/fire pockets. New spandrel mass deducts both pad and beam pocket; removing finishes/imposed load leaves prefab erection actions unchanged; a lost-bearing challenge is explicitly rejected.

The next internal design work is to close the actual remaining receivers and connections, product/penetration schedule and diaphragm/ties, then join the complete vertical and lateral structure, roof, ground and occupied architecture. The 350 mm datum rise and 134.6 mm entrance reduction must propagate into elevations, stair/headroom, rooms and services before adoption. This checkpoint closes the candidate floor geometry and its floor-layer accounting; it does not close structural acceptance or STR-FLOOR-PORTAL.

### Eastern floor direction development

The [eastern strip comparison](steel-precast-east-strip.md) now tests removing the long service cap by turning only the eastern units NS. Prefer the short transverse-cap development at the existing Y3700 wall/arch over the long-plank variant: it reduces calculated wall-loaded plank bending, while preserving explicit erection-restraint, factory-aperture and local masonry/arch duties. The saved steel-cap case remains the numerical control; neither NS option adopts the occupied house or closes the structural gate.
