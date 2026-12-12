# Closed door head and narrowed arch seats

**Keep this as a geometry trial. Reject unrestrained placement.** Changing the door head to a fabricated box can recover the full 300 mm seat lengths and the 25 mm side allowance lost in the [rolled-section comparison](https://github.com/adamnoden/architecture/pull/1763). It requires new bearing territory, exceptionally tight setting and positive restraint in both directions. No existing pier or steel capacity is assumed.

## Where it fits

Use the [occupied split floor](steel-precast-east-strip.md) without upper-wall edits. Keep the service door at Y2750–3650 in X9230–9370 and the arch at X9650–10925 in Y3630–3770. The steel heads bridge the openings above. Charge no part of either aperture projection as seat territory. The drawing information here gives plan cores. The joined section through the arch crown, door head, plate, stepped substrate and fire protection remains open.

The first box, 76 mm wide on 86 mm, has 5 mm side allowance. Independent 4 mm shifts in opposite directions lose contact width. Instead try a 56 × 200 mm box at X9273 from Y2400 to 4000. Start the 254 × 254 × 73 UC at X9336 and run it along Y3700 to X11661.6. Test every seat and steel head independently at ±4 mm in each plan direction against fixed occupied openings and fixed plate. This is a sensitivity, with no claim that site, fabrication and movement allowances fit it.

| Bed | Nominal X / Y, mm | Full swept X / Y, mm |
|---|---|---|
| Door south | 9236–9310 / 2410–2710 | 9232–9314 / 2406–2714 |
| Door north | 9236–9310 / 3690–3990 | 9232–9314 / 3686–3994 |
| Arch west | 9345–9645 / 3655–3765 | 9341–9649 / 3651–3769 |
| Arch east | 10930–11230 / 3655–3765 | 10926–11234 / 3651–3769 |

The west rectangle misses both openings by 1 mm. The door base retains 1 mm side lip. The UC covers the west bed by only 1 mm at the end. The steel gap falls from 35 to 27 mm. At ±5 mm the UC can end 1 mm inside its bed. The old finite arch seats X9350–9650 and X10925–11225 are too short for these positions. The trial requires **9 mm additional territory** at each outer end including setting, nominally 5 mm. It takes a new step within the core. Without that step reject the layout.

A common 20 mm T plate occupies Z3445–3465. Its door strip is X9230–9370 over Y2400–4000. Its arch strip is X9370–11661.6 over Y3572.7–3827.3. The underside levels of the box and UC are 3245 and 3190.9 respectively. Retain the 700 mm zone. The UC leaves 20.9 mm beyond the soffit reserve. The seat check does not prove continuous plate contact, local overhangs at displaced edges, packing, build order or clearance to the adjoining construction at the ends.

## What reaches the beds

Use 8 mm plates for the four sides of the box and four internal 40 × 184 × 8 diaphragms at ends and seat centres. At 7850 kg/m³ this weighs 50.079 kg before welds or connections. Include both T legs and the full replacement UC at 73.1 kg/m. Retire both old heads and both cap tails. Known floor G rises from 1143.166 to 1143.728 kN at unchanged 218.281 kN Q. The difference excludes changes below the beds.

Carry the three closure entries and one wall entry formerly held at the clash individually between the box axis X9273 and X9370 on the UC. Assign the door leg selfweight to the box. The arch leg and the eastern tail travel to the arch beds. Intersect the T with every floor unit, closure and gross upper wall core. The 7 planks, 13 closures and 3 cores include a third crossing at WC north omitted by a two-gallery-only comparison. This also limits the earlier rolled-section trial. The plate may take part of the WC line. In the table below, remove these three disputed fractions from WC and hold them separately. Do not credit a physical load split.

| Disputed line | X extent at Y, mm | G, kN | Q, kN |
|---|---|---:|---:|
| South-east front P2 | 9230–9295 at 2630 | 0.40180 | 0.15454 |
| Closure 48 | 9295–9300 at 2630 | 0.04220 | 0.01189 |
| Bedroom 3 north gross core | 9230–9300 at 2650 | 0.90272 | 0 |

Divide each uniform final interval at the contact edge. Retain the WC remainder at its new centroid and the three disputed fractions at their own centroids. A second trial sends the disputed cuts through the door head **instead of** holding them. This changes the door reactions to 11.375/1.177 kN G/Q south and 15.405/1.625 north, with unresolved transverse first moments +0.517/+0.017 kNm. The floor totals stay fixed. These alternatives bracket only the named redistribution.

With the three fractions held separately the nominal demands are below. The mean divides G + Q by the steel contact area, 56 × 300 at the door and 300 × 110 at the arch. It ignores stress variation.

| Centre X / Y, mm | G, kN | Q, kN | Mean, MPa |
|---|---:|---:|---:|
| 9273 / 2560 | 10.116 | 1.020 | 0.663 |
| 9273 / 3840 | 15.317 | 1.616 | 1.008 |
| 9495 / 3710 | 25.586 | 5.090 | 0.930 |
| 11080 / 3710 | 44.875 | 9.173 | 1.638 |

Per-origin forces and both plan first moments balance within 10⁻⁹ kN or kNm only with unresolved couples retained. Signed transverse first moments G/Q are +0.527/+0.018 kNm at the door and −0.915/−0.240 kNm at the arch. These remain connection and support demands. No stiffness, resistance, combined masonry path below these cuts or roof transfer has been established.

## Why restraint remains necessary

[Replay](studies/closed-box-heads.test.mjs) the [study](studies/closed-box-heads.ts) with `node --test project/str/studies/closed-box-heads.test.mjs`. Independently enumerate 256 combinations of four precast pieces, each absent or at −25, 0 or +25 mm. Reject the 87 states where opposing units intersect. At +25 against −25 the south and bathroom units overlap by 30 mm. Both extrema survive among the 169 states disjoint within this set. Maximise overturning about each adverse contact edge separately. Move the UC toward that edge and the bed away by 4 mm each. Keep the plate on the original axes.

| UC contact edge | Adverse pieces | Counter-moment with arch plate weight, kNm | With that weight omitted, kNm |
|---|---|---:|---:|
| Y3659 | Both east-south pieces at −25 | 0.378 | 0.415 |
| Y3761 | Both east-plant-bath pieces at +25 | 0.046 | 0.100 |

Both edges need a positive counter-moment even crediting the full arch plate weight. Omitting that weight is a sensitivity at the same reactions. It gives no permission to land planks on a bare UC. The corresponding box check uses the two intersecting gallery pieces plus the WC plank, apportioned by length on the door strip. Its 65 mm strip acts at X9262.5. None of the 64 states overturns at the two box edges. These subsets do not qualify a simultaneous floor placement or prove room for grouted closures. The plate can transfer further actions between heads. Actual restraint points, longitudinal stability, end reactions during landing, temporary supports, impact, welding and erection sequence are unassessed. Neither the geometry nor this lower bound qualifies a buildable assembly.
